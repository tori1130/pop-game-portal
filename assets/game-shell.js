/**
 * ==========================================================================
 * POP! GAME PORTAL - SHARED SHELL SCRIPT
 * テーマ同期 / 音声ミュート引継ぎ / 固定ヘッダー / 次のゲーム遷移 / 成功振動 / ランキングモーダル
 * ==========================================================================
 */
(() => {
  'use strict';

  const FALLBACK_GAMES = [
    { id: '2048puzzle', title: '2048', url: '../2048puzzle/index.html', streakKey: '2048puzzle_best_score_v1', streakUnit: '点' },
    { id: 'animal-slide-5x5', title: 'アニマルスライド 5×5', url: '../animal-slide-5x5/index.html', streakKey: 'animal-slide-5x5_best_sec_v1', streakUnit: '秒' },
    { id: 'beer-pour', title: 'BEER POUR', url: '../beer-pour/index.html', streakKey: 'beer_pour_best_streak_v1', streakUnit: '連続' },
    { id: 'chicken-dice', title: 'CHICKEN DICE', url: '../chicken-dice/index.html', streakKey: 'chicken-dice_peak_bank_v1', streakUnit: '円' },
    { id: 'just-slash', title: 'JUST SLASH', url: '../just-slash/index.html', streakKey: 'just_slash_best_streak_v1', streakUnit: '連続' },
    { id: 'snake-game', title: 'ヘビゲーム', url: '../snake-game/index.html', streakKey: 'snake_game_best_streak_v1', streakUnit: '点' },
    { id: 'swing-hero', title: 'SWING HERO', url: '../swing-hero/index.html', streakKey: 'swing-hero_best_streak_v1', streakUnit: 'ステージ' }
  ];

  const RANKING_METRICS = {
    '2048puzzle': { label: '最高スコア', unit: '点', decimals: 0 },
    'animal-slide-5x5': { label: 'ベストタイム（5×5）', unit: '秒', decimals: 1 },
    'beer-pour': { label: '最高連続成功', unit: '連続', decimals: 0 },
    'chicken-dice': { label: '最高所持金', unit: '円', decimals: 0 },
    'just-slash': { label: '最高連続', unit: '連続', decimals: 0 },
    'snake-game': { label: '最高スコア', unit: '点', decimals: 0 },
    'swing-hero': { label: '最多クリアステージ', unit: 'ステージ', decimals: 0 }
  };

  const THEME_KEYS = ['pop_theme', 'portal_theme', 'theme', 'color-theme'];
  const MUTE_KEY = 'pop_audio_muted';
  const PAGE_SIZE = 50;

  function getShellScriptUrl() {
    const currentScript = document.currentScript || document.querySelector('script[src*="game-shell.js"]');
    return currentScript && currentScript.src ? currentScript.src : '';
  }

  function resolveFromShell(relativePath, fallback) {
    const shellSrc = getShellScriptUrl();
    if (shellSrc) {
      try {
        return new URL(relativePath, shellSrc).href;
      } catch (e) {}
    }
    return fallback;
  }

  function getLogoUrl() {
    return resolveFromShell('./img/pop-logo.png', '../../assets/img/pop-logo.png');
  }

  function loadScriptOnce(src, attrName) {
    return new Promise((resolve) => {
      if (!src) return resolve();
      const existing = attrName
        ? document.querySelector(`script[${attrName}="1"]`)
        : document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === '1') return resolve();
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => resolve(), { once: true });
        setTimeout(resolve, 600);
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      if (attrName) s.setAttribute(attrName, '1');
      s.async = true;
      s.onload = () => {
        s.dataset.loaded = '1';
        resolve();
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  function ensureCatalogLoaded() {
    if (window.PortalCatalog || window.PORTAL_GAMES) return Promise.resolve();
    const catalogSrc = resolveFromShell('./js/catalog.js', '../../assets/js/catalog.js');
    return loadScriptOnce(catalogSrc, 'data-pop-catalog');
  }

  const catalogReadyPromise = ensureCatalogLoaded();

  function ensureRecordSyncLoaded() {
    if (window.PopGameRecords) return;
    const src = resolveFromShell('./js/record-sync.js?v=2', '../../assets/js/record-sync.js?v=2');
    loadScriptOnce(src, 'data-pop-record-sync');
  }

  ensureRecordSyncLoaded();

  async function ensureSupabaseReady() {
    if (window.popSupabase) return window.popSupabase;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      await loadScriptOnce('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', 'data-pop-supabase-cdn');
    }
    if (!window.popSupabase) {
      const cfgSrc = resolveFromShell('./js/supabase-config.js?v=20261212', '../../assets/js/supabase-config.js?v=20261212');
      await loadScriptOnce(cfgSrc, 'data-pop-supabase-cfg');
    }
    return window.popSupabase || null;
  }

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
        title: g.title || g.id,
        url: resolveGameUrlFromShell(g.url, g.id),
        streakKey: g.streakKey || `${g.id.replace(/-/g, '_')}_best_streak_v1`,
        streakUnit: g.streakUnit || g.unit || '連続'
      }));
    }
    if (Array.isArray(window.PORTAL_GAMES) && window.PORTAL_GAMES.length > 0) {
      return window.PORTAL_GAMES.map((g) => ({
        id: g.id,
        title: g.title || g.id,
        url: resolveGameUrlFromShell(g.url, g.id),
        streakKey: g.streakKey || `${g.id.replace(/-/g, '_')}_best_streak_v1`,
        streakUnit: g.streakUnit || g.unit || '連続'
      }));
    }
    return FALLBACK_GAMES;
  }

  function detectCurrentGameId(explicitGameId) {
    if (explicitGameId && RANKING_METRICS[explicitGameId]) return explicitGameId;
    const href = window.location.href;
    const games = getGamesList();
    const matched = games.find((g) => g.id && href.includes(`/${g.id}/`));
    if (matched && RANKING_METRICS[matched.id]) return matched.id;
    const fallbackMatch = Object.keys(RANKING_METRICS).find((id) => href.includes(`/${id}/`));
    return fallbackMatch || 'just-slash';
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

  /* ========================================================================
     共通ランキングモーダル（全期間・1位から順・自分の行強調＆上下追従）
     ======================================================================== */
  let modalState = {
    built: false,
    gameId: 'just-slash',
    token: 0,
    loadedRows: [],
    myRankInfo: null,
    currentUser: null,
    hasMore: false,
    isLoading: false
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function isSafeHttpUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
      const parsed = new URL(url.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
      return false;
    }
  }

  function formatMetricValue(value, metric) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '-';
    return n.toLocaleString('ja-JP', {
      minimumFractionDigits: metric.decimals,
      maximumFractionDigits: metric.decimals
    }) + metric.unit;
  }

  function buildModalRowHtml(row, metric, extraClass = '') {
    const position = Number(row.rank);
    const safeAvatar = isSafeHttpUrl(row.avatar_url) ? row.avatar_url.trim() : '';
    const avatarHtml = safeAvatar
      ? `<img class="pop-rm-avatar" src="${escapeHtml(safeAvatar)}" alt="" loading="lazy" onerror="this.style.display='none'">`
      : `<span class="pop-rm-avatar" aria-hidden="true"></span>`;
    const cls = [row.is_me ? 'is-me' : '', extraClass].filter(Boolean).join(' ');
    return `<tr class="${cls}">
      <td class="pop-rm-pos">${position.toLocaleString('ja-JP')}位</td>
      <td><div class="pop-rm-player">${avatarHtml}<span>${escapeHtml(row.username || '名無し')}${row.is_me ? '（あなた）' : ''}</span></div></td>
      <td class="pop-rm-val">${formatMetricValue(row.record_value, metric)}</td>
    </tr>`;
  }

  function ensureRankingModalBuilt() {
    if (modalState.built) return;
    modalState.built = true;

    const style = document.createElement('style');
    style.id = 'popRankingModalStyle';
    style.textContent = `
      .pop-rm-backdrop {
        position: fixed;
        inset: 0;
        z-index: 90;
        background: rgba(0, 0, 0, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
      }
      .pop-rm-backdrop[hidden] { display: none; }
      .pop-rm-dialog {
        position: relative;
        width: 100%;
        max-width: 540px;
        max-height: 84dvh;
        background: var(--surface-card, #1b1510);
        color: var(--text-primary, #fef3c7);
        border: 1px solid var(--border-card, rgba(255,255,255,0.16));
        border-radius: 18px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .pop-rm-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 13px 16px;
        border-bottom: 1px solid var(--border-subtle, rgba(251,191,36,0.2));
      }
      .pop-rm-title-wrap { display: flex; flex-direction: column; gap: 2px; }
      .pop-rm-title { font-size: 1rem; font-weight: 900; margin: 0; }
      .pop-rm-sub { font-size: 0.74rem; color: var(--text-muted, #d6d3d1); }
      .pop-rm-close {
        border: 1px solid var(--pill-border, rgba(255,255,255,0.2));
        background: var(--surface-pill, #231c15);
        color: var(--text-primary, #fef3c7);
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 0.82rem;
        font-weight: 800;
        cursor: pointer;
      }
      .pop-rm-my-banner {
        padding: 8px 16px;
        font-size: 0.8rem;
        font-weight: 800;
        border-bottom: 1px solid var(--border-subtle, rgba(251,191,36,0.16));
        background: rgba(245, 158, 11, 0.08);
      }
      .pop-rm-sticky {
        flex-shrink: 0;
        border-bottom: 1.5px solid #f59e0b;
        background: var(--surface-card, #1b1510);
      }
      .pop-rm-sticky-bottom {
        border-bottom: 0;
        border-top: 1.5px solid #f59e0b;
      }
      .pop-rm-scroll {
        flex: 1 1 auto;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 8px 12px 14px;
      }
      .pop-rm-status {
        font-size: 0.78rem;
        color: var(--text-muted, #d6d3d1);
        padding: 4px 2px 8px;
      }
      .pop-rm-table {
        width: 100%;
        border-collapse: collapse;
      }
      .pop-rm-table th, .pop-rm-table td {
        padding: 9px 10px;
        border-bottom: 1px solid var(--border-subtle, rgba(255,255,255,0.08));
        font-size: 0.84rem;
        text-align: left;
      }
      .pop-rm-table th {
        font-size: 0.72rem;
        font-weight: 800;
        color: var(--text-muted, #d6d3d1);
      }
      .pop-rm-table tr:last-child td { border-bottom: 0; }
      .pop-rm-table tr.is-me {
        background: rgba(245, 158, 11, 0.24);
      }
      .pop-rm-pos {
        width: 66px;
        font-weight: 900;
        font-variant-numeric: tabular-nums;
      }
      .pop-rm-player {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 800;
      }
      .pop-rm-avatar {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid var(--border-subtle, rgba(255,255,255,0.16));
      }
      .pop-rm-val {
        text-align: right !important;
        font-weight: 900;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .pop-rm-table th:last-child { text-align: right; }
      .pop-rm-empty {
        text-align: center;
        padding: 20px 10px;
        color: var(--text-muted, #d6d3d1);
      }
      .pop-rm-more-wrap {
        margin-top: 10px;
        text-align: center;
      }
      .pop-rm-more-btn {
        border: 1px solid var(--pill-border, rgba(255,255,255,0.22));
        background: var(--surface-pill, #231c15);
        color: var(--text-primary, #fef3c7);
        border-radius: 999px;
        padding: 8px 16px;
        font-size: 0.82rem;
        font-weight: 800;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);

    const backdrop = document.createElement('div');
    backdrop.id = 'popRankingModalBackdrop';
    backdrop.className = 'pop-rm-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML = `
      <div class="pop-rm-dialog" role="dialog" aria-modal="true" aria-labelledby="popRmTitle">
        <div class="pop-rm-head">
          <div class="pop-rm-title-wrap">
            <h2 id="popRmTitle" class="pop-rm-title">ランキング</h2>
            <div class="pop-rm-sub">全期間・1位から順に表示</div>
          </div>
          <button type="button" id="popRmClose" class="pop-rm-close">閉じる ✕</button>
        </div>
        <div id="popRmMyBanner" class="pop-rm-my-banner">順位を確認中...</div>
        <div id="popRmStickyTop" class="pop-rm-sticky pop-rm-sticky-top" hidden></div>
        <div id="popRmScroll" class="pop-rm-scroll">
          <div id="popRmStatus" class="pop-rm-status">読み込み中...</div>
          <table class="pop-rm-table">
            <thead>
              <tr>
                <th>順位</th>
                <th>プレイヤー</th>
                <th id="popRmValHeading">記録</th>
              </tr>
            </thead>
            <tbody id="popRmRows"></tbody>
          </table>
          <div class="pop-rm-more-wrap">
            <button type="button" id="popRmMoreBtn" class="pop-rm-more-btn" hidden>さらに50件表示</button>
          </div>
        </div>
        <div id="popRmStickyBottom" class="pop-rm-sticky pop-rm-sticky-bottom" hidden></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const closeModal = () => {
      backdrop.hidden = true;
    };

    document.getElementById('popRmClose')?.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !backdrop.hidden) closeModal();
    });

    document.getElementById('popRmScroll')?.addEventListener('scroll', updateModalStickyMe, { passive: true });
    document.getElementById('popRmMoreBtn')?.addEventListener('click', () => {
      if (!modalState.hasMore || modalState.isLoading) return;
      fetchModalPage(modalState.gameId, modalState.loadedRows.length, modalState.token);
    });
  }

  function updateModalStickyMe() {
    const topEl = document.getElementById('popRmStickyTop');
    const bottomEl = document.getElementById('popRmStickyBottom');
    const scrollEl = document.getElementById('popRmScroll');
    const rowsBody = document.getElementById('popRmRows');
    if (!topEl || !bottomEl || !scrollEl || !rowsBody) return;

    topEl.hidden = true;
    bottomEl.hidden = true;

    const metric = RANKING_METRICS[modalState.gameId];
    if (!metric || !modalState.currentUser || !modalState.myRankInfo) return;

    const myRankNum = Number(modalState.myRankInfo.rank);
    if (!Number.isFinite(myRankNum) || myRankNum <= 0) return;

    const stickyTableHtml = `<table class="pop-rm-table"><tbody>${buildModalRowHtml(modalState.myRankInfo, metric, 'is-sticky-me')}</tbody></table>`;
    const meRow = rowsBody.querySelector('tr.is-me');

    if (!meRow) {
      if (!modalState.loadedRows.length) {
        bottomEl.innerHTML = stickyTableHtml;
        bottomEl.hidden = false;
        return;
      }
      const maxLoaded = Number(modalState.loadedRows[modalState.loadedRows.length - 1].rank);
      if (myRankNum < Number(modalState.loadedRows[0].rank)) {
        topEl.innerHTML = stickyTableHtml;
        topEl.hidden = false;
      } else if (myRankNum > maxLoaded) {
        bottomEl.innerHTML = stickyTableHtml;
        bottomEl.hidden = false;
      }
      return;
    }

    const rowRect = meRow.getBoundingClientRect();
    const scrollRect = scrollEl.getBoundingClientRect();

    if (rowRect.bottom < scrollRect.top + 4) {
      topEl.innerHTML = stickyTableHtml;
      topEl.hidden = false;
    } else if (rowRect.top > scrollRect.bottom - 4) {
      bottomEl.innerHTML = stickyTableHtml;
      bottomEl.hidden = false;
    }
  }

  function renderModalRows(metric) {
    const rowsBody = document.getElementById('popRmRows');
    if (!rowsBody) return;
    if (!modalState.loadedRows.length) {
      rowsBody.innerHTML = '<tr><td colspan="3" class="pop-rm-empty">まだランキング対象の記録がありません。</td></tr>';
      updateModalStickyMe();
      return;
    }
    rowsBody.innerHTML = modalState.loadedRows.map((row) => buildModalRowHtml(row, metric)).join('');
    updateModalStickyMe();
  }

  async function loadModalMyRank(client, gameId, metric, token) {
    const banner = document.getElementById('popRmMyBanner');
    modalState.myRankInfo = null;
    if (!banner) return;

    if (!modalState.currentUser) {
      banner.textContent = '自分の順位を確認するにはGoogleログインしてください。';
      return;
    }

    const { data, error } = await client.rpc('get_my_game_rank', { p_game_id: gameId });
    if (error) throw error;
    if (token !== modalState.token) return;

    const rank = data === null ? null : Number(data);
    if (!rank) {
      banner.textContent = 'まだこのゲームのランキング記録がありません。';
      return;
    }
    banner.innerHTML = `あなたの現在順位：<strong>${rank.toLocaleString('ja-JP')}位</strong>`;

    const { data: aroundData, error: aroundError } = await client.rpc('get_game_leaderboard', {
      p_game_id: gameId,
      p_offset: Math.max(0, rank - 1),
      p_limit: 1
    });
    if (token !== modalState.token) return;

    if (!aroundError && Array.isArray(aroundData) && aroundData[0]) {
      modalState.myRankInfo = {
        ...aroundData[0],
        rank,
        is_me: true,
        username: aroundData[0].username || modalState.currentUser.user_metadata?.full_name || 'あなた'
      };
    } else {
      modalState.myRankInfo = {
        rank,
        username: modalState.currentUser.user_metadata?.full_name || 'あなた',
        avatar_url: modalState.currentUser.user_metadata?.avatar_url || '',
        record_value: '',
        is_me: true
      };
    }
    if (metric) updateModalStickyMe();
  }

  async function fetchModalPage(gameId, offset, token) {
    const metric = RANKING_METRICS[gameId];
    const statusEl = document.getElementById('popRmStatus');
    const moreBtn = document.getElementById('popRmMoreBtn');
    if (!metric || modalState.isLoading) return;

    modalState.isLoading = true;
    if (moreBtn) moreBtn.disabled = true;

    try {
      const client = await ensureSupabaseReady();
      if (!client) throw new Error('Supabase client unavailable');

      const { data, error } = await client.rpc('get_game_leaderboard', {
        p_game_id: gameId,
        p_offset: offset,
        p_limit: PAGE_SIZE
      });
      if (error) throw error;
      if (token !== modalState.token) return;

      const batch = Array.isArray(data) ? data : [];
      modalState.loadedRows = offset === 0 ? batch : modalState.loadedRows.concat(batch);
      modalState.hasMore = batch.length === PAGE_SIZE;

      renderModalRows(metric);

      if (statusEl) {
        statusEl.textContent = modalState.loadedRows.length
          ? `1位〜${modalState.loadedRows.length.toLocaleString('ja-JP')}位を表示中`
          : 'まだランキング対象の記録がありません。';
      }
      if (moreBtn) {
        moreBtn.hidden = !modalState.hasMore;
        moreBtn.textContent = modalState.hasMore ? 'さらに50件表示' : '';
      }
    } catch (err) {
      if (token !== modalState.token) return;
      console.error('[POP! Ranking Modal] 読み込み失敗:', err);
      if (statusEl) statusEl.textContent = 'ランキングを読み込めませんでした。';
    } finally {
      if (token === modalState.token) {
        modalState.isLoading = false;
        if (moreBtn) moreBtn.disabled = false;
      }
    }
  }

  async function openRankingModal(explicitGameId) {
    ensureRankingModalBuilt();
    await catalogReadyPromise;

    const gameId = detectCurrentGameId(explicitGameId);
    const metric = RANKING_METRICS[gameId] || { label: '記録', unit: '', decimals: 0 };
    const games = getGamesList();
    const matched = games.find((g) => g.id === gameId);
    const gameTitle = (matched && matched.title) || gameId;

    const backdrop = document.getElementById('popRankingModalBackdrop');
    const titleEl = document.getElementById('popRmTitle');
    const headingEl = document.getElementById('popRmValHeading');
    const statusEl = document.getElementById('popRmStatus');
    const bannerEl = document.getElementById('popRmMyBanner');
    const rowsBody = document.getElementById('popRmRows');
    const topSticky = document.getElementById('popRmStickyTop');
    const bottomSticky = document.getElementById('popRmStickyBottom');
    const moreBtn = document.getElementById('popRmMoreBtn');
    const scrollEl = document.getElementById('popRmScroll');

    const token = ++modalState.token;
    modalState.gameId = gameId;
    modalState.loadedRows = [];
    modalState.myRankInfo = null;
    modalState.hasMore = false;

    if (titleEl) titleEl.textContent = `${gameTitle} ランキング`;
    if (headingEl) headingEl.textContent = metric.label;
    if (statusEl) statusEl.textContent = 'ランキングを読み込み中...';
    if (bannerEl) bannerEl.textContent = '順位を確認中...';
    if (rowsBody) rowsBody.innerHTML = '';
    if (topSticky) topSticky.hidden = true;
    if (bottomSticky) bottomSticky.hidden = true;
    if (moreBtn) moreBtn.hidden = true;
    if (scrollEl) scrollEl.scrollTop = 0;

    if (backdrop) backdrop.hidden = false;

    const client = await ensureSupabaseReady();
    if (token !== modalState.token) return;

    if (client && client.auth) {
      try {
        if (window.PortalAuth?.ready) await window.PortalAuth.ready();
        const { data } = await client.auth.getSession();
        modalState.currentUser = data?.session?.user || null;
      } catch (e) {
        modalState.currentUser = null;
      }
    }

    await Promise.all([
      fetchModalPage(gameId, 0, token),
      client
        ? loadModalMyRank(client, gameId, metric, token).catch((err) => {
            console.error('[POP! Ranking Modal] 自分の順位取得失敗:', err);
          })
        : Promise.resolve()
    ]);
  }

  function initShell(options = {}) {
    ensureRankingModalBuilt();

    const games = getGamesList();
    const href = window.location.href;
    const matchedGame = games.find((g) => g.id && href.includes(`/${g.id}/`));
    const gameId = detectCurrentGameId(options.gameId || (matchedGame && matchedGame.id));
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
            <button id="btnBestRankingTrigger" class="header-pill" type="button" title="最高記録・ランキングを見る">
              <span style="color:#f59e0b;">👑</span>
              <span id="bestStreakDisplay" style="color:var(--streak-val);font-family:'JetBrains Mono',monospace;">${formatStreakValue(bestRecord, streakUnit, formatStreak)}</span>
            </button>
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

    document.getElementById('btnBestRankingTrigger')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openRankingModal(gameId);
    });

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
      openRankingModal: (targetId) => openRankingModal(targetId || gameId),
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
    openRankingModal,
    isMuted: getStoredMuted
  };
})();
