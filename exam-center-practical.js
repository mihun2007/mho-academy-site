import { getTheoryFirestore } from './exam-theory-shared.js';
import { loadPracticalAssignments, assignmentDeadlineEnd } from './exam-practical-shared.js';
import { orniTeacherContacts } from './exam-contacts.js';

const panel = document.getElementById('examCenterPracticalResults');
const heading = document.getElementById('examCenterPracticalHeading');
const status = document.getElementById('examCenterPracticalStatus');
const list = document.getElementById('examCenterPracticalList');
const supplement = document.getElementById('examCenterPracticalSupplement');
const copy = {
  ro: {
    heading: 'Sarcina examenului', loading: 'Se încarcă sarcina examenului…',
    empty: 'Profesorul nu a publicat încă o sarcină pentru această alegere.',
    error: 'Nu am putut încărca sarcina. Reîncearcă.', retry: 'Reîncearcă',
    description: 'Cerința profesorului', deadline: 'Termen', extension: 'Prelungire',
    effective: 'Termen după prelungire', days: (count) => `${count} zile`,
    expired: 'Termenul de trimitere a expirat.', materials: 'Materiale de curs',
    openMaterials: 'Deschide materialele cursului', teachers: 'Contacte profesori',
    courseContact: 'Contact pentru cursurile ORNI', courseRole: 'Responsabil de cursurile ORNI',
  },
  ru: {
    heading: 'Экзаменационное задание', loading: 'Загружаем экзаменационное задание…',
    empty: 'Преподаватель ещё не опубликовал задание для этого выбора.',
    error: 'Не удалось загрузить задание. Попробуйте ещё раз.', retry: 'Повторить',
    description: 'Задание преподавателя', deadline: 'Срок', extension: 'Продление',
    effective: 'Срок с продлением', days: (count) => `${count} дн.`,
    expired: 'Срок отправки истёк.', materials: 'Материалы курса',
    openMaterials: 'Открыть материалы курса', teachers: 'Контакты преподавателей',
    courseContact: 'Контакт по курсам ОРНИ', courseRole: 'Ответственный за курсы ОРНИ',
  },
};
const words = () => copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'];
let selection = null;
let selectionKey = '';
let assignments = [];
let phase = 'idle';
let requestVersion = 0;
let db;

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function formatDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(window.i18n?.getLanguage?.() === 'ru' ? 'ru-RU' : 'ro-RO', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

function renderAssignment(item) {
  const card = node('article', 'exam-center-practical-card');
  card.append(node('h3', '', item.title || words().heading));
  if (item.message) {
    const description = node('div', 'exam-center-practical-description');
    description.append(node('h4', '', words().description), node('p', '', item.message));
    card.append(description);
  }
  if (item.deadline) {
    const dates = node('div', 'exam-center-practical-dates');
    dates.append(node('p', '', `${words().deadline}: ${formatDate(item.deadline)}`));
    const extension = Number(item.extensionDays || 0);
    if (extension > 0) {
      dates.append(node('p', '', `${words().extension}: ${words().days(extension)}`));
      const effective = assignmentDeadlineEnd(item);
      if (effective) dates.append(node('p', '', `${words().effective}: ${formatDate(effective)}`));
    }
    card.append(dates);
  }
  return card;
}

function renderSupplement() {
  supplement.replaceChildren();
  if (!selection) return;
  const materials = node('section', 'exam-center-practical-support');
  materials.append(node('h3', '', words().materials));
  const link = node('a', '', words().openMaterials);
  const url = new URL('materiale.html', window.location.href);
  url.searchParams.set('course', selection.course);
  url.searchParams.set('instrument', selection.discipline);
  url.searchParams.set('session', selection.session || selection.group);
  link.href = `${url.pathname}${url.search}`;
  materials.append(link);
  supplement.append(materials);

  if (selection.course !== 'ORNI') return;
  const teachers = orniTeacherContacts[selection.discipline] || [];
  const contact = node('aside', 'exam-center-practical-support');
  contact.append(node('h3', '', teachers.length ? words().teachers : words().courseContact));
  const people = teachers.length ? teachers : [['Oleg Șarcov', '+37369430494']];
  people.forEach(([name, number]) => {
    const row = node('div', 'exam-center-practical-contact');
    const phone = node('a', '', number);
    phone.href = `tel:${number}`;
    row.append(node('strong', '', name));
    if (!teachers.length) row.append(node('span', '', words().courseRole));
    row.append(phone);
    contact.append(row);
  });
  supplement.append(contact);
}

function render() {
  heading.textContent = words().heading;
  panel.setAttribute('aria-busy', phase === 'loading' ? 'true' : 'false');
  list.replaceChildren();
  supplement.replaceChildren();
  status.replaceChildren();
  status.hidden = true;
  if (!selection) return;
  if (phase === 'loading') {
    status.textContent = words().loading;
    status.hidden = false;
    status.setAttribute('role', 'status');
    return;
  }
  if (phase === 'error') {
    status.textContent = words().error;
    status.setAttribute('role', 'alert');
    const retry = node('button', 'exam-center-practical-retry', words().retry);
    retry.type = 'button';
    retry.addEventListener('click', load);
    status.append(' ', retry);
    status.hidden = false;
    return;
  }
  if (!assignments.length) {
    status.textContent = words().empty;
    status.setAttribute('role', 'status');
    status.hidden = false;
  } else {
    const deadlines = assignments.map(assignmentDeadlineEnd).filter(Boolean);
    if (deadlines.length && deadlines.every((date) => date < new Date())) {
      list.append(node('p', 'exam-center-practical-expired', words().expired));
    }
    assignments.forEach((item) => list.append(renderAssignment(item)));
  }
  renderSupplement();
}

async function load() {
  if (!selection) return;
  const version = ++requestVersion;
  const selected = { ...selection };
  assignments = [];
  phase = 'loading';
  render();
  try {
    db ||= getTheoryFirestore(window.MHO_EXAM_FIREBASE_CONFIG);
    const result = await loadPracticalAssignments(db, selected.course, selected.discipline, selected.session || selected.group);
    if (version !== requestVersion) return;
    assignments = result;
    phase = 'ready';
    render();
  } catch (error) {
    if (version !== requestVersion) return;
    console.error('Failed to load practical examination assignment:', error);
    phase = 'error';
    render();
  }
}

function updateSelection(next) {
  const active = next.valid && next.discipline && next.discipline !== '__theory__';
  const key = active ? [next.course, next.discipline, next.session, next.group].join('\u0000') : '';
  selection = active ? { ...next } : null;
  panel.hidden = !active;
  if (key !== selectionKey) {
    selectionKey = key;
    ++requestVersion;
    assignments = [];
    phase = 'idle';
    if (active) load();
  } else if (active) render();
}

window.addEventListener('mho:exam-center-selection', (event) => updateSelection(event.detail));
window.addEventListener('mho:language-change', () => { if (selection) render(); });
updateSelection(window.MHOExamCenter.getSelection());
