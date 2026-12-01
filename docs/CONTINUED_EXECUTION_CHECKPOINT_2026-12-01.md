# Training Center MCP checkpoint

## Current state
- PR #16 remains draft/open; branch `feat/mcp-connectivity-completion`.
- Last verified head before this checkpoint: `9328b6d55c5808388a823f4df6160797ee3e71a2`.
- Previous CI at that head was green (Analytics API tests, deployment validation and OAuth worker validation).
- The earlier OAuth prototype depended on Cloudflare Access and split authorization/resource Workers. That path is superseded because it adds configuration and identity dependencies.

## New implementation path
- One isolated MCP/OAuth Worker with the D1 archive binding and KV.
- GitHub OAuth is the identity step; Cloudflare OAuthProvider issues the MCP client token and binds scope/resource.
- Only `mcp:read`; no sync, export, admin, arbitrary SQL or D1 write tools.
- GitHub access token is used to retrieve the stable account ID and is not persisted in the MCP grant.
- No deployment, merge or live D1 query.

## Remaining external gate
Create a GitHub OAuth App with callback `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`, configure KV and protected deployment secrets, deploy only after authorization, then complete ChatGPT OAuth and authenticated D1 query acceptance.
