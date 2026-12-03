const { HttpsError } = require('firebase-functions/v2/https');
const { normalizeRegistrationCourse } = require('./registration-identity');

const STUDENT_TELEGRAM_COURSES = ['ORNI', 'Dirijor', 'Aerofone', 'Coarde'];
const legacyTeacherEmails = new Set([
  'pavlik.pirau@mail.ru',
  'nichitapalka@gmail.com',
  'sarkovavita@gmail.com',
  '0607elena1999@gmail.com',
  'akkordion0404@gmail.com',
  'pavelmanaf0@gmail.com',
  'meradji.ser09@gmail.com',
  'costas.christina95@gmail.com',
  'sharkov.oleg@internet.ru',
  'evelino4ka.069@gmail.com',
  'stefankoalina9@gmail.com',
  'leshnevskaya.05@mail.ru',
]);

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isStudentTelegramAdmin({ admin, email, emailVerified }) {
  return admin === true || (emailVerified === true && normalizeEmail(email) === 'samymihail2023@gmail.com');
}

function createStudentTelegramStaffAccess(db, auth) {
  const teachers = db.collection('teachers');

  return async (uid) => {
    if (typeof uid !== 'string' || !uid || uid.length > 128 || uid.includes('/')) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }
    let user;
    try {
      user = await auth.getUser(uid);
    } catch (error) {
      if (error.code === 'auth/user-not-found') throw new HttpsError('permission-denied', 'Staff access required.');
      throw error;
    }
    if (user.disabled) throw new HttpsError('permission-denied', 'Staff access required.');
    const claims = user.customClaims || {};
    if (isStudentTelegramAdmin({ admin: claims.admin, email: user.email, emailVerified: user.emailVerified })) {
      return { admin: true, courses: STUDENT_TELEGRAM_COURSES };
    }

    const isLegacy = user.emailVerified === true && legacyTeacherEmails.has(normalizeEmail(user.email));
    const assignedId = claims.teacher === true && typeof claims.teacherId === 'string' &&
      /^[A-Za-z0-9_-]{1,160}$/.test(claims.teacherId) ? claims.teacherId : '';
    const records = assignedId
      ? [await teachers.doc(assignedId).get()]
      : isLegacy ? (await teachers.where('uid', '==', uid).limit(2).get()).docs : [];
    const courses = new Set(records.flatMap((snapshot) => {
      const record = snapshot.data();
      if (record?.uid !== uid || record.status !== 'active' || !Array.isArray(record.courses)) return [];
      return record.courses.map(normalizeRegistrationCourse);
    }));
    const assignedCourses = STUDENT_TELEGRAM_COURSES.filter(course => courses.has(course));
    if (assignedCourses.length) return { admin: false, courses: assignedCourses };

    // Match the existing academy-wide legacy staff access until an assignment has been created.
    if (isLegacy && !assignedId && !records.length) return { admin: false, courses: STUDENT_TELEGRAM_COURSES };
    throw new HttpsError('permission-denied', 'Staff access required.');
  };
}

module.exports = { STUDENT_TELEGRAM_COURSES, createStudentTelegramStaffAccess, legacyTeacherEmails };
