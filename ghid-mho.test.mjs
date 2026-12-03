import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGuide, findGuideTopics, starterQuestions } from './ghid-mho-core.mjs';
import { createGuideDataSource, loadEditedGuideAnswers } from './ghid-mho-data.mjs';

test('matches common RO/RU questions, missing accents, typos and everyday troubleshooting', () => {
  const examples = {
    'Cum dau examenul?': 'exam-center-selection',
    'am scris la examen cum stiu daca a venit': 'exam-confirmation',
    'am trimis video dar nu stiu daca a ajuns': 'exam-confirmation',
    'cind se inchid inscrierile la curs': 'registration-window',
    'am fost in curs 3 acum trec in 4 care nivel la examen': 'exam-dirijor-completed-level',
    'ce incarcc la chp': 'exam-chp-two-videos',
    'imi da eroare cand incarc': 'exam-upload-stuck',
    'Nu pot sa trimit lucrarea': 'exam-retry-failed-upload',
    'cum lucrez sa aleg alt profesor vocal': 'change-vocal-teacher',
    'Vede profesorul ce scriu aici?': 'guide-privacy',
    'Как сдать экзамен?': 'exam-center-selection',
    'Где посмотреть результаты?': 'exam-grade-and-comment',
    'не загружается файл': 'exam-upload-stuck',
    'что делать если Telegram не приходит': 'telegram-link-problem',
    'Я отправил работу как узнать пришла': 'exam-confirmation',
  };
  for (const [question, expected] of Object.entries(examples)) {
    assert.equal(findGuideTopics(question)[0]?.topic.id, expected, question);
  }
  assert.deepEqual(findGuideTopics('Ce vreme va fi mâine?'), []);
  for (const language of ['ro', 'ru']) {
    for (const path of ['/login.html', '/register.html', '/exam.html', '/dashboard.html', '/materiale.html', '/curs.html']) {
      for (const question of starterQuestions({ language, course: path === '/curs.html' ? 'Dirijor' : '', path })) {
        assert.ok(findGuideTopics(question).length, question);
      }
    }
  }
});

test('asks for course context without losing the original question', async () => {
  const requests = [];
  const guide = createGuide({ loadData: async request => {
    requests.push(request);
    return { state: 'ok', paragraphs: ['Sunt deschise'] };
  } });
  const question = await guide.answerQuestion('Până când mă pot înscrie?');
  assert.ok(question.choices.includes('Viori / Coarde'));
  assert.equal(requests.length, 0);
  const followup = await guide.answerQuestion('Скрипки / Струнные');
  assert.equal(followup.link.href, '/register.html?course=Coarde');
  assert.equal(followup.language, 'ru');
  assert.deepEqual(requests, [{ info: 'registration-period', course: 'Coarde', language: 'ru' }]);
});

test('links guests to their private result and clears prior choices on an account change', async () => {
  let finish;
  const guide = createGuide({ loadData: ({ info }) => info === 'exam-status'
    ? Promise.resolve({ state: 'guest' }) : new Promise(resolve => { finish = resolve; }) });
  const guest = await guide.answerQuestion('A ajuns lucrarea mea?');
  assert.equal(guest.link.href, '/login.html?redirect=profile.html%23studentExamStatusList');
  const pending = guide.answerQuestion('Unde văd sarcinile?');
  guide.reset();
  finish({ state: 'choose-course', courses: ['Dirijor', 'ORNI'] });
  await pending;
  const nextCourse = await guide.answerQuestion('Dirijor');
  assert.equal(nextCourse.link.href, '/curs.html?course=Dirijor');
});

test('reads only personal records and shows a task only for the matching level', async () => {
  const reads = [];
  const doc = (data) => ({ data: () => data });
  const datasets = {
    registrations: [
      { userId: 'mine', courseType: 'Dirijor', studentGroup: 'Sesia 1 (grupa B)' },
      { userId: 'another', courseType: 'Coarde' },
    ],
    exams: [
      { userId: 'another', course: 'Coarde', reviewed: true, grade: '10', timestamp: 2000 },
      { userId: 'mine', course: 'Dirijor', reviewed: false, grade: '8', timestamp: 1000 },
    ],
    examAssignments: [
      { course: 'Dirijor', instrumentSlug: 'dirijor-chp', session: 'Sesia 1 (grupa B)', title: 'Cerință CHP', deadline: '2027-01-31', extensionDays: 2 },
      { course: 'Dirijor', instrumentSlug: 'dirijor-chp', session: 'Sesia 3 (armonie)', title: 'Altă grupă' },
    ],
  };
  const sdk = {
    collection: (_, name) => name,
    query: (name, where) => ({ name, where }),
    where: (field, op, value) => [field, op, value],
    getDocsFromServer: async query => {
      reads.push(query);
      return { docs: datasets[query.name].map(doc) };
    },
  };
  const auth = { currentUser: { uid: 'mine' }, authStateReady: async () => {} };
  const read = createGuideDataSource({ db: {}, auth }, { loadFirestore: async () => sdk });
  const exam = await read({ info: 'exam-status', course: '', language: 'ro' });
  assert.match(exam.paragraphs.join(' '), /Dirijor.*în verificare/);
  assert.doesNotMatch(exam.paragraphs.join(' '), /Coarde|nota|\b8\b/);
  const tasks = await read({ info: 'tasks', course: 'Dirijor', language: 'ro' });
  assert.match(tasks.paragraphs.join(' '), /Cerință CHP.*2 feb/);
  assert.doesNotMatch(tasks.paragraphs.join(' '), /Altă grupă/);
  assert.deepEqual(reads.map(value => value.where), [
    ['userId', '==', 'mine'], ['userId', '==', 'mine'], ['course', '==', 'Dirijor'],
  ]);
  auth.currentUser = null;
  assert.deepEqual(await read({ info: 'enrollments', course: '', language: 'ro' }), { state: 'guest' });
  assert.equal(reads.length, 3);
});

test('editorial overrides replace only the approved answer copy, retaining the canonical action', async () => {
  const sdk = {
    collection: (_, name) => name,
    getDocsFromServer: async (name) => {
      assert.equal(name, 'guideAnswers');
      return { docs: [
        { id: 'reset-password', data: () => ({ roText: 'Pasul unu.\nUn detaliu.\n\nPasul doi.', ruText: 'Первый шаг.\n\nВторой шаг.' }) },
        { id: 'unknown', data: () => ({ roText: true, ruText: 'Не использовать' }) },
      ] };
    },
  };
  const guide = createGuide();
  guide.setEditedAnswers(await loadEditedGuideAnswers({ db: {} }, async () => sdk));
  const reply = await guide.answerQuestion('Am uitat parola');
  assert.deepEqual(reply.paragraphs, ['Pasul unu.\nUn detaliu.', 'Pasul doi.']);
  assert.equal(reply.link.href, '/login.html');
});

test('reports the current registration window from the selected course setting', async () => {
  const previousWindow = globalThis.window;
  globalThis.window = {};
  try {
    const now = Date.now();
    const settings = { startAt: new Date(now - 60000), endAt: new Date(now + 86400000) };
    const sdk = {
      doc: (_, collection, course) => [collection, course],
      getDocFromServer: async (path) => {
        assert.deepEqual(path, ['registrationSettings', 'Dirijor']);
        return { exists: () => true, data: () => settings };
      },
    };
    const read = createGuideDataSource({ db: {} }, { loadFirestore: async () => sdk });
    const request = { info: 'registration-period', course: 'Dirijor', language: 'ro' };
    const open = await read(request);
    assert.match(open.paragraphs.join(' '), /deschise până la.+ora Chișinăului/);
    settings.manuallyClosed = true;
    const closed = await read(request);
    assert.match(closed.paragraphs.join(' '), /momentan închise/);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
