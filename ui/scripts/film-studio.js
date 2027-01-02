/* Tujuan modul
 * Mengatur kolom film, status series, dan data yang disimpan dari formulir.
 */
(function () {
  var oldOpen = openMovie;
  openMovie = function (id) {
    oldOpen(id);
    var f = document.getElementById('movieForm');
    if (!f || f.dataset.scheduleEnhanced) return;
    f.dataset.scheduleEnhanced = '1';
    var type = f.elements.namedItem('type'),
      status = f.elements.namedItem('status'),
      current = db.movies.find(function (m) {
        return m.id === id;
      }),
      statusBox = status.closest('.formfield'),
      release = document.createElement('div');
    release.className = 'formfield';
    release.id = 'upcomingReleaseField';
    release.innerHTML = '<label>Release date</label><input class=field name=releaseDate type=date>';
    release.querySelector('input').value = (current && current.releaseDate) || '';
    status.add(new Option('Upcoming', 'Upcoming'));
    if (current && current.status) status.value = current.status;
    statusBox.after(release);
    var series = document.createElement('div');
    series.id = 'seriesProgressFields';
    series.className = 'formfield full';
    series.innerHTML =
      '<div class=formgrid><div class=formfield><label>Series status</label><select class=field name=seriesStatus><option value=ongoing>Ongoing</option><option value=completed>Completed</option></select></div><div class=formfield id=currentEpisodeField><label data-current-episode-label>Currently on episode</label><input class=field name=currentEpisode type=number min=1 max=10000 placeholder="e.g. 5"><span class=formhint data-current-episode-hint>Required while watching or when you drop a series.</span></div><div class=formfield full id=nextEpisodeDatesField><label>Next episode release dates <span class=optional-label>(optional, up to 2)</span></label><div class=formgrid><div class=formfield><input class=field name=nextEpisodeDate1 type=date aria-label="Next episode release date"></div><div class=formfield><input class=field name=nextEpisodeDate2 type=date aria-label="Following episode release date"></div></div><span class=formhint>Enter one or two upcoming episode dates.</span></div></div>';
    release.after(series);
    if (current) {
      f.elements.releaseDate.value = current.releaseDate || '';
      f.elements.seriesStatus.value = current.seriesStatus || 'ongoing';
      f.elements.currentEpisode.value = current.currentEpisode || '';
      f.elements.nextEpisodeDate1.value = (current.nextEpisodeDates || [])[0] || '';
      f.elements.nextEpisodeDate2.value = (current.nextEpisodeDates || [])[1] || '';
    }
    function refresh() {
      var upcoming = status.value === 'Upcoming';
      release.hidden = !upcoming;
      var isSeries = type.value === 'series';
      series.hidden = !isSeries;
      var ongoing = f.elements.seriesStatus.value === 'ongoing';
      var needsEpisode = ['Currently Watching', 'Dropped'].includes(status.value),
        episodeField = f.elements.currentEpisode,
        episodeRow = f.querySelector('#currentEpisodeField'),
        label = episodeRow.querySelector('[data-current-episode-label]'),
        total = Number(f.elements.episodeCount.value) || 0;
      episodeRow.hidden = !isSeries || (!ongoing && !needsEpisode);
      episodeField.required = isSeries && needsEpisode;
      episodeField.max = total || 10000;
      label.textContent = status.value === 'Dropped' ? 'Stopped at episode' : 'Currently on episode';
      episodeField.placeholder = total ? '1–' + total : 'e.g. 5';
      f.querySelector('#nextEpisodeDatesField').hidden = !isSeries || !ongoing;
    }
    status.addEventListener('change', refresh);
    type.addEventListener('change', refresh);
    f.elements.seriesStatus.addEventListener('change', refresh);
    f.elements.episodeCount.addEventListener('input', refresh);
    refresh();
    syncFilmTypeFields();
  };
  var oldSave = saveMovie;
  saveMovie = async function (e) {
    var f = e.currentTarget,
      releaseDate = (f.elements.releaseDate && f.elements.releaseDate.value) || '',
      seriesStatus = (f.elements.seriesStatus && f.elements.seriesStatus.value) || 'ongoing',
      currentEpisode = Number(f.elements.currentEpisode && f.elements.currentEpisode.value) || 0,
      nextDates = [
        f.elements.nextEpisodeDate1 && f.elements.nextEpisodeDate1.value,
        f.elements.nextEpisodeDate2 && f.elements.nextEpisodeDate2.value,
      ].filter(Boolean),
      mid = f.dataset.movieId,
      title = f.elements.title.value.trim().toLowerCase();
    await oldSave(e);
    if (f.isConnected) return;
    var m = db.movies.find(function (x) {
      return mid ? x.id === mid : x.title.toLowerCase() === title;
    });
    if (m) {
      m.releaseDate = m.status === 'Upcoming' ? releaseDate : '';
      m.seriesStatus = m.type === 'series' ? (m.status === 'Watched' ? 'completed' : seriesStatus) : '';
      var needsEpisode = ['Currently Watching', 'Dropped'].includes(m.status);
      if (m.type === 'series' && (m.seriesStatus === 'completed' || m.status === 'Watched') && !needsEpisode) {
        m.episodesWatched = Number(m.episodeCount) || 0;
        m.currentEpisode = Number(m.episodeCount) || 0;
      } else {
        m.currentEpisode = m.type === 'series' && (seriesStatus === 'ongoing' || needsEpisode) ? currentEpisode : 0;
        if (needsEpisode) m.episodesWatched = currentEpisode;
      }
      m.nextEpisodeDates = m.type === 'series' && m.seriesStatus === 'ongoing' ? nextDates : [];
      save();
      render();
    }
  };
  var oldSync = syncFilmTypeFields;
  syncFilmTypeFields = function () {
    oldSync();
    var f = document.getElementById('movieForm');
    if (f && f.dataset.scheduleEnhanced) {
      var s = f.elements.namedItem('type').value === 'series',
        st = f.elements.namedItem('status').value === 'Upcoming';
      f.querySelector('#seriesProgressFields').hidden = !s;
      f.querySelector('#upcomingReleaseField').hidden = !st;
    }
  };
  var oldChange = changeStatus;
  changeStatus = function (id) {
    var m = db.movies.find(function (x) {
        return x.id === id;
      }),
      states = ['Want to Watch', 'Currently Watching', 'Watched', 'Upcoming', 'Dropped'];
    m.status = states[(states.indexOf(m.status) + 1) % states.length];
    save();
    closeModal();
    render();
    toast('Status: ' + m.status);
  };
  details = function (id, returnPlaylistId) {
    var m = db.movies.find(function (x) {
      return x.id === id;
    });
    if (!m) return;
    var logs = db.logs
        .filter(function (l) {
          return l.movieId === id;
        })
        .sort(function (a, b) {
          return b.date.localeCompare(a.date);
        }),
      ratingLogs = logs.filter(function (l) {
        return Number(l.rating) > 0;
      }),
      avg = ratingLogs.length
        ? ratingLogs.reduce(function (a, l) {
            return a + Number(l.rating);
          }, 0) / ratingLogs.length
        : 0,
      cast =
        Array.isArray(m.castCredits) && m.castCredits.length
          ? m.castCredits
          : (m.cast || []).map(function (name) {
              return { name: name, character: '' };
            }),
      genresHtml = (m.genres || [])
        .map(function (g) {
          return '<span class=tag>' + esc(g) + '</span>';
        })
        .join(''),
      posterHtml = image(m),
      runtime = filmRuntimeLabel(m),
      statusColor =
        m.status === 'Watched'
          ? '✓'
          : m.status === 'Upcoming'
            ? '✦'
            : m.status === 'Dropped'
              ? 'Ⅱ'
              : '◷',
      schedule =
        m.status === 'Upcoming' && m.releaseDate
          ? '<div class=movie-detail-schedule>🎬 <b>Release date:</b> ' +
            esc(
              new Date(m.releaseDate + 'T12:00:00').toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              }),
            ) +
            '</div>'
          : '';
    if (m.type === 'series') {
      var episodeTotal = Number(m.episodeCount) || 0,
        episodeProgress =
          m.seriesStatus === 'completed' && !['Currently Watching', 'Dropped'].includes(m.status)
            ? episodeTotal
            : Number(m.currentEpisode) || Number(m.episodesWatched) || 0;
      if (m.seriesStatus === 'ongoing' || ['Currently Watching', 'Dropped'].includes(m.status)) {
        var progressLabel = m.status === 'Dropped' ? 'Stopped at episode ' : 'Currently on episode ';
        schedule +=
          '<div class=movie-detail-schedule>📺 <b>' +
          (m.status === 'Dropped' ? 'Dropped' : 'Series progress') +
          '</b> · ' + progressLabel +
          episodeProgress +
          (episodeTotal ? ' of ' + episodeTotal + ' (' + episodeProgress + '/' + episodeTotal + ')' : '') +
          '</div>';
        if ((m.nextEpisodeDates || []).length)
          schedule +=
            '<div class=movie-detail-schedule>🗓 <b>Next episodes:</b> ' +
            m.nextEpisodeDates
              .map(function (d) {
                return new Date(d + 'T12:00:00').toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
              })
              .join(' · ') +
            '</div>';
      } else if (m.seriesStatus === 'completed')
        schedule +=
          '<div class=movie-detail-schedule>✓ <b>Series completed</b>' +
          (episodeTotal ? ' · ' + episodeTotal + '/' + episodeTotal + ' episodes' : '') +
          '</div>';
    }
    var heroStyle = m.poster
      ? 'background-image:linear-gradient(0deg,var(--panel),#261a1680),url(' +
        JSON.stringify(m.poster) +
        ');background-size:cover;background-position:center 35%'
      : '';
    modal(
      '<div class=movie-detail-modal><div class=movie-detail-hero style="' +
        heroStyle +
        '"><div class=movie-detail-hero-top><span class=movie-detail-badge>🎞️ PERSONAL FILM ARCHIVE</span><button class=movie-detail-close aria-label="Close" onclick="closeMovieDetails(\x27' +
        (returnPlaylistId || '') +
        '\x27)">✕</button></div></div><div class=movie-detail-layout><aside class=movie-detail-aside><div class=movie-detail-poster>' +
        posterHtml +
        '</div><div class=movie-detail-score><small>PERSONAL RATING</small><br><strong>' +
        (avg ? avg.toFixed(1) : '—') +
        '</strong><small> / 5 · ' +
        ratingLogs.length +
        ' rating' +
        (ratingLogs.length === 1 ? '' : 's') +
        '</small></div><div class=movie-detail-actions><button class="btn primary" onclick="openLog(\x27' +
        id +
        '\x27)">＋ Log watch</button><button class="btn" onclick="openMovie(\x27' +
        id +
        '\x27)">✎ Edit film</button><button class="btn" onclick="favorite(\x27' +
        id +
        '\x27);details(\x27' +
        id +
        '\x27)">' +
        (m.favorite ? '♥ Favorite' : '♡ Favorite') +
        '</button><button class="btn" onclick="addMovieToPlaylist(\x27' +
        id +
        '\x27)">＋ Playlist</button></div></aside><main class=movie-detail-main><div class=movie-detail-meta><span class="person-role">' +
        statusColor +
        ' ' +
        esc(m.status || 'Want to Watch') +
        '</span><span>' +
        esc(m.type === 'series' ? 'TV Series' : 'Movie') +
        '</span>' +
        (m.year ? '<span>· ' + esc(m.year) + '</span>' : '') +
        (m.director ? '<span>· Dir. ' + esc(m.director) + '</span>' : '') +
        (runtime ? '<span>' + esc(runtime) + '</span>' : '') +
        '</div><h1 class=movie-detail-title>' +
        esc(m.title) +
        '</h1><div>' +
        genresHtml +
        '</div>' +
        schedule +
        (m.synopsis ? '<div class=movie-detail-synopsis>' + esc(m.synopsis) + '</div>' : '') +
        (cast.length
          ? '<section class=movie-detail-subsection><h3>Cast & characters</h3><div class=movie-detail-cast>' +
            cast
              .map(function (c, i) {
                return (
                  '<span class=cast-bullet>' +
                  esc(c.name) +
                  (c.character ? '<small>as ' + esc(c.character) + '</small>' : '') +
                  '</span>'
                );
              })
              .join('') +
            '</div></section>'
          : '') +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:16px"><a class="btn small" href="' +
        esc(filmInfoUrl(m)) +
        '" target="_blank" rel="noopener noreferrer">Film info ↗</a><button class="btn small" onclick="addFavoriteClip(\x27' +
        id +
        '\x27)">＋ Favorite clip</button><button class="btn small" onclick="changeStatus(\x27' +
        id +
        '\x27)">Change status</button><button class="btn small" onclick="deleteMovie(\x27' +
        id +
        '\x27)">Delete film</button></div>' +
        (m.spoiler
          ? '<div class=notice style="margin-top:16px">Your notes may contain spoilers.</div>'
          : '') +
        (m.recap
          ? '<section class=movie-detail-subsection><h3>Story recap</h3><div class=movie-detail-notes>' +
            esc(m.recap) +
            '</div></section>'
          : '') +
        (m.review
          ? '<section class=movie-detail-subsection><h3>Personal review</h3><div class=movie-detail-notes>' +
            esc(m.review) +
            '</div></section>'
          : '') +
        section(
          'Favorite clips',
          (m.favoriteClips || []).length + ' saved',
          (m.favoriteClips || []).length
            ? '<div class=clip-grid>' +
                m.favoriteClips
                  .map(function (c) {
                    return clipCard(m, c);
                  })
                  .join('') +
                '</div>'
            : '<div class=panel cardmeta>Use Favorite clip to save a memorable scene from this film.</div>',
        ) +
        '<div class=section><div class=sectionhead><h2>Viewing history</h2><button class="btn small" onclick="openLog(\x27' +
        id +
        '\x27)">＋ Add viewing</button></div>' +
        (logs.length
          ? activityList(logs)
          : '<div class=cardmeta>No viewing sessions logged yet.</div>') +
        '</div></main></div></div>',
    );
  };
  window.details = details;
})();
