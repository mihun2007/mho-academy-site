const { createHash } = require('node:crypto');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { FieldValue } = require('firebase-admin/firestore');

const MAX_CAPACITY = 1000;
const romanian = new Intl.Collator('ro', { sensitivity: 'base' });

function validateTeacherId(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
    throw new HttpsError('invalid-argument', 'Identificatorul profesorului este invalid.');
  }
  return id;
}

function validateCreationId(id) {
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) {
    throw new HttpsError('invalid-argument', 'Identificatorul adăugării este invalid.');
  }
  return id.toLowerCase();
}

function validateTeacher(data) {
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  const capacity = data?.capacity;
  const active = data?.active;
  if (!name || name.length > 120 || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(name)) {
    throw new HttpsError('invalid-argument', 'Introdu numele profesorului.');
  }
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > MAX_CAPACITY) {
    throw new HttpsError('invalid-argument', 'Numărul de locuri trebuie să fie un număr întreg între 0 și 1000.');
  }
  if (typeof active !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Starea profesorului este invalidă.');
  }
  return { name, capacity, active };
}

function teacherCard(id, { name, capacity, active, reservedCount }) {
  return { id, name, capacity, active, reservedCount };
}

function selectionCard(teacherId, teacherName) {
  return { teacherId, teacherName };
}

function participantName(enrollment, auth) {
  const clean = (value) => typeof value === 'string' ? value.trim() : '';
  // Registrations store the given name in lastName and the surname in firstName.
  const registeredName = [enrollment.lastName, enrollment.firstName].map(clean).filter(Boolean).join(' ');
  return registeredName || clean(auth.token.name);
}

function createConductingVocalTeacherCallables(db, requireAdmin, findEnrollment) {
  const teachers = db.collection('conductingVocalTeachers');
  const selections = db.collection('conductingVocalTeacherSelections');

  async function requireEnrollment(request, transaction) {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Autentifică-te pentru a alege profesorul.');
    }
    const enrollment = await findEnrollment(request, transaction);
    if (!enrollment) {
      throw new HttpsError('permission-denied', 'Această pagină este pentru cursanții înscriși la Dirijor de cor.');
    }
    return enrollment;
  }

  function teacherCards(snapshot) {
    return snapshot.docs.map((document) => teacherCard(document.id, document.data()))
      .sort((a, b) => romanian.compare(a.name, b.name));
  }

  const getConductingVocalTeachers = onCall((request) => db.runTransaction(async (transaction) => {
    await requireEnrollment(request, transaction);
    const [activeTeachers, ownSelection] = await Promise.all([
      transaction.get(teachers.where('active', '==', true)),
      transaction.get(selections.doc(request.auth.uid)),
    ]);
    const cards = teacherCards(activeTeachers);
    let selection = null;
    if (ownSelection.exists) {
      const { teacherId } = ownSelection.data();
      const activeTeacher = cards.find((teacher) => teacher.id === teacherId);
      const teacherName = activeTeacher?.name ?? (await transaction.get(teachers.doc(teacherId))).get('name');
      selection = selectionCard(teacherId, teacherName || '');
    }
    return { teachers: cards, selection };
  }, { readOnly: true }));

  const selectConductingVocalTeacher = onCall((request) => db.runTransaction(async (transaction) => {
    const enrollment = await requireEnrollment(request, transaction);
    const teacherId = validateTeacherId(request.data?.teacherId);
    const expectedTeacherId = request.data?.expectedTeacherId;
    if (expectedTeacherId != null) validateTeacherId(expectedTeacherId);
    const selectionRef = selections.doc(request.auth.uid);
    const nextTeacherRef = teachers.doc(teacherId);
    const [ownSelection, nextTeacher] = await transaction.getAll(selectionRef, nextTeacherRef);
    const teacher = nextTeacher.data();
    if (!teacher) throw new HttpsError('not-found', 'Profesorul nu a fost găsit.');

    const previousTeacherId = ownSelection.get('teacherId') ?? null;
    const selection = selectionCard(teacherId, teacher.name);
    if (previousTeacherId === teacherId) return { selection };
    if (expectedTeacherId !== undefined && expectedTeacherId !== previousTeacherId) {
      throw new HttpsError('failed-precondition', 'Alegerea ta s-a schimbat. Verifică profesorul selectat și încearcă din nou.', {
        reason: 'selection-changed',
      });
    }
    if (!teacher.active) {
      throw new HttpsError('failed-precondition', 'Profesorul nu mai poate fi ales.');
    }
    if (teacher.reservedCount >= teacher.capacity) {
      throw new HttpsError('resource-exhausted', 'Toate locurile acestui profesor sunt ocupate.');
    }

    if (previousTeacherId) {
      const previousTeacher = await transaction.get(teachers.doc(previousTeacherId));
      if (!previousTeacher.exists || previousTeacher.get('reservedCount') < 1) {
        throw new HttpsError('failed-precondition', 'Alegerea anterioară trebuie verificată de administrator.');
      }
      transaction.update(previousTeacher.ref, { reservedCount: FieldValue.increment(-1) });
    }
    transaction.update(nextTeacherRef, { reservedCount: FieldValue.increment(1) });
    transaction.set(selectionRef, {
      teacherId,
      studentName: participantName(enrollment, request.auth),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { selection };
  }));

  const adminGetConductingVocalTeachers = onCall(async (request) => {
    await requireAdmin(request);
    return db.runTransaction(async (transaction) => {
      const [teacherSnapshot, selectionSnapshot] = await Promise.all([
        transaction.get(teachers),
        transaction.get(selections),
      ]);
      const roster = selectionSnapshot.docs.map((document) => ({
        studentId: document.id,
        studentName: document.get('studentName'),
        teacherId: document.get('teacherId'),
      })).sort((a, b) => romanian.compare(a.studentName, b.studentName));
      return { teachers: teacherCards(teacherSnapshot), selections: roster };
    }, { readOnly: true });
  });

  const adminSaveConductingVocalTeacher = onCall(async (request) => {
    await requireAdmin(request);
    const input = validateTeacher(request.data);
    const { id, creationId } = request.data;
    if (id != null && creationId != null) {
      throw new HttpsError('invalid-argument', 'Alege fie adăugarea, fie editarea profesorului.');
    }
    const updated = {
      ...input,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: request.auth.uid,
    };

    if (id == null) {
      const teacherRef = creationId == null ? teachers.doc() : teachers.doc(validateCreationId(creationId));
      const newTeacher = {
        ...updated, reservedCount: 0, createdAt: updated.updatedAt, createdBy: updated.updatedBy,
      };
      if (creationId == null) {
        await teacherRef.create(newTeacher);
        return { teacher: teacherCard(teacherRef.id, newTeacher) };
      }

      const creationHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
      return db.runTransaction(async (transaction) => {
        const existing = await transaction.get(teacherRef);
        if (existing.exists) {
          if (existing.get('createdBy') !== request.auth.uid || existing.get('creationHash') !== creationHash) {
            throw new HttpsError('already-exists', 'Identificatorul acestei adăugări a fost deja folosit.');
          }
          return { teacher: teacherCard(teacherRef.id, existing.data()) };
        }
        transaction.create(teacherRef, { ...newTeacher, creationHash });
        return { teacher: teacherCard(teacherRef.id, newTeacher) };
      });
    }

    const teacherRef = teachers.doc(validateTeacherId(id));
    return db.runTransaction(async (transaction) => {
      const existing = await transaction.get(teacherRef);
      if (!existing.exists) throw new HttpsError('not-found', 'Profesorul nu a fost găsit.');
      const reservedCount = existing.get('reservedCount');
      if (input.capacity < reservedCount) {
        throw new HttpsError('failed-precondition', 'Păstrează cel puțin numărul de locuri deja ocupate.', { reservedCount });
      }
      transaction.update(teacherRef, updated);
      return { teacher: teacherCard(teacherRef.id, { ...input, reservedCount }) };
    });
  });

  return {
    getConductingVocalTeachers,
    selectConductingVocalTeacher,
    adminGetConductingVocalTeachers,
    adminSaveConductingVocalTeacher,
  };
}

module.exports = { createConductingVocalTeacherCallables };
