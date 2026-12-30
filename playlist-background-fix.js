/* Tujuan modul
 * Memperbarui tampilan playlist setelah pengaturan latar disimpan.
 */
(function () {
  'use strict';
  const oldShow = window.showPlaylist;
  const validUrl = (value) => {
    try {
      const u = new URL(value);
      return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
    } catch {
      return '';
    }
  };
  function applyBackground(node, color, image) {
    const src = validUrl(image || ''),
      hex = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '';
    if (!src && !hex) return;
    node.classList.add('has-custom-bg');
    node.style.setProperty('background-color', hex || '#30241f', 'important');
    node.style.setProperty(
      'background-image',
      src
        ? 'linear-gradient(90deg,rgba(25,16,12,.72),rgba(25,16,12,.35)),url(' +
            JSON.stringify(src) +
            ')'
        : 'none',
      'important',
    );
    node.style.backgroundSize = 'cover';
    node.style.backgroundPosition = 'center';
    node.dataset.bgMode = src ? 'image' : 'color';
    if (!src && hex) {
      const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      node.style.color =
        rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 155 ? '#302922' : '#fff9ed';
    }
  }
  window.showPlaylist = function (pid) {
    oldShow(pid);
    const p = db.playlists.find((x) => x.id === pid),
      hero = document.querySelector('.playlist-detail-hero');
    if (p && hero) applyBackground(hero, p.backgroundColor, p.backgroundImage);
  };
  const oldClear = window.clearPlaylistBackground;
  window.clearPlaylistBackground = function (pid) {
    oldClear(pid);
    render();
    window.showPlaylist(pid);
  };
  window.editPlaylistBackground = function (pid) {
    const p = db.playlists.find((x) => x.id === pid);
    if (!p) return;
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Make it yours</span><h2>Playlist background</h2></div><button type="button" class="btn small" id="mdBgClose">✕</button></div><form class="modalbody md-bg-form"><div class="md-bg-modes"><button type="button" class="btn" data-mode="color">Solid color</button><button type="button" class="btn" data-mode="image">Image URL</button></div><div class="formfield" data-bg-color><label>Background color</label><input class="field" type="color" name="color"></div><div class="formfield" data-bg-image><label>Direct image URL</label><input class="field" type="url" name="image" placeholder="https://example.com/image.jpg"><button type="button" class="btn small" id="mdBgFind">Find an image on Google ↗</button><small class="cardmeta">Copy the image address from Google Images. Use a direct image link.</small></div><div class="md-bg-preview" aria-label="Background preview"><b></b></div><div class="modalfoot"><button type="button" class="btn" id="mdBgReset">Reset</button><button type="button" class="btn" id="mdBgCancel">Cancel</button><button class="btn primary">Save background</button></div></form>',
    );
    const f = document.querySelector('.md-bg-form'),
      color = f.elements.color,
      image = f.elements.image,
      preview = f.querySelector('.md-bg-preview');
    color.value = /^#[0-9a-f]{6}$/i.test(p.backgroundColor || '') ? p.backgroundColor : '#574037';
    image.value = p.backgroundImage || '';
    let mode = image.value ? 'image' : 'color';
    function update() {
      f.querySelector('[data-bg-color]').hidden = mode !== 'color';
      f.querySelector('[data-bg-image]').hidden = mode !== 'image';
      f.querySelectorAll('[data-mode]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.mode === mode)),
      );
      const src = mode === 'image' ? validUrl(image.value) : '';
      preview.style.backgroundColor = color.value;
      preview.style.backgroundImage = src
        ? 'linear-gradient(90deg,#20150f88,#20150f22),url(' + JSON.stringify(src) + ')'
        : 'none';
      preview.querySelector('b').textContent = p.name;
      preview.style.color = src
        ? '#fff'
        : [1, 3, 5]
              .map((i) => parseInt(color.value.slice(i, i + 2), 16))
              .reduce((a, b) => a + b, 0) /
              3 >
            155
          ? '#302922'
          : '#fff';
    }
    f.querySelectorAll('[data-mode]').forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.mode;
          update();
        }),
    );
    color.oninput = image.oninput = update;
    f.querySelector('#mdBgCancel').onclick = () => window.showPlaylist(pid);
    document.getElementById('mdBgClose').onclick = () => window.showPlaylist(pid);
    f.querySelector('#mdBgReset').onclick = () => window.clearPlaylistBackground(pid);
    f.querySelector('#mdBgFind').onclick = () =>
      window.open(
        'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(p.name + ' background'),
        '_blank',
        'noopener',
      );
    f.onsubmit = (e) => {
      e.preventDefault();
      if (mode === 'image' && !validUrl(image.value)) {
        image.setCustomValidity('Enter a direct http or https image URL.');
        image.reportValidity();
        return;
      }
      p.backgroundColor = mode === 'color' ? color.value : '';
      p.backgroundImage = mode === 'image' ? validUrl(image.value) : '';
      save();
      render();
      window.showPlaylist(pid);
      toast('Playlist background updated');
    };
    image.addEventListener('input', () => image.setCustomValidity(''));
    update();
  };
})();
