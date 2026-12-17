const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

test('Catalog and Web App contain 5 conditions for a good confession', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/examination_catalog.json'), 'utf8'));
  assert.ok(catalog.confessionGuide, 'Must have confessionGuide in catalog');
  assert.ok(catalog.confessionGuide.conditions && catalog.confessionGuide.conditions.length >= 5, 'Must have 5 conditions');
  
  const html = fs.readFileSync(path.join(__dirname, '../../docs/index.html'), 'utf8');
  assert.ok(html.includes('Guia do Penitente'), 'Must render Penitente Guide');
  assert.ok(html.includes('Exame de Consciência'), 'Must mention Exame');
  assert.ok(html.includes('Dor dos pecados') || html.includes('Contrição'), 'Must mention Dor dos pecados');
  assert.ok(html.includes('Propósito'), 'Must mention Propósito');
  assert.ok(html.includes('Confissão vocal') || html.includes('Confissão oral'), 'Must mention Confissão vocal/oral');
  assert.ok(html.includes('Satisfação') || html.includes('Penitência'), 'Must mention Satisfação/Penitência');
});

test('App includes St. Thomas Aquinas prayer and Psalm 50', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/examination_catalog.json'), 'utf8'));
  const prayerIds = catalog.prayers.map(p => p.id);
  assert.ok(prayerIds.includes('tomas-aquino'), 'Must include St. Thomas Aquinas prayer');
  assert.ok(prayerIds.includes('salmo-50'), 'Must include Psalm 50 Miserere');

  const tomas = catalog.prayers.find(p => p.id === 'tomas-aquino');
  assert.match(tomas.subtitle, /Comunh[ãa]o/i, 'St. Thomas prayer subtitle must clarify Communion adaptation');

  const salmo = catalog.prayers.find(p => p.id === 'salmo-50');
  assert.match(salmo.title, /\(seleção\)/, 'Psalm 50 title must indicate selection');
  assert.ok(salmo.body.includes('[...]'), 'Psalm 50 body must mark omitted verses with [...]');
});

test('Doctrinal, liturgical, and pastoral corrections are present in catalog and PWA', () => {
  const root = path.join(__dirname, '../..');
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/data/examination_catalog.json'), 'utf8'));
  const html = fs.readFileSync(path.join(root, 'docs/index.html'), 'utf8');

  assert.equal(catalog.confessionalDialogue.absolutionVerse, 'O Senhor perdoou os teus pecados. Vai em paz.');
  assert.ok(html.includes('O Senhor perdoou os teus pecados. Vai em paz.'), 'PWA must render declarative absolution verse');

  const capitais = catalog.categories.find(c => c.id === 'capitais');
  assert.equal(capitais.questions.length, 7, 'Pecados Capitais must list all 7 capital sins');
  assert.ok(capitais.questions.some(q => q.commandmentLabel === 'Luxúria'), 'Pecados Capitais must include Luxúria');

  const cmd9 = catalog.categories.find(c => c.id === 'cmd-9');
  assert.ok(cmd9.questions.some(q => q.id === 'cmd6_q1' && q.commandmentLabel === '9º Mandamento'), 'cmd6_q1 must be under 9º Mandamento');

  const cmd10 = catalog.categories.find(c => c.id === 'cmd-10');
  assert.ok(cmd10.questions.some(q => q.id === 'cmd7_q5' && q.commandmentLabel === '10º Mandamento'), 'cmd7_q5 must be under 10º Mandamento');

  const preceitos = catalog.categories.find(c => c.id === 'preceitos');
  assert.equal(preceitos.questions.length, 5, 'Preceitos da Igreja must include all 5 precepts');
  const precQ3 = preceitos.questions.find(q => q.id === 'prec_q3');
  assert.match(precQ3.text, /exceto em solenidades/, 'prec_q3 must note solemnities exception');

  assert.match(catalog.confessionGuide.mortalSinNote || '', /CIC 1859/, 'Guia do Penitente must explain mortal sin criteria (CIC 1859)');
  assert.ok(html.includes('CIC 1859'), 'PWA must embed mortalSinNote');

  assert.ok(fs.existsSync(path.join(root, 'LICENSE')), 'LICENSE file must exist at repo root');
});
