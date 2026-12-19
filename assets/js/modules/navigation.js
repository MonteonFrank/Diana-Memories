/**
 * Navigation Module
 * Handles navigation building and mobile menu interactions
 */

/**
 * Build navigation from config
 */
async function buildNav() {
  const placeholder = document.getElementById('site-nav');
  if (!placeholder) return;

  try {
    const response = await fetch('./data/nav-config.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Failed to load nav config: ${response.status}`);
    
    const config = await response.json();
    const navHtml = renderNav(config);
    placeholder.outerHTML = navHtml;
  } catch (error) {
    console.error('Failed to build navigation:', error);
  }
}

/**
 * Render navigation HTML from config
 */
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

/**
 * Setup mobile year menu interactions
 */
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

export { buildNav, setupMobileYearMenus };
