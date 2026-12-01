# GitHub Actions MCP deployment

Deployment is split into two isolated, manually gated workflows. Both require the repository GitHub Environment `cloudflare-mcp-deploy` and typed confirmation `confirm=DEPLOY`.

## Environment secrets

**Required for the read-only API Worker workflow:**
- `CF_ACCOUNT_ID`
- `CF_API_TOKEN`
- `CHATGPT_READ_TOKEN`

**Additional secrets required for OAuth/resource Worker deployment:**
- `OAUTH_KV_ID`
- `ACCESS_TEAM_DOMAIN`
- `ACCESS_AUD`

Set these in Settings -> Environments -> `cloudflare-mcp-deploy`. Never paste secrets into chat or commits.

## Deployment sequence

1. Run **Deploy Sync Worker with read-only MCP API** manually, on branch `feat/mcp-connectivity-completion`, entering `DEPLOY`. This deploys the isolated `training-center-mcp-readonly` Worker using the dedicated configuration and its D1 binding; it does not deploy or alter the Garmin sync pipeline.
2. Verify its authenticated API and unauthenticated boundaries through the workflow smoke tests.
3. Run **Deploy MCP OAuth Workers** manually, entering `DEPLOY`. It configures the Access identity values and OAuth KV binding, deploys the Authorization and Resource Workers, and sets the bridge token secrets.
4. Confirm metadata discovery and resource endpoint unauthenticated rejection.
5. Perform interactive OAuth and authenticated MCP read acceptance. Metadata smoke tests alone do not prove a ChatGPT OAuth connection or live D1 query.

No D1 migrations or Garmin synchronization writes are part of these deployment workflows. Both workflows remain manual and gated; CI does not deploy.
