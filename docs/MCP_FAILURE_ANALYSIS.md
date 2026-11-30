# MCP OAuth connection diagnosis

## Confirmed from repository and live CI
- Public authorization-server and protected-resource metadata checks passed.
- Unauthenticated MCP resource requests are rejected as expected.
- These checks do not prove an OAuth grant, token issuance, or authenticated MCP tools/list call.
- PR #16 is still a draft and has not been merged.

## Blocking inconsistencies
1. The Auth Worker source currently creates a UUID user identity after consent approval and does not visibly validate a Cloudflare Access JWT in the consent route, despite README claims. This is not a verified identity boundary.
2. The Auth Worker Wrangler config contains a KV namespace placeholder (REPLACE_WITH_KV_NAMESPACE_ID). CI may replace it during deployment, but the committed configuration is not independently proof of correct KV setup.
3. The runbook says the consent screen is public and grants scope without authenticating a real-world identity. This conflicts with the README's Access-JWT validation claim.
4. Current smoke tests only check discovery metadata and unauthenticated protection. They do not test OAuth dynamic client registration, PKCE authorization, token exchange, token validation, MCP initialize, tools/list, or any tool call.

## Acceptance gate (must remain read-only)
- Verify exact OAuth issuer and resource URI consistency.
- Verify dynamic client registration (or supported client metadata registration), authorization, PKCE, token exchange and resource-bound token.
- Verify a token with mcp:read succeeds and wrong resource, invalid token, and missing scope fail.
- Perform MCP initialize and tools/list with the authenticated token, then call get_overview and get_sync_status.
- Compare output with the read-only API endpoints; never write to D1.
- Do not claim success until the full sequence is proven against live endpoints.

## Environment limitation
A live end-to-end authorization test requires the actual ChatGPT OAuth client/session and Cloudflare Access configuration. Repository CI alone cannot impersonate or confirm that client.

## Audit update (2026-11-30, branch review)
- Full source review of the MCP handler, Analytics API, Auth Worker, Resource Worker, Wrangler configs and deployment workflows performed.
- Confirmed defect: MCP date validator used a double-escaped digit pattern and rejected valid YYYY-MM-DD values. Corrected in the PR branch and added a positive regression test. The first CI run of that test failed, which exposed that the correction had not yet removed the extra escape; the source was then corrected again. A fresh CI run on the latest commit is required.
- The API uses an allowlisted dataset set, parameterized D1 queries, bounded date ranges/pagination, per-row raw payload caps and response-byte truncation. No arbitrary SQL tool is exposed.
- Deployment workflow for the dedicated read-only Worker is now manual-only and requires exact confirmation input `DEPLOY`; it previously had push-triggered deploy behavior.
- OAuth deployment still depends on external Cloudflare Access/KV/secret configuration and cannot be verified from repository-only access.
- OAuth live acceptance (authorization/consent, token exchange, resource-bound token, MCP calls through OAuth) remains unproven. Existing smoke checks only prove metadata and unauthenticated boundary behavior, not an authenticated end-to-end session.
- No production deployment or D1 write has been performed in this audit.
