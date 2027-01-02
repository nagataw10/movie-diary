/* Tujuan modul
 * Mengatur baris pemeran dan input karakter pada formulir film.
 */
(function () {
  var originalOpen = openMovie;
  openMovie = function (id) {
    originalOpen(id);
    var form = document.getElementById('movieForm');
    if (!form || !form.classList.contains('film-studio-form') || form.dataset.sectionTabs) return;
    form.dataset.sectionTabs = '1';
    var header = form.querySelector('.film-studio-top'),
      main = form.querySelector('.film-studio-fields'),
      foot = form.querySelector('.modalfoot'),
      type = form.elements.namedItem('type'),
      movie = db.movies.find(function (x) {
        return x.id === id;
      });
    function directField(name) {
      var el = form.querySelector('[name=' + name + ']');
      return el && el.closest('.formfield');
    }
    var nodes = Array.from(main.children),
      status = directField('status'),
      rating = directField('rating'),
      favorite = directField('favorite'),
      poster = directField('posterUrl'),
      castBox = directField('cast'),
      recap = directField('recap'),
      review = directField('review'),
      spoiler = directField('spoiler'),
      release = document.getElementById('upcomingReleaseField'),
      series = document.getElementById('seriesProgressFields'),
      genre = directField('genres');
    if (!header || !main) return;
    var oldContent = header.innerHTML;
    header.innerHTML =
      '<div class=film-studio-top-copy><div class=film-studio-topline>' +
      oldContent +
      '</div><nav class=film-studio-tabs role=tablist aria-label=\\"Film form sections\\"><button type=button class=film-studio-tab data-tab=info>1. Film Info</button><button type=button class=film-studio-tab data-tab=cast>2. Cast & Credits <span data-cast-count></span></button><button type=button class=film-studio-tab data-tab=journal>3. Rating & Journal</button></nav></div>';
    var panels = {};
    ['info', 'cast', 'journal'].forEach(function (key) {
      var p = document.createElement('section');
      p.className = 'film-studio-panel';
      p.dataset.panel = key;
      p.setAttribute('role', 'tabpanel');
      main.append(p);
      panels[key] = p;
    });
    nodes.forEach(function (el) {
      var names = Array.from(el.querySelectorAll('[name]')).map(function (x) {
        return x.name;
      });
      var key;
      if (
        names.some(function (n) {
          return ['posterUrl', 'status', 'favorite'].includes(n);
        })
      )
        return;
      if (
        names.includes('rating') ||
        names.includes('recap') ||
        names.includes('review') ||
        names.includes('spoiler')
      )
        key = 'journal';
      else if (names.includes('cast')) key = 'cast';
      else key = 'info';
      panels[key].append(el);
    });
    if (status) document.querySelector('.film-studio-quick').append(status);
    if (favorite) panels.journal.append(favorite);
    if (rating) panels.journal.append(rating);
    if (castBox && castBox.parentElement !== panels.cast) panels.cast.append(castBox);
    if (recap && recap.parentElement !== panels.journal) panels.journal.append(recap);
    if (review && review.parentElement !== panels.journal) panels.journal.append(review);
    if (spoiler && spoiler.parentElement !== panels.journal) panels.journal.append(spoiler);
    var tabs = Array.from(header.querySelectorAll('.film-studio-tab'));
    function setTab(tab) {
      tabs.forEach(function (b) {
        var on = b.dataset.tab === tab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
      Object.keys(panels).forEach(function (key) {
        panels[key].hidden = key !== tab;
      });
    }
    tabs.forEach(function (b) {
      b.onclick = function () {
        setTab(b.dataset.tab);
      };
    });
    setTab('info');
    var seriesFields = document.createElement('div');
    seriesFields.className = 'series-recap-mode';
    seriesFields.innerHTML =
      '<label>Series story recap</label><div class=series-recap-choice><button type=button data-mode=overall>Overall recap</button><button type=button data-mode=episodes>By episode</button></div>';
    var recapBox = recap;
    var modeButtons = Array.from(seriesFields.querySelectorAll('button'));
    var episodeWrap = document.createElement('div');
    episodeWrap.className = 'episode-recap-list';
    var episodeTools = document.createElement('div');
    episodeTools.className = 'episode-recap-tools';
    episodeTools.innerHTML =
      '<span class=episode-recap-hint>Only add episodes you want to remember; you do not need to fill every episode.</span><button type=button class=btn small>＋ Add episode recap</button>';
    episodeWrap.append(episodeTools);
    var episodeRows = document.createElement('div');
    episodeWrap.append(episodeRows);
    var addEpisode = episodeTools.querySelector('button');
    function appendEpisode(ep, text) {
      var row = document.createElement('div');
      row.className = 'episode-recap-card';
      row.innerHTML =
        '<input class=field episode-recap-number type=number min=1 max=10000 placeholder=\\"Episode #\\" aria-label=\\"Episode number\\"><textarea class=field placeholder=\\"What happened in this episode?\\" aria-label=\\"Episode recap\\"></textarea><button type=button class=episode-recap-remove aria-label=\\"Remove recap\\">×</button>';
      row.querySelector('input').value = ep || '';
      row.querySelector('textarea').value = text || '';
      row.querySelector('button').onclick = function () {
        row.remove();
      };
      episodeRows.append(row);
    }
    var overall = (movie && (movie.recapOverall || movie.recap)) || '',
      mode =
        (movie && movie.recapMode) ||
        (((movie && movie.episodeRecaps) || []).length ? 'episodes' : 'overall');
    if (recapBox) {
      recapBox.before(seriesFields);
      recapBox.after(episodeWrap);
    }
    ((movie && movie.episodeRecaps) || []).forEach(function (r) {
      appendEpisode(r.episode, r.text);
    });
    addEpisode.onclick = function () {
      appendEpisode('', '');
      episodeRows.lastElementChild.querySelector('input').focus();
    };
    function setMode(next) {
      if (recapBox) {
        if (mode === 'overall') overall = form.elements.namedItem('recap').value;
        recapBox.hidden = next === 'episodes';
        if (next === 'overall') form.elements.namedItem('recap').value = overall;
        else form.elements.namedItem('recap').value = '';
      }
      episodeWrap.hidden = next !== 'episodes';
      mode = next;
      modeButtons.forEach(function (b) {
        b.classList.toggle('active', b.dataset.mode === mode);
      });
      seriesFields.hidden = type.value !== 'series';
    }
    modeButtons.forEach(function (b) {
      b.onclick = function () {
        setMode(b.dataset.mode);
      };
    });
    type.addEventListener('change', function () {
      if (type.value !== 'series') {
        setMode('overall');
        seriesFields.hidden = true;
      } else {
        seriesFields.hidden = false;
      }
    });
    if (recapBox) {
      seriesFields.hidden = type.value !== 'series';
      setMode(mode);
    }
    var counter = header.querySelector('[data-cast-count]');
    function updateCount() {
      var n = form.querySelectorAll('.cast-editor-row [data-actor]').length;
      counter.textContent = '(' + n + ')';
    }
    updateCount();
    if (castBox) {
      castBox.addEventListener('click', function (e) {
        if (e.target.closest('button')) setTimeout(updateCount, 0);
      });
      castBox.addEventListener('input', updateCount);
    }
    form._episodeRecapData = function () {
      return Array.from(episodeRows.querySelectorAll('.episode-recap-card'))
        .map(function (row) {
          return {
            episode: Number(row.querySelector('input').value) || 0,
            text: row.querySelector('textarea').value.trim(),
          };
        })
        .filter(function (r) {
          return r.episode && r.text;
        });
    };
    form._episodeRecapMode = function () {
      return mode;
    };
    form._episodeRecapOverall = function () {
      return overall;
    };
  };
  var oldSave = saveMovie;
  saveMovie = async function (e) {
    var form = e.currentTarget,
      mode = form._episodeRecapMode ? form._episodeRecapMode() : 'overall',
      episodeData = form._episodeRecapData ? form._episodeRecapData() : [],
      overall = form._episodeRecapOverall
        ? form._episodeRecapOverall()
        : form.elements.namedItem('recap').value,
      movieId = form.dataset.movieId,
      title = form.elements.title.value.trim().toLowerCase(),
      year = form.elements.year.value;
    if (form.elements.type.value === 'series' && mode === 'episodes')
      form.elements.namedItem('recap').value = '';
    else if (mode === 'overall') form.elements.namedItem('recap').value = overall;
    await oldSave(e);
    if (form.isConnected) return;
    var movie = db.movies.find(function (m) {
      return movieId
        ? m.id === movieId
        : m.title.toLowerCase() === title && String(m.year || '') === String(year || '');
    });
    if (movie) {
      if (movie.type === 'series' && mode === 'episodes') {
        movie.recapMode = 'episodes';
        movie.recapOverall = overall;
        movie.recap = '';
        // Preserve detail fields added from the series detail page when the film form is edited.
        var priorRecaps = movie.episodeRecaps || [];
        movie.episodeRecaps = episodeData.map(function (recap) {
          var prior = priorRecaps.find(function (item) {
            return Number(item.episode) === Number(recap.episode);
          });
          return Object.assign({}, prior || {}, recap);
        });
      } else {
        movie.recapMode = 'overall';
        movie.recapOverall = movie.recap || overall;
        movie.episodeRecaps = [];
      }
      save();
      render();
    }
  };
  var oldDetails = details;
  details = function (id, playlist) {
    oldDetails(id, playlist);
    var movie = db.movies.find(function (m) {
        return m.id === id;
      }),
      main = document.querySelector('.movie-detail-main');
    if (!movie || !main || !(movie.episodeRecaps || []).length) return;
    var section = document.createElement('section');
    section.className = 'movie-detail-subsection';
    section.innerHTML = '<h3>Story recap by episode</h3><div></div>';
    section.querySelector('div').innerHTML = movie.episodeRecaps
      .map(function (r) {
        return (
          '<article class=movie-detail-notes style=\\"margin-top:9px\\"><b>Episode ' +
          esc(r.episode) +
          '</b><br>' +
          esc(r.text) +
          '</article>'
        );
      })
      .join('');
    var reviews = Array.from(main.querySelectorAll('.movie-detail-subsection')),
      anchor = reviews.find(function (e) {
        return e.textContent.includes('Story recap');
      });
    if (anchor) anchor.after(section);
    else main.append(section);
  };
})();
