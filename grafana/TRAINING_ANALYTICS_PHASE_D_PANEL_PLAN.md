# Phase D · Grafana dashboard contract and panel plan

The dashboard should use the normalized `/training/summary` API as the first stable analytics source and avoid raw Garmin JSON.

## Panel plan (first delivery)
1. Activity count by day (time series)
2. Distance by day (bar/time series; metres converted to km in panel expression)
3. Duration by day (seconds converted to minutes)
4. Calories by day (label as stored Garmin activity calories)
5. Activity maximum HR (daily max of activity max HR)
6. Activity types (table or bar)
7. Archive coverage: daily-record rows and covered dates
8. Recent activity table (separate endpoint; existing activity schema)

## API query
`GET /training/summary?from=<start>&to=<end>`

Use secure datasource configuration to supply bearer authorization. Do not store tokens in dashboard JSON, panel expressions, annotations, or URL parameters.

## Transformation expectations
- distance_m / 1000 = km
- duration_s / 60 = minutes
- activities count remains integer
- average HR should be clearly labeled as a mean of per-activity averages, not a weighted physiological daily mean
- data gaps must remain gaps, not zeros

## Data range
For longer periods than 400 days, split requests into bounded chunks. Do not make a single oversized request.

## Not yet verified
- Infinity datasource JSON parsing and authentication behavior in the user's Grafana instance
- datasource UID and permission model
- Worker deployed endpoint availability
- live data mapping, panel behavior, and timezone
