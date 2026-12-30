/* Tujuan modul
 * Mengatur tampilan jurnal tontonan dan ringkasan terkait.
 */
(function () {
  'use strict';
  const safe = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const oldNav = window.nav,
    oldGo = window.go,
    oldRender = window.render;
  window.nav = function () {
    oldNav();
    document.querySelector('#nav [data-local-rec]')?.remove();
    const mobile = document.getElementById('mobileNav');
    if (mobile) {
      [...mobile.options].filter((o) => o.value === 'recommendations').forEach((o) => o.remove());
      const labels = { reviews: '📓 Journal', calendar: '📅 Calendar' };
      [...mobile.options].forEach((o) => {
        if (labels[o.value]) o.textContent = labels[o.value];
      });
    }
    const icons = {
      dashboard: '🏠',
      movies: '🎞️',
      watchlist: '🔖',
      history: '🎟️',
      favorites: '💖',
      clips: '✂️',
      playlists: '🗂️',
      people: '👥',
      statistics: '📊',
      calendar: '📅',
      reviews: '📓',
    };
    document.querySelectorAll('#nav .navbtn').forEach((b) => {
      const route =
        b.getAttribute('onclick')?.match(/go\('([^']+)'\)/)?.[1] ||
        (b.hasAttribute('data-people') ? 'people' : '');
      if (icons[route]) b.dataset.navIcon = icons[route];
      if (route === 'reviews' && b.firstChild?.nodeType === 3) b.firstChild.textContent = 'Journal';
    });
  };
  window.go = function (next) {
    if (next === 'recommendations') {
      oldGo('dashboard');
      requestAnimationFrame(() =>
        document
          .getElementById('overviewRecommendations')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      );
      return;
    }
    return oldGo(next);
  };
  function recommendations(view) {
    const affinity = new Map();
    db.movies
      .filter((m) => m.status === 'Watched' || m.favorite)
      .forEach((m) => {
        const weight = 1 + (m.favorite ? 1.5 : 0) + Math.max(0, Number(movieRating(m)) || 0) / 5;
        (Array.isArray(m.genres) ? m.genres : []).forEach((g) =>
          affinity.set(g, (affinity.get(g) || 0) + weight),
        );
      });
    const picks = db.movies
      .filter((m) => m.status === 'Want to Watch' || m.status === 'Upcoming')
      .map((m) => {
        const matches = (Array.isArray(m.genres) ? m.genres : [])
          .filter((g) => affinity.has(g))
          .sort((a, b) => affinity.get(b) - affinity.get(a));
        return { m, matches, score: matches.reduce((n, g) => n + affinity.get(g), 0) };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          String(b.m.created || '').localeCompare(String(a.m.created || '')) ||
          a.m.title.localeCompare(b.m.title),
      )
      .slice(0, 8);
    const section = document.createElement('section');
    section.className = 'section overview-recommendations';
    section.id = 'overviewRecommendations';
    section.innerHTML =
      '<div class="sectionhead"><div><span class="journal-kicker">✨ FROM YOUR WATCHLIST</span><h2>Recommended for you</h2></div><button type="button" class="btn small" data-watchlist>View watchlist →</button></div>' +
      '<p class="recommendation-description">Local picks based on the genres you watch, favorite, and rate.</p>' +
      (picks.length
        ? '<div class="grid recommendation-grid">' +
          picks
            .map(
              ({ m, matches }) =>
                '<div class="recommendation-item">' +
                posterCard(m) +
                '<p class="recommendation-reason">' +
                (matches.length
                  ? '✦ Matches ' + matches.slice(0, 2).map(safe).join(' · ')
                  : 'From your watchlist') +
                '</p></div>',
            )
            .join('') +
          '</div>'
        : '<div class="journal-empty"><span>✨</span><div><strong>No picks yet</strong><p>Add films to your watchlist to see recommendations here.</p></div></div>');
    section.querySelector('[data-watchlist]').onclick = () => window.go('watchlist');
    const first = view.querySelector(':scope > .section');
    if (first) first.after(section);
    else view.append(section);
  }
  function formatDate(value) {
    const d = new Date(String(value || '').slice(0, 10) + 'T12:00:00');
    return Number.isNaN(d.getTime())
      ? 'Date not recorded'
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function journal(view) {
    const movies = new Map(db.movies.map((m) => [String(m.id), m]));
    const logs = db.logs
      .filter((l) => (l.review || l.recap) && movies.has(String(l.movieId)))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    view.innerHTML =
      '<div class="journal-page"><header class="journal-head"><div><span class="journal-kicker">📓 PERSONAL SCRAPBOOK</span><h1>Your journal</h1><p>Stories, reviews, and little memories from your screenings.</p></div><button type="button" class="btn primary" data-log-watch>＋ Log a watch</button></header>' +
      (logs.length
        ? '<div class="journal-entries">' +
          logs
            .map((l) => {
              const m = movies.get(String(l.movieId)),
                r = Number(l.rating);
              return (
                '<article class="journal-entry"><div class="journal-entry-head"><button type="button" class="journal-poster" data-open-film="' +
                safe(m.id) +
                '" aria-label="Open ' +
                safe(m.title) +
                '">' +
                image(m) +
                '</button><div class="journal-entry-title"><small>' +
                safe(formatDate(l.date)) +
                (l.rewatch ? ' · Rewatch' : '') +
                '</small><button type="button" data-open-film="' +
                safe(m.id) +
                '">' +
                safe(m.title) +
                '</button>' +
                (r >= 1 && r <= 5
                  ? '<span class="journal-rating">★ ' + r.toFixed(1) + '</span>'
                  : '') +
                '</div></div>' +
                (l.review
                  ? '<section class="journal-note"><h3>✍️ Personal review</h3><p>' +
                    safe(l.review) +
                    '</p></section>'
                  : '') +
                (l.recap
                  ? '<section class="journal-note"><h3>📖 Story recap</h3><p>' +
                    safe(l.recap) +
                    '</p></section>'
                  : '') +
                '<footer><button type="button" class="btn small" data-edit-log="' +
                safe(l.id) +
                '" data-movie="' +
                safe(m.id) +
                '">Edit entry</button><button type="button" class="btn small" data-delete-log="' +
                safe(l.id) +
                '">Delete</button></footer></article>'
              );
            })
            .join('') +
          '</div>'
        : '<div class="journal-empty"><span>📓</span><div><strong>Your journal is waiting</strong><p>Save a review or story recap in a watch log to create an entry.</p></div></div>') +
      '</div>';
    view.querySelector('[data-log-watch]').onclick = () => openLog();
    view
      .querySelectorAll('[data-open-film]')
      .forEach((b) => (b.onclick = () => details(b.dataset.openFilm)));
    view
      .querySelectorAll('[data-edit-log]')
      .forEach((b) => (b.onclick = () => openLog(b.dataset.movie, b.dataset.editLog)));
    view
      .querySelectorAll('[data-delete-log]')
      .forEach((b) => (b.onclick = () => deleteLog(b.dataset.deleteLog)));
  }
  window.render = function () {
    if (page === 'reviews') {
      window.nav();
      journal(document.getElementById('view'));
      return;
    }
    const result = oldRender();
    if (page === 'dashboard') {
      const view = document.getElementById('view');
      if (view && !view.querySelector('#overviewRecommendations')) recommendations(view);
    }
    return result;
  };
  window.nav();
  if (page === 'dashboard' || page === 'reviews') window.render();
})();
