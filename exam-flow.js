import { getTheoryFirestore, findTheoryExams, downloadTheoryExam } from './exam-theory-shared.js?v=20261116-dirijor-levels';
import { dirijorTheorySession } from './exam-assignment-context.js?v=20261116-dirijor-levels';

const view = document.body.dataset.flowView;
const params = new URLSearchParams(window.location.search);
const catalog = window.MHO_EXAM_CATALOG || [];
const sessionValues = ['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6'];
const orniSessions = [...sessionValues, 'Sesia 7'];
const dirijorSessions = [
  'Sesia 1 (grupa B)', 'Sesia 2 (grupa A)',
  'Sesia 3 (armonie)', 'Sesia 4 (armonie)',
  'Sesia 5 (armonie)', 'Sesia 6 (armonie)',
];
const groups = ['G', 'B', 'V', 'A', 'Armonie'];
const copy = {
  ro: {
    downloads: 'Fișiere de examen', submit: 'Încarcă lucrarea',
    submitIntro: 'Trimite fișierele cerute pentru examenul selectat.',
    back: 'Centrul de examene', review: 'Descarcă examenul', tasks: 'Vezi sarcinile în Dashboard',
    course: 'Curs', instrument: 'Disciplină / instrument', session: 'Curs / sesiune', group: 'Grupă',
    theory: 'Teorie', loading: 'Se încarcă fișierele de examen…',
    invalid: 'Selecția examenului este incompletă. Revino la Centrul de examene și alege cursul, disciplina și sesiunea sau grupa.',
    loadError: 'Nu am putut încărca fișierele de examen.', retry: 'Reîncearcă',
    empty: 'Nu au fost publicate fișiere de examen pentru această alegere.',
    download: 'Descarcă fișierul',
    downloading: 'Se descarcă…', downloaded: 'Descărcat', downloadError: 'Descărcarea a eșuat. Încearcă din nou.',
    submitLoadError: 'Nu am putut încărca formularul. Reîncarcă pagina.',
  },
  ru: {
    downloads: 'Экзаменационные файлы', submit: 'Загрузить работу',
    submitIntro: 'Отправьте необходимые файлы для выбранного экзамена.',
    back: 'Центр экзаменов', review: 'Скачать экзамен', tasks: 'Посмотреть задания в панели ученика',
    course: 'Курс', instrument: 'Дисциплина / инструмент', session: 'Курс / сессия', group: 'Группа',
    theory: 'Теория', loading: 'Загружаем экзаменационные файлы…',
    invalid: 'Выбор экзамена неполный. Вернитесь в Центр экзаменов и выберите курс, дисциплину и сессию или группу.',
    loadError: 'Не удалось загрузить экзаменационные файлы.', retry: 'Повторить',
    empty: 'Для этого выбора экзаменационные файлы пока не опубликованы.',
    download: 'Скачать файл',
    downloading: 'Скачивание…', downloaded: 'Скачано', downloadError: 'Не удалось скачать файл. Попробуйте ещё раз.',
    submitLoadError: 'Не удалось загрузить форму. Обновите страницу.',
  },
};
const words = () => copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'];
const translated = (key, fallback) => {
  const result = window.i18n?.t?.(key);
  return result && result !== key ? result : fallback;
};
const completedCourseGuide = () => translated('exam-completed-course-guide', 'Alege cursul pe care l-ai urmat. Dacă ai trecut de la Curs 3 la Curs 4, alegi Curs 3.');
const byId = (id) => document.getElementById(id);
const status = byId('examFlowStatus');
const fileList = byId('examFlowFileList');
const dashboardUrl = 'dashboard.html#exam-tasks';
let theoryExams = [];
let currentContext;

function parseContext() {
  const courseData = catalog.find((item) => item.course === params.get('course') || item.courseLabel === params.get('course'));
  const discipline = params.get('instrument') || params.get('folder') || '';
  const theory = discipline === '__theory__';
  const item = theory ? null : courseData?.items?.find((entry) => entry.slug === discipline);
  if (!courseData || (!theory && !item)) return null;
  const course = courseData.course;
  const dirijorTheory = theory && course === 'Dirijor';
  const sessions = theory ? (course === 'ORNI' ? orniSessions : sessionValues)
    : course === 'ORNI' ? orniSessions : course === 'Dirijor' ? dirijorSessions : [];
  const availableGroups = course !== 'Dirijor' && (theory || course !== 'ORNI') ? groups : [];
  const session = dirijorTheory ? dirijorTheorySession(params.get('session') || params.get('group')) : params.get('session') || '';
  const group = course === 'Dirijor' ? '' : params.get('group') || '';
  if ((!dirijorTheory && sessions.length && !sessions.includes(session)) || (availableGroups.length && !availableGroups.includes(group))) return null;
  return { course, courseData, discipline, item, theory, session, group, courseLabel: courseData.courseLabel || course };
}

function contextUrl(path, context) {
  const url = new URL(path, window.location.href);
  const alias = params.has('folder') && !params.has('instrument') ? 'folder' : 'instrument';
  url.searchParams.set('course', context.course);
  url.searchParams.set(alias, context.discipline);
  if (context.session) url.searchParams.set('session', context.session);
  if (context.group) url.searchParams.set('group', context.group);
  if (context.theory && path !== 'exam.html') url.searchParams.set('mode', path === 'exam-submit.html' ? 'upload' : 'download');
  return `${url.pathname}${url.search}`;
}

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function showStatus(message, state = 'info', retry = false) {
  status.replaceChildren(document.createTextNode(message));
  status.dataset.state = state;
  status.hidden = !message;
  status.setAttribute('role', state === 'error' ? 'alert' : 'status');
  if (retry) {
    const button = node('button', 'exam-flow-retry', words().retry);
    button.type = 'button';
    button.addEventListener('click', loadDownloads);
    status.append(' ', button);
  }
}

function renderContext(context) {
  const isDirijor = context.course === 'Dirijor';
  const courseName = translated(`materials-course-${context.course.toLowerCase()}`, context.courseLabel);
  const instrumentName = context.theory ? words().theory : translated(`materials-folder-${context.item.slug}`, context.item.instrument);
  const values = [[words().course, courseName], [words().instrument, instrumentName]];
  if (context.session) values.push([
    isDirijor ? translated('exam-completed-course', 'Cursul urmat') : words().session,
    (isDirijor ? context.session.replace(/\s*\([^)]*\)/g, '') : context.session).replace(/^Sesia/, translated('materials-session-label', 'Curs')),
  ]);
  if (context.group) values.push([words().group, translated(context.group === 'Armonie' ? 'group-harmony' : `group-${context.group.toLowerCase()}`, context.group)]);
  const list = node('dl', 'exam-flow-context-grid');
  values.forEach(([label, value]) => {
    const pair = node('div', 'exam-flow-context-pair');
    pair.append(node('dt', '', label), node('dd', '', value));
    list.append(pair);
  });
  const panel = byId('examFlowContext');
  panel.replaceChildren(list);
  if (isDirijor && view === 'download') {
    const guide = node('p', 'exam-center-field-guide', completedCourseGuide());
    const change = node('a', 'exam-flow-change-course', translated('exam-change-course', 'Schimbă cursul'));
    change.href = contextUrl('exam.html', { ...context, session: '' });
    guide.append(' ', change);
    panel.append(guide);
  }
}

function addSubmissionCourseGuide(theory) {
  const field = byId(theory ? 'theorySession' : 'groupDisplayButton');
  if (!field) return;
  const guide = node('p', 'exam-center-field-guide', completedCourseGuide());
  guide.id = 'examSubmissionCourseGuide';
  field.setAttribute('aria-describedby', guide.id);
  field.after(guide);
}

function renderDownloads() {
  if (!theoryExams.length) {
    fileList.append(node('p', 'exam-flow-empty', words().empty));
    return;
  }
  theoryExams.forEach((exam) => {
    const card = node('article', 'exam-flow-file');
    const info = node('div', 'exam-flow-file-info');
    const fileName = exam.fileName || 'examen-teorie.pdf';
    const title = exam.title || fileName;
    info.append(node('h2', '', title));
    const fileType = exam.fileType === 'application/pdf' ? 'PDF' : exam.fileType;
    const details = [fileName !== title ? fileName : '', fileType].filter(Boolean).join(' · ');
    if (details) info.append(node('p', '', details));
    const button = node('button', 'exam-flow-download', words().download);
    button.type = 'button';
    button.dataset.examId = exam.id;
    button.setAttribute('aria-label', `${words().download}: ${title}`);
    card.append(info, button);
    fileList.append(card);
  });
}

async function loadDownloads() {
  const { course, session, group } = currentContext;
  showStatus(words().loading, 'loading');
  fileList.replaceChildren();
  try {
    const db = getTheoryFirestore(window.MHO_EXAM_FIREBASE_CONFIG);
    theoryExams = await findTheoryExams(db, course, session, group, { requireFile: true });
    renderDownloads();
    showStatus('', 'ready');
  } catch (error) {
    console.error('Failed to load exam files:', error);
    showStatus(words().loadError, 'error', true);
  }
}

fileList?.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-exam-id]');
  if (!button || button.disabled) return;
  const exam = theoryExams.find((item) => item.id === button.dataset.examId);
  if (!exam?.fileURL) return;
  button.disabled = true;
  button.textContent = words().downloading;
  try {
    await downloadTheoryExam(exam);
    button.textContent = words().downloaded;
    window.MHOAnalytics?.capture?.('theory_exam_downloaded', {
      course: currentContext.course, session: currentContext.session, group: currentContext.group,
      theoryExamId: exam.id || '', mode: 'assignment-page',
    });
  } catch (error) {
    console.error('Download failed:', error);
    button.textContent = words().downloadError;
  } finally {
    setTimeout(() => { button.textContent = words().download; button.disabled = false; }, 1800);
  }
});

async function loadSubmission(context) {
  showStatus('', 'ready');
  byId('examFlowSubmission').hidden = false;
  const review = byId('examFlowReview');
  review.hidden = context.course === 'Dirijor' && context.discipline === 'dirijor-chp';
  review.href = context.theory ? contextUrl('exam-assignment.html', context) : dashboardUrl;
  review.textContent = context.theory ? words().review : words().tasks;
  try {
    if (context.theory) {
      window.MHO_THEORY_PAGE = { course: context.course, courseLabel: context.courseLabel };
      const mount = byId('theoryFormMount');
      mount.hidden = false;
      if (context.course === 'Dirijor') {
        mount.addEventListener('change', (event) => {
          if (event.target.id !== 'theorySession') return;
          const selection = { ...context, session: event.target.value };
          renderContext(selection);
          byId('examFlowBack').href = contextUrl('exam.html', selection);
          review.href = contextUrl(selection.session ? 'exam-assignment.html' : 'exam.html', selection);
        });
      }
      await import('./exam-theory-page.js?v=20261116-theory-attachments');
    } else {
      window.MHO_EXAM_PAGE = {
        course: context.course, courseLabel: context.courseLabel,
        instrument: context.item.instrument, instrumentSlug: context.item.slug,
        pageTitle: `Examen ${context.courseLabel} - ${context.item.instrument}`,
      };
      byId('examFormMount').hidden = false;
      await import('./exam-page.js?v=chp-upload-1');
    }
    if (context.course === 'Dirijor') addSubmissionCourseGuide(context.theory);
  } catch (error) {
    console.error('Failed to load examination submission form:', error);
    showStatus(words().submitLoadError, 'error');
  }
}

function initialize() {
  const context = parseContext();
  currentContext = context;
  if (context?.theory && context.course === 'Dirijor' && !context.session) {
    window.location.replace(contextUrl('exam.html', context));
    return;
  }
  if (view === 'download' && context && !context.theory) {
    window.location.replace(dashboardUrl);
    return;
  }
  document.documentElement.lang = window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
  const title = view === 'submit' ? words().submit : words().downloads;
  document.title = `${title} - MHO Music Academy`;
  byId('examFlowTitle').textContent = title;
  if (view === 'submit') byId('examFlowIntro').textContent = words().submitIntro;
  byId('examFlowBack').textContent = `← ${words().back}`;
  byId('examFlowContext').setAttribute('aria-label', title);
  if (!context) {
    byId('examFlowContext').hidden = true;
    showStatus(words().invalid, 'error');
    return;
  }
  byId('examFlowBack').href = contextUrl('exam.html', context);
  renderContext(context);
  if (view === 'submit') loadSubmission(context);
  else {
    byId('examFlowDownloads').hidden = false;
    byId('examFlowNext').textContent = words().submit;
    byId('examFlowNext').href = contextUrl('exam-submit.html', context);
    loadDownloads();
  }
}

initialize();
window.addEventListener('mho:language-change', () => window.location.reload());
