const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('Bottom sheets scroll cleanly without breaking spring drag-to-dismiss', () => {
  const html = readHtml();
  assert.match(html, /\.sheet-card\s*\{[\s\S]*?max-height:\s*90dvh;[\s\S]*?overflow-y:\s*auto;/);
  assert.match(html, /function isSheetAtTop\(card\)/);
  assert.match(html, /sheetDragAtTop = isSheetAtTop\(card\);/);
});

test('Improved contrast, visible focus ring, and larger sin reading typography', () => {
  const html = readHtml();
  assert.match(html, /--ink-muted:\s*#634B3A;/);
  assert.match(html, /:focus-visible\s*\{[\s\S]*?outline:\s*2\.5px solid var\(--gold\);/);
  assert.match(html, /\.body-text\s*\{[\s\S]*?font-size:\s*calc\(16px \* var\(--text-scale, 1\)\);/);
  assert.match(html, /\.confession-text\s*\{[\s\S]*?font-size:\s*calc\(16px \* var\(--text-scale, 1\)\);/);
  assert.doesNotMatch(html, /font-size:\s*12px;\s*color:\s*var\(--ink-muted\);\s*opacity:\s*0\.78;/);
});

test('Multi-token search with stopwords, synonym expansion, and relevance scoring', () => {
  const html = readHtml();
  assert.match(html, /const SEARCH_STOPWORDS =/);
  assert.match(html, /function expandSearchToken\(/);
  assert.match(html, /function scoreSearchMatch\(/);
  assert.match(html, /scoredQuestions\.sort\(\(a, b\) => b\.score - a\.score\);/);
});

test('Act of Contrition is reachable in one tap from the Confessional header', () => {
  const html = readHtml();
  assert.match(html, /function jumpToContrition\(/);
  assert.match(html, /id="contrition-section"/);
  assert.match(html, /onclick="jumpToContrition\(\)"/);
});
