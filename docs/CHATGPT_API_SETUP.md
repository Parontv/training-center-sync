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

**Important:** the isolated legacy bridge still uses a dedicated internal Bearer secret. The separate OAuth Authorization and Resource Workers wrap it, validate OAuth resource tokens and replace the client token with the internal secret over Service Bindings. The OAuth wrapper is implemented in this branch but not deployed or accepted live. Do not connect ChatGPT until the deployment and interactive acceptance gates pass. Protocol tests are added, but live tests and CI remain pending.


## OAuth implementation status (MCP connection)

Direct bearer-token MCP is not suitable for the ChatGPT OAuth connection UI. The implementation target is MCP's OAuth 2.1 authorization flow, using Cloudflare's maintained `@cloudflare/workers-oauth-provider` library (v1), rather than hand-rolling token, PKCE, client registration, discovery, and validation logic.

### Implemented split
- **Resource Worker:** a dedicated Worker validates OAuth resource tokens through the Authorization Worker Service Binding, requires `mcp:read`, and proxies to the isolated six-tool legacy bridge through a Service Binding. The legacy bridge keeps its separate secret.
- **Authorization Worker:** a separate Worker using `OAuthAuthorizationServer` and KV. Consent requires a verified Cloudflare Access JWT assertion on GET and POST, and the pending consent handle is bound to the same verified subject. Consent grants only `mcp:read`.
- **Identity/login:** choose a configured identity provider (Cloudflare Access One-time PIN or an external OIDC provider) and set its secrets in Cloudflare, never GitHub. Do not invent a static shared-password or insecure token exchange.
- **Scope:** read-only scopes only. Reject write scopes; tokens must be resource-bound and short-lived/refresh behavior follow the provider library defaults and documented configuration.

### Deployment gates
1. CI/unit tests for the provider and two-worker setup are passing; the Access verifier has independent unit tests.
2. Configure and bind KV and Service Binding in Cloudflare, configure issuer/resource URLs, Access policy, issuer and audience values, and dedicated bridge secrets.
3. Deploy only after explicit user approval; verify protected-resource and authorization-server metadata, consent, PKCE, token exchange/revocation, wrong-resource rejection, and unauthenticated 401 metadata discovery.
4. Test ChatGPT connection and all six read-only tools against live D1. Never use live D1 writes.

No OAuth credentials, KV namespace, Access IdP, or Service Binding have yet been configured. This is a genuine external prerequisite, not something repository-only code can silently complete.


## OAuth worker prototype
Two non-production workers have been added under `oauth/auth-server` and `oauth/resource-worker`. The authorization worker uses Cloudflare Access JWT assertions for user identity and grants only `mcp:read`; the resource worker verifies token/resource/scope and proxies through Service Bindings to the legacy MCP endpoint.

**Access policy requirement:** Protect the interactive `/authorize` route with a Cloudflare Access application and policy, but leave OAuth discovery, token, revocation and client-registration endpoints reachable without Access browser challenges. The Worker itself verifies Access JWT signature, issuer and audience on authorization requests. This must be configured and tested in Cloudflare before deployment.

Prototype is not deploy-ready: the package/API build and tests, account KV ID, Access audience/team domain, resource bindings and secrets are placeholders/unconfigured. Do not deploy until the end-to-end checks are completed.
