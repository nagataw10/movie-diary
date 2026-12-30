/* Tujuan modul
 * Mengatur tampilan detail playlist dan interaksi daftar film.
 */
(function () {
  const previousShow = window.showPlaylist;
  if (typeof previousShow !== 'function') return;

  window.showPlaylist = function (id) {
    previousShow(id);
    const hero = document.querySelector('.playlist-detail-hero');
    if (!hero) return;
    if (
      hero.classList.contains('has-custom-bg') &&
      hero.style.backgroundColor &&
      !hero.style.backgroundImage
    ) {
      hero.style.backgroundImage = 'none';
    }
    const modal = hero.closest('.modal');
    const body = modal && modal.querySelector('.playlist-detail-body');
    const list = body && body.querySelector('.playlist-detail-film-list');
    if (!modal || !body || !list) return;
    modal.classList.add('playlist-studio-modal');
    const actions = hero.querySelector('.playlist-detail-header-actions');
    const close = actions && actions.querySelector('.playlist-detail-close');
    if (close) {
      close.textContent = '✕';
      hero.append(close);
    }
    if (actions) {
      actions.classList.add('playlist-studio-toolbar');
      hero.append(actions);
    }
    const custom = hero.querySelector('.playlist-custom-actions');
    if (custom) custom.classList.add('playlist-studio-custom-actions');
    const head = body.querySelector('.playlist-detail-section-head');
    if (head) {
      const hint = head.querySelector('span');
      if (hint) hint.textContent = '⋮⋮  Drag to reorder';
    }
    const footer = body.querySelector('.modalfoot');
    if (footer) modal.append(footer);
    function decorateRows() {
      [...list.children].forEach((row, index) => {
        if (!row.classList.contains('playlist-detail-film')) return;
        let number = row.querySelector('.playlist-studio-index');
        if (!number) {
          number = document.createElement('span');
          number.className = 'playlist-studio-index';
          const open = row.querySelector('.playlist-detail-open');
          if (open) row.insertBefore(number, open);
        }
        number.textContent = String(index + 1).padStart(2, '0');
        const remove = row.querySelector('.playlist-remove-film');
        if (remove && !remove.dataset.studioIcon) {
          remove.dataset.studioIcon = '1';
          remove.setAttribute('aria-label', 'Remove film from playlist');
          remove.title = 'Remove film';
          remove.innerHTML =
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7m4-7v7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        }
      });
    }
    decorateRows();
    const observer = new MutationObserver(decorateRows);
    observer.observe(list, { childList: true });
  };
})();
