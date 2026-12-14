(() => {
  const root = document.documentElement;
  const language = new URL(location.href).searchParams.get('lang');
  try {
    const savedLanguage = localStorage.getItem('personal-site-language');
    if (savedLanguage === 'en' || savedLanguage === 'zh-CN') root.lang = savedLanguage;

    const theme = localStorage.getItem('academic-homepage-theme');
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  } catch {
    // The URL still carries the language when storage is unavailable.
  }
  if (language === 'en' || language === 'zh-CN') root.lang = language;
})();
