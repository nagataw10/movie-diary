/* Tujuan modul
 * Mengatur tampilan daftar koleksi, filter, dan interaksi kartu.
 */
(function () {
  'use strict';
  const SIZE = 6,
    clipState = {
      film: '',
      category: '',
      source: '',
      query: '',
      sort: 'recent',
      layout: 'grid',
      page: 0,
    };
  const listState = { tag: '', genre: '', page: 0, signature: '' };
  const safe = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const categories = ['Scene', 'Dialogue', 'Music', 'Trailer', 'Behind the scenes', 'Other'];
  function videoId(raw) {
    try {
      const u = new URL(raw),
        host = u.hostname.toLowerCase().replace(/^www\./, ''),
        parts = u.pathname.split('/').filter(Boolean);
      let v = '';
      if (host === 'youtu.be') v = parts[0];
      else if (
        ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)
      )
        v =
          u.searchParams.get('v') ||
          (['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : '');
      return /^[A-Za-z0-9_-]{11}$/.test(v || '') ? v : '';
    } catch {
      return '';
    }
  }
  function source(raw) {
    if (videoId(raw)) return 'YouTube';
    try {
      return /\.(mp4|webm|ogg)$/i.test(new URL(raw).pathname) ? 'Direct video' : 'Other';
    } catch {
      return 'Other';
    }
  }
  function pageNav(container, key, total, current, move) {
    const parent = container.parentElement;
    if (!parent) return;
    parent.querySelectorAll('[data-collection-nav="' + key + '"]').forEach((n) => n.remove());
    const pages = Math.ceil(total / SIZE);
    if (pages <= 1) return;
    const make = () => {
      const nav = document.createElement('nav');
      nav.className = 'studio-page-nav';
      nav.dataset.collectionNav = key;
      nav.setAttribute('aria-label', key + ' pages');
      nav.innerHTML =
        '<button type="button" aria-label="Previous page">← Previous</button><span aria-live="polite">' +
        (current * SIZE + 1) +
        '–' +
        Math.min(total, (current + 1) * SIZE) +
        ' of ' +
        total +
        ' · ' +
        (current + 1) +
        ' / ' +
        pages +
        '</span><button type="button" aria-label="Next page">Next →</button>';
      const buttons = nav.querySelectorAll('button');
      buttons[0].disabled = current === 0;
      buttons[1].disabled = current === pages - 1;
      buttons[0].onclick = () => move(-1);
      buttons[1].onclick = () => move(1);
      return nav;
    };
    container.before(make());
    container.after(make());
  }
  function enableSwipe(container, move) {
    if (container._swipeMove) {
      container._swipeMove = move;
      return;
    }
    container._swipeMove = move;
    let start = null;
    container.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) start = [e.touches[0].clientX, e.touches[0].clientY];
      },
      { passive: true },
    );
    container.addEventListener(
      'touchend',
      (e) => {
        if (!start || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - start[0],
          dy = e.changedTouches[0].clientY - start[1];
        start = null;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5)
          container._swipeMove(dx < 0 ? 1 : -1);
      },
      { passive: true },
    );
    container.addEventListener(
      'touchcancel',
      () => {
        start = null;
      },
      { passive: true },
    );
  }
  function movePage(container, state, total, delta, redraw) {
    const p = Math.max(0, Math.min(Math.ceil(total / SIZE) - 1, state.page + delta));
    if (p === state.page) return;
    state.page = p;
    redraw();
    const updated = document.getElementById(container.id);
    if (updated) {
      updated.classList.remove('studio-enter-next', 'studio-enter-prev');
      void updated.offsetWidth;
      updated.classList.add(delta > 0 ? 'studio-enter-next' : 'studio-enter-prev');
    }
    updated?.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
  function clipThumb(m, c) {
    const yt = videoId(c.url),
      url = yt ? 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg' : safeExternalUrl(m.poster);
    return (
      '<span class="studio-clip-thumb" style="--thumb-hue:' +
      playlistHue({ name: m.title }) +
      '">' +
      (url
        ? '<img loading="lazy" src="' + safe(url) + '" alt="">'
        : '<span class="studio-thumb-initials">' + safe(initials(m.title)) + '</span>') +
      '<span class="studio-play" aria-hidden="true">▶</span><span class="studio-source">' +
      safe(source(c.url)) +
      '</span>' +
      (c.duration ? '<span class="studio-duration">' + safe(c.duration) + '</span>' : '') +
      '</span>'
    );
  }
  function clipCardStudio(m, c) {
    return (
      '<article class="studio-clip-card"><button type="button" class="studio-clip-open" data-open-clip="' +
      safe(c.id) +
      '" data-movie="' +
      safe(m.id) +
      '" aria-label="Play ' +
      safe(c.title) +
      '">' +
      clipThumb(m, c) +
      '</button>' +
      '<div class="studio-clip-copy"><button type="button" class="studio-card-title" data-open-clip="' +
      safe(c.id) +
      '" data-movie="' +
      safe(m.id) +
      '">' +
      safe(c.title || 'Favorite clip') +
      '</button>' +
      '<span class="studio-film-pill">' +
      safe(m.title) +
      (m.year ? ' · ' + safe(m.year) : '') +
      '</span>' +
      (c.category ? '<span class="studio-category">' + safe(c.category) + '</span>' : '') +
      (c.description ? '<p>' + safe(c.description) + '</p>' : '') +
      '<div class="studio-card-actions"><button type="button" class="btn small" data-clip-edit="' +
      safe(c.id) +
      '" data-clip-movie="' +
      safe(m.id) +
      '">Edit</button><button type="button" class="btn small" data-clip-remove="' +
      safe(c.id) +
      '" data-clip-movie="' +
      safe(m.id) +
      '">Remove</button></div></div></article>'
    );
  }
  function openClip(mid, cid) {
    const m = db.movies.find((x) => String(x.id) === String(mid)),
      c = m && (m.favoriteClips || []).find((x) => String(x.id) === String(cid));
    if (!c) return;
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Favorite clip</span><h2>' +
        safe(c.title) +
        '</h2></div><button class="btn small" type="button" data-close-clip aria-label="Close">✕</button></div>' +
        '<div class="modalbody studio-clip-player">' +
        clipPlayer(c.url, c.title) +
        '<p class="cardmeta">' +
        safe(m.title) +
        (m.year ? ' · ' + safe(m.year) : '') +
        '</p>' +
        (c.description
          ? '<p class="studio-clip-description">' + safe(c.description) + '</p>'
          : '') +
        '<div class="studio-card-actions"><button type="button" class="btn" data-clip-edit="' +
        safe(c.id) +
        '" data-clip-movie="' +
        safe(m.id) +
        '">Edit clip</button><button type="button" class="btn" data-remove-open-clip>Remove</button></div></div>',
    );
    const overlay = document.getElementById('overlay');
    overlay.querySelector('[data-close-clip]').onclick = () => closeModal();
    overlay.querySelector('[data-remove-open-clip]').onclick = () => {
      closeModal();
      deleteFavoriteClip(m.id, c.id);
    };
  }
  function clipResults() {
    const gallery = document.getElementById('studioClipGallery');
    if (!gallery) return;
    const all = db.movies.flatMap((m) => (m.favoriteClips || []).map((c) => ({ m, c })));
    const q = clipState.query.trim().toLowerCase();
    const items = all.filter(
      ({ m, c }) =>
        (!clipState.film || String(m.id) === clipState.film) &&
        (!clipState.category || (c.category || 'Uncategorized') === clipState.category) &&
        (!clipState.source || source(c.url) === clipState.source) &&
        (!q ||
          [m.title, m.year, c.title, c.description, c.category]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
    items.sort((a, b) =>
      clipState.sort === 'title'
        ? String(a.c.title).localeCompare(String(b.c.title))
        : clipState.sort === 'film'
          ? a.m.title.localeCompare(b.m.title)
          : String(b.c.createdAt || '').localeCompare(String(a.c.createdAt || '')),
    );
    clipState.page = Math.min(clipState.page, Math.max(0, Math.ceil(items.length / SIZE) - 1));
    gallery.className =
      'studio-gallery ' + (clipState.layout === 'list' ? 'studio-list' : 'studio-grid');
    gallery.innerHTML = items.length
      ? items
          .slice(clipState.page * SIZE, (clipState.page + 1) * SIZE)
          .map(({ m, c }) => clipCardStudio(m, c))
          .join('')
      : '<div class="studio-empty"><span>🎬</span><strong>No clips match your filters</strong><p>Add a clip or try another filter.</p></div>';
    gallery
      .querySelectorAll('[data-open-clip]')
      .forEach((b) => (b.onclick = () => openClip(b.dataset.movie, b.dataset.openClip)));
    gallery.querySelectorAll('.studio-clip-thumb img').forEach(
      (img) =>
        (img.onerror = () => {
          img.remove();
        }),
    );
    const count = document.getElementById('studioClipCount');
    if (count) count.textContent = items.length + ' ' + (items.length === 1 ? 'clip' : 'clips');
    const move = (d) => movePage(gallery, clipState, items.length, d, clipResults);
    pageNav(gallery, 'clips', items.length, clipState.page, move);
    enableSwipe(gallery, move);
  }
  function renderClipsStudio() {
    nav();
    const view = document.getElementById('view');
    if (!view) return;
    const films = db.movies
      .filter((m) => (m.favoriteClips || []).length)
      .slice()
      .sort((a, b) => a.title.localeCompare(b.title));
    if (clipState.film && !films.some((m) => String(m.id) === clipState.film)) clipState.film = '';
    view.innerHTML =
      '<div class="collection-studio"><header class="cs-header"><div><span class="cs-kicker">YOUR COLLECTION</span><h1>Favorite clips</h1><p>Memorable scenes and movie clips saved from your films.</p></div><button type="button" class="btn primary" data-add-clip>＋ Add clip</button></header>' +
      '<div class="cs-toolbar"><div class="cs-film-pills" aria-label="Filter clips by film"><button type="button" data-film-filter="" aria-pressed="' +
      !clipState.film +
      '">All films</button>' +
      films
        .map(
          (m) =>
            '<button type="button" data-film-filter="' +
            safe(m.id) +
            '" aria-pressed="' +
            (String(m.id) === clipState.film) +
            '">' +
            safe(m.title) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="cs-filter-row"><input type="search" class="field" id="studioClipSearch" placeholder="Search clips, films or notes…" aria-label="Search clips" value="' +
      safe(clipState.query) +
      '">' +
      '<select class="field" id="studioClipCategory" aria-label="Clip category"><option value="">All categories</option>' +
      [...categories, 'Uncategorized'].map((c) => '<option>' + safe(c) + '</option>').join('') +
      '</select>' +
      '<select class="field" id="studioClipSource" aria-label="Clip source"><option value="">All sources</option><option>YouTube</option><option>Direct video</option><option>Other</option></select>' +
      '<select class="field" id="studioClipSort" aria-label="Sort clips"><option value="recent">Recently added</option><option value="title">Clip title A–Z</option><option value="film">Film title A–Z</option></select>' +
      '<div class="cs-view-toggle"><button type="button" data-layout="grid" aria-label="Grid view">▦</button><button type="button" data-layout="list" aria-label="List view">☰</button></div></div></div>' +
      '<div class="cs-results-label" id="studioClipCount"></div><div id="studioClipGallery"></div></div>';
    view.querySelector('[data-add-clip]').onclick = () => openClipEditor();
    view.querySelectorAll('[data-film-filter]').forEach(
      (b) =>
        (b.onclick = () => {
          clipState.film = b.dataset.filmFilter;
          clipState.page = 0;
          view
            .querySelectorAll('[data-film-filter]')
            .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          clipResults();
        }),
    );
    const search = view.querySelector('#studioClipSearch'),
      cat = view.querySelector('#studioClipCategory'),
      src = view.querySelector('#studioClipSource');
    search.oninput = () => {
      clipState.query = search.value;
      clipState.page = 0;
      clipResults();
    };
    cat.value = clipState.category;
    src.value = clipState.source;
    cat.onchange = () => {
      clipState.category = cat.value;
      clipState.page = 0;
      clipResults();
    };
    src.onchange = () => {
      clipState.source = src.value;
      clipState.page = 0;
      clipResults();
    };
    const sort = view.querySelector('#studioClipSort');
    sort.value = clipState.sort;
    sort.onchange = () => {
      clipState.sort = sort.value;
      clipState.page = 0;
      clipResults();
    };
    const layout = () =>
      view
        .querySelectorAll('[data-layout]')
        .forEach((b) =>
          b.setAttribute('aria-pressed', String(b.dataset.layout === clipState.layout)),
        );
    view.querySelectorAll('[data-layout]').forEach(
      (b) =>
        (b.onclick = () => {
          clipState.layout = b.dataset.layout;
          clipState.page = 0;
          layout();
          clipResults();
        }),
    );
    layout();
    clipResults();
  }
  function playlistCardStudio(p) {
    const { movies, count, runtime, avgRating } = p.metrics;
    const bg = safeExternalUrl(p.backgroundImage),
      color = /^#[0-9a-f]{6}$/i.test(p.backgroundColor || '') ? p.backgroundColor : '';
    return (
      '<button type="button" class="studio-playlist-card" data-open-playlist="' +
      safe(p.id) +
      '">' +
      '<span class="studio-playlist-art" style="--thumb-hue:' +
      playlistHue(p) +
      ';' +
      (color ? 'background-color:' + color + ';' : '') +
      '">' +
      (bg ? '<img class="studio-playlist-bg" src="' + safe(bg) + '" alt="">' : '') +
      '<span class="studio-fan">' +
      (movies.length
        ? movies
            .slice(0, 3)
            .map(
              (m, i) =>
                '<span class="studio-fan-poster fan-' +
                i +
                '">' +
                (m.poster
                  ? '<img src="' + safe(m.poster) + '" alt="" loading="lazy">'
                  : safe(initials(m.title))) +
                '</span>',
            )
            .join('')
        : '<span class="studio-fan-empty">＋</span>') +
      '</span>' +
      '<span class="studio-art-tag">' +
      safe(p.tag || 'Collection') +
      '</span></span>' +
      '<span class="studio-playlist-copy"><strong>' +
      safe(p.name) +
      '</strong><span>' +
      safe(p.description || 'A personal collection of films.') +
      '</span>' +
      '<span class="studio-playlist-meta"><b>' +
      count +
      ' ' +
      (count === 1 ? 'film' : 'films') +
      '</b><b>' +
      safe(playlistRuntime(runtime)) +
      '</b>' +
      (avgRating ? '<b>★ ' + safe(avgRating) + '</b>' : '') +
      '</span></span></button>'
    );
  }
  function ensurePlaylistFilters() {
    const toolbar = document.querySelector('#view .playlist-controls');
    if (!toolbar) return;
    const shelf = toolbar.querySelector('#playlistShelfBtn');
    if (shelf) {
      shelf.textContent = 'List';
      shelf.setAttribute('aria-label', 'List view');
    }
    if (toolbar.querySelector('.studio-playlist-filters')) return;
    const box = document.createElement('div');
    box.className = 'studio-playlist-filters';
    box.innerHTML =
      '<select class="field" aria-label="Filter playlists by tag"><option value="">All tags</option></select><select class="field" aria-label="Filter playlists by genre"><option value="">All genres</option></select>';
    toolbar.append(box);
    const [tag, genre] = box.querySelectorAll('select');
    [...new Set(db.playlists.map((p) => String(p.tag || '').trim()).filter(Boolean))]
      .sort()
      .forEach((v) => tag.add(new Option(v, v)));
    [...new Set(db.movies.flatMap((m) => (Array.isArray(m.genres) ? m.genres : [])))]
      .sort()
      .forEach((v) => genre.add(new Option(v, v)));
    tag.value = listState.tag;
    genre.value = listState.genre;
    tag.onchange = () => {
      listState.tag = tag.value;
      listState.page = 0;
      window.renderPlaylistCards();
    };
    genre.onchange = () => {
      listState.genre = genre.value;
      listState.page = 0;
      window.renderPlaylistCards();
    };
    const sort = toolbar.querySelector('select.field');
    if (sort && !Array.from(sort.options).some((o) => o.value === 'name'))
      sort.add(new Option('Name A–Z', 'name'));
  }
  window.renderPlaylistCards = function () {
    const container = document.getElementById('playlistContainer');
    if (!container) return;
    ensurePlaylistFilters();
    const signature = [
      playlistSearch,
      playlistSort,
      listState.tag,
      listState.genre,
      playlistLayout,
    ].join('|');
    if (signature !== listState.signature) {
      listState.page = 0;
      listState.signature = signature;
    }
    const picked = new Set(db.playlists.flatMap((p) => p.movieIds || [])),
      watched = db.movies.filter((m) => m.status === 'Watched');
    const stats = document.getElementById('playlistStatsStrip'),
      label = document.getElementById('playlistCountLabel');
    if (stats)
      stats.innerHTML =
        '<span><b>' +
        db.playlists.length +
        '</b> collections</span><i>·</i><span><b>' +
        picked.size +
        '</b> films curated</span><i>·</i><span><b>' +
        watched.filter((m) => !picked.has(m.id)).length +
        '</b> watched films ready to curate</span>';
    const q = String(playlistSearch || '')
      .trim()
      .toLowerCase();
    let items = db.playlists
      .map((p) => ({ ...p, metrics: playlistMetrics(p) }))
      .filter(
        (p) =>
          (!listState.tag || p.tag === listState.tag) &&
          (!listState.genre ||
            p.metrics.movies.some((m) => (m.genres || []).includes(listState.genre))) &&
          (!q ||
            [
              p.name,
              p.description,
              p.tag,
              ...p.metrics.movies.map((m) => [m.title, m.director, ...(m.genres || [])].join(' ')),
            ]
              .join(' ')
              .toLowerCase()
              .includes(q)),
      );
    items.sort((a, b) =>
      playlistSort === 'films'
        ? b.metrics.count - a.metrics.count
        : playlistSort === 'rating'
          ? (Number(b.metrics.avgRating) || 0) - (Number(a.metrics.avgRating) || 0)
          : playlistSort === 'name'
            ? a.name.localeCompare(b.name)
            : playlistTimestamp(b) - playlistTimestamp(a),
    );
    listState.page = Math.min(listState.page, Math.max(0, Math.ceil(items.length / SIZE) - 1));
    if (label)
      label.textContent = items.length + ' ' + (items.length === 1 ? 'playlist' : 'playlists');
    container.className =
      'studio-gallery ' + (playlistLayout === 'grid' ? 'studio-grid' : 'studio-list');
    container.innerHTML = items.length
      ? items
          .slice(listState.page * SIZE, (listState.page + 1) * SIZE)
          .map(playlistCardStudio)
          .join('')
      : '<div class="studio-empty"><span>🗂️</span><strong>' +
        (db.playlists.length ? 'No matching playlists' : 'Your first playlist is waiting') +
        '</strong><p>Create a playlist or adjust your filters.</p>' +
        (db.playlists.length
          ? ''
          : '<button type="button" class="btn primary" data-new-playlist>＋ New playlist</button>') +
        '</div>';
    container
      .querySelectorAll('[data-open-playlist]')
      .forEach((b) => (b.onclick = () => showPlaylist(b.dataset.openPlaylist)));
    container.querySelector('[data-new-playlist]')?.addEventListener('click', () => newPlaylist());
    container.querySelectorAll('img').forEach((img) => (img.onerror = () => img.remove()));
    document
      .getElementById('playlistGridBtn')
      ?.classList.toggle('active', playlistLayout === 'grid');
    document
      .getElementById('playlistShelfBtn')
      ?.classList.toggle('active', playlistLayout === 'shelf');
    const move = (d) => movePage(container, listState, items.length, d, window.renderPlaylistCards);
    pageNav(container, 'playlists', items.length, listState.page, move);
    enableSwipe(container, move);
  };
  const previousRender = window.render;
  window.render = function () {
    if (page === 'clips') {
      renderClipsStudio();
      return;
    }
    return previousRender();
  };
  if (page === 'clips' || page === 'playlists') window.render();
})();
