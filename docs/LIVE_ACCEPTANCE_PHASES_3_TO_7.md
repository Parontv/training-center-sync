# Training Center live acceptance plan

This document is the acceptance checklist for completing phases 3-7 after the read-only OAuth/MCP deployment is available.

## Gate 3 — Live API and D1 acceptance (read-only)
Run with a dedicated read token, never a sync token:
1. `GET /health`: storage health and deployed identity/version.
2. `GET /api/v1/overview`: record counts; compare against direct D1 count queries from an authorized environment.
3. `GET /api/v1/catalog`: supported datasets and limits.
4. `GET /api/v1/sync-status`: latest sync result and freshness.
5. `GET /api/v1/activities?limit=...`: bounded activity listing; verify sort order and pagination.
6. `GET /api/v1/activities/{id}`: summary and bounded detail.
7. `GET /api/v1/datasets/{dataset}?from=YYYY-MM-DD&to=YYYY-MM-DD`: read each approved dataset, bounded dates and pagination.
8. Compare API results with known D1 source-of-truth rows/counts; record timestamps, coverage, units, missing values and truncation.
9. Negative tests: no token, invalid token, unsupported dataset, invalid dates, oversized range, invalid pagination, malformed path encoding, unsupported methods and attempted writes.
10. Verify the API does not expose secrets, full raw payloads beyond documented bounds, or mutation/sync actions.

## Gate 4 — ChatGPT MCP client acceptance
1. Confirm public authorization-server metadata and protected-resource metadata match deployed Worker URLs.
2. Verify client registration/discovery flow supported by the client.
3. Verify browser authorization is protected by Cloudflare Access and consent explicitly grants only `mcp:read`.
4. Verify token issuance and resource/audience binding.
5. Connect from the ChatGPT MCP client using the documented server URL.
6. Verify tool discovery and invoke overview, catalog and sync-status.
7. Invoke list activities and a bounded dataset query.
8. Verify rejection for missing/invalid token, wrong resource, expired token and insufficient scope.
9. Verify revocation and reconnection behavior.

## Gate 5 — Data quality and reusable analytics
Acceptance report should include:
- Data freshness and last successful sync.
- Archive coverage and dataset availability.
- Activity: type, date, distance, duration, HR, elevation/pace where available.
- Sleep, HRV, resting HR, stress, body battery, steps, weight and VO2max where datasets actually exist.
- Missing/duplicate/outlier values, unit consistency and payload truncation.
- Trends and comparisons only when source coverage is sufficient; label estimates and unknowns.

## Gate 6 — Dashboard minimum viable layout
- Overview: last sync, archive coverage, latest activity and freshness indicators.
- Training: recent activities, distance, duration, HR and pace/effort.
- Recovery: sleep, HRV, resting HR, stress and body battery.
- Health metrics: weight, VO2max and steps.
- Data quality: missing data, stale datasets and source/units.
- All metrics must be backed by validated API data; no placeholder values presented as real.

## Gate 7 — Automation acceptance
- Daily/weekly summary only after live data validation.
- Alert on failed/stale sync and unusual data gaps.
- Activity analysis after new activity ingestion.
- Periodic trends report; avoid duplicate reports and alert fatigue.
- Monitoring of CI and OAuth/MCP endpoint health.
- Each automation should state its data source and timestamp.

## Exit criteria
Phases 3-7 are complete only when their live acceptance tests pass, dashboard/analysis outputs use verified data, and monitoring is active. Documentation and CI alone are not live acceptance evidence.
