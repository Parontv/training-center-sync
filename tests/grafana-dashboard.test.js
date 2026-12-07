import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const dashboard = JSON.parse(await readFile(new URL("../grafana/dashboards/training-center-analytics.json", import.meta.url), "utf8"));

test("Garmin Connect-style dashboard uses the protected D1 insights API",()=>{
 assert.equal(dashboard.uid,"training-center-d1-analytics");
 assert.ok(dashboard.panels.length>=30,"expected a full Garmin-style dashboard, not a starter dashboard");
 const queries=dashboard.panels.flatMap(panel=>panel.targets||[]);
 assert.ok(queries.length>=30);
 assert.ok(queries.every(q=>q.url.includes("training-center-sync.listaconcerti.workers.dev")));
 assert.ok(queries.every(q=>!q.url.includes("TOKEN")&&!q.url.includes("Bearer")));
 assert.ok(queries.some(q=>q.url.includes("metric=activities")&&q.url.includes("$"+"{__timeFrom:date:YYYY-MM-DD}")&&q.url.includes("$"+"{__timeTo:date:YYYY-MM-DD}")));
 assert.ok(queries.every(q=>q.parser==="backend"));
 assert.ok(dashboard.panels.filter(p=>p.type==="table").every(p=>(p.targets||[]).every(q=>q.format==="table")));
});

test("dashboard covers all available normalized historical datasets",()=>{
 const metrics=new Set(dashboard.panels.flatMap(panel=>panel.targets||[]).map(q=>(q.url.match(/[?&]metric=([^&]+)/)||[])[1]));
 for(const metric of ["overview","activities","daily","sleep","hrv","weight","vo2"])assert.ok(metrics.has(metric),"missing metric "+metric);
});

test("dashboard includes Garmin health and training visual groups",()=>{
 const titles=dashboard.panels.map(p=>p.title);
 for(const title of ["Distanza per attività","Passi giornalieri","Durata del sonno","HRV: ultima notte e media settimanale","Peso corporeo","VO₂ max nel tempo"])assert.ok(titles.includes(title),"missing panel "+title);
});
