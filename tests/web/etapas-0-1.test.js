const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('Canonical catalog IDs snapshot stays intact (zero data loss)', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8'));
  const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/catalog-ids-v1.json'), 'utf8'));

  for (const snapCat of snapshot.categories) {
    const cat = catalog.categories.find(c => c.id === snapCat.id);
    assert.ok(cat, `Missing category id: ${snapCat.id}`);
    const currentIds = new Set(cat.questions.map(q => q.id));
    for (const qId of snapCat.questionIds) {
      assert.ok(currentIds.has(qId), `Missing question id "${qId}" in category "${snapCat.id}"`);
    }
  }
});

test('Safe storage helpers, draft validator, and legacy draft compatibility exist', () => {
  const html = readHtml();
  assert.match(html, /function safeStorageGet\(/);
  assert.match(html, /function safeStorageSet\(/);
  assert.match(html, /function safeStorageRemove\(/);
  assert.match(html, /function parseDraftJson\(/);
  assert.match(html, /function applyDraftPatch\(/);
  assert.match(html, /window\.addEventListener\('storage',/);
});

test('parseDraftJson handles legacy drafts, corrupted JSON, and invalid shapes', () => {
  const html = readHtml();
  const fnMatch = html.match(/function isPlainObject[\s\S]*?function readFreshDraft/);
  assert.ok(fnMatch, 'Must find isPlainObject and parseDraftJson');
  const code = fnMatch[0].replace(/function readFreshDraft$/, '');
  // eslint-disable-next-line no-new-func
  const parseDraftJson = new Function(`${code}; return parseDraftJson;`)();

  // Corrupted / non-object JSON
  assert.deepEqual(parseDraftJson('{broken json'), { selected: [], notes: {}, custom: [], confessed: [] });
  assert.deepEqual(parseDraftJson('"just a string"'), { selected: [], notes: {}, custom: [], confessed: [] });
  assert.deepEqual(parseDraftJson('null'), { selected: [], notes: {}, custom: [], confessed: [] });

  // Legacy draft without confessed field
  const legacy = parseDraftJson(JSON.stringify({
    selected: ['cmd1_q1', 123],
    notes: { cmd1_q1: '2x', bad: 99 },
    custom: [{ id: 'custom_1', text: 'Falta teste' }, { bad: true }],
  }));
  assert.deepEqual(legacy.selected, ['cmd1_q1']);
  assert.deepEqual(legacy.notes, { cmd1_q1: '2x' });
  assert.deepEqual(legacy.custom, [{ id: 'custom_1', text: 'Falta teste' }]);
  assert.deepEqual(legacy.confessed, []);
});

test('Absolution and clearExamDraft cancel Undo state and count unconfessed accurately', () => {
  const html = readHtml();
  assert.match(html, /function clearUndoState\(/);
  assert.match(html, /function countUnconfessedItems\(/);
  assert.match(html, /function confirmAbsolution\(\)\s*\{[\s\S]*?clearUndoState\(\)/);
  assert.match(html, /function clearExamDraft\(\)\s*\{[\s\S]*?clearUndoState\(\)/);
  assert.match(html, /if \(e\.newValue === null\)\s*\{[\s\S]*?clearUndoState\(\)/);
});

test('Wake Lock re-acquires on visibilitychange, steps scroll to top, and typing is preserved', () => {
  const html = readHtml();
  assert.match(html, /!document\.hidden && currentScreen === 'confession'[\s\S]*?requestConfessionWakeLock\(\)/);
  assert.match(html, /function setScreen\(screen\)[\s\S]*?window\.scrollTo\(\{ top: 0, behavior: 'auto' \}\)/);
  assert.match(html, /function setCategory\(idx, options\)[\s\S]*?window\.scrollTo\(\{ top: 0, behavior: 'auto' \}\)/);
  assert.match(html, /let pendingCustomSinText = '';/);
  assert.match(html, /value="\$\{escapeHtml\(pendingCustomSinText\)\}"/);
});

test('cmd5_q7 displays CVV 188 support link in Exam and note in Confessional', () => {
  const html = readHtml();
  assert.match(html, /q\.id === 'cmd5_q7'[\s\S]*?tel:188/);
  assert.match(html, /item\.id === 'cmd5_q7'[\s\S]*?CVV — ligue 188/);
});

test('Privacy transparency is aligned across Privacy sheet, README, and llms.txt', () => {
  const html = readHtml();
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const llms = fs.readFileSync(path.join(ROOT, 'docs/llms.txt'), 'utf8');

  assert.match(html, /else if \(type === 'privacy'\)/);
  assert.match(html, /openSheet\('privacy'\)/);
  assert.doesNotMatch(readme, /sem cadastro, servidor ou telemetria/i);
  assert.doesNotMatch(readme, /não faz telemetria/i);
  assert.match(readme, /Cloudflare Worker \+ KV/);
  assert.doesNotMatch(llms, /não há banco de dados nem telemetria/i);
  assert.match(llms, /usage_counted_v1/);
});

test('GitHub Actions CI workflow validates catalog and runs web tests', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /node scripts\/validate-project\.mjs/);
  assert.match(ci, /node --test tests\/web\/\*\.test\.js/);
});
