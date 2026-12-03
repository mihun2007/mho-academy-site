import { COURSE_NAMES, courseFrom, normalizeQuestion } from './ghid-mho-core.mjs';
import { dirijorCourseSession, dirijorTheoryAssignmentSessions } from './exam-assignment-context.js?v=20261116-dirijor-tasks';

const chisinau = 'Europe/Chisinau';
const inactiveStates = new Set(['cancelled', 'canceled', 'rejected', 'withdrawn', 'inactive', 'deleted', 'archived']);
const allowedCourses = Object.keys(COURSE_NAMES);
const firestoreModule = () => import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
const translations = {
  ro: {
    group: 'grupa', open: 'Înscrierile pentru {course} sunt deschise până la {date}, ora Chișinăului.',
    scheduled: 'Înscrierile pentru {course} se deschid la {date}, ora Chișinăului.',
    expired: 'Perioada de înscriere pentru {course} s-a încheiat.',
    closed: 'Înscrierile pentru {course} sunt momentan închise.',
    unconfigured: 'Cursul {course} nu are un termen de înscriere afișat. Deschide formularul ca să vezi dacă poți continua.',
    enrolled: 'În contul tău apar aceste înscrieri',
    noEnrollment: 'Nu am găsit o înscriere activă pentru selecția aceasta în contul tău.',
    checked: 'verificată', sent: 'în verificare',
    examFound: 'Ultima lucrare găsită în cont pentru {course} este {state}.',
    noExam: 'Nu am găsit o lucrare asociată cu acest cont pentru selecția ta.',
    tasks: 'Sarcini publicate care corespund înscrierii tale',
    due: 'Termen {date}',
    noTasks: 'Nu am găsit o sarcină care să corespundă exact înscrierii selectate. Deschide Dashboardul pentru lista completă și actualizată.',
  },
  ru: {
    group: 'группа', open: 'Запись на «{course}» открыта до {date} по времени Кишинёва.',
    scheduled: 'Запись на «{course}» откроется {date} по времени Кишинёва.',
    expired: 'Период регистрации на «{course}» завершён.',
    closed: 'Запись на «{course}» сейчас закрыта.',
    unconfigured: 'Для курса «{course}» срок записи не указан. Откройте форму и проверьте, можно ли продолжить.',
    enrolled: 'В вашем аккаунте есть такие записи на курсы',
    noEnrollment: 'В вашем аккаунте не найдена активная запись для выбранного курса.',
    checked: 'проверена', sent: 'на проверке',
    examFound: 'Последняя работа в этом аккаунте по курсу «{course}» сейчас {state}.',
    noExam: 'Для выбранного курса в этом аккаунте не найдена отправленная работа.',
    tasks: 'Опубликованные задания для вашей группы или курса',
    due: 'Срок {date}',
    noTasks: 'Не удалось найти задание, точно соответствующее вашей записи. Откройте панель, чтобы увидеть полный актуальный список.',
  },
};

const translated = (value, fields) => value.replace(/\{(\w+)\}/g, (_, key) => fields[key] ?? '');
const lesson = (value, language) => String(value || '').replace(/^Sesia\s+/i, language === 'ru' ? 'Курс ' : 'Curs ');
const asMilliseconds = (value) => value?.toMillis?.() ?? (typeof value === 'number' ? value : Date.parse(value) || 0);
const normalizeCourse = (row) => courseFrom(row.courseType || row.course || row.selectedCourse);
const active = (row) => row.active !== false && row.isActive !== false && !inactiveStates.has(normalizeQuestion(row.status));

function registrationShape(row) {
  const course = normalizeCourse(row);
  const group = row.studentGroup || row.group || '';
  const session = row.session || row.courseLevel || row.currentCourseLevel ||
    (course === 'Dirijor' || /^Sesia\b/i.test(group) ? group : '');
  return {
    course, session, group: group === session ? '' : group,
    instrument: row.instrumentSlug || '', instrumentName: row.instrument || row.voice || row.selectedInstrument || '',
  };
}

function assignmentMatches(assignment, enrollment) {
  const { course, session, group, instrument } = enrollment;
  if (courseFrom(assignment.course) !== course || !active(assignment) ||
      assignment.visible === false || assignment.published === false ||
      ['draft', 'hidden', 'unpublished'].includes(normalizeQuestion(assignment.status))) return false;

  const subject = assignment.instrumentSlug;
  if (course === 'Dirijor') {
    const level = dirijorCourseSession(session);
    if (!level) return false;
    if (subject === 'dirijor-teorie') return dirijorTheoryAssignmentSessions(assignment).includes(level);
    return subject === 'dirijor-chp' && dirijorCourseSession(assignment.session || assignment.group) === level;
  }
  if (!instrument || subject !== instrument) return false;
  if (course === 'ORNI') {
    return Boolean(session) && normalizeQuestion(assignment.session || assignment.group) === normalizeQuestion(session) &&
      (!assignment.group || normalizeQuestion(assignment.group) === normalizeQuestion(group));
  }
  return Boolean(group) && normalizeQuestion(assignment.group || assignment.session) === normalizeQuestion(group);
}

function effectiveDeadline(assignment) {
  const date = String(assignment.deadline || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const day = new Date(date + 'T12:00:00Z');
  if (!Number.isFinite(day.valueOf()) || day.toISOString().slice(0, 10) !== date) return null;
  const extraDays = Number(assignment.extensionDays || 0);
  if (!Number.isInteger(extraDays)) return null;
  day.setUTCDate(day.getUTCDate() + extraDays);
  return Number.isFinite(day.valueOf()) ? day : null;
}

const ok = (...paragraphs) => ({ state: 'ok', paragraphs });

async function registrationPeriod(sdk, db, course, language) {
  const formatLocale = language === 'ru' ? 'ru-RU' : 'ro-RO';
  if (!window.MHORegistrationPeriod) await import('./registration-period.js?v=20261023');
  const snapshot = await sdk.getDocFromServer(sdk.doc(db, 'registrationSettings', course));
  const now = new Date();
  let setting = snapshot.exists() ? snapshot.data() : null;
  if (!setting && course === 'Dirijor') {
    const year = now.getUTCFullYear();
    setting = {
      startAt: new Date(Date.UTC(year, 8, 30, 21)),
      endAt: new Date(Date.UTC(year, 10, 30, 22) - 1),
    };
  }
  const period = window.MHORegistrationPeriod;
  const status = period.status(setting, now);
  const label = translations[language][status.key];
  if (!label) return { state: 'unavailable' };
  const date = status.key === 'scheduled' ? status.start : status.end;
  return ok(translated(label, {
    course: COURSE_NAMES[course][language], date: date ? period.format(date, formatLocale, chisinau) : '',
  }));
}

async function privateInfo(sdk, shared, info, course, language) {
  const { db, auth } = shared;
  await auth.authStateReady?.();
  const user = auth.currentUser;
  if (!user) return { state: 'guest' };
  const text = translations[language];
  const localCourseName = (key) => COURSE_NAMES[key]?.[language] || key;
  const readOwned = (collection) => sdk.getDocsFromServer(sdk.query(sdk.collection(db, collection), sdk.where('userId', '==', user.uid)));

  if (info === 'exam-status') {
    const snapshot = await readOwned('exams');
    if (auth.currentUser?.uid !== user.uid) return { state: 'guest' };
    const matches = snapshot.docs.map(item => item.data())
      .filter(row => row.userId === user.uid && normalizeCourse(row) && (!course || normalizeCourse(row) === course))
      .sort((left, right) => asMilliseconds(right.timestamp || right.createdAt) - asMilliseconds(left.timestamp || left.createdAt));
    const latest = matches[0];
    if (!latest) return ok(text.noExam);
    return ok(translated(text.examFound, {
      course: localCourseName(normalizeCourse(latest)),
      state: latest.reviewed === true || latest.status === 'reviewed' ? text.checked : text.sent,
    }));
  }

  const snapshot = await readOwned('registrations');
  if (auth.currentUser?.uid !== user.uid) return { state: 'guest' };
  const records = snapshot.docs.map(item => item.data())
    .filter(row => row.userId === user.uid && active(row)).map(registrationShape)
    .filter(row => row.course && (!course || row.course === course));
  if (!records.length) return ok(text.noEnrollment);

  if (info === 'enrollments') {
    const lines = records.map(row => [localCourseName(row.course), row.instrumentName,
      lesson(row.session, language), row.group && (text.group + ' ' + row.group)].filter(Boolean).join(' · '));
    return ok(text.enrolled, ...[...new Set(lines)].slice(0, 5));
  }

  const courses = [...new Set(records.map(row => row.course))];
  if (courses.length > 1) return { state: 'choose-course', courses };
  const published = await sdk.getDocsFromServer(sdk.query(sdk.collection(db, 'examAssignments'), sdk.where('course', '==', courses[0])));
  if (auth.currentUser?.uid !== user.uid) return { state: 'guest' };
  const dueFormat = new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : 'ro-RO', { timeZone: 'UTC', dateStyle: 'medium' });
  const assignments = published.docs.map(item => item.data())
    .filter(item => typeof item.title === 'string' && item.title.trim() && records.some(row => assignmentMatches(item, row)))
    .map(item => ({ title: item.title.trim().slice(0, 160), deadline: effectiveDeadline(item) }))
    .sort((left, right) => (left.deadline?.getTime() || Infinity) - (right.deadline?.getTime() || Infinity));
  const lines = assignments.slice(0, 3).map(item => [item.title,
    item.deadline && translated(text.due, { date: dueFormat.format(item.deadline) })].filter(Boolean).join(' · '));
  return lines.length ? ok(text.tasks, ...lines) : ok(text.noTasks);
}

export function createGuideDataSource(sharedReady, {
  loadFirestore = firestoreModule,
  timeoutMs = 6500,
} = {}) {
  return async ({ info, course, language }) => {
    if (info === 'registration-period' && !allowedCourses.includes(course)) return { state: 'choose-course' };
    const supported = ['registration-period', 'exam-status', 'tasks', 'enrollments'];
    if (!supported.includes(info)) return { state: 'unavailable' };
    let timer;
    const work = async () => {
      const [shared, sdk] = await Promise.all([sharedReady, loadFirestore()]);
      if (!shared?.db) return { state: 'unavailable' };
      if (info === 'registration-period') return registrationPeriod(sdk, shared.db, course, language);
      if (!shared.auth) return { state: 'unavailable' };
      return privateInfo(sdk, shared, info, course, language);
    };
    try {
      return await Promise.race([
        work(),
        new Promise(resolve => { timer = setTimeout(() => resolve({ state: 'unavailable' }), timeoutMs); }),
      ]);
    } catch {
      return { state: 'unavailable' };
    } finally {
      clearTimeout(timer);
    }
  };
}

export async function loadEditedGuideAnswers(sharedReady, loadFirestore = firestoreModule) {
  const [shared, sdk] = await Promise.all([sharedReady, loadFirestore()]);
  const snapshot = await sdk.getDocsFromServer(sdk.collection(shared.db, 'guideAnswers'));
  const answers = new Map();
  for (const item of snapshot.docs) {
    const { roText, ruText } = item.data();
    if (![roText, ruText].every(value => typeof value === 'string' && value.trim() && value.length <= 2500)) continue;
    const paragraphs = (value) => value.trim().replace(/\r\n?/g, '\n')
      .split(/\n(?:[ \t]*\n)+/).map(paragraph => paragraph.trim()).filter(Boolean);
    answers.set(item.id, { ro: paragraphs(roText), ru: paragraphs(ruText) });
  }
  return answers;
}
