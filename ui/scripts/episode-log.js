/* Tujuan modul
 * Mengatur input episode dan status series saat mencatat tontonan.
 */
function syncLogEpisodeField() {
  var f = document.getElementById('logForm');
  if (!f) return;
  var m = db.movies.find(function (x) {
      return x.id === f.elements.movieId.value;
    }),
    e = document.getElementById('logEpisodesField');
  if (e) e.hidden = !m || m.type !== 'series';
}
function refreshEpisodeProgress(mid) {
  var m = db.movies.find(function (x) {
    return x.id === mid;
  });
  if (m && m.type === 'series')
    m.episodesWatched = Math.min(
      Number(m.episodeCount) || 0,
      db.logs
        .filter(function (l) {
          return l.movieId === mid;
        })
        .reduce(function (n, l) {
          return n + (Number(l.episodes) || 0);
        }, 0),
    );
}
function openLog(mid, logId) {
  if (!db.movies.length) {
    toast('Add a film before logging a watch');
    return;
  }
  var old = logId
    ? db.logs.find(function (l) {
        return l.id === logId;
      })
    : null;
  mid = old ? old.movieId : mid || db.movies[0].id;
  var m0 =
      db.movies.find(function (m) {
        return m.id === mid;
      }) || db.movies[0],
    rv = old && old.rating ? Number(old.rating).toFixed(1).replace('.', ',') : '4,0',
    opts = db.movies
      .map(function (m) {
        return (
          '<option value="' +
          esc(m.id) +
          '" ' +
          (m.id === mid ? 'selected' : '') +
          '>' +
          esc(m.title) +
          '</option>'
        );
      })
      .join('');
  modal(
    '<div class="modalhead"><div><h2>' +
      (old ? 'Edit viewing' : 'Log a watch') +
      '</h2><div class="cardmeta">Keep a record of this viewing.</div></div><button class="btn small" onclick="closeModal()">✕</button></div><form id="logForm" class="modalbody"><div class="formgrid"><div class="formfield full"><label>Film</label><select class="field" name="movieId" onchange="syncLogEpisodeField()">' +
      opts +
      '</select></div><div class="formfield"><label>Date watched</label><input class="field" name="date" type="date" required value="' +
      esc(old ? old.date : new Date().toISOString().slice(0, 10)) +
      '"></div><div class="formfield" id="logEpisodesField" ' +
      (m0.type === 'series' ? '' : 'hidden') +
      '><label>Episodes watched this session</label><input class="field" name="episodes" type="number" min="1" max="' +
      (Number(m0.episodeCount) || 9999) +
      '" value="' +
      (Number(old && old.episodes) || 1) +
      '"><span class="formhint">Progress is added to the series total.</span></div><div class="formfield"><label>Rating</label><div class="rating-entry">' +
      starPicker('watchRating', (old && old.rating) || 4) +
      '<input class="field" id="watchRating" name="rating" type="text" inputmode="decimal" value="' +
      rv +
      '" required></div><span class="formhint">Click a star or enter a value from 1–5, e.g. 4.8.</span></div><div class="formfield full"><label>Review / memory</label><textarea class="field" name="review" maxlength="5000">' +
      esc((old && old.review) || '') +
      '</textarea></div><label class="checkline formfield full"><input type="checkbox" name="rewatch" ' +
      (old && old.rewatch ? 'checked' : '') +
      '> This was a rewatch</label><label class="checkline formfield full"><input type="checkbox" name="spoiler" ' +
      (old && old.spoiler ? 'checked' : '') +
      '> My note contains spoilers</label></div><div class="modalfoot">' +
      (old
        ? '<button type="button" class="btn" style="margin-right:auto" onclick="deleteLog(\'' +
          esc(old.id) +
          '\')">Delete viewing</button>'
        : '') +
      '<button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">' +
      (old ? 'Save changes' : 'Save viewing') +
      '</button></div></form>',
  );
  var ri = document.getElementById('watchRating');
  ri.addEventListener('input', function () {
    updateStarDisplay('watchRating');
  });
  updateStarDisplay('watchRating');
  document.getElementById('logForm').onsubmit = function (e) {
    e.preventDefault();
    var d = new FormData(e.currentTarget),
      m = db.movies.find(function (x) {
        return x.id === d.get('movieId');
      }),
      score = ratingValue(d.get('rating'));
    if (Number.isNaN(score) || score === null) {
      toast('Rating must be between 1 and 5, e.g. 4.8');
      return;
    }
    var eps = m.type === 'series' ? Math.max(1, Number(d.get('episodes')) || 1) : 0,
      record = {
        movieId: m.id,
        date: d.get('date'),
        episodes: eps,
        runtime: m.type === 'series' ? eps * (Number(m.episodeRuntime) || 0) : filmRuntime(m),
        rating: score,
        review: d.get('review'),
        rewatch: d.has('rewatch'),
        spoiler: d.has('spoiler'),
      };
    if (old) Object.assign(old, record);
    else db.logs.unshift(Object.assign({ id: id() }, record));
    refreshEpisodeProgress(m.id);
    if (old && old.movieId !== m.id) refreshEpisodeProgress(old.movieId);
    m.status = 'Watched';
    save();
    closeModal();
    render();
    toast(old ? 'Viewing updated' : 'Viewing saved');
  };
}
async function deleteLog(logId) {
  var l = db.logs.find(function (x) {
    return x.id === logId;
  });
  if (!l || !(await MovieDialogs.confirm('Delete this watch session?'))) return;
  db.logs = db.logs.filter(function (x) {
    return x.id !== logId;
  });
  refreshEpisodeProgress(l.movieId);
  save();
  closeModal();
  render();
  toast('Viewing deleted');
}
function activityList(logs, tools) {
  return (
    '<div>' +
    logs
      .map(function (l) {
        var m = db.movies.find(function (x) {
          return x.id === l.movieId;
        });
        if (!m) return '';
        return (
          '<div class="activity"><div onclick="details(\'' +
          esc(m.id) +
          '\')" class="poster">' +
          image(m) +
          '</div><div><div class="activitytitle" onclick="details(\'' +
          esc(m.id) +
          '\')">' +
          esc(m.title) +
          ' ' +
          (l.rewatch ? '<span class="tag">Rewatch</span>' : '') +
          '</div><div class="activitymeta">' +
          esc(l.date || '') +
          ' · ' +
          (Number(l.runtime) || filmRuntime(m)) +
          ' min' +
          (m.type === 'series' && l.episodes ? ' · ' + Number(l.episodes) + ' eps' : '') +
          ' · ' +
          esc(l.review || l.recap || 'No note saved') +
          '</div></div><div class="activityrating">★ ' +
          Number(l.rating || 0).toFixed(1) +
          (tools
            ? '<div style="display:flex;gap:5px;margin-top:7px"><button class="btn small" onclick="openLog(\'' +
              esc(m.id) +
              "','" +
              esc(l.id) +
              '\')">Edit</button><button class="btn small" onclick="deleteLog(\'' +
              esc(l.id) +
              '\')">Delete</button></div>'
            : '') +
          '</div></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
