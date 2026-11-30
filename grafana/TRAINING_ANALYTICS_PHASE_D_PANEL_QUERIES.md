# Phase D2 · Panel query mapping draft

## Panel source
Infinity datasource (UID instance-specific, placeholder `infinity`). Configure bearer authentication in datasource secure headers, not in panel JSON.

## API URLs
Summary panels:
`https://training-center-sync.listaconcerti.workers.dev/training/summary?from=$from&to=$to`

Activity table:
`https://training-center-sync.listaconcerti.workers.dev/training/activities?from=$from&to=$to&limit=200`

## Root selectors and fields
- Activity daily: `activities.daily` → `date` (timestamp), `activities` (number)
- Distance daily: `activities.daily` → `date`, `distance_m` (number; shown in metres pending verified transform)
- Duration daily: `activities.daily` → `date`, `duration_s` (number; seconds)
- Calories: `activities.daily` → `date`, `calories`
- Daily maximum HR: `activities.daily` → `date`, `max_hr`
- Activity type table: `activities.byType` → `activity_type`, `activities`
- Daily-record metadata: `dailyRecords.rows` → `record_date`, `dataset`, `records`, `updated_at`
- Activity table: `activities` → summary columns, no raw details

All panels now have explicit Infinity column selector/type entries in the JSON scaffold.

## Caveat
The field mapping is a repository-level draft. Infinity JSON parser-to-frame behavior, datasource UID and auth configuration, deployed API/schema, and visual rendering have not been validated in Grafana Explore. The activity table is capped at 200 rows per query.
