# Training Analytics Phase A: API audit & hardening plan

Date: 2026-11-29
Branch: feat/training-analytics-audit-phase-a
Scope: repository-only review. No production deployment or live D1 reads.

## Findings

### Existing read-only endpoints
- `/dashboard-field-values`: bounded raw scalar extraction (limit max 5000), exact JSON fullkey.
- `/dashboard-field-coverage`: per-field metadata, but coverage is based on distinct dates and may not equal row coverage.
- `/dashboard-metrics`: generic numeric aggregation, bounded record scope, max 2000.
- `/dashboard-record-dates`, `/dashboard-records`: record inspection.
- `/dashboard-schema`: broad `json_tree` catalog query; potentially expensive on a full archive.
- `/analytics-capabilities`, `/analytics-view-status`: diagnostic checks.

### Important correctness issue
The current `/dashboard-metrics` implementation selects the newest N source records in a CTE before aggregation. The `limit` therefore caps source-record rows, not output dates or samples per date. When a dataset contains multiple records per day, or when the selected date range has more source records than the limit, results may be incomplete while the response looks like a normal time series. It also does not report that the record cap excluded data.

### API consistency/authentication
- Analytics routes use `requireReadAuth`, which accepts `GRAFANA_READ_TOKEN` or falls back to `SYNC_BEARER_TOKEN`. A separate read-only token is preferable.
- Some other dashboard routes use direct `SYNC_BEARER_TOKEN` checks; consolidate them before expanding API surface.
- `/dashboard-record-dates` currently reads from `garmin_records` only.
- `/dashboard-schema` performs whole-table JSON tree scans; avoid invoking it repeatedly in routine analysis.
- No arbitrary SQL endpoint exists, which is good and should remain a security invariant.

## Phase A acceptance criteria
1. Separate analytics authentication secret is supported.
2. All analytics endpoints use the same auth helper.
3. Source tables and dataset names are allowlisted.
4. Date ranges and page sizes are bounded.
5. Metrics responses disclose whether source-row truncation occurred.
6. No write statements are present in analytics route handlers.
7. Unit/contract tests validate auth gate, SQL parameter binding, aggregation allowlist, date validation, and read-only behavior.
8. Live validation remains explicitly marked pending until credentials and production checks are available.

## Proposed next sequence
- A1: contract/static tests for current endpoint invariants and limitations.
- A2: refactor metrics aggregation to avoid silent source-record truncation; include completeness metadata.
- A3: unified analytics auth and bounded query helper.
- B: verified field catalog (semantic names, units, aggregation rules, coverage).
- C: normalized read-only metric contract.
