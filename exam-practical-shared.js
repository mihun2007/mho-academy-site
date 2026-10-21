import { collection, doc, getDoc, getDocs } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

function safeSegment(value) {
  return String(value || 'nespecificat')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'nespecificat';
}

export function assignmentId(course, instrumentSlug, session) {
  return `${safeSegment(course)}_${safeSegment(instrumentSlug)}_${safeSegment(session)}`;
}

// Match the dedicated practical pages: read the collection, filter locally,
// then try the earlier deterministic document ID when no rows match.
export async function loadPracticalAssignments(db, course, instrumentSlug, session) {
  const snapshot = await getDocs(collection(db, 'examAssignments'));
  const assignments = snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .filter((item) => item.course === course && item.instrumentSlug === instrumentSlug && item.session === session);
  if (!assignments.length) {
    const legacy = await getDoc(doc(db, 'examAssignments', assignmentId(course, instrumentSlug, session)));
    if (legacy.exists()) assignments.push({ id: legacy.id, ...legacy.data() });
  }
  assignments.sort((a, b) => (b.updatedAt?.seconds || b.createdAt?.seconds || 0) - (a.updatedAt?.seconds || a.createdAt?.seconds || 0));
  return assignments;
}

export function assignmentDeadlineEnd(item) {
  if (!item?.deadline) return null;
  const date = new Date(`${item.deadline}T23:59:59`);
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(date.getDate() + Number(item.extensionDays || 0));
  return date;
}
