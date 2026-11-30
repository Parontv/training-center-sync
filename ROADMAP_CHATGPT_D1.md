# Operational roadmap: ChatGPT direct access to Garmin D1

## Objective
Provide ChatGPT with a secure, stable, read-only API for querying the historical Garmin archive in Cloudflare D1 `storico_garmin`. Keep Garmin Sync functioning. Historical backfill is finished and is no longer operationally needed. Grafana is deferred.

## Phase 1 — Static audit (source review complete; live validation pending)
- Worker: `training-center-sync`, D1 binding `DB`.
- Source: `src/index.js` monolithic Worker.
- Historical cron `*/3 * * * *` and its backfill handler were removed in the development branch.
- Development branch retains `0 10,11 * * *` and the Rome-noon daily-sync guard; production remains unchanged until deployment.
- Confirmed in code: `0 10,11 * * *` invokes `runScheduledDailySync()`, with Rome noon guard, and calls `runSync()` for the previous Rome date. This is the daily Garmin sync to preserve.
- Manual `POST /sync` is separately protected by `SYNC_BEARER_TOKEN` and uses a rolling sync.
- `/backfill`, status monitoring/UI, and status payload currently contain backfill-specific logic.
- Static audit only: production configuration, live cron execution and live D1 coverage have not been independently verified.

## Phase 2 — Remove backfill operational path (implemented in PR branch; deployment/live verification pending)
- Remove the backfill cron trigger and its scheduled handler path.
- Remove backfill-only route/UI controls and status/cursor dependencies where safe.
- Preserve archive data, tables, daily sync, manual sync, locks needed by sync, and export/read routes.
- Update README and status endpoint to describe the ongoing sync, not backfill.
- Avoid deleting historical rows or performing D1 migrations.
- Backfill retirement and cron preservation implemented in the development branch; CI run #14 passed for commit `6517971`; subsequent API hardening commits are awaiting their CI run.

## Phase 3 — Stabilize Garmin Sync (static review/tests in progress; live operation untouched)
- Review/strengthen lock handling, error reporting, freshness, retry behavior, duplicate prevention and dataset completeness.
- Add tests and diagnostics; do not make live changes without deployment approval.

## Phase 4 — D1 schema/metric catalog (static catalog drafted; live schema validation pending)
- Verify schema, dataset meaning, units, coverage and missing data.
- Classify metrics CORE/SECONDARY/EXPERIMENTAL.

## Phase 5 — Analytics API contract (draft contract and OpenAPI created)
- Define stable versioned read-only endpoints, filters, date/range bounds, pagination, response shapes, coverage and error contract.

## Phase 6 — Implement API (initial implementation created; review and test hardening ongoing)
- Parameterized queries, allowlists, bounded requests, normalization and correct complete-window aggregation.
- No arbitrary SQL and no mutation routes.

## Phase 7 — Security and OpenAPI (token guard, bounds, tests and setup guide drafted)
- Initial CI run passed on commit `1745c28`; expanded tests and boundary fix are being added, requiring a fresh CI run.
- Separate `CHATGPT_READ_TOKEN`; never reuse Garmin or sync secrets.
- Tests for auth, query bounds, pagination, leakage, mutation attempts and OpenAPI validation.

## Phase 8 — ChatGPT connection
- Configure a supported OpenAPI-based ChatGPT connection; verify authentication and tool discovery.

## Phase 9 — End-to-end verification
- Validate real queries against D1 source-of-truth queries, including activities, detail, weight, sleep, HRV, HR, steps and confirmed fitness metrics.
- Live tests/deployment require explicit authorization and credentials.

## Phase 10 — Training Center workflow
- Reusable direct-data analysis, comparisons, recovery, trends and training planning.

## Guardrails
- Repository-only work and tests may proceed.
- No production deployment, D1 mutation, destructive schema operation, or live Garmin changes without explicit approval.
- Never claim live validation without evidence.
- Grafana is deferred and not a dependency.


## Current checkpoint (2026-11-30)
- CI run #11 passed for commit `68a0c52`; regression-test commit `2441d12` is newer and its CI result must be checked.
- Added safe handling of malformed JSON in activity-detail payloads and a regression test.
- API setup instructions drafted; actual Worker URL, secret and deployed API verification remain external prerequisites.
- No production changes have been applied.

- API route-parameter decoding now returns controlled 400 errors on malformed percent-encoding; regression test added. Run #14 passed; a further malformed-dataset-encoding regression test was added after it and is awaiting CI.


## Checkpoint update (2026-11-30, continued)
- CI runs #17, #18 and #19 passed for API path-encoding hardening/regression coverage and checkpoint changes.
- Static Worker source review confirms no `/backfill` route, `*/3` cron, or `runScheduledSync` handler remains. Daily cron and manual Sync path are retained in the development branch.
- Removed obsolete backfill wording from read-only dashboard labels/help text.
- Remaining work before live phases: deeper API/contract review, live D1 schema verification, deployment and end-to-end testing (deployment/credentials require explicit authorization).


# Operational completion roadmap (execution order)

This roadmap is the execution checklist. Work proceeds sequentially, completing all repository-only work before requesting any production access.

## Gate A — Finish local/repository engineering
- [x] A1: Static end-to-end API review completed (SQL/allowlist/date filtering/pagination/response parsing); live schema still pending (SQL correctness, allowlisted tables/columns, date filtering, pagination, aggregate semantics, response shape and JSON parsing).
- [x] A2: Payload minimization applied: normalized raw_json excluded and individual payload cap 8 KB; total response-size/live validation still pending: omit or safely redact raw Garmin JSON and sensitive fields; cap response sizes and document limits.
- [x] A3: Tests cover auth, route encoding, JSON parsing, payload bounds, total response-byte budget and pagination/date rejection; remaining coverage gaps (aggregation semantics and empty dataset cases) still need implementation, inclusive/exclusive date semantics, empty datasets, null/malformed records, response caps, token validation and method/route handling.
- [x] A4: OpenAPI reviewed and expanded for endpoints, parameters, auth and response/error descriptions; formal YAML lint and live contract validation pending; validate syntax/schema and make every operation, auth scheme, parameter, response and error contract consistent.
- [ ] A5: Add security review checklist: credential scope, token rotation, throttling/abuse limits, no-store, safe error messages, logs, CORS/action compatibility, secret leakage.
- [x] A6: CI run #33 succeeded for branch checkpoint 0909f2f; additional edits trigger new runs as applicable; repair regressions until green.
- [x] A7: README/setup/catalog reviewed and updated in branch; static catalog explicitly distinguishes live verification and checkpoint roadmap; verify no stale backfill references remain in active UI/docs/config.
- [ ] A8: PR review in progress; draft PR remains open and merge/deploy prohibited without approval; keep changes isolated and non-destructive.

## Gate B — Merge-ready review
- [ ] B1: Check latest CI, review PR #13 diff, resolve comments and ensure branch is merge-ready.
- [ ] B2: Confirm production safeguards and the daily Garmin sync configuration are unchanged in the intended release.
- [ ] B3: Obtain explicit user approval to merge/deploy. No deployment occurs without approval.

## Gate C — Cloudflare production configuration (approval/user action required)
- [ ] C1: Confirm actual Worker URL and deployment environment.
- [ ] C2: Create and securely configure a dedicated CHATGPT_READ_TOKEN secret; do not expose it in chat, repo, logs or OpenAPI.
- [ ] C3: Deploy approved API changes (explicit authorization required).
- [ ] C4: Verify deployment identity/version and health without altering D1 data.

## Gate D — Live, read-only D1 validation
- [ ] D1: Validate actual table/schema placement and dataset names using authenticated read-only endpoints.
- [ ] D2: Verify coverage, units, timestamps, completeness and metric semantics; mark unknown/unsupported metrics clearly.
- [ ] D3: Cross-check API outputs against read-only source-of-truth queries, using bounded windows.
- [ ] D4: Test authentication failure, unsupported paths, bounds, write methods, error handling and payload minimization against live API.
- [ ] D5: Document verified endpoints and limitations; correct implementation/OpenAPI if discrepancies appear (then CI and reapproval for deployment).

## Gate E — ChatGPT connection
- [ ] E1: Replace OpenAPI server placeholder with the verified Worker URL and publish final schema.
- [ ] E2: Configure a supported ChatGPT API connection/action using the dedicated secret.
- [ ] E3: Verify tool discovery and authenticated calls for overview, activities, activity detail, sync status and confirmed metric datasets.
- [ ] E4: Verify pagination, date filtering, error responses and bounded query behavior.

## Gate F — Training Center acceptance
- [ ] F1: Run acceptance queries for recent activities, a chosen activity, steps, heart rate, sleep, HRV, weight and VO2max where available.
- [ ] F2: Produce a data quality/freshness/coverage report and list unavailable or experimental metrics.
- [ ] F3: Define reusable analysis workflows for activity analysis, trends, recovery and training planning.
- [ ] F4: Acceptance checklist completed and project declared complete.

## Explicit blockers and safety
Only Gates A and parts of B can be completed autonomously in repository context. Production credentials, secret creation, deployment, merge approval, live verification and ChatGPT connection require explicit authorization and/or user-side configuration. No live D1 mutations, destructive migrations, or changes to Garmin sync.


## Gate A execution checkpoint (2026-11-30)
- [x] Static payload privacy review identified unbounded/raw JSON exposure risk in activity-detail and dataset responses.
- [x] Analytics API updated to omit normalized activity raw_json from detail query and parse dataset payload JSON into `data` rather than returning raw_json string.
- [x] Individual JSON payloads larger than 24,000 bytes now return a truncation marker; catalog limits updated.
- [x] Added regression tests for payload bounding/parsing and normalized activity raw_json exclusion.
- [x] OpenAPI descriptions updated for payload bounds/minimization.
- [ ] CI validation for these latest changes (latest run pending).
- [ ] Continue contract/security review and improve tests; this checkpoint is not a deployment or live validation.


## Gate A — API payload and contract review update
- [x] Lower per-record payload exposure cap from 24 KB to 8 KB; larger payloads are represented by a truncation marker.
- [x] OpenAPI descriptions and catalog limit aligned with the implementation.
- [x] Added malformed dataset JSON test and API cap assertions.
- [ ] CI validation for latest changes pending.
- [ ] Remaining static review: schema consistency, contract completeness, and release checklist.


### CI regression repair
- [x] Latest CI surfaced an incorrectly constructed test boundary (365-day difference was within the accepted range). The test was corrected to exceed the 366-calendar-day policy; implementation unchanged. Awaiting CI on the corrected test and latest contract changes.


## Gate A final static review checkpoint (2026-11-30)
- CI #33 succeeded on branch checkpoint `0909f2f31fb538bd270c24b7999668f811b0c8b9`.
- Static code review: GET-only API, bearer token, allowlisted dataset names, parameterized SQL, pagination and date bounds, no-store responses, safe malformed JSON and malformed route encoding handling, bounded individual payloads.
- Remaining static work: formal OpenAPI YAML validation, additional tests for empty datasets and full aggregate semantics, total-response byte bounding, and abuse/rate-limit strategy. Static API is not certified production-ready until these are resolved.
- Live schema, deployment and end-to-end checks remain blocked by external authorization/credentials.


## Gate A additional verification (2026-11-30)
- [x] CI #34 succeeded on commit `170c009dcb15c985f1bf025cdf07fb00e4b91b90`, including empty dataset and database-unavailable tests.
- [x] Production security prerequisites documented: rate limiting/WAF, total page-byte budget and formal OpenAPI validation remain outstanding.
- [ ] Gate A cannot be declared fully closed until those remaining items are implemented or deliberately accepted with documented rationale.


## Gate A additional work (continued)
- [x] Implement 64 KiB aggregate response cap for paginated row payloads; rows are trimmed and `responseTruncated` is set when the cap is reached.
- [x] Add regression test for aggregate response cap.
- [x] Add CI workflow to validate the OpenAPI contract using swagger-cli alongside Node tests.
- [ ] Verify CI results and revise until green.


## Gate A follow-up checkpoint (2026-11-30)
- [x] Response byte-budget truncation now aligns nextOffset with the number of rows actually returned, preventing pagination cursor skips when the 64 KiB response budget trims rows.
- [x] Added regression test for pagination offset alignment after aggregate truncation.
- [x] CI passed (test and OpenAPI validation) on latest checkpoint.
- [x] PR #15 diagnostics branch synchronized with the latest API implementation and regression tests.
- [ ] Cloudflare Build failure on diagnostics PR remains uninvestigated at provider build-log level; GitHub check has no annotations. No deployment performed.


## Stato aggiornato (2026-11-30, verifica PR diagnostica)
- PR #13: branch API/roadmap ancora draft; non mergeato e non deployato.
- PR #15: pagina diagnostica con token temporaneo in memoria e test read-only; ramo ancora draft.
- Il workflow test in PR #15 ora ha trigger pull_request senza restrizione sul branch target, ma GitHub Actions non mostra ancora run associati al branch. Da verificare.
- Cloudflare Preview Build PR #15 ha fallito (commit 419b1c3, build 430f9759-d14b-4ebd-b285-9ba2ebfdb1f7); log accessibili solo dalla dashboard Cloudflare e non disponibili tramite connettore GitHub.
- PR #15 risulta mergeable=false/dirty rispetto al branch base PR #13; sincronizzazione/rebase da risolvere.
- Nessun deploy o cambiamento D1/Sync live.


## Gate A security review follow-up (2026-11-30)
- [x] Credential separation and token-handling constraints documented: CHATGPT_READ_TOKEN must remain a Worker Secret, never in OpenAPI or source.
- [x] API response privacy reviewed: no-store, bounded payloads and parameterized/allowlisted read-only queries are present in code.
- [x] README now documents production WAF/rate-limit requirement and logging hygiene.
- [ ] Edge throttling/WAF rules remain configuration work in Cloudflare and cannot be verified from repository access.
- [ ] CORS/action compatibility and live token rotation remain unverified until deployed; no permissive CORS policy added without a defined client need.
- [ ] PR #15 Cloudflare preview build logs remain inaccessible via GitHub tools; merge-base conflict also remains unresolved. Avoid blind branch merging that could overwrite API hardening.


## Diagnostics branch consolidation (2026-11-30, follow-up)
- [x] PR #15 diagnostics branch reset/rebased onto latest PR #13 head to remove stale ancestry and conflict; PR is open again and currently reports mergeable=true.
- [x] Restored diagnostics module, route, regression test, and unrestricted pull_request trigger on the consolidated branch.
- [ ] GitHub Actions run discovery for the diagnostics branch currently returns zero runs; cannot claim CI pass.
- [ ] Cloudflare build/provider preview still needs diagnosis from Cloudflare build logs (previous failure is not reproduced/diagnosed yet).
- [ ] Gate C/D/E still require deployment and live D1 verification; no merge or deployment performed.


## Consolidation checkpoint (2026-11-30, final continuation)
- [x] PR #15 diagnostics changes (module, `/diagnostics` route, regression test, CI trigger) merged by squash into the PR #13 feature branch, not into `main`.
- [x] Diagnostics branch merge commit: `b477ff6c57f936617f080233a40fc78d3ee3437c`.
- [x] CI on the consolidated feature-branch head: Analytics API tests run #54 and formal API validation run #12 started; awaiting completion.
- [ ] Cloudflare provider build failure still requires dashboard build logs to identify cause; no production deployment.
- [ ] Gate C/D/E remain external: deployment, live D1 verification, and ChatGPT connection.


## MCP bridge work (2026-11-30)
- [x] Add stateless POST `/mcp` protocol bridge on development branch.
- [x] Expose only read-only tools for overview/catalog/sync-status/activities/activity-detail/allowlisted datasets.
- [x] Delegate tool execution to existing analytics API and its limits/auth protections.
- [x] Add protocol/auth/tool-list/bridge tests.
- [x] Document the current authentication limitation.
- [x] Run CI and repair issues; MCP test workflow and OpenAPI validation both passed for checkpoint `25c48fc898b0e14af7cb213964347b6a9247eae6`.
- [ ] Implement OAuth discovery, dynamic client registration, authorization/consent, PKCE, and token issuance compatible with ChatGPT MCP client; do not assume direct bearer auth is accepted by the UI.
- [ ] Review MCP spec compatibility and transport/session/notification semantics.
- [ ] Deployment and live connection remain explicitly gated; no production changes made.


## MCP transport hardening (2026-11-30)
- [x] Require JSON content-type and supported JSON/SSE Accept headers on MCP POST.
- [x] Require initialization protocol-version parameter and handle notifications without response IDs.
- [x] Add transport-validation tests.
- [ ] Verify latest CI results for this checkpoint.
- [ ] OAuth is still not implemented: metadata discovery, dynamic client registration, authorization UI/consent, PKCE validation, code/token storage, revocation, and token issuance. This needs a dedicated design and tests; don't deploy as OAuth-ready.


## MCP test repair and CI checkpoint (2026-11-30)
- [x] Repair test request helper to include headers consistently and preserve auth header behavior.
- [x] Repair MCP Content-Type test so Accept header is present and the test isolates content-type validation.
- [x] Node test workflow succeeded on commit 5202e25338170331b72b338b4e3c1922661dedff (run #70).
- [x] OpenAPI validation succeeded on the same commit (run #29).
- [ ] OAuth-compatible authorization-server design and implementation remain required before deployment or ChatGPT connection.
- [ ] Cloudflare live build/deployment, D1 verification, rate limiting, and live connection tests remain gated and unperformed.


## OAuth design checkpoint (2026-11-30)
- [x] Confirmed current Cloudflare-maintained `@cloudflare/workers-oauth-provider` v1 approach for MCP OAuth 2.1: dedicated authorization Worker and MCP resource Worker, token validation via Service Binding.
- [x] Documented proposed split, read-only scope policy, consent requirements, identity-provider choices and explicit deployment gates in `docs/CHATGPT_API_SETUP.md`.
- [ ] Implement and test OAuth authorization/resource server split and metadata endpoints.
- [ ] Configure Cloudflare KV, Service Binding, issuer/resource URLs and identity provider. These are account-side prerequisites and cannot be provisioned through repository GitHub access.
- [ ] Deploy only after explicit approval and verify OAuth flow, token resource binding and read-only MCP tools live.


## OAuth implementation readiness review (2026-11-30)
- [x] Rechecked current Cloudflare MCP OAuth documentation: v1 split API supports authorization Worker and resource Worker; resource metadata (RFC 9728) is published by `OAuthResourceServer`; token validation can be performed through Service Binding; Client ID Metadata Documents and older DCR clients are supported.
- [x] Latest branch CI confirmed: Analytics API validation run #33 and Analytics API tests run #75 succeeded on commit `543c93b57669eba7ed2f111fca74404352526ce0`.
- [ ] Next coding tranche: isolate MCP dispatch from the main Worker, implement OAuth resource-server wrapper with `mcp:read` scope enforcement and token resource binding, add test coverage for missing/invalid token, wrong audience/resource, insufficient scope, metadata discovery and authenticated calls.
- [ ] Authorization worker tranche: consent-page security and authenticated upstream identity, provider configuration, grant/token storage, revocation and tests.
- [ ] No deployment or production modifications. Provider secrets, KV and Service Binding remain account-level setup and must not be placed in Git.


## OAuth code tranche checkpoint (2026-11-30)
- [x] Added auth Worker scaffold `oauth/auth-server`: Cloudflare Workers OAuth Provider v1, Client ID Metadata Documents, DCR compatibility endpoint, KV binding placeholder, read-only `mcp:read` scope, browser-bound consent handle and Access JWT validation (signature/issuer/audience via jose).
- [x] Added OAuth resource proxy Worker scaffold `oauth/resource-worker`: resource metadata, token validation via auth Service Binding, scope enforcement, and forwarding to existing MCP endpoint via Service Binding.
- [x] Added separate Wrangler/package/setup files for the two Workers; configuration points at planned workers.dev names.
- [ ] Correct external routing and Access policy: Access should protect only the interactive `/authorize` path; OAuth discovery/token/revocation/register endpoints must remain reachable by MCP clients. Validate routing and policy before deployment.
- [ ] Install/build/test the new Worker packages, validate the actual provider library API, implement resource/service binding tests and security cases, and fix errors.
- [ ] Configure KV, Access application/policy/IdP, the read token as Worker secrets, Service Bindings and deploy. These remain unconfigured account-side tasks; no deploy performed.
- [ ] OAuth resource proxy is not yet wired to main Worker or tested live; this checkpoint is scaffolding, not connection-ready.
