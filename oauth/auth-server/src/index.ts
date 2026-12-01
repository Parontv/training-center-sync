import { AuthorizationError, OAuthAuthorizationServer, authorizationErrorRedirect } from "@cloudflare/workers-oauth-provider";
import { WorkerEntrypoint } from "cloudflare:workers";

interface Env { OAUTH_KV: KVNamespace; ISSUER: string; MCP_SERVER_URL: string; GITHUB_CLIENT_ID: string; GITHUB_CLIENT_SECRET: string; }
const SCOPES=["mcp:read"], PREFIX="consent:subject:";
const server=new OAuthAuthorizationServer<Env>({issuer:"https://training-center-oauth.listaconcerti.workers.dev",resources:["https://training-center-mcp-resource.listaconcerti.workers.dev/mcp"],scopesSupported:SCOPES,clientIdMetadataDocumentEnabled:true,clientRegistrationEndpoint:"/oauth/register"});
const esc=(s:string)=>s.replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]!));
function consentHtml(details:any,handle:string){return '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Training Center OAuth</title><body style="font:16px system-ui;max-width:620px;margin:40px auto;padding:24px"><h1>Autorizza Training Center</h1><p><b>'+esc(details.clientName)+'</b> richiede accesso ai dati Garmin.</p><p>Destinazione: <b>'+esc(details.redirectHost)+'</b></p><p>Permessi: sola lettura</p><form method="post"><input type="hidden" name="handle" value="'+esc(handle)+'"><button name="decision" value="approve">Continua con GitHub e autorizza sola lettura</button> <button name="decision" value="deny">Rifiuta</button></form></body></html>';}
async function sha256(v:string){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v));return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
async function routeAuthorize(request:Request,env:Env){
 const api=server.getOAuthApi(env);
 if(request.method==="GET"){const ar=await api.parseAuthRequest(request),details=await api.describeConsent(ar),c=await api.beginConsent(ar);c.headers.set("content-type","text/html; charset=utf-8");c.headers.set("cache-control","no-store");return new Response(consentHtml(details,c.handle),{headers:c.headers});}
 if(request.method!=="POST")return new Response("Method not allowed",{status:405});
 const form=await request.formData(),handle=String(form.get("handle")||""),decision=String(form.get("decision")||"");
 if(!handle||handle.length>256||!["approve","deny"].includes(decision))return new Response("Invalid consent",{status:400});
 if(decision==="deny"){const denied=await api.denyConsent(request,handle);denied.headers.set("cache-control","no-store");return new Response(null,{status:302,headers:denied.headers});}
 const approved=await api.approveConsent(request,handle,{scope:["mcp:read"]});
 const verifier=crypto.randomUUID()+crypto.randomUUID(),{state,headers}=await api.beginUpstream(approved.request,{data:{verifier},headers:approved.headers});
 const callback=new URL("/callback",env.ISSUER).toString(),u=new URL("https://github.com/login/oauth/authorize");u.searchParams.set("client_id",env.GITHUB_CLIENT_ID);u.searchParams.set("redirect_uri",callback);u.searchParams.set("state",state);u.searchParams.set("code_challenge",await sha256(verifier));u.searchParams.set("code_challenge_method","S256");u.searchParams.set("scope","read:user");
 headers.set("Location",u.toString());headers.set("cache-control","no-store");return new Response(null,{status:302,headers});
}
async function callback(request:Request,env:Env){
 const api=server.getOAuthApi(env);const {request:original,data,headers}=await api.finishUpstream<{verifier:string}>(request);
 const url=new URL(request.url);if(url.searchParams.get("error")){headers.set("Location",authorizationErrorRedirect(original,"access_denied"));headers.set("cache-control","no-store");return new Response(null,{status:302,headers});}
 const code=url.searchParams.get("code");if(!code)return new Response("Missing code",{status:400});
 const tokenResponse=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json"},body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,redirect_uri:new URL("/callback",env.ISSUER).toString(),code_verifier:data.verifier})});
 const tokenJson:any=await tokenResponse.json();if(!tokenResponse.ok||tokenJson.error||!tokenJson.access_token)return new Response("GitHub token exchange failed",{status:502});
 const userResponse=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+tokenJson.access_token,Accept:"application/vnd.github+json","User-Agent":"Training-Center-MCP"}});
 if(!userResponse.ok)return new Response("GitHub identity lookup failed",{status:502});const user:any=await userResponse.json();
 const done=await api.completeAuthorization({request:original,userId:String(user.id),scope:original.scope,metadata:{githubId:user.id},props:{githubId:String(user.id)}});headers.set("Location",done.redirectTo);headers.set("cache-control","no-store");return new Response(null,{status:302,headers});
}
export default class AuthServer extends WorkerEntrypoint<Env>{
 async fetch(request:Request){
  const path=new URL(request.url).pathname;
  if(path==="/authorize"){if(!this.env.GITHUB_CLIENT_ID||!this.env.GITHUB_CLIENT_SECRET||!this.env.OAUTH_KV)return new Response("OAuth configuration missing",{status:503});try{return await routeAuthorize(request,this.env);}catch(e){if(e instanceof AuthorizationError){if(e.redirectTo)return Response.redirect(e.redirectTo,302);return new Response(e.description,{status:400});}return new Response("Authorization error",{status:500});}}
  if(path==="/callback"){try{return await callback(request,this.env);}catch{return new Response("OAuth callback failed",{status:400});}}
  return server.fetch(request,this.env,this.ctx);
 }
 validateToken(resource:string,token:string){return server.validateToken(resource,token,this.env);}
}