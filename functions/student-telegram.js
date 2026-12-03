const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { STUDENT_TELEGRAM_COURSES } = require('./student-telegram-access');
const { normalizeRegistrationCourse, ownsRegistration } = require('./registration-identity');

const ORIGIN = 'https://scmcourse.org';
const SETTINGS_URL = `${ORIGIN}/notificari-telegram.html`;
const TOKEN_LIFETIME = 10 * 60 * 1000;
const DELIVERY_LIFETIME = 24 * 60 * 60 * 1000;
const BOT_USERNAME = /^[A-Za-z][A-Za-z0-9_]{1,28}bot$/i;
const LINK_TOKEN = /^[A-Za-z0-9_-]{32}$/;
const BOT_TOKEN = /^\d+:[A-Za-z0-9_-]{20,}$/;
const WEBHOOK_SECRET = /^[A-Za-z0-9_-]{32,256}$/;
const REQUEST_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const COURSES = new Set(STUDENT_TELEGRAM_COURSES);
const LINK_PATHS = new Set([
  '/dashboard.html', '/noutati.html', '/exam.html', '/materiale.html', '/curs.html',
  '/galerie.html', '/repertoriu-dirijor.html', '/profesori-vocal-dirijor.html',
]);
const LINK_PARAMS = new Set(['course', 'instrument', 'session', 'group', 'album']);
const INACTIVE = new Set(['archived', 'canceled', 'cancelled', 'inactive', 'deleted', 'pending', 'withdrawn', 'rejected']);

const copy = {
  ro: {
    help: 'În contul MHO, deschide Notificări Telegram și alege Conectează Telegram. Folosește /stop ca să oprești notificările.',
    settings: 'Deschide setările MHO',
    linked: 'Telegram conectat. Aici vei primi notificările pentru cursurile tale MHO.',
    stopped: 'Notificările MHO pe Telegram au fost oprite. Le poți reactiva din contul MHO.',
    invalid: 'Linkul de conectare nu mai este valabil. Deschide setările MHO și cere un link nou.',
    occupied: 'Acest chat este deja conectat la alt cont MHO. Deconectează-l înainte să continui.',
  },
  ru: {
    help: 'В аккаунте MHO откройте «Уведомления в Telegram» и нажмите «Подключить Telegram». Команда /stop отключает уведомления.',
    settings: 'Открыть настройки MHO',
    linked: 'Telegram подключён. Здесь вы будете получать уведомления о ваших курсах MHO.',
    stopped: 'Уведомления MHO в Telegram отключены. Вы можете снова включить их в аккаунте MHO.',
    invalid: 'Ссылка устарела. Откройте настройки MHO и запросите новую ссылку.',
    occupied: 'Этот чат уже привязан к другому аккаунту MHO. Сначала отключите прежнюю привязку.',
  },
};

const hash = (value) => createHash('sha256').update(value).digest('hex');
const language = (value) => /^ru(?:[-_]|$)/i.test(String(value || '')) ? 'ru' : 'ro';
const normalizedEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';
const isActive = (row) => row && row.active !== false && row.isActive !== false &&
  !INACTIVE.has(String(row.status || '').trim().toLowerCase()) &&
  COURSES.has(normalizeRegistrationCourse(row.courseType || row.course || row.selectedCourse));

function requireUser(request) {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Authentication required.');
  return request.auth;
}

async function getEnrollment(db, auth) {
  const registrations = db.collection('registrations');
  const email = auth.token.email_verified === true ? normalizedEmail(auth.token.email) : '';
  const emailHash = email ? hash(email) : null;
  const owned = await registrations.where('userId', '==', auth.uid).get();
  if (owned.docs.some((doc) => isActive(doc.data()))) return { eligible: true, emailHash };

  if (email) {
    const legacy = await registrations.where('email', '==', email).get();
    if (legacy.docs.some((doc) => ownsRegistration(doc.data(), auth) && isActive(doc.data()))) {
      return { eligible: true, emailHash };
    }
  }
  return { eligible: false };
}

function telegramResponse(res, chatId, lang, status) {
  const text = copy[lang];
  return res.json({
    method: 'sendMessage',
    chat_id: chatId,
    text: text[status],
    reply_markup: { inline_keyboard: [[{ text: text.settings, url: SETTINGS_URL }]] },
  });
}

function createStudentTelegramPairing(db, { getConfig, getWebhookSecret, now = Date.now }) {
  const subscriptions = db.collection('studentTelegramSubscriptions');
  const intents = db.collection('studentTelegramPairingIntents');
  const chats = db.collection('studentTelegramChatOwners');

  async function settings(request) {
    const auth = requireUser(request);
    const [config, subscription] = await Promise.all([getConfig(), subscriptions.doc(auth.uid).get()]);
    const connected = subscription.get('active') === true;
    const eligible = config.enabled && (connected || (await getEnrollment(db, auth)).eligible);
    return { available: eligible, connected };
  }

  async function createLink(request) {
    const auth = requireUser(request);
    const config = await getConfig();
    if (!config.enabled || !BOT_USERNAME.test(config.username)) {
      throw new HttpsError('failed-precondition', 'Telegram notifications are not active.');
    }
    const enrollment = await getEnrollment(db, auth);
    if (!enrollment.eligible) throw new HttpsError('permission-denied', 'A course registration is required.');
    const token = randomBytes(24).toString('base64url');
    await intents.doc(auth.uid).set({
      tokenHash: hash(token),
      language: language(request.data?.language),
      emailHash: enrollment.emailHash,
      expiresAt: Timestamp.fromMillis(now() + TOKEN_LIFETIME),
    });
    const url = new URL(`https://t.me/${config.username}`);
    url.searchParams.set('start', token);
    return { url: url.href };
  }

  async function disconnect(request) {
    const { uid } = requireUser(request);
    const subscriptionRef = subscriptions.doc(uid);
    await db.runTransaction(async (tx) => {
      const subscription = (await tx.get(subscriptionRef)).data();
      if (subscription?.chatId) {
        const owner = await tx.get(chats.doc(subscription.chatId));
        if (owner.get('uid') === uid) tx.delete(owner.ref);
      }
      tx.delete(subscriptionRef);
      tx.delete(intents.doc(uid));
    });
    return { connected: false };
  }

  async function start(chatId, token, fallbackLanguage) {
    const version = randomBytes(16).toString('hex');
    return db.runTransaction(async (tx) => {
      const query = await tx.get(intents.where('tokenHash', '==', hash(token)).limit(1));
      const intentDoc = query.docs[0];
      const intent = intentDoc?.data();
      if (!intent || !(intent.expiresAt?.toMillis() > now())) return { lang: fallbackLanguage, status: 'invalid' };
      const uid = intentDoc.id;
      const subscriptionRef = subscriptions.doc(uid);
      const chatRef = chats.doc(chatId);
      const [owner, subscription] = await tx.getAll(chatRef, subscriptionRef);
      const lang = language(intent.language);
      if (owner.exists && owner.get('uid') !== uid) return { lang, status: 'occupied' };
      const oldChatId = subscription.get('chatId');
      if (oldChatId && oldChatId !== chatId) {
        const oldOwner = await tx.get(chats.doc(oldChatId));
        if (oldOwner.get('uid') === uid) tx.delete(oldOwner.ref);
      }
      tx.set(chatRef, { uid });
      tx.set(subscriptionRef, {
        uid, chatId, language: lang, emailHash: intent.emailHash || null,
        active: true, version, linkedAt: FieldValue.serverTimestamp(),
      });
      tx.delete(intentDoc.ref);
      return { lang, status: 'linked' };
    });
  }

  async function stop(chatId, fallbackLanguage) {
    return db.runTransaction(async (tx) => {
      const owner = await tx.get(chats.doc(chatId));
      const uid = owner.get('uid');
      if (!uid) return fallbackLanguage;
      const subscription = await tx.get(subscriptions.doc(uid));
      if (subscription.get('chatId') === chatId) {
        tx.delete(subscription.ref);
        tx.delete(intents.doc(uid));
      }
      tx.delete(owner.ref);
      return subscription.exists ? language(subscription.get('language')) : fallbackLanguage;
    });
  }

  async function webhook(req, res) {
    if (req.method !== 'POST') return res.set('Allow', 'POST').sendStatus(405);
    const expected = getWebhookSecret();
    const actual = req.get('X-Telegram-Bot-Api-Secret-Token');
    if (typeof expected !== 'string' || typeof actual !== 'string' ||
      !WEBHOOK_SECRET.test(expected) || !WEBHOOK_SECRET.test(actual) ||
      !timingSafeEqual(Buffer.from(hash(expected), 'hex'), Buffer.from(hash(actual), 'hex'))) {
      return res.sendStatus(403);
    }

    const message = req.body?.message;
    const id = message?.chat?.id;
    if (message?.chat?.type !== 'private' || !Number.isSafeInteger(id) || id <= 0 ||
      message.from?.id !== id || message.from.is_bot !== false || typeof message.text !== 'string') {
      return res.sendStatus(200);
    }
    const chatId = String(id);
    const [command, token, extra] = message.text.trim().split(/\s+/, 3);
    const config = await getConfig();
    const lang = language(message.from.language_code);
    if (command === '/stop') return telegramResponse(res, chatId, await stop(chatId, lang), 'stopped');
    if (!config.enabled) return res.sendStatus(200);
    if (command === '/start' && token && !extra) {
      const result = LINK_TOKEN.test(token) ? await start(chatId, token, lang) : { lang, status: 'invalid' };
      return telegramResponse(res, chatId, result.lang, result.status);
    }
    if (['/start', '/help', '/settings'].includes(command)) return telegramResponse(res, chatId, lang, 'help');
    return res.sendStatus(200);
  }

  return { settings, createLink, disconnect, webhook };
}

function audienceInput(value) {
  if (value?.kind === 'all') return { kind: 'all' };
  if (value?.kind === 'student') {
    const email = normalizedEmail(value.email);
    if (email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (value.course == null || value.course === '') return { kind: 'student', email };
      if (COURSES.has(value.course)) return { kind: 'student', email, course: value.course };
    }
  }
  if (value?.kind === 'course' && COURSES.has(value.course)) {
    const audience = { kind: 'course', course: value.course };
    for (const key of ['session', 'group']) {
      if (value[key] == null || value[key] === '') continue;
      if (typeof value[key] !== 'string' || value[key].length > 60 || /[\p{Cc}\p{Cf}]/u.test(value[key])) {
        throw new HttpsError('invalid-argument', 'Invalid session or group.');
      }
      if (value[key].trim()) audience[key] = value[key].trim();
    }
    return audience;
  }
  throw new HttpsError('invalid-argument', 'Select valid recipients.');
}

function broadcastLink(value, staff, audience) {
  if (value == null || value === '') return '';
  if (typeof value !== 'string' || value.length > 400 || !value.startsWith('/') || value.startsWith('//') ||
    /[\\\p{Cc}\p{Cf}]/u.test(value)) throw new HttpsError('invalid-argument', 'Invalid notification link.');
  const url = new URL(value, ORIGIN);
  if (url.origin !== ORIGIN || !LINK_PATHS.has(url.pathname) ||
    [...url.searchParams.keys()].some((key) => !LINK_PARAMS.has(key) || url.searchParams.getAll(key).length !== 1) ||
    (url.hash && (url.pathname !== '/dashboard.html' || url.hash !== '#exam-tasks'))) {
    throw new HttpsError('invalid-argument', 'Invalid notification link.');
  }
  const linkedCourse = url.searchParams.get('course') ||
    (['/repertoriu-dirijor.html', '/profesori-vocal-dirijor.html'].includes(url.pathname) ? 'Dirijor' : '');
  if (!staff.admin && linkedCourse && linkedCourse !== audience.course) {
    throw new HttpsError('permission-denied', 'The link belongs to a different course.');
  }
  return url.href;
}

function authorizeBroadcast(staff, audience) {
  if (!staff.admin && (!audience.course || !staff.courses.includes(audience.course))) {
    throw new HttpsError('permission-denied', 'Select an assigned course.');
  }
}

function createStudentTelegramBroadcasts(db, { getConfig, getStaffAccess, resolveAudience, dispatch, now = Date.now }) {
  const previews = db.collection('studentTelegramBroadcastPreviews');
  const broadcasts = db.collection('studentTelegramBroadcasts');

  async function requireEnabled() {
    if (!(await getConfig()).enabled) throw new HttpsError('failed-precondition', 'Telegram notifications are not active.');
  }

  async function preview(request) {
    const { uid } = requireUser(request);
    const staff = await getStaffAccess(uid);
    await requireEnabled();
    const audience = audienceInput(request.data?.audience);
    authorizeBroadcast(staff, audience);
    const uids = await resolveAudience(audience);
    if (!uids.length) return { count: 0, previewToken: null };
    const previewToken = randomBytes(24).toString('base64url');
    await previews.doc(hash(previewToken)).create({
      uid, audience, recipientsHash: hash(JSON.stringify(uids)), count: uids.length,
      expiresAt: Timestamp.fromMillis(now() + TOKEN_LIFETIME),
    });
    return { count: uids.length, previewToken };
  }

  async function queue(request) {
    const { uid } = requireUser(request);
    const staff = await getStaffAccess(uid);
    await requireEnabled();
    const { requestId, previewToken, message, link } = request.data || {};
    if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId) ||
      typeof previewToken !== 'string' || !LINK_TOKEN.test(previewToken) ||
      typeof message !== 'string' || !message.trim() || message.trim().length > 700 ||
      /[\p{Cc}\p{Cf}]/u.test(message.replace(/[\r\n\t]/g, ''))) {
      throw new HttpsError('invalid-argument', 'Invalid notification message.');
    }
    const text = message.trim();
    const broadcastId = hash(`${uid}:${requestId}`);
    const job = broadcasts.doc(broadcastId);
    const receipt = (existing) => {
      const existingAudience = existing.get('audience');
      authorizeBroadcast(staff, existingAudience);
      const url = broadcastLink(link, staff, existingAudience);
      if (existing.get('inputHash') !== hash(JSON.stringify([previewToken, text, url]))) {
        throw new HttpsError('already-exists', 'This request has already been used.');
      }
      return { status: 'queued', count: existing.get('count'), broadcastId };
    };
    const existing = await job.get();
    if (existing.exists) return receipt(existing);

    const intent = previews.doc(hash(previewToken));
    const observed = (await intent.get()).data();
    if (!observed || observed.uid !== uid || !(observed.expiresAt?.toMillis() > now())) {
      throw new HttpsError('failed-precondition', 'Preview the recipients again.');
    }
    authorizeBroadcast(staff, observed.audience);
    const url = broadcastLink(link, staff, observed.audience);
    const inputHash = hash(JSON.stringify([previewToken, text, url]));
    const uids = await resolveAudience(observed.audience);
    const recipientsJson = JSON.stringify(uids);
    if (hash(recipientsJson) !== observed.recipientsHash) {
      throw new HttpsError('failed-precondition', 'Recipients changed. Preview them again.');
    }
    if (Buffer.byteLength(recipientsJson) > 500_000) {
      throw new HttpsError('resource-exhausted', 'Select a smaller audience.');
    }

    return db.runTransaction(async (tx) => {
      const [current, pending] = await tx.getAll(job, intent);
      if (current.exists) return receipt(current);
      if (pending.get('uid') !== uid || !(pending.get('expiresAt')?.toMillis() > now())) {
        throw new HttpsError('failed-precondition', 'Preview the recipients again.');
      }
      tx.create(job, {
        uid, audience: observed.audience, uids, count: uids.length, text, url,
        inputHash, staffScoped: !staff.admin, status: 'queued', createdAt: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromMillis(now() + DELIVERY_LIFETIME),
      });
      tx.delete(intent);
      return { status: 'queued', count: uids.length, broadcastId };
    });
  }

  async function deliver(event) {
    if (!(await getConfig()).enabled || !event.data) return;
    const job = event.data.data();
    if (!job || !(job.expiresAt?.toMillis() > now())) return;
    if (job.staffScoped) {
      try {
        authorizeBroadcast(await getStaffAccess(job.uid), job.audience);
      } catch (error) {
        if (error.code !== 'permission-denied') throw error;
        await event.data.ref.update({ status: 'cancelled', updatedAt: FieldValue.serverTimestamp() });
        return;
      }
    }
    const result = await dispatch({
      eventId: `broadcast:${event.data.id}`,
      uids: job.uids, audience: job.audience, text: job.text, url: job.url,
      expiresAt: job.expiresAt, publishedAt: job.createdAt,
    });
    await event.data.ref.update({
      status: result.retry ? 'retrying' : 'completed',
      sent: result.sent, skipped: result.skipped,
      updatedAt: FieldValue.serverTimestamp(),
    });
    if (result.retry) throw new Error('Telegram broadcast has pending deliveries.');
  }

  return { preview, queue, deliver };
}

function createTelegramTransport(getToken, fetchMessage = fetch) {
  return async ({ chatId, text, url, linkLabel = 'Deschide în MHO', silent = false }) => {
    const token = getToken();
    if (typeof token !== 'string' || !BOT_TOKEN.test(token)) throw new Error('Student Telegram token is unavailable.');

    const payload = {
      chat_id: chatId, text, protect_content: true,
      link_preview_options: { is_disabled: true },
      ...(silent && { disable_notification: true }),
    };
    if (url) payload.reply_markup = { inline_keyboard: [[{ text: linkLabel, url }]] };
    let response;
    let body;
    try {
      response = await fetchMessage(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
      });
      body = await response.json();
    } catch {
      return { status: 'retry' };
    }
    if (response.ok && body.ok === true) return { status: 'sent' };
    if (response.status === 429) return { status: 'retry', retryAfterSeconds: body.parameters?.retry_after };
    if (response.status >= 500) return { status: 'retry' };
    if (response.status === 401) throw new Error('Student Telegram token was rejected.');
    return { status: 'skip' };
  };
}

module.exports = {
  BOT_USERNAME,
  createStudentTelegramPairing,
  createStudentTelegramBroadcasts,
  createTelegramTransport,
};
