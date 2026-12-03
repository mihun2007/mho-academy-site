const { onCall, onRequest } = require('firebase-functions/v2/https');
const { onDocumentCreated, onDocumentUpdated, onDocumentWrittenWithAuthContext } = require('firebase-functions/v2/firestore');
const logger = require('firebase-functions/logger');
const { defineSecret } = require('firebase-functions/params');
const { getAuth } = require('firebase-admin/auth');
const {
  BOT_USERNAME,
  createStudentTelegramPairing,
  createStudentTelegramBroadcasts,
  createTelegramTransport,
} = require('./student-telegram');
const { createStudentTelegramStaffAccess } = require('./student-telegram-access');
const {
  createStudentTelegramDeliveryHandlers,
  isStudentTelegramPublicationOpen,
} = require('./student-telegram-delivery');

const token = defineSecret('STUDENT_TELEGRAM_BOT_TOKEN');
const webhookSecret = defineSecret('STUDENT_TELEGRAM_WEBHOOK_SECRET');
const region = 'europe-west1';
const deliveryOptions = { region, secrets: [token], retry: true, timeoutSeconds: 480, maxInstances: 3 };
const broadcastOptions = { timeoutSeconds: 60 };

function createStudentTelegramFunctions(db, auth = getAuth()) {
  async function getConfig() {
    const snapshot = await db.doc('studentTelegramConfiguration/current').get();
    const username = snapshot.get('username');
    return { username, enabled: snapshot.get('enabled') === true && typeof username === 'string' && BOT_USERNAME.test(username) };
  }
  const send = createTelegramTransport(() => token.value());
  const delivery = createStudentTelegramDeliveryHandlers(db, send, { auth });
  const getStaffAccess = createStudentTelegramStaffAccess(db, auth);
  const pairing = createStudentTelegramPairing(db, { getConfig, getWebhookSecret: () => webhookSecret.value() });
  const broadcasts = createStudentTelegramBroadcasts(db, {
    getConfig,
    getStaffAccess,
    resolveAudience: delivery.resolveAudience,
    dispatch: delivery.dispatch,
  });

  // The sources below authorize publication in Firestore rules or in their server-side writers.
  // Eventarc authentication metadata is not an additional login check.
  const published = (collection) => onDocumentWrittenWithAuthContext(
    { ...deliveryOptions, document: `${collection}/{documentId}` },
    async (event) => {
      const after = event.data?.after;
      if (!isStudentTelegramPublicationOpen(collection, after?.data()) ||
        isStudentTelegramPublicationOpen(collection, event.data?.before?.data()) ||
        !(await getConfig()).enabled) return;
      const outcome = await delivery.published(collection, { ...event, data: after });
      if (outcome) logger.info('Student Telegram publication processed', { collection, ...outcome });
    },
  );

  return {
    getStudentTelegramSettings: onCall(pairing.settings),
    createStudentTelegramLink: onCall(pairing.createLink),
    disconnectStudentTelegram: onCall(pairing.disconnect),
    studentTelegramWebhook: onRequest({ region, invoker: 'public', secrets: [webhookSecret] }, pairing.webhook),
    getStudentTelegramBroadcastAccess: onCall(broadcastOptions, (request) => getStaffAccess(request.auth?.uid)),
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
    notifyStudentTelegramGallery: published('gallery'),
    notifyStudentTelegramVocalTeacher: published('conductingVocalTeachers'),
    notifyStudentTelegramRepertoireSong: published('repertoireSongs'),
    notifyStudentTelegramRepertoireOpened: published('repertoireEditions'),
    notifyStudentTelegramExamResult: onDocumentUpdated(
      { ...deliveryOptions, document: 'exams/{documentId}' },
      async (event) => {
        if (!(await getConfig()).enabled) return;
        const outcome = await delivery.result(event);
        if (outcome) logger.info('Student Telegram exam result processed', outcome);
      },
    ),
  };
}

module.exports = { createStudentTelegramFunctions };
