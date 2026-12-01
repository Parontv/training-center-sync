# ChatGPT direct Garmin MCP connection — completion roadmap

Goal: ChatGPT can answer user questions by securely querying the complete read-only Garmin archive in Cloudflare D1 through the MCP server. The archive and daily Garmin Sync remain unchanged.

## MCP completion sequence
- [x] MCP tool handler implemented (`src/mcp.js`) with read-only tools: overview, catalog, sync status, activity listing, activity detail and bounded dataset query.
- [x] Legacy MCP route integrated in `src/index.js`.
- [x] OAuth Authorization Worker scaffolded (`oauth/auth-server`).
- [x] OAuth Protected Resource Worker scaffolded (`oauth/resource-worker`).
- [x] OAuth Resource Server and AuthServer Service Binding code configured.
- [x] OAuth consent restricted to `mcp:read`.
- [x] Cloudflare Access assertion verification implemented for consent GET/POST (RS256 signature, issuer, audience, expiry, nbf, subject) with same-subject pending-consent binding in KV and unit tests.
- [x] Confirm latest branch and CI checks.
- [x] Remove unsupported `offline_access` scope advertisement; OAuth advertises/grants `mcp:read` only.
- [ ] Configure the KV namespace ID and Cloudflare Access issuer/audience in the guarded deployment environment (required secrets are validated and config placeholders are replaced at deployment time).
- [ ] Review Access policy so OAuth discovery/token endpoints are accessible to the client while the user consent route authenticates the user.
- [ ] Configure the same dedicated legacy MCP bearer secret in the Resource Worker and Sync Worker.
- [ ] Deploy Authorization Worker.
- [ ] Verify OAuth metadata, client registration, consent, denial, token issuance and validation.
- [ ] Deploy Resource Worker.
- [ ] Verify resource metadata and invalid-token/scope behavior.
- [ ] Test end-to-end MCP initialize, tools/list and tools/call for all tools.
- [ ] Connect MCP to ChatGPT and verify tool discovery.
- [ ] Acceptance-test Garmin activities, detail, sleep, HRV, weight, heart rate, steps, VO2 max and other available datasets.
- [ ] Document data coverage, date limits, pagination and payload truncation.

## Safety and release gates
No D1 migrations, writes, archive resets or changes to daily Garmin Sync are part of this MCP work. Repository changes and tests can be completed independently; deployment, secret configuration and live connection validation require the Cloudflare configuration and production release step.
