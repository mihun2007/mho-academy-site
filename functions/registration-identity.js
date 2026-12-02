const courseNames = new Map([
  ['orni', 'ORNI'],
  ['aerofone', 'Aerofone'],
  ['coarde', 'Coarde'],
  ['viori', 'Coarde'],
  ['viori / coarde', 'Coarde'],
  ['dirijor', 'Dirijor'],
  ['dirijor de cor', 'Dirijor'],
  ['dirijori de cor', 'Dirijor'],
]);

function normalizeRegistrationCourse(value) {
  if (typeof value !== 'string') return '';
  const name = value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s*\/\s*/g, ' / ');
  return courseNames.get(name) || '';
}

function ownsRegistration(record, auth) {
  if (!record || !auth?.uid) return false;
  if (record.userId === auth.uid) return true;
  const unlinked = record.userId == null ||
    (typeof record.userId === 'string' && !record.userId.trim());
  if (!unlinked || auth.token?.email_verified !== true) return false;
  const email = typeof auth.token.email === 'string' ? auth.token.email.trim().toLowerCase() : '';
  return Boolean(email && typeof record.email === 'string' && record.email.trim().toLowerCase() === email);
}

const FIRST_TIME_GROUP = 'Pentru prima data';

module.exports = { FIRST_TIME_GROUP, normalizeRegistrationCourse, ownsRegistration };
