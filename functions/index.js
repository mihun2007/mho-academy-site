const {onCall,onRequest,HttpsError}=require('firebase-functions/v2/https');
const {onDocumentWritten}=require('firebase-functions/v2/firestore');
const {defineSecret}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue,Timestamp}=require('firebase-admin/firestore');
const crypto=require('node:crypto');
const {invitationUrl,teacherApplicationUrl}=require('./invitation-url');
const {normalizeRegistrationCourse,ownsRegistration}=require('./registration-identity');
const {createConductingVocalTeacherCallables}=require('./conducting-vocal-teachers');
const {createTeacherApplicationTelegramHandler}=require('./teacher-application-telegram');
const {createTeacherTelegramLinkHandler,createTeacherTelegramWebhookHandler}=require('./teacher-telegram-pairing');
const {createTeacherTelegramApprovalHandlers}=require('./teacher-telegram-approval');
const {createStudentTelegramFunctions}=require('./student-telegram-functions');
initializeApp();const db=getFirestore();
Object.assign(exports, createStudentTelegramFunctions(db));

const telegramTeacherBotToken = defineSecret('TELEGRAM_TEACHER_BOT_TOKEN');
const telegramTeacherChatId = defineSecret('TELEGRAM_TEACHER_CHAT_ID');
exports.notifyTeacherApplicationTelegram = onDocumentWritten({
  document: 'teacherApplications/{applicationId}',
  region: 'europe-west1',
  secrets: [telegramTeacherBotToken, telegramTeacherChatId],
  retry: true,
  timeoutSeconds: 30,
}, createTeacherApplicationTelegramHandler(db, telegramTeacherBotToken, telegramTeacherChatId));

const telegramTeacherWebhookSecret = defineSecret('TELEGRAM_TEACHER_WEBHOOK_SECRET');
exports.createTeacherTelegramLink = onCall(createTeacherTelegramLinkHandler(db));
exports.teacherTelegramWebhook = onRequest({
  region: 'europe-west1',
  invoker: 'public',
  secrets: [telegramTeacherWebhookSecret],
  timeoutSeconds: 30,
}, createTeacherTelegramWebhookHandler(db, telegramTeacherWebhookSecret));

const teacherTelegramApproval = createTeacherTelegramApprovalHandlers(db, telegramTeacherBotToken);
exports.notifyTeacherTelegramApproval = onDocumentWritten({
  document: 'teacherApplications/{applicationId}',
  region: 'europe-west1',
  secrets: [telegramTeacherBotToken],
  retry: true,
  timeoutSeconds: 30,
}, teacherTelegramApproval.onApplicationWritten);
exports.notifyTeacherTelegramAfterPairing = onDocumentWritten({
  document: 'teacherTelegramSubscriptions/{uid}',
  region: 'europe-west1',
  secrets: [telegramTeacherBotToken],
  retry: true,
  timeoutSeconds: 30,
}, teacherTelegramApproval.onSubscriptionWritten);

const {createMobileRegistrationCallable}=require('./mobile-registration');
exports.submitMobileCourseRegistration=createMobileRegistrationCallable(db);
const {createRegistrationEditCallables}=require('./registration-edit');
const registrationEdit=createRegistrationEditCallables(db);
exports.getCourseRegistrationForEdit=registrationEdit.getCourseRegistrationForEdit;
exports.updateCourseRegistration=registrationEdit.updateCourseRegistration;
const COURSES=new Set(['ORNI','Aerofone','Coarde','Dirijor']);
const SUBJECTS={ORNI:new Set(['theory','solfegiu','orni-domre','orni-flaut','orni-clarinet','orni-oboi','orni-acordeon','orni-balalaici','orni-kontrabas']),Aerofone:new Set(['theory','solfegiu','aerofone-flaut','aerofone-clarinet','aerofone-horn','aerofone-trompeta','aerofone-trombon','aerofone-cornet','aerofone-baritone','aerofone-tuba']),Coarde:new Set(['theory','solfegiu','coarde-vioara','coarde-viola','coarde-violoncel','coarde-contrabas']),Dirijor:new Set(['theory','solfegiu','dirijor-soprane','dirijor-alt','dirijor-tenor','dirijor-bas'])};
const normalizeEmail=v=>String(v||'').trim().toLowerCase();
const hashToken=t=>crypto.createHash('sha256').update(t).digest('hex');
async function requirePlatformAdmin(request){if(!request.auth)throw new HttpsError('unauthenticated','Authentication required.');const email=normalizeEmail(request.auth.token.email);if(request.auth.token.admin===true||email==='samymihail2023@gmail.com')return;const snap=await db.doc(`users/${request.auth.uid}`).get(),p=snap.data()||{};if(p.isAdmin===true||p.role==='admin'||(Array.isArray(p.roles)&&p.roles.includes('admin')))return;throw new HttpsError('permission-denied','Administrator access required.');}
function validateTeacherCourses(data) {
  const name = String(data.name || '').trim();
  const email = normalizeEmail(data.email);
  const courses = [...new Set(Array.isArray(data.courses) ? data.courses : [])];
  if (name.length < 2) throw new HttpsError('invalid-argument', 'Teacher name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError('invalid-argument', 'A valid email is required.');
  }
  if (!courses.length || courses.some(course => !COURSES.has(course))) {
    throw new HttpsError('invalid-argument', 'Select valid courses.');
  }
  return { name, email, courses };
}

function validateAssignments(data) {
  const teacher = validateTeacherCourses(data);
  const requestedSubjects = data.subjectsByCourse || {};
  const subjectsByCourse = {};
  for (const course of teacher.courses) {
    const subjects = [...new Set(Array.isArray(requestedSubjects[course]) ? requestedSubjects[course] : [])];
    if (!subjects.length || subjects.some(subject => !SUBJECTS[course].has(subject))) {
      throw new HttpsError('invalid-argument', `Invalid subjects for ${course}.`);
    }
    subjectsByCourse[course] = subjects;
  }
  return { ...teacher, subjectsByCourse };
}
function iso(value){return value?.toDate?value.toDate().toISOString():value||null}

const TEACHER_ACCESS_LEASE_MS = 90_000;

function teacherInvitationsFor(teacherId) {
  return db.collection('teacherInvitations').where('teacherId', '==', teacherId);
}

function teacherAccessBusy(teacher) {
  return teacher?.status === 'removing' || teacher?.status === 'approving' ||
    teacher?.accessOperationUntil?.toMillis() > Date.now();
}

function updatePendingTeacherInvitations(transaction, invitations, status) {
  for (const invitation of invitations.docs) {
    if (invitation.data().status === 'pending') {
      transaction.update(invitation.ref, { status, updatedAt: FieldValue.serverTimestamp() });
    }
  }
}

function assertNoTeacherAcceptance(invitations) {
  if (invitations.docs.some(invitation => invitation.data().status === 'accepting')) {
    throw new HttpsError('failed-precondition', 'A teacher invitation is being accepted. Try again shortly.');
  }
}

function teacherAccessLease(operationId) {
  return {
    accessOperationId: operationId,
    accessOperationUntil: Timestamp.fromMillis(Date.now() + TEACHER_ACCESS_LEASE_MS),
  };
}

function teacherAccessLeaseCleanup() {
  return { accessOperationId: FieldValue.delete(), accessOperationUntil: FieldValue.delete() };
}

async function releaseTeacherAccessLease(ref, operationId) {
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (snapshot.data()?.accessOperationId === operationId) {
      transaction.update(ref, teacherAccessLeaseCleanup());
    }
  });
}

function assertTeacherAccessLease(teacher, operationId) {
  if (teacher?.accessOperationId !== operationId || !(teacher.accessOperationUntil?.toMillis() > Date.now())) {
    throw new HttpsError('aborted', 'The teacher access operation is no longer current. Try again.');
  }
}

async function createInvitation(teacher, createdBy) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const teacherRef = db.doc(`teachers/${teacher.id}`);
  const invitationRef = db.doc(`teacherInvitations/${hashToken(token)}`);
  await db.runTransaction(async transaction => {
    const [snapshot, invitations] = await Promise.all([
      transaction.get(teacherRef), transaction.get(teacherInvitationsFor(teacher.id)),
    ]);
    const current = snapshot.data();
    if (current?.status !== 'pending' || teacherAccessBusy(current) || normalizeEmail(current.email) !== normalizeEmail(teacher.email)) {
      throw new HttpsError('failed-precondition', 'The teacher record is no longer available for invitation.');
    }
    assertNoTeacherAcceptance(invitations);
    updatePendingTeacherInvitations(transaction, invitations, 'replaced');
    transaction.create(invitationRef, {
      teacherId: teacher.id, email: teacher.email, status: 'pending', expiresAt,
      createdAt: FieldValue.serverTimestamp(), createdBy,
    });
  });
  return { token, expiresAt: expiresAt.toDate().toISOString(), invitationUrl: invitationUrl(token), emailSent: false };
}
exports.inviteTeacher=onCall(async request=>{await requirePlatformAdmin(request);const data=validateAssignments(request.data||{}),teacherId=`teacher-${hashToken(data.email).slice(0,32)}`,ref=db.doc(`teachers/${teacherId}`);await db.runTransaction(async transaction=>{const snap=await transaction.get(ref);if(snap.exists)throw new HttpsError('already-exists','A teacher or invitation already exists for this email.');transaction.create(ref,{...data,uid:null,status:'pending',invitedAt:FieldValue.serverTimestamp(),acceptedAt:null,updatedAt:FieldValue.serverTimestamp(),createdBy:request.auth.uid})});return createInvitation({id:teacherId,...data},request.auth.uid)});
exports.updateTeacherAssignments = onCall(async request => {
  await requirePlatformAdmin(request);
  const teacherId = String(request.data?.teacherId || '');
  const ref = db.doc(`teachers/${teacherId}`);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists) throw new HttpsError('not-found', 'Teacher not found.');
    const existing = snapshot.data();
    const input = request.data || {};
    const data = existing.accessScope === 'course' ? validateTeacherCourses(input) : validateAssignments(input);
    if (normalizeEmail(existing.email) !== data.email) {
      throw new HttpsError('failed-precondition', 'Teacher email cannot be changed.');
    }
    transaction.update(ref, { ...data, updatedAt: FieldValue.serverTimestamp(), updatedBy: request.auth.uid });
  });
  return { ok: true };
});
exports.regenerateTeacherInvitation=onCall(async request=>{await requirePlatformAdmin(request);const teacherId=String(request.data?.teacherId||''),snap=await db.doc(`teachers/${teacherId}`).get();if(!snap.exists)throw new HttpsError('not-found','Teacher not found.');const teacher=snap.data();if(teacher.status!=='pending')throw new HttpsError('failed-precondition','Only pending invitations can be regenerated.');await db.doc(`teachers/${teacherId}`).update({invitedAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});return createInvitation({id:teacherId,...teacher},request.auth.uid)});
async function changeTeacherAccess(request, enable) {
  await requirePlatformAdmin(request);
  const teacherId = String(request.data?.teacherId || '');
  const ref = db.doc(`teachers/${teacherId}`);
  const operationId = crypto.randomUUID();
  const { teacher, invitations } = await db.runTransaction(async transaction => {
    const [snapshot, invitations] = await Promise.all([
      transaction.get(ref), transaction.get(teacherInvitationsFor(teacherId)),
    ]);
    const teacher = snapshot.data();
    if (!teacher) throw new HttpsError('not-found', 'Teacher not found.');
    if (teacherAccessBusy(teacher)) throw new HttpsError('failed-precondition', 'Teacher access is being changed. Try again shortly.');
    assertNoTeacherAcceptance(invitations);
    transaction.update(ref, teacherAccessLease(operationId));
    return { teacher, invitations };
  });

  const profileRef = teacher.uid ? db.doc(`users/${teacher.uid}`) : null;
  try {
    if (teacher.uid) {
      const user = await getAuth().getUser(teacher.uid);
      assertTeacherAccessLease((await ref.get()).data(), operationId);
      await getAuth().setCustomUserClaims(teacher.uid, {
        ...(user.customClaims || {}), teacher: enable, teacherId: enable ? teacherId : null,
      });
    }

    await db.runTransaction(async transaction => {
      const snapshot = await transaction.get(ref);
      assertTeacherAccessLease(snapshot.data(), operationId);
      if (profileRef) {
        transaction.set(profileRef, {
          isTeacher: enable, teacherId: enable ? teacherId : null, updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
      }
      if (!enable) updatePendingTeacherInvitations(transaction, invitations, 'revoked');
      transaction.update(ref, {
        status: enable ? (teacher.uid ? 'active' : 'pending') : 'revoked',
        revokedAt: enable ? null : FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
        updatedBy: request.auth.uid, ...teacherAccessLeaseCleanup(),
      });
    });
  } catch (error) {
    await releaseTeacherAccessLease(ref, operationId).catch(() => {});
    throw error;
  }

  if (enable && !teacher.uid) return createInvitation({ id: teacherId, ...teacher }, request.auth.uid);
  return { ok: true };
}

exports.revokeTeacher = onCall({ timeoutSeconds: 30 }, request => changeTeacherAccess(request, false));
exports.reactivateTeacher = onCall({ timeoutSeconds: 30 }, request => changeTeacherAccess(request, true));

async function getTeacherRemovalAccount(uid) {
  if (!uid) return null;
  try {
    return await getAuth().getUser(uid);
  } catch (error) {
    if (error.code === 'auth/user-not-found') return null;
    throw error;
  }
}

function assertTeacherRemovalTarget(teacher, profile, account, administrator) {
  const emails = [teacher.email, account?.email].map(normalizeEmail).filter(Boolean);
  const adminEmail = normalizeEmail(administrator.token.email);
  if (teacher.uid === administrator.uid || emails.includes(adminEmail)) {
    throw new HttpsError('failed-precondition', 'You cannot remove your own teacher access here.');
  }
  if (emails.some(email => email === 'samymihail2023@gmail.com' || legacyTeacherEmails.has(email)) ||
      account?.customClaims?.admin === true || profile?.isAdmin === true || profile?.role === 'admin' ||
      (Array.isArray(profile?.roles) && profile.roles.includes('admin'))) {
    throw new HttpsError('failed-precondition', 'This account has independent platform access.');
  }
  if (profile?.uid && profile.uid !== teacher.uid) {
    throw new HttpsError('failed-precondition', 'The teacher account identity does not match.');
  }
}

function removeTeacherAssignmentFromProfile(profile, teacherId, authTeacherId) {
  if (!profile || (profile.teacherId && profile.teacherId !== teacherId) ||
      (!profile.teacherId && authTeacherId && authTeacherId !== teacherId)) return null;
  const roles = Array.isArray(profile.roles)
    ? profile.roles.filter(role => typeof role !== 'string' || role.toLowerCase() !== 'teacher')
    : null;
  return {
    teacherId: FieldValue.delete(),
    isTeacher: FieldValue.delete(),
    ...(typeof profile.role === 'string' && profile.role.toLowerCase() === 'teacher' ? { role: 'student' } : {}),
    ...(roles && roles.length !== profile.roles.length ? { roles } : {}),
    updatedAt: FieldValue.serverTimestamp(),
  };
}

function teacherRemovalMatchesApplication(application, teacher, teacherId) {
  if (application?.status !== 'approved' || (application.uid && application.uid !== teacher.uid)) return false;
  if (application.teacherId) return application.teacherId === teacherId;
  const email = normalizeEmail(teacher.email);
  return Boolean(email) && normalizeEmail(application.email) === email &&
    teacherId === `teacher-${hashToken(email).slice(0, 32)}`;
}

exports.deleteTeacher = onCall({ timeoutSeconds: 30 }, async request => {
  await requirePlatformAdmin(request);
  const teacherId = request.data?.teacherId;
  if (typeof teacherId !== 'string' || !teacherId || teacherId.includes('/')) {
    throw new HttpsError('invalid-argument', 'Specify the teacher to remove.');
  }

  const ref = db.doc(`teachers/${teacherId}`);
  const initial = (await ref.get()).data();
  if (!initial) throw new HttpsError('not-found', 'Teacher not found.');
  if (initial.uid != null && (typeof initial.uid !== 'string' || !initial.uid || initial.uid.includes('/'))) {
    throw new HttpsError('failed-precondition', 'The teacher account identity does not match.');
  }

  const profileRef = initial.uid ? db.doc(`users/${initial.uid}`) : null;
  const applicationRef = initial.uid ? db.doc(`teacherApplications/${initial.uid}`) : null;
  const account = await getTeacherRemovalAccount(initial.uid);
  const operationId = crypto.randomUUID();
  const profileAtStart = await db.runTransaction(async transaction => {
    const [snapshot, invitations, profileSnapshot] = await Promise.all([
      transaction.get(ref), transaction.get(teacherInvitationsFor(teacherId)),
      profileRef ? transaction.get(profileRef) : null,
    ]);
    const teacher = snapshot.data();
    if (!teacher) throw new HttpsError('not-found', 'Teacher not found.');
    if (teacher.uid !== initial.uid || normalizeEmail(teacher.email) !== normalizeEmail(initial.email)) {
      throw new HttpsError('failed-precondition', 'The teacher account identity has changed. Refresh before retrying.');
    }
    const profile = profileSnapshot?.data();
    assertTeacherRemovalTarget(teacher, profile, account, request.auth);
    if (teacher.accessOperationUntil?.toMillis() > Date.now() ||
        !['active', 'revoked', 'pending', 'removing'].includes(teacher.status)) {
      throw new HttpsError('failed-precondition', 'Teacher access is being changed. Try again shortly.');
    }
    assertNoTeacherAcceptance(invitations);
    transaction.update(ref, {
      status: 'removing', ...teacherAccessLease(operationId), updatedAt: FieldValue.serverTimestamp(),
    });
    updatePendingTeacherInvitations(transaction, invitations, 'revoked');
    return profile;
  });

  try {
    const currentAccount = await getTeacherRemovalAccount(initial.uid);
    const claims = { ...(currentAccount?.customClaims || {}) };
    assertTeacherRemovalTarget(initial, profileAtStart, currentAccount, request.auth);
    const authTeacherId = claims.teacherId;
    if (currentAccount && (authTeacherId === teacherId ||
        (!authTeacherId && (!profileAtStart?.teacherId || profileAtStart.teacherId === teacherId))) &&
        (Object.hasOwn(claims, 'teacher') || Object.hasOwn(claims, 'teacherId'))) {
      assertTeacherAccessLease((await ref.get()).data(), operationId);
      delete claims.teacher;
      delete claims.teacherId;
      try {
        await getAuth().setCustomUserClaims(initial.uid, claims);
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
      }
    }

    await db.runTransaction(async transaction => {
      const [snapshot, profileSnapshot, applicationSnapshot] = await Promise.all([
        transaction.get(ref), profileRef ? transaction.get(profileRef) : null,
        applicationRef ? transaction.get(applicationRef) : null,
      ]);
      const teacher = snapshot.data();
      assertTeacherAccessLease(teacher, operationId);
      const profile = profileSnapshot?.data();
      assertTeacherRemovalTarget(teacher, profile, currentAccount, request.auth);
      const updates = removeTeacherAssignmentFromProfile(profile, teacherId, authTeacherId);
      if (updates) transaction.update(profileRef, updates);
      if (teacherRemovalMatchesApplication(applicationSnapshot?.data(), teacher, teacherId)) {
        transaction.update(applicationRef, {
          status: 'revoked', revokedAt: FieldValue.serverTimestamp(), revokedBy: request.auth.uid,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      transaction.delete(ref);
    });
  } catch (error) {
    await releaseTeacherAccessLease(ref, operationId).catch(() => {});
    throw error;
  }

  return { ok: true };
});

exports.getTeacherInvitation=onCall(async request=>{const token=String(request.data?.token||'');if(token.length<32)throw new HttpsError('invalid-argument','Invalid invitation.');const snap=await db.doc(`teacherInvitations/${hashToken(token)}`).get();if(!snap.exists)throw new HttpsError('not-found','Invitation not found.');const invite=snap.data();if(invite.status!=='pending'||invite.expiresAt.toMillis()<Date.now())throw new HttpsError('failed-precondition','Invitation expired or already used.');const teacher=await db.doc(`teachers/${invite.teacherId}`).get();if(!teacher.exists||teacher.data().status!=='pending')throw new HttpsError('failed-precondition','Invitation is no longer active.');const t=teacher.data();return{name:t.name,email:t.email,courses:t.courses,subjectsByCourse:t.subjectsByCourse,expiresAt:invite.expiresAt.toDate().toISOString()}});
exports.acceptTeacherInvitation=onCall(async request=>{if(!request.auth)throw new HttpsError('unauthenticated','Sign in with the invited email first.');const token=String(request.data?.token||''),hash=hashToken(token),inviteRef=db.doc(`teacherInvitations/${hash}`),email=normalizeEmail(request.auth.token.email);let teacherId;await db.runTransaction(async transaction=>{const inviteSnap=await transaction.get(inviteRef);if(!inviteSnap.exists)throw new HttpsError('not-found','Invitation not found.');const invite=inviteSnap.data();if(invite.status!=='pending'||invite.expiresAt.toMillis()<Date.now())throw new HttpsError('failed-precondition','Invitation expired or already used.');if(email!==normalizeEmail(invite.email))throw new HttpsError('permission-denied','Sign in with the invited email.');teacherId=invite.teacherId;const teacherRef=db.doc(`teachers/${teacherId}`),teacherSnap=await transaction.get(teacherRef);if(!teacherSnap.exists||teacherSnap.data().status!=='pending'||teacherAccessBusy(teacherSnap.data()))throw new HttpsError('failed-precondition','Invitation is no longer active.');transaction.update(inviteRef,{status:'accepting',acceptingBy:request.auth.uid,updatedAt:FieldValue.serverTimestamp()})});try{const current=await getAuth().getUser(request.auth.uid);await getAuth().setCustomUserClaims(request.auth.uid,{...(current.customClaims||{}),teacher:true,teacherId});const batch=db.batch();batch.update(inviteRef,{status:'accepted',acceptedAt:FieldValue.serverTimestamp(),acceptedBy:request.auth.uid,acceptingBy:FieldValue.delete()});batch.update(db.doc(`teachers/${teacherId}`),{uid:request.auth.uid,status:'active',acceptedAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});batch.set(db.doc(`users/${request.auth.uid}`),{uid:request.auth.uid,email,isTeacher:true,teacherId,role:'teacher',updatedAt:FieldValue.serverTimestamp()},{merge:true});await batch.commit();return{ok:true,teacherId}}catch(error){await db.runTransaction(async transaction=>{const current=await transaction.get(inviteRef);if(current.exists&&current.data().status==='accepting'&&current.data().acceptingBy===request.auth.uid)transaction.update(inviteRef,{status:'pending',acceptingBy:FieldValue.delete(),updatedAt:FieldValue.serverTimestamp()})}).catch(()=>{});throw error}});

// General teacher application links authorize requests only. They never grant privileges.
exports.createTeacherApplicationLink=onCall(async request=>{await requirePlatformAdmin(request);const rawDays=Number(request.data?.expiresInDays||7),expiresInDays=Math.min(90,Math.max(1,Number.isFinite(rawDays)?Math.floor(rawDays):7));const rawMax=request.data?.maxApplications,maxApplications=rawMax==null||rawMax===''?null:Math.min(1000,Math.max(1,Math.floor(Number(rawMax))));if(rawMax!=null&&rawMax!==''&&!Number.isFinite(Number(rawMax)))throw new HttpsError('invalid-argument','Invalid application limit.');const token=crypto.randomBytes(32).toString('base64url'),tokenHash=hashToken(token),expiresAt=Timestamp.fromMillis(Date.now()+expiresInDays*24*60*60*1000),ref=db.doc(`teacherApplicationLinks/${tokenHash}`);await ref.create({status:'active',expiresAt,maxApplications,applicationCount:0,createdAt:FieldValue.serverTimestamp(),createdBy:request.auth.uid});return{linkId:tokenHash,expiresAt:expiresAt.toDate().toISOString(),maxApplications,invitationUrl:teacherApplicationUrl(token)}});
exports.revokeTeacherApplicationLink=onCall(async request=>{await requirePlatformAdmin(request);const linkId=String(request.data?.linkId||'');if(!/^[a-f0-9]{64}$/.test(linkId))throw new HttpsError('invalid-argument','Invalid link.');const ref=db.doc(`teacherApplicationLinks/${linkId}`),snap=await ref.get();if(!snap.exists)throw new HttpsError('not-found','Link not found.');await ref.update({status:'revoked',revokedAt:FieldValue.serverTimestamp(),revokedBy:request.auth.uid});return{ok:true}});
function missingLinkDuringDeletion(error) {
  return error?.code === 5 || error?.code === 9;
}

exports.deleteTeacherApplicationLinks = onCall(async request => {
  await requirePlatformAdmin(request);
  const { linkId, all } = request.data || {};
  const links = db.collection('teacherApplicationLinks');

  if (all === undefined && typeof linkId === 'string' && /^[a-f0-9]{64}$/.test(linkId)) {
    const ref = links.doc(linkId);
    try {
      await ref.delete({ exists: true });
      return { deletedCount: 1 };
    } catch (error) {
      if (missingLinkDuringDeletion(error)) return { deletedCount: 0 };
      throw error;
    }
  }
  if (all !== true || linkId !== undefined) {
    throw new HttpsError('invalid-argument', 'Specify one link or explicitly request deletion of all links.');
  }

  const snapshot = await links.select().get();
  if (snapshot.empty) return { deletedCount: 0 };

  const writer = db.bulkWriter();
  const deletions = Promise.allSettled(snapshot.docs.map(doc => writer.delete(doc.ref, { exists: true })));
  await writer.close();
  const results = await deletions;
  if (results.some(result => result.status === 'rejected' && !missingLinkDuringDeletion(result.reason))) {
    throw new HttpsError('internal', 'Some invitation links could not be deleted.');
  }
  return { deletedCount: results.filter(result => result.status === 'fulfilled').length };
});

exports.listTeacherApplicationLinks=onCall(async request=>{await requirePlatformAdmin(request);const snap=await db.collection('teacherApplicationLinks').orderBy('createdAt','desc').limit(50).get();return{links:snap.docs.map(d=>{const x=d.data();return{id:d.id,status:x.status,createdAt:iso(x.createdAt),expiresAt:iso(x.expiresAt),maxApplications:x.maxApplications??null,applicationCount:Number(x.applicationCount||0)}})}});
exports.getTeacherApplicationLink=onCall(async request=>{const token=String(request.data?.token||'');if(token.length<32)throw new HttpsError('invalid-argument','Invalid link.');const snap=await db.doc(`teacherApplicationLinks/${hashToken(token)}`).get();if(!snap.exists)throw new HttpsError('not-found','Link not found.');const x=snap.data(),expired=!x.expiresAt||x.expiresAt.toMillis()<Date.now(),full=x.maxApplications!=null&&Number(x.applicationCount||0)>=Number(x.maxApplications);return{available:x.status==='active'&&!expired&&!full,status:x.status,expiresAt:iso(x.expiresAt),full}});

function teacherApplicationLinkError(link) {
  if (!link) return new HttpsError('not-found', 'Invitation link not found.');
  if (link.status !== 'active' || !link.expiresAt || link.expiresAt.toMillis() < Date.now()) {
    return new HttpsError('failed-precondition', 'Invitation link expired or revoked.');
  }
  if (link.maxApplications != null && Number(link.applicationCount || 0) >= Number(link.maxApplications)) {
    return new HttpsError('resource-exhausted', 'Application limit reached.');
  }
  return null;
}

async function teacherApplicationStatus(application, uid, read) {
  if (application.status !== 'approved') return application.status;
  const storedTeacherId = application.teacherId;
  const email = normalizeEmail(application.email);
  const teacherId = typeof storedTeacherId === 'string' && storedTeacherId && !storedTeacherId.includes('/')
    ? storedTeacherId
    : email && `teacher-${hashToken(email).slice(0, 32)}`;
  if (!teacherId) return application.status;
  const snapshot = await read(db.doc(`teachers/${teacherId}`));
  const teacher = snapshot.data();
  return teacher?.uid === uid && teacher.status === 'revoked' ? 'revoked' : application.status;
}

function mayReapplyForTeacherAccess(application, status, uid, linkId, link) {
  if (!['rejected', 'revoked'].includes(status) || (application.uid && application.uid !== uid)) return false;
  if (application.linkId) return application.linkId !== linkId;
  // A link created after a legacy application could not have been used for that application.
  return link.createdAt?.toMillis?.() > application.submittedAt?.toMillis?.();
}

exports.submitTeacherApplication = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');

  const token = String(request.data?.token || '');
  const email = normalizeEmail(request.auth.token.email);
  const data = validateTeacherCourses({ name: request.data?.name, email, courses: request.data?.courses });
  const linkRef = db.doc(`teacherApplicationLinks/${hashToken(token)}`);
  const applicationRef = db.doc(`teacherApplications/${request.auth.uid}`);

  await db.runTransaction(async transaction => {
    const [linkSnap, applicationSnap] = await Promise.all([transaction.get(linkRef), transaction.get(applicationRef)]);
    const link = linkSnap.data();
    const linkError = teacherApplicationLinkError(link);
    if (linkError) throw linkError;

    const application = applicationSnap.data();
    if (application) {
      const status = await teacherApplicationStatus(application, request.auth.uid, ref => transaction.get(ref));
      if (!mayReapplyForTeacherAccess(application, status, request.auth.uid, linkRef.id, link)) {
        throw new HttpsError('already-exists', 'An application already exists for this account.');
      }
    }

    transaction.set(applicationRef, {
      uid: request.auth.uid,
      ...data,
      subjectsByCourse: {},
      status: 'pending',
      linkId: linkRef.id,
      isResubmission: applicationSnap.exists,
      submittedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.update(linkRef, { applicationCount: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
  });

  return { ok: true, status: 'pending' };
});
exports.getMyTeacherApplication = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
  const uid = request.auth.uid;
  const snapshot = await db.doc(`teacherApplications/${uid}`).get();
  const application = snapshot.data();
  if (!application) return { application: null, canReapply: false };

  const status = await teacherApplicationStatus(application, uid, ref => ref.get());
  const token = request.data?.token;
  let canReapply = false;
  if (['rejected', 'revoked'].includes(status) && typeof token === 'string' && token.length >= 32) {
    const linkRef = db.doc(`teacherApplicationLinks/${hashToken(token)}`);
    const link = (await linkRef.get()).data();
    canReapply = !teacherApplicationLinkError(link) && mayReapplyForTeacherAccess(application, status, uid, linkRef.id, link);
  }

  return {
    application: {
      name: application.name, email: application.email, courses: application.courses, subjectsByCourse: application.subjectsByCourse,
      status, submittedAt: iso(application.submittedAt), reviewedAt: iso(application.reviewedAt),
    },
    canReapply,
  };
});

function teacherApplicationSubmissionVersion(application) {
  const timestamp = application.submittedAt;
  if (!Number.isInteger(timestamp?.seconds) || !Number.isInteger(timestamp?.nanoseconds)) return null;
  return `${timestamp.seconds}:${timestamp.nanoseconds}`;
}

function assertTeacherApplicationSubmissionVersion(application, requestedVersion) {
  const version = teacherApplicationSubmissionVersion(application);
  if ((application.isResubmission === true || requestedVersion !== undefined) &&
      (!version || requestedVersion !== version)) {
    throw new HttpsError('failed-precondition', 'This application has changed. Reopen it before reviewing.');
  }
  return version;
}

exports.listTeacherApplications = onCall(async request => {
  await requirePlatformAdmin(request);
  const snapshot = await db.collection('teacherApplications').orderBy('submittedAt', 'desc').limit(200).get();
  return {
    applications: snapshot.docs.map(doc => {
      const application = doc.data();
      return {
        id: doc.id, name: application.name, email: application.email, courses: application.courses || [],
        subjectsByCourse: application.subjectsByCourse || {}, status: application.status,
        submittedAt: iso(application.submittedAt), reviewedAt: iso(application.reviewedAt),
        submissionVersion: teacherApplicationSubmissionVersion(application),
      };
    }),
  };
});

exports.rejectTeacherApplication = onCall(async request => {
  await requirePlatformAdmin(request);
  const applicationId = String(request.data?.applicationId || '');
  const ref = db.doc(`teacherApplications/${applicationId}`);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const application = snapshot.data();
    if (!application) throw new HttpsError('not-found', 'Application not found.');
    if (application.status !== 'pending') {
      throw new HttpsError('failed-precondition', 'Only pending applications can be rejected.');
    }
    assertTeacherApplicationSubmissionVersion(application, request.data?.submissionVersion);
    transaction.update(ref, {
      status: 'rejected', reviewedAt: FieldValue.serverTimestamp(), reviewedBy: request.auth.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { ok: true };
});

exports.approveTeacherApplication = onCall(async request => {
  await requirePlatformAdmin(request);
  const applicationId = String(request.data?.applicationId || '');
  if (applicationId === request.auth.uid) {
    throw new HttpsError('permission-denied', 'Administrators cannot approve their own application.');
  }

  const applicationRef = db.doc(`teacherApplications/${applicationId}`);
  const initial = await applicationRef.get();
  if (!initial.exists) throw new HttpsError('not-found', 'Application not found.');
  const application = initial.data();
  const requestedVersion = request.data?.submissionVersion;
  const initialVersion = assertTeacherApplicationSubmissionVersion(application, requestedVersion);
  const data = validateTeacherCourses({ name: application.name, email: application.email, courses: request.data?.courses });
  const assignment = { ...data, accessScope: 'course', subjectsByCourse: {} };
  const teacherId = `teacher-${hashToken(data.email).slice(0, 32)}`;
  const teacherRef = db.doc(`teachers/${teacherId}`);
  const current = await getAuth().getUser(applicationId);
  if (normalizeEmail(current.email) !== data.email) {
    throw new HttpsError('failed-precondition', 'The account email no longer matches the application.');
  }

  const previousTeacher = await db.runTransaction(async transaction => {
    const [appSnap, teacherSnap] = await Promise.all([transaction.get(applicationRef), transaction.get(teacherRef)]);
    if (!appSnap.exists || appSnap.data().status !== 'pending') {
      throw new HttpsError('failed-precondition', 'Application is no longer pending.');
    }
    const pending = appSnap.data();
    if (assertTeacherApplicationSubmissionVersion(pending, requestedVersion) !== initialVersion) {
      throw new HttpsError('failed-precondition', 'This application has changed. Reopen it before reviewing.');
    }
    if (pending.uid !== applicationId || normalizeEmail(pending.email) !== data.email) {
      throw new HttpsError('failed-precondition', 'Application identity is invalid.');
    }
    const existing = teacherSnap.data();
    if (teacherAccessBusy(existing)) {
      throw new HttpsError('failed-precondition', 'Teacher access is being changed. Try again shortly.');
    }
    if (existing?.uid && existing.uid !== applicationId) {
      throw new HttpsError('already-exists', 'A different account already owns this teacher record.');
    }
    transaction.set(teacherRef, {
      ...assignment, uid: applicationId, status: 'approving', acceptedAt: null,
      updatedAt: FieldValue.serverTimestamp(), createdBy: request.auth.uid,
    }, { merge: true });
    transaction.update(applicationRef, {
      status: 'approving', approvedCourses: data.courses, approvedSubjectsByCourse: {},
      reviewedBy: request.auth.uid, updatedAt: FieldValue.serverTimestamp(),
    });
    return existing;
  });

  try {
    await getAuth().setCustomUserClaims(applicationId, { ...(current.customClaims || {}), teacher: true, teacherId });
    const batch = db.batch();
    batch.set(teacherRef, {
      ...assignment, uid: applicationId, status: 'active', acceptedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    batch.set(db.doc(`users/${applicationId}`), {
      uid: applicationId, email: data.email, isTeacher: true, teacherId, role: 'teacher',
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    batch.update(applicationRef, {
      status: 'approved', teacherId, reviewedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, teacherId };
  } catch (error) {
    await db.runTransaction(async transaction => {
      const [app, teacher] = await Promise.all([transaction.get(applicationRef), transaction.get(teacherRef)]);
      if (app.exists && app.data().status === 'approving') {
        transaction.update(applicationRef, { status: 'pending', updatedAt: FieldValue.serverTimestamp() });
      }
      if (teacher.exists && teacher.data().status === 'approving' && teacher.data().uid === applicationId) {
        if (previousTeacher) transaction.set(teacherRef, previousTeacher);
        else transaction.delete(teacherRef);
      }
    }).catch(() => {});
    throw error;
  }
});

const TEACHER_RESOURCE_COLLECTIONS=new Set(['exams','courseMaterials','examAssignments']);
function resourceSubject(data){const category=String(data.category||'').toLowerCase(),slug=String(data.instrumentSlug||'');if(category==='teorie'||data.submissionType==='theory'||slug.endsWith('-teorie'))return'theory';if(category==='solfegiu'||slug.endsWith('-solfegiu'))return'solfegiu';return slug}
function teacherMayReadResource(teacher, data) {
  const course = String(data.course || data.courseType || '');
  if (!teacher.courses.includes(course)) return false;
  if (teacher.accessScope === 'course') {
    return ['course', 'courseType'].every(key => !Object.hasOwn(data, key) || teacher.courses.includes(data[key]));
  }
  const assigned = teacher.subjectsByCourse?.[course] || [];
  const subject = resourceSubject(data);
  return Boolean(subject) && assigned.includes(subject);
}
function callableValue(value){if(value instanceof Timestamp)return value.toDate().toISOString();if(Array.isArray(value))return value.map(callableValue);if(value&&typeof value==='object'){const clean={};for(const[key,item]of Object.entries(value))clean[key]=callableValue(item);return clean}return value}
exports.listTeacherResources=onCall(async request=>{if(!request.auth||request.auth.token.teacher!==true||typeof request.auth.token.teacherId!=='string')throw new HttpsError('permission-denied','Active teacher access required.');const collectionName=String(request.data?.collection||'');if(!TEACHER_RESOURCE_COLLECTIONS.has(collectionName))throw new HttpsError('invalid-argument','Unsupported resource collection.');const teacherSnap=await db.doc(`teachers/${request.auth.token.teacherId}`).get();if(!teacherSnap.exists)throw new HttpsError('permission-denied','Teacher assignment not found.');const teacher=teacherSnap.data();if(teacher.status!=='active'||teacher.uid!==request.auth.uid)throw new HttpsError('permission-denied','Teacher access is inactive.');const snapshot=await db.collection(collectionName).get(),rows=[];for(const document of snapshot.docs){const data=document.data();if(teacherMayReadResource(teacher,data))rows.push({id:document.id,...callableValue(data)})}return{rows}});

// Conducting repertoire: master songs are permanent; availability and
// reservations are isolated per edition. Browser clients never update counts.
const REPERTOIRE_COURSE='Dirijor';
const REPERTOIRE_LEVELS = new Set(['1', '2', '3', '4', '5', '6', '1-2', '3-4', '5-6']);
const legacyTeacherEmails=new Set(['pavlik.pirau@mail.ru','nichitapalka@gmail.com','sarkovavita@gmail.com','0607elena1999@gmail.com','akkordion0404@gmail.com','pavelmanaf0@gmail.com','meradji.ser09@gmail.com','costas.christina95@gmail.com','sharkov.oleg@internet.ru','evelino4ka.069@gmail.com','stefankoalina9@gmail.com','leshnevskaya.05@mail.ru']);
function repertoireLevel(value) {
  const level = String(value || '').trim()
    .replace(/^(?:Sesia|Curs)\s*/i, '')
    .replace(/\s*\([^)]*\)$/, '')
    .replace(/\s*[-–]\s*/g, '-');
  return REPERTOIRE_LEVELS.has(level) ? level : '';
}

function repertoireLevelIncludes(audience, level) {
  const scope = repertoireLevel(audience);
  return Boolean(scope && level) && (scope === level || scope.split('-').includes(level));
}

function isConductingEnrollment(row) {
  return String(row.courseType || row.course || row.selectedCourse || '').toLowerCase().includes('dirijor');
}

function enrollmentRepertoireLevel(row) {
  const levels = [row.courseLevel, row.currentCourseLevel, row.session, row.group, row.studentGroup].map(repertoireLevel);
  return levels.find((level) => level.length === 1) || levels.find(Boolean)
    || repertoireLevel(row.previousCourseLevel || row.previousCourseLevelLabel);
}

function repertoireId(value,label){const clean=String(value||'').trim();if(!/^[a-zA-Z0-9._-]{2,100}$/.test(clean))throw new HttpsError('invalid-argument',`${label} is invalid.`);return clean}
async function requireDirijorStaff(request){if(!request.auth)throw new HttpsError('unauthenticated','Authentication required.');try{await requirePlatformAdmin(request);return}catch(error){if(error.code!=='permission-denied')throw error}if(legacyTeacherEmails.has(normalizeEmail(request.auth.token.email)))return;if(request.auth.token.teacher===true&&typeof request.auth.token.teacherId==='string'){const snap=await db.doc(`teachers/${request.auth.token.teacherId}`).get(),teacher=snap.data();if(snap.exists&&teacher.status==='active'&&teacher.uid===request.auth.uid&&Array.isArray(teacher.courses)&&teacher.courses.includes(REPERTOIRE_COURSE))return}throw new HttpsError('permission-denied','Dirijor administrator access required.')}
async function currentEdition(transaction) {
  const read = (path) => transaction ? transaction.get(db.doc(path)) : db.doc(path).get();
  const settings = await read('repertoireSettings/Dirijor');
  const editionId = settings.data()?.currentEditionId;
  if (!editionId) return null;
  const edition = await read(`repertoireEditions/${editionId}`);
  return edition.exists ? { ...edition.data(), id: edition.id } : null;
}
async function findStudentRegistration(request, matchesCourse, transaction) {
  const registrations = db.collection('registrations');
  const read = (query) => transaction ? transaction.get(query) : query.get();
  const findOwned = (snapshot) => snapshot.docs
    .map((document) => ({ ...document.data(), id: document.id }))
    .find((row) => matchesCourse(row) && ownsRegistration(row, request.auth));
  const byUser = findOwned(await read(registrations.where('userId', '==', request.auth.uid)));
  if (byUser) return byUser;

  const email = normalizeEmail(request.auth.token.email);
  if (email && request.auth.token.email_verified === true) {
    return findOwned(await read(registrations.where('email', '==', email))) || null;
  }
  return null;
}

async function studentEnrollment(request) {
  const enrollment = await findStudentRegistration(request, isConductingEnrollment);
  return enrollment ? { ...enrollment, level: enrollmentRepertoireLevel(enrollment) || null } : null;
}

function findConductingVocalEnrollment(request, transaction) {
  return findStudentRegistration(request, (row) =>
    normalizeRegistrationCourse(row.courseType || row.course || row.selectedCourse) === REPERTOIRE_COURSE, transaction);
}

Object.assign(exports, createConductingVocalTeacherCallables(db, requirePlatformAdmin, findConductingVocalEnrollment));

function repertoireActor(request, required = false) {
  if (request.auth) return request.auth.uid;
  const token = request.data?.guestToken;
  if (token == null) {
    if (required) throw new HttpsError('unauthenticated', 'A browser key is required.');
    return null;
  }
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw new HttpsError('invalid-argument', 'Invalid browser key.');
  }
  return `guest-${hashToken(token)}`;
}

async function repertoireViewer(request, actorRequired = false) {
  const actorId = repertoireActor(request, actorRequired);
  if (!request.auth) return { actorId, staff: false, enrollment: null };
  let staff = false;
  try {
    await requireDirijorStaff(request);
    staff = true;
  } catch (error) {
    if (error.code !== 'permission-denied') throw error;
  }
  return { actorId, staff, enrollment: await studentEnrollment(request) };
}

function repertoireParticipantName(firstName, lastName) {
  const names = [firstName, lastName].map((name) => typeof name === 'string' && name.length <= 80 &&
    !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(name) ? name.trim().replace(/\s+/gu, ' ') : '');
  if (names.some((name) => !/\p{L}/u.test(name))) return null;
  return { participantFirstName: names[0], participantLastName: names[1] };
}

function savedRepertoireParticipantName(enrollment, reservation) {
  return repertoireParticipantName(enrollment?.lastName, enrollment?.firstName) ||
    repertoireParticipantName(reservation?.participantFirstName, reservation?.participantLastName);
}

function repertoireRequestedLevel(data) {
  const value = data?.requestedLevel;
  if (value == null) return null;
  const level = typeof value === 'string' && value.length <= 50 ? repertoireLevel(value) : '';
  if (!level) throw new HttpsError('invalid-argument', 'A valid repertoire level is required.');
  return level;
}

function reservationAudit(transaction,data){const ref=db.collection('repertoireReservationAudit').doc();transaction.create(ref,{course:REPERTOIRE_COURSE,...data,createdAt:FieldValue.serverTimestamp()})}

exports.activateConductingRepertoireEdition=onCall(async request=>{await requireDirijorStaff(request);const editionId=repertoireId(request.data?.editionId,'Edition'),label=String(request.data?.label||editionId).trim().slice(0,120);if(!label)throw new HttpsError('invalid-argument','Edition label is required.');const editionRef=db.doc(`repertoireEditions/${editionId}`),settingsRef=db.doc('repertoireSettings/Dirijor'),allSongs=await db.collection('repertoireSongs').get(),songs=allSongs.docs.filter(song=>song.data().course===REPERTOIRE_COURSE&&song.data().active===true);await db.runTransaction(async transaction=>{const existing=await transaction.get(editionRef);if(existing.exists)throw new HttpsError('already-exists','This course edition already exists.');transaction.create(editionRef,{course:REPERTOIRE_COURSE,label,selectionOpen:false,createdAt:FieldValue.serverTimestamp(),createdBy:request.auth.uid,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid});for(const song of songs){const data=song.data(),capacity=Math.max(1,Math.min(100,Number(data.defaultCapacity||data.capacity||3)));transaction.create(db.doc(`repertoireEditionSongs/${editionId}_${song.id}`),{course:REPERTOIRE_COURSE,editionId,songId:song.id,level:data.level,capacity,reservedCount:0,active:true,createdAt:FieldValue.serverTimestamp(),createdBy:request.auth.uid,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid})}transaction.set(settingsRef,{course:REPERTOIRE_COURSE,currentEditionId:editionId,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid},{merge:true})});return{ok:true,editionId,songCount:songs.length}});

exports.setConductingRepertoireEditionState=onCall(async request=>{await requireDirijorStaff(request);const editionId=repertoireId(request.data?.editionId,'Edition'),open=request.data?.open===true,ref=db.doc(`repertoireEditions/${editionId}`);await db.runTransaction(async transaction=>{const snap=await transaction.get(ref);if(!snap.exists||snap.data().course!==REPERTOIRE_COURSE)throw new HttpsError('not-found','Edition not found.');transaction.update(ref,{selectionOpen:open,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid});transaction.set(db.doc('repertoireSettings/Dirijor'),{course:REPERTOIRE_COURSE,currentEditionId:editionId,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid},{merge:true})});return{ok:true,editionId,selectionOpen:open}});
exports.resetConductingRepertoirePlaces=onCall(async request=>{await requireDirijorStaff(request);const edition=await currentEdition();if(!edition)throw new HttpsError('not-found','No active repertoire period exists.');const editionRef=db.doc(`repertoireEditions/${edition.id}`),songQuery=db.collection('repertoireEditionSongs').where('editionId','==',edition.id),reservationQuery=db.collection('repertoireReservations').where('editionId','==',edition.id).where('status','==','active');let songsReset=0,reservationsArchived=0;await db.runTransaction(async transaction=>{const [editionSnap,songSnapshot,reservationSnapshot]=await Promise.all([transaction.get(editionRef),transaction.get(songQuery),transaction.get(reservationQuery)]);if(!editionSnap.exists)throw new HttpsError('not-found','No active repertoire period exists.');songsReset=songSnapshot.size;reservationsArchived=reservationSnapshot.size;for(const document of songSnapshot.docs){const value=document.data();transaction.update(document.ref,{reservedCount:0,capacity:Math.max(1,Math.min(100,Number(value.capacity||3))),updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid})}for(const document of reservationSnapshot.docs){const value=document.data();transaction.update(document.ref,{status:'reset',resetAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid});reservationAudit(transaction,{editionId:edition.id,reservationId:document.id,studentId:value.studentId,registrationId:value.registrationId||null,fromSongId:value.songId,toSongId:null,action:'period-reset',actorId:request.auth.uid,actorRole:'admin'})}transaction.update(editionRef,{selectionOpen:true,lastResetAt:FieldValue.serverTimestamp(),lastResetBy:request.auth.uid,updatedAt:FieldValue.serverTimestamp(),updatedBy:request.auth.uid})});return{ok:true,editionId:edition.id,songsReset,reservationsArchived}});

function repertoireReservationCard(id, data, song = {}) {
  return {
    id,
    songId: data.songId,
    level: repertoireLevel(data.level) || repertoireLevel(song.level),
    title: song.title || data.songTitle || '',
    composer: song.composer || '',
    songNumber: song.songNumber || '',
    scoreUrl: song.scoreUrl || '',
  };
}

exports.getMyConductingRepertoire = onCall(async (request) => {
  const explicitLevel = repertoireRequestedLevel(request.data);
  const viewer = await repertoireViewer(request);
  const assignedLevel = viewer.enrollment?.level || null;
  const requestedLevel = explicitLevel || assignedLevel;
  if (!requestedLevel) throw new HttpsError('invalid-argument', 'A valid repertoire level is required.');
  const edition = await currentEdition();
  const [masterSnapshot, instanceSnapshot, reservationSnapshot] = await Promise.all([
    db.collection('repertoireSongs').where('course', '==', REPERTOIRE_COURSE).get(),
    edition ? db.collection('repertoireEditionSongs').where('editionId', '==', edition.id).get() : { docs: [] },
    edition && viewer.actorId ? db.doc(`repertoireReservations/${edition.id}_${viewer.actorId}`).get() : null,
  ]);
  const masterSongs = new Map(masterSnapshot.docs.map((document) => [document.id, document.data()]));
  const instances = new Map(instanceSnapshot.docs.map((document) => [document.data().songId, document.data()]));
  const songs = [];
  for (const [id, song] of masterSongs) {
    if (song.active === false || !repertoireLevelIncludes(song.level, requestedLevel)) continue;
    const instance = instances.get(id);
    const capacity = Number(instance?.capacity || song.defaultCapacity || 3);
    const reservedCount = Number(instance?.reservedCount || 0);
    songs.push({
      id,
      editionSongId: instance ? `${edition.id}_${id}` : null,
      level: song.level,
      title: song.title || '',
      composer: song.composer || '',
      songNumber: song.songNumber || '',
      scoreUrl: song.scoreUrl || '',
      ...((viewer.staff || viewer.enrollment) && { notes: song.notes || '' }),
      capacity,
      reservedCount,
      availablePlaces: Math.max(0, capacity - reservedCount),
      active: true,
      canReserve: instance?.active !== false && (explicitLevel != null || viewer.staff || repertoireLevelIncludes(song.level, assignedLevel)),
    });
  }

  const inAssignedCourse = repertoireLevelIncludes(assignedLevel, requestedLevel)
    || repertoireLevelIncludes(requestedLevel, assignedLevel);
  const saved = reservationSnapshot?.data();
  const ownReservation = saved?.course === REPERTOIRE_COURSE &&
    saved.studentId === viewer.actorId && saved.editionId === edition.id ? saved : null;
  let reservation = null;
  if (ownReservation?.status === 'active') {
    reservation = {
      ...repertoireReservationCard(reservationSnapshot.id, ownReservation, masterSongs.get(ownReservation.songId)),
      reservedAt: iso(ownReservation.reservedAt), updatedAt: iso(ownReservation.updatedAt),
    };
  }

  return {
    edition: edition ? { id: edition.id, label: edition.label, selectionOpen: edition.selectionOpen === true }
      : { id: null, label: 'Repertoriu permanent', selectionOpen: false },
    level: requestedLevel,
    // Old links can still request a pair and use the original grouped response.
    assignedLevel: requestedLevel.includes('-') && inAssignedCourse ? requestedLevel : assignedLevel,
    staff: viewer.staff,
    enrolled: Boolean(viewer.enrollment),
    canReserve: explicitLevel != null || viewer.staff || inAssignedCourse,
    needsName: !viewer.staff && !savedRepertoireParticipantName(viewer.enrollment, ownReservation),
    songs,
    reservation,
  };
});

function repertoireEditionSong(editionId, songId, song, snapshot) {
  return {
    course: REPERTOIRE_COURSE,
    editionId,
    songId,
    active: true,
    capacity: Number(song.defaultCapacity || 3),
    reservedCount: 0,
    ...snapshot.data(),
    level: song.level,
  };
}

function claimRepertoirePlace(transaction, snapshot, instance, actorId) {
  const updated = { level: instance.level, updatedAt: FieldValue.serverTimestamp(), updatedBy: actorId };
  if (snapshot.exists) {
    transaction.update(snapshot.ref, { ...updated, reservedCount: FieldValue.increment(1) });
  } else {
    transaction.create(snapshot.ref, {
      ...instance, reservedCount: 1, createdAt: FieldValue.serverTimestamp(), createdBy: actorId, ...updated,
    });
  }
}

exports.reserveConductingSong = onCall(async (request) => {
  const songId = repertoireId(request.data?.songId, 'Song');
  const explicitLevel = repertoireRequestedLevel(request.data);
  const { actorId, staff, enrollment } = await repertoireViewer(request, true);
  const level = explicitLevel || enrollment?.level;
  if (!level && !staff) {
    throw new HttpsError('invalid-argument', 'A valid repertoire level is required.');
  }
  const actorRole = staff ? 'staff' : request.auth ? 'student' : 'guest';
  const result = await db.runTransaction(async (transaction) => {
    const edition = await currentEdition(transaction);
    if (!edition || edition.selectionOpen !== true) throw new HttpsError('failed-precondition', 'Song selection is closed.');
    const reservationRef = db.doc(`repertoireReservations/${edition.id}_${actorId}`);
    const nextRef = db.doc(`repertoireEditionSongs/${edition.id}_${songId}`);
    const [nextSnapshot, reservationSnapshot, songSnapshot] = await Promise.all([
      transaction.get(nextRef), transaction.get(reservationRef), transaction.get(db.doc(`repertoireSongs/${songId}`)),
    ]);
    const song = songSnapshot.data();
    if (song?.course !== REPERTOIRE_COURSE || song.active === false)
      throw new HttpsError('not-found', 'Song is not available in this repertoire.');
    const next = repertoireEditionSong(edition.id, songId, song, nextSnapshot);
    const previous = reservationSnapshot.data();
    if (next.editionId !== edition.id || next.active === false)
      throw new HttpsError('permission-denied', 'Song is not available in this edition.');
    if ((explicitLevel || !staff) && !repertoireLevelIncludes(song.level, level))
      throw new HttpsError('permission-denied', 'Song is not available for the selected level.');
    if (previous && (previous.course !== REPERTOIRE_COURSE || previous.studentId !== actorId || previous.editionId !== edition.id))
      throw new HttpsError('permission-denied', 'The reservation does not belong to this participant.');
    const participantName = savedRepertoireParticipantName(enrollment, previous) ||
      repertoireParticipantName(request.data?.firstName, request.data?.lastName);
    if (!participantName && !staff && (explicitLevel || !enrollment)) {
      throw new HttpsError('invalid-argument', 'First and last names are required.');
    }
    if (previous?.status === 'active' && previous.songId === songId) {
      // Old clients could save legacy enrollments without both name fields.
      if (participantName && (!previous.participantFirstName || !previous.participantLastName)) {
        transaction.update(reservationRef, participantName);
      }
      return { editionId: edition.id, action: 'reserved', reservation: repertoireReservationCard(reservationRef.id, previous, song) };
    }
    if (Number(next.reservedCount || 0) >= Number(next.capacity || 0))
      throw new HttpsError('resource-exhausted', 'The selected song is full.');

    const action = previous?.status === 'active' ? 'changed' : 'reserved';
    if (action === 'changed') {
      const oldRef = db.doc(`repertoireEditionSongs/${edition.id}_${previous.songId}`);
      const oldSnapshot = await transaction.get(oldRef);
      if (!oldSnapshot.exists) throw new HttpsError('failed-precondition', 'The current reservation cannot be changed safely.');
      transaction.update(oldRef, { reservedCount: FieldValue.increment(-1), updatedAt: FieldValue.serverTimestamp(), updatedBy: actorId });
    }
    claimRepertoirePlace(transaction, nextSnapshot, next, actorId);
    const reservation = {
      course: REPERTOIRE_COURSE, editionId: edition.id, studentId: actorId,
      studentEmail: normalizeEmail(request.auth?.token.email),
      studentName: participantName
        ? `${participantName.participantLastName} ${participantName.participantFirstName}`
        : staff ? (request.auth.token.name || normalizeEmail(request.auth.token.email))
          : `${enrollment?.firstName || ''} ${enrollment?.lastName || enrollment?.name || ''}`.trim(),
      ...participantName,
      registrationId: enrollment?.id || null,
      level: explicitLevel || (staff ? next.level : level),
      songId, status: 'active',
      reservedAt: previous?.status === 'active' && previous.reservedAt ? previous.reservedAt : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(), updatedBy: actorId,
    };
    transaction.set(reservationRef, reservation, { merge: true });
    reservationAudit(transaction, {
      editionId: edition.id, reservationId: reservationRef.id, studentId: actorId, registrationId: enrollment?.id || null,
      fromSongId: action === 'changed' ? previous.songId : null, toSongId: songId, action,
      actorId, actorRole,
    });
    return { editionId: edition.id, action, reservation: repertoireReservationCard(reservationRef.id, reservation, song) };
  });
  return { ok: true, songId, ...result };
});

async function reservationCourse(transaction, reservation) {
  const saved = repertoireLevel(reservation.level);
  if (!saved.includes('-') || !reservation.registrationId) return saved;
  const enrollment = (await transaction.get(db.collection('registrations').doc(reservation.registrationId))).data();
  return enrollment && isConductingEnrollment(enrollment) ? enrollmentRepertoireLevel(enrollment) || saved : saved;
}

exports.adminUpdateConductingReservation = onCall(async (request) => {
  await requireDirijorStaff(request);
  const editionId = repertoireId(request.data?.editionId, 'Edition');
  const studentId = repertoireId(request.data?.studentId, 'Student');
  const action = String(request.data?.action || '');
  if (action !== 'cancel' && action !== 'reassign') throw new HttpsError('invalid-argument', 'Unsupported reservation action.');
  const newSongId = action === 'reassign' ? repertoireId(request.data?.songId, 'Song') : null;
  const reservationRef = db.doc(`repertoireReservations/${editionId}_${studentId}`);
  const actorId = request.auth.uid;

  await db.runTransaction(async (transaction) => {
    const reservation = (await transaction.get(reservationRef)).data();
    if (reservation?.status !== 'active') throw new HttpsError('not-found', 'Active reservation not found.');
    const oldRef = db.doc(`repertoireEditionSongs/${editionId}_${reservation.songId}`);
    if (!(await transaction.get(oldRef)).exists) throw new HttpsError('failed-precondition', 'Current capacity record is missing.');
    const updated = { updatedAt: FieldValue.serverTimestamp(), updatedBy: actorId };
    const audit = { editionId, reservationId: reservationRef.id, studentId, fromSongId: reservation.songId, actorId, actorRole: 'admin' };

    if (action === 'cancel') {
      transaction.update(oldRef, { reservedCount: FieldValue.increment(-1), ...updated });
      transaction.update(reservationRef, { status: 'cancelled', cancelledAt: FieldValue.serverTimestamp(), ...updated });
      reservationAudit(transaction, { ...audit, toSongId: null, action: 'cancelled' });
      return;
    }
    if (newSongId === reservation.songId) return;

    const [nextSnapshot, songSnapshot, studentLevel] = await Promise.all([
      transaction.get(db.doc(`repertoireEditionSongs/${editionId}_${newSongId}`)),
      transaction.get(db.doc(`repertoireSongs/${newSongId}`)),
      reservationCourse(transaction, reservation),
    ]);
    const song = songSnapshot.data();
    if (song?.course !== REPERTOIRE_COURSE || song.active === false)
      throw new HttpsError('not-found', 'New song is not active in this edition.');
    const next = repertoireEditionSong(editionId, newSongId, song, nextSnapshot);
    if (next.editionId !== editionId || next.active === false || !repertoireLevelIncludes(song.level, studentLevel))
      throw new HttpsError('failed-precondition', 'New song is not eligible for this student.');
    if (Number(next.reservedCount || 0) >= Number(next.capacity || 0))
      throw new HttpsError('resource-exhausted', 'The selected song is full.');

    transaction.update(oldRef, { reservedCount: FieldValue.increment(-1), ...updated });
    claimRepertoirePlace(transaction, nextSnapshot, next, actorId);
    transaction.update(reservationRef, { songId: newSongId, level: studentLevel, ...updated });
    reservationAudit(transaction, { ...audit, toSongId: newSongId, action: 'reassigned' });
  });
  return { ok: true, editionId, studentId, action };
});

exports.deleteConductingRepertoireSong = onCall(async (request) => {
  await requireDirijorStaff(request);
  const songId = repertoireId(request.data?.songId, 'Song');
  const songRef = db.doc(`repertoireSongs/${songId}`);
  await db.runTransaction(async (transaction) => {
    const [song, instances, reservations] = await Promise.all([
      transaction.get(songRef),
      transaction.get(db.collection('repertoireEditionSongs').where('songId', '==', songId)),
      transaction.get(db.collection('repertoireReservations').where('songId', '==', songId)),
    ]);
    if (!song.exists || song.data().course !== REPERTOIRE_COURSE)
      throw new HttpsError('not-found', 'Cântarea nu a fost găsită.');
    if (reservations.docs.some((reservation) => reservation.data().status === 'active'))
      throw new HttpsError('failed-precondition', 'Cântarea are repartizări și nu poate fi ștearsă.');
    transaction.delete(songRef);
    for (const instance of instances.docs) transaction.delete(instance.ref);
  });
  return {ok: true};
});

exports.cancelMyConductingSong = onCall(async (request) => {
  const actorId = repertoireActor(request, true);
  await db.runTransaction(async (transaction) => {
    const edition = await currentEdition(transaction);
    if (!edition) throw new HttpsError('not-found', 'Nu există o ediție activă.');
    const reservationRef = db.doc(`repertoireReservations/${edition.id}_${actorId}`);
    const reservationSnap = await transaction.get(reservationRef);
    if (!reservationSnap.exists || reservationSnap.data().status !== 'active')
      throw new HttpsError('not-found', 'Nu există o alegere activă de anulat.');
    const reservation = reservationSnap.data();
    if (reservation.course !== REPERTOIRE_COURSE || reservation.studentId !== actorId || reservation.editionId !== edition.id)
      throw new HttpsError('permission-denied', 'Alegerea nu îți aparține.');
    const instanceRef = db.doc(`repertoireEditionSongs/${edition.id}_${reservation.songId}`);
    const instanceSnap = await transaction.get(instanceRef);
    if (!instanceSnap.exists || instanceSnap.data().course !== REPERTOIRE_COURSE || Number(instanceSnap.data().reservedCount || 0) < 1)
      throw new HttpsError('failed-precondition', 'Locurile acestei cântări trebuie verificate de administrator.');
    transaction.update(instanceRef, {
      reservedCount: FieldValue.increment(-1),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actorId,
    });
    transaction.update(reservationRef, {
      status: 'cancelled',
      cancelledAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actorId,
    });
    reservationAudit(transaction, {
      editionId: edition.id,
      reservationId: reservationRef.id,
      studentId: actorId,
      registrationId: reservation.registrationId || null,
      fromSongId: reservation.songId,
      toSongId: null,
      action: 'student-cancelled',
      actorId,
      actorRole: request.auth ? 'student' : 'guest',
    });
  });
  return {ok: true};
});
