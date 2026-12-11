/**
 * ==========================================================================
 * POP! GAME PORTAL - SHARED SHELL SCRIPT
 * テーマ同期 / 音声ミュート引継ぎ / 固定ヘッダー / 次のゲーム遷移 / 成功振動
 * ==========================================================================
 */
(() => {
  'use strict';

  const FALLBACK_GAMES = [
    { id: 'beer-pour', url: '../beer-pour/index.html', streakKey: 'beer_pour_best_streak_v1', streakUnit: '連続' },
    { id: 'just-slash', url: '../just-slash/index.html', streakKey: 'just_slash_best_streak_v1', streakUnit: '連続' },
    { id: 'chicken-dice', url: '../chicken-dice/index.html', streakKey: 'chicken_dice_best_streak_v1', streakUnit: '円' }
  ];

  const THEME_KEYS = ['pop_theme', 'portal_theme', 'theme', 'color-theme'];
  const MUTE_KEY = 'pop_audio_muted';

  function getLogoUrl() {
    const currentScript = document.currentScript || document.querySelector('script[src*="game-shell.js"]');
    if (currentScript && currentScript.src) {
      try {
        return new URL('./img/pop-logo.png', currentScript.src).href;
      } catch (e) {}
    }
    return '../../assets/img/pop-logo.png';
  }

  function ensureCatalogLoaded() {
    if (window.PortalCatalog || window.PORTAL_GAMES) return Promise.resolve();
    return new Promise((resolve) => {
      const currentScript = document.currentScript || document.querySelector('script[src*="game-shell.js"]');
      let catalogSrc = '../../assets/js/catalog.js';
      if (currentScript && currentScript.src) {
        try {
          catalogSrc = new URL('./js/catalog.js', currentScript.src).href;
        } catch (e) {}
      }
      const existing = document.querySelector('script[src*="catalog.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => resolve(), { once: true });
        setTimeout(resolve, 400);
        return;
      }
      const s = document.createElement('script');
      s.src = catalogSrc;
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  const catalogReadyPromise = ensureCatalogLoaded();

  function ensureRecordSyncLoaded() {
    if (window.PopGameRecords) return;
    const shellScript = document.querySelector('script[src*="game-shell.js"]');
    if (!shellScript || !shellScript.src) return;
    const src = new URL('./js/record-sync.js?v=2', shellScript.src).href;
    if (document.querySelector('script[data-pop-record-sync="1"]')) return;
    const script = document.createElement('script');
    script.src = src;
    script.dataset.popRecordSync = '1';
    script.async = true;
    document.head.appendChild(script);
  }

  ensureRecordSyncLoaded();

  function resolveGameUrlFromShell(rawUrl, id) {
    const targetId = id || '';
    if (rawUrl && rawUrl.startsWith('./games/')) {
      return rawUrl.replace('./games/', '../');
    }
    if (rawUrl && rawUrl.startsWith('/games/')) {
      return rawUrl.replace('/games/', '../');
    }
    if (rawUrl) {
      return rawUrl;
    }
    return `../${targetId}/index.html`;
  }

  function getGamesList() {
    if (window.PortalCatalog && typeof window.PortalCatalog.getAllGames === 'function') {
      return window.PortalCatalog.getAllGames().map((g) => ({
        id: g.id,
        url: resolveGameUrlFromShell(g.url, g.id),
        streakKey: g.streakKey || `${g.id.replace(/-/g, '_')}_best_streak_v1`,
        streakUnit: g.streakUnit || g.unit || '連続'
      }));
    }
    if (Array.isArray(window.PORTAL_GAMES) && window.PORTAL_GAMES.length > 0) {
      return window.PORTAL_GAMES.map((g) => ({
        id: g.id,
        url: resolveGameUrlFromShell(g.url, g.id),
        streakKey: g.streakKey || `${g.id.replace(/-/g, '_')}_best_streak_v1`,
        streakUnit: g.streakUnit || g.unit || '連続'
      }));
    }
    return FALLBACK_GAMES;
  }

  function getStoredTheme() {
    try {
      for (const k of THEME_KEYS) {
        const v = localStorage.getItem(k);
        if (v === 'light' || v === 'false' || v === '0') return 'light';
        if (v === 'dark' || v === 'true' || v === '1') return 'dark';
      }
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        return 'light';
      }
    } catch (e) {}
    return 'dark';
  }

  function applyTheme(mode) {
    const target = mode === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = target;
    document.documentElement.classList.toggle('light', target === 'light');
    document.documentElement.classList.toggle('dark', target !== 'light');

    const icon = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');
    if (icon) icon.textContent = target === 'light' ? '☀️' : '🌙';
    if (label) label.textContent = target === 'light' ? 'ライト' : 'ダーク';

    try {
      localStorage.setItem('pop_theme', target);
      localStorage.setItem('theme', target);
    } catch (e) {}
  }

  function getStoredMuted() {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function setStoredMuted(muted) {
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (e) {}
    const icon = document.getElementById('audioIcon');
    if (icon) icon.textContent = muted ? '🔇' : '🔊';
    window.dispatchEvent(new CustomEvent('pop:mutechange', { detail: { muted } }));
  }

  async function goToNextRandomGame() {
    await catalogReadyPromise;
    const games = getGamesList();
    const href = window.location.href;
    const candidates = games.filter((g) => g.id && !href.includes(`/${g.id}/`));
    const pool = candidates.length > 0 ? candidates : games;
    if (!pool.length) return;

    const picked = pool[Math.floor(Math.random() * pool.length)];
    try {
      window.location.assign(new URL(picked.url, href).href);
    } catch (e) {
      window.location.href = picked.url;
    }
  }

  function preventMagnifierOnHold(el) {
    if (!el) return;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  function vibrateSuccess(strong = false) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(strong ? [70, 45, 90, 45, 160] : [65, 45, 120]);
      }
    } catch (e) {}
  }

  function formatStreakValue(val, unit, formatter) {
    if (typeof formatter === 'function') return formatter(val);
    return `${val}${unit}`;
  }

  function initShell(options = {}) {
    const games = getGamesList();
    const href = window.location.href;
    const matchedGame = games.find((g) => g.id && href.includes(`/${g.id}/`));
    const streakKey = options.streakKey || (matchedGame && matchedGame.streakKey) || 'pop_default_streak';
    const streakUnit =
      options.streakUnit ??
      options.unit ??
      (matchedGame && matchedGame.streakUnit) ??
      '連続';
    const formatStreak = options.formatStreak || null;

    let bestRecord = 0;
    try {
      const saved = parseFloat(localStorage.getItem(streakKey) || '0');
      if (!isNaN(saved)) bestRecord = Math.max(0, saved);
    } catch (e) {}

    const logoUrl = getLogoUrl();

    if (!document.querySelector('.pop-header')) {
      const header = document.createElement('header');
      header.className = 'pop-header';
      header.innerHTML = `
        <div class="pop-header-inner">
          <a href="../../index.html" class="pop-brand" aria-label="POP! トップへ">
            <img src="${logoUrl}" alt="POP!" class="pop-brand-img" onerror="this.style.display='none';this.insertAdjacentHTML('afterend','<span style=&quot;font-weight:900;font-size:1.35rem;color:var(--brand-color);&quot;>POP!</span>')" />
          </a>
          <div class="pop-header-actions">
            <div class="header-pill" title="最高記録">
              <span style="color:#f59e0b;">👑</span>
              <span id="bestStreakDisplay" style="color:var(--streak-val);font-family:'JetBrains Mono',monospace;">${formatStreakValue(bestRecord, streakUnit, formatStreak)}</span>
            </div>
            <button id="btnThemeToggle" class="header-pill" type="button" title="ライト/ダーク切替">
              <span id="themeIcon">🌙</span>
              <span id="themeLabel">ダーク</span>
            </button>
            <button id="btnAudioToggle" class="header-pill" type="button" title="音声切替">
              <span id="audioIcon">🔊</span>
            </button>
          </div>
        </div>
      `;
      document.body.prepend(header);
    }

    if (!document.querySelector('.ad-slot-spacer')) {
      const spacer = document.createElement('div');
      spacer.className = 'ad-slot-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      document.querySelector('.pop-header').after(spacer);
    }

    if (!document.getElementById('btnNextGame')) {
      const fab = document.createElement('button');
      fab.id = 'btnNextGame';
      fab.className = 'next-game-fab';
      fab.type = 'button';
      fab.innerHTML = '<span>次のゲーム🔀</span>';
      document.body.appendChild(fab);
    }

    applyTheme(getStoredTheme());
    setStoredMuted(getStoredMuted());

    document.getElementById('btnThemeToggle')?.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
    });

    document.getElementById('btnAudioToggle')?.addEventListener('click', () => {
      setStoredMuted(!getStoredMuted());
    });

    document.getElementById('btnNextGame')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      goToNextRandomGame();
    });

    function renderBestDisplay() {
      const bestEl = document.getElementById('bestStreakDisplay');
      if (bestEl) bestEl.textContent = formatStreakValue(bestRecord, streakUnit, formatStreak);
    }

    return {
      isMuted: getStoredMuted,
      vibrateSuccess,
      preventMagnifierOnHold,
      updateStreak(value) {
        const current = Number(value);
        if (isNaN(current) || current < 0) return;
        try {
          const stored = Number(localStorage.getItem(streakKey));
          if (Number.isFinite(stored) && stored > bestRecord) bestRecord = stored;
        } catch (e) {}
        if (current > bestRecord) {
          bestRecord = current;
          renderBestDisplay();
          try { localStorage.setItem(streakKey, String(bestRecord)); } catch (e) {}
        }
      }
    };
  }

  applyTheme(getStoredTheme());

  window.PopGameShell = {
    init: initShell,
    vibrateSuccess,
    preventMagnifierOnHold,
    goToNextRandomGame,
    isMuted: getStoredMuted
  };
})();
