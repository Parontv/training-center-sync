# ChatGPT direct Garmin MCP — completion roadmap

Goal: ChatGPT can securely query the full read-only Garmin archive in Cloudflare D1 `storico_garmin` through a real MCP OAuth connection.

## Repository implementation
- [x] Read-only six-tool MCP layer and bounded, allowlisted D1 analytics queries.
- [x] Combined single-Worker OAuth/MCP handler and GitHub identity flow.
- [x] OAuth consent, browser-bound upstream state, PKCE S256 and token completion.
- [x] Scope ceiling: `mcp:read`; protected-resource metadata advertises the required scope. No sync, export, arbitrary SQL, admin or mutation tool.
- [x] GitHub identity allowlist restricts OAuth grants to the repository owner; missing allowlist fails closed.
- [x] Retire Cloudflare Access and split-worker/Service-Binding prototype.
- [x] Unit/contract test harness (58/58 PASS on latest CI).
- [x] Internal analytics query layer is covered by the MCP test suite; no public static-token analytics API is retained.
- [x] Deployment workflow guardrails PASS.
- [x] Remove duplicate manual MCP smoke workflow; deployment workflow retains post-deploy boundary checks.
- [x] Upgrade remaining GitHub Actions checkout/setup-node references to Node 24-compatible v7 releases.
- [x] Remove legacy static-token `/mcp` and `/api/v1` routes from the Garmin ingestion Worker; the OAuth MCP Worker is the only ChatGPT access path.
- [x] Remove `CHATGPT_READ_TOKEN` code/docs, obsolete public OpenAPI schema and duplicate analytics-only workflows.
- [x] Wrangler type generation and dry-run bundle PASS for both `training-center-sync` and the isolated MCP OAuth Worker.
- [ ] Configure GitHub OAuth App callback and protected deployment secrets/KV namespace.
- [ ] Deploy the single Worker only with explicit release authorization.
- [ ] Verify OAuth metadata, CIMD client discovery, consent, PKCE, token resource/scope and unauthorized boundary live.
- [ ] Connect ChatGPT, discover tools and query actual D1 data.
- [ ] Record live data coverage, units, freshness, truncation and pagination.
- [ ] Complete phases 3-7 only after live evidence; no simulated D1 or Garmin Connect substitute.

- [ ] Reconfirm CI on the latest workflow-maintenance commits; the previous code checkpoint was green, but these new commits have just triggered fresh runs.
- [ ] Cloudflare Git-integration Preview status for the current PR head is not confirmed. The last bot failure was on older commit `fa036d7`; current Wrangler dry-runs are green, but the dashboard build logs are unavailable here.

## Release constraints
Repository changes are reversible and committed to PR #16. No merge, deployment, production D1/Garmin mutation, sync changes or Grafana changes are included. CI and documentation are not live acceptance evidence.
