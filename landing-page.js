const copy = {
  ro: {
    sessionStatus: 'Se deschide platforma…',
    skip: 'Sari la conținut', mainNav: 'Navigare principală', language: 'Limbă', home: 'Acasă',
    news: 'Noutăți', gallery: 'Galerie', login: 'Autentificare',
    signup: 'Înregistrare', dashboard: 'Dashboard', profile: 'Profil', logout: 'Deconectare',
    openMenu: 'Deschide meniul', closeMenu: 'Închide meniul', heroEyebrow: 'MHO Music Academy',
    heroTitle: 'Bine ai Venit!',
    heroLead: 'Înregistrează-te la Cursuri ori la Seminare și Susține Examenele Online de Intrare. Am creat această platformă pentru a facilita procesul de învățare și evaluare.',
    registerNow: 'Înregistrează-te Acum', viewNews: 'Vezi Noutăți', examCenter: 'Centrul de examene', exam: 'Examen',
    quickEyebrow: 'Acces rapid', quickTitle: 'Navigare rapidă',
    quickIntro: 'Ajungi direct la înscrieri, examene și informațiile importante din academie.',
    studentRegistration: 'Înscriere Studenți', studentRegistrationDesc: 'Alege cursul tău și înregistrează-te',
    studentRegistrationAction: 'Înregistrează-te →', takeExam: 'Susține examenul',
    takeExamDesc: 'Trimite răspunsurile la examen pentru a evalua cunoștințele tale',
    takeExamAction: 'Mergi la examen →', newsSeminars: 'Noutăți și Seminare',
    newsSeminarsDesc: 'Vezi cele mai recente noutăți și seminare disponibile',
    newsSeminarsAction: 'Vezi noutăți →', photoGallery: 'Galerie Foto',
    photoGalleryDesc: 'Explorează fotografiile din cursurile și evenimentele noastre',
    photoGalleryAction: 'Vezi galeria →', myProfile: 'Profilul Meu',
    myProfileDesc: 'Gestionează datele tale personale și vezi utilizatorii online',
    myProfileAction: 'Vezi profilul →',
    footerBody: 'Educație muzicală, resurse și comunitate într-un singur loc.',
    navigate: 'Navigare', contact: 'Contact', generalQuestions: 'Întrebări generale — Andrei Borinschi',
    technicalSupport: 'Asistență tehnică — Mihail Borinschi', rights: 'Toate drepturile rezervate.',
    orniContact: 'Cursuri ORNI — Oleg Șarcov', conductorsContact: 'Cursuri de dirijor — Daniel Damian',
    aerofoneContact: 'Cursuri Aerofone — Sergiu Bazi',
    studentAccess: 'Acces cursanți', account: 'Cont', photoFrom: 'Fotografie din', materials: 'Materiale', createAccount: 'Creează cont',
  },
  ru: {
    sessionStatus: 'Открываем платформу…',
    skip: 'Перейти к содержанию', mainNav: 'Основная навигация', language: 'Язык', home: 'Главная',
    news: 'Новости', gallery: 'Галерея', login: 'Войти',
    signup: 'Регистрация', dashboard: 'Панель', profile: 'Профиль', logout: 'Выйти', exam: 'Экзамен',
    openMenu: 'Открыть меню', closeMenu: 'Закрыть меню', heroEyebrow: 'MHO Music Academy',
    heroTitle: 'Добро пожаловать!',
    heroLead: 'Записывайтесь на курсы или семинары и проходите вступительные экзамены онлайн. Мы создали эту платформу, чтобы сделать обучение и оценивание проще и удобнее.',
    registerNow: 'Зарегистрироваться сейчас', viewNews: 'Смотреть новости', examCenter: 'Центр экзаменов',
    quickEyebrow: 'Быстрый доступ', quickTitle: 'Быстрая навигация',
    quickIntro: 'Быстрый доступ к регистрации, экзаменам и важной информации академии.',
    studentRegistration: 'Регистрация студентов', studentRegistrationDesc: 'Выберите подходящий курс и зарегистрируйтесь, чтобы начать обучение.',
    studentRegistrationAction: 'Зарегистрироваться →', takeExam: 'Сдать экзамен',
    takeExamDesc: 'Отправьте ответы на экзамен для проверки ваших музыкальных знаний.',
    takeExamAction: 'Перейти к экзамену →', newsSeminars: 'Новости и семинары',
    newsSeminarsDesc: 'Смотрите актуальные новости и доступные семинары для студентов.',
    newsSeminarsAction: 'Смотреть новости →', photoGallery: 'Фотогалерея',
    photoGalleryDesc: 'Просматривайте фотографии с наших курсов и академических мероприятий.',
    photoGalleryAction: 'Смотреть галерею →', myProfile: 'Мой профиль',
    myProfileDesc: 'Управляйте личными данными и смотрите, кто сейчас онлайн на платформе.',
    myProfileAction: 'Смотреть профиль →',
    footerBody: 'Музыкальное образование, ресурсы и сообщество в одном месте.',
    navigate: 'Навигация', contact: 'Контакты', generalQuestions: 'Общие вопросы — Андрей Боринский',
    technicalSupport: 'Техническая помощь — Михаил Боринский', rights: 'Все права защищены.',
    orniContact: 'Курсы ОРНИ — Oleg Șarcov', conductorsContact: 'Курсы дирижирования — Daniel Damian',
    aerofoneContact: 'Курсы духовых инструментов — Sergiu Bazi',
    studentAccess: 'Вход для учащихся', account: 'Аккаунт', materials: 'Материалы', createAccount: 'Создать аккаунт',
  },
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const language = () => window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
const text = (key) => copy[language()][key] || copy.ro[key] || key;
function updateCopy() {
  const lang = language();
  document.documentElement.lang = lang;
  $$('[data-home-copy]').forEach((node) => {
    const value = text(node.dataset.homeCopy);
    if (node.dataset.homeCopy === 'heroTitle') node.innerHTML = value;
    else node.textContent = value;
  });
  $$('[data-home-aria]').forEach((node) => node.setAttribute('aria-label', text(node.dataset.homeAria)));
  $$('[data-home-language]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.homeLanguage === lang)));
  document.title = lang === 'ru' ? 'MHO Music Academy — Главная' : 'MHO Music Academy — Acasă';
  document.querySelector('meta[name="description"]')?.setAttribute('content', text('heroLead'));
}

function closeMobileMenu({ restoreFocus = false } = {}) {
  const button = $('[data-menu-toggle]');
  const menu = $('#landingMobileMenu');
  const backdrop = $('[data-menu-backdrop]');
  if (!button || !menu || menu.hidden) return;
  button.setAttribute('aria-expanded', 'false');
  button.querySelector('.sr-only').textContent = text('openMenu');
  menu.hidden = true;
  menu.classList.remove('is-open');
  if (backdrop) backdrop.hidden = true;
  document.body.classList.remove('landing-menu-open', 'mho-mobile-nav-open');
  if (restoreFocus) button.focus({ preventScroll: true });
}

function setupNavigation() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = new URL(link.href, window.location.href);
    if (target.origin !== window.location.origin || !target.pathname.endsWith('.html')) return;
    const page = target.pathname.split('/').pop();
    if (['index.html', 'login.html', 'signup.html'].includes(page)) return;
    event.preventDefault();
    window.location.href = `login.html?redirect=${encodeURIComponent(page + target.search + target.hash)}`;
  }, true);
  const button = $('[data-menu-toggle]');
  const menu = $('#landingMobileMenu');
  const backdrop = $('[data-menu-backdrop]');
  const closeButton = $('[data-menu-close]');
  button?.addEventListener('click', () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    menu.classList.toggle('is-open', opening);
    if (backdrop) backdrop.hidden = !opening;
    button.setAttribute('aria-expanded', String(opening));
    button.querySelector('.sr-only').textContent = text(opening ? 'closeMenu' : 'openMenu');
    document.body.classList.toggle('landing-menu-open', opening);
    document.body.classList.toggle('mho-mobile-nav-open', opening);
    if (opening) requestAnimationFrame(() => menu.querySelector('.mho-mobile-link:not([hidden])')?.focus({ preventScroll: true }));
  });
  backdrop?.addEventListener('click', () => closeMobileMenu({ restoreFocus: true }));
  closeButton?.addEventListener('click', () => closeMobileMenu({ restoreFocus: true }));
  menu?.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMobileMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMobileMenu({ restoreFocus: true });
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 860) closeMobileMenu();
  });
  window.addEventListener('scroll', () => $('#siteHeader')?.classList.toggle('is-scrolled', window.scrollY > 8), { passive: true });
}

function setupLanguages() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-home-language]');
    if (!button) return;
    window.i18n?.setLanguage?.(button.dataset.homeLanguage);
  });
  window.addEventListener('mho:language-change', updateCopy);
}

async function setupAuthentication() {
  const root = document.documentElement;
  if (root.dataset.mhoPasswordReset === 'true') return;

  function route(user, studentSession) {
    window.clearTimeout(window.mhoLandingSessionTimeout);
    if (user) {
      window.location.replace('dashboard.html');
    } else if (studentSession?.isReturning()) {
      window.location.replace('login.html?redirect=dashboard.html');
    } else {
      root.classList.remove('mho-landing-session-check');
    }
  }

  try {
    const shared = await window.FirebaseSharedReady;
    const { auth, studentSession, onAuthStateChanged } = shared;
    onAuthStateChanged(auth, (user) => route(user, studentSession));
    window.addEventListener('pagehide', (event) => {
      if (event.persisted) root.classList.add('mho-landing-session-check');
    });
    window.addEventListener('pageshow', async (event) => {
      if (!event.persisted) return;
      const user = studentSession ? await studentSession.resume() : auth.currentUser;
      route(user, studentSession);
    });
  } catch (error) {
    console.error('Homepage authentication could not be initialized:', error);
    window.clearTimeout(window.mhoLandingSessionTimeout);
    root.classList.remove('mho-landing-session-check');
  }
}

setupAuthentication();
setupNavigation();
setupLanguages();
updateCopy();
