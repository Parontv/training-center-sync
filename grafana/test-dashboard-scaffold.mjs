#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dashboard=JSON.parse(fs.readFileSync('grafana/training-center-dashboard-scaffold.json','utf8'));
assert.equal(dashboard.title,'Training Center · Garmin');
assert.equal(dashboard.uid,'training-center-garmin-api');
assert.ok(Array.isArray(dashboard.panels));
assert.equal(dashboard.schemaVersion,39);
assert.ok(dashboard.templating.list.some(x=>x.name==='from'));
assert.ok(dashboard.templating.list.some(x=>x.name==='to'));
console.log('PASS: Grafana scaffold JSON syntax and structural contract.');
