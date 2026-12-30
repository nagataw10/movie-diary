/* Tujuan modul
 * Melengkapi tampilan dan interaksi halaman Film People.
 */
(function () {
  var beforeOpen = openMovie;
  openMovie = function (id) {
    beforeOpen(id);
    var form = document.getElementById('movieForm'),
      layout = form && form.querySelector('.film-studio-layout'),
      aside = layout && layout.querySelector('.film-studio-aside'),
      main = layout && layout.querySelector('.film-studio-fields'),
      header = form && form.querySelector(':scope > .film-studio-top'),
      footer = form && form.querySelector(':scope > .modalfoot');
    if (!form || !layout || !aside || !main || !header || form.dataset.referenceLayoutFixed) return;
    form.dataset.referenceLayoutFixed = '1';
    main.prepend(header);
    if (footer) main.append(footer);
    function placeHeader() {
      if (!form.isConnected) return;
      if (window.matchMedia('(max-width:700px)').matches) {
        layout.insertBefore(header, aside);
      } else {
        main.prepend(header);
      }
    }
    placeHeader();
    var mq = window.matchMedia('(max-width:700px)'),
      onResize = function () {
        placeHeader();
      };
    if (mq.addEventListener) mq.addEventListener('change', onResize);
    else mq.addListener(onResize);
    var poster = form.elements.namedItem('posterUrl'),
      preview = form.querySelector('.film-studio-preview'),
      previewImage = preview && preview.querySelector('img'),
      fallback = preview && preview.querySelector('.film-studio-preview-fallback');
    function updatePoster() {
      if (!poster || !previewImage || !fallback) return;
      var url = poster.value.trim();
      if (!url) {
        previewImage.hidden = true;
        fallback.hidden = false;
        return;
      }
      previewImage.onload = function () {
        previewImage.hidden = false;
        fallback.hidden = true;
      };
      previewImage.onerror = function () {
        previewImage.hidden = true;
        fallback.hidden = false;
      };
      previewImage.hidden = false;
      previewImage.src = url;
    }
    if (poster) {
      poster.addEventListener('input', updatePoster);
      updatePoster();
    }
    var castPanel = form.querySelector('[data-panel=cast]');
    function refreshCastRows() {
      if (!castPanel) return;
      castPanel.querySelectorAll('.cast-editor-row').forEach(function (row) {
        var actor = row.querySelector('[data-actor]'),
          face = row.querySelector('[data-face-url]'),
          avatar = row.querySelector('.cast-row-avatar');
        if (!actor) return;
        var dl = form.querySelector('datalist');
        if (dl) actor.setAttribute('list', dl.id);
        if (!avatar) {
          avatar = document.createElement('div');
          avatar.className = 'cast-row-avatar';
          var order = row.querySelector('.cast-order');
          row.insertBefore(avatar, order || row.firstChild);
        }
        function initials() {
          return (actor.value || 'Cast')
            .split(/\\s+/)
            .slice(0, 2)
            .map(function (v) {
              return v.charAt(0);
            })
            .join('')
            .toUpperCase();
        }
        function drawFace() {
          var src = face ? face.value.trim() : '',
            label = initials();
          if (avatar.dataset.previewSrc === src) {
            if (!src && avatar.textContent !== label) avatar.textContent = label;
            return;
          }
          avatar.dataset.previewSrc = src;
          if (!src) {
            var oldImage = avatar.querySelector('img');
            if (oldImage) oldImage.remove();
            if (avatar.textContent !== label) avatar.textContent = label;
            return;
          }
          var image = new Image();
          image.onload = function () {
            if (avatar.dataset.previewSrc !== src) return;
            if (avatar.querySelector('img') && avatar.querySelector('img').src === image.src)
              return;
            avatar.replaceChildren(image);
          };
          image.onerror = function () {
            if (avatar.dataset.previewSrc === src && avatar.textContent !== label)
              avatar.textContent = label;
          };
          image.src = src;
        }
        if (face && !face.dataset.previewBound) {
          face.dataset.previewBound = '1';
          face.addEventListener('input', drawFace);
        }
        if (!actor.dataset.faceSuggestBound) {
          actor.dataset.faceSuggestBound = '1';
          actor.addEventListener('input', function () {
            var name = actor.value.trim().toLowerCase(),
              known = null;
            (db.people || []).some(function (p) {
              if (
                String(p.name || '')
                  .trim()
                  .toLowerCase() === name &&
                p.photo
              ) {
                known = p.photo;
                return true;
              }
              return false;
            });
            if (!known)
              db.movies.some(function (m) {
                return (m.castCredits || []).some(function (c) {
                  if (
                    String(c.name || '')
                      .trim()
                      .toLowerCase() === name &&
                    c.photo
                  ) {
                    known = c.photo;
                    return true;
                  }
                  return false;
                });
              });
            if (known && face) face.value = known;
            drawFace();
          });
        }
        drawFace();
      });
    }
    refreshCastRows();
    if (castPanel) {
      var obs = new MutationObserver(refreshCastRows);
      obs.observe(castPanel, { childList: true, subtree: true });
    }
    var recapMode = form._episodeRecapMode,
      recapOverall = form._episodeRecapOverall;
    if (recapOverall && form.elements.namedItem('recap'))
      form._episodeRecapOverall = function () {
        return recapMode && recapMode() === 'overall'
          ? form.elements.namedItem('recap').value
          : recapOverall();
      };
  };
  var oldSave = saveMovie;
  saveMovie = async function (e) {
    var form = e.currentTarget,
      mode = form._episodeRecapMode ? form._episodeRecapMode() : 'overall',
      liveRecap = form.elements.namedItem('recap') ? form.elements.namedItem('recap').value : '',
      movieId = form.dataset.movieId,
      title = form.elements.title.value.trim().toLowerCase(),
      year = form.elements.year.value;
    await oldSave(e);
    if (form.isConnected) return;
    var movie = db.movies.find(function (m) {
      return movieId
        ? m.id === movieId
        : m.title.toLowerCase() === title && String(m.year || '') === String(year || '');
    });
    if (movie && mode === 'overall') {
      movie.recap = liveRecap;
      movie.recapOverall = liveRecap;
      var logs = db.logs
        .filter(function (l) {
          return l.movieId === movie.id;
        })
        .sort(function (a, b) {
          return b.date.localeCompare(a.date);
        });
      if (logs[0]) logs[0].recap = liveRecap;
      save();
      render();
    }
  };
})();
