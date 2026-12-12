(() => {
  'use strict';

  const client = window.popSupabase;
  const gameSelect = document.getElementById('gameSelect');
  const status = document.getElementById('rankingStatus');
  const tableWrap = document.getElementById('rankingTableWrap');
  const rowsEl = document.getElementById('rankingRows');
  const valueHeading = document.getElementById('valueHeading');
  const myRankEl = document.getElementById('myRank');
  const stickyTopEl = document.getElementById('stickyMeTop');
  const stickyBottomEl = document.getElementById('stickyMeBottom');
  const loadMoreBtn = document.getElementById('loadMoreBtn');

  const METRICS = {
    '2048puzzle': { label: '最高スコア', unit: '点', decimals: 0 },
    'animal-slide-5x5': { label: 'ベストタイム（5×5）', unit: '秒', decimals: 1, lowerIsBetter: true },
    'beer-pour': { label: '最高連続成功', unit: '連続', decimals: 0 },
    'chicken-dice': { label: '最高所持金', unit: '円', decimals: 0 },
    'just-slash': { label: '最高連続', unit: '連続', decimals: 0 },
    'snake-game': { label: '最高スコア', unit: '点', decimals: 0 },
    'swing-hero': { label: '最多クリアステージ', unit: 'ステージ', decimals: 0 }
  };

  const PAGE_SIZE = 50;

  let requestToken = 0;
  let currentUser = null;
  let loadedRows = [];
  let myRankInfo = null;
  let hasMore = false;
  let isLoading = false;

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
    } catch {
      return false;
    }
  }

  function formatValue(value, metric) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '-';
    return n.toLocaleString('ja-JP', {
      minimumFractionDigits: metric.decimals,
      maximumFractionDigits: metric.decimals
    }) + metric.unit;
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? '#dc2626' : '';
  }

  function buildRowHtml(row, metric, extraClass = '') {
    const position = Number(row.rank);
    const safeAvatarUrl = isSafeHttpUrl(row.avatar_url) ? row.avatar_url.trim() : '';
    const avatar = safeAvatarUrl
      ? '<img class="ranking-avatar" src="' + escapeHtml(safeAvatarUrl) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
      : '<span class="ranking-avatar" aria-hidden="true"></span>';
    const classes = [row.is_me ? 'is-me' : '', extraClass].filter(Boolean).join(' ');
    return '<tr class="' + classes + '">' +
      '<td class="ranking-position">' + position.toLocaleString('ja-JP') + '位</td>' +
      '<td><div class="ranking-player">' + avatar + '<span>' + escapeHtml(row.username || '名無し') + (row.is_me ? '（あなた）' : '') + '</span></div></td>' +
      '<td class="ranking-value">' + formatValue(row.record_value, metric) + '</td>' +
    '</tr>';
  }

  function scrollToMyRow(scrollBehavior = 'smooth') {
    if (!myRankInfo) return;
    const targetRow = rowsEl.querySelector('tr.is-me');
    if (targetRow) {
      targetRow.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
      return;
    }

    const myRankNum = Number(myRankInfo.rank);
    if (!Number.isFinite(myRankNum) || myRankNum <= 0) return;

    const token = requestToken;
    const gameId = gameSelect.value;
    const metric = METRICS[gameId];
    if (!metric || isLoading) return;

    const targetOffset = Math.max(0, Math.floor((myRankNum - 1) / PAGE_SIZE) * PAGE_SIZE);
    isLoading = true;
    setStatus('自分の順位付近を読み込み中...');

    client.rpc('get_game_leaderboard', {
      p_game_id: gameId,
      p_offset: targetOffset,
      p_limit: PAGE_SIZE
    }).then(({ data, error }) => {
      if (error) throw error;
      if (token !== requestToken) return;
      const batch = Array.isArray(data) ? data : [];
      const existingRanks = new Set(loadedRows.map((r) => Number(r.rank)));
      const merged = loadedRows.concat(batch.filter((r) => !existingRanks.has(Number(r.rank))));
      merged.sort((a, b) => Number(a.rank) - Number(b.rank));
      loadedRows = merged;
      hasMore = batch.length === PAGE_SIZE;
      renderAllRows(metric);
      setStatus('1位〜' + loadedRows.length.toLocaleString('ja-JP') + '位を表示中');
      if (loadMoreBtn) {
        loadMoreBtn.hidden = !hasMore;
        loadMoreBtn.textContent = hasMore ? 'さらに50件表示' : '';
      }
      requestAnimationFrame(() => {
        const row = rowsEl.querySelector('tr.is-me');
        if (row) row.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
      });
    }).catch((err) => {
      console.error('[POP! Ranking] 自分の順位周辺取得失敗:', err);
    }).finally(() => {
      if (token === requestToken) isLoading = false;
    });
  }

  function updateStickyMe() {
    if (!stickyTopEl || !stickyBottomEl) return;
    stickyTopEl.hidden = true;
    stickyBottomEl.hidden = true;

    if (!currentUser || !myRankInfo) return;
    const myRankNum = Number(myRankInfo.rank);
    if (!Number.isFinite(myRankNum) || myRankNum <= 0) return;

    const metric = METRICS[gameSelect.value];
    if (!metric) return;

    const stickyHtml = '<table class="ranking-table ranking-sticky-table"><tbody>' +
      buildRowHtml(myRankInfo, metric, 'is-sticky-me') +
    '</tbody></table>';

    const meRowInDom = rowsEl.querySelector('tr.is-me');
    if (!meRowInDom) {
      if (!loadedRows.length) {
        stickyBottomEl.innerHTML = stickyHtml;
        stickyBottomEl.hidden = false;
        return;
      }
      const maxLoadedRank = Number(loadedRows[loadedRows.length - 1].rank);
      if (myRankNum < Number(loadedRows[0].rank)) {
        stickyTopEl.innerHTML = stickyHtml;
        stickyTopEl.hidden = false;
      } else if (myRankNum > maxLoadedRank) {
        stickyBottomEl.innerHTML = stickyHtml;
        stickyBottomEl.hidden = false;
      }
      return;
    }

    const rect = meRowInDom.getBoundingClientRect();
    const headerHeight = 120;

    if (rect.bottom < headerHeight) {
      stickyTopEl.innerHTML = stickyHtml;
      stickyTopEl.hidden = false;
    } else if (rect.top > window.innerHeight - 64) {
      stickyBottomEl.innerHTML = stickyHtml;
      stickyBottomEl.hidden = false;
    }
  }

  function renderAllRows(metric) {
    if (!loadedRows.length) {
      rowsEl.innerHTML = '<tr><td colspan="3" class="ranking-empty">まだランキング対象の記録がありません。</td></tr>';
      tableWrap.hidden = false;
      updateStickyMe();
      return;
    }
    rowsEl.innerHTML = loadedRows.map((row) => buildRowHtml(row, metric)).join('');
    tableWrap.hidden = false;
    updateStickyMe();
  }

  async function getCurrentUser() {
    if (window.PortalAuth?.ready) await window.PortalAuth.ready();
    const { data } = await client.auth.getSession();
    currentUser = data?.session?.user || null;
  }

  async function loadMyRankInfo(gameId, metric) {
    myRankInfo = null;
    if (!currentUser) {
      myRankEl.hidden = false;
      myRankEl.textContent = '自分の順位を確認するにはGoogleログインしてください。';
      return;
    }
    const { data, error } = await client.rpc('get_my_game_rank', { p_game_id: gameId });
    if (error) throw error;
    const rank = data === null ? null : Number(data);
    myRankEl.hidden = false;
    if (!rank) {
      myRankEl.textContent = 'まだこのゲームのランキング記録がありません。ゲームをプレイすると順位に反映されます。';
      return;
    }
    myRankEl.innerHTML = 'あなたの現在の順位：<strong>' + rank.toLocaleString('ja-JP') + '位</strong>';

    const { data: aroundData, error: aroundError } = await client.rpc('get_game_leaderboard', {
      p_game_id: gameId,
      p_offset: Math.max(0, rank - 1),
      p_limit: 1
    });
    if (!aroundError && Array.isArray(aroundData) && aroundData[0]) {
      myRankInfo = {
        ...aroundData[0],
        rank,
        is_me: true,
        username: aroundData[0].username || currentUser.user_metadata?.full_name || currentUser.email || 'あなた'
      };
    } else {
      myRankInfo = {
        rank,
        username: currentUser.user_metadata?.full_name || currentUser.email || 'あなた',
        avatar_url: currentUser.user_metadata?.avatar_url || '',
        record_value: '',
        is_me: true
      };
    }
    if (metric) updateStickyMe();
  }

  async function fetchPage(gameId, offset, token) {
    const metric = METRICS[gameId];
    if (!metric || isLoading) return;
    isLoading = true;
    if (loadMoreBtn) loadMoreBtn.disabled = true;

    try {
      const { data, error } = await client.rpc('get_game_leaderboard', {
        p_game_id: gameId,
        p_offset: offset,
        p_limit: PAGE_SIZE
      });
      if (error) throw error;
      if (token !== requestToken) return;

      const batch = Array.isArray(data) ? data : [];
      loadedRows = offset === 0 ? batch : loadedRows.concat(batch);
      hasMore = batch.length === PAGE_SIZE;

      renderAllRows(metric);

      if (!loadedRows.length) {
        setStatus('まだランキング対象の記録がありません。');
      } else {
        setStatus('1位〜' + loadedRows.length.toLocaleString('ja-JP') + '位を表示中');
      }

      if (loadMoreBtn) {
        loadMoreBtn.hidden = !hasMore;
        loadMoreBtn.textContent = hasMore ? 'さらに50件表示' : '';
      }
    } catch (error) {
      if (token !== requestToken) return;
      console.error('[POP! Ranking] 読み込み失敗:', error);
      setStatus('ランキングを読み込めませんでした。時間をおいて再読み込みしてください。', true);
    } finally {
      if (token === requestToken) {
        isLoading = false;
        if (loadMoreBtn) loadMoreBtn.disabled = false;
      }
    }
  }

  async function resetAndLoad() {
    const token = ++requestToken;
    const gameId = gameSelect.value;
    const metric = METRICS[gameId];
    if (!metric) return;

    loadedRows = [];
    myRankInfo = null;
    hasMore = false;
    valueHeading.textContent = metric.label;
    tableWrap.hidden = true;
    myRankEl.hidden = true;
    if (stickyTopEl) stickyTopEl.hidden = true;
    if (stickyBottomEl) stickyBottomEl.hidden = true;
    if (loadMoreBtn) loadMoreBtn.hidden = true;
    setStatus('ランキングを読み込み中...');

    await Promise.all([
      fetchPage(gameId, 0, token),
      loadMyRankInfo(gameId, metric).catch((err) => {
        console.error('[POP! Ranking] 自分の順位取得失敗:', err);
      })
    ]);
  }

  function populateGames() {
    const games = window.PortalCatalog.getSortedGames();
    gameSelect.innerHTML = games.map((game) =>
      '<option value="' + escapeHtml(game.id) + '">' + escapeHtml(game.title) + '</option>'
    ).join('');
    const requested = new URLSearchParams(window.location.search).get('game');
    if (requested && METRICS[requested]) gameSelect.value = requested;
  }

  gameSelect.addEventListener('change', resetAndLoad);

  stickyTopEl?.addEventListener('click', () => scrollToMyRow('smooth'));
  stickyBottomEl?.addEventListener('click', () => scrollToMyRow('smooth'));
  stickyTopEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      scrollToMyRow('smooth');
    }
  });
  stickyBottomEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      scrollToMyRow('smooth');
    }
  });

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      if (!hasMore || isLoading) return;
      fetchPage(gameSelect.value, loadedRows.length, requestToken);
    });
  }

  window.addEventListener('scroll', updateStickyMe, { passive: true });
  window.addEventListener('resize', updateStickyMe, { passive: true });

  async function boot() {
    if (!client) {
      setStatus('ランキング機能を初期化できませんでした。', true);
      return;
    }
    populateGames();
    await getCurrentUser();
    await resetAndLoad();
  }

  boot();
})();
