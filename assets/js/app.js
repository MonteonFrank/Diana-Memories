/**
 * Diana Memories - Main Application
 * Orchestrates all modules: navigation, gallery, lightbox, favorites
 */

import { buildNav, setupMobileYearMenus } from './modules/navigation.js';
import {
  renderJsonGallery,
  renderGalleryFromFile,
  renderGalleryByYear,
} from './modules/gallery.js';
import {
  enlargeImage,
  closeLightbox,
  showNextImage,
  showPrevImage,
  setupLightbox,
  setupKeyboardNavigation,
  updateImagesList,
} from './modules/lightbox.js';
import { favorites } from './modules/favorites.js';
import {
  buildFavoriteButton,
  buildFavoriteEntry,
  renderFavoritesGallery,
} from './modules/utils.js';

// Export functions to window for inline event handlers
window.enlargeImage = enlargeImage;
window.closeLightbox = closeLightbox;
window.showNextImage = showNextImage;
window.showPrevImage = showPrevImage;
window.updateImagesList = updateImagesList;
window.buildFavoriteButton = buildFavoriteButton;
window.buildFavoriteEntry = buildFavoriteEntry;

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', async () => {
  // Build and setup navigation
  await buildNav();
  setupMobileYearMenus();

  // Handle gallery rendering
  const photoAlbum = document.querySelector('.photo-album');
  const favoritesAlbum = document.getElementById('favorites-album');
  const clearFavoritesButton = document.getElementById('clear-favorites');

  // Render favorites gallery if on favorites page
  if (favoritesAlbum) {
    renderFavoritesGallery(favoritesAlbum);
  }
  // Render album gallery from embedded JSON
  else if (photoAlbum && photoAlbum.dataset.galleryJson) {
    renderJsonGallery(photoAlbum, photoAlbum.dataset.galleryJson);
  }
  // Render album gallery from external JSON file
  else if (photoAlbum && photoAlbum.dataset.galleryId) {
    await renderGalleryFromFile(photoAlbum, photoAlbum.dataset.galleryId);
  }
  // Render grouped gallery by year
  else if (photoAlbum && photoAlbum.dataset.gallerySrc !== undefined) {
    await renderGalleryByYear(photoAlbum, photoAlbum.dataset.gallerySrc || 'data/photos.json');
  }

  // Setup clear favorites button
  if (clearFavoritesButton) {
    clearFavoritesButton.addEventListener('click', () => {
      favorites.clear();
      if (favoritesAlbum) {
        renderFavoritesGallery(favoritesAlbum);
        updateImagesList('.photo-album img');
      }
    });
  }

  // Setup lightbox
  setupLightbox('.photo-album img');
  setupKeyboardNavigation();
});
