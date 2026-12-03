import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js';

const copy = {
  ro: {
    checking: 'Verificăm accesul',
    checkingDetails: 'Verificăm rolul tău înainte de a deschide panoul.',
    accessError: 'Nu am putut verifica accesul. Reîncarcă pagina.',
    navigation: 'Navigare',
    administration: 'Administrare',
    back: 'Înapoi la administrare',
    title: 'Notificări Telegram',
    description: 'Trimite un mesaj cursanților care au conectat Telegram și au activat notificările.',
    audience: 'Destinatari',
    student: 'Un cursant',
    courseAudience: 'Un curs',
    all: 'Toți abonații',
    allDescription: 'Mesajul este pentru toți cursanții abonați, din orice curs.',
    email: 'Emailul cursantului',
    course: 'Curs',
    selectCourse: 'Alege cursul',
    session: 'Nivel / sesiune',
    allSessions: 'Toate nivelurile',
    group: 'Grupă',
    allGroups: 'Toate grupele',
    firstTime: 'Pentru prima dată',
    harmony: 'Armonie',
    message: 'Mesaj',
    messageText: 'Textul mesajului',
    messagePrivacy: 'Evită parolele și datele confidențiale.',
    messageRequired: 'Scrie un mesaj de cel puțin un caracter.',
    link: 'Link opțional',
    linkCourse: 'Cursul din link',
    noLink: 'Fără link',
    dashboard: 'Panoul cursantului',
    news: 'Noutăți',
    coursePage: 'Pagina cursului',
    exams: 'Examene',
    materials: 'Materiale',
    preview: 'Verifică destinatarii',
    previewBusy: 'Verificăm destinatarii…',
    confirmTitle: 'Confirmă trimiterea',
    cancel: 'Înapoi la mesaj',
    send: 'Trimite notificarea',
    queueBusy: 'Se pregătește trimiterea…',
    denied: 'Doar administratorii Academiei pot trimite aceste notificări.',
    noneStudent: 'Cursantul nu a fost găsit sau nu are notificări Telegram active.',
    none: 'Niciun cursant cu notificări Telegram active nu corespunde selecției.',
    previewError: 'Nu am putut verifica destinatarii. Încearcă din nou.',
    queueError: 'Nu am putut confirma trimiterea. Încearcă din nou din această fereastră.',
    previewExpired: 'Verifică din nou destinatarii înainte să trimiți mesajul.',
    rateLimit: 'Serviciul a atins o limită. Încearcă din nou mai târziu.',
    queued: (recipients) => `Notificarea a intrat în coada de trimitere pentru ${recipients}.`,
  },
  ru: {
    checking: 'Проверяем доступ',
    checkingDetails: 'Проверяем вашу роль перед открытием панели.',
    accessError: 'Не удалось проверить доступ. Обновите страницу.',
    navigation: 'Навигация',
    administration: 'Управление',
    back: 'Назад к управлению',
    title: 'Уведомления Telegram',
    description: 'Отправьте сообщение учащимся, которые подключили Telegram и включили уведомления.',
    audience: 'Получатели',
    student: 'Один учащийся',
    courseAudience: 'Один курс',
    all: 'Все подписчики',
    allDescription: 'Сообщение для подписчиков со всех курсов.',
    email: 'Электронная почта учащегося',
    course: 'Курс',
    selectCourse: 'Выберите курс',
    session: 'Уровень / сессия',
    allSessions: 'Все уровни',
    group: 'Группа',
    allGroups: 'Все группы',
    firstTime: 'Впервые',
    harmony: 'Гармония',
    message: 'Сообщение',
    messageText: 'Текст сообщения',
    messagePrivacy: 'Не отправляйте пароли и конфиденциальные данные.',
    messageRequired: 'Введите сообщение хотя бы из одного символа.',
    link: 'Ссылка по желанию',
    linkCourse: 'Курс по ссылке',
    noLink: 'Без ссылки',
    dashboard: 'Панель учащегося',
    news: 'Новости',
    coursePage: 'Страница курса',
    exams: 'Экзамены',
    materials: 'Материалы',
    preview: 'Проверить получателей',
    previewBusy: 'Проверяем получателей…',
    confirmTitle: 'Подтвердите отправку',
    cancel: 'Назад к сообщению',
    send: 'Отправить уведомление',
    queueBusy: 'Готовим отправку…',
    denied: 'Только администраторы Академии могут отправлять эти уведомления.',
    noneStudent: 'Учащийся не найден или у него отключены уведомления Telegram.',
    none: 'По вашему выбору нет учащихся с активными уведомлениями Telegram.',
    previewError: 'Не удалось проверить получателей. Попробуйте снова.',
    queueError: 'Не удалось подтвердить отправку. Повторите попытку в этом окне.',
    previewExpired: 'Проверьте получателей ещё раз перед отправкой.',
    rateLimit: 'Достигнут лимит сервиса. Попробуйте позже.',
    queued: (recipients) => `Уведомление поставлено в очередь. ${recipients}.`,
  },
};

const courses = ['ORNI', 'Dirijor', 'Aerofone', 'Coarde'];
const fallbackCourses = {
  ro: ['ORNI', 'Dirijor de cor', 'Aerofone', 'Viori / Coarde'],
  ru: ['ОРНИ', 'Хоровое дирижирование', 'Духовые инструменты', 'Скрипки / Струнные'],
};
const pairedSessions = ['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6'];
const conductingSessions = Array.from({ length: 6 }, (_, index) => `Sesia ${index + 1}`);
const links = {
  dashboard: { path: '/dashboard.html' },
  news: { path: '/noutati.html' },
  coursePage: { path: '/curs.html', course: true },
  exams: { path: '/exam.html', course: true },
  materials: { path: '/materiale.html', course: true },
};

const byId = (id) => document.getElementById(id);
const main = byId('telegramAdminMain');
const form = byId('telegramBroadcastForm');
const audienceFields = byId('telegramAudienceFields');
const messageFields = byId('telegramMessageFields');
const emailField = byId('telegramRecipientEmail');
const courseField = byId('telegramRecipientCourse');
const sessionField = byId('telegramRecipientSession');
const groupField = byId('telegramRecipientGroup');
const messageField = byId('telegramMessageText');
const destinationField = byId('telegramLinkDestination');
const linkCourseField = byId('telegramLinkCourse');
const previewButton = byId('telegramPreviewButton');
const status = byId('telegramBroadcastStatus');
const dialog = byId('telegramBroadcastConfirm');
const confirmError = byId('telegramConfirmStatus');
const cancelButton = byId('telegramCancelButton');
const sendButton = byId('telegramSendButton');

let draft = null;
let previewing = false;
let queuing = false;
let pageMessage = null;
let dialogMessage = '';

const language = () => window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
const words = () => copy[language()];
const numeric = (number) => number.toLocaleString(language());
const audienceKind = () => form.elements.audience.value;
const errorCode = (error) => error?.code?.split('/').pop();

function courseName(course) {
  const i18nKey = `materials-course-${course.toLowerCase()}`;
  const label = window.i18n?.t?.(i18nKey);
  return label && label !== i18nKey ? label : fallbackCourses[language()][courses.indexOf(course)];
}

function sessionName(value) {
  return value.replace(/^Sesia /, language() === 'ru' ? 'Курс ' : 'Curs ');
}

function groupName(value) {
  if (value === 'Pentru prima data') return words().firstTime;
  if (value === 'Armonie') return words().harmony;
  return value;
}

function recipientCount(count) {
  if (language() === 'ru') {
    const ending = { one: 'получатель', few: 'получателя', many: 'получателей' };
    const plural = new Intl.PluralRules('ru').select(count);
    return `${numeric(count)} ${ending[plural] || 'получателей'}`;
  }
  if (count === 1) return '1 destinatar';
  return `${numeric(count)}${count >= 20 && (count % 100 === 0 || count % 100 >= 20) ? ' de' : ''} destinatari`;
}

function fillOptions(select, values, placeholder, label) {
  const selected = select.value;
  select.replaceChildren(new Option(placeholder, ''), ...values.map(value => new Option(label(value), value)));
  select.value = values.includes(selected) ? selected : '';
}

function updateCourseFilters() {
  const course = courseField.value;
  const sessions = course === 'Dirijor' ? conductingSessions
    : course === 'ORNI' ? [...pairedSessions, 'Sesia 7'] : pairedSessions;
  const groups = course === 'Dirijor' ? ['Pentru prima data', 'A', 'B', 'Armonie']
    : ['Pentru prima data', 'G', 'B', 'V', 'A', 'Armonie'];
  fillOptions(sessionField, sessions, words().allSessions, sessionName);
  fillOptions(groupField, groups, words().allGroups, groupName);
}

function buildLink() {
  const destination = links[destinationField.value];
  if (!destination) return '';
  if (!destination.course) return destination.path;
  const course = audienceKind() === 'course' ? courseField.value : linkCourseField.value;
  return courses.includes(course) ? `${destination.path}?${new URLSearchParams({ course })}` : '';
}

function updateFilters() {
  const kind = audienceKind();
  const courseAudience = kind === 'course';
  byId('telegramStudentFilter').hidden = kind !== 'student';
  byId('telegramCourseFilters').hidden = !courseAudience;
  byId('telegramAllAudience').hidden = kind !== 'all';
  emailField.disabled = kind !== 'student';
  courseField.disabled = !courseAudience;
  sessionField.disabled = groupField.disabled = !courseAudience || !courseField.value;

  const separateLinkCourse = Boolean(links[destinationField.value]?.course) && !courseAudience;
  byId('telegramLinkCourseField').hidden = !separateLinkCourse;
  linkCourseField.disabled = !separateLinkCourse;
  const link = buildLink();
  const summary = byId('telegramLinkSummary');
  summary.hidden = !link;
  summary.textContent = link ? `scmcourse.org${link}` : '';
}

function renderMessageCount() {
  byId('telegramMessageCount').textContent = `${numeric(messageField.value.length)} / 700`;
}

function renderStatus() {
  if (!pageMessage) {
    status.hidden = true;
    return;
  }
  const value = words()[pageMessage.key];
  status.textContent = pageMessage.key === 'queued'
    ? value(recipientCount(pageMessage.count)) : value;
  status.classList.toggle('is-error', pageMessage.error);
  status.hidden = false;
}

function setStatus(key, { error = false, count = 0 } = {}) {
  pageMessage = key ? { key, error, count } : null;
  renderStatus();
}

function audienceDescription(audience) {
  if (audience.kind === 'student') return audience.email;
  if (audience.kind === 'all') return words().allDescription;
  return [
    courseName(audience.course),
    audience.session && sessionName(audience.session),
    audience.group && groupName(audience.group),
  ].filter(Boolean).join(' · ');
}

function renderConfirmation() {
  if (draft) {
    byId('telegramConfirmAudience').textContent = audienceDescription(draft.audience);
    byId('telegramConfirmCount').textContent = recipientCount(draft.count);
    byId('telegramConfirmMessage').textContent = draft.message;
    const link = byId('telegramConfirmLink');
    link.textContent = draft.link ? `scmcourse.org${draft.link}` : '';
    link.hidden = !draft.link;
  }
  confirmError.textContent = dialogMessage ? words()[dialogMessage] : '';
  confirmError.hidden = !dialogMessage;
  sendButton.textContent = words()[queuing ? 'queueBusy' : 'send'];
  sendButton.disabled = cancelButton.disabled = queuing;
}

function updateCopy() {
  const text = words();
  document.title = `${text.title} — MHO Music Academy`;
  document.querySelectorAll('[data-telegram-copy]').forEach(node => {
    node.textContent = text[node.dataset.telegramCopy];
  });
  document.querySelectorAll('[data-telegram-aria]').forEach(node => {
    node.setAttribute('aria-label', text[node.dataset.telegramAria]);
  });
  fillOptions(courseField, courses, text.selectCourse, courseName);
  fillOptions(linkCourseField, courses, text.selectCourse, courseName);
  fillOptions(destinationField, Object.keys(links), text.noLink, (key) => text[key]);
  updateCourseFilters();
  updateFilters();
  renderMessageCount();
  renderStatus();
  renderConfirmation();
  previewButton.textContent = text[previewing ? 'previewBusy' : 'preview'];
}

function collectDraft() {
  const kind = audienceKind();
  const audience = { kind };
  if (kind === 'student') audience.email = emailField.value.trim().toLowerCase();
  if (kind === 'course') {
    audience.course = courseField.value;
    if (sessionField.value) audience.session = sessionField.value;
    if (groupField.value) audience.group = groupField.value;
  }
  return { audience, message: messageField.value.trim(), link: buildLink() };
}

async function call(name, payload) {
  const { app } = await window.FirebaseSharedReady;
  const result = await httpsCallable(getFunctions(app, 'us-central1'), name)(payload);
  return result.data;
}

function showConfirmation() {
  dialogMessage = '';
  renderConfirmation();
  dialog.showModal();
}

function setPreviewBusy(value) {
  previewing = value;
  previewButton.disabled = audienceFields.disabled = messageFields.disabled = value;
  previewButton.textContent = words()[value ? 'previewBusy' : 'preview'];
}

async function previewRecipients(event) {
  event.preventDefault();
  if (main.hidden || previewing || queuing || !form.reportValidity()) return;
  const values = collectDraft();
  if (!values.message) {
    messageField.setCustomValidity(words().messageRequired);
    messageField.reportValidity();
    return;
  }
  const key = JSON.stringify(values);
  setStatus('');
  if (draft?.key === key) {
    showConfirmation();
    return;
  }
  draft = null;

  setPreviewBusy(true);
  try {
    const result = await call('previewStudentTelegramBroadcast', { audience: values.audience });
    if (!Number.isSafeInteger(result?.count) || result.count < 0) throw new Error('Invalid recipient count');
    if (result.count === 0) {
      setStatus(values.audience.kind === 'student' ? 'noneStudent' : 'none');
      status.focus();
      return;
    }
    if (!result.previewToken) throw new Error('Missing confirmation token');
    draft = {
      ...values, key, count: result.count,
      previewToken: result.previewToken, requestId: crypto.randomUUID(),
    };
    showConfirmation();
  } catch (error) {
    const code = errorCode(error);
    const reason = ['permission-denied', 'unauthenticated'].includes(code) ? 'denied'
      : code === 'resource-exhausted' ? 'rateLimit' : 'previewError';
    setStatus(reason, { error: true });
    status.focus();
  } finally {
    setPreviewBusy(false);
  }
}

async function queueMessage() {
  if (!draft || queuing || main.hidden || !dialog.open) return;
  const current = draft;
  queuing = true;
  dialogMessage = '';
  renderConfirmation();
  try {
    const { previewToken, requestId, message, link } = current;
    const result = await call('queueStudentTelegramBroadcast', {
      previewToken, requestId, message, ...(link ? { link } : {}),
    });
    if (result?.status !== 'queued' || !Number.isSafeInteger(result.count) || result.count < 1) {
      throw new Error('Invalid queue result');
    }
    draft = null;
    dialog.close();
    messageField.value = '';
    destinationField.value = '';
    updateFilters();
    renderMessageCount();
    setStatus('queued', { count: result.count });
    status.focus();
  } catch (error) {
    const code = errorCode(error);
    if (['failed-precondition', 'not-found'].includes(code)) {
      draft = null;
      dialog.close();
      setStatus('previewExpired', { error: true });
      status.focus();
    } else {
      dialogMessage = ['permission-denied', 'unauthenticated'].includes(code) ? 'denied'
        : code === 'resource-exhausted' ? 'rateLimit' : 'queueError';
    }
  } finally {
    queuing = false;
    renderConfirmation();
    if (dialog.open) sendButton.focus();
  }
}

form.addEventListener('change', event => {
  if (event.target === courseField) {
    sessionField.value = groupField.value = '';
    updateCourseFilters();
  }
  updateFilters();
});
form.addEventListener('submit', previewRecipients);
messageField.addEventListener('input', () => {
  messageField.setCustomValidity('');
  renderMessageCount();
});
sendButton.addEventListener('click', queueMessage);
function returnToMessage() {
  dialog.close();
  previewButton.focus();
}

cancelButton.addEventListener('click', returnToMessage);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  if (!queuing) returnToMessage();
});
window.addEventListener('mho:language-change', updateCopy);
window.AdminAccessReady.then(async () => {
  const { auth } = await window.FirebaseSharedReady;
  const user = auth.currentUser;
  const claims = user && (await user.getIdTokenResult()).claims;
  const isOwner = user?.emailVerified && user.email?.toLowerCase() === 'samymihail2023@gmail.com';
  main.hidden = !(claims?.admin === true || isOwner);
  byId('telegramAdminDenied').hidden = !main.hidden;
}).catch(() => {
  byId('telegramAccessStatus').dataset.telegramCopy = 'accessError';
  updateCopy();
});
updateCopy();
