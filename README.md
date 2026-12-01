<div align="center">

# 🛒 NestHub

## NestHub - швидкі покупки без зайвого шуму

### Simplified E-commerce Platform

A full-stack e-commerce web application inspired by platforms like Rozetka — with reduced complexity and a focus on core functionality. Built as a Turborepo monorepo with **NestJS**, **Next.js**, **Prisma** and **Bun**.

<br/>

![Bun](https://img.shields.io/badge/Bun-000000?style=for-the-badge&logo=bun&logoColor=white)
![Turborepo](https://img.shields.io/badge/Turborepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Biome](https://img.shields.io/badge/Biome-60A5FA?style=for-the-badge&logo=biome&logoColor=white)

![Version](https://img.shields.io/badge/version-1.0.0-2E75B6?style=flat-square)
![Status](https://img.shields.io/badge/status-MVP%20complete-2E7D32?style=flat-square)
![License](https://img.shields.io/badge/license-Academic-lightgrey?style=flat-square)

</div>

---

## 📑 Table of Contents

- [About](#-about)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Project Hub & Links](#-project-hub--links)
- [Getting Started](#-getting-started)
  - [System Requirements](#system-requirements)
  - [1. Prerequisites](#1-prerequisites)
  - [2. Clone](#2-clone)
  - [3. Install dependencies](#3-install-dependencies)
  - [4. Environment variables](#4-environment-variables)
  - [5. Start the database](#5-start-the-database-docker)
  - [6. Database setup](#6-database-setup)
  - [7. Run the apps](#7-run-the-apps)
- [Test Accounts](#-test-accounts)
- [API Client (Orval)](#-api-client-orval)
- [Testing](#-testing)
- [Linting & Formatting](#-linting--formatting)
- [CI/CD](#-cicd)
- [Kubernetes (minikube)](#️-kubernetes-minikube)
- [Helm chart](#-helm-chart)
- [GitOps (Argo CD)](#-gitops-argo-cd)
- [Serverless reviews API (LocalStack)](#️-serverless-reviews-api-localstack)
- [Scripts Reference](#-scripts-reference)
- [Project Structure](#-project-structure)
- [Team](#-team)
- [License](#-license)

---

## 📖 About

**NestHub** is a learning full-stack project that demonstrates the complete product development cycle — from requirements analysis to a deployable MVP. It represents an online store where users can browse, search and purchase products, with a minimalist and fast UX focused on essential features.

The system follows a **Swagger-first** workflow: the NestJS API exposes an OpenAPI schema, and a fully typed TanStack Query client is auto-generated for the frontend via **Orval** — keeping backend and frontend always in sync.

---

## ✨ Features

Not just *what* we built — *why* it matters to you.

- 🔐 **Secure by default** — your account and orders stay protected with modern JWT authentication and bcrypt-hashed passwords. Admins and shoppers each see only what they should.

- ⚡ **Find it in seconds** — a clean, paginated catalog with instant keyword search and category filters. No clutter, no ads — just the products you came for.

- 🛒 **A cart that keeps up** — add, update or remove items with live total recalculation and real-time stock validation, so you never order what's already sold out.

- 📦 **Checkout you can trust** — orders are placed in a single atomic transaction: stock is reserved, totals are locked in, and nothing is ever half-saved. Full order history at your fingertips.

- 🛠️ **Effortless store management** — admins create and edit products, organize categories and move orders through their lifecycle from one focused panel — no technical skills required.

- 📱 **Fast on every screen** — built mobile-first with Next.js, the storefront loads quickly and stays smooth on phones, tablets and desktop alike.

---

## 📸 Screenshots

> Screenshots live in [`docs/screenshots/`](docs/screenshots/) — see the [guide there](docs/screenshots/README.md) for the exact file names and what each shot should show.

<div align="center">

| Catalog | Product Page |
| :-----: | :----------: |
| ![Catalog](docs/screenshots/catalog.png) | ![Product](docs/screenshots/product.png) |

| Cart | Checkout |
| :--: | :------: |
| ![Cart](docs/screenshots/cart.png) | ![Checkout](docs/screenshots/checkout.png) |

</div>

---

## 🧰 Tech Stack

- [Bun](https://bun.sh) — package manager & runtime
- [Turborepo](https://turbo.build) — monorepo build system
- [NestJS](https://nestjs.com) — backend API
- [Next.js](https://nextjs.org) — frontend (App Router)
- [Prisma](https://prisma.io) — ORM & database client
- [PostgreSQL](https://www.postgresql.org) — relational database
- [TanStack Query](https://tanstack.com/query) — data fetching & caching
- [Orval](https://orval.dev) — auto-generates TanStack Query hooks from Swagger
- [Biome](https://biomejs.dev) — linter & formatter (replaces ESLint + Prettier)

---

## 🏗️ Architecture

**Modular Monolith** (macro) · **Layered architecture** — Controller → Service → Prisma (micro) · **App Router + TanStack Query** (frontend).

```mermaid
flowchart LR
    U[👤 Browser] --> WEB[Next.js · Web :3000]
    WEB -->|typed hooks| AC["@repo/api-client<br/>(Orval-generated)"]
    AC -->|REST / JSON| API[NestJS · API :8000]
    API -->|Prisma| DB[(PostgreSQL :5433)]
    API -.->|OpenAPI schema| AC
```

The API client is regenerated from the live Swagger schema on every dev start, so the frontend always consumes an up-to-date, fully typed contract.

---

## 🔗 Project Hub & Links

> ℹ️ **Swagger is not a hosted link** — it is served locally by the API. After you run the project, open `http://localhost:8000/docs`. The static contract is also committed at `docs/openapi.json`.

| Resource | Link |
| -------- | ---- |
| 📦 Repository | [github.com/CoreNest-chnu/nesthub-monorepo](https://github.com/CoreNest-chnu/nesthub-monorepo) |
| 🗒️ Task Board (GitHub Projects) | _[https://github.com/orgs/CoreNest-chnu/projects/1]_ |
| 🧠 Project Hub (Google Sheets) | _[https://docs.google.com/spreadsheets/d/1xUPwYCB6tE__XCiah64SztjmMk4ZOaaWS0KeNPz7UIk/edit?gid=0#gid=0]_ |
| 🎨 UI Prototypes (Figma) | _[https://www.figma.com/design/2ELKLGyUynEiB1fLZRPmVQ/CoreNest-%E2%80%94-Low-Fi-Wireframes?node-id=0-1&p=f&t=o8wdZVdseNPCCmIM-0]_ |
| 🧩 User Flow (FigJam) | _[https://www.figma.com/board/RS55t5oy2aixwTqsJAovk5/CoreNest-%E2%80%94-User-Flow-Map?node-id=0-1&p=f&t=i5vUBF6P5iCpVaco-0]_ |
| 📚 API Docs (Swagger UI) | `http://localhost:8000/docs` _(local, after start)_ |
| 📄 OpenAPI Schema (JSON) | `http://localhost:8000/docs-json` · `docs/openapi.json` |

---

## 🚀 Getting Started

### System Requirements

| Tool | Version | Notes |
| ---- | ------- | ----- |
| **Docker** | ≥ 24 | full stack runs in containers |
| **Docker Compose** | ≥ 2.20 | bundled with Docker Desktop |
| **Bun** | ≥ 1.3 | only for the local (non-Docker) workflow |
| **OS** | Windows / macOS / Linux | line endings normalized via `.gitattributes` |
| **RAM** | ≥ 4 GB free | recommended |
| **CPU** | 2+ cores | recommended |

---

### ⚡ Quick Start (Docker — recommended)

Bring up **the entire stack** (PostgreSQL, pgAdmin, API and Web) with a single command. The API container automatically runs `prisma migrate deploy` on boot.

```bash
git clone https://github.com/CoreNest-chnu/nesthub-monorepo.git
cd nesthub-monorepo
cp .env.example .env
cp apps/api/.env.example apps/api/.env   # then fill JWT_SECRET & STATIC_SALT (see step 4)
cp apps/web/.env.example apps/web/.env
docker compose up --build
```

Once the containers are healthy, **seed demo data & test accounts** (one-time):

```bash
docker compose exec api bun run seed
```

| App           | URL                          |
| ------------- | ---------------------------- |
| Web (Next.js) | http://localhost:3000        |
| API (NestJS)  | http://localhost:8000        |
| Swagger docs  | http://localhost:8000/docs   |
| pgAdmin       | http://localhost:5050        |

#### Build (Docker)

```
docker build -f apps/api/Dockerfile --target prod -t nesthub-api .
```

```
docker build -f apps/web/Dockerfile --target prod -t nesthub-web .
```

```
docker compose up -d --build
docker compose exec api bun run seed
```

```
docker compose -f docker-compose.prod.yaml up -d --build
```


> Prefer running the apps natively (hot reload outside Docker)? Follow the manual steps below.

---

### 🛠️ Manual Setup (local apps + Dockerized DB)

### 1. Prerequisites

Install **Bun**:

**Windows (PowerShell):**

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
```

**Linux / macOS:**

```bash
curl -fsSL https://bun.sh/install | bash
```

### 2. Clone

```bash
git clone https://github.com/CoreNest-chnu/nesthub-monorepo.git
cd nesthub-monorepo
```

### 3. Install dependencies

From the root of the monorepo:

```bash
bun install
```

### 4. Environment variables

**a) Root `.env`** — used by Docker Compose (database, pgAdmin, ports). Copy the example and adjust if needed:

```bash
cp .env.example .env
```

```env
# ---- Database (PostgreSQL) ----
DB_USER=postgres
DB_PASS=corenest
DB_NAME=postgres
DB_PORT=5433

# ---- pgAdmin ----
PGADMIN_EMAIL=admin@nesthub.com
PGADMIN_PASSWORD=admin
PGADMIN_PORT=5050

# ---- API (NestJS) ----
API_PORT=8000

# ---- Web (Next.js) ----
WEB_PORT=3000
```

**b) API `.env`** — used by Prisma / NestJS. Copy the example and fill in the values (note the port matches `DB_PORT` above):

```bash
cp apps/api/.env.example apps/api/.env
```

```env
DATABASE_URL="postgresql://postgres:corenest@localhost:5433/postgres"
JWT_SECRET="change-me-in-production"
JWT_EXPIRES_IN="86400"          # 24 hours in seconds
STATIC_SALT="change-me-too"     # pepper added to passwords before hashing
```

> ⚠️ `STATIC_SALT` must stay constant — it is mixed into every password hash, so changing it invalidates all existing logins (including the seeded test accounts).

**c) Web `.env`** — used by Next.js auth. Copy the example:

```bash
cp apps/web/.env.example apps/web/.env
```

```env
AUTH_SECRET="change-me"
```

> ⚠️ Real `.env` files are git-ignored. Never commit secrets — only `.env.example` files belong in the repo.

### 5. Start the database (Docker)

```bash
bun run db:start:docker
```

This spins up **PostgreSQL** (`localhost:5433`) and **pgAdmin** (`http://localhost:5050`).

### 6. Database setup

Run these from the API workspace (where the Prisma schema & migrations live):

```bash
bun run --filter=api generate        # generate the Prisma client
cd apps/api && bunx prisma migrate deploy && cd ../..   # apply migrations
bun run --filter=api seed            # seed categories, products, promo codes & test accounts
```

> The seed is idempotent for users and promo codes (upsert), so re-running it refreshes the test accounts without duplicates.

### 7. Run the apps

Start both `api` and `web` in watch mode:

```bash
bun turbo start:dev --filter=api --filter=web
```

Or individually:

```bash
bun turbo start:dev --filter=api
bun turbo start:dev --filter=web
```

| App           | URL                          |
| ------------- | ---------------------------- |
| Web (Next.js) | http://localhost:3000        |
| API (NestJS)  | http://localhost:8000        |
| Swagger docs  | http://localhost:8000/docs   |
| pgAdmin       | http://localhost:5050        |

> **On every start**, `@repo/api-client` waits for the API to boot, then runs Orval to auto-generate fully typed TanStack Query hooks from the Swagger schema — so your frontend always has up-to-date hooks.

---

## 🔑 Test Accounts

Created by the seed script (`bun run --filter=api seed`). Use these to explore the app:

| Role  | Email             | Password    |
| ----- | ----------------- | ----------- |
| Admin | `admin@gmail.com` | `PASSWORD1` |
| User  | `user@gmail.com`  | `PASSWORD1` |

> These credentials are demo-only and assume the default `STATIC_SALT`. You can also register your own account from the UI.

**Seeded promo codes** (apply at checkout):

| Code         | Discount    |
| ------------ | ----------- |
| `SAVE10`     | −10%        |
| `SAVE20`     | −20%        |
| `WELCOME100` | −100 ₴      |

---

## 🧬 API Client (Orval)

Hooks are auto-generated from the NestJS Swagger spec into `packages/api-client/src/generated/` on every dev start using Orval.

The generated client is **committed to git**. A clean checkout (CI, `docker build`) has no running API to generate it from, so commit the regenerated files whenever you change an endpoint.

### Adding a new endpoint

1. Add the controller method in `apps/api` with the proper `@ApiTags` decorator.
2. Restart with `bun turbo start:dev --filter=api --filter=web`.
3. Hooks are regenerated automatically and instantly available in `@repo/api-client`.

### NestJS controller example

```typescript
import { ApiTags } from '@nestjs/swagger'

@ApiTags('users')
@Controller('users')
export class UsersController {
  @Get()
  findAll() { /* ... */ }

  @Post()
  create(@Body() dto: CreateUserDto) { /* ... */ }
}
```

### Using generated hooks in Next.js

Orval generates hooks per Swagger tag — no need to write them manually:

```typescript
import { useGetUsers, useCreateUser } from "@repo/api-client";

// In your component
const { data } = useGetUsers();

const { mutate: createUser } = useCreateUser();
createUser({ name: "John", email: "john@example.com" });
```

---

## 🧪 Testing

```bash
# Run unit tests
bun turbo test

# Run API tests only (Jest)
bun turbo test --filter=api

# Run Web tests only (bun test)
bun turbo test --filter=web

# End-to-end / coverage (if configured)
bun turbo test:e2e
```

Final MVP test status and known issues are documented in the **Test Summary Report** (see [Project Hub](#-project-hub--links)).

---

## 🎨 Linting & Formatting

This project uses **Biome** instead of ESLint and Prettier.

```bash
# Check and fix lint + format issues
bun biome check . --write

# Lint only
bun biome lint .

# Format only
bun biome format . --write
```

Biome config lives at `biome.json` in the root.

---

## 🔄 CI/CD

The pipeline lives in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (GitHub Actions). It runs on every pull request into `main` / `develop` and on every push to `main`, `develop` and `lab/**` branches.

| Job | What it does |
| --- | ------------ |
| `Build & test (api)`, `Build & test (web)` | One job per service via a matrix. The jobs run in parallel and `fail-fast` is off. Steps: install (Bun cache) → **Biome lint** (blocking, inline PR annotations) → **build** (`nest build` / `next build`) → **test** (Jest / `bun test`). |
| `Docker image (api)`, `Docker image (web)` | Starts only after both build-test jobs pass. Builds the `prod` stage of each Dockerfile (Buildx with GitHub Actions cache), then scans it with **Trivy**: a fixable `CRITICAL` vulnerability fails the job. |
| Publish | Push events only, never pull requests. Pushes to **GHCR** with the built-in `GITHUB_TOKEN`, so no credentials are stored in the repository. |

Image tags:

- `sha-<short-sha>` on every build;
- the branch name (`develop`, `main`, `lab-dev-ops-2`; `/` becomes `-`);
- the version for a git tag `v1.2.3` (image tag `1.2.3`). The version is also baked into the API image and returned by `GET /health`;
- `latest`, only for `develop` (the repository's main branch).

Publish a versioned release:

```bash
git tag v1.2.0
git push origin v1.2.0
```

Pull and run a published image:

```bash
docker pull ghcr.io/corenest-chnu/nesthub-web:latest
docker run --rm -p 3000:3000 -e AUTH_SECRET=change-me -e AUTH_TRUST_HOST=true ghcr.io/corenest-chnu/nesthub-web:latest
```

The API image also needs a database (`DATABASE_URL`, `JWT_SECRET`, `STATIC_SALT`). The easiest way to run both images together is `docker-compose.prod.yaml`.

---

## ☸️ Kubernetes (minikube)

The [`k8s/`](k8s) directory describes the whole stack, one object per file, in the `nesthub` namespace.

| File | Object | Purpose |
| ---- | ------ | ------- |
| `00-namespace.yaml` | Namespace `nesthub` | Holds every other object. The `00-` prefix makes `kubectl apply -f k8s/` create it first. |
| `configmap.yaml` | ConfigMap `nesthub-config` | Non-secret settings (see below). |
| `secret.yaml` | Secret `nesthub-secret` | Passwords and keys (see below). |
| `postgres-pvc.yaml` | PersistentVolumeClaim `postgres-data` | 1 Gi volume for the database. |
| `postgres-deployment.yaml` | Deployment `postgres` | PostgreSQL 17, 1 replica, `Recreate` strategy, `pg_isready` probes. |
| `postgres-service.yaml` | Service `db` (ClusterIP) | `db:5432` inside the cluster. |
| `api-deployment.yaml` | Deployment `api` | 2 replicas, rolling update with `maxUnavailable: 0`, an init container that waits for the database, startup / liveness (`/health`) / readiness (`/health/ready`) probes, and a `preStop` pause for zero-downtime updates. |
| `api-service.yaml` | Service `api` (ClusterIP) | `api:8000`. The web image proxies `/api/*` to this address. |
| `web-deployment.yaml` | Deployment `web` | 2 replicas, probes on `/api/auth/session`. |
| `web-service.yaml` | Service `web` (NodePort `30080`) | Access from the host. |
| `ingress.yaml` | Ingress `nesthub` | `http://nesthub.local` through the nginx ingress addon. |

### ConfigMap parameters

| Key | Used by | Value |
| --- | ------- | ----- |
| `POSTGRES_DB` | postgres, api | `nesthub` |
| `POSTGRES_USER` | postgres, api | `nesthub` |
| `NODE_ENV` | api | `production` |
| `PORT` | api | `8000` |
| `JWT_EXPIRES_IN` | api | `86400` (seconds) |
| `AUTH_TRUST_HOST` | web | `true` |

### Secret parameters

| Key | Used by | Purpose |
| --- | ------- | ------- |
| `POSTGRES_PASSWORD` | postgres, api | Database password. The API builds `DATABASE_URL` from it with `$(VAR)` substitution, so the password is stored only once. |
| `JWT_SECRET` | api | Signs JWT tokens. |
| `STATIC_SALT` | api | Password hashing salt. |
| `AUTH_SECRET` | web | NextAuth session secret. |

The values in `secret.yaml` are demo values for a local cluster. Change them for any real environment.

### Deploy

1. Start the cluster and enable the addons:
   ```bash
   minikube start --driver=docker --cpus=4 --memory=4096
   minikube addons enable metrics-server
   minikube addons enable ingress
   ```
2. Make the images available. Either make the GHCR packages public and push the tags `v1.1.0` and `v1.2.0` (see [CI/CD](#-cicd)), or build them locally and load them into minikube:
   ```bash
   docker build --target prod --build-arg APP_VERSION=1.1.0 -f apps/api/Dockerfile -t ghcr.io/corenest-chnu/nesthub-api:1.1.0 .
   docker build --target prod -f apps/web/Dockerfile -t ghcr.io/corenest-chnu/nesthub-web:1.1.0 .
   minikube image load ghcr.io/corenest-chnu/nesthub-api:1.1.0
   minikube image load ghcr.io/corenest-chnu/nesthub-web:1.1.0
   ```
3. Deploy everything with one command:
   ```bash
   kubectl apply -f k8s/
   kubectl -n nesthub get pods,deploy,rs,svc,ingress,pvc
   ```
4. Open the app. Either use the NodePort service (keep the command running):
   ```bash
   minikube service web -n nesthub
   ```
   Or use the Ingress: add `127.0.0.1 nesthub.local` to `/etc/hosts`, run `minikube tunnel` in a separate terminal, and open http://nesthub.local.

The database starts empty. To load demo data, forward the database port and run the seed script from `apps/api`:

```bash
kubectl -n nesthub port-forward svc/db 5433:5432
DATABASE_URL="postgresql://nesthub:lab3-demo-db-password@localhost:5433/nesthub?schema=public" bun run --filter=api seed
```

### Useful commands

```bash
# Config and secret values inside the container
kubectl -n nesthub exec deploy/api -c api -- env

# Which replica answers: each request can hit a different pod
kubectl -n nesthub run curl --rm -it --restart=Never --image=curlimages/curl -- \
  sh -c 'for i in $(seq 10); do curl -s api:8000/health; echo; done'

# Rolling update, history and rollback
kubectl -n nesthub set image deploy/api api=ghcr.io/corenest-chnu/nesthub-api:1.2.0
kubectl -n nesthub rollout status deploy/api
kubectl -n nesthub rollout history deploy/api
kubectl -n nesthub rollout undo deploy/api

# Remove everything
kubectl delete namespace nesthub
```

---

## ⎈ Helm chart

The same stack is packaged as a Helm chart in [`charts/nesthub`](charts/nesthub). Default values describe the development environment; `values-dev.yaml` and `values-prod.yaml` hold the per-environment overrides.

```bash
helm install nesthub charts/nesthub -n nesthub --create-namespace -f charts/nesthub/values-dev.yaml
helm upgrade nesthub charts/nesthub -n nesthub -f charts/nesthub/values-prod.yaml
helm test nesthub -n nesthub
```

See the [chart README](charts/nesthub/README.md) for the values table, value priority, `version` vs `appVersion`, the lifecycle commands, and the hook and test.

---

## 🔁 GitOps (Argo CD)

The minikube cluster is deployed by **Argo CD**, not by hand: Git describes the desired state, and Argo CD keeps the cluster equal to it.

```
bootstrap/root.yaml             # root Application (App of Apps), applied by hand once
argocd-apps/argo-rollouts.yaml  # Argo Rollouts controller (Helm chart), sync wave -1
argocd-apps/kps.yaml            # kube-prometheus-stack: Prometheus, Alertmanager, Grafana, sync wave -1
argocd-apps/loki.yaml           # Loki, single binary, sync wave -1
argocd-apps/alloy.yaml          # Grafana Alloy: pod logs -> Loki
argocd-apps/nesthub.yaml        # Application for the chart, managed by root
charts/nesthub/                 # Helm chart (lab 4) + values-minikube.yaml
```

The Applications follow the `lab/dev-ops-7` branch (`develop` accepts only PRs). CI ignores changes in these directories (`paths-ignore`), so a GitOps commit does not rebuild images.

### Setup

The monitoring stack is heavy: give minikube at least 4 CPUs and 8 GB (Docker Desktop needs more than that, e.g. 12 GB).

```bash
minikube start --cpus 4 --memory 8192

# Argo CD
kubectl create namespace argocd
kubectl apply -n argocd --server-side --force-conflicts \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
brew install argocd

# UI and CLI (keep the port-forward running)
kubectl -n argocd port-forward svc/argocd-server 8080:443
argocd admin initial-password -n argocd
argocd login localhost:8080 --username admin --insecure
argocd account update-password
kubectl -n argocd delete secret argocd-initial-admin-secret

# Secret values are not stored in Git: create the Secret once by hand
kubectl create namespace nesthub
kubectl -n nesthub create secret generic nesthub-secret \
  --from-literal=POSTGRES_PASSWORD=$(openssl rand -hex 16) \
  --from-literal=JWT_SECRET=$(openssl rand -hex 32) \
  --from-literal=STATIC_SALT=$(openssl rand -hex 16) \
  --from-literal=AUTH_SECRET=$(openssl rand -hex 32)

# Grafana admin password, also not in Git (the chart would generate a new one on
# every Argo CD render)
kubectl create namespace monitoring
kubectl -n monitoring create secret generic grafana-admin \
  --from-literal=admin-user=admin --from-literal=admin-password=<password>

# The only manual apply; everything else comes from Git
kubectl apply -f bootstrap/root.yaml
argocd app list
```

The UI is at https://localhost:8080 (self-signed certificate). The repository is public, so no `argocd repo add` is needed.

### Release

1. Tag a new version: `git tag v1.5.0 && git push origin v1.5.0`. CI builds and publishes the images.
2. Set `tag: "1.5.0"` for `api` and `web` in `charts/nesthub/values-minikube.yaml`, commit and push.
3. Argo CD syncs automatically (or `argocd app get nesthub --refresh`). The new version shows in `GET /api/health` and in the site footer.

Roll back with `git revert <commit> && git push`, not `argocd app rollback`: with auto-sync on, Argo CD would immediately restore the state from Git.

### Canary releases (Argo Rollouts)

In `values-minikube.yaml` the API runs as an Argo Rollouts `Rollout` with 5 replicas instead of a Deployment (`api.rollout.enabled: true`). A new image tag goes out in steps:

```
setWeight 20 → pause 30s → analysis (success rate ≥ 95%) → setWeight 60 → pause 30s → setWeight 80 → pause 30s → 100%
```

The analysis step replaced the manual promote: see [Observability](#observability) below.

There is no traffic router: the `nesthub-api` Service selects pods of both versions, so the traffic share equals the share of pods (20% = 1 pod of 5).

Canary fits the API: it is stateless, `GET /health` reports the version and the pod, and a bad release reaches only a part of the users. Blue-green would need twice the pods and a second Service. Both versions share one database, so a migration must stay compatible with the previous version.

```bash
brew install argoproj/tap/kubectl-argo-rollouts

kubectl argo rollouts get rollout nesthub-api -n nesthub --watch
kubectl argo rollouts dashboard                    # http://localhost:3100

# Requests from inside the cluster (a port-forward goes to one pod only)
kubectl -n nesthub run curl --rm -it --image=curlimages/curl -- \
  sh -c 'while true; do curl -s http://nesthub-api:8000/health; echo; sleep 0.5; done'

kubectl argo rollouts promote nesthub-api -n nesthub   # skip the current pause
kubectl argo rollouts abort nesthub-api -n nesthub     # back to the stable version
```

After `abort`, the app is Synced (the cluster matches Git) but Degraded (the release was cancelled). Finish with `git revert <commit> && git push`.

### Observability

| Signal | Where it comes from | Where to look |
| ------ | ------------------- | ------------- |
| Metrics | API `GET /metrics` (`prom-client`): `http_requests_total{method,route,status}` and `http_request_duration_seconds{method,route}`. `route` is the route template (`/products/:id`), 404s are `unmatched`; probes and `/metrics` are not counted. | Prometheus, scraped through the chart's `ServiceMonitor` |
| Logs | One JSON object per line on stdout: `time, level, msg, method, route, status, duration_ms, version, pod` (Nest's own logs are JSON too). | Loki (collected by Alloy), Grafana → Explore |
| Dashboard | `charts/nesthub/dashboards/nesthub-api.json` in a ConfigMap with `grafana_dashboard: "1"` | Grafana → Dashboards → NestHub API |
| Alert | `PrometheusRule` `NesthubApiHighErrorRate`: more than 5% 5xx for 1 minute | Prometheus → Alerts, Alertmanager |

```bash
kubectl -n monitoring port-forward svc/kps-grafana 3000:80          # http://localhost:3000, admin / your password
kubectl -n monitoring port-forward svc/kps-prometheus 9090:9090     # http://localhost:9090
kubectl -n monitoring port-forward svc/kps-alertmanager 9093:9093
```

PromQL and LogQL examples:

```
sum by (status) (rate(http_requests_total{namespace="nesthub"}[1m]))
histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket{namespace="nesthub"}[1m])))
{namespace="nesthub", app="nesthub-api"} | json | status >= 500
sum by (pod) (count_over_time({namespace="nesthub"} | json | status >= 500 [1m]))
```

Load (outside the chart, in `default`):

```bash
kubectl create deployment load --image=curlimages/curl -- \
  sh -c 'while true; do curl -s -o /dev/null http://nesthub-api.nesthub.svc:8000/products; sleep 0.05; done'
kubectl scale deployment load --replicas=3
kubectl delete deployment load
```

**Rollback by metrics.** The canary step `analysis` runs the `AnalysisTemplate` `nesthub-api-success-rate`: every 30 s it asks Prometheus for the share of non-5xx requests in the namespace; the second result below 95% fails it, and the Rollout aborts on its own. A bad release for the demo is `FAIL_RATE: "0.5"` in `api.env` of `values-minikube.yaml` (half of the requests of the new pods fail with 500; probes never fail, so the pods stay Ready). The analysis needs traffic: with no requests the query returns NaN and fails even a good release, so keep the load running.

```bash
kubectl -n nesthub get analysisrun
kubectl -n nesthub describe analysisrun <name>     # measured values and the reason
```

---

## ☁️ Serverless reviews API (LocalStack)

[`serverless/`](serverless) holds a small product reviews API built the AWS serverless way: **API Gateway → Lambda (Node.js 22) → DynamoDB**, run locally in LocalStack and deployed by one AWS CLI script. Architecture, API and the deployment sequence are in [`serverless/README.md`](serverless/README.md).

```bash
docker compose -f serverless/docker-compose.yaml up -d --wait
./serverless/scripts/deploy.sh        # table, IAM role, function, REST API, stage
./serverless/scripts/smoke-test.sh    # create / get / list / delete with curl
```

[`balancing/`](balancing) runs the same API as three containers behind nginx (load balancing, failure and recovery experiments): see [`balancing/README.md`](balancing/README.md).

[`monitoring/`](monitoring) adds CloudWatch metrics, alarms with SNS notifications, a load and failure scenario and charts: see [`monitoring/README.md`](monitoring/README.md).

---

## 📜 Scripts Reference

| Command | Description |
| ------- | ----------- |
| `docker compose up --build` | Build & run the full stack (DB, pgAdmin, API, Web) |
| `docker compose exec api bun run seed` | Seed demo data inside the running API container |
| `docker compose -f docker-compose.prod.yaml up -d --build` | Build & run the production stack (compiled API and Web) |
| `bun install` | Install all monorepo dependencies |
| `bun run db:start:docker` | Start PostgreSQL + pgAdmin via Docker |
| `bun run --filter=api generate` | Generate the Prisma client |
| `bunx prisma migrate deploy` | Apply migrations (run inside `apps/api`) |
| `bun run --filter=api seed` | Seed demo data & test accounts |
| `bun turbo start:dev --filter=api --filter=web` | Run API + Web in watch mode |
| `bun turbo build` | Production build of all apps |
| `bun biome check . --write` | Lint + format the whole repo |

---

## 📁 Project Structure

```
nesthub-monorepo/
├── apps/
│   ├── api/                  # NestJS backend
│   │   ├── prisma/           # Prisma schema, migrations & seed
│   │   └── src/              # Modules: auth, products, cart, orders, admin
│   └── web/                  # Next.js frontend (App Router)
├── serverless/               # Reviews API: Lambda + API Gateway + DynamoDB on LocalStack
├── balancing/                # The same API: 3 containers behind nginx
├── monitoring/               # CloudWatch metrics, alarms and load scenarios
├── packages/
│   ├── api-client/           # Auto-generated TanStack Query hooks
│   │   ├── scripts/
│   │   │   └── generate.ts   # Waits for API, then runs Orval
│   │   ├── orval.config.ts   # Orval config
│   │   └── src/
│   │       ├── generated/    # Auto-generated — do not edit manually
│   │       └── index.ts      # Re-exports all generated hooks
│   ├── ui/                   # Shared UI components
│   ├── eslint-config/        # Shared lint config
│   └── typescript-config/    # Shared TS config
├── docs/
│   ├── openapi.json          # Committed OpenAPI contract
│   └── screenshots/          # README screenshots
├── biome.json                # Biome config (lint + format)
├── turbo.json                # Turborepo config
├── .env.example              # Root env template (DB, pgAdmin, ports)
└── package.json              # Root dependencies
```

---

## 👥 Team

| Role | Member |
| ---- | ------ |
| Mentor | Красовський С.В. |
| Project Manager | Куруляк Е.О. |
| Backend Developer | Оробець О.О. |
| Frontend Developer | Голюк О.В. |
| Database Engineer | Кіореско І.М. |
| QA Engineer | Яковенко А.В. |

---

## 📄 License

This project was developed as an academic full-stack practicum and is intended for educational purposes.

<div align="center">

**NestHub** · v1.0.0 · Made by the CoreNest team 🪺

</div>