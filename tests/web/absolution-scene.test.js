const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');

test('Full-screen continuous Absolution scene uses single cross stroke-draw and reduced-motion fallback', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /class="absolution-bloom"/);
  assert.match(html, /class="peace-cross-stage"/);
  assert.match(html, /class="peace-cross-v"/);
  assert.match(html, /class="peace-cross-h"/);
  assert.match(html, /@keyframes bloomWave/);
  assert.match(html, /@keyframes crossSettle/);
  assert.match(html, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.absolution-bloom/);
  assert.doesNotMatch(html, /backdrop-filter:\s*blur\(/, 'Heavy backdrop-filter blur should stay removed for mobile Low Power Mode smoothness');
});
