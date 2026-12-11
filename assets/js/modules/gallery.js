/**
 * Gallery Module
 * Handles gallery rendering, normalization, and data loading
 */

const UNDATED_YEAR_LABEL = 'Memories';

/**
 * Render gallery from JSON data embedded in script tag
 */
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

/**
 * Load and render gallery from external JSON file
 */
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

/**
 * Render gallery by year from external JSON
 */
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
}

/**
 * Render gallery cards into container
 */
function renderGalleryCards(photoAlbum, galleryItems) {
  photoAlbum.innerHTML = '';

  galleryItems.forEach((item, index) => {
    photoAlbum.appendChild(buildGalleryCard(item, index));
  });
}

/**
 * Build a single gallery card
 */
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

  image.addEventListener('click', function() {
    window.enlargeImage(image);
  });
  image.addEventListener('pointerenter', () => window.preloadImage(image.dataset.full));
  image.addEventListener('touchstart', () => window.preloadImage(image.dataset.full), { passive: true, once: true });

  const mediaWrapper = document.createElement('div');
  mediaWrapper.className = 'gallery-card';
  mediaWrapper.appendChild(window.buildFavoriteButton({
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

/**
 * Build year filter bar
 */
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

/**
 * Apply year filter to gallery sections
 */
function applyYearFilter(photoAlbum, year) {
  photoAlbum.querySelectorAll('.gallery-year').forEach((section) => {
    section.hidden = year !== 'All' && section.dataset.year !== year;
  });
}

/**
 * Group gallery items by year
 */
function groupItemsByYear(galleryItems) {
  return galleryItems.reduce((groups, item) => {
    const year = getYearLabel(item.date);
    (groups[year] = groups[year] || []).push(item);
    return groups;
  }, {});
}

/**
 * Get year label from ISO date string
 */
function getYearLabel(isoDate) {
  if (typeof isoDate !== 'string' || isoDate.trim() === '') {
    return UNDATED_YEAR_LABEL;
  }

  const parsed = new Date(isoDate);
  return Number.isNaN(parsed.getTime()) ? UNDATED_YEAR_LABEL : String(parsed.getFullYear());
}

/**
 * Sort year keys chronologically
 */
function sortYearKeys(years) {
  const numericYears = years
    .filter((year) => year !== UNDATED_YEAR_LABEL)
    .sort((a, b) => Number(b) - Number(a));

  return years.includes(UNDATED_YEAR_LABEL)
    ? [...numericYears, UNDATED_YEAR_LABEL]
    : numericYears;
}

/**
 * Normalize gallery items from various formats
 */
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

/**
 * Normalize a single gallery item
 */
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

export {
  renderJsonGallery,
  renderGalleryFromFile,
  renderGalleryByYear,
  buildGalleryCard,
  buildYearFilterBar,
  applyYearFilter,
};
