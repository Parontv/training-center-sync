# GitHub Actions MCP deployment

One-time Repository Settings -> Secrets and variables -> Actions configuration:

**Secrets**
- `CF_ACCOUNT_ID`
- `CF_API_TOKEN`
- `OAUTH_KV_ID`
- `CHATGPT_READ_TOKEN`

No repository Variables are required.

The OAuth consent page is public and grants only the `mcp:read` scope. OAuth consent is not personal identity verification; keep the server limited to the intended client, monitor abuse, and review OAuth security before production use.

## Deploy
1. Open Actions -> Deploy MCP OAuth Workers.
2. Run workflow on `feat/mcp-connectivity-completion`.
3. Enter `DEPLOY`.
4. Workflow deploys the authorization Worker, sets the dedicated bridge secret on the existing Sync Worker without deploying its code, sets the secret on the resource Worker, and deploys Resource Worker.

No D1 migrations, data writes, or Garmin Sync code changes are included.

## Live acceptance
Test OAuth discovery/consent, token rejection, MCP initialize/tools/list and each read-only tool against live D1 before connecting ChatGPT.
