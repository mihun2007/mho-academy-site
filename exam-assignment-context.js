export const DIRIJOR_COURSE_SESSIONS = Array.from({ length: 6 }, (_, index) => `Sesia ${index + 1}`);
export const DIRIJOR_THEORY_SESSIONS = DIRIJOR_COURSE_SESSIONS;

export function dirijorCourseSession(value) {
  const session = String(value || '').trim();
  const match = session.match(/^(?:(?:Sesia|Curs)\s*)?([1-6])(?:\s*\([^)]*\))?$/i);
  return match ? `Sesia ${match[1]}` : '';
}
export const dirijorTheorySession = dirijorCourseSession;

export function dirijorSharedSession(value) {
  const pair = String(value || '').trim().match(/^(?:(?:Sesia|Curs)\s*)?(1\s*[-–]\s*2|3\s*[-–]\s*4|5\s*[-–]\s*6)$/i);
  return pair ? `Sesia ${pair[1].replace(/\s*[-–]\s*/g, '-')}` : '';
}

export function dirijorTheorySessionPair(value) {
  const pair = dirijorSharedSession(value);
  if (pair) return pair;
  const session = dirijorTheorySession(value);
  if (!session) return '';
  const first = Math.floor((Number(session.at(-1)) - 1) / 2) * 2 + 1;
  return `Sesia ${first}-${first + 1}`;
}

export function matchesDirijorCourse(savedLevel, selectedLevel) {
  const selected = dirijorCourseSession(selectedLevel) || dirijorSharedSession(selectedLevel);
  if (!selected) return false;
  const saved = dirijorCourseSession(savedLevel);
  if (saved) return saved === selected;
  return dirijorSharedSession(savedLevel) === dirijorTheorySessionPair(selected);
}

export function dirijorTheoryAssignmentSessions(assignment) {
  const level = assignment.session || assignment.group;
  const session = dirijorTheorySession(level);
  if (session) return [session];
  const pair = dirijorTheorySessionPair(level);
  return pair ? DIRIJOR_THEORY_SESSIONS.filter((value) => dirijorTheorySessionPair(value) === pair) : [];
}

export function dirijorTheoryFileSession(exam) {
  const savedSession = exam.session || exam.theorySession || exam.group;
  const session = dirijorTheorySession(savedSession);
  if (session) return session;
  const pair = dirijorTheorySessionPair(savedSession);
  if (!pair) return '';

  // Recover the level of older files only when their title identifies one course in the saved pair.
  const title = String(exam.title || '');
  if (/\b[1-6]\s*(?:[-–—/,+&]|și|si|sau|и|или)\s*[1-6]\b/iu.test(title)) return '';
  const labelBefore = title.matchAll(/(?:^|[^\p{L}\p{N}])(?:curs(?:ul)?|sesia|курс|сессия)\s+([1-6])(?![\p{L}\p{N}])/giu);
  const labelAfter = title.matchAll(/(?:^|[^\p{L}\p{N}])([1-6])\s+(?:curs(?:ul)?|sesia|курс|сессия)(?!\p{L})/giu);
  const sessions = new Set([...labelBefore, ...labelAfter].map(([, number]) => `Sesia ${number}`));
  const [inferredSession] = sessions;
  return sessions.size === 1 && dirijorTheorySessionPair(inferredSession) === pair ? inferredSession : '';
}

export function assignmentDeadlineEnd(item) {
  if (!item?.deadline) return null;
  const date = new Date(`${item.deadline}T23:59:59`);
  const extension = Number(item.extensionDays || 0);
  if (Number.isNaN(date.getTime()) || !Number.isFinite(extension)) return null;
  date.setDate(date.getDate() + extension);
  return Number.isNaN(date.getTime()) ? null : date;
}
