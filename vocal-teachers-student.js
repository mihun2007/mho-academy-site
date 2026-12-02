import { getConductingVocalTeachers, selectConductingVocalTeacher } from "./vocal-teachers-client.js";

const copy = {
  ro: {
    title: "Profesor de vocal pentru dirijat — MHO Music Academy",
    navigation: "Navigare",
    breadcrumb: "Profesor de vocal",
    heading: "Alege profesorul de vocal",
    intro: "Pentru cursul de dirijat coral, poți rezerva un singur loc.",
    myTeacher: "Profesorul meu",
    noSelection: "Încă nu ai ales un profesor.",
    catalog: "Profesori de vocal",
    teacherColumn: "Profesor",
    placesColumn: "Locuri disponibile",
    actionColumn: "Acțiune",
    empty: "Profesorii de vocal vor apărea aici după ce sunt adăugați.",
    noAlternatives: "Nu există alți profesori de vocal în listă.",
    available: (count) => count === 1 ? "1 loc disponibil" : `${count}${count % 100 >= 20 ? " de" : ""} locuri disponibile`,
    noPlaces: "Fără locuri disponibile",
    choose: "Alege profesorul",
    change: "Schimbă profesorul",
    backToTeacher: "Renunță la schimbare",
    chooseAnother: "Alege alt profesor",
    changeHint: "Locul la profesorul tău rămâne rezervat până confirmi schimbarea.",
    forTeacher: (action, teacher) => `${action} (${teacher})`,
    confirmTitle: "Confirmă alegerea",
    changeTitle: "Confirmă schimbarea",
    chooseText: (name) => `Îți rezervi un loc la „${name}”.`,
    changeText: (name) => `Îți rezervi un loc la „${name}”. Locul la profesorul ales anterior se eliberează după confirmare.`,
    back: "Înapoi",
    confirm: "Confirmă alegerea",
    saving: "Se salvează…",
    saved: "Alegerea ta a fost salvată.",
    savedChange: "Profesorul tău a fost schimbat.",
    selectionChanged: "Alegerea ta s-a modificat între timp. Verifică profesorul curent înainte de a continua.",
    loading: "Se încarcă profesorii de vocal…",
    retry: "Încearcă din nou",
    denied: "Această pagină este disponibilă cursanților înscriși la dirijat coral.",
    full: "Locurile la acest profesor s-au ocupat între timp. Poți alege alt profesor.",
    unavailable: "Profesorul ales nu mai este disponibil. Poți alege alt profesor.",
    retryLoad: "Lista profesorilor nu a putut fi încărcată. Încearcă din nou.",
    savedRetryLoad: "Alegerea ta a fost salvată. Încearcă din nou pentru a actualiza lista profesorilor.",
    retrySave: "Alegerea nu a putut fi confirmată. Încearcă din nou.",
  },
  ru: {
    title: "Преподаватель по вокалу для дирижёров — MHO Music Academy",
    navigation: "Навигация",
    breadcrumb: "Преподаватель по вокалу",
    heading: "Выберите преподавателя по вокалу",
    intro: "На курсе хорового дирижирования можно забронировать одно место.",
    myTeacher: "Мой преподаватель",
    noSelection: "Вы пока не выбрали преподавателя.",
    catalog: "Преподаватели по вокалу",
    teacherColumn: "Преподаватель",
    placesColumn: "Свободные места",
    actionColumn: "Действие",
    empty: "Преподаватели по вокалу появятся здесь после добавления.",
    noAlternatives: "Других преподавателей по вокалу в списке пока нет.",
    available: (count) => {
      const form = new Intl.PluralRules("ru").select(count);
      return `${count} ${{ one: "свободное место", few: "свободных места", many: "свободных мест" }[form] || "свободных мест"}`;
    },
    noPlaces: "Нет свободных мест",
    choose: "Выбрать преподавателя",
    change: "Сменить преподавателя",
    backToTeacher: "Отменить смену",
    chooseAnother: "Выберите другого преподавателя",
    changeHint: "Место у вашего преподавателя сохранится до подтверждения смены.",
    forTeacher: (action, teacher) => `${action} «${teacher}»`,
    confirmTitle: "Подтвердите выбор",
    changeTitle: "Подтвердите смену преподавателя",
    chooseText: (name) => `Вы резервируете место у преподавателя «${name}».`,
    changeText: (name) => `Вы резервируете место у преподавателя «${name}». После подтверждения место у прежнего преподавателя освободится.`,
    back: "Назад",
    confirm: "Подтвердить выбор",
    saving: "Сохранение…",
    saved: "Ваш выбор сохранён.",
    savedChange: "Вы сменили преподавателя.",
    selectionChanged: "Ваш выбор изменился. Проверьте текущего преподавателя перед продолжением.",
    loading: "Загружаем список преподавателей по вокалу…",
    retry: "Попробовать снова",
    denied: "Эта страница доступна учащимся, записанным на курс хорового дирижирования.",
    full: "Места у этого преподавателя уже заняты. Можно выбрать другого преподавателя.",
    unavailable: "Этот преподаватель больше недоступен. Можно выбрать другого преподавателя.",
    retryLoad: "Не удалось загрузить список преподавателей. Попробуйте снова.",
    savedRetryLoad: "Ваш выбор сохранён. Попробуйте снова, чтобы обновить список преподавателей.",
    retrySave: "Не удалось подтвердить выбор. Попробуйте снова.",
  },
};

const byId = (id) => document.getElementById(id);
const nodes = {
  breadcrumb: document.querySelector(".repertoire-breadcrumb"),
  status: byId("vocalTeacherStatus"),
  retry: byId("vocalTeacherRetry"),
  selection: byId("vocalTeacherSelection"),
  selectionName: byId("vocalTeacherSelectionName"),
  selectionTitle: byId("vocalTeacherSelectionTitle"),
  change: byId("vocalTeacherChange"),
  changeHint: byId("vocalTeacherChangeHint"),
  catalog: byId("vocalTeacherCatalog"),
  catalogTitle: byId("vocalTeacherCatalogTitle"),
  table: byId("vocalTeacherTable"),
  empty: byId("vocalTeacherEmpty"),
  list: byId("vocalTeacherList"),
  dialog: byId("vocalTeacherDialog"),
  dialogTitle: byId("vocalTeacherDialogTitle"),
  dialogText: byId("vocalTeacherDialogText"),
  dialogStatus: byId("vocalTeacherDialogStatus"),
  dialogForm: byId("vocalTeacherDialogForm"),
  close: byId("vocalTeacherClose"),
  confirm: byId("vocalTeacherConfirm"),
};

let uid;
let data = null;
let catalogReady = false;
let pageStatus = "loading";
let changing = false;
let pendingChoice = null;
let dialogError = "";
let saving = false;

const messages = () => copy[window.i18n?.getLanguage()] || copy.ro;
const places = (teacher) => Math.max(teacher.capacity - teacher.reservedCount, 0);
const errorCode = (error) => error.code?.split("/").pop();

function renderStatus() {
  nodes.status.hidden = !pageStatus;
  nodes.status.textContent = messages()[pageStatus] || "";
  nodes.status.classList.toggle("is-error", Boolean(pageStatus && !["loading", "saved", "savedChange"].includes(pageStatus)));
  nodes.retry.hidden = !["retryLoad", "savedRetryLoad"].includes(pageStatus);
}

function setStatus(status) {
  pageStatus = status;
  renderStatus();
}

function openDialog(teacher) {
  pendingChoice = {
    teacherId: teacher.id,
    teacherName: teacher.name,
    expectedTeacherId: data.selection?.teacherId ?? null,
  };
  dialogError = "";
  renderDialog();
  nodes.dialog.showModal();
}

function teacherRow(teacher) {
  const text = messages();
  const available = places(teacher);
  const row = document.createElement("tr");
  row.setAttribute("role", "row");

  const heading = document.createElement("strong");
  heading.className = "vocal-teachers-name";
  heading.textContent = teacher.name;

  const availability = document.createElement("span");
  availability.className = "repertoire-badge";
  availability.classList.toggle("is-inactive", !available);
  availability.textContent = available ? text.available(available) : text.noPlaces;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "repertoire-primary";
  button.textContent = text.choose;
  button.disabled = !available;
  button.setAttribute("aria-label", text.forTeacher(text.choose, teacher.name));
  button.addEventListener("click", () => openDialog(teacher));

  for (const content of [heading, availability, button]) {
    const cell = row.insertCell();
    cell.setAttribute("role", "cell");
    cell.append(content);
  }
  return row;
}

function renderCatalog() {
  const text = messages();
  const selection = data?.selection;
  const showCatalog = catalogReady && (!selection || changing);
  const teachers = showCatalog
    ? data.teachers.filter((teacher) => teacher.active && teacher.id !== selection?.teacherId)
    : [];
  nodes.selection.hidden = !data;
  nodes.selection.classList.toggle("has-selection", Boolean(selection));
  nodes.selectionName.textContent = selection?.teacherName || text.noSelection;
  nodes.change.hidden = !selection;
  nodes.change.disabled = !catalogReady && !changing;
  nodes.change.textContent = changing ? text.backToTeacher : text.change;
  nodes.change.className = changing ? "repertoire-secondary" : "repertoire-primary";
  nodes.change.setAttribute("aria-expanded", String(changing && showCatalog));
  nodes.changeHint.hidden = !changing;
  nodes.catalogTitle.textContent = changing ? text.chooseAnother : text.catalog;
  nodes.catalog.hidden = !showCatalog;
  nodes.table.hidden = teachers.length === 0;
  nodes.empty.hidden = teachers.length > 0;
  nodes.empty.textContent = selection ? text.noAlternatives : text.empty;
  nodes.list.replaceChildren(...teachers.map(teacherRow));
}

function renderDialog() {
  if (!pendingChoice) return;
  const text = messages();
  const isChange = pendingChoice.expectedTeacherId !== null;
  nodes.dialogTitle.textContent = isChange ? text.changeTitle : text.confirmTitle;
  const description = isChange ? text.changeText : text.chooseText;
  nodes.dialogText.textContent = description(pendingChoice.teacherName);
  nodes.dialogStatus.hidden = !dialogError;
  nodes.dialogStatus.textContent = text[dialogError] || "";
  nodes.confirm.disabled = saving;
  nodes.close.disabled = saving;
  const confirmation = isChange ? text.changeTitle : text.confirm;
  nodes.confirm.textContent = saving ? text.saving : confirmation;
}

function applyCopy() {
  const text = messages();
  document.title = text.title;
  nodes.breadcrumb.setAttribute("aria-label", text.navigation);
  document.querySelectorAll("[data-vocal-copy]").forEach((node) => {
    node.textContent = text[node.dataset.vocalCopy];
  });
  renderStatus();
  renderCatalog();
  renderDialog();
}

function signIn() {
  window.location.replace("login.html?redirect=profesori-vocal-dirijor.html");
}

function denyAccess() {
  data = null;
  catalogReady = false;
  changing = false;
  renderCatalog();
  setStatus("denied");
}

async function loadCatalog({ notice = "", focus = false } = {}) {
  const requestedBy = uid;
  catalogReady = false;
  renderCatalog();
  setStatus("loading");
  try {
    const result = await getConductingVocalTeachers();
    if (requestedBy !== uid) return;
    data = result;
    changing = changing && Boolean(result.selection);
    catalogReady = true;
    renderCatalog();
    setStatus(notice);
  } catch (error) {
    if (requestedBy !== uid) return;
    const code = errorCode(error);
    if (["unauthenticated", "permission-denied"].includes(code)) denyAccess();
    else setStatus(["saved", "savedChange"].includes(notice) ? "savedRetryLoad" : "retryLoad");
  }
  if (notice || focus) focusCatalogResult();
}

function focusCatalogResult() {
  if (!nodes.status.hidden) nodes.status.focus();
  else if (!nodes.catalog.hidden) nodes.catalogTitle.focus();
  else if (!nodes.change.hidden) nodes.change.focus();
}

async function toggleChange() {
  if (!data?.selection || saving) return;
  if (changing) {
    changing = false;
    if (catalogReady) setStatus("");
    renderCatalog();
    (catalogReady ? nodes.change : nodes.selectionTitle).focus();
    return;
  }
  if (!catalogReady) return;

  changing = true;
  await loadCatalog();
  if (changing || !data?.selection) focusCatalogResult();
}

async function confirmTeacher(event) {
  event.preventDefault();
  if (!pendingChoice || saving) return;
  const { teacherId, expectedTeacherId } = pendingChoice;
  const requestedBy = uid;
  saving = true;
  dialogError = "";
  renderDialog();

  try {
    const { selection } = await selectConductingVocalTeacher({ teacherId, expectedTeacherId });
    if (requestedBy !== uid) return;
    data = { ...data, selection };
    changing = false;
    nodes.dialog.close();
    await loadCatalog({ notice: expectedTeacherId === null ? "saved" : "savedChange" });
  } catch (error) {
    if (requestedBy !== uid) return;
    const code = errorCode(error);
    if (["unauthenticated", "permission-denied"].includes(code)) {
      nodes.dialog.close();
      denyAccess();
      nodes.status.focus();
    } else if (code === "failed-precondition" && error.details?.reason === "selection-changed") {
      changing = false;
      nodes.dialog.close();
      await loadCatalog({ notice: "selectionChanged" });
    } else if (["resource-exhausted", "not-found", "failed-precondition"].includes(code)) {
      nodes.dialog.close();
      await loadCatalog({ notice: code === "resource-exhausted" ? "full" : "unavailable" });
    } else dialogError = "retrySave";
  } finally {
    if (requestedBy === uid) {
      saving = false;
      renderDialog();
      if (nodes.dialog.open) nodes.confirm.focus();
    }
  }
}

nodes.dialogForm.addEventListener("submit", confirmTeacher);
nodes.close.addEventListener("click", () => nodes.dialog.close());
nodes.dialog.addEventListener("cancel", (event) => {
  if (saving) event.preventDefault();
});
nodes.dialog.addEventListener("close", () => {
  if (!nodes.dialog.open) pendingChoice = null;
});
nodes.change.addEventListener("click", toggleChange);
nodes.retry.addEventListener("click", () => loadCatalog({ focus: true }));
window.addEventListener("mho:language-change", applyCopy);
applyCopy();

try {
  const { auth, onAuthStateChanged } = await window.FirebaseSharedReady;
  onAuthStateChanged(auth, (user) => {
    if (user?.uid === uid && uid) return;
    uid = user?.uid;
    data = null;
    changing = false;
    saving = false;
    if (nodes.dialog.open) nodes.dialog.close();
    if (user) loadCatalog();
    else signIn();
  });
} catch {
  setStatus("retryLoad");
}
