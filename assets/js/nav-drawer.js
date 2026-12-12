(() => {
  'use strict';

  function isMyPage() {
    return /(?:^|\/)mypage\.html(?:\?|#|$)/.test(window.location.pathname);
  }

  function hasLoggedInUi(slot) {
    if (!slot) return false;
    return Boolean(
      slot.querySelector('.auth-user-chip, [data-user-menu], [data-logged-in="true"]')
    );
  }

  function findLoginTrigger(slot) {
    if (!slot) return null;
    return (
      slot.querySelector('.auth-login-trigger') ||
      Array.from(slot.querySelectorAll('button, a')).find((el) =>
        /ログイン/.test((el.textContent || '').trim())
      ) ||
      null
    );
  }

  function buildDrawerMenu() {
    const header = document.querySelector('.site-header');
    if (!header || header.dataset.drawerReady === '1') return;
    header.dataset.drawerReady = '1';

    const inner = header.querySelector('.header-inner');
    const actions = header.querySelector('.header-actions');
    if (!inner || !actions) return;

    const existingLinks = Array.from(actions.querySelectorAll('a'));
    const authSlot = actions.querySelector('#authHeaderSlot');
    const themeBtn = actions.querySelector('#themeToggle');

    // ヘッダー右側コンテナ（未ログイン時の青い「ログイン」ボタン + 三本線）
    const rightGroup = document.createElement('div');
    rightGroup.className = 'nav-header-right';

    const headerLoginBtn = document.createElement('button');
    headerLoginBtn.type = 'button';
    headerLoginBtn.className = 'btn auth-login-trigger nav-header-login-btn';
    headerLoginBtn.textContent = 'ログイン';
    headerLoginBtn.hidden = true;
    headerLoginBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const origTrigger = findLoginTrigger(authSlot);
      if (origTrigger) {
        origTrigger.click();
        return;
      }
      const backdrop = document.querySelector('.auth-modal-backdrop');
      if (backdrop) {
        backdrop.hidden = false;
        backdrop.classList.add('is-open');
      }
    });

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'nav-hamburger-btn';
    openBtn.setAttribute('aria-label', 'メニューを開く');
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.innerHTML = '<span></span><span></span><span></span>';

    rightGroup.appendChild(headerLoginBtn);
    rightGroup.appendChild(openBtn);

    // ドロワー本体
    const backdrop = document.createElement('div');
    backdrop.className = 'nav-drawer-backdrop';
    backdrop.hidden = true;

    const drawer = document.createElement('aside');
    drawer.className = 'nav-drawer';
    drawer.setAttribute('aria-label', 'ナビゲーションメニュー');
    drawer.setAttribute('aria-hidden', 'true');

    const drawerHead = document.createElement('div');
    drawerHead.className = 'nav-drawer-head';
    drawerHead.innerHTML = '<span class="nav-drawer-title">メニュー</span>';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'nav-drawer-close';
    closeBtn.setAttribute('aria-label', 'メニューを閉じる');
    closeBtn.textContent = '✕';
    drawerHead.appendChild(closeBtn);

    const drawerBody = document.createElement('div');
    drawerBody.className = 'nav-drawer-body';

    const syncAuthState = () => {
      if (!authSlot) {
        headerLoginBtn.hidden = false;
        return;
      }
      if (!isMyPage()) {
        authSlot.querySelectorAll('a[href*="mypage"]').forEach((el) => el.remove());
      }
      const loggedIn = hasLoggedInUi(authSlot);
      const hasTrigger = Boolean(findLoginTrigger(authSlot));
      headerLoginBtn.hidden = loggedIn || (!hasTrigger && authSlot.children.length > 0);
    };

    if (authSlot) {
      syncAuthState();
      new MutationObserver(syncAuthState).observe(authSlot, {
        childList: true,
        subtree: true,
        attributes: true
      });

      const authWrap = document.createElement('div');
      authWrap.className = 'nav-drawer-auth';
      authWrap.appendChild(authSlot);
      drawerBody.appendChild(authWrap);
    } else {
      headerLoginBtn.hidden = false;
    }

    // メインナビゲーションリンク一覧
    const navList = document.createElement('nav');
    navList.className = 'nav-drawer-links';

    const currentPath = window.location.pathname;
    const isRoot = !currentPath.includes('/games/');
    const prefix = isRoot ? './' : '../../';

    const defaultItems = [
      { href: './index.html', label: '🏠 トップへ', key: 'index.html' },
      { href: './games.html', label: '🎮 ゲーム一覧', key: 'games.html' },
      { href: './ranking.html', label: '🏆 ランキング', key: 'ranking.html' }
    ];

    const legalKeys = ['terms.html', 'privacy.html', 'about.html'];

    defaultItems.forEach((item) => {
      const matchedExisting = existingLinks.find((a) =>
        (a.getAttribute('href') || '').includes(item.key)
      );
      const a = document.createElement('a');
      a.className = 'nav-drawer-link';
      a.href = matchedExisting ? matchedExisting.getAttribute('href') : prefix + item.key;
      a.textContent = item.label;
      if (
        currentPath.endsWith(item.key) ||
        (item.key === 'index.html' && (currentPath === '/' || currentPath.endsWith('/')))
      ) {
        a.classList.add('is-current');
      }
      navList.appendChild(a);
    });

    existingLinks.forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (defaultItems.some((d) => href.includes(d.key))) return;
      if (legalKeys.some((k) => href.includes(k))) return;
      if (!isMyPage() && href.includes('mypage')) return;
      const clone = document.createElement('a');
      clone.className = 'nav-drawer-link';
      clone.href = href;
      clone.textContent = (a.textContent || '').trim();
      navList.appendChild(clone);
    });

    drawerBody.appendChild(navList);

    // ドロワー下部（規約・プライバシー・お問い合わせ + テーマ切替）
    const bottomWrap = document.createElement('div');
    bottomWrap.className = 'nav-drawer-footer';

    const legalLinks = document.createElement('div');
    legalLinks.className = 'nav-drawer-legal';

    const footerAnchors = Array.from(document.querySelectorAll('.site-footer a'));
    const defaultLegal = [
      { href: prefix + 'terms.html', label: '利用規約', key: 'terms.html' },
      { href: prefix + 'privacy.html', label: 'プライバシーポリシー', key: 'privacy.html' },
      { href: prefix + 'about.html', label: 'お問い合わせ', key: 'about.html' }
    ];

    defaultLegal.forEach((item) => {
      const matched = footerAnchors.find((a) => (a.getAttribute('href') || '').includes(item.key));
      const a = document.createElement('a');
      a.className = 'nav-drawer-legal-link';
      a.href = matched ? matched.getAttribute('href') : item.href;
      a.textContent = item.label;
      if (currentPath.endsWith(item.key)) {
        a.classList.add('is-current');
      }
      legalLinks.appendChild(a);
    });

    bottomWrap.appendChild(legalLinks);

    if (themeBtn) {
      themeBtn.className = 'nav-drawer-theme-btn';
      const syncLabel = () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        themeBtn.textContent = isDark ? '🌙 ダークモード中（切替）' : '☀️ ライトモード中（切替）';
      };
      syncLabel();
      themeBtn.addEventListener('click', () => {
        requestAnimationFrame(syncLabel);
      });
      bottomWrap.appendChild(themeBtn);
    }

    drawerBody.appendChild(bottomWrap);

    drawer.appendChild(drawerHead);
    drawer.appendChild(drawerBody);

    actions.replaceWith(rightGroup);
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    function openDrawer() {
      syncAuthState();
      backdrop.hidden = false;
      requestAnimationFrame(() => {
        backdrop.classList.add('is-open');
        drawer.classList.add('is-open');
      });
      drawer.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      backdrop.classList.remove('is-open');
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      window.setTimeout(() => {
        if (!drawer.classList.contains('is-open')) {
          backdrop.hidden = true;
        }
      }, 240);
    }

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeDrawer();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildDrawerMenu);
  } else {
    buildDrawerMenu();
  }
})();
