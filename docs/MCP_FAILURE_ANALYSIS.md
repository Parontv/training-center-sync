# Training Center MCP blocker analysis

## Root cause and decision
The former two-Worker prototype introduced Cloudflare Access, Service Bindings, a bridge token, KV and separate deployment settings. It is not the chosen completion path. Cloudflare's OAuthProvider supports a single combined MCP/OAuth Worker, and its upstream sign-in helpers bind consent, state and callback flow.

## Simplified implementation
One Worker, D1 read-only binding, OAuth KV, GitHub OAuth App for owner identity, six MCP read-only tools. Scope is `mcp:read`. No Cloudflare Access, second Worker, bridge token or Service Binding remains in the current branch implementation.

## Repository verification
- Single-worker code and consent/callback harness implemented.
- 53/53 unit/contract tests passed.
- Analytics API CI passed.
- Deployment workflow guardrails passed.
- Wrangler types generation and dry-run bundle passed.

## Acceptance gaps
- A GitHub OAuth App/client secret and OAuth KV namespace are external configuration.
- Deployment and ChatGPT interactive OAuth remain unverified and require explicit release authorization.
- Live D1 query acceptance must be performed with ChatGPT, not mocked data or Garmin Connect.

## Safety
No production deployment, merge, D1/Garmin mutation or Grafana change performed.
