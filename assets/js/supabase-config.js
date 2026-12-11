(function () {
  const SUPABASE_URL = 'https://rmozychyavtmqruouljv.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_iWipFq85m3OjOHWRBVityw_j1m-nCXO';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('[POP! Auth] Supabase SDK が読み込まれていません。');
    window.POP_SUPABASE_INIT_ERROR = '認証ライブラリの読み込みに失敗しました。';
    window.popSupabase = null;
    return;
  }

  window.POP_SUPABASE_CONFIG = Object.freeze({
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
  });

  window.popSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
})();
