const { onCall, onRequest } = require('firebase-functions/v2/https');
const { onDocumentCreated, onDocumentWrittenWithAuthContext } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const { getAuth } = require('firebase-admin/auth');
const {
  BOT_USERNAME,
  isStudentTelegramAdmin,
  createStudentTelegramPairing,
  createStudentTelegramBroadcasts,
  createTelegramTransport,
} = require('./student-telegram');
const { createStudentTelegramDeliveryHandlers } = require('./student-telegram-delivery');

const token = defineSecret('STUDENT_TELEGRAM_BOT_TOKEN');
const webhookSecret = defineSecret('STUDENT_TELEGRAM_WEBHOOK_SECRET');
const region = 'europe-west1';
const deliveryOptions = { region, secrets: [token], retry: true, timeoutSeconds: 480, maxInstances: 3 };
const broadcastOptions = { timeoutSeconds: 60 };
const unpublished = new Set(['draft', 'hidden', 'archived', 'pending', 'unpublished']);

function publishable(row) {
  return row && row.active !== false && row.isActive !== false && row.isPublished !== false &&
    row.published !== false && row.visible !== false && row.hidden !== true && !row.deletedAt && !row.archivedAt &&
    !unpublished.has(String(row.status || '').toLowerCase().trim());
}

async function adminPublished(event, auth) {
  if (!['app_user', 'user', 'unknown'].includes(event.authType) ||
    typeof event.authId !== 'string' || !event.authId || event.authId.length > 254) return false;
  const id = event.authId;
  try {
    const user = id.includes('@') ? await auth.getUserByEmail(id) : await auth.getUser(id);
    return !user.disabled && isStudentTelegramAdmin({
      admin: user.customClaims?.admin, email: user.email, emailVerified: user.emailVerified,
    });
  } catch (error) {
    if (['auth/user-not-found', 'auth/invalid-uid', 'auth/invalid-email'].includes(error.code)) return false;
    throw error;
  }
}

function createStudentTelegramFunctions(db, auth = getAuth()) {
  async function getConfig() {
    const snapshot = await db.doc('studentTelegramConfiguration/current').get();
    const username = snapshot.get('username');
    return { username, enabled: snapshot.get('enabled') === true && typeof username === 'string' && BOT_USERNAME.test(username) };
  }
  const send = createTelegramTransport(() => token.value());
  const delivery = createStudentTelegramDeliveryHandlers(db, send, { auth });
  const pairing = createStudentTelegramPairing(db, { getConfig, getWebhookSecret: () => webhookSecret.value() });
  const broadcasts = createStudentTelegramBroadcasts(db, {
    getConfig,
    resolveAudience: delivery.resolveAudience,
    dispatch: delivery.dispatch,
  });

  const published = (collection) => onDocumentWrittenWithAuthContext(
    { ...deliveryOptions, document: `${collection}/{documentId}` },
    async (event) => {
      const after = event.data?.after;
      if (!publishable(after?.data()) || publishable(event.data?.before?.data()) ||
        !(await getConfig()).enabled || !(await adminPublished(event, auth))) return;
      await delivery.published(collection, { ...event, data: after });
    },
  );

  return {
    getStudentTelegramSettings: onCall(pairing.settings),
    createStudentTelegramLink: onCall(pairing.createLink),
    disconnectStudentTelegram: onCall(pairing.disconnect),
    studentTelegramWebhook: onRequest({ region, invoker: 'public', secrets: [webhookSecret] }, pairing.webhook),
    previewStudentTelegramBroadcast: onCall(broadcastOptions, broadcasts.preview),
    queueStudentTelegramBroadcast: onCall(broadcastOptions, broadcasts.queue),
    deliverStudentTelegramBroadcast: onDocumentCreated(
      { ...deliveryOptions, document: 'studentTelegramBroadcasts/{broadcastId}' }, broadcasts.deliver,
    ),
    notifyStudentTelegramExamAssignment: published('examAssignments'),
    notifyStudentTelegramTheoryPaper: published('theory_exams'),
    notifyStudentTelegramMaterial: published('courseMaterials'),
    notifyStudentTelegramCourseAnnouncement: published('courseAnnouncements'),
    notifyStudentTelegramAnnouncement: published('announcements'),
    notifyStudentTelegramSeminar: published('seminars'),
  };
}

module.exports = { createStudentTelegramFunctions, adminPublished };
