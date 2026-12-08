/**
 * ==========================================================================
 * POP! GAME PORTAL - SHARED SHELL SCRIPT
 * テーマ同期 / 音声ミュート引継ぎ / 固定ヘッダー / 次のゲーム遷移 / 成功振動
 * ==========================================================================
 */
(() => {
  'use strict';

  const GAMES = [
    { id: 'beer-pour', path: '../beer-pour/index.html' },
    { id: 'chicken-dice', path: '../chicken-dice/index.html' },
    { id: 'just-slash', path: '../just-slash/index.html' }
  ];

  const THEME_KEYS = ['pop_theme', 'portal_theme', 'theme', 'color-theme'];
  const MUTE_KEY = 'pop_audio_muted';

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

  function goToNextRandomGame() {
    const href = window.location.href;
    const candidates = GAMES.filter((g) => !href.includes(`/${g.id}/`));
    const pool = candidates.length > 0 ? candidates : GAMES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    try {
      window.location.assign(new URL(picked.path, href).href);
    } catch (e) {
      window.location.href = picked.path;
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

  function initShell(options = {}) {
    const streakKey = options.streakKey || 'pop_default_streak';
    let bestStreak = 0;
    try {
      const saved = parseInt(localStorage.getItem(streakKey) || '0', 10);
      if (!isNaN(saved)) bestStreak = Math.max(0, saved);
    } catch (e) {}

    // ヘッダーが未配置なら自動挿入
    if (!document.querySelector('.pop-header')) {
      const header = document.createElement('header');
      header.className = 'pop-header';
      header.innerHTML = `
        <div class="pop-header-inner">
          <a href="../../index.html" class="pop-brand">POP!</a>
          <div class="pop-header-actions">
            <div id="headerComboPill" class="hidden combo-pill">
              <span>🔥</span>
              <span id="headerComboText" style="font-family:'JetBrains Mono',monospace;">2連続</span>
            </div>
            <div class="header-pill" title="連続成功記録">
              <span style="color:#f59e0b;">👑</span>
              <span id="bestStreakDisplay" style="color:var(--streak-val);font-family:'JetBrains Mono',monospace;">${bestStreak}連</span>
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

    // 広告スペーサーが未配置なら挿入
    if (!document.querySelector('.ad-slot-spacer')) {
      const spacer = document.createElement('div');
      spacer.className = 'ad-slot-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      document.querySelector('.pop-header').after(spacer);
    }

    // 「次のゲーム🔀」ボタンが未配置なら自動挿入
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

    return {
      isMuted: getStoredMuted,
      vibrateSuccess,
      preventMagnifierOnHold,
      updateStreak(comboCount) {
        const pill = document.getElementById('headerComboPill');
        const pillText = document.getElementById('headerComboText');
        if (pill && pillText) {
          if (comboCount >= 2) {
            pill.classList.remove('hidden');
            pillText.textContent = `${comboCount}連続‼️`;
          } else {
            pill.classList.add('hidden');
          }
        }
        if (comboCount > bestStreak) {
          bestStreak = comboCount;
          const bestEl = document.getElementById('bestStreakDisplay');
          if (bestEl) bestEl.textContent = `${bestStreak}連`;
          try { localStorage.setItem(streakKey, String(bestStreak)); } catch (e) {}
        }
      }
    };
  }

  // 描画前に即座にテーマ適用（白画面チラつき防止）
  applyTheme(getStoredTheme());

  window.PopGameShell = {
    init: initShell,
    vibrateSuccess,
    preventMagnifierOnHold,
    goToNextRandomGame,
    isMuted: getStoredMuted
  };
})();
