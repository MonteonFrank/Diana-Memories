let currentIndex = 0;
let images = [];
const preloadedImageUrls = new Set();
const FAVORITES_STORAGE_KEY = 'dianaMemoriesFavoritesV1';
const PHOTOS_JSON_URL = 'data/photos.json';
const UNDATED_YEAR_LABEL = 'Memories';

document.addEventListener('DOMContentLoaded', () => {
  buildNav();
  const photoAlbum = document.querySelector('.photo-album');
  const favoritesAlbum = document.getElementById('favorites-album');
  const clearFavoritesButton = document.getElementById('clear-favorites');
  setupMobileYearMenus();

  if (favoritesAlbum) {
    renderFavoritesGallery(favoritesAlbum);
  } else if (photoAlbum && photoAlbum.dataset.galleryJson) {
    renderJsonGallery(photoAlbum, photoAlbum.dataset.galleryJson);
  } else if (photoAlbum && photoAlbum.dataset.gallerySrc !== undefined) {
    renderGalleryByYear(photoAlbum, photoAlbum.dataset.gallerySrc || PHOTOS_JSON_URL);
  }

  if (clearFavoritesButton) {
    clearFavoritesButton.addEventListener('click', () => {
      clearFavorites();
      if (favoritesAlbum) {
        renderFavoritesGallery(favoritesAlbum);
        images = Array.from(document.querySelectorAll('.photo-album img'));
      }
    });
  }

  images = Array.from(document.querySelectorAll('.photo-album img'));

  if (images.length === 0 && (photoAlbum || favoritesAlbum)) {
    console.error('No images found in the gallery. Check your HTML structure.');
  }

  const lightbox = document.getElementById('lightbox');
  // Register swipe listeners once at startup instead of on every lightbox open.
  if (lightbox) {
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
  }

  // Desktop keyboard navigation only while lightbox is open.
  document.addEventListener('keydown', (event) => {
    if (!isLightboxOpen()) {
      return;
    }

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
});

function buildNav() {
  const placeholder = document.getElementById('site-nav');
  if (!placeholder) return;

  placeholder.outerHTML = `<div>
    <ul class="nav">
      <li class="nav-item"><a class="nav-link" href="index.html">Main Page</a></li>
      <li class="nav-item"><a class="nav-link" href="favorites.html">Favorites</a></li>
      <li class="nav-item"><a class="nav-link" href="letters-to-diana.html">Life Notes</a></li>
      <li class="nav-item"><a class="nav-link" href="video-memories.html">Videos</a></li>
      <li class="nav-item nav-item-year">
        <button class="nav-link nav-link-year" type="button" aria-haspopup="true">2023</button>
        <ul class="nav-year-menu">
          <li><a class="nav-link nav-year-link" href="new-born.html">New Born</a></li>
          <li><a class="nav-link nav-year-link" href="christmas-album.html">Christmas 2023</a></li>
          <li><a class="nav-link nav-year-link" href="memories-2023.html">Memories 2023</a></li>
        </ul>
      </li>
      <li class="nav-item nav-item-year">
        <button class="nav-link nav-link-year" type="button" aria-haspopup="true">2024</button>
        <ul class="nav-year-menu">
          <li><a class="nav-link nav-year-link" href="baptism.html">Baptism</a></li>
          <li><a class="nav-link nav-year-link" href="birthday.html">1st Birthday</a></li>
          <li><a class="nav-link nav-year-link" href="monthbymonth.html">Month by Month</a></li>
          <li><a class="nav-link nav-year-link" href="sessioncousins.html">Session with Cousins</a></li>
          <li><a class="nav-link nav-year-link" href="christmas2-album.html">Christmas 2024</a></li>
        </ul>
      </li>
      <li class="nav-item nav-item-year">
        <button class="nav-link nav-link-year" type="button" aria-haspopup="true">2025</button>
        <ul class="nav-year-menu">
          <li><a class="nav-link nav-year-link" href="beach-trip-2025.html">1st Beach Trip</a></li>
          <li><a class="nav-link nav-year-link" href="two-years-old.html">2 years old!</a></li>
          <li><a class="nav-link nav-year-link" href="second-birthday-2025.html">2nd Birthday Party</a></li>
          <li><a class="nav-link nav-year-link" href="christmas-2025.html">Christmas 2025</a></li>
          <li><a class="nav-link nav-year-link" href="happy-moments-2025.html">Happy Moments 2025</a></li>
        </ul>
      </li>
    </ul>
  </div>`;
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
    if (!firstItem) {
      return;
    }

    const firstButton = firstItem.querySelector('.nav-link-year');
    firstItem.classList.add('is-open');
    if (firstButton) {
      firstButton.setAttribute('aria-expanded', 'true');
    }
  };

  yearItems.forEach((item) => {
    const button = item.querySelector('.nav-link-year');

    if (!button) {
      return;
    }

    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', (event) => {
      if (!mobileQuery.matches) {
        return;
      }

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

function isLightboxOpen() {
  const lightbox = document.getElementById('lightbox');
  return Boolean(lightbox && getComputedStyle(lightbox).display !== 'none');
}

function injectDesktopHint(lightbox) {
  if (!lightbox || lightbox.querySelector('.lightbox-hint')) {
    return;
  }

  const hint = document.createElement('p');
  hint.className = 'lightbox-hint';
  hint.textContent = 'Use Left and Right arrows to navigate. Press Esc to close.';
  lightbox.appendChild(hint);
}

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

  if (item.width) {
    image.width = item.width;
  }

  if (item.height) {
    image.height = item.height;
  }

  image.addEventListener('click', () => enlargeImage(image));
  image.addEventListener('pointerenter', () => preloadImage(image.dataset.full));
  image.addEventListener('touchstart', () => preloadImage(image.dataset.full), { passive: true, once: true });

  const favoriteEntry = buildFavoriteEntry({
    full: fullUrl,
    thumb: thumbUrl,
    alt: image.alt,
  });

  const mediaWrapper = document.createElement('div');
  mediaWrapper.className = 'gallery-card';
  mediaWrapper.appendChild(buildFavoriteButton(favoriteEntry));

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

  // Lightbox navigation relies on a flat, in-render-order list of images.
  images = Array.from(document.querySelectorAll('.photo-album img'));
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

  // Schema produced by sync_photos.py: { filename, path, date }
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

function buildFavoriteButton(entry) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'favorite-toggle';
  button.title = 'Add to favorites';
  button.innerHTML = '&#9825;';

  const syncState = () => {
    const active = isFavorite(entry.id);
    button.classList.toggle('is-active', active);
    button.innerHTML = active ? '&#9829;' : '&#9825;';
    button.title = active ? 'Remove from favorites' : 'Add to favorites';
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  };

  syncState();

  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleFavorite(entry);
    syncState();
  });

  return button;
}

function renderFavoritesGallery(container) {
  const favorites = getFavorites();
  const emptyState = document.getElementById('favorites-empty');
  const clearButton = document.getElementById('clear-favorites');

  container.innerHTML = '';

  if (favorites.length === 0) {
    if (emptyState) {
      emptyState.hidden = false;
    }
    if (clearButton) {
      clearButton.disabled = true;
    }
    return;
  }

  if (emptyState) {
    emptyState.hidden = true;
  }
  if (clearButton) {
    clearButton.disabled = false;
  }

  favorites.forEach((favorite, index) => {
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
      removeFavoriteById(favorite.id);
      renderFavoritesGallery(container);
      images = Array.from(document.querySelectorAll('.photo-album img'));
    });

    card.appendChild(removeButton);
    card.appendChild(image);
    container.appendChild(card);
  });
}

function buildFavoriteEntry(imageMeta) {
  const albumTitle = document.querySelector('.header h1')?.textContent?.trim() || document.title;
  const full = toAbsoluteUrl(imageMeta.full);
  const thumb = toAbsoluteUrl(imageMeta.thumb || imageMeta.full);

  return {
    id: full,
    full,
    thumb,
    alt: imageMeta.alt || 'Favorite image',
    albumTitle,
    sourcePage: window.location.pathname,
    addedAt: Date.now(),
  };
}

function toAbsoluteUrl(path) {
  try {
    return new URL(path, window.location.href).href;
  } catch (_error) {
    return path;
  }
}

function getFavorites() {
  let parsed;
  try {
    parsed = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]');
  } catch (_error) {
    parsed = [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter((item) => item && typeof item.id === 'string' && typeof item.full === 'string');
}

function saveFavorites(favorites) {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
}

function isFavorite(id) {
  return getFavorites().some((favorite) => favorite.id === id);
}

function toggleFavorite(entry) {
  const favorites = getFavorites();
  const index = favorites.findIndex((favorite) => favorite.id === entry.id);

  if (index >= 0) {
    favorites.splice(index, 1);
  } else {
    favorites.unshift(entry);
  }

  saveFavorites(favorites);
}

function removeFavoriteById(id) {
  const favorites = getFavorites().filter((favorite) => favorite.id !== id);
  saveFavorites(favorites);
}

function clearFavorites() {
  saveFavorites([]);
}

function enlargeImage(imgElement) {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');

  if (!imgElement || !imgElement.hasAttribute('data-index')) {
    console.error('Invalid image element or missing data-index attribute.');
    return;
  }

  currentIndex = parseInt(imgElement.getAttribute('data-index'), 10);

  if (isNaN(currentIndex) || currentIndex < 0 || currentIndex >= images.length) {
    console.error('Invalid index detected. Check your data-index values.');
    return;
  }

  lightboxImg.src = images[currentIndex].dataset.full || images[currentIndex].src;
  lightbox.style.display = 'flex';
  preloadAdjacentImages();
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  lightbox.style.display = 'none';
  lightboxImg.removeAttribute('src');
}

function showNextImage() {
  currentIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0;
  updateLightboxImage();
}

function showPrevImage() {
  currentIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1;
  updateLightboxImage();
}

function updateLightboxImage() {
  const activeImage = images[currentIndex];
  document.getElementById('lightbox-img').src = activeImage.dataset.full || activeImage.src;
  preloadAdjacentImages();
}

function preloadAdjacentImages() {
  if (images.length < 2) {
    return;
  }

  const nextIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0;
  const prevIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1;

  preloadImage(images[nextIndex].dataset.full || images[nextIndex].src);
  preloadImage(images[prevIndex].dataset.full || images[prevIndex].src);
}

function preloadImage(url) {
  if (!url || preloadedImageUrls.has(url)) {
    return;
  }

  const preloadedImage = new Image();
  preloadedImage.decoding = 'async';
  preloadedImage.src = url;
  preloadedImageUrls.add(url);
}
