const examCenter = { path: '/exam.html', label: { ro: 'Centrul de examene', ru: 'Центр экзаменов' }, course: true };
const theoryCenter = { path: '/exam.html?instrument=__theory__', label: { ro: 'Examene de teorie', ru: 'Экзамены по теории' }, course: true };
const chpCenter = { path: '/exam.html?course=Dirijor&instrument=dirijor-chp', label: { ro: 'Deschide CHP', ru: 'Открыть CHP' } };
const tasks = { path: '/dashboard.html#exam-tasks', label: { ro: 'Sarcini de examen', ru: 'Экзаменационные задания' } };
const profile = { path: '/profile.html#studentExamStatusList', label: { ro: 'Examenele mele', ru: 'Мои экзамены' } };
const profileWithLogin = { ...profile, path: '/login.html?redirect=profile.html%23studentExamStatusList' };

export const examTopics = [
  {
    id: 'exam-center-selection', category: 'exams',
    questions: {
      ro: ['Unde intru la examene?', 'Cum dau examenul?', 'Cum dau examentul?', 'Cum găsesc examenul meu?', 'Cum aleg examenul potrivit?', 'Arată-mi pagina de examene'],
      ru: ['Где открыть экзамены?', 'Как сдать экзамен?', 'Как найти мой экзамен?', 'Как выбрать нужный экзамен?', 'Покажи страницу экзаменов'],
    },
    answer: {
      ro: ['Deschide Centrul de examene și alege cursul tău.', 'Selectează Teorie sau disciplina ta. Completează sesiunea și grupa dacă apar în formular.'],
      ru: ['Откройте Центр экзаменов и выберите свой курс.', 'Выберите теорию или свою дисциплину. Укажите сессию и группу, если эти поля есть в форме.'],
    }, link: examCenter,
  },
  {
    id: 'exam-theory-or-practice', category: 'exams',
    questions: {
      ro: ['Ce diferență este între teorie și examenul practic?', 'Aleg Teorie sau instrumentul?', 'Unde aleg solfegiu la examen?'],
      ru: ['Чем теория отличается от практического экзамена?', 'Выбрать теорию или инструмент?', 'Где выбрать сольфеджио на экзамене?'],
    },
    answer: {
      ro: ['Alege Teorie pentru testul de teorie. Pentru interpretare selectează instrumentul sau disciplina indicată de profesor.', 'În Dirijor, Solfegiu și CHP apar ca discipline separate.'],
      ru: ['Выберите «Теория» для теоретического теста. Для практической работы выберите инструмент или дисциплину, указанную преподавателем.', 'На курсе дирижирования сольфеджио и CHP указаны отдельно.'],
    }, link: examCenter,
  },
  {
    id: 'exam-which-group', category: 'exams', info: 'enrollments',
    questions: {
      ro: ['Ce grupă aleg la examen?', 'Nu știu în ce grupă sunt', 'Cum aflu grupa și sesiunea mea?'],
      ru: ['Какую группу выбрать на экзамене?', 'Я не знаю свою группу', 'Как узнать свою группу и сессию?'],
    },
    answer: {
      ro: ['Verifică sesiunea, grupa sau instrumentul din înscrierea ta. În formular pot apărea opțiunile G, B, V, A și Armonie, în funcție de curs și disciplină.', 'Dacă ai mai multe înscrieri, folosește datele cursului pentru care trimiți lucrarea.'],
      ru: ['Сверьте сессию, группу или инструмент с данными своей регистрации. В зависимости от курса и дисциплины в форме могут быть группы G, B, V, A и «Гармония».', 'Если записей несколько, используйте данные курса, по которому отправляете работу.'],
    }, link: { path: '/dashboard.html', label: { ro: 'Cursurile mele', ru: 'Мои курсы' } },
  },
  {
    id: 'exam-dirijor-completed-level', category: 'exams',
    questions: {
      ro: ['Ce curs aleg la examenul de dirijor dacă am trecut nivelul?', 'Am trecut la cursul 4, pentru ce curs dau examen?', 'La dirijat aleg cursul curent sau cel terminat?', 'La Dirijor unde selectez grupa B?'],
      ru: ['Какой курс выбрать на экзамене по дирижированию после перехода?', 'Я перешёл на 4 курс, за какой сдавать экзамен?', 'Указывать текущий или завершённый курс по дирижированию?', 'Где выбрать группу B по дирижированию?'],
    },
    answer: {
      ro: ['În Dirijor, la „Cursul urmat”, alege nivelul pe care l-ai parcurs. De exemplu, dacă ai terminat Cursul 3 și ai trecut la Cursul 4, alegi Cursul 3.', 'Pentru practică, Cursul 1 corespunde grupei B, Cursul 2 grupei A, iar Cursurile 3–6 sunt de armonie. La teorie alegi direct cursul urmat.'],
      ru: ['На дирижировании в поле пройденного курса укажите тот курс, который закончили. Если завершили 3-й и перешли на 4-й, выберите 3-й.', 'В практической части 1-й курс соответствует группе B, 2-й — группе A, а 3–6-й курсы относятся к гармонии. Для теории выберите пройденный курс.'],
    }, link: { path: '/exam.html?course=Dirijor', label: { ro: 'Examene la Dirijor', ru: 'Экзамены по дирижированию' } },
  },
  {
    id: 'exam-orni-session', category: 'exams',
    questions: {
      ro: ['Ce sesiune aleg la ORNI?', 'Există Curs 7 la examenele ORNI?', 'Trebuie grupă la practica ORNI?'],
      ru: ['Какую сессию выбрать на ОРНИ?', 'Есть ли экзамен за 7-й курс ОРНИ?', 'Нужна ли группа на практике ОРНИ?'],
    },
    answer: {
      ro: ['La ORNI apar Cursurile 1–2, 3–4, 5–6 și Cursul 7. Alege sesiunea din înscrierea ta.', 'Pentru teorie, selectează și grupa. Pentru examenul practic ORNI, selectează instrumentul și sesiunea.'],
      ru: ['На ОРНИ доступны курсы 1–2, 3–4, 5–6 и 7-й. Выберите сессию из своей регистрации.', 'Для теории также укажите группу. Для практического экзамена ОРНИ выберите инструмент и сессию.'],
    }, link: { path: '/exam.html?course=ORNI', label: { ro: 'Examene ORNI', ru: 'Экзамены ОРНИ' } },
  },
  {
    id: 'exam-tasks-where', category: 'exams', info: 'tasks',
    questions: {
      ro: ['Unde găsesc sarcina pentru examen?', 'Unde văd sarcinile?', 'Unde sunt sarcinele de examen?', 'Ce trebuie să pregătesc pentru examen?', 'Unde scrie ce piese și game am de dat?'],
      ru: ['Где найти задание к экзамену?', 'Где найти задания?', 'Что нужно подготовить к экзамену?', 'Где указаны пьесы и гаммы для экзамена?'],
    },
    answer: {
      ro: ['Intră în Dashboard la „Sarcini de examen”. Vei vedea cerințele publicate pentru cursurile tale.', 'Pentru un examen practic, formularul poate afișa cerința după ce alegi instrumentul și grupa sau sesiunea.'],
      ru: ['Откройте раздел «Экзаменационные задания» в панели ученика. Там появляются опубликованные задания по вашим курсам.', 'Для практического экзамена форма также может показать задание после выбора инструмента и группы или сессии.'],
    }, link: tasks,
  },
  {
    id: 'exam-when-deadline', category: 'exams', info: 'tasks',
    questions: {
      ro: ['Până când pot trimite examenul?', 'Când este examenul meu?', 'Care e data limită pentru lucrare?', 'Am termen azi?'],
      ru: ['До какого числа можно отправить экзамен?', 'Когда мой экзамен?', 'Какой срок сдачи работы?', 'Срок сдачи сегодня?'],
    },
    answer: {
      ro: ['Verifică cerința din „Sarcini de examen” sau termenul afișat pe formularul lucrării tale.', 'Data depinde de curs, disciplină și sesiune sau grupă. Dacă nu apare un termen publicat, cere-l profesorului.'],
      ru: ['Посмотрите задание в разделе экзаменов или срок, указанный в форме отправки вашей работы.', 'Дата зависит от курса, дисциплины и сессии или группы. Если срок не указан, уточните его у преподавателя.'],
    }, link: tasks,
  },
  {
    id: 'exam-expired-extension', category: 'exams',
    questions: {
      ro: ['Mi-a expirat termenul la examen, ce fac?', 'Pot cere prelungirea examenului?', 'Cum pot trimite după termen?', 'Apare Termen expirat și nu pot da click'],
      ru: ['Срок сдачи истёк, что делать?', 'Можно ли продлить срок экзамена?', 'Как сдать работу после срока?', 'Пишет, что срок истёк, кнопка неактивна'],
    },
    answer: {
      ro: ['Când formularul afișează „Termen expirat”, contactează profesorul pentru a cere o prelungire.', 'După confirmarea prelungirii, redeschide formularul pentru același curs și aceeași grupă sau sesiune și verifică termenul actualizat.'],
      ru: ['Если в форме указано, что срок истёк, обратитесь к преподавателю с просьбой о продлении.', 'После подтверждения снова откройте форму для того же курса и группы или сессии и проверьте обновлённый срок.'],
    }, link: tasks,
  },
  {
    id: 'exam-task-missing', category: 'exams', info: 'tasks',
    questions: {
      ro: ['Nu văd nicio sarcină pentru cursul meu', 'De ce scrie că nu există sarcină publicată?', 'Am deschis Dashboard și nu apare examenul'],
      ru: ['Не вижу задания по своему курсу', 'Почему пишет, что задание не опубликовано?', 'Открыл панель ученика, но экзамена нет'],
    },
    answer: {
      ro: ['Verifică întâi cursul, disciplina și grupa sau sesiunea. Deschide și „Sarcini de examen” din Dashboard.', 'Dacă selecția e corectă și sarcina tot lipsește, întreabă profesorul ce trebuie pregătit și când se publică cerința.'],
      ru: ['Проверьте курс, дисциплину и группу или сессию. Также загляните в раздел экзаменационных заданий в панели ученика.', 'Если всё выбрано верно, а задания всё ещё нет, уточните у преподавателя, что подготовить и когда появится задание.'],
    }, link: tasks,
  },
  {
    id: 'exam-deadline-check-error', category: 'exams',
    questions: {
      ro: ['Apare „Nu am putut verifica termenul”, ce fac?', 'Examenul a rămas la „Se verifică termenul”', 'De ce scrie că trimiterea este indisponibilă?'],
      ru: ['Что делать, если не удалось проверить срок?', 'Форма зависла на проверке срока сдачи', 'Почему отправка работы недоступна?'],
    },
    answer: {
      ro: ['Așteaptă să se încarce cerința. Dacă verificarea eșuează, verifică internetul și redeschide formularul din Centrul de examene.', 'Dacă eroarea persistă, anunță profesorul și spune-i cursul, disciplina, grupa sau sesiunea și mesajul afișat.'],
      ru: ['Дождитесь загрузки задания. Если проверить срок не удалось, проверьте интернет и заново откройте форму из Центра экзаменов.', 'Если ошибка повторяется, сообщите преподавателю курс, дисциплину, группу или сессию и текст сообщения.'],
    }, link: examCenter,
  },
  {
    id: 'exam-theory-download', category: 'exams',
    questions: {
      ro: ['Cum descarc testul de teorie?', 'Unde găsesc fișierul examenului de teorie?', 'Vreau să descarc cerința, nu să trimit lucrarea', 'De unde iau PDF-ul examenului?'],
      ru: ['Как скачать тест по теории?', 'Где найти файл экзамена по теории?', 'Хочу скачать задание по теории', 'Где скачать PDF экзамена?'],
    },
    answer: {
      ro: ['În Centrul de examene, selectează cursul, Teorie și sesiunea. Completează grupa dacă apare.', 'Apasă „Descarcă examenul” când apare sau „Descarcă” lângă fișierul din lista afișată. Salvează lucrarea completată pentru a o atașa ulterior.'],
      ru: ['В Центре экзаменов выберите курс, теорию и сессию. Если есть поле группы, заполните его.', 'Нажмите «Скачать экзамен» или «Скачать» рядом с файлом в списке. Сохраните выполненную работу, чтобы потом её прикрепить.'],
    }, link: theoryCenter, courseRequired: true,
  },
  {
    id: 'exam-orni-theory-download', category: 'exams',
    questions: {
      ro: ['Unde descarc testul de teorie ORNI?', 'La ORNI nu apare butonul Descarcă examenul', 'Cum iau fișierul teorie ORNI pentru grupa A?'],
      ru: ['Где скачать тест по теории ОРНИ?', 'На ОРНИ нет общей кнопки скачивания экзамена', 'Как скачать файл теории ОРНИ для моей группы?'],
    },
    answer: {
      ro: ['Alege ORNI, Teorie, sesiunea și grupa în Centrul de examene.', 'În „Examene disponibile”, apasă „Descarcă” direct lângă testul publicat.'],
      ru: ['В Центре экзаменов выберите ОРНИ, теорию, сессию и группу.', 'В разделе «Доступные экзамены» нажмите «Скачать» рядом с опубликованным тестом.'],
    }, link: { path: '/exam.html?course=ORNI&instrument=__theory__', label: { ro: 'Teorie ORNI', ru: 'Теория ОРНИ' } },
  },
  {
    id: 'exam-theory-file-missing', category: 'exams',
    questions: {
      ro: ['Nu găsesc testul de teorie pentru grupa mea', 'Scrie că nu sunt examene disponibile', 'Fișierul de teorie nu se descarcă', 'Descărcarea examenului a eșuat'],
      ru: ['Не нахожу тест по теории для своей группы', 'Пишет, что доступных экзаменов нет', 'Файл теории не скачивается', 'Скачивание экзамена завершилось ошибкой'],
    },
    answer: {
      ro: ['Verifică sesiunea și, unde se cere, grupa. Dacă lista e goală pentru alegerea corectă, întreabă profesorul dacă fișierul a fost publicat.', 'Dacă fișierul apare dar descărcarea eșuează, folosește „Reîncearcă” dacă este afișat sau redeschide pagina cu o conexiune stabilă.'],
      ru: ['Проверьте сессию и, где требуется, группу. Если выбор верный, а список пуст, уточните у преподавателя, опубликован ли файл.', 'Если файл есть в списке, но не скачивается, нажмите «Повторить», если кнопка доступна, или снова откройте страницу при стабильном интернете.'],
    }, link: theoryCenter,
  },
  {
    id: 'exam-theory-submit', category: 'exams',
    questions: {
      ro: ['Cum trimit lucrarea de teorie completată?', 'Am rezolvat testul, unde îl încarc?', 'Cum încarc examenul de teorie?'],
      ru: ['Как отправить заполненную работу по теории?', 'Я решил тест, куда загрузить его?', 'Как сдать экзамен по теории через сайт?'],
    },
    answer: {
      ro: ['Selectează cursul, Teorie și opțiunile cerute, apoi apasă „Încarcă lucrarea”.', 'Completează numele și prenumele, atașează fișierele lucrării și apasă „Trimite examenul de teorie”. Așteaptă confirmarea.'],
      ru: ['Выберите курс, теорию и нужные параметры, затем нажмите «Загрузить работу».', 'Укажите имя и фамилию, прикрепите файлы работы и нажмите кнопку отправки экзамена по теории. Дождитесь подтверждения.'],
    }, link: theoryCenter, courseRequired: true,
  },
  {
    id: 'exam-theory-file-formats', category: 'exams',
    questions: {
      ro: ['Ce formate acceptă examenul de teorie?', 'Pot trimite teorie în PDF, poze sau video?', 'Acceptă fișiere HEIC de pe iPhone?', 'Care e limita fișierelor la teorie?'],
      ru: ['Какие форматы принимает экзамен по теории?', 'Можно сдать теорию в PDF, фотографиях или видео?', 'Можно загрузить HEIC с айфона?', 'Какой лимит у файлов по теории?'],
    },
    answer: {
      ro: ['Formularul curent de teorie acceptă PDF, DOC, DOCX, JPG/JPEG, PNG, HEIC/HEIF, MP3 și videoclipuri, inclusiv MP4 și MOV.', 'Pentru dimensiune, urmează limita afișată în formular, dacă apare. Dacă un fișier mare dă eroare, încearcă o copie mai mică în formatul potrivit.'],
      ru: ['Текущая форма по теории принимает PDF, DOC, DOCX, JPG/JPEG, PNG, HEIC/HEIF, MP3 и видео, в том числе MP4 и MOV.', 'Если в форме указан лимит размера, соблюдайте его. Если большой файл даёт ошибку, попробуйте копию меньшего размера в подходящем формате.'],
    }, link: theoryCenter,
  },
  {
    id: 'exam-theory-multiple-files', category: 'exams',
    questions: {
      ro: ['Pot atașa mai multe poze la examenul de teorie?', 'Cum adaug toate paginile lucrării?', 'Cum înlocuiesc un atașament înainte de trimitere?'],
      ru: ['Можно приложить несколько фото к экзамену по теории?', 'Как добавить все страницы работы?', 'Как заменить прикреплённый файл до отправки?'],
    },
    answer: {
      ro: ['În formularul de teorie poți atașa mai multe fișiere. Verifică lista înainte să trimiți, ca fiecare pagină să fie prezentă și lizibilă.', 'Folosește „Adaugă fișiere”, „Înlocuiește” sau „Elimină” dacă opțiunile sunt afișate lângă atașamente.'],
      ru: ['К работе по теории можно прикрепить несколько файлов. Перед отправкой проверьте, что все страницы есть в списке и хорошо читаются.', 'Используйте кнопки добавления, замены или удаления файлов, если они отображаются рядом с вложениями.'],
    }, link: theoryCenter,
  },
  {
    id: 'exam-practice-submit', category: 'exams',
    questions: {
      ro: ['Cum trimit examenul la instrument?', 'Cum trimit lucrarea?', 'Unde încarc examen?', 'Cum încarc examentul?', 'Unde încarc interpretarea și gamele?', 'Cum încarc lucrarea pentru examenul practic?'],
      ru: ['Как отправить экзамен по инструменту?', 'Как отправить работу?', 'Куда загрузить исполнение и гаммы?', 'Как отправить практическую работу?'],
    },
    answer: {
      ro: ['În Centrul de examene, alege cursul și disciplina sau Teorie, completează celelalte opțiuni afișate și apasă „Încarcă lucrarea”.', 'Completează numele și prenumele și atașează fișierele cerute. La examenul practic, încarcă separat cele două înregistrări. Apasă butonul de trimitere și așteaptă confirmarea.'],
      ru: ['В Центре экзаменов выберите курс, дисциплину или теорию, заполните остальные поля и нажмите «Загрузить работу».', 'Укажите имя и фамилию и приложите нужные файлы. Для практического экзамена загрузите две записи по отдельности. Нажмите кнопку отправки и дождитесь подтверждения.'],
    }, link: examCenter,
  },
  {
    id: 'exam-practice-file-formats', category: 'exams',
    questions: {
      ro: ['Ce formate acceptă examenul practic?', 'Pot încărca MP4, MOV sau MP3 la instrument?', 'Cât poate avea un video de examen practic?', 'Care e limita de 5 GB la interpretare?'],
      ru: ['Какие форматы подходят для практического экзамена?', 'Можно загрузить MP4, MOV или MP3 по инструменту?', 'Какого размера может быть видео практического экзамена?', 'Что значит лимит 5 ГБ на исполнение?'],
    },
    answer: {
      ro: ['Formularul practic afișează MP3, MP4 și MOV, cu maximum 5 GB pentru fiecare fișier.', 'Alege tipul de înregistrare cerut de profesor. Dacă cerința spune „video”, folosește o înregistrare video, de exemplu MP4.'],
      ru: ['Практическая форма принимает MP3, MP4 и MOV. Максимальный размер каждого файла — 5 ГБ.', 'Выберите тип записи, который требуется в задании. Если нужно видео, приложите видеозапись, например MP4.'],
    }, link: examCenter,
  },
  {
    id: 'exam-chp-two-videos', category: 'exams',
    questions: {
      ro: ['Ce fișiere trimit la CHP?', 'Ce încarc la CHP?', 'La CHP trebuie două videoclipuri?', 'Unde pun pianul și unde pun dirijatul cu cântat?', 'Cum încarc examenul CHP?'],
      ru: ['Какие файлы нужны для CHP?', 'Что загрузить на экзамен CHP?', 'Что загрузить на экзамен СНР?', 'Для CHP нужны два видео?', 'Куда загрузить фортепиано, а куда дирижирование и пение?', 'Как отправить экзамен CHP?'],
    }, keywords: { ro: ['chp pianul dirijat cântat'], ru: ['chp фортепиано дирижирование пение'] },
    answer: {
      ro: ['Alege Dirijor, CHP și cursul urmat, apoi apasă „Încarcă lucrarea”.', 'Atașează două fișiere video separate. La Video 1 încarci pianul. La Video 2 încarci dirijatul și cântatul. Limita afișată este de 5 GB pentru fiecare fișier.'],
      ru: ['Выберите дирижирование, CHP и пройденный курс, затем нажмите «Загрузить работу».', 'Приложите два отдельных видео. Первое — игра на фортепиано. Второе — дирижирование и пение. Лимит каждого файла — 5 ГБ.'],
    }, link: chpCenter,
  },
  {
    id: 'exam-chp-download-missing', category: 'exams',
    questions: {
      ro: ['De ce nu apare descărcarea la CHP?', 'Unde e butonul de materiale la examenul CHP?', 'La CHP văd doar „Încarcă lucrarea”'],
      ru: ['Почему для CHP нет скачивания?', 'Где кнопка материалов на экзамене CHP?', 'На CHP вижу только «Загрузить работу»'],
    },
    answer: {
      ro: ['Pentru CHP, Centrul de examene afișează acțiunea „Încarcă lucrarea”. Acolo găsești câmpurile pentru cele două videoclipuri.', 'Pentru cerințele publicate, verifică secțiunea „Sarcini de examen” din Dashboard sau întreabă profesorul.'],
      ru: ['Для CHP в Центре экзаменов предусмотрена кнопка «Загрузить работу». В открывшейся форме есть два поля для видео.', 'Посмотрите опубликованные задания в панели ученика или уточните требования у преподавателя.'],
    }, link: chpCenter,
  },
  {
    id: 'exam-submit-missing-field', category: 'exams',
    questions: {
      ro: ['De ce scrie „Completează câmpurile obligatorii”?', 'Nu apare butonul „Încarcă lucrarea”', 'Am completat formularul dar cere încă un fișier'],
      ru: ['Почему просит заполнить обязательные поля?', 'Не появляется кнопка «Загрузить работу»', 'Форма просит ещё один файл'],
    },
    answer: {
      ro: ['Dacă acțiunea lipsește din Centrul de examene, verifică dacă ai ales disciplina și toate opțiunile afișate.', 'Dacă mesajul apare în formular, verifică numele, prenumele, grupa sau sesiunea și fiecare câmp de fișier cerut. La practică și CHP sunt necesare două înregistrări.'],
      ru: ['Если в Центре экзаменов нет кнопки, проверьте, выбраны ли дисциплина и все отображаемые параметры.', 'Если сообщение появилось в форме, проверьте имя, фамилию, группу или сессию и каждое обязательное поле загрузки. Для практики и CHP нужны две записи.'],
    }, link: examCenter,
  },
  {
    id: 'exam-file-too-large', category: 'exams',
    questions: {
      ro: ['Fișierul meu de examen este prea mare', 'Video-ul are peste 5 GB, ce pot face?', 'Cum trimit un video care depășește limita?'],
      ru: ['Файл экзамена слишком большой', 'Видео больше 5 ГБ, что делать?', 'Как отправить видео, если оно превышает лимит?'],
    },
    answer: {
      ro: ['Pentru practică și CHP, fiecare fișier are limita afișată de 5 GB. Exportă o copie mai mică în MP4, cu sunet clar și imagine lizibilă.', 'Verifică dimensiunea copiei și selecteaz-o în câmpul potrivit. Păstrează înregistrarea originală.'],
      ru: ['На практике и CHP действует лимит 5 ГБ на файл. Сохраните более компактную копию в MP4, сохранив чёткий звук и разборчивое изображение.', 'Проверьте размер копии и выберите её в нужном поле. Сохраните оригинальную запись.'],
    }, link: examCenter,
  },
  {
    id: 'exam-upload-stuck', category: 'exams',
    questions: {
      ro: ['Încărcarea examenului s-a blocat', 'Ce fac dacă încărcarea se blochează?', 'Sa blocat incarcarea la examen', 'Progresul nu se mai mișcă', 'A rămas la 100%, s-a trimis?', 'De ce se încarcă atât de greu video-ul?'],
      ru: ['Загрузка экзамена зависла', 'Что делать, если загрузка зависла?', 'Прогресс загрузки не меняется', 'На экране 100%, экзамен уже отправлен?', 'Почему видео долго загружается?'],
    },
    answer: {
      ro: ['Lasă fila deschisă cât timp apare încărcarea sau salvarea. După transfer, formularul mai salvează trimiterea.', 'Așteaptă mesajul de succes. Dacă apare o eroare sau procesul rămâne blocat, verifică internetul și statusul în profil înainte să reîncerci.'],
      ru: ['Оставьте вкладку открытой, пока идёт загрузка или сохранение. После передачи файлов форме ещё нужно сохранить отправку.', 'Дождитесь подтверждения. Если появилась ошибка или процесс завис, проверьте интернет и статус работы в профиле, прежде чем повторять.'],
    }, link: profileWithLogin,
  },
  {
    id: 'exam-mobile-file-picker', category: 'exams',
    questions: {
      ro: ['Nu pot selecta fișierul de pe telefon', 'Pe iPhone nu se deschide „Alege fișiere”', 'Pe Android nu găsesc filmarea pentru examen', 'Cum încarc examenul de pe mobil?'],
      ru: ['Не получается выбрать файл на телефоне', 'На iPhone не открывается выбор файлов', 'На Android не вижу записанное видео для экзамена', 'Как отправить экзамен с телефона?'],
    },
    answer: {
      ro: ['Deschide portalul în browserul telefonului, de exemplu Safari sau Chrome. Alege fișierul din Fotografii sau Fișiere și verifică dacă se poate deschide pe telefon.', 'Dacă e salvat doar în cloud, descarcă întâi o copie. Folosește o conexiune stabilă și ține browserul în prim-plan până la confirmare.'],
      ru: ['Откройте портал в браузере телефона, например Safari или Chrome. Выберите файл из фотографий или файлов и проверьте, открывается ли он на телефоне.', 'Если файл только в облаке, сначала скачайте копию. Используйте стабильный интернет и оставьте браузер открытым до подтверждения.'],
    }, link: examCenter,
  },
  {
    id: 'exam-retry-failed-upload', category: 'exams',
    questions: {
      ro: ['A apărut eroare la trimiterea examenului, cum reîncerc?', 'S-a întrerupt internetul în timpul examenului', 'Pot relua o trimitere eșuată?'],
      ru: ['Ошибка отправки экзамена, как повторить?', 'Интернет отключился при загрузке экзамена', 'Можно повторить неудачную отправку?'],
    },
    answer: {
      ro: ['Verifică mai întâi dacă lucrarea a apărut în profil. Dacă formularul arată o eroare și trimiterea lipsește, stabilizează conexiunea și apasă din nou butonul de trimitere după ce formularul se deblochează.', 'Păstrează fila deschisă. Dacă reîncarci pagina, e posibil să trebuiască să atașezi din nou fișierele.'],
      ru: ['Сначала проверьте, появилась ли работа в профиле. Если форма показала ошибку и работы нет, восстановите соединение и повторите отправку, когда кнопка снова станет активной.', 'Оставьте вкладку открытой. После обновления страницы файлы могут потребоваться снова.'],
    }, link: profileWithLogin,
  },
  {
    id: 'exam-confirmation', category: 'exams', info: 'exam-status',
    questions: {
      ro: ['Cum știu dacă examenul a fost trimis?', 'A ajuns lucrarea mea?', 'Unde văd confirmarea că s-a încărcat lucrarea?', 'Am trimis, dar nu văd examenul în profil', 'S-a salvat examenul meu?'],
      ru: ['Как узнать, что экзамен отправлен?', 'Моя работа отправлена?', 'Где увидеть подтверждение загрузки?', 'Я отправил работу, но не вижу её в профиле', 'Сохранился ли мой экзамен?'],
    },
    answer: {
      ro: ['Așteaptă mesajul de succes din formular. Dacă erai autentificat, deschide „Examenele mele” cu același cont și caută disciplina și data trimiterii.', 'Dacă ai primit confirmarea, dar lucrarea tot lipsește din profil, contactează profesorul înainte să retrimiți.'],
      ru: ['Дождитесь сообщения об успешной отправке. Если вы вошли в аккаунт, откройте «Мои экзамены» под тем же аккаунтом и найдите дисциплину и дату отправки.', 'Если подтверждение было, а работы в профиле всё ещё нет, уточните у преподавателя перед повторной отправкой.'],
    }, link: profile,
  },
  {
    id: 'exam-replace-submitted-work', category: 'exams',
    questions: {
      ro: ['Pot schimba lucrarea după ce am trimis-o?', 'Am trimis fișierul greșit la examen', 'Am ales grupa greșită la trimitere', 'Cum înlocuiesc un examen deja trimis?'],
      ru: ['Можно заменить работу после отправки?', 'Я отправил не тот файл на экзамен', 'При отправке выбрал не ту группу', 'Как исправить уже отправленный экзамен?'],
    },
    answer: {
      ro: ['Contactează profesorul înainte de a trimite o copie nouă. Spune-i cursul, disciplina, grupa sau sesiunea și data aproximativă la care ai trimis.', 'Dacă profesorul îți cere o nouă trimitere, folosește același cont și verifică selecția și fișierele înainte de confirmare.'],
      ru: ['Перед отправкой новой копии напишите преподавателю. Укажите курс, дисциплину, группу или сессию и примерную дату отправки.', 'Если преподаватель попросит отправить работу заново, войдите в тот же аккаунт и проверьте выбранные параметры и файлы перед отправкой.'],
    }, link: profileWithLogin,
  },
  {
    id: 'exam-sent-as-guest', category: 'exams',
    questions: {
      ro: ['Am trimis examenul fără să intru în cont', 'Lucrarea a fost trimisă ca vizitator', 'Se poate lega de cont un examen trimis fără autentificare?'],
      ru: ['Я отправил экзамен без входа в аккаунт', 'Работа отправлена как гость', 'Можно ли привязать к аккаунту экзамен, отправленный без входа?'],
    },
    answer: {
      ro: ['Profilul afișează lucrările legate de contul cu care ai trimis. Dacă erai vizitator, lucrarea poate lipsi din profil chiar dacă formularul a confirmat trimiterea.', 'Cere profesorului să verifice lucrarea după nume, disciplină și data aproximativă. Pentru următoarea trimitere, intră întâi în cont.'],
      ru: ['В профиле отображаются работы, связанные с аккаунтом, из которого их отправили. Работа, отправленная гостем, может не появиться в профиле даже после подтверждения.', 'Попросите преподавателя проверить работу по имени, дисциплине и примерной дате. Перед следующей отправкой войдите в аккаунт.'],
    }, link: profileWithLogin,
  },
  {
    id: 'exam-review-status', category: 'exams', info: 'exam-status',
    questions: {
      ro: ['Ce înseamnă „În așteptare” la examen?', 'Mi-a verificat profesorul examenul?', 'Ce înseamnă starea „Controlat” sau „De dat”?'],
      ru: ['Что значит «В ожидании» у экзамена?', 'Проверил ли преподаватель мою работу?', 'Что означают статусы «Проверено» и «Нужно сдать»?'],
    },
    answer: {
      ro: ['„În așteptare” înseamnă că lucrarea apare în profil și așteaptă verificarea. „Controlat” arată că profesorul a marcat-o ca verificată.', '„De dat” arată că profilul nu a găsit o lucrare trimisă pentru acea cerință. Verifică și eventualul termen afișat.'],
      ru: ['«В ожидании» означает, что работа есть в профиле и ожидает проверки. «Проверено» означает, что преподаватель отметил проверку.', '«Нужно сдать» означает, что профиль не нашёл отправленную работу для этого задания. Проверьте также указанный срок.'],
    }, link: profile,
  },
  {
    id: 'exam-grade-and-comment', category: 'exams', info: 'exam-status',
    questions: {
      ro: ['Unde îmi văd nota la examen?', 'Cum văd rezultatele?', 'Cum vad resultatele la examen?', 'Mi-a dat profesorul o notă sau un comentariu?', 'Unde găsesc rezultatele examenelor mele?', 'Pot vedea notele altor elevi?'],
      ru: ['Где посмотреть мою оценку за экзамен?', 'Где посмотреть результаты?', 'Где комментарий преподавателя?', 'Где найти мои результаты экзаменов?', 'Можно посмотреть оценки других учеников?'],
    },
    answer: {
      ro: ['Intră în cont și deschide „Examenele mele” din profil. Acolo apar nota și comentariul pe care profesorul le-a adăugat pentru lucrarea ta.', 'Rezultatele sunt personale. Pentru nelămuriri despre evaluare, discută direct cu profesorul.'],
      ru: ['Войдите в аккаунт и откройте «Мои экзамены» в профиле. Там появятся оценка и комментарий, которые преподаватель добавил к вашей работе.', 'Результаты относятся к вашему аккаунту. Вопросы об оценке обсудите непосредственно с преподавателем.'],
    }, link: profile,
  },
];
