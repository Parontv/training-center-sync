# Training Center MCP checkpoint — 2026-12-02

## Current repository state
- PR #16 is open, draft and unmerged.
- Branch: `feat/mcp-connectivity-completion`.
- Code checkpoint covered by the latest passing CI: `8e5b6b5e1477de058b746f69f477b1e017cf1b89`. Subsequent commits only refresh the roadmap, checkpoint and PR description.
- One combined Cloudflare Worker hosts the MCP endpoint, OAuth 2.1 and read-only D1 query layer. The existing Garmin ingestion Worker remains separate and unchanged for synchronization.
- The MCP Worker binds D1 `storico_garmin` and one KV namespace for OAuth state/grants.
- Authentication uses Cloudflare `OAuthProvider`, GitHub OAuth App identity (`read:user`), S256 PKCE, browser-bound upstream state, CIMD support and a strict owner-ID allowlist.
- Only scope `mcp:read` is granted. Six bounded tools are exposed: overview, catalog, sync status, activity list, activity detail and allowlisted date-range dataset query.
- No Cloudflare Access, Service Binding, second MCP authorization Worker, bridge token, arbitrary SQL, export, sync, admin or mutation tool is part of the MCP path.

## Repository cleanup completed
- Removed the old static-token `/mcp` and `/api/v1` routes from the Garmin ingestion Worker.
- The shared analytics query module is now internal-only: it rejects calls unless the MCP handler passes a verified OAuth context. The MCP handler likewise rejects calls without that trusted context.
- Removed the obsolete `CHATGPT_READ_TOKEN` dependency, public analytics OpenAPI schema and two analytics-only CI workflows.
- Removed the duplicate manual MCP smoke workflow; the guarded deploy workflow already runs public health, OAuth metadata and unauthenticated-boundary checks after deployment.
- Only three workflows remain: manual MCP deploy, MCP/OAuth validation and deploy guardrail validation.
- Upgraded remaining `actions/checkout` and `actions/setup-node` references to v7 (Node 24 action runtime).

## Latest verified CI evidence
- OAuth Workers validation run #221 (pull request): **59/59 tests PASS**, 0 failures; Wrangler types and both dry-run bundles PASS.
- OAuth Workers validation run #220 (branch push): **PASS**.
- Deployment workflow validation run #101: **PASS**.
- The latest validation logs show both D1 bindings target `storico_garmin`; the MCP KV ID and GitHub OAuth client ID remain deliberate placeholders in the dry-run. No secret values were read or exposed.
- Wrangler MCP bundle was successfully built in dry-run mode; no deploy occurred.
- The earlier Node 20 action-runtime warning is gone after upgrading the action majors.

## Live acceptance — not performed
- No Cloudflare deployment, merge, production D1/Garmin mutation, sync or Grafana change.
- No authenticated D1 query or Garmin data was accessed through this MCP.
- ChatGPT OAuth authorization, tool discovery and real D1 query remain unverified.

## Exact external gate
1. Create/configure the GitHub OAuth App callback: `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`, with `read:user`.
2. Create/identify the Cloudflare OAuth KV namespace.
3. Add protected GitHub Environment `cloudflare-mcp-deploy` secrets: `CF_ACCOUNT_ID`, scoped `CF_API_TOKEN`, `OAUTH_KV_ID`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`.
4. Explicitly authorize the guarded manual workflow `Deploy single-worker read-only MCP OAuth` with confirmation `DEPLOY`. This automation does not deploy.
5. Connect ChatGPT to `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp` via OAuth and record actual authenticated tool calls and D1 query results.

No Cloudflare Access is required by the selected architecture. Do not treat CI, Wrangler dry-run, public health, or mocked GitHub exchange tests as live acceptance evidence.
