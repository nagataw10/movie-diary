/* Tujuan modul
 * Memperbarui hasil rekomendasi tanpa menghilangkan fokus input.
 */
window.refreshLocalRecommendations = function () {
  if (page !== 'recommendations') return;
  var seeds = db.movies.filter(function (m) {
      return m.status === 'Watched' || m.favorite;
    }),
    aff = {};
  seeds.forEach(function (m) {
    var weight = (m.favorite ? 1.5 : 1) + Math.max(0, movieRating(m)) / 5;
    (m.genres || []).forEach(function (g) {
      aff[g] = (aff[g] || 0) + weight;
    });
  });
  var q = String(window.localRecQuery || '').toLowerCase(),
    items = db.movies
      .filter(function (m) {
        return m.status !== 'Watched' && m.status !== 'Dropped';
      })
      .map(function (m) {
        var why = (m.genres || []).filter(function (g) {
            return aff[g];
          }),
          score = why.reduce(function (total, g) {
            return total + aff[g];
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
    cards = items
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
    container = document.getElementById('localRecommendationResults');
  if (!container) return;
  container.innerHTML = items.length
    ? '<div class="grid">' + cards + '</div>'
    : '<div class="empty"><div class="emptyicon">✳</div><h3>No matching films yet</h3><p>Add films to your watchlist, ratings, and favorites to make recommendations more personal.</p><button class="btn primary" onclick="go(&quot;watchlist&quot;)">Open watchlist</button></div>';
};
