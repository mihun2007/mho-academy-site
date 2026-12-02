const { createHash, randomUUID } = require('node:crypto');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { error: logError } = require('firebase-functions/logger');
const { teacherApplicationReviewUrl } = require('./invitation-url');

const LEASE_DURATION_MS = 60_000;
const TELEGRAM_TIMEOUT_MS = 10_000;

function submissionTimestamp(timestamp) {
  if (!Number.isInteger(timestamp?.seconds) || !Number.isInteger(timestamp?.nanoseconds)) return null;
  return `${timestamp.seconds}:${timestamp.nanoseconds}`;
}

async function sendTelegramMessage(fetchMessage, botToken, chatId, reviewUrl) {
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(botToken) || !/^-?\d+$/.test(chatId)) {
    return 'invalid_configuration';
  }

  let response;
  try {
    response = await fetchMessage(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: 'Ai primit o cerere nouă de acces pentru profesor.',
        reply_markup: { inline_keyboard: [[{ text: 'Vezi cererea', url: reviewUrl }]] },
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });
  } catch {
    throw new Error('Telegram notification request failed.');
  }

  const result = await response.json().catch(() => null);
  if (response.ok && result?.ok === true) return null;

  const status = Number.isInteger(result?.error_code) ? result.error_code : response.status;
  if (status >= 400 && status < 500 && status !== 408 && status !== 429) return status;
  throw new Error(`Telegram notification returned a retryable response (${status}).`);
}

function createTeacherApplicationTelegramHandler(db, botTokenSecret, chatIdSecret, fetchMessage = fetch) {
  return async event => {
    const applicationId = event.params.applicationId;
    const current = event.data?.after.data();
    const previous = event.data?.before.data();
    const submittedAt = submissionTimestamp(current?.submittedAt);
    if (current?.status !== 'pending' || !submittedAt || submittedAt === submissionTimestamp(previous?.submittedAt)) return;

    const deliveryId = createHash('sha256').update(JSON.stringify([applicationId, submittedAt])).digest('hex');
    const delivery = db.doc(`teacherApplicationTelegramDeliveries/${deliveryId}`);
    const attempt = randomUUID();
    const claimed = await db.runTransaction(async transaction => {
      const snapshot = await transaction.get(delivery);
      const state = snapshot.data();
      if (state?.status === 'sent' || state?.status === 'failed') return false;
      const now = Date.now();
      if (state?.leaseUntil?.toMillis() > now) throw new Error('Telegram notification is already being sent.');
      transaction.set(delivery, { status: 'sending', attempt, leaseUntil: Timestamp.fromMillis(now + LEASE_DURATION_MS) });
      return true;
    });
    if (!claimed) return;

    const finish = status => db.runTransaction(async transaction => {
      const snapshot = await transaction.get(delivery);
      if (snapshot.data()?.attempt !== attempt) return;
      transaction.set(delivery, { status, updatedAt: FieldValue.serverTimestamp() });
    });

    let rejection;
    try {
      rejection = await sendTelegramMessage(fetchMessage, botTokenSecret.value().trim(), chatIdSecret.value().trim(),
        teacherApplicationReviewUrl(applicationId));
    } catch (error) {
      await finish('retrying');
      throw error;
    }

    if (rejection !== null) {
      await finish('failed');
      logError('Telegram rejected the teacher access notification.', { telegramStatus: rejection });
      return;
    }
    await finish('sent');
  };
}

module.exports = { createTeacherApplicationTelegramHandler };
