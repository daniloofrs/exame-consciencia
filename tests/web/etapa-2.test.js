const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');

test('PWA uses self-hosted fonts with zero Google Fonts external links', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.doesNotMatch(html, /fonts\.googleapis\.com/);
  assert.doesNotMatch(html, /fonts\.gstatic\.com/);
  assert.match(html, /<link rel="stylesheet" href="fonts\.css">/);

  const fontsCss = fs.readFileSync(path.join(ROOT, 'docs/fonts.css'), 'utf8');
  const refs = [...fontsCss.matchAll(/url\('\.\/(fonts\/[^']+\.woff2)'\)/g)].map(m => m[1]);
  assert.equal(refs.length, 8, 'Must reference 8 variable woff2 files');
  for (const rel of refs) {
    assert.ok(fs.existsSync(path.join(ROOT, 'docs', rel)), `Missing font file: docs/${rel}`);
  }
});

test('CSP blocks external scripts/fonts while allowing self and Worker counter', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /font-src 'self'/);
  assert.match(html, /connect-src 'self' https:\/\/aged-art-d2bc\.danilofernandes10a\.workers\.dev/);
});

test('Service Worker precaches fonts, opens Cache-First, and auto-stamps version hash', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /const CACHE_NAME = 'exame-consciencia-v17-[a-f0-9]{8}';/);
  assert.match(sw, /'fonts\.css'/);
  assert.match(sw, /'fonts\/cinzel-normal-latin\.woff2'/);
  assert.match(sw, /'fonts\/eb-garamond-normal-latin\.woff2'/);
  assert.match(sw, /'fonts\/plus-jakarta-sans-normal-latin\.woff2'/);
  assert.match(sw, /return cachedResponse \|\| networkPromise;/);
  assert.doesNotMatch(sw, /fonts\.googleapis\.com/);
});
