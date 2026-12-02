import { adminGetConductingVocalTeachers, adminSaveConductingVocalTeacher } from './vocal-teachers-client.js';

const copy = {
  ro: {
    checkingAccess: 'Verificăm accesul',
    checkingDescription: 'Verificăm rolul tău înainte de a deschide panoul.',
    accessUnavailable: 'Nu am putut verifica accesul. Reîncarcă pagina pentru a încerca din nou.',
    breadcrumb: 'Navigare',
    administration: 'Administrare',
    course: 'Dirijori de cor',
    title: 'Profesori de vocal',
    back: 'Înapoi la Dirijori de cor',
    description: 'Stabilește câte locuri oferă fiecare profesor și vezi cine l-a ales.',
    add: 'Adaugă profesor',
    edit: 'Editează',
    editTeacher: 'Editează profesorul',
    close: 'Închide',
    overview: 'Locuri la profesori',
    sections: 'Secțiuni profesori de vocal',
    teachers: 'Profesori',
    teacher: 'Profesor',
    student: 'Cursant',
    assignments: 'Repartizări',
    searchTeachers: 'Caută profesori',
    searchAssignments: 'Caută repartizări',
    teacherPlaceholder: 'Numele profesorului',
    assignmentPlaceholder: 'Cursant sau profesor',
    allTeachers: 'Toți profesorii',
    viewAssignments: 'Vezi cursanții',
    shownCount: count => `${count} în listă`,
    refresh: 'Actualizează lista',
    availableTeachers: 'Profesori cu locuri',
    reservedPlaces: 'Locuri ocupate',
    freePlaces: 'Locuri disponibile',
    total: 'Locuri totale',
    reserved: 'Ocupate',
    available: 'Disponibile',
    visibility: 'Vizibilitate',
    actions: 'Acțiuni',
    loading: 'Se încarcă profesorii și alegerile…',
    empty: 'Lista este goală. Adaugă primul profesor de vocal.',
    emptyAssignments: 'Niciun cursant nu și-a ales încă profesorul.',
    noMatchingTeachers: 'Niciun profesor nu corespunde căutării.',
    noMatchingAssignments: 'Nicio repartizare nu corespunde filtrelor.',
    unknownName: 'Nume indisponibil',
    visible: 'Vizibil cursanților',
    hidden: 'Ascuns cursanților',
    name: 'Nume și prenume',
    capacity: 'Număr total de locuri',
    capacityHelp: 'Poți seta 0 locuri pentru un profesor nou.',
    minimumCapacity: count => `Locuri deja ocupate: ${count}. Acesta este minimul pe care îl poți seta.`,
    studentVisibility: 'Afișează profesorul cursanților',
    visibilityHelp: 'Cursanții își păstrează locurile când ascunzi profesorul.',
    cancel: 'Anulează',
    save: 'Salvează profesorul',
    saving: 'Se salvează…',
    added: 'Profesorul a fost adăugat.',
    updated: 'Modificările au fost salvate.',
    denied: 'Doar administratorii Academiei pot gestiona profesorii de vocal.',
    loadError: 'Nu am putut încărca lista. Încearcă din nou.',
    refreshError: 'Lista afișată poate fi neactualizată. Încearcă să o actualizezi din nou.',
    saveError: 'Nu am putut salva profesorul. Încearcă din nou.',
    invalidName: 'Introdu numele profesorului.',
    invalidInput: 'Verifică numele și numărul de locuri. Numărul trebuie să fie între 0 și 1.000.',
    belowCapacity: 'Numărul total de locuri trebuie să acopere locurile deja ocupate.',
    missingTeacher: 'Profesorul nu mai este disponibil pentru editare. Închide formularul și actualizează lista.',
    alreadyCreated: 'Profesorul a fost deja adăugat cu datele inițiale. Închide formularul și actualizează lista.',
  },
  ru: {
    checkingAccess: 'Проверяем доступ',
    checkingDescription: 'Проверяем вашу роль перед открытием панели.',
    accessUnavailable: 'Не удалось проверить доступ. Обновите страницу и попробуйте снова.',
    breadcrumb: 'Навигация',
    administration: 'Управление',
    course: 'Хоровые дирижёры',
    title: 'Преподаватели по вокалу',
    back: 'Назад к курсу хорового дирижирования',
    description: 'Укажите число мест у каждого преподавателя и посмотрите, кто его выбрал.',
    add: 'Добавить преподавателя',
    edit: 'Изменить',
    editTeacher: 'Изменить преподавателя',
    close: 'Закрыть',
    overview: 'Места у преподавателей',
    sections: 'Разделы преподавателей по вокалу',
    teachers: 'Преподаватели',
    teacher: 'Преподаватель',
    student: 'Учащийся',
    assignments: 'Распределение',
    searchTeachers: 'Поиск преподавателей',
    searchAssignments: 'Поиск по списку',
    teacherPlaceholder: 'Имя преподавателя',
    assignmentPlaceholder: 'Учащийся или преподаватель',
    allTeachers: 'Все преподаватели',
    viewAssignments: 'Показать учащихся',
    shownCount: count => `${count} в списке`,
    refresh: 'Обновить список',
    availableTeachers: 'Преподаватели со свободными местами',
    reservedPlaces: 'Занятые места',
    freePlaces: 'Свободные места',
    total: 'Всего мест',
    reserved: 'Занято',
    available: 'Свободно',
    visibility: 'Видимость',
    actions: 'Действия',
    loading: 'Загружаем преподавателей и списки учащихся…',
    empty: 'Список пуст. Добавьте первого преподавателя вокала.',
    emptyAssignments: 'Пока никто из учащихся не выбрал преподавателя.',
    noMatchingTeachers: 'Поиск не нашёл преподавателей.',
    noMatchingAssignments: 'По заданным фильтрам ничего не найдено.',
    unknownName: 'Имя недоступно',
    visible: 'Виден учащимся',
    hidden: 'Скрыт от учащихся',
    name: 'Имя и фамилия',
    capacity: 'Всего мест',
    capacityHelp: 'Для нового преподавателя можно указать 0 мест.',
    minimumCapacity: count => `Уже занято мест: ${count}. Это минимальное допустимое значение.`,
    studentVisibility: 'Показывать преподавателя учащимся',
    visibilityHelp: 'При скрытии преподавателя за учащимися сохраняются их места.',
    cancel: 'Отмена',
    save: 'Сохранить преподавателя',
    saving: 'Сохранение…',
    added: 'Преподаватель добавлен.',
    updated: 'Изменения сохранены.',
    denied: 'Управлять преподавателями вокала могут только администраторы Академии.',
    loadError: 'Не удалось загрузить список. Попробуйте снова.',
    refreshError: 'Список может быть устаревшим. Попробуйте обновить его снова.',
    saveError: 'Не удалось сохранить преподавателя. Попробуйте снова.',
    invalidName: 'Введите имя преподавателя.',
    invalidInput: 'Проверьте имя и число мест. Допустимое число мест — от 0 до 1 000.',
    belowCapacity: 'Число мест должно быть не меньше числа уже занятых мест.',
    missingTeacher: 'Преподаватель больше недоступен для редактирования. Закройте форму и обновите список.',
    alreadyCreated: 'Преподаватель уже добавлен с исходными данными. Закройте форму и обновите список.',
  },
};

const byId = id => document.getElementById(id);
const addButton = byId('addVocalTeacher');
const refreshButton = byId('refreshVocalTeachers');
const roster = byId('vocalAdminRoster');
const teacherList = byId('vocalAdminTeacherList');
const teacherSearch = byId('vocalAdminTeacherSearch');
const assignmentList = byId('vocalAdminAssignmentList');
const assignmentSearch = byId('vocalAdminAssignmentSearch');
const assignmentTeacher = byId('vocalAdminAssignmentTeacher');
const teachersTab = byId('vocalAdminTeachersTab');
const assignmentsTab = byId('vocalAdminAssignmentsTab');
const tabs = [teachersTab, assignmentsTab];
const totals = byId('vocalAdminTotals');
const status = byId('vocalAdminStatus');
const editor = byId('vocalTeacherEditor');
const editorStatus = byId('vocalEditorStatus');
const form = byId('vocalTeacherForm');
const nameField = byId('vocalTeacherName');
const capacityField = byId('vocalTeacherCapacity');
const activeField = byId('vocalTeacherActive');
const cancelButton = byId('cancelVocalTeacher');
const closeButton = byId('closeVocalTeacher');
const saveButton = byId('saveVocalTeacher');

let data = null;
let loading = false;
let listMessageKey = 'loading';
let savedMessageKey = '';
let editorMessageKey = '';
let accessFailed = false;
let editingId = null;
let creationId = null;
let minimumCapacity = 0;
let saving = false;

const language = () => window.i18n?.getLanguage() === 'ru' ? 'ru' : 'ro';
const tr = key => copy[language()][key];
const format = number => number.toLocaleString(language());
const availablePlaces = teacher => teacher.active ? Math.max(0, teacher.capacity - teacher.reservedCount) : 0;
const searchValue = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
const matchesSearch = (name, query) => searchValue(name).includes(query);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function createCell(label, content, className) {
  const cell = element('td', undefined, className);
  cell.setAttribute('role', 'cell');
  cell.dataset.label = tr(label);
  cell.append(content);
  return cell;
}

function createStateRow(key, columns) {
  const row = element('tr');
  row.setAttribute('role', 'row');
  const cell = element('td', tr(key), 'repertoire-state');
  cell.setAttribute('role', 'cell');
  cell.colSpan = columns;
  row.append(cell);
  return row;
}

function activateTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    byId(tab.getAttribute('aria-controls')).hidden = !active;
  }
}

function createTeacherRow(teacher) {
  const row = element('tr', undefined, 'vocal-admin-teacher');
  row.setAttribute('role', 'row');
  row.dataset.teacherId = teacher.id;
  const badge = element('span', tr(teacher.active ? 'visible' : 'hidden'), 'repertoire-badge');
  badge.classList.toggle('is-inactive', !teacher.active);

  const actions = element('div', undefined, 'repertoire-row-actions');
  const editButton = element('button', tr('edit'), 'repertoire-action vocal-admin-teacher-edit');
  editButton.type = 'button';
  editButton.setAttribute('aria-label', `${tr('editTeacher')} ${teacher.name}`);
  if (loading) editButton.setAttribute('aria-disabled', 'true');
  editButton.addEventListener('click', () => openEditor(teacher));
  actions.append(editButton);

  if (teacher.reservedCount > 0) {
    const viewButton = element('button', tr('viewAssignments'), 'repertoire-action vocal-admin-view-assignments');
    viewButton.type = 'button';
    viewButton.setAttribute('aria-label', `${tr('viewAssignments')} · ${teacher.name}`);
    viewButton.addEventListener('click', () => {
      assignmentTeacher.value = teacher.id;
      assignmentSearch.value = '';
      renderAssignments();
      activateTab(assignmentsTab);
      assignmentsTab.focus();
    });
    actions.append(viewButton);
  }

  row.append(
    createCell('teacher', element('strong', teacher.name), 'repertoire-title'),
    createCell('total', format(teacher.capacity)),
    createCell('reserved', format(teacher.reservedCount)),
    createCell('available', format(availablePlaces(teacher))),
    createCell('visibility', badge),
    createCell('actions', actions),
  );
  return row;
}

function renderTotals() {
  const teachers = data?.teachers || [];
  totals.hidden = !data;
  const available = teachers.filter(teacher => availablePlaces(teacher) > 0);
  byId('vocalAdminAvailableTeachersCount').textContent = format(available.length);
  byId('vocalAdminReservedCount').textContent = format(teachers.reduce((count, teacher) => count + teacher.reservedCount, 0));
  byId('vocalAdminFreeCount').textContent = format(teachers.reduce((count, teacher) => count + availablePlaces(teacher), 0));
}

function renderTeachers() {
  const query = searchValue(teacherSearch.value);
  const compareNames = new Intl.Collator(language(), { sensitivity: 'base' }).compare;
  const teachers = (data?.teachers || []).filter(teacher => matchesSearch(teacher.name, query));
  teachers.sort((a, b) => compareNames(a.name, b.name));
  byId('vocalAdminTeacherCount').textContent = data ? tr('shownCount')(format(teachers.length)) : '';
  const rows = teachers.map(createTeacherRow);
  const emptyState = data ? (data.teachers.length ? 'noMatchingTeachers' : 'empty') : listMessageKey;
  if (!rows.length) rows.push(createStateRow(emptyState, 6));
  teacherList.replaceChildren(...rows);
}

function updateAssignmentFilters() {
  const selectedTeacher = assignmentTeacher.value;
  const compareNames = new Intl.Collator(language(), { sensitivity: 'base' }).compare;
  const teachers = [...(data?.teachers || [])].sort((a, b) => compareNames(a.name, b.name));
  const options = teachers.map(teacher => new Option(teacher.name, teacher.id));
  assignmentTeacher.replaceChildren(new Option(tr('allTeachers'), ''), ...options);
  assignmentTeacher.value = teachers.some(teacher => teacher.id === selectedTeacher) ? selectedTeacher : '';
}

function renderAssignments() {
  const teacherId = assignmentTeacher.value;
  const query = searchValue(assignmentSearch.value);
  const names = new Map((data?.teachers || []).map(teacher => [teacher.id, teacher.name]));
  const compareNames = new Intl.Collator(language(), { sensitivity: 'base' }).compare;
  const assignments = (data?.selections || [])
    .filter(selection => !teacherId || selection.teacherId === teacherId)
    .map(selection => ({
      studentName: selection.studentName || tr('unknownName'),
      teacherName: names.get(selection.teacherId) || tr('unknownName'),
    }))
    .filter(selection => matchesSearch(selection.studentName, query) || matchesSearch(selection.teacherName, query))
    .sort((left, right) => compareNames(left.studentName, right.studentName));
  byId('vocalAdminAssignmentCount').textContent = data ? tr('shownCount')(format(assignments.length)) : '';
  const rows = assignments.map(({ studentName, teacherName }) => {
    const row = element('tr');
    row.setAttribute('role', 'row');
    row.append(createCell('student', element('strong', studentName), 'repertoire-student'), createCell('teacher', teacherName));
    return row;
  });
  const emptyState = data ? (data.selections.length ? 'noMatchingAssignments' : 'emptyAssignments') : listMessageKey;
  if (!rows.length) rows.push(createStateRow(emptyState, 2));
  assignmentList.replaceChildren(...rows);
}

function renderResults() {
  renderTotals();
  renderTeachers();
  updateAssignmentFilters();
  renderAssignments();
}

function renderMessages() {
  const refreshFailed = listMessageKey === 'refreshError';
  const messages = [savedMessageKey, refreshFailed ? listMessageKey : ''].filter(Boolean);
  status.hidden = !messages.length;
  status.classList.toggle('is-error', refreshFailed && !savedMessageKey);
  status.textContent = messages.map(tr).join(' ');
  editorStatus.hidden = !editorMessageKey;
  editorStatus.textContent = editorMessageKey ? tr(editorMessageKey) : '';
  byId('vocalAdminAccessMessage').textContent = tr(accessFailed ? 'accessUnavailable' : 'checkingDescription');
}

function renderEditor() {
  byId('vocalEditorTitle').textContent = tr(editingId ? 'editTeacher' : 'add');
  capacityField.min = String(minimumCapacity);
  byId('vocalCapacityHint').textContent = minimumCapacity ? tr('minimumCapacity')(format(minimumCapacity)) : tr('capacityHelp');
  saveButton.textContent = tr(saving ? 'saving' : 'save');
}

function applyLanguage() {
  document.title = `${tr('title')} — MHO Music Academy`;
  document.querySelectorAll('[data-vocal-copy]').forEach(node => { node.textContent = tr(node.dataset.vocalCopy); });
  document.querySelectorAll('[data-vocal-aria]').forEach(node => node.setAttribute('aria-label', tr(node.dataset.vocalAria)));
  document.querySelectorAll('[data-vocal-placeholder]').forEach(node => { node.placeholder = tr(node.dataset.vocalPlaceholder); });
  renderResults();
  renderMessages();
  renderEditor();
}

const accessError = error => error?.code === 'functions/permission-denied' || error?.code === 'functions/unauthenticated';

async function loadList({ restoreTeacherFocus = null } = {}) {
  if (loading) return;
  loading = true;
  roster.setAttribute('aria-busy', 'true');
  refreshButton.setAttribute('aria-disabled', 'true');
  teacherList.querySelectorAll('.vocal-admin-teacher-edit').forEach(button => button.setAttribute('aria-disabled', 'true'));
  addButton.disabled = true;
  listMessageKey = 'loading';
  if (!data) renderResults();
  renderMessages();
  try {
    data = await adminGetConductingVocalTeachers();
    listMessageKey = '';
  } catch (error) {
    if (accessError(error)) {
      data = null;
      listMessageKey = 'denied';
    } else {
      listMessageKey = data ? 'refreshError' : 'loadError';
    }
  } finally {
    loading = false;
    addButton.disabled = !data;
    refreshButton.removeAttribute('aria-disabled');
    roster.setAttribute('aria-busy', 'false');
    const focus = document.activeElement;
    const focusedRow = focus.closest('[data-teacher-id]');
    const focusSelector = focus.matches('.vocal-admin-view-assignments') ? '.vocal-admin-view-assignments' : '.vocal-admin-teacher-edit';
    const focusId = focusedRow?.dataset.teacherId || (focus === document.body ? restoreTeacherFocus : null);
    renderResults();
    renderMessages();
    if (focusId) {
      const row = [...teacherList.children].find(item => item.dataset.teacherId === focusId);
      (row?.querySelector(focusSelector) || refreshButton).focus();
    }
  }
}

function openEditor(teacher) {
  if (loading || saving) return;
  editingId = teacher?.id ?? null;
  creationId = editingId ? null : crypto.randomUUID();
  minimumCapacity = teacher?.reservedCount ?? 0;
  editorMessageKey = '';
  nameField.value = teacher?.name ?? '';
  capacityField.value = teacher?.capacity ?? '';
  activeField.checked = teacher?.active ?? true;
  renderMessages();
  renderEditor();
  editor.showModal();
}

function setSaving(value) {
  saving = value;
  byId('vocalTeacherFields').disabled = value;
  cancelButton.disabled = value;
  closeButton.disabled = value;
  saveButton.disabled = value;
  renderEditor();
}

async function saveTeacher(event) {
  event.preventDefault();
  if (saving) return;
  const name = nameField.value.trim();
  if (!name) {
    editorMessageKey = 'invalidName';
    renderMessages();
    nameField.focus();
    return;
  }

  const payload = { name, capacity: capacityField.valueAsNumber, active: activeField.checked };
  if (editingId) payload.id = editingId;
  else payload.creationId = creationId;
  editorMessageKey = '';
  renderMessages();
  setSaving(true);
  let savedTeacher;
  try {
    const result = await adminSaveConductingVocalTeacher(payload);
    savedTeacher = result.teacher;
  } catch (error) {
    const messageByCode = {
      'functions/failed-precondition': 'belowCapacity',
      'functions/invalid-argument': 'invalidInput',
      'functions/not-found': 'missingTeacher',
      'functions/already-exists': 'alreadyCreated',
    };
    editorMessageKey = accessError(error) ? 'denied' : (messageByCode[error?.code] || 'saveError');
    if (editorMessageKey === 'belowCapacity' && Number.isInteger(error?.details?.reservedCount)) {
      minimumCapacity = error.details.reservedCount;
    }
  } finally {
    setSaving(false);
    renderMessages();
  }
  if (!savedTeacher) {
    if (editorMessageKey === 'belowCapacity') capacityField.focus();
    return;
  }

  const otherTeachers = data.teachers.filter(teacher => teacher.id !== savedTeacher.id);
  data.teachers = [...otherTeachers, savedTeacher];
  savedMessageKey = editingId ? 'updated' : 'added';
  editor.close();
  if (!matchesSearch(savedTeacher.name, searchValue(teacherSearch.value))) teacherSearch.value = '';
  activateTab(teachersTab);
  await loadList({ restoreTeacherFocus: savedTeacher.id });
}

addButton.addEventListener('click', () => openEditor());
refreshButton.addEventListener('click', () => {
  if (loading) return;
  savedMessageKey = '';
  void loadList();
});
cancelButton.addEventListener('click', () => editor.close());
closeButton.addEventListener('click', () => editor.close());
editor.addEventListener('cancel', event => {
  if (saving) event.preventDefault();
});
form.addEventListener('submit', saveTeacher);
teacherSearch.addEventListener('input', renderTeachers);
assignmentSearch.addEventListener('input', renderAssignments);
assignmentTeacher.addEventListener('change', renderAssignments);
for (const tab of tabs) tab.addEventListener('click', () => activateTab(tab));
teachersTab.parentElement.addEventListener('keydown', event => {
  const nextTab = {
    ArrowLeft: event.target === teachersTab ? assignmentsTab : teachersTab,
    ArrowRight: event.target === teachersTab ? assignmentsTab : teachersTab,
    Home: teachersTab,
    End: assignmentsTab,
  }[event.key];
  if (!nextTab) return;
  event.preventDefault();
  activateTab(nextTab);
  nextTab.focus();
});
window.addEventListener('mho:language-change', applyLanguage);
applyLanguage();

window.AdminAccessReady.then(() => {
  refreshButton.disabled = false;
  return loadList();
}).catch(() => {
  accessFailed = true;
  renderMessages();
});
