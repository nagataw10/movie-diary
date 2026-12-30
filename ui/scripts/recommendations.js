/* Tujuan modul
 * Menghitung rekomendasi berdasarkan arsip lokal.
 */
window.localRecQuery = '';
var navBase = nav;
nav = function () {
  navBase();
  var n = document.getElementById('nav'),
    m = document.getElementById('mobileNav');
  if (n && !n.querySelector('[data-local-rec]')) {
    var b = document.createElement('button');
    b.className = 'navbtn';
    b.dataset.localRec = '1';
    b.innerHTML = '<span>For you ✨</span>';
    b.onclick = function () {
      go('recommendations');
    };
    n.appendChild(b);
  }
  if (
    m &&
    !Array.from(m.options).some(function (o) {
      return o.value === 'recommendations';
    })
  ) {
    var o = document.createElement('option');
    o.value = 'recommendations';
    o.textContent = 'For you ✨';
    m.appendChild(o);
  }
  var b = n && n.querySelector('[data-local-rec]');
  if (b) b.classList.toggle('active', page === 'recommendations');
};
var renderBase = render;
render = function () {
  if (page === 'recommendations') {
    nav();
    startQuoteCarousel();
    var seeds = db.movies.filter(function (m) {
        return m.status === 'Watched' || m.favorite;
      }),
      aff = {};
    seeds.forEach(function (m) {
      var w = (m.favorite ? 1.5 : 1) + Math.max(0, movieRating(m)) / 5;
      (m.genres || []).forEach(function (g) {
        aff[g] = (aff[g] || 0) + w;
      });
    });
    var q = window.localRecQuery.toLowerCase(),
      xs = db.movies
        .filter(function (m) {
          return m.status !== 'Watched' && m.status !== 'Dropped';
        })
        .map(function (m) {
          var why = (m.genres || []).filter(function (g) {
              return aff[g];
            }),
            score = why.reduce(function (n, g) {
              return n + aff[g];
            }, 0);
          return { m: m, why: why, score: score };
        })
        .filter(function (x) {
          var m = x.m;
          return (
            !q ||
            [
              m.title,
              m.director,
              (m.genres || []).join(' '),
              (m.cast || []).join(' '),
              m.synopsis || '',
            ]
              .join(' ')
              .toLowerCase()
              .includes(q)
          );
        })
        .sort(function (a, b) {
          return b.score - a.score || a.m.title.localeCompare(b.m.title);
        }),
      cards = xs
        .map(function (x) {
          return (
            '<div>' +
            posterCard(x.m) +
            '<div class="cardmeta" style="margin-top:6px">' +
            (x.why.length
              ? 'Matches your genres: ' + x.why.map(esc).join(', ')
              : 'Picked from your watchlist') +
            '</div></div>'
          );
        })
        .join(''),
      view = document.getElementById('view');
    view.innerHTML =
      '<div class="headingrow"><div><div class="eyebrow">Picked from your own archive</div><h1 class="title">For you ✨</h1><p class="subtitle">Local recommendations based on genres you watch, favorite, and rate highly.</p></div></div><div class="toolbar"><input class="field" type="search" placeholder="Search titles, genres, directors, or cast…" value="' +
      esc(window.localRecQuery) +
      '" oninput="window.localRecQuery=this.value;refreshLocalRecommendations()"></div>' +
      '<div id="localRecommendationResults">' +
      (xs.length
        ? '<div class="grid">' + cards + '</div>'
        : '<div class="empty"><div class="emptyicon">✳</div><h3>No matching films yet</h3><p>Add films to your watchlist, ratings, and favorites to make recommendations more personal.</p><button class="btn primary" onclick="go(&quot;watchlist&quot;)">Open watchlist</button></div>') +
      '</div>';
    return;
  }
  renderBase();
  if (page === 'statistics') {
    var now = new Date(),
      months = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1),
        k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      months.push({
        label: d.toLocaleDateString('id-ID', { month: 'short' }),
        n: db.logs.filter(function (l) {
          return String(l.date || '').slice(0, 7) === k;
        }).length,
      });
    }
    var max = Math.max(
        1,
        ...months.map(function (x) {
          return x.n;
        }),
      ),
      days = new Set(
        db.logs
          .map(function (l) {
            return l.date;
          })
          .filter(Boolean),
      ).size,
      rw = db.logs.filter(function (l) {
        return l.rewatch;
      }),
      titles = {};
    rw.forEach(function (l) {
      var m = db.movies.find(function (x) {
        return x.id === l.movieId;
      });
      if (m) titles[m.title] = (titles[m.title] || 0) + 1;
    });
    var top = Object.entries(titles)
        .sort(function (a, b) {
          return b[1] - a[1];
        })
        .slice(0, 5),
      rc = [1, 2, 3, 4, 5].map(function (n) {
        return db.logs.filter(function (l) {
          return Math.round(Number(l.rating) || 0) === n;
        }).length;
      }),
      rmax = Math.max(1, ...rc),
      monthHtml = months
        .map(function (x) {
          return (
            '<div class="genreline"><span>' +
            esc(x.label) +
            '</span><div class="bar"><i style="width:' +
            (100 * x.n) / max +
            '%"></i></div><b>' +
            x.n +
            '</b></div>'
          );
        })
        .join(''),
      ratingHtml = rc
        .map(function (n, i) {
          return (
            '<div class="genreline"><span>' +
            '★'.repeat(i + 1) +
            '</span><div class="bar"><i style="width:' +
            (100 * n) / rmax +
            '%"></i></div><b>' +
            n +
            '</b></div>'
          );
        })
        .join(''),
      rewatchHtml = top.length
        ? top
            .map(function (x) {
              return (
                '<div class="playlist"><span>' + esc(x[0]) + '</span><b>' + x[1] + '×</b></div>'
              );
            })
            .join('')
        : '<p class="cardmeta">Mark sessions as rewatches to see them here.</p>',
      extra =
        '<div class="stats"><div class="stat"><div class="statlabel">Viewing days</div><div class="statvalue">' +
        days +
        '</div><div class="statnote">unique dates logged</div></div><div class="stat"><div class="statlabel">Rewatch sessions</div><div class="statvalue">' +
        rw.length +
        '</div><div class="statnote">rewatch sessions</div></div><div class="stat"><div class="statlabel">Sessions per film</div><div class="statvalue">' +
        (db.movies.length ? (db.logs.length / db.movies.length).toFixed(1) : '0.0') +
        '</div><div class="statnote">across your archive</div></div></div><div class="twocol">' +
        section('Viewing activity', 'Last 6 months', '<div class="panel">' + monthHtml + '</div>') +
        section(
          'Rating distribution',
          'Across viewing sessions',
          '<div class="panel">' + ratingHtml + '</div>',
        ) +
        section(
          'Most rewatches',
          top.length + ' titles',
          '<div class="panel">' + rewatchHtml + '</div>',
        ) +
        '</div>';
    document.getElementById('view').insertAdjacentHTML('beforeend', extra);
  }
};
