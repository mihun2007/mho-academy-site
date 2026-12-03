const labels = {
  ro: {
    title: 'Ghid MHO',
    description: 'Întreabă despre cursuri, înscrieri sau examene.',
    close: 'Închide ghidul',
    suggestions: 'Întrebări sugerate',
    conversation: 'Conversație cu Ghid MHO',
    question: 'Întrebarea ta',
    placeholder: 'Scrie o întrebare…',
    submit: 'Trimite întrebarea',
    waiting: 'Caut răspunsul…',
    failure: 'Răspunsul nu este disponibil acum. Încearcă din nou.',
  },
  ru: {
    title: 'Гид MHO',
    description: 'Спросите о курсах, записи или экзаменах.',
    close: 'Закрыть гид',
    suggestions: 'Примеры вопросов',
    conversation: 'Диалог с гидом MHO',
    question: 'Ваш вопрос',
    placeholder: 'Напишите вопрос…',
    submit: 'Отправить вопрос',
    waiting: 'Ищем ответ…',
    failure: 'Ответ пока недоступен. Попробуйте ещё раз.',
  },
};

const paths = {
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  close: 'm6 6 12 12M18 6 6 18',
  send: 'M4 12h15m-6-6 6 6-6 6',
  link: 'M6 18 18 6M8 6h10v10',
};

const otherModalSelector = 'dialog:modal:not(#mhoGuideDialog), [role="dialog"][aria-modal="true"]:not(#mhoGuideDialog)';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  path.setAttribute('d', paths[name]);
  svg.append(path);
  return svg;
}

function safeLink(href) {
  if (typeof href !== 'string' || !href.trim()) return '';
  try {
    const url = new URL(href, window.location.href);
    const academy = url.origin === 'https://scmcourse.org';
    if ((url.origin !== window.location.origin && !academy) ||
        !['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname.startsWith('//')) return '';
    return url.pathname + url.search + url.hash;
  } catch {
    return '';
  }
}

export function mountGuide({ launcher, answerQuestion, starterQuestions, getLanguage, getCourse }) {
  const media = window.matchMedia('(max-width: 767px)');
  const viewport = window.visualViewport;
  const dialog = element('dialog', 'mho-guide ph-no-capture');
  dialog.id = 'mhoGuideDialog';
  dialog.setAttribute('aria-labelledby', 'mhoGuideTitle');
  const header = element('div', 'mho-guide-header');
  const mark = element('span', 'mho-guide-mark');
  mark.append(icon('music'));
  const title = element('h2', 'mho-guide-title');
  title.id = 'mhoGuideTitle';
  title.tabIndex = -1;
  const closeButton = element('button', 'mho-guide-close');
  closeButton.type = 'button';
  closeButton.append(icon('close'));
  header.append(mark, title, closeButton);

  const stream = element('div', 'mho-guide-stream');
  const description = element('p', 'mho-guide-description');
  const starters = element('div', 'mho-guide-questions');
  starters.setAttribute('role', 'group');
  const log = element('div', 'mho-guide-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-relevant', 'additions');
  stream.append(description, starters, log);

  const footer = element('div', 'mho-guide-footer');
  const status = element('p', 'mho-guide-status');
  status.setAttribute('role', 'status');
  const form = element('form', 'mho-guide-form');
  const questionInput = element('input', 'mho-guide-input');
  questionInput.type = 'text';
  questionInput.autocomplete = 'off';
  questionInput.maxLength = 600;
  questionInput.enterKeyHint = 'send';
  questionInput.setAttribute('data-ph-no-capture', '');
  const sendButton = element('button', 'mho-guide-send');
  sendButton.type = 'submit';
  sendButton.append(icon('send'));
  form.append(questionInput, sendButton);
  footer.append(status, form);
  dialog.append(header, stream, footer);
  document.body.append(dialog);

  let pending = false;
  let unavailable = false;
  let starterContext = '';
  let backdropStart = false;
  let accountVersion = 0;

  const currentLanguage = () => getLanguage() === 'ru' ? 'ru' : 'ro';

  function renderStatus() {
    const copy = labels[currentLanguage()];
    status.textContent = pending ? copy.waiting : unavailable ? copy.failure : '';
    sendButton.setAttribute('aria-disabled', String(pending));
    form.setAttribute('aria-busy', String(pending));
  }

  function questionButtons(questions, language) {
    if (!Array.isArray(questions)) return [];
    return questions.filter(text => typeof text === 'string' && text.trim()).map(text => {
      const button = element('button', 'mho-guide-question', text);
      button.type = 'button';
      button.lang = language;
      button.append(icon('send'));
      button.addEventListener('click', () => ask(text));
      return button;
    });
  }

  function syncLanguage() {
    const language = currentLanguage();
    const copy = labels[language];
    dialog.lang = language;
    title.textContent = copy.title;
    description.textContent = copy.description;
    closeButton.setAttribute('aria-label', copy.close);
    starters.setAttribute('aria-label', copy.suggestions);
    log.setAttribute('aria-label', copy.conversation);
    questionInput.setAttribute('aria-label', copy.question);
    questionInput.placeholder = copy.placeholder;
    sendButton.setAttribute('aria-label', copy.submit);
    const launcherLabel = launcher.querySelector('[data-mho-guide-launcher-label]');
    if (launcherLabel) launcherLabel.textContent = copy.title;
    launcher.setAttribute('aria-label', copy.title);
    renderStatus();

    const course = getCourse();
    const path = window.location.pathname;
    const context = JSON.stringify([language, course, path]);
    if (context !== starterContext) {
      const questions = starterQuestions({ language, course, path });
      starters.replaceChildren(...questionButtons(questions, language));
      starters.hidden = !starters.children.length;
      starterContext = context;
    }
  }

  function scrollToReply() {
    stream.scrollTop = stream.scrollHeight;
  }

  async function ask(value) {
    const question = value.trim();
    if (!question || pending) return;
    const language = currentLanguage();
    const course = getCourse();
    const version = accountVersion;
    pending = true;
    unavailable = false;
    renderStatus();
    const request = element('p', 'mho-guide-user', question);
    request.lang = language;
    log.append(request);
    scrollToReply();

    try {
      const response = await answerQuestion(question, { language, course });
      if (version !== accountVersion) return;
      const reply = element('div', 'mho-guide-reply');
      const replyLanguage = response?.language === 'ru' ? 'ru' : response?.language === 'ro' ? 'ro' : language;
      reply.lang = replyLanguage;
      const paragraphs = Array.isArray(response?.paragraphs) ? response.paragraphs : [];
      for (const paragraph of paragraphs) {
        if (typeof paragraph === 'string' && paragraph.trim()) reply.append(element('p', '', paragraph));
      }
      const href = safeLink(response?.link?.href);
      if (href && typeof response.link.label === 'string' && response.link.label.trim()) {
        const link = element('a', 'mho-guide-link', response.link.label);
        link.href = href;
        link.append(icon('link'));
        reply.append(link);
      }
      const choices = questionButtons(response?.choices, replyLanguage);
      if (choices.length) {
        const followups = element('div', 'mho-guide-questions');
        followups.setAttribute('role', 'group');
        followups.setAttribute('aria-label', labels[replyLanguage].suggestions);
        followups.append(...choices);
        reply.append(followups);
      }
      if (!reply.childElementCount) throw new Error('Missing guide response');
      log.append(reply);
      if (dialog.open) scrollToReply();
    } catch {
      if (version === accountVersion) unavailable = true;
    } finally {
      if (version === accountVersion) {
        pending = false;
        renderStatus();
      }
    }
  }

  function blockedByOverlay() {
    return document.body.classList.contains('mho-mobile-nav-open') ||
      [...document.querySelectorAll(otherModalSelector)].some(node => node.getClientRects().length &&
        getComputedStyle(node).visibility === 'visible' && !node.closest('[hidden], [aria-hidden="true"]'));
  }

  function updateViewport() {
    if (!dialog.open) return;
    const height = viewport?.height ?? window.innerHeight;
    const keyboard = viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
    dialog.style.setProperty('--mho-guide-viewport', `${height}px`);
    dialog.style.setProperty('--mho-guide-keyboard', `${keyboard}px`);
  }

  function syncOpenState() {
    launcher.setAttribute('aria-expanded', String(dialog.open));
    document.body.classList.toggle('mho-guide-mobile-open', dialog.open && media.matches);
  }

  function showDialog() {
    if (media.matches) dialog.showModal();
    else dialog.show();
    syncOpenState();
    updateViewport();
  }

  function open() {
    if (dialog.open || blockedByOverlay()) return;
    syncLanguage();
    showDialog();
    title.focus({ preventScroll: true });
  }

  function close({ restoreFocus = true } = {}) {
    if (!dialog.open) return;
    dialog.close();
    syncOpenState();
    if (restoreFocus && !blockedByOverlay()) launcher.focus({ preventScroll: true });
  }

  function toggle() {
    if (dialog.open) close();
    else open();
  }

  function reset() {
    accountVersion += 1;
    pending = unavailable = false;
    questionInput.value = '';
    log.replaceChildren();
    stream.scrollTop = 0;
    syncLanguage();
    close();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const question = questionInput.value.trim();
    if (!question || pending) return;
    questionInput.value = '';
    ask(question);
  });
  closeButton.addEventListener('click', () => close());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', syncOpenState);
  dialog.addEventListener('pointerdown', event => {
    backdropStart = media.matches && event.target === dialog;
  });
  dialog.addEventListener('click', event => {
    if (backdropStart && event.target === dialog) close();
    backdropStart = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || !dialog.open || media.matches || blockedByOverlay()) return;
    event.preventDefault();
    close({ restoreFocus: dialog.contains(document.activeElement) || document.activeElement === launcher });
  });
  media.addEventListener('change', () => {
    if (!dialog.open) return;
    const focused = document.activeElement;
    dialog.close();
    if (blockedByOverlay()) {
      syncOpenState();
      return;
    }
    showDialog();
    (dialog.contains(focused) ? focused : title).focus({ preventScroll: true });
  });
  viewport?.addEventListener('resize', updateViewport);
  viewport?.addEventListener('scroll', updateViewport);
  window.addEventListener('resize', updateViewport);
  window.addEventListener('mho:language-change', syncLanguage);
  window.addEventListener('mho:guide-account-change', reset);

  open();
  return { open, close, toggle, reset };
}
