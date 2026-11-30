# OAuth protected resource Worker

This Worker exposes the OAuth-protected MCP endpoint and proxies authenticated calls to the existing sync Worker over a Service Binding. OAuth resource metadata and token checks are handled by Workers OAuth Provider. Calls require mcp:read and are proxied using the legacy MCP bearer secret, which must be configured as a Worker secret in this resource Worker and in the sync Worker.

## Setup gates
- Configure both Service Bindings in wrangler.toml to deployed Worker names.
- Set CHATGPT_READ_TOKEN secret on this Worker to match the secret on the sync Worker.
- Confirm resource URI and issuer URLs match the auth Worker canonical configuration.
- Test metadata discovery, invalid token, wrong audience, missing scope, and MCP calls end-to-end before deploy.
