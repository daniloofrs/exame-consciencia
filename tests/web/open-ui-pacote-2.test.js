const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('Exam pull-to-focus search hint exists and toggleQuestion never auto-focuses note input', () => {
  const html = readHtml();
  assert.match(html, /id="pull-search-hint"/);
  assert.match(html, /window\.scrollY <= 2/);
  const toggleBlock = html.match(/function toggleQuestion\(qId\)[\s\S]*?focusAfterRender\('q-' \+ qId\)/);
  assert.ok(toggleBlock, 'toggleQuestion must keep focus on q-<id>');
  assert.doesNotMatch(toggleBlock[0], /note-input/);
});

test('Options sheet includes Craft range slider + A-/A+, in-place morph with Escape back, and Ben Journal 0.18 pull-to-dismiss', () => {
  const html = readHtml();
  assert.match(html, /id="opt-font-range"/);
  assert.match(html, /id="opt-font-dec"/);
  assert.match(html, /id="opt-font-inc"/);
  assert.match(html, /type === 'manual-days'/);
  assert.match(html, /sheetBackTarget/);
  assert.match(html, /\* 0\.18/);
});
