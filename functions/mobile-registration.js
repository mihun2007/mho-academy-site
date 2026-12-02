const { createHash, randomBytes } = require('node:crypto');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { FIRST_TIME_GROUP, normalizeRegistrationCourse, ownsRegistration } = require('./registration-identity');

const instruments = new Map([
  ['ORNI', new Map([
    ['orni-domre', 'Domre'], ['orni-flaut', 'Flaut'], ['orni-clarinet', 'Clarinet'],
    ['orni-oboi', 'Oboi'], ['orni-acordeon', 'Acordeon'],
    ['orni-balalaici', 'Balalaici'], ['orni-kontrabas', 'Kontrabas'],
  ])],
  ['Coarde', new Map([
    ['coarde-vioara', 'Vioara'], ['coarde-viola', 'Viola'],
    ['coarde-violoncel', 'Violoncel'], ['coarde-contrabas', 'Contrabas'],
  ])],
  ['Aerofone', new Map([
    ['aerofone-flaut', 'Flaut'], ['aerofone-clarinet', 'Clarinet'],
    ['aerofone-horn', 'Horn'], ['aerofone-trompeta', 'Trompeta'],
    ['aerofone-trombon', 'Trombon'], ['aerofone-cornet', 'Cornet'],
    ['aerofone-baritone', 'Bariton'], ['aerofone-tuba', 'Tuba'],
  ])],
  ['Dirijor', new Map([
    ['dirijor-soprano', 'Soprană'], ['dirijor-alto', 'Alt'],
    ['dirijor-tenor', 'Tenor'], ['dirijor-bas', 'Bas'],
  ])],
]);
const regularGroups = new Set([FIRST_TIME_GROUP, 'G', 'B', 'V', 'A', 'Armonie']);
const conductingGroups = new Set([
  FIRST_TIME_GROUP, 'Sesia 1 (grupa B)', 'Sesia 2 (grupa A)', 'Sesia 3 (armonie)',
  'Sesia 4 (armonie)', 'Sesia 5 (armonie)', 'Sesia 6 (armonie)',
]);
const previousLevels = new Set(['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6']);
const localCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Chisinau',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function invalidField(field, reason, message, details = {}) {
  return new HttpsError('invalid-argument', message, { field, reason, ...details });
}

function readText(input, field, maxLength, required = true, errorField = field) {
  const value = input[field];
  if (!required && value === undefined) return '';
  const message = `Invalid ${field}.`;
  if (typeof value !== 'string') {
    throw invalidField(errorField, required && value == null ? 'required' : 'invalid', message);
  }
  if (value.length > maxLength) {
    throw invalidField(errorField, 'max-length', message, { maxLength });
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    throw invalidField(errorField, 'required', message);
  }
  return trimmed;
}

function validateBirthDate(value, now) {
  const message = 'Invalid birthDate.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw invalidField('birthDate', 'invalid', message);
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const today = Object.fromEntries(
    localCalendar.formatToParts(now)
      .filter(({ type }) => type !== 'literal')
      .map(({ type, value }) => [type, Number(value)]),
  );
  if (year < 1900 || date.toISOString().slice(0, 10) !== value ||
    date.getTime() > Date.UTC(today.year, today.month - 1, today.day)) {
    throw invalidField('birthDate', 'invalid', message);
  }
  const hadBirthday = today.month > month || (today.month === month && today.day >= day);
  const age = today.year - year - (hadBirthday ? 0 : 1);
  if (age < 13) {
    throw invalidField('birthDate', 'minimum-age', message);
  }
}

function validateRegistration(input, now) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpsError('invalid-argument', 'Missing registration.');
  }
  const courseType = readText(input, 'courseType', 20);
  const instrumentSlug = readText(input, 'instrumentSlug', 50);
  const studentGroup = readText(input, 'studentGroup', 60);
  const courseInstruments = instruments.get(courseType);
  const courseMessage = 'Invalid course, instrument, or group.';
  if (!courseInstruments) throw invalidField('courseType', 'invalid', courseMessage);
  const instrument = courseInstruments.get(instrumentSlug);
  if (!instrument) throw invalidField('instrumentSlug', 'invalid', courseMessage);
  const groups = courseType === 'Dirijor' ? conductingGroups : regularGroups;
  if (!groups.has(studentGroup)) throw invalidField('studentGroup', 'invalid', courseMessage);

  const firstTimeConductingGroup = courseType === 'Dirijor' && studentGroup === FIRST_TIME_GROUP;
  const { isChurchMember, hasPreviousCourse, firstTimeInCourse = firstTimeConductingGroup ? true : undefined } = input;
  const selectionMessage = 'Invalid registration selections.';
  if (typeof isChurchMember !== 'boolean') {
    throw invalidField('isChurchMember', isChurchMember == null ? 'required' : 'invalid', selectionMessage);
  }
  if (typeof hasPreviousCourse !== 'boolean') {
    throw invalidField('hasPreviousCourse', hasPreviousCourse == null ? 'required' : 'invalid', selectionMessage);
  }
  if (firstTimeInCourse !== undefined && (courseType !== 'Dirijor' || typeof firstTimeInCourse !== 'boolean' ||
    (firstTimeConductingGroup && !firstTimeInCourse))) {
    throw invalidField('firstTimeInCourse', 'invalid', 'Invalid first-time course selection.');
  }
  const previousCourseType = hasPreviousCourse ? readText(input, 'previousCourseType', 20) : '';
  const previousCourseLevel = hasPreviousCourse ? readText(input, 'previousCourseLevel', 30) : '';
  const previousCourseMessage = 'Invalid previous course.';
  if (hasPreviousCourse && !instruments.has(previousCourseType)) {
    throw invalidField('previousCourseType', 'invalid', previousCourseMessage);
  }
  if (hasPreviousCourse && !previousLevels.has(previousCourseLevel)) {
    throw invalidField('previousCourseLevel', 'invalid', previousCourseMessage);
  }
  const birthDate = readText(input, 'birthDate', 10);
  validateBirthDate(birthDate, now);
  const churchName = readText(input, 'churchName', 250);
  const education = readText(input, 'education', 250);

  return {
    firstName: readText(input, 'firstName', 120),
    lastName: readText(input, 'lastName', 120),
    birthDate,
    isChurchMember,
    churchName,
    church: churchName,
    education,
    studies: education,
    pastorName: readText(input, 'pastorName', 120),
    pastorPhone: readText(input, 'pastorPhone', 80),
    courseType,
    instrument,
    instrumentSlug,
    voice: courseType === 'Dirijor' ? instrument : '',
    studentGroup,
    ...(firstTimeConductingGroup && { courseLevel: 'Sesia 1' }),
    ...(firstTimeInCourse !== undefined && { firstTimeInCourse }),
    hasPreviousCourse,
    previousCourseType,
    previousCourseLevel,
    previousCourseTypeLabel: hasPreviousCourse ? readText(input, 'previousCourseTypeLabel', 120, false, 'previousCourseType') : '',
    previousCourseLevelLabel: hasPreviousCourse ? readText(input, 'previousCourseLevelLabel', 120, false, 'previousCourseLevel') : '',
    dirijorIsMember: isChurchMember,
  };
}

function periodIsOpen(courseType, settings, now) {
  if (!settings) {
    if (courseType !== 'Dirijor') return true;
    const year = now.getUTCFullYear();
    const opens = Date.UTC(year, 8, 30, 21);
    const closes = Date.UTC(year, 10, 30, 22);
    return now.getTime() >= opens && now.getTime() < closes;
  }
  const { startAt, endAt, mode, manuallyClosed } = settings;
  return manuallyClosed !== true && mode !== 'closed' &&
    startAt instanceof Timestamp && endAt instanceof Timestamp &&
    startAt.toMillis() < endAt.toMillis() &&
    now.getTime() >= startAt.toMillis() && now.getTime() <= endAt.toMillis();
}

function sha256(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function nameKey(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFD').replace(/([A-Za-z])\p{M}+/gu, '$1')
    .normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

function birthDateKey(value) {
  if (value instanceof Timestamp) return value.toDate().toISOString().slice(0, 10);
  if (typeof value !== 'string') return '';
  const text = value.trim();
  const iso = text.match(/^(\d{4}-\d{2}-\d{2})(?:$|[T ])/);
  if (iso) return iso[1];
  const displayed = text.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return displayed ? `${displayed[3]}-${displayed[2]}-${displayed[1]}` : '';
}

function registrationIdentity(record) {
  return sha256([
    normalizeRegistrationCourse(record.courseType || record.course || record.selectedCourse),
    nameKey(record.firstName),
    nameKey(record.lastName),
    birthDateKey(record.birthDate) || birthDateKey(record.dateOfBirth),
  ]);
}

async function findDuplicate(tx, registrations, indexed, fields, identity, auth) {
  const [year, month, day] = fields.birthDate.split('-');
  const isoMidnight = `${fields.birthDate}T00:00:00.000Z`;
  const dates = [fields.birthDate, `${day}.${month}.${year}`, isoMidnight, Timestamp.fromDate(new Date(isoMidnight))];
  const snapshots = await Promise.all(['birthDate', 'dateOfBirth'].map(
    (field) => tx.get(registrations.where(field, 'in', dates)),
  ));
  const matches = new Map();
  for (const { docs } of snapshots) {
    for (const document of docs) matches.set(document.id, document);
  }
  const indexedId = indexed.get('registrationId');
  if (indexedId && !matches.has(indexedId)) {
    const target = await tx.get(registrations.doc(indexedId));
    if (target.exists) matches.set(target.id, target);
  }

  const candidates = [...matches.values()].filter((document) => registrationIdentity(document.data()) === identity);
  // Old forms could create duplicates. Prefer the authenticated person's record
  // so an existing duplicate from another account cannot block their edit.
  const own = candidates.find((document) => ownsRegistration(document.data(), auth));
  if (!candidates.length) return null;
  return own ? { reason: 'registration-exists', registrationId: own.id } : { reason: 'registration-exists' };
}

function registrationResult(registrationId, fields) {
  return {
    registrationId,
    verificationToken: fields?.verificationToken || '',
    membershipStatus: fields?.membershipStatus || '',
  };
}

function createMobileRegistrationCallable(db) {
  return onCall({ region: 'us-central1' }, async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
    const { requestId, registration } = request.data || {};
    if (typeof requestId !== 'string' || !/^[A-Za-z0-9]{20}$/.test(requestId)) {
      throw new HttpsError('invalid-argument', 'Invalid registration request ID.');
    }
    const fields = validateRegistration(registration, new Date());
    const userId = request.auth.uid;
    const email = typeof request.auth.token.email === 'string' ? request.auth.token.email : null;
    const registrationId = 'mobile_' + sha256([userId, requestId]);
    const payloadHash = sha256(fields);
    const receiptRef = db.collection('mobileRegistrationRequests').doc(registrationId);
    const registrations = db.collection('registrations');
    const registrationRef = registrations.doc(registrationId);
    const settingsRef = db.collection('registrationSettings').doc(fields.courseType);
    const identity = registrationIdentity(fields);
    const identityRef = db.collection('registrationIdentityKeys').doc(identity);
    const token = fields.isChurchMember ? 'mobile_' + randomBytes(20).toString('hex') : '';

    return db.runTransaction(async (tx) => {
      const [receipt, settings, indexed] = await tx.getAll(receiptRef, settingsRef, identityRef);
      if (receipt.exists) {
        if (receipt.get('payloadHash') !== payloadHash) {
          throw new HttpsError('already-exists', 'This request ID belongs to a different registration.');
        }
        return registrationResult(registrationId, (await tx.get(registrationRef)).data());
      }
      const duplicate = await findDuplicate(tx, registrations, indexed, fields, identity, request.auth);
      if (duplicate) {
        throw new HttpsError('already-exists', 'A registration already exists for this course.', duplicate);
      }
      if (!periodIsOpen(fields.courseType, settings.data(), new Date())) {
        throw new HttpsError('failed-precondition', 'Registration is closed for this course.', {
          reason: 'period-closed',
        });
      }

      const createdAt = FieldValue.serverTimestamp();
      const result = registrationResult(registrationId, {
        membershipStatus: token ? 'pending' : 'not_church_member',
        verificationToken: token,
      });
      tx.create(receiptRef, { payloadHash, createdAt });
      tx.set(identityRef, { registrationId });
      tx.create(registrationRef, {
        ...fields,
        userId,
        email,
        membershipStatus: result.membershipStatus,
        verificationToken: result.verificationToken,
        createdAt,
        timestamp: createdAt,
      });
      if (token) {
        tx.create(db.collection('membershipVerifications').doc(token), {
          token,
          registrationId,
          studentFullName: `${fields.firstName} ${fields.lastName}`,
          courseType: fields.courseType,
          instrument: fields.instrument,
          instrumentSlug: fields.instrumentSlug,
          studentGroup: fields.studentGroup,
          churchName: fields.churchName,
          pastorName: fields.pastorName,
          pastorPhone: fields.pastorPhone,
          status: 'pending',
          createdAt,
        });
      }
      return result;
    });
  });
}

module.exports = { createMobileRegistrationCallable };
