# Read-only metric query guide

All protected endpoints require `Authorization: Bearer <SYNC_BEARER_TOKEN>`. Keep this header in Grafana datasource secure settings; never in panel JSON or URL parameters.

## Historical numeric metrics

`GET /dashboard-metrics` accepts:
- `source`: `daily_records` or `garmin_records`
- `dataset`: exact dataset name
- `field_path`: exact JSON fullkey (must be validated against schema/coverage)
- `aggregation`: avg, min, max or sum
- `from` / `to`: optional ISO dates (inclusive)
- `limit`: 1–2000 (default 366)

Example (placeholder field path, not a validated Garmin metric):
`/dashboard-metrics?source=garmin_records&dataset=<dataset>&field_path=<validated-fullkey>&aggregation=avg&from=2026-01-01&to=2026-11-25&limit=366`

Response points are date/value/samples. The endpoint currently returns `unit:null` and a warning that numeric aggregation is generic. Do not label units or metric meaning until field coverage and schema are validated.

## Record inspection
- `/dashboard-record-dates?dataset=<dataset>`: read-only available-date coverage.
- `/dashboard-records?dataset=<dataset>&date=YYYY-MM-DD&limit=...`: read-only raw records for one date (limit capped at 200).

## Dashboard design constraints
- `/dashboard-data` is a recent-snapshot endpoint with capped result arrays; dashboard time picker does not filter the API response.
- Use `/dashboard-metrics` for time-range trend panels only after validating exact dataset and field path.
- Do not use raw JSON field paths guessed from Garmin terminology.
- No credentials, private data, deployment, D1 mutation, or Grafana publishing are part of this guide.

## Updated metrics contract (Phase A work in PR #11)

- `/dashboard-metrics` requires both `from` and `to` dates, valid ISO format, ordered and no more than 400 days apart (inclusive).
- Aggregates all matching numeric records within the date window; the former pre-aggregation source-record cap has been removed.
- `limit` caps returned date groups, not source records; max 2000 groups.
- Response coverage includes `completeWithinDateRange` and `rangeDays`.
- This completeness flag means no source-record truncation is applied inside the date window. It does not mean all calendar days have values or that the field semantics/unit have been validated.
- Changes are on PR #11 branch only, not deployed.


## Phase C normalized endpoint

`GET /training/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` returns normalized activity aggregates and daily-record coverage metadata. It is read-only, authenticated, and bounded to 400 days. It does not yet interpret daily Garmin health fields; field semantics and units await private D1 verification. See `grafana/TRAINING_ANALYTICS_PHASE_C_API.md`.
