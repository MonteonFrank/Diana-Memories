/**
 * Diana Memories - Application (Vanilla JS, no modules for broader compatibility)
 * This file contains all the application logic in a single module-free file
 */

// ============================================================================
// FAVORITES MANAGER
// ============================================================================

const FAVORITES_STORAGE_KEY = 'dianaMemoriesFavoritesV1';

class FavoritesManager {
  constructor() {
    this.storageKey = FAVORITES_STORAGE_KEY;
  }

  getAll() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error('Failed to get favorites:', e);
      return [];
    }
  }

  has(entryId) {
    return this.getAll().some(fav => fav.id === entryId);
  }

  add(entry) {
    const favorites = this.getAll();
    if (!favorites.some(fav => fav.id === entry.id)) {
      favorites.push(entry);
      this.save(favorites);
      return true;
    }
    return false;
  }

  removeById(entryId) {
    const favorites = this.getAll().filter(fav => fav.id !== entryId);
    this.save(favorites);
  }

  toggle(entry) {
    if (this.has(entry.id)) {
      this.removeById(entry.id);
      return false;
    } else {
      this.add(entry);
      return true;
    }
  }

  clear() {
    localStorage.removeItem(this.storageKey);
  }

  save(favorites) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(favorites));
    } catch (e) {
      console.error('Failed to save favorites:', e);
    }
  }
}

const favorites = new FavoritesManager();

// ============================================================================
// NAVIGATION
// ============================================================================

async function buildNav() {
  const placeholder = document.getElementById('site-nav');
  if (!placeholder) return;

  try {
    const response = await fetch('./data/nav-config.json');
    if (!response.ok) throw new Error(`Failed to load nav config: ${response.status}`);
    
    const config = await response.json();
    const navHtml = renderNav(config);
    placeholder.outerHTML = navHtml;
  } catch (error) {
    console.error('Failed to build navigation:', error);
  }
}

function renderNav(config) {
  const mainNavItems = config.mainNav
    .map(item => `<li class="nav-item"><a class="nav-link" href="${item.href}">${item.label}</a></li>`)
    .join('');

  const yearItems = config.yearGroups
    .map(year => `
      <li class="nav-item nav-item-year">
        <button class="nav-link nav-link-year" type="button" aria-haspopup="true">${year.year}</button>
        <ul class="nav-year-menu">
          ${year.albums.map(album => `<li><a class="nav-link nav-year-link" href="${album.href}">${album.label}</a></li>`).join('')}
        </ul>
      </li>
    `)
    .join('');

  return `
    <div>
      <ul class="nav">
        ${mainNavItems}
        ${yearItems}
      </ul>
    </div>
  `;
}

function setupMobileYearMenus() {
  const yearItems = Array.from(document.querySelectorAll('.nav-item-year'));

  if (yearItems.length === 0) {
    return;
  }

  const mobileQuery = window.matchMedia('(max-width: 768px)');

  const closeAllMenus = () => {
    yearItems.forEach((item) => {
      const button = item.querySelector('.nav-link-year');
      item.classList.remove('is-open');
      if (button) {
        button.setAttribute('aria-expanded', 'false');
      }
    });
  };

  const openFirstMenu = () => {
    const firstItem = yearItems[0];
    if (!firstItem) return;

    const firstButton = firstItem.querySelector('.nav-link-year');
    firstItem.classList.add('is-open');
    if (firstButton) {
      firstButton.setAttribute('aria-expanded', 'true');
    }
  };

  yearItems.forEach((item) => {
    const button = item.querySelector('.nav-link-year');
    if (!button) return;

    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', (event) => {
      if (!mobileQuery.matches) return;

      event.preventDefault();
      const isOpen = item.classList.contains('is-open');
      closeAllMenus();

      if (!isOpen) {
        item.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
      }
    });
  });

  const syncMenuState = () => {
    closeAllMenus();
    if (mobileQuery.matches) {
      openFirstMenu();
    }
  };

  syncMenuState();

  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', syncMenuState);
  } else {
    mobileQuery.addListener(syncMenuState);
  }
}

// ============================================================================
// LIGHTBOX
// ============================================================================

let currentIndex = 0;
let images = [];
const preloadedImageUrls = new Set();

function enlargeImage(imgElement) {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');

  if (!lightbox || !lightboxImg) return;

  currentIndex = parseInt(imgElement.dataset.index, 10);
  const fullImageUrl = imgElement.dataset.full || imgElement.src;

  lightboxImg.src = fullImageUrl;
  lightboxImg.alt = imgElement.alt;
  lightbox.style.display = 'flex';

  document.body.style.overflow = 'hidden';

  preloadImage(getNextImageUrl());
  preloadImage(getPrevImageUrl());
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  lightbox.style.display = 'none';
  document.body.style.overflow = '';
}

function showNextImage() {
  if (images.length === 0) return;
  currentIndex = (currentIndex + 1) % images.length;
  updateLightboxImage();
  preloadImage(getNextImageUrl());
}

function showPrevImage() {
  if (images.length === 0) return;
  currentIndex = (currentIndex - 1 + images.length) % images.length;
  updateLightboxImage();
  preloadImage(getPrevImageUrl());
}

function isLightboxOpen() {
  const lightbox = document.getElementById('lightbox');
  return Boolean(lightbox && getComputedStyle(lightbox).display !== 'none');
}

function updateLightboxImage() {
  const lightboxImg = document.getElementById('lightbox-img');
  if (!lightboxImg || !images[currentIndex]) return;

  const fullUrl = images[currentIndex].dataset.full || images[currentIndex].src;
  lightboxImg.src = fullUrl;
  lightboxImg.alt = images[currentIndex].alt;
}

function getNextImageUrl() {
  if (images.length === 0) return null;
  const nextIndex = (currentIndex + 1) % images.length;
  return images[nextIndex].dataset.full || images[nextIndex].src;
}

function getPrevImageUrl() {
  if (images.length === 0) return null;
  const prevIndex = (currentIndex - 1 + images.length) % images.length;
  return images[prevIndex].dataset.full || images[prevIndex].src;
}

function preloadImage(imageUrl) {
  if (!imageUrl || preloadedImageUrls.has(imageUrl)) return;
  preloadedImageUrls.add(imageUrl);
  const img = new Image();
  img.src = imageUrl;
}

function injectDesktopHint(lightbox) {
  if (!lightbox || lightbox.querySelector('.lightbox-hint')) return;

  const hint = document.createElement('p');
  hint.className = 'lightbox-hint';
  hint.textContent = 'Use Left and Right arrows to navigate. Press Esc to close.';
  lightbox.appendChild(hint);
}

function setupLightbox() {
  images = Array.from(document.querySelectorAll('.photo-album img'));
  const lightbox = document.getElementById('lightbox');

  if (!lightbox || images.length === 0) return;

  injectDesktopHint(lightbox);

  let startX = 0;
  lightbox.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
  }, { passive: true });

  lightbox.addEventListener('touchend', (e) => {
    const endX = e.changedTouches[0].clientX;
    if (startX - endX > 50) {
      showNextImage();
    } else if (endX - startX > 50) {
      showPrevImage();
    }
  }, { passive: true });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });
}

function setupKeyboardNavigation() {
  document.addEventListener('keydown', (event) => {
    if (!isLightboxOpen()) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showNextImage();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPrevImage();
    } else if (event.key === 'Escape') {
      closeLightbox();
    }
  });
}

// ============================================================================
// GALLERY
// ============================================================================

const UNDATED_YEAR_LABEL = 'Memories';

function renderJsonGallery(photoAlbum, scriptId) {
  const dataElement = document.getElementById(scriptId);
  if (!dataElement) {
    console.error(`Gallery JSON element not found: ${scriptId}`);
    return;
  }

  let galleryItems;
  try {
    const parsedData = JSON.parse(dataElement.textContent);
    galleryItems = normalizeGalleryItems(parsedData);
  } catch (error) {
    console.error('Failed to parse gallery JSON.', error);
    return;
  }

  if (!Array.isArray(galleryItems) || galleryItems.length === 0) {
    console.error('Gallery JSON does not contain any images.');
    return;
  }

  renderGalleryCards(photoAlbum, galleryItems);
}

async function renderGalleryFromFile(photoAlbum, galleryId) {
  try {
    const response = await fetch('./data/galleries.json');
    if (!response.ok) throw new Error(`Failed to load galleries: ${response.status}`);
    
    const data = await response.json();
    const galleryData = data.galleries[galleryId];
    
    if (!galleryData) {
      console.error(`Gallery not found: ${galleryId}`);
      return;
    }

    const galleryItems = normalizeGalleryItems(galleryData);
    renderGalleryCards(photoAlbum, galleryItems);
  } catch (error) {
    console.error('Failed to load gallery from file:', error);
  }
}

async function renderGalleryByYear(photoAlbum, jsonUrl) {
  let parsedData;

  try {
    const response = await fetch(jsonUrl, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    parsedData = await response.json();
  } catch (error) {
    console.error(`Failed to load gallery data from ${jsonUrl}.`, error);
    return;
  }

  const galleryItems = normalizeGalleryItems(parsedData);

  if (galleryItems.length === 0) {
    console.error('Gallery JSON does not contain any images.');
    return;
  }

  const groups = groupItemsByYear(galleryItems);
  const years = sortYearKeys(Object.keys(groups));
  photoAlbum.innerHTML = '';
  photoAlbum.classList.add('is-grouped');
  photoAlbum.appendChild(buildYearFilterBar(years, photoAlbum));

  let renderIndex = 0;

  years.forEach((year) => {
    const section = document.createElement('section');
    section.className = 'gallery-year';
    section.dataset.year = year;

    const heading = document.createElement('h2');
    heading.className = 'gallery-year-title';
    heading.textContent = year;

    const yearAlbum = document.createElement('div');
    yearAlbum.className = 'photo-album gallery-year-grid';

    groups[year].forEach((item) => {
      yearAlbum.appendChild(buildGalleryCard(item, renderIndex));
      renderIndex += 1;
    });

    section.appendChild(heading);
    section.appendChild(yearAlbum);
    photoAlbum.appendChild(section);
  });

  images = Array.from(document.querySelectorAll('.photo-album img'));
}

function renderGalleryCards(photoAlbum, galleryItems) {
  photoAlbum.innerHTML = '';
  galleryItems.forEach((item, index) => {
    photoAlbum.appendChild(buildGalleryCard(item, index));
  });
}

function buildGalleryCard(item, index) {
  const image = document.createElement('img');
  const fullUrl = item.full || item.src || item.thumb;
  const thumbUrl = item.thumb || item.src || item.full;
  image.src = item.thumb || item.src || item.full;
  image.alt = item.alt || `Gallery image ${index + 1}`;
  image.loading = index < 4 ? 'eager' : 'lazy';
  image.fetchPriority = index === 0 ? 'high' : 'auto';
  image.decoding = 'async';
  image.dataset.index = String(index);
  image.dataset.full = fullUrl;

  if (item.width) image.width = item.width;
  if (item.height) image.height = item.height;

  image.addEventListener('click', () => enlargeImage(image));
  image.addEventListener('pointerenter', () => preloadImage(image.dataset.full));
  image.addEventListener('touchstart', () => preloadImage(image.dataset.full), { passive: true, once: true });

  const mediaWrapper = document.createElement('div');
  mediaWrapper.className = 'gallery-card';
  mediaWrapper.appendChild(buildFavoriteButton({
    full: fullUrl,
    thumb: thumbUrl,
    alt: image.alt,
  }));

  if (item.thumbWebp) {
    const picture = document.createElement('picture');
    const webpSource = document.createElement('source');
    webpSource.type = 'image/webp';
    webpSource.srcset = item.thumbWebp;
    picture.appendChild(webpSource);
    picture.appendChild(image);
    mediaWrapper.appendChild(picture);
  } else {
    mediaWrapper.appendChild(image);
  }

  return mediaWrapper;
}

function buildYearFilterBar(years, photoAlbum) {
  const bar = document.createElement('div');
  bar.className = 'filter-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Filter photos by year');

  const buttons = ['All', ...years].map((label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-btn';
    button.textContent = label;
    button.dataset.year = label;
    button.setAttribute('aria-pressed', 'false');

    button.addEventListener('click', () => {
      applyYearFilter(photoAlbum, label);
      buttons.forEach((other) => {
        const active = other === button;
        other.classList.toggle('active-filter', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });

    bar.appendChild(button);
    return button;
  });

  buttons[0].classList.add('active-filter');
  buttons[0].setAttribute('aria-pressed', 'true');

  return bar;
}

function applyYearFilter(photoAlbum, year) {
  photoAlbum.querySelectorAll('.gallery-year').forEach((section) => {
    section.hidden = year !== 'All' && section.dataset.year !== year;
  });
}

function groupItemsByYear(galleryItems) {
  return galleryItems.reduce((groups, item) => {
    const year = getYearLabel(item.date);
    (groups[year] = groups[year] || []).push(item);
    return groups;
  }, {});
}

function getYearLabel(isoDate) {
  if (typeof isoDate !== 'string' || isoDate.trim() === '') {
    return UNDATED_YEAR_LABEL;
  }
  const parsed = new Date(isoDate);
  return Number.isNaN(parsed.getTime()) ? UNDATED_YEAR_LABEL : String(parsed.getFullYear());
}

function sortYearKeys(years) {
  const numericYears = years
    .filter((year) => year !== UNDATED_YEAR_LABEL)
    .sort((a, b) => Number(b) - Number(a));

  return years.includes(UNDATED_YEAR_LABEL)
    ? [...numericYears, UNDATED_YEAR_LABEL]
    : numericYears;
}

function normalizeGalleryItems(parsedData) {
  const galleryItems = Array.isArray(parsedData) ? parsedData : parsedData.images;

  if (!Array.isArray(galleryItems)) {
    return [];
  }

  const basePath = typeof parsedData?.basePath === 'string'
    ? parsedData.basePath.replace(/\/$/, '')
    : '';
  const thumbsPath = typeof parsedData?.thumbsPath === 'string'
    ? parsedData.thumbsPath.replace(/\/$/, '')
    : (basePath ? `${basePath}/thumbs` : '');
  const altPrefix = typeof parsedData?.altPrefix === 'string'
    ? parsedData.altPrefix
    : 'Gallery image';

  return galleryItems
    .map((item, index) => normalizeGalleryItem(item, index, basePath, thumbsPath, altPrefix))
    .filter(Boolean);
}

function normalizeGalleryItem(item, index, basePath, thumbsPath, altPrefix) {
  if (typeof item === 'string') {
    return {
      thumb: thumbsPath ? `${thumbsPath}/${item}` : item,
      full: basePath ? `${basePath}/${item}` : item,
      alt: `${altPrefix} ${index + 1}`,
    };
  }

  if (!item || typeof item !== 'object') {
    return null;
  }

  if (typeof item.path === 'string' && typeof item.filename === 'string') {
    return {
      ...item,
      thumb: item.thumb || item.path,
      full: item.full || item.path,
      alt: item.alt || `${altPrefix} ${index + 1}`,
    };
  }

  if (typeof item.file === 'string') {
    return {
      ...item,
      thumb: item.thumb || (thumbsPath ? `${thumbsPath}/${item.file}` : item.file),
      full: item.full || (basePath ? `${basePath}/${item.file}` : item.file),
      alt: item.alt || `${altPrefix} ${index + 1}`,
    };
  }

  return item;
}

// ============================================================================
// UTILITIES & FAVORITES UI
// ============================================================================

function buildFavoriteEntry(imageData) {
  const { full, thumb, alt } = imageData;
  const id = generateFavoriteId(full);
  return { id, full, thumb, alt };
}

function generateFavoriteId(url) {
  if (!url) return `fav-${Date.now()}-${Math.random()}`;
  return `fav-${url.replace(/[^a-z0-9]/gi, '-')}`;
}

function buildFavoriteButton(entry) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'favorite-toggle';
  button.title = 'Add to favorites';
  button.innerHTML = '&#9825;';

  const syncState = () => {
    const active = favorites.has(entry.id);
    button.classList.toggle('is-active', active);
    button.innerHTML = active ? '&#9829;' : '&#9825;';
    button.title = active ? 'Remove from favorites' : 'Add to favorites';
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  };

  syncState();

  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    favorites.toggle(entry);
    syncState();
  });

  return button;
}

function renderFavoritesGallery(container) {
  const favList = favorites.getAll();
  const emptyState = document.getElementById('favorites-empty');
  const clearButton = document.getElementById('clear-favorites');

  container.innerHTML = '';

  if (favList.length === 0) {
    if (emptyState) emptyState.hidden = false;
    if (clearButton) clearButton.disabled = true;
    return;
  }

  if (emptyState) emptyState.hidden = true;
  if (clearButton) clearButton.disabled = false;

  favList.forEach((favorite, index) => {
    const card = document.createElement('div');
    card.className = 'gallery-card';

    const image = document.createElement('img');
    image.src = favorite.thumb || favorite.full;
    image.alt = favorite.alt || `Favorite image ${index + 1}`;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.dataset.index = String(index);
    image.dataset.full = favorite.full;
    image.addEventListener('click', () => enlargeImage(image));

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'favorite-toggle is-active';
    removeButton.title = 'Remove from favorites';
    removeButton.setAttribute('aria-pressed', 'true');
    removeButton.innerHTML = '&#9829;';
    removeButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      favorites.removeById(favorite.id);
      renderFavoritesGallery(container);
      images = Array.from(document.querySelectorAll('.photo-album img'));
    });

    card.appendChild(removeButton);
    card.appendChild(image);
    container.appendChild(card);
  });
}

// ============================================================================
// APPLICATION INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
  // Build and setup navigation
  await buildNav();
  setupMobileYearMenus();

  // Handle gallery rendering
  const photoAlbum = document.querySelector('.photo-album');
  const favoritesAlbum = document.getElementById('favorites-album');
  const clearFavoritesButton = document.getElementById('clear-favorites');

  if (favoritesAlbum) {
    renderFavoritesGallery(favoritesAlbum);
  } else if (photoAlbum && photoAlbum.dataset.galleryJson) {
    renderJsonGallery(photoAlbum, photoAlbum.dataset.galleryJson);
  } else if (photoAlbum && photoAlbum.dataset.galleryId) {
    await renderGalleryFromFile(photoAlbum, photoAlbum.dataset.galleryId);
  } else if (photoAlbum && photoAlbum.dataset.gallerySrc !== undefined) {
    await renderGalleryByYear(photoAlbum, photoAlbum.dataset.gallerySrc || 'data/photos.json');
  }

  if (clearFavoritesButton) {
    clearFavoritesButton.addEventListener('click', () => {
      favorites.clear();
      if (favoritesAlbum) {
        renderFavoritesGallery(favoritesAlbum);
        images = Array.from(document.querySelectorAll('.photo-album img'));
      }
    });
  }

  images = Array.from(document.querySelectorAll('.photo-album img'));

  if (images.length === 0 && (photoAlbum || favoritesAlbum)) {
    console.warn('No images found in the gallery. Check your HTML structure.');
  }

  setupLightbox();
  setupKeyboardNavigation();
});
