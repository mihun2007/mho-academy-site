const { createHash, randomUUID } = require('node:crypto');
const { getAuth } = require('firebase-admin/auth');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');
const { publicSiteOrigin } = require('./invitation-url');
const { FIRST_TIME_GROUP, normalizeRegistrationCourse, ownsRegistration } = require('./registration-identity');
const { splitTelegramText } = require('./student-telegram-text');

const DAY_MS = 86_400_000;
const GALLERY_LEGACY_BATCH_MS = 5 * 60_000;
const LEASE_MS = 75_000;
const DELIVERY_BUDGET_MS = 6 * 60_000;
const TIME_ZONE = 'Europe/Chisinau';
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, dateStyle: 'short' });
const offsets = new Intl.DateTimeFormat('en', { timeZone: TIME_ZONE, timeZoneName: 'shortOffset' });
const closedStates = new Set([
  'archived', 'cancelled', 'canceled', 'deleted', 'disabled', 'draft', 'hidden', 'inactive', 'pending', 'rejected', 'unpublished', 'withdrawn',
]);
const generalNames = new Set(['__all__', 'all', 'general', 'toate cursurile', 'toate', 'все курсы', 'общие']);
const groupNames = new Map(['A', 'B', 'G', 'V', 'Armonie', FIRST_TIME_GROUP].map(value => [value.toLowerCase(), value]));
const courseAliases = new Map([['vioristi', 'Coarde'], ['dirijori', 'Dirijor'], ['cursuri de dirijor', 'Dirijor']]);
const courseFields = ['course', 'courseType', 'selectedCourse', 'courseId', 'targetCourse'];
const levelFields = ['session', 'theorySession', 'courseLevel', 'currentCourseLevel', 'level', 'targetSession'];
const groupFields = ['group', 'studentGroup', 'targetGroup'];
const subjectFields = ['instrumentSlug', 'instrument', 'subject', 'targetInstrument'];
const galleryBatchId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const repertoireCollections = new Set(['repertoireSongs', 'repertoireEditions']);
const publicationsWithText = new Set([
  'examAssignments', 'theory_exams', 'courseMaterials', 'courseAnnouncements', 'announcements', 'seminars',
]);
const assignmentLabel = { ro: 'Sarcină de examen nouă', ru: 'Новое экзаменационное задание' };
const publicationLabels = {
  examAssignments: assignmentLabel,
  theory_exams: { ro: 'Examen de teorie nou', ru: 'Новый экзамен по теории' },
  courseMaterials: { ro: 'Material de curs nou', ru: 'Новый учебный материал' },
  courseAnnouncements: { ro: 'Anunț nou', ru: 'Новое объявление' },
  announcements: { ro: 'Anunț nou', ru: 'Новое объявление' },
  seminars: { ro: 'Seminar nou', ru: 'Новый семинар' },
  gallery: { ro: 'Fotografii noi în galerie', ru: 'Новые фотографии в галерее' },
  conductingVocalTeachers: { ro: 'Profesor de vocal în catalog', ru: 'Новый преподаватель по вокалу' },
  repertoireSongs: { ro: 'Cântare nouă în repertoriu', ru: 'Новое произведение в репертуаре' },
  repertoireEditions: { ro: 'Alegerea repertoriului este deschisă', ru: 'Выбор репертуара открыт' },
};
const instrumentAliases = new Map(Object.entries({
  domra: 'domre', 'домра': 'domre', 'флеита': 'flaut', 'кларнет': 'clarinet', 'гобои': 'oboi',
  'аккордеон': 'acordeon', balalaica: 'balalaici', 'балалаика': 'balalaici', contrabas: 'contrabas',
  'скрипка': 'vioara', 'альт': 'viola', 'виолончель': 'violoncel', 'контрабас': 'contrabas',
  horn: 'horn', corn: 'horn', 'валторна': 'horn', 'труба': 'trompeta', 'тромбон': 'trombon',
  'корнет': 'cornet', baritone: 'baritone', bariton: 'baritone', 'баритон': 'baritone', 'туба': 'tuba',
  soprano: 'soprano', soprana: 'soprano', soprane: 'soprano', alt: 'alt', alto: 'alt',
}));

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalized(value) {
  return text(value).normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/\s+/g, ' ');
}

function firstValue(record, fields) {
  for (const field of fields) {
    const value = record?.[field];
    if (value != null && value !== '') return value;
  }
  return '';
}

function shortText(value, limit) {
  return text(value).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, limit);
}

function isOpenRecord(record) {
  return record && record.active !== false && record.isActive !== false && record.published !== false &&
    record.isPublished !== false && record.visible !== false && record.hidden !== true && !record.deletedAt && !record.archivedAt && !closedStates.has(normalized(record.status));
}

function isStudentTelegramPublicationOpen(collection, row) {
  if (!Object.hasOwn(publicationLabels, collection) || !isOpenRecord(row)) return false;
  if (collection === 'conductingVocalTeachers') return row.active === true;
  if (collection === 'repertoireEditions') return row.selectionOpen === true;
  if (collection === 'gallery') return Boolean(text(firstValue(row, ['imageURL', 'url', 'imageUrl'])));
  return true;
}

function timestampMillis(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const date = value?.toMillis?.() ?? (value instanceof Date ? value.valueOf() : Date.parse(value));
  return Number.isFinite(date) ? date : null;
}

function endOfLocalDay(value, extensionDays = 0) {
  const raw = text(value);
  const calendarValue = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const instant = timestampMillis(value);
  const extension = Number(extensionDays);
  if (instant == null || !Number.isInteger(extension)) return null;
  if (calendarValue && new Date(instant).toISOString().slice(0, 10) !== raw) return null;
  const parts = Object.fromEntries(calendar.formatToParts(instant).map(({ type, value }) => [type, value]));
  const day = calendarValue ? raw : `${parts.year}-${parts.month}-${parts.day}`;
  const wall = new Date(`${day}T23:59:59.999Z`);
  wall.setUTCDate(wall.getUTCDate() + extension);
  if (!Number.isFinite(wall.valueOf())) return null;
  const offset = offsets.formatToParts(wall).find(({ type }) => type === 'timeZoneName')?.value;
  const match = offset?.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return null;
  const minutes = (match[1] === '+' ? 1 : -1) * (Number(match[2]) * 60 + Number(match[3] || 0));
  return wall.valueOf() - minutes * 60_000;
}

function courseFor(value) {
  return normalizeRegistrationCourse(value) || courseAliases.get(normalized(value)) || '';
}

function publicationCourse(record, fields = courseFields) {
  const values = fields.map(field => record[field]).filter(value => value != null && value !== '');
  const courses = new Set(values.map(value => courseFor(value) || (generalNames.has(normalized(value)) ? 'all' : '')));
  if (courses.has('') || courses.size > 1) return null;
  return courses.values().next().value || '';
}

function parsedLevel(value, course) {
  if (value != null && typeof value !== 'string' && !Number.isInteger(value)) return null;
  const raw = Number.isInteger(value) ? String(value) : normalized(value);
  if (!raw || generalNames.has(raw)) return { levels: [], group: '' };
  const plainGroup = groupNames.get(raw.replace(/^grupa\s+/, ''));
  if (plainGroup) return { levels: [], group: plainGroup };
  const match = raw.match(/^(?:(?:sesia|curs(?:ul)?)\s*)?([1-7])(?:\s*[-–—]\s*([2-6]))?(?:(?:\s*\(\s*|\s+-\s+)(?:grupa\s+)?(a|b|g|v|armonie)\)?)?$/);
  if (!match) return null;
  const first = Number(match[1]);
  const last = Number(match[2] || first);
  if ((first === 7 && course !== 'ORNI') || (match[2] && (first % 2 !== 1 || last !== first + 1))) return null;
  return { levels: first === last ? [first] : [first, last], group: groupNames.get(match[3]) || '' };
}

function instrumentSlug(course, value) {
  if (value != null && typeof value !== 'string') return null;
  const root = course.toLowerCase();
  const raw = normalized(value);
  if (!raw || generalNames.has(raw)) return '';
  const knownPrefix = raw.match(/^(orni|aerofone|coarde|dirijor)-/);
  if (knownPrefix && knownPrefix[1] !== root) return null;
  const suffix = knownPrefix ? raw.slice(root.length + 1) : raw;
  if (['theory', '__theory__', 'teorie', 'теория'].includes(suffix)) return `${root}-teorie`;
  if (suffix === 'kontrabas' || suffix === 'contrabas' || suffix === 'контрабас') {
    return `${root}-${course === 'ORNI' ? 'kontrabas' : 'contrabas'}`;
  }
  const name = instrumentAliases.get(suffix) || suffix;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) ? `${root}-${name}` : null;
}

function courseCriteria(course, rows) {
  let levels = [];
  let group = '';
  for (const value of rows) {
    const parsed = parsedLevel(value, course);
    if (!parsed || (group && parsed.group && group !== parsed.group)) return null;
    group ||= parsed.group;
    if (!parsed.levels.length) continue;
    levels = levels.length ? levels.filter(level => parsed.levels.includes(level)) : parsed.levels;
    if (!levels.length) return null;
  }
  return { levels, group };
}

function conductingPaperLevel(levels, title) {
  if (levels.length === 1) return levels;
  if (levels.length !== 2 || /\b[1-6]\s*(?:[-–—/,+&]|și|si|sau|и|или)\s*[1-6]\b/iu.test(title)) return [];
  const before = title.matchAll(/(?:^|[^\p{L}\p{N}])(?:curs(?:ul)?|sesia|курс|сессия)\s+([1-6])(?![\p{L}\p{N}])/giu);
  const after = title.matchAll(/(?:^|[^\p{L}\p{N}])([1-6])\s+(?:curs(?:ul)?|sesia|курс|сессия)(?!\p{L})/giu);
  const exact = new Set([...before, ...after].map(([, level]) => Number(level)));
  return exact.size === 1 && levels.includes([...exact][0]) ? [...exact] : [];
}

function enrollmentFor(record) {
  if (!isOpenRecord(record)) return null;
  const course = courseFor(firstValue(record, ['courseType', 'course', 'selectedCourse']));
  if (!course) return null;
  const savedGroup = firstValue(record, ['studentGroup', 'group']);
  const group = parsedLevel(savedGroup, course);
  const current = parsedLevel(firstValue(record, ['session', 'courseLevel', 'currentCourseLevel']), course);
  const levels = course === 'Dirijor' && group?.levels.length === 1 && current?.levels.length !== 1
    ? group.levels : (current?.levels.length ? current.levels : group?.levels || []);
  const impliedGroup = course === 'Dirijor' && levels.length === 1
    ? (levels[0] === 1 ? 'B' : levels[0] === 2 ? 'A' : 'Armonie') : '';
  const subject = instrumentSlug(course, firstValue(record, ['instrumentSlug', 'instrument', 'voice', 'selectedInstrument']));
  return { course, levels, group: group?.group || current?.group || impliedGroup, subject };
}

function repertoireEnrollmentLevels(record) {
  const fields = ['courseLevel', 'currentCourseLevel', 'session', 'group', 'studentGroup'];
  const candidates = fields.map(field => parsedLevel(record[field], 'Dirijor')?.levels || []);
  return candidates.find(levels => levels.length === 1) || candidates.find(levels => levels.length > 0) ||
    parsedLevel(record.previousCourseLevel || record.previousCourseLevelLabel, 'Dirijor')?.levels || [];
}

function eligibleEnrollment(row, audience) {
  const enrollment = enrollmentFor(row);
  if (!enrollment) return null;
  if (!audience.course) return enrollment;
  if (enrollment.course !== audience.course) return null;
  if (audience.repertoire) enrollment.levels = repertoireEnrollmentLevels(row);
  if (audience.levels.length && (!enrollment.levels.length || !enrollment.levels.every(level => audience.levels.includes(level)))) return null;
  if (audience.group && audience.group !== enrollment.group) return null;
  const root = audience.course.toLowerCase();
  const shared = [`${root}-teorie`, `${root}-solfegiu`, 'dirijor-chp'].includes(audience.subject);
  return !audience.subject || shared || enrollment.subject === audience.subject ? enrollment : null;
}

function publicationAudience(collection, data) {
  const fields = (collection === 'seminars' && courseFor(data.type)) ? [...courseFields, 'type'] : courseFields;
  const explicitCourse = publicationCourse(data, fields);
  if (explicitCourse == null) return null;
  const course = explicitCourse === 'all' ? '' : explicitCourse;
  const level = firstValue(data, levelFields);
  const group = firstValue(data, groupFields);
  const rawSubject = firstValue(data, subjectFields);
  if (['courses', 'courseIds', 'sessions', 'groups', 'studentIds', 'targetStudents'].some(field =>
    data[field] != null && (!Array.isArray(data[field]) || data[field].length > 0))) return null;
  if (['targetUid', 'recipientUid', 'targetEmail', 'studentEmail', 'recipientEmail'].some(field => data[field])) return null;
  const isAcademic = ['examAssignments', 'theory_exams', 'courseMaterials'].includes(collection);
  if (collection === 'conductingVocalTeachers' || repertoireCollections.has(collection)) {
    if (explicitCourse !== 'Dirijor' && (explicitCourse || collection !== 'conductingVocalTeachers')) return null;
    const scope = courseCriteria('Dirijor', [level, group]);
    if (!scope || (collection === 'repertoireSongs' && !scope.levels.length)) return null;
    return { kind: 'course', course: 'Dirijor', subject: '', repertoire: repertoireCollections.has(collection), ...scope };
  }
  if (!course) {
    const noStoredScope = !explicitCourse && data.audience == null && data.scope == null && data.isGeneral == null;
    // The public feed treats the original announcements without a course as general.
    const isGeneralNews = collection === 'announcements' && noStoredScope;
    const explicitGeneral = explicitCourse === 'all' || (collection !== 'gallery' &&
      !explicitCourse && (data.isGeneral === true || generalNames.has(normalized(data.audience || data.scope))));
    return !isAcademic && (isGeneralNews || explicitGeneral) && !level && !group && !rawSubject ? { kind: 'all' } : null;
  }
  if (collection === 'gallery' && courseFor(data.course) !== course) return null;
  const scope = courseCriteria(course, [level, group]);
  if (!scope) return null;
  let materialFolder = '';
  let subject = instrumentSlug(course, rawSubject);
  if (collection === 'courseMaterials' && rawSubject === '__general__') {
    const category = normalized(data.category);
    const special = { teorie: ['__theory__', 'teorie'], solfegiu: ['__solfegiu__', 'solfegiu'] };
    if (!Object.hasOwn(special, category)) return null;
    materialFolder = special[category][0];
    subject = instrumentSlug(course, special[category][1]);
  }
  if (subject === null) return null;
  if (collection === 'theory_exams') {
    // Match the website's exact or title-inferred level for older paired papers.
    if (course === 'Dirijor') {
      scope.levels = conductingPaperLevel(scope.levels, text(data.title));
      if (!scope.levels.length) return null;
    }
    subject ||= `${course.toLowerCase()}-teorie`;
  }
  if (['examAssignments', 'courseMaterials'].includes(collection) && !subject) return null;
  if (collection === 'examAssignments' && !scope.levels.length && !scope.group) return null;
  return { kind: 'course', course, subject, materialFolder, ...scope };
}

function exactSession(course, levels, theory) {
  if (!levels.length) return '';
  if (course !== 'Dirijor') {
    if (levels[0] === 7) return 'Sesia 7';
    const first = Math.floor((levels[0] - 1) / 2) * 2 + 1;
    return `Sesia ${first}-${first + 1}`;
  }
  if (levels.length !== 1) return '';
  const [level] = levels;
  return `Sesia ${level}` + (theory ? '' : level === 1 ? ' (grupa B)' : level === 2 ? ' (grupa A)' : ' (armonie)');
}

function publicationUrl(collection, audience, enrollment, data) {
  const course = audience.course;
  const subject = audience.subject;
  const levels = audience.levels?.length === 1 ? audience.levels : enrollment.levels;
  if (collection === 'examAssignments' || collection === 'theory_exams') {
    const theory = collection === 'theory_exams' || Boolean(subject?.endsWith('-teorie'));
    const url = new URL('/exam.html', publicSiteOrigin());
    url.searchParams.set('course', course);
    url.searchParams.set('instrument', theory ? '__theory__' : subject);
    const session = (course === 'Dirijor' || course === 'ORNI' || theory) ? exactSession(course, levels, theory) : '';
    if (session) url.searchParams.set('session', session);
    if (course !== 'Dirijor' && (theory || course !== 'ORNI') && enrollment.group && enrollment.group !== FIRST_TIME_GROUP) {
      url.searchParams.set('group', enrollment.group);
    }
    return url.href;
  }
  if (collection === 'courseMaterials') {
    const url = new URL('/materiale.html', publicSiteOrigin());
    url.searchParams.set('course', course);
    url.searchParams.set('instrument', audience.materialFolder || subject);
    const session = exactSession(course, levels, true);
    if (session) url.searchParams.set('session', session);
    return url.href;
  }
  if (collection === 'gallery') {
    const url = new URL('/galerie.html', publicSiteOrigin());
    if (course) url.searchParams.set('course', course);
    else url.searchParams.set('category', 'other');
    const album = galleryAlbum(data);
    if (album) url.searchParams.set('album', album);
    return url.href;
  }
  if (collection === 'conductingVocalTeachers') return new URL('/profesori-vocal-dirijor.html', publicSiteOrigin()).href;
  if (repertoireCollections.has(collection)) {
    const url = new URL('/repertoriu-dirijor.html', publicSiteOrigin());
    const session = exactSession('Dirijor', levels, true);
    if (session) url.searchParams.set('session', session);
    return url.href;
  }
  return new URL(collection === 'seminars' ? '/noutati.html#seminarsGroup' : '/noutati.html#announcementsGroup', publicSiteOrigin()).href;
}

function galleryYear(data) {
  return String(data.year ?? '').trim().match(/(?:19|20)\d{2}/g)?.join('–') || '';
}

function galleryAlbum(data) {
  const key = text(data.albumKey);
  if (key && key.length <= 250) return key;
  const course = text(data.course);
  const year = galleryYear(data);
  return course && year ? `${course}_${year}` : '';
}

function publicationTitle(collection, data) {
  if (collection === 'gallery') return shortText(firstValue(data, ['albumTitle', 'albumName', 'eventName', 'title']), 160) || galleryYear(data);
  if (collection === 'repertoireEditions') return shortText(data.label, 120);
  if (collection === 'conductingVocalTeachers') return shortText(data.name, 120);
  return shortText(firstValue(data, ['title', 'name', 'description', 'message', 'fileName']), 190);
}

function publicationTextField(data, fields) {
  for (const field of fields) {
    if (typeof data[field] !== 'string') continue;
    const value = data[field].replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
    if (value) return value;
  }
  return '';
}

function publicationContent(collection, data) {
  if (!publicationsWithText.has(collection)) return { title: publicationTitle(collection, data), body: '' };
  const title = publicationTextField(data, ['title', 'name', 'fileName']);
  const body = publicationTextField(data, ['message', 'description', 'content', 'instructions']);
  return { title, body: body === title ? '' : body };
}

function publicationEventKey(collection, event, data, createdAt) {
  if (collection === 'gallery') {
    const album = galleryAlbum(data);
    const uploadId = text(data.galleryUploadId).toLowerCase();
    if (album) {
      const batch = galleryBatchId.test(uploadId) ? uploadId : Math.floor(createdAt / GALLERY_LEGACY_BATCH_MS);
      return `gallery:batch:${hash([text(data.course), album, batch])}`;
    }
  }
  return `${collection}:${event.id}`;
}

function hash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function subscriptionAt(snapshot) {
  const sub = snapshot.data();
  return sub?.active === true && sub.uid === snapshot.id && /^[1-9]\d{0,19}$/.test(sub.chatId || '') &&
    typeof sub.chatId === 'string' && typeof sub.version === 'string' && sub.version.length > 0 &&
    ['ro', 'ru'].includes(sub.language) && timestampMillis(sub.linkedAt) != null ? sub : null;
}

function validUid(uid) {
  return typeof uid === 'string' && uid.length > 0 && uid.length <= 128 && !uid.includes('/') && uid !== '.' && uid !== '..';
}

function examResultScope(row) {
  const course = publicationCourse(row);
  const subjects = subjectFields.map(field => row[field]).filter(value => value != null && value !== '');
  if (!course || course === 'all' || !subjects.length) return null;
  const normalizedSubjects = new Set(subjects.map(value => instrumentSlug(course, value)));
  if (normalizedSubjects.size !== 1) return null;
  const [subject] = normalizedSubjects;
  return subject ? { kind: 'student', uid: row.userId, course, subject, levels: [], group: '' } : null;
}

function examGrade(row) {
  const grade = typeof row.grade === 'number' && Number.isFinite(row.grade) ? String(row.grade) : normalized(row.grade);
  if (/^[+-]?\d+(?:[.,]\d+)?$/.test(grade)) {
    const number = Number(grade.replace(',', '.'));
    if (Number.isFinite(number)) return number.toString();
  }
  return grade;
}

function examReviewed(row) {
  return row.reviewed === true || normalized(row.status) === 'reviewed';
}

function sameExamScope(left, right) {
  return left && right && left.uid === right.uid && left.course === right.course && left.subject === right.subject;
}

async function authRecord(loader) {
  try {
    const user = await loader();
    return user.disabled === true ? null : user;
  } catch (error) {
    if (error?.code === 'auth/user-not-found' || error?.code === 'auth/invalid-email') return null;
    throw new Error('Student Telegram account verification failed.');
  }
}

function createStudentTelegramDeliveryHandlers(db, sendTelegramMessage, { clock = Date.now, auth = getAuth() } = {}) {
  const subscriptions = db.collection('studentTelegramSubscriptions');
  const registrations = db.collection('registrations');
  const deliveries = db.collection('studentTelegramDeliveries');

  async function manualAudience(raw) {
    if (raw?.kind === 'all') return { kind: 'all' };
    if (raw?.kind === 'student') {
      const email = text(raw.email).toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpsError('invalid-argument', 'Introdu o adresă de e-mail validă.');
      }
      const course = raw.course == null || raw.course === '' ? '' : courseFor(raw.course);
      if (!course && raw.course != null && raw.course !== '') throw new HttpsError('invalid-argument', 'Alege un curs valid.');
      const user = await authRecord(() => auth.getUserByEmail(email));
      return { kind: 'student', uid: user?.uid || '', course, subject: '', levels: [], group: '' };
    }
    if (raw?.kind === 'course') {
      const course = courseFor(raw.course);
      const scope = course && courseCriteria(course, [raw.session, raw.group]);
      const subject = course && instrumentSlug(course, raw.instrument);
      if (scope && subject !== null) return { kind: 'course', course, subject, ...scope };
    }
    throw new HttpsError('invalid-argument', 'Alege un public valid pentru mesaj.');
  }

  async function recipientEnrollment(subscription, audience, read) {
    if (audience.kind === 'student' && subscription.uid !== audience.uid) return null;
    const linked = await read(registrations.where('userId', '==', subscription.uid));
    const linkedRows = linked.docs.map(doc => doc.data());
    for (const row of linkedRows) {
      const enrollment = eligibleEnrollment(row, audience);
      if (enrollment) return enrollment;
    }
    const linkedCourses = new Set(linkedRows.map(row => courseFor(firstValue(row, ['courseType', 'course', 'selectedCourse']))));
    if (audience.course && linkedCourses.has(audience.course)) return null;
    // Check the current verified account before using an old registration without a UID.
    if (!/^[a-f\d]{64}$/.test(subscription.emailHash || '')) return null;
    const user = await authRecord(() => auth.getUser(subscription.uid));
    const email = text(user?.email).toLowerCase();
    if (!user?.emailVerified || !email || createHash('sha256').update(email).digest('hex') !== subscription.emailHash) return null;
    const legacy = await read(registrations.where('email', '==', email));
    const identity = { uid: subscription.uid, token: { email, email_verified: true } };
    for (const doc of legacy.docs) {
      const row = doc.data();
      if (linkedCourses.has(courseFor(firstValue(row, ['courseType', 'course', 'selectedCourse']))) ||
          !ownsRegistration(row, identity)) continue;
      const enrollment = eligibleEnrollment(row, audience);
      if (enrollment) return enrollment;
    }
    return null;
  }

  async function candidateIds(audience, linkedBefore = Infinity) {
    if (audience.kind === 'student') return validUid(audience.uid) ? [audience.uid] : [];
    const snapshot = await subscriptions.where('active', '==', true).get();
    return snapshot.docs.filter(doc => {
      const subscription = subscriptionAt(doc);
      return subscription && timestampMillis(subscription.linkedAt) <= linkedBefore;
    }).map(doc => doc.id).sort();
  }

  async function resolveAudience(raw) {
    const audience = await manualAudience(raw);
    const ids = await candidateIds(audience);
    const eligible = [];
    for (let index = 0; index < ids.length; index += 12) {
      const batch = await Promise.all(ids.slice(index, index + 12).map(async uid => {
        const subscription = subscriptionAt(await subscriptions.doc(uid).get());
        return subscription && await recipientEnrollment(subscription, audience, query => query.get()) ? uid : null;
      }));
      eligible.push(...batch.filter(Boolean));
    }
    return eligible;
  }

  async function attemptDelivery({ eventId, audience, expiresAt, linkedBefore, stopAt, render }, uid) {
    const ref = deliveries.doc(hash([eventId, uid]));
    const subscriber = subscriptions.doc(uid);
    const attempt = randomUUID();
    const claim = await db.runTransaction(async transaction => {
      const [receiptSnapshot, subscriptionSnapshot] = await transaction.getAll(ref, subscriber);
      const receipt = receiptSnapshot.data();
      if (receipt?.status === 'sent') return 'sent';
      if (receipt?.status === 'skipped' || expiresAt <= clock()) return 'skipped';
      if (receipt?.leaseUntil?.toMillis() > clock()) return 'retry';
      if (receipt?.retryAt?.toMillis() > clock()) return receipt.rateLimited ? 'rate-limited' : 'retry';
      const subscription = subscriptionAt(subscriptionSnapshot);
      if (!subscription || timestampMillis(subscription.linkedAt) > linkedBefore) return 'skipped';
      const enrollment = await recipientEnrollment(subscription, audience, query => transaction.get(query));
      if (!enrollment) return 'skipped';
      const nextPart = receipt?.nextPart ?? 0;
      transaction.set(ref, {
        status: 'sending', attempt, nextPart,
        leaseUntil: Timestamp.fromMillis(clock() + LEASE_MS),
        expiresAt: Timestamp.fromMillis(expiresAt + DAY_MS),
      });
      return { subscription, enrollment, nextPart };
    });
    if (typeof claim === 'string') return claim;

    const message = render(claim.subscription, claim.enrollment);
    const parts = splitTelegramText(message.text).filter(part => part.trim());
    let nextPart = claim.nextPart;
    let result = { status: 'skip' };
    while (nextPart < parts.length) {
      const latest = subscriptionAt(await subscriber.get());
      if (latest?.version !== claim.subscription.version || latest.chatId !== claim.subscription.chatId ||
          timestampMillis(latest.linkedAt) > linkedBefore || expiresAt <= clock()) {
        result = { status: 'skip' };
        break;
      }
      if (clock() >= stopAt) {
        result = { status: 'retry' };
        break;
      }
      try {
        result = await sendTelegramMessage({
          ...message, chatId: latest.chatId, text: parts[nextPart],
          ...(nextPart > 0 && { url: undefined, silent: true }),
        });
      } catch {
        result = { status: 'retry' };
      }
      if (result?.status !== 'sent') break;
      nextPart += 1;
      if (nextPart === parts.length) break;

      // A Telegram retry for a later part must not repeat the text already sent.
      const saved = await db.runTransaction(async transaction => {
        if ((await transaction.get(ref)).get('attempt') !== attempt) return false;
        transaction.update(ref, { nextPart, leaseUntil: Timestamp.fromMillis(clock() + LEASE_MS) });
        return true;
      });
      if (!saved) return 'retry';
    }
    const retryAfterSeconds = Number(result?.retryAfterSeconds);
    const rateLimited = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0;
    const retryDelay = rateLimited ? Math.ceil(retryAfterSeconds * 1000) : 5000;
    const status = result?.status === 'sent' ? 'sent' : result?.status === 'skip' ? 'skipped' : 'retry';
    await db.runTransaction(async transaction => {
      const current = await transaction.get(ref);
      if (current.get('attempt') !== attempt) return;
      transaction.set(ref, {
        status,
        expiresAt: Timestamp.fromMillis(expiresAt + DAY_MS),
        updatedAt: FieldValue.serverTimestamp(),
        ...(status === 'retry' && { nextPart, rateLimited, retryAt: Timestamp.fromMillis(Math.min(expiresAt, clock() + retryDelay)) }),
      });
    });
    return status === 'retry' && rateLimited ? 'rate-limited' : status;
  }

  async function deliver({ eventId, uids, expiresAt, linkedBefore = Infinity, audience, render }) {
    const counts = { sent: 0, skipped: 0, retry: 0 };
    // Stop launching sends when Telegram asks for a pause or the worker nears its timeout.
    const stopAt = clock() + DELIVERY_BUDGET_MS;
    for (let index = 0; index < uids.length; index += 4) {
      if (clock() >= stopAt) {
        counts.retry += uids.length - index;
        break;
      }
      const results = await Promise.allSettled(uids.slice(index, index + 4).map(uid =>
        attemptDelivery({ eventId, expiresAt, linkedBefore, stopAt, audience, render }, uid)));
      const statuses = results.map(result => result.status === 'fulfilled' ? result.value : 'retry');
      for (const status of statuses) counts[status === 'rate-limited' ? 'retry' : status] += 1;
      if (statuses.includes('rate-limited')) {
        counts.retry += uids.length - index - results.length;
        break;
      }
    }
    return counts;
  }

  async function dispatch(message) {
    const eventId = text(message?.eventId);
    const body = text(message?.text);
    if (!eventId || eventId.length > 250 || !body || body.length > 3500 || !Array.isArray(message.uids) ||
      message.uids.some(uid => !validUid(uid))) {
      throw new HttpsError('invalid-argument', 'Mesajul sau destinatarii sunt invalizi.');
    }
    let url;
    const rawUrl = text(message.url);
    if (rawUrl) {
      try { url = new URL(rawUrl, publicSiteOrigin()); } catch { /* handled below */ }
      if (!url || url.origin !== publicSiteOrigin() || url.username || url.password || url.href.length > 800) {
        throw new HttpsError('invalid-argument', 'Folosește o adresă de pe site-ul Academiei.');
      }
    }
    const expiresAt = timestampMillis(message.expiresAt) ?? clock() + DAY_MS;
    const audience = message.audience ? await manualAudience(message.audience) : { kind: 'all' };
    return deliver({
      eventId: 'manual:' + eventId, uids: [...new Set(message.uids)], expiresAt, audience,
      linkedBefore: timestampMillis(message.publishedAt) ?? Infinity,
      render: () => ({ text: body, url: url?.href, linkLabel: shortText(message.linkLabel, 60) || 'Deschide' }),
    });
  }

  function skippedPublication(reason) {
    return { reason, sent: 0, skipped: 0, retry: 0 };
  }

  async function currentPublication(snapshot) {
    const current = await snapshot.ref.get();
    return current.exists && (!snapshot.createTime || current.createTime.isEqual(snapshot.createTime)) ? current.data() : null;
  }

  async function deliverPublication(options) {
    const uids = await candidateIds(options.audience, options.linkedBefore);
    if (!uids.length) return skippedPublication('no-candidates');
    const counts = await deliver({ ...options, uids });
    if (counts.retry) throw new Error('Student Telegram publication has retryable deliveries.');
    return { reason: counts.sent ? 'delivered' : 'no-eligible-recipient', ...counts };
  }

  async function published(collection, event) {
    if (!Object.hasOwn(publicationLabels, collection) || !event.data || !text(event.id)) return skippedPublication('invalid-event');
    const createdAt = timestampMillis(event.time) ?? timestampMillis(event.data.createTime);
    if (createdAt == null || createdAt + DAY_MS <= clock()) return skippedPublication('expired');
    const data = event.data.data();
    if (!isStudentTelegramPublicationOpen(collection, data) ||
        !isStudentTelegramPublicationOpen(collection, await currentPublication(event.data))) return skippedPublication('closed');
    const audience = publicationAudience(collection, data);
    if (!audience) return skippedPublication('invalid-audience');
    if (collection === 'repertoireEditions') {
      const settings = await db.doc('repertoireSettings/Dirijor').get();
      if (settings.get('currentEditionId') !== event.data.id) return skippedPublication('closed');
    }
    if (['theory_exams', 'courseMaterials'].includes(collection) && !text(data.fileURL)) return skippedPublication('invalid-content');
    const { title, body } = publicationContent(collection, data);
    if (!title && !body && collection !== 'gallery') return skippedPublication('invalid-content');
    const deadline = data.deadline ? endOfLocalDay(data.deadline, data.extensionDays || 0) : null;
    if (data.deadline && deadline == null) return skippedPublication('invalid-content');
    const seminarEnd = collection === 'seminars' && data.endDate ? endOfLocalDay(data.endDate) : null;
    const expiresAt = Math.min(createdAt + DAY_MS, deadline ?? Infinity, seminarEnd ?? Infinity);
    if (expiresAt <= clock()) return skippedPublication('expired');
    return deliverPublication({
      eventId: publicationEventKey(collection, event, data, createdAt), audience, expiresAt, linkedBefore: createdAt,
      render(subscription, enrollment) {
        const language = subscription.language;
        const label = publicationLabels[collection][language];
        const deadlineCopy = deadline == null ? '' : `${language === 'ru' ? 'Срок' : 'Termen'}: ${new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: TIME_ZONE }).format(deadline)}`;
        const header = [label, title, deadlineCopy].filter(Boolean).join('\n');
        return {
          text: body ? `${header}\n\n${body}` : header,
          url: publicationUrl(collection, audience, enrollment, data),
          linkLabel: language === 'ru' ? 'Открыть' : 'Deschide',
        };
      },
    });
  }

  async function result(event) {
    const before = event.data?.before?.data();
    const after = event.data?.after?.data();
    if (!before || !after || !text(event.id)) return skippedPublication('invalid-event');
    if (!validUid(after.userId) || after.userId !== before.userId) return skippedPublication('invalid-audience');
    const grade = examGrade(after);
    const reviewed = examReviewed(after);
    if ((!grade || grade === examGrade(before)) && (!reviewed || examReviewed(before))) {
      return skippedPublication('unchanged');
    }
    const audience = examResultScope(after);
    if (!sameExamScope(audience, examResultScope(before))) return skippedPublication('invalid-audience');
    const changedAt = timestampMillis(event.time) ?? timestampMillis(event.data.after.updateTime);
    if (changedAt == null || changedAt + DAY_MS <= clock()) return skippedPublication('expired');
    const current = await currentPublication(event.data.after);
    if (!isOpenRecord(current) || !sameExamScope(audience, examResultScope(current)) ||
        grade !== examGrade(current) || (reviewed && !examReviewed(current))) return skippedPublication('closed');
    return deliverPublication({
      eventId: `exams:result:${event.id}`, audience, expiresAt: changedAt + DAY_MS, linkedBefore: changedAt,
      render(subscription) {
        const russian = subscription.language === 'ru';
        return {
          text: russian ? 'Ваш экзамен проверен. Результат доступен в профиле.' : 'Examenul tău a fost verificat. Rezultatul este disponibil în profil.',
          url: new URL('/login.html?redirect=profile.html%23studentExamStatusList', publicSiteOrigin()).href,
          linkLabel: russian ? 'Открыть профиль' : 'Deschide profilul',
        };
      },
    });
  }

  return { published, result, dispatch, resolveAudience };
}

module.exports = { createStudentTelegramDeliveryHandlers, isStudentTelegramPublicationOpen };
