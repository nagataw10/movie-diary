/* Tujuan modul
 * Menghubungkan nama pemeran di detail film ke profil Film People atau formulir penambahan.
 */
(function () {
  'use strict';
  const norm = (s) =>
    String(s || '')
      .trim()
      .toLocaleLowerCase()
      .normalize('NFKC');
  function personFor(name) {
    return (db.people || []).find((p) => norm(p.name) === norm(name));
  }
  async function openCast(name, photo) {
    const p = personFor(name);
    if (p) {
      window.showFilmPerson(p.id);
      return;
    }
    if (!(await MovieDialogs.addPerson(name, photo))) return;
    window.editFilmPerson();
    const f = document.getElementById('filmPersonStudioForm');
    if (!f) return;
    f.elements.name.value = name;
    f.elements.name.dispatchEvent(new Event('input', { bubbles: true }));
    if (photo && f.elements.photo) {
      f.elements.photo.value = photo;
      f.elements.photo.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  function decorateCast() {
    document
      .querySelectorAll(
        '#overlay .movie-detail-cast .cast-bullet, #overlay .cast-list .cast-bullet',
      )
      .forEach((item) => {
        if (item.dataset.personLink) return;
        const copy = item.querySelector('.cast-person-copy');
        const name = (copy ? copy.firstChild?.textContent : item.textContent)?.trim();
        if (!name) return;
        item.dataset.personLink = '1';
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'md-person-link';
        link.textContent = name;
        link.setAttribute('aria-label', 'Open film person ' + name);
        if (copy && copy.firstChild?.nodeType === 3) copy.firstChild.replaceWith(link);
        else if (!copy) {
          item.replaceChildren(link);
        } else copy.prepend(link);
        const photo = item.querySelector('img')?.src || '';
        link.onclick = (e) => {
          e.stopPropagation();
          openCast(name, photo);
        };
        item.addEventListener('click', (e) => {
          if (!e.target.closest('button,a')) openCast(name, photo);
        });
      });
  }
  const overlay = document.getElementById('overlay');
  if (overlay) {
    new MutationObserver(decorateCast).observe(overlay, { childList: true, subtree: true });
    decorateCast();
  }
})();
