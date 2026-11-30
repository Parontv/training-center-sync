# Phase F · Grafana integration readiness checklist

## Implemented in development branch
- [x] Normalized activity summary endpoint (`/training/summary`)
- [x] Privacy-safe dataset catalog endpoint (`/training/catalog`)
- [x] Auth helper and bounded range (summary max 400 days)
- [x] Contract tests wired into GitHub Actions
- [x] Panel plan and unit transformations documented

## Required external validation
- [ ] Worker deploy of PR changes (not done)
- [ ] Create/use a dedicated read-only secret `GRAFANA_READ_TOKEN` (never expose in dashboard JSON)
- [ ] Confirm Worker accepts separate analytics token
- [ ] Configure Infinity datasource securely with Authorization header
- [ ] Confirm plugin version and JSON parser behavior
- [ ] Verify query URL and date interpolation
- [ ] Verify all 8 panel results and missing-date behavior
- [ ] Validate timezone and dashboard date controls
- [ ] Check Grafana access permissions and public sharing settings

## Proposed first dashboards
1. Overview: activity count, distance, duration, calories, HR
2. Activity mix: types and activity trends
3. Archive coverage: datasets/date span, empty payload counts
4. Later: sleep/HRV/stress/body battery/weight/VO2max after schema and units verification

No token, raw payload, or private Garmin data should be committed to Git.
