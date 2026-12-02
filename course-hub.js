import { dirijorCourseSession } from './exam-assignment-context.js?v=20261116-dirijor-materials';

const copy = {
  ro: {
    skip: 'Sari la conținut',
    mainNav: 'Navigare principală',
    breadcrumb: 'Navigare curs',
    home: 'Acasă',
    catalog: 'Cursuri',
    catalogNav: 'Cursuri disponibile',
    resourcesNav: 'Secțiunile cursului',
    unknown: 'Cursul nu a fost găsit. Alege unul dintre cursurile de mai jos.',
    registration: ['Înscriere la curs', 'Completează formularul de înscriere.'],
    materials: ['Materiale', 'Găsește documentele și partiturile de studiu.'],
    exams: ['Examene', 'Deschide subiectele și trimite lucrările.'],
    gallery: ['Galerie', 'Vezi fotografiile și albumele cursului.'],
    repertoire: ['Repertoriu pentru dirijat', 'Alege cântarea pe care o vei dirija.'],
    vocal: ['Profesori de vocal', 'Verifică locurile și alege profesorul.'],
  },
  ru: {
    skip: 'К содержанию',
    mainNav: 'Основная навигация',
    breadcrumb: 'Навигация по курсам',
    home: 'Главная',
    catalog: 'Курсы',
    catalogNav: 'Доступные курсы',
    resourcesNav: 'Разделы курса',
    unknown: 'Курс не найден. Выберите один из курсов ниже.',
    registration: ['Запись на курс', 'Заполните форму записи.'],
    materials: ['Материалы', 'Найдите учебные документы и ноты.'],
    exams: ['Экзамены', 'Откройте задания и отправьте работы.'],
    gallery: ['Галерея', 'Посмотрите фотографии и альбомы курса.'],
    repertoire: ['Репертуар для дирижирования', 'Выберите песнопение для дирижирования.'],
    vocal: ['Преподаватели по вокалу', 'Проверьте свободные места и выберите преподавателя.'],
  },
};

const order = ['ORNI', 'Dirijor', 'Aerofone', 'Coarde'];
const catalog = order.map(name => window.MHO_EXAM_CATALOG.find(item => name === item.course));
const params = new URLSearchParams(location.search);
const requested = params.get('course');
const course = catalog.find(item => item.course.toLowerCase() === requested?.trim().toLowerCase());
const resources = [
  ['registration', 'register.html'],
  ['materials', 'materiale.html', true],
  ['exams', 'exam.html', true],
  ['gallery', 'galerie.html'],
];

function boundedParam(key) {
  const value = params.get(key)?.trim() || '';
  return value.length <= 80 && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value) ? value : '';
}

function courseURL(page, item, includeContext = false) {
  const query = new URLSearchParams({ course: item.course });
  if (includeContext) {
    const instrument = boundedParam('instrument');
    if (item.items.some(discipline => discipline.slug === instrument)) query.set('instrument', instrument);
    for (const key of ['session', 'group']) {
      const value = boundedParam(key);
      if (value) query.set(key, value);
    }
  }
  return `${page}?${query}`;
}

function courseName(item) {
  const key = `materials-course-${item.course.toLowerCase()}`;
  const label = window.i18n?.t?.(key);
  return label && label !== key ? label : item.courseLabel;
}

function linkItem(href, title, description) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = href;

  const label = document.createElement('strong');
  label.textContent = title;
  link.append(label);

  if (description) {
    const detail = document.createElement('span');
    detail.textContent = description;
    link.append(detail);
  }

  item.append(link);
  return item;
}

function render() {
  const words = copy[window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro'];
  const title = course ? courseName(course) : words.catalog;
  document.title = `${title} — MHO Music Academy`;
  document.querySelectorAll('[data-course-copy]').forEach(node => { node.textContent = words[node.dataset.courseCopy]; });
  document.querySelectorAll('[data-course-aria]').forEach(node => { node.setAttribute('aria-label', words[node.dataset.courseAria]); });

  const indexLink = document.getElementById('courseHubIndex');
  if (course) indexLink.removeAttribute('aria-current');
  else indexLink.setAttribute('aria-current', 'page');
  document.getElementById('courseHubBreadcrumbDivider').hidden = !course;
  const breadcrumbName = document.getElementById('courseHubBreadcrumbName');
  breadcrumbName.hidden = !course;
  breadcrumbName.textContent = course ? title : '';
  document.getElementById('courseHubHeading').textContent = title;
  document.getElementById('courseHubUnknown').hidden = !requested || Boolean(course);
  document.getElementById('courseHubNavigation').setAttribute('aria-label', course ? words.resourcesNav : words.catalogNav);

  const list = document.getElementById('courseHubLinks');
  if (!course) {
    list.replaceChildren(...catalog.map(item => linkItem(courseURL('curs.html', item), courseName(item))));
    return;
  }

  const links = resources.map(([key, page, context]) => linkItem(courseURL(page, course, context), ...words[key]));
  if (course.course === 'Dirijor') {
    const session = dirijorCourseSession(boundedParam('session'));
    const repertoire = session ? `repertoriu-dirijor.html?${new URLSearchParams({ session })}` : 'repertoriu-dirijor.html';
    links.push(linkItem(repertoire, ...words.repertoire), linkItem('profesori-vocal-dirijor.html', ...words.vocal));
  }
  list.replaceChildren(...links);
}

document.body.prepend(document.querySelector('.course-hub-skip'));
window.addEventListener('mho:language-change', render);
render();
