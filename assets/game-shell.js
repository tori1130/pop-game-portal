async function refreshWorldRank() {
      const rankEl = document.getElementById('worldRankDisplay');
      if (!rankEl) return;
      try {
        const client = await ensureSupabaseReady();
        if (!client || !client.auth) {
          rankEl.textContent = '-位';
          return;
        }
        if (window.PortalAuth?.ready) await window.PortalAuth.ready();
        const { data: sessionData } = await client.auth.getSession();
        if (!sessionData?.session?.user) {
          rankEl.textContent = '-位';
          return;
        }
        const { data, error } = await client.rpc('get_my_game_rank', { p_game_id: gameId });
        if (error) throw error;
        rankEl.textContent = data ? `${Number(data).toLocaleString('ja-JP')}位` : '-位';
      } catch (e) {
        rankEl.textContent = '-位';
      }
    }

    if (!document.querySelector('.site-header')) {
      const header = document.createElement('header');
      header.className = 'site-header';
      header.innerHTML = `
        <div class="header-inner">
          <a href="../../index.html" class="brand" aria-label="POP! トップへ">
            <img src="${logoUrl}" alt="POP!" class="brand-logo-img" onerror="this.style.display='none';this.insertAdjacentHTML('afterend','<span style=&quot;font-weight:900;font-size:1.35rem;color:var(--brand-color);&quot;>POP!</span>')" />
          </a>
          <div class="header-actions">
            <button id="btnBestRankingTrigger" class="game-header-stat" type="button" title="最高記録・ランキングを見る">
              <span class="game-header-crown">👑</span>
              <span id="bestStreakDisplay" class="game-header-best">${formatStreakValue(bestRecord, streakUnit, formatStreak)}</span>
              <span class="game-header-rank-wrap">世界順位：<strong id="worldRankDisplay">-位</strong></span>
            </button>
            <button id="btnAudioToggle" class="game-header-audio-btn" type="button" title="音声切替" aria-label="音声切替">
              <span id="audioIcon">🔊</span>
            </button>
            <button id="themeToggle" class="btn" type="button" hidden>🌙</button>
          </div>
        </div>
      `;
      document.body.prepend(header);
    }

    if (!document.querySelector('.ad-slot-spacer')) {
      const spacer = document.createElement('div');
      spacer.className = 'ad-slot-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      document.querySelector('.site-header').after(spacer);
    }
