# MCP OAuth deployment runbook (Cloudflare configuration step)

This runbook deploys the read-only MCP connection. It does not alter D1 rows, schema, or Garmin sync.

## 0. Prerequisites
- Install Node.js/npm and Cloudflare Wrangler.
- Authenticate locally: `npx wrangler login`.
- Never paste secrets into chat or commit them.

## 1. Auth Worker KV
From `oauth/auth-server`:
```sh
npx wrangler kv namespace create OAUTH_KV
```
Copy the returned namespace ID into `wrangler.toml`, replacing `REPLACE_WITH_KV_NAMESPACE_ID`.

## 2. Configure Cloudflare Access
Create an Access application/policy for the OAuth consent flow using your identity provider. Record the team issuer domain and the audience tag. Set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in the Auth Worker `wrangler.toml`. Carefully configure policy so discovery, registration and token protocol routes can be reached as required by the OAuth client while the consent page is protected; validate this in live testing.

## 3. Deploy authorization server
From `oauth/auth-server`:
```sh
npx wrangler deploy
```
Then verify the issuer host and metadata endpoints before proceeding.

## 4. Set legacy sync secret
In the root Worker project, set a dedicated secret (generate it locally; don't reuse Garmin credentials):
```sh
npx wrangler secret put CHATGPT_READ_TOKEN
```
Enter it only at the terminal prompt. Deployment of the sync Worker requires reviewing the production daily sync config first and is a release step, not an automatic change.

## 5. Resource Worker secret and deploy
From `oauth/resource-worker`, enter the same secret at the prompt:
```sh
npx wrangler secret put CHATGPT_READ_TOKEN
npx wrangler deploy
```
Service bindings are declared in its `wrangler.toml`.

## 6. Live acceptance checks
- Discovery and resource metadata are reachable.
- Invalid token, wrong audience and missing scope are rejected.
- MCP initialize and tools/list succeed.
- Test each tool with bounded requests and cross-check results against known read-only D1 data.
- Confirm no mutation/write operations are exposed.
- Only then connect the MCP server to ChatGPT.

Do not expose token values in shell history, screenshots, logs or chat. Resolve errors before proceeding.
