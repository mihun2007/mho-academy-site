// Preserve old student bookmarks while routing into the Ivory & Forest workflow.
// No examination data is read or written here.
(() => {
  const filename = window.location.pathname.split('/').pop();
  const catalog = window.MHO_EXAM_CATALOG || [];
  const theoryMatch = /^teorie-(orni|aerofone|coarde|dirijor)\.html$/i.exec(filename);
  const theory = Boolean(theoryMatch);
  const courseData = theory
    ? catalog.find((entry) => entry.course.toLowerCase() === theoryMatch[1].toLowerCase())
    : catalog.find((entry) => entry.items?.some((item) => item.href === `exam/${filename}`));
  const item = theory ? null : courseData?.items?.find((entry) => entry.href === `exam/${filename}`);
  const params = new URLSearchParams(window.location.search);
  const session = params.get('session') || '';
  const group = params.get('group') || '';
  const mode = params.get('mode') || '';
  const normalSessions = ['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6'];
  const orniSessions = [...normalSessions, 'Sesia 7'];
  const dirijorSessions = [
    'Sesia 1 (grupa B)', 'Sesia 2 (grupa A)',
    'Sesia 3 (armonie)', 'Sesia 4 (armonie)',
    'Sesia 5 (armonie)', 'Sesia 6 (armonie)',
  ];
  const groups = ['G', 'B', 'V', 'A', 'Armonie'];
  const selectedSession = session || (theory || courseData?.course === 'ORNI' || courseData?.course === 'Dirijor' ? group : '');
  const selectedGroup = group || (!theory && courseData?.course !== 'ORNI' && courseData?.course !== 'Dirijor' ? session : '');
  const complete = theory
    ? (courseData?.course === 'ORNI' ? orniSessions : normalSessions).includes(session) && groups.includes(group)
    : courseData?.course === 'ORNI' ? orniSessions.includes(selectedSession)
      : courseData?.course === 'Dirijor' ? dirijorSessions.includes(selectedSession)
        : groups.includes(selectedGroup);
  const destination = !courseData || !complete ? 'exam.html'
    : theory ? (mode === 'upload' ? 'exam-submit.html' : mode === 'download' ? 'exam-assignment.html' : 'exam.html')
      : mode === 'download' ? 'exam-assignment.html' : 'exam-submit.html';
  const target = new URL(`../${destination}`, window.location.href);
  const next = new URLSearchParams(params);
  if (courseData) next.set('course', courseData.course);
  if (theory) next.set('instrument', '__theory__');
  else if (item) next.set('instrument', item.slug);
  if (!theory && destination !== 'exam.html') {
    if ((courseData.course === 'ORNI' || courseData.course === 'Dirijor') && !session && selectedSession) {
      next.set('session', selectedSession);
      next.delete('group');
    } else if (courseData.course !== 'ORNI' && courseData.course !== 'Dirijor' && !group && selectedGroup) {
      next.set('group', selectedGroup);
      next.delete('session');
    }
  }
  target.search = next.toString();
  target.hash = window.location.hash;
  window.location.replace(target.href);
})();
