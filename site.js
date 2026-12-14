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
const supportsScrollTimeline = CSS.supports('animation-timeline: view()') &&
  CSS.supports('view-timeline-name: --chapter');

if (chapters.length && !supportsScrollTimeline && 'IntersectionObserver' in window) {
  const chapterObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion.matches) entry.target.classList.add('entering');
      chapterObserver.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  chapters.forEach(chapter => chapterObserver.observe(chapter));
}

systemTheme.addEventListener('change', syncTheme);
applyLanguage();
syncTheme();
document.querySelector('.controls').hidden = false;
