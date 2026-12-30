/* Tujuan modul
 * Membuka pencarian atau halaman informasi film melalui tautan eksternal.
 */
(function () {
  function enc(s) {
    return encodeURIComponent(String(s || '').trim());
  }
  window.tmdbMovieSearch = function (q) {
    var t = String(q || '').trim();
    if (t)
      window.open(
        'https://www.themoviedb.org/search?query=' + enc(t),
        ' _blank'.trim(),
        'noopener',
      );
  };
  window.tmdbPersonSearch = function (q) {
    var t = String(q || '').trim();
    if (t)
      window.open('https://www.themoviedb.org/search/person?query=' + enc(t), '_blank', 'noopener');
  };
  defaultFilmInfoUrl = function (m) {
    return 'https://www.themoviedb.org/search?query=' + enc(m && m.title);
  };
  filmInfoUrl = function (m) {
    return defaultFilmInfoUrl(m);
  };
  openFilmInfoFromForm = function () {
    var f = document.getElementById('movieForm'),
      t = f && f.elements.title.value.trim();
    if (!t) {
      toast('Enter a film title first');
      f.elements.title.focus();
      return;
    }
    tmdbMovieSearch(t);
  };
  var oldSearch = window.searchFilmPerson;
  window.searchFilmPerson = function () {
    var n = document.querySelector('[name=name]')?.value.trim();
    if (n) tmdbPersonSearch(n);
  };
  var oldPerson = window.showFilmPerson;
  window.showFilmPerson = function (id) {
    oldPerson(id);
    var p = db.people.find(function (x) {
        return x.id === id;
      }),
      modalBody = document.querySelector('.modalbody');
    if (!p || !modalBody) return;
    var btn = [...modalBody.querySelectorAll('button')].find(function (b) {
      return b.textContent.includes('Search birthday');
    });
    if (btn)
      btn.onclick = function () {
        tmdbPersonSearch(p.name);
      };
  };
  var oldOpen = openMovie;
  openMovie = function (id) {
    oldOpen(id);
    var f = document.getElementById('movieForm'),
      box = f && f.querySelector('[name=cast]')?.closest('.formfield');
    if (!f || !box || box.dataset.structured) return;
    box.dataset.structured = '1';
    var m = db.movies.find(function (x) {
        return x.id === id;
      }),
      hidden = f.querySelector('[name=cast]');
    hidden.type = 'hidden';
    var credits =
      m && Array.isArray(m.castCredits) && m.castCredits.length
        ? m.castCredits
        : m && Array.isArray(m.cast)
          ? m.cast.map(function (n) {
              return { name: n, character: '' };
            })
          : [];
    box.querySelector('label').textContent = 'Cast';
    var hint = box.querySelector('.formhint');
    if (hint)
      hint.textContent =
        'Add performers one at a time and include their character names when you know them.';
    var list = document.createElement('div');
    list.className = 'cast-editor-list';
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn small';
    add.textContent = '＋ Add cast member';
    var editor = document.createElement('div');
    editor.style.cssText = 'display:grid;gap:9px;margin:8px 0';
    box.insertBefore(editor, hidden);
    box.insertBefore(add, hidden);
    function sync() {
      var rows = [...editor.querySelectorAll('.cast-editor-row')];
      rows.forEach(function (r, i) {
        r.querySelector('.cast-order').textContent = String(i + 1);
      });
      hidden.value = rows
        .map(function (r) {
          return r.querySelector('[data-actor]').value.trim();
        })
        .filter(Boolean)
        .join(',');
    }
    function row(c) {
      var r = document.createElement('div');
      r.className = 'cast-editor-row';
      r.style.cssText =
        'display:grid;grid-template-columns:28px minmax(100px,1fr) minmax(100px,1fr) auto;gap:7px;align-items:center';
      r.innerHTML =
        '<b class=cast-order></b><input class=field data-actor maxlength=100 placeholder="Actor / actress name"><input class=field data-character maxlength=100 placeholder="As (character)"><span style="display:flex;gap:3px"><button type=button class=btn small data-up aria-label="Move up">↑</button><button type=button class=btn small data-down aria-label="Move down">↓</button><button type=button class=btn small data-remove aria-label="Remove actor">×</button></span>';
      r.querySelector('[data-actor]').value = c.name || '';
      r.querySelector('[data-character]').value = c.character || '';
      r.addEventListener('input', sync);
      r.querySelector('[data-remove]').onclick = function () {
        r.remove();
        sync();
      };
      r.querySelector('[data-up]').onclick = function () {
        if (r.previousElementSibling) editor.insertBefore(r, r.previousElementSibling);
        sync();
      };
      r.querySelector('[data-down]').onclick = function () {
        if (r.nextElementSibling) editor.insertBefore(r.nextElementSibling, r);
        sync();
      };
      editor.append(r);
      sync();
    }
    credits.forEach(row);
    add.onclick = function () {
      row({ name: '', character: '' });
      editor.lastElementChild.querySelector('[data-actor]').focus();
    };
    f._getCastCredits = function () {
      return [...editor.querySelectorAll('.cast-editor-row')]
        .map(function (r) {
          return {
            name: r.querySelector('[data-actor]').value.trim(),
            character: r.querySelector('[data-character]').value.trim(),
            order: Number(r.querySelector('.cast-order').textContent),
          };
        })
        .filter(function (c) {
          return c.name;
        });
    };
  };
  var oldSave = saveMovie;
  saveMovie = async function (e) {
    var f = e.currentTarget,
      credits = f._getCastCredits ? f._getCastCredits() : [];
    await oldSave(e);
    if (f.isConnected) return;
    var m =
      db.movies.find(function (x) {
        return x.id === f.dataset.movieId;
      }) ||
      db.movies.find(function (x) {
        return (
          x.title.toLowerCase() ===
          String(f.querySelector('[name=title]').value).trim().toLowerCase()
        );
      });
    if (m) {
      m.castCredits = credits;
      save();
    }
  };
  var oldDetails = details;
  details = function (id, playlist) {
    oldDetails(id, playlist);
    var m = db.movies.find(function (x) {
        return x.id === id;
      }),
      list = document.querySelector('.cast-list');
    if (list && m && m.castCredits && m.castCredits.length) {
      list.innerHTML = m.castCredits
        .map(function (c, i) {
          return (
            '<span class=cast-bullet>' +
            (i + 1) +
            '. ' +
            esc(c.name) +
            (c.character ? ' <small>as ' + esc(c.character) + '</small>' : '') +
            '</span>'
          );
        })
        .join('');
    }
  };
})();
