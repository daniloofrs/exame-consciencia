import fs from 'fs';

const catalogPath = 'src/data/examination_catalog.json';
const buildWebPath = 'scripts/build-web.js';
const webSources = ['src/web/qr.js', 'src/web/styles.css', 'src/web/app.js', 'src/web/template.html'];
const docsIndexPath = 'docs/index.html';
const manifestPath = 'docs/manifest.webmanifest';
const swPath = 'docs/sw.js';

for (const p of [catalogPath, buildWebPath, ...webSources, docsIndexPath, manifestPath, swPath]) {
  if (!fs.existsSync(p)) {
    throw new Error(`Missing ${p}`);
  }
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
if (!Array.isArray(catalog.prayers) || catalog.prayers.length < 5) {
  throw new Error('Expected at least 5 prayers in catalog');
}
if (!Array.isArray(catalog.categories) || catalog.categories.length < 14) {
  throw new Error('Expected at least 14 categories in catalog');
}

const VALID_LIFE_STATES = new Set(['solteiro', 'casado', 'pais', 'jovem']);
const seenQuestionIds = new Set();
let totalQuestions = 0;
for (const cat of catalog.categories) {
  if (!cat.id || !cat.title || !cat.subtitle || !cat.icon || !Array.isArray(cat.questions) || cat.questions.length === 0) {
    throw new Error(`Invalid category structure: ${JSON.stringify(cat)}`);
  }
  for (const q of cat.questions) {
    if (!q.id || !q.commandmentLabel || !q.text) {
      throw new Error(`Invalid question in ${cat.id}: ${JSON.stringify(q)}`);
    }
    if (q.states !== undefined) {
      if (!Array.isArray(q.states) || q.states.length === 0) {
        throw new Error(`Invalid states array on ${q.id}`);
      }
      const uniqueStates = new Set();
      for (const s of q.states) {
        if (typeof s !== 'string' || !VALID_LIFE_STATES.has(s)) {
          throw new Error(`Invalid life state "${s}" on ${q.id}`);
        }
        if (uniqueStates.has(s)) {
          throw new Error(`Duplicate life state "${s}" on ${q.id}`);
        }
        uniqueStates.add(s);
      }
    }
    if (seenQuestionIds.has(q.id)) {
      throw new Error(`Duplicate question ID: ${q.id}`);
    }
    seenQuestionIds.add(q.id);
    totalQuestions++;
  }
}

console.log(`Catalog validation passed: ${catalog.categories.length} categories, ${totalQuestions} questions, ${catalog.prayers.length} prayers`);
