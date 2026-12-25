(function () {
  'use strict';

  const originalClipPlayer = window.clipPlayer;
  window.clipPlayer = function (rawUrl, label) {
    const url = safeExternalUrl(rawUrl);
    const player = originalClipPlayer(rawUrl, label);
    if (!url || !player.includes('<iframe')) return player;
    const source = '<a class="clip-source" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Watch on YouTube ↗</a>';
    if (location.protocol === 'file:') {
      return '<div class="clip-unavailable"><span>YouTube embeds need an HTTP or HTTPS page. Open Movie Diary through localhost or your Vercel site.</span>' + source + '</div>';
    }
    return player + '<div class="clip-embed-fallback"><small>Playback issue? Open the video on YouTube.</small>' + source + '</div>';
  };

  function watchedFilms() {
    const watchedIds = new Set(db.logs.map(log => String(log.movieId)));
    return db.movies.filter(movie => movie.status === 'Watched' || watchedIds.has(String(movie.id)))
      .slice().sort((a, b) => a.title.localeCompare(b.title));
  }

  window.openClipEditor = function (movieId, clipId) {
    const originalMovie = db.movies.find(movie => String(movie.id) === String(movieId));
    const original = originalMovie && (originalMovie.favoriteClips || []).find(clip => String(clip.id) === String(clipId));
    const films = watchedFilms();
    if (original && !films.includes(originalMovie)) films.unshift(originalMovie);
    modal(`<div class="clip-editor"><header class="modalhead"><div><span class="eyebrow">Favorite clips</span><h2>${original ? 'Edit clip' : 'Add a clip'}</h2></div><button type="button" class="btn small" onclick="closeModal()" aria-label="Close">✕</button></header>
      <form class="modalbody clip-editor-form"><div class="clip-editor-fields">
        <label>Film <select class="field" name="movieId" required><option value="">Choose a watched film</option></select></label>
        <label>Clip title <input class="field" name="title" required maxlength="140" placeholder="e.g. The final scene"></label>
        <label>Clip URL <input class="field" name="url" type="url" required placeholder="https://youtube.com/watch?v=…"><small class="cardmeta">Supports YouTube watch, Shorts, youtu.be and embed links, plus direct MP4, WebM or Ogg video URLs. YouTube videos must allow embedding.</small></label>
        <label>Description <span class="cardmeta">(optional)</span><textarea class="field" name="description" maxlength="1000" rows="3" placeholder="What makes this scene memorable?"></textarea></label>
      </div><div class="clip-editor-preview"><b>Clip preview</b><div class="clip-preview-content" aria-live="polite">Paste a YouTube or direct video URL to preview it here.</div></div>
      <div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button type="submit" class="btn primary">${original ? 'Save changes' : 'Save clip'}</button></div></form></div>`);
    const form = document.querySelector('#overlay .clip-editor-form');
    films.forEach(movie => form.elements.movieId.add(new Option(movie.title + (movie.year ? ' (' + movie.year + ')' : ''), movie.id)));
    if (originalMovie && films.includes(originalMovie)) form.elements.movieId.value = originalMovie.id;
    if (original) {
      form.elements.title.value = original.title || '';
      form.elements.url.value = original.url || '';
      form.elements.description.value = original.description || '';
    }
    const preview = form.querySelector('.clip-preview-content');
    let timer, lastUrl = '';
    function updatePreview() {
      const url = safeExternalUrl(form.elements.url.value.trim());
      if (url === lastUrl) return;
      lastUrl = url;
      if (!url) { preview.textContent = 'Paste a YouTube or direct video URL to preview it here.'; return; }
      preview.innerHTML = clipPlayer(url, form.elements.title.value || 'Clip preview');
    }
    form.elements.url.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(updatePreview, 450); });
    updatePreview();
    if (!films.length) {
      form.querySelector('[type="submit"]').disabled = true;
      preview.textContent = 'Mark a film as watched or log a viewing first.';
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const movie = db.movies.find(m => String(m.id) === form.elements.movieId.value);
      const url = safeExternalUrl(form.elements.url.value.trim()), title = form.elements.title.value.trim();
      if (!movie || !url || !title) { toast('Choose a film and enter a title and valid clip URL.'); return; }
      const clip = { id: original ? original.id : id(), title, url, description: form.elements.description.value.trim() };
      if (original) originalMovie.favoriteClips = (originalMovie.favoriteClips || []).filter(c => String(c.id) !== String(original.id));
      movie.favoriteClips = movie.favoriteClips || [];
      movie.favoriteClips.push(clip);
      save(); closeModal();
      if (page === 'clips') render(); else details(movie.id);
      toast(original ? 'Clip updated' : 'Favorite clip added');
    });
  };
  window.addFavoriteClip = function (movieId) { window.openClipEditor(movieId); };

  window.clipCard = function (movie, clip) {
    const url = safeExternalUrl(clip.url);
    const player = clipPlayer(url, clip.title || movie.title);
    return `<article class="panel clip-card"><div class="clip-heading"><div><b>${esc(clip.title || 'Favorite clip')}</b><small>${esc(movie.title)}${movie.year ? ' · ' + esc(movie.year) : ''}</small></div>
      <div class="clip-card-actions"><button type="button" class="btn small" data-clip-edit="${esc(clip.id)}" data-clip-movie="${esc(movie.id)}">Edit</button><button type="button" class="btn small" data-clip-remove="${esc(clip.id)}" data-clip-movie="${esc(movie.id)}">Remove</button></div></div>
      ${player}${clip.description ? `<p class="clip-description">${esc(clip.description)}</p>` : ''}
      ${url && !player.includes('Watch on YouTube') ? `<a class="clip-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open original clip ↗</a>` : ''}</article>`;
  };
  document.addEventListener('click', function (event) {
    const edit = event.target.closest('[data-clip-edit]'), remove = event.target.closest('[data-clip-remove]');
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
    button.type = 'button'; button.className = 'btn primary'; button.dataset.addClip = '1';
    button.textContent = '＋ Add clip'; button.onclick = function () { window.openClipEditor(); };
    heading.append(button);
  };
})();
