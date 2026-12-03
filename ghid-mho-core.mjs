import { generalTopics } from './ghid-mho-content.mjs';
import { examTopics } from './ghid-mho-exams.mjs';

export const COURSE_NAMES = {
  ORNI: { ro: 'ORNI', ru: 'ОРНИ' },
  Dirijor: { ro: 'Dirijor', ru: 'Хоровое дирижирование' },
  Aerofone: { ro: 'Aerofone', ru: 'Духовые инструменты' },
  Coarde: { ro: 'Viori / Coarde', ru: 'Скрипки / Струнные' },
};

const courseAliases = {
  ORNI: ['orni', 'орни', 'orchestra populara', 'оркестр народных инструментов'],
  Dirijor: ['dirijor', 'dirijori', 'dirijat', 'dirijare', 'dirijor de cor', 'хоровое дирижирование', 'дирижирование', 'дирижер', 'дирижеры', 'дирижеру'],
  Aerofone: ['aerofone', 'aerofon', 'instrumente de suflat', 'духовые инструменты', 'духовые', 'духовых', 'аэрофоны', 'аерофоны'],
  Coarde: ['viori coarde', 'viori', 'vioara', 'violonisti', 'coarde', 'скрипки струнные', 'струнные', 'струнных', 'скрипки', 'скрипке', 'скрипка', 'скрипачи'],
};

const topics = [...generalTopics, ...examTopics];
const stopWords = new Set([
  'a', 'ai', 'al', 'ale', 'am', 'ar', 'as', 'au', 'cu', 'cum', 'ce', 'cati', 'ca', 'da', 'de', 'din', 'doar',
  'daca', 'e', 'este', 'eu', 'fie', 'imi', 'in', 'la', 'ma', 'mai', 'mi', 'm', 'mea', 'meu', 'mele', 'miei',
  'o', 'pe', 'poate', 'pot', 'ra', 'rog', 'sa', 'se', 'si', 'sunt', 'te', 'tot', 'trebuie', 'un', 'una',
  'unde', 'va', 'voi', 'vreau', 'vrea', 'v', 'vi', 'ajuta', 'ajutor', 'salut', 'buna', 'multumesc',
  'а', 'бы', 'в', 'во', 'вы', 'где', 'да', 'для', 'его', 'ее', 'за', 'и', 'из', 'или', 'как',
  'к', 'ко', 'ли', 'мне', 'могу', 'мои', 'мое', 'моя', 'мои', 'мой', 'мы', 'на', 'надо',
  'не', 'но', 'нужно', 'о', 'об', 'от', 'по', 'под', 'пожалуйста', 'привет', 'у', 'уже', 'с',
  'со', 'теперь', 'там', 'тут', 'ты', 'что', 'чтобы', 'это', 'я', 'спасибо', 'хочу',
]);
const broadWords = new Set(['curs', 'cursuri', 'examen', 'examene', 'site', 'mho', 'agent', 'курс', 'курсы', 'экзамен', 'сдать', 'сдавать', 'сайт']);

const copy = {
  ro: {
    blank: 'Scrie întrebarea ta sau alege un subiect de mai jos.',
    options: ['Cum mă înscriu?', 'Cum dau examenul?', 'Cum văd rezultatele?', 'Unde găsesc materialele?'],
    unclear: 'Încă nu am găsit răspunsul potrivit. Spune-mi ce încerci să faci și la ce pas te-ai blocat.',
    course: 'Pentru ce curs ai nevoie de ajutor?',
    courseSelected: 'Am selectat cursul {course}. Cu ce te ajut?',
    currentCourse: 'Deschide pagina cursului',
    guest: 'Autentifică-te ca să verifici informațiile din contul tău.',
    signIn: 'Autentifică-te',
    unavailable: 'Nu pot verifica informația în cont chiar acum. O poți verifica în pagina deschisă din butonul de mai jos.',
    accountQuestions: ['A ajuns lucrarea mea?', 'Ce cursuri urmez?', 'Unde văd sarcinile?', 'Cum conectez Telegram?'],
    registrationQuestions: ['Cum mă înscriu?', 'Până când mă pot înscrie?', 'Ce grupă trebuie să aleg?'],
    examQuestions: ['Cum dau examenul?', 'Cum trimit lucrarea?', 'Ce fac dacă încărcarea se blochează?'],
    conductingQuestions: ['Ce încarc la CHP?', 'Cum aleg profesorul de vocal?', 'Cum aleg repertoriul pentru dirijat?'],
    materialsQuestions: ['Unde găsesc materialele?', 'Cum descarc o partitură?', 'Unde văd noutățile?'],
    authQuestions: ['Cum îmi creez un cont?', 'Am uitat parola', 'Nu mă pot autentifica'],
  },
  ru: {
    blank: 'Напишите вопрос или выберите тему ниже.',
    options: ['Как записаться на курс?', 'Как сдать экзамен?', 'Где посмотреть результаты?', 'Где найти материалы?'],
    unclear: 'Я пока не нашёл точный ответ. Уточните, что хотите сделать и на каком шаге возникла трудность.',
    course: 'По какому курсу нужна помощь?',
    courseSelected: 'Выбран курс «{course}». Чем помочь?',
    currentCourse: 'Открыть страницу курса',
    guest: 'Войдите в аккаунт, чтобы проверить свои данные.',
    signIn: 'Войти',
    unavailable: 'Сейчас не удалось проверить данные аккаунта. Вы можете открыть нужную страницу кнопкой ниже.',
    accountQuestions: ['Моя работа отправлена?', 'Где мои курсы?', 'Где найти задания?', 'Как подключить Telegram?'],
    registrationQuestions: ['Как записаться на курс?', 'До какого числа можно записаться?', 'Какую группу выбрать?'],
    examQuestions: ['Как сдать экзамен?', 'Как отправить работу?', 'Что делать, если загрузка зависла?'],
    conductingQuestions: ['Что загрузить на экзамен CHP?', 'Как выбрать преподавателя по вокалу?', 'Как выбрать репертуар для дирижирования?'],
    materialsQuestions: ['Где найти материалы?', 'Как скачать ноты?', 'Где посмотреть новости?'],
    authQuestions: ['Как создать аккаунт?', 'Я забыл пароль', 'Не могу войти'],
  },
};

export function normalizeQuestion(value) {
  return String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const normalizedAliases = Object.entries(courseAliases).flatMap(([course, aliases]) =>
  aliases.map(alias => ({ course, alias: normalizeQuestion(alias) }))
).sort((left, right) => right.alias.length - left.alias.length);

export function courseFrom(value) {
  const normalized = normalizeQuestion(value);
  return normalizedAliases.find(({ alias }) => alias === normalized)?.course || '';
}

function mentionedCourses(question) {
  return [...new Set(normalizedAliases.filter(({ alias }) => (' ' + question + ' ').includes(' ' + alias + ' '))
    .map(({ course }) => course))];
}

function words(value) {
  return [...new Set(value.split(' ').filter(word => word && !stopWords.has(word)))];
}

function questionLanguage(question, preferred) {
  const cyrillic = (question.match(/\p{Script=Cyrillic}/gu) || []).length;
  const latin = (question.match(/\p{Script=Latin}/gu) || []).length;
  return cyrillic >= 3 && cyrillic >= latin ? 'ru' : preferred === 'ru' ? 'ru' : 'ro';
}

const index = topics.map(topic => ({
  topic,
  variants: [...new Set(['ro', 'ru'].flatMap(language => topic.questions[language] || []).map(normalizeQuestion))],
  hints: words(normalizeQuestion(['ro', 'ru'].flatMap(language => topic.keywords?.[language] || []).join(' '))),
}));
const frequencies = new Map();
for (const item of index) {
  for (const word of new Set([...item.variants.flatMap(words), ...item.hints])) {
    frequencies.set(word, (frequencies.get(word) || 0) + 1);
  }
  item.samples = item.variants.map(words);
}

function weight(word) {
  return broadWords.has(word) ? 0.28 : Math.min(3.5, 1 + Math.log(index.length / (frequencies.get(word) || 1)));
}

function similar(left, right) {
  if (left === right) return 1;
  const length = Math.min(left.length, right.length);
  if (length < 4) return 0;
  if (length >= 5 && (left.startsWith(right) || right.startsWith(left))) return 0.82;
  if (length < 5 || Math.abs(left.length - right.length) > 1) return 0;
  let i = 0;
  let j = 0;
  let errors = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      i += 1;
      j += 1;
      continue;
    }
    errors += 1;
    if (errors > 1) return 0;
    if (left.length >= right.length) i += 1;
    if (right.length >= left.length) j += 1;
  }
  return errors + (left.length - i) + (right.length - j) <= 1 ? 0.7 : 0;
}

function bestOverlap(input, sample, matches) {
  return input.map(word => {
    let value = 0;
    for (const candidate of sample) value = Math.max(value, matches(word, candidate));
    return { word, value };
  }).filter(token => token.value > 0);
}

function troubleshootingTopic(question) {
  const exam = /\b(?:exam\w*|lucrare\w*|chp|video|film)\b|экзамен|работ[ауые]|видео/iu.test(question);
  const registration = /inscrie|inregistr|запис|регистрац/iu.test(question);
  const error = /\b(?:eroare|eroarea|blocat|blocheaza|oprit|esuat|gresit)\b|\bnu (?:merge|pot|reusesc|se)\b|ошибк|завис|не (?:могу|работает|загружается|удается)/iu.test(question);
  if (/\b(?:telegram|botul)\b|телеграм/iu.test(question) &&
      /nu (?:imi |mi )?(?:ajunge|vine|primesc|merge|mergea)|lipsesc|не (?:приход|получ|работает)|ошибк/iu.test(question)) return 'telegram-link-problem';
  if (/parola|парол/iu.test(question) && /mail|link|scrisoar|email|письм|ссылк/iu.test(question) &&
      /nu |не |expirat|ошибк/iu.test(question)) return 'reset-link-problem';
  if (/vocal|вокал/iu.test(question) && /\b(?:schimb\w*|alt|alta|inlocuiesc)\b|смен|помен|друг/iu.test(question)) return 'change-vocal-teacher';
  if (registration && /cind|cand|termen|data limit|se inchid|inchis|inchider|se deschid|pana|до какого|срок|откроет|закроет|законч/iu.test(question)) return 'registration-window';
  if (exam && /trimis|scris|expedi|trimite|am dat|отправ|сдал|сдала/iu.test(question) &&
      /ajuns|primit|salvat|a venit|confirm|пришл|дошл|поступил|получил/iu.test(question)) return 'exam-confirmation';
  if (exam && /verific|evaluar|провер|оценив/iu.test(question) &&
      /astept|durata|dureaza|status|stadiu|cat|cit|ждать|сколько|статус/iu.test(question)) return 'exam-review-status';
  const courses = mentionedCourses(question);
  if (exam && /trec|trecut|terminat|finalizat|переш|закончил/iu.test(question) &&
      /\b[1-6]\b/u.test(question) && (!courses.length || courses.includes('Dirijor'))) return 'exam-dirijor-completed-level';
  if (error && /incarc|загруж|загруз/iu.test(question) && !/material|partitur|нот/iu.test(question)) return 'exam-upload-stuck';
  if (exam && error && /trimit|transmit|отправ/iu.test(question)) return 'exam-retry-failed-upload';
  if (/partitur|ноты|ноту|партитур/iu.test(question) &&
      /descarc|arat|gasesc|unde|скача|найти|открыть/iu.test(question)) return courses.includes('Dirijor') ? 'choose-repertoire' : 'find-materials';
  return '';
}

export function findGuideTopics(question) {
  const normalized = normalizeQuestion(question);
  if (!normalized) return [];
  const literal = index.filter(({ variants }) => variants.includes(normalized));
  if (literal.length) return literal.map(({ topic }) => ({ topic, score: 2 }));
  const routed = troubleshootingTopic(normalized);
  const relevant = routed && topics.find(topic => topic.id === routed);
  if (relevant) return [{ topic: relevant, score: 1.5 }];
  const input = words(normalized).slice(0, 30);
  if (!input.length) return [];
  const inputWeight = input.reduce((sum, word) => sum + weight(word), 0);
  const comparisons = new Map();
  const matches = (word, sample) => {
    const key = word + '|' + sample;
    if (!comparisons.has(key)) comparisons.set(key, similar(word, sample));
    return comparisons.get(key);
  };
  const ranked = index.map(({ topic, samples, hints }) => {
    let score = 0;
    for (const phrase of samples) {
      if (!phrase.length) continue;
      const overlap = bestOverlap(input, phrase, matches);
      const strong = overlap.filter(({ word, value }) => !broadWords.has(word) && value >= 0.69);
      const anchored = strong.length > 1 || (strong.length === 1 && input.length <= 2) ||
        (strong.length === 1 && overlap.some(({ word }) => broadWords.has(word)));
      if (!anchored) continue;
      const matched = overlap.reduce((sum, { word, value }) => sum + weight(word) * value, 0);
      const phraseWeight = phrase.reduce((sum, word) => sum + weight(word), 0);
      const precision = matched / inputWeight;
      const coverage = Math.min(1, matched / phraseWeight);
      score = Math.max(score, 0.6 * precision + 0.4 * coverage);
    }
    const hintCount = bestOverlap(input, hints, matches).filter(({ word }) => !broadWords.has(word)).length;
    if (score >= 0.43 && hintCount) score += Math.min(0.12, hintCount * 0.05);
    if (hintCount >= 2) score = Math.max(score, Math.min(0.7, 0.44 + 0.3 * hintCount / input.length));
    return { topic, score };
  });
  return ranked.filter(({ score }) => score >= 0.55).sort((left, right) => right.score - left.score);
}

function buildLink(link, language, course) {
  if (!link?.path?.startsWith('/') || link.path.startsWith('//') || /[\\\p{Cc}]/u.test(link.path)) return undefined;
  const url = new URL(link.path, 'https://scmcourse.org');
  if (url.origin !== 'https://scmcourse.org') return undefined;
  if (link.course && course && !url.searchParams.has('course')) url.searchParams.set('course', course);
  return { label: link.label[language], href: url.pathname + url.search + url.hash };
}

export function starterQuestions({ language = 'ro', course, path = '' } = {}) {
  const languageCopy = copy[language] || copy.ro;
  if (/(login|signup|resetpassword)/i.test(path)) return languageCopy.authQuestions;
  if (/register\.html|registration\.html/i.test(path)) return languageCopy.registrationQuestions;
  if (/(dashboard|profile)\.html/i.test(path)) return languageCopy.accountQuestions;
  if (/\/exam(?:[-/.]|$)/i.test(path)) return languageCopy.examQuestions;
  if (course === 'Dirijor' || /repertoriu|profesori-vocal/i.test(path)) return languageCopy.conductingQuestions;
  if (/materiale|noutati|galerie/i.test(path)) return languageCopy.materialsQuestions;
  return languageCopy.options;
}

function clarifyCourse(language, courses = Object.keys(COURSE_NAMES)) {
  return {
    paragraphs: [copy[language].course],
    choices: courses.filter(course => COURSE_NAMES[course]).map(course => COURSE_NAMES[course][language]),
    language,
  };
}

export function createGuide({ loadData = async () => ({ state: 'unavailable' }) } = {}) {
  let selectedCourse = '';
  let pendingTopic = null;
  let version = 0;
  let editedAnswers = new Map();

  function reset() {
    version += 1;
    selectedCourse = '';
    pendingTopic = null;
  }

  async function answerQuestion(question, { language: preferred = 'ro', course: pageCourse } = {}) {
    const language = questionLanguage(question, preferred);
    const languageCopy = copy[language];
    const normalized = normalizeQuestion(question);
    const response = (paragraphs, extra = {}) => ({ paragraphs, language, ...extra });
    if (!normalized) return response([languageCopy.blank], { choices: languageCopy.options });
    const chosen = courseFrom(normalized);
    const mentions = mentionedCourses(normalized);
    if (chosen || mentions.length === 1) selectedCourse = chosen || mentions[0];
    const course = mentions.length > 1 ? '' : selectedCourse || courseFrom(pageCourse);

    const ranked = chosen ? [] : findGuideTopics(question);
    const topic = chosen && pendingTopic ? pendingTopic : ranked[0]?.topic;
    pendingTopic = null;
    if (!topic && chosen) {
      return response([languageCopy.courseSelected.replace('{course}', COURSE_NAMES[chosen][language])], {
        choices: starterQuestions({ language, course: chosen }),
        link: { label: languageCopy.currentCourse, href: '/curs.html?course=' + chosen },
      });
    }
    if (!topic) return response([languageCopy.unclear], { choices: languageCopy.options });

    const runnerUp = ranked[1];
    if (runnerUp && ranked[0].score < 0.88 && ranked[0].score - runnerUp.score < 0.055 &&
        runnerUp.topic.category !== topic.category) {
      const choices = ranked.slice(0, 2).map(({ topic: match }) => match.questions[language][0]);
      if (choices[0] !== choices[1]) return response([languageCopy.unclear], { choices });
    }
    if ((topic.courseRequired || topic.info === 'registration-period') && !course) {
      pendingTopic = topic;
      return clarifyCourse(language);
    }

    const paragraphs = [...(editedAnswers.get(topic.id)?.[language] || topic.answer[language])];
    let link = buildLink(topic.link, language, course);
    if (topic.info) {
      const requestVersion = version;
      let result;
      try {
        result = await loadData({ info: topic.info, course, language });
      } catch {
        result = { state: 'unavailable' };
      }
      if (requestVersion !== version) return response([languageCopy.blank], { choices: languageCopy.options });
      if (result.state === 'guest') {
        paragraphs.unshift(languageCopy.guest);
        const destination = link?.href || '/dashboard.html';
        const href = destination.startsWith('/login.html?') ? destination
          : '/login.html?redirect=' + encodeURIComponent(destination.slice(1));
        link = { label: languageCopy.signIn, href };
      } else if (result.state === 'unavailable') {
        paragraphs.unshift(languageCopy.unavailable);
      } else if (result.state === 'choose-course') {
        pendingTopic = topic;
        return clarifyCourse(language, result.courses);
      } else if (result.paragraphs?.length) {
        paragraphs.unshift(...result.paragraphs);
        if (result.link) link = result.link;
      }
    }
    return response(paragraphs, link ? { link } : undefined);
  }

  return {
    answerQuestion,
    reset,
    setEditedAnswers(answers) { editedAnswers = answers; },
  };
}
