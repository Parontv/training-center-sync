# Phase D2 · Panel query implementation draft

## Panel source
Infinity datasource (UID is instance-specific, placeholder `infinity`). Configure bearer authentication in the datasource secure header, not in panel JSON.

## API URL
`https://training-center-sync.listaconcerti.workers.dev/training/summary?from=$from&to=$to`

## JSONata selections
- Activity daily: `activities.daily`
- Activity types: `activities.byType`
- Daily-record archive metadata: `dailyRecords.rows`

## Proposed panels
1. Daily activities (time series; date/count)
2. Daily distance km (distance_m/1000)
3. Duration min (duration_s/60)
4. Calories (daily totals)
5. Daily max HR
6. Activity type table
7. Daily record coverage table
8. Daily activity table

## Caveat
These queries are a draft. Infinity JSONata query-to-frame behavior and the live endpoint have not been validated. Import only after confirming datasource UID and authentication, and test queries in Grafana Explore.
