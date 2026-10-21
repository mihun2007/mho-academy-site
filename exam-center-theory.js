import { getTheoryFirestore, findTheoryExams, downloadTheoryExam } from './exam-theory-shared.js';

const panel = document.getElementById('examCenterTheoryResults');
const heading = document.getElementById('examCenterTheoryHeading');
const context = document.getElementById('examCenterTheoryContext');
const status = document.getElementById('examCenterTheoryStatus');
const list = document.getElementById('examCenterTheoryList');
const retry = document.createElement('button');
retry.type = 'button';
retry.className = 'exam-center-theory-retry';
const copy = {
  ro: {
    heading: 'Examene disponibile', loading: 'Se caută examenele pentru cursul și grupa selectate…',
    empty: 'Nu există încă examene pentru această alegere.',
    error: 'Nu am putut încărca examenele. Încearcă din nou.', retry: 'Reîncearcă',
    test: 'Test', download: 'Descarcă', downloading: 'Se descarcă…',
    downloaded: 'Descărcat', downloadError: 'Descărcarea a eșuat. Încearcă din nou.',
    countOne: '1 examen disponibil', countMany: (count) => `${count} examene disponibile`,
  },
  ru: {
    heading: 'Доступные экзамены', loading: 'Ищем экзамены для выбранного курса и группы…',
    empty: 'Для выбранных курса и группы пока нет экзаменов.',
    error: 'Не удалось загрузить экзамены. Попробуйте ещё раз.', retry: 'Повторить',
    test: 'Тест', download: 'Скачать', downloading: 'Скачивание…',
    downloaded: 'Скачано', downloadError: 'Не удалось скачать файл. Попробуйте ещё раз.',
    countOne: 'Доступен 1 экзамен', countMany: (count) => `Доступно экзаменов: ${count}`,
  },
};
const tr = () => copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'];
const icon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/></svg>';
let selection = null;
let selectionKey = '';
let requestVersion = 0;
let exams = [];
let phase = 'idle';
let db;

function safeSegment(value) {
  return String(value || 'nespecificat').trim().replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'nespecificat';
}

function setStatus(message, mode) {
  status.textContent = message;
  status.dataset.state = mode;
  status.setAttribute('role', mode === 'error' ? 'alert' : 'status');
  status.hidden = !message;
  retry.textContent = tr().retry;
  if (mode === 'error') status.append(' ', retry);
}

function renderExams() {
  const words = tr();
  panel.setAttribute('aria-busy', phase === 'loading' ? 'true' : 'false');
  heading.textContent = exams.length ? (exams.length === 1 ? words.countOne : words.countMany(exams.length)) : words.heading;
  context.textContent = selection ? [
    document.getElementById('examCenterSession').selectedOptions[0]?.textContent,
    document.getElementById('examCenterGroup').selectedOptions[0]?.textContent,
  ].filter(Boolean).join(' · ') : '';
  list.replaceChildren();
  if (phase === 'loading') { setStatus(words.loading, 'loading'); return; }
  if (phase === 'error') { setStatus(words.error, 'error'); return; }
  if (!exams.length) { setStatus(words.empty, 'empty'); return; }
  setStatus('', 'ready');

  exams.forEach((exam, index) => {
    const card = document.createElement('article');
    card.className = 'exam-center-theory-card';
    const info = document.createElement('div');
    info.className = 'exam-center-theory-info';
    const number = document.createElement('p');
    number.className = 'exam-center-theory-number';
    number.textContent = `${words.test} ${index + 1}`;
    const title = document.createElement('h3');
    const fallbackTitle = window.i18n?.t?.('download-exam-title');
    title.textContent = exam.title || (fallbackTitle && fallbackTitle !== 'download-exam-title' ? fallbackTitle : words.heading);
    const file = document.createElement('p');
    file.className = 'exam-center-theory-file';
    const fileName = exam.fileName || `${safeSegment(selection.course)}-${safeSegment(selection.session)}-${safeSegment(selection.group)}-${index + 1}.pdf`;
    const type = exam.fileType === 'application/pdf' ? 'PDF'
      : exam.fileType?.includes('/') ? exam.fileType.split('/').pop().toUpperCase() : exam.fileType;
    file.textContent = type ? `${fileName} · ${type}` : fileName;
    info.append(number, title, file);
    card.append(info);
    if (exam.fileURL) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'exam-center-theory-download';
      button.dataset.examId = exam.id;
      button.innerHTML = icon;
      const label = document.createElement('span');
      label.textContent = words.download;
      button.append(label);
      button.setAttribute('aria-label', `${words.download}: ${exam.title || fileName}`);
      card.append(button);
    }
    list.append(card);
  });
}

async function load() {
  if (!selection) return;
  const version = ++requestVersion;
  const { course, session, group } = selection;
  exams = [];
  phase = 'loading';
  renderExams();
  try {
    db ||= getTheoryFirestore(window.MHO_EXAM_FIREBASE_CONFIG);
    const result = await findTheoryExams(db, course, session, group);
    if (version !== requestVersion) return;
    exams = result;
    phase = 'ready';
    renderExams();
    window.MHOAnalytics?.capture?.('exam_assignment_viewed', {
      course, instrument: 'Teorie', instrumentSlug: 'ORNI-teorie',
      session, group, assignmentCount: exams.length, mode: 'download',
    });
  } catch (error) {
    if (version !== requestVersion) return;
    console.error('Error loading theory exam:', error);
    phase = 'error';
    renderExams();
  }
}

function updateSelection(next) {
  const active = next.course === 'ORNI' && next.discipline === '__theory__' && next.session && next.group;
  const key = active ? `${next.course}\u0000${next.session}\u0000${next.group}` : '';
  selection = active ? { ...next } : null;
  panel.hidden = !active;
  if (key !== selectionKey) {
    selectionKey = key;
    ++requestVersion;
    exams = [];
    phase = 'idle';
    if (active) load();
  } else if (active) renderExams();
}

retry.addEventListener('click', load);
list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-exam-id]');
  if (!button || button.disabled) return;
  const exam = exams.find((item) => item.id === button.dataset.examId);
  if (!exam?.fileURL) return;
  const downloadSelection = { ...selection };
  const label = button.querySelector('span');
  const original = label.textContent;
  const setButtonText = (value) => {
    label.textContent = value;
    button.setAttribute('aria-label', `${value}: ${exam.title || exam.fileName || ''}`);
  };
  button.disabled = true;
  setButtonText(tr().downloading);
  try {
    await downloadTheoryExam(exam);
    setButtonText(tr().downloaded);
    window.MHOAnalytics?.capture?.('theory_exam_downloaded', {
      course: 'ORNI', session: downloadSelection.session, group: downloadSelection.group,
      theoryExamId: exam.id || '', mode: 'download-folder',
    });
  } catch (error) {
    console.error('Download failed:', error);
    setButtonText(tr().downloadError);
  } finally {
    setTimeout(() => {
      if (!button.isConnected) return;
      setButtonText(original);
      button.disabled = false;
    }, 1800);
  }
});
window.addEventListener('mho:exam-center-selection', (event) => updateSelection(event.detail));
window.addEventListener('mho:language-change', () => { if (selection) renderExams(); });
updateSelection(window.MHOExamCenter.getSelection());
