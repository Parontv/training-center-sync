#!/usr/bin/env node
import fs from 'node:fs';import assert from 'node:assert/strict';
const source=fs.readFileSync('src/index.js','utf8');const start=source.indexOf('url.pathname === "/training/catalog"');assert.notEqual(start,-1);
const end=source.indexOf('url.pathname === "/training/summary"',start);assert.ok(end>start);const route=source.slice(start,end);
for(const x of ['requireReadAuth(request, env)','contract:"training-catalog-v1"','garmin_records','daily_records','readOnly:true','datasetLimit:500','garminRecordsMayBeTruncated','dailyRecordsMayBeTruncated'])assert.ok(route.includes(x),x);
assert.ok(!route.includes('raw_json,')&&!route.includes('SELECT *'),'catalog must not expose payloads');
assert.ok(![route.includes("INSERT "),route.includes("UPDATE "),route.includes("DELETE ")].some(Boolean),'catalog must not mutate'));
console.log('PASS: Phase E privacy-safe catalog contract (static checks only).');
