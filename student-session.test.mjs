import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startStudentSession } from './student-session.mjs';

const key = 'mho:student-session:v1';
const day = 24 * 60 * 60 * 1000;
const today = Date.UTC(2026, 11, 3);
const signedInAt = today - 60 * day;
const user = { uid: 'student-1', metadata: { lastSignInTime: new Date(signedInAt).toUTCString() } };

async function setup({ currentUser = user, activity, storageBlocked = false } = {}) {
  const auth = { currentUser, authStateReady: async () => {} };
  const storage = new Map();
  if (activity) storage.set(key, JSON.stringify(activity));
  const browser = Object.assign(new EventTarget(), {
    document: Object.assign(new EventTarget(), { hidden: false }),
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  });
  if (storageBlocked) {
    Object.defineProperty(browser, 'localStorage', { get: () => { throw new Error('Blocked'); } });
  }
  let observe;
  const emitAuthState = (updatedUser) => {
    auth.currentUser = updatedUser;
    observe?.(updatedUser);
  };
  const session = await startStudentSession(auth, {
    onAuthStateChanged: (_auth, observer) => { observe = observer; },
    signOut: async () => emitAuthState(null),
  }, browser, () => today);
  return {
    auth,
    session,
    emitAuthState,
    readActivity: () => JSON.parse(storage.get(key)),
    writeActivity: (value) => storage.set(key, JSON.stringify(value)),
  };
}

function activityFrom(daysAgo) {
  return { uid: user.uid, lastActiveAt: today - daysAgo * day, signInAt: signedInAt };
}

test('keeps an active session and records the return visit', async () => {
  const { auth, session, readActivity } = await setup({ activity: activityFrom(29) });
  assert.equal(auth.currentUser, user);
  assert.equal(session.isReturning(), true);
  assert.equal(readActivity().lastActiveAt, today);
});

test('ends an inactive session before exposing Auth and marks the browser as returning', async () => {
  const { auth, session, readActivity, emitAuthState } = await setup({ activity: activityFrom(30) });
  assert.equal(auth.currentUser, null);
  assert.equal(session.isReturning(), true);
  assert.equal(readActivity().lastActiveAt, today - 30 * day);

  emitAuthState(user);
  assert.equal(readActivity().lastActiveAt, today);
  assert.equal(await session.resume(), user);
});

test('rechecks the shared browser record when a tab resumes', async () => {
  const { auth, session, writeActivity } = await setup();
  writeActivity(activityFrom(31));
  assert.equal(await session.resume(), null);
  assert.equal(auth.currentUser, null);
});

test('starts tracking an existing session on its first observed visit', async () => {
  const { auth, readActivity } = await setup();
  assert.equal(auth.currentUser, user);
  assert.equal(readActivity().lastActiveAt, today);
});

test('recognizes a newer sign-in even when the old activity record is stale', async () => {
  const freshUser = { ...user, metadata: { lastSignInTime: new Date(today).toUTCString() } };
  const { auth, readActivity } = await setup({ currentUser: freshUser, activity: activityFrom(31) });
  assert.equal(auth.currentUser, freshUser);
  assert.equal(readActivity().signInAt, today);
});

test('keeps first-time guests on the public entry path and tolerates disabled storage', async () => {
  const guest = await setup({ currentUser: null });
  assert.equal(guest.session.isReturning(), false);

  const blocked = await setup({ storageBlocked: true });
  assert.equal(blocked.auth.currentUser, user);
  assert.equal(blocked.session.isReturning(), false);
});
