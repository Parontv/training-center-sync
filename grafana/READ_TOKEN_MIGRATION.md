# Grafana read-only token cutover

The Worker now supports `GRAFANA_READ_TOKEN` for the six read-only dashboard/schema endpoints. The helper temporarily falls back to `SYNC_BEARER_TOKEN` when the new token is absent, so existing installations continue working during migration.

## Cutover (not performed here)

1. Set a distinct `GRAFANA_READ_TOKEN` secret in Cloudflare Worker settings.
2. Set Grafana's Infinity datasource secret to the same value, using the provisioning variable `GRAFANA_READ_TOKEN`.
3. Validate read-only panels and schema endpoints.
4. Only after verification, remove fallback compatibility in a future change.

The `/sync` and `/backfill` routes continue to require `SYNC_BEARER_TOKEN`. No deployment or secret changes were made in this development session.
