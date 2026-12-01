# MCP OAuth deployment runbook

This is an isolated, read-only MCP deployment. It uses `src/readonly.js`, a dedicated entrypoint that deliberately excludes the sync, export, dashboard, diagnostics and admin routes from the full Worker entrypoint. It queries Garmin data from D1 `storico_garmin` without modifying the existing Garmin synchronization pipeline or database contents.

## Deployment source of truth
Use `oauth/DEPLOYMENT_RUNBOOK.md` and the guarded GitHub Actions workflows:
- `deploy-main-worker-readonly-mcp.yml` deploys the isolated D1 read-only Worker.
- `deploy-mcp-oauth-workers.yml` deploys the OAuth Authorization and Resource Workers.

This document intentionally supersedes the older instructions that described a public, unauthenticated consent screen. The current OAuth authorization route is designed to validate Cloudflare Access JWT identity assertions.

## Prerequisites
- CI Analytics API tests and OAuth Worker validation green.
- GitHub Environment `cloudflare-mcp-deploy` has the required existing secrets.
- Verify that Cloudflare Access application/policy and OAuth KV namespace exist before creating anything.
- Never paste secrets into chat or commit them.

## Required secrets
See `oauth/DEPLOYMENT_RUNBOOK.md` for the six environment secrets and exact purposes. Avoid creating duplicate resources.

## Deployment order
1. Deploy the isolated read-only MCP Worker using the guarded workflow `Deploy Sync Worker with read-only MCP API` and input `confirm=DEPLOY`. This is a separate Worker with its own D1 binding to `storico_garmin`; it does not deploy the existing sync Worker configuration.
2. Confirm its health, authenticated overview/catalog, and unauthenticated boundary tests pass. Its isolated entrypoint has no sync, export, dashboard, diagnostics or administrative routes.
3. Deploy the OAuth Authorization and Resource Workers using `Deploy MCP OAuth Workers` and input `confirm=DEPLOY`.
4. Confirm metadata discovery and unauthenticated Resource Worker rejection.

These workflows are manual and gated. No production deployment is performed by CI or by this document.

## Full acceptance
- OAuth metadata and protected-resource metadata are reachable.
- Resource endpoint rejects requests without an OAuth token.
- Access-protected authorization route accepts a valid Access JWT and rejects invalid assertions.
- Browser authorization and token exchange succeed.
- MCP `initialize` and `tools/list` succeed using the issued token.
- `get_overview`, `get_sync_status`, `get_catalog`, activity and bounded dataset reads return real D1 results.
- No write tools or write operations are exposed.
