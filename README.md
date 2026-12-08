# RetailPulse AI

Agentic omnichannel marketing automation for retail businesses.

## Status — Fragment 01: infrastructure

Implemented: FastAPI health endpoints, SQLAlchemy connection pool, PostgreSQL and Redis containers, React/Tailwind status page, setup scripts and infrastructure integration tests. AI, authentication, customer models and sending are **not implemented yet**. No real messages are sent.

## Business problem and target flow

Retailers have purchase and inventory data but campaign planning and execution can require manual work. RetailPulse will turn an owner's objective into a validated campaign, obtain approval, and dispatch consent-aware messages.

```mermaid
flowchart TD
  A[React dashboard] --> B[FastAPI]
  B --> C[(PostgreSQL)]
  B --> D[LangGraph campaign workflow - planned]
  D --> E[Human approval - planned]
  E --> F[Redis queue]
  F --> G[Celery workers - planned]
  G --> H[Messaging providers - planned]
```

## Why these technologies?

| Technology | Reason |
|---|---|
| FastAPI | Typed HTTP APIs, validation and automatic OpenAPI documentation |
| SQLAlchemy | ORM, transaction sessions and connection pooling; analogous to Hibernate |
| PostgreSQL | Relational integrity for customers, orders and campaigns |
| Redis | Fast broker for future background jobs |
| React / Tailwind | Component-based dashboard and consistent styling |
| Docker Compose | Reproducible local infrastructure |
| LangChain / LangGraph (planned) | LLM integration and stateful approval workflows |
| Alembic (planned) | Versioned database schema migrations |
| Celery (planned) | Background execution outside HTTP requests |

A modular monolith minimizes deployment complexity while preserving module boundaries.

## Current execution flow

Browser -> Vite proxy -> FastAPI `/api/health` -> SQLAlchemy session executes `SELECT 1` -> Redis `PING` -> JSON status -> React. The endpoint returns HTTP 503 when a dependency is unavailable. SQLAlchemy returns connections to its pool when sessions close.

## Run locally (Windows PowerShell)

Prerequisites: Python 3.11/3.12 on PATH, Node 22, Git, Docker Desktop running with modern Compose. Extract this archive into a new repository folder. From that folder:

```powershell
Set-ExecutionPolicy -Scope Process RemoteSigned
.\setup.ps1
```

Open two terminals in the repository root:

```powershell
.\start-backend.ps1
```

```powershell
.\start-frontend.ps1
```

Open http://localhost:5173 and http://localhost:8000/docs. Expected health JSON: `{"application":"RetailPulse AI","status":"healthy","database":"up","redis":"up"}`.

```powershell
.	est.ps1
```

Tests require running database containers. Expected: two passing tests and successful frontend build. Stop servers with Ctrl+C and infrastructure with `docker compose down` (preserves database volume).

## Folder structure

`backend/app/core`: configuration and database; `routers`: HTTP endpoints; `models`, `schemas`, `services`, `repositories`, `agents`, `integrations`, `workers`: reserved for later fragments. `frontend/src`: dashboard. `backend/tests`: tests. Root scripts automate setup and execution.

## Security and limitations

Secrets are generated locally in ignored `.env`. Database and Redis ports bind to loopback only. This is a development foundation, not a production deployment. No authentication or tenant isolation yet. Do not use real customer data. Dependency installation and live infrastructure tests must be verified locally. If ports 5433 or 6380 conflict, change both Compose mappings and matching URLs. Do not delete existing database volumes to fix passwords without backing up data.

## Git checkpoint

After tests pass, create an empty GitHub repository named `retailpulse-ai` and run:

```powershell
git init
git branch -M main
git check-ignore .env
git add .
git diff --cached --stat
git commit -m "chore: initialize RetailPulse infrastructure and health checks"
git remote add origin https://github.com/YOUR_USERNAME/retailpulse-ai.git
git push -u origin main
```

Check that `.env` is not staged. Commit generated `frontend/package-lock.json` for reproducibility.

## Roadmap

01 infrastructure; 02 models and authentication; 03 customer intelligence; 04 AI workflow; 05 providers; 06 workers; 07 dashboard; 08 testing and deployment. Later fragments are planned, not included in this archive.
