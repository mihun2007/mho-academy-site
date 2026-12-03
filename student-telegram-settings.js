const copy = {
  ro: {
    title: "Notificări Telegram",
    navigation: "Navigare",
    intro: "Primește mementouri pentru cursuri în conversația ta privată cu botul MHO.",
    account: "Contul Telegram",
    connected: "Conectat",
    disconnected: "Neconectat",
    unavailable: "Indisponibil",
    connect: "Conectează Telegram",
    open: "Deschide Telegram",
    check: "Verifică starea",
    newLink: "Generează un link nou",
    disconnect: "Deconectează Telegram",
    retry: "Încearcă din nou",
    loading: "Se verifică starea conexiunii…",
    linking: "Se pregătește linkul…",
    disconnecting: "Se deconectează Telegram…",
    linkReady: "Deschide Telegram și apasă Start. Revino aici pentru a verifica starea conexiunii.",
    waiting: "Conectarea este în așteptare. Apasă Start în Telegram, apoi verifică starea.",
    connectedNotice: "Telegram este conectat. Vei primi mementouri în conversația cu botul MHO.",
    disconnectedNotice: "Telegram a fost deconectat.",
    unavailableNotice: "Conectarea la Telegram este momentan indisponibilă.",
    loadError: "Starea conexiunii nu a putut fi verificată.",
    linkError: "Linkul de conectare nu a putut fi creat. Încearcă din nou.",
    disconnectError: "Telegram nu a putut fi deconectat. Încearcă din nou.",
  },
  ru: {
    title: "Уведомления в Telegram",
    navigation: "Навигация",
    intro: "Получайте напоминания о курсах в личном чате с ботом MHO.",
    account: "Аккаунт Telegram",
    connected: "Подключён",
    disconnected: "Не подключён",
    unavailable: "Недоступно",
    connect: "Подключить Telegram",
    open: "Открыть Telegram",
    check: "Проверить статус",
    newLink: "Получить новую ссылку",
    disconnect: "Отключить Telegram",
    retry: "Попробовать снова",
    loading: "Проверяем статус подключения…",
    linking: "Готовим ссылку…",
    disconnecting: "Отключаем Telegram…",
    linkReady: "Откройте Telegram и нажмите «Запустить». Затем вернитесь сюда, чтобы проверить подключение.",
    waiting: "Подключение ожидает подтверждения. Нажмите «Запустить» в Telegram и проверьте статус.",
    connectedNotice: "Telegram подключён. Напоминания будут приходить в чат с ботом MHO.",
    disconnectedNotice: "Telegram отключён.",
    unavailableNotice: "Подключение Telegram пока недоступно.",
    loadError: "Не удалось проверить статус подключения.",
    linkError: "Не удалось создать ссылку для подключения. Попробуйте снова.",
    disconnectError: "Не удалось отключить Telegram. Попробуйте снова.",
  },
};

const byId = (name) => document.getElementById("telegram" + name);
const nodes = {
  breadcrumb: byId("Breadcrumb"),
  accountTitle: byId("AccountTitle"),
  connection: byId("Connection"),
  feedback: byId("Feedback"),
  connect: byId("Connect"),
  pairing: byId("Pairing"),
  open: byId("Open"),
  check: byId("Check"),
  newLink: byId("NewLink"),
  disconnect: byId("Disconnect"),
  retry: byId("Retry"),
};
const localizedNodes = document.querySelectorAll("[data-telegram-copy]");
const language = () => window.i18n?.getLanguage() === "ru" ? "ru" : "ro";
const errors = { loading: "loadError", linking: "linkError", disconnecting: "disconnectError" };

let callables;
let session;
let settings;
let link = "";
let awaitingPairing = false;
let operation = "loading";
let notice = "";
let initializationFailed = false;

function signIn() {
  window.location.replace("login.html?redirect=notificari-telegram.html");
}

function render() {
  const labels = copy[language()];
  document.title = labels.title + " — MHO Music Academy";
  nodes.breadcrumb.setAttribute("aria-label", labels.navigation);
  for (const node of localizedNodes) node.textContent = labels[node.dataset.telegramCopy];

  const connected = settings?.connected === true;
  const available = settings?.available === true;
  nodes.connection.hidden = !settings;
  nodes.connection.textContent = labels[connected ? "connected" : available ? "disconnected" : "unavailable"];
  nodes.connection.classList.toggle("is-connected", connected);

  const linkMessage = awaitingPairing ? "waiting" : "linkReady";
  const idleMessage = link ? linkMessage : settings && !available ? "unavailableNotice" : "";
  const message = operation || notice || idleMessage;
  const feedback = labels[message] || "";
  if (nodes.feedback.textContent !== feedback) nodes.feedback.textContent = feedback;
  nodes.feedback.classList.toggle("is-error", message.endsWith("Error"));

  nodes.connect.hidden = !available || connected || Boolean(link);
  nodes.pairing.hidden = !link;
  nodes.disconnect.hidden = !connected;
  nodes.retry.hidden = !initializationFailed && (notice !== "loadError" || Boolean(link));
  if (link && !operation) nodes.open.href = link;
  else nodes.open.removeAttribute("href");
  if (operation) nodes.open.setAttribute("aria-disabled", "true");
  else nodes.open.removeAttribute("aria-disabled");

  for (const button of [nodes.connect, nodes.check, nodes.newLink, nodes.disconnect, nodes.retry]) {
    button.disabled = Boolean(operation);
  }
}

function clearInvite() {
  link = "";
  awaitingPairing = false;
}

function telegramLink(value) {
  const url = new URL(value);
  const token = url.searchParams.get("start") || "";
  if (url.origin !== "https://t.me" || url.username || url.password || url.hash ||
      !/^\/[a-z\d_]{5,32}$/i.test(url.pathname) ||
      !/^[a-z\d_-]{1,64}$/i.test(token) || [...url.searchParams.keys()].length !== 1) {
    throw new Error("Invalid Telegram link");
  }
  return url.href;
}

async function request(action, fetch, apply) {
  if (operation || !session) return false;
  const activeSession = session;
  const focusedNode = document.activeElement;
  operation = action;
  notice = "";
  render();
  try {
    const { data } = await fetch();
    if (session !== activeSession) return false;
    apply(data);
    return true;
  } catch (error) {
    if (session === activeSession) {
      if (error?.code === "functions/unauthenticated") signIn();
      else notice = errors[action];
    }
    return false;
  } finally {
    if (session === activeSession) {
      operation = "";
      render();
      if (notice.endsWith("Error") && focusedNode instanceof HTMLElement && !focusedNode.closest("[hidden]")) {
        focusedNode.focus();
      }
    }
  }
}

async function checkSettings({ focus = false } = {}) {
  const hadPairingFocus = nodes.pairing.contains(document.activeElement);
  const done = await request("loading", callables.get, (data) => {
    if (typeof data?.available !== "boolean" || typeof data?.connected !== "boolean") {
      throw new Error("Invalid Telegram settings");
    }
    settings = data;
    if (data.connected && link) notice = "connectedNotice";
    if (data.connected || !data.available) clearInvite();
  });
  if (done && !link && (focus || hadPairingFocus)) nodes.accountTitle.focus();
}

async function createLink() {
  const done = await request("linking", () => callables.create({ language: language() }), (data) => {
    link = telegramLink(data?.url);
    awaitingPairing = false;
  });
  if (done) nodes.open.focus();
}

async function disconnect() {
  const done = await request("disconnecting", callables.disconnect, (data) => {
    if (data?.connected !== false) throw new Error("Invalid Telegram connection status");
    settings = { ...settings, connected: false };
    clearInvite();
    notice = "disconnectedNotice";
  });
  if (done) (nodes.connect.hidden ? nodes.accountTitle : nodes.connect).focus();
}

function checkAfterReturn() {
  if (awaitingPairing && document.visibilityState === "visible") void checkSettings();
}

nodes.connect.addEventListener("click", createLink);
nodes.newLink.addEventListener("click", createLink);
nodes.disconnect.addEventListener("click", disconnect);
nodes.open.addEventListener("click", () => {
  if (!nodes.open.hasAttribute("href")) return;
  awaitingPairing = true;
  notice = "";
  render();
});
nodes.check.addEventListener("click", () => checkSettings({ focus: true }));
nodes.retry.addEventListener("click", () => {
  if (initializationFailed) window.location.reload();
  else void checkSettings({ focus: true });
});
window.addEventListener("focus", checkAfterReturn);
document.addEventListener("visibilitychange", checkAfterReturn);
window.addEventListener("mho:language-change", render);
render();

try {
  const [{ app, auth, onAuthStateChanged }, { getFunctions, httpsCallable }] = await Promise.all([
    window.FirebaseSharedReady,
    import("https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js"),
  ]);
  const functions = getFunctions(app);
  callables = {
    get: httpsCallable(functions, "getStudentTelegramSettings"),
    create: httpsCallable(functions, "createStudentTelegramLink"),
    disconnect: httpsCallable(functions, "disconnectStudentTelegram"),
  };
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      session = null;
      clearInvite();
      signIn();
      return;
    }
    if (session?.uid === user.uid) return;
    session = { uid: user.uid };
    settings = undefined;
    clearInvite();
    operation = "";
    void checkSettings();
  });
} catch {
  initializationFailed = true;
  operation = "";
  notice = "loadError";
  render();
}
