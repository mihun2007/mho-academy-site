const PRODUCTION_ORIGIN = 'https://scmcourse.org';
const DEVELOPMENT_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function publicSiteOrigin(environment = process.env) {
  const isDevelopment = environment.FUNCTIONS_EMULATOR === 'true' ||
    environment.NODE_ENV === 'development' || environment.NODE_ENV === 'test';

  try {
    const configured = new URL(String(environment.PUBLIC_SITE_URL || PRODUCTION_ORIGIN));
    if (configured.origin === PRODUCTION_ORIGIN) return PRODUCTION_ORIGIN;
    if (isDevelopment && ['http:', 'https:'].includes(configured.protocol) &&
        DEVELOPMENT_HOSTS.has(configured.hostname)) return configured.origin;
  } catch (_) {
    // Invalid or missing configuration safely falls back to the public site.
  }

  return PRODUCTION_ORIGIN;
}

function invitationUrl(token, environment = process.env) {
  const url = new URL('/accept-teacher-invite.html', publicSiteOrigin(environment));
  url.searchParams.set('token', String(token));
  return url.toString();
}

function teacherApplicationUrl(token, environment = process.env) {
  const url = new URL('/teacher-apply.html', publicSiteOrigin(environment));
  url.searchParams.set('token', String(token));
  return url.toString();
}

function teacherApplicationReviewUrl(applicationId, environment = process.env) {
  const origin = publicSiteOrigin(environment);
  const review = new URL('/admin.html', origin);
  review.searchParams.set('teacherApplication', applicationId);
  review.hash = 'teacherAccessSection';

  const login = new URL('/login.html', origin);
  login.searchParams.set('redirect', review.pathname.slice(1) + review.search + review.hash);
  return login.toString();
}

module.exports = {PRODUCTION_ORIGIN, publicSiteOrigin, invitationUrl, teacherApplicationUrl, teacherApplicationReviewUrl};
