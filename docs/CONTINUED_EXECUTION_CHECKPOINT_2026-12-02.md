# Training Center MCP checkpoint — 2026-12-02

## Current repository state
- PR #16 is open, draft and unmerged.
- Branch: `feat/mcp-connectivity-completion`.
- MCP/OAuth is implemented as one combined Cloudflare Worker: `training-center-mcp-oauth`. The existing Garmin ingestion Worker remains separate and unchanged; this preserves sync isolation.
- The MCP Worker binds D1 `storico_garmin` and one KV namespace for OAuth state/grants.
- Authentication uses Cloudflare `OAuthProvider`, GitHub OAuth App identity (`read:user`), S256 PKCE, browser-bound upstream state, CIMD support and a strict owner-ID allowlist.
- Only scope `mcp:read` is granted. Six bounded tools are exposed: overview, catalog, sync status, activity list, activity detail and allowlisted date-range dataset query.
- No Cloudflare Access, Service Binding, second MCP authorization Worker, bridge token, arbitrary SQL, export, sync, admin or mutation tool is part of the MCP path.

## Latest verified CI evidence before workflow-maintenance commits
- PR head at that checkpoint: `f841d8e2caf76807bc50aa93477e596196148406`.
- Analytics API tests run #221: **58/58 PASS**, 0 failures.
- OAuth Workers validation run #197: **PASS**, including the same test suite and Wrangler type generation plus dry-run bundle for the ingestion Worker and MCP Worker.
- Deployment workflow validation run #85: **PASS**.
- Wrangler reported the MCP Worker bindings as D1 `storico_garmin`, KV `OAUTH_KV`, issuer and GitHub client ID variables. The KV/client ID values were intentionally placeholders in dry-run; no secret was read or exposed.
- MCP Worker dry-run bundle: 270.68 KiB (61.08 KiB gzip).
- The logs contained non-failing Node 20 action-runtime deprecation warnings because the workflows still referenced older action majors. This cycle upgraded checkout/setup-node references to v7; the new workflow runs must confirm the warning is gone.

## Repository cleanup in the current cycle
- Removed `.github/workflows/mcp-live-smoke.yml`: it duplicated the public health/OAuth metadata/unauthenticated-boundary checks already performed by the guarded deployment workflow, and could be run independently against an intentionally undeployed endpoint.
- Extended deployment workflow guardrails to require that duplicate workflow to remain absent and that the deployment workflow retain its post-deploy public-boundary verification.
- Upgraded `actions/checkout` and `actions/setup-node` to v7 across the remaining workflows to use Node 24-compatible action runtimes.
- These are reversible repository-only commits. Their newly triggered CI results are pending at the time of this checkpoint.

## Live acceptance — not performed
- No Cloudflare deployment, merge, production D1/Garmin mutation, sync or Grafana change.
- No authenticated D1 query or Garmin data was accessed through this MCP.
- The public endpoint's live metadata, OAuth flow, ChatGPT tool discovery and real D1 query remain unverified.

## Exact external gate
1. Create/configure the GitHub OAuth App callback: `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`, with `read:user`.
2. Create/identify the Cloudflare OAuth KV namespace.
3. Add protected GitHub Environment `cloudflare-mcp-deploy` secrets: `CF_ACCOUNT_ID`, scoped `CF_API_TOKEN`, `OAUTH_KV_ID`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`.
4. Explicitly authorize the guarded manual workflow `Deploy single-worker read-only MCP OAuth` with confirmation `DEPLOY`. This automation does not deploy.
5. Connect ChatGPT to `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp` via OAuth and record actual authenticated tool calls and D1 query results.

No Cloudflare Access is required by the selected architecture. Do not treat CI, Wrangler dry-run, public health, or mocked GitHub exchange tests as live acceptance evidence.
