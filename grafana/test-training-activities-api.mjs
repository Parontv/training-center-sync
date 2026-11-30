#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const s=fs.readFileSync('src/index.js','utf8');
const r=s.slice(s.indexOf('if (url.pathname === "/training/activities"'),s.indexOf('if (url.pathname === "/training/catalog"'));
assert.ok(r.includes('requireReadAuth(request, env)'));
assert.ok(r.includes('isValidIsoDate'));
assert.ok(r.includes('spanDays > 400'));
assert.ok(r.includes('LIMIT ? OFFSET ?'));
assert.ok(r.includes('Math.min(Math.max(Number(url.searchParams.get("limit") || 100), 1), 200)'));
assert.ok(!r.includes('raw_json'));
assert.ok(r.includes('training-activities-v1'));
console.log('PASS: read-only paginated activities API contract');
