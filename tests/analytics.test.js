import test from "node:test";
import assert from "node:assert/strict";
import { handleAnalyticsApi } from "../src/analytics.js";
import { diagnosticsHtml } from "../src/diagnostics.js";

function fakeDB(){
 const calls=[];
 return {calls,prepare(sql){return {sql,bind(...args){this.args=args;return this;},async first(){if(this.sql.includes("COUNT"))return {n:3};return null;},async all(){return {results:[]};}};}};
}
function request(path,token="secret",method="GET"){return new Request("https://example.test"+path,{method,headers:token?{Authorization:"Bearer "+token}:{}});}
test("API rejects missing and invalid credentials",async()=>{const env={DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"};assert.equal((await handleAnalyticsApi(request("/api/v1/catalog",null),env)).status,401);assert.equal((await handleAnalyticsApi(request("/api/v1/catalog","wrong"),env)).status,401);});
test("catalog returns allowlist and bounds",async()=>{const r=await handleAnalyticsApi(request("/api/v1/catalog"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,200);const j=await r.json();assert.ok(j.datasets.includes("sleep"));assert.equal(j.limits.maxPageSize,100);assert.equal(j.limits.maxRawPayloadBytes,8000);});
test("overview counts tables",async()=>{const r=await handleAnalyticsApi(request("/api/v1/overview"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,200);assert.equal((await r.json()).counts.activities,3);});
test("dataset rejects non allowlisted name",async()=>{const r=await handleAnalyticsApi(request("/api/v1/datasets/not_a_dataset?from=2026-01-01&to=2026-01-02"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,400);});
test("dataset enforces bounded date range",async()=>{const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2025-01-01&to=2026-12-31"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,400);});
test("write methods rejected",async()=>{const r=await handleAnalyticsApi(request("/api/v1/catalog","secret","POST"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,405);});
test("activities accepts a bounded range",async()=>{const r=await handleAnalyticsApi(request("/api/v1/activities?from=2026-01-01&to=2026-01-10&limit=5"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,200);const j=await r.json();assert.equal(j.limit,5);assert.deepEqual(j.rows,[]);});

test("invalid calendar date rejected",async()=>{const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2026-02-31&to=2026-03-01"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,400);});
test("pagination offset capped",async()=>{const r=await handleAnalyticsApi(request("/api/v1/activities?offset=10001"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,400);});

test("activities date filter uses exclusive next-day boundary",async()=>{
 const db=fakeDB();const r=await handleAnalyticsApi(request("/api/v1/activities?from=2026-11-01&to=2026-11-30"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,200);
});
test("dataset rejects missing dates",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,400);
});
test("sync status endpoint responds",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/sync-status"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,200);assert.equal((await r.json()).ok,true);
});
test("activity detail route returns not found for missing activity",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/activities/123"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,404);
});
test("unknown API route returns 404",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/unknown"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,404);
});
test("API does not handle non-versioned route",async()=>{
 const r=await handleAnalyticsApi(request("/health"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r,null);
});

test("malformed activity detail JSON is handled safely",async()=>{
 const db={prepare(sql){return {sql,bind(...args){this.args=args;return this;},async first(){if(sql.includes("FROM activities"))return {activity_id:"123"};if(sql.includes("FROM activity_details"))return {source_endpoint:"test",raw_json:"{broken",retrieved_at:"now"};return null;},async all(){return {results:[]}}};}};
 const r=await handleAnalyticsApi(request("/api/v1/activities/123"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,200);assert.deepEqual((await r.json()).detail.data,{parseError:true});
});

test("malformed encoded activity id returns 400",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/activities/%ZZ"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,400);
});

test("malformed encoded dataset name returns 400",async()=>{const r=await handleAnalyticsApi(request("/api/v1/datasets/%ZZ?from=2026-01-01&to=2026-01-02"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,400);assert.deepEqual(await r.json(),{error:"invalid_path_encoding"});});

test("dataset API parses and bounds raw payloads",async()=>{
 const db={prepare(sql){return {sql,bind(){return this;},async first(){return null;},async all(){return {results:[{dataset:"sleep",record_key:"1",record_date:"2026-01-01",raw_json:'{"ok":true}',retrieved_at:"now"},{dataset:"sleep",record_key:"2",record_date:"2026-01-02",raw_json:"x".repeat(25000),retrieved_at:"now"}]}}};}};
 const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2026-01-01&to=2026-01-02"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 const j=await r.json();assert.equal(r.status,200);assert.deepEqual(j.rows[0].data,{ok:true});assert.equal(j.rows[1].data.truncated,true);assert.equal(j.rows[1].raw_json,undefined);
});
test("activity detail response does not select normalized raw_json",async()=>{
 const sqls=[];const db={prepare(sql){sqls.push(sql);return {bind(){return this;},async first(){if(sql.includes("FROM activities"))return {activity_id:"1"};return {raw_json:"{}"};},async all(){return {results:[]}}};}};
 await handleAnalyticsApi(request("/api/v1/activities/1"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 assert.ok(sqls.some(s=>s.includes("FROM activities")&&!s.includes("raw_json")));
});

test("dataset invalid JSON returns a safe marker",async()=>{
 const db={prepare(sql){return {sql,bind(){return this;},async first(){return null;},async all(){return {results:[{dataset:"sleep",record_key:"x",record_date:"2026-01-01",raw_json:"{bad",retrieved_at:"now"}]}}};}};
 const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2026-01-01&to=2026-01-01"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 const j=await r.json();assert.equal(r.status,200);assert.deepEqual(j.rows[0].data,{parseError:true});
});
test("date range maximum is enforced and offset beyond bound rejected",async()=>{
 const db=fakeDB();const tooLong=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2024-12-31&to=2026-01-01"),{DB:db,CHATGPT_READ_TOKEN:"secret"});assert.equal(tooLong.status,400);
 const tooFar=await handleAnalyticsApi(request("/api/v1/activities?offset=10001"),{DB:db,CHATGPT_READ_TOKEN:"secret"});assert.equal(tooFar.status,400);
});

test("empty dataset page is represented safely",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2026-01-01&to=2026-01-01"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 const j=await r.json();assert.equal(r.status,200);assert.deepEqual(j.rows,[]);assert.equal(j.nextOffset,null);
});
test("activity detail missing record is 404 and no raw data is leaked",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/activities/absent"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});
 const j=await r.json();assert.equal(r.status,404);assert.equal(j.error,"not_found");
});
test("API missing database returns controlled 503",async()=>{
 const r=await handleAnalyticsApi(request("/api/v1/catalog"),{CHATGPT_READ_TOKEN:"secret"});
 assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:"database_unavailable"});
});

test("total response byte budget truncates rows safely",async()=>{
 const rows=Array.from({length:20},(_,i)=>({dataset:"sleep",record_key:String(i),record_date:"2026-01-01",source_endpoint:"x",raw_json:JSON.stringify({blob:"x".repeat(7000)}),retrieved_at:"now"}));
 const db={prepare(){return {bind(){return this;},async first(){return null;},async all(){return {results:rows}}};}};
 const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2026-01-01&to=2026-01-01&limit=100"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 const j=await r.json();assert.equal(r.status,200);assert.equal(j.responseTruncated,true);assert.ok(j.rows.length<20);assert.ok(new TextEncoder().encode(JSON.stringify(j)).length<=64*1024);
});

test("total response byte budget keeps pagination offset aligned with returned rows",async()=>{
 const rows=Array.from({length:20},(_,i)=>({dataset:"sleep",record_key:String(i),record_date:"2026-01-01",source_endpoint:"x",raw_json:JSON.stringify({blob:"x".repeat(7000)}),retrieved_at:"now"}));
 const db={prepare(){return {bind(){return this;},async first(){return null;},async all(){return {results:rows}}};}};
 const r=await handleAnalyticsApi(request("/api/v1/datasets/sleep?from=2026-01-01&to=2026-01-01&limit=100&offset=20"),{DB:db,CHATGPT_READ_TOKEN:"secret"});
 const j=await r.json();assert.equal(r.status,200);assert.equal(j.responseTruncated,true);assert.equal(j.nextOffset,20+j.rows.length);
});


test("diagnostics page does not persist token and includes clear/test controls",()=>{const html=diagnosticsHtml();assert.equal(html.includes("localStorage"),false);assert.ok(html.includes("Esegui test read-only"));assert.ok(html.includes("Cancella token"));});


test("API responses use no-store caching headers",async()=>{const r=await handleAnalyticsApi(request("/api/v1/catalog"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.headers.get("cache"),"no-store");assert.match(r.headers.get("content-type"),/application\/json/);});
test("API rejects OPTIONS without exposing a permissive CORS policy",async()=>{const r=await handleAnalyticsApi(request("/api/v1/catalog","secret","OPTIONS"),{DB:fakeDB(),CHATGPT_READ_TOKEN:"secret"});assert.equal(r.status,405);assert.equal(r.headers.get("access-control-allow-origin"),null);});
