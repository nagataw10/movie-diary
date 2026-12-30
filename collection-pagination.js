/* Tujuan modul
 * Membatasi jumlah kartu koleksi per halaman dan menyediakan navigasi.
 */
(function () {
  'use strict';
  const SIZE = 8;
  const specs = [
    ['#view .movie-results-grid', '.card'],
    ['#view .section > .grid, #localRecommendationResults > .grid', ':scope > *'],
    ['#view .fp-grid', '.fp-card:not(.fp-ghost)'],
    ['#view #playlistContainer', '.curated-playlist-card, .playlist-shelf-card'],
    ['#view .clip-grid, #overlay .clip-grid', '.clip-card'],
    ['#view .journal-entries', '.journal-entry'],
    ['#overlay .playlist-detail-film-list', '.playlist-detail-film'],
    ['#overlay .playlist-quick-grid', '.playlist-add-film'],
    ['#overlay .fp-gallery', 'img'],
  ];
  const states = new WeakMap();
  let scheduled = false;
  function getLists() {
    const found = new Map();
    for (const [selector, item] of specs) {
      document.querySelectorAll(selector).forEach((list) => {
        const children =
          item === ':scope > *'
            ? [...list.children]
            : [...list.querySelectorAll(':scope > *')].filter((el) => el.matches(item));
        found.set(
          list,
          children.filter((el) => !el.matches('.empty,.fp-empty,.playlist-no-results,.md-pager')),
        );
      });
    }
    document.querySelectorAll('#view .activity, #overlay .activity').forEach((row) => {
      const list = row.parentElement;
      if (!found.has(list))
        found.set(
          list,
          [...list.children].filter((el) => el.classList.contains('activity')),
        );
    });
    return found;
  }
  function pager(state, position) {
    const nav = document.createElement('nav');
    nav.className = 'md-pager md-pager-' + position;
    nav.setAttribute('aria-label', 'Browse collection pages');
    nav.innerHTML =
      '<button type="button" class="md-pager-prev" aria-label="Previous page">← <span>Previous</span></button><span class="md-pager-count" aria-live="polite"></span><button type="button" class="md-pager-next" aria-label="Next page"><span>Next</span> →</button>';
    nav.querySelector('.md-pager-prev').onclick = () => change(state, -1);
    nav.querySelector('.md-pager-next').onclick = () => change(state, 1);
    nav.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        change(state, e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    return nav;
  }
  function paint(state) {
    const { list, items } = state,
      pages = Math.ceil(items.length / SIZE);
    items.forEach((el, i) =>
      el.classList.toggle(
        'md-page-hidden',
        pages > 1 && (i < state.page * SIZE || i >= (state.page + 1) * SIZE),
      ),
    );
    const ghost = list.querySelector(':scope > .fp-ghost');
    if (ghost) ghost.classList.toggle('md-page-hidden', pages > 1);
    list.classList.toggle('md-paged-list', pages > 1);
    if (pages <= 1) {
      state.top?.remove();
      state.bottom?.remove();
      state.top = null;
      state.bottom = null;
      return;
    }
    if (!state.top || !state.top.isConnected) {
      state.top = pager(state, 'top');
      list.before(state.top);
    }
    if (!state.bottom || !state.bottom.isConnected) {
      state.bottom = pager(state, 'bottom');
      list.after(state.bottom);
    }
    const first = state.page * SIZE + 1,
      last = Math.min(items.length, (state.page + 1) * SIZE);
    for (const nav of [state.top, state.bottom]) {
      const count = nav.querySelector('.md-pager-count'),
        value =
          first +
          '–' +
          last +
          ' of ' +
          items.length +
          ' · Page ' +
          (state.page + 1) +
          ' / ' +
          pages;
      if (count.textContent !== value) count.textContent = value;
      nav.querySelector('.md-pager-prev').disabled = state.page === 0;
      nav.querySelector('.md-pager-next').disabled = state.page === pages - 1;
    }
  }
  function change(state, delta) {
    const next = Math.max(
      0,
      Math.min(Math.ceil(state.items.length / SIZE) - 1, state.page + delta),
    );
    if (next === state.page) return;
    state.page = next;
    paint(state);
    state.list.classList.remove('md-slide-forward', 'md-slide-back');
    void state.list.offsetWidth;
    state.list.classList.add(delta > 0 ? 'md-slide-forward' : 'md-slide-back');
    clearTimeout(state.timer);
    state.timer = setTimeout(
      () => state.list.classList.remove('md-slide-forward', 'md-slide-back'),
      280,
    );
    state.top?.scrollIntoView({
      block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
  function sync() {
    scheduled = false;
    for (const [list, items] of getLists()) {
      let state = states.get(list);
      if (!state) {
        state = { list, items, page: 0 };
        states.set(list, state);
      } else {
        const changed =
          items.length !== state.items.length || items.some((el, i) => el !== state.items[i]);
        if (changed) {
          const oldSet = new Set(state.items),
            sameItems = items.length === oldSet.size && items.every((el) => oldSet.has(el));
          state.items.forEach((el) => el.classList.remove('md-page-hidden'));
          state.items = items;
          if (!sameItems) state.page = 0;
          else if (state.moved && items.includes(state.moved))
            state.page = Math.floor(items.indexOf(state.moved) / SIZE);
        }
        state.moved = null;
      }
      paint(state);
    }
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(sync);
    }
  }
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const state = states.get(record.target);
      if (state && record.target.classList.contains('playlist-detail-film-list')) {
        for (const node of record.addedNodes) if (state.items.includes(node)) state.moved = node;
      }
    }
    if (records.some((r) => !r.target.closest?.('.md-pager'))) schedule();
  });
  function start() {
    const view = document.getElementById('view'),
      overlay = document.getElementById('overlay');
    if (view) observer.observe(view, { childList: true, subtree: true });
    if (overlay) observer.observe(overlay, { childList: true, subtree: true });
    sync();
  }
  let touch = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      if (
        e.touches.length !== 1 ||
        e.target.closest('input,textarea,select,video,iframe,.playlist-drag')
      ) {
        touch = null;
        return;
      }
      const list = e.target.closest('.md-paged-list');
      if (!list) {
        touch = null;
        return;
      }
      touch = { list, x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    (e) => {
      if (!touch || !e.changedTouches.length) return;
      const t = touch;
      touch = null;
      const dx = e.changedTouches[0].clientX - t.x,
        dy = e.changedTouches[0].clientY - t.y;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        const state = states.get(t.list);
        if (state) change(state, dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );
  document.addEventListener(
    'touchcancel',
    () => {
      touch = null;
    },
    { passive: true },
  );
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
