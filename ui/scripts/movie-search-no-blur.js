/* Tujuan modul
 * Memperbarui hasil pencarian film sambil mempertahankan fokus input.
 */
window.refreshMovieSearchResults = function () {
  if (!['movies', 'watchlist', 'favorites'].includes(page)) return;
  var search = String(query || '').toLowerCase(),
    list = db.movies
      .filter(function (m) {
        return page === 'watchlist'
          ? m.status === 'Want to Watch' || m.status === 'Upcoming'
          : page === 'favorites'
            ? m.favorite
            : true;
      })
      .filter(function (m) {
        return (
          !search ||
          [
            m.title,
            m.director,
            (m.genres || []).join(' '),
            (m.cast || []).join(' '),
            m.synopsis || '',
            m.review || '',
            m.recap || '',
            m.type || 'movie',
            (Array.isArray(m.studios) ? m.studios : []).join(' '),
          ]
            .join(' ')
            .toLowerCase()
            .includes(search)
        );
      })
      .filter(function (m) {
        return page === 'watchlist' || filter === 'All films' || m.status === filter;
      })
      .filter(function (m) {
        return (
          typeFilter === 'All types' ||
          (m.type || 'movie') === (typeFilter === 'Series' ? 'series' : 'movie')
        );
      })
      .filter(function (m) {
        return genreFilter === 'All genres' || (m.genres || []).includes(genreFilter);
      })
      .filter(function (m) {
        return !yearFilter || String(m.year || '') === yearFilter;
      });
  list.sort(function (a, b) {
    return sortBy === 'title'
      ? a.title.localeCompare(b.title)
      : sortBy === 'year'
        ? Number(b.year || 0) - Number(a.year || 0)
        : sortBy === 'rating'
          ? movieRating(b) - movieRating(a)
          : (b.created || '').localeCompare(a.created || '');
  });
  var grid = document.querySelector('#view .movie-results-grid');
  if (!grid) {
    render();
    return;
  }
  grid.innerHTML = list.length
    ? list.map(posterCard).join('')
    : '<div class="empty" style="grid-column:1/-1"><h3>Nothing here yet</h3><p>Try changing your filters or add a film to your diary.</p></div>';
  var subtitle = document.querySelector('#view .headingrow .subtitle');
  if (subtitle)
    subtitle.textContent =
      list.length + ' ' + (list.length === 1 ? 'film' : 'films') + ' in this view';
};
