const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const readHtml = () => fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

test('Absolution uses ephemeral justAbsolved flag so peace re-renders stay settled and preserves canonical verse', () => {
  const html = readHtml();
  assert.match(html, /let justAbsolved = false;/);
  assert.match(html, /function confirmAbsolution\(\)[\s\S]*?justAbsolved = true;/);
  assert.match(html, /peace-settled/);
  assert.ok(html.includes('O Senhor perdoou os teus pecados. Vai em paz.'));
});

test('Post-confession reminder uses isolated post_confession_reminder key with safe JSON parser and Penitência cumprida wipe', () => {
  const html = readHtml();
  assert.match(html, /post_confession_reminder/);
  assert.match(html, /function readPostConfessionReminder\(/);
  assert.match(html, /function savePostConfessionReminder\(/);
  assert.match(html, /function completePostConfessionReminder\(/);
  assert.match(html, /Penitência cumprida/);

  const fnHelper = html.match(/function isPlainObject[\s\S]*?function parseDraftJson/);
  const fnRem = html.match(/function readPostConfessionReminder[\s\S]*?function savePostConfessionReminder/);
  assert.ok(fnHelper && fnRem, 'Must locate isPlainObject and readPostConfessionReminder');
  const readFn = new Function(
    'safeStorageGet',
    `${fnHelper[0].replace(/function parseDraftJson$/, '')}\n${fnRem[0].replace(/function savePostConfessionReminder$/, '')}; return readPostConfessionReminder;`
  );
  assert.equal(readFn(() => '{corrupted')(), null);
  assert.equal(readFn(() => JSON.stringify({ penance: '', resolution: '' }))(), null);
  assert.deepEqual(
    readFn(() => JSON.stringify({ penance: '1 terço', resolution: 'Evitar fofoca', createdAt: '2026-12-26' }))(),
    { penance: '1 terço', resolution: 'Evitar fofoca', createdAt: '2026-12-26' }
  );
});

test('Privacy shield supports Psalm 22 camouflage mode via privacy_shield_mode without window.blur', () => {
  const html = readHtml();
  assert.match(html, /privacy_shield_mode/);
  assert.match(html, /function setPrivacyShieldMode\(/);
  assert.match(html, /O Senhor é meu pastor, nada me faltará/);
  assert.doesNotMatch(html, /window\.addEventListener\('blur'/);
});
