/* Tujuan modul
 * Menyesuaikan tombol tambah di navbar dengan halaman yang sedang dibuka.
 */
(function () {
  'use strict';
  const actions = {
    clips: ['Add clip', () => window.openClipEditor()],
    playlists: ['Add playlist', () => newPlaylist()],
    people: ['Add person', () => window.editFilmPerson()],
    history: ['Log watch', () => openLog()],
    reviews: ['Add entry', () => openLog()],
    calendar: ['Log watch', () => openLog()],
  };
  function updateHeaderAction() {
    const button = document.querySelector('.topactions > button.btn.primary');
    if (!button) return;
    const [label, action] = actions[page] || ['Add a film', () => openMovie()];
    button.removeAttribute('onclick');
    button.textContent = '＋ ' + label;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.onclick = () => action();
  }
  const previousRender = window.render;
  window.render = function () {
    const result = previousRender();
    updateHeaderAction();
    return result;
  };
  updateHeaderAction();
})();
