const activityKey = 'mho:student-session:v1';
const inactivityLimit = 30 * 24 * 60 * 60 * 1000;
const writeInterval = 60 * 1000;

export async function startStudentSession(auth, { onAuthStateChanged, signOut }, browser = window, now = Date.now) {
  function readActivity() {
    try {
      const activity = JSON.parse(browser.localStorage.getItem(activityKey));
      if (activity?.uid && Number.isFinite(activity.lastActiveAt) && activity.lastActiveAt > 0) return activity;
    } catch {
      // Firebase can restore the session even if this browser blocks localStorage.
    }
    return null;
  }

  function rememberActivity(user, lastActiveAt, signInAt) {
    try {
      browser.localStorage.setItem(activityKey, JSON.stringify({ uid: user.uid, lastActiveAt, signInAt }));
    } catch {
      // Activity tracking is optional when the browser blocks localStorage.
    }
  }

  let pendingSignOut;
  async function resume({ signedIn = false } = {}) {
    if (pendingSignOut) await pendingSignOut;
    const user = auth.currentUser;
    if (!user) return null;

    const timestamp = now();
    const signInAt = Date.parse(user.metadata?.lastSignInTime) || 0;
    const activity = readActivity();
    const startedSession = signedIn
      || activity?.uid !== user.uid
      || signInAt > (activity.signInAt || 0)
      || activity.lastActiveAt > timestamp;

    if (!startedSession && timestamp - activity.lastActiveAt >= inactivityLimit) {
      pendingSignOut = signOut(auth).catch((error) => {
        console.warn('Could not sign out the inactive session:', error);
      }).finally(() => { pendingSignOut = undefined; });
      await pendingSignOut;
      return auth.currentUser;
    }

    if (startedSession || (!browser.document.hidden && timestamp - activity.lastActiveAt >= writeInterval)) {
      rememberActivity(user, timestamp, signInAt);
    }
    return user;
  }

  await auth.authStateReady();
  await resume();

  let lastUid = auth.currentUser?.uid;
  onAuthStateChanged(auth, (user) => {
    const signedIn = Boolean(user && user.uid !== lastUid);
    lastUid = user?.uid;
    if (signedIn) void resume({ signedIn });
  });
  const onVisible = () => {
    if (!browser.document.hidden) void resume();
  };
  const onInteraction = (event) => {
    if (event.isTrusted) onVisible();
  };
  browser.document.addEventListener('visibilitychange', onVisible);
  browser.addEventListener('pageshow', (event) => {
    if (event.persisted) onVisible();
  });
  browser.addEventListener('pointerdown', onInteraction, { passive: true });
  browser.addEventListener('keydown', onInteraction);
  browser.addEventListener('scroll', onInteraction, { capture: true, passive: true });

  return { resume, isReturning: () => Boolean(readActivity()) };
}
