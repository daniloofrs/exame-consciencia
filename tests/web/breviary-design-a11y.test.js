const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const html = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('Viewport does not block pinch-to-zoom', () => {
  const content = html();
  assert.doesNotMatch(content, /user-scalable=no/);
  assert.doesNotMatch(content, /maximum-scale=1\.0/);
});

test('CSS removes zero-offset gold box-shadow glows (dark-glow)', () => {
  const content = html();
  assert.doesNotMatch(content, /0 0 \d+px rgba\(212, 175, 55/);
});

test('Client script defines escapeHtml, keeps visibilitychange, and removes window blur auto-shield', () => {
  const content = html();
  assert.match(content, /function escapeHtml\(/);
  assert.match(content, /visibilitychange/);
  assert.doesNotMatch(content, /window\.addEventListener\('blur'/);
});

test('Install banner is restricted to home screen so it never blocks exam floating CTA', () => {
  const content = html();
  assert.match(content, /currentScreen === 'home' && !isStandalone && !dismissed/);
});

test('Service worker uses cache version v4', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /exame-consciencia-v4/);
});
