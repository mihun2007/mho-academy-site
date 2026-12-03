export const generalTopics = [
  {
    id: "get-started",
    category: "courses",
    questions: {
      ro: ["De unde încep pe platformă?", "Sunt elev nou, ce fac mai întâi?", "Cum folosesc platforma MHO?", "Sunt pentru prima dată aici", "Cum încep cursurile la MHO?"],
      ru: ["С чего начать на платформе?", "Я новый ученик, что делать сначала?", "Как пользоваться платформой MHO?", "Я здесь впервые", "Как начать учиться в MHO?"],
    },
    answer: {
      ro: ["Deschide catalogul și alege programul care te interesează.", "Autentifică-te sau creează un cont, apoi deschide Înscriere la curs și trimite formularul.", "După înscriere, găsești cursul în Dashboard, la Cursurile mele."],
      ru: ["Откройте каталог и выберите интересующую программу.", "Войдите или создайте аккаунт, затем откройте форму «Запись на курс» и отправьте её.", "После записи ваш курс появится в разделе «Мои курсы» на панели ученика."],
    },
    link: { path: "/curs.html", label: { ro: "Vezi cursurile", ru: "Открыть каталог курсов" } },
  },
  {
    id: "create-account",
    category: "account",
    questions: {
      ro: ["Cum îmi creez un cont?", "Unde fac un cont de elev?", "Nu am cont MHO", "Cum mă înregistrez pe site?", "Vreau cont nou", "Pot crea cont cu Google?", "Cum îmi fac cont la academie?"],
      ru: ["Как создать аккаунт?", "Где зарегистрировать аккаунт ученика?", "У меня нет аккаунта MHO", "Как зарегистрироваться на сайте?", "Хочу создать новый аккаунт", "Можно ли создать аккаунт через Google?"],
    },
    keywords: { ro: ["cont nou", "creează cont", "cont cu google"], ru: ["создание аккаунта", "новый аккаунт", "аккаунт через гугл"] },
    answer: {
      ro: ["Pe pagina Creează cont, introdu numele, adresa de e-mail și parola. Confirmă parola și apasă Creează cont.", "Poți folosi și opțiunea Google. După ce intri în cont, deschide pagina cursului și completează înscrierea la programul ales."],
      ru: ["На странице «Создать аккаунт» укажите имя, электронную почту и пароль. Подтвердите пароль и нажмите «Создать аккаунт».", "Можно также войти через Google. После входа откройте страницу выбранного курса и заполните форму записи."],
    },
    link: { path: "/signup.html", label: { ro: "Creează cont", ru: "Создать аккаунт" } },
  },
  {
    id: "sign-in",
    category: "account",
    questions: {
      ro: ["Cum mă autentific?", "Cum intru în contul MHO?", "Unde este pagina de logare?", "Am deja cont, cum intru?", "Cum mă conectez cu Google?", "Nu mă pot autentifica", "Nu pot intra în cont cu emailul", "Nu mai știu cu ce cont m-am conectat"],
      ru: ["Как войти в аккаунт?", "Как авторизоваться на MHO?", "Где страница входа?", "У меня уже есть аккаунт, как войти?", "Как войти через Google?", "Не удаётся войти по электронной почте", "Как найти свою учётную запись?"],
    },
    keywords: { ro: ["autentificare", "login", "logare", "intră în cont"], ru: ["авторизация", "вход в аккаунт", "войти через гугл", "личный кабинет"] },
    answer: {
      ro: ["Deschide Autentificare și introdu e-mailul și parola folosite la crearea contului.", "Dacă ai folosit Google, alege Autentificare cu Google și selectează același cont. Dacă ai uitat parola MHO, folosește opțiunea de resetare din pagina de autentificare."],
      ru: ["Откройте страницу входа и введите электронную почту и пароль, которые использовали при создании аккаунта.", "Если вы пользовались Google, выберите вход через Google и укажите тот же аккаунт. Если забыли пароль MHO, воспользуйтесь восстановлением на странице входа."],
    },
    link: { path: "/login.html", label: { ro: "Autentifică-te", ru: "Войти" } },
  },
  {
    id: "reset-password",
    category: "account",
    questions: {
      ro: ["Cum îmi resetez parola?", "Am uitat parola", "Am pierdut parola de la MHO", "Cum primesc o parolă nouă?", "Vreau să recuperez accesul la cont", "Nu îmi mai amintesc parola", "Unde e Am uitat parola?"],
      ru: ["Как сбросить пароль?", "Я забыл пароль", "Не помню пароль от MHO", "Как получить новый пароль?", "Хочу восстановить доступ к аккаунту", "Где кнопка восстановления пароля?"],
    },
    keywords: { ro: ["parolă uitată", "resetare parolă", "recuperare parolă"], ru: ["забыл пароль", "сброс пароля", "восстановление пароля"] },
    answer: {
      ro: ["În pagina Autentificare, alege opțiunea pentru parola uitată și introdu adresa de e-mail a contului.", "Deschide linkul primit pe e-mail și salvează o parolă nouă. Apoi intră din nou în cont cu parola nouă."],
      ru: ["На странице входа выберите восстановление пароля и укажите электронную почту аккаунта.", "Откройте ссылку из письма и сохраните новый пароль. Затем войдите в аккаунт с новым паролем."],
    },
    link: { path: "/login.html", label: { ro: "Deschide autentificarea", ru: "Открыть страницу входа" } },
  },
  {
    id: "reset-link-problem",
    category: "account",
    questions: {
      ro: ["Nu primesc e-mailul de resetare", "Nu a venit mesajul de resetare a parolei", "Linkul pentru parolă a expirat", "Linkul de resetare nu merge", "Unde este emailul de recuperare?"],
      ru: ["Не приходит письмо для восстановления пароля", "Письмо со ссылкой на сброс не пришло", "Ссылка для сброса пароля устарела", "Ссылка для восстановления не работает", "Где найти письмо для сброса?"],
    },
    keywords: { ro: ["email resetare lipsă", "link resetare expirat", "link parolă invalid"], ru: ["письмо для сброса", "ссылка на сброс устарела", "не приходит письмо"] },
    answer: {
      ro: ["Verifică dacă ai introdus e-mailul contului și caută mesajul și în Spam.", "Dacă linkul este expirat sau invalid, cere unul nou din pagina de autentificare și deschide mesajul cel mai recent. Dacă te-ai conectat prin Google, încearcă să intri cu același cont Google."],
      ru: ["Проверьте адрес электронной почты аккаунта и папку «Спам».", "Если ссылка устарела или не открывается, запросите новую на странице входа и откройте самое свежее письмо. Если вы входили через Google, попробуйте войти с тем же аккаунтом Google."],
    },
    link: { path: "/login.html", label: { ro: "Cere un link nou", ru: "Запросить новую ссылку" } },
  },
  {
    id: "course-catalog",
    category: "courses",
    questions: {
      ro: ["Ce cursuri aveți?", "Care sunt cursurile academiei?", "Unde găsesc lista de cursuri?", "Ce programe există la MHO?", "Ce pot studia la academie?", "Arată-mi toate cursurile"],
      ru: ["Какие у вас есть курсы?", "Где найти список курсов Академии?", "Какие программы есть в MHO?", "Чему можно учиться в Академии?", "Покажите все курсы"],
    },
    keywords: { ro: ["catalogul cursurilor", "lista programelor", "toate cursurile"], ru: ["каталог курсов", "список программ", "все курсы"] },
    answer: {
      ro: ["Academia are patru programe: ORNI, Dirijori de cor, Aerofone și Viori / Coarde.", "Deschide programul care te interesează pentru înscriere, materiale, examene și galerie."],
      ru: ["В Академии четыре программы: ОРНИ, хоровое дирижирование, духовые и струнные инструменты.", "Откройте интересующий курс, чтобы найти запись, материалы, экзамены и фотогалерею."],
    },
    link: { path: "/curs.html", label: { ro: "Deschide catalogul", ru: "Открыть каталог" } },
  },
  {
    id: "compare-courses",
    category: "courses",
    questions: {
      ro: ["Cum aleg cursul potrivit pentru mine?", "Ce diferență este între ORNI și Aerofone?", "Care este diferența dintre Dirijor și Coarde?", "Nu știu ce program să aleg", "La ce curs să mă înscriu dacă vreau să cânt la un instrument?", "Care curs mi se potrivește?"],
      ru: ["Как выбрать подходящий курс?", "Чем отличается ОРНИ от курса духовых?", "Чем отличается дирижирование от курса струнных?", "Не знаю, какую программу выбрать", "На какой курс записаться, чтобы играть на инструменте?", "Какой курс мне подойдёт?"],
    },
    keywords: { ro: ["aleg cursul", "diferența dintre cursuri", "curs potrivit", "ce program să aleg"], ru: ["выбрать курс", "разница между курсами", "подходящий курс", "какую программу выбрать"] },
    answer: {
      ro: ["Alege după ce vrei să studiezi. La Dirijori de cor studiezi dirijatul coral. Aerofone este pentru instrumente de suflat, iar Viori / Coarde pentru instrumente cu coarde. ORNI are ca punct de pornire repertoriul orchestrei populare.", "Deschide paginile cursurilor care te interesează și verifică dacă formularul de înscriere oferă instrumentul tău."],
      ru: ["Ориентируйтесь на то, чему хотите научиться. На курсе для дирижёров изучают хоровое дирижирование, на духовых — духовые инструменты, на струнных — струнные. В основе ОРНИ лежит репертуар народного оркестра.", "Откройте страницы интересующих программ и проверьте, есть ли ваш инструмент среди вариантов в форме записи."],
    },
    link: { path: "/curs.html", label: { ro: "Compară cursurile", ru: "Сравнить курсы" } },
  },
  {
    id: "my-courses",
    category: "courses",
    info: "enrollments",
    questions: {
      ro: ["Unde găsesc cursurile mele?", "Ce cursuri urmez?", "Cum văd la ce curs sunt înscris?", "Unde apare cursul după înscriere?", "Unde este Dashboardul elevului?", "Unde văd înscrierile mele?", "Cum revin la cursul meu?"],
      ru: ["Где мои курсы?", "Как посмотреть, на какой курс я записан?", "Где появится курс после записи?", "Где панель ученика?", "Где мои записи на курсы?", "Как вернуться к своему курсу?"],
    },
    keywords: { ro: ["cursurile mele", "înscrierile mele", "dashboard elev"], ru: ["мои курсы", "мои записи", "панель ученика"] },
    answer: {
      ro: ["Autentifică-te cu contul folosit la înscriere și deschide Dashboard.", "În secțiunea Cursurile mele, apasă Deschide cursul pe cardul programului tău."],
      ru: ["Войдите в аккаунт, с которого записывались на курс, и откройте панель ученика.", "В разделе «Мои курсы» нажмите «Открыть курс» на карточке своей программы."],
    },
    link: { path: "/dashboard.html", label: { ro: "Vezi cursurile mele", ru: "Открыть мои курсы" } },
  },
  {
    id: "course-orni",
    category: "courses",
    questions: {
      ro: ["Ce este cursul ORNI?", "Ce învăț la ORNI?", "Ce înseamnă ORNI?", "Aveți curs pentru orchestra populară?", "Unde găsesc cursul ORNI?"],
      ru: ["Что такое курс ОРНИ?", "Чему учат на ОРНИ?", "Что означает ОРНИ?", "Есть ли курс по народному оркестру?", "Где найти курс ORNI?"],
    },
    keywords: { ro: ["orchestră populară", "repertoriu orchestral popular", "cursul orni"], ru: ["народный оркестр", "курс орни", "репертуар народного оркестра"] },
    answer: {
      ro: ["La ORNI studiezi instrumentul ales și repertoriul orchestrei populare.", "Pe pagina ORNI găsești înscrierea, materialele, examenele și galeria."],
      ru: ["На ОРНИ изучают игру на выбранном инструменте и репертуар народного оркестра.", "На странице ОРНИ доступны запись, материалы, экзамены и фотогалерея."],
    },
    link: { path: "/curs.html?course=ORNI", label: { ro: "Deschide ORNI", ru: "Открыть ОРНИ" } },
  },
  {
    id: "course-conducting",
    category: "courses",
    questions: {
      ro: ["Ce se studiază la Dirijor?", "Ce este cursul Dirijori de cor?", "Aveți curs de dirijat coral?", "Vreau să învăț să dirijez un cor", "Unde găsesc pagina cursului de dirijat?"],
      ru: ["Что изучают на хоровом дирижировании?", "Есть ли курс для дирижёров хора?", "Хочу научиться дирижировать хором", "Где страница курса дирижирования?", "Что входит в курс для дирижёров?"],
    },
    keywords: { ro: ["curs de dirijat coral", "curs pentru dirijori", "pagina dirijor"], ru: ["курс дирижирования", "хоровое дирижирование", "курс для дирижёров"] },
    answer: {
      ro: ["Programul Dirijori de cor include dirijat coral, solfegiu, tehnică vocală și repertoriu.", "Pe pagina cursului găsești și Repertoriu pentru dirijat și Profesori de vocal."],
      ru: ["На курсе хорового дирижирования изучают дирижирование, сольфеджио, вокальную технику и репертуар.", "На странице курса есть отдельные разделы для выбора песнопения и преподавателя по вокалу."],
    },
    link: { path: "/curs.html?course=Dirijor", label: { ro: "Deschide Dirijori de cor", ru: "Открыть хоровое дирижирование" } },
  },
  {
    id: "course-winds",
    category: "courses",
    questions: {
      ro: ["Ce este cursul Aerofone?", "Ce învăț la Aerofone?", "Unde este cursul de instrumente de suflat?", "Aveți un curs de suflători?", "Unde găsesc pagina Aerofone?"],
      ru: ["Что такое курс духовых инструментов?", "Чему учат на духовых?", "Где курс для духовиков?", "Есть ли курс для деревянных и медных духовых?", "Где страница курса Aerofone?"],
    },
    keywords: { ro: ["cursul aerofone", "instrumente de suflat", "suflători"], ru: ["курс духовиков", "курс духовых", "деревянные духовые", "медные духовые", "аэрофоны"] },
    answer: {
      ro: ["Aerofone este programul pentru instrumente de suflat din lemn și alamă.", "Deschide pagina Aerofone pentru a vedea înscrierea, materialele și examenele programului."],
      ru: ["Это программа для деревянных и медных духовых инструментов.", "На странице курса можно открыть запись, материалы и экзамены."],
    },
    link: { path: "/curs.html?course=Aerofone", label: { ro: "Deschide Aerofone", ru: "Открыть курс духовых" } },
  },
  {
    id: "course-strings",
    category: "courses",
    questions: {
      ro: ["Ce este cursul Coarde?", "Unde este cursul de vioară?", "Ce instrumente se studiază la Coarde?", "Aveți curs de violoncel?", "Ce înseamnă Viori / Coarde?"],
      ru: ["Что такое курс струнных инструментов?", "Где курс скрипки?", "Какие инструменты изучают на струнных?", "Есть ли курс виолончели?", "Как найти курс Coarde?"],
    },
    keywords: { ro: ["cursul coarde", "curs de vioară", "curs de violă", "curs de violoncel", "curs de contrabas"], ru: ["курс струнных", "курс скрипки", "курс альта", "курс виолончели", "курс контрабаса"] },
    answer: {
      ro: ["Programul Viori / Coarde include vioară, violă, violoncel și contrabas.", "Din pagina Coarde poți deschide înscrierea, apoi alege instrumentul în formular."],
      ru: ["На курсе струнных инструментов изучают скрипку, альт, виолончель и контрабас.", "На странице курса откройте форму записи и выберите свой инструмент."],
    },
    link: { path: "/curs.html?course=Coarde", label: { ro: "Deschide Viori / Coarde", ru: "Открыть курс струнных" } },
  },
  {
    id: "register-course",
    category: "registration",
    questions: {
      ro: ["Cum mă înscriu la curs?", "Cum mă înscriu?", "Unde completez formularul de înscriere?", "Cum aplic pentru un curs la academie?", "Vreau să mă înscriu la un curs", "Cum mă înscriu la ORNI?", "Pot să mă înscriu la Dirijor?", "Cum depun înscrierea la Aerofone?", "Unde mă înscriu la Coarde?"],
      ru: ["Как записаться на курс?", "Где заполнить форму записи?", "Как подать заявку на курс Академии?", "Хочу записаться на курс", "Как записаться на ОРНИ?", "Как записаться на дирижирование?", "Где записаться на духовые или струнные?"],
    },
    keywords: { ro: ["înscriere la curs", "formular de înscriere", "aplic pentru curs"], ru: ["запись на курс", "форма записи", "подать заявку на курс"] },
    courseRequired: true,
    answer: {
      ro: ["Autentifică-te și deschide Înscriere la curs.", "Completează câmpurile cerute în formular. La Dirijor alegi vocea, iar la celelalte cursuri alegi instrumentul. Selectează grupa sau nivelul, după opțiunile afișate pentru programul tău.", "Apasă Trimiteți înscrierea și verifică mesajul de confirmare."],
      ru: ["Войдите в аккаунт и откройте форму записи на курс.", "Заполните обязательные поля. Для дирижирования выберите голос, для других курсов — инструмент. Укажите группу или уровень из вариантов для вашей программы.", "Отправьте форму и дождитесь подтверждения."],
    },
    link: { path: "/register.html", label: { ro: "Deschide înscrierea", ru: "Открыть форму записи" }, course: true },
  },
  {
    id: "registration-window",
    category: "registration",
    info: "registration-period",
    questions: {
      ro: ["Când sunt deschise înscrierile?", "Până când mă pot înscrie?", "De ce nu mă lasă să trimit înscrierea?", "Înscrierile sunt închise?", "Unde văd perioada de înscriere?", "Care e termenul de înscriere la Dirijor?", "Mai pot depune formularul acum?"],
      ru: ["Когда открыта запись на курс?", "До какого числа можно записаться?", "Почему не получается отправить форму записи?", "Запись на курс закрыта?", "Где посмотреть сроки записи?", "До какого числа принимают заявки на дирижирование?", "Можно ли ещё подать заявку?"],
    },
    keywords: { ro: ["perioada de înscriere", "termen înscriere", "înscriere închisă", "data înscrierii"], ru: ["срок записи", "период записи", "запись закрыта", "дата записи"] },
    courseRequired: true,
    answer: {
      ro: ["Deschide formularul cu programul ales. Mesajul de lângă formular arată dacă înscrierile sunt deschise și afișează perioada disponibilă pentru acel curs.", "Dacă pagina verifică perioada sau afișează o eroare de încărcare, folosește Reîncearcă și așteaptă să apară starea înainte de a trimite formularul."],
      ru: ["Откройте форму выбранного курса. Сообщение рядом с формой показывает, открыта ли запись, и отображает доступный период для этой программы.", "Если сроки ещё проверяются или страница сообщает об ошибке загрузки, нажмите «Попробовать снова» и дождитесь появления статуса записи."],
    },
    link: { path: "/register.html", label: { ro: "Verifică perioada de înscriere", ru: "Проверить сроки записи" }, course: true },
  },
  {
    id: "dirijor-registration-level",
    category: "registration",
    questions: {
      ro: ["Ce nivel aleg la înscrierea la Dirijor?", "Am terminat cursul 3 și am trecut la 4, unde mă înscriu?", "Ce grupă aleg la Dirijor?", "Sunt pentru prima dată la Dirijor, ce selectez?", "La înscriere aleg cursul urmat sau cel următor?", "Cum aleg vocea și nivelul la dirijat?"],
      ru: ["Какой уровень выбрать при записи на дирижирование?", "Я прошёл 3-й курс и перешёл на 4-й, на какой записываться?", "Какую группу выбрать при записи на дирижирование?", "Я впервые на дирижировании, что выбрать?", "При записи выбрать пройденный курс или следующий?", "Как выбрать голос и уровень для дирижирования?"],
    },
    keywords: { ro: ["dirijor înscriere nivel", "nivelul următor", "foaie matricolă", "prima dată la dirijor"], ru: ["дирижирование уровень записи", "следующий уровень", "впервые на дирижировании"] },
    answer: {
      ro: ["Dacă ai mai studiat la Dirijor, alege la înscriere cursul în care ai trecut, așa cum apare în foaia matricolă. Dacă ai urmat Curs 3 și ai trecut la Curs 4, alege Curs 4.", "Dacă te înscrii pentru prima dată la Dirijor, alege Pentru prima dată. La voce, selectează Soprană, Alt, Tenor sau Bas, după vocea ta.", "La examen alegi cursul pe care l-ai urmat. În exemplul de mai sus, la examen alegi Curs 3."],
      ru: ["Если вы уже учились на дирижировании, при записи выберите курс, на который вас перевели согласно ведомости. Если вы прошли 3-й курс и перешли на 4-й, выберите 4-й.", "При первой записи на дирижирование выберите «В первый раз». Укажите свою вокальную партию: сопрано, альт, тенор или бас.", "На экзамене выберите курс, который вы прошли. В этом примере это 3-й курс."],
    },
    link: { path: "/register.html?course=Dirijor", label: { ro: "Deschide înscrierea la Dirijor", ru: "Открыть запись на дирижирование" } },
  },
  {
    id: "registration-form-help",
    category: "registration",
    questions: {
      ro: ["Ce date completez în formularul de înscriere?", "Ce câmpuri sunt obligatorii la înscriere?", "Ce înseamnă cursul anterior în formular?", "De ce îmi cere date despre biserică în formular?", "Ce aleg dacă am mai studiat la MHO?"],
      ru: ["Какие данные нужны для записи на курс?", "Какие поля обязательны в форме записи?", "Что означает предыдущий курс в форме?", "Зачем в форме спрашивают о церкви?", "Что выбрать, если я уже учился в MHO?"],
    },
    keywords: { ro: ["câmpuri formular", "date înscriere", "curs anterior", "date despre biserică"], ru: ["поля формы записи", "данные для записи", "предыдущий курс", "сведения о церкви"] },
    answer: {
      ro: ["Completează câmpurile marcate cu asterisc direct în formular. Acestea includ datele elevului, informațiile cerute despre biserică și detaliile cursului.", "Dacă ai mai participat la cursuri MHO, alege Da și indică programul și nivelul studiat anterior."],
      ru: ["Заполните поля со звёздочкой прямо в форме. Среди них данные ученика, запрашиваемая информация о церкви и сведения о выбранном курсе.", "Если вы уже учились в MHO, выберите «Да» и укажите предыдущую программу и уровень."],
    },
    link: { path: "/register.html", label: { ro: "Vezi formularul", ru: "Посмотреть форму" } },
  },
  {
    id: "edit-registration",
    category: "registration",
    questions: {
      ro: ["Cum editez o înscriere trimisă?", "Cum corectez datele din înscriere?", "Am greșit în formularul deja trimis", "Pot modifica înscrierea mea?", "Unde găsesc Editează înscrierea?"],
      ru: ["Как изменить отправленную заявку?", "Как исправить данные в форме записи?", "Я ошибся в уже отправленной форме", "Можно ли изменить мою запись на курс?", "Где редактировать запись?"],
    },
    keywords: { ro: ["editează înscrierea", "corectez formularul", "modific înscrierea"], ru: ["изменить запись", "редактировать заявку", "исправить данные заявки"] },
    answer: {
      ro: ["Intră în contul folosit la înscriere și deschide Dashboard, la Cursurile mele.", "Pe cardul cursului, apasă Editează înscrierea, corectează câmpurile disponibile și salvează. Dacă un câmp este blocat, folosește datele de contact ale academiei."],
      ru: ["Войдите в аккаунт, с которого отправили форму, и откройте «Мои курсы» на панели ученика.", "На карточке курса выберите редактирование записи, исправьте доступные поля и сохраните. Если нужное поле заблокировано, свяжитесь с Академией."],
    },
    link: { path: "/dashboard.html", label: { ro: "Deschide cursurile mele", ru: "Открыть мои курсы" } },
  },
  {
    id: "registration-confirmation",
    category: "registration",
    info: "enrollments",
    questions: {
      ro: ["Cum știu că înscrierea a fost trimisă?", "Cum văd dacă sunt înscris?", "Am trimis formularul, ce fac după?", "Unde văd confirmarea înscrierii?", "Unde găsesc grupul cursului după înscriere?"],
      ru: ["Как узнать, отправлена ли запись?", "Как проверить, что я записан на курс?", "Я отправил форму, что дальше?", "Где посмотреть подтверждение записи?", "Где найти группу курса после записи?"],
    },
    keywords: { ro: ["confirmarea înscrierii", "formular trimis", "grupul cursului după înscriere"], ru: ["подтверждение записи", "форма отправлена", "группа курса после записи"] },
    answer: {
      ro: ["După ce formularul este salvat, pagina afișează confirmarea și linkul către grupul de curs, când acesta este disponibil.", "Verifică înscrierea în Dashboard, la Cursurile mele, cu același cont."],
      ru: ["После сохранения формы на странице появится подтверждение и ссылка на группу курса, если она доступна.", "Проверьте запись в разделе «Мои курсы» на панели ученика, войдя в тот же аккаунт."],
    },
    link: { path: "/dashboard.html", label: { ro: "Verifică înscrierea", ru: "Проверить запись" } },
  },
  {
    id: "find-materials",
    category: "materials",
    questions: {
      ro: ["Unde găsesc materialele de curs?", "Cum descarc partiturile?", "Cum văd lecțiile și documentele?", "Unde sunt fișele de studiu pentru ORNI?", "Cum găsesc materialele de teorie?", "Unde sunt lecțiile de solfegiu?", "Vreau să descarc notele cursului"],
      ru: ["Где учебные материалы?", "Как скачать ноты?", "Как открыть уроки и документы?", "Где учебные файлы ОРНИ?", "Как найти материалы по теории?", "Где уроки сольфеджио?", "Хочу скачать ноты для курса"],
    },
    keywords: { ro: ["materiale de curs", "fișe de studiu", "descarcă partituri", "lecții de solfegiu"], ru: ["учебные материалы", "скачать ноты", "уроки сольфеджио", "материалы по теории"] },
    courseRequired: true,
    answer: {
      ro: ["Deschide Materiale din pagina cursului. Alege disciplina sau instrumentul și sesiunea.", "Când fișierul apare în listă, folosește Deschide sau Descarcă."],
      ru: ["На странице курса откройте «Материалы». Выберите дисциплину или инструмент и учебную сессию.", "В списке файлов нажмите «Открыть» или «Скачать»."],
    },
    link: { path: "/materiale.html", label: { ro: "Deschide materialele", ru: "Открыть материалы" }, course: true },
  },
  {
    id: "materials-not-visible",
    category: "materials",
    questions: {
      ro: ["De ce nu apar materiale?", "Lista de materiale este goală", "Nu găsesc fișierul în Materiale", "Materialele nu se încarcă", "Nu văd lecția la cursul meu"],
      ru: ["Почему материалы не отображаются?", "Список материалов пустой", "Не могу найти файл в материалах", "Учебные материалы не загружаются", "Не вижу свой урок"],
    },
    keywords: { ro: ["materiale lipsă", "materiale goale", "materialele nu se încarcă"], ru: ["нет материалов", "материалы не загружаются", "пустой список материалов"] },
    courseRequired: true,
    answer: {
      ro: ["Verifică dacă ai ales programul, disciplina și sesiunea indicate de profesor. Lista se schimbă în funcție de aceste selecții.", "Dacă pagina afișează o eroare de încărcare, apasă Încearcă din nou. Dacă selecția corectă rămâne fără rezultate, întreabă profesorul unde a publicat materialul."],
      ru: ["Проверьте, что выбрали программу, дисциплину и сессию, которые указал преподаватель. Список зависит от выбранных параметров.", "Если на странице ошибка загрузки, нажмите «Попробовать снова». Если при правильном выборе список пуст, уточните у преподавателя, где опубликован файл."],
    },
    link: { path: "/materiale.html", label: { ro: "Verifică materialele", ru: "Проверить материалы" }, course: true },
  },
  {
    id: "choose-repertoire",
    category: "dirijor",
    questions: {
      ro: ["Cum aleg o cântare pentru dirijat?", "Unde este repertoriul pentru Dirijor?", "Cum îmi rezerv repertoriul?", "Vreau să aleg piesa pentru dirijat", "De unde descarc partitura repertoriului?", "Cum văd cântarea aleasă?"],
      ru: ["Как выбрать песнопение для дирижирования?", "Как выбрать репертуар для дирижирования?", "Где репертуар для дирижёров?", "Как забронировать песнопение?", "Хочу выбрать произведение для дирижирования", "Где скачать партитуру из репертуара?", "Где посмотреть выбранное песнопение?"],
    },
    keywords: { ro: ["aleg cântarea", "rezerv cântare", "repertoriu dirijat", "partitură repertoriu"], ru: ["выбрать песнопение", "бронировать песнопение", "репертуар дирижирование", "партитура репертуара"] },
    answer: {
      ro: ["În pagina Dirijori de cor, deschide Repertoriu pentru dirijat și selectează Cursul tău.", "Consultă partiturile. Dacă selecția este deschisă, alege o cântare cu loc disponibil și confirmă. Cântarea rezervată apare în secțiunea Cântarea mea."],
      ru: ["На странице хорового дирижирования откройте репертуар и выберите свой курс.", "Посмотрите партитуры. Если выбор открыт, выберите песнопение, у которого есть свободные места, и подтвердите. Оно появится в разделе «Моё песнопение»."],
    },
    link: { path: "/repertoriu-dirijor.html", label: { ro: "Deschide repertoriul", ru: "Открыть репертуар" } },
  },
  {
    id: "repertoire-unavailable",
    category: "dirijor",
    questions: {
      ro: ["De ce nu pot alege o cântare?", "Selecția repertoriului este închisă", "Nu sunt locuri la cântarea dorită", "Cântarea pentru dirijat este ocupată", "De ce nu apare repertoriul pentru nivelul meu?"],
      ru: ["Почему не могу выбрать песнопение?", "Выбор репертуара закрыт", "У песнопения нет свободных мест", "Песнопение для дирижирования занято", "Почему нет репертуара для моего уровня?"],
    },
    keywords: { ro: ["repertoriu închis", "cântare ocupată", "locuri cântare", "repertoriu indisponibil"], ru: ["репертуар закрыт", "песнопение занято", "нет мест у песнопения", "репертуар недоступен"] },
    answer: {
      ro: ["Verifică nivelul ales și mesajul despre ediția curentă. Rezervările sunt disponibile când selecția este deschisă.", "Dacă la cântarea dorită s-au ocupat locurile, caută una care afișează locuri disponibile pentru nivelul tău."],
      ru: ["Проверьте выбранный уровень и сообщение о текущем наборе. Забронировать песнопение можно, когда выбор открыт.", "Если у нужного песнопения все места заняты, выберите другое со свободными местами для вашего уровня."],
    },
    link: { path: "/repertoriu-dirijor.html", label: { ro: "Verifică repertoriul", ru: "Проверить репертуар" } },
  },
  {
    id: "change-repertoire",
    category: "dirijor",
    questions: {
      ro: ["Cum schimb cântarea aleasă?", "Pot rezerva altă cântare pentru dirijat?", "Cum renunț la cântarea rezervată?", "Cum anulez alegerea din repertoriu?", "Vreau să schimb piesa pe care am ales-o"],
      ru: ["Как сменить выбранное песнопение?", "Можно ли выбрать другое произведение для дирижирования?", "Как отказаться от забронированного песнопения?", "Как отменить выбор в репертуаре?", "Хочу сменить произведение, которое уже выбрал"],
    },
    keywords: { ro: ["schimbă cântarea", "renunță la cântare", "anulează repertoriu"], ru: ["сменить песнопение", "отказаться от песнопения", "отменить выбор репертуара"] },
    answer: {
      ro: ["Deschide Repertoriu pentru dirijat, alege nivelul și găsește secțiunea Cântarea mea.", "Dacă selecția este deschisă, apasă Schimbă cântarea, alege alta cu loc disponibil și confirmă.", "Dacă vrei să eliberezi locul fără să alegi altă cântare, apasă Renunță la cântare și confirmă."],
      ru: ["Откройте репертуар, выберите уровень и найдите раздел «Моё песнопение».", "Если выбор открыт, нажмите «Сменить песнопение», выберите другое со свободным местом и подтвердите.", "Чтобы освободить место без нового выбора, нажмите «Отказаться от песнопения» и подтвердите."],
    },
    link: { path: "/repertoriu-dirijor.html", label: { ro: "Deschide alegerea repertoriului", ru: "Открыть выбор репертуара" } },
  },
  {
    id: "choose-vocal-teacher",
    category: "dirijor",
    questions: {
      ro: ["Cum aleg profesorul de vocal?", "Unde sunt profesorii de vocal pentru Dirijor?", "Cum rezerv un loc la vocal?", "Cum văd locurile la profesorii de vocal?", "Cum aleg un profesor de canto la MHO?", "Unde este profesorul meu de vocal?"],
      ru: ["Как выбрать преподавателя по вокалу?", "Где преподаватели по вокалу для дирижёров?", "Как забронировать место на вокал?", "Где посмотреть свободные места у преподавателей?", "Как выбрать педагога по вокалу?", "Где посмотреть моего преподавателя по вокалу?"],
    },
    keywords: { ro: ["profesor de vocal", "profesor de canto", "locuri la vocal", "rezervare vocal"], ru: ["преподаватель вокала", "педагог по вокалу", "место на вокал", "выбор вокала"] },
    answer: {
      ro: ["Autentifică-te cu contul înscris la Dirijori de cor și deschide Profesori de vocal din pagina cursului.", "Alege un profesor cu loc disponibil și confirmă. Poți avea un singur loc, iar alegerea ta apare la Profesorul meu."],
      ru: ["Войдите в аккаунт, с которого записались на хоровое дирижирование, и откройте «Преподаватели по вокалу» на странице курса.", "Выберите преподавателя со свободным местом и подтвердите выбор. Забронировать можно одно место. Ваш выбор появится в разделе «Мой преподаватель»."],
    },
    link: { path: "/profesori-vocal-dirijor.html", label: { ro: "Vezi profesorii de vocal", ru: "Открыть список преподавателей" } },
  },
  {
    id: "change-vocal-teacher",
    category: "dirijor",
    questions: {
      ro: ["Cum schimb profesorul de vocal?", "Pot alege alt profesor de vocal?", "Ce se întâmplă cu locul vechi dacă schimb profesorul?", "Profesorul de vocal dorit nu mai are locuri", "Vreau să renunț la schimbarea profesorului"],
      ru: ["Как сменить преподавателя по вокалу?", "Можно ли выбрать другого преподавателя по вокалу?", "Что будет с прежним местом при смене преподавателя?", "У другого преподавателя по вокалу нет мест", "Хочу отменить смену преподавателя"],
    },
    keywords: { ro: ["schimbă profesorul", "alt profesor de vocal", "loc vechi vocal"], ru: ["сменить преподавателя вокала", "другой преподаватель вокала", "прежнее место вокал"] },
    answer: {
      ro: ["În pagina Profesori de vocal, apasă Schimbă profesorul și alege un profesor care are loc disponibil.", "Locul vechi rămâne rezervat până confirmi și schimbarea este salvată. Dacă noul loc se ocupă între timp, păstrezi alegerea anterioară."],
      ru: ["В разделе преподавателей по вокалу нажмите «Сменить преподавателя» и выберите того, у кого есть свободное место.", "Прежнее место сохраняется, пока вы не подтвердите смену и она не сохранится. Если новое место займут, прежний выбор останется за вами."],
    },
    link: { path: "/profesori-vocal-dirijor.html", label: { ro: "Deschide alegerea profesorului", ru: "Открыть выбор преподавателя" } },
  },
  {
    id: "connect-telegram",
    category: "notifications",
    questions: {
      ro: ["Cum conectez Telegram?", "Cum activez notificările pe Telegram?", "Cum primesc mesaje MHO în Telegram?", "Unde găsesc botul MHO?", "Cum pornesc mementourile Telegram?", "Cum leg contul MHO de Telegram?"],
      ru: ["Как подключить Telegram?", "Как включить уведомления в Telegram?", "Как получать сообщения MHO в Telegram?", "Где найти бота MHO?", "Как настроить напоминания в Telegram?", "Как привязать аккаунт MHO к Telegram?"],
    },
    keywords: { ro: ["conectează telegram", "notificări telegram", "botul mho"], ru: ["подключить телеграм", "уведомления телеграм", "бот mho"] },
    answer: {
      ro: ["Autentifică-te în contul de cursant și deschide Notificări Telegram din Dashboard.", "Apasă Conectează Telegram, deschide linkul, apoi apasă Start în conversația cu botul.", "Revino la setări și verifică dacă apare Conectat."],
      ru: ["Войдите в аккаунт ученика и откройте «Уведомления в Telegram» на панели ученика.", "Нажмите «Подключить Telegram», откройте ссылку и нажмите «Запустить» в чате с ботом.", "Вернитесь к настройкам и проверьте, появился ли статус «Подключён»."],
    },
    link: { path: "/notificari-telegram.html", label: { ro: "Deschide notificările Telegram", ru: "Открыть настройки Telegram" } },
  },
  {
    id: "telegram-link-problem",
    category: "notifications",
    questions: {
      ro: ["De ce nu se conectează Telegram?", "Telegram rămâne neconectat", "Linkul Telegram a expirat", "Nu văd Conectat după ce am apăsat Start", "Nu primesc notificări Telegram", "Botul Telegram nu îmi trimite mesaje"],
      ru: ["Почему Telegram не подключается?", "Telegram остаётся неподключённым", "Ссылка для Telegram устарела", "Нажал «Запустить», а Telegram не подключился", "Не получаю уведомления в Telegram", "Бот Telegram не присылает сообщения"],
    },
    keywords: { ro: ["telegram neconectat", "link telegram expirat", "nu primesc telegram"], ru: ["телеграм не подключается", "ссылка телеграм устарела", "не получаю уведомления телеграм"] },
    answer: {
      ro: ["Verifică dacă ești în contul MHO folosit la înscriere. În Notificări Telegram, apasă Verifică starea dacă ai deschis deja botul.", "Dacă linkul a expirat, generează unul nou și apasă Start în Telegram. Dacă setările arată Indisponibil sau problema persistă, folosește contactul tehnic din Noutăți."],
      ru: ["Проверьте, что вошли в аккаунт MHO, с которого записывались на курс. Если бот уже открыт, нажмите «Проверить статус» в настройках Telegram.", "Если ссылка устарела, получите новую и нажмите «Запустить» в Telegram. Если настройки недоступны или проблема сохраняется, обратитесь в техническую поддержку через раздел «Новости»."],
    },
    link: { path: "/notificari-telegram.html", label: { ro: "Verifică legătura Telegram", ru: "Проверить подключение Telegram" } },
  },
  {
    id: "disconnect-telegram",
    category: "notifications",
    questions: {
      ro: ["Cum opresc notificările Telegram?", "Cum deconectez Telegram?", "Nu mai vreau mesaje de la botul MHO", "Cum dezactivez mementourile Telegram?"],
      ru: ["Как отключить уведомления Telegram?", "Как отвязать Telegram?", "Не хочу больше получать сообщения от бота MHO", "Как выключить напоминания в Telegram?"],
    },
    keywords: { ro: ["deconectează telegram", "oprește telegram", "dezactivează notificări telegram"], ru: ["отвязать телеграм", "остановить уведомления телеграм", "отключить бота"] },
    answer: {
      ro: ["În Notificări Telegram, apasă Deconectează Telegram. Poți folosi și comanda /stop în conversația privată cu botul."],
      ru: ["В настройках Telegram нажмите «Отключить Telegram». Можно также отправить команду /stop в личном чате с ботом."],
    },
    link: { path: "/notificari-telegram.html", label: { ro: "Gestionează notificările Telegram", ru: "Управлять уведомлениями Telegram" } },
  },
  {
    id: "news-and-seminars",
    category: "support",
    questions: {
      ro: ["Unde văd noutățile academiei?", "Unde apar anunțurile de curs?", "Cum găsesc seminarele?", "Unde mă înscriu la un seminar?", "Cum văd evenimentele MHO?"],
      ru: ["Где посмотреть новости Академии?", "Где объявления о курсах?", "Как найти семинары?", "Где записаться на семинар?", "Где посмотреть мероприятия MHO?"],
    },
    keywords: { ro: ["noutăți", "anunțurile de curs", "înscriere seminar", "evenimente mho"], ru: ["новости", "объявления о курсах", "запись на семинар", "мероприятия mho"] },
    answer: {
      ro: ["Deschide Noutăți și folosește filtrele Anunțuri sau Seminare.", "Pentru un seminar, deschide anunțul și folosește butonul de înscriere afișat acolo."],
      ru: ["Откройте «Новости» и выберите фильтр «Объявления» или «Семинары».", "Чтобы записаться на семинар, найдите его в списке и нажмите кнопку записи."],
    },
    link: { path: "/noutati.html", label: { ro: "Vezi noutățile și seminarele", ru: "Посмотреть новости и семинары" } },
  },
  {
    id: "register-seminar",
    category: "support",
    questions: {
      ro: ["Cum completez înscrierea la un seminar?", "Pot participa la un seminar MHO?", "Unde depun formularul de seminar?", "Cum confirm participarea la seminar?", "Ce fac după ce găsesc seminarul în Noutăți?"],
      ru: ["Как заполнить запись на семинар?", "Как принять участие в семинаре MHO?", "Где отправить заявку на семинар?", "Как подтвердить участие в семинаре?", "Что делать, когда нашёл семинар в новостях?"],
    },
    keywords: { ro: ["formular seminar", "participare seminar", "înscriere la seminar"], ru: ["форма семинара", "участие в семинаре", "записаться на семинар"] },
    answer: {
      ro: ["În Noutăți, selectează Seminare și găsește evenimentul. Verifică data și locul, apoi apasă butonul de înscriere de pe card.", "Completează și trimite formularul afișat. Verifică mesajul de confirmare de pe pagină."],
      ru: ["В разделе «Новости» выберите «Семинары» и найдите мероприятие. Проверьте дату и место, затем нажмите кнопку записи на карточке.", "Заполните и отправьте открывшуюся форму. Дождитесь подтверждения на странице."],
    },
    link: { path: "/noutati.html#seminarsGroup", label: { ro: "Deschide seminarele", ru: "Открыть семинары" } },
  },
  {
    id: "gallery-navigation",
    category: "courses",
    questions: {
      ro: ["Unde văd pozele de la curs?", "Unde este galeria foto?", "Cum deschid albumul cursului?", "Caut fotografiile de la MHO"],
      ru: ["Где фотографии с курса?", "Где фотогалерея?", "Как открыть альбом курса?", "Ищу фотографии MHO"],
    },
    keywords: { ro: ["galerie foto", "albumul cursului", "poze curs"], ru: ["фотогалерея", "альбом курса", "фото с курса"] },
    answer: {
      ro: ["Deschide Galerie din pagina cursului sau din catalogul galeriei. Alege categoria și apoi albumul pe care vrei să îl vezi."],
      ru: ["Откройте галерею на странице курса или общий каталог фотографий. Выберите категорию и нужный альбом."],
    },
    link: { path: "/galerie.html", label: { ro: "Deschide galeria", ru: "Открыть галерею" } },
  },
  {
    id: "course-contact",
    category: "support",
    questions: {
      ro: ["Pe cine întreb despre cursul meu?", "Cum contactez responsabilul de curs?", "Cui îi scriu despre nivelul meu sau despre cerință?", "Unde găsesc contactul pentru Dirijor?", "Cui îi spun că am o întrebare despre ORNI?", "Cum aleg persoana potrivită pentru întrebarea mea?"],
      ru: ["У кого спросить про мой курс?", "Как связаться с ответственным за курс?", "Кому написать про мой уровень или задание?", "Где контакты по дирижированию?", "Кому задать вопрос об ОРНИ?", "К кому обратиться с моим вопросом?"],
    },
    keywords: { ro: ["responsabil de curs", "cine răspunde de curs", "contact pentru curs"], ru: ["ответственный за курс", "к кому обратиться по курсу", "контакты по курсу"] },
    answer: {
      ro: ["Pentru nivel, grupă sau o cerință de examen, întreabă profesorul ori responsabilul cursului. În partea de jos a paginii Noutăți găsești contactele publicate pentru cursuri.", "Pentru erori de autentificare, încărcare sau afișare, folosește contactul de asistență tehnică din aceeași secțiune."],
      ru: ["Вопросы об уровне, группе или экзаменационном задании задайте преподавателю или ответственному за курс. Опубликованные контакты по курсам находятся внизу страницы «Новости».", "При ошибке входа, загрузки или отображения обратитесь в техническую поддержку из того же раздела."],
    },
    link: { path: "/noutati.html", label: { ro: "Vezi contactele pe site", ru: "Посмотреть контакты на сайте" } },
  },
  {
    id: "guide-privacy",
    category: "support",
    questions: {
      ro: ["Vede profesorul ce întreb aici?", "Mi-e rușine să întreb", "Pot pune o întrebare simplă?", "Ghidul păstrează mesajele mele?", "Cine vede conversația mea?", "Se salvează conversațiile cu ghidul?", "Poate profesorul afla că am întrebat?"],
      ru: ["Преподаватель видит, что я здесь спрашиваю?", "Мне стыдно спросить", "Можно задать простой вопрос?", "Гид сохраняет мои сообщения?", "Кто видит мой разговор с гидом?", "Сохраняются ли разговоры с гидом?", "Узнает ли преподаватель, что я спрашивал?"],
    },
    keywords: { ro: ["vede profesorul întrebările", "rușine să întreb", "confidențialitatea ghidului", "istoric conversație"], ru: ["преподаватель видит вопросы", "стыдно спросить", "конфиденциальность гида", "история разговора"] },
    answer: {
      ro: ["Poți pune și întrebări de bază. Ghidul răspunde după pașii și regulile folosite în platforma MHO.", "Ghidul nu trimite conversațiile profesorilor și nu le salvează. Datele de înscriere și parolele se completează direct în formularele site-ului."],
      ru: ["Можно задавать и простые вопросы. Гид отвечает по правилам и инструкциям платформы MHO.", "Гид не отправляет разговоры преподавателям и не сохраняет их. Данные для записи и пароли вводите в соответствующих формах сайта."],
    },
  },
  {
    id: "contact-support",
    category: "support",
    questions: {
      ro: ["Cum contactez academia?", "Unde cer ajutor tehnic?", "Cum vorbesc cu cineva de la MHO?", "Unde găsesc numărul de telefon pentru suport?", "Unde sunt datele de contact?", "Am o problemă cu site-ul, cine mă poate ajuta?"],
      ru: ["Как связаться с Академией?", "Где техническая поддержка?", "Как поговорить с сотрудником MHO?", "Где телефон поддержки?", "Где контакты Академии?", "Кто поможет с проблемой на сайте?"],
    },
    keywords: { ro: ["ajutor tehnic", "suport tehnic", "contact academia", "telefon suport"], ru: ["техподдержка", "связаться с академией", "контакты", "телефон поддержки"] },
    answer: {
      ro: ["Deschide Noutăți și caută secțiunea Contact din partea de jos. Acolo găsești numerele pentru întrebări generale, asistență tehnică și unele cursuri.", "Pentru o problemă tehnică, menționează pagina, cursul și mesajul de eroare pe care îl vezi."],
      ru: ["Откройте «Новости» и найдите раздел «Контакт» внизу страницы. Там указаны телефоны для общих вопросов, технической помощи и отдельных курсов.", "При технической проблеме сообщите, на какой странице и на каком курсе она возникла, и какой текст ошибки видите."],
    },
    link: { path: "/noutati.html", label: { ro: "Vezi datele de contact", ru: "Посмотреть контакты" } },
  },
];
