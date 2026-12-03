// Global navigation: desktop sidebar + compact drawer on small screens.
(() => {
  if (window.__mhoNavigationInitialized) return;
  window.__mhoNavigationInitialized = true;

  const getT = () => (window.i18n ? window.i18n.t : (key) => key);
  const lang = () => (window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro');
  const rootPrefix = window.location.pathname.includes('/exam/') ? '../' : '';
  const mobileOnly = window.MHONavigationMobileOnly === true;
  if (mobileOnly) document.body.classList.add('mho-shared-mobile-only');
  let navigationStyles = document.querySelector('link[data-mho-mobile-navigation]');
  if (!navigationStyles) {
    navigationStyles = document.createElement('link');
    navigationStyles.rel = 'stylesheet';
    navigationStyles.href = `${rootPrefix}mobile-navigation.css?v=cursuri-3`;
    navigationStyles.dataset.mhoMobileNavigation = 'true';
    document.head.appendChild(navigationStyles);
  }
  const pageSegment = window.location.pathname.split('/').filter(Boolean).pop() || 'index.html';
  const pageName = pageSegment.endsWith('.html') ? pageSegment : `${pageSegment}.html`;
  const currentSection = (() => {
    if (pageName.startsWith('admin')) return 'admin.html';
    if (pageName.startsWith('materiale')) return 'materiale.html';
    if (pageName.startsWith('exam') || window.location.pathname.includes('/exam/')) return 'exam.html';
    return pageName;
  })();

  const withRoot = (href) => `${rootPrefix}${href}`;
  const label = (key, fallbackRo, fallbackRu = fallbackRo) => {
    const translated = getT()(key);
    return translated === key ? (lang() === 'ru' ? fallbackRu : fallbackRo) : translated;
  };
  let navigationUser = null;
  let navigationAdminAllowed = false;

  const courseAliases = new Map([
    ['orni', 'ORNI'],
    ['dirijor', 'Dirijor'], ['dirijori', 'Dirijor'], ['dirijor de cor', 'Dirijor'], ['dirijori de cor', 'Dirijor'],
    ['aerofone', 'Aerofone'],
    ['coarde', 'Coarde'], ['viori', 'Coarde'], ['viori / coarde', 'Coarde'],
  ]);
  const coursePages = new Set([
    'curs.html', 'register.html', 'materiale.html', 'materiale-curs.html', 'galerie.html',
    'exam.html', 'examene.html', 'exam-muzical.html', 'exam-assignment.html', 'exam-submit.html',
  ]);

  function currentCourse() {
    if (pageName === 'repertoriu-dirijor.html' || pageName === 'profesori-vocal-dirijor.html') return 'Dirijor';
    if (!coursePages.has(pageName)) return '';
    const params = new URLSearchParams(window.location.search);
    const course = params.get('course') ?? (pageName === 'galerie.html' ? params.get('category') : null);
    return courseAliases.get(course?.trim().toLowerCase()) || '';
  }

  function courseLinks() {
    return [
      { course: 'ORNI', label: label('materials-course-orni', 'ORNI', 'ОРНИ'), mark: 'O' },
      { course: 'Dirijor', label: lang() === 'ru' ? label('materials-course-dirijor', 'Dirijori de cor', 'Хоровое дирижирование') : 'Dirijori de cor', mark: 'DC' },
      { course: 'Aerofone', label: label('materials-course-aerofone', 'Aerofone', 'Духовые инструменты'), mark: 'A' },
      { course: 'Coarde', label: label('materials-course-coarde', 'Viori / Coarde', 'Скрипки / Струнные'), mark: 'C' },
    ].map((link) => ({ ...link, href: `curs.html?course=${link.course}` }));
  }

  function getLinks() {
    const isAccountPage = pageName === 'dashboard.html' || pageName === 'profile.html';
    const home = (navigationUser || isAccountPage)
      ? { href: 'dashboard.html', label: label('nav-dashboard', 'Dashboard', 'Панель'), mark: 'D' }
      : { href: 'index.html', label: label('nav-home', 'Acasă', 'Главная'), mark: 'A' };
    const news = { href: 'noutati.html', label: label('nav-news', 'Noutăți', 'Новости'), mark: 'N' };
    const admin = { href: 'admin.html', label: label('nav-admin', 'Admin', 'Админ'), mark: 'Ad', admin: true };
    const inCoursePortal = isAccountPage || pageName === 'curs.html' || pageName === 'noutati.html' || Boolean(currentCourse());
    if ((navigationUser || inCoursePortal) && currentSection !== 'admin.html') {
      return [home, ...courseLinks(), news, admin];
    }
    return [
      home, news,
      { href: 'register.html', label: label('nav-register', 'Înregistrare', 'Регистрация'), mark: 'I' },
      { href: 'materiale.html', label: label('nav-materials', 'Materiale', 'Материалы'), mark: 'M' },
      { href: 'exam.html', label: label('nav-exam', 'Examen', 'Экзамен'), mark: 'E' },
      { href: 'galerie.html', label: label('nav-gallery', 'Galerie', 'Галерея'), mark: 'G' },
      admin,
    ];
  }

  function setCurrentNavLink(node, active) {
    node.classList.toggle('active', active);
    if (active) node.setAttribute('aria-current', node.dataset.navCourse && pageName !== 'curs.html' ? 'location' : 'page');
    else node.removeAttribute('aria-current');
  }

  function createNavLink(link, kind, activeCourse) {
    const desktop = kind === 'sidebar';
    const node = document.createElement('a');
    node.href = withRoot(link.href);
    node.className = desktop ? 'mho-sidebar-link' : 'global-menu-link mho-mobile-link';
    const active = link.course
      ? activeCourse === link.course
      : currentSection === link.href || (navigationUser && currentSection === 'index.html' && link.href === 'dashboard.html');
    if (link.course) node.dataset.navCourse = link.course;
    setCurrentNavLink(node, Boolean(active));
    if (link.admin) {
      node.dataset.adminLink = 'true';
      node.classList.toggle('hidden', !navigationAdminAllowed);
    }
    const markClass = desktop ? 'mho-sidebar-mark' : 'mho-mobile-mark';
    node.innerHTML = `<span class="${markClass}" aria-hidden="true">${link.mark}</span><span>${link.label}</span>`;
    return node;
  }

  function avatarText(user) {
    const source = user?.displayName || user?.email || 'MHO';
    return source.trim().slice(0, 1).toUpperCase();
  }

  function shortUserName(user) {
    if (!user) return label('nav-login', 'Autentificare', 'Войти');
    return user.displayName || user.email?.split('@')[0] || 'Profil';
  }

  const style = document.createElement('style');
  style.textContent = `
    body:not(.mho-mobile-nav-ready) :is(.mho-mobile-toggle, .mho-mobile-drawer, .mho-mobile-overlay) {
      display: none !important;
    }
    body.mho-sidebar-enabled {
      padding-left: 18.5rem !important;
    }
    body.mho-sidebar-enabled > nav:not(.mho-sidebar):not(.global-menu-drawer),
    body.mho-sidebar-enabled nav.public-glass-nav,
    body.mho-sidebar-enabled nav.glass-nav {
      display: none !important;
    }
    .mho-sidebar {
      position: fixed;
      inset: 0 auto 0 0;
      z-index: 70;
      width: 18.5rem;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      background: linear-gradient(180deg, rgba(0,29,57,.84), rgba(10,65,116,.74));
      border-right: 1px solid rgba(255,255,255,.22);
      box-shadow: 18px 0 60px rgba(0,29,57,.24);
      backdrop-filter: blur(28px) saturate(1.25);
      -webkit-backdrop-filter: blur(28px) saturate(1.25);
    }
    .mho-sidebar-brand {
      display: grid;
      grid-template-columns: 2.8rem 1fr;
      gap: .8rem;
      align-items: center;
      min-height: 4rem;
      padding: .7rem .65rem .95rem;
      color: #f4fbff;
      text-decoration: none;
      border-bottom: 1px solid rgba(255,255,255,.16);
    }
    .mho-sidebar-logo {
      width: 2.8rem;
      height: 2.8rem;
      border-radius: 1rem;
      display: inline-grid;
      place-items: center;
      background: rgba(255,255,255,.14);
      border: 1px solid rgba(255,255,255,.25);
      font-weight: 950;
      color: #fff;
    }
    .mho-sidebar-brand strong {
      display: block;
      color: #fff;
      font-size: 1.05rem;
      line-height: 1.15;
      font-weight: 950;
    }
    .mho-sidebar-brand span:last-child {
      display: block;
      margin-top: .15rem;
      color: rgba(232,246,255,.72);
      font-size: .78rem;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .mho-sidebar-links {
      display: grid;
      gap: .45rem;
      padding-top: .35rem;
    }
    .mho-sidebar-link {
      display: grid;
      grid-template-columns: 2.25rem 1fr;
      align-items: center;
      gap: .75rem;
      min-height: 3.2rem;
      padding: .55rem .72rem;
      border-radius: 1rem;
      color: rgba(244,251,255,.86);
      text-decoration: none;
      font-weight: 900;
      border: 1px solid transparent;
      transition: background .18s ease, transform .18s ease, border-color .18s ease;
    }
    .mho-sidebar-link:hover {
      transform: translateX(2px);
      background: rgba(189,216,233,.14);
      border-color: rgba(255,255,255,.16);
    }
    .mho-sidebar-link.active {
      color: #fff;
      background: rgba(189,216,233,.22);
      border-color: rgba(255,255,255,.28);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 12px 28px rgba(0,29,57,.2);
    }
    .mho-sidebar-link.hidden,
    .global-menu-link.hidden {
      display: none !important;
    }
    .mho-sidebar-mark {
      width: 2.25rem;
      height: 2.25rem;
      border-radius: .85rem;
      display: inline-grid;
      place-items: center;
      background: rgba(255,255,255,.13);
      border: 1px solid rgba(255,255,255,.16);
      font-size: .82rem;
      font-weight: 950;
    }
    .mho-sidebar-bottom {
      margin-top: auto;
      display: grid;
      gap: .75rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255,255,255,.16);
    }
    .mho-sidebar-profile {
      display: grid;
      grid-template-columns: 2.65rem 1fr;
      gap: .75rem;
      align-items: center;
      padding: .72rem;
      border-radius: 1.1rem;
      background: rgba(255,255,255,.12);
      border: 1px solid rgba(255,255,255,.18);
      color: #fff;
      text-decoration: none;
      min-width: 0;
    }
    .mho-sidebar-avatar {
      width: 2.65rem;
      height: 2.65rem;
      border-radius: 999px;
      display: inline-grid;
      place-items: center;
      overflow: hidden;
      color: #fff;
      font-weight: 950;
      background: linear-gradient(135deg, #7BBDE8, #0A4174);
      border: 2px solid rgba(255,255,255,.58);
    }
    .mho-sidebar-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .mho-sidebar-user {
      min-width: 0;
    }
    .mho-sidebar-user strong,
    .mho-sidebar-user span {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .mho-sidebar-user strong {
      color: #fff;
      font-size: .95rem;
      font-weight: 950;
    }
    .mho-sidebar-user span {
      color: rgba(232,246,255,.7);
      font-size: .78rem;
      font-weight: 750;
    }
    .mho-sidebar-actions {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: .55rem;
      align-items: center;
    }
    .mho-sidebar-auth,
    .mho-sidebar-logout,
    .mho-sidebar-lang button {
      min-height: 2.55rem;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,.2);
      background: rgba(255,255,255,.12);
      color: #fff;
      font-weight: 900;
      padding: .55rem .8rem;
      text-decoration: none;
    }
    .mho-sidebar-logout {
      display: none;
      cursor: pointer;
    }
    .mho-sidebar-auth.is-hidden,
    .mho-sidebar-profile.is-hidden {
      display: none;
    }
    .mho-sidebar-logout.is-visible {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .mho-sidebar-lang {
      display: inline-flex;
      gap: .35rem;
    }
    .mho-sidebar-lang button {
      min-width: 2.45rem;
      padding: .45rem .55rem;
      cursor: pointer;
    }
    .mho-sidebar-lang button.active {
      background: rgba(232,246,255,.9);
      color: #0A4174;
    }
    @media (max-width: 1023px) {
      body.mho-sidebar-enabled {
        padding-left: 0 !important;
      }
      .mho-sidebar {
        display: none;
      }
      body.mho-sidebar-enabled > nav:not(.mho-sidebar):not(.global-menu-drawer),
      body.mho-sidebar-enabled nav.public-glass-nav,
      body.mho-sidebar-enabled nav.glass-nav {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
  const showMobileNavigation = () => document.body.classList.add('mho-mobile-nav-ready');
  if (navigationStyles.sheet) showMobileNavigation();
  else navigationStyles.addEventListener('load', showMobileNavigation, { once: true });
  if (!mobileOnly) document.body.classList.add('mho-sidebar-enabled');

  const sidebar = document.createElement('nav');
  sidebar.className = 'mho-sidebar';
  sidebar.setAttribute('aria-label', 'Navigare principala');
  sidebar.innerHTML = `
    <a class="mho-sidebar-brand" href="${withRoot('index.html')}">
      <span class="mho-sidebar-logo">MHO</span>
      <span>
        <strong>MHO Music Academy</strong>
        <span>Platforma cursuri</span>
      </span>
    </a>
    <div class="mho-sidebar-links" id="mhoSidebarLinks"></div>
    <div class="mho-sidebar-bottom">
      <a class="mho-sidebar-profile is-hidden" id="mhoSidebarProfile" href="${withRoot('profile.html')}">
        <span class="mho-sidebar-avatar" id="mhoSidebarAvatar">U</span>
        <span class="mho-sidebar-user">
          <strong id="mhoSidebarName">Profil</strong>
          <span id="mhoSidebarEmail">Contul tau</span>
        </span>
      </a>
      <div class="mho-sidebar-actions">
        <a class="mho-sidebar-auth" id="mhoSidebarLogin" href="${withRoot('login.html')}">${label('nav-login', 'Autentificare', 'Войти')}</a>
        <button class="mho-sidebar-logout" id="mhoSidebarLogout" type="button">${label('nav-logout', 'Deconectare', 'Выйти')}</button>
        <span class="mho-sidebar-lang">
          <button type="button" data-set-lang="ro">RO</button>
          <button type="button" data-set-lang="ru">RU</button>
        </span>
      </div>
    </div>
  `;
  if (!mobileOnly) document.body.prepend(sidebar);

  const sidebarLinks = sidebar.querySelector('#mhoSidebarLinks');
  const sidebarBrand = sidebar.querySelector('.mho-sidebar-brand');
  const sidebarProfile = sidebar.querySelector('#mhoSidebarProfile');
  const sidebarAvatar = sidebar.querySelector('#mhoSidebarAvatar');
  const sidebarName = sidebar.querySelector('#mhoSidebarName');
  const sidebarEmail = sidebar.querySelector('#mhoSidebarEmail');
  const sidebarLogin = sidebar.querySelector('#mhoSidebarLogin');
  const sidebarLogout = sidebar.querySelector('#mhoSidebarLogout');

  function renderSidebarLinks() {
    const activeCourse = currentCourse();
    sidebarLinks.replaceChildren(...getLinks().map((link) => createNavLink(link, 'sidebar', activeCourse)));
    sidebar.querySelectorAll('[data-set-lang]').forEach((button) => {
      button.classList.toggle('active', button.dataset.setLang === lang());
    });
    sidebarLogin.textContent = label('nav-login', 'Autentificare', 'Войти');
    sidebarLogout.textContent = label('nav-logout', 'Deconectare', 'Выйти');
  }

  renderSidebarLinks();

  sidebar.addEventListener('click', (event) => {
    const langButton = event.target.closest('[data-set-lang]');
    if (!langButton) return;
    window.i18n?.setLanguage?.(langButton.dataset.setLang);
  });

  // Compact drawer for small screens.
  const toggle = document.createElement('button');
  toggle.className = 'global-menu-toggle mho-mobile-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'mhoMobileDrawer');
  toggle.setAttribute('aria-label', label('menu-toggle-label', 'Deschide meniul', 'Открыть меню'));
  toggle.innerHTML = '<span class="line"></span><span class="line"></span><span class="line"></span>';

  const drawer = document.createElement('nav');
  drawer.id = 'mhoMobileDrawer';
  drawer.className = 'global-menu-drawer mho-mobile-drawer mho-mobile-nav';
  drawer.setAttribute('aria-label', label('menu-drawer-label', 'Meniu', 'Меню'));
  drawer.innerHTML = `
    <div class="drawer-header mho-mobile-header">
      <a class="drawer-logo mho-mobile-brand" href="${withRoot('index.html')}">
        <span class="mho-mobile-logo" aria-hidden="true">MHO</span>
        <span class="mho-mobile-brand-name">MHO Music Academy</span>
      </a>
      <button class="mho-mobile-close" type="button" aria-label="${label('menu-close-label', 'Închide meniul', 'Закрыть меню')}"></button>
    </div>
    <div class="drawer-links mho-mobile-links" id="mhoDrawerLinks"></div>
    <div class="mho-mobile-footer">
      <div class="mho-mobile-account" role="group"></div>
      <div class="lang-switcher-mobile mho-mobile-language" aria-label="${label('language-label', 'Limbă', 'Язык')}">
        <button type="button" data-set-lang="ro">RO</button>
        <button type="button" data-set-lang="ru">RU</button>
      </div>
    </div>
  `;
  const drawerLinks = drawer.querySelector('#mhoDrawerLinks');
  const drawerAccount = drawer.querySelector('.mho-mobile-account');
  const drawerClose = drawer.querySelector('.mho-mobile-close');
  const drawerBrand = drawer.querySelector('.mho-mobile-brand');

  function renderDrawerLinks() {
    toggle.setAttribute('aria-label', label('menu-toggle-label', 'Deschide meniul', 'Открыть меню'));
    drawer.setAttribute('aria-label', label('menu-drawer-label', 'Meniu', 'Меню'));
    drawerClose.setAttribute('aria-label', label('menu-close-label', 'Închide meniul', 'Закрыть меню'));
    const focusedLink = document.activeElement?.closest('.mho-mobile-link');
    const restoreFocus = drawer.classList.contains('open')
      && (drawerLinks.contains(focusedLink) || drawerAccount.contains(focusedLink));
    const focusedHref = focusedLink?.getAttribute('href');
    const activeCourse = currentCourse();
    const links = getLinks();
    drawerLinks.replaceChildren(...links.filter(link => !link.admin).map(link => createNavLink(link, 'drawer', activeCourse)));
    drawerAccount.setAttribute('aria-label', label('menu-account-label', 'Cont', 'Аккаунт'));
    drawerAccount.replaceChildren();
    const profile = document.createElement('a');
    profile.href = withRoot(navigationUser ? 'profile.html' : 'login.html?redirect=profile.html');
    profile.className = `global-menu-link mho-mobile-link${currentSection === 'profile.html' ? ' active' : ''}`;
    if (currentSection === 'profile.html') profile.setAttribute('aria-current', 'page');
    profile.innerHTML = `<span class="mho-mobile-mark" aria-hidden="true">${navigationUser ? 'P' : 'C'}</span><span>${navigationUser ? label('nav-profile', 'Profil', 'Профиль') : label('nav-login', 'Autentificare', 'Войти')}</span>`;
    drawerAccount.appendChild(profile);
    if (!navigationUser) {
      const signup = document.createElement('a');
      signup.href = withRoot('signup.html');
      signup.className = 'global-menu-link mho-mobile-link';
      signup.innerHTML = `<span class="mho-mobile-mark" aria-hidden="true">C</span><span>${lang() === 'ru' ? 'Создать аккаунт' : 'Creează cont'}</span>`;
      drawerAccount.appendChild(signup);
    } else {
      const adminLink = links.find(link => link.admin);
      if (adminLink) drawerAccount.appendChild(createNavLink(adminLink, 'drawer', activeCourse));
      const logout = document.createElement('button');
      logout.type = 'button';
      logout.className = 'global-menu-link mho-mobile-link';
      logout.dataset.mobileLogout = 'true';
      logout.innerHTML = `<span class="mho-mobile-mark" aria-hidden="true">↪</span><span>${label('nav-logout', 'Deconectare', 'Выйти')}</span>`;
      drawerAccount.appendChild(logout);
    }
    if (restoreFocus) {
      const visibleLinks = [...drawer.querySelectorAll('.mho-mobile-link:not(.hidden)')];
      const matchingLink = visibleLinks.find(link => focusedHref
        ? link.getAttribute('href') === focusedHref
        : link.hasAttribute('data-mobile-logout'));
      (matchingLink || visibleLinks[0])?.focus({ preventScroll: true });
    }
    drawer.querySelectorAll('[data-set-lang]').forEach((button) => {
      button.classList.toggle('active', button.dataset.setLang === lang());
      button.setAttribute('aria-pressed', String(button.dataset.setLang === lang()));
    });
  }

  window.__updateMobileMenuLabels = () => {
    renderSidebarLinks();
    renderDrawerLinks();
  };
  renderDrawerLinks();

  const overlay = document.createElement('div');
  overlay.className = 'global-menu-overlay mho-mobile-overlay';
  let returnFocus = null;
  const open = () => {
    returnFocus = document.activeElement;
    toggle.classList.add('active');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', label('menu-close-label', 'Închide meniul', 'Закрыть меню'));
    toggle.style.setProperty('display', 'none', 'important');
    drawer.classList.add('open');
    overlay.classList.add('visible');
    document.body.classList.add('mho-mobile-nav-open');
    requestAnimationFrame(() => drawer.querySelector('.mho-mobile-link:not(.hidden)')?.focus({ preventScroll: true }));
  };
  const close = (restoreFocus = true) => {
    toggle.classList.remove('active');
    toggle.style.removeProperty('display');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', label('menu-toggle-label', 'Deschide meniul', 'Открыть меню'));
    drawer.classList.remove('open');
    overlay.classList.remove('visible');
    document.body.classList.remove('mho-mobile-nav-open');
    if (restoreFocus) returnFocus?.focus?.({ preventScroll: true });
    returnFocus = null;
  };

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    drawer.classList.contains('open') ? close() : open();
  });
  drawer.addEventListener('click', (event) => {
    const langButton = event.target.closest('[data-set-lang]');
    if (langButton) {
      window.i18n?.setLanguage?.(langButton.dataset.setLang);
      return;
    }
    if (event.target.closest('a')) close();
  });
  overlay.addEventListener('click', () => close());
  drawerClose.addEventListener('click', () => close());
  window.matchMedia('(min-width: 1024px)').addEventListener?.('change', (event) => {
    if (event.matches && drawer.classList.contains('open')) close(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawer.classList.contains('open')) close();
    if (event.key !== 'Tab' || !drawer.classList.contains('open')) return;
    const focusable = Array.from(drawer.querySelectorAll('a:not(.hidden), button:not([disabled])'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
  const toggleHost = document.querySelector('[data-mho-mobile-toggle-host]') || document.body;
  toggleHost.appendChild(toggle);
  document.body.appendChild(drawer);
  document.body.appendChild(overlay);

  function refreshCurrentCourseLinks() {
    const course = currentCourse();
    document.querySelectorAll('[data-nav-course]').forEach((link) => {
      setCurrentNavLink(link, link.dataset.navCourse === course);
    });
  }
  window.addEventListener('mho:course-context-change', refreshCurrentCourseLinks);
  window.addEventListener('popstate', refreshCurrentCourseLinks);

  function updateSidebarProfile(user, profile = null) {
    if (user) {
      sidebarProfile.classList.remove('is-hidden');
      sidebarLogin.classList.add('is-hidden');
      sidebarLogout.classList.add('is-visible');
      sidebarName.textContent = profile?.name || [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || shortUserName(user);
      sidebarEmail.textContent = profile?.email || user.email || label('nav-profile', 'Profil', 'Профиль');
      const photoURL = profile?.photoURL || user.photoURL || '';
      if (photoURL) {
        sidebarAvatar.innerHTML = `<img src="${photoURL}" alt="">`;
      } else {
        sidebarAvatar.textContent = avatarText(user);
      }
      return;
    }

    sidebarProfile.classList.add('is-hidden');
    sidebarLogin.classList.remove('is-hidden');
    sidebarLogout.classList.remove('is-visible');
    sidebarAvatar.textContent = 'U';
    sidebarName.textContent = 'Profil';
    sidebarEmail.textContent = 'Contul tau';
  }

  function updateAuthUI(user) {
    navigationUser = user || null;
    setAdminLinkAccess(false);
    const home = withRoot(user ? 'dashboard.html' : 'index.html');
    sidebarBrand.href = home;
    drawerBrand.href = home;
    updateSidebarProfile(user, null);
    renderSidebarLinks();
    renderDrawerLinks();
  }

  function setAdminLinkAccess(allowed) {
    navigationAdminAllowed = allowed;
    document.querySelectorAll('[data-admin-link="true"]').forEach((link) => {
      link.classList.toggle('hidden', !navigationAdminAllowed);
    });
  }

  async function createSharedFallback() {
    const firebaseConfig = {
      apiKey: 'AIzaSyAV0_Buy_KKD4TSe-1IpByCVoZFoRJQaNE',
      authDomain: 'mho-music-academy.firebaseapp.com',
      projectId: 'mho-music-academy',
      storageBucket: 'mho-music-academy.firebasestorage.app',
      messagingSenderId: '705322739069',
      appId: '1:705322739069:web:422b6fd0c7a08ab8921814',
      measurementId: 'G-CF5HDVT6MK',
    };
    const teacherEmailAllowlist = [
      'pavlik.pirau@mail.ru',
      'nichitapalka@gmail.com',
      'sarkovavita@gmail.com',
      '0607elena1999@gmail.com',
      'akkordion0404@gmail.com',
      'pavelmanaf0@gmail.com',
      'meradji.ser09@gmail.com',
      'costas.christina95@gmail.com',
      'sharkov.oleg@internet.ru',
      'evelino4ka.069@gmail.com',
      'stefankoalina9@gmail.com',
      'leshnevskaya.05@mail.ru',
    ];
    const isTeacherEmail = (email) => teacherEmailAllowlist.includes(String(email || '').trim().toLowerCase());
    const [appModule, authModule, firestoreModule, sessionModule] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js'),
      import('./student-session.mjs?v=1'),
    ]);
    const app = appModule.getApps().length ? appModule.getApp() : appModule.initializeApp(firebaseConfig);
    const auth = authModule.getAuth(app);
    const db = firestoreModule.getFirestore(app);
    const studentSession = await sessionModule.startStudentSession(auth, authModule);
    const userHasAdminAccess = (profile, userEmail = '') => {
      const email = profile?.email || userEmail;
      if (isTeacherEmail(email)) return true;
      if (!profile) return false;
      const role = typeof profile.role === 'string' ? profile.role.toLowerCase() : '';
      const roles = Array.isArray(profile.roles) ? profile.roles.map((value) => String(value).toLowerCase()) : [];
      return profile.isAdmin === true || profile.isTeacher === true || role === 'admin' || role === 'teacher' || roles.includes('admin') || roles.includes('teacher');
    };
    const getUserProfile = async (uid) => {
      const snapshot = await firestoreModule.getDoc(firestoreModule.doc(db, 'users', uid));
      return snapshot.exists() ? snapshot.data() : null;
    };
    const updatePresence = async (isOnline, user = auth.currentUser) => {
      if (!user) return;
      const ref = firestoreModule.doc(db, 'presence', user.uid);
      if (isOnline) {
        await firestoreModule.setDoc(ref, {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || '',
          photoURL: user.photoURL || null,
          lastSeen: firestoreModule.serverTimestamp(),
          online: true,
        }, { merge: true });
      } else {
        await firestoreModule.updateDoc(ref, {
          online: false,
          lastSeen: firestoreModule.serverTimestamp(),
        }).catch(() => {});
      }
    };
    return {
      auth,
      db,
      studentSession,
      onAuthStateChanged: authModule.onAuthStateChanged,
      signOut: authModule.signOut,
      getUserProfile,
      updatePresence,
      userHasAdminAccess,
      isTeacherEmail,
    };
  }

  async function refreshAdminLinks(user, shared) {
    if (!user || !shared?.getUserProfile || !shared?.userHasAdminAccess) {
      setAdminLinkAccess(false);
      return;
    }
    try {
      const profile = await shared.getUserProfile(user.uid);
      if (navigationUser?.uid !== user.uid) return;
      const canAccessAdmin = shared.userHasAdminAccess(profile, user.email);
      setAdminLinkAccess(canAccessAdmin);
    } catch (error) {
      console.error('Failed to update admin links:', error);
      if (navigationUser?.uid === user.uid) setAdminLinkAccess(false);
    }
  }

  const sharedReady = window.FirebaseSharedReady || createSharedFallback();
  const resetStudentGuide = addStudentGuide(sharedReady);
  let authWasObserved = false;
  if (sharedReady) {
    sharedReady
      .then((shared) => {
        shared.onAuthStateChanged(shared.auth, async (user) => {
          if (authWasObserved && navigationUser?.uid !== user?.uid) resetStudentGuide?.();
          authWasObserved = true;
          updateAuthUI(user);
          if (!user) {
            refreshAdminLinks(user, shared);
            return;
          }
          try {
            const profile = await shared.getUserProfile(user.uid);
            if (navigationUser?.uid !== user.uid) return;
            updateSidebarProfile(user, profile);
            const canAccessAdmin = shared.userHasAdminAccess(profile, user.email);
            window.MHOAnalytics?.identify?.(user.uid, {
              email: user.email || '',
              role: profile?.role || (canAccessAdmin ? 'teacher' : 'student'),
              isAdmin: profile?.isAdmin === true || profile?.role === 'admin',
              isTeacher: profile?.isTeacher === true || profile?.role === 'teacher',
            });
            setAdminLinkAccess(canAccessAdmin);
          } catch (error) {
            if (navigationUser?.uid !== user.uid) return;
            console.error('Failed to update navigation auth state:', error);
            window.MHOAnalytics?.identify?.(user.uid, {
              email: user.email || '',
              role: 'student',
            });
            refreshAdminLinks(user, shared);
          }
        });
        sidebarLogout.addEventListener('click', async () => {
          const user = shared.auth.currentUser;
          if (user && shared.updatePresence) await shared.updatePresence(false, user).catch(() => {});
          window.MHOAnalytics?.reset?.();
          await shared.signOut(shared.auth);
          window.location.href = withRoot('index.html');
        });
        drawer.addEventListener('click', async (event) => {
          if (!event.target.closest('[data-mobile-logout]')) return;
          const user = shared.auth.currentUser;
          if (user && shared.updatePresence) await shared.updatePresence(false, user).catch(() => {});
          window.MHOAnalytics?.reset?.();
          await shared.signOut(shared.auth);
          window.location.href = withRoot('index.html');
        });
      })
      .catch(() => {
        updateAuthUI(null);
        refreshAdminLinks(null, null);
      });
  } else {
    updateAuthUI(null);
    refreshAdminLinks(null, null);
  }

  function addStudentGuide(ready) {
    const pages = new Set([
      'index.html', 'curs.html', 'dashboard.html', 'profile.html', 'login.html', 'signup.html', 'resetpassword.html',
      'register.html', 'registration.html', 'materiale.html', 'materiale-curs.html', 'noutati.html', 'galerie.html',
      'exam.html', 'examene.html', 'exam-muzical.html', 'exam-assignment.html', 'exam-submit.html',
      'notificari-telegram.html', 'repertoriu-dirijor.html', 'profesori-vocal-dirijor.html',
    ]);
    if (!pages.has(pageName.toLowerCase()) && !window.location.pathname.startsWith('/exam/')) return null;

    const launcher = document.createElement('button');
    launcher.id = 'mhoGuideLauncher';
    launcher.type = 'button';
    launcher.className = 'ph-no-capture';
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.setAttribute('aria-controls', 'mhoGuideDialog');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-mho-guide-launcher-label></span>';
    const caption = launcher.querySelector('[data-mho-guide-launcher-label]');
    const updateLabel = () => { caption.textContent = lang() === 'ru' ? 'Гид MHO' : 'Ghid MHO'; };
    const getCourse = () => {
      const picker = document.querySelector('#courseType, #examCenterCourse, #materialsCourse');
      return courseAliases.get(picker?.value?.trim().toLowerCase()) || currentCourse();
    };
    updateLabel();
    document.body.append(launcher);
    window.addEventListener('mho:language-change', updateLabel);
    if (window.visualViewport) {
      const viewport = window.visualViewport;
      const updateKeyboard = () => {
        const keyboardHeight = window.innerHeight - viewport.height - viewport.offsetTop;
        document.body.classList.toggle('mho-guide-page-keyboard', keyboardHeight > 100);
      };
      viewport.addEventListener('resize', updateKeyboard);
      viewport.addEventListener('scroll', updateKeyboard);
      updateKeyboard();
    }

    let instance;
    let conversation;
    let dataModule;
    let refreshPending = false;
    let loading = false;
    function refreshGuideAnswers() {
      if (!conversation || !dataModule || refreshPending) return;
      refreshPending = true;
      dataModule.loadEditedGuideAnswers(ready)
        .then(conversation.setEditedAnswers)
        .catch(() => {})
        .finally(() => { refreshPending = false; });
    }
    function loadGuideStyles() {
      const existing = document.querySelector('link[data-mho-guide-styles]');
      if (existing?.sheet) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = '/ghid-mho.css?v=1';
        css.dataset.mhoGuideStyles = '';
        css.onload = resolve;
        css.onerror = () => { css.remove(); reject(new Error('Guide styles unavailable')); };
        document.head.append(css);
      });
    }

    launcher.addEventListener('click', async () => {
      if (loading) return;
      if (instance) {
        if (launcher.getAttribute('aria-expanded') === 'false') refreshGuideAnswers();
        instance.toggle();
        return;
      }
      loading = true;
      launcher.setAttribute('aria-busy', 'true');
      try {
        const [widget, core, data] = await Promise.all([
          import('/ghid-mho-widget.mjs?v=1'),
          import('/ghid-mho-core.mjs'),
          import('/ghid-mho-data.mjs?v=1'),
          loadGuideStyles(),
        ]);
        dataModule = data;
        conversation = core.createGuide({ loadData: data.createGuideDataSource(ready) });
        refreshGuideAnswers();
        instance = widget.mountGuide({
          launcher,
          answerQuestion: conversation.answerQuestion,
          starterQuestions: core.starterQuestions,
          getCourse,
          getLanguage: lang,
        });
      } catch {
        caption.textContent = lang() === 'ru' ? 'Повторить' : 'Reîncearcă';
      } finally {
        loading = false;
        launcher.removeAttribute('aria-busy');
      }
    });

    return () => {
      conversation?.reset();
      window.dispatchEvent(new Event('mho:guide-account-change'));
    };
  }
})();
