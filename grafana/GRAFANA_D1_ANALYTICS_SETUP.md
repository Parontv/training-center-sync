# Training Center Garmin Analytics for Grafana

Dashboard adapted from the open-source [Garmin-Grafana project](https://github.com/arpanghosh8453/garmin-grafana) by Arpan Ghosh (BSD 3-Clause). The original project uses InfluxDB/PostgreSQL and a separate Garmin ingestion stack. This adaptation preserves the Garmin-style dashboard structure and metric groupings while reading the existing Training Center Cloudflare D1 archive.

## Architecture

Grafana Cloud -> Infinity datasource (backend parser) -> authenticated read-only Worker API -> Cloudflare D1 (`storico_garmin`).

D1 remains the source of truth. This dashboard does not use Excel, does not ingest Garmin data, and does not create another database.

## Included Garmin-style sections

- **Overview:** activity and archive coverage counters.
- **Daily health:** steps, step distance, calories, resting/minimum/maximum heart rate, stress, Body Battery, SpO2, respiration, intensity minutes.
- **Sleep and recovery:** total sleep, naps, deep/light/REM/awake stages, Sleep Score, sleep heart rate, respiration, SpO2, nightly and weekly HRV.
- **Activities:** distance, duration, heart rate, calories, sport-type summary, recent activity table.
- **Body composition and fitness:** weight, BMI, body fat, body water, muscle mass, bone mass, VO2 max.

The dashboard uses Grafana core panels and the Infinity datasource. It does not require the original project's InfluxDB stack or custom hourly-heatmap plugin.

## Setup

1. In Grafana Cloud, create or reuse the Infinity datasource with UID `training-center-d1`.
2. Set its base URL to `https://training-center-sync.listaconcerti.workers.dev`.
3. Configure the secure custom header `Authorization: Bearer <SYNC_BEARER_TOKEN>`. Never put the token in dashboard JSON, a URL, a variable, Git, or panel query.
4. Configure the allowed host `https://training-center-sync.listaconcerti.workers.dev`.
5. Set the Infinity datasource parser to backend for authenticated requests.
6. Import `grafana/dashboards/training-center-analytics.json`.
7. Use the Grafana time picker. Historical panels pass the selected range to the Worker through the `from` and `to` query parameters.

## Data coverage and limitations

The current normalized D1 API exposes daily health summaries, sleep, HRV, weight/body composition, VO2 max, and activity summaries. The original Garmin-Grafana project's intraday heart-rate/stress series, GPS route traces, activity FIT samples, hydration, race predictions, and some custom panels are not yet exposed as normalized D1 metrics. They are intentionally not drawn as if data existed.

Daily and activity data are returned with a maximum of 1,000 rows per request. For very long periods, narrow the Grafana time picker if a series appears truncated. Sleep and HRV rows are deduplicated by measurement date for trend charts.

## Security and operations

- Keep the Grafana stack private and require MFA.
- Store the bearer token only in the datasource's secure header field.
- Do not enable public dashboards or anonymous access.
- The API uses fixed, allowlisted SQL statements and parameterized date bounds.
- No D1 credentials are placed in Grafana.
- No Garmin sync, D1 schema, or production secrets are changed by importing this dashboard.

## Upstream attribution and license

The dashboard design and metric grouping are adapted from [arpanghosh8453/garmin-grafana](https://github.com/arpanghosh8453/garmin-grafana), Copyright (c) 2025 Arpan Ghosh, under the BSD 3-Clause License. The license text is retained in `grafana/licenses/GARMIN-GRAFANA-BSD-3-CLAUSE.txt`.
