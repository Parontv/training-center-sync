import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {handleMcp} from "../src/mcp.js";

function req(body,token=null,method="POST"){
 return new Request("https://example.test/mcp",{method,headers:{...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json","Accept":"application/json, text/event-stream"},body:method==="POST"?JSON.stringify(body):undefined});
}
const env={DB:{prepare(sql){return {bind(){return this;},async first(){return {n:1};},async all(){return {results:[]}}};}}};
const call=(body,environment=env,trusted=true)=>handleMcp(req(body),environment,trusted);

test("MCP handler rejects requests without an OAuth-verified context",async()=>{
 const r=await call({jsonrpc:"2.0",id:1,method:"initialize"},env,false);
 assert.equal(r.status,401);
});
test("MCP initialize negotiates protocol and read-only tools",async()=>{
 const r=await call({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-11-25"}});
 assert.equal(r.status,200);const j=await r.json();assert.equal(j.result.serverInfo.name,"Training Center Garmin");assert.equal(j.result.protocolVersion,"2025-11-25");
});
test("MCP tools/list exposes only read tools",async()=>{
 const r=await call({jsonrpc:"2.0",id:2,method:"tools/list"});const j=await r.json();assert.equal(j.result.tools.length,7);assert.ok(j.result.tools.every(t=>!t.name.includes("sync")||t.name==="get_sync_status"));
});
test("MCP get_catalog bridges into analytics API",async()=>{
 const r=await call({jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"get_catalog",arguments:{}}});const j=await r.json();assert.equal(j.result.isError,false);assert.match(j.result.content[0].text,/datasets/);
});
test("MCP rejects incorrect content type",async()=>{
 const r=new Request("https://example.test/mcp",{method:"POST",headers:{"Content-Type":"text/plain","Accept":"application/json"},body:"{}"});assert.equal((await handleMcp(r,env,true)).status,415);
});
test("MCP requires supported Accept header",async()=>{
 const r=new Request("https://example.test/mcp",{method:"POST",headers:{"Content-Type":"application/json","Accept":"text/plain"},body:JSON.stringify({jsonrpc:"2.0",id:9,method:"ping"})});assert.equal((await handleMcp(r,env,true)).status,406);
});
test("MCP rejects unsupported methods",async()=>{
 const r=await call({jsonrpc:"2.0",id:4,method:"unknown"});assert.equal((await r.json()).error.code,-32601);
});
test("MCP rejects unknown and excess tool arguments",async()=>{
 const r=await call({jsonrpc:"2.0",id:12,method:"tools/call",params:{name:"get_catalog",arguments:{unexpected:1}}});const j=await r.json();assert.equal(j.result.isError,true);
});
test("MCP validates calendar dates before forwarding",async()=>{
 const r=await call({jsonrpc:"2.0",id:13,method:"tools/call",params:{name:"query_dataset",arguments:{dataset:"daily_records",from:"2026-02-31",to:"2026-03-01"}}});const j=await r.json();assert.equal(j.result.isError,true);assert.match(j.result.content[0].text,/valid YYYY-MM-DD/);
});
test("MCP bounds pagination arguments",async()=>{
 const r=await call({jsonrpc:"2.0",id:14,method:"tools/call",params:{name:"list_activities",arguments:{limit:101}}});const j=await r.json();assert.equal(j.result.isError,true);
});
test("MCP rejects unexpected arguments on overview",async()=>{
 const r=await call({jsonrpc:"2.0",id:15,method:"tools/call",params:{name:"get_overview",arguments:{limit:1}}});const j=await r.json();assert.equal(j.result.isError,true);
});
test("MCP accepts correctly formatted valid date ranges",async()=>{
 const r=await call({jsonrpc:"2.0",id:16,method:"tools/call",params:{name:"query_dataset",arguments:{dataset:"sleep",from:"2026-02-28",to:"2026-03-01"}}});const j=await r.json();assert.equal(j.result.isError,false);assert.equal(JSON.parse(j.result.content[0].text).ok,true);
});
test("MCP rejects oversized JSON requests",async()=>{
 const r=new Request("https://example.test/mcp",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:" ".repeat(33000)});assert.equal((await handleMcp(r,env,true)).status,413);
});
test("MCP rejects missing JSON-RPC id on non-notification",async()=>{
 const r=await call({jsonrpc:"2.0",method:"ping"});assert.equal((await r.json()).error.code,-32600);
});
test("OAuth-validated internal MCP path works without a legacy bearer token",async()=>{
 const r=await handleMcp(req({jsonrpc:"2.0",id:17,method:"tools/call",params:{name:"get_catalog",arguments:{}}}),{DB:env.DB},true);const j=await r.json();assert.equal(r.status,200);assert.equal(j.result.isError,false);assert.match(j.result.content[0].text,/datasets/);
});

test("Garmin ingestion Worker no longer exposes legacy ChatGPT routes",async()=>{
 const source=await readFile(new URL("../src/index.js",import.meta.url),"utf8");
 assert.equal(source.includes('import { handleMcp }'),false);
 assert.equal(source.includes('import { handleAnalyticsApi }'),false);
 assert.equal(source.includes('return handleMcp(request, env)'),false);
 assert.equal(source.includes('return handleAnalyticsApi(request, env)'),false);
});


test("MCP get_overview bridges to the live analytics overview contract",async()=>{
 const r=await call({jsonrpc:"2.0",id:18,method:"tools/call",params:{name:"get_overview",arguments:{}}});
 const j=await r.json();assert.equal(r.status,200);assert.equal(j.result.isError,false);
 const data=JSON.parse(j.result.content[0].text);
 assert.equal(data.ok,true);assert.deepEqual(Object.keys(data.counts).sort(),["activities","activity_details","daily_records","garmin_records","sync_runs"]);
});

test("MCP get_sync_status bridges to the latest sync-run contract",async()=>{
 const r=await call({jsonrpc:"2.0",id:19,method:"tools/call",params:{name:"get_sync_status",arguments:{}}});
 const j=await r.json();assert.equal(r.status,200);assert.equal(j.result.isError,false);
 const data=JSON.parse(j.result.content[0].text);
 assert.equal(data.ok,true);assert.ok(Object.prototype.hasOwnProperty.call(data,"latestRun"));
});
