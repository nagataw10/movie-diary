/* Tujuan modul
 * Menggambar kartu playlist untuk diekspor sebagai gambar.
 */
(function () {
  'use strict';
  const layouts = {
    collage: ['Cinema Collage', '🎞️', 'Poster strip and a numbered film list.'],
    ticket: ['Scrapbook Ticket', '🎟️', 'A cinema ticket with a barcode and curator stamp.'],
    story: ['Story 9:16', '📱', 'A vertical card with overlapping posters.'],
  };
  const themes = {
    midnight: {
      name: 'Midnight',
      top: '#181b24',
      bottom: '#101217',
      glow: '#413421',
      ink: '#f8f5f0',
      muted: '#aab0c0',
      accent: '#f2a93b',
      row: '#242731',
      line: '#363944',
    },
    cream: {
      name: 'Warm Cream',
      top: '#fffdf9',
      bottom: '#f7efe1',
      glow: '#f4ddcc',
      ink: '#2a241f',
      muted: '#706356',
      accent: '#c65124',
      row: '#f4ecdf',
      line: '#e2d5be',
    },
    sage: {
      name: 'Sage Garden',
      top: '#f3f8f4',
      bottom: '#e2ece4',
      glow: '#c9e0d2',
      ink: '#1c2e28',
      muted: '#4d665c',
      accent: '#246e69',
      row: '#dce9df',
      line: '#c4d6c8',
    },
  };
  const images = new Map();
  let lastName = '';
  function imageUrls(movie) {
    const path =
      typeof movie.poster_path === 'string' &&
      /^[/][a-zA-Z0-9_-]+[.](jpg|jpeg|png|webp)$/i.test(movie.poster_path)
        ? 'https://image.tmdb.org/t/p/w500' + movie.poster_path
        : movie.poster_path;
    const values = [movie.poster, movie.posterUrl, movie.posterURL, movie.imageUrl, path];
    return [
      ...new Set(
        values
          .filter((v) => typeof v === 'string')
          .map((v) => v.trim())
          .filter(Boolean)
          .filter((v) => {
            try {
              const u = new URL(v, location.href);
              return (
                ['https:', 'http:', 'data:', 'blob:', 'file:'].includes(u.protocol) &&
                v !== 'undefined' &&
                v !== 'null'
              );
            } catch {
              return false;
            }
          }),
      ),
    ];
  }
  function loadSource(src) {
    return new Promise((resolve) => {
      const img = new Image();
      let done = false;
      const finish = (value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        img.onload = img.onerror = null;
        resolve(value);
      };
      const timer = setTimeout(() => {
        finish(null);
        img.src = '';
      }, 9000);
      img.crossOrigin = 'anonymous';
      img.onload = () => finish(img.naturalWidth ? img : null);
      img.onerror = () => finish(null);
      img.src = src;
    });
  }
  function loadImage(url) {
    if (!url) return Promise.resolve(null);
    if (images.has(url)) return images.get(url);
    const task = (async () => {
      let parsed;
      try {
        parsed = new URL(url, location.href);
      } catch {
        return null;
      }
      const sources = [parsed.href];
      if (
        location.protocol !== 'file:' &&
        ['https:', 'http:'].includes(parsed.protocol) &&
        parsed.origin !== location.origin
      ) {
        const parts = parsed.pathname.split('/');
        if (
          parsed.hostname === 'image.tmdb.org' &&
          parts.length === 5 &&
          parts[1] === 't' &&
          parts[2] === 'p' &&
          ['w185', 'w342', 'w500', 'w780', 'original'].includes(parts[3]) &&
          /^[a-zA-Z0-9_-]+[.](jpg|jpeg|png|webp)$/i.test(parts[4])
        )
          sources.unshift('/api/poster?path=' + encodeURIComponent(parsed.pathname));
        else sources.push('/api/image-proxy?url=' + encodeURIComponent(parsed.href));
      }
      for (const source of sources) {
        const img = await loadSource(source);
        if (img) return img;
      }
      return null;
    })();
    images.set(url, task);
    task.then((img) => {
      if (!img) images.delete(url);
    });
    return task;
  }
  async function loadFilmImages(films) {
    const result = new Array(films.length).fill(null);
    let next = 0;
    async function worker() {
      while (next < films.length) {
        const i = next++;
        for (const url of films[i].posterCandidates) {
          const img = await loadImage(url);
          if (img) {
            result[i] = img;
            break;
          }
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(6, films.length) }, worker));
    return result;
  }
  function rounded(c, x, y, w, h, r, fill, stroke) {
    c.beginPath();
    const q = Math.min(r, w / 2, h / 2);
    c.moveTo(x + q, y);
    c.arcTo(x + w, y, x + w, y + h, q);
    c.arcTo(x + w, y + h, x, y + h, q);
    c.arcTo(x, y + h, x, y, q);
    c.arcTo(x, y, x + w, y, q);
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1;
      c.stroke();
    }
  }
  function font(c, size, weight = 500, family = 'system-ui, sans-serif') {
    c.font = weight + ' ' + size + 'px ' + family;
  }
  function label(c, text, x, y, color, size, weight = 500) {
    c.fillStyle = color;
    font(c, size, weight);
    c.fillText(String(text), x, y);
  }
  function wrap(c, value, maxWidth) {
    const lines = [];
    for (const paragraph of String(value || '').split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        if (line && c.measureText(line + ' ' + word).width <= maxWidth) {
          line += ' ' + word;
          continue;
        }
        if (line) {
          lines.push(line);
          line = '';
        }
        let part = '';
        for (const ch of word) {
          if (part && c.measureText(part + ch).width > maxWidth) {
            lines.push(part);
            part = '';
          }
          part += ch;
        }
        line = part;
      }
      if (line || !paragraph) lines.push(line);
    }
    return lines.length ? lines : [''];
  }
  function lines(c, arr, x, y, leading, color) {
    c.fillStyle = color;
    arr.forEach((s, i) => c.fillText(s, x, y + i * leading));
  }
  function poster(c, f, img, x, y, w, h, angle = 0) {
    c.save();
    c.translate(x + w / 2, y + h / 2);
    c.rotate((angle * Math.PI) / 180);
    c.translate(-w / 2, -h / 2);
    c.shadowColor = '#0005';
    c.shadowBlur = 7;
    c.shadowOffsetY = 3;
    rounded(c, 0, 0, w, h, Math.min(8, w / 7), '#32271f');
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.save();
    rounded(c, 0, 0, w, h, Math.min(8, w / 7));
    c.clip();
    if (img) {
      const scale = Math.min(w / img.width, h / img.height),
        iw = img.width * scale,
        ih = img.height * scale;
      c.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    } else {
      let hue = 0;
      for (const ch of String(f.title)) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'hsl(' + hue + ' 48% 35%)');
      g.addColorStop(1, '#1d191a');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff1a';
      c.beginPath();
      c.arc(w * 0.9, h * 0.22, w * 0.43, 0, Math.PI * 2);
      c.fill();
      const initials = String(f.title || 'Film')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
        .toUpperCase();
      font(c, Math.max(10, w * 0.28), 800);
      c.fillStyle = '#fff2d7';
      c.textAlign = 'center';
      c.fillText(initials, w / 2, h * 0.56);
      c.textAlign = 'left';
    }
    c.restore();
    c.restore();
  }
  function barcode(c, x, y, w, h, color) {
    c.fillStyle = color;
    for (let i = 0, px = x; i < 70 && px < x + w; i++) {
      const bar = [2, 1, 3, 1, 2, 4, 1][i % 7];
      c.fillRect(px, y, Math.min(bar, x + w - px), h);
      px += bar + [2, 3, 1][i % 3];
    }
  }
  function storyPages(data, state) {
    const c = document.createElement('canvas').getContext('2d'),
      inner = 320;
    font(c, 25, 800);
    const titleCount = wrap(c, data.title, inner).length;
    font(c, 11, 600);
    const meta = [
      data.films.length + (data.films.length === 1 ? ' film' : ' films'),
      state.runtime ? data.runtime : '',
      state.ratings && data.average ? '★ ' + data.average + ' average' : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
    const header =
      20 +
      25 +
      titleCount * 31 +
      wrap(c, meta, inner).length * 17 +
      12 +
      (data.films.length ? 126 : 0);
    const pages = [[]];
    let used = header;
    data.films.forEach((f, i) => {
      const rating = state.ratings && f.rating ? '★ ' + f.rating : '';
      font(c, 12, 750);
      const ratingW = rating ? c.measureText(rating).width + 16 : 0;
      const n = wrap(
        c,
        f.title + (f.year ? ' (' + f.year + ')' : ''),
        inner - 38 - ratingW - 16,
      ).length;
      const height = Math.max(38, n * 16 + (state.runtime && f.runtime ? 15 : 0) + 15) + 6;
      if (pages[pages.length - 1].length && used + height > 583) {
        pages.push([]);
        used = header;
      }
      pages[pages.length - 1].push(i);
      used += height;
    });
    return pages;
  }
  function render(canvas, data, state, imgs, scale) {
    const t = themes[state.theme],
      story = state.layout === 'story',
      ticket = state.layout === 'ticket';
    const w = story ? 360 : 540,
      pad = story ? 20 : 28,
      inner = w - 2 * pad;
    const scratch = document.createElement('canvas').getContext('2d');
    font(scratch, story ? 25 : 34, 800);
    const titleLines = wrap(scratch, data.title, inner - (ticket ? 95 : 0));
    const titleLead = story ? 31 : 40;
    font(scratch, story ? 11 : 13, 600);
    const meta = [
      data.films.length + (data.films.length === 1 ? ' film' : ' films'),
      state.runtime ? data.runtime : '',
      state.ratings && data.average ? '★ ' + data.average + ' average' : '',
    ]
      .filter(Boolean)
      .join('  ·  ');
    const metaLines = wrap(scratch, meta, inner);
    let y = pad + 13 + 12 + titleLines.length * titleLead + metaLines.length * 17 + 12;
    const posterCount = Math.min(data.films.length, story ? 5 : 6);
    if (state.layout === 'collage' && posterCount)
      y += Math.min(110, ((inner - (posterCount - 1) * 6) / posterCount) * 1.5) + 18;
    if (story && posterCount) y += 126;
    const rowStart = y;
    const pages = story ? storyPages(data, state) : null;
    const indices = story
      ? pages[Math.min(state.page || 0, pages.length - 1)]
      : data.films.map((_, i) => i);
    const rows = indices.map((i) => {
      const f = data.films[i];
      const size = story ? 12 : 14,
        rating = state.ratings && f.rating ? '★ ' + f.rating : '';
      font(scratch, size, 750);
      const ratingW = rating ? scratch.measureText(rating).width + 16 : 0;
      const title = wrap(
        scratch,
        f.title + (f.year ? ' (' + f.year + ')' : ''),
        inner - 38 - ratingW - (ticket ? 0 : 16),
      );
      const meta = state.runtime && f.runtime ? String(f.runtime) + ' min' : '';
      const height = Math.max(story ? 38 : 45, title.length * (size + 4) + (meta ? 15 : 0) + 15);
      return { f, i, title, meta, rating, height, size };
    });
    y += rows.reduce((a, r) => a + r.height + (ticket ? 1 : 6), 0);
    const footer = ticket ? 70 : 37;
    const h = Math.max(story ? 640 : 0, y + footer + pad);
    const safeScale = Math.min(scale, 16000 / h, Math.sqrt(30000000 / (w * h)));
    canvas.width = Math.max(1, Math.round(w * safeScale));
    canvas.height = Math.max(1, Math.round(h * safeScale));
    const c = canvas.getContext('2d');
    c.scale(safeScale, safeScale);
    c.textBaseline = 'alphabetic';
    c.save();
    rounded(c, 0, 0, w, h, story ? 25 : 24, t.bottom);
    c.clip();
    let g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, t.top);
    g.addColorStop(1, t.bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    g = c.createRadialGradient(w * 0.9, 0, 0, w * 0.9, 0, w * 0.85);
    g.addColorStop(0, t.glow);
    g.addColorStop(1, t.top + '00');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    let ty = pad + 10;
    label(
      c,
      ticket ? 'ADMIT ONE · FILM MARATHON' : story ? '✦ MOVIE DIARY STORY' : '✦ MY MOVIE DIARY',
      pad,
      ty,
      t.accent,
      story ? 9 : 11,
      800,
    );
    if (!story && !ticket) {
      font(c, 11, 600);
      const credit = wrap(c, 'Curated by ' + data.curator, inner * 0.44)[0];
      label(c, credit, w - pad - c.measureText(credit).width, ty, t.muted, 11, 600);
    }
    ty += titleLead;
    font(c, story ? 25 : 34, 800);
    lines(c, titleLines, pad, ty, titleLead, t.ink);
    ty += (titleLines.length - 1) * titleLead + 19;
    font(c, story ? 11 : 13, 600);
    lines(c, metaLines, pad, ty, 17, t.muted);
    if (ticket) {
      rounded(c, w - pad - 84, pad + 8, 84, 43, 9, t.row, t.line);
      label(c, 'CURATED BY', w - pad - 76, pad + 22, t.accent, 8, 800);
      c.save();
      font(c, 13, 700);
      const stamp = wrap(c, data.curator, 70)[0];
      c.fillStyle = t.ink;
      c.fillText(stamp, w - pad - 76, pad + 39);
      c.restore();
    }
    const posterY = ty + (metaLines.length - 1) * 17 + 17;
    if (state.layout === 'collage' && posterCount) {
      const pw = (inner - (posterCount - 1) * 6) / posterCount,
        ph = Math.min(110, pw * 1.5);
      for (let i = 0; i < posterCount; i++)
        poster(c, data.films[i], imgs[i], pad + i * (pw + 6), posterY, pw, ph);
    }
    if (story && posterCount) {
      const pw = 62,
        ph = 93,
        step = posterCount > 1 ? Math.min(42, 200 / (posterCount - 1)) : 0;
      const start = (w - (pw + step * (posterCount - 1))) / 2;
      const order = Array.from({ length: posterCount }, (_, i) => i).sort(
        (a, b) => Math.abs(b - (posterCount - 1) / 2) - Math.abs(a - (posterCount - 1) / 2),
      );
      order.forEach((i) => {
        const offset = i - (posterCount - 1) / 2;
        poster(
          c,
          data.films[i],
          imgs[i],
          start + i * step,
          posterY + 12 + Math.abs(offset) * 3,
          pw,
          ph,
          offset * 6,
        );
      });
    }
    let ry = rowStart;
    rows.forEach((r) => {
      if (ticket) {
        c.strokeStyle = t.line;
        c.setLineDash([2, 3]);
        c.beginPath();
        c.moveTo(pad, ry + r.height);
        c.lineTo(w - pad, ry + r.height);
        c.stroke();
        c.setLineDash([]);
      } else rounded(c, pad, ry, inner, r.height, story ? 11 : 14, t.row, t.line);
      const inset = ticket ? 0 : 8;
      if (ticket) rounded(c, pad, ry + 8, 27, 27, 7, t.row);
      label(
        c,
        String(r.i + 1).padStart(2, '0'),
        pad + inset + (ticket ? 5 : 0),
        ry + 25,
        t.accent,
        story ? 10 : 12,
        800,
      );
      const x = pad + (ticket ? 38 : story ? 32 : 43),
        base = ry + 17;
      font(c, r.size, 750);
      lines(c, r.title, x, base, r.size + 4, t.ink);
      if (r.meta)
        label(
          c,
          r.meta,
          x,
          base + (r.title.length - 1) * (r.size + 4) + 15,
          t.muted,
          story ? 10 : 11,
          600,
        );
      if (r.rating) {
        font(c, r.size, 750);
        const rw = c.measureText(r.rating).width;
        label(c, r.rating, w - pad - (ticket ? 0 : 9) - rw, ry + 24, t.accent, r.size, 750);
      }
      ry += r.height + (ticket ? 1 : 6);
    });
    const fy = story ? Math.max(ry + 11, h - footer - pad + 11) : ry + 11;
    c.strokeStyle = t.line;
    c.setLineDash(ticket ? [4, 4] : []);
    c.beginPath();
    c.moveTo(pad, fy);
    c.lineTo(w - pad, fy);
    c.stroke();
    c.setLineDash([]);
    if (ticket) {
      barcode(c, pad, fy + 12, 105, 24, t.muted);
      c.fillStyle = t.accent;
      font(c, 19, 700, 'Caveat, cursive');
      c.fillText('enjoy the show!', w - pad - 110, fy + 30);
      label(c, 'Made with Movie Diary', w - pad - 113, fy + 48, t.muted, 9, 600);
    } else {
      font(c, 10, 600);
      const credit = story ? 'Curated by ' + data.curator : 'PLAYLIST COLLECTION';
      const creditLine = wrap(c, credit, inner * 0.52)[0];
      label(c, creditLine, pad, fy + 19, t.muted, 10, 600);
      font(c, 10, 600);
      const mark = 'Made with Movie Diary';
      label(c, mark, w - pad - c.measureText(mark).width, fy + 19, t.muted, 10, 600);
      if (story && pages.length > 1)
        label(
          c,
          'Page ' + ((state.page || 0) + 1) + ' / ' + pages.length,
          pad,
          fy + 32,
          t.muted,
          9,
          600,
        );
    }
    c.restore();
  }
  window.exportPlaylistImage = function (pid) {
    const p = db.playlists.find((x) => x.id === pid);
    if (!p) return;
    const metrics = playlistMetrics(p);
    const films = metrics.movies.map((m) => {
      const log = db.logs
        .filter((l) => l.movieId === m.id && Number(l.rating) > 0)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
      return {
        title: m.title,
        year: m.year,
        runtime: filmRuntime(m),
        rating: log ? Number(log.rating).toFixed(1) : '',
        posterCandidates: imageUrls(m),
      };
    });
    const state = { layout: 'collage', theme: 'midnight', ratings: true, runtime: true, page: 0 };
    modal(
      '<div class="export-studio"><header class="export-studio-head"><div><span class="export-kicker">✦ MOVIE DIARY</span><h2>Playlist Export Studio</h2><p>Design a shareable card for your collection.</p></div><button type="button" class="export-close" aria-label="Back to playlist">✕</button></header><div class="export-studio-grid"><aside class="export-controls"><div class="export-control-group"><h3>1. Layout template</h3><div class="export-layouts"></div></div><div class="export-control-group"><h3>2. Card theme</h3><div class="export-themes"></div></div><div class="export-control-group"><h3>3. Display details</h3><label class="export-toggle">★ Show ratings <input type="checkbox" data-option="ratings" checked></label><label class="export-toggle">◷ Show runtime <input type="checkbox" data-option="runtime" checked></label></div><div class="export-control-group"><h3>4. Curator name</h3><input class="export-name" maxlength="80" placeholder="Your name" aria-label="Curator name" required></div><button type="button" class="export-download">↥ Save preview (PNG)</button><p class="export-status" role="status"></p></aside><main class="export-stage"><div class="export-preview-label">Live preview</div><canvas class="export-canvas" aria-label="Playlist image preview"></canvas></main></div></div>',
    );
    const studio = document.querySelector('.export-studio');
    if (!studio) return;
    studio.closest('.modal').classList.add('export-studio-modal');
    const name = studio.querySelector('.export-name'),
      preview = studio.querySelector('canvas'),
      status = studio.querySelector('.export-status'),
      download = studio.querySelector('.export-download');
    const pager = document.createElement('div');
    pager.className = 'export-page-nav';
    pager.innerHTML =
      '<button type="button" aria-label="Previous story page">←</button><span></span><button type="button" aria-label="Next story page">→</button>';
    preview.before(pager);
    pager.firstElementChild.onclick = () => {
      state.page = Math.max(0, state.page - 1);
      redraw();
    };
    pager.lastElementChild.onclick = () => {
      state.page++;
      redraw();
    };
    name.value = lastName;
    let imgs = [],
      ready = false;
    const data = {
      title: p.name || 'Playlist',
      films,
      runtime: playlistRuntime(metrics.runtime),
      average: metrics.avgRating,
      curator: name.value.trim() || 'You',
    };
    function redraw() {
      data.curator = name.value.trim() || 'You';
      studio.querySelector('.export-preview-label').textContent =
        'Live preview · ' + layouts[state.layout][0] + ' / ' + themes[state.theme].name;
      studio
        .querySelectorAll('[data-layout]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === state.layout)));
      studio
        .querySelectorAll('[data-theme-choice]')
        .forEach((b) =>
          b.setAttribute('aria-pressed', String(b.dataset.themeChoice === state.theme)),
        );
      const pageCount = state.layout === 'story' ? storyPages(data, state).length : 1;
      state.page = Math.min(state.page, pageCount - 1);
      pager.hidden = pageCount <= 1;
      pager.children[1].textContent = 'Page ' + (state.page + 1) + ' / ' + pageCount;
      pager.firstElementChild.disabled = state.page === 0;
      pager.lastElementChild.disabled = state.page === pageCount - 1;
      preview.dataset.layout = state.layout;
      render(preview, data, state, imgs, 1.5);
    }
    const layoutBox = studio.querySelector('.export-layouts'),
      themeBox = studio.querySelector('.export-themes');
    Object.entries(layouts).forEach(([key, [title, icon, desc]]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.layout = key;
      b.className = 'export-layout';
      const ico = document.createElement('span');
      ico.className = 'export-layout-icon';
      ico.textContent = icon;
      const copy = document.createElement('span'),
        strong = document.createElement('strong'),
        small = document.createElement('small');
      strong.textContent = title;
      small.textContent = desc;
      copy.append(strong, small);
      b.append(ico, copy);
      b.onclick = () => {
        state.layout = key;
        state.page = 0;
        redraw();
      };
      layoutBox.append(b);
    });
    Object.entries(themes).forEach(([key, t]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'export-theme';
      b.dataset.themeChoice = key;
      const sw = document.createElement('span');
      sw.style.background = t.top;
      sw.style.borderColor = t.line;
      const label = document.createElement('small');
      label.textContent = t.name;
      b.append(sw, label);
      b.onclick = () => {
        state.theme = key;
        redraw();
      };
      themeBox.append(b);
    });
    studio.querySelectorAll('[data-option]').forEach(
      (input) =>
        (input.onchange = () => {
          state[input.dataset.option] = input.checked;
          state.page = 0;
          redraw();
        }),
    );
    name.oninput = () => {
      redraw();
    };
    studio.querySelector('.export-close').onclick = () => showPlaylist(pid);
    download.disabled = true;
    loadFilmImages(films).then((result) => {
      imgs = result;
      ready = true;
      download.disabled = false;
      const failed = films.filter((f, i) => f.posterCandidates.length && !imgs[i]);
      const missing = failed.length,
        noPoster = films.filter((f) => !f.posterCandidates.length).length;
      status.textContent = missing
        ? 'Could not load: ' + failed.map((f) => f.title).join(', ') + '. Check their poster URLs.'
        : noPoster
          ? noPoster + ' film(s) have no poster URL. Initials are shown.'
          : 'All posters loaded.';
      if (missing) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn small';
        retry.textContent = 'Retry images';
        retry.onclick = () => {
          studio.querySelector('.export-close').click();
          window.exportPlaylistImage(pid);
        };
        status.append(' ', retry);
      }
      redraw();
    });
    download.onclick = () => {
      if (!ready) return;
      if (!name.value.trim()) {
        name.focus();
        status.textContent = 'Enter your curator name before saving.';
        return;
      }
      lastName = name.value.trim();
      const out = document.createElement('canvas');
      render(out, data, state, imgs, state.layout === 'story' ? 3 : 2.2);
      out.toBlob((blob) => {
        if (!blob) {
          status.textContent = 'The image could not be saved. Try a shorter playlist.';
          return;
        }
        const url = URL.createObjectURL(blob),
          a = document.createElement('a');
        a.href = url;
        a.download =
          (String(p.name || 'playlist')
            .replace(/[^a-z0-9_-]+/gi, '-')
            .replace(/^-|-$/g, '') || 'playlist') +
          '-' +
          state.layout +
          (state.layout === 'story' ? '-' + (state.page + 1) : '') +
          '.png';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        status.textContent = 'PNG saved. Your studio settings are still open.';
      }, 'image/png');
    };
    redraw();
  };
})();
