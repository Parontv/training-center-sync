import { AuthorizationError, OAuthAuthorizationServer } from "@cloudflare/workers-oauth-provider";
import { WorkerEntrypoint } from "cloudflare:workers";
import { createRemoteJWKSet, jwtVerify } from "jose";

interface Env { OAUTH_KV: KVNamespace; ISSUER: string; MCP_SERVER_URL: string; ACCESS_TEAM_DOMAIN: string; ACCESS_AUD: string; }
const SCOPES = ["mcp:read"];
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
class AccessIdentityError extends Error {}
async function verifyAccessIdentity(request:Request,env:Env) {
  const assertion=request.headers.get("Cf-Access-Jwt-Assertion");
  if(!assertion||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD)throw new AccessIdentityError("Access identity missing");
  try {
    const issuer=env.ACCESS_TEAM_DOMAIN.replace(/\\/$/,"");
    const jwks=createRemoteJWKSet(new URL(issuer+"/cdn-cgi/access/certs"));
    const {payload}=await jwtVerify(assertion,jwks,{issuer,audience:env.ACCESS_AUD});
    if(typeof payload.sub!=="string"||!payload.sub)throw new AccessIdentityError("Access subject missing");
    return {userId:payload.sub,email:typeof payload.email==="string"?payload.email:undefined};
  } catch(e) {
    if(e instanceof AccessIdentityError) throw e;
    throw new AccessIdentityError("Access assertion invalid");
  }
}
async function authorize(request:Request,env:Env) {
  const identity=await verifyAccessIdentity(request,env);
  const api=server.getOAuthApi(env);
  if(request.method==="GET"){
    const ar=await api.parseAuthRequest(request);
    const details=await api.describeConsent(ar);
    const c=await api.beginConsent(ar);
    c.headers.set("content-type","text/html; charset=utf-8");
    c.headers.set("cache-control","no-store");
    return new Response(html(details,c.handle),{headers:c.headers});
  }
  if(request.method==="POST"){
    const form=await request.formData();
    const handle=String(form.get("handle")||"");
    if(form.get("decision")!=="approve"){
      const d=await api.denyConsent(request,handle);
      return new Response(null,{status:302,headers:d.headers});
    }
    const approved=await api.approveConsent(request,handle,{scope:["mcp:read"]});
    const userId=identity.userId;
    const done=await api.completeAuthorization({request:approved.request,userId,scope:["mcp:read"],metadata:{userId,email:identity.email},props:{userId,email:identity.email}});
    approved.headers.set("Location",done.redirectTo);
    return new Response(null,{status:302,headers:approved.headers});
  }
  return new Response("Method not allowed",{status:405});
}
export default class AuthServer extends WorkerEntrypoint<Env>{
  async fetch(request:Request){
    if(new URL(request.url).pathname==="/authorize"){
      try{return await authorize(request,this.env);}
      catch(e){
        if(e instanceof AccessIdentityError) return new Response("Cloudflare Access authentication required",{status:401,headers:{"cache-control":"no-store"}});
        if(e instanceof AuthorizationError){
          if(e.redirectTo)return Response.redirect(e.redirectTo,302);
          return new Response(e.description,{status:400});
        }
        return new Response("Authorization error",{status:500});
      }
    }
    return server.fetch(request,this.env,this.ctx);
  }
  validateToken(resource:string,token:string){return server.validateToken(resource,token,this.env);}
}
