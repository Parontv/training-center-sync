import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pkceS256, githubAuthorizeUrl, consentHtml, handleMcpOAuthDefault } from "../src/mcp-oauth-handler.js";
const original={clientId:"test-client",redirectUri:"https://client.test/callback",scope:["mcp:read"],state:"client-state",issuer:"https://issuer.test"};
function mockOAuth(){
 return {parseAuthRequest:async()=>original,describeConsent:async()=>({clientName:"Safe Client",clientDomain:"client.test",redirectHost:"client.test",scope:["mcp:read"]}),beginConsent:async()=>({handle:"consent-handle",headers:new Headers({"set-cookie":"consent=bound"})}),approveConsent:async(req,h,opt)=>({request:{...original,scope:opt.scope},headers:new Headers({"set-cookie":"approved=bound"})}),denyConsent:async()=>({headers:new Headers({Location:"https://client.test/callback?error=access_denied"})}),beginUpstream:async(req,opt)=>({state:"upstream-state",headers:opt.headers}),finishUpstream:async()=>({request:original,data:{verifier:"verifier"},headers:new Headers({"set-cookie":"clear=1"})}),completeAuthorization:async({userId,scope})=>{assert.equal(userId,"github:42");assert.deepEqual(scope,["mcp:read"]);return {redirectTo:"https://client.test/callback?code=issued"}}};
}
function req(path,method="GET",body){return new Request("https://worker.test"+path,{method,headers:method==="POST"?{"content-type":"application/x-www-form-urlencoded"}:{},body});}
test("PKCE S256 matches the RFC 7636 test vector",async()=>{assert.equal(await pkceS256("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),"E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");});
test("GitHub authorization URL pins state, callback, scope and S256",()=>{const u=new URL(githubAuthorizeUrl({clientId:"id",callbackUrl:"https://worker.test/callback",state:"state",codeChallenge:"challenge"}));assert.equal(u.origin,"https://github.com");assert.equal(u.searchParams.get("state"),"state");assert.equal(u.searchParams.get("scope"),"read:user");assert.equal(u.searchParams.get("code_challenge_method"),"S256");assert.equal(u.searchParams.get("redirect_uri"),"https://worker.test/callback");});
test("consent page escapes client-controlled metadata and displays the redirect host",()=>{const html=consentHtml({clientName:"<script>",clientDomain:"evil.test",redirectHost:"client.test",scope:["mcp:read"]},"h");assert.doesNotMatch(html,/<script>/);assert.match(html,/client\.test/);assert.match(html,/mcp:read/);});
test("GET /authorize displays bound consent without granting",async()=>{const o=mockOAuth();const r=await handleMcpOAuthDefault(req("/authorize"),{MCP_OAUTH_ISSUER:"https://worker.test"},o);assert.equal(r.status,200);assert.match(await r.text(),/Safe Client/);assert.equal(r.headers.get("x-frame-options"),"DENY");});
test("POST /authorize approval redirects to GitHub with state and challenge",async()=>{const o=mockOAuth();const body=new URLSearchParams({handle:"consent-handle",decision:"approve",scope:"mcp:read"});const r=await handleMcpOAuthDefault(req("/authorize","POST",body),{MCP_OAUTH_ISSUER:"https://worker.test",GITHUB_OAUTH_CLIENT_ID:"id",GITHUB_ALLOWED_USER_ID:"42"},o);assert.equal(r.status,302);const u=new URL(r.headers.get("location"));assert.equal(u.origin,"https://github.com");assert.equal(u.searchParams.get("state"),"upstream-state");assert.equal(u.searchParams.get("scope"),"read:user");});
test("POST /authorize preserves offline_access while requiring mcp:read",async()=>{const o=mockOAuth();let granted=[];const approve=o.approveConsent;o.approveConsent=async(req,h,opt)=>{granted=opt.scope;return approve(req,h,opt);};const body=new URLSearchParams({handle:"consent-handle",decision:"approve",scope:"mcp:read"});body.append("scope","offline_access");const r=await handleMcpOAuthDefault(req("/authorize","POST",body),{MCP_OAUTH_ISSUER:"https://worker.test",GITHUB_OAUTH_CLIENT_ID:"id",GITHUB_ALLOWED_USER_ID:"42"},o);assert.equal(r.status,302);assert.deepEqual(granted,["mcp:read","offline_access"]);});
test("POST /authorize deny does not begin upstream sign-in",async()=>{const o=mockOAuth();let started=false;o.beginUpstream=async()=>{started=true;};const body=new URLSearchParams({handle:"consent-handle",decision:"deny"});const r=await handleMcpOAuthDefault(req("/authorize","POST",body),{},o);assert.equal(r.status,302);assert.equal(started,false);});
test("callback exchanges GitHub code, maps stable user ID and issues MCP grant without storing upstream token",async()=>{
 const o=mockOAuth();let completeArgs; o.completeAuthorization=async(args)=>{completeArgs=args;return {redirectTo:"https://client.test/callback?code=issued"}};
 let calls=0;const fetcher=async(url,init)=>{calls++;if(String(url).includes("access_token")){assert.equal(init.headers["content-type"],"application/x-www-form-urlencoded");const form=new URLSearchParams(init.body);assert.equal(form.get("code_verifier"),"verifier");assert.equal(form.get("redirect_uri"),"https://worker.test/callback");return new Response(JSON.stringify({access_token:"upstream-secret"}),{status:200});}assert.equal(init.headers.authorization,"Bearer upstream-secret");return new Response(JSON.stringify({id:42}),{status:200});};
 const r=await handleMcpOAuthDefault(req("/callback?code=gh-code"),{MCP_OAUTH_ISSUER:"https://worker.test",GITHUB_OAUTH_CLIENT_ID:"id",GITHUB_OAUTH_CLIENT_SECRET:"secret",GITHUB_ALLOWED_USER_ID:"42"},o,fetcher);assert.equal(r.status,302);assert.equal(r.headers.get("location"),"https://client.test/callback?code=issued");assert.equal(calls,2);assert.equal(completeArgs.userId,"github:42");assert.deepEqual(completeArgs.props,{userId:"github:42"});assert.equal("githubToken" in completeArgs.props,false);
});
test("health probes only D1 SELECT and rejects missing storage",async()=>{const r=await handleMcpOAuthDefault(req("/health"),{DB:{prepare(sql){assert.match(sql,/SELECT 1/);return {first:async()=>({connected:1})};}}},{});assert.equal(r.status,200);const bad=await handleMcpOAuthDefault(req("/health"),{},{});assert.equal(bad.status,503);});
test("default handler exposes no sync or write routes",async()=>{for(const path of ["/sync","/export","/run","/dashboard","/api/v1/overview"]){const r=await handleMcpOAuthDefault(req(path),{},{});assert.equal(r.status,404,path);}});

test("callback refuses identities outside the owner allowlist and issues no grant",async()=>{
 const o=mockOAuth();let grants=0;o.completeAuthorization=async()=>{grants++;return {redirectTo:"https://client.test/callback?code=issued"}};
 const fetcher=async(url,init)=>String(url).includes("access_token")?new Response(JSON.stringify({access_token:"upstream-secret"}),{status:200}):new Response(JSON.stringify({id:42}),{status:200});
 const r=await handleMcpOAuthDefault(req("/callback?code=gh-code"),{MCP_OAUTH_ISSUER:"https://worker.test",GITHUB_OAUTH_CLIENT_ID:"id",GITHUB_OAUTH_CLIENT_SECRET:"secret",GITHUB_ALLOWED_USER_ID:"7"},o,fetcher);
 assert.equal(r.status,302);const u=new URL(r.headers.get("location"));assert.equal(u.searchParams.get("error"),"access_denied");assert.equal(u.searchParams.get("state"),"client-state");assert.equal(u.searchParams.get("iss"),"https://issuer.test");assert.equal(grants,0);
});
test("callback fails closed when the owner allowlist is missing",async()=>{
 const o=mockOAuth();let grants=0;o.completeAuthorization=async()=>{grants++;return {redirectTo:"https://client.test/callback?code=issued"}};
 const fetcher=async(url,init)=>String(url).includes("access_token")?new Response(JSON.stringify({access_token:"upstream-secret"}),{status:200}):new Response(JSON.stringify({id:42}),{status:200});
 const r=await handleMcpOAuthDefault(req("/callback?code=gh-code"),{MCP_OAUTH_ISSUER:"https://worker.test",GITHUB_OAUTH_CLIENT_ID:"id",GITHUB_OAUTH_CLIENT_SECRET:"secret"},o,fetcher);
 assert.equal(r.status,302);assert.equal(new URL(r.headers.get("location")).searchParams.get("error"),"access_denied");assert.equal(grants,0);
});
test("authorization approval fails closed if deployment identity configuration is missing",async()=>{
 const o=mockOAuth();const body=new URLSearchParams({handle:"consent-handle",decision:"approve",scope:"mcp:read"});
 const r=await handleMcpOAuthDefault(req("/authorize","POST",body),{},o);assert.equal(r.status,503);
});
test("OAuth worker publishes the protected-resource read scope and owner allowlist",async()=>{
 const worker=await readFile(new URL("../src/mcp-oauth-worker.ts",import.meta.url),"utf8");
 const config=await readFile(new URL("../wrangler.mcp-oauth.toml",import.meta.url),"utf8");
 assert.match(worker,/requiredScopes\s*:\s*\[\s*"mcp:read"\s*\]/);
 assert.match(worker,/scopesSupported\s*:\s*\[\s*"mcp:read"\s*,\s*"offline_access"\s*\]/);
 assert.match(config,/GITHUB_ALLOWED_USER_ID\s*=\s*"321569223"/);
});

test("OAuth Worker routes /health before the provider and forwards all other paths",async()=>{
 const worker=await readFile(new URL("../src/mcp-oauth-worker.ts",import.meta.url),"utf8");
 assert.match(worker,/if\s*\(url\.pathname\s*===\s*"\/health"\)\s*\{\s*return handleMcpOAuthDefault\(request,\s*env,\s*env\.OAUTH_PROVIDER\);/);
 assert.match(worker,/return oauthProvider\.fetch\(request,\s*env,\s*ctx\);/);
});
