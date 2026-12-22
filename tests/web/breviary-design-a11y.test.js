const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const html = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('Viewport does not block pinch-to-zoom', () => {
  const content = html();
  assert.doesNotMatch(content, /user-scalable=no/);
  assert.doesNotMatch(content, /maximum-scale=1\.0/);
});

test('CSS removes zero-offset gold box-shadow glows (dark-glow)', () => {
  const content = html();
  assert.doesNotMatch(content, /0 0 \d+px rgba\(212, 175, 55/);
});

test('Client script defines escapeHtml, keeps visibilitychange, and removes window blur auto-shield', () => {
  const content = html();
  assert.match(content, /function escapeHtml\(/);
  assert.match(content, /visibilitychange/);
  assert.doesNotMatch(content, /window\.addEventListener\('blur'/);
});

test('Install banner is restricted to home screen so it never blocks exam floating CTA', () => {
  const content = html();
  assert.match(content, /currentScreen === 'home' && !isStandalone && !dismissed/);
});

test('Service worker uses cache version v6 and HTML links new icon kit', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /exame-consciencia-v(?:[6-9]|[1-9]\d+)/);
  const content = html();
  assert.match(content, /icons\/apple-touch-icon\.png/);
  assert.match(content, /icons\/favicon-32\.png/);
});

test('Overlays apply inert to background and include aria-live region', () => {
  const content = html();
  assert.match(content, /appEl\.inert = anyOpen/);
  assert.match(content, /id="sr-status"[^>]*aria-live="polite"/);
  assert.match(content, /function focusAfterRender\(/);
});

test('Modo Cirio styles primary buttons and desktop shows keyboard hints', () => {
  const content = html();
  assert.match(content, /body\.modo-cirio \.btn-primary/);
  assert.match(content, /desktop-only-hint/);
});

test('Critique P0-P2 fixes: IME-safe search container, semantic h1, options/index drawers, undo, no checkBounce/Inter', () => {
  const content = html();
  assert.doesNotMatch(content, /checkBounce/);
  assert.doesNotMatch(content, /family=.*Inter/);
  assert.match(content, /<h1[\s>]/);
  assert.match(content, /id="exam-list"/);
  assert.match(content, /function renderExamResultsHTML\(/);
  assert.match(content, /type === 'exam-options'/);
  assert.match(content, /type === 'category-index'/);
  assert.match(content, /function undoRemoveCustomSin\(/);
  assert.match(content, /Math\.max\(0,/);
  assert.match(content, /bannerEl\.inert = anyOpen/);
  assert.match(content, /function handleSheetTouchStart\(/);
  assert.match(content, /id="wake-lock-status"/);
  assert.match(content, /6º Mandamento/);
  assert.match(content, /7º Mandamento/);
});
