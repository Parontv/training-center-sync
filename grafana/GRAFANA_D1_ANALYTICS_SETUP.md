# Training Center Garmin Analytics for Grafana

This dashboard reads Garmin history from the existing Cloudflare D1 database through the authenticated, read-only Worker API. It does not read Excel and does not create a second database.

## Architecture

Grafana Cloud -> Infinity datasource (backend parser) -> `/insights-data` -> allowlisted SQL queries -> Cloudflare D1 (`storico_garmin`).

D1 remains the source of truth. The Worker token is stored only in the Grafana datasource's secure HTTP header configuration.

## Setup

1. In Grafana Cloud, create or reuse the Infinity datasource with UID `training-center-d1`.
2. Set its base URL to `https://training-center-sync.listaconcerti.workers.dev`.
3. Configure the secure custom header `Authorization: Bearer <SYNC_BEARER_TOKEN>`. Never put the token in dashboard JSON, a URL, a variable, Git, or panel query.
4. Configure the allowed host `https://training-center-sync.listaconcerti.workers.dev`.
5. Import `grafana/dashboards/training-center-analytics.json`.
6. Use the dashboard time picker. Infinity's backend macros `${__timeFrom:date:YYYY-MM-DD}` and `${__timeTo:date:YYYY-MM-DD}` pass the selected time range to the Worker.

## Read-only API

The dashboard uses these allowlisted metrics:

- `activities`
- `daily`
- `sleep`
- `hrv`
- `weight`
- `vo2`
- `overview` for the six summary counters

Each historical query uses `from` and `to` dates derived from Grafana's selected time range. The API returns at most 1,000 rows per metric request; choose a narrower Grafana time window if the response reports truncation. No D1 credentials are placed in Grafana. Grafana calls the Worker, and the Worker uses its bound D1 connection.

## Security and operations

- Keep the Grafana stack private and require MFA.
- Use the Infinity backend parser, not a browser-side parser, for authenticated API calls.
- Store the bearer token only in the datasource's secure header field.
- Do not enable public dashboards or anonymous access.
- The API is read-only and uses fixed, allowlisted SQL statements with parameterized date bounds.
- No Garmin sync, D1 schema, or production secrets are changed by importing this dashboard.

## Important distinction

The existing `/dashboard-data` endpoint remains useful for archive inventory and data-quality overview. Historical health and training panels should use `/insights-data`, which reads the normalized D1 analytics views.
