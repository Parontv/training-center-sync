import fs from 'node:fs';
import assert from 'node:assert/strict';
const d=JSON.parse(fs.readFileSync('grafana/training-center-dashboard-scaffold.json','utf8'));
assert.equal(d.uid,'training-center-garmin-api');
assert.equal(d.title,'Training Center · Garmin');
assert.ok(Array.isArray(d.panels));
assert.ok(d.panels.length>=8,'Expected 8 planned panel definitions');
for(const p of d.panels){assert.ok(p.title);assert.ok(p.type);assert.ok(p.targets?.length);}
console.log('PASS: dashboard panel scaffold structure');
