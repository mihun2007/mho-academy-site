const { FieldValue } = require('firebase-admin/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { FIRST_TIME_GROUP, normalizeRegistrationCourse, ownsRegistration } = require('./registration-identity');

function registrationRef(db, request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
  const id = request.data?.registrationId;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(id)) {
    throw new HttpsError('invalid-argument', 'Invalid registration ID.');
  }
  return db.collection('registrations').doc(id);
}

function ownedRegistration(snapshot, request) {
  const registration = snapshot.data();
  if (!ownsRegistration(registration, request.auth)) {
    throw new HttpsError('not-found', 'Registration not found.');
  }
  return registration;
}

function text(value) {
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

function dateForForm(value) {
  if (typeof value?.toDate === 'function') return value.toDate().toISOString().slice(0, 10);
  const legacy = text(value);
  if (/^\d{4}-\d{2}-\d{2}(?:$|[T ])/.test(legacy)) return legacy.slice(0, 10);
  const local = legacy.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
  return local ? `${local[3]}-${local[2]}-${local[1]}` : '';
}

function previousLevel(value) {
  const pair = text(value).match(/^(?:sesia|curs)?\s*(1\s*[-–]\s*2|3\s*[-–]\s*4|5\s*[-–]\s*6)$/i);
  return pair ? `Sesia ${pair[1].replace(/\s*[-–]\s*/g, '-')}` : '';
}

function verificationReference(db, registration) {
  const token = registration.verificationToken;
  return typeof token === 'string' && /^[A-Za-z0-9_-]{21,160}$/.test(token)
    ? db.collection('membershipVerifications').doc(token)
    : null;
}

function registrationView(registration, id, verification) {
  const memberFlag = registration.isChurchMember ?? registration.dirijorIsMember ??
    registration.isMember ?? registration.churchMember;
  const membershipStatus = text(registration.membershipStatus || registration.churchMembershipStatus ||
    registration.memberStatus).toLowerCase();
  const isChurchMember = typeof memberFlag === 'boolean' ? memberFlag
    : ['pending', 'confirmed', 'rejected'].includes(membershipStatus) || Boolean(registration.verificationToken);
  const linkedPending = isChurchMember && verification?.registrationId === id &&
    verification.token === registration.verificationToken && verification.status === 'pending' &&
    membershipStatus === 'pending';
  const canEditChurchDetails = linkedPending ||
    (!isChurchMember && !registration.verificationToken && (!membershipStatus || membershipStatus === 'not_church_member'));
  const previousCourseType = normalizeRegistrationCourse(registration.previousCourseType || registration.previousCourseTypeLabel);
  const previousCourseLevel = previousLevel(registration.previousCourseLevel || registration.previousCourseLevelLabel);

  return {
    firstName: text(registration.firstName),
    lastName: text(registration.lastName),
    birthDate: dateForForm(registration.birthDate) || dateForForm(registration.dateOfBirth),
    courseType: normalizeRegistrationCourse(registration.courseType || registration.course || registration.selectedCourse),
    instrumentSlug: text(registration.instrumentSlug),
    instrument: text(registration.instrument || registration.voice),
    studentGroup: text(registration.studentGroup || registration.group),
    firstTimeInCourse: typeof registration.firstTimeInCourse === 'boolean' ? registration.firstTimeInCourse : null,
    education: text(registration.education || registration.studies),
    churchName: text(registration.churchName || registration.church),
    pastorName: text(registration.pastorName),
    pastorPhone: text(registration.pastorPhone),
    isChurchMember,
    hasPreviousCourse: registration.hasPreviousCourse === true ||
      (registration.hasPreviousCourse == null && Boolean(previousCourseType && previousCourseLevel)),
    previousCourseType,
    previousCourseLevel,
    canEditChurchDetails,
  };
}

function requiredEditText(value, name, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new HttpsError('invalid-argument', `Invalid ${name}.`);
  }
  return value.trim();
}

function registrationChanges(values, existing) {
  const patch = {};
  if ('firstTimeInCourse' in values) {
    const { firstTimeInCourse } = values;
    if (existing.courseType !== 'Dirijor' || typeof firstTimeInCourse !== 'boolean' ||
      (existing.studentGroup === FIRST_TIME_GROUP && !firstTimeInCourse)) {
      throw new HttpsError('invalid-argument', 'Invalid first-time course selection.');
    }
    if (firstTimeInCourse !== existing.firstTimeInCourse) patch.firstTimeInCourse = firstTimeInCourse;
  }
  if ('education' in values) {
    const education = requiredEditText(values.education, 'education', 250);
    if (education !== existing.education) Object.assign(patch, { education, studies: education });
  }
  if ('hasPreviousCourse' in values || 'previousCourseType' in values || 'previousCourseLevel' in values) {
    const hasPreviousCourse = 'hasPreviousCourse' in values ? values.hasPreviousCourse : existing.hasPreviousCourse;
    if (typeof hasPreviousCourse !== 'boolean') {
      throw new HttpsError('invalid-argument', 'Invalid previous course selection.');
    }
    const previousCourseType = hasPreviousCourse
      ? normalizeRegistrationCourse(values.previousCourseType ?? existing.previousCourseType) : '';
    const previousCourseLevel = hasPreviousCourse
      ? previousLevel(values.previousCourseLevel ?? existing.previousCourseLevel) : '';
    const changed = hasPreviousCourse !== existing.hasPreviousCourse ||
      previousCourseType !== existing.previousCourseType || previousCourseLevel !== existing.previousCourseLevel;
    if (changed) {
      if (hasPreviousCourse && (!previousCourseType || !previousCourseLevel)) {
        throw new HttpsError('invalid-argument', 'Invalid previous course.');
      }
      Object.assign(patch, {
        hasPreviousCourse, previousCourseType, previousCourseLevel,
        previousCourseTypeLabel: previousCourseType,
        previousCourseLevelLabel: previousCourseLevel.replace(/^Sesia /, 'Curs '),
      });
    }
  }
  return patch;
}

function churchChanges(values, existing) {
  const changes = {};
  for (const [name, maxLength] of [['churchName', 250], ['pastorName', 120], ['pastorPhone', 80]]) {
    if (!(name in values) || text(values[name]) === existing[name]) continue;
    if (!existing.canEditChurchDetails) {
      throw new HttpsError('failed-precondition', 'Church details cannot be changed after verification.', {
        reason: 'church-details-locked',
      });
    }
    changes[name] = requiredEditText(values[name], name, maxLength);
  }
  return changes;
}

function createRegistrationEditCallables(db) {
  const getCourseRegistrationForEdit = onCall({ region: 'us-central1' }, async (request) => {
    const ref = registrationRef(db, request);
    const registration = ownedRegistration(await ref.get(), request);
    const verificationRef = verificationReference(db, registration);
    const verification = verificationRef ? (await verificationRef.get()).data() : undefined;
    return { registration: registrationView(registration, ref.id, verification) };
  });

  const updateCourseRegistration = onCall({ region: 'us-central1' }, async (request) => {
    const ref = registrationRef(db, request);
    const values = request.data?.registration;
    if (!values || typeof values !== 'object' || Array.isArray(values)) {
      throw new HttpsError('invalid-argument', 'Missing registration changes.');
    }
    await db.runTransaction(async (tx) => {
      const registration = ownedRegistration(await tx.get(ref), request);
      const verificationRef = verificationReference(db, registration);
      const verification = verificationRef ? (await tx.get(verificationRef)).data() : undefined;
      const existing = registrationView(registration, ref.id, verification);
      const changes = registrationChanges(values, existing);
      const church = churchChanges(values, existing);
      if (Object.keys(church).length) {
        Object.assign(changes, church);
        if ('churchName' in church) changes.church = church.churchName;
        if (verificationRef) tx.update(verificationRef, church);
      }
      if (Object.keys(changes).length) tx.update(ref, { ...changes, updatedAt: FieldValue.serverTimestamp() });
    });
    return { registrationId: ref.id };
  });

  return { getCourseRegistrationForEdit, updateCourseRegistration };
}

module.exports = { createRegistrationEditCallables };
