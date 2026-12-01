import { AuthorizationError, OAuthAuthorizationServer } from "@cloudflare/workers-oauth-provider";
import { WorkerEntrypoint } from "cloudflare:workers";
import { verifyAccessJwt } from "./access-jwt.js";

interface Env {
  OAUTH_KV: KVNamespace;
  ISSUER: string;
  MCP_SERVER_URL: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
}
const SCOPES = ["mcp:read"];
const CONSENT_SUBJECT_PREFIX = "consent:subject:";
const server = new OAuthAuthorizationServer<Env>({
  issuer: "https://training-center-oauth.listaconcerti.workers.dev",
  resources: ["https://training-center-mcp-resource.listaconcerti.workers.dev/mcp"],
  scopesSupported: SCOPES,
  clientIdMetadataDocumentEnabled: true,
  clientRegistrationEndpoint: "/oauth/register"
});

const esc = (s: string) => s.replace(/[&<>'"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#39;", '"':"&quot;" }[c]!));
function html(details:any, handle:string) {
  return '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Training Center OAuth</title><body style="font:16px system-ui;max-width:620px;margin:40px auto;padding:24px"><h1>Autorizza Training Center</h1><p><b>'+esc(details.clientName)+'</b> richiede accesso ai dati Garmin.</p><p>Destinazione: <b>'+esc(details.redirectHost)+'</b></p><p>Permessi:</p>'+details.scope.map((s:string)=>'<label style="display:block;padding:8px"><input type="checkbox" checked disabled> '+esc(s)+'</label>').join("")+'<form method="post"><input type="hidden" name="handle" value="'+esc(handle)+'"><button name="decision" value="approve" style="padding:12px">Autorizza sola lettura</button> <button name="decision" value="deny" style="padding:12px">Rifiuta</button></form><p>Accesso limitato alla lettura. Nessuna modifica o sincronizzazione.</p></body></html>';
}
async function authorize(request:Request,env:Env,subject:string) {
  const api=server.getOAuthApi(env);
  if(request.method==="GET"){
    const ar=await api.parseAuthRequest(request);
    const details=await api.describeConsent(ar);
    const c=await api.beginConsent(ar);
    await env.OAUTH_KV.put(CONSENT_SUBJECT_PREFIX+c.handle,subject,{expirationTtl:600});
    c.headers.set("content-type","text/html; charset=utf-8");
    c.headers.set("cache-control","no-store");
    return new Response(html(details,c.handle),{headers:c.headers});
  }
  if(request.method==="POST"){
    const form=await request.formData();
    const handle=String(form.get("handle")||"");
    const decision=String(form.get("decision")||"");
    if(!handle||handle.length>256||(decision!=="approve"&&decision!=="deny"))return new Response("Invalid consent request",{status:400,headers:{"cache-control":"no-store"}});
    const pendingSubject=await env.OAUTH_KV.get(CONSENT_SUBJECT_PREFIX+handle);
    if(!pendingSubject)return new Response("Consent expired or invalid",{status:400,headers:{"cache-control":"no-store"}});
    if(pendingSubject!==subject)return new Response("Consent identity mismatch",{status:403,headers:{"cache-control":"no-store"}});
    await env.OAUTH_KV.delete(CONSENT_SUBJECT_PREFIX+handle);
    if(decision!=="approve"){
      const d=await api.denyConsent(request,handle);
      d.headers.set("cache-control","no-store");
      return new Response(null,{status:302,headers:d.headers});
    }
    const approved=await api.approveConsent(request,handle,{scope:["mcp:read"]});
    const userId=subject;
    const done=await api.completeAuthorization({request:approved.request,userId,scope:["mcp:read"],metadata:{userId},props:{userId}});
    approved.headers.set("Location",done.redirectTo);
    approved.headers.set("cache-control","no-store");
    return new Response(null,{status:302,headers:approved.headers});
  }
  return new Response("Method not allowed",{status:405,headers:{"cache-control":"no-store"}});
}
export default class AuthServer extends WorkerEntrypoint<Env>{
  async fetch(request:Request){
    if(new URL(request.url).pathname==="/authorize"){
      if(request.method!=="GET"&&request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{"cache-control":"no-store"}});
      if(!this.env.ACCESS_TEAM_DOMAIN||!this.env.ACCESS_AUD||!this.env.OAUTH_KV)return new Response("Access authentication is not configured",{status:503,headers:{"cache-control":"no-store"}});
      const assertion=request.headers.get("Cf-Access-Jwt-Assertion");
      if(!assertion)return new Response("Access authentication required",{status:401,headers:{"cache-control":"no-store"}});
      let subject:string;
      try{subject=await verifyAccessJwt(assertion,{issuer:this.env.ACCESS_TEAM_DOMAIN,audience:this.env.ACCESS_AUD});}
      catch{return new Response("Access authentication failed",{status:401,headers:{"cache-control":"no-store"}});
      }
      try{return await authorize(request,this.env,subject);}
      catch(e){
        if(e instanceof AuthorizationError){
          if(e.redirectTo)return Response.redirect(e.redirectTo,302);
          return new Response(e.description,{status:400,headers:{"cache-control":"no-store"}});
        }
        return new Response("Authorization error",{status:500,headers:{"cache-control":"no-store"}});
      }
    }
    return server.fetch(request,this.env,this.ctx);
  }
  validateToken(resource:string,token:string){return server.validateToken(resource,token,this.env);}
}
