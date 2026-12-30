/* Tujuan modul
 * Menyediakan pemilih film yang bisa dicari saat mengisi formulir.
 */
(function () {
  'use strict';
  const normalize = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  const searchable = (m) =>
    normalize(
      [m.title, m.year, m.director, ...(Array.isArray(m.genres) ? m.genres : [])].join(' '),
    );
  const matches = (text, query) =>
    normalize(query)
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => text.includes(word));
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const button = (text, className, action) => {
    const el = make('button', className, text);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  };
  function searchBox(placeholder) {
    const input = make('input', 'field fp-search');
    input.type = 'search';
    input.placeholder = placeholder;
    input.setAttribute('aria-label', placeholder);
    input.autocomplete = 'off';
    return input;
  }
  function enhancePlaylistCreate() {
    const form = document.getElementById('playlistCreateForm');
    const list = form?.querySelector('.playlist-create-list');
    if (!list || list.dataset.pickerReady) return;
    list.dataset.pickerReady = 'true';
    list.classList.add('fp-create-list');
    const movies = new Map(db.movies.map((m) => [String(m.id), m]));
    const choices = [...list.querySelectorAll('.playlist-create-choice')].map((label) => {
      const input = label.querySelector('input');
      const movie = movies.get(input.value);
      return { label, input, text: movie ? searchable(movie) : normalize(label.textContent) };
    });
    const tools = make('div', 'fp-tools');
    const search = searchBox('Search watched films by title, year or genre…');
    const row = make('div', 'fp-tools-row');
    const count = make('span', 'fp-count');
    count.setAttribute('aria-live', 'polite');
    let onlySelected = false;
    const toggle = button('Selected only', 'btn small', () => {
      onlySelected = !onlySelected;
      toggle.setAttribute('aria-pressed', String(onlySelected));
      update();
    });
    toggle.setAttribute('aria-pressed', 'false');
    const clear = button('Clear selection', 'btn small', () => {
      choices.forEach((c) => {
        c.input.checked = false;
      });
      update();
    });
    row.append(count, toggle, clear);
    tools.append(search, row);
    list.before(tools);
    const empty = make('p', 'fp-empty', 'No films match your search.');
    list.after(empty);
    function update() {
      let visible = 0;
      choices.forEach((c) => {
        const show = matches(c.text, search.value) && (!onlySelected || c.input.checked);
        c.label.classList.toggle('fp-hidden', !show);
        if (show) visible++;
      });
      count.textContent =
        choices.filter((c) => c.input.checked).length + ' selected · ' + visible + ' shown';
      clear.disabled = !choices.some((c) => c.input.checked);
      empty.hidden = !choices.length || visible > 0;
    }
    search.addEventListener('input', update);
    list.addEventListener('change', update);
    update();
  }
  const oldNewPlaylist = window.newPlaylist;
  window.newPlaylist = function (...args) {
    const result = oldNewPlaylist.apply(this, args);
    enhancePlaylistCreate();
    return result;
  };

  window.showPlaylistAddModal = function (pid) {
    const playlist = db.playlists.find((p) => p.id === pid);
    if (!playlist) return;
    const available = db.movies.filter(
      (m) => m.status === 'Watched' && !(playlist.movieIds || []).includes(m.id),
    );
    modal(
      '<div class="modalhead"><div><span class="eyebrow">' +
        esc(playlist.tag || 'CURATED COLLECTION') +
        '</span><h2 style="margin-top:5px">Add films to ' +
        esc(playlist.name) +
        '</h2></div><button type="button" class="btn small fp-back" aria-label="Back to playlist">✕</button></div>' +
        '<div class="modalbody fp-add-body"><div class="playlist-detail-section-head"><h3>Choose from your archive</h3><span>Watched films only</span></div></div>' +
        '<div class="modalfoot"><button type="button" class="btn fp-back">Back</button><button type="button" class="btn primary fp-confirm" disabled>Add selected</button></div>',
    );
    const overlay = document.getElementById('overlay');
    const body = overlay.querySelector('.fp-add-body');
    overlay
      .querySelectorAll('.fp-back')
      .forEach((el) => el.addEventListener('click', () => showPlaylist(pid)));
    const search = searchBox('Search watched films by title, year or genre…');
    const count = make('div', 'fp-count');
    count.setAttribute('aria-live', 'polite');
    const results = make('div', 'fp-results');
    const pager = make('div', 'fp-pager');
    const confirm = overlay.querySelector('.fp-confirm');
    const selected = new Set();
    let page = 0;
    const size = 8;
    body.append(search, count, results, pager);
    confirm.addEventListener('click', () => {
      if (!selected.size) return;
      const current = db.playlists.find((p) => p.id === pid);
      if (!current) return;
      const valid = new Set(db.movies.filter((m) => m.status === 'Watched').map((m) => m.id));
      current.movieIds = [
        ...new Set([...(current.movieIds || []), ...[...selected].filter((id) => valid.has(id))]),
      ];
      current.updatedAt = Date.now();
      save();
      render();
      showPlaylist(pid);
      toast('Playlist updated');
    });
    function draw() {
      const filtered = available.filter((m) => matches(searchable(m), search.value));
      const pages = Math.max(1, Math.ceil(filtered.length / size));
      page = Math.min(page, pages - 1);
      count.textContent = filtered.length + ' films found · ' + selected.size + ' selected';
      confirm.disabled = !selected.size;
      confirm.textContent = selected.size ? 'Add selected (' + selected.size + ')' : 'Add selected';
      results.replaceChildren();
      filtered.slice(page * size, (page + 1) * size).forEach((m) => {
        const item = button('', 'fp-result', () => {
          if (selected.has(m.id)) selected.delete(m.id);
          else selected.add(m.id);
          draw();
        });
        item.setAttribute('aria-pressed', String(selected.has(m.id)));
        const copy = make('span', 'fp-result-copy');
        copy.append(
          make('b', '', m.title),
          make('small', '', [m.year, m.director].filter(Boolean).join(' · ')),
        );
        item.append(
          copy,
          make('span', 'fp-add-label', selected.has(m.id) ? '✓ Selected' : '＋ Select'),
        );
        results.append(item);
      });
      if (!filtered.length)
        results.append(
          make(
            'p',
            'fp-empty',
            available.length ? 'No films match your search.' : 'No watched films available to add.',
          ),
        );
      pager.replaceChildren();
      if (pages > 1) {
        const prev = button('← Previous', 'btn small', () => {
          page--;
          draw();
        });
        const next = button('Next →', 'btn small', () => {
          page++;
          draw();
        });
        prev.disabled = page === 0;
        next.disabled = page === pages - 1;
        pager.append(prev, make('span', 'fp-count', page + 1 + ' / ' + pages), next);
      }
    }
    search.addEventListener('input', () => {
      page = 0;
      draw();
    });
    draw();
  };

  function enhanceLog() {
    const form = document.getElementById('logForm');
    const select = form?.querySelector('select[name="movieId"]');
    if (!select || select.dataset.pickerReady) return;
    select.dataset.pickerReady = 'true';
    const wrapper = make('div', 'fp-combo');
    select.before(wrapper);
    wrapper.append(select);
    const input = searchBox('Search films by title, year or genre…');
    input.type = 'text';
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-label', 'Search and select a film');
    input.setAttribute('aria-controls', 'fp-log-options');
    const menu = make('div', 'fp-options');
    menu.id = 'fp-log-options';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;
    wrapper.append(input, menu);
    select.hidden = true;
    select.required = false;
    const movies = new Map(db.movies.map((m) => [String(m.id), m]));
    const options = [...select.options]
      .filter((o) => o.value)
      .map((o) => {
        const m = movies.get(o.value);
        return {
          value: o.value,
          title: m?.title || o.textContent,
          meta: m ? [m.year, m.director].filter(Boolean).join(' · ') : '',
          text: m ? searchable(m) : normalize(o.textContent),
        };
      });
    const initial = options.find((o) => o.value === select.value);
    input.value = initial?.title || '';
    let shown = [],
      active = -1;
    function close() {
      menu.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function choose(o) {
      select.value = o.value;
      input.value = o.title;
      input.setCustomValidity('');
      select.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    }
    function highlight() {
      [...menu.querySelectorAll('[role="option"]')].forEach((el, i) => {
        el.classList.toggle('fp-active', i === active);
        el.setAttribute('aria-selected', String(i === active));
        if (i === active) {
          input.setAttribute('aria-activedescendant', el.id);
          el.scrollIntoView({ block: 'nearest' });
        }
      });
    }
    function draw(query) {
      const found = options.filter((o) => matches(o.text, query));
      shown = found.slice(0, 50);
      active = -1;
      menu.replaceChildren();
      shown.forEach((o, i) => {
        const el = make('div', 'fp-option');
        el.id = 'fp-log-option-' + i;
        el.setAttribute('role', 'option');
        el.append(make('b', '', o.title), make('small', '', o.meta));
        el.addEventListener('pointerdown', (e) => e.preventDefault());
        el.addEventListener('click', () => choose(o));
        menu.append(el);
      });
      if (!found.length) menu.append(make('p', 'fp-empty', 'No matching films.'));
      if (found.length > shown.length)
        menu.append(
          make('p', 'fp-empty', 'Showing 50 of ' + found.length + '. Refine your search.'),
        );
      menu.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    input.addEventListener('focus', () => {
      input.select();
      draw('');
    });
    input.addEventListener('input', () => {
      select.value = '';
      input.setCustomValidity('Select a film from the results.');
      draw(input.value);
    });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) {
        e.stopPropagation();
        close();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (menu.hidden) draw(input.value);
        active = Math.max(0, Math.min(shown.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)));
        highlight();
      }
      if (e.key === 'Enter' && !menu.hidden && shown.length) {
        e.preventDefault();
        choose(shown[Math.max(0, active)]);
      }
    });
    form.addEventListener(
      'submit',
      (e) => {
        if (!select.value) {
          e.preventDefault();
          e.stopImmediatePropagation();
          input.focus();
          draw(input.value);
        }
      },
      true,
    );
  }
  const oldOpenLog = window.openLog;
  window.openLog = function (...args) {
    const result = oldOpenLog.apply(this, args);
    enhanceLog();
    return result;
  };
})();
