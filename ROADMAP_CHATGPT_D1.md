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
