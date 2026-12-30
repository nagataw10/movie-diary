/* Tujuan modul
 * Mengelola formulir, daftar, dan pratinjau klip favorit.
 */
(function () {
  'use strict';

  const originalClipPlayer = window.clipPlayer;
  window.clipPlayer = function (rawUrl, label) {
    const url = safeExternalUrl(rawUrl);
    const player = originalClipPlayer(rawUrl, label);
    if (!url || !player.includes('<iframe')) return player;
    const source =
      '<a class="clip-source" href="' +
      esc(url) +
      '" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>';
    if (location.protocol === 'file:') {
      return (
        '<div class="clip-unavailable"><span>YouTube embeds need an HTTP or HTTPS page. Open Movie Diary through localhost or your Vercel site.</span>' +
        source +
        '</div>'
      );
    }
    return (
      player +
      '<div class="clip-embed-fallback"><small>Playback issue? Open the video on YouTube.</small>' +
      source +
      '</div>'
    );
  };

  function watchedFilms() {
    const watchedIds = new Set(db.logs.map((log) => String(log.movieId)));
    return db.movies
      .filter((movie) => movie.status === 'Watched' || watchedIds.has(String(movie.id)))
      .slice()
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  function filmCombobox(form, films, initialId) {
    const select = form.elements.movieId,
      input = form.elements.filmSearch;
    const box = form.querySelector('.clip-film-combobox'),
      list = box.querySelector('[role="listbox"]');
    const hint = box.querySelector('.clip-film-hint');
    const normalize = (value) =>
      String(value || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    const title = (m) => m.title + (m.year ? ' (' + m.year + ')' : '');
    let matches = [],
      active = -1,
      open = false;
    films.forEach((m) => select.add(new Option(title(m), m.id)));
    const initial = films.find((m) => String(m.id) === String(initialId));
    if (initial) {
      select.value = String(initial.id);
      input.value = title(initial);
    }
    function close() {
      open = false;
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }
    function highlight(index) {
      active = index;
      [...list.querySelectorAll('[role="option"]')].forEach((option, i) => {
        option.setAttribute('aria-selected', String(i === active));
        if (i === active) {
          input.setAttribute('aria-activedescendant', option.id);
          option.scrollIntoView({ block: 'nearest' });
        }
      });
      if (active < 0) input.removeAttribute('aria-activedescendant');
    }
    function choose(m) {
      select.value = String(m.id);
      input.value = title(m);
      input.setCustomValidity('');
      hint.textContent = 'Film selected';
      close();
      input.focus({ preventScroll: true });
    }
    function show(all = false) {
      const terms = all ? [] : normalize(input.value).split(/\s+/).filter(Boolean);
      matches = films.filter((m) => terms.every((t) => normalize(title(m)).includes(t)));
      list.replaceChildren();
      active = -1;
      const visible = matches.slice(0, 50);
      visible.forEach((m, i) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.tabIndex = -1;
        option.id = 'clip-film-option-' + i;
        option.className = 'clip-film-option';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        const name = document.createElement('strong');
        name.textContent = m.title;
        const year = document.createElement('small');
        year.textContent = m.year || 'Year unknown';
        option.append(name, year);
        option.addEventListener('mousedown', (e) => e.preventDefault());
        option.onclick = () => choose(m);
        list.append(option);
      });
      if (!visible.length || matches.length > visible.length) {
        const note = document.createElement('div');
        note.className = 'clip-film-option-note';
        note.textContent = visible.length
          ? 'Showing 50 of ' + matches.length + ' matches. Type more to narrow the list.'
          : 'No matching watched films.';
        list.append(note);
      }
      open = true;
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      input.removeAttribute('aria-activedescendant');
      hint.textContent =
        matches.length + ' ' + (matches.length === 1 ? 'film' : 'films') + ' found';
    }
    input.addEventListener('focus', () => {
      show(!!select.value);
      if (select.value) input.select();
    });
    input.addEventListener('click', () => {
      if (!open) show(!!select.value);
    });
    input.addEventListener('input', () => {
      select.value = '';
      input.setCustomValidity('Select a film from the suggestions.');
      show();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) show(!!select.value);
        if (matches.length)
          highlight(
            Math.max(
              0,
              Math.min(Math.min(50, matches.length) - 1, active + (e.key === 'ArrowDown' ? 1 : -1)),
            ),
          );
      } else if (e.key === 'Enter' && open) {
        e.preventDefault();
        if (active >= 0 && matches[active]) choose(matches[active]);
        else if (matches.length === 1) choose(matches[0]);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    });
    box.addEventListener('focusout', () =>
      setTimeout(() => {
        if (!box.contains(document.activeElement)) close();
      }, 120),
    );
    if (!films.length) {
      input.disabled = true;
      hint.textContent = 'Mark a film as watched or log a viewing first.';
    }
    return () => {
      if (!select.value && films.length) {
        input.setCustomValidity('Select a film from the suggestions.');
        input.reportValidity();
        input.focus();
        return false;
      }
      return !!select.value;
    };
  }

  window.openClipEditor = function (movieId, clipId) {
    const originalMovie = db.movies.find((movie) => String(movie.id) === String(movieId));
    const original =
      originalMovie &&
      (originalMovie.favoriteClips || []).find((clip) => String(clip.id) === String(clipId));
    const films = watchedFilms();
    if (original && !films.includes(originalMovie)) films.unshift(originalMovie);
    modal(`<div class="clip-editor"><header class="modalhead"><div><span class="eyebrow">Favorite clips</span><h2>${original ? 'Edit clip' : 'Add a clip'}</h2></div><button type="button" class="btn small" onclick="closeModal()" aria-label="Close">✕</button></header>
      <form class="modalbody clip-editor-form"><div class="clip-editor-fields">
        <div class="clip-film-combobox"><label for="clipFilmSearch">Film *</label>
          <input class="field" id="clipFilmSearch" name="filmSearch" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="clipFilmOptions" aria-describedby="clipFilmHint" autocomplete="off" placeholder="Type a watched film title…" required>
          <select name="movieId" hidden><option value="">Choose a watched film</option></select>
          <div id="clipFilmOptions" class="clip-film-options" role="listbox" aria-label="Watched films" hidden></div>
          <small id="clipFilmHint" class="clip-film-hint">Type a title to filter watched films.</small>
        </div>
        <label>Clip title <input class="field" name="title" required maxlength="140" placeholder="e.g. The final scene"></label>
        <label>Clip category <span class="cardmeta">(optional)</span><select class="field" name="category"><option value="">Uncategorized</option><option>Scene</option><option>Dialogue</option><option>Music</option><option>Trailer</option><option>Behind the scenes</option><option>Other</option></select></label>
        <label>Clip duration <span class="cardmeta">(optional, mm:ss)</span><input class="field" name="duration" maxlength="6" pattern="[0-9]{1,3}:[0-5][0-9]" placeholder="e.g. 02:41" title="Enter minutes and seconds, such as 02:41"></label>
        <label>Clip URL <input class="field" name="url" type="url" required placeholder="https://youtube.com/watch?v=…"><small class="cardmeta">Supports YouTube watch, Shorts, youtu.be and embed links, plus direct MP4, WebM or Ogg video URLs. YouTube videos must allow embedding.</small></label>
        <label>Description <span class="cardmeta">(optional)</span><textarea class="field" name="description" maxlength="1000" rows="3" placeholder="What makes this scene memorable?"></textarea></label>
      </div><div class="clip-editor-preview"><b>Clip preview</b><div class="clip-preview-content" aria-live="polite">Paste a YouTube or direct video URL to preview it here.</div></div>
      <div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button type="submit" class="btn primary">${original ? 'Save changes' : 'Save clip'}</button></div></form></div>`);
    const form = document.querySelector('#overlay .clip-editor-form');
    const validateFilm = filmCombobox(form, films, originalMovie?.id ?? movieId);
    if (original) {
      form.elements.title.value = original.title || '';
      form.elements.url.value = original.url || '';
      form.elements.description.value = original.description || '';
      form.elements.category.value = original.category || '';
      form.elements.duration.value = original.duration || '';
    }
    const preview = form.querySelector('.clip-preview-content');
    let timer,
      lastUrl = '';
    function updatePreview() {
      const url = safeExternalUrl(form.elements.url.value.trim());
      if (url === lastUrl) return;
      lastUrl = url;
      if (!url) {
        preview.textContent = 'Paste a YouTube or direct video URL to preview it here.';
        return;
      }
      preview.innerHTML = clipPlayer(url, form.elements.title.value || 'Clip preview');
    }
    form.elements.url.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(updatePreview, 450);
    });
    updatePreview();
    if (!films.length) {
      form.querySelector('[type="submit"]').disabled = true;
      preview.textContent = 'Mark a film as watched or log a viewing first.';
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validateFilm()) return;
      const movie = db.movies.find((m) => String(m.id) === form.elements.movieId.value);
      const url = safeExternalUrl(form.elements.url.value.trim()),
        title = form.elements.title.value.trim();
      if (!movie || !url || !title) {
        toast('Choose a film and enter a title and valid clip URL.');
        return;
      }
      const clip = {
        id: original ? original.id : id(),
        title,
        url,
        description: form.elements.description.value.trim(),
        category: form.elements.category.value,
        duration: form.elements.duration.value.trim(),
        createdAt: original?.createdAt || new Date().toISOString(),
      };
      if (original)
        originalMovie.favoriteClips = (originalMovie.favoriteClips || []).filter(
          (c) => String(c.id) !== String(original.id),
        );
      movie.favoriteClips = movie.favoriteClips || [];
      movie.favoriteClips.push(clip);
      save();
      closeModal();
      if (page === 'clips') render();
      else details(movie.id);
      toast(original ? 'Clip updated' : 'Favorite clip added');
    });
  };
  window.addFavoriteClip = function (movieId) {
    window.openClipEditor(movieId);
  };

  window.clipCard = function (movie, clip) {
    const url = safeExternalUrl(clip.url);
    const player = clipPlayer(url, clip.title || movie.title);
    return `<article class="panel clip-card"><div class="clip-heading"><div><b>${esc(clip.title || 'Favorite clip')}</b><small>${esc(movie.title)}${movie.year ? ' · ' + esc(movie.year) : ''}</small></div>
      <div class="clip-card-actions"><button type="button" class="btn small" data-clip-edit="${esc(clip.id)}" data-clip-movie="${esc(movie.id)}">Edit</button><button type="button" class="btn small" data-clip-remove="${esc(clip.id)}" data-clip-movie="${esc(movie.id)}">Remove</button></div></div>
      ${player}${clip.description ? `<p class="clip-description">${esc(clip.description)}</p>` : ''}
      ${url && !player.includes('Watch on YouTube') ? `<a class="clip-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open original clip ↗</a>` : ''}</article>`;
  };
  document.addEventListener('click', function (event) {
    const edit = event.target.closest('[data-clip-edit]'),
      remove = event.target.closest('[data-clip-remove]');
    if (edit) window.openClipEditor(edit.dataset.clipMovie, edit.dataset.clipEdit);
    if (remove) deleteFavoriteClip(remove.dataset.clipMovie, remove.dataset.clipRemove);
  });
  const previousRender = window.render;
  window.render = function () {
    previousRender();
    if (page !== 'clips') return;
    const heading = document.querySelector('#view .headingrow');
    if (!heading || heading.querySelector('[data-add-clip]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn primary';
    button.dataset.addClip = '1';
    button.textContent = '＋ Add clip';
    button.onclick = function () {
      window.openClipEditor();
    };
    heading.append(button);
  };
})();
