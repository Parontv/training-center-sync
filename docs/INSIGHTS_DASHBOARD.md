# Training Center Insights dashboard

## Purpose
The `/insights` page is a mobile-friendly, read-only interface served by the existing `training-center-sync` Cloudflare Worker. It queries the existing Cloudflare D1 database `storico_garmin` directly through the six curated analytics views. It does not copy Garmin records to another service and does not change source data.

## Access
- Page: `https://training-center-sync.listaconcerti.workers.dev/insights`
- Data API: `GET /insights-data?metric=overview`
- Authentication: `Authorization: Bearer <SYNC_BEARER_TOKEN>`
- The bearer token is held only in the page's in-memory input. It is not stored in localStorage or sessionStorage.
- The HTML shell is public, but all data queries require the bearer token.

## Available views
- Daily metrics: steps, resting/min/max heart rate, calories, stress, Body Battery and SpO2.
- Sleep: duration and stages, score, sleep heart rate, respiration and SpO2. The two Garmin source datasets remain separate.
- HRV: daily detail and historical summaries remain distinguishable by source.
- Weight: individual scale measurements in kilograms and related body composition fields.
- VO2 Max: uses Garmin's actual measurement date.
- Activities: date, type, distance, duration, calories and heart rate.

Date filters accept ISO dates. Each metric query is allowlisted, parameterized and capped at 1,000 rows. The endpoint is read-only.

## Deploy
A manual GitHub Actions workflow named **Deploy Training Center insights dashboard** deploys the existing Worker. It requires the exact confirmation `DEPLOY_TRAINING_CENTER` and the existing GitHub secrets `CF_ACCOUNT_ID` and `CF_API_TOKEN`. It runs repository tests, verifies the Cloudflare token, deploys `wrangler.toml`, and checks the public page and D1 health endpoint.

No database migration is part of this deployment: the six analytics views were already installed in D1 by the earlier successful migration workflow.
