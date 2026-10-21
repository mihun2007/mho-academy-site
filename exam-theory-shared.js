import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, getDocs, orderBy, query, where } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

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

export async function findTheoryExams(db, course, session, group) {
  let snapshot;
  const searches = [
    { session, group },
    { theorySession: session, group },
    { group: `${session} - ${group}` },
    { group: session },
    { group },
    { session },
  ];

  for (const filters of searches) {
    snapshot = await getTheoryDocs(db, course, filters);
    if (!snapshot.empty) break;
  }

  const exams = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  exams.sort((a, b) => {
    const aDate = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
    const bDate = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
    return bDate - aDate;
  });
  return exams;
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
