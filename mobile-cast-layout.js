/* Tujuan modul
 * Menyesuaikan susunan input pemeran untuk layar kecil.
 */
(function () {
  'use strict';
  function labelRows() {
    document.querySelectorAll('.film-studio-modal .film-studio-cast-row').forEach((row) => {
      [
        ['[data-actor]', 'actor', 'Actor / actress'],
        ['[data-character]', 'character', 'Character name'],
        ['[data-billing-role]', 'role', 'Billing role'],
      ].forEach(([selector, key, text]) => {
        const field = row.querySelector(selector);
        if (!field || row.querySelector('[data-' + key + '-label]')) return;
        field.setAttribute('aria-label', text);
        const label = document.createElement('span');
        label.className = 'mobile-cast-label';
        label.setAttribute('data-' + key + '-label', '');
        label.setAttribute('aria-hidden', 'true');
        label.textContent = text;
        field.before(label);
      });
    });
  }
  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      labelRows();
    });
  });
  const overlay = document.getElementById('overlay');
  if (overlay) observer.observe(overlay, { childList: true, subtree: true });
  labelRows();
})();
