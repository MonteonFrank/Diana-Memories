/**
 * Lightbox Module
 * Handles image enlargement and lightbox/modal interactions
 */

let currentIndex = 0;
let images = [];
const preloadedImageUrls = new Set();

/**
 * Enlarge image in lightbox
 */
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

/**
 * Close lightbox
 */
function closeLightbox() {
  const lightbox = document.getElementById('lightbox');

  if (!lightbox) return;

  lightbox.style.display = 'none';
  document.body.style.overflow = '';
}

/**
 * Show next image in lightbox
 */
function showNextImage() {
  if (images.length === 0) return;

  currentIndex = (currentIndex + 1) % images.length;
  updateLightboxImage();
  preloadImage(getNextImageUrl());
}

/**
 * Show previous image in lightbox
 */
function showPrevImage() {
  if (images.length === 0) return;

  currentIndex = (currentIndex - 1 + images.length) % images.length;
  updateLightboxImage();
  preloadImage(getPrevImageUrl());
}

/**
 * Check if lightbox is currently open
 */
function isLightboxOpen() {
  const lightbox = document.getElementById('lightbox');
  return Boolean(lightbox && getComputedStyle(lightbox).display !== 'none');
}

/**
 * Update lightbox image display
 */
function updateLightboxImage() {
  const lightboxImg = document.getElementById('lightbox-img');
  if (!lightboxImg || !images[currentIndex]) return;

  const fullUrl = images[currentIndex].dataset.full || images[currentIndex].src;
  lightboxImg.src = fullUrl;
  lightboxImg.alt = images[currentIndex].alt;
}

/**
 * Get URL of next image
 */
function getNextImageUrl() {
  if (images.length === 0) return null;
  const nextIndex = (currentIndex + 1) % images.length;
  return images[nextIndex].dataset.full || images[nextIndex].src;
}

/**
 * Get URL of previous image
 */
function getPrevImageUrl() {
  if (images.length === 0) return null;
  const prevIndex = (currentIndex - 1 + images.length) % images.length;
  return images[prevIndex].dataset.full || images[prevIndex].src;
}

/**
 * Preload image to improve performance
 */
function preloadImage(imageUrl) {
  if (!imageUrl || preloadedImageUrls.has(imageUrl)) {
    return;
  }

  preloadedImageUrls.add(imageUrl);
  const img = new Image();
  img.src = imageUrl;
}

/**
 * Inject helpful desktop hint into lightbox
 */
function injectDesktopHint(lightbox) {
  if (!lightbox || lightbox.querySelector('.lightbox-hint')) {
    return;
  }

  const hint = document.createElement('p');
  hint.className = 'lightbox-hint';
  hint.textContent = 'Use Left and Right arrows to navigate. Press Esc to close.';
  lightbox.appendChild(hint);
}

/**
 * Setup lightbox interactions
 */
function setupLightbox(imageSelector = '.photo-album img') {
  images = Array.from(document.querySelectorAll(imageSelector));
  const lightbox = document.getElementById('lightbox');

  if (!lightbox || images.length === 0) {
    return;
  }

  injectDesktopHint(lightbox);

  // Touch/swipe navigation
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

  // Click to close
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });
}

/**
 * Setup keyboard navigation for lightbox
 */
function setupKeyboardNavigation() {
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
}

/**
 * Update images list (useful after dynamic content loading)
 */
function updateImagesList(imageSelector = '.photo-album img') {
  images = Array.from(document.querySelectorAll(imageSelector));
}

export {
  enlargeImage,
  closeLightbox,
  showNextImage,
  showPrevImage,
  isLightboxOpen,
  preloadImage,
  setupLightbox,
  setupKeyboardNavigation,
  updateImagesList,
};
