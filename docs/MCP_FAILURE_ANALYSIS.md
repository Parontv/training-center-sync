# Training Center MCP blocker analysis

## Root cause and decision
The former two-Worker prototype introduced Cloudflare Access, Service Bindings, a bridge token, KV and separate deployment settings. It is not the chosen completion path. Cloudflare's OAuthProvider supports a single combined MCP/OAuth Worker, and its upstream sign-in helpers bind consent, state and callback flow.

## Simplified target
One Worker, D1 read-only binding, OAuth KV, GitHub OAuth App for owner identity, six MCP read-only tools. Scope is `mcp:read`. No Cloudflare Access, second Worker, bridge token or Service Binding is required.

## Acceptance gaps
- Single-worker code and tests must be completed and CI verified.
- A GitHub OAuth App/client secret and OAuth KV namespace are external configuration.
- Deployment and ChatGPT interactive OAuth remain unverified and require explicit release authorization.
- Live D1 query acceptance must be performed with ChatGPT, not mocked data or Garmin Connect.

## Safety
No production deployment, merge, D1/Garmin mutation or Grafana change performed.
