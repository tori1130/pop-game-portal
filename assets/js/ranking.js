(() => {
  'use strict';

  const client = window.popSupabase;
  const gameSelect = document.getElementById('gameSelect');
  const jumps = document.getElementById('rankingJumps');
  const status = document.getElementById('rankingStatus');
  const tableWrap = document.getElementById('rankingTableWrap');
  const rowsEl = document.getElementById('rankingRows');
  const valueHeading = document.getElementById('valueHeading');
  const myRankEl = document.getElementById('myRank');

  const METRICS = {
    '2048puzzle': { label: '最高スコア', unit: '点', decimals: 0 },
    'animal-slide-5x5': { label: 'ベストタイム（5×5）', unit: '秒', decimals: 1, lowerIsBetter: true },
    'beer-pour': { label: '最高連続成功', unit: '連続', decimals: 0 },
    'chicken-dice': { label: '最高所持金', unit: '円', decimals: 0 },
    'just-slash': { label: '最高飛距離', unit: 'm', decimals: 2 },
    'snake-game': { label: '最高スコア', unit: '点', decimals: 0 },
    'swing-hero': { label: '最多クリアステージ', unit: 'ステージ', decimals: 0 }
  };

  let currentMode = 'top';
  let requestToken = 0;
  let currentUser = null;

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

  function setActiveMode(mode) {
    currentMode = mode;
    jumps.querySelectorAll('button').forEach((button) => {
      const active = button.dataset.mode === mode ||
        (mode === 'rank100' && button.dataset.rank === '100') ||
        (mode === 'rank500' && button.dataset.rank === '500') ||
        (mode === 'rank1000' && button.dataset.rank === '1000');
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderRows(rows, metric) {
    if (!rows.length) {
      rowsEl.innerHTML = '<tr><td colspan="3" class="ranking-empty">まだランキング対象の記録がありません。</td></tr>';
      tableWrap.hidden = false;
      return;
    }

    rowsEl.innerHTML = rows.map((row) => {
      const position = Number(row.rank);
      const safeAvatarUrl = isSafeHttpUrl(row.avatar_url) ? row.avatar_url.trim() : '';
      const avatar = safeAvatarUrl
        ? '<img class="ranking-avatar" src="' + escapeHtml(safeAvatarUrl) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : '<span class="ranking-avatar" aria-hidden="true"></span>';
      return '<tr class="' + (row.is_me ? 'is-me' : '') + '">' +
        '<td class="ranking-position">' + position.toLocaleString('ja-JP') + '位</td>' +
        '<td><div class="ranking-player">' + avatar + '<span>' + escapeHtml(row.username || '名無し') + (row.is_me ? '（あなた）' : '') + '</span></div></td>' +
        '<td class="ranking-value">' + formatValue(row.record_value, metric) + '</td>' +
      '</tr>';
    }).join('');
    tableWrap.hidden = false;
  }

  async function getCurrentUser() {
    if (window.PortalAuth?.ready) await window.PortalAuth.ready();
    const { data } = await client.auth.getSession();
    currentUser = data?.session?.user || null;
  }

  async function loadMyRank(gameId) {
    if (!currentUser) {
      myRankEl.hidden = false;
      myRankEl.textContent = '自分の順位を確認するにはGoogleログインしてください。';
      return null;
    }
    const { data, error } = await client.rpc('get_my_game_rank', { p_game_id: gameId });
    if (error) throw error;
    const rank = data === null ? null : Number(data);
    myRankEl.hidden = false;
    myRankEl.innerHTML = rank
      ? 'あなたの現在の順位：<strong>' + rank.toLocaleString('ja-JP') + '位</strong>'
      : 'まだこのゲームのランキング記録がありません。ゲームをプレイすると順位に反映されます。';
    return rank;
  }

  async function loadRanking() {
    const token = ++requestToken;
    const gameId = gameSelect.value;
    const metric = METRICS[gameId];
    if (!metric) return;
    valueHeading.textContent = metric.label;
    tableWrap.hidden = true;
    myRankEl.hidden = true;
    setStatus('ランキングを読み込み中...');

    try {
      let offset = 0;
      if (currentMode === 'me') {
        const rank = await loadMyRank(gameId);
        if (token !== requestToken) return;
        if (!rank) {
          setStatus(currentUser ? 'ランキング記録がありません。' : 'ログインすると自分の順位を確認できます。');
          rowsEl.innerHTML = '';
          return;
        }
        offset = Math.max(0, rank - 1);
      } else if (currentMode !== 'top') {
        offset = Number(currentMode.replace('rank', '')) - 1;
      }

      const { data, error } = await client.rpc('get_game_leaderboard', {
        p_game_id: gameId,
        p_offset: offset,
        p_limit: 50
      });
      if (error) throw error;
      if (token !== requestToken) return;

      const rows = Array.isArray(data) ? data : [];
      const first = rows.length ? Number(rows[0].rank) : 0;
      const last = rows.length ? Number(rows[rows.length - 1].rank) : 0;
      renderRows(rows, metric);
      if (!rows.length) {
        setStatus('まだランキング対象の記録がありません。');
      } else {
        setStatus(first.toLocaleString('ja-JP') + '位〜' + last.toLocaleString('ja-JP') + '位を表示中');
      }
    } catch (error) {
      console.error('[POP! Ranking] 読み込み失敗:', error);
      setStatus('ランキングを読み込めませんでした。時間をおいて再読み込みしてください。', true);
    }
  }

  function populateGames() {
    const games = window.PortalCatalog.getSortedGames();
    gameSelect.innerHTML = games.map((game) =>
      '<option value="' + escapeHtml(game.id) + '">' + escapeHtml(game.title) + '</option>'
    ).join('');
    const requested = new URLSearchParams(window.location.search).get('game');
    if (requested && METRICS[requested]) gameSelect.value = requested;
  }

  jumps.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-mode], button[data-rank]');
    if (!button) return;
    if (button.dataset.mode) setActiveMode(button.dataset.mode);
    else setActiveMode('rank' + button.dataset.rank);
    loadRanking();
  });

  gameSelect.addEventListener('change', loadRanking);

  async function boot() {
    if (!client) {
      setStatus('ランキング機能を初期化できませんでした。', true);
      return;
    }
    populateGames();
    await getCurrentUser();
    setActiveMode('top');
    await loadRanking();
  }

  boot();
})();
