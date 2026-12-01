# MCP OAuth connection diagnosis

## Confirmed from repository and live CI
- Public authorization-server and protected-resource metadata checks passed.
- Unauthenticated MCP resource requests are rejected as expected.
- The legacy MCP endpoint's authenticated protocol smoke test passed, but this does not prove an OAuth grant or token exchange through the new OAuth Workers.
- PR #16 is still a draft and has not been merged.

## Remaining acceptance blockers
1. GitHub OAuth configuration must be supplied to the Cloudflare deploy environment; CI deployment workflow validation and OAuth Workers compile validation must be green.
2. The Auth Worker GitHub OAuth callback and resource-token exchange must be verified against live endpoints. This repository change alone is not live proof.
3. Live authenticated MCP acceptance through ChatGPT remains necessary.

## Acceptance gate (must remain read-only)
- Verify exact OAuth issuer and resource URI consistency.
- Verify dynamic client registration (or supported client metadata registration), authorization, PKCE, token exchange and resource-bound token.
- Verify a token with `mcp:read` succeeds and wrong resource, invalid token, and missing scope fail.
- Perform MCP initialize and tools/list with the authenticated token, then call get_overview and get_sync_status.
- Compare output with the read-only API endpoints; never write to D1.
- Do not claim success until the full sequence is proven against live endpoints.

## Environment limitation
A live end-to-end authorization test requires the actual ChatGPT OAuth client/session and Cloudflare Access configuration. Repository CI alone cannot impersonate or confirm that client.

## Audit update (2026-11-30, branch review)
- Full source review of the MCP handler, Analytics API, Auth Worker, Resource Worker, Wrangler configs and deployment workflows performed.
- The MCP date validator's double-escaped digit pattern was corrected and a positive regression test was added; the latest Analytics API test run passes.
- The API uses an allowlisted dataset set, parameterized D1 queries, bounded date ranges/pagination, per-row raw payload caps and response-byte truncation. No arbitrary SQL tool is exposed.
- Deployment workflow for the dedicated read-only Worker is manual-only and requires exact confirmation input `DEPLOY`; push-triggered deployment was removed.
- OAuth deployment still depends on external Cloudflare Access/KV/secret configuration and cannot be verified from repository-only access.
- OAuth live acceptance (authorization/consent, token exchange, resource-bound token, MCP calls through OAuth) remains unproven.
- No production deployment or D1 write has been performed in this audit.

## Correction (2026-12-01)
- Earlier statements in this file that the Auth Worker did not validate Cloudflare Access identity and that the consent route was unprotected are stale. The current source validates the Access JWT on both `/authorize` GET and POST; the external Access configuration and real flow still require verification.
- This document-only correction does not change code, secrets, D1, or deployment configuration.


## Additional security audit (2026-12-01, repository-only)
- The earlier checkpoint/documentation overstated the Auth Worker source: the consent handler was not actually validating `Cf-Access-Jwt-Assertion` and generated a random user ID. This was corrected in the branch.
- Added a strict RS256 Cloudflare Access JWT verifier (JWKS signature, issuer, exact audience, expiry, optional `nbf` and `iat`, non-empty subject) with fail-closed behavior.
- Both consent GET and POST now require a verified Access assertion. The GET stores the verified subject against a short-lived consent handle in OAuth KV; POST must present the same verified subject, the pending mapping is single-use, and approval uses that verified subject as the OAuth user ID. The OAuth protocol endpoints outside `/authorize` remain delegated to the provider.
- Added Node unit tests for successful verification and issuer/audience/expiry/nbf/signature/malformed-token failures.
- Guarded deployment now requires `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` environment secrets and substitutes them alongside the KV ID; missing values fail before deploy.
- These are source/unit-test changes only. Cloudflare Access policy, JWKS endpoint, browser assertion delivery, OAuth flow and D1 remain unverified live.
