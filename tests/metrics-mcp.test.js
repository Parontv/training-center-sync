import test from "node:test";
import assert from "node:assert/strict";
import { handleAnalyticsApi } from "../src/analytics.js";
import { handleMcp } from "../src/mcp.js";

function fakeDB() {
  const calls=[];
  return {calls,prepare(sql) {
    return {sql,args:[],bind(...args){this.args=args;calls.push({sql,args});return this;},
      async first(){return {total:2};},
      async all(){return {results:[{measurement_date:"2026-01-02",value:42}]};}};
  }};
}
function apiRequest(path) {
  return new Request("https://example.test"+path,{method:"GET"});
}
function mcpRequest(body) {
  return new Request("https://example.test/mcp",{method:"POST",
    headers:{"Content-Type":"application/json","Accept":"application/json, text/event-stream"},
    body:JSON.stringify(body)});
}
const validRange="from=2026-01-01&to=2026-01-31";

test("metrics API rejects calls without verified OAuth",async()=>{
 const r=await handleAnalyticsApi(apiRequest("/api/v1/metrics?metric=sleep&"+validRange),{DB:fakeDB()});
 assert.equal(r.status,401);
});
test("metrics API exposes only the six curated read-only metrics",async()=>{
 const db=fakeDB();
 for(const metric of ["daily","sleep","hrv","hrv_summaries","weight","vo2"]){
  const r=await handleAnalyticsApi(apiRequest("/api/v1/metrics?metric="+metric+"&"+validRange),{DB:db},{authVerified:true});
  assert.equal(r.status,200,metric);
  const j=await r.json();assert.equal(j.ok,true);assert.equal(j.metric,metric);assert.equal(j.rows.length,1);
 }
});
test("metrics API rejects unknown metric and invalid range",async()=>{
 const db=fakeDB();
 const unknown=await handleAnalyticsApi(apiRequest("/api/v1/metrics?metric=profile_settings&"+validRange),{DB:db},{authVerified:true});
 assert.equal(unknown.status,400);
 const invalid=await handleAnalyticsApi(apiRequest("/api/v1/metrics?metric=sleep&from=2026-02-31&to=2026-03-01"),{DB:db},{authVerified:true});
 assert.equal(invalid.status,400);
});
test("metrics API uses bounded parameterized queries against fixed views",async()=>{
 const db=fakeDB();
 const r=await handleAnalyticsApi(apiRequest("/api/v1/metrics?metric=weight&"+validRange+"&limit=10&offset=5"),{DB:db},{authVerified:true});
 assert.equal(r.status,200);
 assert.ok(db.calls.some(x=>x.sql.includes("vw_tc_weight_measurements")&&x.args[0]==="2026-01-01"&&x.args[1]==="2026-01-31"&&x.args[2]===10&&x.args[3]===5));
 assert.ok(db.calls.every(x=>!x.sql.includes("raw_json")));
});
test("MCP advertises and dispatches normalized metrics tool",async()=>{
 const db=fakeDB();
 const initialized=await handleMcp(mcpRequest({jsonrpc:"2.0",id:1,method:"tools/list"}),{DB:db},true);
 const list=await initialized.json();
 assert.ok(list.result.tools.some(x=>x.name==="query_metrics"));
 const r=await handleMcp(mcpRequest({jsonrpc:"2.0",id:2,method:"tools/call",params:{name:"query_metrics",arguments:{metric:"sleep",from:"2026-01-01",to:"2026-01-31",limit:20}}}),{DB:db},true);
 assert.equal(r.status,200);
 const j=await r.json();assert.equal(j.result.isError,false);
 const payload=JSON.parse(j.result.content[0].text);
 assert.equal(payload.metric,"sleep");assert.equal(payload.ok,true);
});
test("MCP validates metric names and date ranges before database access",async()=>{
 const db=fakeDB();
 const r=await handleMcp(mcpRequest({jsonrpc:"2.0",id:3,method:"tools/call",params:{name:"query_metrics",arguments:{metric:"unknown",from:"2026-01-01",to:"2026-01-02"}}}),{DB:db},true);
 const j=await r.json();assert.equal(j.result.isError,true);assert.equal(db.calls.length,0);
});

test("MCP query_metrics requires a complete date range",async()=>{
 const db=fakeDB();
 const r=await handleMcp(mcpRequest({jsonrpc:"2.0",id:4,method:"tools/call",params:{name:"query_metrics",arguments:{metric:"sleep",from:"2026-01-01"}}}),{DB:db},true);
 const j=await r.json();assert.equal(j.result.isError,true);assert.equal(db.calls.length,0);
});

test("metrics readiness reports missing views without reading personal records",async()=>{
 const db={prepare(sql){return {sql,args:[],bind(...args){this.args=args;return this;},async all(){return {results:[{name:"vw_tc_daily_metrics"},{name:"vw_tc_sleep_metrics"}]};},async first(){throw new Error("counts must not run while views are missing");}};}};
 const r=await handleAnalyticsApi(apiRequest("/api/v1/metrics/status"),{DB:db},{authVerified:true});
 const j=await r.json();assert.equal(r.status,200);assert.equal(j.ready,false);assert.equal(j.availableViews,2);assert.equal(j.missing.length,4);assert.deepEqual(j.counts,{});
});
test("metrics readiness returns row counts when all six views exist",async()=>{
 const names=["vw_tc_daily_metrics","vw_tc_sleep_metrics","vw_tc_hrv_daily","vw_tc_hrv_summaries","vw_tc_weight_measurements","vw_tc_vo2_measurements"];
 const db={prepare(sql){return {bind(){return this;},async all(){return {results:names.map(name=>({name}))};},async first(){return {n:12};}};}};
 const r=await handleAnalyticsApi(apiRequest("/api/v1/metrics/status"),{DB:db},{authVerified:true});
 const j=await r.json();assert.equal(j.ready,true);assert.equal(j.availableViews,6);assert.equal(Object.keys(j.counts).length,6);
});
