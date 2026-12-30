/* Tujuan modul
 * Menyusun tampilan detail film biasa.
 */
(function () {
  var prior = window.details;
  function polish(mid) {
    var movie = db.movies.find(function (x) {
        return x.id === mid;
      }),
      modal = document.querySelector('#overlay .movie-detail-modal');
    if (!movie || !modal) return;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    var layout = modal.querySelector('.movie-detail-layout'),
      aside = layout && layout.querySelector('.movie-detail-aside'),
      main = layout && layout.querySelector('.movie-detail-main'),
      actions = aside && aside.querySelector('.movie-detail-actions');
    if (!layout || !aside || !main || !actions) return;
    var status = document.createElement('div');
    status.className = 'movie-detail-status';
    var label = document.createElement('label');
    label.textContent = 'Viewing status';
    var select = document.createElement('select');
    select.setAttribute('aria-label', 'Viewing status');
    ['Want to Watch', 'Currently Watching', 'Watched', 'Upcoming', 'Dropped'].forEach(function (v) {
      var o = new Option(v, v);
      o.selected = v === movie.status;
      select.add(o);
    });
    select.onchange = function () {
      movie.status = select.value;
      save();
      render();
      details(mid);
    };
    status.append(label, select);
    var score = aside.querySelector('.movie-detail-score');
    if (score && !score.querySelector('.movie-detail-status')) score.append(status);
    var sourceActions = [].slice.call(main.children).find(function (el) {
      return (
        el.tagName === 'DIV' &&
        el.getAttribute('style') &&
        el.getAttribute('style').includes('display:flex') &&
        el.querySelector('a.btn')
      );
    });
    if (sourceActions) {
      [].slice.call(sourceActions.children).forEach(function (control) {
        if (
          control.textContent.includes('Change status') ||
          control.textContent.includes('Favorite clip')
        )
          return;
        if (control.textContent.includes('Delete film')) control.classList.add('danger');
        actions.append(control);
      });
      sourceActions.remove();
    }
    var deleteBtn = [].slice.call(actions.querySelectorAll('button')).find(function (b) {
      return b.textContent.includes('Delete film');
    });
    if (deleteBtn) {
      deleteBtn.classList.add('danger');
      deleteBtn.title = 'Delete this film and its viewing history';
      deleteBtn.style.gridColumn = '1/-1';
      deleteBtn.style.opacity = '.8';
    }
    var castSection = [].slice
      .call(main.querySelectorAll(':scope > .movie-detail-subsection'))
      .find(function (s) {
        return /cast/i.test((s.querySelector('h3') || {}).textContent || '');
      });
    var tabs = document.createElement('div');
    tabs.className = 'movie-detail-tabs';
    tabs.setAttribute('role', 'tablist');
    var panelWrap = document.createElement('div');
    panelWrap.className = 'movie-detail-panels';
    var configs = [
        ['journal', '📓 Journal & Clips'],
        ['characters', '🪪 Favorite Characters'],
        ['history', '🎟️ Viewing History'],
      ],
      panels = {};
    configs.forEach(function (c) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'movie-detail-tab';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', 'false');
      button.textContent = c[1];
      var panel = document.createElement('div');
      panel.className = 'movie-detail-panel';
      panel.dataset.panel = c[0];
      panel.setAttribute('role', 'tabpanel');
      tabs.append(button);
      panelWrap.append(panel);
      panels[c[0]] = panel;
      button.onclick = function () {
        [].slice.call(tabs.children).forEach(function (b) {
          b.setAttribute('aria-selected', String(b === button));
        });
        Object.keys(panels).forEach(function (k) {
          panels[k].hidden = k !== c[0];
        });
      };
    });
    var headingSection =
      castSection ||
      main.querySelector('.movie-detail-synopsis') ||
      main.querySelector('.movie-detail-title');
    if (headingSection) {
      headingSection.after(tabs, panelWrap);
    } else main.append(tabs, panelWrap);
    var firstTab = tabs.children[0];
    firstTab.setAttribute('aria-selected', 'true');
    panels.journal.hidden = false;
    panels.characters.hidden = true;
    panels.history.hidden = true;
    var candidates = [].slice.call(main.children).filter(function (el) {
      if (el === tabs || el === panelWrap || el === headingSection) return false;
      if (
        el.classList.contains('movie-detail-subsection') ||
        el.classList.contains('section') ||
        el.classList.contains('notice')
      )
        return true;
      return (
        el.classList.contains('movie-detail-schedule') &&
        /rating breakdown/i.test(el.textContent || '')
      );
    });
    candidates.forEach(function (el) {
      if (el === castSection) return;
      var text = (el.textContent || '').toLowerCase(),
        to = text.includes('favorite character')
          ? 'characters'
          : text.includes('viewing history')
            ? 'history'
            : 'journal';
      if (el.classList.contains('movie-detail-schedule') && text.includes('rating breakdown'))
        to = 'journal';
      panels[to].append(el);
    });
    panels.journal.querySelectorAll('.movie-detail-subsection').forEach(function (section) {
      var heading = (section.querySelector('h3') || {}).textContent || '';
      if (/^story recap$/i.test(heading) || /^personal review$/i.test(heading)) {
        var note = section.querySelector('.movie-detail-notes');
        if (note) note.classList.add('movie-detail-scroll-note');
      }
    });
    if (!movieCharacters().length) {
      var characterGrid = panels.characters.querySelector('.character-card-grid');
      if (characterGrid && !characterGrid.querySelector('.movie-character-empty')) {
        var empty = document.createElement('div');
        empty.className = 'movie-character-empty';
        empty.innerHTML =
          '<strong>No favorite characters added yet</strong><span>Add a character card to save their story here.</span>';
        characterGrid.append(empty);
      }
    }
    var favTab = tabs.children[1],
      historyTab = tabs.children[2];
    favTab.textContent = '🪪 Favorite Characters (' + movieCharacters().length + ')';
    historyTab.textContent =
      '🎟️ Viewing History (' +
      db.logs.filter(function (l) {
        return l.movieId === mid;
      }).length +
      ')';
    function movieCharacters() {
      return db.characters.filter(function (c) {
        return (
          c.movieId === mid ||
          (!c.movieId &&
            String(c.movieTitle || '').toLowerCase() === String(movie.title || '').toLowerCase())
        );
      });
    }
    var clipsSection = [].slice
      .call(panels.journal.querySelectorAll('.section'))
      .find(function (x) {
        return /favorite clips/i.test(x.textContent);
      });
    if (clipsSection) {
      var clipHead = clipsSection.querySelector('.sectionhead');
      if (clipHead && !clipHead.querySelector('[data-add-clip]')) {
        var clipAdd = document.createElement('button');
        clipAdd.type = 'button';
        clipAdd.className = 'btn small';
        clipAdd.dataset.addClip = '1';
        clipAdd.textContent = '＋ Add clip';
        clipAdd.onclick = function () {
          addFavoriteClip(mid);
        };
        clipHead.append(clipAdd);
      }
    }
    var quote = panels.journal.querySelector('.favorite-film-quote');
    if (quote && movie.quoteSpeaker && !quote.querySelector('p')) {
      var credit = document.createElement('p');
      credit.textContent = '— ' + movie.quoteSpeaker;
      quote.append(credit);
    }
  }
  window.details = function (mid, playlist) {
    prior(mid, playlist);
    polish(mid);
  };
})();
