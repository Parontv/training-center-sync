# Historical Garmin archive: data model and import rules

Source reviewed: `training-center-d1-export-v1`, exported 2026-12-07.
This document describes the inspected snapshot, not a guarantee of future Garmin API coverage.

## Snapshot inventory

- `garmin_records`: 43,577 rows, 21 dataset names, 2015-01-01 through 2026-12-06.
- `activities`: 2,400 rows, 2015-11-07 through 2026-11-30.
- `activity_details`: 2,079 rows.
- `daily_records`: 43,372 rows.
- Every raw Garmin payload in this export parsed as JSON.
- No duplicate `(dataset, record_key)` keys in the raw archive.
- No duplicate `(dataset, record_date)` keys in `daily_records`.
- Daily-record keys reconcile to raw archive date/dataset keys in this snapshot.

## Raw dataset counts and coverage

| Dataset | Rows | First archive date | Last archive date |
|---|---:|---|---|
| daily_sleep_detail | 4,357 | 2015-01-01 | 2026-12-06 |
| fitness_age | 4,357 | 2015-01-01 | 2026-12-06 |
| daily_heart_rate | 4,355 | 2015-01-01 | 2026-12-06 |
| food_logs | 4,355 | 2015-01-01 | 2026-12-06 |
| spo2_acclimation | 4,355 | 2015-01-01 | 2026-12-06 |
| body_battery | 4,335 | 2015-01-01 | 2026-12-06 |
| daily_summaries | 3,483 | 2015-01-01 | 2026-12-06 |
| steps | 3,483 | 2015-01-01 | 2026-12-06 |
| sleep | 2,802 | 2015-01-03 | 2026-12-06 |
| stress | 2,517 | 2015-01-03 | 2026-12-06 |
| weight | 1,463 | 2015-01-03 | 2026-12-06 |
| effective_weight_goals | 1,459 | 2015-01-03 | 2026-12-06 |
| daily_hrv_detail | 1,424 | 2022-12-21 | 2026-12-06 |
| hrv | 489 | 2022-12-22 | 2026-12-06 |
| activity_types | 155 | 2015-01-03 | 2015-01-03 |
| vo2_max | 151 | 2015-01-03 | 2026-11-25 |
| activity_workouts | 21 | 2015-01-01 | 2025-10-22 |
| hydration | 10 | 2015-01-03 | 2023-03-05 |
| heart_rate_zones | 3 | 2015-01-03 | 2015-01-03 |
| wellness_activity_summaries | 2 | 2015-01-03 | 2015-01-06 |
| profile_settings | 1 | 2015-01-03 | 2015-01-03 |

## Data-quality findings

- 322 activities have no matching `activity_details` row; one detail row has no matching activity row. Preserve both sides and investigate availability, do not delete.
- 44 activities have no distance, 9 have no calories, and 208 have missing average or maximum heart rate. Nulls remain null.
- `sleep` and `daily_sleep_detail` overlap and can contain repeated dates. Keep source dataset and record key; do not merge by date without a deterministic rule.
- In the sleep payloads checked, `sleepTimeSeconds` is consistent with deep + light + REM sleep (within 60 seconds). `awakeSleepSeconds` is a separate interval and must not be added to sleep duration.
- The `hrv` endpoint stores arrays of daily summaries; `daily_hrv_detail` stores a per-day summary object. Keep separate source views until a deduplication policy is explicitly defined.
- In 99 of 151 VO2 archive records, `record_date` differs from `generic.calendarDate`. Use `generic.calendarDate` as the measurement date for trend analysis.
- Weight payloads contain multiple scale measurements per day. Explode `dailyWeightSummaries[].allWeightMetrics[]` to one row per measurement. Weight is stored in grams in the raw Garmin payload; convert to kg only in the analytical view.
- Do not interpret nulls, missing fields, stale flags, or empty arrays as zero.

## Storage and modelling rules

1. `garmin_records` remains the immutable source archive. Do not rewrite or compact its payloads.
2. Keep `record_key`, `record_date`, `dataset`, `source_endpoint`, and `retrieved_at` available for lineage.
3. For one-to-many payloads (weight samples, HRV summaries, activity events), explode arrays in views or child tables using stable source keys plus the child identity/index.
4. Distinguish archive date, measurement date, local timestamp, and GMT timestamp. Never assume they are interchangeable.
5. Keep sleep and HRV source endpoints separate until their semantics and duplicates have been reconciled.
6. Build read-only analytical views first. Materialized normalized tables are a later optimization only if query performance requires them.
7. Excel is a reporting copy. D1 and the original JSON export remain the authoritative archive.
8. Incremental imports must be idempotent and use upserts keyed by Garmin identity; do not use date alone as a unique key for datasets that can have multiple measurements per day.

## Proposed read-only views

The companion SQL file adds views for daily summaries, sleep, HRV, weight measurements, and VO2 measurements. It is additive and does not change any existing table or row. It was executed successfully against a local SQLite test database populated from the reviewed export. It has not been applied to the live D1 database and has not been deployed.
