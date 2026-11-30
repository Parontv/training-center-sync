#!/usr/bin/env node
import fs from 'node:fs';
import assert from 'node:assert/strict';
const doc=fs.readFileSync('grafana/TRAINING_ANALYTICS_PHASE_F_INTEGRATION_CHECKLIST.md','utf8');
for(const x of ['GRAFANA_READ_TOKEN','Infinity','400 days','training/summary','training/catalog'])assert.ok(doc.includes(x),x);
console.log('PASS: integration checklist has required secure setup markers.');
