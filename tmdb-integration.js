/* Tujuan modul
 * Menghubungkan pencarian TMDB dengan formulir film dan profil orang.
 */
(function () {
  'use strict';

  function setField(form, name, value) {
    const field = form.elements.namedItem(name);
    if (!field || value === undefined || value === null) return;
    field.value = String(value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Membangun kontrol pencarian TMDB untuk film atau orang.

  function searchPanel(initialKind, getTitle, apply, inline = false) {
    const panel = document.createElement(inline ? 'section' : 'details');
    panel.className = 'tmdb-panel';
    if (inline) panel.classList.add('tmdb-studio-search');
    const summary = document.createElement(inline ? 'div' : 'summary');
    summary.className = 'tmdb-search-heading';
    summary.textContent = inline ? 'Search the TMDB catalog' : 'Find details with TMDB';
    const controls = document.createElement('div');
    controls.className = 'tmdb-controls';
    const kind = document.createElement('select');
    kind.className = 'field';
    kind.setAttribute('aria-label', 'TMDB search type');
    (initialKind === 'person'
      ? [['person', 'Person']]
      : [
          ['movie', 'Movie'],
          ['tv', 'Series'],
        ]
    ).forEach(([value, label]) => kind.add(new Option(label, value)));
    kind.value = initialKind;
    const query = document.createElement('input');
    query.className = 'field';
    query.placeholder = 'Search TMDB by name or title';
    query.setAttribute('aria-label', 'TMDB search');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn small';
    button.textContent = 'Search';
    const results = document.createElement('div');
    results.className = 'tmdb-results';
    results.setAttribute('aria-live', 'polite');
    controls.append(kind, query, button);
    panel.append(summary, controls, results);
    if (!inline)
      panel.addEventListener('toggle', function () {
        if (panel.open && !query.value) query.value = getTitle();
      });
    query.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        button.click();
      }
    });
    async function request(params) {
      const response = await fetch('/api/tmdb?' + new URLSearchParams(params));
      if (!response.headers.get('content-type')?.includes('application/json'))
        throw new Error(
          'TMDB requires the Vercel function. Open the deployed site or run vercel dev.',
        );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'TMDB request failed.');
      return data;
    }
    let searchVersion = 0;
    button.onclick = async function () {
      const term = query.value.trim();
      if (!term) {
        query.focus();
        return;
      }
      const selectedKind = kind.value;
      const version = ++searchVersion;
      button.disabled = true;
      results.textContent = 'Searching…';
      try {
        const data = await request({ kind: selectedKind, query: term });
        if (version !== searchVersion) return;
        results.replaceChildren();
        if (!data.results.length) {
          results.textContent = 'No results found.';
          return;
        }
        data.results.forEach(function (item) {
          const result = document.createElement('button');
          result.type = 'button';
          result.className = 'tmdb-result';
          if (item.image) {
            const img = document.createElement('img');
            img.src = item.image;
            img.alt = '';
            result.append(img);
          }
          const label = document.createElement('span');
          label.textContent =
            item.title +
            (item.date ? ' (' + item.date.slice(0, 4) + ')' : '') +
            (item.department ? ' · ' + item.department : '');
          result.append(label);
          result.onclick = async function () {
            result.disabled = true;
            try {
              const details = await request({ kind: selectedKind, id: item.id });
              if (await apply(details.film || details.person, selectedKind)) {
                results.textContent = 'Form filled. Review the details before saving.';
                if (!inline) panel.open = false;
              }
            } catch (error) {
              results.textContent = error.message;
            } finally {
              result.disabled = false;
            }
          };
          results.append(result);
        });
      } catch (error) {
        if (version === searchVersion) results.textContent = error.message;
      } finally {
        if (version === searchVersion) button.disabled = false;
      }
    };
    if (inline) {
      let timer;
      function scheduleSearch() {
        clearTimeout(timer);
        searchVersion++;
        button.disabled = false;
        results.replaceChildren();
        if (query.value.trim().length >= 2)
          timer = setTimeout(function () {
            button.click();
          }, 450);
      }
      query.addEventListener('input', scheduleSearch);
      kind.addEventListener('change', scheduleSearch);
    }
    return panel;
  }

  // Mengisi kolom formulir dan daftar pemeran dari hasil TMDB.

  function fillMovieFromTmdb(form, film, kind) {
    if (!film || !form?.isConnected) return false;
    form._tmdbIdentity = { id: film.id, kind };
    setField(form, 'title', film.title);
    setField(form, 'type', kind === 'tv' ? 'series' : 'movie');
    setField(form, 'year', film.date.slice(0, 4));
    setField(form, 'director', film.director);
    setField(form, 'musicDirector', film.composer);
    setField(form, 'runtime', film.runtime || '');
    setField(form, 'episodeCount', film.episodeCount || '');
    setField(form, 'episodeRuntime', film.episodeRuntime || '');
    setField(form, 'synopsis', film.synopsis);
    setField(form, 'posterUrl', film.poster);
    setField(form, 'infoUrl', 'https://www.themoviedb.org/' + kind + '/' + film.id);
    const backdrop = form.querySelector('.film-studio-backdrop-input');
    if (backdrop && film.backdrop) {
      backdrop.value = film.backdrop;
      backdrop.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const genreNames = {
      'Science Fiction': 'Sci-Fi',
      'Action & Adventure': 'Adventure',
      'War & Politics': 'War',
      'Sci-Fi & Fantasy': 'Sci-Fi',
    };
    const selected = new Set(film.genres.map((g) => genreNames[g] || g));
    form.querySelectorAll('input[name="genres"]').forEach(function (input) {
      input.checked = selected.has(input.value);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const studio = form.querySelector('#movieStudioInput');
    if (studio) {
      form.querySelectorAll('.movie-studio-chip button').forEach((b) => b.click());
      film.studios.forEach(function (name) {
        studio.value = name;
        studio.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });
    }
    const castPanel = form.querySelector('[data-panel="cast"]');
    const add =
      castPanel &&
      Array.from(castPanel.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Add cast member'),
      );
    if (add) {
      castPanel.querySelectorAll('[data-remove]').forEach((b) => b.click());
      film.cast.forEach(function (credit) {
        add.click();
        const rows = castPanel.querySelectorAll('.cast-editor-row'),
          row = rows[rows.length - 1];
        if (!row) return;
        const actor = row.querySelector('[data-actor]'),
          character = row.querySelector('[data-character]');
        if (actor) {
          actor.value = credit.name;
          actor.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (character) {
          character.value = credit.character;
          character.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      const setPhotos = function () {
        castPanel.querySelectorAll('.cast-editor-row').forEach(function (row, index) {
          const photo = row.querySelector('[data-face-url]');
          if (photo && film.cast[index]) {
            photo.value = film.cast[index].photo || '';
            photo.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
      };
      setPhotos();
      queueMicrotask(setPhotos);
      form._getCastCredits = function () {
        return Array.from(castPanel.querySelectorAll('.cast-editor-row'))
          .map(function (row, index) {
            const photo = row.querySelector('[data-face-url]');
            return {
              name: row.querySelector('[data-actor]').value.trim(),
              character: row.querySelector('[data-character]').value.trim(),
              order: index + 1,
              photo: photo ? photo.value.trim() : '',
            };
          })
          .filter((c) => c.name);
      };
    }

    return true;
  }
  const openMovie = window.openMovie;
  window.openMovie = function (id) {
    openMovie(id);
    const form = document.getElementById('movieForm');
    const info = form && form.querySelector('[data-panel="info"]');
    if (!info || info.querySelector('.tmdb-panel')) return;
    const panel = searchPanel(
      form.elements.type.value === 'series' ? 'tv' : 'movie',
      function () {
        return form.elements.title.value;
      },
      async function (film, kind) {
        if (!film || !form.isConnected) return false;
        if (
          !(await MovieDialogs.confirm(
            'Fill film details from TMDB? Existing film metadata and cast in this form will be replaced.',
            { type: 'film', title: film.title, image: film.poster },
          ))
        )
          return false;
        return fillMovieFromTmdb(form, film, kind);
      },
      true,
    );
    const header = form.querySelector('.film-studio-top-copy');
    const tabs = header && header.querySelector('.film-studio-tabs');
    if (!header || !tabs) {
      info.prepend(panel);
      return;
    }
    const modeBar = document.createElement('div');
    modeBar.className = 'film-entry-mode';
    const caption = document.createElement('span');
    caption.className = 'film-entry-caption';
    caption.textContent = 'Entry method';
    const choices = document.createElement('div');
    choices.className = 'film-entry-choices';
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Entry method');
    const buttons = {};
    [
      ['tmdb', '✨ Import from TMDB'],
      ['manual', '✍ Manual Entry'],
    ].forEach(function ([mode, label]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = function () {
        selectMode(mode);
      };
      buttons[mode] = button;
      choices.append(button);
    });
    modeBar.append(caption, choices);
    header.insertBefore(modeBar, tabs);
    header.insertBefore(panel, tabs);
    function selectMode(mode) {
      modeBar.dataset.mode = mode;
      panel.hidden = mode !== 'tmdb';
      Object.keys(buttons).forEach(function (key) {
        buttons[key].classList.toggle('selected', key === mode);
        buttons[key].setAttribute('aria-pressed', String(key === mode));
      });
      if (mode === 'tmdb') {
        if (form.elements.type.value === 'series') panel.querySelector('select').value = 'tv';
        const query = panel.querySelector('input');
        if (!query.value) query.value = form.elements.title.value;
      }
    }
    selectMode(id ? 'manual' : 'tmdb');
  };

  window.openMovieFromTmdb = async function (id, kind, trigger) {
    if (!/^[1-9][0-9]{0,9}$/.test(String(id)) || !['movie', 'tv'].includes(kind))
      throw Error('Invalid TMDB credit.');
    const response = await fetch('/api/tmdb?' + new URLSearchParams({ kind, id: String(id) }));
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw Error('TMDB requires the deployed site or vercel dev.');
    const data = await response.json();
    if (!response.ok || !data.film) throw Error(data.error || 'Could not load film details.');
    if (trigger && !trigger.isConnected) return null;
    window.openMovie();
    const form = document.getElementById('movieForm');
    if (!form) throw Error('Could not open the film form.');
    form.querySelectorAll('.film-entry-choices button').forEach((button) => {
      if (button.textContent.includes('Manual Entry')) button.click();
    });
    fillMovieFromTmdb(form, data.film, kind);
    return form;
  };
  const editPerson = window.editFilmPerson;
  window.editFilmPerson = function (id) {
    editPerson(id);
    const form = document.getElementById('filmPersonStudioForm');
    const fields = form && form.querySelector('.fp-studio-fields');
    if (!fields || fields.querySelector('.tmdb-panel')) return;
    fields.prepend(
      searchPanel(
        'person',
        function () {
          return form.elements.name.value;
        },
        async function (person) {
          if (
            !person ||
            !form.isConnected ||
            !(await MovieDialogs.confirm(
              'Fill this profile from TMDB? Existing name, birthday, photo and profile may be replaced.',
              { type: 'person', title: person.name, image: person.photo },
            ))
          )
            return false;
          form._tmdbPerson = { id: person.id, filmography: person.filmography || [] };
          ['name', 'birthday', 'photo'].forEach((name) => setField(form, name, person[name]));
          setField(form, 'bio', person.bio);
          const role = Array.from(form.querySelectorAll('input[name="roles"]')).find(
            (input) => input.value.toLowerCase() === String(person.department).toLowerCase(),
          );
          if (role) {
            role.checked = true;
            role.dispatchEvent(new Event('change', { bubbles: true }));
          }
          return true;
        },
      ),
    );
  };

  const saveFilm = window.saveMovie;
  window.saveMovie = async function (event) {
    const form = event.currentTarget,
      identity = form._tmdbIdentity;
    const title = form.elements.title.value.trim().toLowerCase(),
      year = String(form.elements.year.value || ''),
      movieId = form.dataset.movieId;
    await saveFilm(event);
    if (!identity || form.isConnected) return;
    const movie = db.movies.find((m) =>
      movieId
        ? m.id === movieId
        : String(m.title || '')
            .trim()
            .toLowerCase() === title && String(m.year || '') === year,
    );
    if (movie) {
      movie.tmdbId = identity.id;
      movie.tmdbKind = identity.kind;
      save();
    }
  };
  const savePerson = window.saveFilmPerson;
  window.saveFilmPerson = function (event, id) {
    const form = event.currentTarget,
      personData = form._tmdbPerson,
      name = form.elements.name.value.trim().toLowerCase();
    savePerson(event, id);
    if (!personData || form.isConnected) return;
    const person = db.people.find((p) =>
      id
        ? String(p.id) === String(id)
        : String(p.name || '')
            .trim()
            .toLowerCase() === name,
    );
    if (person) {
      person.tmdbId = personData.id;
      person.tmdbFilmography = personData.filmography;
      save();
    }
  };
})();
