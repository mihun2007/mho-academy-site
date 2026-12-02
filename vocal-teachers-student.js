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
    forTeacher: (action, teacher) => `${action} (${teacher})`,
    confirmTitle: "Confirmă alegerea",
    changeTitle: "Confirmă schimbarea",
    chooseText: (name) => `Îți rezervi un loc la „${name}”.`,
    changeText: (name) => `Îți rezervi un loc la „${name}”. Locul la profesorul ales anterior se eliberează după confirmare.`,
    back: "Înapoi",
    confirm: "Confirmă alegerea",
    saving: "Se salvează…",
    saved: "Alegerea ta a fost salvată.",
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
    forTeacher: (action, teacher) => `${action} «${teacher}»`,
    confirmTitle: "Подтвердите выбор",
    changeTitle: "Подтвердите смену преподавателя",
    chooseText: (name) => `Вы резервируете место у преподавателя «${name}».`,
    changeText: (name) => `Вы резервируете место у преподавателя «${name}». После подтверждения место у прежнего преподавателя освободится.`,
    back: "Назад",
    confirm: "Подтвердить выбор",
    saving: "Сохранение…",
    saved: "Ваш выбор сохранён.",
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
  catalog: byId("vocalTeacherCatalog"),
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
let targetTeacher = null;
let dialogError = "";
let saving = false;

const messages = () => copy[window.i18n?.getLanguage()] || copy.ro;
const places = (teacher) => Math.max(teacher.capacity - teacher.reservedCount, 0);
const errorCode = (error) => error.code?.split("/").pop();

function renderStatus() {
  nodes.status.hidden = !pageStatus;
  nodes.status.textContent = messages()[pageStatus] || "";
  nodes.status.classList.toggle("is-error", Boolean(pageStatus && pageStatus !== "loading" && pageStatus !== "saved"));
  nodes.retry.hidden = !["retryLoad", "savedRetryLoad"].includes(pageStatus);
}

function setStatus(status) {
  pageStatus = status;
  renderStatus();
}

function openDialog(teacher) {
  targetTeacher = teacher;
  dialogError = "";
  renderDialog();
  nodes.dialog.showModal();
}

function teacherRow(teacher, changing) {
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
  const action = changing ? text.change : text.choose;
  button.type = "button";
  button.className = changing ? "repertoire-secondary" : "repertoire-primary";
  button.textContent = action;
  button.disabled = !available;
  button.setAttribute("aria-label", text.forTeacher(action, teacher.name));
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
  const teachers = catalogReady
    ? data.teachers.filter((teacher) => teacher.active && teacher.id !== selection?.teacherId)
    : [];
  nodes.selection.hidden = !data;
  nodes.selection.classList.toggle("has-selection", Boolean(selection));
  nodes.selectionName.textContent = selection?.teacherName || text.noSelection;
  nodes.catalog.hidden = !catalogReady;
  nodes.table.hidden = teachers.length === 0;
  nodes.empty.hidden = teachers.length > 0;
  nodes.empty.textContent = selection ? text.noAlternatives : text.empty;
  nodes.list.replaceChildren(...teachers.map((teacher) => teacherRow(teacher, Boolean(selection))));
}

function renderDialog() {
  if (!targetTeacher) return;
  const text = messages();
  nodes.dialogTitle.textContent = data.selection ? text.changeTitle : text.confirmTitle;
  const description = data.selection ? text.changeText : text.chooseText;
  nodes.dialogText.textContent = description(targetTeacher.name);
  nodes.dialogStatus.hidden = !dialogError;
  nodes.dialogStatus.textContent = text[dialogError] || "";
  nodes.confirm.disabled = saving;
  nodes.close.disabled = saving;
  nodes.confirm.textContent = saving ? text.saving : text.confirm;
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
  renderCatalog();
  setStatus("denied");
}

async function loadCatalog(notice = "") {
  const requestedBy = uid;
  catalogReady = false;
  renderCatalog();
  setStatus("loading");
  try {
    const result = await getConductingVocalTeachers();
    if (requestedBy !== uid) return;
    data = result;
    catalogReady = true;
    renderCatalog();
    setStatus(notice);
  } catch (error) {
    if (requestedBy !== uid) return;
    const code = errorCode(error);
    if (["unauthenticated", "permission-denied"].includes(code)) denyAccess();
    else setStatus(notice === "saved" ? "savedRetryLoad" : "retryLoad");
  }
  if (notice && !nodes.status.hidden) nodes.status.focus();
}

async function confirmTeacher(event) {
  event.preventDefault();
  if (!targetTeacher || saving) return;
  const requestedBy = uid;
  saving = true;
  dialogError = "";
  renderDialog();

  try {
    const { selection } = await selectConductingVocalTeacher({ teacherId: targetTeacher.id });
    if (requestedBy !== uid) return;
    data = { ...data, selection };
    nodes.dialog.close();
    await loadCatalog("saved");
  } catch (error) {
    if (requestedBy !== uid) return;
    const code = errorCode(error);
    if (["unauthenticated", "permission-denied"].includes(code)) {
      nodes.dialog.close();
      denyAccess();
      nodes.status.focus();
    } else if (["resource-exhausted", "not-found", "failed-precondition"].includes(code)) {
      nodes.dialog.close();
      await loadCatalog(code === "resource-exhausted" ? "full" : "unavailable");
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
  targetTeacher = null;
});
nodes.retry.addEventListener("click", () => loadCatalog());
window.addEventListener("mho:language-change", applyCopy);
applyCopy();

try {
  const { auth, onAuthStateChanged } = await window.FirebaseSharedReady;
  onAuthStateChanged(auth, (user) => {
    if (user?.uid === uid && uid) return;
    uid = user?.uid;
    data = null;
    saving = false;
    if (nodes.dialog.open) nodes.dialog.close();
    if (user) loadCatalog();
    else signIn();
  });
} catch {
  setStatus("retryLoad");
}
