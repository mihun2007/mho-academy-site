const assert = require('node:assert/strict');
const {PRODUCTION_ORIGIN, publicSiteOrigin, invitationUrl, teacherApplicationUrl, teacherApplicationReviewUrl} = require('./invitation-url');

const token = 'abc_DEF-123';
const expected = `https://scmcourse.org/accept-teacher-invite.html?token=${token}`;
const legacyOrigin = 'https://mho-music-academy.web.app';

assert.equal(invitationUrl(token, {}), expected);
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: legacyOrigin}), expected);
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: PRODUCTION_ORIGIN}), expected);
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: `${PRODUCTION_ORIGIN}/admin.html`}), expected);
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: 'http://[::]:8000/admin.html'}), expected);
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: 'http://0.0.0.0:8000'}), expected);
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: 'https://malicious.example'}), expected);
assert.equal(publicSiteOrigin({PUBLIC_SITE_URL: 'http://localhost:8000/admin.html', FUNCTIONS_EMULATOR: 'true'}), 'http://localhost:8000');
assert.equal(invitationUrl(token, {PUBLIC_SITE_URL: 'http://localhost:8000/admin.html', FUNCTIONS_EMULATOR: 'true'}), `http://localhost:8000/accept-teacher-invite.html?token=${token}`);
assert.equal(invitationUrl('a+b/c?', {PUBLIC_SITE_URL: PRODUCTION_ORIGIN}), `${PRODUCTION_ORIGIN}/accept-teacher-invite.html?token=a%2Bb%2Fc%3F`);
assert.equal(teacherApplicationUrl(token, {PUBLIC_SITE_URL: PRODUCTION_ORIGIN}), `${PRODUCTION_ORIGIN}/teacher-apply.html?token=${token}`);
assert.equal(teacherApplicationUrl(token, {PUBLIC_SITE_URL: legacyOrigin}), `https://scmcourse.org/teacher-apply.html?token=${token}`);
assert.equal(teacherApplicationUrl(token, {PUBLIC_SITE_URL: 'http://localhost:8000/admin.html', FUNCTIONS_EMULATOR: 'true'}), `http://localhost:8000/teacher-apply.html?token=${token}`);

const reviewLogin = new URL(teacherApplicationReviewUrl('app+123', {PUBLIC_SITE_URL: legacyOrigin}));
assert.equal(reviewLogin.origin, PRODUCTION_ORIGIN);
assert.equal(reviewLogin.pathname, '/login.html');
assert.equal(reviewLogin.searchParams.get('redirect'), 'admin.html?teacherApplication=app%2B123#teacherAccessSection');

console.log('Invitation and review URL tests passed.');
