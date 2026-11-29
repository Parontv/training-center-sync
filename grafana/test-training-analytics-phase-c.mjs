#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/index.js','utf8');
const start=source.indexOf('url.pathname === "/training/summary"');
assert.notEqual(start,-1,'normalized summary endpoint present');
const end=source.indexOf('url.pathname === "/dashboard-record-dates"',start);
assert.ok(end>start,'route boundary');
const route=source.slice(start,end);
for(const token of ['requireReadAuth(request, env)','isValidIsoDate(from)','isValidIsoDate(to)','spanDays > 400','contract:"training-summary-v1"','readOnly:true','dailyRecords','activities'])assert.ok(route.includes(token),'expected contract marker '+token);
assert.ok(![route.includes("INSERT "),route.includes("UPDATE "),route.includes("DELETE ")].some(Boolean),'endpoint must not mutate D1'));
assert.ok(route.includes('bind(from,to)') && route.includes('bind(from,to)'),'date parameters bound');
console.log('PASS: Phase C normalized summary API contract (static checks only).');
