/* Tujuan modul
 * Menyediakan bantuan tampilan dan interaksi pada detail film.
 */
(function () {
  function safe(s) {
    return typeof esc === 'function' ? esc(String(s || '')) : String(s || '');
  }
  function bgCss(p) {
    if (p.backgroundImage)
      return (
        'background-image:linear-gradient(0deg,#10111488,#10111422),url(&quot;' +
        safe(p.backgroundImage) +
        '&quot;);'
      );
    if (p.backgroundColor) return 'background-color:' + safe(p.backgroundColor) + ';';
    return '';
  }
  var card = playlistCard;
  playlistCard = function (p, i) {
    var out = card(p, i);
    var style = bgCss(p);
    if (!style) return out;
    out = out.replace(
      '<div class="curated-playlist-scene">',
      '<div class="curated-playlist-scene custom-playlist-bg" style="' +
        style +
        'background-size:cover;background-position:center">',
    );
    return out;
  };
  var shelf = playlistShelfCard;
  playlistShelfCard = function (p) {
    var out = shelf(p);
    if (p.backgroundColor)
      out = out.replace(
        '<article class="playlist-shelf-card"',
        '<article class="playlist-shelf-card" style="background-color:' +
          safe(p.backgroundColor) +
          ';background-image:linear-gradient(120deg,transparent,#fff3)"',
      );
    return out;
  };
  var detail = showPlaylist;
  showPlaylist = function (pid) {
    detail(pid);
    var p = db.playlists.find(function (x) {
        return x.id === pid;
      }),
      hero = document.querySelector('.playlist-detail-hero'),
      actions = document.querySelector('.playlist-detail-header-actions');
    if (!p || !actions) return;
    if (p.backgroundImage || p.backgroundColor) {
      hero.classList.add('has-custom-bg');
      hero.style.backgroundImage = p.backgroundImage
        ? 'linear-gradient(90deg,#111d,#1118),url(' + JSON.stringify(p.backgroundImage) + ')'
        : '';
      if (!p.backgroundImage) hero.style.backgroundColor = p.backgroundColor;
    }
    if (!actions.querySelector('.playlist-custom-actions')) {
      var tools = document.createElement('div');
      tools.className = 'playlist-custom-actions';
      tools.innerHTML =
        '<button type="button" class="btn small" onclick="editPlaylistBackground(\x27' +
        pid +
        '\x27)">🎨 Background</button><button type="button" class="btn small" onclick="exportPlaylistImage(\x27' +
        pid +
        '\x27)">⇧ Export image</button>';
      actions.append(tools);
    }
  };
  window.editPlaylistBackground = function (pid) {
    var p = db.playlists.find(function (x) {
      return x.id === pid;
    });
    if (!p) return;
    modal(
      '<div class=modalhead><div><span class=eyebrow>Make it yours</span><h2>Playlist background</h2></div><button class="btn small" onclick="showPlaylist(\x27' +
        pid +
        '\x27)">✕</button></div><form class=modalbody onsubmit="savePlaylistBackground(event,\x27' +
        pid +
        '\x27)"><div class=formfield><label>Background color</label><input class=field type=color name=backgroundColor value="' +
        safe(p.backgroundColor || '#272832') +
        '"></div><div class=formfield style="margin-top:14px"><label>Image URL (optional)</label><input class=field type=url name=backgroundImage value="' +
        safe(p.backgroundImage || '') +
        '" placeholder="Paste an image URL"><button type=button class="btn small" onclick="searchPlaylistBackground(\x27' +
        pid +
        '\x27)">Find an image on Google ↗</button><small class=cardmeta>Search Google Images, open an image, and paste its image address here. Direct image links work best.</small></div><div class=playlist-background-preview id=playlistBgPreview style="background-color:' +
        safe(p.backgroundColor || '#272832') +
        ';' +
        (p.backgroundImage
          ? 'background-image:url(&quot;' + safe(p.backgroundImage) + '&quot;)'
          : '') +
        '"></div><div class=modalfoot><button type=button class=btn onclick="clearPlaylistBackground(\x27' +
        pid +
        '\x27)">Reset</button><button type=button class=btn onclick="showPlaylist(\x27' +
        pid +
        '\x27)">Cancel</button><button class="btn primary">Save background</button></div></form>',
    );
    var f = document.querySelector('.modalbody form');
    if (f) {
      f.elements.backgroundColor.oninput = function () {
        var v = document.getElementById('playlistBgPreview');
        v.style.backgroundColor = this.value;
      };
      f.elements.backgroundImage.oninput = function () {
        document.getElementById('playlistBgPreview').style.backgroundImage = this.value
          ? 'url(' + JSON.stringify(this.value) + ')'
          : '';
      };
    }
  };
  window.searchPlaylistBackground = function (pid) {
    var p = db.playlists.find(function (x) {
      return x.id === pid;
    });
    var q = document.querySelector('[name=backgroundImage]');
    window.open(
      'https://www.google.com/search?tbm=isch&q=' +
        encodeURIComponent(
          ((p && p.name) || 'cinema') +
            (q && q.value ? ' ' + q.value : '') +
            ' background wallpaper',
        ),
      '_blank',
      'noopener',
    );
  };
  window.savePlaylistBackground = function (e, pid) {
    e.preventDefault();
    var p = db.playlists.find(function (x) {
        return x.id === pid;
      }),
      d = new FormData(e.currentTarget);
    if (!p) return;
    p.backgroundColor = d.get('backgroundColor') || '';
    p.backgroundImage = String(d.get('backgroundImage') || '').trim();
    save();
    showPlaylist(pid);
    toast('Playlist background updated');
  };
  window.clearPlaylistBackground = function (pid) {
    var p = db.playlists.find(function (x) {
      return x.id === pid;
    });
    if (p) {
      p.backgroundColor = '';
      p.backgroundImage = '';
      save();
      showPlaylist(pid);
      toast('Playlist background reset');
    }
  };
  window.exportPlaylistImage = function (pid) {
    var p = db.playlists.find(function (x) {
      return x.id === pid;
    });
    if (!p) return;
    modal(
      '<div class=modalhead><div><span class=eyebrow>Share your collection</span><h2>Export playlist image</h2></div><button class="btn small" onclick="showPlaylist(\x27' +
        pid +
        '\x27)">✕</button></div><form class=modalbody onsubmit="exportPlaylistImageNow(event,\x27' +
        pid +
        '\x27)"><div class=formfield><label>Your name (shown on image) *</label><input class=field name=creator required maxlength=50 placeholder="e.g. Alex"></div><p class=playlist-export-preview>The image will include your name, playlist title, and its films.</p><div class=modalfoot><button type=button class=btn onclick="showPlaylist(\x27' +
        pid +
        '\x27)">Cancel</button><button class="btn primary">Download PNG</button></div></form>',
    );
  };
  window.exportPlaylistImageNow = function (e, pid) {
    e.preventDefault();
    var p = db.playlists.find(function (x) {
        return x.id === pid;
      }),
      creator = String(new FormData(e.currentTarget).get('creator') || '').trim();
    if (!p || !creator) return;
    closeModal();
    var films = playlistMetrics(p).movies,
      canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1500;
    function draw(useImage) {
      var c = canvas.getContext('2d');
      c.clearRect(0, 0, 1200, 1500);
      c.fillStyle = p.backgroundColor || '#272832';
      c.fillRect(0, 0, 1200, 1500);
      function finish() {
        var g = c.createLinearGradient(0, 0, 0, 1500);
        g.addColorStop(0, '#10111633');
        g.addColorStop(1, '#101116ee');
        c.fillStyle = g;
        c.fillRect(0, 0, 1200, 1500);
        c.fillStyle = '#ffffffcc';
        c.font = '700 22px Arial';
        c.fillText('MY MOVIE DIARY', 76, 92);
        c.fillStyle = '#fff';
        c.font = 'bold 64px Arial';
        var title = p.name || 'Playlist';
        c.fillText(title.length > 23 ? title.slice(0, 22) + '…' : title, 76, 190);
        c.fillStyle = '#ffffffcc';
        c.font = '28px Arial';
        c.fillText('Curated by ' + creator, 76, 244);
        c.fillText(
          films.length + ' films  ·  ' + playlistRuntime(playlistMetrics(p).runtime),
          76,
          292,
        );
        c.strokeStyle = '#ffffff66';
        c.beginPath();
        c.moveTo(76, 330);
        c.lineTo(1124, 330);
        c.stroke();
        var max = films.slice(0, 12),
          y = 382;
        c.font = 'bold 29px Arial';
        max.forEach(function (m, i) {
          c.fillStyle = '#ffffff12';
          c.beginPath();
          c.roundRect(76, y - 38, 1048, 72, 16);
          c.fill();
          c.fillStyle = '#ffc85d';
          c.font = 'bold 20px Arial';
          c.fillText(String(i + 1).padStart(2, '0'), 98, y + 3);
          c.fillStyle = '#fff';
          c.font = 'bold 27px Arial';
          var label = m.title + (m.year ? ' (' + m.year + ')' : '');
          c.fillText(label.length > 46 ? label.slice(0, 44) + '…' : label, 154, y + 3);
          c.fillStyle = '#ffffff99';
          c.font = '22px Arial';
          var rate = db.logs
            .filter(function (l) {
              return l.movieId === m.id && Number(l.rating) > 0;
            })
            .sort(function (a, b) {
              return b.date.localeCompare(a.date);
            })[0];
          if (rate) c.fillText('★ ' + Number(rate.rating).toFixed(1), 990, y + 3);
          y += 88;
        });
        if (films.length > 12) {
          c.fillStyle = '#fff';
          c.font = '22px Arial';
          c.fillText('and ' + (films.length - 12) + ' more films', 78, y + 12);
        }
        c.fillStyle = '#ffffff88';
        c.font = '20px Arial';
        c.fillText('Made with Movie Diary', 76, 1435);
        try {
          canvas.toBlob(function (blob) {
            if (!blob) {
              if (useImage) draw(false);
              else toast('Could not export image');
              return;
            }
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download =
              (p.name + ' - ' + creator)
                .replace(/[^a-z0-9 -]/gi, '')
                .trim()
                .replace(/\s+/g, '-') + '.png';
            a.click();
            setTimeout(function () {
              URL.revokeObjectURL(a.href);
            }, 1000);
            toast('Playlist image downloaded');
          }, 'image/png');
        } catch (err) {
          if (useImage) draw(false);
          else toast('Image export failed');
        }
      }
      if (useImage && p.backgroundImage) {
        var img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = function () {
          var scale = Math.max(1200 / img.width, 1500 / img.height),
            w = img.width * scale,
            h = img.height * scale;
          c.drawImage(img, (1200 - w) / 2, (1500 - h) / 2, w, h);
          finish();
        };
        img.onerror = function () {
          finish();
        };
        img.src = p.backgroundImage;
      } else finish();
    }
    draw(true);
  };
})();
