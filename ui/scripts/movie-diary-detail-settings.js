/* Tujuan modul
 * Mengatur pilihan tema dan mode detail film.
 */
(function () {
  var KEY = 'movie-diary-detail-mode',
    THEME_KEY = 'movie-diary-theme';
  window.setMovieDiaryDetailMode = function (mode) {
    if (mode !== 'classic' && mode !== 'book') return;
    localStorage.setItem(KEY, mode);
    document.querySelectorAll('[data-setting-detail]').forEach(function (button) {
      button.classList.toggle('selected', button.dataset.settingDetail === mode);
    });
  };
  window.setMovieDiaryTheme = function (mode) {
    if (mode !== 'light' && mode !== 'dark') return;
    localStorage.setItem(THEME_KEY, mode);
    document.body.setAttribute('data-theme', mode);
    var toggle = document.getElementById('themeToggle');
    if (toggle) {
      var dark = mode === 'dark';
      toggle.textContent = dark ? '☀ Light' : '☾ Dark';
      toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      toggle.setAttribute('aria-pressed', String(dark));
    }
    document.querySelectorAll('[data-setting-theme]').forEach(function (button) {
      button.classList.toggle('selected', button.dataset.settingTheme === mode);
    });
  };
  window.openMovieDiarySettings = function () {
    var current = localStorage.getItem(KEY) || 'book',
      theme =
        localStorage.getItem(THEME_KEY) || document.body.getAttribute('data-theme') || 'light';
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Your preferences</span><h2 style="margin-top:5px">Settings</h2></div><button type="button" class="btn small" onclick="closeModal()" aria-label="Close settings">✕</button></div><div class="settings-body"><section class="settings-group"><div><h3>Appearance</h3><p>Choose the theme for your diary.</p></div><div class="settings-options"><button type="button" class="settings-choice ' +
        (theme === 'light' ? 'selected' : '') +
        '" data-setting-theme="light" onclick="setMovieDiaryTheme(\'light\')">☀ Light</button><button type="button" class="settings-choice ' +
        (theme === 'dark' ? 'selected' : '') +
        '" data-setting-theme="dark" onclick="setMovieDiaryTheme(\'dark\')">☾ Dark</button></div></section><section class="settings-group"><div><h3>Film detail view</h3><p>Choose how a film opens when you select it.</p></div><div class="settings-options"><button type="button" class="settings-choice ' +
        (current === 'classic' ? 'selected' : '') +
        '" data-setting-detail="classic" onclick="setMovieDiaryDetailMode(\'classic\')">▤ Classic details</button><button type="button" class="settings-choice ' +
        (current === 'book' ? 'selected' : '') +
        '" data-setting-detail="book" onclick="setMovieDiaryDetailMode(\'book\')">📖 Book pages</button></div></section><div class="modalfoot"><button type="button" class="btn primary" onclick="closeModal()">Done</button></div></div>',
    );
  };
})();
