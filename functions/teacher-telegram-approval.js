const { createHash, randomUUID } = require('node:crypto');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { error: logError } = require('firebase-functions/logger');
const { publicSiteOrigin } = require('./invitation-url');

const LEASE_DURATION_MS = 60_000;
const TELEGRAM_TIMEOUT_MS = 10_000;

function timestampVersion(value) {
  if (!Number.isInteger(value?.seconds) || !Number.isInteger(value?.nanoseconds)) return null;
  return `${value.seconds}:${value.nanoseconds}`;
}

function approvalVersion(application) {
  if (application?.status !== 'approved') return null;
  const submittedAt = timestampVersion(application.submittedAt);
  if (!submittedAt) return null;
  return JSON.stringify([submittedAt, timestampVersion(application.reviewedAt)]);
}

function pairingVersion(subscription) {
  if (typeof subscription?.chatId !== 'string' || !/^[1-9]\d{0,19}$/.test(subscription.chatId)) return null;
  const linkedAt = timestampVersion(subscription.linkedAt);
  if (!linkedAt || typeof subscription.submissionVersion !== 'string') return null;
  return createHash('sha256')
    .update(JSON.stringify([subscription.chatId, linkedAt, subscription.submissionVersion]))
    .digest('hex');
}

async function sendApprovalMessage(fetchMessage, botToken, chatId) {
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(botToken)) return 'invalid_configuration';
  const loginUrl = new URL('/login.html', publicSiteOrigin());
  loginUrl.searchParams.set('redirect', 'admin.html');

  let response;
  try {
    response = await fetchMessage(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: 'Cererea ta de acces ca profesor a fost aprobată.',
        reply_markup: { inline_keyboard: [[{ text: 'Deschide panoul', url: loginUrl.href }]] },
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });
  } catch {
    throw new Error('Telegram approval notification request failed.');
  }

  const result = await response.json().catch(() => null);
  if (response.ok && result?.ok === true) return null;

  const status = Number.isInteger(result?.error_code) ? result.error_code : response.status;
  if (status >= 400 && status < 500 && status !== 408 && status !== 429) return status;
  throw new Error(`Telegram approval notification returned a retryable response (${status}).`);
}

function createTeacherTelegramApprovalHandlers(db, botTokenSecret, fetchMessage = fetch) {
  async function deliver(uid, { expectedApproval, expectedPairing }) {
    const applicationRef = db.doc(`teacherApplications/${uid}`);
    const subscriptionRef = db.doc(`teacherTelegramSubscriptions/${uid}`);
    const attempt = randomUUID();
    const claim = await db.runTransaction(async transaction => {
      const [applicationSnapshot, subscriptionSnapshot] = await Promise.all([
        transaction.get(applicationRef),
        transaction.get(subscriptionRef),
      ]);
      const application = applicationSnapshot.data();
      const subscription = subscriptionSnapshot.data();
      const approval = approvalVersion(application);
      const pairing = pairingVersion(subscription);
      if (!approval || !pairing || (application.uid && application.uid !== uid) ||
          subscription.submissionVersion !== timestampVersion(application.submittedAt) ||
          (expectedApproval && expectedApproval !== approval) ||
          (expectedPairing && expectedPairing !== pairing)) return null;

      const teacherId = application.teacherId;
      if (typeof teacherId !== 'string' || !teacherId || teacherId.includes('/')) return null;
      const deliveryId = createHash('sha256').update(JSON.stringify([uid, approval])).digest('hex');
      const deliveryRef = db.doc(`teacherTelegramApprovalDeliveries/${deliveryId}`);
      const [teacherSnapshot, deliverySnapshot] = await Promise.all([
        transaction.get(db.doc(`teachers/${teacherId}`)),
        transaction.get(deliveryRef),
      ]);
      const teacher = teacherSnapshot.data();
      if (teacher?.status !== 'active' || teacher.uid !== uid || teacher.removedAt) return null;

      const delivery = deliverySnapshot.data();
      if (delivery?.status === 'sent' || (delivery?.status === 'failed' && delivery.pairing === pairing)) return null;
      const now = Date.now();
      if (delivery?.leaseUntil?.toMillis() > now) throw new Error('Telegram approval notification is already being sent.');
      transaction.set(deliveryRef, {
        status: 'sending', attempt, pairing, leaseUntil: Timestamp.fromMillis(now + LEASE_DURATION_MS),
      });
      return { deliveryRef, pairing, chatId: subscription.chatId };
    });
    if (!claim) return;

    const finish = status => db.runTransaction(async transaction => {
      const snapshot = await transaction.get(claim.deliveryRef);
      if (snapshot.data()?.attempt !== attempt) return;
      transaction.set(claim.deliveryRef, { status, pairing: claim.pairing, updatedAt: FieldValue.serverTimestamp() });
    });

    let rejection;
    try {
      rejection = await sendApprovalMessage(fetchMessage, botTokenSecret.value().trim(), claim.chatId);
    } catch (error) {
      await finish('retrying');
      throw error;
    }
    if (rejection !== null) {
      await finish('failed');
      logError('Telegram rejected the teacher approval notification.', { telegramStatus: rejection });
      return;
    }
    await finish('sent');
  }

  return {
    async onApplicationWritten(event) {
      const approval = approvalVersion(event.data?.after?.data());
      if (!approval || approval === approvalVersion(event.data?.before?.data())) return;
      await deliver(event.params.applicationId, { expectedApproval: approval });
    },
    async onSubscriptionWritten(event) {
      const pairing = pairingVersion(event.data?.after?.data());
      if (!pairing || pairing === pairingVersion(event.data?.before?.data())) return;
      await deliver(event.params.uid, { expectedPairing: pairing });
    },
  };
}

module.exports = { createTeacherTelegramApprovalHandlers };
