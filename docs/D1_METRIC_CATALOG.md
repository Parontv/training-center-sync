# D1 metric catalog (static code audit)

> Static source audit of `src/index.js` on branch `feat/chatgpt-d1-roadmap-execution`. Live D1 schema/data coverage is not yet verified.

## Core tables and observed columns

| Table | Observed columns | Purpose |
|---|---|---|
| activities | activity_id, start_time_local, activity_type, activity_name, distance_m, duration_s, calories, average_hr, max_hr, raw_json, first_seen_at, last_seen_at | Normalized activity list + retained source payload |
| activity_details | activity_id, source_endpoint, raw_json, retrieved_at | Activity detail payload |
| daily_records | record_date, dataset, raw_json, updated_at | Date/dataset payload |
| garmin_records | dataset, record_key, record_date, source_endpoint, raw_json, retrieved_at | Dataset records |
| sync_runs | id, started_at, finished_at, status, activities_seen, daily_records_seen, message, sync_type | Sync run history |
| sync_state | observed historically in backfill status logic | Legacy state table; no longer needed by retired backfill path |
| sync_locks | lock_key, owner, lease_until, updated_at | Lease locks for concurrent sync prevention |

## Dataset names confirmed in source

- daily_summaries
- steps
- stress
- sleep
- hrv
- body_battery
- weight
- hydration
- vo2_max
- wellness_activity_summaries
- activity_workouts (activity-specific)
- daily_heart_rate
- fitness_age
- spo2_acclimation
- profile settings, HR zones and activity type catalog (one-time/static records)
- food logs (availability and semantics require validation)

## Validation status

- CORE normalized activities table: structure verified statically.
- Raw JSON datasets: dataset identifiers and request paths partly verified statically.
- Units, exact nested payload schemas, coverage, missing-data behavior and metric semantics: require live D1 inspection and tests.
- No metric is declared fully live-validated by this catalog.
