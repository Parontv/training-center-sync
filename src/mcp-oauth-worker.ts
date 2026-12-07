import { OAuthProvider, insufficientScope } from "@cloudflare/workers-oauth-provider";
import { handleMcp } from "./mcp.js";
import { handleMcpOAuthDefault } from "./mcp-oauth-handler.js";

interface Env {
  DB: D1Database;
  OAUTH_KV: KVNamespace;
  GITHUB_OAUTH_CLIENT_ID: string;
  GITHUB_OAUTH_CLIENT_SECRET: string;
  GITHUB_ALLOWED_USER_ID: string;
  MCP_OAUTH_ISSUER: string;
  OAUTH_PROVIDER: any;
}
const issuer="https://training-center-mcp-oauth.listaconcerti.workers.dev";
const resource=issuer+"/mcp";
const apiHandler={fetch(request:Request,env:Env,ctx:any){
  if(!ctx.auth.scope.includes("mcp:read"))return insufficientScope(ctx.auth,["mcp:read"]);
  return handleMcp(request,env,true);
}};
const defaultHandler={fetch(request:Request,env:Env){
  return handleMcpOAuthDefault(request,env,env.OAUTH_PROVIDER);
}};
const oauthProvider = new OAuthProvider<Env>({
  apiRoute:"/mcp",
  apiHandler,
  defaultHandler,
  authorizeEndpoint:"/authorize",
  tokenEndpoint:"/oauth/token",
  scopesSupported:["mcp:read","offline_access"],
  requiredScopes:["mcp:read"],
  resourceMetadata:{resource,authorization_servers:[issuer],resource_name:"Training Center Garmin"},
  clientIdMetadataDocumentEnabled:true,
});


// Keep the unauthenticated liveness/readiness probe outside OAuthProvider routing.
// This guarantees /health is reachable even if the provider treats unknown paths as 404.
export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return handleMcpOAuthDefault(request, env, env.OAUTH_PROVIDER);
    }
    return oauthProvider.fetch(request, env, ctx);
  },
};
