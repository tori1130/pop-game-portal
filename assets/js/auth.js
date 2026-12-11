(function () {
  const state = {
    session: null,
    user: null,
    submitting: false,
    initialized: false,
  };

  let initPromise = null;
  let termsCheckPromise = null;

  function getClient() {
    return window.popSupabase || null;
  }

  function getRedirectUrl() {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.hash = '';
    cleanUrl.search = '';
    return new URL('./index.html', cleanUrl.href).href;
  }

  function getMypageUrl() {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.hash = '';
    cleanUrl.search = '';
    return new URL('./mypage.html', cleanUrl.href).href;
  }

  function mapAuthError(error) {
    if (!error) return '認証処理中に不明なエラーが発生しました。';
    const msg = (error.message || '').toLowerCase();

    if (msg.includes('provider is not enabled')) {
      return 'Googleログインが現在有効になっていません。管理者設定を確認してください。';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'リクエストが集中しています。しばらく時間をおいて再度お試しください。';
    }
    if (msg.includes('network') || msg.includes('failed to fetch')) {
      return '通信エラーが発生しました。ネットワーク接続を確認してください。';
    }
    return error.message || 'Googleログインに失敗しました。';
  }

  function ensureModal() {
    if (document.getElementById('popAuthModal')) return;

    const wrapper = document.createElement('div');
    wrapper.id = 'popAuthModal';
    wrapper.className = 'auth-modal-backdrop';
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = `
      <div class="auth-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="popAuthModalTitle">
        <div class="auth-modal-header">
          <h2 id="popAuthModalTitle" class="auth-modal-title">ログイン</h2>
          <button type="button" id="popAuthCloseBtn" class="auth-modal-close" aria-label="閉じる">✕</button>
        </div>

        <div id="popAuthFeedback" class="auth-feedback" role="alert" hidden></div>

        <button type="button" id="popGoogleLoginBtn" class="auth-google-btn">
          <span class="auth-google-icon" aria-hidden="true">G</span>
          <span>Googleでログイン</span>
        </button>

        <p class="auth-note">未ログインでもすべてのゲームをそのままプレイできます。</p>
      </div>
    `;
    document.body.appendChild(wrapper);

    wrapper.addEventListener('click', (e) => {
      if (e.target === wrapper && !state.submitting) {
        closeModal();
      }
    });

    document.getElementById('popAuthCloseBtn').addEventListener('click', () => {
      if (!state.submitting) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrapper.classList.contains('is-open') && !state.submitting) {
        closeModal();
      }
    });

    document.getElementById('popGoogleLoginBtn').addEventListener('click', handleGoogleLogin);
  }

  function setFeedback(type, message) {
    const el = document.getElementById('popAuthFeedback');
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'auth-feedback';
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.className = `auth-feedback is-${type}`;
  }

  function setSubmitting(isSubmitting) {
    state.submitting = isSubmitting;
    const googleBtn = document.getElementById('popGoogleLoginBtn');
    const closeBtn = document.getElementById('popAuthCloseBtn');

    if (googleBtn) {
      googleBtn.disabled = isSubmitting;
      googleBtn.innerHTML = isSubmitting
        ? '<span class="auth-google-icon" aria-hidden="true">G</span><span>リダイレクト中...</span>'
        : '<span class="auth-google-icon" aria-hidden="true">G</span><span>Googleでログイン</span>';
    }
    if (closeBtn) closeBtn.disabled = isSubmitting;
  }

  function openModal() {
    ensureModal();
    setFeedback('', '');
    setSubmitting(false);
    const modal = document.getElementById('popAuthModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const googleBtn = document.getElementById('popGoogleLoginBtn');
    if (googleBtn) {
      setTimeout(() => googleBtn.focus(), 30);
    }
  }

  function closeModal() {
    const modal = document.getElementById('popAuthModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    setFeedback('', '');
  }

  function renderHeaderAuth() {
    const slot = document.getElementById('authHeaderSlot');
    if (!slot) return;

    if (state.user) {
      slot.innerHTML = `
        <a href="${getMypageUrl()}" class="btn auth-mypage-link">マイページ</a>
      `;
    } else {
      slot.innerHTML = `
        <button type="button" id="popOpenLoginBtn" class="btn auth-login-trigger">ログイン</button>
      `;
      const openBtn = document.getElementById('popOpenLoginBtn');
      if (openBtn) {
        openBtn.addEventListener('click', () => openModal());
      }
    }
  }

  async function handleGoogleLogin() {
    if (state.submitting) return;

    const client = getClient();
    if (!client) {
      setFeedback('error', window.POP_SUPABASE_INIT_ERROR || '認証クライアントが初期化されていません。');
      return;
    }

    setFeedback('', '');
    setSubmitting(true);

    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getRedirectUrl(),
        },
      });

      if (error) {
        setFeedback('error', mapAuthError(error));
        setSubmitting(false);
      }
    } catch (err) {
      setFeedback('error', mapAuthError(err));
      setSubmitting(false);
    }
  }

  async function signOutWithResult(redirectUrl) {
    if (state.submitting) {
      return { ok: false, error: new Error('現在処理中です。') };
    }

    const client = getClient();
    if (!client || !client.auth) {
      return { ok: false, error: new Error(window.POP_SUPABASE_INIT_ERROR || '認証クライアントが初期化されていません。') };
    }

    state.submitting = true;
    try {
      const { error } = await client.auth.signOut();
      if (error) {
        console.error('[POP! Auth] ログアウト失敗:', error);
        return { ok: false, error };
      }
      state.session = null;
      state.user = null;
      renderHeaderAuth();
      if (redirectUrl) {
        window.location.replace(redirectUrl);
      }
      return { ok: true, error: null };
    } catch (err) {
      console.error('[POP! Auth] ログアウト例外:', err);
      return { ok: false, error: err };
    } finally {
      state.submitting = false;
    }
  }

  function cleanOAuthHashIfNeeded() {
    if (window.location.hash && window.location.hash.includes('access_token=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  async function enforceTerms(session) {
    if (!session || !session.user) return;
    if (window.location.pathname.endsWith('/terms-consent.html')) return;
    if (termsCheckPromise) return termsCheckPromise;

    termsCheckPromise = (async () => {
      const client = getClient();
      if (!client) return;
      try {
        const { data, error } = await client.rpc('get_my_terms_status');
        if (error) throw error;
        if (data && data.required && !data.accepted) {
          const next = window.location.pathname + window.location.search;
          const target = new URL('/terms-consent.html', window.location.origin);
          target.searchParams.set('next', next);
          window.location.replace(target.href);
        }
      } catch (err) {
        console.error('[POP! Terms] 同意状態の確認に失敗しました:', err);
      }
    })().finally(() => {
      termsCheckPromise = null;
    });

    return termsCheckPromise;
  }

  function init() {
    if (initPromise) return initPromise;

    initPromise = (async () => {
      if (state.initialized) return;
      state.initialized = true;

      ensureModal();
      renderHeaderAuth();

      const client = getClient();
      if (!client || !client.auth) return;

      try {
        const { data, error } = await client.auth.getSession();
        if (!error && data && data.session) {
          state.session = data.session;
          state.user = data.session.user;
          renderHeaderAuth();
          cleanOAuthHashIfNeeded();
          await enforceTerms(data.session);
        }
      } catch (err) {
        console.error('[POP! Auth] セッション取得エラー:', err);
      }

      client.auth.onAuthStateChange((event, session) => {
        state.session = session || null;
        state.user = session ? session.user : null;
        renderHeaderAuth();

        if (event === 'SIGNED_IN') {
          cleanOAuthHashIfNeeded();
          closeModal();
        }
        if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')) {
          // Supabase の認証イベントコールバック内で RPC を直接呼ばない。
          // 認証ロックとの競合を避けるため、コールバック終了後に確認する。
          window.setTimeout(() => enforceTerms(session), 0);
        }
      });
    })();

    return initPromise;
  }

  window.PortalAuth = {
    init,
    ready: () => init(),
    openModal,
    closeModal,
    logout: () => signOutWithResult(null),
    logoutToHome: () => signOutWithResult(getRedirectUrl()),
    mapAuthError,
    getUser: () => state.user,
    getSession: () => state.session,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      init();
    });
  } else {
    init();
  }
})();
