// Runs before first paint to avoid a theme flash. Kept as an external file so the CSP
// can forbid inline scripts. Keys/colors must match THEME_STORAGE_KEY,
// THEME_COLOR_LIGHT and THEME_COLOR_DARK in src/shared/pwa.ts (pinned by tests/pwa.test.ts).
(function () {
  try {
    var stored = localStorage.getItem('habit-tracker-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || (stored !== 'light' && prefersDark);
    if (isDark) document.documentElement.classList.add('dark');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#080e17' : '#f8fafc');
  } catch (e) {
    // Ignore storage access errors
  }
})();
