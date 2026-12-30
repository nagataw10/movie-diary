/* Tujuan modul
 * Mengatur formulir pembuatan dan pengeditan playlist.
 */
(function () {
  'use strict';
  const themes = [
    {
      id: 'sage',
      name: 'Cream & Sage',
      color: '#e7f3ea',
      gradient: 'linear-gradient(135deg,#d9ecdf,#fbf6f0 58%,#f3ede1)',
    },
    {
      id: 'terra',
      name: 'Terracotta',
      color: '#f6d5c3',
      gradient: 'linear-gradient(135deg,#f9e0d3,#fbf6f0 60%,#f4e9dd)',
    },
    {
      id: 'gold',
      name: 'Golden Hour',
      color: '#fce7b2',
      gradient: 'linear-gradient(135deg,#fbecc4,#fbf6f0 60%,#f7ebda)',
    },
    {
      id: 'twilight',
      name: 'Twilight',
      color: '#252f42',
      gradient: 'linear-gradient(135deg,#1e2533,#414f69 62%,#1b202c)',
      dark: true,
    },
  ];
  const moods = ['MARATHON', 'COMFORT', 'AFTER MIDNIGHT', 'SCI-FI', 'PANEM'];
  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const duration = (n) => {
    const h = Math.floor(n / 60),
      m = n % 60;
    return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m + 'm';
  };
  window.newPlaylist = function () {
    const films = db.movies.filter((m) => m.status === 'Watched');
    const byId = new Map(films.map((m) => [m.id, m]));
    const selected = new Set();
    let theme = themes[0],
      filter = 'all',
      query = '',
      page = 0;
    const pageSize = 8;
    modal(`<form id="playlistCreateForm" class="pc-studio">
      <header class="pc-header">
        <span class="pc-icon" aria-hidden="true">🗂️</span>
        <div class="pc-heading"><span class="eyebrow">Playlist studio</span><h2>Create a playlist</h2><p>Bundle films into a shelf, marathon, or mood.</p></div>
        <button type="button" class="btn pc-close" aria-label="Close playlist studio">✕</button>
      </header>
      <div class="pc-split">
        <aside class="pc-aside">
          <div class="pc-section-title">✦ Live cover preview</div>
          <div class="pc-preview">
            <div class="pc-art"></div>
            <span class="pc-mood-pill">CURATED</span>
            <h3 class="pc-preview-title">Untitled Playlist</h3>
            <p class="pc-preview-desc">What brings these films together?</p>
            <div class="pc-stats"></div>
          </div>
          <div class="pc-section-title">Card theme</div>
          <div class="pc-themes"></div>
          <div class="pc-fields">
            <label>Playlist name *<input class="field" name="name" required maxlength="80" placeholder="e.g. Late Night Neo-Noir"></label>
            <label>Mood / shelf tag<input class="field" name="tag" maxlength="28" placeholder="e.g. AFTER MIDNIGHT"></label>
            <div class="pc-moods"></div>
            <label>Description<textarea class="field" name="description" maxlength="240" rows="3" placeholder="What brings these films together?"></textarea></label>
          </div>
        </aside>
        <section class="pc-picker">
          <div class="pc-section-title">Choose watched films</div>
          <input class="field pc-search" type="search" placeholder="Search by title, year or genre…" aria-label="Search watched films">
          <div class="pc-filter-row">
            <div class="pc-tabs"><button type="button" data-filter="all"></button><button type="button" data-filter="selected"></button></div>
            <div class="pc-quick"><button type="button" data-action="all">Select all shown</button><button type="button" data-action="clear">Clear selection</button></div>
          </div>
          <div class="pc-chips"></div>
          <div class="pc-list"></div>
          <div class="pc-pages"></div>
        </section>
      </div>
      <footer class="pc-footer"><span class="pc-summary" aria-live="polite"></span><div><button type="button" class="btn pc-cancel">Cancel</button><button class="btn primary" type="submit">✨ Create collection</button></div></footer>
    </form>`);
    const form = document.getElementById('playlistCreateForm');
    const shell = form.closest('.modal');
    shell.classList.add('pc-modal');
    const q = (s) => form.querySelector(s);
    const node = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const btn = (text, fn, cls = '') => {
      const el = node('button', cls, text);
      el.type = 'button';
      el.addEventListener('click', fn);
      return el;
    };
    const latestLogs = new Map();
    db.logs.forEach((log) => {
      if (Number(log.rating) <= 0) return;
      const previous = latestLogs.get(log.movieId);
      if (!previous || String(log.date || '') > String(previous.date || ''))
        latestLogs.set(log.movieId, log);
    });
    const ratingMap = new Map(films.map((m) => [m.id, Number(latestLogs.get(m.id)?.rating) || 0]));
    function preview() {
      const chosen = [...selected].map((id) => byId.get(id)).filter(Boolean);
      const total = chosen.reduce((n, m) => n + filmRuntime(m), 0);
      const scores = chosen.map((m) => ratingMap.get(m.id)).filter((n) => n > 0);
      const avg = scores.length
        ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
        : '—';
      q('.pc-preview').style.background = theme.gradient;
      q('.pc-preview').classList.toggle('pc-preview-dark', !!theme.dark);
      q('.pc-preview-title').textContent = form.elements.name.value.trim() || 'Untitled Playlist';
      q('.pc-preview-desc').textContent =
        form.elements.description.value.trim() || 'What brings these films together?';
      q('.pc-mood-pill').textContent = form.elements.tag.value.trim().toUpperCase() || 'CURATED';
      q('.pc-stats').textContent = chosen.length + ' films · ' + duration(total) + ' · ★ ' + avg;
      q('.pc-summary').textContent = chosen.length + ' films selected';
      const art = q('.pc-art');
      art.replaceChildren();
      if (!chosen.length) {
        art.append(node('span', 'pc-art-empty', '🗂️  Select films to build your cover'));
      } else {
        chosen.slice(0, 4).forEach((m) => {
          const tile = node('span', 'pc-art-tile');
          tile.innerHTML = playlistThumb(m);
          tile.querySelectorAll('img').forEach(
            (img) =>
              (img.onerror = () => {
                img.replaceWith(node('span', 'playlist-thumb-initials', initials(m.title)));
              }),
          );
          art.append(tile);
        });
      }
    }
    function swatches() {
      const box = q('.pc-themes');
      box.replaceChildren();
      themes.forEach((t) => {
        const b = btn(
          '',
          () => {
            theme = t;
            swatches();
            preview();
          },
          'pc-theme',
        );
        b.setAttribute('aria-pressed', String(t === theme));
        const sw = node('span', 'pc-swatch');
        sw.style.background = t.gradient;
        b.append(sw, node('small', '', t.name));
        box.append(b);
      });
    }
    function filtered() {
      const words = norm(query).trim().split(/\s+/).filter(Boolean);
      return films.filter((m) => {
        const text = norm(
          [m.title, m.year, m.director, ...(Array.isArray(m.genres) ? m.genres : [])].join(' '),
        );
        return (filter === 'all' || selected.has(m.id)) && words.every((w) => text.includes(w));
      });
    }
    function redraw() {
      const found = filtered(),
        pages = Math.max(1, Math.ceil(found.length / pageSize));
      page = Math.min(page, pages - 1);
      q('[data-filter="all"]').textContent = 'All (' + films.length + ')';
      q('[data-filter="selected"]').textContent = 'Selected only (' + selected.size + ')';
      form
        .querySelectorAll('[data-filter]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
      const chips = q('.pc-chips');
      chips.replaceChildren();
      chips.hidden = !selected.size;
      selected.forEach((id) => {
        const m = byId.get(id);
        if (!m) return;
        chips.append(
          btn(
            m.title + ' ×',
            () => {
              selected.delete(id);
              redraw();
            },
            'pc-chip',
          ),
        );
      });
      const list = q('.pc-list');
      list.replaceChildren();
      const shown = found.slice(page * pageSize, (page + 1) * pageSize);
      shown.forEach((m) => {
        const b = btn(
          '',
          () => {
            if (selected.has(m.id)) selected.delete(m.id);
            else selected.add(m.id);
            redraw();
          },
          'pc-film',
        );
        b.setAttribute('aria-pressed', String(selected.has(m.id)));
        const tick = node('span', 'pc-tick', selected.has(m.id) ? '✓' : '');
        const thumb = node('span', 'pc-thumb');
        thumb.innerHTML = playlistThumb(m);
        thumb
          .querySelectorAll('img')
          .forEach(
            (img) =>
              (img.onerror = () =>
                img.replaceWith(node('span', 'playlist-thumb-initials', initials(m.title)))),
          );
        const copy = node('span', 'pc-film-copy');
        copy.append(
          node('b', '', m.title),
          node(
            'small',
            '',
            [m.year, ...(Array.isArray(m.genres) ? m.genres.slice(0, 2) : [])]
              .filter(Boolean)
              .join(' · ') || 'Year unknown',
          ),
        );
        const score = ratingMap.get(m.id);
        b.append(
          tick,
          thumb,
          copy,
          node('span', 'pc-score', score ? '★ ' + score.toFixed(1) : '—'),
        );
        list.append(b);
      });
      if (!shown.length)
        list.append(
          node(
            'p',
            'pc-empty',
            films.length
              ? 'No matching films. Try another search.'
              : 'Mark films as watched to add them here.',
          ),
        );
      const nav = q('.pc-pages');
      nav.replaceChildren();
      nav.hidden = pages <= 1;
      if (pages > 1) {
        const prev = btn(
          '← Previous',
          () => {
            page--;
            redraw();
          },
          'btn small',
        );
        const next = btn(
          'Next →',
          () => {
            page++;
            redraw();
          },
          'btn small',
        );
        prev.disabled = page === 0;
        next.disabled = page === pages - 1;
        nav.append(prev, node('span', '', page + 1 + ' / ' + pages), next);
      }
      q('[data-action="all"]').disabled = !shown.length;
      q('[data-action="clear"]').disabled = !selected.size;
      preview();
    }
    q('.pc-search').addEventListener('input', (e) => {
      query = e.target.value;
      page = 0;
      redraw();
    });
    form.querySelectorAll('[data-filter]').forEach(
      (b) =>
        (b.onclick = () => {
          filter = b.dataset.filter;
          page = 0;
          redraw();
        }),
    );
    q('[data-action="all"]').onclick = () => {
      filtered()
        .slice(page * pageSize, (page + 1) * pageSize)
        .forEach((m) => selected.add(m.id));
      redraw();
    };
    q('[data-action="clear"]').onclick = () => {
      selected.clear();
      redraw();
    };
    q('.pc-moods').append(
      ...moods.map((m) =>
        btn(
          m,
          () => {
            form.elements.tag.value = m;
            preview();
          },
          'pc-chip',
        ),
      ),
    );
    ['name', 'tag', 'description'].forEach((k) =>
      form.elements[k].addEventListener('input', preview),
    );
    q('.pc-close').onclick = q('.pc-cancel').onclick = () => closeModal();
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      if (!name) {
        form.elements.name.setCustomValidity('Enter a playlist name.');
        form.elements.name.reportValidity();
        return;
      }
      db.playlists.unshift({
        id: id(),
        name,
        tag: form.elements.tag.value.trim().toUpperCase() || 'CURATED',
        description: form.elements.description.value.trim(),
        movieIds: [...selected],
        backgroundColor: theme.color,
        created: new Date().toISOString(),
        updatedAt: Date.now(),
      });
      playlistSearch = '';
      save();
      closeModal();
      render();
      toast('Created "' + name + '" playlist');
    };
    form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));
    swatches();
    redraw();
  };
})();
