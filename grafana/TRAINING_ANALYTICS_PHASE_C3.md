# Phase C3 · Paginated activity list API

`GET /training/activities?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=100&offset=0`

- Authenticated via read-only analytics auth helper.
- Date range validated, maximum 400 days.
- Limit clamped to 1–200; offset clamped to 1,000,000.
- Returns selected activity summary fields only, no raw detail payload.
- Contract: `training-activities-v1`.

Designed to power a Grafana activity table while avoiding oversized response payloads.
