# Load balancing and availability (lab 9)

Three instances of the reviews API from [lab 8](../serverless) behind one nginx entry point. LocalStack still emulates DynamoDB; the instances are stateless and share its table, so any of them can answer any request.

```mermaid
flowchart LR
  client["HTTP client"] -->|":8088"| nginx["nginx<br/>round robin, passive health checks"]
  nginx --> app1["app1<br/>node:22, 0.5 CPU"]
  nginx --> app2["app2<br/>node:22, 0.5 CPU"]
  nginx --> app3["app3<br/>node:22, 0.5 CPU"]
  app1 --> ddb[("LocalStack<br/>DynamoDB nesthub-reviews")]
  app2 --> ddb
  app3 --> ddb
```

| Part | File |
| ---- | ---- |
| Container version of the app: an HTTP server that turns requests into API Gateway events and calls the **unchanged** Lambda handler | [`serverless/container/`](../serverless/container) |
| Instances, LocalStack (included from lab 8), one-shot table creation | [`compose.yaml`](compose.yaml) |
| Load balancer | [`nginx/nginx.conf`](nginx/nginx.conf) |
| Load generator / experiments | [`scripts/load.mjs`](scripts/load.mjs), [`scripts/experiment.sh`](scripts/experiment.sh) |

## Run

Requirements: a recent Docker with Compose v2 (checked with Docker 28.5), Node.js 22+, `jq`. Stop the LocalStack of lab 8 first if it runs on its own (`docker compose -f serverless/docker-compose.yaml down`): both use the container name `localstack` and port 4566.

```bash
docker compose -f balancing/compose.yaml up -d --build --wait
for i in 1 2 3; do curl -s localhost:8088/health; echo; done      # a different instance every time
./balancing/scripts/experiment.sh                                 # all experiments, about 2 min
docker compose -f balancing/compose.yaml down
```

| URL | What |
| --- | ---- |
| `http://localhost:8088` | nginx, the single entry point |
| `http://localhost:8091` … `8093` | the instances directly, only to compare with and without balancing |

| Endpoint | Answer |
| -------- | ------ |
| `/reviews`, `/reviews/{id}` | the API of lab 8 |
| `GET /health` | `200 {"status":"ok","instance":"app1",...}`; `503` while the instance shuts down. Does not check DynamoDB: the table is shared, so a DB outage would mark all instances as dead |
| `GET /whoami` | the instance id |
| `GET /work` | a CPU-bound request for load tests |

Every response has the header `X-Instance-Id`.

## How the balancer behaves

- **Round robin**: requests go to the instances in turn.
- **Passive health checks**: after one failed attempt (`max_fails=1`) an instance gets no requests for 5 s (`fail_timeout`). Open source nginx does not call `/health` itself; Docker does, and nginx learns about a failure from real requests.
- **Retry**: on a connection error, a timeout or 502/503/504 the request goes to the next instance, so the client does not see the failure. A `POST` that was already sent is not retried, because the first instance may have created the review.
- **Discovery**: `server ... resolve` re-reads Docker DNS every 2 s. A stopped container leaves the upstream, and a started one returns without an nginx reload.

## Results

Measured on one machine (Docker Desktop, Apple Silicon); the numbers differ from run to run, the proportions do not.

| Experiment | With the balancer | Without (clients use app1 directly) |
| ---------- | ----------------- | ----------------------------------- |
| 300 requests | 100 / 100 / 100 (33.3% each) | all on app1 |
| Instance killed for 8 s / 4 s at 60 req/s | **0 of 1515 failed**; the first requests waited up to 1 s (`proxy_connect_timeout`), then the other two took 30 req/s each | **340 of 840 failed** |
| Return after start | about 4 s, with no reload, then 20 / 20 / 20 again | about 2 s |
| Hung instance (`pause`) | 0 of 1203 failed, but requests stalled for about 2 s (`proxy_read_timeout`) | not measured |
| All instances stopped | `502` or `504` from nginx | connection refused |
| `GET /work`, 30 clients, 6 runs | 745-808 ok/s, p50 22-40 ms | 257-269 ok/s, p50 106-108 ms |

- Three instances gave 2.8-3.0 times the throughput of one and a quarter to a third of its median latency.
- For a cheap request such as `/whoami` balancing gives no speed-up (about 18 400 against 19 500 ok/s): the instance is not the bottleneck there, and nginx is an extra hop. The gain is availability.
- `UV_THREADPOOL_SIZE=1` matters for the comparison. With the default 4 threads one instance under a 0.5 CPU quota was throttled in bursts (about 105 ok/s), which made the balanced system look 4.4 times faster.
- The remaining single points of failure are nginx and LocalStack, and all containers run on one host.
