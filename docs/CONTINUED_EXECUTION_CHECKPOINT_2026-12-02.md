# Training Center MCP checkpoint — 2026-12-02

## Repository completion progress
- PR #16 remains draft/open and unmerged.
- Branch: `feat/mcp-connectivity-completion`.
- Single-worker OAuth/MCP implementation is in place: one Worker, D1 binding, KV, GitHub upstream identity and Cloudflare OAuthProvider.
- Scope is `mcp:read` only. Six bounded read-only tools remain; no sync, export, arbitrary SQL, admin or mutation tool is exposed.
- Cloudflare Access, the split Authorization/Resource Workers, Service Bindings, bridge token and obsolete deployment prototype were removed from this PR path.
- GitHub access token is exchanged only to fetch the stable GitHub user ID; the upstream token is not stored in the MCP grant.

## Verified CI evidence
- Analytics API tests: **53/53 PASS** (latest code commit 1c7bf7630a0a267346d6e9dc0be2933972eba340, run #206).
- OAuth Workers validation: **PASS**, including unit/contract tests, Wrangler types and dry-run bundle (run #174).
- Deployment workflow validation: **PASS**, manual deploy guardrails (run #69).
- Wrangler dry-run output: **270.28 KiB / 61.01 KiB gzip**; D1/KV/config bindings recognized. No deployment occurred.
- A documentation-only checkpoint commit is being revalidated by CI; no code/config changes are pending in that commit.

## Live acceptance — not yet performed
- No deployment to Cloudflare.
- No authenticated D1 query or Garmin data accessed.
- No merge, D1/Garmin mutation, sync change or Grafana change.
- ChatGPT OAuth authorization, tool discovery and real D1 query remain unverified.

## External blocker
A GitHub OAuth App and callback `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`, OAuth KV namespace, and protected Cloudflare deployment secrets (`CF_ACCOUNT_ID`, scoped `CF_API_TOKEN`, `OAUTH_KV_ID`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`) must be configured. The guarded workflow is `Deploy single-worker read-only MCP OAuth`; it requires explicit `DEPLOY` confirmation and is not triggered automatically.

After deployment authorization, the remaining gate is interactive ChatGPT OAuth and actual read-only MCP calls against D1. Documentation, tests and metadata smoke checks alone will not be counted as acceptance.
