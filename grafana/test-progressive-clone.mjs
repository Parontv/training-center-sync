#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';

const original = JSON.parse(fs.readFileSync('grafana/dashboards/garmin-original-clone.json', 'utf8'));
const progressive = JSON.parse(fs.readFileSync('grafana/dashboards/garmin-stats-d1-progressive.json', 'utf8'));
assert.equal(original.panels.length, 62, 'reference panel count');
const preserved = progressive.panels.filter(p => original.panels.some(o => o.id === p.id));
assert.equal(preserved.length, original.panels.length, 'all 62 reference panels preserved');
const supplemental = progressive.panels.filter(p => !original.panels.some(o => o.id === p.id));
const supplementalIds = new Set([100,101,102,103,104,105,106]);
const supplementalPresent = progressive.panels.filter(p=>supplementalIds.has(p.id));
if (supplementalPresent.length) assert.deepEqual(supplementalPresent.map(p=>p.id).sort((a,b)=>a-b), [100,101,102,103,104,105,106], 'supplemental IDs should be complete when present');
assert.equal(progressive.uid, 'garmin-stats-d1-progressive');
assert.ok(['Garmin Stats · D1 Progressive','Garmin Stats · Training Center'].includes(progressive.title), 'progressive clone title should remain recognizable');
assert.equal(progressive.id, null);
assert.ok(!progressive.__inputs, 'Influx datasource import prompt removed');
assert.ok(!(progressive.__requires || []).some(x => x.type === 'datasource' && x.id === 'influxdb'), 'InfluxDB dependency removed');
assert.ok((progressive.__requires || []).some(x => x.type === 'datasource' && x.id === 'yesoreyeram-infinity-datasource'), 'Infinity dependency declared');

const ids = new Set(original.panels.map(p => p.id));
assert.equal(ids.size, 62, 'reference panel IDs are unique');
const sourceTargets = original.panels.reduce((n, p) => n + (p.targets || []).length, 0);
assert.equal(sourceTargets, 143, 'source target inventory retained in original clone');

const expected = {
  38: ['start_time_local','activity_type','activity_name','duration_s','distance_m','average_hr','max_hr','calories'],
  41: ['start_time_local','activity_type'],
  48: ['start_time_local','average_hr','max_hr'],
  53: ['start_time_local','distance_m'],
  54: ['start_time_local','duration_s']
};
const connected = [];
for (const p of preserved) {
  if (Object.hasOwn(expected, p.id)) {
    connected.push(p.id);
    assert.equal(p.targets.length, 1, 'one query target for panel ' + p.id);
    const t = p.targets[0];
    assert.equal(t.datasource.uid, 'training-center-d1');
    assert.equal(t.datasource.type, 'yesoreyeram-infinity-datasource');
    assert.equal(t.source, 'url');
    assert.equal(t.parser, 'backend');
    assert.equal(t.root_selector, 'activities');
    assert.ok(t.url.endsWith('/dashboard-data'));
    assert.ok(!t.url.includes('token') && !t.url.includes('Bearer'));
    assert.deepEqual(t.columns.map(c => c.selector), expected[p.id]);
    for (const c of t.columns) assert.ok(['time','string','number'].includes(c.type));
  } else if ((original.panels.find(o => o.id === p.id)?.targets || []).length) {
    assert.equal(p.datasource.uid, 'training-center-d1');
    assert.ok(/pending|candidate|live verification|subject to live verification/i.test(p.description), 'unsupported/candidate panels must be marked unverified');
    for (const candidate of p.targets || []) {
      assert.equal(candidate.datasource.uid, 'training-center-d1');
      assert.ok(candidate.url.includes('/dashboard-metrics') || candidate.url.includes('/dashboard-data'), 'candidate panel query must use approved read-only API');
      assert.ok(!candidate.url.includes('token') && !candidate.url.includes('Bearer'));
      assert.ok(p.description.includes('semantic validation still pending') || p.description.includes('PENDING D1 MAPPING') || p.description.includes('subject to live verification'), 'candidate mappings must remain marked unverified');
    }
  }
}
assert.deepEqual(connected.sort((a,b)=>a-b), [38,41,48,53,54]);
assert.equal(connected.length,5,'five reference panels are connected and verified');
const candidateTargetCount=preserved.filter(p=>!Object.hasOwn(expected,p.id)).reduce((n,p)=>n+(p.targets||[]).length,0);
assert.equal(candidateTargetCount,0,'unverified candidate targets must be disabled until evidence-backed mappings are validated');
if (supplementalPresent.length) assert.equal(supplementalPresent.reduce((n,p)=>n+(p.targets||[]).length,0), 7, 'supplemental panels have their own query targets');
const panel48 = progressive.panels.find(p => p.id === 48);
assert.ok((panel48.transformations || []).some(t => t.id === 'calculateField'), 'HR difference calculation retained');
assert.equal(progressive.panels.find(p => p.id === 38).options.frameIndex, 0);
const serialized = JSON.stringify(progressive);
assert.ok(!serialized.includes('influxdb'), 'no InfluxDB references in progressive dashboard');
assert.ok(!/Authorization\\s*:\\s*Bearer\\s+[A-Za-z0-9._~+\\/-]+=*/i.test(serialized), 'no embedded bearer token values in dashboard JSON');\nassert.ok(!/([?&](token|access_token|api_key)=)[^&\\s]+/i.test(serialized), 'no token values in dashboard URLs');
console.log('PASS: all reference panels preserved; supplemental panels checked when present; no InfluxDB or secret references.');
