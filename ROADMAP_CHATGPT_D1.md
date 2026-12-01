# ChatGPT direct Garmin MCP — completion roadmap

Goal: ChatGPT can securely query the full read-only Garmin archive in Cloudflare D1 `storico_garmin` through a real MCP OAuth connection.

## Architecture decision
- [x] Read-only six-tool MCP layer and bounded, allowlisted D1 analytics queries.
- [x] OAuth/MCP single-Worker architecture selected: one isolated Worker, D1 binding, KV for OAuth, GitHub sign-in, Cloudflare OAuthProvider.
- [x] Cloudflare Access and two-worker/service-binding architecture retired from the intended path.
- [ ] Implement and validate single-worker MCP OAuth handler, GitHub callback and consent.
- [ ] Verify OAuth metadata, CIMD client discovery, PKCE, token resource/scope and unauthorized boundary.
- [ ] Add unit/contract tests for OAuth handlers and read-only routes.
- [ ] Run CI and Wrangler config validation.
- [ ] Configure the GitHub OAuth App callback and protected deployment secrets/KV namespace.
- [ ] Deploy the single Worker only with explicit release authorization.
- [ ] Connect ChatGPT, discover tools and query actual D1 data.
- [ ] Record live data coverage, units, freshness, truncation and pagination.
- [ ] Complete phases 3-7 only after live evidence; no simulated D1 or Garmin Connect substitute.

## Release constraints
Repository changes are reversible and may be committed to PR #16. No merge, deployment, production D1/Garmin mutation, sync changes or Grafana changes are included. CI and documentation are not live acceptance evidence.
