import {
  getFunctions,
  httpsCallable,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js";
import { dirijorCourseSession } from "./exam-assignment-context.js?v=20261116-dirijor-materials";

const $ = (id) => document.getElementById(id),
  esc = (value) => window.SafeDOM.escapeHTML(String(value ?? ""));
let shared,
  functions,
  state = null,
  pendingSong = null;
const call = (name, data = {}) => httpsCallable(functions, name)(data);
function openMaterials(level) {
  const params = new URLSearchParams({ course: "Dirijor", instrument: "__repertoire__" });
  const session = dirijorCourseSession(level);
  if (session) params.set("session", session);
  location.replace(`materiale.html?${params}`);
}
function safeUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
function status(message, error = false) {
  const node = $("studentRepertoireStatus");
  node.textContent = message;
  node.classList.toggle("is-error", error);
  node.hidden = !message;
}
function render() {
  const edition = state?.edition,
    reservation = state?.reservation,
    songs = state?.songs || [];
  if (!edition) {
    status("Nu există încă o ediție activă pentru repertoriu.");
    $("studentSongList").innerHTML =
      '<div class="student-song-empty">Repertoriul va apărea după activarea ediției de către administrator.</div>';
    return;
  }
  status(
    edition.selectionOpen
      ? "Selecția cântărilor este deschisă."
      : "Selecția cântărilor este momentan închisă.",
  );
  $("availableContext").textContent =
    `${edition.label} · Curs ${String(state.level).replace("-", "–")}`;
  $("mySong").hidden = !reservation;
  $("noSong").hidden = Boolean(reservation);
  if (reservation) {
    $("mySongTitle").textContent = reservation.title;
    $("mySongComposer").textContent = reservation.composer || "";
    $("mySongEdition").textContent = edition.label;
    const score = safeUrl(reservation.scoreUrl);
    $("mySongScore").hidden = !score;
    if (score) $("mySongScore").href = score;
    $("changeSong").disabled = false;
  }
  const needle = String($("songSearch")?.value || "").trim().toLocaleLowerCase("ro-RO"),
    eligible = songs.filter((song) =>
      song.id !== reservation?.songId &&
      (!needle || `${song.title} ${song.composer || ""}`.toLocaleLowerCase("ro-RO").includes(needle)),
    );
  if (!eligible.length) {
    $("studentSongList").innerHTML =
      '<div class="student-song-empty">Nu există alte cântări eligibile pentru nivelul tău.</div>';
    return;
  }
  $("studentSongList").innerHTML = eligible
    .map((song) => {
      const full = song.availablePlaces <= 0,
        score = safeUrl(song.scoreUrl),
        label = reservation ? "Anulează alegerea întâi" : "Alege cântarea";
      return `<article class="student-song"><div><h3>${esc(song.title)}</h3><p>${song.composer ? `${esc(song.composer)} · ` : ""}${song.songNumber ? `Nr. ${esc(song.songNumber)} · ` : ""}Curs ${esc(String(state.level).replace("-", "–"))}</p>${score ? `<a href="${esc(score)}" target="_blank" rel="noopener">Deschide partitura ↗</a>` : ""}</div><span class="student-song-places">${full ? "Locuri ocupate" : `${song.availablePlaces} ${song.availablePlaces === 1 ? "loc disponibil" : "locuri disponibile"}`}</span><button type="button" data-song-id="${esc(song.id)}" ${full || !edition.selectionOpen || reservation || song.canReserve === false ? "disabled" : ""}>${label}</button></article>`;
    })
    .join("");
}
function openConfirm(songId) {
  if (state?.reservation) return;
  const song = state.songs.find((item) => item.id === songId);
  if (!song) return;
  pendingSong = song;
  $("confirmSongTitle").textContent = "Confirmă cântarea";
  $("confirmSongText").textContent = `Rezervi cântarea „${song.title}” pentru ediția ${state.edition.label}?`;
  $("confirmSongStatus").hidden = true;
  $("confirmSongModal").hidden = false;
  requestAnimationFrame(() => $("confirmSongButton").focus());
}
function closeConfirm() {
  if ($("confirmSongButton").disabled) return;
  $("confirmSongModal").hidden = true;
  pendingSong = null;
}
async function confirmSong() {
  if (!pendingSong) return;
  const button = $("confirmSongButton");
  button.disabled = true;
  button.textContent = "Se rezervă…";
  try {
    await call("reserveConductingSong", { songId: pendingSong.id });
    $("confirmSongModal").hidden = true;
    pendingSong = null;
    await load();
  } catch (error) {
    const node = $("confirmSongStatus");
    node.textContent = error.code?.includes("resource-exhausted")
      ? "Cântarea s-a ocupat între timp. Rezervarea ta actuală a fost păstrată."
      : error.message ||
        "Rezervarea nu a putut fi schimbată. Cântarea actuală a fost păstrată.";
    node.classList.add("is-error");
    node.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = "Confirmă alegerea";
  }
}
async function load() {
  status("Se încarcă repertoriul…");
  try {
    const result = await call("getMyConductingRepertoire");
    if (!result.data.enrolled && !result.data.staff) {
      openMaterials(result.data.assignedLevel);
      return;
    }
    state = result.data;
    render();
  } catch (error) {
    const code = error.code?.split("/").pop();
    if (["unauthenticated", "permission-denied", "invalid-argument", "failed-precondition"].includes(code)) {
      openMaterials();
      return;
    }
    status(error.message || "Repertoriul nu a putut fi încărcat.", true);
    $("studentSongList").innerHTML =
      '<div class="student-song-empty">Reîncarcă pagina pentru a încerca din nou.</div>';
  }
}
async function init() {
  const session = dirijorCourseSession(new URLSearchParams(location.search).get("session"));
  if (session) {
    openMaterials(session);
    return;
  }
  shared = await window.FirebaseSharedReady;
  functions = getFunctions(shared.app);
  shared.onAuthStateChanged(shared.auth, (user) => {
    if (!user) {
      openMaterials();
      return;
    }
    load();
  });
  $("studentSongList").onclick = (event) => {
    const button = event.target.closest("[data-song-id]");
    if (button && !button.disabled) openConfirm(button.dataset.songId);
  };
  $("songSearch").oninput = render;
  $("changeSong").onclick = async () => {
    if (!state?.reservation || !window.confirm("Anulezi alegerea acestei cântări? Locul va redeveni disponibil pentru alt cursant.")) return;
    const button = $("changeSong");
    button.disabled = true;
    try {
      await call("cancelMyConductingSong");
      await load();
    } catch (error) {
      status(error.message || "Alegerea nu a putut fi anulată.", true);
      button.disabled = false;
    }
  };
  document
    .querySelectorAll("[data-close-confirm]")
    .forEach((node) => (node.onclick = closeConfirm));
  $("confirmSongButton").onclick = confirmSong;
}
init().catch((error) =>
  status(error.message || "Pagina nu a putut fi inițializată.", true),
);
