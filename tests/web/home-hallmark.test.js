const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');

test('Hallmark Home includes chalice medallion, wine/gold CTA, thumb dock, share callout, and Carlo Acutis photo', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /--brand-wine:\s*#2A0E15;/);
  assert.match(html, /class="mark-medallion"/);
  assert.match(html, /class="mark-chalice"/);
  assert.match(html, /class="home-primary-cta"/);
  assert.match(html, /class="utility-dock"/);
  assert.match(html, /class="home-share-callout"/);
  assert.match(html, /icons\/carlo-acutis\.png/);
  assert.match(html, /Sob a intercessão de São Carlo Acutis\./);
  assert.match(html, /@danilo\.code/);
  assert.doesNotMatch(html, /backdrop-filter:\s*blur\(/);
});
