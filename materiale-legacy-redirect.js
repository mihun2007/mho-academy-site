// Preserves bookmarked folder URLs while moving students to the unified Materials Center.
(() => {
  const current = new URL(window.location.href);
  const target = new URL('materiale.html', current);
  const aliases = { 'Viori / Coarde': 'Coarde', 'Dirijor de cor': 'Dirijor' };
  const course = current.searchParams.get('course');
  const discipline = current.searchParams.get('instrument') || current.searchParams.get('folder');
  const session = current.searchParams.get('session');
  if (course) target.searchParams.set('course', aliases[course] || course);
  if (discipline) target.searchParams.set('instrument', discipline);
  if (session) target.searchParams.set('session', session);
  window.location.replace(target.href);
})();
