import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/index.js', 'utf8');
const scripts = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(script => !script.includes('\\\\\\"'));
assert.ok(scripts.length > 0, 'Expected at least one inline script in Worker HTML');

const ids = new Set([...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(m => m[1]));
const refs = new Set([...source.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(m => m[1]));
const missing = [...refs].filter(id => !ids.has(id));
assert.deepEqual(missing, [], 'Missing DOM ids referenced by $(id): ' + missing.join(', '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-inline-check-'));
try {
  scripts.forEach((script, index) => {
    const file = path.join(tmp, 'inline-' + index + '.js');
    // Scripts embedded in Worker template literals contain source-level escapes; normalize escaped quotes before syntax-checking the rendered script.
    const rendered = script.replace(/\\(["'])/g, '$1').replace(/\\n/g, '\n');
    fs.writeFileSync(file, rendered);
    const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, 'Inline script #' + index + ' failed node --check:\n' + check.stderr + check.stdout);
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('Worker inline scripts syntax and literal DOM id checks passed (' + scripts.length + ' scripts).');
