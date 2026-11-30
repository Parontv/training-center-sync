# Phase F2 · Manual verification procedure

This procedure is required because repository CI cannot validate the live Grafana datasource, secret configuration or deployed Worker.

1. Confirm the Worker has been deployed with the analytics routes and D1 binding.
2. In Cloudflare secrets, configure a dedicated `GRAFANA_READ_TOKEN`; do not reuse the sync token if avoidable.
3. Verify a request to `/training/summary?from=2026-01-01&to=2026-01-07` without auth returns 401; authorized request returns contract `training-summary-v1`.
4. Configure Infinity datasource against Worker base URL and store bearer header in its secure settings.
5. Confirm the datasource UID. Replace the dashboard placeholder `infinity` in imported dashboard datasource references if necessary.
6. In Grafana Explore, test each API query/root before importing or activating the dashboard panels.
7. For daily series, map date to time field and each metric to numeric field. Convert distance metres to kilometres and duration seconds to minutes. Preserve missing days as null.
8. Test date variables with a short range, a boundary date, and a range exceeding 400 days (expect API 400).
9. Validate tables, timezone and permissions. Do not share dashboards publicly while bearer authentication or user data may be exposed.
10. Record test results and only then mark Phase F complete.

## Current limitation
Panel JSON now includes explicit root selectors and field/type mappings. It remains a scaffold until the live Infinity parser, datasource UID, authentication and rendering are verified. It intentionally is not described as operational until datasource query behavior is validated.
