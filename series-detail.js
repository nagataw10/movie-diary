/* Tujuan modul
 * Menampilkan progres seri dan recap per episode di tampilan detail film.
 * Data tambahan recap disimpan di movie.episodeRecaps supaya tetap ikut backup JSON.
 */
(function () {
  // Keep episode numbers in a predictable order even when old archives are imported.
  function sortedRecaps(movie) {
    return (Array.isArray(movie.episodeRecaps) ? movie.episodeRecaps : []).slice().sort(function (a, b) {
      return Number(a.episode) - Number(b.episode);
    });
  }

  function episodeProgress(movie) {
    var total = Number(movie.episodeCount) || 0;
    if (movie.seriesStatus === 'completed' && !['Currently Watching', 'Dropped'].includes(movie.status))
      return total;
    return Math.max(0, Math.min(total || 10000, Number(movie.currentEpisode) || Number(movie.episodesWatched) || 0));
  }

  function dateLabel(value) {
    if (!value) return '';
    var date = new Date(value + 'T12:00:00');
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  // A small SweetAlert form keeps episode notes editable without replacing the movie detail modal.
  async function editEpisode(movie, existing) {
    var max = Number(movie.episodeCount) || 10000,
      editing = !!existing,
      result = await Swal.fire({
        title: editing ? 'Edit episode recap' : 'Add episode recap',
        html:
          '<div class="series-episode-form">' +
          '<label>Episode number<input id="seriesEpisodeNumber" class="swal2-input" type="number" min="1" max="' + max + '" value="' + (existing ? Number(existing.episode) : '') + '" placeholder="e.g. 1"></label>' +
          '<label>Episode title <span>(optional)</span><input id="seriesEpisodeTitle" class="swal2-input" maxlength="120" value="' + esc((existing && existing.title) || '') + '" placeholder="e.g. The Variant"></label>' +
          '<div class="series-episode-form-row"><label>Air date <span>(optional)</span><input id="seriesEpisodeDate" class="swal2-input" type="date" value="' + esc((existing && existing.date) || '') + '"></label>' +
          '<label>Runtime <span>(minutes, optional)</span><input id="seriesEpisodeRuntime" class="swal2-input" type="number" min="1" max="1000" value="' + (existing && existing.runtime ? Number(existing.runtime) : '') + '" placeholder="45"></label></div>' +
          '<label>Story recap<textarea id="seriesEpisodeText" class="swal2-textarea" maxlength="5000" placeholder="What happened in this episode?">' + esc((existing && existing.text) || '') + '</textarea></label>' +
          '<label class="series-episode-spoiler"><input id="seriesEpisodeSpoiler" type="checkbox" ' + (existing && existing.spoiler ? 'checked' : '') + '> Contains spoilers</label>' +
          '</div>',
        showCancelButton: true,
        confirmButtonText: editing ? 'Save recap' : 'Add recap',
        cancelButtonText: 'Cancel',
        focusConfirm: false,
        preConfirm: function () {
          var episode = Number(document.getElementById('seriesEpisodeNumber').value),
            text = document.getElementById('seriesEpisodeText').value.trim(),
            duplicate = sortedRecaps(movie).some(function (item) {
              return Number(item.episode) === episode && (!existing || Number(existing.episode) !== episode);
            });
          if (!episode || episode < 1 || episode > max) {
            Swal.showValidationMessage('Enter an episode number from 1 to ' + max + '.');
            return false;
          }
          if (duplicate) {
            Swal.showValidationMessage('A recap for this episode already exists. Edit that recap instead.');
            return false;
          }
          if (!text) {
            Swal.showValidationMessage('Add a short story recap before saving.');
            return false;
          }
          return {
            episode: episode,
            title: document.getElementById('seriesEpisodeTitle').value.trim(),
            date: document.getElementById('seriesEpisodeDate').value,
            runtime: Number(document.getElementById('seriesEpisodeRuntime').value) || 0,
            text: text,
            spoiler: document.getElementById('seriesEpisodeSpoiler').checked,
          };
        },
      });
    if (!result.isConfirmed) return;
    var recaps = sortedRecaps(movie),
      data = result.value;
    if (existing) {
      var index = recaps.findIndex(function (item) {
        return Number(item.episode) === Number(existing.episode);
      });
      if (index >= 0) recaps[index] = data;
      else recaps.push(data);
    } else recaps.push(data);
    movie.episodeRecaps = recaps.sort(function (a, b) {
      return Number(a.episode) - Number(b.episode);
    });
    movie.recapMode = 'episodes';
    save();
    details(movie.id);
  }

  // Add a compact progress card to the existing poster and rating sidebar.
  function addProgressCard(movie, aside) {
    if (movie.type !== 'series' || !aside || aside.querySelector('.series-progress-card')) return;
    var total = Number(movie.episodeCount) || 0,
      progress = episodeProgress(movie),
      complete = total > 0 && progress >= total,
      card = document.createElement('section');
    card.className = 'series-progress-card';
    card.innerHTML =
      '<div class="series-progress-heading"><strong>Series progress</strong><b>' +
      progress + '/' + (total || '—') + ' episodes</b></div>' +
      '<div class="series-progress-track"><span style="width:' + (total ? Math.min(100, (progress / total) * 100) : 0) + '%"></span></div>' +
      '<small>' +
      (complete ? 'All episodes complete.' : total ? Math.max(0, total - progress) + ' episodes left in this series.' : 'Add the total episode count to track progress.') +
      '</small>';
    aside.append(card);
  }

  // Render the expandable recap list into the Journal page in both normal and book detail modes.
  function addEpisodeRecaps(movie, target) {
    if (movie.type !== 'series' || !target || target.querySelector('.series-episode-recaps')) return;
    // Replace the older plain recap list with this richer, collapsible version.
    Array.from(target.querySelectorAll('.movie-detail-subsection')).forEach(function (section) {
      if (/story recap by episode/i.test((section.querySelector('h3') || {}).textContent || '')) section.remove();
    });
    var recaps = sortedRecaps(movie),
      section = document.createElement('section');
    section.className = 'series-episode-recaps';
    section.innerHTML =
      '<header class="series-recap-header"><div><h2>Story recap by episode</h2><p>Save episode notes, jump to a recap, and keep spoilers covered until you choose to reveal them.</p></div>' +
      '<div class="series-recap-tools"><button type="button" class="btn small" data-spoiler-toggle>🛡 Spoiler shield: on</button><button type="button" class="btn small" data-expand-all>Expand all</button><button type="button" class="btn small primary" data-add-episode>＋ Add episode</button></div></header>' +
      '<div class="series-recap-jump" data-jump></div><div class="series-recap-list" data-list></div>';
    var list = section.querySelector('[data-list]'),
      shield = true,
      expanded = false,
      hiddenEpisodes = Object.create(null);

    function paint() {
      var items = sortedRecaps(movie);
      section.querySelector('[data-jump]').innerHTML = items.length
        ? '<span>Quick jump</span>' + items.map(function (item) {
            var episodeNumber = Number(item.episode),
              active = !hiddenEpisodes[episodeNumber];
            return '<button type="button" class="' + (active ? 'is-active' : 'is-inactive') + '" data-toggle-episode="' + episodeNumber + '" aria-pressed="' + active + '" title="' + (active ? 'Hide' : 'Show') + ' episode ' + episodeNumber + '">EP' + String(episodeNumber).padStart(2, '0') + '</button>';
          }).join('')
        : '<span>Quick jump</span><small>No episode recaps yet.</small>';
      section.querySelector('[data-list]').innerHTML = items.length
        ? items.map(function (item, index) {
            var meta = [dateLabel(item.date), item.runtime ? Number(item.runtime) + ' min' : ''].filter(Boolean).join(' · '),
              summary = String(item.text || '').replace(/\s+/g, ' ').trim();
            return '<article class="series-recap-card' + (item.spoiler && shield ? ' is-shielded' : '') + '" data-recap-index="' + index + '" data-episode="' + Number(item.episode) + '" ' + (hiddenEpisodes[Number(item.episode)] ? 'hidden' : '') + '>' +
              '<button class="series-recap-toggle" type="button" aria-expanded="' + expanded + '"><span><small>EP ' + String(Number(item.episode)).padStart(2, '0') + '</small><strong>' + esc(item.title || ('Episode ' + item.episode)) + '</strong>' + (item.spoiler ? '<em>Spoiler</em>' : '') + '</span><span class="series-recap-chevron">⌄</span></button>' +
              '<div class="series-recap-preview">' + (meta ? '<small>' + esc(meta) + ' · </small>' : '') + esc(summary.slice(0, 170)) + (summary.length > 170 ? '…' : '') + '</div>' +
              '<div class="series-recap-body" ' + (expanded ? '' : 'hidden') + '><p>' + esc(item.text || '') + '</p><div class="series-recap-card-actions"><button type="button" class="btn small" data-edit-recap>Edit recap</button><button type="button" class="btn small danger" data-delete-recap>Remove</button></div></div>' +
              (item.spoiler && shield ? '<button type="button" class="series-recap-reveal">Reveal spoiler recap</button>' : '') +
              '</article>';
          }).join('')
        : '<div class="series-recap-empty"><strong>No episode recaps yet</strong><span>Add episode notes to build a season-by-season story record.</span></div>';
    }

    section.querySelector('[data-add-episode]').onclick = function () {
      editEpisode(movie, null);
    };
    section.querySelector('[data-spoiler-toggle]').onclick = function () {
      shield = !shield;
      section.querySelector('[data-spoiler-toggle]').textContent = shield ? '🛡 Spoiler shield: on' : '🛡 Spoiler shield: off';
      paint();
    };
    section.querySelector('[data-expand-all]').onclick = function () {
      expanded = !expanded;
      section.querySelector('[data-expand-all]').textContent = expanded ? 'Collapse all' : 'Expand all';
      paint();
    };
    section.addEventListener('click', function (event) {
      var episodeToggle = event.target.closest('[data-toggle-episode]');
      if (episodeToggle) {
        var episodeNumber = Number(episodeToggle.dataset.toggleEpisode);
        hiddenEpisodes[episodeNumber] = !hiddenEpisodes[episodeNumber];
        paint();
        return;
      }
      var card = event.target.closest('.series-recap-card');
      if (!card) return;
      var index = Number(card.dataset.recapIndex), item = sortedRecaps(movie)[index];
      if (event.target.closest('.series-recap-toggle')) {
        var body = card.querySelector('.series-recap-body'), open = body.hidden;
        body.hidden = !open;
        card.querySelector('.series-recap-toggle').setAttribute('aria-expanded', String(open));
      } else if (event.target.closest('.series-recap-reveal')) {
        card.classList.remove('is-shielded');
        event.target.remove();
      } else if (event.target.closest('[data-edit-recap]')) {
        editEpisode(movie, item);
      } else if (event.target.closest('[data-delete-recap]')) {
        Swal.fire({ title: 'Remove this recap?', text: 'This episode note will be deleted from your archive.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Remove recap', cancelButtonText: 'Keep it' }).then(function (result) {
          if (!result.isConfirmed) return;
          movie.episodeRecaps = sortedRecaps(movie).filter(function (entry) { return Number(entry.episode) !== Number(item.episode); });
          save();
          details(movie.id);
        });
      }
    });
    paint();
    target.append(section);
  }

  // Ask for the current/stopped episode when the status is changed from the details panel.
  async function bindStatusPrompt(movie, select) {
    if (!select || movie.type !== 'series' || select.dataset.seriesPromptBound) return;
    select.dataset.seriesPromptBound = '1';
    var priorStatus = movie.status;
    select.onchange = async function () {
      var nextStatus = select.value,
        needsEpisode = ['Currently Watching', 'Dropped'].includes(nextStatus),
        episode = Number(movie.currentEpisode) || 1;
      if (needsEpisode) {
        var result = await Swal.fire({
          title: nextStatus === 'Dropped' ? 'Where did you stop?' : 'What episode are you on?',
          input: 'number',
          inputLabel: 'Episode number' + (movie.episodeCount ? ' (1–' + movie.episodeCount + ')' : ''),
          inputValue: episode,
          inputAttributes: { min: '1', max: String(Number(movie.episodeCount) || 10000), step: '1' },
          showCancelButton: true,
          confirmButtonText: 'Save status',
          cancelButtonText: 'Cancel',
          inputValidator: function (value) {
            var number = Number(value), max = Number(movie.episodeCount) || 10000;
            return !Number.isInteger(number) || number < 1 || number > max ? 'Enter an episode number from 1 to ' + max + '.' : undefined;
          },
        });
        if (!result.isConfirmed) {
          select.value = priorStatus;
          return;
        }
        episode = Number(result.value);
      }
      movie.status = nextStatus;
      if (nextStatus === 'Watched') {
        movie.seriesStatus = 'completed';
        movie.currentEpisode = Number(movie.episodeCount) || Number(movie.currentEpisode) || 0;
        movie.episodesWatched = movie.currentEpisode;
      } else if (needsEpisode) {
        movie.seriesStatus = 'ongoing';
        movie.currentEpisode = episode;
      }
      priorStatus = nextStatus;
      save();
      render();
      details(movie.id);
    };
  }

  var priorDetails = window.details;
  window.details = function (id, playlist) {
    priorDetails(id, playlist);
    var movie = db.movies.find(function (item) { return String(item.id) === String(id); });
    if (!movie || movie.type !== 'series') return;
    var book = document.getElementById('movieBookOverlay'),
      root = book || document.querySelector('#overlay .movie-detail-modal');
    if (!root) return;
    var aside = root.querySelector('.movie-detail-aside'),
      journal = book
        ? root.querySelector('.md-book-page-content[aria-label="Journal & clips"]')
        : root.querySelector('.movie-detail-panel[data-panel="journal"]') || root.querySelector('.movie-detail-main');
    addProgressCard(movie, aside);
    addEpisodeRecaps(movie, journal);
    var statusSelect = root.querySelector('.movie-detail-status select');
    bindStatusPrompt(movie, statusSelect);
  };
})();
