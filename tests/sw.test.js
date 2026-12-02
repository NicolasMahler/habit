import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
const listed = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

// Every file the app serves, found on disk (works before anything is committed).
function walk(dir) {
  const abs = new URL(dir, root);
  return readdirSync(abs).flatMap(name => {
    const rel = `${dir}/${name}`;
    return statSync(new URL(rel, root)).isDirectory() ? walk(rel) : [rel];
  });
}

test('service worker precaches every app file, so offline never hits a missing module', () => {
  const files = [...walk('src'), ...walk('vendor'), ...walk('icons'), 'index.html', 'styles.css', 'manifest.webmanifest'];
  const missing = files.filter(f => !listed.includes(f));
  assert.deepEqual(missing, [], `add these to FILES in sw.js: ${missing.join(', ')}`);
});

test('service worker install bypasses the HTTP cache', () => {
  assert.match(sw, /cache:\s*'reload'/);
});

test("cache names are Rhythm's own, and activate only clears Rhythm's old caches (shared github.io origin)", () => {
  assert.match(sw, /const CACHE = 'rhythm-v\d+';/);
  assert.match(sw, /k\.startsWith\('rhythm-'\)\s*&&\s*k !== CACHE/);
});

test('Settings shows the same version as the service worker cache', () => {
  const cache = sw.match(/const CACHE = '([^']+)';/)[1];
  const settings = readFileSync(new URL('src/ui/settings.js', root), 'utf8');
  assert.match(settings, new RegExp(`const VERSION = '${cache}';`));
});

test("fetch looks only in Rhythm's own cache, not every cache on the shared origin", () => {
  assert.doesNotMatch(sw, /caches\.match\(/);
  assert.match(sw, /caches\.open\(CACHE\)\.then\(c => c\.match\(/);
});
