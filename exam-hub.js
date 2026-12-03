import { DIRIJOR_THEORY_SESSIONS, dirijorTheorySession } from './exam-assignment-context.js?v=20261116-dirijor-levels';

// Exam Center selection and navigation.
(() => {
  const catalog = window.MHO_EXAM_CATALOG || [];
  const sessions = ['Sesia 1-2', 'Sesia 3-4', 'Sesia 5-6'];
  const orniSessions = [...sessions, 'Sesia 7'];
  const dirijorSessions = [
    'Sesia 1 (grupa B)', 'Sesia 2 (grupa A)',
    'Sesia 3 (armonie)', 'Sesia 4 (armonie)',
    'Sesia 5 (armonie)', 'Sesia 6 (armonie)',
  ];
  const standardGroups = ['G', 'B', 'V', 'A', 'Armonie'];
  const copy = {
    ro: {
      title: 'Centrul de examene', subtitle: 'Selectează cursul și găsește rapid examenele tale.',
      selection: 'Alege examenul', course: 'Curs', discipline: 'Disciplină / instrument',
      session: 'Curs / sesiune', group: 'Grupă', chooseCourse: 'Selectează cursul',
      chooseDiscipline: 'Selectează teoria sau instrumentul', chooseSession: 'Selectează cursul',
      chooseGroup: 'Selectează grupa', theory: 'Teorie', download: 'Descarcă examenul',
      tasks: 'Vezi sarcinile în Dashboard', tasksHint: 'Cerințe și termene',
      upload: 'Încarcă lucrarea', ready: 'Alege următorul pas',
      empty: 'Alege opțiunile de mai sus pentru a continua.',
      downloadHint: 'Fișiere publicate', uploadHint: 'Formularul de trimitere',
    },
    ru: {
      title: 'Центр экзаменов', subtitle: 'Выберите курс и быстро найдите свои экзамены.',
      selection: 'Выберите экзамен', course: 'Курс', discipline: 'Дисциплина / инструмент',
      session: 'Курс / сессия', group: 'Группа', chooseCourse: 'Выберите курс',
      chooseDiscipline: 'Выберите теорию или инструмент', chooseSession: 'Выберите курс',
      chooseGroup: 'Выберите группу', theory: 'Теория', download: 'Скачать экзамен',
      tasks: 'Посмотреть задания в панели ученика', tasksHint: 'Задания и сроки',
      upload: 'Загрузить работу', ready: 'Выберите следующий шаг',
      empty: 'Выберите параметры выше, чтобы продолжить.',
      downloadHint: 'Опубликованные файлы', uploadHint: 'Форма отправки',
    },
  };
  const ids = ['course', 'discipline', 'session', 'group'];
  const fields = Object.fromEntries(ids.map((id) => [id, document.getElementById(`examCenter${id[0].toUpperCase()}${id.slice(1)}`)]));
  const rows = {
    session: document.getElementById('examCenterSessionField'),
    group: document.getElementById('examCenterGroupField'),
  };
  const actions = document.getElementById('examCenterActions');
  const empty = document.getElementById('examCenterEmpty');
  const download = document.getElementById('examCenterDownload');
  const upload = document.getElementById('examCenterUpload');
  const uploadHint = document.getElementById('examCenterUploadHint');
  const readyTitle = document.getElementById('examCenterReadyTitle');
  const hint = document.getElementById('examCenterHint');
  const tasks = document.getElementById('examCenterTasks');
  const summary = document.getElementById('examCenterSummary');
  const sessionGuide = document.getElementById('examCenterSessionGuide');
  const state = { course: '', discipline: '', session: '', group: '' };
  const params = new URLSearchParams(window.location.search);
  const alias = params.has('folder') && !params.has('instrument') ? 'folder' : 'instrument';
  const tr = (key) => copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'][key];
  const i18n = (key, fallback) => {
    const value = window.i18n?.t?.(key);
    return value && value !== key ? value : fallback;
  };
  const course = () => catalog.find((item) => item.course === state.course);
  const instrument = () => course()?.items?.find((item) => item.slug === state.discipline);
  const theory = () => state.discipline === '__theory__';
  const sessionValues = () => theory() ? (state.course === 'Dirijor' ? DIRIJOR_THEORY_SESSIONS : state.course === 'ORNI' ? orniSessions : sessions)
    : state.course === 'ORNI' ? orniSessions
    : state.course === 'Dirijor' ? dirijorSessions : [];
  const groupValues = () => state.course !== 'Dirijor' && (theory() || state.course !== 'ORNI') ? standardGroups : [];
  const sessionLabel = (value) => (state.course === 'Dirijor' ? value.replace(/\s*\([^)]*\)/g, '') : value).replace(/^Sesia/, i18n('materials-session-label', 'Curs'));
  const groupLabel = (value) => i18n(value === 'Armonie' ? 'group-harmony' : `group-${value.toLowerCase()}`, value);
  const valid = () => Boolean(course() && (theory() || instrument()) &&
    (!sessionValues().length || sessionValues().includes(state.session)) &&
    (!groupValues().length || groupValues().includes(state.group)));
  const getSelection = () => ({
    ...state,
    valid: valid(),
    uploadOnly: state.course === 'Dirijor' && state.discipline === 'dirijor-chp',
  });
  window.MHOExamCenter = { getSelection };

  function fill(select, options, placeholder) {
    select.replaceChildren();
    select.add(new Option(placeholder, ''));
    options.forEach(([value, label]) => select.add(new Option(label, value)));
  }

  function render() {
    const isDirijor = state.course === 'Dirijor';
    document.documentElement.lang = window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
    document.title = `${tr('title')} - MHO Music Academy`;
    document.getElementById('examCenterTitle').textContent = tr('title');
    document.getElementById('examCenterSubtitle').textContent = tr('subtitle');
    document.getElementById('examCenterSelectionTitle').textContent = tr('selection');
    ids.forEach((id) => { document.getElementById(`examCenter${id[0].toUpperCase()}${id.slice(1)}Label`).textContent = tr(id); });
    if (isDirijor) document.getElementById('examCenterSessionLabel').textContent = i18n('exam-completed-course', 'Cursul urmat');
    document.getElementById('examCenterDownloadTitle').textContent = tr(theory() ? 'download' : 'tasks');
    document.getElementById('examCenterUploadTitle').textContent = tr('upload');
    document.getElementById('examCenterDownloadHint').textContent = tr(theory() ? 'downloadHint' : 'tasksHint');
    uploadHint.textContent = tr('uploadHint');
    readyTitle.textContent = tr('ready');
    empty.textContent = tr('empty');

    fill(fields.course, catalog.map((item) => [item.course, i18n(`materials-course-${item.course.toLowerCase()}`, item.courseLabel || item.course)]), tr('chooseCourse'));
    fields.course.value = state.course;
    const choices = course() ? [['__theory__', tr('theory')], ...(course().items || []).map((item) => [item.slug, i18n(`materials-folder-${item.slug}`, item.instrument)])] : [];
    fill(fields.discipline, choices, tr('chooseDiscipline'));
    fields.discipline.disabled = !course();
    fields.discipline.value = state.discipline;
    rows.session.hidden = !sessionValues().length || !state.discipline;
    rows.group.hidden = !groupValues().length || !state.discipline;
    rows.session.style.gridColumn = isDirijor ? '1 / -1' : '';
    sessionGuide.hidden = !isDirijor || rows.session.hidden;
    if (sessionGuide.hidden) fields.session.removeAttribute('aria-describedby');
    else fields.session.setAttribute('aria-describedby', sessionGuide.id);
    fill(fields.session, sessionValues().map((item) => [item, sessionLabel(item)]), tr('chooseSession'));
    fields.session.value = state.session;
    fill(fields.group, groupValues().map((item) => [item, groupLabel(item)]), tr('chooseGroup'));
    fields.group.value = state.group;

    const selection = getSelection();
    const { valid: ready, uploadOnly } = selection;
    actions.hidden = !ready;
    empty.hidden = ready;
    download.hidden = uploadOnly || (theory() && state.course === 'ORNI');
    uploadHint.hidden = uploadOnly;
    readyTitle.hidden = uploadOnly;
    hint.hidden = !theory();
    tasks.textContent = tr('tasks');
    if (ready) {
      const makeUrl = (mode) => {
        const url = new URL(mode === 'download' ? 'exam-assignment.html' : 'exam-submit.html', window.location.href);
        url.searchParams.set('course', state.course);
        url.searchParams.set(alias, state.discipline);
        if (state.session) url.searchParams.set('session', state.session);
        if (state.group) url.searchParams.set('group', state.group);
        if (theory()) url.searchParams.set('mode', mode);
        return `${url.pathname}${url.search}`;
      };
      download.href = theory() ? makeUrl('download') : tasks.href;
      upload.href = makeUrl('upload');
      const parts = [fields.course.selectedOptions[0]?.textContent, fields.discipline.selectedOptions[0]?.textContent];
      if (state.session) parts.push(fields.session.selectedOptions[0]?.textContent);
      if (state.group) parts.push(fields.group.selectedOptions[0]?.textContent);
      summary.textContent = parts.filter(Boolean).join(' · ');
    }
    window.dispatchEvent(new CustomEvent('mho:exam-center-selection', { detail: selection }));
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    ['course', 'instrument', 'folder', 'session', 'group'].forEach((key) => url.searchParams.delete(key));
    if (state.course) url.searchParams.set('course', state.course);
    if (state.discipline) url.searchParams.set(alias, state.discipline);
    if (state.session) url.searchParams.set('session', state.session);
    if (state.group) url.searchParams.set('group', state.group);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    window.dispatchEvent(new Event('mho:course-context-change'));
  }

  fields.course.addEventListener('change', () => {
    state.course = fields.course.value;
    state.discipline = state.session = state.group = '';
    render(); syncUrl();
  });
  fields.discipline.addEventListener('change', () => {
    state.discipline = fields.discipline.value;
    state.session = state.group = '';
    render(); syncUrl();
  });
  fields.session.addEventListener('change', () => { state.session = fields.session.value; render(); syncUrl(); });
  fields.group.addEventListener('change', () => { state.group = fields.group.value; render(); syncUrl(); });
  window.addEventListener('mho:language-change', render);

  const initialCourse = catalog.find((item) => item.course === params.get('course') || item.courseLabel === params.get('course'));
  if (initialCourse) {
    state.course = initialCourse.course;
    const discipline = params.get('instrument') || params.get('folder') || '';
    if (discipline === '__theory__' || initialCourse.items.some((item) => item.slug === discipline)) state.discipline = discipline;
    if (state.discipline) {
      const session = params.get('session') || '';
      const group = params.get('group') || '';
      if (theory() && state.course === 'Dirijor') state.session = dirijorTheorySession(session || group);
      else if (sessionValues().includes(session)) state.session = session;
      else if (!theory() && sessionValues().includes(group)) state.session = group;
      if (groupValues().includes(group)) state.group = group;
      else if (!theory() && groupValues().includes(session)) state.group = session;
    }
  }
  render();
  if (state.course === 'Dirijor' && (params.has('group') || (theory() && params.get('session') !== state.session))) syncUrl();
})();
