# GitHub Actions MCP deployment

This repository now has a gated deployment workflow: `.github/workflows/deploy-mcp-oauth-workers.yml`.

## Required GitHub configuration (one-time)
Repository Settings -> Secrets and variables -> Actions:

**Secrets**
- `CF_ACCOUNT_ID`: Cloudflare account ID
- `CF_API_TOKEN`: Cloudflare API token with Workers deployment and KV namespace read permissions appropriate to this account
- `OAUTH_KV_ID`: ID of the KV namespace created for OAuth storage
- `CHATGPT_READ_TOKEN`: dedicated random bearer secret used only by the MCP bridge

**Variables**
- `ACCESS_TEAM_DOMAIN`: Cloudflare Access team issuer domain (for example, https://<team>.cloudflareaccess.com)
- `ACCESS_AUD`: Access application audience tag

Create the KV namespace first and configure Access. Do not use or paste Garmin credentials, sync tokens, or the MCP secret in chat. The bridge secret must be dedicated and random.

## Deploy
1. Open Actions -> **Deploy MCP OAuth Workers**.
2. Run workflow on the feature branch.
3. Enter exactly `DEPLOY` in the confirmation field.
4. The workflow deploys the authorization Worker, sets the bridge secret on the existing `training-center-sync` Worker without deploying its code, sets the same secret on the resource Worker, then deploys the resource Worker.

This workflow does not modify D1, migrations, Garmin data, or Sync Worker code/config beyond adding the dedicated secret.

## Post-deployment checks
Verify OAuth metadata and consent, invalid token rejection, MCP initialize/tools/list and each read-only tool. Live acceptance is still required; deployment success alone is not certification.
