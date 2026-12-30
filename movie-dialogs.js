/* Tujuan modul
 * Menyediakan dialog SweetAlert bersama, termasuk gambar film atau wajah pemeran.
 */
(function () {
  'use strict';
  function safeImage(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(value)) return value;
    try {
      const u = new URL(value, location.href);
      return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
    } catch {
      return '';
    }
  }
  function options(extra, visual) {
    const dark = document.body.dataset.theme === 'dark';
    const base = {
      background: dark ? '#20232c' : '#fffdf9',
      color: dark ? '#f8fafc' : '#2a241f',
      confirmButtonColor: '#dc6536',
      cancelButtonColor: '#766b60',
      buttonsStyling: true,
      customClass: { popup: 'md-sweet-popup' },
      ...extra,
    };
    if (!visual) return base;
    const src = safeImage(visual.image),
      type = visual.type === 'person' ? 'person' : 'film';
    const initials = String(visual.title || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase();
    const makeFallback = () => {
      const el = document.createElement('div');
      el.className = 'md-dialog-art md-dialog-art--' + type;
      el.textContent = initials;
      el.setAttribute('aria-hidden', 'true');
      return el;
    };
    // Render a real element so names and URLs never become HTML.
    const holder = document.createElement('div');
    holder.className = 'md-dialog-art-holder';
    if (src) {
      const img = document.createElement('img');
      img.className = 'md-dialog-art md-dialog-art--' + type;
      img.alt = '';
      img.src = src;
      img.onerror = () => img.replaceWith(makeFallback());
      holder.append(img);
    } else holder.append(makeFallback());
    delete base.icon;
    base.iconHtml = undefined;
    base.customClass = { ...base.customClass, htmlContainer: 'md-dialog-description' };
    base.htmlContainer = undefined;
    base.didOpen = () => {
      const popup = Swal.getPopup(),
        title = popup?.querySelector('.swal2-title');
      if (title) title.before(holder);
    };
    return base;
  }
  window.MovieDialogs = {
    async confirm(message, visual) {
      const r = await Swal.fire(
        options(
          {
            title: 'Please confirm',
            text: message,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Continue',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
            focusCancel: true,
          },
          visual,
        ),
      );
      return r.isConfirmed;
    },
    async alert(message) {
      await Swal.fire(
        options({ title: 'Movie Diary', text: message, icon: 'info', confirmButtonText: 'OK' }),
      );
    },
    async prompt(message) {
      const r = await Swal.fire(
        options({
          title: 'Movie Diary',
          text: message,
          input: 'text',
          showCancelButton: true,
          confirmButtonText: 'Continue',
          cancelButtonText: 'Cancel',
          reverseButtons: true,
        }),
      );
      return r.isConfirmed ? r.value : null;
    },
    async addFilm(title, image) {
      const r = await Swal.fire(
        options(
          {
            title: 'Add this film?',
            text: 'Add “' + title + '” to your archive?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Add film',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
            focusCancel: true,
          },
          { type: 'film', title, image },
        ),
      );
      return r.isConfirmed;
    },
    async addPerson(name, image) {
      const r = await Swal.fire(
        options(
          {
            title: 'Add film person?',
            text: 'Add “' + name + '” to Film People?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Add person',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
            focusCancel: true,
          },
          { type: 'person', title: name, image },
        ),
      );
      return r.isConfirmed;
    },
  };
})();
