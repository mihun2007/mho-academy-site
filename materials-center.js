import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, query, onSnapshot, orderBy } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const app = getApps().length ? getApp() : initializeApp(window.MHO_EXAM_FIREBASE_CONFIG);
const db = getFirestore(app);
const baseSessions = ['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6'];
const aliases = { 'Viori / Coarde': 'Coarde', 'Dirijor de cor': 'Dirijor' };
const copy = {
  ro: { title: 'Materiale de curs', subtitle: 'Selectează cursul și găsește materialele de studiu.', selectionTitle: 'Alege materialele', course: 'Curs', discipline: 'Disciplină / instrument', session: 'Curs / sesiune', help: 'Alege cursul, disciplina și sesiunea pentru a vedea materialele disponibile.', resultsTitle: 'Materiale disponibile', resultsPrompt: 'Selectează toate opțiunile de mai sus.', chooseCourse: 'Alege cursul', chooseDiscipline: 'Alege disciplina', chooseSession: 'Alege cursul / sesiunea', loading: 'Se încarcă materialele…', emptyTitle: 'Nu există încă materiale pentru această selecție', emptyText: 'Încearcă o altă sesiune sau revino mai târziu.', errorTitle: 'Materialele nu au putut fi încărcate', errorText: 'Verifică conexiunea și încearcă din nou.', retry: 'Încearcă din nou', open: 'Deschide', download: 'Descarcă', downloading: 'Se descarcă…', downloaded: 'Descărcat', downloadError: 'Eroare la descărcare', file: 'Fișier', type: 'Tip' },
  ru: { title: 'Учебные материалы', subtitle: 'Выберите курс и быстро найдите учебные материалы.', selectionTitle: 'Выберите материалы', course: 'Курс', discipline: 'Дисциплина / инструмент', session: 'Курс / сессия', help: 'Выберите курс, дисциплину и сессию, чтобы увидеть доступные материалы.', resultsTitle: 'Доступные материалы', resultsPrompt: 'Выберите все параметры выше.', chooseCourse: 'Выберите курс', chooseDiscipline: 'Выберите дисциплину', chooseSession: 'Выберите курс / сессию', loading: 'Загрузка материалов…', emptyTitle: 'Для этого выбора материалов пока нет', emptyText: 'Попробуйте другую сессию или вернитесь позже.', errorTitle: 'Не удалось загрузить материалы', errorText: 'Проверьте подключение и попробуйте снова.', retry: 'Повторить', open: 'Открыть', download: 'Скачать', downloading: 'Скачивание…', downloaded: 'Скачано', downloadError: 'Ошибка загрузки', file: 'Файл', type: 'Тип' },
};
const els = { course: document.querySelector('#materialsCourse'), discipline: document.querySelector('#materialsDiscipline'), session: document.querySelector('#materialsSession'), context: document.querySelector('#materialsResultsContext'), mount: document.querySelector('#materialsResultsMount'), results: document.querySelector('.materials-results') };
let materials = [], unsubscribe, listenerVersion = 0, renderVersion = 0, loadState = 'loading', state = readState();
const lang = () => window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
const t = (key) => copy[lang()][key] || copy.ro[key] || key;
const translated = (key, fallback) => { const value = window.i18n?.t?.(key); return value && value !== key ? value : fallback; };
const escape = (value) => window.SafeDOM?.escapeHTML ? window.SafeDOM.escapeHTML(value ?? '') : String(value ?? '');
const safeURL = (value) => window.SafeDOM?.safeURL ? window.SafeDOM.safeURL(value) : String(value || '');
const catalog = () => window.MHO_EXAM_CATALOG || [];
const selectedCourse = () => catalog().find((course) => course.course === state.course) || null;
const courseName = (course) => translated(`materials-course-${String(course?.course || '').toLowerCase()}`, course?.courseLabel || course?.course || '');
const sessionName = (value) => String(value || '').replace(/^Sesia/i, translated('materials-session-label', 'Curs'));
const sessionsFor = (course) => course?.course === 'ORNI' ? [...baseSessions, 'Sesia 7'] : baseSessions;
function disciplinesFor(course) { return course ? [{ slug: '__theory__', materialSlug: '__general__', instrument: translated('common-theory', 'Teorie'), category: 'teorie' }, { slug: '__solfegiu__', materialSlug: '__general__', instrument: translated('materials-solfeggio', 'Solfegiu'), category: 'solfegiu' }, ...(course.items || []).map((item) => ({ ...item, materialSlug: item.slug, category: 'instrument' }))] : []; }
const selectedDiscipline = () => disciplinesFor(selectedCourse()).find((item) => item.slug === state.instrument) || null;
const disciplineName = (item) => translated(`materials-folder-${item?.slug}`, item?.instrument || '');
function categoryName(category) { const map = { cantari: ['materials-category-songs', 'Cântări'], note: ['materials-category-notes', 'Note'], teorie: ['materials-category-theory', 'Lecții de teorie'], solfegiu: ['materials-category-solfeggio', 'Lecții de solfegiu'] }; return translated(...(map[category] || ['', category || ''])); }
function readState() { const params = new URLSearchParams(window.location.search); return { course: aliases[params.get('course')] || params.get('course') || '', instrument: params.get('instrument') || params.get('folder') || '', session: params.get('session') || '' }; }
function writeState() { const params = new URLSearchParams(); if (state.course) params.set('course', state.course); if (state.instrument) params.set('instrument', state.instrument); if (state.session) params.set('session', state.session); window.history.pushState({}, '', `${window.location.pathname}${params.size ? `?${params}` : ''}`); }
function populate() {
  const courses = catalog();
  if (!courses.some((course) => course.course === state.course)) state = { course: '', instrument: '', session: '' };
  els.course.innerHTML = `<option value="">${escape(t('chooseCourse'))}</option>${courses.map((course) => `<option value="${escape(course.course)}">${escape(courseName(course))}</option>`).join('')}`; els.course.value = state.course;
  const disciplines = disciplinesFor(selectedCourse());
  if (!disciplines.some((item) => item.slug === state.instrument)) state.instrument = '';
  els.discipline.disabled = !state.course; els.discipline.innerHTML = `<option value="">${escape(t('chooseDiscipline'))}</option>${disciplines.map((item) => `<option value="${escape(item.slug)}">${escape(disciplineName(item))}</option>`).join('')}`; els.discipline.value = state.instrument;
  const sessions = sessionsFor(selectedCourse());
  if (!sessions.includes(state.session)) state.session = '';
  els.session.disabled = !state.instrument; els.session.innerHTML = `<option value="">${escape(t('chooseSession'))}</option>${sessions.map((value) => `<option value="${escape(value)}">${escape(sessionName(value))}</option>`).join('')}`; els.session.value = state.session;
}
function stateCard(kind, title, detail, action = '') { els.mount.innerHTML = `<div class="materials-state materials-state-${kind}"><span class="materials-state-icon" aria-hidden="true">${kind === 'error' ? '!' : '—'}</span><div><h3>${escape(title)}</h3>${detail ? `<p>${escape(detail)}</p>` : ''}${action}</div></div>`; }
function rowsForSelection() {
  const course = selectedCourse(), discipline = selectedDiscipline(); if (!course || !discipline || !state.session) return [];
  const categories = discipline.category === 'instrument' ? ['cantari', 'note'] : [discipline.category], seen = new Set();
  return materials.filter((item) => { const matches = String(item.course || '').toLowerCase() === course.course.toLowerCase() && categories.includes(item.category || 'cantari') && (item.instrumentSlug === discipline.materialSlug || item.instrumentSlug === '__general__') && (item.session === state.session || item.session === '__all__'); if (!matches || seen.has(item.id)) return false; seen.add(item.id); return true; });
}
function renderRows(rows) {
  if (!rows.length) { stateCard('empty', t('emptyTitle'), t('emptyText')); return; }
  els.mount.innerHTML = `<div class="materials-list">${rows.map((item) => {
    const url = safeURL(item.fileURL), title = item.title || item.fileName || translated('nav-materials', 'Material'), type = item.fileType || (item.fileName || '').split('.').pop()?.toUpperCase() || '';
    return `<article class="materials-item"><div class="materials-item-copy"><p class="materials-item-category">${escape(item.categoryLabel || categoryName(item.category))}</p><h3>${escape(title)}</h3>${item.description ? `<p class="materials-item-description">${escape(item.description)}</p>` : ''}<dl class="materials-item-meta"><div><dt>${escape(t('file'))}</dt><dd>${escape(item.fileName || '—')}</dd></div>${type ? `<div><dt>${escape(t('type'))}</dt><dd>${escape(type)}</dd></div>` : ''}</dl></div>${url ? `<div class="materials-item-actions"><a class="materials-open" href="${url}" target="_blank" rel="noopener" data-open-material="${escape(item.id)}">${escape(t('open'))}</a><button type="button" class="materials-download" data-download-material="${url}" data-file-name="${escape(item.fileName || title)}" data-material-id="${escape(item.id)}" data-course="${escape(item.course || '')}" data-instrument="${escape(item.instrument || '')}" data-instrument-slug="${escape(item.instrumentSlug || '')}" data-session="${escape(item.session || '')}" data-category="${escape(item.category || '')}">${escape(t('download'))}</button></div>` : ''}</article>`;
  }).join('')}</div>`;
}
function render() {
  const request = ++renderVersion; populate(); if (request !== renderVersion) return;
  const complete = state.course && state.instrument && state.session; els.results.setAttribute('aria-busy', String(loadState === 'loading'));
  if (!complete) { els.context.textContent = t('resultsPrompt'); els.mount.innerHTML = ''; return; }
  els.context.textContent = `${courseName(selectedCourse())} / ${disciplineName(selectedDiscipline())} / ${sessionName(state.session)}`;
  if (loadState === 'loading') stateCard('loading', t('loading'), ''); else if (loadState === 'error') stateCard('error', t('errorTitle'), t('errorText'), `<button type="button" class="materials-retry" data-materials-retry>${escape(t('retry'))}</button>`); else renderRows(rowsForSelection());
}
function listen() { const version = ++listenerVersion; unsubscribe?.(); loadState = 'loading'; render(); unsubscribe = onSnapshot(query(collection(db, 'courseMaterials'), orderBy('createdAt', 'desc')), (snapshot) => { if (version !== listenerVersion) return; materials = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })); loadState = 'ready'; render(); }, (error) => { if (version !== listenerVersion) return; console.error(error); loadState = 'error'; render(); }); }
async function download(url, name, button) { const previous = button.textContent; button.disabled = true; button.textContent = t('downloading'); try { const response = await fetch(url); if (!response.ok) throw new Error('Download failed'); const objectURL = URL.createObjectURL(await response.blob()), link = document.createElement('a'); link.href = objectURL; link.download = name || 'material'; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(objectURL); button.textContent = t('downloaded'); window.MHOAnalytics?.capture?.('material_downloaded', { materialId: button.dataset.materialId || '', course: button.dataset.course || '', instrument: button.dataset.instrument || '', instrumentSlug: button.dataset.instrumentSlug || '', session: button.dataset.session || '', category: button.dataset.category || '' }); } catch (error) { console.error(error); button.textContent = t('downloadError'); } finally { setTimeout(() => { button.textContent = previous; button.disabled = false; }, 1500); } }
function translate() { document.querySelectorAll('[data-materials-text]').forEach((node) => { node.textContent = t(node.dataset.materialsText); }); document.title = `${t('title')} - MHO Music Academy`; }
els.course.addEventListener('change', () => { state = { course: els.course.value, instrument: '', session: '' }; writeState(); render(); });
els.discipline.addEventListener('change', () => { state = { ...state, instrument: els.discipline.value, session: '' }; writeState(); render(); });
els.session.addEventListener('change', () => { state = { ...state, session: els.session.value }; writeState(); render(); });
document.addEventListener('click', (event) => { const retry = event.target.closest('[data-materials-retry]'); if (retry) { listen(); return; } const open = event.target.closest('[data-open-material]'); if (open) { window.MHOAnalytics?.capture?.('material_opened', { materialId: open.dataset.openMaterial || '' }); return; } const button = event.target.closest('[data-download-material]'); if (button) download(button.dataset.downloadMaterial, button.dataset.fileName, button); });
window.addEventListener('popstate', () => { state = readState(); render(); });
window.addEventListener('mho:language-change', () => { translate(); render(); });
translate(); render(); listen();
