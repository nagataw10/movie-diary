/* Tujuan modul
 * Mengatur menu dan tombol navigasi pada perangkat mobile.
 */
(function () {
  'use strict';
  function init() {
    const mq = matchMedia('(max-width: 760px)'),
      bar = document.querySelector('.topbar'),
      actions = bar?.querySelector('.topactions'),
      search = bar?.querySelector('.md-global-search');
    if (!bar || !actions || !search) return;
    const make = (tag, cls, text) => {
      const n = document.createElement(tag);
      n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    const searchToggle = make('button', 'md-mobile-search-toggle', '⌕');
    searchToggle.type = 'button';
    searchToggle.setAttribute('aria-label', 'Search archive');
    searchToggle.setAttribute('aria-expanded', 'false');
    bar.insertBefore(searchToggle, search);
    const menu = make('div', 'md-mobile-menu');
    menu.hidden = true;
    menu.id = 'mdMobileActions';
    const more = actions.querySelector('.md-nav-more');
    if (!more) return;
    more.textContent = '⋮';
    more.setAttribute('aria-controls', menu.id);
    const entries = [...actions.children].filter(
      (n) =>
        n !== more &&
        !n.classList.contains('primary') &&
        !n.classList.contains('md-user-profile-button'),
    );
    const markers = entries.map((n) => {
      const marker = document.createComment('action');
      n.before(marker);
      return marker;
    });
    const dock = make('nav', 'md-mobile-dock');
    dock.setAttribute('aria-label', 'Quick navigation');
    dock.hidden = true;
    const layout = make('button', 'md-layout-toggle');
    layout.type = 'button';
    menu.append(layout);
    bar.append(menu);
    document.body.append(dock);
    const dockBtn = (icon, label, fn, cls = '') => {
      const b = make('button', 'md-dock-button ' + cls);
      b.type = 'button';
      b.append(make('span', 'md-dock-icon', icon), make('span', 'md-dock-label', label));
      b.onclick = fn;
      dock.append(b);
      return b;
    };
    dockBtn('⌂', 'Home', () => go('dashboard'));
    dockBtn('▣', 'Films', () => go('movies'));
    dockBtn('+', 'Add', () => window.openMovie(), 'md-dock-add');
    dockBtn('⌕', 'Search', () => openSearch(true));
    dockBtn('▤', 'Playlists', () => go('playlists'));
    function closeMenu() {
      menu.hidden = true;
      more.setAttribute('aria-expanded', 'false');
      actions.classList.remove('md-mobile-actions-open');
    }
    function openSearch(open) {
      bar.classList.toggle('md-mobile-search-open', open);
      searchToggle.setAttribute('aria-expanded', String(open));
      if (open) search.querySelector('input').focus();
      else {
        search.querySelector('input').blur();
        const panel = document.getElementById('mdSearchResults');
        if (panel) panel.hidden = true;
      }
      closeMenu();
    }
    searchToggle.onclick = () => openSearch(!bar.classList.contains('md-mobile-search-open'));
    // Replace the desktop overflow handler with a mobile menu.
    more.onclick = (e) => {
      e.stopImmediatePropagation();
      if (!mq.matches) return;
      const open = menu.hidden;
      menu.hidden = !open;
      more.setAttribute('aria-expanded', String(open));
      if (open) openSearchClose();
    };
    function openSearchClose() {
      bar.classList.remove('md-mobile-search-open');
      searchToggle.setAttribute('aria-expanded', 'false');
      const panel = document.getElementById('mdSearchResults');
      if (panel) panel.hidden = true;
    }
    function arrange() {
      entries.forEach((n, i) => {
        if (mq.matches) menu.insertBefore(n, layout);
        else markers[i].after(n);
      });
      closeMenu();
      openSearchClose();
      updateDock();
    }
    function updateDock() {
      const enabled = localStorage.getItem('md-mobile-dock') === '1';
      dock.hidden = !mq.matches || !enabled;
      document.body.classList.toggle('md-has-dock', mq.matches && enabled);
      layout.textContent = enabled ? 'Use compact top bar' : 'Enable bottom dock';
      dock.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      const idx = page === 'dashboard' ? 0 : page === 'movies' ? 1 : page === 'playlists' ? 4 : -1;
      if (idx >= 0) dock.children[idx]?.classList.add('active');
    }
    layout.onclick = () => {
      localStorage.setItem(
        'md-mobile-dock',
        localStorage.getItem('md-mobile-dock') === '1' ? '0' : '1',
      );
      closeMenu();
      updateDock();
    };
    document.addEventListener('pointerdown', (e) => {
      if (!menu.contains(e.target) && !more.contains(e.target)) closeMenu();
    });
    menu.addEventListener('click', (e) => {
      if (e.target.closest('button') !== layout) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMenu();
        if (mq.matches) openSearch(false);
      }
    });
    const previousRender = window.render;
    window.render = function () {
      const result = previousRender.apply(this, arguments);
      updateDock();
      return result;
    };
    mq.addEventListener('change', arrange);
    arrange();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
