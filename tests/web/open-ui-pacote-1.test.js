const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('icon.svg has clean UTF-8 title without mojibake or duplicate nested title', () => {
  const svg = fs.readFileSync(path.join(ROOT, 'docs/icons/icon.svg'), 'utf8');
  assert.ok(svg.includes('<title>Exame de Consciência</title>'));
  assert.ok(!svg.includes('ConsciÃªncia'));
  assert.equal((svg.match(/<title[\s>]/g) || []).length, 1);
});

test('Hallmark visual hygiene: zero transition:height, zero middle-dots in UI copy, sentence-case rubrics, 0.01ms reduced-motion', () => {
  const html = readHtml();
  assert.doesNotMatch(html, /transition\s*:[^;]*\bheight\b/i);
  assert.doesNotMatch(html, /\.rubric\s*\{[^}]*text-transform:\s*uppercase/i);
  assert.doesNotMatch(html, /label \+ ' · ' \+ shortDate/);
  assert.doesNotMatch(html, /← → · \/ buscar/);
  assert.match(html, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?animation-duration:\s*0\.01ms\s*!important/);
  assert.match(html, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?transition-duration:\s*0\.01ms\s*!important/);
});

test('Home implements Cosmos utility dock toolbar with sliding indicator, pointer scrub, and Enter/Space stopPropagation', () => {
  const html = readHtml();
  assert.match(html, /id="utility-dock"[^>]*role="toolbar"/);
  assert.match(html, /id="dock-indicator"/);
  assert.match(html, /function initUtilityDock\(/);
  assert.match(html, /pointerdown/);
  assert.match(html, /pointercancel/);
  assert.match(html, /ArrowRight/);
  assert.match(html, /e\.key === 'Home'/);
  assert.match(html, /e\.stopPropagation\(\)/);
  assert.match(html, /No Confessionário/);
  assert.doesNotMatch(html, /14 etapas\s*·\s*77 perguntas/i);
});

test('Floating morph sheet animates height via WAAPI, exposes share/share-message/share-qr offline SVG, and shows copy toast', () => {
  const html = readHtml();
  assert.match(html, /id="morph-sheet-inner"/);
  assert.match(html, /id="sheet-back"/);
  assert.match(html, /id="sheet-close"[^>]*><svg/);
  assert.doesNotMatch(html, /id="sheet-close"[^>]*>\$\{ICONS\.close\}/);
  assert.match(html, /function morphSheetTo\(/);
  assert.match(html, /morphInner\.animate\(/);
  assert.match(html, /type === 'share-message'/);
  assert.match(html, /type === 'share-qr'/);
  assert.match(html, /<svg[^>]*id="parish-qr-svg"/);
  assert.match(html, /id="copy-toast"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /function showCopyToast\(/);
});
