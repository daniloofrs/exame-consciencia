const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');

test('Catalog defines non-empty declarative confessionText for every question without dropping IDs', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8'));
  const seen = new Set();
  let total = 0;
  for (const cat of catalog.categories) {
    for (const q of cat.questions) {
      assert.ok(!seen.has(q.id), `Duplicate question ID: ${q.id}`);
      seen.add(q.id);
      assert.equal(typeof q.confessionText, 'string', `Missing confessionText on ${q.id}`);
      assert.ok(q.confessionText.trim().length >= 10, `confessionText too short on ${q.id}`);
      assert.ok(!q.confessionText.trim().endsWith('?'), `confessionText must be declarative on ${q.id}`);
      total++;
    }
  }
  assert.equal(total, 77);
});

test('PWA includes share sheet with clipboard and WhatsApp fallback', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /function shareApp\(/);
  assert.match(html, /function copyShareLink\(/);
  assert.match(html, /https:\/\/wa\.me\/\?text=/);
  assert.match(html, /type === 'share'/);
});

test('Home screen exposes privacy shield toggle and discreet queue note', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /data-focus-id="home-shield"/);
  assert.match(html, /Toque no escudo para ocultar a tela a qualquer momento\./);
});

test('Confessional screen supports Resumo / Completa view mode toggle', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /function setConfessionViewMode\(/);
  assert.match(html, /data-focus-id="conf-mode-resumo"/);
  assert.match(html, /data-focus-id="conf-mode-completa"/);
  assert.match(html, /confession_view_mode/);
});

test('Service worker cache is bumped to v11+', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /exame-consciencia-v(?:1[1-9]|[2-9]\d+)/);
});
