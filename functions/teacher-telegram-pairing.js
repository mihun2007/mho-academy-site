const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');

const BOT_NAME = 'MHOAcademyAlertsBot';
const INTENTS = 'teacherTelegramPairingIntents';
const PAIRING_TTL_MS = 15 * 60 * 1000;
const PAIRABLE_STATUSES = new Set(['pending', 'approving', 'approved']);
const START_COMMAND = new RegExp(`^/start(?:@${BOT_NAME})?\\s+([A-Za-z0-9_-]{32})\\s*$`, 'i');
const WEBHOOK_SECRET_PATTERN = /^[A-Za-z0-9_-]{1,256}$/;

function digest(value) {
  return createHash('sha256').update(value).digest();
}

function applicationVersion(application, uid) {
  if (!PAIRABLE_STATUSES.has(application?.status) || (application.uid && application.uid !== uid)) return null;
  const timestamp = application.submittedAt;
  if (!Number.isInteger(timestamp?.seconds) || !Number.isInteger(timestamp?.nanoseconds)) return null;
  return `${timestamp.seconds}:${timestamp.nanoseconds}`;
}

function createTeacherTelegramLinkHandler(db) {
  return async request => {
    const uid = request.auth?.uid;
    if (!uid) throw new HttpsError('unauthenticated', 'Authentication required.');

    const token = randomBytes(24).toString('base64url');
    const tokenHash = digest(token).toString('hex');
    const applicationRef = db.doc(`teacherApplications/${uid}`);
    const intentRef = db.doc(`${INTENTS}/${uid}`);
    await db.runTransaction(async transaction => {
      const application = (await transaction.get(applicationRef)).data();
      const submissionVersion = applicationVersion(application, uid);
      if (!submissionVersion) {
        throw new HttpsError('failed-precondition', 'A current teacher application is required.');
      }
      transaction.set(intentRef, {
        uid, tokenHash, submissionVersion, expiresAt: Timestamp.fromMillis(Date.now() + PAIRING_TTL_MS),
      });
    });

    const url = new URL(`https://t.me/${BOT_NAME}`);
    url.searchParams.set('start', token);
    return { url: url.toString() };
  };
}

function createTeacherTelegramWebhookHandler(db, webhookSecret) {
  return async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').sendStatus(405);
      return;
    }
    const expected = webhookSecret.value();
    const supplied = request.get('X-Telegram-Bot-Api-Secret-Token');
    if (typeof expected !== 'string' || !WEBHOOK_SECRET_PATTERN.test(expected) ||
        typeof supplied !== 'string' || !WEBHOOK_SECRET_PATTERN.test(supplied) ||
        !timingSafeEqual(digest(expected), digest(supplied))) {
      response.sendStatus(403);
      return;
    }

    const message = request.body?.message;
    const id = message?.chat?.id;
    const token = typeof message?.text === 'string' ? START_COMMAND.exec(message.text)?.[1] : null;
    if (!token || message?.chat?.type !== 'private' || !Number.isSafeInteger(id) || id <= 0 ||
        message.from?.id !== id || message.from?.is_bot !== false) {
      response.sendStatus(200);
      return;
    }

    const tokenHash = digest(token).toString('hex');
    const query = db.collection(INTENTS).where('tokenHash', '==', tokenHash).limit(1);
    const chatId = String(id);
    const status = await db.runTransaction(async transaction => {
      const intents = await transaction.get(query);
      const intentDoc = intents.docs[0];
      const intent = intentDoc?.data();
      if (!intent || intent.uid !== intentDoc.id || !(intent.expiresAt?.toMillis() > Date.now())) return null;

      const applicationRef = db.doc(`teacherApplications/${intent.uid}`);
      const application = (await transaction.get(applicationRef)).data();
      const version = applicationVersion(application, intent.uid);
      if (!version || intent.submissionVersion !== version) return null;

      transaction.set(db.doc(`teacherTelegramSubscriptions/${intent.uid}`), {
        chatId, submissionVersion: version, linkedAt: FieldValue.serverTimestamp(),
      });
      transaction.delete(intentDoc.ref);
      return application.status;
    });

    if (status === 'pending' || status === 'approving') {
      response.json({
        method: 'sendMessage', chat_id: chatId,
        text: 'Telegram a fost conectat. Te anunțăm aici după aprobarea cererii.',
      });
    } else {
      response.sendStatus(200);
    }
  };
}

module.exports = { createTeacherTelegramLinkHandler, createTeacherTelegramWebhookHandler };
