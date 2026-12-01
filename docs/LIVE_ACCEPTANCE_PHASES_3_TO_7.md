# Training Center live acceptance plan

This checklist remains incomplete until the actual deployed MCP OAuth connection is verified.

## Gate 3 — D1 acceptance (read-only)
1. Health and storage check.
2. OAuth-protected MCP overview/catalog/sync-status.
3. Bounded activity list, activity detail and allowlisted date-range dataset queries.
4. Compare returned rows and counts to verified D1 source-of-truth in an authorized environment.
5. Negative tests: no token, invalid token, wrong resource, wrong scope, unsupported dataset, invalid dates, oversized request and unsupported methods.
6. Confirm no writes, sync, export or arbitrary SQL tool is exposed.

## Gate 4 — ChatGPT connection
1. Verify authorization-server and protected-resource metadata.
2. Verify CIMD, authorization, consent, PKCE, token exchange and revocation.
3. Connect from ChatGPT using OAuth.
4. Verify tools/list and invoke all six read-only tools.
5. Record a real D1 query and timestamp.

## Gate 5 — Data quality
Document archive coverage, freshness, missing/duplicate/outlier values, unit consistency, payload truncation and source limits. Trends only when actual data coverage supports them.

## Gate 6 — Dashboard
Deferred; not a dependency for direct MCP access. Any dashboard metrics must be backed by validated API data.

## Gate 7 — Automation
Only after live acceptance: monitoring, stale/failed sync alerting and summaries. Avoid duplicate alerts and state the data source and timestamp.

## Exit criteria
No phase is accepted based on documentation or tests alone. No production deployment or D1 mutation is included in repository-only work.
