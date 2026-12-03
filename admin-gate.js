(function () {
  const dashboard = document.getElementById('adminDashboard');
  const loginOverlay = document.getElementById('loginOverlay');
  const loadingState = document.getElementById('adminAccessLoading');
  const contentRoot = dashboard || document.body;
  let resolveAccessReady;
  let rejectAccessReady;

  window.AdminAccessReady = new Promise((resolve, reject) => {
    resolveAccessReady = resolve;
    rejectAccessReady = reject;
  });

  document.documentElement.classList.remove('admin-authenticated');

  function showAuthorizedState() {
    document.documentElement.classList.add('admin-authenticated');
    if (dashboard) {
      dashboard.classList.remove('hidden');
    }
    if (loginOverlay) {
      loginOverlay.classList.add('hidden');
    }
    if (loadingState) {
      loadingState.classList.add('hidden');
    }
    if (contentRoot) {
      contentRoot.removeAttribute('aria-hidden');
    }
    addCourseTelegramShortcut();
  }

  function addCourseTelegramShortcut() {
    const course = document.body?.dataset.course;
    const header = document.querySelector('.course-admin-shell .course-admin-header');
    if (!header || !['ORNI', 'Dirijor', 'Aerofone', 'Coarde'].includes(course) ||
      header.querySelector('[data-course-telegram-shortcut]')) return;
    const link = document.createElement('a');
    link.href = `admin-notificari-telegram.html?course=${course}`;
    link.className = 'course-admin-back';
    link.dataset.courseTelegramShortcut = '';
    link.dataset.i18n = 'student-telegram-notifications';
    const render = () => { link.textContent = document.documentElement.lang === 'ru'
      ? 'Уведомления в Telegram' : 'Notificări Telegram'; };
    render();
    window.addEventListener('mho:language-change', render);
    header.append(link);
  }

  async function addGuideEditorialShortcut(user, profile) {
    if (!/(?:\/admin(?:\.html)?\/?)$/i.test(window.location.pathname)) return;
    const area = document.getElementById('quickAdminTitle')?.closest('.admin-section-heading');
    if (!area || area.querySelector('[data-guide-editor-shortcut]')) return;
    const { claims } = await user.getIdTokenResult();
    const admin = claims.admin === true || profile?.isAdmin === true || profile?.role === 'admin' ||
      (Array.isArray(profile?.roles) && profile.roles.includes('admin')) ||
      user.email?.toLowerCase() === 'samymihail2023@gmail.com';
    if (!admin) return;
    const link = document.createElement('a');
    link.href = 'admin-ghid-mho.html';
    link.className = 'teacher-secondary';
    link.dataset.guideEditorShortcut = '';
    const render = () => { link.textContent = document.documentElement.lang === 'ru' ? 'Ответы Гида MHO' : 'Răspunsurile Ghidului MHO'; };
    render();
    window.addEventListener('mho:language-change', render);
    area.append(link);
  }

  function showLoadingState() {
    if (dashboard) {
      dashboard.classList.add('hidden');
    }
    if (loginOverlay) {
      loginOverlay.classList.add('hidden');
    }
    if (loadingState) {
      loadingState.classList.remove('hidden');
    }
    if (contentRoot) {
      contentRoot.setAttribute('aria-hidden', 'true');
    }
  }

  showLoadingState();

  window.FirebaseSharedReady
    .then(({ auth, onAuthStateChanged, requireAdminAccess }) => {
      onAuthStateChanged(auth, async (user) => {
        if (!user) {
          await requireAdminAccess();
          return;
        }

        try {
          await user.getIdToken(true);
        } catch (error) {
          console.warn('Could not refresh auth token before admin check:', error);
        }

        const { allowed, profile } = await requireAdminAccess();
        if (allowed) {
          try {
            const scope = await import('./teacher-scope.js?v=profesori-vocal-1');
            const result = await scope.applyTeacherScope(window.FirebaseShared, user, profile);
            if (result?.redirected) return;
          } catch (scopeError) {
            console.error('Teacher scope could not be verified:', scopeError);
            window.location.replace('index.html');
            return;
          }
          showAuthorizedState();
          void addGuideEditorialShortcut(user, profile).catch(() => {});
          resolveAccessReady?.(true);
        }
      });
    })
    .catch((error) => {
      console.error('Failed to initialize admin gate:', error);
      rejectAccessReady?.(error);
    });
})();

// Course subpages share their visual header and course-aware navigation.
// Load it centrally so legacy pages do not need duplicated markup or handlers.
(() => {
  if (!/admin-(aerofone|coarde|dirijor)-(inscrieri|examene-teorie|examene|galerie|seminare|anunturi)\.html$/i.test(location.pathname)) return;
  const load = () => {
    const script = document.createElement('script');
    script.src = 'admin-course-context.js?v=20261109-exam-hub';
    document.head.append(script);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load, { once: true });
  else load();
})();
