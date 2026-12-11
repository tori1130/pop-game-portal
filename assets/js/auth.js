(function () {
  const state = {
    session: null,
    user: null,
    mode: 'login', // 'login' | 'signup'
    submitting: false,
    initialized: false,
  };

  function getClient() {
    return window.popSupabase || null;
  }

  function getTopRedirectUrl() {
    return new URL('./index.html', window.location.href).href;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mapAuthError(error) {
    if (!error) return '認証処理中に不明なエラーが発生しました。';
    const msg = (error.message || '').toLowerCase();

    if (msg.includes('invalid login credentials')) {
      return 'メールアドレスまたはパスワードが正しくありません。';
    }
    if (msg.includes('email not confirmed')) {
      return 'メールアドレスの確認が完了していません。受信トレイの確認リンクを開いてください。';
    }
    if (msg.includes('user already registered') || msg.includes('already been registered')) {
      return 'このメールアドレスは既に登録されています。ログインをお試しください。';
    }
    if (msg.includes('password should be at least')) {
      return 'パスワードは8文字以上で入力してください。';
    }
    if (msg.includes('unable to validate email address') || msg.includes('invalid format')) {
      return 'メールアドレスの形式が正しくありません。';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'リクエストが集中しています。しばらく時間をおいて再度お試しください。';
    }
    if (msg.includes('provider is not enabled')) {
      return 'Googleログインが現在有効になっていません。管理者設定を確認してください。';
    }
    if (msg.includes('network') || msg.includes('failed to fetch')) {
      return '通信エラーが発生しました。ネットワーク接続を確認してください。';
    }
    return error.message || '認証処理に失敗しました。';
  }

  function getDisplayName(user) {
    if (!user) return '';
    const meta = user.user_metadata || {};
    if (meta.full_name) return meta.full_name;
    if (meta.name) return meta.name;
    if (user.email) return user.email.split('@')[0];
    return 'プレイヤー';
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

        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab is-active" data-auth-tab="login" role="tab" aria-selected="true">ログイン</button>
          <button type="button" class="auth-tab" data-auth-tab="signup" role="tab" aria-selected="false">新規登録</button>
        </div>

        <div id="popAuthFeedback" class="auth-feedback" role="alert" hidden></div>

        <button type="button" id="popGoogleLoginBtn" class="auth-google-btn">
          <span class="auth-google-icon" aria-hidden="true">G</span>
          <span>Googleで続ける</span>
        </button>

        <div class="auth-divider"><span>またはメールアドレスで</span></div>

        <form id="popAuthForm" class="auth-form" novalidate>
          <label class="auth-field">
            <span>メールアドレス</span>
            <input id="popAuthEmail" type="email" name="email" autocomplete="email" placeholder="you@example.com" required />
          </label>

          <label class="auth-field">
            <span>パスワード</span>
            <input id="popAuthPassword" type="password" name="password" autocomplete="current-password" placeholder="8文字以上" minlength="8" required />
          </label>

          <button type="submit" id="popAuthSubmitBtn" class="auth-submit-btn">ログインする</button>
        </form>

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

    wrapper.querySelectorAll('[data-auth-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        if (state.submitting) return;
        setMode(tabBtn.getAttribute('data-auth-tab'));
      });
    });

    document.getElementById('popGoogleLoginBtn').addEventListener('click', handleGoogleLogin);
    document.getElementById('popAuthForm').addEventListener('submit', handleEmailSubmit);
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
    const submitBtn = document.getElementById('popAuthSubmitBtn');
    const googleBtn = document.getElementById('popGoogleLoginBtn');
    const emailInput = document.getElementById('popAuthEmail');
    const passwordInput = document.getElementById('popAuthPassword');
    const closeBtn = document.getElementById('popAuthCloseBtn');

    if (submitBtn) {
      submitBtn.disabled = isSubmitting;
      submitBtn.textContent = isSubmitting
        ? '処理中...'
        : state.mode === 'signup'
          ? '新規登録する'
          : 'ログインする';
    }
    if (googleBtn) googleBtn.disabled = isSubmitting;
    if (emailInput) emailInput.disabled = isSubmitting;
    if (passwordInput) passwordInput.disabled = isSubmitting;
    if (closeBtn) closeBtn.disabled = isSubmitting;
  }

  function setMode(mode) {
    state.mode = mode === 'signup' ? 'signup' : 'login';
    setFeedback('', '');

    const titleEl = document.getElementById('popAuthModalTitle');
    const submitBtn = document.getElementById('popAuthSubmitBtn');
    const passwordInput = document.getElementById('popAuthPassword');

    if (titleEl) {
      titleEl.textContent = state.mode === 'signup' ? '新規登録' : 'ログイン';
    }
    if (submitBtn) {
      submitBtn.textContent = state.mode === 'signup' ? '新規登録する' : 'ログインする';
    }
    if (passwordInput) {
      passwordInput.setAttribute(
        'autocomplete',
        state.mode === 'signup' ? 'new-password' : 'current-password'
      );
    }

    document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-auth-tab') === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function openModal(mode = 'login') {
    ensureModal();
    setMode(mode);
    const modal = document.getElementById('popAuthModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const emailInput = document.getElementById('popAuthEmail');
    if (emailInput) {
      setTimeout(() => emailInput.focus(), 30);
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
      const name = escapeHtml(getDisplayName(state.user));
      const email = escapeHtml(state.user.email || '');
      slot.innerHTML = `
        <div class="auth-user-chip" title="${email}">
          <span class="auth-user-dot" aria-hidden="true"></span>
          <span class="auth-user-name">${name}</span>
        </div>
        <button type="button" id="popLogoutBtn" class="btn auth-logout-btn">ログアウト</button>
      `;
      const logoutBtn = document.getElementById('popLogoutBtn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
      }
    } else {
      slot.innerHTML = `
        <button type="button" id="popOpenLoginBtn" class="btn auth-login-trigger">ログイン</button>
      `;
      const openBtn = document.getElementById('popOpenLoginBtn');
      if (openBtn) {
        openBtn.addEventListener('click', () => openModal('login'));
      }
    }
  }

  function isIndexPage() {
    const path = window.location.pathname;
    return path.endsWith('/') || path.endsWith('/index.html') || path === 'index.html';
  }

  function redirectToTopIfNeeded() {
    if (!isIndexPage()) {
      window.location.href = getTopRedirectUrl();
    }
  }

  async function handleEmailSubmit(e) {
    e.preventDefault();
    if (state.submitting) return;

    const client = getClient();
    if (!client) {
      setFeedback('error', window.POP_SUPABASE_INIT_ERROR || '認証クライアントが初期化されていません。');
      return;
    }

    const emailInput = document.getElementById('popAuthEmail');
    const passwordInput = document.getElementById('popAuthPassword');
    const email = (emailInput ? emailInput.value : '').trim();
    const password = passwordInput ? passwordInput.value : '';

    if (!email) {
      setFeedback('error', 'メールアドレスを入力してください。');
      return;
    }
    if (!password || password.length < 8) {
      setFeedback('error', 'パスワードは8文字以上で入力してください。');
      return;
    }

    setFeedback('', '');
    setSubmitting(true);

    try {
      if (state.mode === 'signup') {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getTopRedirectUrl(),
          },
        });

        if (error) {
          setFeedback('error', mapAuthError(error));
          return;
        }

        if (data && data.user && !data.session) {
          setFeedback(
            'success',
            '確認メールを送信しました。メール内のリンクをクリックして登録を完了してください。'
          );
          if (passwordInput) passwordInput.value = '';
          return;
        }

        if (data && data.session) {
          state.session = data.session;
          state.user = data.session.user;
          renderHeaderAuth();
          closeModal();
          redirectToTopIfNeeded();
        }
      } else {
        const { data, error } = await client.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setFeedback('error', mapAuthError(error));
          return;
        }

        if (data && data.session) {
          state.session = data.session;
          state.user = data.session.user;
          renderHeaderAuth();
          closeModal();
          redirectToTopIfNeeded();
        }
      }
    } catch (err) {
      setFeedback('error', mapAuthError(err));
    } finally {
      setSubmitting(false);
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
          redirectTo: getTopRedirectUrl(),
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

  async function handleLogout() {
    if (state.submitting) return;
    const client = getClient();
    if (!client) return;

    const logoutBtn = document.getElementById('popLogoutBtn');
    if (logoutBtn) {
      logoutBtn.disabled = true;
      logoutBtn.textContent = '処理中...';
    }

    state.submitting = true;
    try {
      const { error } = await client.auth.signOut();
      if (error) {
        console.error('[POP! Auth] ログアウト失敗:', error);
        alert(mapAuthError(error));
        return;
      }
      state.session = null;
      state.user = null;
      renderHeaderAuth();
    } catch (err) {
      console.error('[POP! Auth] ログアウト例外:', err);
      alert(mapAuthError(err));
    } finally {
      state.submitting = false;
      const btn = document.getElementById('popLogoutBtn');
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'ログアウト';
      }
    }
  }

  function cleanOAuthHashIfNeeded() {
    if (window.location.hash && window.location.hash.includes('access_token=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  async function init() {
    if (state.initialized) return;
    state.initialized = true;

    ensureModal();
    renderHeaderAuth();

    const client = getClient();
    if (!client) return;

    try {
      const { data, error } = await client.auth.getSession();
      if (!error && data && data.session) {
        state.session = data.session;
        state.user = data.session.user;
        renderHeaderAuth();
        cleanOAuthHashIfNeeded();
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
    });
  }

  window.PortalAuth = {
    init,
    openModal,
    closeModal,
    logout: handleLogout,
    getUser: () => state.user,
    getSession: () => state.session,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
