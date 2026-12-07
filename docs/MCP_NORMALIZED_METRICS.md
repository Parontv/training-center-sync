# MCP normalized Garmin metrics

The OAuth-protected MCP server exposes the read-only `query_metrics` tool and `get_metrics_status` readiness check. The readiness check reports which of the six SQL views exist in D1 and, when all are installed, returns each view's row count. It reads only the six curated SQLite views defined in `sql/002_historical_garmin_analytics_views.sql`.

## Supported metrics

| Metric | View | Meaning |
|---|---|---|
| `daily` | `vw_tc_daily_metrics` | Steps, heart rate, calories, intensity minutes, stress, Body Battery, SpO2 and respiration |
| `sleep` | `vw_tc_sleep_metrics` | Sleep duration, stages, score and related measures; source dataset is retained |
| `hrv` | `vw_tc_hrv_daily` | Daily HRV summary and baseline |
| `hrv_summaries` | `vw_tc_hrv_summaries` | Individual dates exploded from Garmin HRV summary arrays |
| `weight` | `vw_tc_weight_measurements` | Individual scale measurements; weight converted from grams to kilograms |
| `vo2` | `vw_tc_vo2_measurements` | VO2 max values using Garmin's actual measurement date |

## Tool arguments

- `metric`: one of the six identifiers above.
- `from`, `to`: required ISO calendar dates (`YYYY-MM-DD`), inclusive.
- `limit`: optional, 1–100 rows (default 50).
- `offset`: optional, 0–10,000 (default 0).

The date range is limited to 366 calendar days. Results include `total`, `rows`, and `nextOffset` for pagination. Responses are bounded by the existing 64 KiB API response budget.

## Data interpretation rules

- Sleep sources `sleep` and `daily_sleep_detail` remain distinguishable; do not merge or deduplicate them automatically.
- Missing sleep duration is omitted by the view, not interpreted as zero.
- HRV daily detail and exploded HRV summaries are separate metrics and must not be conflated.
- Weight is converted from Garmin grams to kg.
- VO2 longitudinal analysis uses `generic.calendarDate` (measurement date), not the archive grouping date.

## Security and deployment

The endpoint is read-only, requires an OAuth-verified MCP context, uses fixed allowlisted view names and parameterized date/pagination values, and does not return raw Garmin JSON. The views must exist in D1 before these metric queries can succeed. If they are absent, the API returns HTTP 503 with `analytics_views_not_deployed` rather than a misleading empty result.

This PR does not apply the SQL migration, modify D1, or deploy a Worker. Apply the views only through a separately reviewed migration and verify them in the target D1 before deploying the MCP code.
