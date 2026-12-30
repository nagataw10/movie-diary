/* Tujuan modul
 * Menampilkan rekomendasi lokal dan daftar filmografi beserta status tontonan.
 */
(function () {
  'use strict';
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const button = (text, fn, cls = 'btn small') => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const norm = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const matches = (a, b) => norm(a) === norm(b);
  const posterOf = (m) => m.poster || m.posterUrl || m.posterURL || '';
  const creditNames = (m) =>
    [
      ...(Array.isArray(m.castCredits) ? m.castCredits.map((c) => c.name) : []),
      ...String(m.cast || '').split(','),
      ...String(m.director || '').split(','),
      ...String(m.musicDirector || '').split(','),
    ]
      .map((s) => String(s || '').trim())
      .filter(Boolean);
  const safeImage = (s) => {
    if (typeof s === 'string' && /^data:image[/](png|jpeg|webp|gif);base64,/i.test(s)) return s;
    try {
      const u = new URL(s, location.href);
      return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
    } catch {
      return '';
    }
  };
  function localFilm(c) {
    return (
      db.movies.find(
        (m) => m.tmdbId && String(m.tmdbId) === String(c.id) && (m.tmdbKind || 'movie') === c.kind,
      ) ||
      db.movies.find(
        (m) =>
          matches(m.title, c.title) &&
          (!c.year || !m.year || String(m.year) === String(c.year)) &&
          (c.kind !== 'tv' || m.type === 'series'),
      )
    );
  }
  function thumb(url, title, cls) {
    const box = el('span', cls, '');
    const src = url && safeImage(url);
    const initials = String(title || 'Film')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase();
    box.textContent = initials;
    if (src) {
      const img = el('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = src;
      img.onload = () => {
        box.firstChild?.nodeType === 3 && box.firstChild.remove();
      };
      img.onerror = () => img.remove();
      box.append(img);
    }
    return box;
  }
  const oldPerson = window.showFilmPerson;
  window.showFilmPerson = function (id) {
    oldPerson(id);
    const p = db.people.find((x) => String(x.id) === String(id)),
      section = document.querySelector('.fp-filmography');
    if (!p || !section) return;
    if (!Array.isArray(p.tmdbFilmography)) {
      const note = el(
        'div',
        'md-filmography-help',
        'Import this person from TMDB to load their full filmography.',
      );
      note.append(
        ' ',
        button('Find on TMDB', () => window.editFilmPerson(p.id)),
      );
      section.after(note);
      return;
    }
    const credits = p.tmdbFilmography.slice();
    // Keep manually linked watched films that are absent from TMDB.
    db.movies
      .filter((m) => m.status === 'Watched' && creditNames(m).some((n) => matches(n, p.name)))
      .forEach((m) => {
        if (!credits.some((c) => localFilm(c)?.id === m.id))
          credits.push({
            title: m.title,
            year: m.year,
            poster: posterOf(m),
            roles: [],
            localId: m.id,
          });
      });
    section.replaceChildren();
    const head = el('div', 'md-filmography-head');
    head.append(
      el('h3', 'fp-section-title', 'Filmography'),
      el('span', 'md-muted', credits.length + ' credits'),
    );
    const controls = el('div', 'md-filmography-controls'),
      search = el('input', 'field');
    search.placeholder = 'Search filmography';
    search.setAttribute('aria-label', 'Search filmography');
    const filter = el('select', 'field');
    filter.setAttribute('aria-label', 'Filter watch status');
    [
      ['all', 'All credits'],
      ['watched', 'Watched'],
      ['unwatched', 'Not watched'],
    ].forEach(([v, t]) => filter.add(new Option(t, v)));
    const list = el('div', 'md-filmography-list'),
      more = button('Show more', () => {
        limit += 24;
        draw();
      });
    let limit = 24;
    function resolve(c) {
      return c.localId ? db.movies.find((m) => m.id === c.localId) : localFilm(c);
    }
    function draw() {
      const q = norm(search.value);
      const rows = credits
        .map((c) => ({ c, m: resolve(c) }))
        .filter(({ c, m }) => {
          const watched = m?.status === 'Watched';
          return (
            (!q || norm(c.title + ' ' + (c.year || '')).includes(q)) &&
            (filter.value === 'all' || (filter.value === 'watched') === watched)
          );
        });
      list.replaceChildren();
      rows.slice(0, limit).forEach(({ c, m }) => {
        const watched = m?.status === 'Watched',
          row = el('button', 'md-credit-row');
        row.type = 'button';
        row.onclick = async () => {
          if (watched) {
            details(m.id);
            return;
          }
          if (m) {
            window.openMovie(m.id);
            return;
          }
          if (!c.id || !['movie', 'tv'].includes(c.kind)) {
            toast('This credit has no TMDB details.');
            return;
          }
          if (!(await MovieDialogs.addFilm(c.title, c.poster))) return;
          if (!row.isConnected) return;
          const badge = row.querySelector('.md-watch-badge');
          row.disabled = true;
          badge.textContent = 'Loading…';
          try {
            await window.openMovieFromTmdb(c.id, c.kind, row);
          } catch (error) {
            if (row.isConnected)
              toast(error.message || 'Could not load film details. Please try again.');
          } finally {
            row.disabled = false;
            badge.textContent = 'Not watched · Add ↗';
          }
        };
        const copy = el('span', 'md-credit-copy');
        copy.append(
          el('b', '', c.title),
          el(
            'small',
            '',
            [
              c.year || 'Year unknown',
              c.kind === 'tv' ? 'Series' : 'Movie',
              (c.roles || []).join(', '),
            ]
              .filter(Boolean)
              .join(' · '),
          ),
        );
        const badge = el(
          'span',
          'md-watch-badge ' + (watched ? 'watched' : ''),
          watched ? 'Watched · View ↗' : m ? 'In archive · Edit ↗' : 'Not watched · Add ↗',
        );
        row.append(thumb(c.poster || (m && posterOf(m)), c.title, 'md-credit-thumb'), copy, badge);
        list.append(row);
      });
      if (!rows.length) list.append(el('p', 'md-muted', 'No matching credits.'));
      more.hidden = rows.length <= limit;
      more.textContent = 'Show more (' + Math.max(0, rows.length - limit) + ' remaining)';
    }
    search.oninput = filter.onchange = () => {
      limit = 24;
      draw();
    };
    controls.append(search, filter);
    section.append(head, controls, list, more);
    draw();
    if (p.tmdbId) {
      const refresh = button('Refresh TMDB credits', async () => {
        refresh.disabled = true;
        refresh.textContent = 'Refreshing…';
        try {
          const r = await fetch('/api/tmdb?kind=person&id=' + encodeURIComponent(p.tmdbId));
          const data = await r.json();
          if (!r.ok || !data.person) throw Error(data.error || 'Could not refresh credits.');
          p.tmdbFilmography = data.person.filmography || [];
          save();
          window.showFilmPerson(p.id);
        } catch (e) {
          refresh.textContent = 'Retry refresh';
          toast(e.message || 'Could not refresh credits.');
          refresh.disabled = false;
        }
      });
      section.append(refresh);
    }
  };
  function showCastResults(name) {
    const films = db.movies.filter((m) => creditNames(m).some((n) => matches(n, name)));
    const credit = films.flatMap((m) => m.castCredits || []).find((c) => matches(c.name, name));
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Archive cast profile</span><h2 id="mdCastTitle"></h2></div><button class="btn small" type="button" id="mdCastClose">✕</button></div><div class="modalbody" id="mdCastFilms"></div>',
    );
    document.getElementById('mdCastTitle').textContent = name;
    document.getElementById('mdCastClose').onclick = closeModal;
    const body = document.getElementById('mdCastFilms');
    if (credit) body.append(thumb(credit.photo || credit.photoUrl || '', name, 'md-cast-avatar'));
    body.append(el('p', 'md-muted', 'Films and credits in your archive'));
    films.forEach((m) => {
      const role = (m.castCredits || []).find((c) => matches(c.name, name))?.character;
      body.append(
        button(
          m.title + (m.year ? ' (' + m.year + ')' : '') + (role ? ' · as ' + role : '') + ' ↗',
          () => details(m.id),
          'btn md-cast-film',
        ),
      );
    });
    body.append(
      button(
        'Add to Film People',
        () => {
          window.editFilmPerson();
          const form = document.getElementById('filmPersonStudioForm');
          if (form?.elements.name) {
            form.elements.name.value = name;
            form.elements.name.dispatchEvent(new Event('input', { bubbles: true }));
            const photo = credit && (credit.photo || credit.photoUrl);
            if (photo && form.elements.photo) {
              form.elements.photo.value = photo;
              form.elements.photo.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }
        },
        'btn primary',
      ),
    );
  }
  function initNav() {
    const bar = document.querySelector('.topbar'),
      actions = bar?.querySelector('.topactions');
    if (!bar || !actions || bar.querySelector('.md-global-search')) return;
    bar.classList.add('md-balanced-nav');
    const wrap = el('div', 'md-global-search'),
      input = el('input', 'md-search-input'),
      icon = el('span', 'md-search-icon', '⌕'),
      hint = el('span', 'md-search-hint', '⌘ / Ctrl K');
    input.type = 'search';
    input.placeholder = 'Search films, cast, playlists…';
    input.setAttribute('aria-label', 'Search your archive');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'mdSearchResults');
    const panel = el('div', 'md-search-results');
    panel.id = 'mdSearchResults';
    panel.hidden = true;
    wrap.append(icon, input, hint);
    bar.insertBefore(wrap, actions);
    document.body.append(panel);
    const more = button(
      '⋯',
      () => {
        const open = actions.classList.toggle('md-mobile-actions-open');
        more.setAttribute('aria-expanded', String(open));
      },
      'md-nav-more',
    );
    more.setAttribute('aria-label', 'More navigation actions');
    more.setAttribute('aria-expanded', 'false');
    actions.insertBefore(more, actions.querySelector('.btn.primary'));
    document.addEventListener('pointerdown', (e) => {
      if (!actions.contains(e.target)) {
        actions.classList.remove('md-mobile-actions-open');
        more.setAttribute('aria-expanded', 'false');
      }
    });
    actions.addEventListener('click', (e) => {
      if (e.target.closest('button') !== more) {
        actions.classList.remove('md-mobile-actions-open');
        more.setAttribute('aria-expanded', 'false');
      }
    });
    let items = [],
      active = -1;
    function positionPanel() {
      if (panel.hidden) return;
      const r = input.getBoundingClientRect(),
        margin = 10;
      const width = Math.min(Math.max(r.width, 280), window.innerWidth - margin * 2);
      const left = Math.max(margin, Math.min(r.left, window.innerWidth - width - margin));
      const top = Math.max(margin, r.bottom + 8, bar.getBoundingClientRect().bottom + 6);
      Object.assign(panel.style, {
        left: left + 'px',
        top: top + 'px',
        width: width + 'px',
        maxHeight: Math.max(90, window.innerHeight - top - margin) + 'px',
      });
    }
    window.addEventListener('resize', positionPanel);
    window.addEventListener('scroll', positionPanel, true);
    function hide() {
      panel.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      active = -1;
    }
    function openItem(i) {
      const item = items[i];
      if (!item) return;
      hide();
      input.value = '';
      input.blur();
      item.open();
    }
    function draw() {
      const q = norm(input.value);
      panel.replaceChildren();
      items = [];
      active = -1;
      if (!q) {
        hide();
        return;
      }
      const add = (title, sub, open, photo) => items.push({ title, sub, open, photo });
      db.movies
        .filter((m) => norm(m.title).includes(q))
        .slice(0, 6)
        .forEach((m) =>
          add(m.title, 'Film · ' + (m.year || 'Archive'), () => details(m.id), posterOf(m)),
        );
      const peopleNames = new Set();
      (db.people || [])
        .filter((p) => norm(p.name).includes(q))
        .slice(0, 5)
        .forEach((p) => {
          peopleNames.add(norm(p.name));
          add(p.name, 'Film person', () => window.showFilmPerson(p.id), p.photo);
        });
      const cast = new Map();
      db.movies.forEach((m) =>
        creditNames(m).forEach((n) => {
          if (norm(n).includes(q) && !peopleNames.has(norm(n))) cast.set(norm(n), n);
        }),
      );
      [...cast.values()]
        .slice(0, 5)
        .forEach((n) =>
          add(
            n,
            'Cast / crew · View linked films',
            () => showCastResults(n),
            db.movies.flatMap((m) => m.castCredits || []).find((c) => matches(c.name, n))?.photo,
          ),
        );
      (db.playlists || [])
        .filter((p) => norm(p.name).includes(q))
        .slice(0, 4)
        .forEach((p) =>
          add(
            p.name,
            'Playlist',
            () => showPlaylist(p.id),
            ((p.movieIds || []).map((id) => db.movies.find((m) => m.id === id)).find(Boolean) || {})
              .poster,
          ),
        );
      items.forEach((item, i) => {
        const b = button('', () => openItem(i), 'md-search-result');
        const copy = el('span', 'md-search-copy');
        copy.append(el('b', '', item.title), el('small', '', item.sub));
        b.append(thumb(item.photo, item.title, 'md-search-thumb'), copy);
        panel.append(b);
      });
      if (!items.length) panel.append(el('p', 'md-muted', 'No matches in your archive.'));
      panel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      positionPanel();
    }
    function highlight() {
      [...panel.querySelectorAll('button')].forEach((b, i) =>
        b.classList.toggle('selected', i === active),
      );
    }
    input.oninput = draw;
    input.onfocus = () => {
      if (input.value) draw();
    };
    input.onkeydown = (e) => {
      if (e.key === 'Escape') {
        hide();
        input.blur();
        return;
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) {
        e.preventDefault();
        panel.hidden = false;
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        highlight();
      }
      if (e.key === 'Enter' && items.length) {
        e.preventDefault();
        openItem(active < 0 ? 0 : active);
      }
    };
    document.addEventListener('pointerdown', (e) => {
      if (!wrap.contains(e.target) && !panel.contains(e.target)) hide();
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.focus();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNav);
  else initNav();
})();
