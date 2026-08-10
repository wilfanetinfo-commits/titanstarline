// Applies saved dark-mode preference before first paint, so returning
// visitors don't see a flash of the light theme.
try {
  if (localStorage.getItem('titanstarline_theme') === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
} catch (e) {}
