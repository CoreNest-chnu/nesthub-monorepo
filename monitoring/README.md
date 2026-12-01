# Monitoring with CloudWatch (lab 10)

The three instances of [lab 9](../balancing) publish their own metrics to Amazon CloudWatch in LocalStack. Alarms watch the error rate and the latency and notify through SNS, a scenario changes the load and injects failures, and a report reads the metrics back and draws them.

```mermaid
flowchart LR
  load["load.mjs"] --> nginx
  nginx --> apps["app1 · app2 · app3<br/>container/metrics.mjs"]
  apps -->|"PutMetricData, 5 s windows"| cw["CloudWatch<br/>NestHub/Reviews"]
  cw --> alarms["Alarms<br/>error rate, latency"]
  alarms --> sns["SNS topic"] --> sqs["SQS queue"]
  cw -->|"GetMetricStatistics<br/>GetMetricData"| report["report.mjs<br/>tables, charts"]
  chaos["PUT /admin/chaos"] -.->|"errors, delays"| apps
```

## Metrics

| Metric | Unit | Value | How it is read |
| ------ | ---- | ----- | -------------- |
| `Requests` | Count | 1 per request | `Sum` = number of requests in the interval |
| `Errors` | Count | 1 for a 5xx response, else 0 | `Sum` = number of errors, `Average` = **error rate** |
| `Latency` | Milliseconds | duration of the request | `Average`, `Maximum` |

Namespace `NestHub/Reviews`. Every metric has the total (`Service=reviews-api`) and the value of each instance (`Instance=app1`). `/health` and `/admin/` are not measured. The application sends one `PutMetricData` per finished 5 s window with `Values`/`Counts`, not one per request, and keeps the window if CloudWatch is unreachable: [`metrics.mjs`](../serverless/container/metrics.mjs).

## Alarms

| Alarm | Condition |
| ----- | --------- |
| `nesthub-high-error-rate` | average `Errors` > 0.05 (5%) |
| `nesthub-high-latency` | average `Latency` > 300 ms |

Both need 2 periods of 10 s in a row; no data does not breach. Every change to `ALARM` and back to `OK` goes to SNS and from there to an SQS queue.

## Run

Docker, AWS CLI v2, Node.js 22+. Everything goes to LocalStack, no AWS account is used.

```bash
docker compose -f balancing/compose.yaml -f monitoring/compose.yaml up -d --build --wait
./monitoring/scripts/setup.sh            # SNS, SQS, alarms
node monitoring/scripts/scenario.mjs     # about 8 min -> results/run.json
node monitoring/scripts/report.mjs       # -> results/summary.md, metrics.csv, charts.svg
./monitoring/scripts/destroy.sh
docker compose -f balancing/compose.yaml -f monitoring/compose.yaml down
```

LocalStack keeps nothing across restarts: run `report.mjs` before it stops, and `setup.sh` again after a restart.

Failures can also be injected by hand (only on the instance ports; nginx answers 404 for `/admin/`):

```bash
curl -X PUT localhost:8091/admin/chaos -d '{"failRate":0.3,"delayMs":200}'
curl -X PUT localhost:8091/admin/chaos -d '{}'
```

## Results

[Tables](results/summary.md) · [data](results/metrics.csv)

![Metrics during the load scenario](results/charts.svg)

- **The metrics are exact.** In every phase the number of requests and errors in CloudWatch equals what the client counted (44,677 of 44,677 in the overload, 354 of 354 errors).
- **Performance.** At 20 req/s the average latency is about 33 ms, at 200 req/s 73 ms. With 400 parallel clients the throughput stops at about 750-770 req/s and the latency grows to 519 ms: the system is saturated, requests wait in a queue, but none fails. All of them use one LocalStack on the same machine, so this is not the limit of real DynamoDB.
- **Stability.** After every disturbance the latency and the error rate return to the normal level in the first full period, with no restart.
- **Errors can hide in the latency.** With 30% of failed requests the average latency *fell* from 32 to 19 ms, because a failed request does no work. Latency alone would look like an improvement, so both alarms are needed.
- **Alarms.** They fired 21-31 s after the start of a disturbance (two 10 s periods plus publishing and evaluation) and cleared about 41 s after its end. A disturbance shorter than 20 s can stay unnoticed: that is the price for not reacting to single spikes.

The load of a phase ends 2 s before the phase, hence 19.3 instead of 20 req/s on average and the small dip at the end of each phase in the chart.

## Differences between LocalStack 4.14 and AWS found here

| What | LocalStack | How it is handled |
| ---- | ---------- | ----------------- |
| Alarm on a metric math expression | accepted, never evaluated (`INSUFFICIENT_DATA`) | `Average` of the 0/1 metric `Errors` |
| Metric math and percentiles (`p95`) when reading | `InternalError` | computed in `report.mjs`; `Average` and `Maximum` instead of percentiles |
| Query by dimensions | returns every metric that *contains* the dimension (AWS: exact match), so `{Service}` also counted `{Service, Instance}` and all numbers doubled | the two dimension sets do not overlap |
