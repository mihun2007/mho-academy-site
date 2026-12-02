import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, query, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const config = {
  apiKey: 'AIzaSyAV0_Buy_KKD4TSe-1IpByCVoZFoRJQaNE',
  authDomain: 'mho-music-academy.firebaseapp.com',
  projectId: 'mho-music-academy',
  storageBucket: 'mho-music-academy.firebasestorage.app',
  messagingSenderId: '705322739069',
  appId: '1:705322739069:web:422b6fd0c7a08ab8921814',
  measurementId: 'G-CF5HDVT6MK',
};

const app = getApps().length ? getApp() : initializeApp(config);
const db = getFirestore(app);
const batchSize = 36;
const courseCategories = { ORNI: 'orni', Dirijor: 'dirijori', Aerofone: 'aerofone', Coarde: 'coarde' };

const words = {
  ro: {
    title: 'Galerie foto', subtitle: 'Descoperă momentele frumoase din cursurile și evenimentele MHO Music Academy.',
    galleryCrumb: 'Galerie', courseBack: 'Înapoi la curs', breadcrumb: 'Navigare galerie', back: 'Înapoi la galerie', backToCategory: 'Înapoi la {category}',
    more: 'Arată mai multe fotografii', loading: 'Se încarcă fotografiile…', emptyTitle: 'Nu există fotografii disponibile',
    emptyText: 'Revenim curând cu momente noi din academie.', errorTitle: 'Galeria nu a putut fi încărcată',
    errorText: 'Verifică conexiunea și încearcă din nou.', retry: 'Încearcă din nou', openCategory: 'Deschide categoria',
    openAlbum: 'Deschide albumul', download: 'Descarcă fotografia', close: 'Închide', previous: 'Fotografia anterioară',
    next: 'Fotografia următoare', viewer: 'Vizualizare fotografie', coursesEvents: 'Cursuri și evenimente', uploadedIn: 'Încărcat în {year}',
    categoryViori: 'Viori', categoryAerofone: 'Aerofone', categoryDirijori: 'Dirijori de cor', categoryOrni: 'ORNI',
    categoryCoarde: 'Coarde', categoryOther: 'Alte albume', albumViori: 'Cursuri de viori', albumAerofone: 'Cursuri de aerofone',
    albumDirijori: 'Cursuri de dirijat coral', albumOrni: 'Cursuri ORNI', albumCoarde: 'Cursuri de instrumente cu coarde', albumOther: 'Album foto',
  },
  ru: {
    title: 'Фотогалерея', subtitle: 'Откройте красивые моменты с курсов и мероприятий MHO Music Academy.',
    galleryCrumb: 'Галерея', courseBack: 'Назад к курсу', breadcrumb: 'Навигация по галерее', back: 'Назад к галерее', backToCategory: 'Назад к разделу «{category}»',
    more: 'Показать больше фотографий', loading: 'Загрузка фотографий…', emptyTitle: 'Доступных фотографий пока нет',
    emptyText: 'Скоро здесь появятся новые моменты академии.', errorTitle: 'Не удалось загрузить галерею',
    errorText: 'Проверьте подключение и попробуйте снова.', retry: 'Повторить', openCategory: 'Открыть раздел', openAlbum: 'Открыть альбом',
    download: 'Скачать фотографию', close: 'Закрыть', previous: 'Предыдущая фотография', next: 'Следующая фотография',
    viewer: 'Просмотр фотографии', coursesEvents: 'Курсы и события', uploadedIn: 'Загружено в {year} году', categoryViori: 'Скрипка',
    categoryAerofone: 'Духовые инструменты', categoryDirijori: 'Хоровые дирижёры', categoryOrni: 'ОРНИ',
    categoryCoarde: 'Струнные инструменты', categoryOther: 'Другие альбомы', albumViori: 'Курсы скрипки',
    albumAerofone: 'Курсы духовых инструментов', albumDirijori: 'Курсы хорового дирижирования', albumOrni: 'Курсы ОРНИ',
    albumCoarde: 'Курсы струнных инструментов', albumOther: 'Фотоальбом',
  },
};

const ids = [
  'galleryBreadcrumb', 'galleryCategoryCrumb', 'galleryAlbumCrumbSeparator', 'galleryAlbumCrumb', 'galleryAlbumsView',
  'galleryAlbumsGrid', 'galleryCategoryView', 'galleryCategoryTitle', 'galleryCategoryMeta', 'galleryCategoryAlbumsGrid',
  'galleryAlbumView', 'galleryBackButton', 'galleryBackLabel', 'galleryAlbumCategory', 'galleryAlbumTitle', 'galleryAlbumMeta',
  'galleryPhotosGrid', 'galleryMoreButton', 'galleryLoading', 'galleryEmpty', 'galleryError', 'galleryRetryButton',
  'galleryLightbox', 'galleryLightboxClose', 'galleryLightboxImage', 'galleryLightboxCounter', 'galleryLightboxDownload',
  'galleryPrevious', 'galleryNext',
];
const el = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));

let photos = [];
let currentCategory = null;
let currentAlbum = null;
let visible = 0;
let lightboxIndex = 0;
let unsub = null;
let listenerVersion = 0;
let previousFocus = null;
let touchStart = 0;

const lang = () => {
  const documentLanguage = String(document.documentElement.lang || '').toLowerCase();
  if (documentLanguage.startsWith('ru')) return 'ru';
  if (documentLanguage.startsWith('ro')) return 'ro';
  return window.i18n?.getLanguage?.() === 'ru' ? 'ru' : 'ro';
};
const t = (key) => words[lang()][key] || words.ro[key] || key;
const tr = (key, fallback) => {
  const value = window.i18n?.t?.(key);
  return value && value !== key ? value : fallback;
};
const esc = (value) => window.SafeDOM?.escapeHTML ? window.SafeDOM.escapeHTML(value ?? '') : String(value ?? '');
const safe = (value) => window.SafeDOM?.safeURL ? window.SafeDOM.safeURL(value) : String(value || '');
const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const timestamp = (value) => {
  try { return value?.toDate ? value.toDate().getTime() : new Date(value || 0).getTime() || 0; } catch { return 0; }
};

function categoryKeyFor(course) {
  const value = normalize(course);
  if (value.includes('vior')) return 'viori';
  if (value.includes('aerofon')) return 'aerofone';
  if (value.includes('dirij')) return 'dirijori';
  if (value === 'orni' || value.includes('orchestra de instrumente populare')) return 'orni';
  if (value.includes('coarde')) return 'coarde';
  return 'other';
}

function categoryLabel(key) {
  return t({ viori: 'categoryViori', aerofone: 'categoryAerofone', dirijori: 'categoryDirijori', orni: 'categoryOrni', coarde: 'categoryCoarde', other: 'categoryOther' }[key] || 'categoryOther');
}

function derivedAlbumTitle(album) {
  if (album.title) return album.title;
  return t({ viori: 'albumViori', aerofone: 'albumAerofone', dirijori: 'albumDirijori', orni: 'albumOrni', coarde: 'albumCoarde', other: 'albumOther' }[album.categoryKey] || 'albumOther');
}

function plural(value, roForms, ruForms) {
  if (lang() === 'ro') return value === 1 ? roForms[0] : roForms[1];
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return ruForms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return ruForms[1];
  return ruForms[2];
}

const photoCount = (value) => `${value} ${plural(value, ['fotografie', 'fotografii'], ['фотография', 'фотографии', 'фотографий'])}`;
const albumCount = (value) => `${value} ${plural(value, ['album', 'albume'], ['альбом', 'альбома', 'альбомов'])}`;

function yearInfo(data) {
  const directYears = String(data.year ?? '').trim().match(/(?:19|20)\d{2}/g);
  if (directYears?.length) return { label: directYears.join('–'), sort: Number(directYears.at(-1)), source: 'event' };
  const named = [data.albumTitle, data.albumName, data.eventName, data.title]
    .map((value) => String(value || '').match(/(?:19|20)\d{2}/)?.[0]).find(Boolean);
  if (named) return { label: named, sort: Number(named), source: 'name' };
  const uploaded = timestamp(data.uploadedAt || data.createdAt || data.timestamp);
  if (uploaded) {
    const year = new Date(uploaded).getFullYear();
    return { label: String(year), sort: year, source: 'upload' };
  }
  return { label: '', sort: 0, source: 'unknown' };
}

function explicitAlbumTitle(data) {
  return [data.albumTitle, data.albumName, data.eventName, data.title].map((value) => String(value || '').trim()).find(Boolean) || '';
}

function buildAlbums() {
  const map = new Map();
  photos.forEach((data) => {
    const url = safe(data.imageURL || data.url || data.imageUrl);
    if (!url) return;
    const previewUrl = safe(data.thumbnailURL || data.thumbnailUrl || data.previewURL || url) || url;
    const course = String(data.course || 'General').trim() || 'General';
    const categoryKey = categoryKeyFor(course);
    const year = yearInfo(data);
    const defaultAlbumKey = `${course}_${year.label || 'general'}`;
    const storedAlbumKey = String(data.albumKey || '').trim() || defaultAlbumKey;
    const legacyKey = `${course}__${year.label || 'general'}`;
    const routeKey = storedAlbumKey === defaultAlbumKey ? legacyKey : storedAlbumKey;
    const groupKey = `${course}::${storedAlbumKey}`;
    if (!map.has(groupKey)) {
      map.set(groupKey, { key: routeKey, aliases: new Set([routeKey, legacyKey, storedAlbumKey]), categoryKey, course, year, title: explicitAlbumTitle(data), photos: [] });
    }
    const album = map.get(groupKey);
    if (!album.title) album.title = explicitAlbumTitle(data);
    album.photos.push({ ...data, url, previewUrl });
  });
  return [...map.values()].map((album) => ({
    ...album,
    photos: album.photos.sort((a, b) => timestamp(b.createdAt || b.uploadedAt || b.timestamp) - timestamp(a.createdAt || a.uploadedAt || a.timestamp)),
  })).sort((a, b) => b.year.sort - a.year.sort || derivedAlbumTitle(a).localeCompare(derivedAlbumTitle(b)));
}

function scopedCourse() {
  const requested = new URLSearchParams(location.search).get('course');
  return Object.hasOwn(courseCategories, requested) ? requested : '';
}

function scopedCategory(course, albums) {
  const key = courseCategories[course];
  const matches = albums.filter(album => album.categoryKey === key || (course === 'Coarde' && album.categoryKey === 'viori'));
  return { key, albums: matches, photoTotal: matches.reduce((total, album) => total + album.photos.length, 0) };
}

function pushGalleryUrl(url) {
  history.pushState({}, '', url);
  window.dispatchEvent(new Event('mho:course-context-change'));
}

function buildCategories(albums = buildAlbums()) {
  const map = new Map();
  albums.forEach((album) => {
    if (!map.has(album.categoryKey)) map.set(album.categoryKey, { key: album.categoryKey, albums: [], photoTotal: 0 });
    const category = map.get(album.categoryKey);
    category.albums.push(album);
    category.photoTotal += album.photos.length;
  });
  return [...map.values()].sort((a, b) => categoryLabel(a.key).localeCompare(categoryLabel(b.key)));
}

function categoryYears(category) {
  const years = [...new Set(category.albums.map((album) => album.year.sort).filter(Boolean))].sort((a, b) => a - b);
  if (!years.length) return '';
  return years.length === 1 ? String(years[0]) : `${years[0]}–${years.at(-1)}`;
}

function albumYearLabel(album) {
  if (!album.year.label) return '';
  return album.year.source === 'upload' ? t('uploadedIn').replace('{year}', album.year.label) : album.year.label;
}

function updateText() {
  document.querySelectorAll('[data-gallery-text]').forEach((node) => { node.textContent = t(node.dataset.galleryText); });
  document.querySelectorAll('[data-gallery-aria]').forEach((node) => { node.setAttribute('aria-label', t(node.dataset.galleryAria)); });
  document.title = `${t('title')} - MHO Music Academy`;
}

function hideStates() {
  [el.galleryLoading, el.galleryEmpty, el.galleryError].forEach((node) => { node.hidden = true; });
}

function hideViews() {
  [el.galleryAlbumsView, el.galleryCategoryView, el.galleryAlbumView].forEach((node) => { node.hidden = true; });
}

function setBreadcrumb(category = null, album = null) {
  if (!category) { el.galleryBreadcrumb.hidden = true; return; }
  el.galleryBreadcrumb.hidden = false;
  el.galleryBreadcrumb.querySelector('[data-gallery-home]').textContent = t(scopedCourse() ? 'courseBack' : 'galleryCrumb');
  el.galleryCategoryCrumb.textContent = categoryLabel(category.key);
  el.galleryCategoryCrumb.dataset.categoryKey = category.key;
  el.galleryCategoryCrumb.disabled = !album;
  el.galleryAlbumCrumbSeparator.hidden = !album;
  el.galleryAlbumCrumb.hidden = !album;
  el.galleryAlbumCrumb.textContent = album ? derivedAlbumTitle(album) : '';
}

function renderCategories() {
  currentCategory = null;
  currentAlbum = null;
  visible = 0;
  hideViews();
  hideStates();
  setBreadcrumb();
  el.galleryAlbumsView.hidden = false;
  const categories = buildCategories();
  if (!categories.length) { el.galleryEmpty.hidden = false; return; }
  el.galleryAlbumsGrid.innerHTML = categories.map((category) => {
    const cover = category.albums[0].photos[0];
    const title = categoryLabel(category.key);
    const years = categoryYears(category);
    const details = `${albumCount(category.albums.length)} · ${photoCount(category.photoTotal)}`;
    return `<button type="button" class="gallery-category-card" data-open-category="${esc(category.key)}"><span class="gallery-category-cover"><img src="${esc(cover.previewUrl)}" alt="${esc(cover.fileName || title)}" loading="lazy" decoding="async"></span><span class="gallery-category-content"><h2>${esc(title)}</h2><p>${esc(t('coursesEvents'))}</p><p>${esc(details)}</p>${years ? `<p class="gallery-category-years">${esc(years)}</p>` : ''}</span><span class="sr-only">${esc(t('openCategory'))}</span></button>`;
  }).join('');
}

function renderCategory(category, push = false, scroll = false) {
  currentCategory = category;
  currentAlbum = null;
  visible = 0;
  hideViews();
  hideStates();
  setBreadcrumb(category);
  el.galleryCategoryView.hidden = false;
  el.galleryCategoryTitle.textContent = categoryLabel(category.key);
  el.galleryEmpty.hidden = category.albums.length > 0;
  el.galleryCategoryMeta.textContent = `${albumCount(category.albums.length)} · ${photoCount(category.photoTotal)}`;
  el.galleryCategoryAlbumsGrid.innerHTML = category.albums.map((album) => {
    const cover = album.photos[0];
    const title = derivedAlbumTitle(album);
    const meta = [albumYearLabel(album), photoCount(album.photos.length)].filter(Boolean).join(' · ');
    return `<button type="button" class="gallery-album-card" data-open-album="${esc(album.key)}"><span class="gallery-album-cover"><img src="${esc(cover.previewUrl)}" alt="${esc(cover.fileName || title)}" loading="lazy" decoding="async"></span><span class="gallery-album-content"><span><h3>${esc(title)}</h3><p>${esc(meta)}</p></span><span class="gallery-album-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></span><span class="sr-only">${esc(t('openAlbum'))}</span></button>`;
  }).join('');
  if (push) {
    const url = new URL(location.href);
    url.searchParams.set('category', category.key);
    url.searchParams.delete('album');
    pushGalleryUrl(url);
  }
  if (scroll) el.galleryCategoryView.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderMore() {
  if (!currentAlbum) return;
  const start = visible;
  visible = Math.min(visible + batchSize, currentAlbum.photos.length);
  if (start === 0) el.galleryPhotosGrid.innerHTML = '';
  el.galleryPhotosGrid.insertAdjacentHTML('beforeend', currentAlbum.photos.slice(start, visible).map((photo, index) => {
    const photoIndex = start + index;
    const fallback = `Deschide fotografia ${photo.fileName || ''}`;
    const aria = tr('gallery-open-photo-aria', fallback).replace('{title}', photo.fileName || '');
    return `<button type="button" class="gallery-photo-card" data-open-photo="${photoIndex}" aria-label="${esc(aria)}"><img src="${esc(photo.previewUrl)}" alt="${esc(photo.fileName || tr('gallery-photo-default-title', 'Fotografie MHO Music Academy'))}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button>`;
  }).join(''));
  el.galleryMoreButton.hidden = visible >= currentAlbum.photos.length;
}

function renderAlbum(album, category, push = false, scroll = false) {
  currentCategory = category;
  currentAlbum = album;
  visible = 0;
  hideViews();
  hideStates();
  setBreadcrumb(category, album);
  el.galleryAlbumView.hidden = false;
  const categoryName = categoryLabel(category.key);
  el.galleryBackLabel.textContent = t('backToCategory').replace('{category}', categoryName);
  el.galleryAlbumCategory.textContent = categoryName;
  el.galleryAlbumTitle.textContent = derivedAlbumTitle(album);
  el.galleryAlbumMeta.textContent = [albumYearLabel(album), photoCount(album.photos.length)].filter(Boolean).join(' · ');
  renderMore();
  if (push) {
    const url = new URL(location.href);
    url.searchParams.set('category', category.key);
    url.searchParams.set('album', album.key);
    pushGalleryUrl(url);
  }
  if (scroll) el.galleryAlbumView.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderFromURL() {
  const albums = buildAlbums();
  const params = new URLSearchParams(location.search);
  const albumKey = params.get('album');
  const course = scopedCourse();
  if (course) {
    const category = scopedCategory(course, albums);
    const album = albumKey && category.albums.find(item => item.aliases.has(albumKey));
    if (album) renderAlbum(album, category);
    else renderCategory(category);
    return;
  }
  const categoryKey = params.get('category');
  const categories = buildCategories(albums);
  if (albumKey) {
    const album = albums.find(item => item.aliases.has(albumKey) && (!categoryKey || item.categoryKey === categoryKey))
      || albums.find(item => item.aliases.has(albumKey));
    if (album) {
      const category = categories.find((item) => item.key === album.categoryKey);
      if (category) { renderAlbum(album, category); return; }
    }
  }
  if (categoryKey) {
    const category = categories.find((item) => item.key === categoryKey);
    if (category) { renderCategory(category); return; }
  }
  renderCategories();
}

function navigateHome() {
  const course = scopedCourse();
  if (course) {
    location.assign('curs.html?' + new URLSearchParams({ course }));
    return;
  }
  const url = new URL(location.href);
  url.searchParams.delete('category');
  url.searchParams.delete('album');
  pushGalleryUrl(url);
  renderCategories();
}

function openLightbox(index, trigger) {
  if (!currentAlbum?.photos.length) return;
  if (el.galleryLightbox.hidden) previousFocus = trigger || document.activeElement;
  lightboxIndex = Math.max(0, Math.min(index, currentAlbum.photos.length - 1));
  const photo = currentAlbum.photos[lightboxIndex];
  el.galleryLightboxImage.src = photo.url;
  el.galleryLightboxImage.alt = photo.fileName || tr('gallery-photo-default-title', 'Fotografie MHO Music Academy');
  el.galleryLightboxDownload.href = photo.url;
  el.galleryLightboxDownload.download = photo.fileName || `MHO_Academy_${Date.now()}.jpg`;
  el.galleryLightboxCounter.textContent = `${lightboxIndex + 1} / ${currentAlbum.photos.length}`;
  el.galleryLightbox.hidden = false;
  el.galleryLightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  el.galleryLightboxClose.focus();
}

function closeLightbox() {
  if (el.galleryLightbox.hidden) return;
  el.galleryLightbox.hidden = true;
  el.galleryLightbox.setAttribute('aria-hidden', 'true');
  el.galleryLightboxImage.removeAttribute('src');
  el.galleryLightboxImage.alt = '';
  el.galleryLightboxDownload.href = '#';
  el.galleryLightboxCounter.textContent = '';
  document.body.style.overflow = '';
  const focusTarget = previousFocus;
  previousFocus = null;
  if (focusTarget?.isConnected) focusTarget.focus();
}

function stepLightbox(delta) {
  if (!currentAlbum) return;
  openLightbox((lightboxIndex + delta + currentAlbum.photos.length) % currentAlbum.photos.length);
}

function start() {
  const version = ++listenerVersion;
  unsub?.();
  hideViews();
  hideStates();
  el.galleryLoading.hidden = false;
  unsub = onSnapshot(query(collection(db, 'gallery')), (snapshot) => {
    if (version !== listenerVersion) return;
    photos = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    hideStates();
    updateText();
    renderFromURL();
  }, (error) => {
    if (version !== listenerVersion) return;
    console.error(error);
    hideViews();
    hideStates();
    el.galleryError.hidden = false;
  });
}

el.galleryAlbumsGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-open-category]');
  if (!button) return;
  const category = buildCategories().find((item) => item.key === button.dataset.openCategory);
  if (category) renderCategory(category, true, true);
});

el.galleryCategoryAlbumsGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-open-album]');
  if (!button || !currentCategory) return;
  const album = currentCategory.albums.find((item) => item.key === button.dataset.openAlbum);
  if (album) renderAlbum(album, currentCategory, true, true);
});

el.galleryPhotosGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-open-photo]');
  if (button) openLightbox(Number(button.dataset.openPhoto), button);
});

el.galleryBreadcrumb.addEventListener('click', (event) => {
  if (event.target.closest('[data-gallery-home]')) { navigateHome(); return; }
  const categoryButton = event.target.closest('#galleryCategoryCrumb');
  if (categoryButton && currentCategory) renderCategory(currentCategory, true, true);
});

el.galleryBackButton.addEventListener('click', () => {
  if (currentCategory) renderCategory(currentCategory, true, true);
  else navigateHome();
});
el.galleryMoreButton.addEventListener('click', renderMore);
el.galleryRetryButton.addEventListener('click', start);
el.galleryLightboxClose.addEventListener('click', closeLightbox);
el.galleryPrevious.addEventListener('click', () => stepLightbox(-1));
el.galleryNext.addEventListener('click', () => stepLightbox(1));
el.galleryLightbox.addEventListener('click', (event) => { if (event.target === el.galleryLightbox) closeLightbox(); });

document.addEventListener('keydown', (event) => {
  if (el.galleryLightbox.hidden) return;
  if (event.key === 'Escape') closeLightbox();
  if (event.key === 'ArrowLeft') stepLightbox(-1);
  if (event.key === 'ArrowRight') stepLightbox(1);
});

el.galleryLightbox.addEventListener('touchstart', (event) => { touchStart = event.changedTouches[0]?.clientX || 0; }, { passive: true });
el.galleryLightbox.addEventListener('touchend', (event) => {
  const delta = (event.changedTouches[0]?.clientX || 0) - touchStart;
  if (Math.abs(delta) > 45) stepLightbox(delta > 0 ? -1 : 1);
}, { passive: true });

window.addEventListener('popstate', () => { closeLightbox(); renderFromURL(); });
window.addEventListener('mho:language-change', () => { updateText(); renderFromURL(); });
window.addEventListener('pagehide', () => unsub?.(), { once: true });

el.galleryLightbox.hidden = true;
el.galleryLightbox.setAttribute('aria-hidden', 'true');
el.galleryLightboxImage.removeAttribute('src');
document.body.style.overflow = '';
updateText();
start();
