const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const html = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('HTML includes exact manual days input and preserves quick shortcuts', () => {
  const content = html();
  assert.match(content, /id="manual-days-input"/);
  assert.match(content, /function submitManualDays\(/);
  assert.match(content, /function saveManualDays\(/);
});

test('HTML uses native date picker with live days preview and collapsible manual days', () => {
  const content = html();
  assert.match(content, /id="confession-date-input"/);
  assert.match(content, /type="date"/);
  assert.match(content, /id="confession-date-preview"/);
  assert.match(content, /id="toggle-manual-days-btn"/);
  assert.match(content, /id="manual-days-section"/);
  assert.match(content, /function onConfessionDateInput\(/);
  assert.match(content, /function submitConfessionDate\(/);
  assert.match(content, /function daysSinceDate\(/);
  assert.match(content, /function formatConfessionHomeDisplay\(/);
});

test('Catalog defines Pecados Veniais category with 12 questions and CIC 1458 note', () => {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8')
  );
  const veniais = catalog.categories.find(c => c.id === 'veniais');
  assert.ok(veniais, 'veniais category must exist');
  assert.equal(veniais.title, 'Pecados Veniais');
  assert.match(veniais.pastoralNote || '', /CIC 1458/);
  assert.equal(veniais.questions.length, 12);
  for (let i = 1; i <= 12; i++) {
    assert.equal(veniais.questions[i - 1].id, `ven_q${i}`);
  }
});

test('HTML renders Pecados Veniais, pastoral note and dynamic category count', () => {
  const content = html();
  assert.match(content, /Pecados Veniais/);
  assert.match(content, /CIC 1458/);
  assert.doesNotMatch(content, /MANDAMENTOS \(13\)/);
});

test('Service worker bumps cache version to v3+', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /exame-consciencia-v(?:[3-9]|[1-9]\d+)/);
});
