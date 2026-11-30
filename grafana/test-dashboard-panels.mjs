#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const d=JSON.parse(fs.readFileSync('grafana/training-center-dashboard-scaffold.json','utf8'));
assert.equal(d.uid,'training-center-garmin-api');
assert.equal(d.title,'Training Center · Garmin');
assert.equal(d.panels.length,8);
assert.deepEqual(d.panels.map(p=>p.id),[1,2,3,4,5,6,7,8]);
const expected=[
 ['activities.daily','timeseries','/training/summary?from=$from&to=$to'],
 ['activities.daily','timeseries','/training/summary?from=$from&to=$to'],
 ['activities.daily','timeseries','/training/summary?from=$from&to=$to'],
 ['activities.daily','timeseries','/training/summary?from=$from&to=$to'],
 ['activities.daily','timeseries','/training/summary?from=$from&to=$to'],
 ['activities.byType','table','/training/summary?from=$from&to=$to'],
 ['dailyRecords.rows','table','/training/summary?from=$from&to=$to'],
 ['activities','table','/training/activities?from=$from&to=$to&limit=200']];
for(let i=0;i<d.panels.length;i++){
 const p=d.panels[i],t=p.targets[0];
 assert.ok(p.title);
 assert.equal(p.type,expected[i][1]);
 assert.equal(t.rootSelector,expected[i][0]);
 assert.equal(t.source,'url');assert.equal(t.type,'json');
 assert.ok(t.url.includes(expected[i][2]),'panel '+p.id+' must use its intended API endpoint');
 assert.ok(t.url.startsWith('https://'));
 assert.equal(p.datasource.uid,'infinity','placeholder datasource must be clearly identified');
 assert.ok(Array.isArray(t.columns)&&t.columns.length>0,'panel '+p.id+' must declare fields explicitly');
 for(const c of t.columns){assert.ok(c.selector&&c.type,'panel '+p.id+' has malformed column mapping');assert.ok(['string','number','time','boolean'].includes(c.type),'panel '+p.id+' uses supported Infinity column type '+c.type);}
}
// Cross-check panel field selectors against the Worker response contract.
const worker=fs.readFileSync('src/index.js','utf8');
const summaryStart=worker.indexOf('url.pathname === "/training/summary"');
const summaryEnd=worker.indexOf('url.pathname === "/dashboard-record-dates"',summaryStart);
assert.ok(summaryStart>=0&&summaryEnd>summaryStart,'summary route boundaries');
const summary=worker.slice(summaryStart,summaryEnd);
const activityStart=worker.indexOf('url.pathname === "/training/activities"');
const activityEnd=worker.indexOf('url.pathname === "/training/catalog"',activityStart);
assert.ok(activityStart>=0&&activityEnd>activityStart,'activities route boundaries');
const activitiesRoute=worker.slice(activityStart,activityEnd);
const allowedFields={
  'activities.daily':['date','activities','distance_m','duration_s','calories','avg_hr','max_hr','activities_with_avg_hr'],
  'activities.byType':['activity_type','activities'],
  'dailyRecords.rows':['record_date','dataset','records','updated_at'],
  'activities':['activity_id','start_time_local','activity_type','activity_name','distance_m','duration_s','calories','average_hr','max_hr']
};
for(const p of d.panels){
 const t=p.targets[0],fields=allowedFields[t.rootSelector];
 assert.ok(fields,'panel '+p.id+' root selector has an API contract');
 for(const col of t.columns)assert.ok(fields.includes(col.selector),'panel '+p.id+' field '+col.selector+' exists in API contract');
}
assert.ok(summary.includes('activities_with_avg_hr'),'summary response includes HR coverage field');
assert.ok(activitiesRoute.includes('activity_id, start_time_local, activity_type, activity_name'),'activity endpoint exposes expected table fields');
const raw=JSON.stringify(d);
assert.ok(!/Bearer\\s+[A-Za-z0-9._-]{12,}/i.test(raw),'no embedded bearer credentials');
assert.ok(!raw.includes('SYNC_BEARER_TOKEN')&&!raw.includes('GRAFANA_READ_TOKEN'));
console.log('PASS: panel count, endpoint/root mappings, API field contracts, Infinity column types and no credentials');
