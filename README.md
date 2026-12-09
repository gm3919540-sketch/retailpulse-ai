# RetailPulse AI

Agentic omnichannel marketing automation for retail businesses.

## Status: Fragment 02 — identity and tenancy

Fragment 01 provides FastAPI health endpoints, PostgreSQL, Redis, Docker Compose, React/Vite/Tailwind and infrastructure tests. Fragment 02 adds organization and user models, migrations, JWT login, Argon2 password hashing, admin/staff roles and tenant-scoped user management. Customer intelligence, AI, messaging, workers and the full dashboard are planned. No real messages are sent.

## Architecture and rationale

```mermaid
flowchart TD
 A[React dashboard] --> B[FastAPI routers]
 B --> C[JWT authentication and role checks]
 C --> D[SQLAlchemy sessions]
 D --> E[(PostgreSQL)]
 B --> F[(Redis)]
 B -. planned .-> G[LangGraph and human approval]
 G -. planned .-> H[Celery and messaging providers]
```

FastAPI provides typed APIs and OpenAPI; SQLAlchemy provides ORM sessions and connection pooling (similar to Hibernate). PostgreSQL enforces relational integrity. Alembic versions schema changes independently of application startup. Redis supports future asynchronous jobs. React and Tailwind support a component-based dashboard. Docker Compose provides reproducible infrastructure. A modular monolith minimizes operational complexity.

## Identity flow

Registration creates a new organization and its ADMIN in one transaction. Emails are globally unique and normalized to lowercase. Passwords are hashed with Argon2; plaintext is never stored. Login verifies the hash and issues a signed HS256 JWT valid for 30 minutes. Protected routes validate the signature, expiry and issuer, then load the current user from the database. Roles and tenant IDs come from the database, not client input. Only admins can create staff or list users in their own organization. Staff cannot promote themselves. Tenant filtering is application-level, not PostgreSQL row-level security; future customer and campaign queries must enforce the same scope.

## Run locally

Prerequisites: existing Fragment 01 project, Docker Desktop, Python virtual environment and Node. Preserve `.env`, `.git`, frontend files and database volumes. Merge this archive into the existing project root. Start infrastructure with `docker compose up -d`. Stop the backend before applying migrations.

```powershell
Set-ExecutionPolicy -Scope Process RemoteSigned -Force
Unblock-File .\update-fragment-02.ps1
Unblock-File .\test.ps1
.\update-fragment-02.ps1
.\test.ps1
```

Run `./start-backend.ps1` and `./start-frontend.ps1` in separate terminals. Open http://localhost:8000/docs and http://localhost:5173. Health endpoint remains `/api/health`. The frontend is unchanged; use Swagger for authentication testing.

## API walkthrough

| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register | Public; creates a new tenant |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Bearer token |
| POST | /api/organization/staff | Admin |
| GET | /api/organization/users | Admin, own tenant only |

Register with `{"email":"owner@example.com","password":"example-password-123","organization_name":"Demo Store"}`. Login with email and password. Copy the access token into Swagger Authorize (without adding Bearer manually). Call /api/auth/me, then create staff with a different email and password. Login as staff and verify that listing users returns 403. Use fictional data only.

## Testing and tradeoffs

Existing health tests require running PostgreSQL and Redis. Identity integration tests use isolated in-memory SQLite to avoid modifying local data; migration is applied separately to PostgreSQL by the update script. Tests cover duplicate email, bad credentials, missing token, staff role and cross-tenant list isolation. Run `npm audit` in frontend to recheck dependencies. No refresh tokens, password reset, rate limiting, email verification or production HTTPS yet. Use a strong generated JWT secret in ignored `.env`. Do not expose this development app publicly. Production readiness requires these controls and PostgreSQL integration tests.

## Git checkpoint

After migration and tests pass, inspect `git status` and `git --no-pager diff --stat`. Confirm `.env` remains ignored. Commit with `git add .`, `git commit -m "feat: add tenant identity and JWT authentication"`, then `git push`. No need to initialize Git again.

## Roadmap

01 infrastructure; 02 identity and authentication; 03 customer/order/inventory intelligence and RFM; 04 Gemini/LangChain/LangGraph; 05 providers; 06 Redis/Celery workers; 07 React dashboard; 08 testing and AWS deployment.

## Fragment 03 — Retail intelligence (supersedes previous status)

Merge this patch into the existing repository, preserving `.env`, `.git`, frontend dependencies and the corrected authentication test. Stop the backend, start Docker Compose, unblock and run `update-fragment-03.ps1` from the root, then run `test.ps1`. Expected migration: `0002_retail (head)`. Start the backend and authorize Swagger with a fresh login token.

### Retail endpoints

| Method | Path | Purpose |
|---|---|---|
| POST / GET | /api/customers | Create / list customers |
| POST | /api/customers/import | JSON containing CSV text (name,email,phone) |
| PATCH | /api/customers/{ident}/consent | Update channel consent flags |
| POST / GET | /api/products | Create / list products |
| PATCH | /api/products/{ident}/stock | Set stock |
| POST / GET | /api/orders | Create / list orders |
| GET | /api/segments | RFM metrics and segment |

All endpoints require authentication and scope queries to the current organization. Both staff and admins can manage retail data in this MVP. Composite foreign keys enforce tenant consistency for order references. Consent defaults to false; only record affirmative consent when actually obtained. CSV import is atomic and rejects duplicate emails within a tenant. Prices are integer minor units (100 paise = INR 1); assume one currency per organization. Order creation snapshots product prices and uses conditional atomic stock updates in one transaction; insufficient stock rolls back the order. RFM uses all recorded orders, distinct order counts, last purchase date and total line-item spend. Fixed thresholds: Lost >180 days, At Risk >90 days, Champion <=30 days with >=5 orders and >=1,000,000 minor units, Loyal >=3 orders, New one order within 30 days, otherwise Regular. Customers without orders are No purchases. Thresholds are illustrative, not calibrated to real data.

### Swagger example

Create customer: `{"name":"Buyer","email":"buyer@example.com"}`. Create product: `{"sku":"TEA-1","name":"Tea","price_minor":10000,"stock":5}`. Copy returned IDs into order body: `{"customer_id":"CUSTOMER_ID","items":[{"product_id":"PRODUCT_ID","quantity":2}]}`. Expect total_minor 20000, remaining stock 3, and segment New. Import CSV using `{"csv_text":"name,email,phone\nAnother Buyer,another@example.com,1234567890"}`. Use synthetic data only.

### Limitations and tradeoffs

Lists are capped at 1000 rows; pagination, returns, order idempotency, consent audit history, currency configuration and production load testing are deferred. Migration uses model table definitions for this checkpoint; freeze the schema before changing those models in later migrations. No AI or message sending yet. Runtime test execution in the authoring environment was blocked by unavailable Redis dependency; run the full suite locally before committing. Do not downgrade a database containing retail data without a backup.

Git checkpoint: `git add .`, verify no secrets are staged, `git commit -m "feat: add retail data and RFM segmentation"`, `git push origin main`.

## Fragment 04 — Campaign AI (current checkpoint)

Merge this patch over Fragment 03. Stop the backend, preserve `.env`, `.git` and database volumes. Add `GOOGLE_API_KEY=your_key` and optionally `GEMINI_MODEL=gemini-2.5-flash` to the existing root `.env`. Obtain a key from Google AI Studio; model availability and quota depend on the account. Never commit keys. Run `Unblock-File .\update-fragment-04.ps1`, `docker compose up -d`, `.\update-fragment-04.ps1`, then `.\test.ps1`. Expected migration `0003_campaign (head)`. Start backend and log in via Swagger.

POST `/api/campaigns` with `{"goal":"Thank customers who recently made their first purchase","channel":"email"}`. The admin-only endpoint uses the existing tenant-scoped RFM calculation and channel consent filter. LangGraph runs plan, target and write nodes. Gemini structured output constrains segment selection and message shape; Python applies targeting deterministically. Up to ten recipients per campaign limit API cost. Customer IDs, names, email and phone are excluded from model prompts; aggregate purchase metrics and retailer goal are sent. Do not enter personal information in goals. GET `/api/campaigns` and GET `/api/campaigns/{ident}` show saved drafts. POST `/api/campaigns/{ident}/decision` with `{"approve":true}` or false records a one-time admin decision. No messages are delivered. Approval is a database-backed human gate after the graph, not a resumable LangGraph interrupt. Delivery must recheck consent in Fragment 05. No automatic discounts or offers are applied.

LangSmith tracing is optional via process environment variables `LANGSMITH_TRACING=true`, `LANGSMITH_API_KEY`, `LANGSMITH_PROJECT`; keep disabled for real customer data because graph traces can include internal customer IDs and metrics. This MVP uses synchronous model calls and JSON draft storage; background execution and normalized delivery records are deferred. The fake-model graph test does not require a Gemini key. Live provider calls, migration and full runtime tests must be verified locally. Commit only after tests and manual API checks.

## Fragment 07: AI Business Copilot

POST `/api/copilot/ask` accepts an authenticated question. Gemini selects from six read-only tools. LangGraph routes model tool calls to SQL-backed functions and returns their results to the model for synthesis. The response includes a tool trace for debugging. The organization is bound from the authenticated user, never from model arguments. Customer rankings omit names and contact information; product names and aggregate metrics are sent to Gemini. Do not enter sensitive information in questions. This is a stateless agent with bounded tool execution, not persistent memory. Monetary units assume INR. Existing RFM segmentation is deterministic. No campaign creation, messaging, migrations or new dependencies are introduced. Live Gemini testing is required; WhatsApp and paid SMS testing remain pending.


## Fragment 08: AI Growth Workflow

POST `/api/growth/analyze` (JWT required): `{"goal":"Improve customer retention","days":30}`.
The LangGraph supervisor runs six existing tenant-scoped read-only tools once, then a combined strategy/content LLM node and a critic LLM node. A failed review triggers at most one revision and re-review. Two to four logical model invocations (provider retries may add requests). No new database tables or dependencies. No campaign is saved or dispatched; human review is a response status, not a persisted approval. The existing campaign approval API remains separate. The critic is probabilistic, not a guarantee of correctness. Customer identities are excluded by existing tools; product names and aggregate business metrics are sent to the model. Currency assumes INR. Tests use fake tools and models to check routing and call limits without API usage. Run update-fragment-08.ps1 and restart backend. Run test.ps1 before a live test.


## Fragment 09: Knowledge RAG

Admin uploads PDF/TXT (5 MB, 50 PDF pages, 400 chunks maximum). Text is split into overlapping 650-character chunks, embedded via Gemini API (768 dimensions), and stored in PostgreSQL pgvector. Search uses exact cosine distance with organization filtering and a provisional similarity threshold of 0.35. No ANN index yet: exact search is suitable for the small MVP. Query embeddings are cached in process memory (128 entries); document embeddings are persisted. Embedding requests require internet and Google API quota. Scanned PDFs require OCR, which is not included. Use trusted non-sensitive documents only; retrieved excerpts sent to Gemini for /ask are not automatically redacted. Search and upload call Gemini embeddings; search may use a cached vector. Ask uses one structured LLM invocation if evidence exists; citation IDs are checked but factual entailment is not guaranteed. Documents can be listed and deleted; only admins upload/delete. Existing campaign/growth workflow is unchanged; integration of retrieved policies into campaign drafting and deterministic offer validation is a subsequent step. No messages are sent by RAG.

Before upgrade, stop backend and back up PostgreSQL. The compose image changes from postgres:16-alpine to pgvector/pgvector:pg16, retaining the existing pgdata volume and major version. Never run docker compose down -v. Run update-fragment-09.ps1 and test.ps1. Test /api/knowledge/documents upload with sample-policy.txt, then /api/knowledge/search. /ask is optional for a single live test. Automated extraction tests require no Gemini requests. Runtime migration and model compatibility must be verified locally.


## Fragment 10: Grounded Marketing
POST `/api/grounded/campaigns` (admin only) accepts goal, channel and days. SQL tools provide business evidence, tenant-scoped vector retrieval provides policy excerpts, and consent-filtered segment counts constrain the audience. Separate structured strategy, content and critic calls run in LangGraph with at most one revision (3–6 logical generation calls, plus embedding and provider retries). Numeric offer checks, citation bounds, SMS length and placeholder checks supplement the critic. Successful reviews create an existing DRAFT campaign for up to ten currently eligible customers; existing approval and dispatch remain separate. Failed reviews never create a campaign. No new database schema or dependencies. Customer contact details are not sent to the model. The draft is shared across the selected segment, not individually personalized. Source snapshots are saved in campaign plan. Guardrails are lexical, not proof of semantic correctness; human review must verify offer eligibility, source authority and wording. Repeated POST requests can create separate drafts. Existing dispatch consent checks remain in force. Mock tests exercise revision and guardrails; live integration requires the existing database and Gemini credentials.

## Fragment 11: Persistent Conversations

Adds a separate read-only conversation API. PostgreSQL stores owner metadata and LangGraph checkpoints. Every access checks organization and user; row locks serialize turns and deletion. The graph collects six existing SQL tools (fixed 30-day sales, lifetime customer rankings), generates an answer, evaluates it with a separate structured critic and saves the accepted answer or a fallback. The latest 50 turns are returned, latest 12 are provided as model context. Older checkpoints may retain prior state until deletion. No campaign creation or delivery is exposed. The critic and prompt boundaries are not guarantees against hallucination or injection. Existing grounded campaign guardrails are unchanged.

Install with update-fragment-11.ps1; migration 0006_conversations and checkpointer setup are separate. Run test.ps1, then restart backend. Create a conversation, post a question and a follow-up, restart backend and retrieve history. Test another user cannot read the ID. Delete removes checkpoints and owner row (separate transactions). A failed turn may leave intermediate checkpoints; retry starts a fresh turn. No automatic retry of a failed review. Metrics cover answer token usage when supplied by provider and per-stage latency, not total tokens. Optional LangSmith: set LANGSMITH_TRACING=true, LANGSMITH_API_KEY and LANGSMITH_PROJECT in the backend process environment before startup; tracing may transmit business data, so enable only with authorization. No new tracing dependency required. Mock review tests do not verify live database or model behavior.

## Fragment 12: Background Jobs
Approved campaigns can be queued for immediate or scheduled dispatch. PostgreSQL is the durable queue; Celery Beat triggers a Redis-backed poll every five seconds. A row lock and unique campaign/mode constraint prevent duplicate job claims. The existing dispatch function rechecks consent and reserves delivery rows before provider I/O. Keep DRY_RUN=true for tests; recreate worker after changing .env. Worker runs in Linux Docker, while FastAPI can remain on Windows. Use one beat instance. Job states: QUEUED, RUNNING, COMPLETED, NEEDS_REVIEW. A crash after claim can leave RUNNING; manually reconcile delivery records, never blindly retry uncertain provider outcomes. COMPLETED means processing ended, not confirmed delivery. Analytics separate simulation and live counts. No conversion attribution, automatic retry of uncertain sends, or aggregate AI usage analytics yet. Existing synchronous dispatch remains available. Docker database URL assumes URL-safe local credentials. Start worker with docker compose -f docker-compose.yml -f compose.worker.yml up -d --build worker. Stop with the same compose flags and stop worker. Schedule uses timezone-aware timestamps up to 30 days ahead.



## Fragment 13: Dashboard
React dashboard uses existing same-origin Vite API proxy and native fetch, with in-memory bearer token (reload requires login). Server enforces authorization and tenant isolation. Overview uses lifetime RFM revenue and list counts (lists may be capped). Forms cover retail, campaign generation and approval, background scheduling, AI tools, knowledge, conversations and team. Consent requires documented permission. Campaign queue mode is controlled by server configuration; keep DRY_RUN true for testing. Results use plain text and structured JSON, not unsafe HTML. Charts use native progress elements; no new dependency is required. Jobs refresh manually. Order form supports one line; advanced editing, conversion analytics, rich Markdown, automated UI tests and production hosting remain pending. Run backend and frontend separately; use test.ps1 for regression/build. Existing backend files and environment are unchanged.

## Fragment 13.1: UI upgrade
Tailwind v4 utilities and theme CSS, Axios, Lucide icons, Recharts, Framer Motion, React Router, Markdown and Sonner. Preserves existing API operations. Adds table search, status badges, INR price entry, customer names in orders, readable campaign drafts, job polling and charts from actual API data. No backend changes. Existing native confirmation dialogs and single-item order form remain; shadcn, drag-and-drop and full chat redesign are not included. Browser and npm build verification required locally. BrowserRouter requires SPA fallback in production.
## Fragment 13.2: QA and final frontend candidate
Friendly validation, sanitized FastAPI validation errors, CSV file selection and raw preview, customer segment/name mapping, Growth result cards, conversation message styling, job status panels and past schedule rejection. No database migration. Playwright starter suite covers local validation, mocked login failure and protected route. Run with frontend running: `cd frontend; npx playwright test`. Real integration regression, critic guardrails, full chat redesign, Shadcn, custom dialogs and bundle splitting are not included. Existing technical JSON remains available in collapsed details. Job polling is not a delivery receipt. Verify build and all affected flows locally before deployment.

## Fragment 13.4 — Source organization

The application remains a modular monolith with a separate Celery worker. HTTP routes, database models, migrations, public response contracts, model prompts and delivery modes are unchanged by this structural update.

- `backend/app/agents/graphs/`: graph construction, transitions and invocation for campaign, grounded campaign, copilot, growth and conversations.
- `backend/app/agents/nodes/`: node factories that bind per-request dependencies and keep execution state local to the graph invocation.
- `backend/app/agents/tools/`: sales, customer and inventory tools, argument validation and the ordered tool registry. Tool descriptions are part of the model interface.
- `backend/app/agents/*_support.py`: workflow schemas, state types and supporting functions.
- `backend/app/integrations/`: Gemini chat and embeddings, SMTP and Twilio adapters. Live WhatsApp remains disabled.
- `backend/app/repositories/`: shared tenant-scoped record lookup, commit handling and RFM segmentation queries. Other retail queries remain in their existing routers and tools.
- `backend/app/schemas/retail.py`: retail request validation models.
- `backend/app/workers/dispatch.py`: Celery polling and dispatch. Existing `app.services.jobs:celery` entry point is retained for compatibility.
- `backend/app/services/`: service entry points, messaging routing and knowledge processing; compatibility imports preserve existing callers and tests.
- `frontend/src/main.jsx`: React bootstrap; `App.jsx`: shared session, navigation and page orchestration; `pages/`: twelve page components; `api/client.js`: HTTP transport and error handling; `components/WorkspaceCommon.jsx`: shared rendering components.

The existing Nova components, CSS, Vite proxy and bulk import implementation are retained. This update does not introduce a database migration. The update script applies Black and Prettier and runs the existing backend tests and frontend build. Rebuild the worker image after tests, using `docker compose -f docker-compose.yml -f compose.worker.yml up -d --build worker`. Run browser smoke tests with DRY_RUN enabled before deployment.
