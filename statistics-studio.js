/* Tujuan modul
 * Menghitung dan menampilkan statistik dari riwayat tontonan.
 */
(function () {
  'use strict';
  let period = 'all';
  const escText = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const monthKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  function duration(n) {
    n = Math.max(0, Math.round(n));
    return Math.floor(n / 60) + 'h ' + (n % 60) + 'm';
  }
  function rating(log) {
    const n = Number(log.rating);
    return n >= 1 && n <= 5 ? n : 0;
  }
  function calculate() {
    const now = new Date(),
      year = String(now.getFullYear()),
      first = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const from = monthKey(first) + '-01',
      until = monthKey(now) + '-31';
    const logs = db.logs.filter((l) => {
      const day = String(l.date || '').slice(0, 10);
      return (
        period === 'all' ||
        (period === 'year' ? day.startsWith(year + '-') : day >= from && day <= until)
      );
    });
    const byId = new Map(db.movies.map((m) => [String(m.id), m]));
    const watchedIds = new Set(logs.map((l) => String(l.movieId)).filter((id) => byId.has(id)));
    if (period === 'all')
      db.movies.filter((m) => m.status === 'Watched').forEach((m) => watchedIds.add(String(m.id)));
    const films =
      period === 'all' ? db.movies : db.movies.filter((m) => watchedIds.has(String(m.id)));
    const genres = new Map();
    films.forEach((m) =>
      new Set(Array.isArray(m.genres) ? m.genres : []).forEach((g) =>
        genres.set(g, (genres.get(g) || 0) + 1),
      ),
    );
    const genreRows = [...genres].sort(
      (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])),
    );
    const scored = logs.map(rating).filter(Boolean),
      byFilm = new Map(),
      rewatches = new Map();
    logs.forEach((l) => {
      const id = String(l.movieId),
        m = byId.get(id),
        r = rating(l);
      if (m && r) {
        const v = byFilm.get(id) || { m, sum: 0, n: 0 };
        v.sum += r;
        v.n++;
        byFilm.set(id, v);
      }
      if (m && l.rewatch) {
        const v = rewatches.get(id) || { m, n: 0 };
        v.n++;
        rewatches.set(id, v);
      }
    });
    const top = [...byFilm.values()]
      .map((x) => ({ ...x, avg: x.sum / x.n }))
      .sort((a, b) => b.avg - a.avg || b.n - a.n || a.m.title.localeCompare(b.m.title))
      .slice(0, 5);
    const rw = [...rewatches.values()]
      .sort((a, b) => b.n - a.n || a.m.title.localeCompare(b.m.title))
      .slice(0, 5);
    const rwCount = logs.filter((l) => l.rewatch).length;
    const minutes = logs.reduce((sum, l) => {
      const m = byId.get(String(l.movieId)),
        saved = Number(l.runtime),
        eps = Number(l.episodes);
      const fallback =
        m?.type === 'series' && eps > 0 ? eps * (Number(m.episodeRuntime) || 0) : filmRuntime(m);
      return sum + (saved > 0 ? saved : Math.max(0, fallback || 0));
    }, 0);
    const months = [];
    const count = period === 'year' ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const d =
        period === 'year'
          ? new Date(now.getFullYear(), i, 1)
          : new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const key = monthKey(d);
      months.push({
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        key,
        n: logs.filter((l) => String(l.date || '').slice(0, 7) === key).length,
      });
    }
    const dist = [1, 2, 3, 4, 5].map((n) => ({
      n,
      count: scored.filter((r) => Math.max(1, Math.min(5, Math.round(r))) === n).length,
    }));
    return {
      year,
      logs,
      watched: watchedIds.size,
      watchlist: db.movies.filter((m) => ['Want to Watch', 'Upcoming'].includes(m.status)).length,
      avg: scored.length ? (scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1) : '—',
      minutes,
      genreRows,
      top,
      rw,
      rwCount,
      days: new Set(logs.map((l) => String(l.date || '').slice(0, 10)).filter(Boolean)).size,
      perFilm: watchedIds.size ? (logs.length / watchedIds.size).toFixed(1) : '—',
      months,
      dist,
    };
  }
  function panel(title, sub, body, extra = '') {
    return (
      '<section class="ms-panel ' +
      extra +
      '"><div class="ms-panel-head"><div><h2>' +
      title +
      '</h2><p>' +
      sub +
      '</p></div></div>' +
      body +
      '</section>'
    );
  }
  function empty(icon, title, text) {
    return (
      '<div class="ms-empty"><span aria-hidden="true">' +
      icon +
      '</span><strong>' +
      title +
      '</strong><p>' +
      text +
      '</p></div>'
    );
  }
  function bar(name, n, max, detail, kind = '') {
    return (
      '<div class="ms-bar-row ' +
      kind +
      '" title="' +
      escText(detail) +
      '"><span class="ms-bar-name">' +
      escText(name) +
      '</span><span class="ms-track"><i style="width:' +
      Math.min(100, (100 * n) / Math.max(1, max)) +
      '%"></i></span><b>' +
      n +
      '</b></div>'
    );
  }
  function renderStatistics() {
    const root = document.getElementById('view');
    if (!root) return;
    const d = calculate(),
      totalTags = d.genreRows.reduce((s, x) => s + x[1], 0),
      maxGenre = d.genreRows[0]?.[1] || 1;
    const kpis = [
      ['Films watched', d.watched, 'from your archive', '🎬', 'peach'],
      ['Watch sessions', d.logs.length, 'logged viewings', '🍿', 'mint'],
      ['Watchlist', d.watchlist, 'currently saved', '🔖', 'lilac'],
      ['Average rating', d.avg, 'out of 5.0', '⭐', 'gold'],
      ['Time watched', duration(d.minutes), 'total runtime', '⏱️', 'blue'],
    ];
    const genre = d.genreRows.length
      ? '<div class="ms-bars">' +
        d.genreRows
          .slice(0, 7)
          .map(([g, n]) =>
            bar(g, n, maxGenre, Math.round((n / totalTags) * 100) + '% of genre tags'),
          )
          .join('') +
        '</div>'
      : empty('🎭', 'No genres yet', 'Add genres to your films to see your collection.');
    const top = d.top.length
      ? '<div class="ms-ranking">' +
        d.top
          .map(
            (x, i) =>
              '<button type="button" class="ms-rank" data-film-index="' +
              i +
              '"><span class="ms-rank-num">' +
              String(i + 1).padStart(2, '0') +
              '</span><span class="ms-rank-copy"><strong>' +
              escText(x.m.title) +
              '</strong><small>' +
              escText(x.m.year || 'Year unknown') +
              '</small></span><span class="ms-rating">★ ' +
              x.avg.toFixed(1) +
              '</span></button>',
          )
          .join('') +
        '</div>'
      : empty('⭐', 'No ratings yet', 'Rate a viewing session to build your ranking.');
    const habits = [
      ['Viewing days', d.days, 'unique dates logged', '📅', 'peach'],
      ['Rewatch sessions', d.rwCount, 'rewatch sessions', '🔁', 'mint'],
      ['Sessions per film', d.perFilm, 'across this period', '📈', 'lilac'],
    ];
    const maxMonth = Math.max(1, ...d.months.map((x) => x.n));
    const chart =
      '<div class="ms-chart ' +
      (d.months.length > 6 ? 'ms-chart-year' : '') +
      '">' +
      d.months
        .map(
          (x) =>
            '<div class="ms-chart-col" title="' +
            escText(x.key + ': ' + x.n + ' sessions') +
            '"><b>' +
            x.n +
            '</b><span class="ms-chart-track"><i style="height:' +
            (100 * x.n) / maxMonth +
            '%"></i></span><small>' +
            x.label +
            '</small></div>',
        )
        .join('') +
      '</div>';
    const maxDist = Math.max(1, ...d.dist.map((x) => x.count));
    const dist =
      '<div class="ms-bars ms-rating-bars">' +
      d.dist
        .map((x) =>
          bar(
            x.n + ' ★',
            x.count,
            maxDist,
            (d.dist.reduce((s, v) => s + v.count, 0)
              ? Math.round((x.count / d.dist.reduce((s, v) => s + v.count, 0)) * 100)
              : 0) + '% of ratings',
          ),
        )
        .join('') +
      '</div>';
    const rw = d.rw.length
      ? '<div class="ms-ranking">' +
        d.rw
          .map(
            (x, i) =>
              '<button type="button" class="ms-rank" data-rewatch-index="' +
              i +
              '"><span class="ms-rank-num">' +
              String(i + 1).padStart(2, '0') +
              '</span><span class="ms-rank-copy"><strong>' +
              escText(x.m.title) +
              '</strong><small>' +
              escText(x.m.year || 'Year unknown') +
              '</small></span><span class="ms-rating">' +
              x.n +
              '×</span></button>',
          )
          .join('') +
        '</div>'
      : empty('🎟️', 'No rewatches logged yet', 'Mark a session as a rewatch to see it here.');
    root.innerHTML =
      '<div class="ms-page"><header class="ms-header"><div><span class="ms-kicker">The numbers behind your diary</span><h1>Statistics</h1><p>Calculated from your own films and viewing logs</p></div><div class="ms-periods" role="group" aria-label="Statistics period">' +
      [
        ['all', 'All time'],
        ['year', d.year],
        ['six', 'Last 6m'],
      ]
        .map(
          ([key, label]) =>
            '<button type="button" data-period="' +
            key +
            '" aria-pressed="' +
            (period === key) +
            '">' +
            label +
            '</button>',
        )
        .join('') +
      '</div></header>' +
      '<div class="ms-kpis">' +
      kpis
        .map(
          ([label, value, sub, icon, color]) =>
            '<article class="ms-kpi ms-' +
            color +
            '"><div><span>' +
            label +
            '</span><span aria-hidden="true">' +
            icon +
            '</span></div><strong>' +
            escText(value) +
            '</strong><small>' +
            sub +
            '</small></article>',
        )
        .join('') +
      '</div>' +
      '<div class="ms-main-grid">' +
      panel(
        'Genre collection',
        period === 'all' ? 'Genres across your archive · top 7' : 'Genres of watched films · top 7',
        genre + '<span class="ms-panel-badge">' + d.genreRows.length + ' genres</span>',
        'ms-genre-panel',
      ) +
      panel(
        'Highest rated',
        'By average session rating',
        top + '<span class="ms-panel-badge">Top 5</span>',
        'ms-high-panel',
      ) +
      '</div>' +
      '<div class="ms-habits">' +
      habits
        .map(
          ([label, value, sub, icon, color]) =>
            '<article class="ms-habit"><span class="ms-habit-icon ms-' +
            color +
            '" aria-hidden="true">' +
            icon +
            '</span><div><strong>' +
            label +
            '</strong><small>' +
            sub +
            '</small></div><b>' +
            value +
            '</b></article>',
        )
        .join('') +
      '</div>' +
      '<div class="ms-bottom-grid">' +
      panel(
        'Viewing activity',
        period === 'year' ? d.year : 'Last 6 months',
        chart,
        'ms-activity-panel',
      ) +
      panel('Rating distribution', 'Across sessions · nearest star', dist) +
      panel('Most rewatches', d.rw.length + ' titles', rw) +
      '</div></div>';
    root.querySelectorAll('[data-period]').forEach(
      (b) =>
        (b.onclick = () => {
          period = b.dataset.period;
          renderStatistics();
          root.querySelector('[data-period="' + period + '"]')?.focus({ preventScroll: true });
        }),
    );
    root
      .querySelectorAll('[data-film-index]')
      .forEach((b) => (b.onclick = () => details(d.top[Number(b.dataset.filmIndex)].m.id)));
    root
      .querySelectorAll('[data-rewatch-index]')
      .forEach((b) => (b.onclick = () => details(d.rw[Number(b.dataset.rewatchIndex)].m.id)));
  }
  const previousRender = window.render;
  window.render = function () {
    if (page === 'statistics') {
      nav();
      renderStatistics();
      return;
    }
    return previousRender();
  };
  if (page === 'statistics') window.render();
})();
