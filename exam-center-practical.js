import { orniTeacherContacts, orniTheoryContacts } from './exam-contacts.js';

const supplement = document.getElementById('examCenterSupport');
const copy = {
  ro: {
    materials: 'Materiale de curs',
    openMaterials: 'Deschide materialele cursului', teachers: 'Contacte profesori',
    courseContact: 'Contact pentru cursurile ORNI', courseRole: 'Responsabil de cursurile ORNI',
  },
  ru: {
    materials: 'Материалы курса',
    openMaterials: 'Открыть материалы курса', teachers: 'Контакты преподавателей',
    courseContact: 'Контакт по курсам ОРНИ', courseRole: 'Ответственный за курсы ОРНИ',
  },
};
const words = () => copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'];

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function renderMaterials(selection) {
  const materials = node('section', 'exam-center-practical-support');
  materials.append(node('h2', '', words().materials));
  const link = node('a', '', words().openMaterials);
  const url = new URL('materiale.html', window.location.href);
  url.searchParams.set('course', selection.course);
  url.searchParams.set('instrument', selection.discipline);
  url.searchParams.set('session', selection.session || selection.group);
  link.href = `${url.pathname}${url.search}`;
  materials.append(link);
  supplement.append(materials);
}

function renderContacts(discipline) {
  const teachers = discipline === '__theory__' ? orniTheoryContacts : orniTeacherContacts[discipline] || [];
  const contact = node('aside', 'exam-center-practical-support');
  contact.append(node('h2', '', teachers.length ? words().teachers : words().courseContact));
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

function updateSelection(selection) {
  supplement.replaceChildren();
  if (selection.valid && !selection.uploadOnly) {
    if (selection.discipline !== '__theory__') renderMaterials(selection);
    if (selection.course === 'ORNI') renderContacts(selection.discipline);
  }
  supplement.hidden = !supplement.childElementCount;
}

window.addEventListener('mho:exam-center-selection', (event) => updateSelection(event.detail));
updateSelection(window.MHOExamCenter.getSelection());
