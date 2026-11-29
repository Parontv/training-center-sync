#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/index.js','utf8');
const route=source.slice(source.indexOf('if (url.pathname === "/training/summary"'),source.indexOf('if (url.pathname === "/dashboard-record-dates"'));
assert.ok(route.includes('GROUP BY record_date,dataset'));
assert.ok(route.includes('dailyRecordGroupsMayBeTruncated'));
assert.ok(route.includes('dailyRecordGroupsLimit:5000'));
assert.ok(!route.includes('raw_json'));
console.log('PASS: summary metadata aggregation, cap disclosure and no raw payload contract');
