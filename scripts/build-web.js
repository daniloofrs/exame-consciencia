const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { buildQrSvg } = require('../src/web/qr');

const ROOT = path.join(__dirname, '..');
const APP_URL = 'https://daniloofrs.github.io/exame-consciencia/';

const catalog = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/data/examination_catalog.json'), 'utf8')
);
const template = fs.readFileSync(path.join(ROOT, 'src/web/template.html'), 'utf8');
const styles = fs.readFileSync(path.join(ROOT, 'src/web/styles.css'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'src/web/app.js'), 'utf8');

const parishQrSvg = buildQrSvg(APP_URL);
const renderedJs = appJs
  .replace('__CATALOG_JSON__', () => JSON.stringify(catalog))
  .replace('__PARISH_QR_SVG__', () => '`' + parishQrSvg + '`');

const htmlContent = template
  .replace('__STYLES__', () => styles)
  .replace('__APP_JS__', () => renderedJs);

fs.writeFileSync(path.join(ROOT, 'docs/index.html'), htmlContent, 'utf8');

// Auto-version Service Worker cache based on generated HTML + static shell assets
const swPath = path.join(ROOT, 'docs/sw.js');
if (fs.existsSync(swPath)) {
  const hashInputs = [
    path.join(ROOT, 'docs/fonts.css'),
    path.join(ROOT, 'docs/manifest.webmanifest'),
    path.join(ROOT, 'docs/icons/icon.svg'),
  ];
  const normalizeLf = (bufOrStr) => bufOrStr.toString('utf8').replace(/\r\n/g, '\n');
  const hasher = crypto.createHash('sha256').update(normalizeLf(htmlContent));
  for (const filePath of hashInputs) {
    if (fs.existsSync(filePath)) hasher.update(normalizeLf(fs.readFileSync(filePath)));
  }
  const nextCacheName = `exame-consciencia-v17-${hasher.digest('hex').slice(0, 8)}`;
  const swContent = fs.readFileSync(swPath, 'utf8');
  const updatedSw = swContent.replace(
    /const CACHE_NAME = '[^']+';/,
    `const CACHE_NAME = '${nextCacheName}';`
  );
  if (updatedSw !== swContent) {
    fs.writeFileSync(swPath, updatedSw, 'utf8');
  }
  console.log(`docs/sw.js CACHE_NAME stamped: ${nextCacheName}`);
}

console.log('docs/index.html generated successfully!');
