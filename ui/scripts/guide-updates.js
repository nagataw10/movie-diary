/* Tujuan modul
 * Menambahkan penjelasan fitur ke panduan penggunaan.
 */
(function () {
  var originalHowTo = window.showHowTo;
  if (typeof originalHowTo !== 'function') return;
  window.showHowTo = function () {
    originalHowTo();
    var grid = document.querySelector('.howto-grid');
    if (!grid || grid.querySelector('[data-new-playlist-guide]')) return;
    var section = document.createElement('section');
    section.className = 'howto-section';
    section.dataset.newPlaylistGuide = '1';
    section.innerHTML =
      '<h3><span style="display:inline-block;padding:3px 8px;margin-right:5px;border-radius:99px;background:#ed7448;color:white;font:700 10px Arial;letter-spacing:.06em;vertical-align:middle">NEW!</span>Customize and share playlists</h3><p>Open a playlist and choose <b>Background</b> to set a color or use an image URL. To find an image, choose <b>Find an image on Google</b>, open an image result, copy its image address, and paste it into the URL field. Save your choice to update the playlist. Choose <b>Export image</b> to enter the name you want shown and download a PNG featuring the playlist title and films.</p>';
    grid.append(section);
  };
})();
