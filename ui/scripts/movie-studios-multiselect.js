/* Tujuan modul
 * Mengelola pilihan dan rekomendasi nama studio film.
 */
(function () {
  function listStudios(movie) {
    var values = Array.isArray(movie.studios)
      ? movie.studios
      : (movie.studios || movie.studio || '').toString().split(',');
    return values
      .map(function (x) {
        return String(x || '').trim();
      })
      .filter(Boolean);
  }
  var baseOpen = window.openMovie;
  window.openMovie = function (mid) {
    baseOpen(mid);
    var form = document.getElementById('movieForm');
    if (!form || form.querySelector('[data-studios-component]')) return;
    var movie = db.movies.find(function (m) {
        return m.id === mid;
      }),
      field = document.createElement('div');
    field.className = 'formfield movie-studios-field';
    field.dataset.studiosComponent = '1';
    field.innerHTML =
      '<label for="movieStudioInput">Studios <span class="optional-label">(optional, add more than one)</span></label><div class="movie-studio-picker"><div class="movie-studio-chips"></div><input class="field" id="movieStudioInput" type="text" list="movieStudioSuggestions" placeholder="e.g., Disney" autocomplete="off"><datalist id="movieStudioSuggestions"></datalist></div><span class="formhint">Press Enter or select a suggestion to add each studio.</span>';
    var director = form.elements.namedItem('director'),
      anchor = director && director.closest('.formfield');
    if (anchor) anchor.after(field);
    else form.querySelector('.formgrid').prepend(field);
    var input = field.querySelector('#movieStudioInput'),
      chips = field.querySelector('.movie-studio-chips'),
      suggestions = field.querySelector('datalist'),
      selected = listStudios(movie || {});
    function uniqueValues() {
      var seen = new Set(),
        all = [];
      db.movies.forEach(function (m) {
        listStudios(m).forEach(function (x) {
          var key = x.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            all.push(x);
          }
        });
      });
      return all;
    }
    function updateSuggestions() {
      suggestions.replaceChildren();
      uniqueValues().forEach(function (name) {
        if (
          selected.some(function (x) {
            return x.toLowerCase() === name.toLowerCase();
          })
        )
          return;
        var option = document.createElement('option');
        option.value = name;
        suggestions.append(option);
      });
    }
    function drawChips() {
      chips.replaceChildren();
      selected.forEach(function (name, index) {
        var chip = document.createElement('span');
        chip.className = 'movie-studio-chip';
        var text = document.createElement('span');
        text.textContent = name;
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.setAttribute('aria-label', 'Remove ' + name);
        remove.textContent = '×';
        remove.onclick = function () {
          selected.splice(index, 1);
          drawChips();
          updateSuggestions();
        };
        chip.append(text, remove);
        chips.append(chip);
      });
    }
    function addValues(raw) {
      String(raw || '')
        .split(',')
        .map(function (x) {
          return x.trim();
        })
        .filter(Boolean)
        .forEach(function (name) {
          if (
            !selected.some(function (x) {
              return x.toLowerCase() === name.toLowerCase();
            })
          )
            selected.push(name);
        });
      input.value = '';
      drawChips();
      updateSuggestions();
    }
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        addValues(input.value);
      }
    });
    input.addEventListener('blur', function () {
      if (input.value.trim()) addValues(input.value);
    });
    input.addEventListener('change', function () {
      if (input.value.trim()) addValues(input.value);
    });
    drawChips();
    updateSuggestions();
    var oldSubmit = form.onsubmit;
    form.onsubmit = async function (e) {
      e.preventDefault();
      if (input.value.trim()) addValues(input.value);
      var savedStudios = selected.slice(),
        title = form.elements.title.value.trim().toLowerCase(),
        year = form.elements.year.value,
        originalId = form.dataset.movieId;
      var result = oldSubmit ? await oldSubmit.call(form, e) : undefined;
      if (form.isConnected) return result;
      var saved = db.movies.find(function (m) {
        return originalId
          ? m.id === originalId
          : m.title.toLowerCase() === title && String(m.year || '') === String(year || '');
      });
      if (saved) {
        saved.studios = savedStudios;
        save();
        render();
      }
      return result;
    };
  };
  var oldDetails = window.details;
  window.details = function (mid, playlist) {
    oldDetails(mid, playlist);
    var movie = db.movies.find(function (m) {
        return m.id === mid;
      }),
      main = document.querySelector('#overlay .movie-detail-main');
    if (!movie || !main || main.querySelector('.movie-detail-studios')) return;
    var names = listStudios(movie);
    if (!names.length) return;
    var section = document.createElement('section');
    section.className = 'movie-detail-studios';
    section.setAttribute('aria-label', 'Studios');
    names.forEach(function (name) {
      var tag = document.createElement('span');
      tag.className = 'movie-detail-studio-tag';
      tag.textContent = name;
      section.append(tag);
    });
    var meta = main.querySelector('.movie-detail-meta');
    if (meta) meta.after(section);
    else main.prepend(section);
  };
})();
