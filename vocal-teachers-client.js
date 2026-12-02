import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js';

async function call(name, data = {}) {
  const { app } = await window.FirebaseSharedReady;
  const result = await httpsCallable(getFunctions(app), name)(data);
  return result.data;
}

export const getConductingVocalTeachers = () => call('getConductingVocalTeachers');
export const selectConductingVocalTeacher = (data) => call('selectConductingVocalTeacher', data);
export const adminGetConductingVocalTeachers = () => call('adminGetConductingVocalTeachers');
export const adminSaveConductingVocalTeacher = (data) => call('adminSaveConductingVocalTeacher', data);
