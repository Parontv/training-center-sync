// offline_access enables OAuth token renewal; it does not widen D1 permissions.
const READ_SCOPE="mcp:read";
const ALLOWED_SCOPES=new Set([READ_SCOPE,"offline_access"]);
const noStore={"cache-control":"no-store"};
const escapeHtml=(value)=>String(value??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
function errorPage(message,status=400){return new Response(escapeHtml(message),{status,headers:{"content-type":"text/plain; charset=utf-8",...noStore}});}
export async function pkceS256(verifier){
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
 return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export function githubAuthorizeUrl({clientId,callbackUrl,state,codeChallenge}){
 const url=new URL("https://github.com/login/oauth/authorize");
 url.searchParams.set("client_id",clientId);url.searchParams.set("redirect_uri",callbackUrl);
 url.searchParams.set("scope","read:user");url.searchParams.set("state",state);
 url.searchParams.set("code_challenge",codeChallenge);url.searchParams.set("code_challenge_method","S256");
 return url.toString();
}
export function consentHtml(details,handle){
 const client=escapeHtml(details.clientName||"MCP client");
 const domain=details.clientDomain?"Client domain: <strong>"+escapeHtml(details.clientDomain)+"</strong>.":"This client name is not verified.";
 const scope=(details.scope||[]).map(s=>'<label><input type="checkbox" name="scope" value="'+escapeHtml(s)+'" checked> '+escapeHtml(s)+'</label>').join("<br>");
 const loopback=details.redirectIsLoopback?"<p><strong>This will send access to an app on your computer.</strong></p>":"";
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Training Center authorization</title><body style="font:16px system-ui;max-width:640px;margin:40px auto;padding:24px"><h1>Authorize Training Center</h1><p>Allow <strong>'+client+'</strong> to read Garmin archive data?</p><p>'+domain+'</p><p>Access will be sent to <strong>'+escapeHtml(details.redirectHost)+'</strong>.</p>'+loopback+'<p>Permission is limited to read-only access.</p><form method="post"><input type="hidden" name="handle" value="'+escapeHtml(handle)+'">'+scope+'<p><button name="decision" value="approve">Continue with GitHub</button> <button name="decision" value="deny">Deny</button></p></form></body></html>';
}
async function boundedForm(request){
 const size=Number(request.headers.get("content-length")||0);if(size>8192)throw new Error("Request too large");
 const text=await request.text();if(new TextEncoder().encode(text).length>8192)throw new Error("Request too large");
 if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/x-www-form-urlencoded")throw new Error("Invalid form content type");
 return new URLSearchParams(text);
}
function safeRedirectError(original,code){
 const url=new URL(original.redirectUri);url.searchParams.set("error",code);if(original.state)url.searchParams.set("state",original.state);if(original.issuer)url.searchParams.set("iss",original.issuer);return url.toString();
}
async function authorize(request,env,oauth){
 if(request.method==="GET"){
  let parsed;
  try{parsed=await oauth.parseAuthRequest(request);}catch(e){if(e?.redirectTo)return Response.redirect(e.redirectTo,302);return errorPage(e?.description||"Invalid authorization request",400);}
  try{
   const details=await oauth.describeConsent(parsed);const consent=await oauth.beginConsent(parsed);
   const headers=new Headers(consent.headers);headers.set("content-type","text/html; charset=utf-8");headers.set("cache-control","no-store");headers.set("x-frame-options","DENY");headers.set("content-security-policy","default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
   return new Response(consentHtml(details,consent.handle),{headers});
  }catch{return errorPage("Unable to start authorization",500);}
 }
 if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:noStore});
 let form;try{form=await boundedForm(request);}catch(e){return errorPage(e.message,400);}
 const handle=String(form.get("handle")||""),decision=String(form.get("decision")||"");
 if(!handle||handle.length>256||!["approve","deny"].includes(decision))return errorPage("Invalid consent request",400);
 if(decision==="deny"||!form.getAll("scope").includes(READ_SCOPE)){
  try{const denied=await oauth.denyConsent(request,handle);return new Response(null,{status:302,headers:denied.headers});}catch{return errorPage("Consent expired or invalid",400);}
 }
 const scopes=[...new Set(form.getAll("scope").map(String))];if(scopes.some(s=>!ALLOWED_SCOPES.has(s)))return errorPage("Unsupported scope",400);
 if(!env.GITHUB_OAUTH_CLIENT_ID||!env.GITHUB_ALLOWED_USER_ID||!env.MCP_OAUTH_ISSUER)return errorPage("Authorization is not configured",503);
 try{
  const approved=await oauth.approveConsent(request,handle,{scope:scopes});
  const verifier=crypto.randomUUID()+crypto.randomUUID();
  const upstream=await oauth.beginUpstream(approved.request,{data:{verifier},headers:approved.headers});
  const callbackUrl=new URL("/callback",env.MCP_OAUTH_ISSUER).toString();
  const challenge=await pkceS256(verifier);
  const location=githubAuthorizeUrl({clientId:env.GITHUB_OAUTH_CLIENT_ID,callbackUrl,state:upstream.state,codeChallenge:challenge});
  upstream.headers.set("Location",location);upstream.headers.set("cache-control","no-store");
  return new Response(null,{status:302,headers:upstream.headers});
 }catch(e){if(e?.redirectTo)return Response.redirect(e.redirectTo,302);return errorPage("Unable to start GitHub authorization",400);}
}
async function exchangeGithubCode(code,verifier,env,fetcher){
 const callbackUrl=new URL("/callback",env.MCP_OAUTH_ISSUER).toString();
 const tokenResponse=await fetcher("https://github.com/login/oauth/access_token",{method:"POST",headers:{"accept":"application/json","content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:env.GITHUB_OAUTH_CLIENT_ID,client_secret:env.GITHUB_OAUTH_CLIENT_SECRET,code,redirect_uri:callbackUrl,code_verifier:verifier}).toString()});
 if(!tokenResponse.ok)throw new Error("GitHub token exchange failed");
 const token=await tokenResponse.json();if(typeof token.access_token!=="string"||!token.access_token)throw new Error("GitHub token response invalid");
 const userResponse=await fetcher("https://api.github.com/user",{headers:{authorization:"Bearer "+token.access_token,accept:"application/vnd.github+json","user-agent":"Training-Center-MCP"}});
 if(!userResponse.ok)throw new Error("GitHub identity lookup failed");
 const user=await userResponse.json();if(!user.id)throw new Error("GitHub identity response invalid");
 return "github:"+String(user.id);
}
async function callback(request,env,oauth,fetcher){
 if(request.method!=="GET")return new Response("Method not allowed",{status:405,headers:noStore});
 let original,data,headers;
 try{({request:original,data,headers}=await oauth.finishUpstream(request));}catch(e){return errorPage(e?.description||"Invalid or expired OAuth callback",400);}
 const url=new URL(request.url);if(url.searchParams.has("error")){headers.set("Location",safeRedirectError(original,"access_denied"));headers.set("cache-control","no-store");return new Response(null,{status:302,headers});}
 const code=url.searchParams.get("code");if(!code)return errorPage("Missing GitHub authorization code",400);
 try{
  const userId=await exchangeGithubCode(code,data.verifier,env,fetcher);
  if(!env.GITHUB_ALLOWED_USER_ID||userId!=="github:"+String(env.GITHUB_ALLOWED_USER_ID)){
   headers.set("Location",safeRedirectError(original,"access_denied"));headers.set("cache-control","no-store");return new Response(null,{status:302,headers});
  }
  const completed=await oauth.completeAuthorization({request:original,userId,metadata:{},scope:original.scope,props:{userId}});
  headers.set("Location",completed.redirectTo);headers.set("cache-control","no-store");return new Response(null,{status:302,headers});
 }catch{return errorPage("GitHub sign-in failed; no MCP token was issued",502);}
}
export async function handleMcpOAuthDefault(request,env,oauth,fetcher=globalThis.fetch){
 const path=new URL(request.url).pathname;
 if(path==="/authorize")return authorize(request,env,oauth);
 if(path==="/callback")return callback(request,env,oauth,fetcher);
 if(path==="/health"){
  if(request.method!=="GET")return new Response("Method not allowed",{status:405,headers:noStore});
  if(!env.DB)return Response.json({ok:false,storage:false},{status:503,headers:noStore});
  try{await env.DB.prepare("SELECT 1 AS connected").first();return Response.json({ok:true,storage:true,service:"training-center-mcp-oauth"},{headers:noStore});}
  catch{return Response.json({ok:false,storage:false},{status:503,headers:noStore});}
 }
 return new Response("Not found",{status:404,headers:noStore});
}
