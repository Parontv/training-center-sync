# ChatGPT direct Garmin MCP — completion roadmap

Goal: ChatGPT can securely query the full read-only Garmin archive in Cloudflare D1 `storico_garmin` through a real MCP OAuth connection.

## Repository implementation
- [x] Read-only six-tool MCP layer and bounded, allowlisted D1 analytics queries.
- [x] Combined single-Worker OAuth/MCP handler and GitHub identity flow.
- [x] OAuth consent, browser-bound upstream state, PKCE S256 and token completion.
- [x] Scope ceiling: `mcp:read`; protected-resource metadata advertises the required scope. No sync, export, arbitrary SQL, admin or mutation tool.
- [x] GitHub identity allowlist restricts OAuth grants to the repository owner; missing allowlist fails closed.
- [x] Retire Cloudflare Access and split-worker/Service-Binding prototype.
- [x] Unit/contract test harness (54/54 PASS).
- [x] Analytics API CI PASS.
- [x] Deployment workflow guardrails PASS.
- [x] Wrangler type generation and dry-run bundle PASS.
- [ ] Configure GitHub OAuth App callback and protected deployment secrets/KV namespace.
- [ ] Deploy the single Worker only with explicit release authorization.
- [ ] Verify OAuth metadata, CIMD client discovery, consent, PKCE, token resource/scope and unauthorized boundary live.
- [ ] Connect ChatGPT, discover tools and query actual D1 data.
- [ ] Record live data coverage, units, freshness, truncation and pagination.
- [ ] Complete phases 3-7 only after live evidence; no simulated D1 or Garmin Connect substitute.

## Release constraints
Repository changes are reversible and committed to PR #16. No merge, deployment, production D1/Garmin mutation, sync changes or Grafana changes are included. CI and documentation are not live acceptance evidence.
