# Phase C · Normalized Training Summary API

## Endpoint
**GET /training/summary?from=YYYY-MM-DD&to=YYYY-MM-DD**

Read-only, authenticated with the shared analytics read-auth helper (prefer the separate GRAFANA_READ_TOKEN). Maximum 400 inclusive calendar days.

## Response contract: training-summary-v1
- range: from, to, days
- units metadata: distance metres, duration seconds, calorie field label, HR bpm
- activities.daily: per-date activity count, distance, duration, calories, average HR mean, maximum HR, and count of activities with a recorded average HR
- activities.byType: activity type frequency breakdown
- dailyRecords.rows: date/dataset/update timestamp metadata only
- dailyRecords.coverage: count, distinct dates, earliest/latest dates
- completeness: bounded-range metadata

## Interpretation limitations
- Daily activity average HR is a simple mean across activities, not duration-weighted. `activities_with_avg_hr` counts activities with a non-null average HR, not individual heart-rate samples.
- No raw Garmin JSON or potentially sensitive examples are returned.
- This endpoint does not yet map/interpret Garmin daily health fields (sleep, HRV, stress, Body Battery, weight, VO2max). Those remain pending private schema/unit verification.
- 400-day cap means consumers should chunk longer periods.
- Static contract tests do not substitute for a live D1 test or Worker deployment.

## Example
GET /training/summary?from=2026-01-01&to=2026-11-29
