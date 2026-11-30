#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const doc=fs.readFileSync('grafana/TRAINING_ANALYTICS_PHASE_D_PANEL_PLAN.md','utf8');
for(const phrase of ['training/summary','secure datasource','400 days','data gaps','distance_m','duration_s'])assert.ok(doc.includes(phrase),'missing panel-plan constraint: '+phrase);
assert.ok(!doc.includes('Authorization: Bearer <literal token>'),'must not document token literals');
console.log('PASS: Phase D panel plan safety/content checks.');
