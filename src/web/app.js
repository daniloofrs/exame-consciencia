    // Register Service Worker for 100% Offline Capability
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch((err) => {
          console.log('SW registration error:', err);
        });
      });
    }

    const CATALOG = __CATALOG_JSON__;

    // Monochromatic SVG Icon System (Breviary Craft)
    const ICONS = {
      cross: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M7 8h10"/></svg>',
      shield: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      candle: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1.5 2 2 3.5 0 5-2-1.5-1.5-3 0-5z"/><rect x="9" y="10" width="6" height="11" rx="1"/><path d="M7 21h10"/></svg>',
      search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      scroll: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/></svg>',
      book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
      print: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
      lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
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
      const endpoint = USAGE_COUNTER_URL.replace(/\/+$/, '') + '/hit';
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
        container.innerHTML = `
          <div class="rubric" style="color: var(--gold); margin-bottom: 6px;">Salmo 22 (23)</div>
          <h2 class="sacred-title" style="font-size: 20px; margin-bottom: 12px;">O Senhor é meu pastor</h2>
          <p class="prayer-text" style="font-size: 15px; line-height: 1.7; color: var(--ink-secondary); margin-bottom: 22px; text-align: left;">
            “O Senhor é meu pastor, nada me faltará. Em verdes prados Ele me faz repousar; conduz-me junto às águas tranquilas e restaura as minhas forças. Guia-me pelos caminhos justos por amor do Seu nome. Ainda que eu atravesse o vale escuro, nada temerei, pois Vós estais comigo.”
          </p>
          <button type="button" class="btn-secondary" style="padding: 11px 24px;" onclick="togglePrivacyShield(false)">
            Toque para retornar
          </button>
        `;
      } else {
        container.innerHTML = `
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
        `;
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

    const PARISH_QR_SVG = __PARISH_QR_SVG__;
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
      const nextStep = typeof delta === 'number'
        ? Math.max(0, Math.min(2, getTextScaleStep() + (delta > 0 ? 1 : -1)))
        : (getTextScaleStep() + 1) % 3;
      setTextScaleStep(nextStep, options);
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
      if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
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
      const overlay = document.getElementById('sheet-modal');
      if (overlay && overlay.classList.contains('active') && activeSheetType === 'install-guide') {
        renderSheetContent('install-guide');
        focusAfterRender('install-tab-' + currentInstallOS);
        return;
      }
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
    let sheetTriggerEl = null;
    let shieldTriggerEl = null;

    function announce(msg) {
      const el = document.getElementById('sr-status');
      if (el) el.textContent = msg || '';
    }

    function syncOverlayState() {
      const appEl = document.getElementById('app');
      const bannerEl = document.getElementById('install-banner');
      const sheetModal = document.getElementById('sheet-modal');
      const undoToast = document.getElementById('undo-toast');
      const sheetOpen = Boolean(sheetModal?.classList.contains('active'));
      const shieldOpen = Boolean(document.getElementById('privacy-shield')?.classList.contains('active'));
      const anyOpen = Boolean(sheetOpen || shieldOpen);
      if (appEl) appEl.inert = anyOpen;
      if (bannerEl) bannerEl.inert = anyOpen;
      if (sheetModal) sheetModal.inert = shieldOpen;
      if (undoToast) undoToast.inert = anyOpen;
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
        shieldTriggerEl = document.activeElement;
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
        if (shieldTriggerEl && typeof shieldTriggerEl.focus === 'function') {
          shieldTriggerEl.focus();
        }
        shieldTriggerEl = null;
      }
    }

    // Auto-Conceal on app switch or screen lock + Wake Lock re-acquisition on return
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (currentScreen === 'exam' || currentScreen === 'confession' || currentScreen === 'peace') {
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
      searchQuery = '';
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

    function handleTouchCancel() {
      const listEl = document.getElementById('exam-list');
      swipeLockedAxis = null;
      swipeCurrentOffset = 0;
      if (listEl) {
        listEl.style.transition = '';
        listEl.style.transform = '';
      }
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
      if (e.target && typeof e.target.closest === 'function' && e.target.closest('.exam-sidebar-categories')) return;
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
          delete draft.notes[qId];
        }
        draft.selected = Array.from(sel);
        draft.confessed = Array.from(conf);
      });
      if (!willSelect && selectedQuestions.size === 0 && customSins.length === 0 && Object.keys(questionNotes).length === 0) {
        safeStorageRemove('confession_draft');
      }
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
      const prefixPattern = /^(1x|2x|3x|Várias vezes)(\s*—\s*)?/;
      const rest = curr.replace(prefixPattern, '').trim();
      const hasSamePrefix = curr === freq || curr.startsWith(freq + ' —');
      const nextNote = hasSamePrefix
        ? rest
        : (rest ? freq + ' — ' + rest : freq);
      applyDraftPatch(draft => {
        if (nextNote) {
          draft.notes[qId] = nextNote;
        } else {
          delete draft.notes[qId];
        }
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
      if (selectedQuestions.size === 0 && customSins.length === 0 && Object.keys(questionNotes).length === 0) {
        safeStorageRemove('confession_draft');
      }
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
        sheetTriggerEl = document.activeElement;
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
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Guia do Penitente</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Os 5 Passos da Boa Confissão</div>
          </div>
          <div style="max-height: 68vh; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 12px;">
            ${steps.map(s => `
              <div style="display: flex; gap: 12px; align-items: flex-start;">
                <div style="width: 26px; height: 26px; border-radius: 13px; background: var(--gold-soft); border: 1px solid var(--gold-border); color: var(--gold); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0;">${s.number}</div>
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600; color: var(--ink-primary); margin-bottom: 2px;">${s.title}</div>
                  <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-secondary); line-height: 1.45;">${s.description}</div>
                </div>
              </div>
            `).join('')}
            ${rawSteps.mortalSinNote ? `
              <div class="card" style="margin: 4px 0 0; padding: 12px 14px; border-color: var(--gold-border); background: var(--gold-soft);">
                <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-primary); line-height: 1.5;">${rawSteps.mortalSinNote}</div>
              </div>
            ` : ''}
            <div style="font-size: calc(12px * var(--text-scale, 1)); color: var(--ink-muted); line-height: 1.45; padding: 2px 4px;">
              Discrição na igreja: ative o <strong>Modo Círio</strong> para reduzir o brilho e toque no botão <strong>Ocultar</strong> (escudo) no topo para esconder a tela a qualquer momento.
            </div>
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Compreendi</button>
        `;
      } else if (type === 'prayers') {
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Liturgia tradicional</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(18px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Orações do Breviário</div>
            <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 3px;">Orações da Igreja para preparação e recolhimento</div>
          </div>
          <div class="sheet-scroll-fade" style="max-height: 60vh; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 14px;">
            ${CATALOG.prayers.map(p => `
              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); border: 1px solid var(--border-subtle);">
                <div class="rubric" style="color: var(--gold);">${escapeHtml(p.title)}</div>
                ${p.subtitle ? `<div style="font-size: 12px; color: var(--ink-secondary); margin-bottom: 6px;">${p.subtitle}</div>` : ''}
                <div class="prayer-text">${p.body}</div>
              </div>
            `).join('')}
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Fechar</button>
        `;
      } else if (type === 'exam-options') {
        const scalePct = Math.round(textSizeMultiplier * 100);
        const scaleLabel = scalePct <= 105 ? 'Normal (100%)' : (scalePct <= 125 ? 'Grande (118%)' : 'Maior (135%)');
        const scaleStep = getTextScaleStep();
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Preferências e guia</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Opções de Leitura</div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px;">
            <div class="card" style="margin: 0; padding: 12px 14px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-size: calc(14px * var(--text-scale, 1)); font-weight: 600;">Tamanho do texto</span>
                <span id="opt-font-badge" class="nav-badge">${scaleLabel}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 10px;">
                <button type="button" id="opt-font-dec" data-focus-id="opt-font-dec" class="nav-btn" style="min-height: 44px; min-width: 44px; justify-content: center; border: 1px solid var(--border-subtle);" aria-label="Diminuir texto" onclick="setTextScaleStep(getTextScaleStep() - 1, { focusId: 'opt-font-dec' })" ${scaleStep === 0 ? 'disabled' : ''}>A-</button>
                <input type="range" id="opt-font-range" data-focus-id="opt-font-range" min="0" max="2" step="1" value="${scaleStep}" aria-label="Escala de leitura" style="flex: 1; accent-color: var(--gold); min-height: 44px; cursor: pointer;" oninput="setTextScaleStep(this.value, { focusId: 'opt-font-range' })" />
                <button type="button" id="opt-font-inc" data-focus-id="opt-font-inc" class="nav-btn" style="min-height: 44px; min-width: 44px; justify-content: center; border: 1px solid var(--border-subtle);" aria-label="Aumentar texto" onclick="setTextScaleStep(getTextScaleStep() + 1, { focusId: 'opt-font-inc' })" ${scaleStep === 2 ? 'disabled' : ''}>A+</button>
              </div>
            </div>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" data-focus-id="opt-cirio" aria-pressed="${isLowLightMode}" onclick="toggleLowLightMode({ focusId: 'opt-cirio' })">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Modo Círio (Penumbra)</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Reduz o brilho para igrejas escuras</div>
                </div>
                <span class="nav-badge" style="${isLowLightMode ? 'border-color: var(--gold-border); color: var(--gold);' : ''}">${isLowLightMode ? 'Ativado' : 'Desativado'}</span>
              </div>
            </button>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" data-focus-id="opt-shield-mode" onclick="setPrivacyShieldMode(privacyShieldMode === 'psalm22' ? 'cross' : 'psalm22')">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Aparência do escudo</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Escolha Cruz tradicional ou Salmo 22 discreto</div>
                </div>
                <span id="opt-shield-mode-badge" class="nav-badge">${privacyShieldMode === 'psalm22' ? 'Salmo 22' : 'Cruz'}</span>
              </div>
            </button>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" onclick="closeSheet(); togglePrivacyShield(true);">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Escudo de Privacidade</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Oculta a tela automaticamente ao trocar de app</div>
                </div>
                <span class="icon-inline">${ICONS.shield}</span>
              </div>
            </button>
            <button type="button" class="card card-interactive card-btn" style="margin: 0;" onclick="morphSheetTo('privacy', { backTarget: 'exam-options', backLabel: '‹ Opções' })">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                <div>
                  <div style="font-size: calc(14.5px * var(--text-scale, 1)); font-weight: 600;">Privacidade e dados</div>
                  <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Como seus dados e a contagem anônima funcionam</div>
                </div>
                <span class="icon-inline">${ICONS.lock}</span>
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
                <span class="icon-inline">${ICONS.share}</span>
              </div>
            </button>
          </div>
          <button type="button" class="btn-primary" onclick="closeSheet()">Concluir</button>
        `;
      } else if (type === 'share') {
        const waText = encodeURIComponent('Guia católico de exame de consciência, 100% offline e sigiloso: ' + APP_SHARE_URL);
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Compartilhar</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Enviar o Aplicativo</div>
            <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 4px;">Gratuito, sem anúncios e 100% offline</div>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px;">
            <button type="button" id="copy-share-btn" class="btn-primary" onclick="copyShareLink()">Copiar link do aplicativo</button>
            ${typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? `<button type="button" class="btn-secondary" onclick="shareApp(true)">Mais opções do aparelho…</button>` : ''}
            <button type="button" class="btn-secondary" onclick="morphSheetTo('share-message', { backTarget: 'share', backLabel: '‹ Voltar' })">Mensagem pronta (WhatsApp)</button>
            <button type="button" class="btn-secondary" onclick="morphSheetTo('share-qr', { backTarget: 'share', backLabel: '‹ Voltar' })">QR Code para a paróquia</button>
            <a href="https://wa.me/?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="text-decoration: none; min-height: 44px;">
              ${ICONS.share}
              <span>Abrir direto no WhatsApp</span>
            </a>
          </div>
        `;
      } else if (type === 'share-message') {
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 12px;">
            <div class="rubric">Compartilhar</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Mensagem pronta</div>
          </div>
          <div class="card" style="margin-bottom: 14px; font-size: 13.5px; line-height: 1.55; color: var(--ink-secondary);">
            Recomendo este Exame de Consciência católico para preparar a Confissão. Gratuito, offline e apaga tudo ao confirmar a absolvição: <span style="color: var(--ink-primary);">${APP_SHARE_URL}</span>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="handleSheetBack()">Voltar</button>
            <button type="button" class="btn-primary" style="flex: 1;" onclick="copyShareMessage()">Copiar texto</button>
          </div>
        `;
      } else if (type === 'share-qr') {
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 12px;">
            <div class="rubric">Paróquia</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">QR Code offline</div>
            <div style="font-size: 12.5px; color: var(--ink-secondary); margin-top: 4px;">Aponte a câmera para abrir no celular</div>
          </div>
          <div style="margin-bottom: 14px;">${PARISH_QR_SVG}</div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="handleSheetBack()">Voltar</button>
            <button type="button" class="btn-primary" style="flex: 1;" onclick="closeSheet()">Concluir</button>
          </div>
        `;
      } else if (type === 'category-index') {
        const getCatCountLocal = (c) => c.questions.reduce((acc, q) => acc + (selectedQuestions.has(q.id) ? 1 : 0), 0);
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 14px;">
            <div class="rubric">Índice do exame</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700; color: var(--ink-primary);">Etapas e Mandamentos</div>
          </div>
          <div style="max-height: 60vh; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px;">
            <div class="sidebar-group-label" style="padding-top: 0;">Decálogo</div>
            ${CATALOG.categories.slice(0, 10).map((c, idx) => {
              const cnt = getCatCountLocal(c);
              return `
                <button type="button" class="pill-cat ${idx === activeCategoryIndex ? 'active' : ''}" style="width: 100%; justify-content: space-between; border-radius: 12px; min-height: 44px;" onclick="closeSheet(); setCategory(${idx})">
                  <span>${c.title}</span>
                  ${cnt > 0 ? `<span class="cat-count-dot">${cnt}</span>` : ''}
                </button>
              `;
            }).join('')}
            <div class="sidebar-group-label">Vida Cristã</div>
            ${CATALOG.categories.slice(10).map((c, offset) => {
              const idx = offset + 10;
              const cnt = getCatCountLocal(c);
              return `
                <button type="button" class="pill-cat ${idx === activeCategoryIndex ? 'active' : ''}" style="width: 100%; justify-content: space-between; border-radius: 12px; min-height: 44px;" onclick="closeSheet(); setCategory(${idx})">
                  <span>${c.title}</span>
                  ${cnt > 0 ? `<span class="cat-count-dot">${cnt}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
          <button type="button" class="btn-secondary" onclick="closeSheet()">Fechar</button>
        `;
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
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Registro sacramental</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(17px * var(--text-scale, 1)); font-weight: 700;">Data da Última Confissão</div>
            <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 4px;">Escolha a data no calendário ou use um atalho</div>
          </div>
          <div id="confession-quick-chips" style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-bottom: 16px;">
            ${[0, 7, 30, 90].map(d => `
              <button type="button" class="pill-cat ${currentDays === d ? 'active' : ''}" data-days="${d}" aria-pressed="${currentDays === d}" onclick="saveManualDays(${d})">${d === 0 ? 'Hoje' : d + ' dias'}</button>
            `).join('')}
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
                max="${todayIso}"
                value="${initialDateVal}"
                oninput="onConfessionDateInput()"
                onchange="onConfessionDateInput()"
                onkeydown="if(event.key==='Enter'){submitConfessionDate();}"
              />
              <button type="button" class="btn-primary" style="width: auto; padding: 0 18px; font-size: 13px; white-space: nowrap;" onclick="submitConfessionDate()">Salvar</button>
            </div>
            <div id="confession-date-preview" aria-live="polite" style="font-size: calc(13px * var(--text-scale, 1)); font-weight: 600; color: var(--gold); margin-top: 8px; text-align: left;">${initialPreview}</div>
            <div id="confession-date-error" style="display: none; font-size: 12px; color: var(--danger-strong); margin-top: 6px; text-align: left;">Escolha uma data válida até hoje.</div>
          </div>
          <div style="text-align: left; margin-bottom: 14px;">
            <button type="button" id="toggle-manual-days-btn" onclick="morphSheetTo('manual-days', { backTarget: 'adjust-date', backLabel: '‹ Data' })" style="background: none; border: none; padding: 6px 0; min-height: 44px; font-size: 12.5px; color: var(--ink-secondary); text-decoration: underline; cursor: pointer; font-family: inherit;">Ou informar em dias</button>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="clearConfessionDate()">Limpar registro</button>
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="closeSheet()">Cancelar</button>
          </div>
        `;
      } else if (type === 'manual-days') {
        const draftSource = pendingConfessionDateIso || lastConfessionDate;
        const currentDays = draftSource ? daysSinceDate(draftSource) : null;
        const initialManualPreview = currentDays === null ? '' : (currentDays === 0 ? 'Hoje (0 dias)' : formatDaysSince(draftSource));
        content.innerHTML = `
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
                value="${currentDays === null ? '' : currentDays}"
                oninput="onManualDaysInput()"
                onkeydown="if(event.key==='Enter'){submitManualDays();}"
              />
              <button type="button" class="btn-primary" style="width: auto; padding: 0 18px; font-size: 13px; white-space: nowrap;" onclick="submitManualDays()">Salvar</button>
            </div>
            <div id="manual-days-preview" aria-live="polite" style="font-size: calc(13px * var(--text-scale, 1)); font-weight: 600; color: var(--gold); margin-top: 8px; text-align: left;">${initialManualPreview}</div>
            <div id="manual-days-error" style="display: none; font-size: 12px; color: var(--danger-strong); margin-top: 8px; text-align: left;">Informe um número inteiro de 0 a 36500 dias.</div>
          </div>
          <button type="button" class="btn-secondary" onclick="handleSheetBack()">Voltar</button>
        `;
      } else if (type === 'clear-draft') {
        content.innerHTML = `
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
        `;
      } else if (type === 'privacy') {
        content.innerHTML = `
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
        `;
      } else if (type === 'absolution') {
        const unconfessedCount = countUnconfessedItems();
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 18px;">
            <div class="rubric">Sacramento da Penitência</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(19px * var(--text-scale, 1)); font-weight: 700; margin-bottom: 6px;">Receber a Absolvição?</div>
            <div style="font-size: calc(13.5px * var(--text-scale, 1)); color: var(--ink-secondary); line-height: 1.5; padding: 0 8px;">
              O sacerdote concedeu a absolvição sacramental? Seus pecados, anotações e eventual lembrete anterior serão destruídos da memória, preservando apenas a data de hoje.
            </div>
            ${unconfessedCount > 0 ? `
              <div class="card" style="margin-top: 12px; margin-bottom: 0; padding: 10px 12px; border-color: var(--gold-border); background: var(--gold-soft); font-size: 12.5px; color: var(--ink-primary);">
                Ainda há ${unconfessedCount} ${unconfessedCount === 1 ? 'item não riscado' : 'itens não riscados'} na sua lista. Confirme apenas se já concluiu a confissão.
              </div>
            ` : ''}
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn-secondary" style="flex: 1;" onclick="closeSheet()">Ainda não</button>
            <button type="button" class="btn-primary" style="flex: 1;" onclick="confirmAbsolution()">Sim, Fui Absolvido</button>
          </div>
        `;
      } else if (type === 'install-guide') {
        content.innerHTML = `
          <div style="text-align: center; margin-bottom: 16px;">
            <div class="rubric">Tela inicial e offline</div>
            <div id="sheet-title" style="font-family: var(--font-display); font-size: calc(18px * var(--text-scale, 1)); font-weight: 700;">Instalar na Tela Inicial</div>
            <div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-secondary); margin-top: 3px;">Use em tela cheia, sem barra do navegador e 100% offline</div>
          </div>

          <!-- Tabs iOS / Android -->
          <div style="display: flex; gap: 8px; justify-content: center; margin-bottom: 16px;">
            <button type="button" data-focus-id="install-tab-ios" aria-pressed="${currentInstallOS === 'ios'}" class="pill-cat ${currentInstallOS === 'ios' ? 'active' : ''}" onclick="openInstallGuide('ios')">
              iPhone (Safari)
            </button>
            <button type="button" data-focus-id="install-tab-android" aria-pressed="${currentInstallOS === 'android'}" class="pill-cat ${currentInstallOS === 'android' ? 'active' : ''}" onclick="openInstallGuide('android')">
              Android (Chrome)
            </button>
          </div>

          ${currentInstallOS === 'ios' ? `
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">${ICONS.share}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">1. Toque em Compartilhar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">No Safari do iPhone, toque no botão Compartilhar na barra inferior.</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">${ICONS.plusSquare}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">2. Adicionar à Tela de Início</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Role para baixo no menu e toque na opção "Adicionar à Tela de Início".</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">${ICONS.check}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">3. Confirmar e Usar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Toque em "Adicionar" no topo direito. O app abrirá em tela cheia e offline.</div>
                </div>
              </div>
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px;">
              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">${ICONS.moreVert}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">1. Menu do Navegador</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">No Google Chrome do Android, toque no menu de 3 pontinhos no canto superior.</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">${ICONS.download}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">2. Instalar Aplicativo</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Toque em "Instalar aplicativo" ou "Adicionar à tela inicial".</div>
                </div>
              </div>

              <div class="card" style="margin: 0; background: var(--bg-surface-elevated); display: flex; gap: 12px; align-items: center;">
                <div style="width: 38px; height: 38px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); display: flex; align-items: center; justify-content: center; color: var(--gold); flex-shrink: 0;">${ICONS.check}</div>
                <div>
                  <div style="font-size: 13.5px; font-weight: 600; color: var(--ink-primary);">3. Confirmar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Confirme a instalação. O ícone aparecerá na sua tela inicial funcionando offline.</div>
                </div>
              </div>
            </div>
          `}

          <button type="button" class="btn-primary" onclick="closeSheet()">Compreendi</button>
        `;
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
      if (sheetTriggerEl && typeof sheetTriggerEl.focus === 'function') {
        sheetTriggerEl.focus();
      }
      sheetTriggerEl = null;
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
      if (!/^\d+$/.test(raw)) {
        pendingConfessionDateIso = null;
        if (preview) preview.textContent = '';
        return;
      }
      const days = Number(raw);
      if (days < 0 || days > 36500) {
        pendingConfessionDateIso = null;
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
      if (!/^\d+$/.test(raw) || days < 0 || days > 36500) {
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
      return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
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
      return String(text || '').trim().replace(/\?\s*$/, '.');
    }

    function renderExamResultsHTML() {
      const cat = CATALOG.categories[activeCategoryIndex] || CATALOG.categories[0];
      let questionsToDisplay = [];
      let matchingCustomSins = [];

      if (searchQuery) {
        const qNorm = normalizeSearchText(searchQuery.trim());
        const rawTokens = qNorm.split(/\s+/).filter(Boolean);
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

      return `
        ${searchQuery ? `
          <div style="margin-bottom: 14px;">
            <div class="rubric">Resultados da busca (${totalFound})</div>
            <div style="font-size: calc(13.5px * var(--text-scale, 1)); color: var(--ink-secondary);">Exibindo faltas encontradas para “${escapeHtml(searchQuery)}”</div>
          </div>
          ${totalFound === 0 ? `
            <div class="card" style="text-align: center; padding: 28px 16px;">
              <div style="font-size: calc(16px * var(--text-scale, 1)); font-weight: 600; color: var(--ink-primary); margin-bottom: 4px;">Nenhuma falta encontrada</div>
              <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-secondary);">Tente outra palavra ou toque no botão Limpar (&times;) para voltar às categorias.</div>
            </div>
          ` : ''}
          ${matchingCustomSins.map(cs => {
            const note = questionNotes[cs.id] || '';
            return `
              <div class="card card-highlighted">
                <div class="rubric" style="color: var(--gold); margin-bottom: 6px;">Falta pessoal</div>
                <div class="body-text">• ${escapeHtml(cs.text)}</div>
                ${note ? `<div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--gold); margin-top: 6px; font-style: italic;">Nota: ${escapeHtml(note)}</div>` : ''}
              </div>
            `;
          }).join('')}
        ` : ''}

        <!-- Lista de Perguntas -->
        ${questionsToDisplay.map(q => {
          const isChecked = selectedQuestions.has(q.id);
          const isJustChecked = isChecked && justToggledQuestionId === q.id;
          const note = questionNotes[q.id] || '';
          return `
            <div class="card ${isChecked ? 'card-highlighted' : ''}">
              ${q.categoryTitle ? `<div class="rubric" style="color: var(--gold); margin-bottom: 6px;">${escapeHtml(q.categoryTitle)}</div>` : ''}
              <button type="button" class="question-row-btn" data-focus-id="q-${q.id}" role="checkbox" aria-checked="${isChecked}" onclick="toggleQuestion('${q.id}')">
                <div class="checkbox ${isChecked ? 'checked' : ''} ${isJustChecked ? 'just-checked' : ''}" aria-hidden="true">${isChecked ? checkIconSvg() : ''}</div>
                <div style="flex: 1;">
                  <div class="body-text">${q.text}</div>
                </div>
              </button>

              ${q.id === 'cmd5_q7' ? `
                <div style="margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--gold-soft); border: 1px solid var(--gold-border); font-size: calc(12.5px * var(--text-scale, 1)); color: var(--ink-primary); line-height: 1.5;">
                  Se você está passando por sofrimento intenso ou pensando em se machucar, procure ajuda agora: ligue gratuitamente para <a href="tel:188" style="color: var(--gold); font-weight: 700; text-decoration: underline;">188 (CVV)</a> — atendimento 24h, sigiloso e gratuito.
                </div>
              ` : ''}

              ${isChecked ? `
                <div class="note-box ${isJustChecked ? 'anim-note-reveal' : ''}">
                  <input 
                    type="text" 
                    class="note-input" 
                    aria-label="Frequência aproximada ou nota"
                    placeholder="Frequência aproximada ou nota (opcional)..." 
                    value="${escapeHtml(note)}"
                    oninput="updateNote('${q.id}', this.value)"
                  />
                  <div class="quick-freq-row">
                    <span style="font-size: 12px; color: var(--ink-secondary);">Atalho:</span>
                    ${['1x', '2x', '3x', 'Várias vezes'].map(f => `
                      <button type="button" data-focus-id="freq-${q.id}-${f}" class="quick-freq-pill ${note === f || note.startsWith(f + ' —') ? 'active' : ''}" aria-pressed="${note === f || note.startsWith(f + ' —')}" onclick="setQuickFreq('${q.id}', '${f}')">${f}</button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}

        ${!searchQuery ? `
          <div class="category-step-nav">
            <button type="button" data-focus-id="stage-prev" class="btn-secondary" style="flex: 1;" onclick="prevCategory({ focusId: 'stage-prev' })" ${activeCategoryIndex === 0 ? 'disabled' : ''}>
              ← Anterior
            </button>
            <button type="button" data-focus-id="stage-next" class="btn-secondary" style="flex: 1;" onclick="nextCategory({ focusId: 'stage-next' })" ${activeCategoryIndex >= CATALOG.categories.length - 1 ? 'disabled' : ''}>
              Próxima etapa →
            </button>
          </div>
        ` : ''}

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
              value="${escapeHtml(pendingCustomSinText)}"
              oninput="pendingCustomSinText=this.value; const err=document.getElementById('custom-sin-error'); if(err) err.style.display='none';"
              onkeydown="if(event.key==='Enter'){if(addCustomSin(this.value)){this.value='';}}"
            />
            <button type="button" class="btn-primary" style="width: auto; min-height: 44px; padding: 0 16px; font-size: 13px; white-space: nowrap;" onclick="const el = document.getElementById('custom-sin-input'); if(el && addCustomSin(el.value)){el.value='';}">
              + Adicionar
            </button>
          </div>
          <div id="custom-sin-error" style="display: none; font-size: 12px; color: var(--danger); margin-top: 8px;">Descreva a falta pessoal antes de adicionar.</div>
        </div>

        ${!searchQuery && customSins.length > 0 ? `
          <div style="margin-top: 16px;">
            <div class="rubric" style="color: var(--gold);">Suas faltas pessoais adicionadas (${customSins.length})</div>
            ${customSins.map(cs => {
              const note = questionNotes[cs.id] || '';
              return `
                <div class="card card-highlighted" style="margin-bottom: 8px;">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                    <div style="flex: 1;">
                      <div class="body-text">• ${escapeHtml(cs.text)}</div>
                    </div>
                    <button type="button" onclick="removeCustomSin('${cs.id}')" aria-label="Remover falta pessoal" style="background: none; border: none; color: var(--danger); cursor: pointer; min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center;">${ICONS.close}</button>
                  </div>
                  <div class="note-box" style="margin-top: 8px;">
                    <input 
                      type="text" 
                      class="note-input" 
                      aria-label="Frequência ou nota da falta pessoal"
                      placeholder="Frequência ou nota (opcional)..." 
                      value="${escapeHtml(note)}"
                      oninput="updateNote('${cs.id}', this.value)"
                    />
                    <div class="quick-freq-row">
                      <span style="font-size: 12px; color: var(--ink-secondary);">Atalho:</span>
                      ${['1x', '2x', '3x', 'Várias vezes'].map(f => `
                        <button type="button" data-focus-id="freq-${cs.id}-${f}" class="quick-freq-pill ${note === f || note.startsWith(f + ' —') ? 'active' : ''}" aria-pressed="${note === f || note.startsWith(f + ' —')}" onclick="setQuickFreq('${cs.id}', '${f}')">${f}</button>
                      `).join('')}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      `;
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
        app.innerHTML = `
          <div class="home-shell ${screenAnimClass}">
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
              ${(() => {
                const rem = readPostConfessionReminder();
                if (!rem) return '';
                return `
                  <div class="card" id="home-post-confession-card" style="border-color: var(--gold-border); background: var(--gold-soft); margin-bottom: 12px; padding: 12px 16px;">
                    <button type="button" data-focus-id="home-reminder-toggle" aria-expanded="${homeReminderExpanded}" onclick="toggleHomeReminder()" style="width: 100%; background: none; border: none; padding: 0; min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 12px; text-align: left; font-family: inherit; color: var(--ink-primary); cursor: pointer;">
                      <span>
                        <span class="rubric" style="color: var(--gold); margin-bottom: 2px;">Lembrete pós-confissão</span>
                        <span style="display: block; font-size: 13px; color: var(--ink-secondary);">${homeReminderExpanded ? 'Toque para ocultar' : 'Tocar para ver'}</span>
                      </span>
                      <span class="icon-inline" aria-hidden="true">${ICONS.lock}</span>
                    </button>
                    ${homeReminderExpanded ? `
                      <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--gold-border);">
                        ${rem.penance ? `<div style="font-size: 13.5px; color: var(--ink-primary); margin-bottom: 4px;"><strong>Penitência:</strong> ${escapeHtml(rem.penance)}</div>` : ''}
                        ${rem.resolution ? `<div style="font-size: 13.5px; color: var(--ink-primary); margin-bottom: 10px;"><strong>Propósito:</strong> ${escapeHtml(rem.resolution)}</div>` : ''}
                        <button type="button" class="btn-secondary" style="min-height: 44px; font-size: 13px;" onclick="completePostConfessionReminder()">Penitência cumprida</button>
                      </div>
                    ` : ''}
                  </div>
                `;
              })()}

              <!-- Última confissão -->
              <button type="button" class="home-date-row" onclick="openSheet('adjust-date')">
                <span>
                  <span class="home-row-label">Última confissão</span>
                  <span class="home-row-value">${confessionDisplay}</span>
                  ${(!lastConfessionDate || daysText === 'Hoje') ? `<span class="home-row-sub">${confessionSubtitle}</span>` : ''}
                </span>
                <svg class="home-row-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>

              <!-- Atalhos: Guia e Orações -->
              <nav class="home-shortcut-grid" aria-label="Acesso rápido">
                <button type="button" class="home-shortcut-btn" onclick="openSheet('steps')">
                  <span>Os 5 Passos</span>
                  <span class="icon-inline">${ICONS.book}</span>
                </button>
                <button type="button" class="home-shortcut-btn" onclick="openSheet('prayers')">
                  <span>Orações</span>
                  <span class="icon-inline">${ICONS.scroll}</span>
                </button>
              </nav>

              <!-- Oração ao Espírito Santo (editorial aberta) -->
              <section class="home-prayer-block" aria-labelledby="home-prayer-title">
                <h2 class="home-prayer-heading" id="home-prayer-title">${prayer.title}</h2>
                <p class="home-prayer-body">“${prayer.body}”</p>
              </section>

              <!-- Destaque discreto para compartilhamento -->
              <button type="button" class="home-share-callout" onclick="openSheet('share')">
                <span class="home-share-lead">
                  <span class="home-share-icon icon-inline">${ICONS.share}</span>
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
                  ${showInstallLink ? `<button type="button" class="home-footer-link" onclick="openInstallGuide()">Instalar</button>` : ''}
                  <button type="button" class="home-footer-link" onclick="openSheet('privacy')">Privacidade</button>
                  ${totalSelected > 0 ? `<button type="button" class="home-footer-link" onclick="openSheet('clear-draft')">Limpar rascunho</button>` : ''}
                </div>
                <div class="home-footer-note">
                  <span class="icon-inline" style="color: var(--ink-muted); margin-top: 2px;">${ICONS.lock}</span>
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
              ${totalSelected > 0 ? `
                <button type="button" class="home-draft-btn" onclick="setScreen('confession')">
                  <span>No Confessionário</span>
                  <span class="home-draft-count">${totalSelected} ${totalSelected === 1 ? 'falta' : 'faltas'}</span>
                </button>
              ` : ''}
              <button type="button" class="home-primary-cta" onclick="setScreen('exam')">
                <span>${totalSelected > 0 ? 'Continuar exame' : 'Iniciar exame'}</span>
                <span aria-hidden="true">→</span>
              </button>
              <div class="utility-dock" id="utility-dock" role="toolbar" aria-label="Opções de leitura e privacidade">
                <div class="dock-indicator" id="dock-indicator" aria-hidden="true"></div>
                <button type="button" class="dock-btn" data-dock-index="0" data-focus-id="home-shield" tabindex="${activeDockIndex === 0 ? '0' : '-1'}" title="Ocultar tela (Privacidade)" aria-label="Ocultar tela">
                  ${ICONS.shield}
                  <span>Ocultar</span>
                </button>
                <button type="button" class="dock-btn ${textSizeMultiplier > 1.05 ? 'nav-btn-active' : ''}" data-dock-index="1" data-focus-id="home-font" tabindex="${activeDockIndex === 1 ? '0' : '-1'}" title="Ajustar tamanho do texto (${Math.round(textSizeMultiplier * 100)}%)" aria-label="Ajustar tamanho do texto, atual ${Math.round(textSizeMultiplier * 100)}%">
                  <span style="font-weight: 600;">${textSizeMultiplier >= 1.25 ? 'A++' : (textSizeMultiplier > 1.05 ? 'A+' : 'A±')}</span>
                </button>
                <button type="button" class="dock-btn ${isLowLightMode ? 'nav-btn-active' : ''}" data-dock-index="2" data-focus-id="home-cirio" tabindex="${activeDockIndex === 2 ? '0' : '-1'}" aria-pressed="${isLowLightMode}" title="Alternar Modo Círio (Penumbra)" aria-label="Alternar Modo Círio (Penumbra)">
                  ${ICONS.candle}
                  <span>${isLowLightMode ? 'Claro' : 'Círio'}</span>
                </button>
              </div>
            </div>
          </div>
        `;
        initUtilityDock();
      } else if (currentScreen === 'exam') {
        const cat = CATALOG.categories[activeCategoryIndex] || CATALOG.categories[0];
        const getCatCount = (c) => c.questions.reduce((acc, q) => acc + (selectedQuestions.has(q.id) ? 1 : 0), 0);

        app.innerHTML = `
          <div class="apple-nav">
            <button type="button" class="nav-btn" onclick="setScreen('home')" aria-label="Voltar ao início">‹ Início</button>
            <span class="nav-title">${searchQuery ? 'BUSCA' : 'EXAME'}</span>
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
              <button type="button" class="nav-btn" data-focus-id="nav-shield" onclick="togglePrivacyShield(true)" title="Ocultar tela (Privacidade)" aria-label="Ocultar tela">${ICONS.shield}<span class="nav-btn-label">Ocultar</span></button>
              <button type="button" class="nav-btn ${isLowLightMode ? 'nav-btn-active' : ''}" data-focus-id="nav-options" onclick="openSheet('exam-options')" title="Opções de leitura e guia" aria-label="Opções de leitura e guia">${ICONS.moreVert}</button>
              <span class="nav-badge">${totalSelected} ${totalSelected === 1 ? 'falta' : 'faltas'}</span>
            </div>
          </div>

          <main class="main-content ${screenAnimClass}" ontouchstart="handleTouchStart(event)" ontouchmove="handleTouchMove(event)" ontouchend="handleTouchEnd(event)" ontouchcancel="handleTouchCancel()">
            <div class="exam-desktop-split">
              <!-- Sidebar de Categorias no Desktop -->
              <div class="exam-sidebar-categories">
                <div class="sidebar-group-label" style="padding-top: 2px;">Decálogo</div>
                ${CATALOG.categories.slice(0, 10).map((c, idx) => {
                  const cnt = getCatCount(c);
                  return `
                    <button type="button" class="pill-cat ${idx === activeCategoryIndex && !searchQuery ? 'active' : ''}" onclick="setCategory(${idx})" style="justify-content: space-between;">
                      <span>${c.title}</span>
                      ${cnt > 0 ? `<span class="cat-count-dot">${cnt}</span>` : ''}
                    </button>
                  `;
                }).join('')}
                <div class="sidebar-group-label">Vida Cristã</div>
                ${CATALOG.categories.slice(10).map((c, offset) => {
                  const idx = offset + 10;
                  const cnt = getCatCount(c);
                  return `
                    <button type="button" class="pill-cat ${idx === activeCategoryIndex && !searchQuery ? 'active' : ''}" onclick="setCategory(${idx})" style="justify-content: space-between;">
                      <span>${c.title}</span>
                      ${cnt > 0 ? `<span class="cat-count-dot">${cnt}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>

              <!-- Coluna Principal de Perguntas -->
              <div style="flex: 1; min-width: 0;">
                ${storageWarning ? `
                  <div class="storage-warning-banner" role="alert">
                    Modo privado detectado: suas seleções permanecem salvas apenas enquanto esta aba estiver aberta.
                  </div>
                ` : ''}

                <!-- Barra de Busca Instantânea (Bear pull-to-focus) -->
                <div id="pull-search-hint" class="pull-search-hint" aria-hidden="true">Solte para buscar no exame</div>
                <div class="search-bar-wrapper">
                  <span class="search-icon">${ICONS.search}</span>
                  <input 
                    type="text" 
                    id="exam-search" 
                    aria-label="Buscar falta ou mandamento"
                    class="search-input" 
                    placeholder="Buscar falta ou mandamento..." 
                    value="${escapeHtml(searchQuery)}" 
                    oninput="filterQuestions(this.value)"
                  />
                  <button type="button" id="search-clear-btn" class="search-clear" style="display: ${searchQuery ? 'flex' : 'none'};" onclick="clearSearchInput()" aria-label="Limpar busca">${ICONS.close}</button>
                </div>

                <!-- Cabeçalho da Etapa Atual (oculto durante busca) -->
                <div id="exam-stage-header" class="${stageAnimClass}" style="display: ${searchQuery ? 'none' : 'block'};">
                  <div class="category-progress-container">
                    <div class="category-progress-track">
                      <div class="category-progress-bar" style="transform: scaleX(${(activeCategoryIndex + 1) / CATALOG.categories.length});"></div>
                    </div>
                    <div class="category-progress-meta">
                      <span class="category-progress-text">Etapa ${activeCategoryIndex + 1} de ${CATALOG.categories.length}</span>
                      <span style="font-size: 12px; color: var(--ink-muted);">
                        ${totalSelected > 0 ? `<span>✓ Salvo neste aparelho</span>` : `<span class="mobile-only-hint">Deslize ‹ › para navegar</span><span class="desktop-only-hint">Atalhos: ← → ou / buscar</span>`}
                      </span>
                    </div>
                  </div>

                  <button type="button" class="stage-index-trigger" onclick="openSheet('category-index')" aria-label="Abrir índice das 14 etapas do exame">
                    <span>${cat.title}</span>
                    <span style="color: var(--gold); font-size: 12px;">Mudar etapa ▾</span>
                  </button>

                  <div style="margin-bottom: 16px;">
                    <h1 class="exam-cat-heading">${cat.subtitle}</h1>
                    ${cat.pastoralNote ? `
                      <div class="card" style="margin-top: 10px; margin-bottom: 0; padding: 12px 14px; border-color: var(--gold-border); background: var(--gold-soft);">
                        <div style="font-size: calc(13px * var(--text-scale, 1)); color: var(--ink-primary); line-height: 1.5;">${cat.pastoralNote}</div>
                      </div>
                    ` : ''}
                  </div>
                </div>

                <!-- Lista Dinâmica (atualizada isoladamente na busca para preservar foco/IME) -->
                <div id="exam-list" class="${stageAnimClass}">
                  ${renderExamResultsHTML()}
                </div>
              </div>
            </div>
          </main>

          ${totalSelected > 0 ? `
            <div class="floating-bar ${floatBarAppeared ? 'anim-float-bar-in' : ''}">
              <button type="button" class="btn-primary" onclick="setScreen('confession')">
                <span>No Confessionário (${totalSelected} ${totalSelected === 1 ? 'falta' : 'faltas'})</span>
                <span>→</span>
              </button>
            </div>
          ` : ''}
        `;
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

        app.innerHTML = `
          <div class="apple-nav">
            <button type="button" class="nav-btn" onclick="setScreen('exam')" aria-label="Voltar ao exame">‹ Exame</button>
            <span class="nav-title">CONFISSÃO</span>
            <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
              <button type="button" class="nav-btn" data-focus-id="nav-shield" onclick="togglePrivacyShield(true)" title="Ocultar tela (Privacidade)" aria-label="Ocultar tela">${ICONS.shield}<span class="nav-btn-label">Ocultar</span></button>
              <button type="button" class="nav-btn ${isLowLightMode ? 'nav-btn-active' : ''}" data-focus-id="nav-options" onclick="openSheet('exam-options')" title="Opções de leitura e guia" aria-label="Opções de leitura e guia">${ICONS.moreVert}</button>
            </div>
          </div>

          <main class="main-content ${screenAnimClass}">
            <div class="reading-column">
            <h1 class="sr-only">No Confessionário</h1>
            <div style="display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 12px;">
              <span id="wake-lock-status" class="nav-badge" style="display: ${wakeLockActive ? 'inline-flex' : 'none'}; border-color: var(--gold-border); color: var(--gold);">Tela mantida acesa durante a confissão</span>
              ${markedList.length > 0 ? `
                <button type="button" class="pill-cat" style="min-height: 44px; padding: 8px 14px; font-size: 12.5px;" onclick="jumpToContrition()">Ato de Contrição ↓</button>
              ` : ''}
            </div>
            <!-- Guia Rápido Colapsável: O que dizer ao entrar no confessionário -->
            <details class="confession-guide-collapsible" id="confession-saying-guide" ${(confessionGuideOpen === null ? confessedQuestions.size === 0 : confessionGuideOpen) ? 'open' : ''}>
              <summary onclick="toggleConfessionGuide(!this.parentElement.open)">O que dizer ao entrar no confessionário</summary>
              <div class="prayer-text" style="margin-top: 8px;">
                “${escapeHtml(greetingText)}”
              </div>
            </details>

            <div style="display: flex; flex-direction: column; margin: 16px 4px 10px; gap: 10px;">
              <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px;">
                <div>
                  <div class="rubric" style="margin-bottom: 2px;">Pecados a declarar</div>
                  <div style="font-size: 12px; color: var(--ink-secondary);">Toque no item após declará-lo</div>
                </div>
                ${markedList.length > 0 ? (() => {
                  const doneCount = markedList.reduce((acc, item) => acc + (confessedQuestions.has(item.id) ? 1 : 0), 0);
                  return `<span class="category-progress-text" style="white-space: nowrap;">${doneCount} de ${markedList.length} declarados</span>`;
                })() : ''}
              </div>
              ${markedList.length > 0 ? (() => {
                const doneCount = markedList.reduce((acc, item) => acc + (confessedQuestions.has(item.id) ? 1 : 0), 0);
                const ratio = doneCount / markedList.length;
                return `
                  <div class="category-progress-track" aria-hidden="true">
                    <div class="category-progress-bar" style="transform: scaleX(${ratio});"></div>
                  </div>
                `;
              })() : ''}
              <div class="segmented-track" role="group" aria-label="Formato da lista no confessionário">
                <button type="button" data-focus-id="conf-mode-resumo" class="pill-cat ${confessionViewMode === 'resumo' ? 'active' : ''}" aria-pressed="${confessionViewMode === 'resumo'}" style="font-size: 12.5px;" onclick="setConfessionViewMode('resumo')">Resumo</button>
                <button type="button" data-focus-id="conf-mode-completa" class="pill-cat ${confessionViewMode === 'completa' ? 'active' : ''}" aria-pressed="${confessionViewMode === 'completa'}" style="font-size: 12.5px;" onclick="setConfessionViewMode('completa')">Completa</button>
              </div>
            </div>

            ${markedList.length === 0 ? `
              <div class="card" style="text-align: center; padding: 28px 16px;">
                <div style="font-size: 16px; font-weight: 600; color: var(--ink-primary); margin-bottom: 4px;">Nenhum pecado apontado</div>
                <div style="font-size: 13px; color: var(--ink-secondary); margin-bottom: 16px;">Volte ao exame para selecionar as faltas antes de se confessar.</div>
                <button type="button" class="btn-primary" onclick="setScreen('exam')">Voltar ao Exame</button>
              </div>
            ` : ''}

            ${markedList.map(item => {
              const isConfessed = confessedQuestions.has(item.id);
              const isJustConfessed = isConfessed && justToggledQuestionId === item.id;
              const displayText = (confessionViewMode === 'resumo' && item.confessionText) ? item.confessionText : toConfessionStatement(item.text);
              return `
                <button type="button" class="card card-interactive card-btn ${isConfessed ? 'dimmed' : ''}" data-focus-id="conf-${item.id}" role="checkbox" aria-checked="${isConfessed}" onclick="toggleConfessed('${item.id}')">
                  <div style="display: flex; gap: 12px; align-items: flex-start;">
                    <div class="checkbox ${isConfessed ? 'checked' : ''} ${isJustConfessed ? 'just-checked' : ''}" aria-hidden="true">${isConfessed ? checkIconSvg() : ''}</div>
                    <div style="flex: 1;">
                      <div class="rubric" style="margin-bottom: 2px;">${escapeHtml(item.categoryTitle)}</div>
                      <div class="confession-text ${pendingConfessionCrossfade ? 'conf-crossfade' : ''}">${escapeHtml(displayText)}</div>
                      ${item.id === 'cmd5_q7' ? `<div style="font-size: calc(12px * var(--text-scale, 1)); color: var(--gold); margin-top: 6px; font-weight: 600;">Apoio gratuito 24h: CVV — ligue 188</div>` : ''}
                      ${item.note ? `<div style="font-size: calc(12.5px * var(--text-scale, 1)); color: var(--gold); margin-top: 4px; font-style: italic;">Nota: ${escapeHtml(item.note)}</div>` : ''}
                    </div>
                  </div>
                </button>
              `;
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
                  <button type="button" data-focus-id="contrition-breve" class="pill-cat ${contritionFormula === 'breve' ? 'active' : ''}" aria-pressed="${contritionFormula === 'breve'}" style="font-size: 13px;" onclick="setContritionFormula('breve')">Breve</button>
                  <button type="button" data-focus-id="contrition-tradicional" class="pill-cat ${contritionFormula === 'tradicional' ? 'active' : ''}" aria-pressed="${contritionFormula === 'tradicional'}" style="font-size: 13px;" onclick="setContritionFormula('tradicional')">Tradicional</button>
                </div>
              </div>
              <div id="contrition-text" class="prayer-text">
                “${CONTRITION_FORMULAS[contritionFormula] || CONTRITION_FORMULAS.breve}”
              </div>
            </div>

            <button type="button" class="btn-primary" onclick="openSheet('absolution')" style="margin-top: 14px;">
              <span>Recebi a Absolvição</span>
              ${ICONS.cross}
            </button>

            <div style="display: flex; gap: 8px; margin-top: 10px;" class="no-print">
              <button type="button" class="btn-secondary" style="width: 100%; font-size: 13px;" onclick="window.print()">
                ${ICONS.print}
                <span>Imprimir / Guia em Papel (Discreto)</span>
              </button>
            </div>
            </div>
          </main>
        `;
      } else if (currentScreen === 'peace') {
        const thanks = CATALOG.prayers.find(p => p.id === 'acao-gracas');
        const playAbsolutionIntro = justAbsolved;
        justAbsolved = false;
        const postReminder = readPostConfessionReminder();
        app.innerHTML = `
          <div class="${playAbsolutionIntro ? '' : 'peace-settled'}">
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
                «${CATALOG.confessionalDialogue.absolutionVerse}»
              </div>

              <div class="card peace-scene-item peace-p-prayer" style="text-align: left; margin-bottom: 16px;">
                <div class="rubric">${escapeHtml(thanks.title)}</div>
                <div class="prayer-text">“${thanks.body}”</div>
              </div>

              <!-- Pós-Confissão: Penitência descartável + Propósito único de emenda -->
              <div class="card peace-scene-item peace-p-prayer" style="text-align: left; margin-bottom: 18px;">
                <div class="rubric" style="color: var(--gold);">Pós-confissão (opcional)</div>
                <label for="post-penance-input" style="display: block; font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 6px;">Penitência recebida</label>
                <input type="text" id="post-penance-input" class="search-input" style="padding: 0 14px; margin-bottom: 12px;" placeholder="Ex.: 1 terço ou Salmo 50" value="${escapeHtml(postReminder ? postReminder.penance : '')}" oninput="onPostConfessionInput()" />
                <label for="post-resolution-input" style="display: block; font-size: 12.5px; color: var(--ink-secondary); margin-bottom: 6px;">Propósito único de emenda</label>
                <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
                  ${['Responder com calma', 'Guardar silêncio na oração', 'Evitar fofoca'].map(p => `
                    <button type="button" class="pill-cat purpose-quick-chip ${postReminder && postReminder.resolution === p ? 'active' : ''}" data-purpose="${escapeHtml(p)}" aria-pressed="${Boolean(postReminder && postReminder.resolution === p)}" style="min-height: 36px; padding: 6px 12px; font-size: 12px;" onclick="pickPostConfessionPurpose('${escapeHtml(p)}')">${escapeHtml(p)}</button>
                  `).join('')}
                </div>
                <input type="text" id="post-resolution-input" class="search-input" style="padding: 0 14px; margin-bottom: 12px;" placeholder="Um único passo concreto..." value="${escapeHtml(postReminder ? postReminder.resolution : '')}" oninput="onPostConfessionInput()" />
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  <button type="button" class="btn-secondary" style="flex: 1; min-height: 44px; font-size: 13px;" onclick="savePostConfessionReminder(document.getElementById('post-penance-input').value, document.getElementById('post-resolution-input').value)">Salvar lembrete</button>
                  <button type="button" id="post-complete-btn" class="btn-secondary" style="flex: 1; min-height: 44px; font-size: 13px; display: ${postReminder ? '' : 'none'};" onclick="completePostConfessionReminder()">Penitência cumprida</button>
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
        `;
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
