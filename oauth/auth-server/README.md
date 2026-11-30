# Training Center MCP OAuth authorization Worker

This Worker is the authorization server for the read-only Garmin MCP connection.

## Architecture and trust boundary
- OAuth issuer: `https://training-center-oauth.listaconcerti.workers.dev`
- Protected resource: `https://training-center-mcp-resource.listaconcerti.workers.dev/mcp`
- Scope granted and advertised: `mcp:read` only. No refresh/offline scope is advertised or granted; the authorization flow must not grant write or sync scopes.
- Cloudflare Access JWT assertions are validated at the consent route (`/authorize`) using the configured issuer, JWKS and audience.
- OAuth Provider storage is bound to the `OAUTH_KV` namespace.

## Deployment prerequisites
1. From this directory, authenticate Wrangler locally (`npx wrangler login`). Create the KV namespace using `npx wrangler kv namespace create OAUTH_KV` and copy the returned ID into `wrangler.toml`, replacing the placeholder. Do not send the ID or secrets into chat.
2. Create a KV namespace for OAuth state/token storage. Set its real ID in `wrangler.toml` (or use a Wrangler environment override). Do not use the placeholder ID.
3. Deploy the OAuth Worker using `npx wrangler deploy` and confirm the canonical issuer hostname.
4. Configure Cloudflare Access for the intended identity provider and policy. Configure the exact team issuer domain and JWT audience in Worker vars.
5. **Review the Access boundary carefully:** the Access application must not block MCP OAuth discovery, token exchange, or client registration endpoints needed by the MCP client. The consent route must authenticate the human via Access, while public OAuth protocol endpoints remain reachable as required by the OAuth client flow. Verify this using discovery and an actual browser authorization flow, not assumptions.
6. Configure `ACCESS_TEAM_DOMAIN` (team issuer URL, not the application hostname) and `ACCESS_AUD` (the Access application audience tag).
7. Confirm that the OAuth provider endpoints, dynamic client registration/client metadata and authorization-server metadata are reachable on the canonical hostname.
8. Deploy only after CI passes and the Resource Worker is configured.

## Consent
The consent UI identifies the signed-in user and the MCP client and grants only `mcp:read`. User identity is taken from a verified Cloudflare Access JWT, never from form input. The consent handle is browser-bound and single-use.

## Readiness checklist
- [ ] KV namespace ID replaced and namespace exists
- [ ] Canonical issuer/resource URLs confirmed
- [ ] Access team issuer and audience configured
- [ ] Access policy and identity-provider flow tested
- [ ] OAuth metadata/discovery reachable
- [ ] Registration/token/authorization endpoints tested
- [ ] Consent, denial and callback tested
- [ ] Token issuance and validation tested
- [ ] No secrets or tokens in logs, repository, or chat

This Worker is a scaffold until these checks pass. No production deployment is implied by repository changes.
