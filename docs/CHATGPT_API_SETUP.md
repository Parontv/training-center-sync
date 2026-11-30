# ChatGPT read-only access configuration

## Scope
The Analytics API is read-only and uses a separate Worker secret, `CHATGPT_READ_TOKEN`. It must never reuse the Garmin Sync secret.

## Configure secret (manual Cloudflare action)
1. Open Cloudflare Dashboard -> Workers & Pages -> `training-center-sync`.
2. Settings -> Variables and Secrets.
3. Add a secret named `CHATGPT_READ_TOKEN`.
4. Generate a long random token locally or in a trusted password manager; do not paste it into GitHub, repository files, issues, or ChatGPT.
5. Save and deploy only after reviewing the deployment diff/plan.

Alternatively, from a local trusted terminal using Wrangler, run:
```sh
npx wrangler secret put CHATGPT_READ_TOKEN
```
Paste the token into the terminal prompt, not into command arguments. Never store it in shell history.

## API surface
- `GET /api/v1/overview`
- `GET /api/v1/catalog`
- `GET /api/v1/sync-status`
- `GET /api/v1/activities`
- `GET /api/v1/activities/{id}`
- `GET /api/v1/datasets/{dataset}?from=YYYY-MM-DD&to=YYYY-MM-DD`

All API calls require `Authorization: Bearer <CHATGPT_READ_TOKEN>`. Dataset access is allowlisted, date ranges are bounded and requests are read-only.

## Before deployment
- Validate the deployed Worker URL and D1 binding.
- Confirm live schema and dataset names using safe read-only probes.
- Verify unauthorized requests are rejected.
- Verify no write methods are exposed.
- The OpenAPI server URL now points to `https://training-center-sync.listaconcerti.workers.dev`; confirm it matches the deployed Worker before use.
- Deployment and live-data verification require explicit approval.

## ChatGPT connection
Use the OpenAPI file `openapi/training-center-analytics.yaml` in the supported ChatGPT API/action configuration. Configure the token through its credential/authentication UI, never in the schema itself.


## Security limitations before production
- This branch has no API-level rate limiter yet. Configure Cloudflare rate limiting/WAF on `/api/v1/*` before exposing the endpoint publicly.
- The API bounds individual parsed payloads to 8 KB and page responses to 64 KiB by trimming rows and aligning the next pagination offset. Verify this behavior against live D1 before production use.
- Rotate the dedicated read token periodically and immediately if exposed. Keep it out of query strings, logs and client-side storage.
- OpenAPI is formally linted in CI using Redocly. CI does not replace live-schema or Cloudflare deployment verification.


## Diagnostics page
- `/diagnostics` provides browser-based smoke checks for the API, including authentication and write-method rejection.
- The read token is entered at runtime, kept in page memory only, and cleared by the user; it is not saved in local storage.
- Use only after deployment and when you can safely supply the token. The diagnostics page performs read-only calls.


## MCP protocol bridge (development branch)
A stateless HTTP MCP bridge is implemented at `POST /mcp`, protected by the same dedicated `CHATGPT_READ_TOKEN` Bearer secret. It exposes only six read-only tools: overview, catalog, sync status, activity listing, activity detail, and bounded allowlisted dataset queries. It delegates requests to the existing Analytics API; no Garmin sync/write tool is exposed.

**Important:** this bridge currently uses direct Bearer authentication and does not implement OAuth authorization-server discovery, dynamic client registration, consent/login, PKCE authorization, or token issuance. Therefore it is not yet ready to connect through ChatGPT's OAuth-based MCP setup UI. Do not deploy or expose it publicly until the OAuth compatibility layer or an authentication mode supported by the client has been implemented and verified. Protocol tests are added, but live tests and CI remain pending.


## OAuth implementation plan (MCP connection)

Direct bearer-token MCP is not suitable for the ChatGPT OAuth connection UI. The implementation target is MCP's OAuth 2.1 authorization flow, using Cloudflare's maintained `@cloudflare/workers-oauth-provider` library (v1), rather than hand-rolling token, PKCE, client registration, discovery, and validation logic.

### Proposed split
- **Resource Worker:** the existing `training-center-sync`, exposing only the six read-only tools. Replace direct bearer-token checks on `/mcp` with token validation against the authorization Worker through a Cloudflare Service Binding; keep the Analytics API independently protected.
- **Authorization Worker:** a separate Worker using `OAuthAuthorizationServer`, bound KV storage for grants/tokens, an issuer/resource binding to this MCP URL, and an authorization page that authenticates the user and explicitly displays client, host, and requested scopes before consent.
- **Identity/login:** choose a configured identity provider (Cloudflare Access One-time PIN or an external OIDC provider) and set its secrets in Cloudflare, never GitHub. Do not invent a static shared-password or insecure token exchange.
- **Scope:** read-only scopes only. Reject write scopes; tokens must be resource-bound and short-lived/refresh behavior follow the provider library defaults and documented configuration.

### Deployment gates
1. Review the provider library API against its current documentation and build/test the two-worker setup.
2. Create and bind KV and Service Binding in Cloudflare, configure issuer/resource URLs and identity-provider secrets.
3. Deploy only after explicit user approval; verify protected-resource and authorization-server metadata, consent, PKCE, token exchange/refresh/revocation, wrong-resource rejection, and unauthenticated 401 metadata discovery.
4. Test ChatGPT connection and all six read-only tools against live D1. Never use live D1 writes.

No OAuth credentials, KV namespace, Access IdP, or Service Binding have yet been configured. This is a genuine external prerequisite, not something repository-only code can silently complete.


## OAuth worker prototype
Two non-production workers have been added under `oauth/auth-server` and `oauth/resource-worker`. The authorization worker uses Cloudflare Access JWT assertions for user identity and grants only `mcp:read`; the resource worker verifies token/resource/scope and proxies through Service Bindings to the legacy MCP endpoint.

**Access policy requirement:** Protect the interactive `/authorize` route with a Cloudflare Access application and policy, but leave OAuth discovery, token, revocation and client-registration endpoints reachable without Access browser challenges. The Worker itself verifies Access JWT signature, issuer and audience on authorization requests. This must be configured and tested in Cloudflare before deployment.

Prototype is not deploy-ready: the package/API build and tests, account KV ID, Access audience/team domain, resource bindings and secrets are placeholders/unconfigured. Do not deploy until the end-to-end checks are completed.
