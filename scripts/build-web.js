const fs = require('fs');
const path = require('path');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/examination_catalog.json'), 'utf8'));

const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Exame de Consciência</title>
  
  <!-- Apple Web App & PWA Meta Tags -->
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="icon" type="image/svg+xml" href="icons/icon.svg">
  <link rel="apple-touch-icon" href="icons/icon.svg">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Exame">
  <meta name="theme-color" content="#000000">
  <meta name="description" content="Aplicativo católico de exame de consciência e preparação para o Sacramento da Confissão. 100% offline e confidencial.">

  <!-- Tipografia Sacra & Apple SF -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

  <style>
    :root {
      --text-scale: 1;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }

    body {
      background: #000000;
      color: #F5F5F4;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", Roboto, sans-serif;
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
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
      background: #000000;
      transition: max-width 0.25s ease;
    }

    /* Tablet & Desktop Dual-Pane Elevation */
    @media (min-width: 768px) {
      .app-viewport {
        max-width: 860px;
        box-shadow: 0 0 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(212, 175, 55, 0.05);
        border-left: 1px solid rgba(255, 255, 255, 0.08);
        border-right: 1px solid rgba(255, 255, 255, 0.08);
      }
      .exam-desktop-split {
        display: grid;
        grid-template-columns: 240px 1fr;
        gap: 22px;
        align-items: start;
        width: 100%;
      }
      .exam-sidebar-categories {
        position: sticky;
        top: 64px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: calc(100vh - 84px);
        overflow-y: auto;
        padding-right: 6px;
      }
      .exam-sidebar-categories .pill-cat {
        width: 100%;
        text-align: left;
        border-radius: 12px;
        padding: 9px 13px;
        font-size: 13px;
      }
      .category-scroll {
        display: none !important;
      }
      .floating-bar {
        max-width: 860px;
      }
    }
    @media (max-width: 767px) {
      .exam-sidebar-categories {
        display: none !important;
      }
    }

    /* Halo suave de oração e recolhimento */
    .sanctuary-halo {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 240px;
      background: radial-gradient(circle at 50% -20%, rgba(245, 245, 244, 0.04), rgba(212, 175, 55, 0.015), transparent 70%);
      pointer-events: none;
      z-index: 1;
    }

    /* Low-Light Candlelight Mode (Modo Círio / Penumbra) */
    body.modo-cirio {
      background: #000000 !important;
      color: #D6D3D1 !important;
    }
    body.modo-cirio .card {
      background: rgba(28, 25, 23, 0.45) !important;
      border-color: rgba(212, 175, 55, 0.15) !important;
      box-shadow: none !important;
    }
    body.modo-cirio .apple-nav {
      background: rgba(0, 0, 0, 0.94) !important;
      border-bottom-color: rgba(212, 175, 55, 0.12) !important;
    }
    body.modo-cirio .body-text, 
    body.modo-cirio .nav-title,
    body.modo-cirio h1, 
    body.modo-cirio h2 {
      color: #E7E5E4 !important;
    }
    body.modo-cirio .rubric {
      color: #B45309 !important;
    }

    /* Sticky Translucent Apple Navigation Bar */
    .apple-nav {
      position: sticky;
      top: 0;
      width: 100%;
      background: rgba(0, 0, 0, 0.78);
      backdrop-filter: blur(28px) saturate(190%);
      -webkit-backdrop-filter: blur(28px) saturate(190%);
      z-index: 50;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding: calc(env(safe-area-inset-top, 0px) + 12px) 18px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .nav-btn {
      background: transparent;
      border: none;
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 500;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
    }
    .nav-btn:active {
      opacity: 0.7;
    }
    .nav-title {
      font-family: 'Cinzel', serif;
      font-size: 13.5px;
      letter-spacing: 1.5px;
      font-weight: 700;
      color: #FFFFFF;
    }
    .nav-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      color: #FFFFFF;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }

    /* Main Scrollable Content Area */
    .main-content {
      flex: 1;
      padding: 18px 18px calc(env(safe-area-inset-bottom, 0px) + 90px);
      z-index: 10;
      position: relative;
    }

    /* Apple Glass Cards */
    .card {
      background: rgba(20, 20, 24, 0.72);
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-top: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 20px;
      padding: 16px;
      margin-bottom: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      transition: transform 0.15s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease;
    }
    .card-interactive:active {
      transform: scale(0.98);
    }
    .card-highlighted {
      border-color: #FFFFFF;
      border-top-color: #FFFFFF;
      background: rgba(32, 32, 38, 0.88);
    }

    /* Typography */
    .sacred-title {
      font-family: 'Cinzel', serif;
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 2px;
      color: #FFFFFF;
      text-align: center;
      margin-bottom: 4px;
    }
    .sacred-motto {
      font-family: 'EB Garamond', serif;
      font-style: italic;
      font-size: 13.5px;
      color: #A8A29E;
      text-align: center;
      margin-bottom: 18px;
    }
    .rubric {
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #A8A29E;
      margin-bottom: 4px;
    }
    .body-text {
      font-size: calc(14.5px * var(--text-scale, 1));
      color: #E7E5E4;
      line-height: 1.52;
    }

    /* Apple Search Bar */
    .search-bar-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      margin-bottom: 14px;
      width: 100%;
    }
    .search-input {
      width: 100%;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 9px 34px 9px 34px;
      font-size: calc(14px * var(--text-scale, 1));
      color: #FFFFFF;
      outline: none;
      transition: all 0.2s ease;
      font-family: inherit;
    }
    .search-input:focus {
      border-color: rgba(212, 175, 55, 0.5);
      background: rgba(255, 255, 255, 0.09);
      box-shadow: 0 0 16px rgba(212, 175, 55, 0.15);
    }
    .search-icon {
      position: absolute;
      left: 11px;
      font-size: 13px;
      color: #78716C;
      pointer-events: none;
    }
    .search-clear {
      position: absolute;
      right: 10px;
      background: rgba(255, 255, 255, 0.12);
      border: none;
      border-radius: 50%;
      width: 18px;
      height: 18px;
      font-size: 11px;
      color: #A8A29E;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .cross-badge {
      width: 44px;
      height: 44px;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      color: #FFFFFF;
      margin: 4px auto 14px;
    }

    /* Apple Action Buttons */
    .btn-primary {
      width: 100%;
      background: #FFFFFF;
      color: #000000;
      border: 1px solid #FFFFFF;
      border-radius: 16px;
      padding: 16px;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: 0.2px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
      transition: transform 0.12s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.15s ease;
      user-select: none;
    }
    .btn-primary:active {
      transform: scale(0.975);
      background: #E5E5E4;
    }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      color: #FFFFFF;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 14px;
      padding: 14px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      width: 100%;
      transition: transform 0.12s ease;
    }
    .btn-secondary:active {
      transform: scale(0.975);
    }

    /* Horizontal Category Segmented Scroller */
    .category-scroll {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 12px;
      margin: 0 -18px 14px -18px;
      padding-left: 18px;
      padding-right: 18px;
      scrollbar-width: none;
    }
    .category-scroll::-webkit-scrollbar {
      display: none;
    }
    .pill-cat {
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.10);
      color: #A8A29E;
      border-radius: 999px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      cursor: pointer;
      flex-shrink: 0;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      user-select: none;
    }
    .pill-cat:active {
      transform: scale(0.96);
    }
    .pill-cat.active {
      background: #FFFFFF;
      color: #000000;
      font-weight: 600;
      border-color: #FFFFFF;
      box-shadow: 0 2px 10px rgba(255, 255, 255, 0.25);
    }

    /* Category Progress Stepper */
    .category-progress-container {
      width: 100%;
      margin-bottom: 12px;
    }
    .category-progress-track {
      width: 100%;
      height: 3px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 2px;
      overflow: hidden;
    }
    .category-progress-bar {
      height: 100%;
      background: linear-gradient(90deg, #D4AF37, #F59E0B);
      border-radius: 2px;
      transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .category-progress-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 5px;
    }
    .category-progress-text {
      font-size: 11px;
      font-weight: 600;
      color: #A8A29E;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    /* Question Item Row with Checkbox */
    .question-row {
      display: flex;
      align-items: flex-start;
      gap: 13px;
      cursor: pointer;
      user-select: none;
    }
    .checkbox {
      width: 22px;
      height: 22px;
      border-radius: 7px;
      border: 1.8px solid #52525B;
      background: rgba(255, 255, 255, 0.05);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 2px;
      transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .checkbox.checked {
      background: #FFFFFF;
      border-color: #FFFFFF;
      color: #000000;
      animation: checkBounce 0.28s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .checkbox.checked::after {
      content: '✓';
      color: #000000;
      font-weight: 700;
      font-size: 13px;
    }
    @keyframes checkBounce {
      0% { transform: scale(0.7); }
      50% { transform: scale(1.18); }
      100% { transform: scale(1); }
    }

    /* Note Context Field */
    .note-box {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .note-input {
      width: 100%;
      background: rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 10px;
      padding: 8px 12px;
      color: #FFFFFF;
      font-size: 13px;
      outline: none;
    }
    .quick-freq-row {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    .quick-freq-pill {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #A8A29E;
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 8px;
      cursor: pointer;
    }
    .quick-freq-pill:active {
      background: #FFFFFF;
      color: #000000;
    }

    /* Floating Bottom Action Bar */
    .floating-bar {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
      width: 100%;
      max-width: 480px;
      padding: 0 18px;
      z-index: 45;
      pointer-events: none;
    }
    .floating-bar button {
      pointer-events: auto;
    }

    /* Confessional Veiled Dim */
    .dimmed {
      opacity: 0.25 !important;
      text-decoration: line-through;
      transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* Apple Bottom Sheet Modal */
    .sheet-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 100;
      display: none;
      align-items: flex-end;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .sheet-overlay.active {
      display: flex;
      opacity: 1;
    }
    .sheet-card {
      width: 100%;
      max-width: 480px;
      background: #141418;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 28px 28px 0 0;
      padding: 14px 20px calc(env(safe-area-inset-bottom, 0px) + 24px);
      transform: translateY(100%);
      transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.7);
    }
    .sheet-overlay.active .sheet-card {
      transform: translateY(0);
    }
    .sheet-grabber {
      width: 38px;
      height: 5px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.35);
      margin: 0 auto 16px;
    }
    /* Smart PWA Install Banner */
    .install-banner {
      position: fixed;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 14px);
      left: 50%;
      transform: translateX(-50%);
      width: calc(100% - 32px);
      max-width: 440px;
      background: rgba(18, 18, 22, 0.95);
      backdrop-filter: blur(28px) saturate(180%);
      -webkit-backdrop-filter: blur(28px) saturate(180%);
      border: 1px solid rgba(212, 175, 55, 0.35);
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.85), 0 0 24px rgba(212, 175, 55, 0.12);
      border-radius: 20px;
      padding: 10px 14px;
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
      gap: 10px;
    }
    .install-banner-left {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
    }
    .install-banner-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: linear-gradient(135deg, #1C1917, #000);
      border: 1px solid rgba(212, 175, 55, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #D4AF37;
      font-size: 17px;
      flex-shrink: 0;
    }
    .install-banner-title {
      font-size: 13.5px;
      font-weight: 600;
      color: #FFFFFF;
    }
    .install-banner-sub {
      font-size: 11px;
      color: #A8A29E;
    }
    .install-banner-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn-install-cta {
      background: #D4AF37;
      color: #000;
      border: none;
      border-radius: 999px;
      padding: 6px 13px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn-install-dismiss {
      background: transparent;
      border: none;
      color: #78716C;
      font-size: 15px;
      padding: 4px;
      cursor: pointer;
    }

    /* Sacred Privacy Shield Overlay */
    .privacy-shield {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.95);
      backdrop-filter: blur(36px) saturate(140%);
      -webkit-backdrop-filter: blur(36px) saturate(140%);
      z-index: 250;
      display: none;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .privacy-shield.active {
      display: flex;
      opacity: 1;
    }
    .privacy-shield-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 24px;
      max-width: 320px;
    }
    .privacy-cross {
      width: 58px;
      height: 58px;
      border-radius: 29px;
      background: rgba(212, 175, 55, 0.08);
      border: 1px solid rgba(212, 175, 55, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #D4AF37;
      font-size: 26px;
      margin-bottom: 16px;
      box-shadow: 0 0 25px rgba(212, 175, 55, 0.15);
    }

    /* Discreet Paper Guide / Print Stylesheet */
    @media print {
      body {
        background: #FFFFFF !important;
        color: #000000 !important;
        font-family: 'EB Garamond', Georgia, serif !important;
        padding: 0 !important;
      }
      .sanctuary-halo,
      .apple-nav,
      .floating-bar,
      #install-banner,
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
        background: #FFFFFF !important;
        box-shadow: none !important;
        border: none !important;
      }
      .card {
        background: #FFFFFF !important;
        border: 1px solid #D6D3D1 !important;
        color: #000000 !important;
        box-shadow: none !important;
        page-break-inside: avoid;
        margin-bottom: 10px !important;
      }
      .body-text, .nav-title, h1, h2, div, span {
        color: #000000 !important;
      }
      .rubric {
        color: #78716C !important;
      }
      .print-only {
        display: block !important;
      }
    }
    @media screen {
      .print-only {
        display: none !important;
      }
    }
  </style>
</head>
<body>

  <div class="sanctuary-halo"></div>

  <div class="app-viewport" id="app">
    <!-- Screen View Injected Dynamically -->
  </div>

  <!-- Sacred Privacy Shield Overlay -->
  <div id="privacy-shield" class="privacy-shield" onclick="togglePrivacyShield(false)">
    <div class="privacy-shield-content" onclick="event.stopPropagation()">
      <div class="privacy-cross">✝</div>
      <div class="sacred-title" style="font-size: 19px; margin-bottom: 6px;">EM RECOLHIMENTO</div>
      <div class="sacred-motto" style="font-size: 14px; margin-bottom: 18px;">«Dominus custodiat te ab omni malo»</div>
      <div style="font-size: 12.5px; color: #A8A29E; line-height: 1.5; margin-bottom: 22px;">
        Sua preparação sacramental está segura e oculta aos olhares ao redor.
      </div>
      <button class="btn-primary" style="padding: 11px 24px;" onclick="togglePrivacyShield(false)">
        Toque para Reabrir
      </button>
    </div>
  </div>

  <!-- Smart PWA Install Banner -->
  <div id="install-banner" class="install-banner" style="display: none;">
    <div class="install-banner-inner">
      <div class="install-banner-left" onclick="openInstallGuide()">
        <div class="install-banner-icon">✝</div>
        <div>
          <div class="install-banner-title">Instalar Aplicativo</div>
          <div class="install-banner-sub">100% offline & tela cheia</div>
        </div>
      </div>
      <div class="install-banner-actions">
        <button class="btn-install-cta" onclick="openInstallGuide()">Como Instalar</button>
        <button class="btn-install-dismiss" onclick="dismissInstallBanner()" aria-label="Fechar">✕</button>
      </div>
    </div>
  </div>

  <!-- Apple Sheet Modal -->
  <div class="sheet-overlay" id="sheet-modal" onclick="closeSheet(event)">
    <div class="sheet-card" onclick="event.stopPropagation()">
      <div class="sheet-grabber"></div>
      <div id="sheet-content"></div>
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

    // State Management
    let currentScreen = 'home'; // 'home' | 'exam' | 'confession' | 'peace'
    let selectedQuestions = new Set();
    let questionNotes = {};
    let customSins = [];
    let confessedQuestions = new Set();
    let activeCategoryIndex = 0;
    let lastConfessionDate = localStorage.getItem('last_confession_date') || null;
    let textSizeMultiplier = parseFloat(localStorage.getItem('text_size_multiplier')) || 1.0;
    let searchQuery = '';

    function applyTextScale() {
      document.documentElement.style.setProperty('--text-scale', textSizeMultiplier.toString());
    }

    function adjustFontSize(delta) {
      triggerHaptic('light');
      if (typeof delta === 'number') {
        textSizeMultiplier = Math.min(1.4, Math.max(0.85, textSizeMultiplier + delta));
      } else {
        if (textSizeMultiplier < 1.1) textSizeMultiplier = 1.18;
        else if (textSizeMultiplier < 1.28) textSizeMultiplier = 1.35;
        else textSizeMultiplier = 1.0;
      }
      localStorage.setItem('text_size_multiplier', textSizeMultiplier.toFixed(2));
      applyTextScale();
      render();
    }

    function filterQuestions(query) {
      searchQuery = query || '';
      render();
      const el = document.getElementById('exam-search');
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }

    // Load saved session if exists
    try {
      const saved = localStorage.getItem('confession_draft');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.selected) selectedQuestions = new Set(parsed.selected);
        if (parsed.notes) questionNotes = parsed.notes;
        if (parsed.custom) customSins = parsed.custom;
      }
    } catch (e) {}

    function saveSession() {
      try {
        localStorage.setItem('confession_draft', JSON.stringify({
          selected: Array.from(selectedQuestions),
          notes: questionNotes,
          custom: customSins
        }));
      } catch (e) {}
    }

    function formatDaysSince(dateStr) {
      if (!dateStr) return 'Nenhuma confissão registrada';
      const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
      if (days === 0) return 'Hoje';
      if (days === 1) return 'Ontem (há 1 dia)';
      return 'Há ' + days + ' dias';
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
      localStorage.setItem('pwa_install_dismissed', 'true');
    }

    function checkInstallBanner() {
      const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
      const dismissed = localStorage.getItem('pwa_install_dismissed') === 'true';
      const banner = document.getElementById('install-banner');
      if (banner) {
        if (!isStandalone && !dismissed) {
          banner.style.display = 'block';
        } else {
          banner.style.display = 'none';
        }
      }
    }

    // Sacred Privacy Shield State & Event Listeners
    let isShieldActive = false;

    function togglePrivacyShield(force) {
      const shield = document.getElementById('privacy-shield');
      if (!shield) return;
      if (typeof force === 'boolean') {
        isShieldActive = force;
      } else {
        isShieldActive = !isShieldActive;
      }
      if (isShieldActive) {
        shield.classList.add('active');
      } else {
        shield.classList.remove('active');
      }
    }

    // Auto-Conceal on app switch or screen lock (App Switcher Protection)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (currentScreen === 'exam' || currentScreen === 'confession')) {
        togglePrivacyShield(true);
      }
    });

    window.addEventListener('blur', () => {
      if (currentScreen === 'exam' || currentScreen === 'confession') {
        togglePrivacyShield(true);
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

    function setCategory(idx) {
      activeCategoryIndex = idx;
      triggerHaptic('light');
      render();
      setTimeout(() => {
        const activePill = document.querySelector('.pill-cat.active');
        if (activePill && typeof activePill.scrollIntoView === 'function') {
          activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }, 20);
    }

    function nextCategory() {
      if (activeCategoryIndex < CATALOG.categories.length - 1) {
        setCategory(activeCategoryIndex + 1);
      }
    }

    function prevCategory() {
      if (activeCategoryIndex > 0) {
        setCategory(activeCategoryIndex - 1);
      }
    }

    // Touch gesture state for horizontal swipe navigation between categories
    let touchStartX = 0;
    let touchStartY = 0;

    function handleTouchStart(e) {
      if (!e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }

    function handleTouchEnd(e) {
      if (currentScreen !== 'exam' || searchQuery) return;
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const deltaX = e.changedTouches[0].clientX - touchStartX;
      const deltaY = e.changedTouches[0].clientY - touchStartY;

      // Minimum swipe distance of 45px and predominantly horizontal (deltaX > 1.4 * deltaY)
      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
        if (deltaX < 0) {
          nextCategory();
        } else {
          prevCategory();
        }
      }
    }

    // Screen Wake Lock API for Confessional Screen
    let confessionWakeLock = null;

    async function requestConfessionWakeLock() {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
        try {
          confessionWakeLock = await navigator.wakeLock.request('screen');
          confessionWakeLock.addEventListener('release', () => {
            confessionWakeLock = null;
          });
        } catch (err) {}
      }
    }

    function releaseConfessionWakeLock() {
      if (confessionWakeLock !== null) {
        try {
          confessionWakeLock.release();
        } catch (e) {}
        confessionWakeLock = null;
      }
    }

    // Low-Light Candlelight Mode (Modo Círio)
    let isLowLightMode = localStorage.getItem('low_light_mode') === 'true';

    function toggleLowLightMode() {
      triggerHaptic('light');
      isLowLightMode = !isLowLightMode;
      localStorage.setItem('low_light_mode', isLowLightMode.toString());
      applyLowLightMode();
      render();
    }

    function applyLowLightMode() {
      if (isLowLightMode) {
        document.body.classList.add('modo-cirio');
      } else {
        document.body.classList.remove('modo-cirio');
      }
    }

    function setScreen(screen) {
      if (currentScreen === 'confession' && screen !== 'confession') {
        releaseConfessionWakeLock();
      }
      currentScreen = screen;
      if (currentScreen === 'confession') {
        requestConfessionWakeLock();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
    }

    // Desktop Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      // Don't trigger shortcuts if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        if (e.key === 'Escape') {
          document.activeElement.blur();
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        if (currentScreen === 'exam') nextCategory();
      } else if (e.key === 'ArrowLeft') {
        if (currentScreen === 'exam') prevCategory();
      } else if (e.key === 'Escape') {
        closeSheet();
        togglePrivacyShield(false);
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
      if (selectedQuestions.has(qId)) {
        selectedQuestions.delete(qId);
      } else {
        selectedQuestions.add(qId);
      }
      saveSession();
      render();
    }

    function updateNote(qId, text) {
      questionNotes[qId] = text;
      saveSession();
    }

    function setQuickFreq(qId, freq) {
      triggerHaptic('light');
      const curr = questionNotes[qId] || '';
      questionNotes[qId] = curr ? freq + ' — ' + curr : freq;
      saveSession();
      render();
    }

    // Act of Contrition Formulas
    let contritionFormula = localStorage.getItem('contrition_formula') || 'breve';

    const CONTRITION_FORMULAS = {
      breve: "Senhor, me arrependo de todo o coração de vos ter ofendido, porque sois bom e amável. Prometo, com ajuda da vossa graça, esforçar-me para não mais pecar. Meu Jesus, misericórdia.",
      tradicional: "Senhor meu Jesus Cristo, Deus e homem verdadeiro, Criador e Redentor meu: por serdes Vós quem sois, sumamente bom e digno de ser amado sobre todas as coisas, e porque Vos amo e estimo, pesa-me, Senhor, de todo o meu coração, de Vos ter ofendido; pesa-me também de ter perdido o céu e merecido o inferno; e proponho firmemente, ajudado com os auxílios de Vossa divina graça, emendar-me e nunca mais Vos tornar a ofender. Espero alcançar o perdão de minhas culpas pela Vossa infinita misericórdia. Amém."
    };

    function setContritionFormula(formula) {
      triggerHaptic('light');
      contritionFormula = formula;
      localStorage.setItem('contrition_formula', formula);
      render();
    }

    function addCustomSin(text) {
      const trimmed = (text || '').trim();
      if (!trimmed) return;
      triggerHaptic('medium');
      const newSin = {
        id: 'custom_' + Date.now(),
        text: trimmed,
        categoryTitle: 'Falta Pessoal',
        isCustom: true
      };
      customSins.push(newSin);
      saveSession();
      render();
    }

    function removeCustomSin(id) {
      triggerHaptic('light');
      customSins = customSins.filter(s => s.id !== id);
      delete questionNotes[id];
      confessedQuestions.delete(id);
      saveSession();
      render();
    }

    function toggleConfessed(qId) {
      triggerHaptic('medium');
      if (confessedQuestions.has(qId)) {
        confessedQuestions.delete(qId);
      } else {
        confessedQuestions.add(qId);
      }
      render();
    }

    function openSheet(type) {
      const overlay = document.getElementById('sheet-modal');
      const content = document.getElementById('sheet-content');

      if (type === 'steps') {
        const rawSteps = CATALOG.confessionGuide;
        const steps = Array.isArray(rawSteps) ? rawSteps : (rawSteps.conditions || []);
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">GUIA DO PENITENTE</div>
            <div style="font-family: 'Cinzel', serif; font-size: 17px; font-weight: 700;">Os 5 Passos da Boa Confissão</div>
          </div>
          <div style="max-height: 60vh; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 12px;">
            \${steps.map(s => \`
              <div style="display: flex; gap: 12px; align-items: flex-start;">
                <div style="width: 26px; height: 26px; border-radius: 13px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0;">\${s.number}</div>
                <div>
                  <div style="font-size: 14.5px; font-weight: 600; color: #FFF; margin-bottom: 2px;">\${s.title}</div>
                  <div style="font-size: 13px; color: #A8A29E; line-height: 1.45;">\${s.description}</div>
                </div>
              </div>
            \`).join('')}
          </div>
          <button class="btn-primary" onclick="closeSheet()">Compreendi</button>
        \`;
      } else if (type === 'prayers') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">LITURGIA TRADICIONAL</div>
            <div style="font-family: 'Cinzel', serif; font-size: 18px; font-weight: 700;">Orações do Breviário</div>
            <div style="font-size: 12.5px; color: #A8A29E; margin-top: 3px;">Orações da Igreja para preparação e recolhimento</div>
          </div>
          <div style="max-height: 60vh; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 14px;">
            \${CATALOG.prayers.map(p => \`
              <div class="card" style="margin: 0; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);">
                <div class="rubric" style="color: #D4AF37;">\${p.title.toUpperCase()}</div>
                \${p.subtitle ? \`<div style="font-size: 12px; color: #A8A29E; margin-bottom: 6px;">\${p.subtitle}</div>\` : ''}
                <div style="font-family: 'EB Garamond', serif; font-size: 14.5px; font-style: italic; color: #FFF; line-height: 1.55; white-space: pre-line;">
                  \${p.body}
                </div>
              </div>
            \`).join('')}
          </div>
          <button class="btn-primary" onclick="closeSheet()">Fechar</button>
        \`;
      } else if (type === 'adjust-date') {
        const currentDays = lastConfessionDate
          ? Math.max(0, Math.floor((Date.now() - new Date(lastConfessionDate).getTime()) / 86400000))
          : '';
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">REGISTRO SACRAMENTAL</div>
            <div style="font-family: 'Cinzel', serif; font-size: 17px; font-weight: 700;">Data da Última Confissão</div>
            <div style="font-size: 13px; color: #A8A29E; margin-top: 4px;">Há quantos dias aproximadamente você se confessou?</div>
          </div>
          <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-bottom: 16px;">
            \${[0, 7, 14, 30, 60, 90, 180].map(d => \`
              <button class="pill-cat" onclick="saveManualDays(\${d})">\${d === 0 ? 'Hoje' : d + ' dias'}</button>
            \`).join('')}
          </div>
          <div style="margin-bottom: 16px;">
            <div style="font-size: 12.5px; color: #A8A29E; margin-bottom: 8px; text-align: left;">Ou informe a quantidade exata de dias:</div>
            <div style="display: flex; gap: 8px;">
              <input
                type="number"
                id="manual-days-input"
                class="search-input"
                style="padding-left: 14px; font-size: 14px;"
                min="0"
                max="36500"
                step="1"
                inputmode="numeric"
                placeholder="Ex: 19"
                value="\${currentDays}"
                onkeydown="if(event.key==='Enter'){submitManualDays();}"
              />
              <button class="btn-primary" style="width: auto; padding: 0 18px; font-size: 13px; white-space: nowrap;" onclick="submitManualDays()">Salvar</button>
            </div>
            <div id="manual-days-error" style="display: none; font-size: 12px; color: #EF4444; margin-top: 6px; text-align: left;">Informe um número inteiro de 0 a 36500 dias.</div>
          </div>
          <button class="btn-secondary" onclick="clearConfessionDate()">Limpar registro</button>
        \`;
      } else if (type === 'absolution') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 18px;">
            <div class="rubric">SACRAMENTO DA PENITÊNCIA</div>
            <div style="font-family: 'Cinzel', serif; font-size: 19px; font-weight: 700; margin-bottom: 6px;">Receber a Absolvição?</div>
            <div style="font-size: 13.5px; color: #A8A29E; line-height: 1.5; padding: 0 8px;">
              O sacerdote concedeu a absolvição sacramental? Seus pecados e anotações serão destruídos da memória, preservando apenas a data de hoje.
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button class="btn-secondary" style="flex: 1;" onclick="closeSheet()">Ainda não</button>
            <button class="btn-primary" style="flex: 1;" onclick="confirmAbsolution()">Sim, Fui Absolvido</button>
          </div>
        \`;
      } else if (type === 'install-guide') {
        content.innerHTML = \`
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">APLICATIVO NATIVO PWA</div>
            <div style="font-family: 'Cinzel', serif; font-size: 18px; font-weight: 700;">Instalar na Tela Inicial</div>
            <div style="font-size: 12.5px; color: #A8A29E; margin-top: 3px;">Use em tela cheia, sem barra do navegador e 100% offline</div>
          </div>

          <!-- Tabs iOS / Android -->
          <div style="display: flex; gap: 8px; justify-content: center; margin-bottom: 16px;">
            <button class="pill-cat \${currentInstallOS === 'ios' ? 'active' : ''}" onclick="openInstallGuide('ios')">
               iPhone (iOS Safari)
            </button>
            <button class="pill-cat \${currentInstallOS === 'android' ? 'active' : ''}" onclick="openInstallGuide('android')">
              🤖 Android (Chrome)
            </button>
          </div>

          \${currentInstallOS === 'ios' ? \`
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
              <div class="card" style="margin: 0; background: rgba(255,255,255,0.04); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #38BDF8; flex-shrink: 0;">⎋</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: #FFF;">1. Toque em Compartilhar</div>
                  <div style="font-size: 12px; color: #A8A29E;">No Safari do iPhone, toque no botão Compartilhar (o ícone de quadrado com seta para cima na barra inferior).</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: rgba(255,255,255,0.04); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #F59E0B; flex-shrink: 0;">⊞</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: #FFF;">2. Adicionar à Tela de Início</div>
                  <div style="font-size: 12px; color: #A8A29E;">Role para baixo no menu e toque na opção "Adicionar à Tela de Início".</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: rgba(255,255,255,0.04); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #10B981; flex-shrink: 0;">✓</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: #FFF;">3. Confirmar e Usar</div>
                  <div style="font-size: 12px; color: #A8A29E;">Toque em "Adicionar" no topo direito. Pronto! O app abrirá como aplicativo nativo em tela cheia.</div>
                </div>
              </div>
            </div>
          \` : \`
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
              <div class="card" style="margin: 0; background: rgba(255,255,255,0.04); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #38BDF8; flex-shrink: 0;">⋮</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: #FFF;">1. Menu do Navegador</div>
                  <div style="font-size: 12px; color: #A8A29E;">No Google Chrome do Android, toque no menu de 3 pontinhos no canto superior.</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: rgba(255,255,255,0.04); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #F59E0B; flex-shrink: 0;">⬇</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: #FFF;">2. Instalar Aplicativo</div>
                  <div style="font-size: 12px; color: #A8A29E;">Toque em "Instalar aplicativo" ou "Adicionar à tela inicial".</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: rgba(255,255,255,0.04); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center; font-size: 20px; color: #10B981; flex-shrink: 0;">✓</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: #FFF;">3. Confirmar</div>
                  <div style="font-size: 12px; color: #A8A29E;">Confirme a instalação. O ícone aparecerá na sua tela inicial funcionando offline.</div>
                </div>
              </div>
            </div>
          \`}

          <button class="btn-primary" onclick="closeSheet()">Compreendi</button>
        \`;
      }

      overlay.classList.add('active');
    }

    function closeSheet() {
      document.getElementById('sheet-modal').classList.remove('active');
    }

    function saveManualDays(days) {
      triggerHaptic('light');
      const targetDate = new Date(Date.now() - days * 86400000).toISOString();
      lastConfessionDate = targetDate;
      localStorage.setItem('last_confession_date', targetDate);
      closeSheet();
      render();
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
      localStorage.removeItem('last_confession_date');
      closeSheet();
      render();
    }

    function confirmAbsolution() {
      triggerHaptic('sacred');
      closeSheet();
      selectedQuestions.clear();
      questionNotes = {};
      customSins = [];
      confessedQuestions.clear();
      localStorage.removeItem('confession_draft');
      const now = new Date().toISOString();
      lastConfessionDate = now;
      localStorage.setItem('last_confession_date', now);
      setScreen('peace');
    }

    function render() {
      const app = document.getElementById('app');
      const totalSelected = selectedQuestions.size + customSins.length;

      if (currentScreen === 'home') {
        const prayer = CATALOG.prayers.find(p => p.id === 'espirito-santo');
        app.innerHTML = \`
          <div class="apple-nav">
            <span class="rubric" style="font-size: 10.5px;">SACRAMENTO</span>
            <span class="nav-title">EXAME DE CONSCIÊNCIA</span>
            <span style="width: 24px;"></span>
          </div>

          <div class="main-content">
            <div class="cross-badge">†</div>
            <div class="sacred-title">EXAME DE CONSCIÊNCIA</div>
            <div class="sacred-motto">«Cor contritum et humiliatum, Deus, non despicies»</div>

            <!-- Card da Última Confissão -->
            <div class="card card-interactive" onclick="openSheet('adjust-date')">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                <span class="rubric">ÚLTIMA CONFISSÃO</span>
                <span style="font-size: 11px; padding: 3px 9px; border-radius: 999px; background: rgba(255,255,255,0.08); color: #FFF; font-weight: 600;">Ajustar</span>
              </div>
              <div style="font-size: 17px; font-weight: 600; color: #FFF; margin-bottom: 2px;">
                \${formatDaysSince(lastConfessionDate)}
              </div>
              <div style="font-size: 12px; color: #A8A29E;">
                \${lastConfessionDate ? 'Tempo oportuno para recolhimento e reconciliação' : 'Toque em ajustar para informar a data aproximada'}
              </div>
            </div>

            <!-- Os 5 Passos da Boa Confissão -->
            <div class="card card-interactive" onclick="openSheet('steps')">
              <div class="rubric">GUIA DO PENITENTE</div>
              <div style="font-size: 15.5px; font-weight: 600; color: #FFF; margin-bottom: 4px;">Os 5 Passos da Boa Confissão</div>
              <div style="font-size: 12.5px; color: #A8A29E; line-height: 1.45;">
                1. Exame · 2. Dor / Contrição · 3. Propósito firme · 4. Confissão oral · 5. Penitência.
              </div>
            </div>

            <!-- Como Instalar no Celular PWA -->
            <div class="card card-interactive" onclick="openInstallGuide()" style="border-left: 3px solid #D4AF37;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div class="rubric" style="margin-bottom: 2px;">TELA INICIAL & OFFLINE</div>
                  <div style="font-weight: 600; font-size: 15px; color: #FFF;">Como Instalar no Celular</div>
                  <div style="font-size: 12px; color: #A8A29E; margin-top: 2px;">Adicione ao iPhone ou Android para usar em tela cheia</div>
                </div>
                <span style="font-size: 22px; color: #D4AF37;">📲</span>
              </div>
            </div>

            <!-- Oração ao Espírito Santo -->
            <div class="card">
              <div class="rubric">\${prayer.title.toUpperCase()}</div>
              <div style="font-family: 'EB Garamond', serif; font-size: 14.5px; font-style: italic; color: #E7E5E4; line-height: 1.55;">
                “\${prayer.body}”
              </div>
            </div>

            <!-- Orações Tradicionais do Breviário -->
            <div class="card card-interactive" onclick="openSheet('prayers')">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div class="rubric" style="margin-bottom: 2px;">LITURGIA & RECOLHIMENTO</div>
                  <div style="font-weight: 600; font-size: 15px; color: #FFF;">Orações Tradicionais</div>
                  <div style="font-size: 12px; color: #A8A29E; margin-top: 2px;">Santo Tomás de Aquino, Salmo 50 (Miserere) e mais</div>
                </div>
                <span style="font-size: 20px; color: #D4AF37;">📜</span>
              </div>
            </div>

            <!-- Ações -->
            <button class="btn-primary" onclick="setScreen('exam')" style="margin-top: 14px;">
              <span>\${totalSelected > 0 ? 'Continuar Exame de Consciência' : 'Iniciar Exame de Consciência'}</span>
              <span>→</span>
            </button>

            \${totalSelected > 0 ? \`
              <button class="btn-secondary" onclick="setScreen('confession')" style="margin-top: 10px;">
                No Confessionário (\${totalSelected} \${totalSelected === 1 ? 'pecado apontado' : 'pecados apontados'})
              </button>
            \` : ''}

            <div style="text-align: center; margin-top: 24px; font-size: 11.5px; color: #78716C; line-height: 1.5;">
              🔒 100% offline e sigiloso. Seus apontamentos são destruídos assim que você recebe a absolvição.
            </div>
          </div>
        \`;
      } else if (currentScreen === 'exam') {
        const cat = CATALOG.categories[activeCategoryIndex] || CATALOG.categories[0];
        
        let questionsToDisplay = [];
        if (searchQuery) {
          const qLower = searchQuery.toLowerCase();
          CATALOG.categories.forEach(c => {
            c.questions.forEach(q => {
              if (q.text.toLowerCase().includes(qLower) || c.title.toLowerCase().includes(qLower)) {
                questionsToDisplay.push({ ...q, categoryTitle: c.title });
              }
            });
          });
        } else {
          questionsToDisplay = cat.questions;
        }

        app.innerHTML = \`
          <div class="apple-nav">
            <button class="nav-btn" onclick="setScreen('home')">‹ Início</button>
            <span class="nav-title">\${searchQuery ? 'BUSCA DE FALTAS' : cat.title.toUpperCase()}</span>
            <div style="display: flex; align-items: center; gap: 6px;">
              <button class="nav-btn" onclick="adjustFontSize()" title="Tamanho do Texto" style="padding: 4px 7px; font-size: 13px; font-weight: 700;">A±</button>
              <button class="nav-btn" onclick="togglePrivacyShield(true)" title="Ocultar tela (Privacidade)" style="padding: 4px 7px; font-size: 15px;">🛡</button>
              <span class="nav-badge">\${totalSelected} Faltas</span>
            </div>
          </div>

          <div class="main-content" ontouchstart="handleTouchStart(event)" ontouchend="handleTouchEnd(event)">
            <div class="exam-desktop-split">
              <!-- Sidebar de Categorias no Desktop -->
              <div class="exam-sidebar-categories">
                <div class="rubric" style="padding-left: 6px; margin-bottom: 6px;">EXAME (\${CATALOG.categories.length})</div>
                \${CATALOG.categories.map((c, idx) => \`
                  <button class="pill-cat \${idx === activeCategoryIndex && !searchQuery ? 'active' : ''}" onclick="setCategory(\${idx})">
                    \${c.title}
                  </button>
                \`).join('')}
              </div>

              <!-- Coluna Principal de Perguntas -->
              <div style="flex: 1; min-width: 0;">
                <!-- Barra de Busca Instantânea -->
                <div class="search-bar-wrapper">
              <span class="search-icon">🔍</span>
              <input 
                type="text" 
                id="exam-search" 
                class="search-input" 
                placeholder="Buscar falta ou mandamento..." 
                value="\${searchQuery}" 
                oninput="filterQuestions(this.value)"
              />
              \${searchQuery ? \`<button class="search-clear" onclick="filterQuestions('')">✕</button>\` : ''}
            </div>

            <!-- Indicador de Progresso de Categorias -->
            \${!searchQuery ? \`
              <div class="category-progress-container">
                <div class="category-progress-track">
                  <div class="category-progress-bar" style="width: \${((activeCategoryIndex + 1) / CATALOG.categories.length) * 100}%;"></div>
                </div>
                <div class="category-progress-meta">
                  <span class="category-progress-text">Etapa \${activeCategoryIndex + 1} de \${CATALOG.categories.length}</span>
                  <span style="font-size: 11px; color: #78716C;">Deslize ‹ › para navegar</span>
                </div>
              </div>

              <!-- Scroller de Categorias (oculto se buscando) -->
              <div class="category-scroll">
                \${CATALOG.categories.map((c, idx) => \`
                  <div class="pill-cat \${idx === activeCategoryIndex ? 'active' : ''}" onclick="setCategory(\${idx})">
                    \${c.title}
                  </div>
                \`).join('')}
              </div>

              <div style="margin-bottom: 16px;">
                <div class="rubric">\${cat.title.toUpperCase()}</div>
                <div style="font-size: 19px; font-weight: 700; color: #FFF; letter-spacing: -0.3px;">\${cat.subtitle}</div>
                \${cat.pastoralNote ? \`
                  <div class="card" style="margin-top: 10px; margin-bottom: 0; padding: 12px 14px; border-left: 3px solid #D4AF37; background: rgba(212, 175, 55, 0.05);">
                    <div style="font-size: 12.5px; color: #D6D3D1; line-height: 1.5;">\${cat.pastoralNote}</div>
                  </div>
                \` : ''}
              </div>
            \` : \`
              <div style="margin-bottom: 14px;">
                <div class="rubric">RESULTADOS DA BUSCA (\${questionsToDisplay.length})</div>
                <div style="font-size: 13.5px; color: #A8A29E;">Exibindo faltas encontradas para “\${searchQuery}”</div>
              </div>
            \`}

            \${searchQuery && questionsToDisplay.length === 0 ? \`
              <div class="card" style="text-align: center; padding: 28px 16px;">
                <div style="font-size: 16px; font-weight: 600; color: #FFF; margin-bottom: 4px;">Nenhuma falta encontrada</div>
                <div style="font-size: 13px; color: #A8A29E;">Tente outra palavra ou toque no ✕ para voltar às categorias.</div>
              </div>
            \` : ''}

            <!-- Lista de Perguntas -->
            \${questionsToDisplay.map(q => {
              const isChecked = selectedQuestions.has(q.id);
              const note = questionNotes[q.id] || '';
              return \`
                <div class="card \${isChecked ? 'card-highlighted' : ''}">
                  \${q.categoryTitle ? \`<div class="rubric" style="color: #D4AF37; margin-bottom: 6px;">\${q.categoryTitle.toUpperCase()}</div>\` : ''}
                  <div class="question-row" onclick="toggleQuestion('\${q.id}')">
                    <div class="checkbox \${isChecked ? 'checked' : ''}"></div>
                    <div style="flex: 1;">
                      <div class="body-text">\${q.text}</div>
                    </div>
                  </div>

                  \${isChecked ? \`
                    <div class="note-box">
                      <input 
                        type="text" 
                        class="note-input" 
                        placeholder="Frequência aproximada ou nota (opcional)..." 
                        value="\${note}"
                        onchange="updateNote('\${q.id}', this.value)"
                      />
                      <div class="quick-freq-row">
                        <span style="font-size: 11px; color: #A8A29E;">Atalho:</span>
                        \${['1x', '2x', '3x', 'Várias vezes'].map(f => \`
                          <button class="quick-freq-pill" onclick="setQuickFreq('\${q.id}', '\${f}')">\${f}</button>
                        \`).join('')}
                      </div>
                    </div>
                  \` : ''}
                </div>
              \`;
            }).join('')}

            <!-- Adicionar Falta Pessoal / Personalizada -->
            <div class="card" style="margin-top: 18px; border: 1px dashed rgba(212, 175, 55, 0.35); background: rgba(212, 175, 55, 0.03);">
              <div class="rubric" style="color: #D4AF37;">FALTA PESSOAL / ESPECÍFICA</div>
              <div style="font-size: 13px; color: #A8A29E; margin-bottom: 10px;">
                Deseja acrescentar uma falta ou circunstância própria que não conste nas perguntas?
              </div>
              <div style="display: flex; gap: 8px;">
                <input 
                  type="text" 
                  id="custom-sin-input" 
                  class="search-input" 
                  style="padding-left: 14px; font-size: 13.5px;" 
                  placeholder="Descreva a falta (ex: menti sobre...)"
                  onkeydown="if(event.key==='Enter'){addCustomSin(this.value); this.value='';}"
                />
                <button class="btn-primary" style="width: auto; padding: 0 16px; font-size: 13px; white-space: nowrap;" onclick="const el = document.getElementById('custom-sin-input'); if(el){addCustomSin(el.value); el.value='';}">
                  + Adicionar
                </button>
              </div>
            </div>

            \${customSins.length > 0 ? \`
              <div style="margin-top: 16px;">
                <div class="rubric" style="color: #D4AF37;">SUAS FALTAS PESSOAIS ADICIONADAS (\${customSins.length})</div>
                \${customSins.map(cs => {
                  const note = questionNotes[cs.id] || '';
                  return \`
                    <div class="card card-highlighted" style="margin-bottom: 8px;">
                      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                        <div style="flex: 1;">
                          <div class="body-text" style="color: #FFF;">• \${cs.text}</div>
                        </div>
                        <button onclick="removeCustomSin('\${cs.id}')" style="background: none; border: none; color: #EF4444; font-size: 14px; cursor: pointer; padding: 2px 6px;">✕</button>
                      </div>
                      <div class="note-box" style="margin-top: 8px;">
                        <input 
                          type="text" 
                          class="note-input" 
                          placeholder="Frequência ou nota (opcional)..." 
                          value="\${note}"
                          onchange="updateNote('\${cs.id}', this.value)"
                        />
                      </div>
                    </div>
                  \`;
                }).join('')}
              </div>
            \` : ''}
              </div>
            </div>
          </div>

          \${totalSelected > 0 ? \`
            <div class="floating-bar">
              <button class="btn-primary" onclick="setScreen('confession')">
                <span>No Confessionário (\${totalSelected} \${totalSelected === 1 ? 'item' : 'itens'})</span>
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

        const actContrition = CATALOG.prayers.find(p => p.id === 'ato-contricao');

        app.innerHTML = \`
          <div class="apple-nav">
            <button class="nav-btn" onclick="setScreen('exam')">‹ Exame</button>
            <span class="nav-title">NO CONFESSIONÁRIO</span>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button class="nav-btn" onclick="toggleLowLightMode()" title="Modo Penumbra" style="padding: 4px 8px; font-size: 14px;">🕯️</button>
              <button class="nav-btn" onclick="togglePrivacyShield(true)" title="Ocultar tela (Privacidade)" style="padding: 4px 8px; font-size: 15px;">🛡</button>
              <button class="nav-btn" onclick="openSheet('absolution')" style="color: #D4AF37; font-weight: 600;">Concluir</button>
            </div>
          </div>

          <div class="main-content">
            <!-- Fala de Entrada -->
            <div class="card">
              <div class="rubric">FALA DO PENITENTE COM O SACERDOTE</div>
              <div style="font-family: 'EB Garamond', serif; font-size: 15px; font-style: italic; color: #FFF; line-height: 1.5;">
                “Abençoai-me, Padre, porque pequei. Minha última confissão foi \${formatDaysSince(lastConfessionDate)}. Estes são os meus pecados:”
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: baseline; margin: 16px 4px 8px;">
              <span class="rubric">PECADOS A DECLARAR</span>
              <span style="font-size: 11px; color: #A8A29E;">Toque no item após declará-lo</span>
            </div>

            \${markedList.length === 0 ? \`
              <div class="card" style="text-align: center; padding: 28px 16px;">
                <div style="font-size: 16px; font-weight: 600; color: #FFF; margin-bottom: 4px;">Nenhum pecado apontado</div>
                <div style="font-size: 13px; color: #A8A29E;">Volte ao exame para selecionar as faltas antes de se confessar.</div>
              </div>
            \` : ''}

            \${markedList.map(item => {
              const isConfessed = confessedQuestions.has(item.id);
              return \`
                <div class="card card-interactive \${isConfessed ? 'dimmed' : ''}" onclick="toggleConfessed('\${item.id}')">
                  <div style="display: flex; gap: 12px; align-items: flex-start;">
                    <div class="checkbox \${isConfessed ? 'checked' : ''}"></div>
                    <div style="flex: 1;">
                      <div class="rubric" style="font-size: 10px; margin-bottom: 2px;">\${item.categoryTitle.toUpperCase()}</div>
                      <div style="font-size: 14.5px; color: #FFF; line-height: 1.45;">\${item.text}</div>
                      \${item.note ? \`<div style="font-size: 12px; color: #D4AF37; margin-top: 4px; font-style: italic;">Nota: \${item.note}</div>\` : ''}
                    </div>
                  </div>
                </div>
              \`;
            }).join('')}

            <!-- Conclusão -->
            <div class="card" style="margin-top: 14px;">
              <div class="rubric">AO CONCLUIR A ACUSAÇÃO</div>
              <div style="font-family: 'EB Garamond', serif; font-size: 14.5px; font-style: italic; color: #FFF; line-height: 1.5;">
                “Destes pecados e de todos os que por fraqueza não me lembro, peço a Deus perdão e a vós, Padre, a penitência e a absolvição.”
              </div>
            </div>

            <!-- Ato de Contrição -->
            <div class="card">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span class="rubric">ATO DE CONTRIÇÃO</span>
                <div style="display: flex; gap: 6px;">
                  <button class="pill-cat \${contritionFormula === 'breve' ? 'active' : ''}" style="padding: 4px 10px; font-size: 11px;" onclick="setContritionFormula('breve')">Breve</button>
                  <button class="pill-cat \${contritionFormula === 'tradicional' ? 'active' : ''}" style="padding: 4px 10px; font-size: 11px;" onclick="setContritionFormula('tradicional')">Tradicional</button>
                </div>
              </div>
              <div style="font-family: 'EB Garamond', serif; font-size: 14.5px; font-style: italic; color: #FFF; line-height: 1.55;">
                “\${CONTRITION_FORMULAS[contritionFormula] || CONTRITION_FORMULAS.breve}”
              </div>
            </div>

            <button class="btn-primary" onclick="openSheet('absolution')" style="margin-top: 14px;">
              <span>Recebi a Absolvição</span>
              <span>✝</span>
            </button>

            <div style="display: flex; gap: 8px; margin-top: 10px;" class="no-print">
              <button class="btn-secondary" style="width: 100%; font-size: 13px;" onclick="window.print()">
                📄 Imprimir / Guia em Papel (Discreto)
              </button>
            </div>
          </div>
        \`;
      } else if (currentScreen === 'peace') {
        const thanks = CATALOG.prayers.find(p => p.id === 'acao-gracas');
        app.innerHTML = \`
          <div class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 80vh; text-align: center;">
            <div class="cross-badge" style="width: 60px; height: 60px; border-radius: 30px; font-size: 30px; margin-bottom: 16px;">✝</div>
            <div class="sacred-title" style="font-size: 22px; margin-bottom: 8px;">ABSOLVIÇÃO CONCEDIDA</div>
            <div class="sacred-motto" style="font-size: 16px; margin-bottom: 24px; padding: 0 16px;">
              «Vai em paz, e que o Senhor perdoe todos os teus pecados.»
            </div>

            <div class="card" style="text-align: left; margin-bottom: 24px;">
              <div class="rubric">\${thanks.title.toUpperCase()}</div>
              <div style="font-family: 'EB Garamond', serif; font-size: 15px; font-style: italic; color: #FFF; line-height: 1.55;">
                “\${thanks.body}”
              </div>
            </div>

            <div style="font-size: 12px; color: #A8A29E; margin-bottom: 24px; padding: 0 16px;">
              ✓ Todos os seus pecados e anotações foram permanentemente destruídos da memória deste aparelho.
            </div>

            <button class="btn-primary" onclick="setScreen('home')">
              Voltar à Paz de Cristo
            </button>
          </div>
        \`;
      }
    }

    // Initial Render
    applyTextScale();
    applyLowLightMode();
    render();
    checkInstallBanner();
  </script>
</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, '../docs/index.html'), htmlContent, 'utf8');
console.log('docs/index.html generated successfully!');
