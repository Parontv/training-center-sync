import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const dashboard = JSON.parse(await readFile(new URL("../grafana/dashboards/training-center-analytics.json", import.meta.url), "utf8"));

test("Garmin-inspired Grafana dashboard reads historical data from protected D1 API",()=>{
 assert.equal(dashboard.uid,"training-center-d1-analytics");
 assert.equal(dashboard.schemaVersion,41);
 assert.equal(dashboard.panels.filter(p=>p.type!=="row").length,32);
 const queries=dashboard.panels.flatMap(panel=>panel.targets||[]);
 assert.ok(queries.length>=30);
 assert.ok(queries.every(q=>q.url.includes("training-center-sync.listaconcerti.workers.dev")));
 assert.ok(queries.every(q=>!q.url.includes("TOKEN")&&!q.url.includes("Bearer")));
 assert.ok(queries.every(q=>q.parser==="backend"));
 assert.ok(queries.every(q=>q.url.includes("$"+"{__timeFrom:date:YYYY-MM-DD}")&&q.url.includes("$"+"{__timeTo:date:YYYY-MM-DD}") || q.url.includes("metric=overview")));
});

test("dashboard covers all supported D1 Garmin health domains",()=>{
 const metrics=new Set(dashboard.panels.flatMap(panel=>panel.targets||[]).map(q=>(q.url.match(/[?&]metric=([^&]+)/)||[])[1]));
 for(const metric of ["overview","activities","activity_types","daily","sleep","hrv","weight","vo2"])assert.ok(metrics.has(metric),"missing metric "+metric);
 const titles=dashboard.panels.map(p=>p.title);
 for(const title of ["Passi giornalieri","Fasi del sonno","HRV notturna e media settimanale","Attività per tipologia","Peso","VO₂ max"])assert.ok(titles.includes(title),"missing panel "+title);
});

test("dashboard does not request unsupported GPS or intraday panels",()=>{
 const titles=dashboard.panels.map(p=>p.title).join(" ");
 assert.doesNotMatch(titles,/GPS Track|Heart Rate Intraday|Sleep Intraday/);
});
