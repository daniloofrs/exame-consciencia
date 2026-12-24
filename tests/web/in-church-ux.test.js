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

test('Service worker cache is bumped to v13+', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /exame-consciencia-v(?:1[3-9]|[2-9]\d+)/);
});

test('iOS auto-zoom prevention, >=44px chips/author link, and narrow topbar breathing room', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /\.search-input\s*\{[\s\S]*?font-size:\s*max\(16px,/);
  assert.match(html, /\.note-input\s*\{[\s\S]*?font-size:\s*max\(16px,/);
  assert.doesNotMatch(html, /id="custom-sin-input"[^>]*font-size:\s*calc\(13\.5px/);
  assert.doesNotMatch(html, /id="manual-days-input"[^>]*font-size:\s*14px/);
  assert.match(html, /\.pill-cat\s*\{[\s\S]*?min-height:\s*44px;/);
  assert.match(html, /@media\s*\(max-width:\s*420px\)\s*\{\s*\.apple-nav\s+\.nav-btn-label\s*\{\s*display:\s*none;/);
});

test('P1/P2 parish polish fixes: no raw U+2715 glyph, stem search, banner padding, fade, declarative Completa, no-jump contrition', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.ok(!html.includes('\u2715'), 'docs/index.html must not contain raw U+2715 glyph (use inline SVG or &times;)');
  assert.match(html, /function normalizeSearchText\(/);
  assert.match(html, /const SEARCH_SYNONYMS =/);
  assert.match(html, /body\.has-install-banner \.main-content/);
  assert.match(html, /function toConfessionStatement\(/);
  assert.match(html, /\.sheet-scroll-fade/);
  assert.match(html, /id="contrition-text"/);
  assert.match(html, /linear-gradient\(to top, var\(--bg-canvas\)/);
  assert.match(html, /top: 88px;/);
});

test('Optional anonymous unique device counter and Cloudflare Worker files exist without breaking privacy', () => {
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.match(html, /const USAGE_COUNTER_URL = 'https:\/\/aged-art-d2bc\.danilofernandes10a\.workers\.dev';/);
  assert.match(html, /function reportUniqueAppUse\(\)/);
  assert.match(html, /usage_counted_v1/);
  assert.match(html, /Sem login e sem envio de pecados ou dados pessoais/);
  assert.ok(fs.existsSync(path.join(ROOT, 'worker/index.js')));
  assert.ok(fs.existsSync(path.join(ROOT, 'worker/wrangler.toml')));
  assert.ok(fs.existsSync(path.join(ROOT, 'worker/README.md')));
});
