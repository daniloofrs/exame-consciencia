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

test('Life-state filter tags catalog without changing IDs, persists exam_life_state, and keeps selected items visible', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8'));
  const allQuestions = catalog.categories.flatMap(c => c.questions);
  assert.equal(allQuestions.length, 77);
  const tagged = allQuestions.filter(q => Array.isArray(q.states));
  assert.ok(tagged.length >= 3, 'At least 3 state-specific questions must carry optional states tags');

  const html = readHtml();
  assert.match(html, /exam_life_state/);
  assert.match(html, /function setExamLifeState\(/);
  assert.match(html, /function matchesLifeState\(/);

  const fnMatch = html.match(/const VALID_LIFE_STATES[\s\S]*?function setExamLifeState/);
  assert.ok(fnMatch, 'Must define VALID_LIFE_STATES and matchesLifeState');
  const evalBundle = new Function(
    'safeStorageGet',
    `${fnMatch[0].replace(/function setExamLifeState$/, '')}; return { examLifeState, matchesLifeState };`
  );
  const { examLifeState, matchesLifeState } = evalBundle(() => 'invalid-state');
  assert.equal(examLifeState, 'todos', 'Invalid exam_life_state must fall back to todos');

  const marriedQ = { id: 'cmd6_q9', states: ['casado', 'pais'] };
  const universalQ = { id: 'cmd1_q1' };
  assert.equal(matchesLifeState(universalQ, 'solteiro', new Set()), true);
  assert.equal(matchesLifeState(marriedQ, 'solteiro', new Set()), false);
  assert.equal(matchesLifeState(marriedQ, 'solteiro', new Set(['cmd6_q9'])), true, 'Already selected question must remain visible across filter switches');
});

test('Confessional renders collapsible "O que dizer ao entrar no confessionário" guide, 150ms opacity crossfade, and in-place dimmed items', () => {
  const html = readHtml();
  assert.match(html, /id="confession-saying-guide"/);
  assert.match(html, /O que dizer ao entrar no confessionário/);
  assert.match(html, /function buildConfessionalGreeting\(/);
  assert.match(html, /\.conf-crossfade\s*\{[\s\S]*?150ms/);
});
