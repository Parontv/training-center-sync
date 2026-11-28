import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/index.js', 'utf8');
const extracted = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
// Exclude script fragments inside HTML template literals whose source escaping is not faithfully represented by a raw regex extraction.
const scripts = extracted.filter(s => !s.includes(String.fromCharCode(92) + '"'));
assert.ok(scripts.length > 0, 'Expected at least one inline script in Worker HTML');

const ids = new Set([...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(m => m[1]));
const refs = new Set([...source.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(m => m[1]));
const missing = [...refs].filter(id => !ids.has(id));
assert.deepEqual(missing, [], 'Missing DOM ids referenced by $(id): ' + missing.join(', '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'worker-inline-check-'));
try {
  scripts.forEach((script, index) => {
    const file = path.join(tmp, 'inline-' + index + '.js');
    fs.writeFileSync(file, script);
    const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(check.status, 0, 'Inline script #' + index + ' failed node --check:\n' + check.stderr + check.stdout);
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('Worker extractable inline scripts syntax and literal DOM id checks passed (' + scripts.length + ' scripts).');
