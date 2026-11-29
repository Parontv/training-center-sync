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
const raw=JSON.stringify(d);
assert.ok(!/Bearer\\s+[A-Za-z0-9._-]{12,}/i.test(raw),'no embedded bearer credentials');
assert.ok(!raw.includes('SYNC_BEARER_TOKEN')&&!raw.includes('GRAFANA_READ_TOKEN'));
console.log('PASS: panel count, targets, endpoint/root mappings, datasource placeholder, no credentials');
