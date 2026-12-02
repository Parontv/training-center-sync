# Training Center direct MCP connection

## Architecture (repository implementation target)
A single isolated Worker hosts OAuth 2.1, the MCP endpoint and the read-only Garmin D1 query layer. No sync, export, dashboard, admin or mutation endpoints are exposed. The Worker binds only the D1 archive and OAuth KV. Authentication uses GitHub OAuth for owner identity followed by Cloudflare's OAuthProvider for the MCP client. Cloudflare Access and the two-Worker Service Binding prototype are retired from the implementation path.

## Repository configuration
- Wrangler config: `wrangler.mcp-oauth.toml`
- MCP endpoint: `/mcp`
- OAuth authorization endpoint: `/authorize`
- Token endpoint: `/oauth/token`
- Resource permission: `mcp:read` only; authorization server also advertises `offline_access` for OAuth refresh tokens. This does not grant additional D1 permissions.
- Resource URI: `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp`

The MCP tools are limited to overview, catalog, sync status, activities, activity detail and bounded allowlisted dataset queries. D1 access is read-only in code: parameterized SELECT queries only, no sync, mutation, export or arbitrary SQL tool.

## External setup required for live acceptance
1. Create a GitHub OAuth App with callback URL `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback` and only the `read:user` scope.
2. Create/identify a Cloudflare KV namespace for OAuth state and grants.
3. Store the GitHub OAuth client ID and secret, KV namespace ID, Cloudflare account ID and scoped deployment token in the protected GitHub Environment `cloudflare-mcp-deploy`. Do not paste credentials into chat or commits.
4. Trigger the guarded workflow `Deploy single-worker read-only MCP OAuth` with confirmation `DEPLOY`. This is not automatic and is not authorized by repository work.
5. Verify the callback URL in the GitHub OAuth app matches the Worker.
6. Connect the public MCP endpoint in ChatGPT using OAuth. Complete GitHub sign-in and the MCP client consent.
7. Invoke `get_overview`, `get_catalog`, `get_sync_status`, `list_activities`, `get_activity` and bounded `query_dataset` against live D1. Record timestamps and returned data as acceptance evidence.

## Security and verification
- Consent is bound to the browser and OAuth client, scope is constrained to `mcp:read`, and the OAuth provider handles PKCE/resource binding/token lifecycle.
- The Worker stores the stable GitHub user ID in the OAuth grant, not the upstream GitHub access token.
- Tests run without external credentials; the GitHub code exchange and profile fetch are mocked.
- Deployment workflow is manual-only. No merge, deployment, live D1 mutation, sync or Grafana change is performed by repository CI.
- Public health and OAuth discovery checks alone are not evidence of an authenticated ChatGPT D1 query.
