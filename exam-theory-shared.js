import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, getDocs, orderBy, query, where } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { dirijorTheoryFileSession, dirijorTheorySession } from './exam-assignment-context.js?v=20261116-dirijor-levels';

// Keep the same default-app behavior as the dedicated theory pages.
export function getTheoryFirestore(firebaseConfig) {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getFirestore(app);
}

export async function getTheoryDocs(db, course, filters) {
  const constraints = [where('course', '==', course)];
  Object.entries(filters).forEach(([field, value]) => constraints.push(where(field, '==', value)));
  try {
    return await getDocs(query(collection(db, 'theory_exams'), ...constraints, orderBy('createdAt', 'desc')));
  } catch (error) {
    return await getDocs(query(collection(db, 'theory_exams'), ...constraints));
  }
}

export async function findTheoryExams(db, course, session, group, { requireFile = false } = {}) {
  const filesFrom = (snapshot) => snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter((exam) => !requireFile || hasTheoryExamFile(exam));
  if (course === 'Dirijor') {
    const level = dirijorTheorySession(session);
    if (!level) return [];
    const snapshot = await getDocs(query(collection(db, 'theory_exams'), where('course', '==', course)));
    return filesFrom(snapshot).filter((exam) => dirijorTheoryFileSession(exam) === level).sort(newestFirst);
  }

  const searches = [
    { session, group },
    { theorySession: session, group },
    { group: `${session} - ${group}` },
    { group: session },
    { group },
    { session },
  ];

  for (const filters of searches) {
    const snapshot = await getTheoryDocs(db, course, filters);
    const exams = filesFrom(snapshot);
    if (exams.length) return exams.sort(newestFirst);
  }
  return [];
}

function newestFirst(a, b) {
  const aDate = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
  const bDate = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
  return bDate - aDate;
}

export function hasTheoryExamFile(exam) {
  return typeof exam.fileURL === 'string' && exam.fileURL.trim().length > 0;
}

export async function downloadTheoryExam(exam) {
  const response = await fetch(exam.fileURL);
  if (!response.ok) throw new Error('Failed to download file');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = exam.fileName || 'examen-teorie.pdf';
  link.click();
  URL.revokeObjectURL(url);
}
