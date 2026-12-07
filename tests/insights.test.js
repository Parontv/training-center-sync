import test from "node:test";
import assert from "node:assert/strict";
import { handleInsightsApi, insightsHtml } from "../src/insights.js";

test("insights page is mobile-friendly and does not persist the bearer token",()=>{
 const html=insightsHtml();
 assert.match(html,/name="viewport"/);
 assert.match(html,/\/insights-data/);
 assert.doesNotMatch(html,/localStorage|sessionStorage/);
});
test("insights API rejects missing bearer token",async()=>{
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=overview"),{SYNC_BEARER_TOKEN:"secret",DB:{}});
 assert.equal(r.status,401);
});
test("insights API rejects unknown metrics before querying D1",async()=>{
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=unknown",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB:{}});
 assert.equal(r.status,400);
});
test("weight metric uses the allowlisted view and bounded query",async()=>{
 let sql="",bindings=[];
 const DB={prepare(q){sql=q;return{bind(...a){bindings=a;return{all:async()=>({results:[{measurement_date:"2026-01-01",weight_kg:78}]})}}}}};
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=weight&from=2026-01-01&to=2026-12-31",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 const d=await r.json();assert.equal(r.status,200);assert.match(sql,/vw_tc_weight_measurements/);assert.deepEqual(bindings,["2026-01-01","2026-12-31",1001]);assert.equal(d.rows[0].weight_kg,78);
});
test("insights API rejects reversed date ranges",async()=>{
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=sleep&from=2026-12-31&to=2026-01-01",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB:{}});
 assert.equal(r.status,400);
});
