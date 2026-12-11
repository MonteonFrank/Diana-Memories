/**
 * Favorites Manager
 * Handles all favorites-related state and operations with localStorage
 */

const FAVORITES_STORAGE_KEY = 'dianaMemoriesFavoritesV1';

class FavoritesManager {
  constructor() {
    this.storageKey = FAVORITES_STORAGE_KEY;
  }

  /**
   * Get all favorites from localStorage
   */
  getAll() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error('Failed to get favorites:', e);
      return [];
    }
  }

  /**
   * Check if an image is favorited
   */
  has(entryId) {
    const favorites = this.getAll();
    return favorites.some(fav => fav.id === entryId);
  }

  /**
   * Add image to favorites
   */
  add(entry) {
    const favorites = this.getAll();
    if (!favorites.some(fav => fav.id === entry.id)) {
      favorites.push(entry);
      this.save(favorites);
      return true;
    }
    return false;
  }

  /**
   * Remove image from favorites by ID
   */
  removeById(entryId) {
    const favorites = this.getAll().filter(fav => fav.id !== entryId);
    this.save(favorites);
  }

  /**
   * Toggle favorite status
   */
  toggle(entry) {
    if (this.has(entry.id)) {
      this.removeById(entry.id);
      return false;
    } else {
      this.add(entry);
      return true;
    }
  }

  /**
   * Clear all favorites
   */
  clear() {
    localStorage.removeItem(this.storageKey);
  }

  /**
   * Save favorites to localStorage
   */
  save(favorites) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(favorites));
    } catch (e) {
      console.error('Failed to save favorites:', e);
    }
  }
}

export const favorites = new FavoritesManager();
