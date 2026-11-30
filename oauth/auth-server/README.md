# Training Center MCP OAuth authorization Worker

This Worker issues read-only MCP tokens with Cloudflare Workers OAuth Provider v1 and authenticates users using Cloudflare Access JWT assertions.

## External setup gates
1. Install dependencies in this directory.
2. Create KV namespace and replace the namespace ID in wrangler.toml.
3. Deploy under the intended auth hostname; update issuer and resource URLs to canonical HTTPS URLs.
4. Create a Cloudflare Access application protecting the entire auth hostname, configure an identity provider and access policy; configure audience and team domain. Ensure Access is the only public ingress.
5. Set the exact Access JWT audience and team domain. JWT signature, issuer and audience are validated.
6. Configure resource Worker Service Binding to this AuthServer entrypoint and OAuth resource validation.
7. Do not deploy until these gates, the resource-worker integration, and tests are completed.

Consent uses Cloudflare OAuth Provider's browser-bound single-use consent handle. Only mcp:read is grantable. This worker scaffold is not deploy-ready or connected to the resource worker yet.
