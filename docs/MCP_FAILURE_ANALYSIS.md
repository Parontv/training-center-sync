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
