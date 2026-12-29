// Helper umum untuk manajemen sesi login dan navbar Gate-IN

const NAV_STORAGE_KEY = 'gatein_nav_prev';

function apiUrl(endpoint) {
  const isLocalHost = ['localhost', '127.0.0.1', ''].includes(window.location.hostname);
  const isStaticPreview =
    window.location.protocol === 'file:' ||
    (isLocalHost && window.location.port !== '3000');
  return isStaticPreview ? `http://localhost:3000${endpoint}` : endpoint;
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem('gatein_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setCurrentUser(user) {
  localStorage.setItem('gatein_user', JSON.stringify(user));
}

function logoutUser() {
  localStorage.removeItem('gatein_user');
  window.location.href = 'login.html';
}

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(Number(angka) || 0);
}

function getNavLinkMetrics(linkEl) {
  if (!linkEl) return null;
  const itemEl = linkEl.closest('.nav-item') || linkEl;
  return {
    left: itemEl.offsetLeft + linkEl.offsetLeft,
    top: itemEl.offsetTop + linkEl.offsetTop,
    width: linkEl.offsetWidth,
    height: linkEl.offsetHeight
  };
}

function applySliderBox(slider, box, instant = false) {
  if (!slider || !box || box.width === 0) return;
  if (instant) {
    slider.style.transition = 'none';
  }
  slider.style.left = `${box.left}px`;
  slider.style.top = `${box.top}px`;
  slider.style.width = `${box.width}px`;
  slider.style.height = `${box.height}px`;
  slider.classList.add('is-visible');
  if (instant) {
    void slider.offsetWidth;
    slider.style.transition = '';
  }
}

function saveNavState(page, box) {
  if (!box) return;
  try {
    sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify({ page, ...box }));
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

function readPrevNavState() {
  try {
    const raw = sessionStorage.getItem(NAV_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function renderNavbar(activePage) {
  const navContainer = document.getElementById('navbarNav');
  if (!navContainer) return;

  const user = getCurrentUser();

  const navItems = [
    { page: 'index', href: 'index.html', icon: 'bi-house-door', label: 'Halaman Utama' },
    { page: 'detail', href: 'detail.html', icon: 'bi-journal-text', label: 'Detail Informasi' }
  ];

  if (user) {
    navItems.push({
      page: 'beranda',
      href: 'beranda.html',
      icon: 'bi-speedometer2',
      label: 'Beranda'
    });
  }

  const itemsHtml = navItems
    .map((item) => {
      const isActive = activePage === item.page;
      return `
        <li class="nav-item">
          <a class="nav-link ${isActive ? 'active' : ''}" href="${item.href}" data-page="${item.page}">
            <i class="bi ${item.icon} me-1"></i>${item.label}
          </a>
        </li>
      `;
    })
    .join('');

  let menuHtml = `
    <ul class="navbar-nav navbar-nav-sliding me-auto mb-2 mb-lg-0">
      <span class="nav-highlight-slider" aria-hidden="true"></span>
      ${itemsHtml}
    </ul>
  `;

  if (user) {
    menuHtml += `
      <div class="d-flex align-items-center gap-2">
        <span class="navbar-text text-white small me-1">
          <i class="bi bi-person-circle me-1"></i>Halo, <strong>${escapeHtml(user.nama)}</strong>
        </span>
        <button type="button" class="btn btn-outline-light btn-sm" onclick="logoutUser()">
          <i class="bi bi-box-arrow-right me-1"></i>Logout
        </button>
      </div>
    `;
  } else {
    menuHtml += `
      <div class="d-flex align-items-center gap-2 ms-auto">
        <a href="login.html" class="btn ${activePage === 'login' ? 'btn-light text-primary fw-semibold' : 'btn-outline-light'} btn-sm">
          <i class="bi bi-box-arrow-in-right me-1"></i>Login
        </a>
        <span class="text-white-50 small">atau</span>
        <a href="register.html" class="btn btn-warning btn-sm ${activePage === 'register' ? 'fw-bold shadow-sm' : 'fw-semibold'}">
          <i class="bi bi-person-plus me-1"></i>Register
        </a>
      </div>
    `;
  }

  navContainer.innerHTML = menuHtml;
  initSlidingNavbar(navContainer, activePage);
}

function initSlidingNavbar(navContainer, activePage) {
  const navList = navContainer.querySelector('.navbar-nav-sliding');
  const slider = navContainer.querySelector('.nav-highlight-slider');
  const activeLink = navContainer.querySelector(`.nav-link[data-page="${activePage}"]`);
  const allLinks = navContainer.querySelectorAll('.nav-link');

  if (!navList || !slider) return;

  const positionToActive = (animateFromPrev = false) => {
    if (!activeLink) {
      slider.classList.remove('is-visible');
      return;
    }

    const targetBox = getNavLinkMetrics(activeLink);
    if (!targetBox || targetBox.width === 0) return;

    const prev = readPrevNavState();
    if (animateFromPrev && prev && prev.page !== activePage && prev.width > 0) {
      applySliderBox(slider, prev, true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          applySliderBox(slider, targetBox, false);
          saveNavState(activePage, targetBox);
        });
      });
    } else {
      applySliderBox(slider, targetBox, true);
      saveNavState(activePage, targetBox);
    }
  };

  requestAnimationFrame(() => positionToActive(true));

  allLinks.forEach((link) => {
    link.addEventListener('mouseenter', () => {
      const hoverBox = getNavLinkMetrics(link);
      applySliderBox(slider, hoverBox, false);
    });

    link.addEventListener('click', () => {
      if (activeLink) {
        saveNavState(activePage, getNavLinkMetrics(activeLink));
      }
      const clickedBox = getNavLinkMetrics(link);
      applySliderBox(slider, clickedBox, false);
    });
  });

  navList.addEventListener('mouseleave', () => {
    if (activeLink) {
      applySliderBox(slider, getNavLinkMetrics(activeLink), false);
    } else {
      slider.classList.remove('is-visible');
    }
  });

  window.addEventListener('resize', () => {
    if (!activeLink) return;
    const activeBox = getNavLinkMetrics(activeLink);
    applySliderBox(slider, activeBox, true);
    saveNavState(activePage, activeBox);
  });

  const collapseEl = document.getElementById('navbarNav');
  if (collapseEl) {
    collapseEl.addEventListener('shown.bs.collapse', () => {
      if (!activeLink) return;
      const activeBox = getNavLinkMetrics(activeLink);
      applySliderBox(slider, activeBox, true);
    });
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}
