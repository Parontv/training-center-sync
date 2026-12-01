# Training Center Sync

Garmin Connect data ingestion service for the Training Center project. The historical archive has already been imported; ongoing operation now focuses on the daily Garmin Sync and read-only analytics access for ChatGPT.

## Current architecture
Garmin Connect Personal API -> Cloudflare Worker -> Cloudflare D1 (`storico_garmin`).

- Historical backfill is retired and its scheduled trigger and manual endpoint have been removed from the current development branch.
- Daily scheduled synchronization remains enabled at noon Europe/Rome (Cloudflare UTC triggers guarded by Rome time).
- Manual authenticated `POST /sync` remains available for a rolling refresh.
- The D1 archive and historical rows are preserved.
- Grafana is deferred; it is not a dependency for direct ChatGPT access.
- The roadmap is documented in [ROADMAP_CHATGPT_D1.md](ROADMAP_CHATGPT_D1.md).

## Current cron
The retained triggers are `0 10,11 * * *` UTC with a Europe/Rome noon guard to account for CET/CEST. The backfill trigger `*/3 * * * *` has been removed in this branch.

## Garmin API
This project uses Garmin's official Personal API, read-only. Create a Personal API key in Garmin Connect Web under Profile & Account -> Settings -> Personal API Key. The key is shown only once. The Worker exchanges it for a bearer token when it runs; Garmin bearer tokens last up to 24 hours.

Official references:
- https://developer.garmin.com/gc-developer-program/personal/personal-api/
- https://developer.garmin.com/gc-developer-program/personal/personal-faq/
- https://developer.garmin.com/gc-developer-program/personal/swagger-docs/
- https://github.com/garmin/connect-personal-api-python

## Cloudflare setup
The production D1 target is `storico_garmin`; its ID and the Worker binding `DB` are configured in `wrangler.toml`. The new archive must remain separate from the previous database.

### Automatic deployment
Use Cloudflare Workers Builds (Git integration) to connect this repository to the Worker. Cloudflare then builds and deploys each push to `main` without a separate Cloudflare API token stored in GitHub Actions. The Worker name must match `training-center-sync` in `wrangler.toml`. The D1 binding is configured as `DB` and points to `storico_garmin`.

The previous token-based GitHub Actions deployment workflow has been removed. D1 migrations are additive and must never reset or delete existing archive rows.

### Garmin secrets
In the Cloudflare Worker settings, configure:
- `GARMIN_PERSONAL_API_KEY`: Garmin Personal API key.
- `SYNC_BEARER_TOKEN`: a long random secret used to protect manual sync, status and export endpoints.

Never commit these secrets or paste them into GitHub source files or ChatGPT. The Worker binding must remain named `DB`, because the code reads `env.DB`.

After deployment, verify `GET /health` reports `storage: true`. The daily scheduled sync refreshes the previous day; authenticated manual `POST /sync` can trigger a rolling refresh. Upserts preserve the archive. Empty or missing optional Garmin responses are skipped rather than stored as zeros.

## Endpoints
- `GET /health`: non-sensitive service status.
- `/run`: operator page for authenticated status and exports.
- `GET /status`: authenticated dataset counts and latest sync status; requires `Authorization: Bearer <SYNC_BEARER_TOKEN>`.
- `POST /sync`: manual sync; requires `Authorization: Bearer <SYNC_BEARER_TOKEN>`.

## Direct OAuth MCP endpoint

The isolated `training-center-mcp-oauth` Worker is prepared at `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp`. It exposes six read-only tools for the Garmin D1 archive (`storico_garmin`) and requires `mcp:read`. GitHub sign-in is restricted to the repository owner's numeric account ID. The OAuth Worker is not deployed; the endpoint is a release target only. Configuration, tests and a dry-run bundle are maintained on PR #16.

## Important
- Deployment is not considered successful until a real authenticated Garmin request succeeds.
- Manual `/sync` supports a bounded rolling refresh. Daily scheduled sync refreshes the previous Rome-local day. All writes use upserts and do not delete historical records.
- No Excel file is modified automatically in this first stage.
- Do not paste API keys, passwords, bearer tokens, or Cloudflare tokens into GitHub issues, commits, or ChatGPT.

## Historical archive
The historical import is complete and the operational backfill has been retired. Historical rows and tables are retained; no reset or destructive migration is performed.

## Activity details
During activity synchronization, the Worker now fetches the Garmin activity detail endpoint for activities that do not yet have a detail row in D1. Full detail JSON is stored in `activity_details`, keyed by Garmin activity ID. Existing details are not repeatedly downloaded on every rolling sync. The activity summary, full detail and available workout structure are stored separately in D1. Original FIT/ZIP files are intentionally not downloaded because the Personal API JSON data is sufficient for the current project scope.

### Additional date-scoped health datasets
The sync also archives daily heart-rate detail (`daily_heart_rate`), fitness age (`fitness_age`), and SpO2/acclimation (`spo2_acclimation`) using Garmin Personal API endpoints documented by Garmin's reference client. These endpoints are date-scoped, so the Worker checks D1 first and requests only dates not already present for that dataset. Missing responses are left missing; they are not converted to zero values.

## Expanded automatic Garmin coverage
The Worker archives additional Personal API datasets, using only documented Garmin endpoints:
- Daily heart-rate detail, daily HRV readings, detailed daily sleep, fitness age, SpO2/acclimation, and food logs (date-scoped; a date is requested only when no record for that dataset/date exists).
- Activity workouts for each activity, fetched once per activity ID.
- Profile settings, heart-rate zones, and activity type catalog (stored once initially).
- Effective weight goals for each sync date range.
Existing range datasets include daily summaries, steps, stress, sleep summaries, HRV summaries, Body Battery, weight measurements, hydration, VO2 Max, and wellness activity summaries.
All responses are retained as raw JSON in D1. Empty Garmin responses remain absent, not zero-filled. Endpoint availability and historical depth depend on the Garmin account and Personal API permissions; a successful endpoint definition does not guarantee that every account has data for it.

## Authenticated data export
- `GET /export?dataset=garmin_records&limit=250&offset=0` returns a paginated JSON page of the raw Garmin archive.
- Supported datasets: `garmin_records`, `activities`, `activity_details`, and `daily_records`.
- Maximum page size is 500 rows. Follow `nextOffset` until it is `null`.
- Every export request requires `Authorization: Bearer <SYNC_BEARER_TOKEN>`. Never publish the token or expose this endpoint without authentication.
- The export endpoint is the bridge for generating the separate Excel Master from D1. It does not modify an existing workbook.


## Read-only Analytics API for ChatGPT

The branch exposes a versioned API under `/api/v1` protected by the separate `CHATGPT_READ_TOKEN` secret. Configure this secret only in Worker Secrets, not in Git, chat, logs, or the OpenAPI contract. API calls are GET-only, use allowlisted datasets and parameterized SQL, and have bounded date ranges, pagination and payload sizes. The API is not considered live or production-ready until deployed and verified against D1. For production protection, configure Cloudflare rate limiting/WAF on `/api/v1/*` and monitor failures without logging bearer tokens or personal Garmin payloads. The OpenAPI schema is in `openapi/training-center-analytics.yaml`; setup notes are in `CHATGPT_API_SETUP.md`.
