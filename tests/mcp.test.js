import test from "node:test";
import assert from "node:assert/strict";
import {handleMcp} from "../src/mcp.js";
function req(body,token="secret",method="POST"){return new Request("https://example.test/mcp",{method,headers:token?{Authorization:"Bearer "+token,"Content-Type":"application/json","Accept":"application/json, text/event-stream"}:{},body:method==="POST"?JSON.stringify(body):undefined});}
const env={CHATGPT_READ_TOKEN:"secret",DB:{prepare(sql){return {bind(){return this;},async first(){return {n:1};},async all(){return {results:[]}}};}}};
test("MCP endpoint requires bearer authentication",async()=>{assert.equal((await handleMcp(req({jsonrpc:"2.0",id:1,method:"initialize"},null),env)).status,401);});
test("MCP initialize negotiates protocol and read-only tools",async()=>{const r=await handleMcp(req({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-11-25"}}),env);assert.equal(r.status,200);const j=await r.json();assert.equal(j.result.serverInfo.name,"Training Center Garmin");assert.equal(j.result.protocolVersion,"2025-11-25");});
test("MCP tools/list exposes only read tools",async()=>{const r=await handleMcp(req({jsonrpc:"2.0",id:2,method:"tools/list"}),env);const j=await r.json();assert.equal(j.result.tools.length,6);assert.ok(j.result.tools.every(t=>!t.name.includes("sync")||t.name==="get_sync_status"));});
test("MCP get_catalog bridges into analytics API",async()=>{const r=await handleMcp(req({jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"get_catalog",arguments:{}}}),env);const j=await r.json();assert.equal(j.result.isError,false);assert.match(j.result.content[0].text,/datasets/);});
test("MCP rejects incorrect content type",async()=>{const r=new Request("https://example.test/mcp",{method:"POST",headers:{Authorization:"Bearer secret","Content-Type":"text/plain"},body:"{}"});assert.equal((await handleMcp(r,env)).status,415);});
test("MCP requires supported Accept header",async()=>{const r=new Request("https://example.test/mcp",{method:"POST",headers:{Authorization:"Bearer secret","Content-Type":"application/json","Accept":"text/plain"},body:JSON.stringify({jsonrpc:"2.0",id:9,method:"ping"})});assert.equal((await handleMcp(r,env)).status,406);});
test("MCP rejects unsupported methods",async()=>{const r=await handleMcp(req({jsonrpc:"2.0",id:4,method:"unknown"}),env);assert.equal((await r.json()).error.code,-32601);});
