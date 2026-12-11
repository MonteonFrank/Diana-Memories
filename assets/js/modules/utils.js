/**
 * Utility Functions
 * Common utility functions used across modules
 */

import { favorites } from './favorites.js';

/**
 * Build favorite button element
 */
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

/**
 * Build a favorite entry with unique ID
 */
function buildFavoriteEntry(imageData) {
  const { full, thumb, alt } = imageData;
  const id = generateFavoriteId(full);
  return {
    id,
    full,
    thumb,
    alt,
  };
}

/**
 * Generate unique ID for favorite entry
 */
function generateFavoriteId(url) {
  if (!url) return `fav-${Date.now()}-${Math.random()}`;
  return `fav-${url.replace(/[^a-z0-9]/gi, '-')}`;
}

/**
 * Render favorites gallery
 */
function renderFavoritesGallery(container) {
  const favList = favorites.getAll();
  const emptyState = document.getElementById('favorites-empty');
  const clearButton = document.getElementById('clear-favorites');

  container.innerHTML = '';

  if (favList.length === 0) {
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
    image.addEventListener('click', () => window.enlargeImage(image));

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
      window.updateImagesList && window.updateImagesList('.photo-album img');
    });

    card.appendChild(removeButton);
    card.appendChild(image);
    container.appendChild(card);
  });
}

export {
  buildFavoriteButton,
  buildFavoriteEntry,
  generateFavoriteId,
  renderFavoritesGallery,
};
