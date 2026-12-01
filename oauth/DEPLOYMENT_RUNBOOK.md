# Training Center MCP OAuth deployment runbook

## Required GitHub Actions environment secrets

Set these in repository Settings > Environments > `cloudflare-mcp-deploy` > Environment secrets. Do not paste them into issues, pull requests, or chat.

| Secret | Value / source |
|---|---|
| `CF_ACCOUNT_ID` | Cloudflare account ID |
| `CF_API_TOKEN` | Scoped Cloudflare API token for Worker deployment, D1 read access configuration and KV namespace management as required by the deployment |
| `OAUTH_KV_ID` | ID of the OAuth provider KV namespace |
| `CHATGPT_READ_TOKEN` | Dedicated legacy read-only MCP bridge token, identical in the bridge and resource Workers |
| `ACCESS_TEAM_DOMAIN` | Cloudflare Access team issuer domain, e.g. `https://<team-name>.cloudflareaccess.com` |
| `ACCESS_AUD` | Audience tag of the Cloudflare Access application protecting the authorization route |

## Cloudflare Access setup

1. Create or verify an Access application/policy for the OAuth consent route on `training-center-oauth.listaconcerti.workers.dev/authorize`.
2. Configure an identity provider and an allow policy for your own identity (least privilege).
3. Confirm the application JWT is passed as `Cf-Access-Jwt-Assertion` to the Worker.
4. Copy the Access team issuer domain and the application's AUD tag into the environment secrets above.
5. Keep OAuth protocol discovery, registration and token endpoints reachable as required by the MCP OAuth client. Protect the consent route, not indiscriminately every protocol endpoint.

## Before deployment

- CI validation and Analytics API tests must be green.
- Confirm the OAuth KV namespace exists.
- Confirm Worker service bindings target the intended services.
- Review Cloudflare API token scope and expiry.
- Confirm the existing Garmin sync Worker and D1 write paths remain unchanged.

## Guarded deployment

The deployment workflow is manually gated. It requires the workflow input `confirm=DEPLOY` and all six environment secrets. It requires the KV namespace ID, dedicated bridge token, Access team issuer and Access application audience. It deploys the Auth Worker with these values, configures bridge secrets, deploys the protected Resource Worker, and runs public metadata and unauthenticated-boundary smoke tests. It does not prove a full interactive OAuth authorization or a real authenticated D1 query; those are subsequent acceptance tests.

## Acceptance tests

1. OAuth metadata and resource metadata are reachable.
2. Missing/invalid token is rejected at the protected resource.
3. Access consent route accepts only valid Access JWT assertions.
4. OAuth authorization and token exchange complete in a browser session.
5. MCP `initialize`, `tools/list`, `get_overview`, `get_sync_status`, and `get_catalog` return valid results using the authenticated token.
6. Read-only dataset/activity queries work and no write operation is exposed or attempted.
