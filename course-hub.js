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
    resourcesTitle: 'Resursele cursului',
    catalogTitle: 'Alege cursul',
    highlightsTitle: 'Pentru dirijori',
    intro: {
      catalog: 'Patru programe de studiu instrumental și dirijat coral.',
      orni: 'Studiu instrumental în repertoriul orchestrei populare.',
      dirijor: 'Pregătire pentru dirijat coral, cu repertoriu, solfegiu și tehnică vocală.',
      aerofone: 'Studiu muzical pentru instrumentele de suflat din lemn și alamă.',
      coarde: 'Studiu instrumental pentru vioară, violă, violoncel și contrabas.',
    },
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
    resourcesTitle: 'Ресурсы курса',
    catalogTitle: 'Выберите курс',
    highlightsTitle: 'Для дирижёров',
    intro: {
      catalog: 'Четыре программы по игре на инструментах и хоровому дирижированию.',
      orni: 'Игра на инструментах и разучивание репертуара народного оркестра.',
      dirijor: 'Хоровое дирижирование, сольфеджио, вокальная техника и репертуар.',
      aerofone: 'Занятия на деревянных и медных духовых инструментах.',
      coarde: 'Занятия на скрипке, альте, виолончели и контрабасе.',
    },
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
const courseKey = course?.course.toLowerCase() || 'catalog';
const isConducting = courseKey === 'dirijor';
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

function linkItem(href, key, title, description) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'course-hub-card';
  link.href = href;

  const icon = document.createElement('span');
  icon.className = 'course-hub-card-icon';
  icon.dataset.icon = key;
  icon.setAttribute('aria-hidden', 'true');

  const cardCopy = document.createElement('span');
  cardCopy.className = 'course-hub-card-copy';
  const label = document.createElement('strong');
  label.textContent = title;
  cardCopy.append(label);
  if (description) {
    const detail = document.createElement('small');
    detail.textContent = description;
    cardCopy.append(detail);
  }

  const arrow = document.createElement('span');
  arrow.className = 'course-hub-card-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  link.append(icon, cardCopy, arrow);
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
  document.getElementById('courseHubIntro').textContent = words.intro[courseKey];
  document.getElementById('courseHubUnknown').hidden = !requested || Boolean(course);
  document.getElementById('courseHubNavigation').setAttribute('aria-label', course ? words.resourcesNav : words.catalogNav);
  document.getElementById('courseHubResourcesTitle').textContent = course ? words.resourcesTitle : words.catalogTitle;

  document.getElementById('courseHubHighlightsSection').hidden = !isConducting;
  if (isConducting) {
    const session = dirijorCourseSession(boundedParam('session'));
    const repertoire = session ? `repertoriu-dirijor.html?${new URLSearchParams({ session })}` : 'repertoriu-dirijor.html';
    document.getElementById('courseHubHighlightsTitle').textContent = words.highlightsTitle;
    document.getElementById('courseHubHighlights').replaceChildren(
      linkItem(repertoire, 'repertoire', ...words.repertoire),
      linkItem('profesori-vocal-dirijor.html', 'vocal', ...words.vocal),
    );
  }

  const list = document.getElementById('courseHubLinks');
  if (!course) {
    list.replaceChildren(...catalog.map(item => linkItem(courseURL('curs.html', item), item.course.toLowerCase(), courseName(item))));
    return;
  }

  const links = resources.map(([key, page, context]) => linkItem(courseURL(page, course, context), key, ...words[key]));
  list.replaceChildren(...links);
}

document.body.prepend(document.querySelector('.course-hub-skip'));
const hero = document.getElementById('courseHubHero');
hero.dataset.course = courseKey;
const coverSizes = {
  aerofone: [2172, 724],
  coarde: [1916, 821],
  orni: [1916, 821],
};
const coverSize = coverSizes[courseKey];
if (coverSize) {
  const cover = hero.querySelector('.course-hub-hero-image');
  const [width, height] = coverSize;
  cover.width = width;
  cover.height = height;
  cover.src = `assets/course-${courseKey}-cover.webp`;
}

window.addEventListener('mho:language-change', render);
render();
