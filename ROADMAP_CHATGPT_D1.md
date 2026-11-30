# Operational roadmap: ChatGPT direct access to Garmin D1

## Objective
Provide ChatGPT with a secure, stable, read-only API for querying the historical Garmin archive in Cloudflare D1 `storico_garmin`. Keep Garmin Sync functioning. Historical backfill is finished and is no longer operationally needed. Grafana is deferred.

## Phase 1 — Static audit (started/completed from source review; live validation pending)
- Worker: `training-center-sync`, D1 binding `DB`.
- Source: `src/index.js` monolithic Worker.
- Current cron in `wrangler.toml`: `*/3 * * * *` and `0 10,11 * * *`.
- Confirmed in code: `*/3` currently invokes `runScheduledSync()`, which acquires `garmin_backfill` lock and calls `runBackfill()` (historical cursor).
- Confirmed in code: `0 10,11 * * *` invokes `runScheduledDailySync()`, with Rome noon guard, and calls `runSync()` for the previous Rome date. This is the daily Garmin sync to preserve.
- Manual `POST /sync` is separately protected by `SYNC_BEARER_TOKEN` and uses a rolling sync.
- `/backfill`, status monitoring/UI, and status payload currently contain backfill-specific logic.
- Static audit only: production configuration, live cron execution and live D1 coverage have not been independently verified.

## Phase 2 — Remove backfill operational path (repo changes; no deployment)
- Remove the backfill cron trigger and its scheduled handler path.
- Remove backfill-only route/UI controls and status/cursor dependencies where safe.
- Preserve archive data, tables, daily sync, manual sync, locks needed by sync, and export/read routes.
- Update README and status endpoint to describe the ongoing sync, not backfill.
- Avoid deleting historical rows or performing D1 migrations.
- Backfill retirement and cron preservation implemented in the development branch; CI verification pending on latest commits.

## Phase 3 — Stabilize Garmin Sync
- Review/strengthen lock handling, error reporting, freshness, retry behavior, duplicate prevention and dataset completeness.
- Add tests and diagnostics; do not make live changes without deployment approval.

## Phase 4 — D1 schema/metric catalog
- Verify schema, dataset meaning, units, coverage and missing data.
- Classify metrics CORE/SECONDARY/EXPERIMENTAL.

## Phase 5 — Analytics API contract
- Define stable versioned read-only endpoints, filters, date/range bounds, pagination, response shapes, coverage and error contract.

## Phase 6 — Implement API
- Parameterized queries, allowlists, bounded requests, normalization and correct complete-window aggregation.
- No arbitrary SQL and no mutation routes.

## Phase 7 — Security and OpenAPI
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
