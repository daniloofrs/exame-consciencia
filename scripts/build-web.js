const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Deterministic offline QR Code generator (Byte mode, Version 3-L: 29x29, 55 data + 15 EC bytes)
function buildQrSvg(text) {
  const bytes = Array.from(Buffer.from(text, 'utf8'));
  if (bytes.length > 53) throw new Error('QR payload exceeds Version 3-L byte capacity');
  const bits = [];
  const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, 440 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const pad = [0xec, 0x11];
  let pi = 0;
  while (bits.length < 440) { pushBits(pad[pi++ % 2], 8); }
  const data = [];
  for (let i = 0; i < 440; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    data.push(v);
  }
  const exp = new Uint8Array(512), log = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : exp[log[a] + log[b]];
  let gen = [1];
  for (let i = 0; i < 15; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], exp[i]);
    }
    gen = next;
  }
  const msg = data.concat(new Array(15).fill(0));
  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], factor);
    }
  }
  const codewords = data.concat(msg.slice(data.length));
  const size = 29;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
      if (r === -1 || r === 7 || c === -1 || c === 7) grid[rr][cc] = 0;
      else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) grid[rr][cc] = 1;
      else grid[rr][cc] = 0;
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
    grid[22 + r][22 + c] = (Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)) ? 1 : 0;
  }
  for (let i = 8; i < size - 8; i++) {
    if (grid[6][i] === -1) grid[6][i] = i % 2 === 0 ? 1 : 0;
    if (grid[i][6] === -1) grid[i][6] = i % 2 === 0 ? 1 : 0;
  }
  grid[size - 8][8] = 1;
  // Reserve format info slots
  for (let i = 0; i < 9; i++) {
    if (grid[8][i] === -1) grid[8][i] = 0;
    if (grid[i][8] === -1) grid[i][8] = 0;
  }
  for (let i = 0; i < 8; i++) {
    if (grid[8][size - 1 - i] === -1) grid[8][size - 1 - i] = 0;
    if (grid[size - 1 - i][8] === -1) grid[size - 1 - i][8] = 0;
  }
  // Place data bits with mask 0: (r + c) % 2 === 0
  let bitIdx = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    const upward = ((size - 1 - col) >> 1) % 2 === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (grid[r][c] !== -1) continue;
        const cw = codewords[bitIdx >> 3] || 0;
        let b = (cw >> (7 - (bitIdx & 7))) & 1;
        bitIdx++;
        if ((r + c) % 2 === 0) b ^= 1;
        grid[r][c] = b;
      }
    }
  }
  // Format string for ECC L (01) + Mask 0 (000) -> 111011111000100
  const fmt = '111011111000100';
  for (let i = 0; i < 6; i++) { grid[8][i] = Number(fmt[i]); grid[size - 1 - i][8] = Number(fmt[i]); }
  grid[8][7] = Number(fmt[6]); grid[size - 7][8] = Number(fmt[6]);
  grid[8][8] = Number(fmt[7]); grid[8][size - 8] = Number(fmt[7]);
  grid[7][8] = Number(fmt[8]); grid[8][size - 7] = Number(fmt[8]);
  for (let i = 9; i < 15; i++) { grid[14 - i][8] = Number(fmt[i]); grid[8][size - 15 + i] = Number(fmt[i]); }
  let d = '';
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    if (grid[r][c] === 1) d += `M${c + 4},${r + 4}h1v1h-1z`;
  }
  return `<svg id="parish-qr-svg" viewBox="0 0 37 37" width="188" height="188" shape-rendering="crispEdges" role="img" aria-label="QR Code para abrir o Exame de Consciência" style="background: #FFFDF9; border-radius: 14px; border: 1px solid var(--border-subtle); display: block; margin: 0 auto;"><path fill="#2A0E15" d="${d}"/></svg>`;
}

const PARISH_QR_SVG = buildQrSvg('https://daniloofrs.github.io/exame-consciencia/');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/examination_catalog.json'), 'utf8'));

const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Exame de Consciência</title>
  
  <!-- Apple Web App & PWA Meta Tags -->
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=7">
  <link rel="apple-touch-icon" sizes="180x180" href="icons/apple-touch-icon.png?v=7">
  <link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png?v=7">
  <link rel="icon" type="image/svg+xml" href="icons/icon.svg?v=7">
  <link rel="icon" href="favicon.ico?v=7" sizes="any">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <meta name="apple-mobile-web-app-title" content="Exame de Consciência">
  <meta name="theme-color" content="#F8F3EB">
  <meta name="description" content="Aplicativo católico gratuito de exame de consciência para o Sacramento da Confissão. 100% offline, sem login e com exclusão automática pós-absolvição.">
  <link rel="canonical" href="https://daniloofrs.github.io/exame-consciencia/">

  <!-- Open Graph & Social Preview -->
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:title" content="Exame de Consciência — Breviário Católico">
  <meta property="og:description" content="Aplicativo católico gratuito de exame de consciência para o Sacramento da Confissão. 100% offline, sem login e confidencial.">
  <meta property="og:image" content="https://daniloofrs.github.io/exame-consciencia/icons/og-banner.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Exame de Consciência — Breviário Católico: 100% offline, sem login e apaga pós-absolvição">
  <meta property="og:url" content="https://daniloofrs.github.io/exame-consciencia/">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Exame de Consciência — Breviário Católico">
  <meta name="twitter:description" content="Aplicativo católico gratuito de exame de consciência para a Confissão. 100% offline, sem login e apaga tudo pós-absolvição.">
  <meta name="twitter:image" content="https://daniloofrs.github.io/exame-consciencia/icons/og-banner.png">

  <!-- Structured Data (SEO & AI Search) -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Exame de Consciência — Breviário Católico",
    "url": "https://daniloofrs.github.io/exame-consciencia/",
    "description": "Aplicativo web progressivo (PWA) católico, gratuito e de código aberto para preparação confidencial ao Sacramento da Confissão. 100% offline, sem cadastro e com exclusão automática dos itens após confirmar a absolvição.",
    "applicationCategory": "LifestyleApplication",
    "operatingSystem": "Any",
    "browserRequirements": "Requires JavaScript. Installable as a PWA on iOS Safari and Android Chrome.",
    "inLanguage": "pt-BR",
    "isAccessibleForFree": true,
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "BRL"
    },
    "author": {
      "@type": "Person",
      "name": "Danilo",
      "sameAs": [
        "https://github.com/daniloofrs",
        "https://instagram.com/danilo.code"
      ]
    },
    "featureList": [
      "100% offline (Service Worker)",
      "Sem login e sem envio de pecados ou dados pessoais",
      "Exclusão automática após confirmar absolvição",
      "Modo Penumbra (OLED) para uso discreto na igreja",
      "Modo Confessionário com Screen Wake Lock",
      "Modo Papel para impressão e PDF",
      "14 categorias: Dez Mandamentos, Cinco Preceitos da Igreja, Pecados Capitais, Deveres de Estado e Pecados Veniais"
    ]
  }
  </script>

  <!-- Content Security Policy: bloqueia fontes, scripts e conexões externas (exceto o contador anônimo próprio) -->
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://aged-art-d2bc.danilofernandes10a.workers.dev; object-src 'none'; base-uri 'self'; form-action 'self';">

  <!-- Tipografia Sacra (100% local, offline e sem envio de IP para terceiros) -->
  <link rel="stylesheet" href="fonts.css">

  <style>
    :root {
      --text-scale: 1;
      --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      --font-serif: 'EB Garamond', Georgia, serif;
      --font-display: 'Cinzel', serif;
      --bg-canvas: #F8F3EB;
      --bg-surface: #EFE7DA;
      --bg-surface-elevated: #E6DBCA;
      --bg-surface-selected: #ECE0CD;
      --bg-nav: rgba(248, 243, 235, 0.92);
      --bg-banner: rgba(239, 231, 218, 0.98);
      --bg-shield: rgba(248, 243, 235, 0.97);
      --bg-overlay: rgba(28, 19, 12, 0.56);
      --bg-input-dim: rgba(255, 252, 247, 0.78);
      --bg-control-subtle: rgba(51, 34, 22, 0.05);
      --bg-control-hover: rgba(51, 34, 22, 0.09);
      --bg-badge: rgba(51, 34, 22, 0.08);
      --bg-control-active-hover: rgba(51, 34, 22, 0.13);
      --bg-search-clear: rgba(51, 34, 22, 0.14);
      --bg-track: rgba(51, 34, 22, 0.1);
      --bg-grabber: rgba(51, 34, 22, 0.28);
      --bg-pill-dot-active: rgba(250, 246, 240, 0.22);
      --ink-primary: #332216;
      --ink-secondary: #543D2C;
      --ink-muted: #634B3A;
      --ink-on-light: #FAF6F0;
      --btn-primary-bg: #332216;
      --btn-primary-hover: #452F1F;
      --btn-primary-active: #261910;
      --btn-primary-ink: #FAF6F0;
      --btn-primary-border: #332216;
      --gold: #785720;
      --gold-amber: #A6792E;
      --gold-soft: rgba(158, 119, 54, 0.14);
      --gold-border: rgba(158, 119, 54, 0.42);
      --gold-scroll: rgba(158, 119, 54, 0.3);
      --danger: #9B3A2E;
      --danger-strong: #872E23;
      --danger-soft: rgba(155, 58, 46, 0.12);
      --danger-border: rgba(155, 58, 46, 0.4);
      --border-subtle: rgba(51, 34, 22, 0.12);
      --border-strong: rgba(51, 34, 22, 0.24);
      --border-note: rgba(51, 34, 22, 0.14);
      --halo-top: rgba(158, 119, 54, 0.08);
      --halo-mid: rgba(158, 119, 54, 0.02);
      --bloom-core: rgba(196, 152, 74, 0.34);
      --bloom-mid: rgba(196, 152, 74, 0.12);
      --halo-core: rgba(166, 121, 46, 0.22);
      --halo-abs-mid: rgba(166, 121, 46, 0.06);
      --brand-wine: #2A0E15;
      --brand-wine-hover: #3B151F;
      --brand-gold: #E3C269;
      --shadow-action: 0 8px 22px rgba(42, 14, 21, 0.18);
      --shadow-dock: 0 10px 28px rgba(28, 19, 12, 0.14);
      --shadow-sheet: 0 -10px 36px rgba(28, 19, 12, 0.22);
      --shadow-banner: 0 12px 32px rgba(28, 19, 12, 0.22);
      --shadow-card: 0 1px 2px rgba(28, 19, 12, 0.05), 0 4px 12px rgba(28, 19, 12, 0.04);
      --shadow-nav-scrolled: 0 4px 16px rgba(28, 19, 12, 0.08);
      --surface-inset: rgba(51, 34, 22, 0.05);
      --edge-highlight: rgba(255, 255, 255, 0.55);
      --ease-ios-enter: cubic-bezier(0.22, 1, 0.36, 1);
      --ease-ios-exit: cubic-bezier(0.4, 0, 1, 1);
      --dur-press: 100ms;
      --dur-fast: 180ms;
      --dur-base: 280ms;
      --dur-slow: 420ms;
      --print-paper: #FAF8F5;
      --print-ink: #171412;
      --print-border: #D6D3D1;
      --print-muted: #78716C;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }

    :focus-visible {
      outline: 2.5px solid var(--gold);
      outline-offset: 2px;
      border-radius: 6px;
    }

    button:disabled,
    input:disabled,
    [aria-disabled="true"] {
      opacity: 0.45;
      cursor: not-allowed;
      pointer-events: none;
    }

    html, body {
      overflow-x: clip;
    }

    body {
      background: var(--bg-canvas);
      color: var(--ink-primary);
      font-family: var(--font-sans);
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      -webkit-font-smoothing: antialiased;
      accent-color: var(--gold);
    }

    h1, h2, .sacred-title {
      text-wrap: balance;
    }

    ::selection {
      background: var(--gold-soft);
      color: var(--ink-primary);
    }

    /* App Container: 100% no celular, max-width elegante no desktop */
    .app-viewport {
      width: 100%;
      max-width: 480px;
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      position: relative;
      background: var(--bg-canvas);
      transition: max-width 0.25s ease;
    }

    /* Tablet & Desktop Dual-Pane Elevation */
    @media (min-width: 768px) {
      .app-viewport {
        max-width: 860px;
        border-left: 1px solid var(--border-subtle);
        border-right: 1px solid var(--border-subtle);
      }
      .exam-desktop-split {
        display: grid;
        grid-template-columns: 240px 1fr;
        gap: 24px;
        align-items: start;
        width: 100%;
      }
      .exam-sidebar-categories {
        position: sticky;
        top: 88px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: calc(100vh - 176px);
        overflow-y: auto;
        padding-right: 8px;
      }
      .exam-sidebar-categories .pill-cat {
        width: 100%;
        text-align: left;
        border-radius: 12px;
        padding: 8px 12px;
        font-size: 13px;
        box-shadow: none;
      }
      .exam-sidebar-categories .pill-cat.active {
        box-shadow: inset 3px 0 0 var(--gold-amber);
      }
      .category-scroll {
        display: none !important;
      }
      .floating-bar {
        position: sticky;
        bottom: 0;
        left: auto;
        transform: none;
        width: 100%;
        max-width: 100%;
        padding: 20px 16px 16px 280px;
        background: linear-gradient(to top, var(--bg-canvas) 62%, transparent);
        border-top: none;
        pointer-events: none;
      }
      .desktop-only-hint {
        display: inline;
      }
      .mobile-only-hint {
        display: none;
      }
    }
    @media (max-width: 767px) {
      .exam-sidebar-categories {
        display: none !important;
      }
      .desktop-only-hint {
        display: none;
      }
      .mobile-only-hint {
        display: inline;
      }
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .sidebar-group-label {
      font-size: 12px;
      font-weight: 700;
      color: var(--ink-muted);
      padding: 12px 8px 4px;
    }

    /* Halo suave de oração e recolhimento */
    .sanctuary-halo {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 240px;
      background: radial-gradient(circle at 50% -20%, var(--halo-top), var(--halo-mid), transparent 70%);
      pointer-events: none;
      z-index: 1;
    }

    /* Low-Light Candlelight Mode (Modo Círio / Hábito & Ouro Trigo) */
    body.modo-cirio {
      --bg-canvas: #1C130C;
      --bg-surface: #271B11;
      --bg-surface-elevated: #332316;
      --bg-surface-selected: #3B2819;
      --bg-nav: rgba(28, 19, 12, 0.94);
      --bg-banner: rgba(39, 27, 17, 0.97);
      --bg-shield: rgba(28, 19, 12, 0.98);
      --bg-overlay: rgba(12, 8, 5, 0.78);
      --bg-input-dim: rgba(20, 13, 8, 0.65);
      --bg-control-subtle: rgba(250, 246, 240, 0.05);
      --bg-control-hover: rgba(250, 246, 240, 0.09);
      --bg-badge: rgba(250, 246, 240, 0.09);
      --bg-control-active-hover: rgba(250, 246, 240, 0.14);
      --bg-search-clear: rgba(250, 246, 240, 0.14);
      --bg-track: rgba(250, 246, 240, 0.1);
      --bg-grabber: rgba(250, 246, 240, 0.32);
      --bg-pill-dot-active: rgba(28, 19, 12, 0.22);
      --ink-primary: #FAF6F0;
      --ink-secondary: #D8CBB8;
      --ink-muted: #B5A48E;
      --ink-on-light: #1C130C;
      --gold: #CFA968;
      --gold-amber: #DFB977;
      --gold-soft: rgba(207, 169, 104, 0.18);
      --gold-border: rgba(207, 169, 104, 0.44);
      --gold-scroll: rgba(207, 169, 104, 0.3);
      --danger: #E88372;
      --danger-strong: #DF6F5D;
      --danger-soft: rgba(232, 131, 114, 0.16);
      --danger-border: rgba(232, 131, 114, 0.45);
      --border-subtle: rgba(207, 169, 104, 0.16);
      --border-strong: rgba(207, 169, 104, 0.3);
      --border-note: rgba(250, 246, 240, 0.1);
      --halo-top: rgba(207, 169, 104, 0.09);
      --halo-mid: rgba(207, 169, 104, 0.02);
      --bloom-core: rgba(207, 169, 104, 0.30);
      --bloom-mid: rgba(207, 169, 104, 0.09);
      --halo-core: rgba(207, 169, 104, 0.22);
      --halo-abs-mid: rgba(207, 169, 104, 0.06);
      --brand-wine: #CFA968;
      --brand-wine-hover: #DBB87C;
      --brand-gold: #1C130C;
      --shadow-action: 0 8px 22px rgba(0, 0, 0, 0.35);
      --shadow-dock: 0 12px 30px rgba(0, 0, 0, 0.48);
      --shadow-sheet: 0 -10px 40px rgba(0, 0, 0, 0.65);
      --shadow-banner: 0 14px 36px rgba(0, 0, 0, 0.72);
      --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.24), 0 6px 16px rgba(0, 0, 0, 0.22);
      --shadow-nav-scrolled: 0 4px 18px rgba(0, 0, 0, 0.42);
      --surface-inset: rgba(250, 246, 240, 0.06);
      --edge-highlight: rgba(250, 246, 240, 0.12);
      --btn-primary-bg: #CFA968;
      --btn-primary-hover: #DAB97E;
      --btn-primary-active: #BE9655;
      --btn-primary-ink: #1C130C;
      --btn-primary-border: #CFA968;
    }
    body.modo-cirio .rubric {
      color: var(--gold);
    }
    body.modo-cirio .btn-primary {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
      border-color: var(--btn-primary-border);
    }
    body.modo-cirio .pill-cat.active {
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
      border-color: var(--btn-primary-border);
    }
    body.modo-cirio .pill-cat.active .cat-count-dot {
      background: var(--gold-soft);
      color: var(--btn-primary-ink);
    }
    body.modo-cirio .checkbox.checked {
      background: var(--gold);
      border-color: var(--gold);
      color: var(--ink-on-light);
    }

    /* Sticky Translucent Navigation Bar (GPU-friendly, no heavy blur on mobile) */
    .apple-nav {
      position: sticky;
      top: 0;
      width: 100%;
      background: var(--bg-canvas);
      z-index: 50;
      border-bottom: 1px solid transparent;
      box-shadow: none;
      padding: calc(env(safe-area-inset-top, 0px) + 12px) 16px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      transition: border-color var(--dur-base) var(--ease-ios-enter), box-shadow var(--dur-base) var(--ease-ios-enter);
    }
    .apple-nav.is-scrolled {
      border-bottom-color: var(--border-subtle);
      box-shadow: var(--shadow-nav-scrolled);
    }
    .nav-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--ink-primary);
      font-size: 14px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-height: 44px;
      min-width: 44px;
      padding: 8px;
      border-radius: 10px;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .nav-btn:hover {
      background: var(--bg-control-hover);
    }
    .nav-btn:active {
      opacity: 0.75;
    }
    .nav-btn-active {
      color: var(--gold);
      background: var(--gold-soft);
      border-color: var(--gold-border);
    }
    .nav-btn-label {
      font-size: 12px;
      font-weight: 600;
    }
    .nav-title {
      font-family: var(--font-display);
      font-size: 13.5px;
      letter-spacing: 1.5px;
      font-weight: 700;
      color: var(--ink-primary);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .nav-badge {
      font-size: 12px;
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--bg-badge);
      color: var(--ink-primary);
      border: 1px solid var(--border-strong);
      white-space: nowrap;
    }

    /* Main Scrollable Content Area */
    .main-content {
      flex: 1;
      padding: 16px 16px calc(env(safe-area-inset-bottom, 0px) + 108px);
      z-index: 10;
      position: relative;
    }
    .reading-column {
      width: 100%;
      max-width: 560px;
      margin: 0 auto;
    }
    .exam-sidebar-categories,
    .sheet-card * {
      scrollbar-width: thin;
      scrollbar-color: var(--gold-scroll) transparent;
    }
    .sheet-scroll-fade {
      padding-right: 8px;
      padding-bottom: 18px;
      -webkit-mask-image: linear-gradient(to bottom, #000 88%, transparent 100%);
      mask-image: linear-gradient(to bottom, #000 88%, transparent 100%);
    }
    body.has-install-banner .main-content {
      padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 196px);
    }
    .exam-sidebar-categories::-webkit-scrollbar,
    .sheet-card *::-webkit-scrollbar {
      width: 5px;
    }
    .exam-sidebar-categories::-webkit-scrollbar-thumb,
    .sheet-card *::-webkit-scrollbar-thumb {
      background: var(--gold-scroll);
      border-radius: 999px;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
    }

    /* Directional iOS Screen & Stage Transitions (compositor-only) */
    @keyframes screenPushIn {
      from { opacity: 0; transform: translateX(14px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes screenPopIn {
      from { opacity: 0; transform: translateX(-14px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes stageSlideRightIn {
      from { opacity: 0; transform: translateX(20px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes stageSlideLeftIn {
      from { opacity: 0; transform: translateX(-20px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes floatBarSpringIn {
      from { opacity: 0; transform: translate(-50%, 16px) scale(0.96); }
      to { opacity: 1; transform: translate(-50%, 0) scale(1); }
    }
    @keyframes floatBarDesktopIn {
      from { opacity: 0; transform: translateY(16px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes noteReveal {
      from { opacity: 0; transform: translateY(-6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes checkStrokeDraw {
      from { stroke-dashoffset: 22; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes peaceStagger {
      from { opacity: 0; transform: translateY(12px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .anim-screen-push {
      animation: screenPushIn var(--dur-base) var(--ease-ios-enter) both;
    }
    .anim-screen-pop {
      animation: screenPopIn var(--dur-base) var(--ease-ios-enter) both;
    }
    .anim-stage-forward {
      animation: stageSlideRightIn var(--dur-base) var(--ease-ios-enter) both;
    }
    .anim-stage-back {
      animation: stageSlideLeftIn var(--dur-base) var(--ease-ios-enter) both;
    }
    .anim-float-bar-in {
      animation: floatBarSpringIn var(--dur-base) var(--ease-ios-enter) both;
    }
    @media (min-width: 768px) {
      .anim-float-bar-in {
        animation: floatBarDesktopIn var(--dur-base) var(--ease-ios-enter) both;
      }
    }
    .peace-reveal {
      animation: peaceStagger var(--dur-slow) var(--ease-ios-enter) both;
    }
    .peace-delay-1 { animation-delay: 55ms; }
    .peace-delay-2 { animation-delay: 110ms; }
    .peace-delay-3 { animation-delay: 175ms; }
    .peace-delay-4 { animation-delay: 240ms; }
    .checkbox-svg {
      width: 14px;
      height: 14px;
      display: block;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: none;
    }
    .checkbox-svg path {
      stroke-dasharray: 22;
      stroke-dashoffset: 0;
    }
    .checkbox.just-checked .checkbox-svg path {
      animation: checkStrokeDraw 240ms var(--ease-ios-enter) both;
    }

    /* Breviary Surface Cards */
    .card {
      background: var(--bg-surface);
      color: var(--ink-primary);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 12px;
      box-shadow: none;
      transition: transform var(--dur-press) var(--ease-ios-enter), border-color var(--dur-fast) ease, background-color var(--dur-fast) ease;
    }
    .card-btn {
      width: 100%;
      text-align: left;
      font-family: inherit;
      color: inherit;
      cursor: pointer;
      display: block;
    }
    .card-interactive {
      cursor: pointer;
    }
    .card-interactive:hover {
      border-color: var(--border-strong);
      background: var(--bg-surface-elevated);
    }
    .card-interactive:active {
      transform: scale(0.985);
    }
    .card-highlighted {
      border-color: var(--gold-border);
      background: var(--bg-surface-selected);
      color: var(--ink-primary);
    }
    .home-utility-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 16px;
      margin-bottom: 12px;
    }
    .home-utility-card {
      margin-bottom: 0;
      min-height: 44px;
      padding: 12px 16px;
      display: flex;
      flex-direction: row;
      gap: 12px;
      align-items: center;
    }
    .editorial-passage {
      border-top: none;
      padding-top: 20px;
      margin-top: 20px;
      position: relative;
    }
    .editorial-passage::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--border-strong), transparent);
    }
    .editorial-passage-bottom {
      border-top: none;
      padding-top: 20px;
      margin-top: 20px;
      margin-bottom: 16px;
      position: relative;
    }
    .editorial-passage-bottom::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--border-strong), transparent);
    }
    .segmented-track {
      display: inline-flex;
      gap: 4px;
      padding: 4px;
      border-radius: 999px;
      background: var(--surface-inset);
      border: 1px solid var(--border-subtle);
      width: fit-content;
    }
    .segmented-track .pill-cat {
      background: transparent;
      border-color: transparent;
      min-height: 44px;
      padding: 8px 16px;
      box-shadow: none;
    }
    .segmented-track .pill-cat.active {
      background: var(--btn-primary-bg);
      border-color: var(--btn-primary-border);
      box-shadow: var(--shadow-card);
    }
    .icon-inline {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--gold);
      flex-shrink: 0;
    }

    /* Typography */
    .sacred-title {
      font-family: var(--font-display);
      font-size: calc(21px * min(var(--text-scale, 1), 1.2));
      font-weight: 700;
      letter-spacing: 2px;
      color: var(--ink-primary);
      text-align: center;
      margin-bottom: 4px;
    }
    .sacred-motto {
      font-family: var(--font-serif);
      font-style: italic;
      font-size: calc(14px * var(--text-scale, 1));
      color: var(--ink-secondary);
      text-align: center;
      margin-bottom: 16px;
    }
    .rubric {
      font-size: calc(12px * min(var(--text-scale, 1), 1.18));
      font-weight: 600;
      color: var(--ink-secondary);
      margin-bottom: 4px;
    }
    .body-text {
      font-size: calc(16px * var(--text-scale, 1));
      color: var(--ink-primary);
      line-height: 1.55;
    }
    .confession-text {
      font-size: calc(16px * var(--text-scale, 1));
      color: var(--ink-primary);
      line-height: 1.55;
    }
    .prayer-text {
      font-family: var(--font-serif);
      font-size: calc(15.5px * var(--text-scale, 1));
      font-style: italic;
      color: var(--ink-primary);
      line-height: 1.65;
      white-space: pre-line;
    }

    /* Search Bar */
    .search-bar-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      margin-bottom: 16px;
      width: 100%;
    }
    .search-input {
      width: 100%;
      min-height: 44px;
      background: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      padding: 12px 40px 12px 36px;
      font-size: max(16px, calc(16px * var(--text-scale, 1)));
      color: var(--ink-primary);
      transition: border-color 0.2s ease, background-color 0.2s ease;
      font-family: inherit;
    }
    .search-input::placeholder {
      color: var(--ink-muted);
    }
    .search-input:focus {
      border-color: var(--gold);
      background: var(--bg-surface-elevated);
    }
    .search-icon {
      position: absolute;
      left: 12px;
      color: var(--ink-muted);
      pointer-events: none;
      display: inline-flex;
      align-items: center;
    }
    .search-clear {
      position: absolute;
      right: 4px;
      background: var(--bg-search-clear);
      border: none;
      border-radius: 50%;
      min-width: 44px;
      min-height: 44px;
      font-size: 12px;
      color: var(--ink-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .cross-badge {
      width: 44px;
      height: 44px;
      border-radius: 22px;
      background: var(--gold-soft);
      border: 1px solid var(--gold-border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--gold);
      margin: 4px auto 12px;
    }

    /* Action Buttons */
    .btn-primary {
      width: 100%;
      background: var(--btn-primary-bg);
      color: var(--btn-primary-ink);
      border: 1px solid var(--btn-primary-border);
      border-radius: 14px;
      padding: 16px;
      font-size: 15px;
      font-weight: 600;
      font-family: inherit;
      letter-spacing: 0.2px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: transform var(--dur-press) var(--ease-ios-enter), background-color var(--dur-fast) ease;
      user-select: none;
    }
    .btn-primary:hover {
      background: var(--btn-primary-hover);
    }
    .btn-primary:active {
      transform: scale(0.97);
      background: var(--btn-primary-active);
    }
    .btn-secondary {
      background: var(--bg-surface-elevated);
      color: var(--ink-primary);
      border: 1px solid var(--border-strong);
      border-radius: 14px;
      padding: 16px;
      font-size: 14px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      width: 100%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: transform 0.12s ease, background-color 0.15s ease;
    }
    .btn-secondary:hover {
      background: var(--bg-control-active-hover);
    }
    .btn-secondary:active {
      transform: scale(0.975);
    }
    .btn-ghost-danger {
      background: transparent;
      color: var(--ink-muted);
      border: none;
      font-size: 12.5px;
      font-family: inherit;
      min-height: 44px;
      padding: 10px 14px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .btn-ghost-danger:hover {
      color: var(--danger);
    }
    .exam-cat-heading {
      font-size: calc(19px * var(--text-scale, 1));
      font-weight: 700;
      color: var(--ink-primary);
      letter-spacing: -0.3px;
      line-height: 1.3;
      text-wrap: balance;
    }
    .stage-index-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 10px 14px;
      min-height: 44px;
      color: var(--ink-primary);
      font-family: inherit;
      font-size: calc(13.5px * var(--text-scale, 1));
      font-weight: 600;
      cursor: pointer;
      margin-bottom: 12px;
      text-align: left;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .stage-index-trigger:hover {
      border-color: var(--border-strong);
      background: var(--bg-surface-elevated);
    }
    @media (min-width: 768px) {
      .stage-index-trigger {
        display: none;
      }
    }
    .btn-danger {
      background: var(--danger-soft);
      color: var(--danger);
      border: 1px solid var(--danger-border);
      border-radius: 14px;
      padding: 16px;
      font-size: 14px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      width: 100%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: transform 0.12s ease, background-color 0.15s ease;
    }
    .btn-danger:hover {
      background: rgba(239, 68, 68, 0.22);
    }
    .btn-danger:active {
      transform: scale(0.975);
    }
    .undo-toast {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 88px);
      left: 50%;
      transform: translate(-50%, 16px);
      opacity: 0;
      pointer-events: none;
      width: calc(100% - 32px);
      max-width: 440px;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--gold-border);
      border-radius: 14px;
      padding: 8px 12px 8px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      z-index: 90;
      box-shadow: var(--shadow-banner);
      transition: transform 180ms var(--ease-ios-enter), opacity 180ms var(--ease-ios-enter);
    }
    .pull-search-hint {
      position: fixed;
      top: calc(env(safe-area-inset-top, 0px) + 58px);
      left: 50%;
      transform: translate(-50%, -8px);
      font-size: 12px;
      font-weight: 600;
      color: var(--ink-primary);
      background: var(--bg-surface-elevated);
      border: 1px solid var(--gold-border);
      border-radius: 999px;
      padding: 6px 14px;
      pointer-events: none;
      opacity: 0;
      z-index: 40;
      white-space: nowrap;
      box-shadow: var(--shadow-card);
      transition: opacity 180ms ease, transform 180ms ease;
    }
    .pull-search-hint.is-pulling {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    .undo-toast.active {
      transform: translate(-50%, 0);
      opacity: 1;
      pointer-events: auto;
      transition: transform var(--dur-base) var(--ease-ios-enter), opacity var(--dur-base) var(--ease-ios-enter);
    }
    .undo-toast-btn {
      background: var(--gold);
      color: var(--ink-on-light);
      border: none;
      border-radius: 10px;
      padding: 8px 14px;
      min-height: 44px;
      font-size: 13px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      white-space: nowrap;
    }
    .storage-warning-banner {
      background: var(--danger-soft);
      border: 1px solid var(--danger-border);
      color: var(--ink-primary);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 12.5px;
      margin-bottom: 12px;
      line-height: 1.45;
    }

    /* Horizontal Category Segmented Scroller */
    .category-scroll {
      display: none;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 12px;
      margin: 0 -16px 16px -16px;
      padding-left: 16px;
      padding-right: 16px;
      scrollbar-width: none;
    }
    .category-scroll::-webkit-scrollbar {
      display: none;
    }
    .pill-cat {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      color: var(--ink-secondary);
      border-radius: 999px;
      min-height: 44px;
      min-width: 44px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 500;
      font-family: inherit;
      white-space: nowrap;
      cursor: pointer;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background-color 0.2s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      user-select: none;
    }
    .pill-cat:active {
      transform: scale(0.96);
    }
    .pill-cat.active {
      background: var(--btn-primary-bg);
      color: var(--ink-on-light);
      font-weight: 600;
      border-color: var(--btn-primary-border);
    }
    .cat-count-dot {
      font-size: 12px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--gold-soft);
      color: var(--gold);
    }
    .pill-cat.active .cat-count-dot {
      background: var(--bg-pill-dot-active);
      color: var(--ink-on-light);
    }

    /* Category Progress Stepper */
    .category-progress-container {
      width: 100%;
      margin-bottom: 12px;
    }
    .category-progress-track {
      width: 100%;
      height: 3px;
      background: var(--bg-track);
      border-radius: 2px;
      overflow: hidden;
    }
    .category-progress-bar {
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, var(--gold), var(--gold-amber));
      border-radius: 2px;
      transform-origin: left center;
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .category-progress-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 4px;
    }
    .category-progress-text {
      font-size: 12px;
      font-weight: 600;
      color: var(--ink-secondary);
    }

    /* Question Item Row with Checkbox */
    .question-row,
    .question-row-btn {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      cursor: pointer;
      user-select: none;
      background: transparent;
      border: none;
      width: 100%;
      text-align: left;
      font-family: inherit;
      color: inherit;
      padding: 0;
    }
    .checkbox {
      width: 22px;
      height: 22px;
      border-radius: 7px;
      border: 1.8px solid var(--ink-muted);
      background: var(--bg-control-subtle);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 2px;
      transition: background-color 0.15s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.15s cubic-bezier(0.16, 1, 0.3, 1), color 0.15s cubic-bezier(0.16, 1, 0.3, 1), transform 0.15s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .checkbox.checked {
      background: var(--btn-primary-bg);
      border-color: var(--btn-primary-border);
      color: var(--ink-on-light);
    }

    /* Note Context Field */
    .note-box {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--border-note);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .note-box.anim-note-reveal {
      animation: noteReveal var(--dur-base) var(--ease-ios-enter) both;
    }
    .note-input {
      width: 100%;
      min-height: 44px;
      background: var(--bg-input-dim);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      padding: 8px 12px;
      color: var(--ink-primary);
      font-size: max(16px, calc(14px * var(--text-scale, 1)));
      font-family: inherit;
    }
    .note-input::placeholder {
      color: var(--ink-muted);
    }
    .note-input:focus {
      border-color: var(--gold);
    }
    .quick-freq-row {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
    }
    .quick-freq-pill {
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-strong);
      color: var(--ink-secondary);
      font-size: calc(12px * var(--text-scale, 1));
      font-family: inherit;
      min-width: 44px;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: 8px;
      cursor: pointer;
    }
    .quick-freq-pill.active,
    .quick-freq-pill:active {
      background: var(--btn-primary-bg);
      color: var(--ink-on-light);
      border-color: var(--btn-primary-border);
      font-weight: 600;
    }
    .category-step-nav {
      display: flex;
      gap: 12px;
      margin-top: 16px;
    }

    /* Floating Bottom Action Bar */
    .floating-bar {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 480px;
      padding: 0 16px;
      z-index: 45;
      pointer-events: none;
    }
    .floating-bar button {
      pointer-events: auto;
    }

    /* Confessional Veiled Dim */
    .dimmed {
      opacity: 0.5 !important;
      transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .dimmed .confession-text {
      text-decoration: line-through;
    }

    /* Floating Bottom Sheet Modal */
    .sheet-overlay {
      position: fixed;
      inset: 0;
      padding: 0 12px calc(env(safe-area-inset-bottom, 0px) + 12px);
      background: var(--bg-overlay);
      z-index: 100;
      display: none;
      align-items: flex-end;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s ease-out;
    }
    .sheet-overlay.active {
      opacity: 1;
      pointer-events: auto;
      transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .sheet-card {
      width: 100%;
      max-width: 456px;
      max-height: 90dvh;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      background: var(--bg-surface);
      color: var(--ink-primary);
      border-top: 1px solid var(--edge-highlight);
      border-radius: 24px;
      padding: 14px 20px 20px;
      transform: translateY(100%);
      transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: var(--shadow-sheet);
      touch-action: pan-y;
    }
    .sheet-overlay.active .sheet-card {
      transform: translateY(0);
    }
    .sheet-card.is-dragging {
      transition: none;
      will-change: transform;
      user-select: none;
    }
    .sheet-grabber {
      width: 38px;
      height: 5px;
      border-radius: 3px;
      background: var(--bg-grabber);
      margin: 0 auto 10px;
    }
    .sheet-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 36px;
      margin-bottom: 6px;
    }
    #morph-sheet-inner {
      position: relative;
    }
    .copy-toast {
      position: fixed;
      left: 50%;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 148px);
      transform: translate(-50%, 10px);
      background: var(--brand-wine);
      color: var(--ink-on-light);
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      z-index: 210;
      opacity: 0;
      pointer-events: none;
      box-shadow: var(--shadow-dock);
      transition: opacity 180ms ease, transform 220ms var(--ease-ios-enter);
      white-space: nowrap;
    }
    .copy-toast.is-visible {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    /* Smart PWA Install Banner */
    .install-banner {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
      left: 50%;
      transform: translateX(-50%);
      width: calc(100% - 32px);
      max-width: 440px;
      background: var(--bg-surface);
      border: 1px solid var(--gold-border);
      box-shadow: var(--shadow-banner);
      border-radius: 16px;
      padding: 12px 16px;
      z-index: 85;
      animation: bannerSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes bannerSlideUp {
      from { transform: translate(-50%, 40px); opacity: 0; }
      to { transform: translate(-50%, 0); opacity: 1; }
    }
    .install-banner-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .install-banner-left {
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
      min-width: 0;
    }
    .install-banner-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--gold-soft);
      border: 1px solid var(--gold-border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--gold);
      font-size: 17px;
      flex-shrink: 0;
    }
    .install-banner-title {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--ink-primary);
    }
    .install-banner-sub {
      font-size: 12px;
      color: var(--ink-secondary);
    }
    .install-banner-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .btn-install-cta {
      background: var(--gold);
      color: var(--ink-on-light);
      border: none;
      border-radius: 999px;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      white-space: nowrap;
      min-height: 44px;
    }
    .btn-install-dismiss {
      background: transparent;
      border: none;
      color: var(--ink-secondary);
      font-size: 15px;
      min-width: 44px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 10px;
      cursor: pointer;
    }

    /* Continuous full-screen Absolution scene (single cross, zero blur, compositor-only) */
    .absolution-bloom {
      position: fixed;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      background: radial-gradient(circle at 50% 28%, var(--bloom-core) 0%, var(--bloom-mid) 44%, transparent 76%);
      opacity: 0;
      transform: scale(0.55);
      animation: bloomWave 1450ms var(--ease-ios-enter) 0ms forwards;
    }
    .peace-scene {
      position: relative;
      z-index: 2;
      width: 100%;
    }
    .peace-cross-stage {
      position: relative;
      width: 180px;
      height: 100px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 8px;
      transform: translateY(112px) scale(1.38);
      animation: crossSettle 1220ms var(--ease-ios-enter) 0ms forwards;
    }
    .peace-halo {
      position: absolute;
      inset: -42px;
      border-radius: 9999px;
      background: radial-gradient(circle, var(--halo-core) 0%, var(--halo-abs-mid) 48%, transparent 72%);
      pointer-events: none;
      opacity: 0;
      transform: scale(0.6);
      animation: haloSettle 1200ms var(--ease-ios-enter) 40ms forwards;
    }
    .peace-cross-badge {
      position: relative;
      z-index: 2;
      width: 62px;
      height: 62px;
      border-radius: 9999px;
      background: var(--gold-soft);
      border: 1px solid var(--gold-border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--gold);
      opacity: 0;
      animation: peaceBadgeFade 360ms var(--ease-ios-enter) 40ms forwards;
    }
    .peace-cross-v {
      stroke-dasharray: 20;
      stroke-dashoffset: 20;
      animation: drawCrossV 320ms var(--ease-ios-enter) 80ms forwards;
    }
    .peace-cross-h {
      stroke-dasharray: 12;
      stroke-dashoffset: 12;
      animation: drawCrossH 320ms var(--ease-ios-enter) 300ms forwards;
    }
    .peace-scene-item {
      opacity: 0;
      transform: translateY(12px);
    }
    .peace-p-title  { animation: peaceRevealItem 420ms var(--ease-ios-enter) 760ms forwards; }
    .peace-p-verse  { animation: peaceRevealItem 420ms var(--ease-ios-enter) 920ms forwards; }
    .peace-p-prayer { animation: peaceRevealItem 440ms var(--ease-ios-enter) 1080ms forwards; }
    .peace-p-footer { animation: peaceRevealItem 440ms var(--ease-ios-enter) 1240ms forwards; }
    @keyframes bloomWave {
      0%   { opacity: 0; transform: scale(0.55); }
      38%  { opacity: 1; transform: scale(1.35); }
      100% { opacity: 0.42; transform: scale(1.0); }
    }
    @keyframes haloSettle {
      0%   { opacity: 0; transform: scale(0.6); }
      50%  { opacity: 1; transform: scale(1.18); }
      100% { opacity: 1; transform: scale(1.0); }
    }
    @keyframes peaceBadgeFade {
      from { opacity: 0; transform: scale(0.92); }
      to   { opacity: 1; transform: scale(1); }
    }
    @keyframes drawCrossV {
      from { stroke-dashoffset: 20; }
      to   { stroke-dashoffset: 0; }
    }
    @keyframes drawCrossH {
      from { stroke-dashoffset: 12; }
      to   { stroke-dashoffset: 0; }
    }
    @keyframes crossSettle {
      0%   { transform: translateY(112px) scale(1.38); }
      46%  { transform: translateY(112px) scale(1.38); }
      100% { transform: translateY(0) scale(1); }
    }
    @keyframes peaceRevealItem {
      from { opacity: 0; transform: translateY(12px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes peaceFadeOnly {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      .absolution-bloom {
        animation: peaceFadeOnly 150ms ease 0ms forwards !important;
        transform: scale(1) !important;
      }
      .peace-cross-stage {
        animation: none !important;
        transform: translateY(0) scale(1) !important;
      }
      .peace-halo,
      .peace-cross-badge,
      .peace-scene-item {
        animation: peaceFadeOnly 150ms ease 0ms forwards !important;
        transform: none !important;
      }
      .peace-cross-v,
      .peace-cross-h {
        animation: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
    .peace-settled .absolution-bloom {
      animation: none !important;
      opacity: 0.42 !important;
      transform: scale(1) !important;
    }
    .peace-settled .peace-cross-stage,
    .peace-settled .peace-halo,
    .peace-settled .peace-cross-badge,
    .peace-settled .peace-scene-item,
    .peace-settled .peace-cross-v,
    .peace-settled .peace-cross-h {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
      stroke-dashoffset: 0 !important;
    }

    /* Home Hallmark + Impeccable (scoped, zero backdrop-filter blur) */
    .home-shell {
      width: 100%;
      max-width: 460px;
      min-height: 100dvh;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: calc(env(safe-area-inset-top, 0px) + 28px) 20px calc(env(safe-area-inset-bottom, 0px) + 16px);
      position: relative;
      z-index: 2;
    }
    .home-hero {
      text-align: center;
      margin-bottom: 24px;
    }
    .mark-medallion {
      width: 56px;
      height: 56px;
      margin: 0 auto 16px;
      border-radius: 999px;
      background-color: var(--brand-wine);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--gold-border);
    }
    body.modo-cirio .mark-medallion {
      background-color: var(--bg-surface);
    }
    .mark-host {
      fill: var(--ink-on-light);
    }
    body.modo-cirio .mark-host {
      fill: var(--ink-primary);
    }
    .mark-chalice {
      fill: var(--brand-gold);
    }
    body.modo-cirio .mark-chalice {
      fill: var(--gold);
    }
    .home-title {
      font-family: var(--font-display);
      font-size: clamp(1.7rem, 6vw, 2.05rem);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.15;
      color: var(--ink-primary);
      overflow-wrap: break-word;
      min-width: 0;
      text-wrap: balance;
      margin-bottom: 8px;
    }
    .home-motto {
      font-family: var(--font-serif);
      font-style: italic;
      font-size: calc(15px * var(--text-scale, 1));
      line-height: 1.5;
      color: var(--ink-secondary);
      text-wrap: balance;
    }
    .home-date-row {
      width: 100%;
      background-color: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 12px 16px;
      min-height: 58px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      text-align: left;
      margin-bottom: 12px;
      cursor: pointer;
      font-family: inherit;
      color: inherit;
      transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.1s ease;
    }
    .home-date-row:hover {
      background-color: var(--bg-surface-elevated);
      border-color: var(--border-strong);
    }
    .home-date-row:active {
      transform: scale(0.985);
    }
    .home-row-label {
      display: block;
      font-size: calc(13px * min(var(--text-scale, 1), 1.18));
      color: var(--ink-muted);
      margin-bottom: 2px;
    }
    .home-row-value {
      display: block;
      font-size: calc(16px * var(--text-scale, 1));
      font-weight: 600;
      color: var(--ink-primary);
      font-variant-numeric: tabular-nums;
    }
    .home-row-sub {
      display: block;
      font-size: calc(12.5px * var(--text-scale, 1));
      color: var(--ink-secondary);
      margin-top: 4px;
    }
    .home-row-chevron {
      color: var(--ink-muted);
      flex-shrink: 0;
    }
    .home-shortcut-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 26px;
    }
    .home-shortcut-btn {
      background-color: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 12px 16px;
      min-height: 52px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: calc(14px * min(var(--text-scale, 1), 1.2));
      font-weight: 600;
      color: var(--ink-primary);
      text-align: left;
      font-family: inherit;
      cursor: pointer;
      transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.1s ease;
    }
    .home-shortcut-btn:hover {
      background-color: var(--bg-surface-elevated);
      border-color: var(--border-strong);
    }
    .home-shortcut-btn:active {
      transform: scale(0.98);
    }
    .home-shortcut-btn .icon-inline {
      color: var(--gold);
    }
    .home-prayer-block {
      border-top: 1px solid var(--border-subtle);
      padding-top: 20px;
      margin-bottom: 22px;
    }
    .home-prayer-heading {
      font-size: calc(13px * min(var(--text-scale, 1), 1.18));
      font-weight: 600;
      color: var(--gold);
      margin-bottom: 8px;
    }
    .home-prayer-body {
      font-family: var(--font-serif);
      font-style: italic;
      font-size: calc(16px * var(--text-scale, 1));
      line-height: 1.65;
      color: var(--ink-primary);
      max-width: 65ch;
    }
    .home-share-callout {
      width: 100%;
      background-color: var(--gold-soft);
      border: 1px solid var(--gold-border);
      border-radius: 14px;
      padding: 12px 16px;
      min-height: 58px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      text-align: left;
      margin-bottom: 18px;
      font-family: inherit;
      color: inherit;
      cursor: pointer;
      transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.1s ease;
    }
    .home-share-callout:hover {
      border-color: var(--gold);
    }
    .home-share-callout:active {
      transform: scale(0.985);
    }
    .home-share-lead {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .home-share-icon {
      color: var(--gold);
      flex-shrink: 0;
    }
    .home-share-title {
      display: block;
      font-size: calc(14px * min(var(--text-scale, 1), 1.15));
      font-weight: 600;
      color: var(--ink-primary);
    }
    .home-share-sub {
      display: block;
      font-size: calc(12px * min(var(--text-scale, 1), 1.15));
      color: var(--ink-secondary);
    }
    .home-footer-links {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 4px 16px;
      margin-bottom: 4px;
    }
    .home-footer-link {
      background: transparent;
      border: none;
      font-size: 13px;
      color: var(--ink-muted);
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-color: var(--border-strong);
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      padding: 0 4px;
      font-family: inherit;
      cursor: pointer;
      transition: color 0.2s ease;
    }
    .home-footer-link:hover {
      color: var(--ink-primary);
    }
    .home-footer-note {
      display: flex;
      align-items: flex-start;
      justify-content: center;
      gap: 6px;
      font-size: calc(12px * min(var(--text-scale, 1), 1.15));
      color: var(--ink-muted);
      line-height: 1.5;
      text-align: center;
      margin-bottom: 8px;
    }
    .home-footer-credit {
      text-align: center;
      font-size: 12px;
      color: var(--ink-muted);
      line-height: 1.5;
      margin-bottom: 18px;
    }
    .home-thumb-zone {
      position: sticky;
      bottom: 0;
      padding-top: 14px;
      padding-bottom: 4px;
      background-image: linear-gradient(to top, var(--bg-canvas) 78%, transparent);
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 10;
    }
    body.has-install-banner .home-thumb-zone {
      position: static;
      background-image: none;
    }
    .home-draft-btn {
      width: 100%;
      background-color: var(--bg-surface);
      border: 1px solid var(--gold-border);
      border-radius: 999px;
      padding: 0 16px;
      min-height: 46px;
      white-space: nowrap;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink-primary);
      font-family: inherit;
      cursor: pointer;
      transition: background-color 0.2s ease, transform 0.1s ease;
    }
    .home-draft-btn:hover {
      background-color: var(--bg-surface-elevated);
    }
    .home-draft-btn:active {
      transform: scale(0.985);
    }
    .home-draft-count {
      font-size: 12px;
      font-weight: 700;
      color: var(--gold);
      background-color: var(--gold-soft);
      padding: 4px 12px;
      border-radius: 999px;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .home-primary-cta {
      width: 100%;
      background-color: var(--brand-wine);
      color: var(--ink-on-light);
      border: none;
      border-radius: 999px;
      padding: 0 24px;
      min-height: 52px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 15px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      box-shadow: var(--shadow-action);
      transition: background-color 0.2s ease, transform 0.1s ease;
    }
    .home-primary-cta:hover {
      background-color: var(--brand-wine-hover);
    }
    .home-primary-cta:active {
      transform: scale(0.98);
    }
    /* Solid surface dock: keeps 60fps even on Low Power Mode (zero backdrop-filter blur) */
    .utility-dock {
      position: relative;
      background-color: var(--bg-surface);
      border: none;
      border-radius: 999px;
      padding: 4px;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 4px;
      box-shadow: var(--shadow-dock);
      max-width: 340px;
      width: 100%;
      margin: 0 auto;
      touch-action: pan-y;
      user-select: none;
    }
    .dock-indicator {
      position: absolute;
      top: 4px;
      bottom: 4px;
      left: 4px;
      width: calc((100% - 16px) / 3);
      border-radius: 999px;
      background-color: var(--surface-inset);
      opacity: 0;
      pointer-events: none;
      transition: transform 280ms var(--ease-ios-enter), opacity 160ms ease;
    }
    .dock-indicator.is-visible {
      opacity: 1;
    }
    .dock-btn {
      position: relative;
      z-index: 1;
      background: transparent;
      border: none;
      border-radius: 999px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 500;
      font-family: inherit;
      color: var(--ink-secondary);
      cursor: pointer;
      transition: background-color 0.2s ease, color 0.2s ease, transform 0.1s ease;
    }
    .dock-btn:hover {
      background-color: var(--surface-inset);
      color: var(--ink-primary);
    }
    .dock-btn:active,
    .dock-btn.is-pressing {
      transform: scale(0.96);
    }
    .dock-btn[aria-pressed="true"] {
      background-color: var(--gold-soft);
      color: var(--gold);
      font-weight: 600;
    }
    .dock-btn.nav-btn-active {
      background-color: var(--gold-soft);
      color: var(--gold);
      font-weight: 600;
    }

    @keyframes confFadeIn {
      from { opacity: 0.25; }
      to   { opacity: 1; }
    }
    .conf-crossfade {
      animation: confFadeIn 150ms ease both;
    }
    .confession-guide-collapsible {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 12px 16px;
      margin-bottom: 16px;
    }
    .confession-guide-collapsible summary {
      font-size: calc(13.5px * var(--text-scale, 1));
      font-weight: 600;
      color: var(--gold);
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 28px;
    }
    .confession-guide-collapsible summary::-webkit-details-marker {
      display: none;
    }
    .confession-guide-collapsible summary::after {
      content: '▾';
      font-size: 13px;
      color: var(--ink-muted);
      transition: transform 150ms ease;
    }
    .confession-guide-collapsible[open] summary::after {
      transform: rotate(180deg);
    }

    /* Sacred Privacy Shield Overlay (solid opaque background: 0 blur cost + total privacy) */
    .privacy-shield {
      position: fixed;
      inset: 0;
      background: var(--bg-canvas);
      z-index: 250;
      display: none;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--dur-fast) var(--ease-ios-exit);
    }
    .privacy-shield.active {
      opacity: 1;
      pointer-events: auto;
      transition: opacity var(--dur-base) var(--ease-ios-enter);
    }
    .privacy-shield-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 24px;
      max-width: 320px;
      transform: scale(0.96);
      transition: transform var(--dur-fast) var(--ease-ios-exit);
    }
    .privacy-shield.active .privacy-shield-content {
      transform: scale(1);
      transition: transform var(--dur-base) var(--ease-ios-enter);
    }
    .privacy-cross {
      width: 58px;
      height: 58px;
      border-radius: 29px;
      background: var(--gold-soft);
      border: 1px solid var(--gold-border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--gold);
      font-size: 26px;
      margin-bottom: 16px;
    }

    /* Discreet Paper Guide / Print Stylesheet */
    @media print {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        transform: none !important;
        opacity: 1 !important;
      }
      body {
        background: var(--print-paper) !important;
        color: var(--print-ink) !important;
        font-family: var(--font-serif) !important;
        padding: 0 !important;
      }
      .sanctuary-halo,
      .apple-nav,
      .floating-bar,
      #install-banner,
      #undo-toast,
      #sheet-modal,
      #privacy-shield,
      .btn-primary,
      .btn-secondary,
      .quick-freq-row,
      .category-scroll,
      .exam-sidebar-categories,
      .search-bar-wrapper,
      .category-progress-container,
      .no-print {
        display: none !important;
      }
      .app-viewport {
        max-width: 100% !important;
        background: var(--print-paper) !important;
        box-shadow: none !important;
        border: none !important;
      }
      .card {
        background: var(--print-paper) !important;
        border: 1px solid var(--print-border) !important;
        color: var(--print-ink) !important;
        box-shadow: none !important;
        page-break-inside: avoid;
        margin-bottom: 12px !important;
      }
      .body-text, .nav-title, h1, h2, div, span {
        color: var(--print-ink) !important;
      }
      .rubric {
        color: var(--print-muted) !important;
      }
      .print-only {
        display: block !important;
      }
      .absolution-bloom,
      .peace-halo {
        display: none !important;
      }
      .peace-cross-stage,
      .peace-cross-badge,
      .peace-scene-item,
      .peace-cross-v,
      .peace-cross-h {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
    @media screen {
      .print-only {
        display: none !important;
      }
    }
    @media (max-width: 420px) {
      .apple-nav .nav-btn-label {
        display: none;
      }
    }
    @media (max-width: 400px) {
      .apple-nav {
        padding-left: 12px;
        padding-right: 12px;
        gap: 4px;
      }
      .nav-title {
        font-size: 12.5px;
        letter-spacing: 0.9px;
      }
      .nav-btn {
        min-width: 44px;
        min-height: 44px;
        padding: 8px 6px;
      }
    }
  </style>
</head>
<body>

  <div class="sanctuary-halo"></div>

  <div class="app-viewport" id="app">
    <!-- Screen View Injected Dynamically -->
  </div>
  <div id="sr-status" class="sr-only" aria-live="polite" aria-atomic="true"></div>

  <!-- Sacred Privacy Shield Overlay -->
  <div id="privacy-shield" class="privacy-shield" role="dialog" aria-modal="true" aria-label="Tela em recolhimento" onclick="togglePrivacyShield(false)">
    <div id="privacy-shield-content" class="privacy-shield-content" onclick="event.stopPropagation()"></div>
  </div>

  <!-- Smart PWA Install Banner -->
  <div id="install-banner" class="install-banner" style="display: none;">
    <div class="install-banner-inner">
      <div class="install-banner-left">
        <div class="install-banner-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M7 8h10"/></svg></div>
        <div>
          <div class="install-banner-title">Instalar Aplicativo</div>
          <div class="install-banner-sub">100% offline e tela cheia</div>
        </div>
      </div>
      <div class="install-banner-actions">
        <button type="button" class="btn-install-cta" onclick="openInstallGuide()">Como Instalar</button>
        <button type="button" class="btn-install-dismiss" onclick="dismissInstallBanner()" aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
    </div>
  </div>

  <!-- Undo Toast -->
  <div id="undo-toast" class="undo-toast" style="display: none;" role="status" aria-live="polite">
    <span style="font-size: 13px; color: var(--ink-primary);">Falta pessoal removida.</span>
    <button type="button" class="undo-toast-btn" onclick="undoRemoveCustomSin()">Desfazer</button>
  </div>

  <!-- Copy Toast (Telegram pattern) -->
  <div id="copy-toast" class="copy-toast" role="status" aria-live="polite"></div>

  <!-- Sheet Modal -->
  <div class="sheet-overlay" id="sheet-modal" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onclick="closeSheet(event)">
    <div class="sheet-card" ontouchstart="handleSheetTouchStart(event)" ontouchmove="handleSheetTouchMove(event)" ontouchend="handleSheetTouchEnd(event)" ontouchcancel="handleSheetTouchCancel()" onclick="event.stopPropagation()">
      <div class="sheet-grabber"></div>
      <div class="sheet-topbar">
        <button type="button" id="sheet-back" class="nav-btn" style="display: none; min-height: 36px; padding: 4px 8px;" onclick="handleSheetBack()">‹ Voltar</button>
        <span style="flex: 1;"></span>
        <button type="button" id="sheet-close" class="nav-btn" style="min-height: 36px; min-width: 36px; justify-content: center;" aria-label="Fechar janela" onclick="closeSheet()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <div id="morph-sheet-inner">
        <div id="sheet-content"></div>
      </div>
    </div>
  </div>

  <script>
    // Register Service Worker for 100% Offline Capability
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch((err) => {
          console.log('SW registration error:', err);
        });
      });
    }

    const CATALOG = ${JSON.stringify(catalog)};

    // Monochromatic SVG Icon System (Breviary Craft)
    const ICONS = {
      cross: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M7 8h10"/></svg>',
      shield: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      candle: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1.5 2 2 3.5 0 5-2-1.5-1.5-3 0-5z"/><rect x="9" y="10" width="6" height="11" rx="1"/><path d="M7 21h10"/></svg>',
      search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      scroll: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/></svg>',
      book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
      phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
      print: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
      lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
      trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
      share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
      plusSquare: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
      check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
      moreVert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>',
      download: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
      close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
    };

    function escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    const APP_SHARE_URL = 'https://daniloofrs.github.io/exame-consciencia/';
    // Cole aqui a URL do Cloudflare Worker (ex.: 'https://exame-consciencia-contador.seu-subdominio.workers.dev')
    const USAGE_COUNTER_URL = 'https://aged-art-d2bc.danilofernandes10a.workers.dev';

    function reportUniqueAppUse() {
      if (!USAGE_COUNTER_URL || !navigator.onLine) return;
      if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;
      try {
        if (localStorage.getItem('usage_counted_v1') === 'true') return;
      } catch (e) {
        return;
      }
      const endpoint = USAGE_COUNTER_URL.replace(/\\/+$/, '') + '/hit';
      fetch(endpoint, { method: 'POST', mode: 'cors', keepalive: true })
        .then(function (res) {
          if (res && res.ok) {
            try { localStorage.setItem('usage_counted_v1', 'true'); } catch (e) {}
          }
        })
        .catch(function () {});
    }

    function safeStorageGet(key) {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    }

    function safeStorageSet(key, value) {
      try {
        localStorage.setItem(key, value);
        storageWarning = false;
        return true;
      } catch (e) {
        storageWarning = true;
        return false;
      }
    }

    function safeStorageRemove(key) {
      try {
        localStorage.removeItem(key);
        return true;
      } catch (e) {
        return false;
      }
    }

    function isPlainObject(val) {
      return val !== null && typeof val === 'object' && !Array.isArray(val);
    }

    function parseDraftJson(raw) {
      const empty = { selected: [], notes: {}, custom: [], confessed: [] };
      if (!raw || typeof raw !== 'string') return empty;
      try {
        const parsed = JSON.parse(raw);
        if (!isPlainObject(parsed)) return empty;
        const selected = Array.isArray(parsed.selected)
          ? parsed.selected.filter(id => typeof id === 'string')
          : [];
        const notes = {};
        if (isPlainObject(parsed.notes)) {
          Object.keys(parsed.notes).forEach(k => {
            if (typeof parsed.notes[k] === 'string') notes[k] = parsed.notes[k];
          });
        }
        const custom = Array.isArray(parsed.custom)
          ? parsed.custom.filter(item => isPlainObject(item) && typeof item.id === 'string' && typeof item.text === 'string')
          : [];
        const confessed = Array.isArray(parsed.confessed)
          ? parsed.confessed.filter(id => typeof id === 'string')
          : [];
        return { selected, notes, custom, confessed };
      } catch (e) {
        return empty;
      }
    }

    function readFreshDraft() {
      return parseDraftJson(safeStorageGet('confession_draft'));
    }

    function readPostConfessionReminder() {
      const raw = safeStorageGet('post_confession_reminder');
      if (!raw || typeof raw !== 'string') return null;
      try {
        const parsed = JSON.parse(raw);
        if (!isPlainObject(parsed)) return null;
        const penance = typeof parsed.penance === 'string' ? parsed.penance.trim() : '';
        const resolution = typeof parsed.resolution === 'string' ? parsed.resolution.trim() : '';
        if (!penance && !resolution) return null;
        return {
          penance,
          resolution,
          createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : ''
        };
      } catch (e) {
        return null;
      }
    }

    let homeReminderExpanded = false;

    function syncPostConfessionChips(val) {
      const trimmed = String(val || '').trim();
      document.querySelectorAll('.purpose-quick-chip').forEach(btn => {
        const active = Boolean(trimmed) && btn.getAttribute('data-purpose') === trimmed;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function persistPostConfessionFields(opts) {
      const options = opts || {};
      const penEl = document.getElementById('post-penance-input');
      const resEl = document.getElementById('post-resolution-input');
      const rawPenance = options.penance !== undefined ? options.penance : (penEl ? penEl.value : '');
      const rawResolution = options.resolution !== undefined ? options.resolution : (resEl ? resEl.value : '');
      const cleanPenance = String(rawPenance || '').trim();
      const cleanResolution = String(rawResolution || '').trim();
      const completeBtn = document.getElementById('post-complete-btn');
      if (!cleanPenance && !cleanResolution) {
        safeStorageRemove('post_confession_reminder');
        if (completeBtn) completeBtn.style.display = 'none';
        return false;
      }
      const existing = readPostConfessionReminder();
      const payload = {
        penance: cleanPenance,
        resolution: cleanResolution,
        createdAt: (existing && existing.createdAt) ? existing.createdAt : new Date().toISOString()
      };
      safeStorageSet('post_confession_reminder', JSON.stringify(payload));
      if (completeBtn) completeBtn.style.display = '';
      return true;
    }

    function onPostConfessionInput() {
      const resEl = document.getElementById('post-resolution-input');
      syncPostConfessionChips(resEl ? resEl.value : '');
      persistPostConfessionFields();
    }

    function savePostConfessionReminder(penance, resolution) {
      const saved = persistPostConfessionFields({ penance, resolution });
      triggerHaptic('light');
      showCopyToast(saved ? 'Lembrete salvo' : 'Lembrete limpo');
    }

    function pickPostConfessionPurpose(text) {
      const resInput = document.getElementById('post-resolution-input');
      const currentVal = resInput ? resInput.value.trim() : '';
      const nextVal = currentVal === text ? '' : text;
      if (resInput) {
        resInput.value = nextVal;
      }
      syncPostConfessionChips(nextVal);
      persistPostConfessionFields();
    }

    function toggleHomeReminder() {
      homeReminderExpanded = !homeReminderExpanded;
      triggerHaptic('light');
      render();
      focusAfterRender('home-reminder-toggle');
      announce(homeReminderExpanded ? 'Lembrete pós-confissão exibido.' : 'Lembrete pós-confissão recolhido.');
    }

    function completePostConfessionReminder() {
      triggerHaptic('success');
      homeReminderExpanded = false;
      safeStorageRemove('post_confession_reminder');
      render();
      showCopyToast('Penitência cumprida');
      announce('Penitência cumprida. Lembrete apagado.');
    }

    let privacyShieldMode = safeStorageGet('privacy_shield_mode') === 'psalm22' ? 'psalm22' : 'cross';

    function setPrivacyShieldMode(mode) {
      privacyShieldMode = mode === 'psalm22' ? 'psalm22' : 'cross';
      safeStorageSet('privacy_shield_mode', privacyShieldMode);
      triggerHaptic('light');
      syncPrivacyShieldView();
      if (activeSheetType === 'exam-options') {
        const badge = document.getElementById('opt-shield-mode-badge');
        if (badge) {
          badge.textContent = privacyShieldMode === 'psalm22' ? 'Salmo 22' : 'Cruz';
        } else {
          renderSheetContent('exam-options');
        }
        focusAfterRender('opt-shield-mode');
      }
      announce(privacyShieldMode === 'psalm22' ? 'Escudo configurado para Salmo 22.' : 'Escudo configurado para Cruz.');
    }

    function syncPrivacyShieldView() {
      const container = document.getElementById('privacy-shield-content');
      if (!container) return;
      if (privacyShieldMode === 'psalm22') {
        container.innerHTML = \`
          <div class="rubric" style="color: var(--gold); margin-bottom: 6px;">Salmo 22 (23)</div>
          <h2 class="sacred-title" style="font-size: 20px; margin-bottom: 12px;">O Senhor é meu pastor</h2>
          <p class="prayer-text" style="font-size: 15px; line-height: 1.7; color: var(--ink-secondary); margin-bottom: 22px; text-align: left;">
            “O Senhor é meu pastor, nada me faltará. Em verdes prados Ele me faz repousar; conduz-me junto às águas tranquilas e restaura as minhas forças. Guia-me pelos caminhos justos por amor do Seu nome. Ainda que eu atravesse o vale escuro, nada temerei, pois Vós estais comigo.”
          </p>
          <button type="button" class="btn-secondary" style="padding: 11px 24px;" onclick="togglePrivacyShield(false)">
            Toque para retornar
          </button>
        \`;
      } else {
        container.innerHTML = \`
          <div class="privacy-cross"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M7 8h10"/></svg></div>
          <h2 class="sacred-title" style="font-size: 20px; margin-bottom: 8px;">Em Recolhimento</h2>
          <div class="sacred-motto" style="font-size: 14px; margin-bottom: 4px;">«Dominus custodiat te ab omni malo»</div>
          <div style="font-size: 12px; color: var(--ink-muted); margin-bottom: 18px;">“O Senhor te guarde de todo mal” (Sl 120,7)</div>
          <div style="font-size: 13px; color: var(--ink-secondary); line-height: 1.5; margin-bottom: 22px;">
            Sua preparação sacramental está segura e oculta aos olhares ao redor.
          </div>
          <button type="button" class="btn-primary" style="padding: 11px 24px;" onclick="togglePrivacyShield(false)">
            Toque para Reabrir
          </button>
        \`;
      }
    }

    function applyDraftToMemory(draft) {
      selectedQuestions = new Set(draft.selected);
      questionNotes = Object.assign({}, draft.notes);
      customSins = draft.custom.slice();
      confessedQuestions = new Set(draft.confessed);
    }

    function applyDraftPatch(patchFn) {
      const hasStoredDraft = safeStorageGet('confession_draft') !== null;
      const base = hasStoredDraft ? readFreshDraft() : {
        selected: Array.from(selectedQuestions),
        notes: Object.assign({}, questionNotes),
        custom: customSins.slice(),
        confessed: Array.from(confessedQuestions)
      };
      patchFn(base);
      applyDraftToMemory(base);
      const ok = safeStorageSet('confession_draft', JSON.stringify(base));
      if (!ok) {
        announce('Aviso: armazenamento indisponível. O rascunho permanece apenas nesta aba.');
      }
    }

    function countUnconfessedItems() {
      let count = 0;
      selectedQuestions.forEach(id => {
        if (!confessedQuestions.has(id)) count++;
      });
      customSins.forEach(cs => {
        if (!confessedQuestions.has(cs.id)) count++;
      });
      return count;
    }

    function clearUndoState() {
      lastRemovedCustomSin = null;
      if (undoTimer) {
        clearTimeout(undoTimer);
        undoTimer = null;
      }
      const toast = document.getElementById('undo-toast');
      if (toast) {
        toast.classList.remove('active');
        const hideDelay = prefersReducedMotion() ? 0 : 200;
        if (undoHideTimer) clearTimeout(undoHideTimer);
        undoHideTimer = setTimeout(() => {
          if (!toast.classList.contains('active')) toast.style.display = 'none';
          undoHideTimer = null;
        }, hideDelay);
      }
    }

    // State Management
    let currentScreen = 'home'; // 'home' | 'exam' | 'confession' | 'peace'
    let selectedQuestions = new Set();
    let questionNotes = {};
    let customSins = [];
    let confessedQuestions = new Set();
    let activeCategoryIndex = 0;
    let lastConfessionDate = safeStorageGet('last_confession_date') || null;
    let textSizeMultiplier = parseFloat(safeStorageGet('text_size_multiplier')) || 1.0;
    let confessionViewMode = safeStorageGet('confession_view_mode') || 'resumo';
    if (confessionViewMode !== 'resumo' && confessionViewMode !== 'completa') {
      confessionViewMode = 'resumo';
    }
    let searchQuery = '';
    let pendingCustomSinText = '';
    let pendingConfessionCrossfade = false;
    let confessionGuideOpen = null;

    function toggleConfessionGuide(nextOpen) {
      confessionGuideOpen = Boolean(nextOpen);
    }

    function formatFullLocalDate(dateOrStr) {
      const d = dateOrStr instanceof Date ? dateOrStr : new Date(dateOrStr);
      if (isNaN(d.getTime())) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return day + '/' + month + '/' + d.getFullYear();
    }

    function buildConfessionalGreeting(dateStr) {
      const opening = (CATALOG.confessionalDialogue && CATALOG.confessionalDialogue.opening) || 'Abençoai-me, Padre, porque pequei.';
      if (!dateStr) {
        return opening + ' Estes são os meus pecados:';
      }
      const days = daysSinceDate(dateStr);
      const fullDate = formatFullLocalDate(dateStr);
      if (days === null || !fullDate) {
        return opening + ' Estes são os meus pecados:';
      }
      if (days === 0) {
        return opening + ' Minha última confissão foi hoje (' + fullDate + '). Estes são os meus pecados:';
      }
      if (days === 1) {
        return opening + ' Faz 1 dia (' + fullDate + ') desde a minha última confissão. Estes são os meus pecados:';
      }
      return opening + ' Faz ' + days + ' dias (' + fullDate + ') desde a minha última confissão. Estes são os meus pecados:';
    }

    function setConfessionViewMode(mode) {
      confessionViewMode = mode === 'completa' ? 'completa' : 'resumo';
      safeStorageSet('confession_view_mode', confessionViewMode);
      triggerHaptic('light');
      pendingConfessionCrossfade = true;
      render();
      pendingConfessionCrossfade = false;
      focusAfterRender('conf-mode-' + confessionViewMode);
      announce(confessionViewMode === 'resumo' ? 'Exibindo resumo em primeira pessoa.' : 'Exibindo texto completo.');
    }

    async function shareApp(fromSheet) {
      triggerHaptic('light');
      const shareData = {
        title: 'Exame de Consciência',
        text: 'Guia católico de exame de consciência, 100% offline e sigiloso.',
        url: APP_SHARE_URL
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          announce('Link compartilhado.');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      if (fromSheet) {
        copyShareLink();
      } else {
        openSheet('share');
      }
    }

    const PARISH_QR_SVG = \`${PARISH_QR_SVG}\`;
    let copyToastTimer = null;

    function showCopyToast(message) {
      const toast = document.getElementById('copy-toast');
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add('is-visible');
      announce(message);
      if (copyToastTimer) clearTimeout(copyToastTimer);
      copyToastTimer = setTimeout(() => {
        toast.classList.remove('is-visible');
      }, 2400);
    }

    function copyTextWithFallback(text, successMsg, onSuccess) {
      const done = () => {
        showCopyToast(successMsg);
        if (typeof onSuccess === 'function') onSuccess();
      };
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
          document.body.removeChild(ta);
          if (ok) {
            done();
            return;
          }
        } catch (e) {}
        showCopyToast('Não foi possível copiar automaticamente');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }
    }

    function copyShareLink() {
      triggerHaptic('light');
      copyTextWithFallback(APP_SHARE_URL, 'Link copiado', () => {
        const btn = document.getElementById('copy-share-btn');
        if (btn) btn.textContent = '✓ Link copiado';
      });
    }

    function copyShareMessage() {
      triggerHaptic('light');
      const msg = 'Recomendo este Exame de Consciência católico para preparar a Confissão. Gratuito, offline e apaga tudo ao confirmar a absolvição: ' + APP_SHARE_URL;
      copyTextWithFallback(msg, 'Mensagem copiada');
    }

    let activeSheetType = null;
    let storageWarning = false;
    let lastRemovedCustomSin = null;
    let undoTimer = null;
    let pwaVisitCount = 1;
    try {
      pwaVisitCount = (parseInt(localStorage.getItem('pwa_visit_count') || '0', 10) || 0) + 1;
      localStorage.setItem('pwa_visit_count', String(pwaVisitCount));
    } catch (e) {}

    function applyTextScale() {
      document.documentElement.style.setProperty('--text-scale', textSizeMultiplier.toString());
    }

    function adjustFontSize(delta, options) {
      triggerHaptic('light');
      if (typeof delta === 'number') {
        textSizeMultiplier = Math.min(1.4, Math.max(0.85, textSizeMultiplier + delta));
      } else {
        if (textSizeMultiplier < 1.1) textSizeMultiplier = 1.18;
        else if (textSizeMultiplier < 1.28) textSizeMultiplier = 1.35;
        else textSizeMultiplier = 1.0;
      }
      safeStorageSet('text_size_multiplier', textSizeMultiplier.toFixed(2));
      applyTextScale();
      render();
      if (activeSheetType === 'exam-options') {
        renderSheetContent('exam-options');
      }
      if (options && options.focusId) {
        focusAfterRender(options.focusId);
      }
      announce('Tamanho do texto: ' + Math.round(textSizeMultiplier * 100) + '%');
    }

    function filterQuestions(query) {
      searchQuery = query || '';
      const navTitleEl = document.querySelector('.apple-nav .nav-title');
      if (navTitleEl) navTitleEl.textContent = searchQuery ? 'BUSCA' : 'EXAME';
      const clearBtn = document.getElementById('search-clear-btn');
      if (clearBtn) clearBtn.style.display = searchQuery ? 'flex' : 'none';
      const stageHeaderEl = document.getElementById('exam-stage-header');
      if (stageHeaderEl) stageHeaderEl.style.display = searchQuery ? 'none' : 'block';
      const listEl = document.getElementById('exam-list');
      if (listEl) {
        listEl.innerHTML = renderExamResultsHTML();
      } else {
        render();
        const el = document.getElementById('exam-search');
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      }
    }

    function clearSearchInput() {
      const el = document.getElementById('exam-search');
      if (el) {
        el.value = '';
        el.focus();
      }
      filterQuestions('');
    }

    // Load saved session safely (survives blocked storage or corrupted JSON)
    applyDraftToMemory(readFreshDraft());

    function saveSession() {
      const ok = safeStorageSet('confession_draft', JSON.stringify({
        selected: Array.from(selectedQuestions),
        notes: questionNotes,
        custom: customSins,
        confessed: Array.from(confessedQuestions)
      }));
      if (!ok) {
        announce('Aviso: modo privado ativo. O rascunho permanece apenas nesta aba.');
      }
    }

    // Two-tab synchronization (never resurrect cleared/absolved sins)
    window.addEventListener('storage', (e) => {
      if (e.key === 'confession_draft') {
        if (e.newValue === null) {
          clearUndoState();
          pendingCustomSinText = '';
          selectedQuestions.clear();
          questionNotes = {};
          customSins = [];
          confessedQuestions.clear();
          render();
          announce('Rascunho limpo em outra aba.');
          return;
        }
        const activeTag = document.activeElement?.tagName;
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
        applyDraftToMemory(parseDraftJson(e.newValue));
        if (!isTyping) render();
      } else if (e.key === 'last_confession_date') {
        lastConfessionDate = e.newValue || null;
        if (currentScreen === 'home' || currentScreen === 'confession') render();
      } else if (e.key === 'post_confession_reminder') {
        if (currentScreen === 'home' || currentScreen === 'peace') render();
      } else if (e.key === 'privacy_shield_mode') {
        privacyShieldMode = e.newValue === 'psalm22' ? 'psalm22' : 'cross';
        syncPrivacyShieldView();
      }
    });

    function getLocalDateParts(date) {
      return { y: date.getFullYear(), m: date.getMonth(), d: date.getDate() };
    }

    function toLocalDateInputValue(dateOrStr) {
      const d = dateOrStr instanceof Date ? dateOrStr : new Date(dateOrStr);
      if (isNaN(d.getTime())) return '';
      const y = String(d.getFullYear()).padStart(4, '0');
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + day;
    }

    function parseLocalDateInput(value) {
      if (!value || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return null;
      const parts = value.split('-').map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
      if (d.getFullYear() !== parts[0] || d.getMonth() !== parts[1] - 1 || d.getDate() !== parts[2]) {
        return null;
      }
      return d;
    }

    function daysSinceDate(dateOrStr) {
      if (!dateOrStr) return null;
      const targetDate = dateOrStr instanceof Date ? dateOrStr : new Date(dateOrStr);
      if (isNaN(targetDate.getTime())) return null;
      const today = getLocalDateParts(new Date());
      const target = getLocalDateParts(targetDate);
      const diffMs = Date.UTC(today.y, today.m, today.d) - Date.UTC(target.y, target.m, target.d);
      return Math.max(0, Math.round(diffMs / 86400000));
    }

    function formatShortDate(dateOrStr) {
      const d = dateOrStr instanceof Date ? dateOrStr : new Date(dateOrStr);
      if (isNaN(d.getTime())) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const nowYear = new Date().getFullYear();
      if (d.getFullYear() !== nowYear) {
        return day + '/' + month + '/' + d.getFullYear();
      }
      return day + '/' + month;
    }

    function formatDaysSince(dateStr) {
      if (!dateStr) return 'Nenhuma confissão registrada';
      const days = daysSinceDate(dateStr);
      if (days === null) return 'Nenhuma confissão registrada';
      if (days === 0) return 'Hoje';
      if (days === 1) return 'Ontem (há 1 dia)';
      return 'Há ' + days + ' dias';
    }

    function formatConfessionHomeDisplay(dateStr) {
      if (!dateStr) return 'Nenhuma confissão registrada';
      const shortDate = formatShortDate(dateStr);
      const label = formatDaysSince(dateStr);
      return shortDate ? label + ' (' + shortDate + ')' : label;
    }

    // PWA Installation Guide State & Handlers
    let currentInstallOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'android';

    function openInstallGuide(targetOS) {
      if (targetOS) currentInstallOS = targetOS;
      openSheet('install-guide');
    }

    function dismissInstallBanner() {
      const banner = document.getElementById('install-banner');
      if (banner) banner.style.display = 'none';
      document.body.classList.remove('has-install-banner');
      safeStorageSet('pwa_install_dismissed', 'true');
      render();
    }

    function isStandaloneApp() {
      return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    }

    function checkInstallBanner() {
      const isStandalone = isStandaloneApp();
      const dismissed = safeStorageGet('pwa_install_dismissed') === 'true';
      const banner = document.getElementById('install-banner');
      const visible = Boolean(banner && currentScreen === 'home' && !isStandalone && !dismissed && pwaVisitCount >= 2);
      if (banner) {
        banner.style.display = visible ? 'block' : 'none';
      }
      document.body.classList.toggle('has-install-banner', visible);
    }

    // Sacred Privacy Shield & Overlay Accessibility State
    let isShieldActive = false;
    let lastTriggerEl = null;

    function announce(msg) {
      const el = document.getElementById('sr-status');
      if (el) el.textContent = msg || '';
    }

    function syncOverlayState() {
      const appEl = document.getElementById('app');
      const bannerEl = document.getElementById('install-banner');
      const sheetOpen = document.getElementById('sheet-modal')?.classList.contains('active');
      const shieldOpen = document.getElementById('privacy-shield')?.classList.contains('active');
      const anyOpen = Boolean(sheetOpen || shieldOpen);
      if (appEl) appEl.inert = anyOpen;
      if (bannerEl) bannerEl.inert = anyOpen;
      document.body.style.overflow = anyOpen ? 'hidden' : '';
    }

    function focusAfterRender(focusId) {
      if (!focusId) return;
      requestAnimationFrame(() => {
        const target = document.querySelector('[data-focus-id="' + focusId + '"]');
        if (target && typeof target.focus === 'function') {
          target.focus({ preventScroll: true });
        }
      });
    }

    let undoHideTimer = null;
    let shieldHideTimer = null;
    let sheetHideTimer = null;
    let sheetCurrentY = 0;

    // Motion / gesture helpers (zero external dependencies)
    function prefersReducedMotion() {
      return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function rubberband(overshoot, dim, constant = 0.55) {
      return (overshoot * dim * constant) / (dim + constant * Math.abs(overshoot));
    }

    function togglePrivacyShield(force) {
      const shield = document.getElementById('privacy-shield');
      if (!shield) return;
      const nextState = typeof force === 'boolean' ? force : !isShieldActive;
      if (nextState === isShieldActive) return;
      isShieldActive = nextState;
      if (shieldHideTimer) {
        clearTimeout(shieldHideTimer);
        shieldHideTimer = null;
      }
      if (isShieldActive) {
        syncPrivacyShieldView();
        lastTriggerEl = document.activeElement;
        shield.style.display = 'flex';
        void shield.offsetHeight;
        shield.classList.add('active');
        syncOverlayState();
        const reopenBtn = shield.querySelector('button');
        if (reopenBtn) setTimeout(() => reopenBtn.focus(), 20);
      } else {
        shield.classList.remove('active');
        syncOverlayState();
        const delay = prefersReducedMotion() ? 0 : 200;
        shieldHideTimer = setTimeout(() => {
          if (!shield.classList.contains('active')) {
            shield.style.display = 'none';
          }
          shieldHideTimer = null;
        }, delay);
        if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
          lastTriggerEl.focus();
        }
        lastTriggerEl = null;
      }
    }

    // Auto-Conceal on app switch or screen lock + Wake Lock re-acquisition on return
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (currentScreen === 'exam' || currentScreen === 'confession') {
          togglePrivacyShield(true);
        }
        if (homeReminderExpanded) {
          homeReminderExpanded = false;
          if (currentScreen === 'home') render();
        }
      } else if (!document.hidden && currentScreen === 'confession') {
        requestConfessionWakeLock();
      }
    });

    // Apple Taptic Feedback Simulator
    function triggerHaptic(type = 'light') {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          if (type === 'light') navigator.vibrate(12);
          else if (type === 'medium') navigator.vibrate(22);
          else if (type === 'heavy') navigator.vibrate(35);
          else if (type === 'success') navigator.vibrate([20, 35, 30]);
          else if (type === 'sacred') navigator.vibrate([30, 40, 45, 30, 60]);
        } catch (e) {}
      }
    }

    let pendingScreenTransition = null;
    let pendingStageDirection = null;
    let justToggledQuestionId = null;
    let prevTotalSelectedCount = 0;

    function checkIconSvg() {
      return '<svg class="checkbox-svg" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5L6.5 12L13 4.5"/></svg>';
    }

    function setCategory(idx, options) {
      if (idx !== activeCategoryIndex) {
        pendingStageDirection = idx > activeCategoryIndex ? 'forward' : 'back';
      }
      activeCategoryIndex = idx;
      triggerHaptic('light');
      window.scrollTo({ top: 0, behavior: 'auto' });
      render();
      setTimeout(() => {
        const activeSidebar = document.querySelector('.exam-sidebar-categories .pill-cat.active');
        if (activeSidebar && typeof activeSidebar.scrollIntoView === 'function') {
          activeSidebar.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        }
      }, 10);
      if (options && options.focusId) {
        focusAfterRender(options.focusId);
      }
      const cat = CATALOG.categories[idx];
      if (cat) announce(cat.title + ': ' + cat.subtitle);
    }

    function nextCategory(options) {
      if (activeCategoryIndex < CATALOG.categories.length - 1) {
        setCategory(activeCategoryIndex + 1, options);
      }
    }

    function prevCategory(options) {
      if (activeCategoryIndex > 0) {
        setCategory(activeCategoryIndex - 1, options);
      }
    }

    // Touch gesture state for horizontal swipe navigation between categories (1:1 feedback + hysteresis)
    let touchStartX = 0;
    let touchStartY = 0;
    let swipeLockedAxis = null; // 'x' | 'y' | null
    let swipeCurrentOffset = 0;

    function handleTouchStart(e) {
      if (!e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      swipeLockedAxis = null;
      swipeCurrentOffset = 0;
    }

    function handleTouchMove(e) {
      if (currentScreen !== 'exam' || searchQuery) return;
      if (!e.touches || e.touches.length !== 1) return;
      if (['INPUT', 'TEXTAREA'].includes(e.target && e.target.tagName)) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      if (!swipeLockedAxis) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        swipeLockedAxis = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y';
      }
      if (swipeLockedAxis !== 'x') return;
      const listEl = document.getElementById('exam-list');
      if (!listEl || prefersReducedMotion()) return;
      const atStart = activeCategoryIndex === 0 && dx > 0;
      const atEnd = activeCategoryIndex >= CATALOG.categories.length - 1 && dx < 0;
      const resisted = (atStart || atEnd) ? rubberband(dx, 260, 0.28) : rubberband(dx, 320, 0.52);
      swipeCurrentOffset = resisted;
      listEl.style.transition = 'none';
      listEl.style.transform = 'translateX(' + resisted.toFixed(1) + 'px)';
    }

    function handleTouchEnd(e) {
      if (currentScreen !== 'exam' || searchQuery) return;
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const deltaX = e.changedTouches[0].clientX - touchStartX;
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      const listEl = document.getElementById('exam-list');
      const wasHorizontal = swipeLockedAxis === 'x';
      swipeLockedAxis = null;

      // Minimum swipe distance of 60px and predominantly horizontal (deltaX > 1.6 * deltaY)
      if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.6) {
        if (deltaX < 0 && activeCategoryIndex < CATALOG.categories.length - 1) {
          nextCategory();
          return;
        } else if (deltaX > 0 && activeCategoryIndex > 0) {
          prevCategory();
          return;
        }
      }
      if (wasHorizontal && listEl && swipeCurrentOffset !== 0) {
        listEl.style.transition = 'transform var(--dur-base) var(--ease-ios-enter)';
        listEl.style.transform = 'translateX(0)';
        setTimeout(() => {
          if (listEl) {
            listEl.style.transition = '';
            listEl.style.transform = '';
          }
        }, 300);
      }
      swipeCurrentOffset = 0;
    }

    // Screen Wake Lock API for Confessional Screen
    let confessionWakeLock = null;
    let wakeLockActive = false;

    function updateWakeLockUI() {
      const el = document.getElementById('wake-lock-status');
      if (el) {
        el.style.display = wakeLockActive ? 'inline-flex' : 'none';
      }
    }

    async function requestConfessionWakeLock() {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
        try {
          confessionWakeLock = await navigator.wakeLock.request('screen');
          wakeLockActive = true;
          updateWakeLockUI();
          confessionWakeLock.addEventListener('release', () => {
            confessionWakeLock = null;
            wakeLockActive = false;
            updateWakeLockUI();
          });
        } catch (err) {
          wakeLockActive = false;
          updateWakeLockUI();
        }
      }
    }

    function releaseConfessionWakeLock() {
      if (confessionWakeLock !== null) {
        try {
          confessionWakeLock.release();
        } catch (e) {}
        confessionWakeLock = null;
      }
      wakeLockActive = false;
      updateWakeLockUI();
    }

    let sheetTouchStartY = 0;
    let sheetDragging = false;
    let sheetDragAtTop = true;
    let sheetLastTouchY = 0;
    let sheetLastTouchTime = 0;
    let sheetVelocityY = 0;

    function isSheetAtTop(card) {
      if (card && card.scrollTop > 0) return false;
      const scrollable = document.querySelector('#sheet-content [style*="overflow-y: auto"]');
      return !scrollable || scrollable.scrollTop <= 0;
    }

    function handleSheetTouchStart(e) {
      if (!e.touches || e.touches.length !== 1) return;
      const overlay = document.getElementById('sheet-modal');
      const card = overlay ? overlay.querySelector('.sheet-card') : null;
      if (!card) return;
      sheetDragAtTop = isSheetAtTop(card);
      sheetTouchStartY = e.touches[0].clientY - sheetCurrentY;
      sheetLastTouchY = e.touches[0].clientY;
      sheetLastTouchTime = performance.now();
      sheetVelocityY = 0;
      sheetDragging = false;
    }

    const TEXT_SCALE_STEPS = [1.0, 1.18, 1.35];

    function getTextScaleStep() {
      if (textSizeMultiplier >= 1.25) return 2;
      if (textSizeMultiplier > 1.05) return 1;
      return 0;
    }

    function setTextScaleStep(stepIdx, options) {
      const clamped = Math.max(0, Math.min(2, Number(stepIdx) || 0));
      triggerHaptic('light');
      textSizeMultiplier = TEXT_SCALE_STEPS[clamped];
      safeStorageSet('text_size_multiplier', textSizeMultiplier.toFixed(2));
      applyTextScale();
      render();
      const scalePct = Math.round(textSizeMultiplier * 100);
      const scaleLabel = scalePct <= 105 ? 'Normal (100%)' : (scalePct <= 125 ? 'Grande (118%)' : 'Maior (135%)');
      if (activeSheetType === 'exam-options') {
        const badgeEl = document.getElementById('opt-font-badge');
        const rangeEl = document.getElementById('opt-font-range');
        const decEl = document.getElementById('opt-font-dec');
        const incEl = document.getElementById('opt-font-inc');
        if (badgeEl) badgeEl.textContent = scaleLabel;
        if (rangeEl && rangeEl.value !== String(clamped)) rangeEl.value = String(clamped);
        if (decEl) decEl.disabled = (clamped === 0);
        if (incEl) incEl.disabled = (clamped === 2);
      }
      if (options && options.focusId) {
        let nextFocusId = options.focusId;
        if (nextFocusId === 'opt-font-dec' && clamped === 0) nextFocusId = 'opt-font-range';
        if (nextFocusId === 'opt-font-inc' && clamped === 2) nextFocusId = 'opt-font-range';
        const rangeEl = document.getElementById('opt-font-range');
        if (nextFocusId !== 'opt-font-range' || document.activeElement !== rangeEl) {
          focusAfterRender(nextFocusId);
        }
      }
      announce('Tamanho do texto: ' + scalePct + '%');
    }

    function handleSheetTouchMove(e) {
      if (!e.touches || e.touches.length !== 1) return;
      const overlay = document.getElementById('sheet-modal');
      const card = overlay ? overlay.querySelector('.sheet-card') : null;
      if (!card) return;
      const curY = e.touches[0].clientY;
      const now = performance.now();
      const dt = now - sheetLastTouchTime;
      if (dt > 0) {
        sheetVelocityY = (curY - sheetLastTouchY) / dt;
      }
      sheetLastTouchY = curY;
      sheetLastTouchTime = now;
      const rawDelta = curY - sheetTouchStartY;
      if (!sheetDragAtTop && rawDelta > 0) return;
      if (!sheetDragging && Math.abs(rawDelta - sheetCurrentY) < 6) return;
      sheetDragging = true;
      card.classList.add('is-dragging');
      const height = Math.max(card.offsetHeight || 360, 200);
      const nextY = rawDelta < 0 ? rawDelta * 0.18 : rawDelta;
      sheetCurrentY = nextY;
      card.style.transform = 'translateY(' + nextY.toFixed(2) + 'px)';
      if (overlay) {
        const progress = Math.max(0, Math.min(1, Math.max(0, nextY) / height));
        overlay.style.opacity = String(1 - progress * 0.45);
      }
      if (rawDelta > 0 && e.cancelable) e.preventDefault();
    }

    function handleSheetTouchEnd(e) {
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const overlay = document.getElementById('sheet-modal');
      const card = overlay ? overlay.querySelector('.sheet-card') : null;
      if (card) card.classList.remove('is-dragging');
      if (!sheetDragging) {
        const deltaY = e.changedTouches[0].clientY - sheetTouchStartY;
        if (sheetDragAtTop && deltaY > 72 && isSheetAtTop(card)) closeSheet();
        return;
      }
      sheetDragging = false;
      const isFastFlick = sheetDragAtTop && sheetVelocityY > 0.65 && sheetCurrentY > 28;
      if (sheetCurrentY >= 72 || isFastFlick) {
        closeSheet();
      } else if (card) {
        if (overlay) overlay.style.opacity = '';
        sheetCurrentY = 0;
        card.style.transform = '';
      }
    }

    function handleSheetTouchCancel() {
      const overlay = document.getElementById('sheet-modal');
      const card = overlay ? overlay.querySelector('.sheet-card') : null;
      sheetDragging = false;
      sheetCurrentY = 0;
      sheetVelocityY = 0;
      if (card) {
        card.classList.remove('is-dragging');
        card.style.transform = '';
      }
      if (overlay) overlay.style.opacity = '';
    }

    // Low-Light Candlelight Mode (Modo Círio)
    let isLowLightMode = safeStorageGet('low_light_mode') === 'true';

    function toggleLowLightMode(options) {
      triggerHaptic('light');
      isLowLightMode = !isLowLightMode;
      safeStorageSet('low_light_mode', isLowLightMode.toString());
      applyLowLightMode();
      render();
      if (activeSheetType === 'exam-options') {
        renderSheetContent('exam-options');
      }
      if (options && options.focusId) {
        focusAfterRender(options.focusId);
      }
      announce(isLowLightMode ? 'Modo Círio ativado.' : 'Modo Círio desativado.');
    }

    function applyLowLightMode() {
      if (isLowLightMode) {
        document.body.classList.add('modo-cirio');
      } else {
        document.body.classList.remove('modo-cirio');
      }
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', isLowLightMode ? '#1C130C' : '#F8F3EB');
      }
    }

    function setScreen(screen) {
      const prevScreen = currentScreen;
      if (prevScreen === 'peace' && screen !== 'peace') {
        persistPostConfessionFields();
      }
      if (prevScreen === 'home' && screen !== 'home') {
        homeReminderExpanded = false;
      }
      if (prevScreen === 'confession' && screen !== 'confession') {
        releaseConfessionWakeLock();
      }
      if (prevScreen !== screen) {
        const order = { home: 0, exam: 1, confession: 2, peace: 3 };
        if (screen === 'peace') pendingScreenTransition = 'peace';
        else pendingScreenTransition = (order[screen] || 0) >= (order[prevScreen] || 0) ? 'push' : 'pop';
      }
      currentScreen = screen;
      if (currentScreen === 'confession') {
        if (prevScreen !== 'confession') confessionGuideOpen = null;
        requestConfessionWakeLock();
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      render();
      checkInstallBanner();
    }

    // Pull-to-Focus Search (Bear 1841361384) when scrolled to top of Exam
    let pullSearchStartX = 0;
    let pullSearchStartY = 0;
    let pullSearchActive = false;
    function resetPullSearch() {
      pullSearchActive = false;
      const hint = document.getElementById('pull-search-hint');
      if (hint) hint.classList.remove('is-pulling');
    }
    window.addEventListener('touchstart', (e) => {
      if (currentScreen !== 'exam' || activeSheetType || isShieldActive) return;
      if (!e.touches || e.touches.length !== 1) return;
      if (['INPUT', 'TEXTAREA'].includes(e.target && e.target.tagName)) return;
      if (window.scrollY <= 2) {
        pullSearchStartX = e.touches[0].clientX;
        pullSearchStartY = e.touches[0].clientY;
        pullSearchActive = true;
      }
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!pullSearchActive || !e.touches || e.touches.length !== 1) return;
      const hint = document.getElementById('pull-search-hint');
      if (!hint) return;
      const dx = Math.abs(e.touches[0].clientX - pullSearchStartX);
      const dy = e.touches[0].clientY - pullSearchStartY;
      if (swipeLockedAxis === 'x' || (dx > 18 && dx >= dy)) {
        resetPullSearch();
        return;
      }
      if (dy > 36 && dy > dx * 1.5 && window.scrollY <= 2) {
        hint.classList.add('is-pulling');
      } else {
        hint.classList.remove('is-pulling');
      }
    }, { passive: true });
    window.addEventListener('touchend', () => {
      if (!pullSearchActive) return;
      pullSearchActive = false;
      const hint = document.getElementById('pull-search-hint');
      if (hint && hint.classList.contains('is-pulling')) {
        hint.classList.remove('is-pulling');
        const searchEl = document.getElementById('exam-search');
        if (searchEl) searchEl.focus();
      }
    }, { passive: true });
    window.addEventListener('touchcancel', resetPullSearch, { passive: true });

    // Desktop Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      const sheetOpen = document.getElementById('sheet-modal')?.classList.contains('active');
      if (sheetOpen || isShieldActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (isShieldActive) {
            togglePrivacyShield(false);
          } else if (sheetBackTarget) {
            handleSheetBack();
          } else {
            closeSheet();
          }
        }
        return;
      }

      // Don't trigger shortcuts if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        if (e.key === 'Escape') {
          document.activeElement.blur();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        if (currentScreen === 'exam' && !searchQuery) nextCategory();
      } else if (e.key === 'ArrowLeft') {
        if (currentScreen === 'exam' && !searchQuery) prevCategory();
      } else if (e.key === '/') {
        if (currentScreen === 'exam') {
          e.preventDefault();
          const searchEl = document.getElementById('exam-search');
          if (searchEl) searchEl.focus();
        }
      }
    });

    function toggleQuestion(qId) {
      triggerHaptic('light');
      const willSelect = !selectedQuestions.has(qId);
      justToggledQuestionId = willSelect ? qId : null;
      applyDraftPatch(draft => {
        const sel = new Set(draft.selected);
        const conf = new Set(draft.confessed);
        if (willSelect) {
          sel.add(qId);
        } else {
          sel.delete(qId);
          conf.delete(qId);
        }
        draft.selected = Array.from(sel);
        draft.confessed = Array.from(conf);
      });
      render();
      focusAfterRender('q-' + qId);
      const total = selectedQuestions.size + customSins.length;
      announce((willSelect ? 'Falta marcada. ' : 'Falta desmarcada. ') + total + (total === 1 ? ' falta selecionada.' : ' faltas selecionadas.'));
    }

    function updateNote(qId, text) {
      applyDraftPatch(draft => {
        draft.notes[qId] = text;
      });
    }

    function setQuickFreq(qId, freq) {
      triggerHaptic('light');
      const curr = (questionNotes[qId] || '').trim();
      const prefixPattern = /^(1x|2x|3x|Várias vezes)(\\s*—\\s*)?/;
      const rest = curr.replace(prefixPattern, '').trim();
      const nextNote = (curr.startsWith(freq) && (!rest || curr === freq))
        ? rest
        : (rest ? freq + ' — ' + rest : freq);
      applyDraftPatch(draft => {
        draft.notes[qId] = nextNote;
      });
      render();
      focusAfterRender('freq-' + qId + '-' + freq);
    }

    function clearExamDraft() {
      triggerHaptic('medium');
      clearUndoState();
      pendingCustomSinText = '';
      selectedQuestions.clear();
      questionNotes = {};
      customSins = [];
      confessedQuestions.clear();
      try {
        localStorage.removeItem('confession_draft');
      } catch (e) {}
      closeSheet();
      render();
    }

    // Act of Contrition Formulas
    let contritionFormula = safeStorageGet('contrition_formula') || 'breve';

    const CONTRITION_FORMULAS = {
      breve: "Senhor, me arrependo de todo o coração de vos ter ofendido, porque sois bom e amável. Prometo, com ajuda da vossa graça, esforçar-me para não mais pecar. Meu Jesus, misericórdia.",
      tradicional: "Senhor meu Jesus Cristo, Deus e homem verdadeiro, Criador e Redentor meu: por serdes Vós quem sois, sumamente bom e digno de ser amado sobre todas as coisas, e porque Vos amo e estimo, pesa-me, Senhor, de todo o meu coração, de Vos ter ofendido; pesa-me também de ter perdido o céu e merecido o inferno; e proponho firmemente, ajudado com os auxílios de Vossa divina graça, emendar-me e nunca mais Vos tornar a ofender. Espero alcançar o perdão de minhas culpas pela Vossa infinita misericórdia. Amém."
    };

    function setContritionFormula(formula) {
      triggerHaptic('light');
      contritionFormula = formula;
      try {
        localStorage.setItem('contrition_formula', formula);
      } catch (e) {}
      const textEl = document.getElementById('contrition-text');
      const breveBtn = document.querySelector('[data-focus-id="contrition-breve"]');
      const tradBtn = document.querySelector('[data-focus-id="contrition-tradicional"]');
      if (textEl && breveBtn && tradBtn) {
        textEl.classList.remove('conf-crossfade');
        void textEl.offsetWidth;
        textEl.textContent = '“' + (CONTRITION_FORMULAS[formula] || CONTRITION_FORMULAS.breve) + '”';
        textEl.classList.add('conf-crossfade');
        breveBtn.classList.toggle('active', formula === 'breve');
        breveBtn.setAttribute('aria-pressed', String(formula === 'breve'));
        tradBtn.classList.toggle('active', formula === 'tradicional');
        tradBtn.setAttribute('aria-pressed', String(formula === 'tradicional'));
      } else {
        render();
        focusAfterRender('contrition-' + formula);
      }
      announce('Fórmula do Ato de Contrição: ' + (formula === 'breve' ? 'Breve' : 'Tradicional') + '.');
    }

    function addCustomSin(text) {
      const trimmed = (text || '').trim();
      if (!trimmed) {
        const inputEl = document.getElementById('custom-sin-input');
        const errEl = document.getElementById('custom-sin-error');
        if (errEl) errEl.style.display = 'block';
        if (inputEl) inputEl.focus();
        announce('Descreva uma falta antes de adicionar.');
        return false;
      }
      triggerHaptic('medium');
      const newSin = {
        id: 'custom_' + Date.now(),
        text: trimmed,
        categoryTitle: 'Falta Pessoal',
        isCustom: true
      };
      pendingCustomSinText = '';
      applyDraftPatch(draft => {
        draft.custom.push(newSin);
      });
      render();
      focusAfterRender('custom-sin-input');
      announce('Falta pessoal adicionada.');
      return true;
    }

    function showUndoToast() {
      const toast = document.getElementById('undo-toast');
      if (!toast) return;
      if (undoHideTimer) {
        clearTimeout(undoHideTimer);
        undoHideTimer = null;
      }
      toast.style.display = 'flex';
      void toast.offsetHeight;
      toast.classList.add('active');
      if (undoTimer) clearTimeout(undoTimer);
      undoTimer = setTimeout(() => {
        clearUndoState();
      }, 6000);
    }

    function undoRemoveCustomSin() {
      if (!lastRemovedCustomSin) return;
      triggerHaptic('light');
      const restore = lastRemovedCustomSin;
      clearUndoState();
      applyDraftPatch(draft => {
        if (!draft.custom.some(s => s.id === restore.item.id)) {
          draft.custom.push(restore.item);
        }
        if (restore.note) {
          draft.notes[restore.item.id] = restore.note;
        }
      });
      render();
      announce('Falta pessoal restaurada.');
    }

    function removeCustomSin(id) {
      triggerHaptic('light');
      const removedItem = customSins.find(s => s.id === id);
      if (removedItem) {
        lastRemovedCustomSin = {
          item: removedItem,
          note: questionNotes[id] || ''
        };
      }
      applyDraftPatch(draft => {
        draft.custom = draft.custom.filter(s => s.id !== id);
        delete draft.notes[id];
        draft.confessed = draft.confessed.filter(cid => cid !== id);
      });
      render();
      if (removedItem) showUndoToast();
      announce('Falta pessoal removida. Toque em Desfazer para restaurar.');
    }

    function toggleConfessed(qId) {
      triggerHaptic('medium');
      const willConfess = !confessedQuestions.has(qId);
      justToggledQuestionId = willConfess ? qId : null;
      applyDraftPatch(draft => {
        const conf = new Set(draft.confessed);
        if (willConfess) {
          conf.add(qId);
        } else {
          conf.delete(qId);
        }
        draft.confessed = Array.from(conf);
      });
      render();
      focusAfterRender('conf-' + qId);
      announce(willConfess ? 'Item marcado como declarado.' : 'Item desmarcado.');
    }

    let sheetMorphAnim = null;
    let sheetBackTarget = null;
    let sheetBackLabel = '‹ Voltar';

    function handleSheetBack() {
      if (!sheetBackTarget) return;
      const target = sheetBackTarget;
      sheetBackTarget = null;
      morphSheetTo(target);
    }

    function morphSheetTo(nextType, opts) {
      const morphInner = document.getElementById('morph-sheet-inner');
      if (!morphInner) {
        openSheet(nextType, opts);
        return;
      }
      const cardEl = document.querySelector('#sheet-modal .sheet-card');
      if (cardEl) cardEl.scrollTop = 0;
      const startHeight = morphInner.offsetHeight;
      if (sheetMorphAnim && typeof sheetMorphAnim.cancel === 'function') {
        sheetMorphAnim.cancel();
        sheetMorphAnim = null;
      }
      renderSheetContent(nextType, opts);
      if (!prefersReducedMotion() && typeof morphInner.animate === 'function' && startHeight > 0) {
        const endHeight = morphInner.scrollHeight;
        if (Math.abs(endHeight - startHeight) > 2) {
          morphInner.style.overflow = 'clip';
          sheetMorphAnim = morphInner.animate(
            [{ height: startHeight + 'px' }, { height: endHeight + 'px' }],
            { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
          sheetMorphAnim.onfinish = () => {
            morphInner.style.overflow = '';
            sheetMorphAnim = null;
          };
          sheetMorphAnim.oncancel = () => {
            morphInner.style.overflow = '';
            sheetMorphAnim = null;
          };
        }
      }
      const firstFocusable = morphInner.querySelector('input:not(:disabled), button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])');
      if (firstFocusable) firstFocusable.focus({ preventScroll: true });
    }

    function openSheet(type, opts) {
      const overlay = document.getElementById('sheet-modal');
      const content = document.getElementById('sheet-content');
      if (!overlay.classList.contains('active')) {
        lastTriggerEl = document.activeElement;
      }
      renderSheetContent(type, opts);
      if (sheetHideTimer) {
        clearTimeout(sheetHideTimer);
        sheetHideTimer = null;
      }
      const cardEl = overlay.querySelector('.sheet-card');
      if (cardEl) {
        sheetCurrentY = 0;
        cardEl.scrollTop = 0;
        cardEl.classList.remove('is-dragging');
        cardEl.style.transform = '';
      }
      overlay.style.opacity = '';
      overlay.style.display = 'flex';
      void overlay.offsetWidth;
      overlay.classList.add('active');
      syncOverlayState();
      const firstFocusable = content.querySelector('input:not(:disabled), button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])');
      if (firstFocusable) setTimeout(() => {
        if (overlay.classList.contains('active')) firstFocusable.focus({ preventScroll: true });
      }, 280);
    }

    function renderSheetContent(type, opts) {
      const content = document.getElementById('sheet-content');
      const backBtn = document.getElementById('sheet-back');
      activeSheetType = type;
      if (opts && opts.backTarget) {
        sheetBackTarget = opts.backTarget;
        sheetBackLabel = opts.backLabel || '‹ Voltar';
      } else if (!opts || opts.keepBack !== true) {
        sheetBackTarget = null;
      }
      if (backBtn) {
        backBtn.style.display = sheetBackTarget ? 'inline-flex' : 'none';
        backBtn.textContent = sheetBackLabel;
      }

      if (type === 'steps') {
        const rawSteps = CATALOG.confessionGuide;
        const steps = Array.isArray(rawSteps) ? rawSteps : (rawSteps.conditions || []);
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Guia do Penitente</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Os 5 Passos da Boa Confissão</div>
          </div>
          <div style="max-height: 68vh; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 12px;">
            \${steps.map(s => \`
              <div style="display: flex; gap: 12px; align-items: flex-start;">
                <div style="width: 26px; height: 26px; border-radius: 13px; background: var(--gold-soft); border: 1px solid var(--gold-border); color: var(--gold); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0;">\${s.number}</div>
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600; color: var(--ink-primary); margin-bottom: 2px;">\${s.title}</div>
                  <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-secondary); line-height: 1.45;">\${s.description}</div>
                </div>
              </div>
            \`).join('')}
            \${rawSteps.mortalSinNote ? \`
              <div class="card" style="margin: 4px 0 0; padding: 12px 14px; border-color: var(--gold-border); background: var(--gold-soft);">
                <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-primary); line-height: 1.5;">\${rawSteps.mortalSinNote}</div>
              </div>
            \` : ''}
            <div style="font-size: calc(12px * var(--text-scale, 1)); color: var(--ink-muted); line-height: 1.45; padding: 2px 4px;">
              Discrição na igreja: ative o <strong>Modo Círio</strong> para reduzir o brilho e toque no botão <strong>Ocultar</strong> (escudo) no topo para esconder a tela a qualquer momento.
            </div>
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Compreendi</button>
        \`;
      } else if (type === 'prayers') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Liturgia tradicional</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(18px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Orações do Breviário</div>
            <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 3px;">Orações da Igreja para preparação e recolhimento</div>
          </div>
          <div class="sheet-scroll-fade" style="max-height: 60vh; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 14px;">
            \${CATALOG.prayers.map(p => \`
              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle);">
                <div class="rubric" style="color: var(--gold);">\${escapeHtml(p.title)}</div>
                \${p.subtitle ? \`<div style="font-size: 12px; color: var(--ink-secondary); margin-bottom: 6px;">\${p.subtitle}</div>\` : ''}
                <div class="prayer-text">\${p.body}</div>
              </div>
            \`).join('')}
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Fechar</button>
        \`;
      } else if (type === 'exam-options') {
        const scalePct = Math.round(textSizeMultiplier * 100);
        const scaleLabel = scalePct <= 105 ? 'Normal (100%)' : (scalePct <= 125 ? 'Grande (118%)' : 'Maior (135%)');
        const scaleStep = getTextScaleStep();
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Preferências e guia</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Opções de Leitura</div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px;">
            <div class="card" style="margin: 0; padding: 12px 14px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-size: calc(14px * var(--text-scale, 1)); font-weight: 600;">Tamanho do texto</span>
                <span id="opt-font-badge" class="nav-badge">\${scaleLabel}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 10px;">
                <button type="button" id="opt-font-dec" data-focus-id="opt-font-dec" class="nav-btn" style="min-height: 44px; min-width: 44px; justify-content: center; border: 1px solid var(--border-subtle);" aria-label="Diminuir texto" onclick="setTextScaleStep(getTextScaleStep() - 1, { focusId: 'opt-font-dec' })" \${scaleStep === 0 ? 'disabled' : ''}>A-</button>
                <input type="range" id="opt-font-range" data-focus-id="opt-font-range" min="0" max="2" step="1" value="\${scaleStep}" aria-label="Escala de leitura" style="flex: 1; accent-color: var(--gold); min-height: 44px; cursor: pointer;" oninput="setTextScaleStep(this.value, { focusId: 'opt-font-range' })" />
                <button type="button" id="opt-font-inc" data-focus-id="opt-font-inc" class="nav-btn" style="min-height: 44px; min-width: 44px; justify-content: center; border: 1px solid var(--border-subtle);" aria-label="Aumentar texto" onclick="setTextScaleStep(getTextScaleStep() + 1, { focusId: 'opt-font-inc' })" \${scaleStep === 2 ? 'disabled' : ''}>A+</button>
              </div>
            </div>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" data-focus-id="opt-cirio" aria-pressed="\${isLowLightMode}" onclick="toggleLowLightMode({ focusId: 'opt-cirio' })">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Modo Círio (Penumbra)</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Reduz o brilho para igrejas escuras</div>
                </div>
                <span class="nav-badge" style="\${isLowLightMode ? 'border-color: var(--gold-border); color: var(--gold);' : ''}">\${isLowLightMode ? 'Ativado' : 'Desativado'}</span>
              </div>
            </button>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" data-focus-id="opt-shield-mode" onclick="setPrivacyShieldMode(privacyShieldMode === 'psalm22' ? 'cross' : 'psalm22')">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Aparência do escudo</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Escolha Cruz tradicional ou Salmo 22 discreto</div>
                </div>
                <span id="opt-shield-mode-badge" class="nav-badge">\${privacyShieldMode === 'psalm22' ? 'Salmo 22' : 'Cruz'}</span>
              </div>
            </button>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" onclick="closeSheet(); togglePrivacyShield(true);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Escudo de Privacidade</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Oculta a tela automaticamente ao trocar de app</div>
                </div>
                <span class="icon-inline">\${ICONS.shield}</span>
              </div>
            </button>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" onclick="morphSheetTo('privacy', { backTarget: 'exam-options', backLabel: '‹ Opções' })">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Privacidade e dados</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Como seus dados e a contagem anônima funcionam</div>
                </div>
                <span class="icon-inline">\${ICONS.lock}</span>
              </div>
            </button>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <button type="button" class="btn-secondary" onclick="morphSheetTo('steps', { backTarget: 'exam-options', backLabel: '‹ Opções' })">Os 5 Passos</button>
              <button type="button" class="btn-secondary" onclick="morphSheetTo('prayers', { backTarget: 'exam-options', backLabel: '‹ Opções' })">Orações</button>
            </div>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" onclick="morphSheetTo('share', { backTarget: 'exam-options', backLabel: '‹ Opções' })">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Compartilhar aplicativo</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Envie o link para a paróquia ou amigos</div>
                </div>
                <span class="icon-inline">\${ICONS.share}</span>
              </div>
            </button>
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Concluir</button>
        \`;
      } else if (type === 'share') {
        const waText = encodeURIComponent('Guia católico de exame de consciência, 100% offline e sigiloso: ' + APP_SHARE_URL);
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Compartilhar</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Enviar o Aplicativo</div>
            <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 4px;">Gratuito, sem anúncios e 100% offline</div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px;">
            <button type="button" id="copy-share-btn" class="btn-primary" onclick="copyShareLink()">Copiar link do aplicativo</button>
            \${typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? \`<button type="button" class="btn-secondary" onclick="shareApp(true)">Mais opções do aparelho…</button>\` : ''}
            <button type="button" class="btn-secondary" onclick="morphSheetTo('share-message', { backTarget: 'share', backLabel: '‹ Voltar' })">Mensagem pronta (WhatsApp)</button>
            <button type="button" class="btn-secondary" onclick="morphSheetTo('share-qr', { backTarget: 'share', backLabel: '‹ Voltar' })">QR Code para a paróquia</button>
            <a href="https://wa.me/?text=\${waText}" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="text-decoration: none; min-height: 44px;">
              \${ICONS.share}
              <span>Abrir direto no WhatsApp</span>
            </a>
          </div>
        \`;
      } else if (type === 'share-message') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 12px;">
            <div class="rubric">Compartilhar</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Mensagem pronta</div>
          </div>
          <div class="card" style="margin-bottom: 14px; font-size: 13.5px; line-height: 1.55; color: var(--ink-secondary);">
            Recomendo este Exame de Consciência católico para preparar a Confissão. Gratuito, offline e apaga tudo ao confirmar a absolvição: <span style="color: var(--ink-primary);">\${APP_SHARE_URL}</span>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="handleSheetBack()">Voltar</button>
            <button type="button" class="btn-primary" style="flex: 1;" onclick="copyShareMessage()">Copiar texto</button>
          </div>
        \`;
      } else if (type === 'share-qr') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 12px;">
            <div class="rubric">Paróquia</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">QR Code offline</div>
            <div style="font-size: 12.5px; color: var(--ink-secondary); margin-top: 4px;">Aponte a câmera para abrir no celular</div>
          </div>
          <div style="margin-bottom: 14px;">\${PARISH_QR_SVG}</div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="handleSheetBack()">Voltar</button>
            <button type="button" class="btn-primary" style="flex: 1;" onclick="closeSheet()">Concluir</button>
          </div>
        \`;
      } else if (type === 'category-index') {
        const getCatCountLocal = (c) => c.questions.reduce((acc, q) => acc + (selectedQuestions.has(q.id) ? 1 : 0), 0);
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Índice do exame</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Etapas e Mandamentos</div>
          </div>
          <div style="max-height: 60vh; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px;">
            <div class="sidebar-group-label" style="padding-top: 0;">Decálogo</div>
            \${CATALOG.categories.slice(0, 10).map((c, idx) => {
              const cnt = getCatCountLocal(c);
              return \`
                <button type="button" class="pill-cat \${idx === activeCategoryIndex ? 'active' : ''}" style="width: 100%; justify-content: space-between; border-radius: 12px; min-height: 44px;" onclick="closeSheet(); setCategory(\${idx})">
                  <span>\${c.title}</span>
                  \${cnt > 0 ? \`<span class="cat-count-dot">\${cnt}</span>\` : ''}
                </button>
              \`;
            }).join('')}
            <div class="sidebar-group-label">Vida Cristã</div>
            \${CATALOG.categories.slice(10).map((c, offset) => {
              const idx = offset + 10;
              const cnt = getCatCountLocal(c);
              return \`
                <button type="button" class="pill-cat \${idx === activeCategoryIndex ? 'active' : ''}" style="width: 100%; justify-content: space-between; border-radius: 12px; min-height: 44px;" onclick="closeSheet(); setCategory(\${idx})">
                  <span>\${c.title}</span>
                  \${cnt > 0 ? \`<span class="cat-count-dot">\${cnt}</span>\` : ''}
                </button>
              \`;
            }).join('')}
          </div>
          <button type="button" class="btn-secondary" onclick="closeSheet()">Fechar</button>
        \`;
      } else if (type === 'adjust-date') {
        const todayIso = toLocalDateInputValue(new Date());
        const draftSource = pendingConfessionDateIso || lastConfessionDate;
        const initialDateVal = draftSource
          ? (toLocalDateInputValue(draftSource) || todayIso)
          : todayIso;
        const currentDays = draftSource ? daysSinceDate(draftSource) : null;
        const initialPreview = currentDays === null
          ? 'Hoje (0 dias)'
          : formatDaysSince(draftSource);
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Registro sacramental</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700;">Data da Última Confissão</div>
            <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 4px;">Escolha a data no calendário ou use um atalho</div>
          </div>
          <div id="confession-quick-chips" style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-bottom: 16px;">
            \${[0, 7, 30, 90].map(d => \`
              <button type="button" class="pill-cat \${currentDays === d ? 'active' : ''}" data-days="\${d}" aria-pressed="\${currentDays === d}" onclick="saveManualDays(\${d})">\${d === 0 ? 'Hoje' : d + ' dias'}</button>
            \`).join('')}
          </div>
          <div style="margin-bottom: 12px;">
            <label for="confession-date-input" style="display: block; font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 8px; text-align: left;">Data da última confissão:</label>
            <div style="display: flex; gap: 8px;">
              <input
                type="date"
                id="confession-date-input"
                aria-label="Data da última confissão"
                class="search-input"
                style="padding: 0 14px; font-size: max(16px, calc(16px * var(--text-scale, 1))); color-scheme: inherit;"
                max="\${todayIso}"
                value="\${initialDateVal}"
                oninput="onConfessionDateInput()"
                onchange="onConfessionDateInput()"
                onkeydown="if(event.key==='Enter'){submitConfessionDate();}"
              />
              <button type="button" class="btn-primary" style="width: auto; padding: 0 18px; font-size: 13px; white-space: nowrap;" onclick="submitConfessionDate()">Salvar</button>
            </div>
            <div id="confession-date-preview" aria-live="polite" style="font-size: calc(13px * var(--text-scale, 1)); font-weight: 600; color: var(--gold); margin-top: 8px; text-align: left;">\${initialPreview}</div>
            <div id="confession-date-error" style="display: none; font-size: 12px; color: var(--danger-strong); margin-top: 6px; text-align: left;">Escolha uma data válida até hoje.</div>
          </div>
          <div style="text-align: left; margin-bottom: 14px;">
            <button type="button" id="toggle-manual-days-btn" onclick="morphSheetTo('manual-days', { backTarget: 'adjust-date', backLabel: '‹ Data' })" style="background: none; border: none; padding: 6px 0; min-height: 44px; font-size: 12.5px; color: var(--ink-secondary); text-decoration: underline; cursor: pointer; font-family: inherit;">Ou informar em dias</button>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="clearConfessionDate()">Limpar registro</button>
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="closeSheet()">Cancelar</button>
          </div>
        \`;
      } else if (type === 'manual-days') {
        const draftSource = pendingConfessionDateIso || lastConfessionDate;
        const currentDays = draftSource ? daysSinceDate(draftSource) : null;
        const initialManualPreview = currentDays === null ? '' : (currentDays === 0 ? 'Hoje (0 dias)' : formatDaysSince(draftSource));
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Registro sacramental</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700;">Informar em dias</div>
          </div>
          <div id="manual-days-section" style="margin-bottom: 16px;">
            <div style="font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 8px; text-align: left;">Quantidade exata de dias desde a última confissão:</div>
            <div style="display: flex; gap: 8px;">
              <input
                type="number"
                id="manual-days-input"
                aria-label="Quantidade exata de dias desde a última confissão"
                class="search-input"
                style="padding-left: 14px;"
                min="0"
                max="36500"
                step="1"
                inputmode="numeric"
                placeholder="Ex: 19"
                value="\${currentDays === null ? '' : currentDays}"
                oninput="onManualDaysInput()"
                onkeydown="if(event.key==='Enter'){submitManualDays();}"
              />
              <button type="button" class="btn-primary" style="width: auto; padding: 0 18px; font-size: 13px; white-space: nowrap;" onclick="submitManualDays()">Salvar</button>
            </div>
            <div id="manual-days-preview" aria-live="polite" style="font-size: calc(13px * var(--text-scale, 1)); font-weight: 600; color: var(--gold); margin-top: 8px; text-align: left;">\${initialManualPreview}</div>
            <div id="manual-days-error" style="display: none; font-size: 12px; color: var(--danger-strong); margin-top: 8px; text-align: left;">Informe um número inteiro de 0 a 36500 dias.</div>
          </div>
          <button type="button" class="btn-secondary" onclick="handleSheetBack()">Voltar</button>
        \`;
      } else if (type === 'clear-draft') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 18px;">
            <div class="rubric">Reiniciar exame</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(18px * var(--text-scale, 1)); font-weight: 700; margin-bottom: 6px;">Limpar rascunho atual?</div>
            <div style="font-size: calc(13.5px * var(--text-scale, 1)); color: var(--ink-secondary); line-height: 1.5; padding: 0 8px;">
              Isso apagará os pecados marcados e anotações deste preparo sem registrar uma nova confissão.
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="closeSheet()">Cancelar</button>
            <button type="button" class="btn-danger" style="flex: 1;" onclick="clearExamDraft()">Limpar rascunho</button>
          </div>
        \`;
      } else if (type === 'privacy') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Transparência e sigilo</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(18px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Privacidade e Dados</div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px; font-size: calc(13.5px * var(--text-scale, 1)); color: var(--ink-secondary); line-height: 1.55;">
            <div class="card" style="margin: 0; padding: 12px 14px;">
              <strong style="color: var(--ink-primary);">Seus pecados ficam só neste aparelho.</strong><br>
              Faltas marcadas, notas, preferências de leitura (incluindo o modo do escudo) e a data da última confissão ficam salvos apenas no navegador do seu celular. Não há login, nem banco de dados com conteúdo do exame.
            </div>
            <div class="card" style="margin: 0; padding: 12px 14px;">
              <strong style="color: var(--ink-primary);">Destruição após a absolvição e lembrete opcional.</strong><br>
              Ao confirmar a absolvição, toda a lista, notas, estado de "Desfazer" e eventual lembrete anterior são apagados imediatamente da memória local e de outras abas. Se você optar por registrar uma penitência ou propósito pós-confissão, ele fica salvo localmente (recolhido na tela inicial) até você marcar "Penitência cumprida".
            </div>
            <div class="card" style="margin: 0; padding: 12px 14px;">
              <strong style="color: var(--ink-primary);">Contagem anônima de aparelhos únicos.</strong><br>
              Na primeira abertura com internet, o app envia um único aviso vazio (+1 em Cloudflare Worker + KV) apenas para saber quantas pessoas já usaram o guia. Não usa cookies, não salva IP e não envia nenhum conteúdo pessoal.
            </div>
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Entendi</button>
        \`;
      } else if (type === 'absolution') {
        const unconfessedCount = countUnconfessedItems();
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 18px;">
            <div class="rubric">Sacramento da Penitência</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(19px * var(--text-scale, 1)); font-weight: 700; margin-bottom: 6px;">Receber a Absolvição?</div>
            <div style="font-size: calc(13.5px * var(--text-scale, 1)); color: var(--ink-secondary); line-height: 1.5; padding: 0 8px;">
              O sacerdote concedeu a absolvição sacramental? Seus pecados, anotações e eventual lembrete anterior serão destruídos da memória, preservando apenas a data de hoje.
            </div>
            \${unconfessedCount > 0 ? \`
              <div class="card" style="margin-top: 12px; margin-bottom: 0; padding: 10px 12px; border-color: var(--gold-border); background: var(--gold-soft); font-size: 12.5px; color: var(--ink-primary);">
                Ainda há \${unconfessedCount} \${unconfessedCount === 1 ? 'item não riscado' : 'itens não riscados'} na sua lista. Confirme apenas se já concluiu a confissão.
              </div>
            \` : ''}
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="closeSheet()">Ainda não</button>
            <button type="button" class="btn-primary" style="flex: 1;" onclick="confirmAbsolution()">Sim, Fui Absolvido</button>
          </div>
        \`;
      } else if (type === 'install-guide') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Tela inicial e offline</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(18px * var(--text-scale, 1)); font-weight: 700;">Instalar na Tela Inicial</div>
            <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 3px;">Use em tela cheia, sem barra do navegador e 100% offline</div>
          </div>

          <!-- Tabs iOS / Android -->
          <div style="display: flex; gap: 8px; justify-content: center; margin-bottom: 16px;">
            <button type="button" class="pill-cat \${currentInstallOS === 'ios' ? 'active' : ''}" onclick="openInstallGuide('ios')">
              iPhone (Safari)
            </button>
            <button type="button" class="pill-cat \${currentInstallOS === 'android' ? 'active' : ''}" onclick="openInstallGuide('android')">
              Android (Chrome)
            </button>
          </div>

          \${currentInstallOS === 'ios' ? \`
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">\${ICONS.share}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">1. Toque em Compartilhar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">No Safari do iPhone, toque no botão Compartilhar na barra inferior.</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">\${ICONS.plusSquare}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">2. Adicionar à Tela de Início</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Role para baixo no menu e toque na opção "Adicionar à Tela de Início".</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">\${ICONS.check}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">3. Confirmar e Usar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Toque em "Adicionar" no topo direito. O app abrirá em tela cheia e offline.</div>
                </div>
              </div>
            </div>
          \` : \`
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">\${ICONS.moreVert}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">1. Menu do Navegador</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">No Google Chrome do Android, toque no menu de 3 pontinhos no canto superior.</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">\${ICONS.download}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">2. Instalar Aplicativo</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Toque em "Instalar aplicativo" ou "Adicionar à tela inicial".</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">\${ICONS.check}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">3. Confirmar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Confirme a instalação. O ícone aparecerá na sua tela inicial funcionando offline.</div>
                </div>
              </div>
            </div>
          \`}

          <button type="button" class="btn-primary" onclick="closeSheet()">Compreendi</button>
        \`;
      }
    }

    let pendingConfessionDateIso = null;

    function closeSheet(evt) {
      const modal = document.getElementById('sheet-modal');
      activeSheetType = null;
      pendingConfessionDateIso = null;
      if (!modal || !modal.classList.contains('active')) return;
      modal.classList.remove('active');
      modal.style.opacity = '';
      syncOverlayState();
      const cardEl = modal.querySelector('.sheet-card');
      if (cardEl) {
        cardEl.classList.remove('is-dragging');
        cardEl.style.transform = '';
      }
      const finishClose = () => {
        if (!modal.classList.contains('active')) {
          modal.style.display = 'none';
          sheetCurrentY = 0;
        }
      };
      if (cardEl && !prefersReducedMotion()) {
        if (sheetHideTimer) clearTimeout(sheetHideTimer);
        sheetHideTimer = setTimeout(() => {
          finishClose();
          sheetHideTimer = null;
        }, 280);
      } else {
        finishClose();
      }
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
      lastTriggerEl = null;
    }

    function updateConfessionChipsHighlight(activeDays) {
      const container = document.getElementById('confession-quick-chips');
      if (!container) return;
      container.querySelectorAll('.pill-cat').forEach(btn => {
        const isMatch = activeDays !== null && Number(btn.getAttribute('data-days')) === activeDays;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-pressed', String(isMatch));
      });
    }

    function onConfessionDateInput() {
      const dateInput = document.getElementById('confession-date-input');
      const preview = document.getElementById('confession-date-preview');
      const err = document.getElementById('confession-date-error');
      if (!dateInput) return;
      const parsed = parseLocalDateInput(dateInput.value);
      const todayParts = getLocalDateParts(new Date());
      const todayNoon = new Date(todayParts.y, todayParts.m, todayParts.d, 12, 0, 0, 0);
      if (!parsed || parsed.getTime() > todayNoon.getTime()) {
        if (err) err.style.display = 'block';
        if (preview) preview.textContent = '';
        pendingConfessionDateIso = null;
        updateConfessionChipsHighlight(null);
        return;
      }
      if (err) err.style.display = 'none';
      const iso = parsed.toISOString();
      pendingConfessionDateIso = iso;
      const days = daysSinceDate(parsed);
      if (preview) {
        preview.textContent = days === 0 ? 'Hoje (0 dias)' : formatDaysSince(iso);
      }
      updateConfessionChipsHighlight(days);
    }

    function onManualDaysInput() {
      const daysInput = document.getElementById('manual-days-input');
      const preview = document.getElementById('manual-days-preview');
      const err = document.getElementById('manual-days-error');
      if (!daysInput) return;
      const raw = (daysInput.value || '').trim();
      if (!/^\\d+$/.test(raw)) {
        if (preview) preview.textContent = '';
        return;
      }
      const days = Number(raw);
      if (days < 0 || days > 36500) {
        if (preview) preview.textContent = '';
        return;
      }
      if (err) err.style.display = 'none';
      const now = new Date();
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, 12, 0, 0, 0);
      const iso = target.toISOString();
      pendingConfessionDateIso = iso;
      if (preview) {
        preview.textContent = days === 0 ? 'Hoje (0 dias)' : formatDaysSince(iso);
      }
    }

    function saveConfessionDateObj(localDate) {
      triggerHaptic('light');
      const iso = new Date(
        localDate.getFullYear(),
        localDate.getMonth(),
        localDate.getDate(),
        12, 0, 0, 0
      ).toISOString();
      pendingConfessionDateIso = null;
      lastConfessionDate = iso;
      safeStorageSet('last_confession_date', iso);
      closeSheet();
      render();
    }

    function submitConfessionDate() {
      const input = document.getElementById('confession-date-input');
      const err = document.getElementById('confession-date-error');
      if (!input) return;
      const parsed = parseLocalDateInput(input.value);
      const todayParts = getLocalDateParts(new Date());
      const todayNoon = new Date(todayParts.y, todayParts.m, todayParts.d, 12, 0, 0, 0);
      if (!parsed || parsed.getTime() > todayNoon.getTime()) {
        if (err) err.style.display = 'block';
        input.focus();
        return;
      }
      if (err) err.style.display = 'none';
      saveConfessionDateObj(parsed);
    }

    function saveManualDays(days) {
      const now = new Date();
      const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, 12, 0, 0, 0);
      saveConfessionDateObj(target);
    }

    function submitManualDays() {
      const input = document.getElementById('manual-days-input');
      const err = document.getElementById('manual-days-error');
      if (!input) return;
      const raw = (input.value || '').trim();
      const days = Number(raw);
      if (!/^\\d+$/.test(raw) || days < 0 || days > 36500) {
        if (err) err.style.display = 'block';
        input.focus();
        return;
      }
      if (err) err.style.display = 'none';
      saveManualDays(days);
    }

    function clearConfessionDate() {
      lastConfessionDate = null;
      safeStorageRemove('last_confession_date');
      closeSheet();
      render();
    }

    let justAbsolved = false;

    function confirmAbsolution() {
      triggerHaptic('sacred');
      closeSheet();
      clearUndoState();
      pendingCustomSinText = '';
      homeReminderExpanded = false;
      confessionGuideOpen = null;
      selectedQuestions.clear();
      questionNotes = {};
      customSins = [];
      confessedQuestions.clear();
      try {
        localStorage.removeItem('confession_draft');
      } catch (e) {}
      safeStorageRemove('post_confession_reminder');
      const now = new Date().toISOString();
      lastConfessionDate = now;
      safeStorageSet('last_confession_date', now);
      justAbsolved = true;
      setScreen('peace');
    }

    function normalizeSearchText(str) {
      return String(str || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    }

    const SEARCH_STOPWORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os', 'em', 'no', 'na', 'por', 'com', 'sem', 'para', 'um', 'uma', 'me', 'meu', 'minha', 'eu']);

    const SEARCH_SYNONYMS = {
      mentira: ['menti', 'falso', 'engano', 'caluni', 'exager'],
      mentir: ['menti', 'falso', 'engano'],
      fofoca: ['fofoca', 'maledicen', 'critic', 'defeit'],
      falar: ['fofoca', 'maledicen', 'mald', 'insult', 'ofens', 'menti', 'caluni'],
      mal: ['maledicen', 'fofoca', 'critic', 'desej'],
      raiva: ['ira', 'odio', 'rancor', 'impaci', 'gross', 'briga', 'violenc', 'irrit'],
      odio: ['odio', 'rancor', 'vinganc', 'perdoar'],
      preguica: ['preguic', 'acidia', 'procrastin', 'desleix', 'comodism'],
      celular: ['celular', 'telas', 'redes', 'entretenimento'],
      internet: ['telas', 'redes', 'pornog', 'celular'],
      jogo: ['aposta', 'jogos', 'vicio', 'dinheir'],
      aposta: ['aposta', 'jogos', 'dinheir'],
      dinheiro: ['roub', 'furt', 'avarez', 'dinheir', 'divid', 'fraude', 'esmol', 'impost'],
      sexo: ['sexu', 'impureza', 'castidad', 'fornic', 'adulter', 'masturb', 'pornog', 'luxuri'],
      roubo: ['roub', 'furt', 'restitu', 'fraude', 'divid'],
      roubar: ['roub', 'furt'],
      inveja: ['invej', 'cobic', 'bens alheios'],
      orgulho: ['orgulh', 'soberb', 'vaidad', 'arroganc'],
      vaidade: ['vaidad', 'orgulh', 'soberb', 'elogio'],
      missa: ['missa', 'doming', 'santissimo'],
      comunhao: ['comunh', 'eucarist', 'sacrileg'],
      jejum: ['jejum', 'abstinenc', 'carne', 'sexta'],
      pais: ['pais', 'pai', 'mae', 'filh', 'respeit', 'obedec'],
      aborto: ['abort', 'eutanas'],
      bebida: ['bebid', 'alcool', 'drogas', 'gula'],
      briga: ['discuss', 'violenc', 'agress', 'ira', 'insult'],
      traicao: ['adulter', 'fornic', 'segred'],
      pecado: ['pecad', 'mortal', 'venial', 'falta']
    };

    function expandSearchToken(token) {
      const terms = new Set([token]);
      Object.keys(SEARCH_SYNONYMS).forEach(key => {
        if (token === key || (token.length >= 3 && key.startsWith(token))) {
          SEARCH_SYNONYMS[key].forEach(t => terms.add(t));
        }
      });
      return Array.from(terms).filter(Boolean);
    }

    function scoreSearchMatch(hayPrimary, hayCategory, tokenGroups) {
      let score = 0;
      for (const group of tokenGroups) {
        const hitPrimary = group.some(t => hayPrimary.includes(t));
        const hitCat = group.some(t => hayCategory.includes(t));
        if (!hitPrimary && !hitCat) return 0;
        score += hitPrimary ? 3 : 1;
      }
      return score;
    }

    function jumpToContrition() {
      triggerHaptic('light');
      const section = document.getElementById('contrition-section');
      if (section) {
        section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        const btn = section.querySelector('[data-focus-id="contrition-' + contritionFormula + '"]');
        if (btn && typeof btn.focus === 'function') btn.focus({ preventScroll: true });
      }
    }

    function toConfessionStatement(text) {
      return String(text || '').trim().replace(/\\?\\s*$/, '.');
    }

    function renderExamResultsHTML() {
      const cat = CATALOG.categories[activeCategoryIndex] || CATALOG.categories[0];
      let questionsToDisplay = [];
      let matchingCustomSins = [];

      if (searchQuery) {
        const qNorm = normalizeSearchText(searchQuery.trim());
        const rawTokens = qNorm.split(/\\s+/).filter(Boolean);
        const filteredTokens = rawTokens.filter(t => !SEARCH_STOPWORDS.has(t));
        const activeTokens = filteredTokens.length > 0 ? filteredTokens : rawTokens;
        const tokenGroups = activeTokens.map(expandSearchToken);
        const scoredQuestions = [];

        CATALOG.categories.forEach(c => {
          const catNorm = normalizeSearchText(c.title + ' ' + (c.subtitle || ''));
          c.questions.forEach(q => {
            const hayPrimary = normalizeSearchText(q.text + ' ' + (q.confessionText || '') + ' ' + q.commandmentLabel);
            const score = scoreSearchMatch(hayPrimary, catNorm, tokenGroups);
            if (score > 0) {
              scoredQuestions.push({ score, item: { ...q, categoryTitle: c.title } });
            }
          });
        });
        scoredQuestions.sort((a, b) => b.score - a.score);
        questionsToDisplay = scoredQuestions.map(entry => entry.item);

        matchingCustomSins = customSins.filter(cs => {
          const hayPrimary = normalizeSearchText(cs.text);
          return scoreSearchMatch(hayPrimary, 'falta pessoal', tokenGroups) > 0;
        });
      } else {
        questionsToDisplay = cat.questions;
      }

      const totalFound = questionsToDisplay.length + matchingCustomSins.length;

      return \`
        \${searchQuery ? \`
          <div style="margin-bottom: 14px;">
            <div class="rubric">Resultados da busca (\${totalFound})</div>
            <div style="font-size: calc(13.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Exibindo faltas encontradas para “\${escapeHtml(searchQuery)}”</div>
          </div>
          \${totalFound === 0 ? \`
            <div class="card" style="text-align: center; padding: 28px 16px;">
              <div style="font-size: calc(16px * var(--text-scale, 1)); font-weight: 600; color: var(--ink-primary); margin-bottom: 4px;">Nenhuma falta encontrada</div>
              <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-secondary);">Tente outra palavra ou toque no botão Limpar (&times;) para voltar às categorias.</div>
            </div>
          \` : ''}
          \${matchingCustomSins.map(cs => {
            const note = questionNotes[cs.id] || '';
            return \`
              <div class="card card-highlighted">
                <div class="rubric" style="color: var(--gold); margin-bottom: 6px;">Falta pessoal</div>
                <div class="body-text">• \${escapeHtml(cs.text)}</div>
                \${note ? \`<div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--gold); margin-top: 6px; font-style: italic;">Nota: \${escapeHtml(note)}</div>\` : ''}
              </div>
            \`;
          }).join('')}
        \` : ''}

        <!-- Lista de Perguntas -->
        \${questionsToDisplay.map(q => {
          const isChecked = selectedQuestions.has(q.id);
          const isJustChecked = isChecked && justToggledQuestionId === q.id;
          const note = questionNotes[q.id] || '';
          return \`
            <div class="card \${isChecked ? 'card-highlighted' : ''}">
              \${q.categoryTitle ? \`<div class="rubric" style="color: var(--gold); margin-bottom: 6px;">\${escapeHtml(q.categoryTitle)}</div>\` : ''}
              <button type="button" class="question-row-btn" data-focus-id="q-\${q.id}" role="checkbox" aria-checked="\${isChecked}" onclick="toggleQuestion('\${q.id}')">
                <div class="checkbox \${isChecked ? 'checked' : ''} \${isJustChecked ? 'just-checked' : ''}" aria-hidden="true">\${isChecked ? checkIconSvg() : ''}</div>
                <div style="flex: 1;">
                  <div class="body-text">\${q.text}</div>
                </div>
              </button>

              \${q.id === 'cmd5_q7' ? \`
                <div style="margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-primary); line-height: 1.5;">
                  Se você está passando por sofrimento intenso ou pensando em se machucar, procure ajuda agora: ligue gratuitamente para <a href="tel:188" style="color: var(--gold); font-weight: 700; text-decoration: underline;">188 (CVV)</a> — atendimento 24h, sigiloso e gratuito.
                </div>
              \` : ''}

              \${isChecked ? \`
                <div class="note-box \${isJustChecked ? 'anim-note-reveal' : ''}">
                  <input 
                    type="text" 
                    class="note-input" 
                    aria-label="Frequência aproximada ou nota"
                    placeholder="Frequência aproximada ou nota (opcional)..." 
                    value="\${escapeHtml(note)}"
                    oninput="updateNote('\${q.id}', this.value)"
                  />
                  <div class="quick-freq-row">
                    <span style="font-size: 12px; color: var(--ink-secondary);">Atalho:</span>
                    \${['1x', '2x', '3x', 'Várias vezes'].map(f => \`
                      <button type="button" data-focus-id="freq-\${q.id}-\${f}" class="quick-freq-pill \${note.startsWith(f) ? 'active' : ''}" onclick="setQuickFreq('\${q.id}', '\${f}')">\${f}</button>
                    \`).join('')}
                  </div>
                </div>
              \` : ''}
            </div>
          \`;
        }).join('')}

        \${!searchQuery ? \`
          <div class="category-step-nav">
            <button type="button" data-focus-id="stage-prev" class="btn-secondary" style="flex: 1;" onclick="prevCategory({ focusId: 'stage-prev' })" \${activeCategoryIndex === 0 ? 'disabled' : ''}>
              ← Anterior
            </button>
            <button type="button" data-focus-id="stage-next" class="btn-secondary" style="flex: 1;" onclick="nextCategory({ focusId: 'stage-next' })" \${activeCategoryIndex >= CATALOG.categories.length - 1 ? 'disabled' : ''}>
              Próxima etapa →
            </button>
          </div>
        \` : ''}

        <!-- Adicionar Falta Pessoal / Personalizada -->
        <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border-subtle);">
          <div class="rubric" style="color: var(--gold); margin-bottom: 10px;">Falta pessoal ou específica</div>
          <div style="display: flex; gap: 8px;">
            <input 
              type="text" 
              id="custom-sin-input" 
              data-focus-id="custom-sin-input"
              aria-label="Descreva uma falta pessoal ou específica"
              class="search-input" 
              style="padding-left: 14px;" 
              placeholder="Descreva a falta pessoal..."
              value="\${escapeHtml(pendingCustomSinText)}"
              oninput="pendingCustomSinText=this.value; const err=document.getElementById('custom-sin-error'); if(err) err.style.display='none';"
              onkeydown="if(event.key==='Enter'){if(addCustomSin(this.value)){this.value='';}}"
            />
            <button type="button" class="btn-primary" style="width: auto; min-height: 44px; padding: 0 16px; font-size: 13px; white-space: nowrap;" onclick="const el = document.getElementById('custom-sin-input'); if(el && addCustomSin(el.value)){el.value='';}">
              + Adicionar
            </button>
          </div>
          <div id="custom-sin-error" style="display: none; font-size: 12px; color: var(--danger); margin-top: 8px;">Descreva a falta pessoal antes de adicionar.</div>
        </div>

        \${customSins.length > 0 ? \`
          <div style="margin-top: 16px;">
            <div class="rubric" style="color: var(--gold);">Suas faltas pessoais adicionadas (\${customSins.length})</div>
            \${customSins.map(cs => {
              const note = questionNotes[cs.id] || '';
              return \`
                <div class="card card-highlighted" style="margin-bottom: 8px;">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                    <div style="flex: 1;">
                      <div class="body-text">• \${escapeHtml(cs.text)}</div>
                    </div>
                    <button type="button" onclick="removeCustomSin('\${cs.id}')" aria-label="Remover falta pessoal" style="background: none; border: none; color: var(--danger); cursor: pointer; min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center;">\${ICONS.close}</button>
                  </div>
                  <div class="note-box" style="margin-top: 8px;">
                    <input 
                      type="text" 
                      class="note-input" 
                      aria-label="Frequência ou nota da falta pessoal"
                      placeholder="Frequência ou nota (opcional)..." 
                      value="\${escapeHtml(note)}"
                      oninput="updateNote('\${cs.id}', this.value)"
                    />
                    <div class="quick-freq-row">
                      <span style="font-size: 12px; color: var(--ink-secondary);">Atalho:</span>
                      \${['1x', '2x', '3x', 'Várias vezes'].map(f => \`
                        <button type="button" data-focus-id="freq-\${cs.id}-\${f}" class="quick-freq-pill \${note.startsWith(f) ? 'active' : ''}" onclick="setQuickFreq('\${cs.id}', '\${f}')">\${f}</button>
                      \`).join('')}
                    </div>
                  </div>
                </div>
              \`;
            }).join('')}
          </div>
        \` : ''}
      \`;
    }

    let activeDockIndex = 0;
    let dockIndicatorVisible = false;

    function initUtilityDock() {
      const dock = document.getElementById('utility-dock');
      const indicator = document.getElementById('dock-indicator');
      if (!dock || !indicator) return;
      const buttons = Array.from(dock.querySelectorAll('.dock-btn'));
      let pointerActive = false;
      let suppressNextClick = false;

      const moveIndicator = (idx, show) => {
        if (!show || idx < 0 || !buttons[idx]) {
          indicator.classList.remove('is-visible');
          return;
        }
        indicator.style.transform = 'translateX(' + (buttons[idx].offsetLeft - 4) + 'px)';
        indicator.classList.add('is-visible');
      };

      const indexFromX = (x) => {
        const r = dock.getBoundingClientRect();
        const rel = Math.max(0, Math.min(r.width - 1, x - r.left));
        return Math.min(buttons.length - 1, Math.floor((rel / Math.max(1, r.width)) * buttons.length));
      };

      const releaseCapture = (pointerId) => {
        try {
          if (typeof dock.hasPointerCapture === 'function' && dock.hasPointerCapture(pointerId)) {
            dock.releasePointerCapture(pointerId);
          }
        } catch (err) {}
      };

      const activate = (idx) => {
        activeDockIndex = idx;
        dockIndicatorVisible = true;
        buttons.forEach((b, i) => b.setAttribute('tabindex', i === idx ? '0' : '-1'));
        moveIndicator(idx, true);
        if (idx === 0) togglePrivacyShield(true);
        else if (idx === 1) adjustFontSize(undefined, { focusId: 'home-font' });
        else if (idx === 2) toggleLowLightMode({ focusId: 'home-cirio' });
      };

      if (dockIndicatorVisible && buttons[activeDockIndex]) {
        moveIndicator(activeDockIndex, true);
      }

      dock.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointerActive = true;
        try {
          if (typeof dock.setPointerCapture === 'function' && e.pointerId !== undefined) {
            dock.setPointerCapture(e.pointerId);
          }
        } catch (err) {}
        const idx = indexFromX(e.clientX);
        buttons.forEach((b, i) => b.classList.toggle('is-pressing', i === idx));
        moveIndicator(idx, true);
      });

      dock.addEventListener('pointermove', (e) => {
        if (!pointerActive) return;
        const idx = indexFromX(e.clientX);
        buttons.forEach((b, i) => b.classList.toggle('is-pressing', i === idx));
        moveIndicator(idx, true);
      });

      dock.addEventListener('pointerup', (e) => {
        if (!pointerActive) return;
        pointerActive = false;
        releaseCapture(e.pointerId);
        buttons.forEach((b) => b.classList.remove('is-pressing'));
        const r = dock.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 60);
        if (inside) {
          activate(indexFromX(e.clientX));
        } else {
          dockIndicatorVisible = false;
          moveIndicator(-1, false);
        }
      });

      dock.addEventListener('pointercancel', (e) => {
        pointerActive = false;
        releaseCapture(e.pointerId);
        buttons.forEach((b) => b.classList.remove('is-pressing'));
        dockIndicatorVisible = false;
        moveIndicator(-1, false);
      });

      dock.addEventListener('click', (e) => {
        if (suppressNextClick) {
          suppressNextClick = false;
          return;
        }
        const btn = e.target.closest('.dock-btn');
        if (!btn) return;
        const idx = buttons.indexOf(btn);
        if (idx >= 0) activate(idx);
      });

      dock.addEventListener('keydown', (e) => {
        const idx = buttons.indexOf(document.activeElement);
        if (idx === -1) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
          activeDockIndex = next;
          dockIndicatorVisible = true;
          buttons.forEach((b, i) => b.setAttribute('tabindex', i === next ? '0' : '-1'));
          buttons[next].focus();
          moveIndicator(next, true);
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          const target = e.key === 'Home' ? 0 : buttons.length - 1;
          activeDockIndex = target;
          dockIndicatorVisible = true;
          buttons.forEach((b, i) => b.setAttribute('tabindex', i === target ? '0' : '-1'));
          buttons[target].focus();
          moveIndicator(target, true);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          activate(idx);
        }
      });
    }

    function render() {
      const app = document.getElementById('app');
      const totalSelected = selectedQuestions.size + customSins.length;
      const screenAnimClass = pendingScreenTransition === 'push'
        ? 'anim-screen-push'
        : (pendingScreenTransition === 'pop' ? 'anim-screen-pop' : '');
      const stageAnimClass = pendingStageDirection === 'forward'
        ? 'anim-stage-forward'
        : (pendingStageDirection === 'back' ? 'anim-stage-back' : '');
      const floatBarAppeared = prevTotalSelectedCount === 0 && totalSelected > 0;
      prevTotalSelectedCount = totalSelected;
      pendingScreenTransition = null;
      pendingStageDirection = null;

      if (currentScreen === 'home') {
        const prayer = CATALOG.prayers.find(p => p.id === 'espirito-santo');
        const isStandalone = isStandaloneApp();
        const isInstallDismissed = safeStorageGet('pwa_install_dismissed') === 'true';
        const daysText = formatDaysSince(lastConfessionDate);
        const confessionDisplay = lastConfessionDate ? formatConfessionHomeDisplay(lastConfessionDate) : 'Definir data';
        const confessionSubtitle = !lastConfessionDate
          ? 'Toque para escolher a data da sua última confissão'
          : (daysText === 'Hoje'
            ? 'Você se confessou hoje. Permaneça na paz e na graça de Deus.'
            : 'Tempo oportuno para recolhimento e reconciliação');
        const showInstallLink = !isStandalone && (isInstallDismissed || pwaVisitCount === 1);
        app.innerHTML = \`
          <div class="home-shell \${screenAnimClass}">
            <main>
              <header class="home-hero">
                <div class="mark-medallion" aria-hidden="true">
                  <svg viewBox="0 0 256 256" width="34" height="34">
                    <g transform="translate(-4.48 -4.48) scale(1.035)">
                      <circle class="mark-host" cx="128" cy="60" r="26" />
                      <path class="mark-chalice" d="M 72 98 H 184 C 184 130 160 148 137 152 V 165 L 146 174 L 137 183 V 198 L 180 212 V 222 H 76 V 212 L 119 198 V 183 L 110 174 L 119 165 V 152 C 96 148 72 130 72 98 Z" />
                    </g>
                  </svg>
                </div>
                <h1 class="home-title hero-title">Exame de Consciência</h1>
                <p class="home-motto">«Cor contritum et humiliatum, Deus, non despicies»</p>
              </header>

              <!-- Lembrete pós-confissão (recolhido por padrão por sigilo) -->
              \${(() => {
                const rem = readPostConfessionReminder();
                if (!rem) return '';
                return \`
                  <div class="card" id="home-post-confession-card" style="border-color: var(--gold-border); background: var(--gold-soft); margin-bottom: 12px; padding: 12px 16px;">
                    <button type="button" data-focus-id="home-reminder-toggle" aria-expanded="\${homeReminderExpanded}" onclick="toggleHomeReminder()" style="width: 100%; background: none; border: none; padding: 0; min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 12px; text-align: left; font-family: inherit; color: var(--ink-primary); cursor: pointer;">
                      <span>
                        <span class="rubric" style="color: var(--gold); margin-bottom: 2px;">Lembrete pós-confissão</span>
                        <span style="display: block; font-size: 13px; color: var(--ink-secondary);">\${homeReminderExpanded ? 'Toque para ocultar' : 'Tocar para ver'}</span>
                      </span>
                      <span class="icon-inline" aria-hidden="true">\${ICONS.lock}</span>
                    </button>
                    \${homeReminderExpanded ? \`
                      <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--gold-border);">
                        \${rem.penance ? \`<div style="font-size: 13.5px; color: var(--ink-primary); margin-bottom: 4px;"><strong>Penitência:</strong> \${escapeHtml(rem.penance)}</div>\` : ''}
                        \${rem.resolution ? \`<div style="font-size: 13.5px; color: var(--ink-primary); margin-bottom: 10px;"><strong>Propósito:</strong> \${escapeHtml(rem.resolution)}</div>\` : ''}
                        <button type="button" class="btn-secondary" style="min-height: 44px; font-size: 13px;" onclick="completePostConfessionReminder()">Penitência cumprida</button>
                      </div>
                    \` : ''}
                  </div>
                \`;
              })()}

              <!-- Última confissão -->
              <button type="button" class="home-date-row" onclick="openSheet('adjust-date')">
                <span>
                  <span class="home-row-label">Última confissão</span>
                  <span class="home-row-value">\${confessionDisplay}</span>
                  \${(!lastConfessionDate || daysText === 'Hoje') ? \`<span class="home-row-sub">\${confessionSubtitle}</span>\` : ''}
                </span>
                <svg class="home-row-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>

              <!-- Atalhos: Guia e Orações -->
              <nav class="home-shortcut-grid" aria-label="Acesso rápido">
                <button type="button" class="home-shortcut-btn" onclick="openSheet('steps')">
                  <span>Os 5 Passos</span>
                  <span class="icon-inline">\${ICONS.book}</span>
                </button>
                <button type="button" class="home-shortcut-btn" onclick="openSheet('prayers')">
                  <span>Orações</span>
                  <span class="icon-inline">\${ICONS.scroll}</span>
                </button>
              </nav>

              <!-- Oração ao Espírito Santo (editorial aberta) -->
              <section class="home-prayer-block" aria-labelledby="home-prayer-title">
                <h2 class="home-prayer-heading" id="home-prayer-title">\${prayer.title}</h2>
                <p class="home-prayer-body">“\${prayer.body}”</p>
              </section>

              <!-- Destaque discreto para compartilhamento -->
              <button type="button" class="home-share-callout" onclick="openSheet('share')">
                <span class="home-share-lead">
                  <span class="home-share-icon icon-inline">\${ICONS.share}</span>
                  <span>
                    <span class="home-share-title">Compartilhar com a paróquia ou amigos</span>
                    <span class="home-share-sub">Gratuito, sem cadastro e offline</span>
                  </span>
                </span>
                <svg class="home-row-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>

              <!-- Rodapé silencioso -->
              <footer>
                <div class="home-footer-links">
                  \${showInstallLink ? \`<button type="button" class="home-footer-link" onclick="openInstallGuide()">Instalar</button>\` : ''}
                  <button type="button" class="home-footer-link" onclick="openSheet('privacy')">Privacidade</button>
                  \${totalSelected > 0 ? \`<button type="button" class="home-footer-link" onclick="openSheet('clear-draft')">Limpar rascunho</button>\` : ''}
                </div>
                <div class="home-footer-note">
                  <span class="icon-inline" style="color: var(--ink-muted); margin-top: 2px;">\${ICONS.lock}</span>
                  <span>Offline e sigiloso. Toque no escudo para ocultar a tela.</span>
                </div>
                <div class="home-footer-credit">
                  <div>feito por <a href="https://instagram.com/danilo.code" target="_blank" rel="noopener noreferrer" style="color: inherit; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; padding: 10px 8px; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--border-strong);">@danilo.code</a></div>
                  <div style="display: inline-flex; align-items: center; justify-content: center; gap: 6px; margin-top: 4px; font-size: 11px;">
                    <span aria-hidden="true" style="display: inline-block; width: 24px; height: 24px; flex-shrink: 0; background-color: var(--gold); -webkit-mask: url('icons/carlo-acutis.png') center / contain no-repeat; mask: url('icons/carlo-acutis.png') center / contain no-repeat;"></span>
                    <span>Sob a intercessão de São Carlo Acutis.</span>
                  </div>
                </div>
              </footer>
            </main>

            <!-- Zona do polegar ancorada embaixo -->
            <div class="home-thumb-zone">
              \${totalSelected > 0 ? \`
                <button type="button" class="home-draft-btn" onclick="setScreen('confession')">
                  <span>No Confessionário</span>
                  <span class="home-draft-count">\${totalSelected} \${totalSelected === 1 ? 'falta' : 'faltas'}</span>
                </button>
              \` : ''}
              <button type="button" class="home-primary-cta" onclick="setScreen('exam')">
                <span>\${totalSelected > 0 ? 'Continuar exame' : 'Iniciar exame'}</span>
                <span aria-hidden="true">→</span>
              </button>
              <div class="utility-dock" id="utility-dock" role="toolbar" aria-label="Opções de leitura e privacidade">
                <div class="dock-indicator" id="dock-indicator" aria-hidden="true"></div>
                <button type="button" class="dock-btn" data-dock-index="0" data-focus-id="home-shield" tabindex="\${activeDockIndex === 0 ? '0' : '-1'}" title="Ocultar tela (Privacidade)" aria-label="Ocultar tela">
                  \${ICONS.shield}
                  <span>Ocultar</span>
                </button>
                <button type="button" class="dock-btn \${textSizeMultiplier > 1.05 ? 'nav-btn-active' : ''}" data-dock-index="1" data-focus-id="home-font" tabindex="\${activeDockIndex === 1 ? '0' : '-1'}" title="Ajustar tamanho do texto (\${Math.round(textSizeMultiplier * 100)}%)" aria-label="Ajustar tamanho do texto, atual \${Math.round(textSizeMultiplier * 100)}%">
                  <span style="font-weight: 600;">\${textSizeMultiplier >= 1.25 ? 'A++' : (textSizeMultiplier > 1.05 ? 'A+' : 'A±')}</span>
                </button>
                <button type="button" class="dock-btn \${isLowLightMode ? 'nav-btn-active' : ''}" data-dock-index="2" data-focus-id="home-cirio" tabindex="\${activeDockIndex === 2 ? '0' : '-1'}" aria-pressed="\${isLowLightMode}" title="Alternar Modo Círio (Penumbra)" aria-label="Alternar Modo Círio (Penumbra)">
                  \${ICONS.candle}
                  <span>\${isLowLightMode ? 'Claro' : 'Círio'}</span>
                </button>
              </div>
            </div>
          </div>
        \`;
        initUtilityDock();
      } else if (currentScreen === 'exam') {
        const cat = CATALOG.categories[activeCategoryIndex] || CATALOG.categories[0];
        const getCatCount = (c) => c.questions.reduce((acc, q) => acc + (selectedQuestions.has(q.id) ? 1 : 0), 0);

        app.innerHTML = \`
          <div class="apple-nav">
            <button type="button" class="nav-btn" onclick="setScreen('home')" aria-label="Voltar ao início">‹ Início</button>
            <span class="nav-title">\${searchQuery ? 'BUSCA' : 'EXAME'}</span>
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
              <button type="button" class="nav-btn" data-focus-id="nav-shield" onclick="togglePrivacyShield(true)" title="Ocultar tela (Privacidade)" aria-label="Ocultar tela">\${ICONS.shield}<span class="nav-btn-label">Ocultar</span></button>
              <button type="button" class="nav-btn \${isLowLightMode ? 'nav-btn-active' : ''}" data-focus-id="nav-options" onclick="openSheet('exam-options')" title="Opções de leitura e guia" aria-label="Opções de leitura e guia">\${ICONS.moreVert}</button>
              <span class="nav-badge">\${totalSelected} \${totalSelected === 1 ? 'falta' : 'faltas'}</span>
            </div>
          </div>

          <main class="main-content \${screenAnimClass}" ontouchstart="handleTouchStart(event)" ontouchmove="handleTouchMove(event)" ontouchend="handleTouchEnd(event)">
            <div class="exam-desktop-split">
              <!-- Sidebar de Categorias no Desktop -->
              <div class="exam-sidebar-categories">
                <div class="sidebar-group-label" style="padding-top: 2px;">Decálogo</div>
                \${CATALOG.categories.slice(0, 10).map((c, idx) => {
                  const cnt = getCatCount(c);
                  return \`
                    <button type="button" class="pill-cat \${idx === activeCategoryIndex && !searchQuery ? 'active' : ''}" onclick="setCategory(\${idx})" style="justify-content: space-between;">
                      <span>\${c.title}</span>
                      \${cnt > 0 ? \`<span class="cat-count-dot">\${cnt}</span>\` : ''}
                    </button>
                  \`;
                }).join('')}
                <div class="sidebar-group-label">Vida Cristã</div>
                \${CATALOG.categories.slice(10).map((c, offset) => {
                  const idx = offset + 10;
                  const cnt = getCatCount(c);
                  return \`
                    <button type="button" class="pill-cat \${idx === activeCategoryIndex && !searchQuery ? 'active' : ''}" onclick="setCategory(\${idx})" style="justify-content: space-between;">
                      <span>\${c.title}</span>
                      \${cnt > 0 ? \`<span class="cat-count-dot">\${cnt}</span>\` : ''}
                    </button>
                  \`;
                }).join('')}
              </div>

              <!-- Coluna Principal de Perguntas -->
              <div style="flex: 1; min-width: 0;">
                \${storageWarning ? \`
                  <div class="storage-warning-banner" role="alert">
                    Modo privado detectado: suas seleções permanecem salvas apenas enquanto esta aba estiver aberta.
                  </div>
                \` : ''}

                <!-- Barra de Busca Instantânea (Bear pull-to-focus) -->
                <div id="pull-search-hint" class="pull-search-hint" aria-hidden="true">Solte para buscar no exame</div>
                <div class="search-bar-wrapper">
                  <span class="search-icon">\${ICONS.search}</span>
                  <input 
                    type="text" 
                    id="exam-search" 
                    aria-label="Buscar falta ou mandamento"
                    class="search-input" 
                    placeholder="Buscar falta ou mandamento..." 
                    value="\${escapeHtml(searchQuery)}" 
                    oninput="filterQuestions(this.value)"
                  />
                  <button type="button" id="search-clear-btn" class="search-clear" style="display: \${searchQuery ? 'flex' : 'none'};" onclick="clearSearchInput()" aria-label="Limpar busca">\${ICONS.close}</button>
                </div>

                <!-- Cabeçalho da Etapa Atual (oculto durante busca) -->
                <div id="exam-stage-header" class="\${stageAnimClass}" style="display: \${searchQuery ? 'none' : 'block'};">
                  <div class="category-progress-container">
                    <div class="category-progress-track">
                      <div class="category-progress-bar" style="transform: scaleX(\${(activeCategoryIndex + 1) / CATALOG.categories.length});"></div>
                    </div>
                    <div class="category-progress-meta">
                      <span class="category-progress-text">Etapa \${activeCategoryIndex + 1} de \${CATALOG.categories.length}</span>
                      <span style="font-size: 12px; color: var(--ink-muted);">
                        \${totalSelected > 0 ? \`<span>✓ Salvo neste aparelho</span>\` : \`<span class="mobile-only-hint">Deslize ‹ › para navegar</span><span class="desktop-only-hint">Atalhos: ← → ou / buscar</span>\`}
                      </span>
                    </div>
                  </div>

                  <button type="button" class="stage-index-trigger" onclick="openSheet('category-index')" aria-label="Abrir índice das 14 etapas do exame">
                    <span>\${cat.title}</span>
                    <span style="color: var(--gold); font-size: 12px;">Mudar etapa ▾</span>
                  </button>

                  <div style="margin-bottom: 16px;">
                    <h1 class="exam-cat-heading">\${cat.subtitle}</h1>
                    \${cat.pastoralNote ? \`
                      <div class="card" style="margin-top: 10px; margin-bottom: 0; padding: 12px 14px; border-color: var(--gold-border); background: var(--gold-soft);">
                        <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-primary); line-height: 1.5;">\${cat.pastoralNote}</div>
                      </div>
                    \` : ''}
                  </div>
                </div>

                <!-- Lista Dinâmica (atualizada isoladamente na busca para preservar foco/IME) -->
                <div id="exam-list" class="\${stageAnimClass}">
                  \${renderExamResultsHTML()}
                </div>
              </div>
            </div>
          </main>

          \${totalSelected > 0 ? \`
            <div class="floating-bar \${floatBarAppeared ? 'anim-float-bar-in' : ''}">
              <button type="button" class="btn-primary" onclick="setScreen('confession')">
                <span>No Confessionário (\${totalSelected} \${totalSelected === 1 ? 'falta' : 'faltas'})</span>
                <span>→</span>
              </button>
            </div>
          \` : ''}
        \`;
      } else if (currentScreen === 'confession') {
        const markedList = [];
        CATALOG.categories.forEach(c => {
          c.questions.forEach(q => {
            if (selectedQuestions.has(q.id)) {
              markedList.push({ ...q, categoryTitle: c.title, note: questionNotes[q.id] || '' });
            }
          });
        });
        customSins.forEach(cs => {
          markedList.push({ ...cs, note: questionNotes[cs.id] || '' });
        });

        const greetingText = buildConfessionalGreeting(lastConfessionDate);

        app.innerHTML = \`
          <div class="apple-nav">
            <button type="button" class="nav-btn" onclick="setScreen('exam')" aria-label="Voltar ao exame">‹ Exame</button>
            <span class="nav-title">CONFISSÃO</span>
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
              <button type="button" class="nav-btn" data-focus-id="nav-shield" onclick="togglePrivacyShield(true)" title="Ocultar tela (Privacidade)" aria-label="Ocultar tela">\${ICONS.shield}<span class="nav-btn-label">Ocultar</span></button>
              <button type="button" class="nav-btn \${isLowLightMode ? 'nav-btn-active' : ''}" data-focus-id="nav-options" onclick="openSheet('exam-options')" title="Opções de leitura e guia" aria-label="Opções de leitura e guia">\${ICONS.moreVert}</button>
            </div>
          </div>

          <main class="main-content \${screenAnimClass}">
            <div class="reading-column">
            <h1 class="sr-only">No Confessionário</h1>
            <div style="display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 12px;">
              <span id="wake-lock-status" class="nav-badge" style="display: \${wakeLockActive ? 'inline-flex' : 'none'}; border-color: var(--gold-border); color: var(--gold);">Tela mantida acesa durante a confissão</span>
              \${markedList.length > 0 ? \`
                <button type="button" class="pill-cat" style="min-height: 44px; padding: 8px 14px; font-size: 12.5px;" onclick="jumpToContrition()">Ato de Contrição ↓</button>
              \` : ''}
            </div>
            <!-- Guia Rápido Colapsável: O que dizer ao entrar no confessionário -->
            <details class="confession-guide-collapsible" id="confession-saying-guide" \${(confessionGuideOpen === null ? confessedQuestions.size === 0 : confessionGuideOpen) ? 'open' : ''}>
              <summary onclick="toggleConfessionGuide(!this.parentElement.open)">O que dizer ao entrar no confessionário</summary>
              <div class="prayer-text" style="margin-top: 8px;">
                “\${escapeHtml(greetingText)}”
              </div>
            </details>

            <div style="display: flex; flex-direction: column; margin: 16px 4px 10px; gap: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
                <div>
                  <div class="rubric" style="margin-bottom: 2px;">Pecados a declarar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Toque no item após declará-lo</div>
                </div>
                \${markedList.length > 0 ? (() => {
                  const doneCount = markedList.reduce((acc, item) => acc + (confessedQuestions.has(item.id) ? 1 : 0), 0);
                  return \`<span class="category-progress-text" style="white-space: nowrap;">\${doneCount} de \${markedList.length} declarados</span>\`;
                })() : ''}
              </div>
              \${markedList.length > 0 ? (() => {
                const doneCount = markedList.reduce((acc, item) => acc + (confessedQuestions.has(item.id) ? 1 : 0), 0);
                const ratio = doneCount / markedList.length;
                return \`
                  <div class="category-progress-track" aria-hidden="true">
                    <div class="category-progress-bar" style="transform: scaleX(\${ratio});"></div>
                  </div>
                \`;
              })() : ''}
              <div class="segmented-track" role="group" aria-label="Formato da lista no confessionário">
                <button type="button" data-focus-id="conf-mode-resumo" class="pill-cat \${confessionViewMode === 'resumo' ? 'active' : ''}" aria-pressed="\${confessionViewMode === 'resumo'}" style="font-size: 12.5px;" onclick="setConfessionViewMode('resumo')">Resumo</button>
                <button type="button" data-focus-id="conf-mode-completa" class="pill-cat \${confessionViewMode === 'completa' ? 'active' : ''}" aria-pressed="\${confessionViewMode === 'completa'}" style="font-size: 12.5px;" onclick="setConfessionViewMode('completa')">Completa</button>
              </div>
            </div>

            \${markedList.length === 0 ? \`
              <div class="card" style="text-align: center; padding: 28px 16px;">
                <div style="font-size: 16px; font-weight: 600; color: var(--ink-primary); margin-bottom: 4px;">Nenhum pecado apontado</div>
                <div style="font-size: 13px; color: var(--ink-secondary); margin-bottom: 16px;">Volte ao exame para selecionar as faltas antes de se confessar.</div>
                <button type="button" class="btn-primary" onclick="setScreen('exam')">Voltar ao Exame</button>
              </div>
            \` : ''}

            \${markedList.map(item => {
              const isConfessed = confessedQuestions.has(item.id);
              const isJustConfessed = isConfessed && justToggledQuestionId === item.id;
              const displayText = (confessionViewMode === 'resumo' && item.confessionText) ? item.confessionText : toConfessionStatement(item.text);
              return \`
                <button type="button" class="card card-interactive card-btn \${isConfessed ? 'dimmed' : ''}" data-focus-id="conf-\${item.id}" role="checkbox" aria-checked="\${isConfessed}" onclick="toggleConfessed('\${item.id}')">
                  <div style="display: flex; gap: 12px; align-items: flex-start;">
                    <div class="checkbox \${isConfessed ? 'checked' : ''} \${isJustConfessed ? 'just-checked' : ''}" aria-hidden="true">\${isConfessed ? checkIconSvg() : ''}</div>
                    <div style="flex: 1;">
                      <div class="rubric" style="margin-bottom: 2px;">\${escapeHtml(item.categoryTitle)}</div>
                      <div class="confession-text \${pendingConfessionCrossfade ? 'conf-crossfade' : ''}">\${escapeHtml(displayText)}</div>
                      \${item.id === 'cmd5_q7' ? \`<div style="font-size: calc(12px * var(--text-scale, 1)); color: var(--gold); margin-top: 6px; font-weight: 600;">Apoio gratuito 24h: CVV — ligue 188</div>\` : ''}
                      \${item.note ? \`<div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--gold); margin-top: 4px; font-style: italic;">Nota: \${escapeHtml(item.note)}</div>\` : ''}
                    </div>
                  </div>
                </button>
              \`;
            }).join('')}

            <!-- Conclusão (Editorial) -->
            <div class="editorial-passage-bottom">
              <div class="rubric" style="margin-bottom: 6px;">Ao concluir a acusação</div>
              <div class="prayer-text">
                “Destes pecados e de todos os que por fraqueza não me lembro, peço a Deus perdão e a vós, Padre, a penitência e a absolvição.”
              </div>
            </div>

            <!-- Ato de Contrição -->
            <div id="contrition-section" class="card" style="scroll-margin-top: 76px;">
              <div style="display: flex; flex-direction: column; align-items: flex-start; margin-bottom: 10px; gap: 8px;">
                <span class="rubric" style="margin-bottom: 0;">Ato de Contrição</span>
                <div class="segmented-track">
                  <button type="button" data-focus-id="contrition-breve" class="pill-cat \${contritionFormula === 'breve' ? 'active' : ''}" aria-pressed="\${contritionFormula === 'breve'}" style="font-size: 13px;" onclick="setContritionFormula('breve')">Breve</button>
                  <button type="button" data-focus-id="contrition-tradicional" class="pill-cat \${contritionFormula === 'tradicional' ? 'active' : ''}" aria-pressed="\${contritionFormula === 'tradicional'}" style="font-size: 13px;" onclick="setContritionFormula('tradicional')">Tradicional</button>
                </div>
              </div>
              <div id="contrition-text" class="prayer-text">
                “\${CONTRITION_FORMULAS[contritionFormula] || CONTRITION_FORMULAS.breve}”
              </div>
            </div>

            <button type="button" class="btn-primary" onclick="openSheet('absolution')" style="margin-top: 14px;">
              <span>Recebi a Absolvição</span>
              \${ICONS.cross}
            </button>

            <div style="display: flex; gap: 8px; margin-top: 10px;" class="no-print">
              <button type="button" class="btn-secondary" style="width: 100%; font-size: 13px;" onclick="window.print()">
                \${ICONS.print}
                <span>Imprimir / Guia em Papel (Discreto)</span>
              </button>
            </div>
            </div>
          </main>
        \`;
      } else if (currentScreen === 'peace') {
        const thanks = CATALOG.prayers.find(p => p.id === 'acao-gracas');
        const playAbsolutionIntro = justAbsolved;
        justAbsolved = false;
        const postReminder = readPostConfessionReminder();
        app.innerHTML = \`
          <div class="\${playAbsolutionIntro ? '' : 'peace-settled'}">
          <div class="absolution-bloom" aria-hidden="true"></div>
          <main class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 80vh; text-align: center;">
            <div class="reading-column peace-scene">
              <div class="peace-cross-stage">
                <div class="peace-halo" aria-hidden="true"></div>
                <div class="peace-cross-badge">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path class="peace-cross-v" d="M12 3v18" />
                    <path class="peace-cross-h" d="M7 8h10" />
                  </svg>
                </div>
              </div>
              <h1 class="sacred-title peace-scene-item peace-p-title" style="font-size: 24px; margin-bottom: 8px;">Vá em paz</h1>
              <div class="sacred-motto peace-scene-item peace-p-verse" style="font-size: 16px; margin-bottom: 24px; padding: 0 16px;">
                «\${CATALOG.confessionalDialogue.absolutionVerse}»
              </div>

              <div class="card peace-scene-item peace-p-prayer" style="text-align: left; margin-bottom: 16px;">
                <div class="rubric">\${escapeHtml(thanks.title)}</div>
                <div class="prayer-text">“\${thanks.body}”</div>
              </div>

              <!-- Pós-Confissão: Penitência descartável + Propósito único de emenda -->
              <div class="card peace-scene-item peace-p-prayer" style="text-align: left; margin-bottom: 18px;">
                <div class="rubric" style="color: var(--gold);">Pós-confissão (opcional)</div>
                <label for="post-penance-input" style="display: block; font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 6px;">Penitência recebida</label>
                <input type="text" id="post-penance-input" class="search-input" style="padding: 0 14px; margin-bottom: 12px;" placeholder="Ex.: 1 terço ou Salmo 50" value="\${escapeHtml(postReminder ? postReminder.penance : '')}" oninput="onPostConfessionInput()" />
                <label for="post-resolution-input" style="display: block; font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 6px;">Propósito único de emenda</label>
                <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
                  \${['Responder com calma', 'Guardar silêncio na oração', 'Evitar fofoca'].map(p => \`
                    <button type="button" class="pill-cat purpose-quick-chip \${postReminder && postReminder.resolution === p ? 'active' : ''}" data-purpose="\${escapeHtml(p)}" aria-pressed="\${Boolean(postReminder && postReminder.resolution === p)}" style="min-height: 36px; padding: 6px 12px; font-size: 12px;" onclick="pickPostConfessionPurpose('\${escapeHtml(p)}')">\${escapeHtml(p)}</button>
                  \`).join('')}
                </div>
                <input type="text" id="post-resolution-input" class="search-input" style="padding: 0 14px; margin-bottom: 12px;" placeholder="Um único passo concreto..." value="\${escapeHtml(postReminder ? postReminder.resolution : '')}" oninput="onPostConfessionInput()" />
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  <button type="button" class="btn-secondary" style="flex: 1; min-height: 44px; font-size: 13px;" onclick="savePostConfessionReminder(document.getElementById('post-penance-input').value, document.getElementById('post-resolution-input').value)">Salvar lembrete</button>
                  <button type="button" id="post-complete-btn" class="btn-secondary" style="flex: 1; min-height: 44px; font-size: 13px; display: \${postReminder ? '' : 'none'};" onclick="completePostConfessionReminder()">Penitência cumprida</button>
                </div>
              </div>

              <div class="peace-scene-item peace-p-footer">
                <div style="font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 20px; padding: 0 16px;">
                  ✓ Todos os seus pecados e anotações foram permanentemente destruídos da memória deste aparelho. O lembrete pós-confissão acima é opcional e descartável.
                </div>
                <button type="button" class="btn-primary" onclick="setScreen('home')">
                  Voltar à Paz de Cristo
                </button>
              </div>
            </div>
          </main>
          </div>
        \`;
      }
      justToggledQuestionId = null;
    }

    // Sticky nav scroll edge effect
    window.addEventListener('scroll', () => {
      const nav = document.querySelector('.apple-nav');
      if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8);
    }, { passive: true });

    // Initial Render
    syncPrivacyShieldView();
    applyTextScale();
    applyLowLightMode();
    render();
    checkInstallBanner();
    reportUniqueAppUse();
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, '../docs/index.html'), htmlContent, 'utf8');

// Auto-version Service Worker cache based on generated content + fonts.css
const swPath = path.join(__dirname, '../docs/sw.js');
if (fs.existsSync(swPath)) {
  const fontsCssPath = path.join(__dirname, '../docs/fonts.css');
  const hash = crypto.createHash('sha256')
    .update(htmlContent)
    .update(fs.existsSync(fontsCssPath) ? fs.readFileSync(fontsCssPath) : '')
    .digest('hex')
    .slice(0, 8);
  const nextCacheName = `exame-consciencia-v17-${hash}`;
  const swContent = fs.readFileSync(swPath, 'utf8');
  const updatedSw = swContent.replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = '${nextCacheName}';`);
  if (updatedSw !== swContent) {
    fs.writeFileSync(swPath, updatedSw, 'utf8');
  }
  console.log(`docs/sw.js CACHE_NAME stamped: ${nextCacheName}`);
}
console.log('docs/index.html generated successfully!');
