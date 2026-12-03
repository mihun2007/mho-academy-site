import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { generalTopics } from './ghid-mho-content.mjs';
import { examTopics } from './ghid-mho-exams.mjs';

const labels = {
  ro: {
    title: 'Răspunsurile Ghidului MHO',
    description: 'Alege un subiect și actualizează răspunsul public în română și rusă.',
    checking: 'Verificăm accesul',
    checkingText: 'Deschidem panoul de administrare.',
    accessError: 'Accesul nu a putut fi verificat',
    accessErrorText: 'Reîncarcă pagina ca să încerci din nou.',
    denied: 'Doar administratorii pot edita răspunsurile ghidului.',
    navigation: 'Navigare',
    administration: 'Administrare',
    back: 'Înapoi la administrare',
    topic: 'Subiect',
    paragraphs: 'Lasă un rând liber între paragrafe.',
    romanian: 'Răspuns în română',
    russian: 'Răspuns în rusă',
    original: 'Textul original',
    save: 'Salvează răspunsul',
    restore: 'Restabilește originalul',
    reload: 'Reîncarcă răspunsul',
    defaultText: 'Ghidul afișează răspunsul original.',
    editedText: 'Ghidul afișează răspunsul editat.',
    loading: 'Se încarcă răspunsul…',
    saving: 'Se salvează răspunsul…',
    restoring: 'Se restabilește răspunsul original…',
    saved: 'Răspunsul a fost salvat în ambele limbi.',
    restored: 'Răspunsul original a fost restabilit.',
    loadError: 'Răspunsul nu a putut fi încărcat.',
    saveError: 'Răspunsul nu a putut fi salvat. Încearcă din nou.',
    restoreError: 'Răspunsul original nu a putut fi restabilit. Încearcă din nou.',
    changed: 'Răspunsul a fost modificat între timp. Reîncarcă-l înainte de a continua.',
    invalid: 'Scrie un răspuns de maximum 2.500 de caractere în fiecare limbă.',
    confirmRestore: 'Restabilești răspunsurile originale în română și rusă pentru acest subiect?',
    confirmDiscard: 'Renunți la modificările nesalvate?',
    categories: { courses: 'Cursuri', account: 'Cont', registration: 'Înscrieri', materials: 'Materiale', dirijor: 'Dirijor', notifications: 'Notificări și noutăți', support: 'Ajutor', exams: 'Examene' },
  },
  ru: {
    title: 'Ответы гида MHO',
    description: 'Выберите тему и обновите публичный ответ на румынском и русском языках.',
    checking: 'Проверяем доступ',
    checkingText: 'Открываем панель управления.',
    accessError: 'Не удалось проверить доступ',
    accessErrorText: 'Обновите страницу, чтобы попробовать снова.',
    denied: 'Редактировать ответы гида могут только администраторы.',
    navigation: 'Навигация',
    administration: 'Управление',
    back: 'Назад к управлению',
    topic: 'Тема',
    paragraphs: 'Разделяйте абзацы пустой строкой.',
    romanian: 'Ответ на румынском',
    russian: 'Ответ на русском',
    original: 'Исходный текст',
    save: 'Сохранить ответ',
    restore: 'Восстановить исходный текст',
    reload: 'Обновить ответ',
    defaultText: 'Гид показывает исходный ответ.',
    editedText: 'Гид показывает изменённый ответ.',
    loading: 'Загружаем ответ…',
    saving: 'Сохраняем ответ…',
    restoring: 'Восстанавливаем исходный ответ…',
    saved: 'Ответ сохранён на обоих языках.',
    restored: 'Исходный ответ восстановлен.',
    loadError: 'Не удалось загрузить ответ.',
    saveError: 'Не удалось сохранить ответ. Попробуйте снова.',
    restoreError: 'Не удалось восстановить исходный ответ. Попробуйте снова.',
    changed: 'Ответ был изменён. Обновите его перед продолжением.',
    invalid: 'Введите ответ длиной до 2 500 символов на каждом языке.',
    confirmRestore: 'Восстановить исходные ответы на румынском и русском для этой темы?',
    confirmDiscard: 'Отменить несохранённые изменения?',
    categories: { courses: 'Курсы', account: 'Аккаунт', registration: 'Запись', materials: 'Материалы', dirijor: 'Дирижирование', notifications: 'Уведомления и новости', support: 'Помощь', exams: 'Экзамены' },
  },
};

const topics = new Map([...generalTopics, ...examTopics].map(topic => [topic.id, topic]));
const byId = id => document.getElementById(id);
const shell = byId('guideAdminMain');
const denied = byId('guideAdminDenied');
const loading = byId('adminAccessLoading');
const form = byId('guideEditorForm');
const editor = byId('guideAdminEditor');
const topicField = byId('guideAdminTopic');
const origin = byId('guideAdminOrigin');
const ro = byId('guideTextRo');
const ru = byId('guideTextRu');
const originalRo = byId('guideOriginalRo');
const originalRu = byId('guideOriginalRu');
const status = byId('guideAdminStatus');
const save = byId('guideAdminSave');
const restore = byId('guideAdminRestore');
const reloadActions = byId('guideAdminReloadActions');
const reload = byId('guideAdminReload');
const conflicts = new Error('Guide answer changed');

let db;
let activeTopic = topics.values().next().value;
let stored = null;
let ready = false;
let pending = false;
let mayReload = false;
let statusMessage = null;

const language = () => window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
const words = () => labels[language()];
const currentText = () => ({ roText: ro.value.trim(), ruText: ru.value.trim() });
const original = topic => ({ roText: topic.answer.ro.join('\n\n'), ruText: topic.answer.ru.join('\n\n') });
const sameText = (left, right) => left.roText === right.roText && left.ruText === right.ruText;
const dirty = () => ready && !sameText(currentText(), stored || original(activeTopic));

function storedAnswer(snapshot) {
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return {
    roText: typeof data.roText === 'string' ? data.roText : '',
    ruText: typeof data.ruText === 'string' ? data.ruText : '',
  };
}

function setEditorText() {
  const defaults = original(activeTopic);
  originalRo.textContent = defaults.roText;
  originalRu.textContent = defaults.ruText;
  ro.value = stored?.roText || defaults.roText;
  ru.value = stored?.ruText || defaults.ruText;
  originalRo.closest('details').open = originalRu.closest('details').open = Boolean(stored);
}

function renderControls() {
  topicField.disabled = pending;
  editor.hidden = !ready;
  editor.disabled = pending;
  save.disabled = !dirty() || mayReload;
  restore.disabled = !stored || mayReload;
  reloadActions.hidden = !mayReload;
  reload.disabled = pending;
  origin.hidden = !ready;
  origin.textContent = words()[stored ? 'editedText' : 'defaultText'];
}

function renderStatus() {
  status.hidden = !statusMessage;
  status.textContent = statusMessage ? words()[statusMessage.key] : '';
  status.classList.toggle('is-error', Boolean(statusMessage?.error));
}

function setStatus(key, error = false) {
  statusMessage = key ? { key, error } : null;
  renderStatus();
}

function renderCopy() {
  const lang = language();
  const text = words();
  document.title = `${text.title} — MHO Music Academy`;
  document.querySelectorAll('[data-guide-admin-copy]').forEach(node => {
    node.textContent = text[node.dataset.guideAdminCopy];
  });
  document.querySelectorAll('[data-guide-admin-aria]').forEach(node => {
    node.setAttribute('aria-label', text[node.dataset.guideAdminAria]);
  });
  const groups = new Map();
  for (const topic of topics.values()) {
    if (!groups.has(topic.category)) {
      const group = document.createElement('optgroup');
      group.label = text.categories[topic.category] || topic.category;
      groups.set(topic.category, group);
    }
    groups.get(topic.category).append(new Option(topic.questions[lang][0], topic.id));
  }
  topicField.replaceChildren(...groups.values());
  topicField.value = activeTopic.id;
  renderControls();
  renderStatus();
}

async function openTopic(topic) {
  activeTopic = topic;
  topicField.value = topic.id;
  pending = true;
  ready = mayReload = false;
  stored = null;
  renderControls();
  setStatus('loading');
  try {
    stored = storedAnswer(await getDocFromServer(doc(db, 'guideAnswers', topic.id)));
    setEditorText();
    ready = true;
    setStatus('');
  } catch {
    mayReload = true;
    setStatus('loadError', true);
  } finally {
    pending = false;
    renderControls();
  }
}

async function writeAnswer(next) {
  pending = true;
  renderControls();
  setStatus(next ? 'saving' : 'restoring');
  try {
    const ref = doc(db, 'guideAnswers', activeTopic.id);
    await runTransaction(db, async transaction => {
      const current = storedAnswer(await transaction.get(ref));
      if (Boolean(current) !== Boolean(stored) || (current && !sameText(current, stored))) throw conflicts;
      if (next) transaction.set(ref, { ...next, updatedAt: serverTimestamp() });
      else transaction.delete(ref);
    });
    stored = next;
    setEditorText();
    setStatus(next ? 'saved' : 'restored');
  } catch (error) {
    mayReload = error === conflicts;
    setStatus(mayReload ? 'changed' : next ? 'saveError' : 'restoreError', true);
  } finally {
    pending = false;
    renderControls();
    status.focus();
  }
}

topicField.addEventListener('change', () => {
  const topic = topics.get(topicField.value);
  if (pending || !topic || (dirty() && !window.confirm(words().confirmDiscard))) {
    topicField.value = activeTopic.id;
    return;
  }
  openTopic(topic);
});
form.addEventListener('input', renderControls);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (pending || !ready || mayReload || shell.hidden) return;
  const next = currentText();
  if (Object.values(next).some(text => !text || text.length > 2500)) {
    setStatus('invalid', true);
    status.focus();
    return;
  }
  if (dirty()) writeAnswer(next);
});
restore.addEventListener('click', () => {
  if (!pending && ready && !mayReload && !shell.hidden && stored && window.confirm(words().confirmRestore)) {
    writeAnswer(null);
  }
});
reload.addEventListener('click', () => {
  if (!pending && !shell.hidden && (!dirty() || window.confirm(words().confirmDiscard))) openTopic(activeTopic);
});
window.addEventListener('mho:language-change', renderCopy);

async function initialize() {
  try {
    await window.AdminAccessReady;
    loading.classList.remove('hidden');
    const shared = await window.FirebaseSharedReady;
    const user = shared.auth.currentUser;
    if (!user) throw new Error('Missing signed-in user');
    const [{ claims }, profile] = await Promise.all([user.getIdTokenResult(), shared.getUserProfile(user.uid)]);
    const admin = claims.admin === true || user.email === 'samymihail2023@gmail.com' ||
      profile?.isAdmin === true || profile?.role === 'admin' ||
      (Array.isArray(profile?.roles) && profile.roles.includes('admin'));
    denied.hidden = admin;
    if (admin) {
      db = shared.db;
      shell.hidden = false;
      shared.onAuthStateChanged(shared.auth, next => {
        if (next?.uid !== user.uid) {
          shell.hidden = true;
          denied.hidden = false;
        }
      });
      loading.classList.add('hidden');
      await openTopic(activeTopic);
    } else {
      loading.classList.add('hidden');
    }
  } catch {
    byId('guideAccessTitle').dataset.guideAdminCopy = 'accessError';
    byId('guideAccessText').dataset.guideAdminCopy = 'accessErrorText';
    renderCopy();
  }
}

renderCopy();
initialize();
