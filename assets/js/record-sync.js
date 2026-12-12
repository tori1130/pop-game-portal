/* POP! account-wide personal record synchronization */
(() => {
  'use strict';

  const RECORDS = [
    { game_id: '2048puzzle', record_key: '2048puzzle_best_score_v1', storage_key: '2048puzzle_best_score_v1', better: 'max' },
    { game_id: '2048puzzle', record_key: '2048puzzle_best_streak_v1', storage_key: '2048puzzle_best_streak_v1', better: 'max' },
    { game_id: 'animal-slide-5x5', record_key: 'animal-slide-3x3_best_sec_v1', storage_key: 'animal-slide-3x3_best_sec_v1', better: 'min' },
    { game_id: 'animal-slide-5x5', record_key: 'animal-slide-4x4_best_sec_v1', storage_key: 'animal-slide-4x4_best_sec_v1', better: 'min' },
    { game_id: 'animal-slide-5x5', record_key: 'animal-slide-5x5_best_sec_v1', storage_key: 'animal-slide-5x5_best_sec_v1', better: 'min' },
    { game_id: 'animal-slide-5x5', record_key: 'animal-slide-5x5_best_streak_v1', storage_key: 'animal-slide-5x5_best_streak_v1', better: 'max' },
    { game_id: 'beer-pour', record_key: 'beer_pour_best_streak_v1', storage_key: 'beer_pour_best_streak_v1', better: 'max' },
    { game_id: 'chicken-dice', record_key: 'chicken-dice_peak_bank_v1', storage_key: 'chicken-dice_peak_bank_v1', better: 'max' },
    { game_id: 'chicken-dice', record_key: 'chicken-dice_best_streak_v1', storage_key: 'chicken-dice_best_streak_v1', better: 'max' },
    { game_id: 'just-slash', record_key: 'just_slash_best_streak_v1', storage_key: 'just_slash_best_streak_v1', better: 'max' },
    { game_id: 'just-slash', record_key: 'just_slash_best_distance_v1', storage_key: 'just_slash_best_distance_v1', better: 'max' },
    { game_id: 'just-slash', record_key: 'just-slash_best_streak_v1', storage_key: 'just-slash_best_streak_v1', better: 'max' },
    { game_id: 'snake-game', record_key: 'snake_game_best_streak_v1', storage_key: 'snake_game_best_streak_v1', better: 'max' },
    { game_id: 'swing-hero', record_key: 'swing-hero_best_streak_v1', storage_key: 'swing-hero_best_streak_v1', better: 'max' }
  ];
  const BY_STORAGE_KEY = new Map(RECORDS.map((r) => [r.storage_key, r]));
  const RECORD_SYNC_SCRIPT_URL = document.currentScript?.src ||
    new URL('/assets/js/record-sync.js', window.location.origin).href;
  let client = null;
  let syncing = false;
  let syncQueued = false;
  let applyingRemote = false;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = Array.from(document.scripts).find((s) => s.src === src);
      if (existing) {
        if (existing.dataset.loaded === '1') return resolve();
        existing.addEventListener('load', resolve, { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => { script.dataset.loaded = '1'; resolve(); };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function readLocalRecords() {
    const result = [];
    for (const item of RECORDS) {
      let raw = null;
      try { raw = localStorage.getItem(item.storage_key); } catch (_) {}
      if (raw === null || raw === '') continue;
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || (item.better === 'min' && value === 0)) continue;
      result.push({
        game_id: item.game_id,
        record_key: item.record_key,
        record_value: value,
        better: item.better
      });
    }
    return result;
  }

  async function syncRecords() {
    if (!client || syncing || !navigator.onLine) return;
    syncing = true;
    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError || !sessionData?.session?.user) return;
      const { data: terms, error: termsError } = await client.rpc('get_my_terms_status');
      if (termsError) throw termsError;
      if (terms && terms.required && !terms.accepted) {
        const target = new URL('/terms-consent.html', window.location.origin);
        target.searchParams.set('next', window.location.pathname + window.location.search);
        window.location.replace(target.href);
        return;
      }
      const { data, error } = await client.rpc('merge_player_game_records', {
        p_records: readLocalRecords()
      });
      if (error) throw error;
      applyingRemote = true;
      try {
        for (const row of (Array.isArray(data) ? data : [])) {
          const item = BY_STORAGE_KEY.get(row.record_key);
          if (!item || item.better !== row.better) continue;
          const value = Number(row.record_value);
          if (!Number.isFinite(value) || value < 0) continue;
          localStorage.setItem(item.storage_key, String(value));
        }
      } finally {
        applyingRemote = false;
      }
      window.dispatchEvent(new CustomEvent('pop:records-synced'));
    } catch (error) {
      console.warn('[POP! Records] 同期できませんでした。次回再試行します。', error);
    } finally {
      syncing = false;
    }
  }

  function queueSync() {
    if (applyingRemote || syncQueued) return;
    syncQueued = true;
    window.setTimeout(() => {
      syncQueued = false;
      syncRecords();
    }, 700);
  }

  function installStorageWatcher() {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      originalSetItem.call(this, key, value);
      if (this === window.localStorage && BY_STORAGE_KEY.has(String(key))) queueSync();
    };
    window.addEventListener('storage', (event) => {
      if (event.key && BY_STORAGE_KEY.has(event.key)) queueSync();
    });
    window.addEventListener('focus', queueSync);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') queueSync();
    });
    window.addEventListener('online', queueSync);
  }

  async function initialize() {
    try {
      const scriptUrl = new URL('./supabase-config.js', RECORD_SYNC_SCRIPT_URL).href;
      if (!window.supabase || typeof window.supabase.createClient !== 'function') {
        await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      }
      if (!window.popSupabase) await loadScript(scriptUrl);
      if (!window.popSupabase) throw new Error(window.POP_SUPABASE_INIT_ERROR || 'Supabase client unavailable');
      client = window.popSupabase;
      installStorageWatcher();
      client.auth.onAuthStateChange((event, session) => {
        if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')) {
          window.setTimeout(syncRecords, 0);
        }
      });
      syncRecords();
    } catch (error) {
      console.warn('[POP! Records] 初期化できませんでした。', error);
    }
  }

  window.PopGameRecords = { sync: syncRecords };
  initialize();
})();
