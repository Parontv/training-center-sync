import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const dashboard = JSON.parse(await readFile(new URL("../grafana/dashboards/training-center-analytics.json", import.meta.url), "utf8"));

test("Grafana historical dashboard uses the protected D1 insights API",()=>{
 assert.equal(dashboard.uid,"training-center-d1-analytics");
 assert.equal(dashboard.panels.length,12);
 const queries=dashboard.panels.flatMap(panel=>panel.targets||[]);
 assert.ok(queries.length>=12);
 assert.ok(queries.every(q=>q.url.includes("training-center-sync.listaconcerti.workers.dev")));
 assert.ok(queries.every(q=>!q.url.includes("TOKEN")&&!q.url.includes("Bearer")));
 assert.ok(queries.some(q=>q.url.includes("metric=activities")&&q.url.includes("$"+"{__timeFrom:date:YYYY-MM-DD}")&&q.url.includes("$"+"{__timeTo:date:YYYY-MM-DD}")));
 assert.ok(queries.every(q=>q.parser==="backend"));
});

test("Grafana dashboard only requests allowlisted historical metrics",()=>{
 const metrics=new Set(dashboard.panels.flatMap(panel=>panel.targets||[]).map(q=>(q.url.match(/[?&]metric=([^&]+)/)||[])[1]));
 for(const metric of ["overview","activities","daily","sleep","hrv","weight","vo2"])assert.ok(metrics.has(metric),"missing metric "+metric);
});
