(() => {
  const button = document.getElementById('themeToggle');
  const apply = dark => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    button.textContent = dark ? '☀' : '☾';
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  };
  let dark = false;
  try { dark = localStorage.getItem('numen-theme') === 'dark'; } catch {}
  apply(dark);
  button.addEventListener('click', () => {
    dark = !dark; apply(dark);
    try { localStorage.setItem('numen-theme', dark ? 'dark' : 'light'); } catch {}
  });
})();
