#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';

const source=fs.readFileSync('src/index.js','utf8');
function route(path,nextPath){
 const start=source.indexOf('url.pathname === "'+path+'"');
 assert.notEqual(start,-1,'route present: '+path);
 const end=nextPath?source.indexOf('url.pathname === "'+nextPath+'"',start+1):source.indexOf('return json({ error: "not_found"',start);
 assert.ok(end>start,'route boundary present: '+path);
 return source.slice(start,end);
}
const metrics=route('/dashboard-metrics','/dashboard-record-dates');
assert.ok(metrics.includes('requireReadAuth(request, env)'), 'analytics auth gate');
assert.ok(metrics.includes('["daily_records","garmin_records"].includes(source)'), 'source allowlist');
assert.ok(metrics.includes('["avg","min","max","sum"].includes(aggregation)'), 'aggregation allowlist');
assert.ok(metrics.includes('isValidIsoDate(from)') && metrics.includes('isValidIsoDate(to)'), 'date validation');
assert.ok(metrics.includes('jt.fullkey=?'), 'field path parameter binding');
assert.ok(metrics.includes('dataset=?'), 'dataset parameter binding');
assert.ok(metrics.includes('Math.min') && metrics.includes('2000'), 'limit bounded');
assert.ok(metrics.includes('readOnly:true'), 'read-only marker');
assert.ok(![metrics.includes("INSERT "),metrics.includes("UPDATE "),metrics.includes("DELETE ")].some(Boolean), 'no mutation SQL in metrics handler'));

const values=route('/dashboard-field-values','/dashboard-field-coverage');
assert.ok(values.includes('requireReadAuth(request, env)'));
assert.ok(values.includes('jt.fullkey=?'));
assert.ok(values.includes('Math.min') && values.includes('5000'));

const coverage=route('/dashboard-field-coverage','/dashboard-metrics');
assert.ok(coverage.includes('requireReadAuth(request, env)'));
assert.ok(coverage.includes('isValidIsoDate(from)') && coverage.includes('isValidIsoDate(to)'));
assert.ok(coverage.includes('COUNT(DISTINCT r.record_date)'));

console.log('PASS: analytics endpoint contract checks. Note: this does not validate live D1 or completeness of metrics aggregation.');
