import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, query, onSnapshot, orderBy, doc, deleteDoc, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js';

const app = getApps().length ? getApp() : initializeApp(window.MHO_EXAM_FIREBASE_CONFIG);
const db = getFirestore(app);
const storage = getStorage(app);
const esc = value => window.SafeDOM.escapeHTML(value);
const safe = value => window.SafeDOM.safeURL(value);
const $ = selector => document.querySelector(selector);
const catalog = window.MHO_EXAM_CATALOG || [];
const fixedGalleryCourse = document.body.dataset.galleryCourse || '';
const normalizeCourse = value => fixedGalleryCourse && String(value || '').toUpperCase().includes(fixedGalleryCourse) ? fixedGalleryCourse : String(value || '').trim();
const batchSize = 40;
let photos = [];
let albums = [];
let currentAlbum = null;
let visibleCount = batchSize;
let selectedFiles = [];
let selectedPhotoIds = new Set();
let selectionMode = false;
let uploading = false;
let deletionTargets = [];
let lightboxIndex = 0;
let activeModal = null;
let previousFocus = null;
let activeUploadAlbumKey = '';
let touchStart = 0;

const isRu = () => (window.i18n?.getLanguage?.() || 'ro').startsWith('ru');
const tx = (ro, ru) => isRu() ? ru : ro;
const copy = (key, fallback) => window.MHOAdminGalleryCopy?.get(key, fallback) || fallback;
const translated = (key, fallback) => { const value = window.i18n?.t?.(key); return value && value !== key ? value : fallback; };
const courseLabel = item => translated(`materials-course-${String(item?.course || item || '').toLowerCase()}`, item?.courseLabel || item?.course || item || '');
const timestamp = value => value?.toMillis?.() || value?.toDate?.()?.getTime?.() || new Date(value || 0).getTime() || 0;
const imageUrl = item => safe(item.thumbnailURL || item.thumbnailUrl || item.previewURL || item.imageURL || item.url || item.imageUrl);
const originalUrl = item => safe(item.imageURL || item.url || item.imageUrl);
const yearOf = item => String(item.year || [item.albumTitle, item.albumName, item.eventName, item.title].map(v => String(v || '').match(/(?:19|20)\d{2}/)?.[0]).find(Boolean) || (timestamp(item.uploadedAt || item.createdAt) ? new Date(timestamp(item.uploadedAt || item.createdAt)).getFullYear() : ''));
const albumName = album => album.title || `${album.course} · ${album.year || tx('Fără an', 'Без года')}`;
const photoWord = count => isRu() ? `${count} ${count === 1 ? 'фотография' : 'фотографий'}` : `${count} ${count === 1 ? 'fotografie' : 'fotografii'}`;

function buildAlbums() {
  const map = new Map();
  photos.forEach(item => {
    const url = originalUrl(item);
    if (!url) return;
    const course = normalizeCourse(item.course || 'General') || 'General';
    const year = yearOf(item);
    const storedKey = String(item.albumKey || '').trim() || `${course}_${year || 'general'}`;
    const identity = `${course}::${storedKey}`;
    if (!map.has(identity)) {
      const title = [item.albumTitle, item.albumName, item.eventName, item.title].map(v => String(v || '').trim()).find(Boolean) || '';
      map.set(identity, { identity, storedKey, course, year, title, photos: [], aliases: new Set([storedKey, `${course}__${year || 'general'}`, `${course}_${year || 'general'}`]) });
    }
    map.get(identity).photos.push(item);
  });
  albums = [...map.values()].map(album => ({ ...album, photos: album.photos.sort((a, b) => timestamp(b.createdAt || b.uploadedAt) - timestamp(a.createdAt || a.uploadedAt)) })).sort((a, b) => Number(b.year || 0) - Number(a.year || 0) || albumName(a).localeCompare(albumName(b)));
}

function courseOptions() {
  if (fixedGalleryCourse) return [[fixedGalleryCourse, fixedGalleryCourse === 'DIRIJOR' ? tx('Dirijori de cor', 'Хоровое дирижирование') : fixedGalleryCourse]];
  const values = new Map(catalog.map(item => [item.course, courseLabel(item)]));
  photos.forEach(item => { if (item.course) values.set(item.course, item.course); });
  if (!values.has('ORNI')) values.set('ORNI', 'ORNI');
  return [...values.entries()];
}

function fillFilters(preserve = true) {
  const courseFilter = $('#galleryCourseFilter');
  const defaultCourse = fixedGalleryCourse || 'ORNI';
  const previousCourse = preserve ? courseFilter.value : defaultCourse;
  courseFilter.innerHTML = courseOptions().map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
  courseFilter.value = courseOptions().some(([value]) => value === previousCourse) ? previousCourse : defaultCourse;
  const years = [...new Set(albums.filter(a => a.course === courseFilter.value).map(a => a.year).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const oldYear = $('#galleryYearFilter').value;
  $('#galleryYearFilter').innerHTML = `<option value="all">${tx('Toți anii', 'Все годы')}</option>${years.map(year => `<option value="${esc(year)}">${esc(year)}</option>`).join('')}`;
  if (years.includes(oldYear)) $('#galleryYearFilter').value = oldYear;
  const upload = $('#galleryCourse');
  const oldUpload = upload.value || defaultCourse;
  upload.innerHTML = courseOptions().map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
  upload.value = courseOptions().some(([value]) => value === oldUpload) ? oldUpload : defaultCourse;
}

function setStatus(element, message, error = false) {
  element.textContent = message;
  element.classList.toggle('is-error', error);
  element.hidden = !message;
}

function renderAlbums() {
  const course = $('#galleryCourseFilter').value;
  const year = $('#galleryYearFilter').value;
  const filtered = albums.filter(album => album.course === course && (year === 'all' || album.year === year));
  const mount = $('#galleryAlbumsGrid');
  if (!filtered.length) {
    mount.innerHTML = `<div class="gallery-state">${tx('Nu există albume pentru această selecție.', 'Для этого выбора альбомов нет.')}</div>`;
    return;
  }
  mount.innerHTML = filtered.map(album => {
    const cover = imageUrl(album.photos[0]);
    return `<button type="button" class="gallery-album-card" data-album="${esc(album.identity)}"><span class="gallery-album-cover">${cover ? `<img src="${cover}" alt="" loading="lazy" decoding="async">` : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 9h.01"/></svg>'}</span><span class="gallery-album-copy"><h3>${esc(albumName(album))}</h3><p>${esc(album.year ? `${album.course} · ${album.year}` : album.course)}</p><p>${esc(photoWord(album.photos.length))} · ${tx('Deschide albumul', 'Открыть альбом')} →</p></span></button>`;
  }).join('');
}

function showAlbums(push = false) {
  currentAlbum = null;
  selectionMode = false;
  selectedPhotoIds.clear();
  $('#albumsView').hidden = false;
  $('#albumView').hidden = true;
  $('#albumCrumbSeparator').hidden = true;
  $('#albumCrumb').hidden = true;
  $('#galleryPageTitle').textContent = copy('title', 'Galerie foto');
  $('#galleryPageSubtitle').textContent = fixedGalleryCourse === 'DIRIJOR'
    ? copy('subtitleDirijor', 'Organizează albumele și fotografiile cursurilor Dirijori de cor.')
    : copy('subtitle', 'Organizează albumele și fotografiile cursurilor ORNI.');
  if (push) { const url = new URL(location.href); url.searchParams.delete('album'); history.pushState({}, '', url); }
  renderAlbums();
}

function renderPhotos() {
  if (!currentAlbum) return;
  const shown = currentAlbum.photos.slice(0, visibleCount);
  $('#galleryPhotosGrid').innerHTML = shown.map((photo, index) => {
    const preview = imageUrl(photo);
    const checked = selectedPhotoIds.has(photo.id) ? 'checked' : '';
    return `<article class="gallery-photo-card">${preview ? `<img src="${preview}" alt="${esc(photo.fileName || tx('Fotografie', 'Фотография'))}" loading="lazy" decoding="async">` : ''}${selectionMode ? `<input class="gallery-photo-select" type="checkbox" data-select-photo="${esc(photo.id)}" aria-label="${tx('Selectează fotografia', 'Выбрать фотографию')}" ${checked}>` : ''}<div class="gallery-photo-actions"><button type="button" data-view-photo="${index}">${tx('Vezi', 'Открыть')}</button><button type="button" class="delete" data-delete-photo="${esc(photo.id)}">${tx('Șterge', 'Удалить')}</button></div></article>`;
  }).join('');
  $('#loadMorePhotos').hidden = visibleCount >= currentAlbum.photos.length;
  $('#selectedCount').textContent = tx(`${selectedPhotoIds.size} fotografii selectate`, `Выбрано: ${selectedPhotoIds.size}`);
  $('#deleteSelected').disabled = !selectedPhotoIds.size;
}

function openAlbum(album, push = true) {
  currentAlbum = album;
  visibleCount = batchSize;
  selectionMode = false;
  selectedPhotoIds.clear();
  $('#albumsView').hidden = true;
  $('#albumView').hidden = false;
  $('#albumKicker').textContent = [album.course, album.year].filter(Boolean).join(' · ');
  $('#albumTitle').textContent = albumName(album);
  $('#albumMeta').textContent = photoWord(album.photos.length);
  $('#galleryPageTitle').textContent = albumName(album);
  $('#galleryPageSubtitle').textContent = photoWord(album.photos.length);
  $('#albumCrumbSeparator').hidden = false;
  $('#albumCrumb').hidden = false;
  $('#albumCrumb').textContent = albumName(album);
  $('#bulkBar').hidden = true;
  $('#toggleSelection').textContent = copy('selectPhotos', 'Selectează fotografii');
  if (push) { const url = new URL(location.href); url.searchParams.set('album', album.storedKey); history.pushState({}, '', url); }
  renderPhotos();
}

function renderFromUrl() {
  const key = new URLSearchParams(location.search).get('album');
  if (!key) { showAlbums(); return; }
  const album = albums.find(item => item.aliases.has(key));
  album ? openAlbum(album, false) : showAlbums();
}

function openModal(modal) {
  previousFocus = document.activeElement;
  activeModal = modal;
  modal.hidden = false;
  $('#adminDashboard')?.setAttribute('inert', '');
  $('#adminDashboard')?.setAttribute('aria-hidden', 'true');
  document.body.classList.add('gallery-modal-open');
  requestAnimationFrame(() => (modal.querySelector('.gallery-close') || modal.querySelector('[tabindex="-1"]'))?.focus());
}
function closeModal(modal) {
  if (uploading && modal === $('#uploadModal')) return;
  modal.hidden = true;
  activeModal = null;
  $('#adminDashboard')?.removeAttribute('inert');
  $('#adminDashboard')?.removeAttribute('aria-hidden');
  document.body.classList.remove('gallery-modal-open');
  previousFocus?.focus?.();
}

function revokeSelected() { selectedFiles.forEach(item => URL.revokeObjectURL(item.preview)); }
function addFiles(fileList) {
  [...fileList].forEach(file => {
    if (!(['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name))) return;
    if (!selectedFiles.some(item => item.file.name === file.name && item.file.size === file.size)) selectedFiles.push({ file, preview: URL.createObjectURL(file), progress: null, status: '' });
  });
  renderSelectedFiles();
}
function renderSelectedFiles() {
  $('#gallerySelectionSummary').hidden = !selectedFiles.length;
  $('#gallerySelectionSummary').textContent = tx(`${selectedFiles.length} fotografii selectate`, `Выбрано фотографий: ${selectedFiles.length}`);
  $('#gallerySelectedFiles').innerHTML = selectedFiles.map((item, index) => `<div class="gallery-selected-file"><img src="${item.preview}" alt=""><button type="button" data-remove-file="${index}" aria-label="${tx('Elimină', 'Удалить')}">×</button><span title="${esc(item.file.name)}">${esc(item.status || item.file.name)}</span>${item.progress !== null ? `<progress max="100" value="${item.progress}"></progress>` : ''}</div>`).join('');
}
function uploadFile(fileRef, file, onProgress) {
  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(fileRef, file, { contentType: file.type || 'image/jpeg', cacheControl: 'public,max-age=31536000' });
    task.on('state_changed', snap => onProgress(Math.round(snap.bytesTransferred / Math.max(snap.totalBytes, 1) * 100)), reject, () => resolve(task.snapshot));
  });
}

async function submitUpload(event) {
  event.preventDefault();
  if (uploading || !selectedFiles.length) { setStatus($('#galleryUploadStatus'), tx('Selectează cel puțin o fotografie.', 'Выберите хотя бы одну фотографию.'), true); return; }
  uploading = true;
  $('#galleryUploadButton').disabled = true;
  const course = $('#galleryCourse').value;
  const year = String($('#galleryYear').value);
  const albumKey = activeUploadAlbumKey && currentAlbum?.course === course && String(currentAlbum?.year) === year ? activeUploadAlbumKey : `${course}_${year}`;
  const galleryUploadId = crypto.randomUUID();
  const failures = [];
  let done = 0;
  $('#overallProgress').hidden = false;
  for (let index = 0; index < selectedFiles.length; index++) {
    const item = selectedFiles[index];
    const duplicate = photos.some(photo => normalizeCourse(photo.course) === course && String(photo.albumKey || `${normalizeCourse(photo.course)}_${photo.year}`) === albumKey && photo.fileName === item.file.name);
    if (duplicate) { item.status = tx('Există deja', 'Уже существует'); failures.push(item.file.name); renderSelectedFiles(); continue; }
    try {
      item.status = tx('Se încarcă', 'Загрузка'); item.progress = 0; renderSelectedFiles();
      const path = `gallery/${course}/${year}/${Date.now()}_${index}_${item.file.name}`;
      const fileRef = ref(storage, path);
      const snap = await uploadFile(fileRef, item.file, progress => { item.progress = progress; renderSelectedFiles(); });
      const url = await getDownloadURL(snap.ref);
      await addDoc(collection(db, 'gallery'), {
        course, year, albumKey, galleryUploadId, folderPath: `gallery/${course}/${year}`,
        imageURL: url, imagePath: fileRef.fullPath, storagePath: fileRef.fullPath, fileName: item.file.name,
        contentType: item.file.type || 'image/jpeg', uploadedAt: serverTimestamp(), createdAt: serverTimestamp(),
      });
      item.status = tx('Încărcată', 'Загружено'); item.progress = 100;
    } catch (error) { console.error(error); item.status = tx('Eroare', 'Ошибка'); failures.push(item.file.name); }
    done++;
    $('#overallProgressBar').value = Math.round(done / selectedFiles.length * 100);
    $('#overallProgressLabel').textContent = `${done} / ${selectedFiles.length}`;
    renderSelectedFiles();
  }
  uploading = false;
  $('#galleryUploadButton').disabled = false;
  if (failures.length) setStatus($('#galleryUploadStatus'), tx(`Nu s-au încărcat: ${failures.join(', ')}`, `Не загружены: ${failures.join(', ')}`), true);
  else { setStatus($('#galleryStatus'), tx('Fotografiile au fost încărcate cu succes.', 'Фотографии успешно загружены.')); revokeSelected(); selectedFiles = []; $('#galleryUploadForm').reset(); renderSelectedFiles(); closeModal($('#uploadModal')); }
}

function askDelete(targets) {
  deletionTargets = targets;
  const bulk = targets.length > 1;
  $('#deleteTitle').textContent = bulk ? tx('Șterge fotografiile', 'Удалить фотографии') : copy('deletePhoto', 'Șterge fotografia');
  $('#deleteQuestion').textContent = bulk ? tx(`Sigur dorești să ștergi ${targets.length} fotografii?`, `Удалить ${targets.length} фотографий?`) : tx('Sigur dorești să ștergi această fotografie?', 'Удалить эту фотографию?');
  $('#confirmDelete').textContent = bulk ? tx('Șterge fotografiile', 'Удалить фотографии') : copy('deletePhoto', 'Șterge fotografia');
  setStatus($('#deleteStatus'), '');
  openModal($('#deleteModal'));
}
async function confirmDeletion() {
  const button = $('#confirmDelete'); button.disabled = true;
  const failures = [];
  for (const photo of deletionTargets) {
    try {
      const path = photo.imagePath || photo.storagePath;
      if (path) { try { await deleteObject(ref(storage, path)); } catch (error) { console.warn('Gallery object unavailable:', error); } }
      await deleteDoc(doc(db, 'gallery', photo.id));
    } catch (error) { console.error(error); failures.push(photo.fileName || photo.id); }
  }
  button.disabled = false;
  if (failures.length) setStatus($('#deleteStatus'), tx(`Nu s-au putut șterge: ${failures.join(', ')}`, `Не удалены: ${failures.join(', ')}`), true);
  else { closeModal($('#deleteModal')); selectedPhotoIds.clear(); setStatus($('#galleryStatus'), tx('Fotografiile au fost șterse.', 'Фотографии удалены.')); }
}

function openLightbox(index, trigger) {
  if (!currentAlbum?.photos.length) return;
  const wasHidden = $('#galleryLightbox').hidden;
  if (wasHidden) previousFocus = trigger || document.activeElement;
  lightboxIndex = (index + currentAlbum.photos.length) % currentAlbum.photos.length;
  const photo = currentAlbum.photos[lightboxIndex];
  $('#lightboxImage').src = originalUrl(photo);
  $('#lightboxImage').alt = photo.fileName || tx('Fotografie', 'Фотография');
  $('#lightboxCaption').textContent = `${photo.fileName || ''} · ${lightboxIndex + 1}/${currentAlbum.photos.length}`;
  $('#galleryLightbox').hidden = false;
  $('#galleryLightbox').setAttribute('aria-hidden', 'false');
  $('#adminDashboard')?.setAttribute('inert', '');
  $('#adminDashboard')?.setAttribute('aria-hidden', 'true');
  document.body.classList.add('gallery-modal-open');
  $('#lightboxClose').focus();
}
function closeLightbox() { $('#galleryLightbox').hidden = true; $('#galleryLightbox').setAttribute('aria-hidden', 'true'); $('#lightboxImage').removeAttribute('src'); $('#adminDashboard')?.removeAttribute('inert'); $('#adminDashboard')?.removeAttribute('aria-hidden'); document.body.classList.remove('gallery-modal-open'); previousFocus?.focus?.(); }

function bindEvents() {
  $('#galleryCourseFilter').addEventListener('change', () => { fillFilters(); renderAlbums(); });
  $('#galleryYearFilter').addEventListener('change', renderAlbums);
  $('#galleryAlbumsGrid').addEventListener('click', event => { if (event.target.closest('[data-gallery-retry]')) { location.reload(); return; } const button = event.target.closest('[data-album]'); if (button) openAlbum(albums.find(a => a.identity === button.dataset.album)); });
  $('#albumsCrumb').addEventListener('click', () => showAlbums(true));
  $('#backToAlbums').addEventListener('click', () => showAlbums(true));
  $('#loadMorePhotos').addEventListener('click', () => { visibleCount += batchSize; renderPhotos(); });
  $('#toggleSelection').addEventListener('click', () => { selectionMode = !selectionMode; selectedPhotoIds.clear(); $('#bulkBar').hidden = !selectionMode; $('#toggleSelection').textContent = selectionMode ? tx('Încheie selecția', 'Завершить выбор') : copy('selectPhotos', 'Selectează fotografii'); renderPhotos(); });
  $('#galleryPhotosGrid').addEventListener('click', event => { const view = event.target.closest('[data-view-photo]'); if (view) openLightbox(Number(view.dataset.viewPhoto), view); const del = event.target.closest('[data-delete-photo]'); if (del) askDelete(currentAlbum.photos.filter(p => p.id === del.dataset.deletePhoto)); });
  $('#galleryPhotosGrid').addEventListener('change', event => { const box = event.target.closest('[data-select-photo]'); if (!box) return; box.checked ? selectedPhotoIds.add(box.dataset.selectPhoto) : selectedPhotoIds.delete(box.dataset.selectPhoto); $('#selectedCount').textContent = tx(`${selectedPhotoIds.size} fotografii selectate`, `Выбрано: ${selectedPhotoIds.size}`); $('#deleteSelected').disabled = !selectedPhotoIds.size; });
  $('#deleteSelected').addEventListener('click', () => askDelete(currentAlbum.photos.filter(p => selectedPhotoIds.has(p.id))));
  $('#confirmDelete').addEventListener('click', confirmDeletion);
  $('#openUploadModal').addEventListener('click', () => { revokeSelected(); selectedFiles = []; activeUploadAlbumKey = currentAlbum?.storedKey || ''; $('#galleryCourse').value = currentAlbum?.course || $('#galleryCourseFilter').value || fixedGalleryCourse || 'ORNI'; $('#galleryYear').value = currentAlbum?.year || new Date().getFullYear(); setStatus($('#galleryUploadStatus'), ''); $('#overallProgress').hidden = true; renderSelectedFiles(); openModal($('#uploadModal')); });
  $('#galleryUploadForm').addEventListener('submit', submitUpload);
  const zone = $('#galleryDropzone'), input = $('#galleryImages'), folder = $('#galleryFolder');
  zone.addEventListener('click', event => { if (!event.target.closest('#chooseFolder') && event.target !== input && event.target !== folder) input.click(); });
  zone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); } });
  $('#chooseFolder').addEventListener('click', event => { event.stopPropagation(); folder.click(); });
  input.addEventListener('change', () => addFiles(input.files)); folder.addEventListener('change', () => addFiles(folder.files));
  ['dragenter','dragover'].forEach(name => zone.addEventListener(name, event => { event.preventDefault(); zone.classList.add('is-dragging'); }));
  ['dragleave','drop'].forEach(name => zone.addEventListener(name, event => { event.preventDefault(); zone.classList.remove('is-dragging'); if (name === 'drop') addFiles(event.dataTransfer.files); }));
  $('#gallerySelectedFiles').addEventListener('click', event => { const button = event.target.closest('[data-remove-file]'); if (!button || uploading) return; const [removed] = selectedFiles.splice(Number(button.dataset.removeFile), 1); URL.revokeObjectURL(removed.preview); renderSelectedFiles(); });
  document.querySelectorAll('[data-close-upload]').forEach(node => node.addEventListener('click', () => closeModal($('#uploadModal'))));
  document.querySelectorAll('[data-close-delete]').forEach(node => node.addEventListener('click', () => closeModal($('#deleteModal'))));
  $('#lightboxClose').addEventListener('click', closeLightbox); $('#lightboxPrev').addEventListener('click', () => openLightbox(lightboxIndex - 1)); $('#lightboxNext').addEventListener('click', () => openLightbox(lightboxIndex + 1));
  $('#galleryLightbox').addEventListener('touchstart', e => { touchStart = e.changedTouches[0]?.clientX || 0; }, { passive: true });
  $('#galleryLightbox').addEventListener('touchend', e => { const delta = (e.changedTouches[0]?.clientX || 0) - touchStart; if (Math.abs(delta) > 45) openLightbox(lightboxIndex + (delta > 0 ? -1 : 1)); }, { passive: true });
  document.addEventListener('keydown', event => {
    if (!$('#galleryLightbox').hidden) { if (event.key === 'Escape') closeLightbox(); if (event.key === 'ArrowLeft') openLightbox(lightboxIndex - 1); if (event.key === 'ArrowRight') openLightbox(lightboxIndex + 1); if (event.key === 'Tab') { const controls = [$('#lightboxClose'), $('#lightboxPrev'), $('#lightboxNext')]; const first = controls[0], last = controls.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } } return; }
    if (!activeModal) return;
    if (event.key === 'Escape') { closeModal(activeModal); return; }
    if (event.key === 'Tab') { const list = [...activeModal.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(node => node.offsetParent !== null); if (!list.length) return; const first = list[0], last = list.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }
  });
  window.addEventListener('popstate', renderFromUrl);
  window.addEventListener('mho:language-change', () => { window.MHOAdminGalleryCopy?.apply(); fillFilters(); currentAlbum ? openAlbum(currentAlbum, false) : renderAlbums(); });
}

async function init() {
  await window.AdminAccessReady;
  window.MHOAdminGalleryCopy?.apply();
  $('#galleryYear').value = new Date().getFullYear();
  bindEvents();
  $('#galleryAlbumsGrid').innerHTML = Array.from({ length: 8 }, () => '<div class="gallery-skeleton" aria-hidden="true"></div>').join('');
  onSnapshot(query(collection(db, 'gallery'), orderBy('createdAt', 'desc')), snapshot => {
    photos = snapshot.docs.map(item => ({ id: item.id, ...item.data() }))
      .filter(item => !fixedGalleryCourse || normalizeCourse(item.course) === fixedGalleryCourse);
    buildAlbums(); fillFilters(); renderFromUrl();
  }, error => { console.error(error); $('#galleryAlbumsGrid').innerHTML = `<div class="gallery-state"><div><p>${tx('Galeria nu a putut fi încărcată.', 'Не удалось загрузить галерею.')}</p><button class="gallery-secondary" type="button" data-gallery-retry>${tx('Încearcă din nou', 'Повторить')}</button></div></div>`; });
}
init().catch(error => { console.error(error); $('#galleryAlbumsGrid').innerHTML = `<div class="gallery-state">${tx('Pagina nu a putut fi inițializată.', 'Не удалось открыть страницу.')}</div>`; });
