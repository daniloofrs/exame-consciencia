const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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
    },
    _set: set
  };
}

function makeEl(id, tag = 'div', extra = {}) {
  const attrs = Object.assign({}, extra.attrs || {});
  const listeners = {};
  const el = {
    id,
    tagName: tag.toUpperCase(),
    style: Object.assign({ setProperty() {} }, extra.style || {}),
    classList: createClassList(extra.classes || []),
    innerHTML: '',
    textContent: '',
    value: extra.value || '',
    disabled: Boolean(extra.disabled),
    scrollTop: extra.scrollTop || 0,
    scrollHeight: extra.scrollHeight || 200,
    offsetHeight: extra.offsetHeight || 200,
    offsetWidth: extra.offsetWidth || 320,
    offsetLeft: extra.offsetLeft || 4,
    inert: false,
    focused: false,
    capturedPointerIds: [],
    releasedPointerIds: [],
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return k in attrs ? attrs[k] : null; },
    focus() { el.focused = true; },
    blur() { el.focused = false; },
    scrollIntoView() {},
    getBoundingClientRect() { return extra.rect || { left: 0, top: 0, right: 300, bottom: 52, width: 300, height: 52 }; },
    setPointerCapture(pid) { el.capturedPointerIds.push(pid); },
    releasePointerCapture(pid) { el.releasedPointerIds.push(pid); },
    hasPointerCapture(pid) { return el.capturedPointerIds.includes(pid) && !el.releasedPointerIds.includes(pid); },
    addEventListener(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); },
    dispatch(evt, evObj = {}) { (listeners[evt] || []).forEach(fn => fn(evObj)); },
    querySelector: extra.querySelector || (() => null),
    querySelectorAll: extra.querySelectorAll || (() => []),
    closest: extra.closest || (() => null),
    animate: extra.animate || (() => ({ cancel() {}, onfinish: null, oncancel: null })),
    _attrs: attrs,
    _listeners: listeners
  };
  return el;
}

function bootAppSandbox(initialStorage = {}, extraEls = {}) {
  const html = readHtml();
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'docs/index.html must contain client <script>');
  const store = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };

  const sheetCard = makeEl('sheet-card-mock', 'div');
  const sheetModal = makeEl('sheet-modal', 'div', {
    querySelector: (sel) => (sel === '.sheet-card' ? sheetCard : null)
  });
  const sheetContent = makeEl('sheet-content', 'div');
  const morphInner = makeEl('morph-sheet-inner', 'div');
  const privacyShield = makeEl('privacy-shield', 'div');
  const privacyShieldContent = makeEl('privacy-shield-content', 'div');

  const elements = Object.assign({
    app: makeEl('app', 'div'),
    'sr-status': makeEl('sr-status', 'div'),
    'install-banner': makeEl('install-banner', 'div'),
    'undo-toast': makeEl('undo-toast', 'div'),
    'copy-toast': makeEl('copy-toast', 'div'),
    'sheet-modal': sheetModal,
    'sheet-content': sheetContent,
    'morph-sheet-inner': morphInner,
    'sheet-back': makeEl('sheet-back', 'button'),
    'sheet-close': makeEl('sheet-close', 'button'),
    'privacy-shield': privacyShield,
    'privacy-shield-content': privacyShieldContent
  }, extraEls);

  const docListeners = {};
  const winListeners = {};
  const bodyEl = makeEl('body', 'body');
  const docEl = makeEl('html', 'html');

  const document = {
    hidden: false,
    body: bodyEl,
    documentElement: docEl,
    activeElement: null,
    getElementById: (id) => elements[id] || null,
    querySelector: (sel) => {
      if (sel === '#sheet-modal .sheet-card') return sheetCard;
      if (sel.includes('overflow-y: auto')) return elements._scrollable || null;
      if (sel.startsWith('[data-focus-id="')) {
        const fid = sel.slice('[data-focus-id="'.length, -2);
        return Object.values(elements).find(e => e && e.getAttribute && e.getAttribute('data-focus-id') === fid) || null;
      }
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '.purpose-quick-chip') return elements._purposeChips || [];
      return [];
    },
    createElement: (tag) => makeEl('tmp-' + tag, tag),
    execCommand: () => true,
    addEventListener: (evt, fn) => { (docListeners[evt] = docListeners[evt] || []).push(fn); },
    dispatch: (evt, evObj = {}) => { (docListeners[evt] || []).forEach(fn => fn(evObj)); }
  };

  const windowObj = {
    scrollY: 0,
    scrollTo() {},
    matchMedia: () => ({ matches: false }),
    addEventListener: (evt, fn) => { (winListeners[evt] = winListeners[evt] || []).push(fn); },
    dispatch: (evt, evObj = {}) => { (winListeners[evt] || []).forEach(fn => fn(evObj)); },
    navigator: { userAgent: 'Mozilla/5.0', onLine: false, vibrate() {}, clipboard: { writeText: () => Promise.resolve() } },
    print() {}
  };

  const sandbox = {
    window: windowObj,
    document,
    localStorage,
    navigator: windowObj.navigator,
    location: { hostname: 'localhost' },
    fetch: () => Promise.resolve({ ok: true }),
    setTimeout: (fn) => { sandbox._timers.push(fn); return sandbox._timers.length; },
    clearTimeout: () => {},
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    performance: { now: () => 1000 },
    console: { log() {}, warn() {}, error() {} },
    URL,
    Date,
    Math,
    JSON,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    encodeURIComponent,
    parseFloat,
    parseInt,
    isNaN,
    _timers: []
  };

  vm.createContext(sandbox);
  vm.runInContext(scriptMatch[1], sandbox);
  return { sandbox, store, elements, document, window: windowObj, sheetCard, sheetModal, sheetContent, morphInner };
}

test('Fix 1: confirmAbsolution wipes stale post_confession_reminder, chips toggle & auto-save, and leaving peace preserves unsaved inputs', () => {
  const chip1 = makeEl('chip-1', 'button', { attrs: { 'data-purpose': 'Evitar fofoca', 'aria-pressed': 'false' } });
  const chip2 = makeEl('chip-2', 'button', { attrs: { 'data-purpose': 'Responder com calma', 'aria-pressed': 'false' } });
  const penanceInput = makeEl('post-penance-input', 'input', { value: '' });
  const resolutionInput = makeEl('post-resolution-input', 'input', { value: '' });

  const env = bootAppSandbox(
    {
      confession_draft: JSON.stringify({ selected: ['cmd1_q1'], notes: {}, custom: [], confessed: ['cmd1_q1'] }),
      post_confession_reminder: JSON.stringify({ penance: 'Penitência antiga', resolution: 'Propósito antigo', createdAt: '2026-11-01' })
    },
    {
      'post-penance-input': penanceInput,
      'post-resolution-input': resolutionInput,
      _purposeChips: [chip1, chip2]
    }
  );

  // 1a. confirmAbsolution must clear stale post_confession_reminder from previous confession
  vm.runInContext('confirmAbsolution()', env.sandbox);
  assert.equal(env.store.get('post_confession_reminder'), undefined, 'confirmAbsolution must remove stale post_confession_reminder');
  assert.equal(env.store.get('confession_draft'), undefined);

  // 1b. Clicking a purpose chip must persist immediately and toggle off on second click
  vm.runInContext("pickPostConfessionPurpose('Evitar fofoca')", env.sandbox);
  assert.equal(resolutionInput.value, 'Evitar fofoca');
  assert.equal(chip1.getAttribute('aria-pressed'), 'true');
  const savedAfterChip = JSON.parse(env.store.get('post_confession_reminder') || 'null');
  assert.equal(savedAfterChip?.resolution, 'Evitar fofoca', 'pickPostConfessionPurpose must persist to localStorage');

  // Toggle off same chip
  vm.runInContext("pickPostConfessionPurpose('Evitar fofoca')", env.sandbox);
  assert.equal(resolutionInput.value, '', 'Clicking active chip again must deselect it');
  assert.equal(chip1.getAttribute('aria-pressed'), 'false');
  assert.equal(env.store.get('post_confession_reminder'), undefined, 'Empty reminder must be removed when deselected');

  // 1c. Typing into inputs must auto-save and desync active chip if text diverges
  vm.runInContext("pickPostConfessionPurpose('Evitar fofoca')", env.sandbox);
  penanceInput.value = '1 terço';
  resolutionInput.value = 'Rezar o terço à noite';
  assert.equal(typeof env.sandbox.onPostConfessionInput, 'function', 'Must define onPostConfessionInput');
  vm.runInContext('onPostConfessionInput()', env.sandbox);
  assert.equal(chip1.getAttribute('aria-pressed'), 'false', 'Editing resolution manually must clear active chip');
  const savedAfterInput = JSON.parse(env.store.get('post_confession_reminder') || 'null');
  assert.equal(savedAfterInput?.penance, '1 terço');
  assert.equal(savedAfterInput?.resolution, 'Rezar o terço à noite');

  // 1d. Unsaved fields typed just before tapping "Voltar à Paz de Cristo" (setScreen('home')) must not be lost
  env.store.delete('post_confession_reminder');
  penanceInput.value = 'Salmo 50';
  resolutionInput.value = 'Guardar silêncio';
  vm.runInContext("setScreen('home')", env.sandbox);
  const savedOnExit = JSON.parse(env.store.get('post_confession_reminder') || 'null');
  assert.equal(savedOnExit?.penance, 'Salmo 50', 'Leaving peace to home must flush unsaved penance');
  assert.equal(savedOnExit?.resolution, 'Guardar silêncio', 'Leaving peace to home must flush unsaved resolution');
});

test('Fix 2: Home shows post_confession_reminder collapsed by default, auto-hides on visibilitychange, and docs/privacy stay truthful', () => {
  const env = bootAppSandbox({
    post_confession_reminder: JSON.stringify({ penance: '1 terço', resolution: 'Segredo sensível pessoal', createdAt: '2026-12-26' })
  });

  // Collapsed by default on Home: sensitive text must NOT be rendered visibly
  const initialHomeHtml = env.elements.app.innerHTML;
  assert.match(initialHomeHtml, /Lembrete pós-confissão/);
  assert.doesNotMatch(initialHomeHtml, /Segredo sensível pessoal/, 'Home must not expose sensitive resolution text while collapsed');
  assert.match(initialHomeHtml, /aria-expanded="false"/);

  // Expanding reveals the reminder
  assert.equal(typeof env.sandbox.toggleHomeReminder, 'function', 'Must expose toggleHomeReminder()');
  vm.runInContext('toggleHomeReminder()', env.sandbox);
  assert.match(env.elements.app.innerHTML, /Segredo sensível pessoal/);
  assert.match(env.elements.app.innerHTML, /aria-expanded="true"/);

  // Switching apps (visibilitychange -> hidden) collapses it again automatically
  env.document.hidden = true;
  env.document.dispatch('visibilitychange');
  assert.doesNotMatch(env.elements.app.innerHTML, /Segredo sensível pessoal/, 'visibilitychange hidden must re-collapse reminder on Home');

  // Honest documentation across privacy sheet, README.md, and docs/llms.txt
  const html = readHtml();
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const llms = fs.readFileSync(path.join(ROOT, 'docs/llms.txt'), 'utf8');
  assert.match(html, /post_confession_reminder|lembrete pós-confissão/i);
  assert.match(readme, /post_confession_reminder/);
  assert.match(readme, /privacy_shield_mode/);
  assert.doesNotMatch(readme, /exame-consciencia-v16/);
  assert.match(llms, /lembrete.*pós-confissão|penitência/i);
});

test('Fix 3: Font slider updates in-place without destroying DOM, buttons have data-focus-id, shield mode keeps focus, and sheet skips disabled focus', () => {
  const html = readHtml();
  assert.match(html, /id="opt-font-dec"[^>]*data-focus-id="opt-font-dec"/);
  assert.match(html, /id="opt-font-range"[^>]*data-focus-id="opt-font-range"/);
  assert.match(html, /id="opt-font-inc"[^>]*data-focus-id="opt-font-inc"/);
  assert.match(html, /querySelector\('input:not\(:disabled\), button:not\(:disabled\)/);

  // Runtime test: setTextScaleStep must NOT overwrite sheetContent.innerHTML while dragging
  const optDec = makeEl('opt-font-dec', 'button', { disabled: true, attrs: { 'data-focus-id': 'opt-font-dec' } });
  const optRange = makeEl('opt-font-range', 'input', { value: '0', attrs: { 'data-focus-id': 'opt-font-range' } });
  const optInc = makeEl('opt-font-inc', 'button', { disabled: false, attrs: { 'data-focus-id': 'opt-font-inc' } });
  const optBadge = makeEl('opt-font-badge', 'span');
  const optShieldBtn = makeEl('opt-shield-mode', 'button', { attrs: { 'data-focus-id': 'opt-shield-mode' } });

  const env = bootAppSandbox({}, {
    'opt-font-dec': optDec,
    'opt-font-range': optRange,
    'opt-font-inc': optInc,
    'opt-font-badge': optBadge,
    'opt-shield-mode': optShieldBtn
  });

  vm.runInContext("activeSheetType = 'exam-options';", env.sandbox);
  env.sheetContent.innerHTML = 'SENTINEL_PRESERVED_DOM';
  vm.runInContext("setTextScaleStep(1, { focusId: 'opt-font-range' })", env.sandbox);
  assert.equal(env.sheetContent.innerHTML, 'SENTINEL_PRESERVED_DOM', 'setTextScaleStep must update slider/badge in-place without nuking sheetContent.innerHTML');
  assert.equal(optBadge.textContent, 'Grande (118%)');
  assert.equal(optDec.disabled, false);
  assert.equal(optInc.disabled, false);
  assert.match(env.elements['sr-status'].textContent, /118%/, 'setTextScaleStep must announce new font percentage');

  // Shield mode toggle must restore focus to opt-shield-mode
  optShieldBtn.focused = false;
  vm.runInContext("setPrivacyShieldMode('psalm22')", env.sandbox);
  assert.equal(optShieldBtn.focused, true, 'setPrivacyShieldMode must preserve/restore focus on opt-shield-mode');
});

test('Fix 4: handleSheetTouchEnd never closes scrollable sheet when downward scroll started below top', () => {
  const scrollable = makeEl('scroll-list', 'div', { scrollTop: 120 });
  const env = bootAppSandbox({}, { _scrollable: scrollable });

  // Open sheet
  vm.runInContext("openSheet('prayers')", env.sandbox);
  assert.equal(env.sheetModal.classList.contains('active'), true);

  // User starts scrolling down from scrollTop = 120
  env.sandbox.handleSheetTouchStart({ touches: [{ clientY: 100 }] });
  env.sandbox.handleSheetTouchMove({ touches: [{ clientY: 220 }], cancelable: true });
  // Native scroll reaches top before touchend
  scrollable.scrollTop = 0;
  env.sandbox.handleSheetTouchEnd({ changedTouches: [{ clientY: 240 }] });
  assert.equal(env.sheetModal.classList.contains('active'), true, 'Scrolling a long sheet back to top must NOT close the sheet');

  // Now starting at top (scrollTop = 0) and pulling down > 72px SHOULD close the sheet
  env.sandbox.handleSheetTouchStart({ touches: [{ clientY: 100 }] });
  env.sandbox.handleSheetTouchMove({ touches: [{ clientY: 200 }], cancelable: true, preventDefault() {} });
  env.sandbox.handleSheetTouchEnd({ changedTouches: [{ clientY: 200 }] });
  assert.equal(env.sheetModal.classList.contains('active'), false, 'Pulling down from top must still close the sheet');
});

test('Fix 5: Cosmos utility dock uses setPointerCapture and preserves roving tabindex & indicator across render()', () => {
  const b0 = makeEl('b0', 'button', { offsetLeft: 4, attrs: { tabindex: '0', 'data-focus-id': 'home-shield' } });
  const b1 = makeEl('b1', 'button', { offsetLeft: 104, attrs: { tabindex: '-1', 'data-focus-id': 'home-font' } });
  const b2 = makeEl('b2', 'button', { offsetLeft: 204, attrs: { tabindex: '-1', 'data-focus-id': 'home-cirio' } });
  const indicator = makeEl('dock-indicator', 'div');
  const dock = makeEl('utility-dock', 'div', {
    querySelectorAll: () => [b0, b1, b2],
    rect: { left: 0, top: 0, right: 300, bottom: 52, width: 300, height: 52 }
  });

  const env = bootAppSandbox({}, { 'utility-dock': dock, 'dock-indicator': indicator });

  // Pointerdown must capture pointerId so releasing outside never leaves pointerActive stuck
  dock.dispatch('pointerdown', { button: 0, pointerType: 'mouse', pointerId: 42, clientX: 250, clientY: 20 });
  assert.ok(dock.capturedPointerIds.includes(42), 'pointerdown must call dock.setPointerCapture(pointerId)');

  // Activating button 2 (Círio) triggers render(); home HTML must keep tabindex="0" on index 2
  dock.dispatch('pointerup', { pointerId: 42, clientX: 250, clientY: 20 });
  assert.match(env.elements.app.innerHTML, /data-dock-index="2"[^>]*tabindex="0"/, 'Active dock button must preserve tabindex="0" across render()');
  assert.match(env.elements.app.innerHTML, /data-dock-index="0"[^>]*tabindex="-1"/, 'Inactive dock button 0 must have tabindex="-1" after activating index 2');
  assert.equal(indicator.classList.contains('is-visible'), true, 'Indicator must stay visible after re-render');
});

test('Fix 6: Life-state chips removed, cmd6_q8 is universal (not hidden from married/parents), and validate-project validates states', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8'));
  const allQuestions = catalog.categories.flatMap(c => c.questions);
  assert.equal(allQuestions.length, 77);
  const q8 = allQuestions.find(q => q.id === 'cmd6_q8');
  assert.ok(q8, 'cmd6_q8 must still exist');
  assert.equal(q8.states, undefined, 'cmd6_q8 (cohabitation/civil union) must NOT hide from married/parents');

  const html = readHtml();
  assert.doesNotMatch(html, /id="life-state-chips"/);
  assert.doesNotMatch(html, /exam_life_state/);

  const validator = fs.readFileSync(path.join(ROOT, 'scripts/validate-project.mjs'), 'utf8');
  assert.match(validator, /VALID_LIFE_STATES/, 'validate-project.mjs must validate optional q.states');
});

test('Fix 7: pull-search-hint uses no height:auto layout shift, checks horizontal dx, and clears on touchcancel', () => {
  const html = readHtml();
  assert.doesNotMatch(html, /\.pull-search-hint\.is-pulling\s*\{[^}]*height:\s*auto/);
  assert.match(html, /pullSearchStartX/);
  assert.match(html, /window\.addEventListener\('touchcancel'/);
});

test('Fix 8: Confessional greeting avoids "desde ... desde" repetition and respects manual details toggle', () => {
  const env = bootAppSandbox();
  const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  const g1 = env.sandbox.buildConfessionalGreeting(oneDayAgo);
  const g30 = env.sandbox.buildConfessionalGreeting(thirtyDaysAgo);
  assert.doesNotMatch(g1, /desde[\s\S]*desde/i, '1-day greeting must not repeat "desde"');
  assert.doesNotMatch(g30, /desde[\s\S]*desde/i, '30-day greeting must not repeat "desde"');
  assert.match(g30, /Abençoai-me, Padre, porque pequei\./);

  // Manual toggle persistence on confession-saying-guide
  vm.runInContext("selectedQuestions = new Set(['cmd1_q1']); confessedQuestions = new Set(); setScreen('confession');", env.sandbox);
  assert.match(env.elements.app.innerHTML, /id="confession-saying-guide"[^>]*open/);
  assert.equal(typeof env.sandbox.toggleConfessionGuide, 'function', 'Must define toggleConfessionGuide');
  vm.runInContext('toggleConfessionGuide(false); render();', env.sandbox);
  assert.doesNotMatch(env.elements.app.innerHTML, /id="confession-saying-guide"[^>]*\bopen\b/, 'Manual close of guide must persist across re-renders');
});

test('Fix 9: shareApp is wired into share sheet, clipboard has fallback + feedback, and dead code is removed', () => {
  const html = readHtml();
  assert.match(html, /Mais opções do aparelho/);
  assert.match(html, /onclick="shareApp\(true\)"/);
  assert.match(html, /function copyTextWithFallback\(/);
  assert.doesNotMatch(html, /function projectVelocity\(/);
  assert.doesNotMatch(html, /function springToY\(/);
  assert.doesNotMatch(html, /function toggleManualDaysInput\(/);
  assert.doesNotMatch(html, /sheetSamples/);
});

test('Fix 10: QR quiet zone is 4 modules (37x37), morphSheetTo resets scrollTop, rubrics use sentence case, and floating bar says falta/faltas', () => {
  const html = readHtml();
  assert.match(html, /id="parish-qr-svg"[^>]*viewBox="0 0 37 37"/);
  assert.match(html, /function morphSheetTo\([\s\S]*?scrollTop = 0/);
  assert.doesNotMatch(html, /<div class="rubric"[^>]*>(REGISTRO SACRAMENTAL|GUIA DO PENITENTE|LITURGIA TRADICIONAL|TRANSPARÊNCIA & SIGILO|PECADOS A DECLARAR|ATO DE CONTRIÇÃO|AO CONCLUIR A ACUSAÇÃO)<\/div>/);
  assert.doesNotMatch(html, /No Confessionário \(\$\{totalSelected\} \$\{totalSelected === 1 \? 'item' : 'itens'\}\)/);
  assert.match(html, /No Confessionário \(\$\{totalSelected\} \$\{totalSelected === 1 \? 'falta' : 'faltas'\}\)/);
});
