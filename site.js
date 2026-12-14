const root = document.documentElement;
const languageButton = document.querySelector('.language');
const themeButton = document.querySelector('.theme');
const pageLinks = Array.from(document.querySelectorAll('a[data-page]'));
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const supportsNativeTransition = /^https?:$/.test(location.protocol) && 'onpageswap' in window &&
  'CSSViewTransitionRule' in window;

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing and local file policies can disable storage.
  }
}

function applyLanguage() {
  const english = root.lang === 'en';
  document.title = english ? document.body.dataset.titleEn : document.body.dataset.titleZh;
  languageButton.setAttribute('aria-label', english ? '切换到中文' : 'Switch to English');
  languageButton.lang = english ? 'zh-CN' : 'en';
  for (const link of pageLinks) {
    const url = new URL(link.href);
    url.searchParams.set('lang', root.lang);
    link.href = url.href;
  }
}

languageButton.addEventListener('click', () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  const url = new URL(location.href);
  url.searchParams.set('lang', root.lang);
  history.replaceState(history.state, '', url);
  savePreference('personal-site-language', root.lang);
  applyLanguage();
});

function syncTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
  themeButton.setAttribute('aria-pressed', String(dark));
}

themeButton.addEventListener('click', () => {
  const theme = themeButton.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  root.dataset.theme = theme;
  savePreference('academic-homepage-theme', theme);
  syncTheme();
});

if (!supportsNativeTransition) {
  root.classList.add('fallback-transition');
  let leaving = false;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-page]');
    if (!link || event.defaultPrevented || reducedMotion.matches || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (new URL(link.href).pathname === location.pathname) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    root.classList.add('page-leaving');
    window.setTimeout(() => location.assign(link.href), 115);
  });
  window.addEventListener('pageshow', () => {
    leaving = false;
    root.classList.remove('page-leaving');
  });
}

const chapters = document.querySelectorAll('.chapter');
const previewButton = document.querySelector('.preview-transition');
const slideshow = root.classList.contains('slideshow');

if (slideshow) {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const menu = Array.from(document.querySelectorAll('[data-slide]'));
  const header = document.querySelector('.header');
  let headerHeight = 0;
  let wheelLockedUntil = 0;
  let updateQueued = false;

  function currentSlideIndex() {
    const center = (innerHeight + headerHeight) / 2;
    return slides.findIndex(slide => {
      const bounds = slide.getBoundingClientRect();
      return bounds.top <= center && bounds.bottom > center;
    });
  }

  function updateMenu() {
    const slide = slides[currentSlideIndex()];
    for (const item of menu) {
      if (item.hash === `#${slide?.id}`) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    }
  }

  function updateHeaderHeight() {
    headerHeight = header.offsetHeight;
    root.style.setProperty('--header-height', `${headerHeight}px`);
    updateMenu();
  }

  function step(direction, event) {
    const index = currentSlideIndex();
    const destination = slides[index + direction];
    if (!destination || index < 0) return;
    const bounds = slides[index].getBoundingClientRect();
    const alreadyAtEdge = direction > 0 ? bounds.bottom <= innerHeight + 2 : bounds.top >= headerHeight - 2;
    if (!alreadyAtEdge) return;
    event.preventDefault();
    window.scrollTo({
      top: scrollY + destination.getBoundingClientRect().top - headerHeight,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
    return true;
  }

  window.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.cancelable || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const now = performance.now();
    if (now < wheelLockedUntil) {
      event.preventDefault();
      wheelLockedUntil = Math.max(wheelLockedUntil, now + 190);
      return;
    }
    if (step(Math.sign(event.deltaY), event)) wheelLockedUntil = now + 480;
  }, { passive: false });

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest('input, textarea, select, [contenteditable]')) return;
    const direction = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[event.key];
    if (!direction) return;
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    step(direction, event);
  });

  window.addEventListener('scroll', () => {
    if (updateQueued) return;
    updateQueued = true;
    requestAnimationFrame(() => {
      updateMenu();
      updateQueued = false;
    });
  }, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(updateHeaderHeight).observe(header);
  window.addEventListener('resize', updateHeaderHeight);
  updateHeaderHeight();
}

if (chapters.length && 'IntersectionObserver' in window) {
  window.addEventListener('scroll', () => {
    const triggerInset = Math.round(innerHeight * .26);
    const chapterObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('entering', entry.isIntersecting && !reducedMotion.matches);
      }
    }, { rootMargin: `0px 0px -${triggerInset}px 0px` });
    chapters.forEach(chapter => chapterObserver.observe(chapter));
  }, { once: true, passive: true });
}

if (previewButton) {
  const firstChapter = chapters[0];
  previewButton.hidden = false;
  previewButton.addEventListener('click', () => {
    firstChapter.classList.remove('entering', 'previewing');
    firstChapter.scrollIntoView({ behavior: 'instant' });
    firstChapter.focus({ preventScroll: true });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      firstChapter.classList.add('previewing');
    }));
  });
  firstChapter.addEventListener('animationend', event => {
    if (event.target.classList.contains('chapter-entries') && event.animationName === 'chapter-reveal') {
      firstChapter.classList.remove('previewing');
    }
  });
}

systemTheme.addEventListener('change', syncTheme);
applyLanguage();
syncTheme();
document.querySelector('.controls').hidden = false;
