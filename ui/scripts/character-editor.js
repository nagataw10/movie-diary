/* Tujuan modul
 * Mengatur formulir serta detail karakter favorit.
 */
(function () {
  function safeText(v) {
    return esc(String(v || ''));
  }
  function initialsCast(v) {
    return (
      typeof initials === 'function'
        ? initials(v)
        : String(v || 'FM')
            .split(/\s+/)
            .slice(0, 2)
            .map(function (s) {
              return s.charAt(0);
            })
            .join('')
    ).toUpperCase();
  }
  function rememberedFaces() {
    var map = new Map();
    function add(name, url) {
      name = String(name || '').trim();
      url = String(url || '').trim();
      if (name && url && !map.has(name.toLowerCase()))
        map.set(name.toLowerCase(), { name: name, url: url });
    }
    if (Array.isArray(db.people))
      db.people.forEach(function (p) {
        add(p.name, p.photo);
      });
    db.movies.forEach(function (m) {
      (m.castCredits || []).forEach(function (c) {
        if (c && typeof c === 'object') add(c.name, c.photo);
      });
    });
    return Array.from(map.values());
  }
  var baseOpen = openMovie;
  openMovie = function (id) {
    baseOpen(id);
    var form = document.getElementById('movieForm'),
      box = form && form.closest('.modal');
    if (!form || !box || form.dataset.splitStudio) return;
    var originalHeader = box.querySelector(':scope > .modalhead'),
      oldGrid = form.querySelector(':scope > .formgrid'),
      footer = form.querySelector(':scope > .modalfoot');
    if (!oldGrid) return;
    form.dataset.splitStudio = '1';
    box.classList.add('film-studio-modal');
    form.classList.add('film-studio-form');
    if (originalHeader) originalHeader.remove();
    var header = document.createElement('header');
    header.className = 'film-studio-top';
    header.innerHTML =
      '<div><h2>' +
      (id ? 'Edit a film' : 'Add a film') +
      '</h2><p>Shape your poster, credits, and personal archive entry.</p></div><button type=button class=btn small aria-label=Close onclick="closeModal()">✕</button>';
    form.prepend(header);
    var layout = document.createElement('div');
    layout.className = 'film-studio-layout';
    var aside = document.createElement('aside');
    aside.className = 'film-studio-aside';
    var label = document.createElement('div');
    label.className = 'film-studio-aside-title';
    label.textContent = '🎨 Poster studio';
    var preview = document.createElement('div');
    preview.className = 'film-studio-preview';
    preview.innerHTML =
      '<div class=film-studio-preview-fallback><small>YOUR PERSONAL CINEMA</small><strong></strong><small>FILM DIARY</small></div>';
    var quick = document.createElement('div');
    quick.className = 'film-studio-quick';
    aside.append(label, preview, quick);
    var main = document.createElement('section');
    main.className = 'film-studio-fields';
    layout.append(aside, main);
    form.insertBefore(layout, footer || null);
    var all = Array.from(oldGrid.children),
      findField = function (name) {
        return all.find(function (el) {
          return el.querySelector('[name=' + name + ']');
        });
      };
    ['posterUrl', 'status', 'rating'].forEach(function (name) {
      var el = findField(name);
      if (el) quick.append(el);
    });
    all.forEach(function (el) {
      if (el.parentElement === oldGrid) main.append(el);
    });
    oldGrid.remove();
    var titleInput = form.elements.namedItem('title'),
      posterInput = form.elements.namedItem('posterUrl'),
      img = document.createElement('img');
    img.alt = 'Movie poster preview';
    img.hidden = true;
    preview.prepend(img);
    function updatePreview() {
      var src = posterInput.value.trim();
      img.hidden = !src;
      if (src) {
        img.src = src;
        img.onerror = function () {
          img.hidden = true;
        };
      }
      preview.querySelector('strong').textContent = titleInput.value.trim() || 'Your film title';
    }
    posterInput.addEventListener('input', updatePreview);
    titleInput.addEventListener('input', updatePreview);
    updatePreview();
    var castBox =
        form.querySelector('[name=cast]') &&
        form.querySelector('[name=cast]').closest('.formfield'),
      castRows = castBox && castBox.querySelectorAll('.cast-editor-row'),
      known = rememberedFaces(),
      list = document.createElement('datalist');
    list.id = 'known-film-people-' + (id || 'new');
    known.forEach(function (p) {
      var option = document.createElement('option');
      option.value = p.name;
      list.append(option);
    });
    form.append(list);
    if (castRows)
      castRows.forEach(function (row) {
        row.classList.add('film-studio-cast-row');
        var actor = row.querySelector('[data-actor]'),
          character = row.querySelector('[data-character]');
        if (!actor || !character) return;
        actor.setAttribute('list', list.id);
        var face = document.createElement('input');
        face.type = 'url';
        face.className = 'field';
        face.dataset.faceUrl = '1';
        face.placeholder = 'Face image URL (optional)';
        face.setAttribute('aria-label', 'Face image URL for ' + actor.value);
        character.after(face);
        var matchKnown = function () {
          return known.find(function (p) {
            return p.name.toLowerCase() === actor.value.trim().toLowerCase();
          });
        };
        face.value = row.dataset.faceUrl || (matchKnown() || {}).url || '';
        actor.addEventListener('input', function () {
          face.value = '';
          face.dataset.userEdited = '';
          var found = matchKnown();
          if (found) face.value = found.url;
          face.setAttribute('aria-label', 'Face image URL for ' + actor.value);
        });
        actor.addEventListener('change', function () {
          var found = matchKnown();
          if (found && !face.value) face.value = found.url;
        });
      });
  };
  var baseSave = saveMovie;
  saveMovie = async function (e) {
    var form = e.currentTarget,
      credits = Array.from(form.querySelectorAll('.cast-editor-row'))
        .map(function (row) {
          var a = row.querySelector('[data-actor]'),
            c = row.querySelector('[data-character]'),
            p = row.querySelector('[data-face-url]');
          return a && a.value.trim()
            ? {
                name: a.value.trim(),
                character: c ? c.value.trim() : '',
                photo: p ? p.value.trim() : '',
              }
            : null;
        })
        .filter(Boolean),
      movieId = form.dataset.movieId,
      title = form.elements.title.value.trim().toLowerCase(),
      year = form.elements.year.value;
    await baseSave(e);
    var movie = db.movies.find(function (m) {
      return movieId
        ? m.id === movieId
        : m.title.toLowerCase() === title && String(m.year || '') === String(year || '');
    });
    if (movie) {
      movie.castCredits = credits.map(function (c, i) {
        return { name: c.name, character: c.character, photo: c.photo, order: i + 1 };
      });
      movie.cast = credits.map(function (c) {
        return c.name;
      });
      save();
    }
  };
  var baseDetails = details;
  details = function (id, playlist) {
    baseDetails(id, playlist);
    var modal = document.querySelector('.movie-detail-modal'),
      cast = modal && modal.querySelector('.movie-detail-cast'),
      movie = db.movies.find(function (m) {
        return m.id === id;
      });
    if (!cast || !movie) return;
    var credits =
      Array.isArray(movie.castCredits) && movie.castCredits.length
        ? movie.castCredits
        : (movie.cast || []).map(function (name) {
            return { name: name };
          });
    cast.innerHTML = credits
      .map(function (c) {
        var person = (db.people || []).find(function (p) {
            return p.name.toLowerCase() === String(c.name || '').toLowerCase() && p.photo;
          }),
          src = c.photo || (person && person.photo) || '',
          initial = initialsCast(c.name);
        return (
          '<span class=cast-bullet><span class=cast-face-wrap><span class=cast-face-chip cast-face-placeholder>' +
          safeText(initial) +
          '</span>' +
          (src
            ? '<img class=cast-face-chip src="' +
              safeText(src) +
              '" alt="' +
              safeText(c.name) +
              '" onerror="this.style.display=\\\'none\\\'">'
            : '') +
          '</span><span class=cast-person-copy>' +
          safeText(c.name) +
          (c.character ? '<small>as ' + safeText(c.character) + '</small>' : '') +
          '</span></span>'
        );
      })
      .join('');
  };
})();
