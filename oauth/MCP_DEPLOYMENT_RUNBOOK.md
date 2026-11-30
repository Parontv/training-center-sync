# MCP OAuth deployment runbook

This is a read-only MCP deployment. It does not modify D1 rows, schema, or Garmin Sync code.

## Prerequisites
Node/npm and Wrangler. Never paste secrets into chat or commit them.

## 1. OAuth KV
From `oauth/auth-server`, create a KV namespace:
```sh
npx wrangler kv namespace create OAUTH_KV
```
Replace the namespace ID placeholder in `wrangler.toml`.

## 2. Deploy Auth Worker
```sh
npx wrangler deploy
```
The consent screen is public and grants only `mcp:read`; it does not authenticate a real-world identity. Apply appropriate abuse controls before production.

## 3. Set legacy Sync Worker bridge secret
Set a dedicated random `CHATGPT_READ_TOKEN` on the existing `training-center-sync` Worker without changing its code.

## 4. Deploy resource Worker
Set the same secret in `oauth/resource-worker`, then deploy. Service bindings are in its Wrangler config.

## 5. Acceptance
- OAuth metadata/consent works
- Invalid token and missing scope rejected
- MCP initialize/tools/list succeeds
- Cross-check bounded read-only queries against D1
- Confirm no write tools or routes exposed
