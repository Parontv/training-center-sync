import test from "node:test";
import assert from "node:assert/strict";
import { handleWrappedApi, wrappedHtml } from "../src/wrapped.js";

test("Wrapped page is mobile friendly and does not persist the token",()=>{
 const html=wrappedHtml();
 assert.match(html,/name="viewport"/);
 assert.match(html,/\/wrapped-data/);
 assert.doesNotMatch(html,/localStorage|sessionStorage/);
 assert.match(html,/Cloudflare D1/);
 assert.match(html,/const esc=v=>/);
 assert.match(html,/esc\\\(x\\.sport\\\)/);
});

test("Wrapped API rejects missing bearer token",async()=>{
 const r=await handleWrappedApi(new Request("https://x.test/wrapped-data?year=2026"),{SYNC_BEARER_TOKEN:"secret",DB:{}});
 assert.equal(r.status,401);
});

test("Wrapped API validates the year before querying D1",async()=>{
 let called=false;
 const DB={prepare(){called=true;throw Error("must not query")}};
 const r=await handleWrappedApi(new Request("https://x.test/wrapped-data?year=2010",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 assert.equal(r.status,400);
 assert.equal(called,false);
});

test("Wrapped API aggregates historical metrics directly from D1",async()=>{
 const seen=[];
 const DB={prepare(sql){seen.push(sql);return{bind(...args){return{
  all:async()=>({results:sql.includes("GROUP BY substr(start_time_local,6,2)")?[{month:"01",distance_km:120,activities:8}]:sql.includes("GROUP BY activity_type")?[{sport:"gravel_cycling",count:5,distance_km:90,duration_s:14000}]:[]}),
  first:async()=>sql.includes("COUNT(*) AS count,COUNT(DISTINCT")?{count:8,active_days:6,distance_km:120,duration_s:22000,avg_hr:135}:sql.includes("vw_tc_daily_metrics")?{days:6,steps:60000,avg_steps:10000}:sql.includes("vw_tc_sleep_metrics")?{count:6,avg_sleep_seconds:27000,avg_score:82}:sql.includes("vw_tc_hrv_daily")?{count:6,avg_ms:54}:sql.includes("first_kg")?{first_kg:79,last_kg:78}:sql.includes("vw_tc_vo2_measurements")?{count:2,best:49}:{} 
 }}}}};
 const r=await handleWrappedApi(new Request("https://x.test/wrapped-data?year=2026",{headers:{Authorization:"Bearer secret"}}),{SYNC_BEARER_TOKEN:"secret",DB});
 const d=await r.json();
 assert.equal(r.status,200);
 assert.equal(d.year,2026);
 assert.equal(d.activities.distance_km,120);
 assert.equal(d.monthly.length,12);
 assert.equal(d.monthly[0].distance_km,120);
 assert.equal(d.sports[0].sport,"gravel_cycling");
 assert.equal(d.sleep.avg_score,82);
 assert.equal(d.hrv.avg_ms,54);
 assert.equal(d.weight.delta_kg,-1);
 assert.equal(d.vo2.best,49);
 assert.equal(seen.length,8);
});
