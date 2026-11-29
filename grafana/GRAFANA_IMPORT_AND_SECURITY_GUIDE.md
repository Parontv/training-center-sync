# Grafana dashboard scaffold (import and configure)

This scaffold is deliberately panel-empty until API/schema and Infinity query semantics are verified.

## Import
1. Grafana: Dashboards > New > Import.
2. Upload `training-center-dashboard-scaffold.json`.
3. Save under a folder with restricted access.

## API contract
- Base URL: Worker `https://training-center-sync.listaconcerti.workers.dev`
- Read-only endpoints: `/training/summary?from=YYYY-MM-DD&to=YYYY-MM-DD`, `/training/catalog`.
- Auth: use a dedicated `GRAFANA_READ_TOKEN` secret and configure the Infinity datasource to send it as `Authorization: Bearer <token>`. Do not place token values in dashboard JSON, panel query text, or Git.
- Max window for summary API: 400 days.

## Verification required
The endpoint contracts are static-reviewed only. Confirm deployed route, token gate, schema/field semantics, and Infinity datasource JSON parsing against live D1 before adding panels. Dashboard panel queries must consume returned JSON and not use arbitrary SQL.
