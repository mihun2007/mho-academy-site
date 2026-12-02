import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, query, onSnapshot, orderBy } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { DIRIJOR_COURSE_SESSIONS, dirijorCourseSession, dirijorSharedSession, matchesDirijorCourse } from './exam-assignment-context.js?v=20261116-dirijor-materials';

const app = getApps().length ? getApp() : initializeApp(window.MHO_EXAM_FIREBASE_CONFIG);
const db = getFirestore(app);
const auth = getAuth(app);
const functions = getFunctions(app);
const baseSessions = ['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6'];
const repertoireSlug = '__repertoire__';
const repertoirePage = document.body.dataset.materialsView === 'repertoire';
const guestTokenStorageKey = 'mho-repertoire-guest-token';
const aliases = { 'Viori / Coarde': 'Coarde', 'Dirijor de cor': 'Dirijor' };
const copy = {
  ro: { title: 'Materiale de curs', subtitle: 'Selectează cursul și găsește materialele de studiu.', selectionTitle: 'Alege materialele', course: 'Curs', discipline: 'Disciplină / instrument', session: 'Curs / sesiune', help: 'Alege cursul, disciplina și sesiunea pentru a vedea materialele disponibile.', resultsTitle: 'Materiale disponibile', resultsPrompt: 'Selectează toate opțiunile de mai sus.', chooseCourse: 'Alege cursul', chooseDiscipline: 'Alege disciplina', chooseSession: 'Alege cursul / sesiunea', loading: 'Se încarcă materialele…', emptyTitle: 'Nu există încă materiale pentru această selecție', emptyText: 'Încearcă o altă sesiune sau revino mai târziu.', errorTitle: 'Materialele nu au putut fi încărcate', errorText: 'Verifică conexiunea și încearcă din nou.', retry: 'Încearcă din nou', open: 'Deschide', download: 'Descarcă', downloading: 'Se descarcă…', downloaded: 'Descărcat', downloadError: 'Eroare la descărcare', file: 'Fișier', type: 'Tip' },
  ru: { title: 'Учебные материалы', subtitle: 'Выберите курс и быстро найдите учебные материалы.', selectionTitle: 'Выберите материалы', course: 'Курс', discipline: 'Дисциплина / инструмент', session: 'Курс / сессия', help: 'Выберите курс, дисциплину и сессию, чтобы увидеть доступные материалы.', resultsTitle: 'Доступные материалы', resultsPrompt: 'Выберите все параметры выше.', chooseCourse: 'Выберите курс', chooseDiscipline: 'Выберите дисциплину', chooseSession: 'Выберите курс / сессию', loading: 'Загрузка материалов…', emptyTitle: 'Для этого выбора материалов пока нет', emptyText: 'Попробуйте другую сессию или вернитесь позже.', errorTitle: 'Не удалось загрузить материалы', errorText: 'Проверьте подключение и попробуйте снова.', retry: 'Повторить', open: 'Открыть', download: 'Скачать', downloading: 'Скачивание…', downloaded: 'Скачано', downloadError: 'Ошибка загрузки', file: 'Файл', type: 'Тип' },
};
const repertoireCopy = {
  ro: {
    discipline: 'Repertoriu pentru dirijat',
    levelLabel: 'Cursul în care ai trecut',
    levelHelp: 'Alege cursul indicat în foaia matricolă. Dacă ai trecut de la Curs 3 la Curs 4, alege Curs 4.',
    loading: 'Se încarcă repertoriul…',
    unavailable: 'Repertoriul nu este disponibil',
    noEdition: 'Nu există o ediție activă',
    mySong: 'Cântarea mea',
    openScore: 'Deschide partitura',
    change: 'Schimbă cântarea',
    backToSong: 'Înapoi la cântarea mea',
    changeTitle: 'Alege o altă cântare',
    noAlternatives: 'Nu sunt alte cântări pentru acest curs.',
    cancel: 'Renunță la cântare',
    confirmChoose: (title) => `Rezervi cântarea „${title}” pentru această ediție?`,
    confirmChange: (title) => `Vrei să schimbi cântarea ta cu „${title}”?`,
    confirmCancel: 'Renunți la cântarea aleasă? Locul va redeveni disponibil.',
    saving: 'Se salvează alegerea…',
    cancelling: 'Se eliberează locul…',
    chosen: 'Cântarea a fost aleasă cu succes.',
    changed: 'Cântarea a fost schimbată cu succes.',
    cancelled: 'Ai renunțat la cântare.',
    soldOut: 'Cântarea nu mai are locuri disponibile. Alege o altă cântare.',
    saveFailed: 'Alegerea nu a putut fi salvată. Încearcă din nou.',
    cancelFailed: 'Nu ai putut renunța la cântare. Încearcă din nou.',
    refreshFailed: 'Lista de cântări nu a putut fi actualizată. Încearcă din nou.',
    closed: 'Rezervările pentru această ediție sunt închise.',
    reservedFor: (level) => `Poți rezerva o cântare la ${level}.`,
    search: 'Caută cântări',
    searchHint: 'Titlu, număr sau compozitor',
    noSongs: (level) => `Nu sunt cântări pentru ${level}`,
    noSongsHint: 'Poți verifica alt curs din selecția de mai sus.',
    noMatches: 'Nicio cântare găsită',
    noMatchesHint: 'Încearcă alt titlu, număr sau compozitor.',
    song: 'Cântare',
    songNumber: 'Cântare nr.',
    available: (count) => `${count} ${count === 1 ? 'loc disponibil' : 'locuri disponibile'}`,
    full: 'Locuri ocupate',
    choose: 'Alege cântarea',
    loadFailed: 'Verifică conexiunea și încearcă din nou.',
    participantTitle: 'Confirmă alegerea',
    participantSubmit: 'Confirmă alegerea',
    participantBack: 'Înapoi',
    firstName: 'Prenume',
    lastName: 'Nume',
    enterName: 'Completează numele și prenumele.',
    guestNote: 'Revino în același browser pentru a schimba sau anula alegerea.',
  },
  ru: {
    discipline: 'Репертуар для дирижирования',
    levelLabel: 'Курс, на который вас перевели',
    levelHelp: 'Выберите курс, указанный в зачётной книжке. Например, при переводе с 3-го на 4-й курс выберите «Курс 4».',
    loading: 'Загрузка репертуара…',
    unavailable: 'Репертуар недоступен',
    noEdition: 'Нет активного периода',
    mySong: 'Моё песнопение',
    openScore: 'Открыть партитуру',
    change: 'Сменить песнопение',
    backToSong: 'Вернуться к моему песнопению',
    changeTitle: 'Выберите другое песнопение',
    noAlternatives: 'Для этого курса больше нет других песнопений.',
    cancel: 'Отказаться от песнопения',
    confirmChoose: (title) => `Выбрать песнопение «${title}» на этот период?`,
    confirmChange: (title) => `Заменить текущее песнопение на «${title}»?`,
    confirmCancel: 'Отказаться от выбранного песнопения? Место снова станет доступным.',
    saving: 'Сохраняем выбор…',
    cancelling: 'Освобождаем место…',
    chosen: 'Песнопение успешно выбрано.',
    changed: 'Песнопение успешно заменено.',
    cancelled: 'Вы отказались от песнопения.',
    soldOut: 'Свободных мест больше нет. Выберите другое песнопение.',
    saveFailed: 'Не удалось сохранить выбор. Попробуйте ещё раз.',
    cancelFailed: 'Не удалось отказаться от песнопения. Попробуйте ещё раз.',
    refreshFailed: 'Не удалось обновить список песнопений. Попробуйте ещё раз.',
    closed: 'Выбор песнопений в этом периоде закрыт.',
    reservedFor: (level) => `Выбрать песнопение можно в разделе «${level}».`,
    search: 'Поиск песнопений',
    searchHint: 'Название, номер или автор',
    noSongs: (level) => `Нет песнопений для уровня «${level}»`,
    noSongsHint: 'Выберите другой курс выше.',
    noMatches: 'Песнопения не найдены',
    noMatchesHint: 'Попробуйте другое название, номер или имя автора.',
    song: 'Песнопение',
    songNumber: 'Песнопение №',
    available: (count) => `Свободных мест — ${count}`,
    full: 'Все места заняты',
    choose: 'Выбрать песнопение',
    loadFailed: 'Проверьте подключение и попробуйте ещё раз.',
    participantTitle: 'Подтвердите выбор',
    participantSubmit: 'Подтвердить выбор',
    participantBack: 'Назад',
    firstName: 'Имя',
    lastName: 'Фамилия',
    enterName: 'Укажите имя и фамилию.',
    guestNote: 'Чтобы изменить или отменить выбор, откройте эту страницу в том же браузере.',
  },
};
const repertoirePageCopy = {
  ro: { title: 'Repertoriu pentru dirijat', subtitle: 'Consultă partiturile și alege cântarea pe care o vei dirija.', selectionTitle: 'Alege repertoriul', resultsTitle: 'Cântări disponibile', resultsPrompt: 'Alege cursul pentru a vedea cântările.', courseBack: 'Înapoi la Dirijori de cor' },
  ru: { title: 'Репертуар для дирижирования', subtitle: 'Откройте партитуры и выберите песнопение для дирижирования.', selectionTitle: 'Выберите репертуар', resultsTitle: 'Доступные песнопения', resultsPrompt: 'Выберите курс, чтобы увидеть песнопения.', courseBack: 'Назад к курсу дирижирования' },
};
const els = { course: document.querySelector('#materialsCourse'), discipline: document.querySelector('#materialsDiscipline'), session: document.querySelector('#materialsSession'), context: document.querySelector('#materialsResultsContext'), mount: document.querySelector('#materialsResultsMount'), results: document.querySelector('.materials-results') };
const sessionLabel = document.querySelector('#materialsSessionLabel');
const selectionHelp = document.querySelector('#materialsSelectionHelp');
const participantDialog = document.querySelector('#repertoireParticipantDialog');
const participantForm = document.querySelector('#repertoireParticipantForm');
const participantSong = document.querySelector('#repertoireParticipantSong');
const guestNote = document.querySelector('#repertoireGuestNote');
let materials = [], unsubscribe, listenerVersion = 0, renderVersion = 0, loadState = 'loading', state = readState(), repertoireLoadKey = '', repertoireRequestId = 0;
let repertoireState = null, repertoireSearch = '';
let repertoireChanging = false, repertoirePending = '', repertoireFeedback = null;
let participantChoice = null, browserGuestToken = '';
const lang = () => window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
const t = (key) => (repertoirePage && repertoirePageCopy[lang()][key]) || copy[lang()][key] || copy.ro[key] || key;
const translated = (key, fallback) => { const value = window.i18n?.t?.(key); return value && value !== key ? value : fallback; };
const escape = (value) => window.SafeDOM?.escapeHTML ? window.SafeDOM.escapeHTML(value ?? '') : String(value ?? '');
const safeURL = (value) => window.SafeDOM?.safeURL ? window.SafeDOM.safeURL(value) : String(value || '');
const catalog = () => window.MHO_EXAM_CATALOG || [];
const selectedCourse = () => catalog().find((course) => course.course === state.course) || null;
const courseName = (course) => translated(`materials-course-${String(course?.course || '').toLowerCase()}`, course?.courseLabel || course?.course || '');
const sessionName = (value) => String(value || '').replace(/^Sesia/i, translated('materials-session-label', 'Curs'));
const sessionsFor = (course) => course?.course === 'Dirijor' ? DIRIJOR_COURSE_SESSIONS : course?.course === 'ORNI' ? [...baseSessions, 'Sesia 7'] : baseSessions;
function disciplinesFor(course) {
  if (repertoirePage) return [{ slug: repertoireSlug, instrument: repertoireCopy[lang()].discipline, category: 'repertoire' }];
  if (!course) return [];
  return [
    { slug: '__theory__', materialSlug: '__general__', instrument: translated('common-theory', 'Teorie'), category: 'teorie' },
    { slug: '__solfegiu__', materialSlug: '__general__', instrument: translated('materials-solfeggio', 'Solfegiu'), category: 'solfegiu' },
    ...(course.items || []).map((item) => ({ ...item, materialSlug: item.slug, category: 'instrument' })),
  ];
}
const selectedDiscipline = () => disciplinesFor(selectedCourse()).find((item) => item.slug === state.instrument) || null;
const disciplineName = (item) => translated(`materials-folder-${item?.slug}`, item?.instrument || '');
function categoryName(category) { const map = { cantari: ['materials-category-songs', 'Cântări'], note: ['materials-category-notes', 'Note'], teorie: ['materials-category-theory', 'Lecții de teorie'], solfegiu: ['materials-category-solfeggio', 'Lecții de solfegiu'] }; return translated(...(map[category] || ['', category || ''])); }
function readState() {
  const params = new URLSearchParams(window.location.search);
  if (repertoirePage) return { course: 'Dirijor', instrument: repertoireSlug, session: params.get('session') || '' };
  const course = params.get('course');
  return { course: aliases[course] || course || '', instrument: params.get('instrument') || params.get('folder') || '', session: params.get('session') || '' };
}
function redirectLegacyRepertoire() {
  if (repertoirePage || state.instrument !== repertoireSlug) return false;
  const destination = new URL('repertoriu-dirijor.html', location.href);
  if (state.session) destination.searchParams.set('session', state.session);
  location.replace(destination.href);
  return true;
}
function writeState() {
  const url = new URL(location.pathname, location.href);
  if (!repertoirePage && state.course) url.searchParams.set('course', state.course);
  if (!repertoirePage && state.instrument) url.searchParams.set('instrument', state.instrument);
  if (state.session) url.searchParams.set('session', state.session);
  history.pushState({}, '', url);
  window.dispatchEvent(new Event('mho:course-context-change'));
}
function populate() {
  if (!repertoirePage) {
    const courses = catalog();
    if (!courses.some((course) => course.course === state.course)) state = { course: '', instrument: '', session: '' };
    els.course.innerHTML = `<option value="">${escape(t('chooseCourse'))}</option>${courses.map((course) => `<option value="${escape(course.course)}">${escape(courseName(course))}</option>`).join('')}`; els.course.value = state.course;
    const disciplines = disciplinesFor(selectedCourse());
    if (!disciplines.some((item) => item.slug === state.instrument)) state.instrument = '';
    els.discipline.disabled = !state.course; els.discipline.innerHTML = `<option value="">${escape(t('chooseDiscipline'))}</option>${disciplines.map((item) => `<option value="${escape(item.slug)}">${escape(disciplineName(item))}</option>`).join('')}`; els.discipline.value = state.instrument;
  }
  const sessions = sessionsFor(selectedCourse());
  if (state.course === 'Dirijor') state.session = dirijorCourseSession(state.session);
  if (!sessions.includes(state.session)) state.session = '';
  els.session.disabled = !state.instrument; els.session.innerHTML = `<option value="">${escape(t('chooseSession'))}</option>${sessions.map((value) => `<option value="${escape(value)}">${escape(sessionName(value))}</option>`).join('')}`; els.session.value = state.session;
}
function stateCard(kind, title, detail, action = '') { return `<div class="materials-state materials-state-${kind}"><span class="materials-state-icon" aria-hidden="true">${kind === 'error' ? '!' : '—'}</span><div><h3>${escape(title)}</h3>${detail ? `<p>${escape(detail)}</p>` : ''}${action}</div></div>`; }
function rowsForSelection() {
  const course = selectedCourse(), discipline = selectedDiscipline(); if (!course || !discipline || !state.session) return [];
  const categories = discipline.category === 'instrument' ? ['cantari', 'note'] : [discipline.category], seen = new Set();
  return materials.filter((item) => {
    const matchesSession = item.session === '__all__' || (course.course === 'Dirijor'
      ? matchesDirijorCourse(item.session, state.session) : item.session === state.session);
    const matches = String(item.course || '').toLowerCase() === course.course.toLowerCase() && categories.includes(item.category || 'cantari') &&
      (item.instrumentSlug === discipline.materialSlug || item.instrumentSlug === '__general__') && matchesSession;
    if (!matches || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}
function guestReservationToken(create = false) {
  try {
    const saved = window.localStorage.getItem(guestTokenStorageKey);
    if (/^[a-f0-9]{64}$/.test(saved || '')) browserGuestToken = saved;
  } catch {
    // A browser without local storage can still keep its choice until this page closes.
  }
  if (!browserGuestToken && create) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    browserGuestToken = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    try { window.localStorage.setItem(guestTokenStorageKey, browserGuestToken); } catch {}
  }
  return browserGuestToken;
}
function renderRepertoireSongs(songs, canChoose, labels, list) {
  const needle = repertoireSearch.trim().toLocaleLowerCase();
  const matches = songs.filter((song) => `${song.title} ${song.composer || ''} ${song.songNumber || ''}`.toLocaleLowerCase().includes(needle));
  if (!matches.length) {
    list.innerHTML = stateCard('empty', labels.noMatches, labels.noMatchesHint);
    return;
  }

  list.innerHTML = `<div class="materials-list">${matches.map((song) => {
    const score = safeURL(song.scoreUrl);
    const hasPlaces = song.availablePlaces > 0;
    const bookable = hasPlaces && canChoose && song.canReserve !== false;
    const caption = song.songNumber ? `${labels.songNumber} ${song.songNumber}` : labels.song;
    return `<article class="materials-item materials-repertoire-item">
      <div class="materials-item-copy">
        <p class="materials-item-category">${escape(caption)}</p>
        <h3>${escape(song.title)}</h3>
        ${song.composer ? `<p class="materials-item-description">${escape(song.composer)}</p>` : ''}
        <p class="materials-repertoire-level">${escape(hasPlaces ? labels.available(song.availablePlaces) : labels.full)}</p>
      </div>
      ${score || bookable ? `<div class="materials-item-actions">
        ${score ? `<a class="materials-open" href="${score}" target="_blank" rel="noopener">${escape(labels.openScore)}</a>` : ''}
        ${bookable ? `<button type="button" class="materials-download" data-repertoire-song="${escape(song.id)}"${repertoirePending ? ' disabled' : ''}>${escape(labels.choose)}</button>` : ''}
      </div>` : ''}
    </article>`;
  }).join('')}</div>`;
}

function renderRepertoire() {
  const data = repertoireState;
  const labels = repertoireCopy[lang()];
  const feedback = repertoirePending
    ? { kind: 'info', key: repertoirePending }
    : repertoireFeedback;
  const message = feedback ? `<p class="materials-repertoire-feedback" data-kind="${feedback.kind}" role="${feedback.kind === 'error' ? 'alert' : 'status'}" tabindex="-1" data-repertoire-focus>${escape(labels[feedback.key])}</p>` : '';
  if (!data) {
    els.mount.innerHTML = stateCard('loading', labels.loading);
    return;
  }
  if (data.error || !data.edition) {
    els.mount.innerHTML = data.error
      ? stateCard('error', labels.unavailable, labels.loadFailed, `<button type="button" class="materials-retry" data-materials-retry>${escape(t('retry'))}</button>`)
      : stateCard('empty', labels.noEdition);
    return;
  }

  const level = sessionName(state.session);
  const reservation = data.reservation;
  const songs = (data.songs || []).filter((song) => song.id !== reservation?.songId);
  const canReserve = data.canReserve ?? (data.staff === true || (data.enrolled === true && data.level === data.assignedLevel));
  const enrolledSession = dirijorCourseSession(data.assignedLevel) || dirijorSharedSession(data.assignedLevel);
  const canChoose = canReserve && data.edition.selectionOpen;
  const changing = reservation && repertoireChanging && canChoose;
  const reservationSession = dirijorCourseSession(reservation?.level) || dirijorSharedSession(reservation?.level);
  const score = safeURL(reservation?.scoreUrl);
  const disabled = repertoirePending ? ' disabled' : '';
  const notice = !data.edition.selectionOpen ? labels.closed
    : !canReserve && enrolledSession ? labels.reservedFor(sessionName(enrolledSession)) : '';
  const noticeMarkup = notice ? `<p class="materials-repertoire-note">${escape(notice)}</p>` : '';
  const mySong = reservation ? `<section class="materials-repertoire-my-song" aria-label="${escape(labels.mySong)}">
    <div class="materials-item-copy">
      <p class="materials-item-category">${escape(labels.mySong)}</p>
      <h3 tabindex="-1" data-repertoire-song-title>${escape(reservation.title)}</h3>
      ${reservation.composer ? `<p class="materials-item-description">${escape(reservation.composer)}</p>` : ''}
      <small>${escape([data.edition.label, reservationSession ? sessionName(reservationSession) : level].filter(Boolean).join(' · '))}</small>
    </div>
    <div class="materials-item-actions">
      ${score ? `<a class="materials-open" href="${score}" target="_blank" rel="noopener">${escape(labels.openScore)}</a>` : ''}
      ${canChoose ? `<button type="button" class="${changing ? 'materials-open' : 'materials-download'}" data-repertoire-change aria-expanded="${Boolean(changing)}"${disabled}>${escape(changing ? labels.backToSong : labels.change)}</button>` : ''}
      <button type="button" class="materials-open" data-repertoire-cancel${disabled}>${escape(labels.cancel)}</button>
    </div>
  </section>` : '';
  if (reservation && !changing) {
    els.mount.innerHTML = message + mySong + noticeMarkup;
    return;
  }
  if (!songs.length) {
    els.mount.innerHTML = message + mySong + (changing
      ? `<p class="materials-repertoire-note">${escape(labels.noAlternatives)}</p>`
      : stateCard('empty', labels.noSongs(level), labels.noSongsHint));
    return;
  }

  els.mount.innerHTML = `${message}${mySong}${noticeMarkup}
    ${changing ? `<h3 class="materials-repertoire-change-heading" tabindex="-1" data-repertoire-focus>${escape(labels.changeTitle)}</h3>` : ''}
    <div class="materials-repertoire-search">
      <label for="materialsRepertoireSearch">${escape(labels.search)}</label>
      <input id="materialsRepertoireSearch" type="search" value="${escape(repertoireSearch)}" placeholder="${escape(labels.searchHint)}" autocomplete="off" enterkeyhint="search">
    </div>
    <div class="materials-repertoire-results"></div>`;

  const input = els.mount.querySelector('#materialsRepertoireSearch');
  const list = els.mount.querySelector('.materials-repertoire-results');
  const updateList = () => renderRepertoireSongs(songs, canChoose, labels, list);
  input.addEventListener('input', () => {
    repertoireSearch = input.value;
    updateList();
  });
  updateList();
}
async function loadRepertoire(keepCurrent = false) {
  const requestId = ++repertoireRequestId, requestedLevel = state.session;
  try {
    await auth.authStateReady?.();
    if (requestId !== repertoireRequestId) return false;
    const guestToken = auth.currentUser ? '' : guestReservationToken();
    const call = httpsCallable(functions, 'getMyConductingRepertoire');
    let result, lastError;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try { result = await call({ requestedLevel, ...(guestToken ? { guestToken } : {}) }); break; }
      catch (error) { lastError = error; if (['permission-denied', 'unauthenticated', 'invalid-argument', 'failed-precondition'].includes(String(error?.code || '').split('/').pop())) throw error; await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1))); }
    }
    if (!result) throw lastError || new Error('repertoire-load-failed');
    if (requestId !== repertoireRequestId || requestedLevel !== state.session) return;
    repertoireState = result.data;
  } catch (error) {
    if (requestId !== repertoireRequestId || requestedLevel !== state.session) return;
    console.error('Repertoire loading failed', error);
    if (keepCurrent) return false;
    repertoireState = { error: true };
    render();
    return false;
  }
  render();
  return true;
}
function renderRows(rows) {
  if (!rows.length) { els.mount.innerHTML = stateCard('empty', t('emptyTitle'), t('emptyText')); return; }
  els.mount.innerHTML = `<div class="materials-list">${rows.map((item) => {
    const url = safeURL(item.fileURL), title = item.title || item.fileName || translated('nav-materials', 'Material'), type = item.fileType || (item.fileName || '').split('.').pop()?.toUpperCase() || '';
    return `<article class="materials-item"><div class="materials-item-copy"><p class="materials-item-category">${escape(item.categoryLabel || categoryName(item.category))}</p><h3>${escape(title)}</h3>${item.description ? `<p class="materials-item-description">${escape(item.description)}</p>` : ''}<dl class="materials-item-meta"><div><dt>${escape(t('file'))}</dt><dd>${escape(item.fileName || '—')}</dd></div>${type ? `<div><dt>${escape(t('type'))}</dt><dd>${escape(type)}</dd></div>` : ''}</dl></div>${url ? `<div class="materials-item-actions"><a class="materials-open" href="${url}" target="_blank" rel="noopener" data-open-material="${escape(item.id)}">${escape(t('open'))}</a><button type="button" class="materials-download" data-download-material="${url}" data-file-name="${escape(item.fileName || title)}" data-material-id="${escape(item.id)}" data-course="${escape(item.course || '')}" data-instrument="${escape(item.instrument || '')}" data-instrument-slug="${escape(item.instrumentSlug || '')}" data-session="${escape(item.session || '')}" data-category="${escape(item.category || '')}">${escape(t('download'))}</button></div>` : ''}</article>`;
  }).join('')}</div>`;
}
function render() {
  const request = ++renderVersion; populate(); if (request !== renderVersion) return;
  const isRepertoire = selectedDiscipline()?.category === 'repertoire';
  const labels = repertoireCopy[lang()];
  sessionLabel.textContent = isRepertoire ? labels.levelLabel : t('session');
  selectionHelp.textContent = isRepertoire ? labels.levelHelp : t('help');
  selectionHelp.classList.toggle('materials-repertoire-level-help', isRepertoire);
  const complete = state.course && state.instrument && state.session; els.results.setAttribute('aria-busy', String(Boolean(complete) && !isRepertoire && loadState === 'loading'));
  els.results.toggleAttribute('data-selection-ready', Boolean(complete));
  if (!complete) { els.context.textContent = t('resultsPrompt'); els.mount.innerHTML = ''; return; }
  els.context.textContent = isRepertoire ? sessionName(state.session) : `${courseName(selectedCourse())} / ${disciplineName(selectedDiscipline())} / ${sessionName(state.session)}`;
  if (isRepertoire) {
    const key = `${state.course}|${state.instrument}|${state.session}`;
    if (key !== repertoireLoadKey) {
      repertoireLoadKey = key;
      repertoireState = null;
      repertoireChanging = false;
      repertoireSearch = '';
      repertoireFeedback = null;
      loadRepertoire();
    }
    els.results.setAttribute('aria-busy', String(!repertoireState));
    renderRepertoire();
    return;
  }
  if (loadState === 'loading') els.mount.innerHTML = stateCard('loading', t('loading')); else if (loadState === 'error') els.mount.innerHTML = stateCard('error', t('errorTitle'), t('errorText'), `<button type="button" class="materials-retry" data-materials-retry>${escape(t('retry'))}</button>`); else renderRows(rowsForSelection());
}
function listen() {
  const version = ++listenerVersion;
  unsubscribe?.();
  loadState = 'loading';
  render();
  unsubscribe = onSnapshot(query(collection(db, 'courseMaterials'), orderBy('createdAt', 'desc')), (snapshot) => {
    if (version !== listenerVersion) return;
    materials = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    loadState = 'ready';
    render();
  }, (error) => {
    if (version !== listenerVersion) return;
    console.error(error);
    loadState = 'error';
    render();
  });
}
async function download(url, name, button) { const previous = button.textContent; button.disabled = true; button.textContent = t('downloading'); try { const response = await fetch(url); if (!response.ok) throw new Error('Download failed'); const objectURL = URL.createObjectURL(await response.blob()), link = document.createElement('a'); link.href = objectURL; link.download = name || 'material'; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(objectURL); button.textContent = t('downloaded'); window.MHOAnalytics?.capture?.('material_downloaded', { materialId: button.dataset.materialId || '', course: button.dataset.course || '', instrument: button.dataset.instrument || '', instrumentSlug: button.dataset.instrumentSlug || '', session: button.dataset.session || '', category: button.dataset.category || '' }); } catch (error) { console.error(error); button.textContent = t('downloadError'); } finally { setTimeout(() => { button.textContent = previous; button.disabled = false; }, 1500); } }
function focusRepertoire() {
  const target = els.mount.querySelector('[data-repertoire-focus]') || els.mount.querySelector('[data-repertoire-song-title]');
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

async function updateRepertoire(action, song, participant) {
  if (repertoirePending || !repertoireState) return;
  const original = repertoireState;
  const labels = repertoireCopy[lang()];
  const previous = original.reservation;
  if (action === 'change' && repertoireChanging) {
    repertoireChanging = false;
    repertoireFeedback = null;
    renderRepertoire();
    focusRepertoire();
    return;
  }
  if (action === 'save' && (!song || (previous && !repertoireChanging))) return;
  if (action === 'save' && !participant && !window.confirm(previous ? labels.confirmChange(song.title) : labels.confirmChoose(song.title))) return;
  if (action === 'cancel' && (!previous || !window.confirm(labels.confirmCancel))) return;

  const selection = state;
  const uid = auth.currentUser?.uid;
  const isCurrent = () => selection === state && uid === auth.currentUser?.uid;
  repertoirePending = action === 'change' ? 'loading' : action === 'save' ? 'saving' : 'cancelling';
  repertoireFeedback = null;
  renderRepertoire();
  try {
    if (action === 'change') {
      const loaded = await loadRepertoire(true);
      if (isCurrent()) {
        repertoireSearch = '';
        repertoireChanging = loaded && Boolean(repertoireState.reservation);
        if (!loaded) repertoireFeedback = { kind: 'error', key: 'refreshFailed' };
      }
      return;
    }

    const guestToken = uid ? '' : guestReservationToken(Boolean(song));
    const identity = guestToken ? { guestToken } : {};
    const payload = song ? { ...identity, requestedLevel: selection.session, songId: song.id, ...participant } : identity;
    const callable = song ? 'reserveConductingSong' : 'cancelMyConductingSong';
    const { data: result } = await httpsCallable(functions, callable)(payload);
    if (!result?.ok) throw new Error('Repertoire change was not confirmed.');
    if (!isCurrent()) return;

    repertoireRequestId += 1;
    repertoireSearch = '';
    repertoireChanging = false;
    const updated = { ...(repertoireState?.edition ? repertoireState : original) };
    if (song) {
      updated.reservation = result.reservation || { ...song, songId: song.id };
      updated.needsName = false;
      repertoireFeedback = { kind: 'success', key: result.action === 'changed' || previous ? 'changed' : 'chosen' };
    } else {
      updated.reservation = null;
      updated.songs = updated.songs?.map((item) => item.id === previous.songId
        ? { ...item, availablePlaces: item.availablePlaces + 1 } : item);
      repertoireFeedback = { kind: 'success', key: 'cancelled' };
    }
    repertoireState = updated;
    if (!song) await loadRepertoire(true);
  } catch (error) {
    if (!isCurrent()) return;
    const soldOut = action === 'save' && String(error?.code || '').includes('resource-exhausted');
    if (soldOut && repertoireState?.songs) {
      repertoireState.songs = repertoireState.songs.map((item) => item.id === song.id
        ? { ...item, availablePlaces: 0 } : item);
    }
    const key = soldOut ? 'soldOut' : { save: 'saveFailed', cancel: 'cancelFailed', change: 'refreshFailed' }[action];
    repertoireFeedback = { kind: 'error', key };
  } finally {
    repertoirePending = '';
    if (isCurrent()) {
      render();
      focusRepertoire();
    } else if (selectedDiscipline()?.category === 'repertoire' && state.session) {
      repertoireLoadKey = '';
      render();
    }
  }
}

function translate() {
  document.querySelectorAll('[data-materials-text]').forEach((node) => { node.textContent = t(node.dataset.materialsText); });
  const labels = repertoireCopy[lang()];
  participantDialog?.querySelectorAll('[data-repertoire-text]').forEach((node) => {
    node.textContent = labels[node.dataset.repertoireText];
  });
  document.title = `${t('title')} - MHO Music Academy`;
}

document.querySelector('#repertoireParticipantBack')?.addEventListener('click', () => participantDialog.close());
participantDialog?.addEventListener('close', () => {
  participantChoice = null;
  participantForm.reset();
  for (const input of participantForm.querySelectorAll('input')) input.setCustomValidity('');
});
participantForm?.addEventListener('input', (event) => event.target.setCustomValidity?.(''));
participantForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const choice = participantChoice;
  if (!choice || choice.selection !== state || choice.uid !== auth.currentUser?.uid) {
    participantDialog.close();
    return;
  }
  const participant = {};
  for (const name of ['firstName', 'lastName']) {
    const input = participantForm.elements.namedItem(name);
    participant[name] = input.value.trim();
    if (!/\p{L}/u.test(participant[name])) input.setCustomValidity(repertoireCopy[lang()].enterName);
  }
  if (!participantForm.reportValidity()) return;
  participantDialog.close();
  updateRepertoire('save', choice.song, participant);
});
els.course?.addEventListener('change', () => { repertoireRequestId += 1; state = { course: els.course.value, instrument: '', session: '' }; repertoireState = null; repertoireLoadKey = ''; writeState(); render(); });
els.discipline?.addEventListener('change', () => { repertoireRequestId += 1; state = { ...state, instrument: els.discipline.value, session: '' }; repertoireState = null; repertoireLoadKey = ''; writeState(); render(); });
els.session.addEventListener('change', () => { repertoireRequestId += 1; state = { ...state, session: els.session.value }; repertoireState = null; repertoireLoadKey = ''; writeState(); render(); });
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-materials-retry]')) {
    repertoireState = null;
    repertoireLoadKey = '';
    render();
    return;
  }
  const open = event.target.closest('[data-open-material]');
  if (open) {
    window.MHOAnalytics?.capture?.('material_opened', { materialId: open.dataset.openMaterial || '' });
    return;
  }
  const button = event.target.closest('[data-download-material]');
  if (button) download(button.dataset.downloadMaterial, button.dataset.fileName, button);
  const songButton = event.target.closest('[data-repertoire-song]:enabled');
  if (songButton) {
    const song = repertoireState?.songs?.find((item) => item.id === songButton.dataset.repertoireSong);
    if (song && repertoireState.needsName) {
      const uid = auth.currentUser?.uid;
      participantChoice = { song, selection: state, uid };
      participantSong.textContent = song.title;
      guestNote.hidden = Boolean(uid);
      participantDialog.showModal();
    } else {
      updateRepertoire('save', song);
    }
  }
  if (event.target.closest('[data-repertoire-change]:enabled')) updateRepertoire('change');
  if (event.target.closest('[data-repertoire-cancel]:enabled')) updateRepertoire('cancel');
});
window.addEventListener('popstate', () => {
  if (participantDialog?.open) participantDialog.close();
  repertoireRequestId += 1;
  repertoireLoadKey = '';
  state = readState();
  if (!redirectLegacyRepertoire()) render();
});
window.addEventListener('mho:language-change', () => { translate(); render(); });
if (!redirectLegacyRepertoire()) {
  translate();
  if (repertoirePage) {
    render();
    onAuthStateChanged(auth, () => {
      if (participantDialog.open && participantChoice?.uid !== auth.currentUser?.uid) participantDialog.close();
      if (state.session) {
        repertoireLoadKey = '';
        render();
      }
    });
  } else {
    listen();
  }
}
