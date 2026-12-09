
## Fragment 08: AI Growth Workflow

POST `/api/growth/analyze` (JWT required): `{"goal":"Improve customer retention","days":30}`.
The LangGraph supervisor runs six existing tenant-scoped read-only tools once, then a combined strategy/content LLM node and a critic LLM node. A failed review triggers at most one revision and re-review. Two to four logical model invocations (provider retries may add requests). No new database tables or dependencies. No campaign is saved or dispatched; human review is a response status, not a persisted approval. The existing campaign approval API remains separate. The critic is probabilistic, not a guarantee of correctness. Customer identities are excluded by existing tools; product names and aggregate business metrics are sent to the model. Currency assumes INR. Tests use fake tools and models to check routing and call limits without API usage. Run update-fragment-08.ps1 and restart backend. Run test.ps1 before a live test.
