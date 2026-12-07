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
test("daily metric exposes the complete normalized Garmin daily fields",async()=>{
 let sql="";
 const DB={prepare(q){sql=q;return{bind(){return{all:async()=>({results:[{metric_date:"2026-01-01",steps:9000,steps_distance_m:6500,respiration_average:14}]})}}}}};
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=daily&from=2026-01-01&to=2026-12-31",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 const d=await r.json();assert.equal(r.status,200);assert.match(sql,/steps_distance_m/);assert.match(sql,/moderate_intensity_minutes/);assert.match(sql,/respiration_average/);assert.equal(d.rows[0].steps,9000);
});
test("sleep metric collapses multiple Garmin sources to one row per calendar day",async()=>{
 let sql="";
 const DB={prepare(q){sql=q;return{bind(){return{all:async()=>({results:[{measurement_date:"2026-01-01",sleep_seconds:27000,source_records:2}]})}}}}};
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=sleep&from=2026-01-01&to=2026-12-31",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 const d=await r.json();assert.equal(r.status,200);assert.match(sql,/GROUP BY COALESCE\(garmin_calendar_date, archive_date\)/);assert.equal(d.rows[0].source_records,2);
});
test("HRV metric deduplicates same-day Garmin summary records",async()=>{
 let sql="";
 const DB={prepare(q){sql=q;return{bind(){return{all:async()=>({results:[{measurement_date:"2026-01-01",last_night_avg_ms:45}]})}}}}};
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=hrv&from=2026-01-01&to=2026-12-31",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 const d=await r.json();assert.equal(r.status,200);assert.match(sql,/GROUP BY measurement_date/);assert.equal(d.rows[0].last_night_avg_ms,45);
});
test("activity type summary is an allowlisted aggregate",async()=>{
 let sql="",bindings=[];
 const DB={prepare(q){sql=q;return{bind(...a){bindings=a;return{all:async()=>({results:[{activity_type:"running",activity_count:10}]})}}}}};
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=activity_types&from=2026-01-01&to=2026-12-31",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 const d=await r.json();assert.equal(r.status,200);assert.match(sql,/GROUP BY COALESCE\(activity_type,'Altro'\)/);assert.deepEqual(bindings,["2026-01-01","2026-12-31",1001]);assert.equal(d.rows[0].activity_count,10);
});
test("insights API rejects reversed date ranges",async()=>{
 const r=await handleInsightsApi(new Request("https://x.test/insights-data?metric=sleep&from=2026-12-31&to=2026-01-01",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB:{}});
 assert.equal(r.status,400);
});
