# OAuth protected MCP resource Worker

This Worker validates OAuth bearer tokens for the MCP resource and proxies accepted calls to the existing `training-center-sync` Worker over a Cloudflare Service Binding.

## Trust boundary
- MCP resource URI: `https://training-center-mcp-resource.listaconcerti.workers.dev/mcp`
- Authorization server: `https://training-center-oauth.listaconcerti.workers.dev`
- Required scope: `mcp:read`
- Resource-server OAuth validation is delegated through the `AUTH_SERVER` service binding.
- The proxy replaces the client OAuth token with a separate legacy `CHATGPT_READ_TOKEN` before calling the legacy MCP handler. This secret is a Worker secret and must never be exposed to the client or committed.

## Setup
1. From each Worker directory, use Wrangler authenticated locally (`npx wrangler login`) and never paste credentials into chat.
2. Confirm the Auth Worker is deployed and its canonical issuer is correct.
2. Confirm the `AUTH_SERVER` Service Binding name and entrypoint (`AuthServer`) match the deployed Auth Worker.
3. Confirm `LEGACY_MCP` points to the deployed `training-center-sync` Worker.
4. Set `CHATGPT_READ_TOKEN` as a secret in this Worker and in the sync Worker, with the same value. Use a dedicated token, rotate it if it has been exposed, and do not paste it into chat or logs.
5. Confirm resource metadata uses the exact canonical MCP resource URI and authorization server URI.
6. Verify metadata discovery, invalid token rejection, wrong resource/audience rejection, missing scope rejection, and authorized MCP calls end-to-end.
7. Set the same secret locally via `npx wrangler secret put CHATGPT_READ_TOKEN` in both `oauth/resource-worker` and the sync Worker directory (enter the secret only in the terminal prompt). Do not use a secret copied into repository files.
8. Verify the proxy only forwards MCP POST requests and the MCP handler enforces read-only tool allowlisting.
9. Test all six tools and date/pagination bounds using actual Garmin data after deployment.

## Readiness checklist
- [ ] Auth Worker canonical issuer and binding validated
- [ ] Resource metadata reachable
- [ ] Resource URI consistent across metadata and Auth Worker
- [ ] Service bindings target the intended deployed Workers
- [ ] Dedicated legacy MCP secret configured on both Workers
- [ ] OAuth token accepted, invalid token rejected
- [ ] `mcp:read` scope enforced
- [ ] Tool discovery and calls tested
- [ ] No D1 writes attempted

This Worker is not production-ready until live checks pass. Deployment and secret configuration are separate from repository work.
