import { OAuthResourceServer, insufficientScope, type AuthorizationServerBinding } from "@cloudflare/workers-oauth-provider";
interface AuthProps { userId: string; email?: string; }
interface Env { AUTH_SERVER: AuthorizationServerBinding<AuthProps>; AUTH_SERVER_URL: string; MCP_SERVER_URL: string; LEGACY_MCP: Fetcher; CHATGPT_READ_TOKEN: string; }
const resourceServer = new OAuthResourceServer<Env,AuthProps>({
 resourceMetadata:{resource:"https://training-center-mcp-resource.listaconcerti.workers.dev/mcp",authorization_servers:["https://training-center-oauth.listaconcerti.workers.dev"],resource_name:"Training Center Garmin"},
 requiredScopes:["mcp:read"],
 validateToken:(env)=>env.AUTH_SERVER.validateToken,
 handler:{fetch(request,env,ctx){if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{"cache-control":"no-store"}});if(!ctx.auth.scope.includes("mcp:read"))return insufficientScope(ctx.auth,["mcp:read"]);const headers=new Headers(request.headers);headers.set("Authorization","Bearer "+env.CHATGPT_READ_TOKEN);headers.set("Accept","application/json, text/event-stream");headers.set("Content-Type","application/json");const target=new URL(request.url);target.pathname="/mcp";return env.LEGACY_MCP.fetch(new Request(target.toString(),{method:"POST",headers,body:request.method==="POST"?request.body:null}));}}
});
export default resourceServer;
