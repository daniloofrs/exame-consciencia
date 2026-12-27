const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '../..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

function createClassList(initial = []) {
  const set = new Set(initial);
  return {
    add: (...cls) => cls.forEach(c => set.add(c)),
    remove: (...cls) => cls.forEach(c => set.delete(c)),
    contains: (c) => set.has(c),
    toggle: (c, force) => {
      if (force === undefined) {
        if (set.has(c)) { set.delete(c); return false; }
        set.add(c); return true;
      }
      if (force) set.add(c); else set.delete(c);
      return Boolean(force);
    }
  };
}

function makeEl(id, tag = 'div', extra = {}) {
  const attrs = Object.assign({}, extra.attrs || {});
  return {
    id,
    tagName: tag.toUpperCase(),
    style: Object.assign({ setProperty() {} }, extra.style || {}),
    classList: createClassList(extra.classes || []),
    innerHTML: '',
    textContent: '',
    value: extra.value || '',
    disabled: Boolean(extra.disabled),
    inert: false,
    focused: false,
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return k in attrs ? attrs[k] : null; },
    focus() { this.focused = true; },
    blur() { this.focused = false; },
    scrollIntoView() {},
    addEventListener() {},
    querySelector: extra.querySelector || (() => null),
    querySelectorAll: extra.querySelectorAll || (() => []),
    closest: extra.closest || (() => null)
  };
}

function bootAppSandbox(initialStorage = {}) {
  const html = readHtml();
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  const store = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  const sheetCard = makeEl('sheet-card-mock', 'div');
  const shieldBtn = makeEl('shield-btn', 'button');
  const privacyShield = makeEl('privacy-shield', 'div', {
    querySelector: (sel) => (sel === 'button' ? shieldBtn : null)
  });
  const sheetModal = makeEl('sheet-modal', 'div', {
    querySelector: (sel) => (sel === '.sheet-card' ? sheetCard : null)
  });
  const elements = {
    app: makeEl('app', 'div'),
    'sr-status': makeEl('sr-status', 'div'),
    'install-banner': makeEl('install-banner', 'div'),
    'undo-toast': makeEl('undo-toast', 'div'),
    'copy-toast': makeEl('copy-toast', 'div'),
    'sheet-modal': sheetModal,
    'sheet-content': makeEl('sheet-content', 'div'),
    'morph-sheet-inner': makeEl('morph-sheet-inner', 'div'),
    'sheet-back': makeEl('sheet-back', 'button'),
    'sheet-close': makeEl('sheet-close', 'button'),
    'privacy-shield': privacyShield,
    'privacy-shield-content': makeEl('privacy-shield-content', 'div'),
    'exam-list': makeEl('exam-list', 'div')
  };
  const docListeners = {};
  const document = {
    hidden: false,
    body: makeEl('body', 'body'),
    documentElement: makeEl('html', 'html'),
    activeElement: null,
    getElementById: (id) => elements[id] || null,
    querySelector: (sel) => (sel === '#sheet-modal .sheet-card' ? sheetCard : null),
    querySelectorAll: () => [],
    addEventListener: (evt, fn) => { (docListeners[evt] = docListeners[evt] || []).push(fn); },
    dispatch: (evt, evObj = {}) => { (docListeners[evt] || []).forEach(fn => fn(evObj)); }
  };
  const navigator = { userAgent: 'Mozilla/5.0', onLine: false, vibrate() {} };
  const sandbox = {
    window: { scrollY: 0, scrollTo() {}, matchMedia: () => ({ matches: false }), addEventListener() {}, navigator },
    document,
    localStorage,
    navigator,
    location: { hostname: 'localhost' },
    fetch: () => Promise.resolve({ ok: true }),
    setTimeout: (fn) => { sandbox._timers.push(fn); return sandbox._timers.length; },
    clearTimeout: () => {},
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    performance: { now: () => 1000 },
    console: { log() {}, warn() {}, error() {} },
    URL, Date, Math, JSON, Set, Map, Array, Object, String, Number, Boolean, RegExp, Error,
    encodeURIComponent, parseFloat, parseInt, isNaN,
    _timers: []
  };
  vm.createContext(sandbox);
  vm.runInContext(scriptMatch[1], sandbox);
  return { sandbox, store, elements, document };
}

test('Audit 1: unchecking a question deletes its note and removes empty confession_draft', () => {
  const env = bootAppSandbox({
    confession_draft: JSON.stringify({
      selected: ['cmd1_q1'],
      notes: { cmd1_q1: '2x — com colega' },
      custom: [],
      confessed: ['cmd1_q1']
    })
  });
  vm.runInContext("toggleQuestion('cmd1_q1')", env.sandbox);
  assert.equal(env.store.get('confession_draft'), undefined, 'Empty draft with no remaining notes must be removed');
  assert.equal(vm.runInContext("questionNotes['cmd1_q1']", env.sandbox), undefined);
});

test('Audit 2: visibilitychange auto-shields on peace screen', () => {
  const env = bootAppSandbox();
  vm.runInContext("setScreen('peace')", env.sandbox);
  env.document.hidden = true;
  env.document.dispatch('visibilitychange');
  assert.equal(env.elements['privacy-shield'].classList.contains('active'), true);
});

test('Audit 3: privacy shield marks sheet-modal and undo-toast inert and keeps trigger refs separate', () => {
  const env = bootAppSandbox();
  const sheetTrigger = makeEl('open-sheet-btn', 'button');
  const shieldTrigger = makeEl('open-shield-btn', 'button');

  env.document.activeElement = sheetTrigger;
  vm.runInContext("openSheet('steps')", env.sandbox);
  assert.equal(env.elements['sheet-modal'].classList.contains('active'), true);

  env.document.activeElement = shieldTrigger;
  vm.runInContext('togglePrivacyShield(true)', env.sandbox);
  assert.equal(env.elements['sheet-modal'].inert, true, 'sheet-modal must be inert under privacy shield');
  assert.equal(env.elements['undo-toast'].inert, true, 'undo-toast must be inert under privacy shield');

  vm.runInContext('togglePrivacyShield(false)', env.sandbox);
  assert.equal(shieldTrigger.focused, true, 'Closing shield must restore shieldTriggerEl');
  assert.equal(env.elements['sheet-modal'].inert, false);

  vm.runInContext('closeSheet()', env.sandbox);
  assert.equal(sheetTrigger.focused, true, 'Closing sheet must restore sheetTriggerEl');
});

test('Audit 4 & 6: overscroll containment, sidebar guard, and handleTouchCancel reset', () => {
  const html = readHtml();
  assert.match(html, /overscroll-behavior-y:\s*contain;/);
  assert.match(html, /closest\('\.exam-sidebar-categories'\)/);
  assert.match(html, /ontouchcancel="handleTouchCancel\(\)"/);

  const env = bootAppSandbox();
  env.elements['exam-list'].style.transform = 'translateX(-48px)';
  env.elements['exam-list'].style.transition = 'none';
  vm.runInContext("swipeLockedAxis = 'x'; swipeCurrentOffset = -48; handleTouchCancel();", env.sandbox);
  assert.equal(env.elements['exam-list'].style.transform, '');
  assert.equal(env.elements['exam-list'].style.transition, '');
});

test('Audit 5: setQuickFreq toggles off prefix even when custom note text exists', () => {
  const env = bootAppSandbox({
    confession_draft: JSON.stringify({
      selected: ['cmd1_q1'],
      notes: { cmd1_q1: 'com colegas' },
      custom: [],
      confessed: []
    })
  });
  vm.runInContext("setQuickFreq('cmd1_q1', '2x')", env.sandbox);
  assert.equal(vm.runInContext("questionNotes['cmd1_q1']", env.sandbox), '2x — com colegas');
  vm.runInContext("setQuickFreq('cmd1_q1', '2x')", env.sandbox);
  assert.equal(vm.runInContext("questionNotes['cmd1_q1']", env.sandbox), 'com colegas');
});

test('Audit 7 & 11: Cloudflare Worker enforces Origin, handles KV burst errors, and avoids KV.list()', async () => {
  const workerUrl = pathToFileURL(path.join(ROOT, 'worker/index.js')).href;
  const worker = (await import(workerUrl)).default;

  const kvStore = new Map([['total', '10']]);
  let listCalled = false;
  const mockEnv = {
    ALLOWED_ORIGIN: 'https://daniloofrs.github.io',
    DASHBOARD_KEY: 'secret-test-key',
    USAGE_KV: {
      get: async (k) => kvStore.get(k) || null,
      put: async (k, v) => { kvStore.set(k, v); },
      list: async () => { listCalled = true; return { keys: [] }; }
    }
  };

  // Missing Origin -> 403
  const noOriginRes = await worker.fetch(new Request('https://worker.test/hit', { method: 'POST' }), mockEnv);
  assert.equal(noOriginRes.status, 403);

  // Wrong Origin -> 403
  const badOriginRes = await worker.fetch(
    new Request('https://worker.test/hit', { method: 'POST', headers: { Origin: 'https://evil.test' } }),
    mockEnv
  );
  assert.equal(badOriginRes.status, 403);

  // Valid Origin -> 204 and increments total
  const okRes = await worker.fetch(
    new Request('https://worker.test/hit', { method: 'POST', headers: { Origin: 'https://daniloofrs.github.io' } }),
    mockEnv
  );
  assert.equal(okRes.status, 204);
  assert.equal(kvStore.get('total'), '11');

  // KV rate-limit burst error -> 202 (not 500)
  const burstEnv = {
    ...mockEnv,
    USAGE_KV: {
      get: async () => '5',
      put: async () => { throw new Error('KV PUT failed: 429 Too Many Requests'); }
    }
  };
  const burstRes = await worker.fetch(
    new Request('https://worker.test/hit', { method: 'POST', headers: { Origin: 'https://daniloofrs.github.io' } }),
    burstEnv
  );
  assert.equal(burstRes.status, 202);

  // Dashboard uses direct parallel get() calls and never calls list()
  const dashRes = await worker.fetch(
    new Request('https://worker.test/dashboard', {
      method: 'GET',
      headers: { Authorization: 'Bearer secret-test-key' }
    }),
    mockEnv
  );
  assert.equal(dashRes.status, 200);
  assert.equal(listCalled, false, 'renderDashboard must not call USAGE_KV.list()');
  const dashHtml = await dashRes.text();
  assert.match(dashHtml, />11</);
});

test('Audit 8, 9, 10, 12, 16: iOS workflow manual-only, SW ignoreSearch, QR RS syndromes=0, install tabs, 404 & JSON-LD', () => {
  const iosWf = fs.readFileSync(path.join(ROOT, '.github/workflows/build-ios.yml'), 'utf8');
  assert.doesNotMatch(iosWf, /\n\s*(push|pull_request):/);
  assert.match(iosWf, /workflow_dispatch:/);

  const ciWf = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(ciWf, /git diff --exit-code docs\/index\.html docs\/sw\.js/);

  const sw = fs.readFileSync(path.join(ROOT, 'docs/sw.js'), 'utf8');
  assert.match(sw, /ignoreSearch:\s*true/);
  assert.match(sw, /status:\s*504/);

  const html = readHtml();
  assert.match(html, /data-focus-id="install-tab-android"/);
  assert.match(html, /aria-pressed=/);
  assert.doesNotMatch(html, /de código aberto/i);

  const notFound = fs.readFileSync(path.join(ROOT, 'docs/404.html'), 'utf8');
  assert.match(notFound, /url=\/exame-consciencia\//);
  assert.match(notFound, /href="\/exame-consciencia\/"/);

  // Verify src/web/qr.js produces valid 29x29 Version 3-L QR with 4-module quiet zone (37x37) and payload URL
  const { buildQrSvg } = require('../../src/web/qr');
  const svg = buildQrSvg('https://daniloofrs.github.io/exame-consciencia/');
  assert.match(svg, /viewBox="0 0 37 37"/);
  const pathMatch = svg.match(/\sd="([^"]+)"/);
  assert.ok(pathMatch, 'QR SVG must have path data');
  const coords = [...pathMatch[1].matchAll(/M(\d+),(\d+)h1v1h-1z/g)];
  assert.ok(coords.length >= 200, `QR SVG must contain dense module matrix, got ${coords.length}`);
  const size = 29;
  const grid = Array.from({ length: size }, () => new Uint8Array(size));
  for (const [, cx, cy] of coords) {
    const x = Number(cx), y = Number(cy);
    assert.ok(x >= 4 && x < 33 && y >= 4 && y < 33, 'All QR modules must stay inside 4-module quiet zone');
    grid[y - 4][x - 4] = 1;
  }
  // Extract codewords back from the rendered SVG (Version 3-L, mask 0) and verify all 15 RS syndromes === 0
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) reserved[r][c] = 1;
  for (let r = 0; r < 9; r++) for (let c = size - 8; c < size; c++) reserved[r][c] = 1;
  for (let r = size - 8; r < size; r++) for (let c = 0; c < 9; c++) reserved[r][c] = 1;
  for (let r = 20; r <= 24; r++) for (let c = 20; c <= 24; c++) reserved[r][c] = 1;
  for (let i = 0; i < size; i++) { reserved[6][i] = 1; reserved[i][6] = 1; }
  const bits = [];
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    const upward = ((size - 1 - col) >> 1) % 2 === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (reserved[r][c]) continue;
        let b = grid[r][c];
        if ((r + c) % 2 === 0) b ^= 1;
        bits.push(b);
      }
    }
  }
  const codewords = [];
  for (let i = 0; i < 70 * 8; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    codewords.push(v);
  }
  const exp = new Uint8Array(512), log = new Uint8Array(256);
  let g = 1;
  for (let i = 0; i < 255; i++) { exp[i] = g; log[g] = i; g <<= 1; if (g & 0x100) g ^= 0x11d; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : exp[log[a] + log[b]];
  for (let s = 0; s < 15; s++) {
    let acc = 0;
    for (const cw of codewords) acc = gfMul(acc, exp[s]) ^ cw;
    assert.equal(acc, 0, `Reed-Solomon syndrome ${s} must be 0`);
  }

  // Verify removed dead files
  assert.equal(fs.existsSync(path.join(ROOT, 'mockups')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'App.js')), false);
});

test('Audit2 1, 3, 4, 5: setCategory clears searchQuery, invalid manual days clears pending date, search deduplicates custom sins, and removing last custom sin wipes empty draft', () => {
  const env = bootAppSandbox({
    confession_draft: JSON.stringify({
      selected: [],
      notes: { custom_1: '1x' },
      custom: [{ id: 'custom_1', text: 'Falta teste', categoryTitle: 'Falta pessoal', isCustom: true }],
      confessed: []
    })
  });

  // 1. setCategory clears active searchQuery
  vm.runInContext("searchQuery = 'mentira'; setCategory(2);", env.sandbox);
  assert.equal(vm.runInContext('searchQuery', env.sandbox), '');
  assert.equal(vm.runInContext('activeCategoryIndex', env.sandbox), 2);

  // 3. onManualDaysInput clears pendingConfessionDateIso on empty/invalid input
  const daysInput = makeEl('manual-days-input', 'input', { value: '10' });
  const daysPreview = makeEl('manual-days-preview', 'div');
  env.elements['manual-days-input'] = daysInput;
  env.elements['manual-days-preview'] = daysPreview;
  const origGet = env.document.getElementById;
  env.document.getElementById = (id) => env.elements[id] || origGet(id);

  vm.runInContext('onManualDaysInput();', env.sandbox);
  assert.ok(vm.runInContext('pendingConfessionDateIso', env.sandbox), 'Valid days must set pendingConfessionDateIso');

  daysInput.value = '';
  vm.runInContext('onManualDaysInput();', env.sandbox);
  assert.equal(vm.runInContext('pendingConfessionDateIso', env.sandbox), null, 'Empty manual days must clear pendingConfessionDateIso');

  daysInput.value = '99999';
  vm.runInContext('onManualDaysInput();', env.sandbox);
  assert.equal(vm.runInContext('pendingConfessionDateIso', env.sandbox), null, 'Out-of-range manual days must clear pendingConfessionDateIso');

  // 4. Searching custom sins renders each matching custom sin only once
  vm.runInContext("searchQuery = 'Falta teste';", env.sandbox);
  const searchHtml = vm.runInContext('renderExamResultsHTML()', env.sandbox);
  const matches = searchHtml.match(/Falta teste/g) || [];
  assert.equal(matches.length, 2, 'Custom sin text should appear once in search query echo and once in results card');
  assert.doesNotMatch(searchHtml, /Suas faltas pessoais adicionadas/);

  // 5. Removing last custom sin deletes empty confession_draft
  vm.runInContext("removeCustomSin('custom_1');", env.sandbox);
  assert.equal(env.store.get('confession_draft'), undefined, 'Removing last custom sin with empty draft must remove confession_draft');
});

test('Audit2 2: POST /dashboard with malformed JSON/body returns 400 instead of 500', async () => {
  const workerUrl = pathToFileURL(path.join(ROOT, 'worker/index.js')).href;
  const worker = (await import(workerUrl)).default;
  const mockEnv = { DASHBOARD_KEY: 'secret-test-key' };

  const res = await worker.fetch(
    new Request('https://worker.test/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"bad":true}'
    }),
    mockEnv
  );
  assert.equal(res.status, 400);
});
