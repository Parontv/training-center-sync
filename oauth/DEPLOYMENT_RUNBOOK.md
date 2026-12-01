# Training Center MCP OAuth deployment

## GitHub OAuth App
Create a GitHub OAuth App with callback URL:
`https://training-center-oauth.listaconcerti.workers.dev/callback`

Add these Environment secrets to repository environment `cloudflare-mcp-deploy`:
- `CF_ACCOUNT_ID`
- `CF_API_TOKEN` (scoped Worker deployment and KV access)
- `OAUTH_KV_ID`
- `CHATGPT_READ_TOKEN` (bridge token)
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`

Cloudflare Access is no longer used for the login flow.

## Deployment
CI and read-only tests must be green. The deploy workflow remains manually gated (`confirm=DEPLOY`). It deploys the Auth and Resource Workers, then checks public discovery and unauthenticated rejection. This does not constitute a full authenticated acceptance test.

## Acceptance
1. OAuth metadata and resource metadata are reachable.
2. Missing/invalid token is rejected at protected MCP.
3. Consent page works and redirects to GitHub.
4. GitHub OAuth callback returns an MCP authorization code and exchange works.
5. Authenticated MCP calls for overview/catalog/activity/data are read-only.
6. Confirm no mutation/sync/admin tools are exposed.

Never place OAuth client secrets or tokens in chat, commits, issues, or logs.