import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/readonly.js";
const env={CHATGPT_READ_TOKEN:"secret",DB:{prepare(sql){return {bind(){return this;},async first(){return {connected:1,n:1};},async all(){return {results:[]}}};}}};
test("isolated read-only worker health uses D1",async()=>{const r=await worker.fetch(new Request("https://readonly.test/health"),env);assert.equal(r.status,200);assert.equal((await r.json()).storage,true);});
test("isolated worker exposes no sync or admin routes",async()=>{for(const path of ["/sync","/run","/export","/status","/dashboard","/diagnostics","/dashboard-browser"]){const r=await worker.fetch(new Request("https://readonly.test"+path),env);assert.equal(r.status,404,path+" must not exist");}});
test("isolated worker exposes authenticated analytics API only",async()=>{const r=await worker.fetch(new Request("https://readonly.test/api/v1/catalog"),env);assert.equal(r.status,401);});
test("isolated worker rejects unsupported methods",async()=>{const r=await worker.fetch(new Request("https://readonly.test/health",{method:"POST"}),env);assert.equal(r.status,404);});
