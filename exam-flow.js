import { getTheoryFirestore, findTheoryExams, downloadTheoryExam } from './exam-theory-shared.js';
import { loadPracticalAssignments, assignmentDeadlineEnd } from './exam-practical-shared.js';
import { orniTeacherContacts, orniTheoryContacts } from './exam-contacts.js';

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
    assignment: 'Sarcina examenului', submit: 'Încarcă lucrarea',
    assignmentIntro: 'Citește cerința și descarcă fișierele înainte de a trimite lucrarea.',
    submitIntro: 'Trimite fișierele cerute pentru examenul selectat.',
    back: 'Centrul de examene', review: 'Vezi sarcina examenului',
    next: 'Am terminat lucrarea — Încarcă examenul',
    course: 'Curs', instrument: 'Disciplină / instrument', session: 'Curs / sesiune', group: 'Grupă',
    theory: 'Teorie', loading: 'Se încarcă sarcina examenului…',
    invalid: 'Selecția examenului este incompletă. Revino la Centrul de examene și alege cursul, disciplina și sesiunea sau grupa.',
    loadError: 'Nu am putut încărca sarcina. Reîncearcă.', retry: 'Reîncearcă',
    emptyPractical: 'Profesorul nu a publicat încă o sarcină pentru această alegere.',
    emptyTheory: 'Nu există încă examene pentru această alegere.',
    description: 'Cerința profesorului', deadline: 'Termen', extension: 'Prelungire',
    days: (count) => `${count} zile`, effective: 'Termen după prelungire',
    expired: 'Termenul de trimitere a expirat.',
    materials: 'Deschide materialele cursului', materialsTitle: 'Materiale de curs',
    files: 'Fișierul examenului', download: 'Descarcă fișierul',
    downloading: 'Se descarcă…', downloaded: 'Descărcat', downloadError: 'Descărcarea a eșuat. Încearcă din nou.',
    courseContact: 'Contact pentru cursurile ORNI', contactRole: 'Responsabil de cursurile ORNI',
    teacherContacts: 'Contacte profesori',
    submitLoadError: 'Nu am putut încărca formularul. Reîncarcă pagina.',
  },
  ru: {
    assignment: 'Экзаменационное задание', submit: 'Загрузить работу',
    assignmentIntro: 'Прочитайте задание и скачайте файлы перед отправкой работы.',
    submitIntro: 'Отправьте необходимые файлы для выбранного экзамена.',
    back: 'Центр экзаменов', review: 'Посмотреть экзаменационное задание',
    next: 'Работа готова — Загрузить экзамен',
    course: 'Курс', instrument: 'Дисциплина / инструмент', session: 'Курс / сессия', group: 'Группа',
    theory: 'Теория', loading: 'Загружаем экзаменационное задание…',
    invalid: 'Выбор экзамена неполный. Вернитесь в Центр экзаменов и выберите курс, дисциплину и сессию или группу.',
    loadError: 'Не удалось загрузить задание. Попробуйте ещё раз.', retry: 'Повторить',
    emptyPractical: 'Преподаватель ещё не опубликовал задание для этого выбора.',
    emptyTheory: 'Для этого выбора пока нет экзаменов.',
    description: 'Задание преподавателя', deadline: 'Срок', extension: 'Продление',
    days: (count) => `${count} дн.`, effective: 'Срок с продлением',
    expired: 'Срок отправки истёк.',
    materials: 'Открыть материалы курса', materialsTitle: 'Материалы курса',
    files: 'Файл экзамена', download: 'Скачать файл',
    downloading: 'Скачивание…', downloaded: 'Скачано', downloadError: 'Не удалось скачать файл. Попробуйте ещё раз.',
    courseContact: 'Контакт по курсам ОРНИ', contactRole: 'Ответственный за курсы ОРНИ',
    teacherContacts: 'Контакты преподавателей',
    submitLoadError: 'Не удалось загрузить форму. Обновите страницу.',
  },
};
const words = () => copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'];
const translated = (key, fallback) => {
  const result = window.i18n?.t?.(key);
  return result && result !== key ? result : fallback;
};
const byId = (id) => document.getElementById(id);
const status = byId('examFlowStatus');
const assignmentList = byId('examFlowAssignmentList');
const supplement = byId('examFlowSupplement');
let theoryExams = [];
let currentContext;

function parseContext() {
  const courseData = catalog.find((item) => item.course === params.get('course') || item.courseLabel === params.get('course'));
  const discipline = params.get('instrument') || params.get('folder') || '';
  const theory = discipline === '__theory__';
  const item = theory ? null : courseData?.items?.find((entry) => entry.slug === discipline);
  if (!courseData || (!theory && !item)) return null;
  const course = courseData.course;
  const sessions = theory ? (course === 'ORNI' ? orniSessions : sessionValues)
    : course === 'ORNI' ? orniSessions : course === 'Dirijor' ? dirijorSessions : [];
  const availableGroups = theory || (course !== 'ORNI' && course !== 'Dirijor') ? groups : [];
  const session = params.get('session') || '';
  const group = params.get('group') || '';
  if ((sessions.length && !sessions.includes(session)) || (availableGroups.length && !availableGroups.includes(group))) return null;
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
    button.addEventListener('click', loadAssignment);
    status.append(' ', button);
  }
}

function formatDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(window.i18n?.getLanguage?.() === 'ru' ? 'ru-RU' : 'ro-RO', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

function addDeadline(card, item) {
  if (!item.deadline) return;
  const meta = node('div', 'exam-flow-deadline');
  const base = node('p', '', `${words().deadline}: ${formatDate(item.deadline)}`);
  meta.append(base);
  const extension = Number(item.extensionDays || 0);
  if (extension > 0) {
    meta.append(node('p', '', `${words().extension}: ${words().days(extension)}`));
    const finalDate = assignmentDeadlineEnd(item);
    if (finalDate) meta.append(node('p', '', `${words().effective}: ${formatDate(finalDate)}`));
  }
  card.append(meta);
}

function renderContext(context) {
  const courseName = translated(`materials-course-${context.course.toLowerCase()}`, context.courseLabel);
  const instrumentName = context.theory ? words().theory : translated(`materials-folder-${context.item.slug}`, context.item.instrument);
  const values = [[words().course, courseName], [words().instrument, instrumentName]];
  if (context.session) values.push([words().session, context.session.replace(/^Sesia/, translated('materials-session-label', 'Curs'))]);
  if (context.group) values.push([words().group, translated(context.group === 'Armonie' ? 'group-harmony' : `group-${context.group.toLowerCase()}`, context.group)]);
  const list = node('dl', 'exam-flow-context-grid');
  values.forEach(([label, value]) => {
    const pair = node('div', 'exam-flow-context-pair');
    pair.append(node('dt', '', label), node('dd', '', value));
    list.append(pair);
  });
  byId('examFlowContext').replaceChildren(list);
}

function renderContact(context) {
  if (context.course !== 'ORNI') return;
  const teachers = context.theory ? orniTheoryContacts : orniTeacherContacts[context.item.slug] || [];
  if (teachers.length) {
    const contact = node('aside', 'exam-flow-contact');
    contact.append(node('h2', '', words().teacherContacts));
    teachers.forEach(([name, number]) => {
      const row = node('div', 'exam-flow-contact-row');
      const phone = node('a', '', number);
      phone.href = `tel:${number}`;
      row.append(node('strong', '', name), phone);
      contact.append(row);
    });
    supplement.append(contact);
  }
  if (!teachers.length) {
    const contact = node('aside', 'exam-flow-contact');
    contact.append(node('h2', '', words().courseContact), node('strong', '', 'Oleg Șarcov'), node('p', '', words().contactRole));
    const phone = node('a', '', '+373 69 430 494');
    phone.href = 'tel:+37369430494';
    contact.append(phone);
    supplement.append(contact);
  }
}

function renderMaterials(context) {
  if (context.theory) return;
  const card = node('section', 'exam-flow-materials');
  card.append(node('h2', '', words().materialsTitle));
  const link = node('a', '', words().materials);
  const url = new URL('materiale.html', window.location.href);
  url.searchParams.set('course', context.course);
  url.searchParams.set('instrument', context.item.slug);
  url.searchParams.set('session', context.session || context.group);
  link.href = `${url.pathname}${url.search}`;
  card.append(link);
  supplement.append(card);
}

function renderPractical(context, assignments) {
  if (!assignments.length) {
    assignmentList.append(node('p', 'exam-flow-empty', words().emptyPractical));
    return;
  }
  assignments.forEach((item) => {
    const card = node('article', 'exam-flow-assignment-card');
    card.append(node('h2', '', item.title || translated('exam-assignment-default-title', words().assignment)));
    if (item.message) {
      const section = node('div', 'exam-flow-description');
      section.append(node('h3', '', words().description), node('p', '', item.message));
      card.append(section);
    }
    addDeadline(card, item);
    assignmentList.append(card);
  });
  const ends = assignments.map(assignmentDeadlineEnd).filter(Boolean);
  if (ends.length && ends.every((date) => date < new Date())) {
    const alert = node('p', 'exam-flow-expired', words().expired);
    assignmentList.prepend(alert);
  }
}

function renderTheory(context, exams) {
  theoryExams = exams;
  if (!exams.length) {
    assignmentList.append(node('p', 'exam-flow-empty', words().emptyTheory));
    return;
  }
  exams.forEach((exam, index) => {
    const card = node('article', 'exam-flow-assignment-card');
    card.append(node('p', 'exam-flow-number', `${translated('theory-result-item-label', 'Test {number}').replace('{number}', index + 1)}`));
    card.append(node('h2', '', exam.title || translated('download-exam-title', words().assignment)));
    const description = exam.description || exam.message;
    if (description) {
      const section = node('div', 'exam-flow-description');
      section.append(node('h3', '', words().description), node('p', '', description));
      card.append(section);
    }
    addDeadline(card, exam);
    if (exam.fileURL) {
      const file = node('div', 'exam-flow-file');
      const info = node('div', 'exam-flow-file-info');
      info.append(node('small', '', words().files), node('strong', '', exam.fileName || 'examen-teorie.pdf'));
      if (exam.fileType) info.append(node('span', '', exam.fileType === 'application/pdf' ? 'PDF' : exam.fileType));
      const button = node('button', 'exam-flow-download', words().download);
      button.type = 'button';
      button.dataset.examId = exam.id;
      button.setAttribute('aria-label', `${words().download}: ${exam.title || exam.fileName || ''}`);
      file.append(info, button);
      card.append(file);
    }
    assignmentList.append(card);
  });
}

async function loadAssignment() {
  const context = currentContext;
  if (!context) return;
  showStatus(words().loading, 'loading');
  assignmentList.replaceChildren();
  supplement.replaceChildren();
  theoryExams = [];
  try {
    const db = getTheoryFirestore(window.MHO_EXAM_FIREBASE_CONFIG);
    if (context.theory) {
      const exams = await findTheoryExams(db, context.course, context.session, context.group);
      renderTheory(context, exams);
    } else {
      const assignments = await loadPracticalAssignments(db, context.course, context.item.slug, context.session || context.group);
      renderPractical(context, assignments);
    }
    renderMaterials(context);
    renderContact(context);
    showStatus('', 'ready');
  } catch (error) {
    console.error('Failed to load examination assignment:', error);
    showStatus(words().loadError, 'error', true);
  }
}

assignmentList.addEventListener('click', async (event) => {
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
  byId('examFlowReview').href = contextUrl('exam-assignment.html', context);
  byId('examFlowReview').textContent = words().review;
  try {
    if (context.theory) {
      window.MHO_THEORY_PAGE = { course: context.course, courseLabel: context.courseLabel };
      byId('theoryFormMount').hidden = false;
      await import('./exam-theory-page.js?v=20261021-flow');
    } else {
      window.MHO_EXAM_PAGE = {
        course: context.course, courseLabel: context.courseLabel,
        instrument: context.item.instrument, instrumentSlug: context.item.slug,
        pageTitle: `Examen ${context.courseLabel} - ${context.item.instrument}`,
      };
      byId('examFormMount').hidden = false;
      await import('./exam-page.js?v=20261021-flow');
    }
  } catch (error) {
    console.error('Failed to load examination submission form:', error);
    showStatus(words().submitLoadError, 'error');
  }
}

function initialize() {
  const context = parseContext();
  currentContext = context;
  document.documentElement.lang = window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
  const title = view === 'submit' ? words().submit : words().assignment;
  document.title = `${title} - MHO Music Academy`;
  byId('examFlowTitle').textContent = title;
  byId('examFlowIntro').textContent = view === 'submit' ? words().submitIntro : words().assignmentIntro;
  byId('examFlowBack').textContent = `← ${words().back}`;
  byId('examFlowContext').setAttribute('aria-label', words().assignment);
  if (!context) {
    byId('examFlowContext').hidden = true;
    showStatus(words().invalid, 'error');
    return;
  }
  byId('examFlowBack').href = contextUrl('exam.html', context);
  renderContext(context);
  if (view === 'submit') loadSubmission(context);
  else {
    byId('examFlowAssignment').hidden = false;
    byId('examFlowNext').textContent = words().next;
    byId('examFlowNext').href = contextUrl('exam-submit.html', context);
    loadAssignment();
  }
}

initialize();
window.addEventListener('mho:language-change', () => window.location.reload());
