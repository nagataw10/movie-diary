/* Tujuan modul
 * Menerapkan pilihan tema terang atau gelap.
 */
(function () {
  var KEY = 'movie-diary-theme',
    body = document.body,
    button = document.getElementById('themeToggle');
  function apply() {
    var mode = localStorage.getItem(KEY) || 'light';
    body.setAttribute('data-theme', mode);
    if (button) {
      var dark = mode === 'dark';
      button.textContent = dark ? '☀ Light' : '☾ Dark';
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.setAttribute('aria-pressed', String(dark));
    }
  }
  window.toggleMovieDiaryTheme = function () {
    localStorage.setItem(KEY, body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    apply();
  };
  apply();
})();
