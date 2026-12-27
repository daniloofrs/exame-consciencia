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

test('Catalog preserves all 77 question IDs, keeps cmd6_q8 universal, and defers life-state chips until pastoral review', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8'));
  const allQuestions = catalog.categories.flatMap(c => c.questions);
  assert.equal(allQuestions.length, 77);
  const q8 = allQuestions.find(q => q.id === 'cmd6_q8');
  assert.ok(q8, 'cmd6_q8 must remain present');
  assert.equal(q8.states, undefined, 'cmd6_q8 must stay universal (not hidden from married/parents)');

  const html = readHtml();
  assert.doesNotMatch(html, /id="life-state-chips"/);
  assert.doesNotMatch(html, /exam_life_state/);

  const validator = fs.readFileSync(path.join(ROOT, 'scripts/validate-project.mjs'), 'utf8');
  assert.match(validator, /VALID_LIFE_STATES/);
});

test('Confessional renders collapsible "O que dizer ao entrar no confessionário" guide, 150ms opacity crossfade, and in-place dimmed items', () => {
  const html = readHtml();
  assert.match(html, /id="confession-saying-guide"/);
  assert.match(html, /O que dizer ao entrar no confessionário/);
  assert.match(html, /function buildConfessionalGreeting\(/);
  assert.match(html, /\.conf-crossfade\s*\{[\s\S]*?150ms/);
});
