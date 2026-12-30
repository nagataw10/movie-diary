/* Tujuan modul
 * Menambahkan hubungan antara pemeran, profil, kutipan, dan karakter.
 */
(function () {
  if (!Array.isArray(db.people)) db.people = [];
  if (!Array.isArray(db.characters)) db.characters = [];
  function person(name) {
    var n = String(name || '')
      .trim()
      .toLowerCase();
    return db.people.find(function (x) {
      return (
        String(x.name || '')
          .trim()
          .toLowerCase() === n
      );
    });
  }
  function latestFace(name) {
    var p = person(name);
    if (p && p.photo) return p.photo;
    var found = [];
    db.movies.forEach(function (m) {
      (m.castCredits || []).forEach(function (c) {
        if (
          c &&
          String(c.name || '')
            .trim()
            .toLowerCase() ===
            String(name || '')
              .trim()
              .toLowerCase() &&
          c.photo
        )
          found.push({
            url: c.photo,
            time:
              Number(c.photoUpdatedAt) || Number(m.updatedAt) || Date.parse(m.created || '') || 0,
          });
      });
    });
    found.sort(function (a, b) {
      return b.time - a.time;
    });
    return found[0] ? found[0].url : '';
  }
  function charactersFor(m) {
    return db.characters.filter(function (c) {
      return (
        c.movieId === m.id ||
        (!c.movieId &&
          String(c.movieTitle || '')
            .trim()
            .toLowerCase() ===
            String(m.title || '')
              .trim()
              .toLowerCase())
      );
    });
  }
  var baseOpen = window.openMovie;
  window.openMovie = function (mid) {
    baseOpen(mid);
    var f = document.getElementById('movieForm');
    if (!f) return;
    var m = db.movies.find(function (x) {
        return x.id === mid;
      }),
      rows = [].slice.call(f.querySelectorAll('.cast-editor-row,.film-studio-cast-row'));
    rows.forEach(function (row) {
      var actor = row.querySelector('[data-actor]');
      if (!actor) return;
      var inp = row.querySelector('[data-face-url]');
      if (!inp) {
        inp = document.createElement('input');
        inp.type = 'url';
        inp.className = 'field';
        inp.placeholder = 'Cast photo URL for this film (optional)';
        inp.setAttribute('aria-label', 'Cast photo URL for this film');
        inp.dataset.faceUrl = '1';
        inp.style.cssText = 'grid-column:2/-1;min-width:0;width:100%';
        row.appendChild(inp);
      }
      var ch = row.querySelector('[data-character]'),
        saved = ((m && m.castCredits) || []).find(function (c) {
          return (
            String(c.name || '').toLowerCase() === actor.value.trim().toLowerCase() &&
            String(c.character || '').toLowerCase() ===
              String((ch && ch.value) || '')
                .trim()
                .toLowerCase()
          );
        });
      if (saved && saved.photo) inp.value = saved.photo;
      var avatar = row.querySelector('.cast-row-avatar');
      inp.oninput = function () {
        if (!avatar) return;
        var url = inp.value.trim();
        if (!url) {
          avatar.textContent = (actor.value || '?').slice(0, 1).toUpperCase();
          return;
        }
        var im = new Image();
        im.onload = function () {
          avatar.replaceChildren(im);
        };
        im.onerror = function () {
          avatar.textContent = (actor.value || '?').slice(0, 1).toUpperCase();
        };
        im.src = url;
      };
    });
    var get = f._getCastCredits;
    if (typeof get === 'function')
      f._getCastCredits = function () {
        return get().map(function (c, i) {
          var inp = rows[i] && rows[i].querySelector('[data-face-url]');
          return Object.assign({}, c, {
            photo: inp ? inp.value.trim() : '',
            photoUpdatedAt: inp && inp.value.trim() ? Date.now() : 0,
          });
        });
      };
    var journal =
      f.querySelector('[data-panel="journal"]') ||
      f.querySelector('.film-studio-panel:last-of-type');
    if (journal && !journal.querySelector('[data-film-quote-fields]')) {
      var q = document.createElement('section');
      q.className = 'film-quote-editor';
      q.dataset.filmQuoteFields = '1';
      q.innerHTML =
        '<h3>Favorite quote <span class="optional-label">(optional)</span></h3><p class="formhint">Save a line you love and the character who said it.</p><div class="formfield"><label>Quote</label><textarea class="field" name="favoriteQuote" maxlength="500" placeholder="A favorite line from this film"></textarea></div><div class="formfield"><label>Said by</label><input class="field" name="quoteSpeaker" maxlength="100" placeholder="Character or speaker"></div>';
      journal.appendChild(q);
      f.elements.namedItem('favoriteQuote').value = (m && m.favoriteQuote) || '';
      f.elements.namedItem('quoteSpeaker').value = (m && m.quoteSpeaker) || '';
    }
  };
  var baseSave = window.saveMovie;
  window.saveMovie = async function (e) {
    var f = e.currentTarget,
      q =
        (f.elements.namedItem('favoriteQuote') &&
          f.elements.namedItem('favoriteQuote').value.trim()) ||
        '',
      speaker =
        (f.elements.namedItem('quoteSpeaker') &&
          f.elements.namedItem('quoteSpeaker').value.trim()) ||
        '',
      credits = f._getCastCredits ? f._getCastCredits() : [],
      mid = f.dataset.movieId,
      title = f.elements.title.value.trim().toLowerCase(),
      year = String(f.elements.year.value || '');
    await baseSave(e);
    var m = db.movies.find(function (x) {
      return mid ? x.id === mid : x.title.toLowerCase() === title && String(x.year || '') === year;
    });
    if (m) {
      m.favoriteQuote = q;
      m.quoteSpeaker = speaker;
      if (credits.length) m.castCredits = credits;
      m.updatedAt = Date.now();
      save();
    }
  };
  function editCharacter(mid, cid) {
    var old = db.characters.find(function (x) {
        return x.id === cid;
      }),
      m = db.movies.find(function (x) {
        return x.id === mid;
      });
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Character scrapbook</span><h2>' +
        (old ? 'Edit character' : 'Add a character') +
        '</h2></div><button type="button" class="btn small" id="characterClose">✕</button></div><form class="modalbody" id="characterForm"><div class="formgrid"><div class="formfield"><label>Character name *</label><input class="field" name="name" required maxlength="100"></div><div class="formfield"><label>Film from your archive</label><select class="field" name="movieId"><option value="">Enter title manually</option></select></div><div class="formfield full"><label>Film title *</label><input class="field" name="movieTitle" required maxlength="140"></div><div class="formfield"><label>Original performer</label><input class="field" name="performer" list="characterActors" maxlength="100"><datalist id="characterActors"></datalist></div><div class="formfield"><label>Character photo URL</label><input class="field" name="photo" type="url" placeholder="Optional image URL"></div><div class="formfield full"><div class="character-photo-preview">Photo preview</div></div><div class="formfield full"><label>Character story recap</label><textarea class="field" name="recap" maxlength="4000"></textarea></div></div><div class="modalfoot"><button type="button" class="btn" id="characterCancel">Cancel</button><button class="btn primary">Save character</button></div></form>',
    );
    var f = document.getElementById('characterForm'),
      sel = f.elements.movieId,
      preview = f.querySelector('.character-photo-preview');
    db.movies.forEach(function (x) {
      var o = new Option(x.title + (x.year ? ' (' + x.year + ')' : ''), x.id);
      sel.add(o);
    });
    var actorNames = [];
    if (m) {
      (m.castCredits || []).forEach(function (c) {
        actorNames.push(c.name);
      });
      (m.cast || []).forEach(function (n) {
        actorNames.push(n);
      });
    }
    Array.from(new Set(actorNames.filter(Boolean))).forEach(function (n) {
      var o = document.createElement('option');
      o.value = n;
      f.querySelector('datalist').append(o);
    });
    f.elements.name.value = (old && old.name) || '';
    f.elements.movieId.value = (old && old.movieId) || mid || '';
    f.elements.movieTitle.value = (old && old.movieTitle) || (m && m.title) || '';
    f.elements.performer.value = (old && old.performer) || '';
    f.elements.photo.value = (old && old.photo) || '';
    f.elements.recap.value = (old && old.recap) || '';
    if (old && old.photo) {
      var image = document.createElement('img');
      image.src = old.photo;
      image.alt = 'Character photo preview';
      preview.replaceChildren(image);
    }
    sel.onchange = function () {
      var found = db.movies.find(function (x) {
        return x.id === sel.value;
      });
      if (found) f.elements.movieTitle.value = found.title;
    };
    f.elements.photo.oninput = function () {
      if (!this.value) {
        preview.textContent = 'Photo preview';
        return;
      }
      var image = document.createElement('img');
      image.src = this.value;
      image.alt = 'Character photo preview';
      preview.replaceChildren(image);
    };
    document.getElementById('characterClose').onclick = document.getElementById(
      'characterCancel',
    ).onclick = function () {
      if (mid) details(mid);
      else closeModal();
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      var c = db.characters.find(function (x) {
        return x.id === cid;
      });
      if (!c) {
        c = { id: id() };
        db.characters.push(c);
      }
      Object.assign(c, {
        name: f.elements.name.value.trim(),
        movieId: f.elements.movieId.value,
        movieTitle: f.elements.movieTitle.value.trim(),
        performer: f.elements.performer.value.trim(),
        photo: f.elements.photo.value.trim(),
        recap: f.elements.recap.value.trim(),
        updatedAt: Date.now(),
      });
      save();
      if (mid) details(mid);
      else closeModal();
      toast('Character saved');
    };
  }
  window.addCharacterToFilm = function (mid) {
    editCharacter(mid, null);
  };
  window.showMovieCharacter = function (cid, returnMid) {
    var c = db.characters.find(function (x) {
      return x.id === cid;
    });
    if (!c) return;
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Character scrapbook · ' +
        esc(c.movieTitle || 'Film') +
        '</span><h2>' +
        esc(c.name) +
        '</h2></div><button type="button" class="btn small" id="characterClose">✕</button></div><div class="modalbody"><div class="character-profile" id="characterProfile"></div><h3 class="sectionhead">Character story</h3><p class="review">' +
        esc(c.recap || 'No story recap added yet.') +
        '</p><div class="modalfoot"><button type="button" class="btn" id="characterEdit">Edit</button><button type="button" class="btn danger" id="characterDelete">Remove</button><button type="button" class="btn primary" id="characterDone">Done</button></div></div>',
    );
    var profile = document.getElementById('characterProfile');
    if (c.photo) {
      var image = document.createElement('img');
      image.src = c.photo;
      image.alt = c.name;
      profile.append(image);
    } else {
      var initials = document.createElement('div');
      initials.className = 'people-face people-initial';
      initials.textContent = String(c.name || '?')
        .slice(0, 1)
        .toUpperCase();
      profile.append(initials);
    }
    var text = document.createElement('div');
    text.innerHTML =
      '<p><b>Portrayed by</b><br>' +
      esc(c.performer || 'Not added') +
      '</p><p><b>Film</b><br>' +
      esc(c.movieTitle || '') +
      '</p>';
    profile.append(text);
    function back() {
      if (returnMid || c.movieId) details(returnMid || c.movieId);
      else closeModal();
    }
    document.getElementById('characterClose').onclick = document.getElementById(
      'characterDone',
    ).onclick = back;
    document.getElementById('characterEdit').onclick = function () {
      editCharacter(c.movieId || returnMid, c.id);
    };
    document.getElementById('characterDelete').onclick = async function () {
      if (await MovieDialogs.confirm('Remove this character card?')) {
        db.characters = db.characters.filter(function (x) {
          return x.id !== c.id;
        });
        save();
        back();
      }
    };
  };
  var baseDetails = window.details;
  window.details = function (mid, playlist) {
    baseDetails(mid, playlist);
    var m = db.movies.find(function (x) {
        return x.id === mid;
      }),
      box = document.querySelector('#overlay .modal');
    if (!m || !box) return;
    var cast = box.querySelector('.cast-list,.movie-detail-cast');
    if (cast && Array.isArray(m.castCredits) && m.castCredits.length) {
      cast.replaceChildren();
      m.castCredits.forEach(function (c) {
        var item = document.createElement('span');
        item.className = 'cast-bullet';
        var url = c.photo || latestFace(c.name),
          face;
        if (url) {
          face = document.createElement('img');
          face.className = 'cast-face-chip';
          face.src = url;
          face.alt = c.name || '';
          face.onerror = function () {
            var fallback = document.createElement('span');
            fallback.className = 'cast-face-chip cast-face-placeholder';
            fallback.textContent = String(c.name || '?')
              .slice(0, 1)
              .toUpperCase();
            face.replaceWith(fallback);
          };
        } else {
          face = document.createElement('span');
          face.className = 'cast-face-chip cast-face-placeholder';
          face.textContent = String(c.name || '?')
            .slice(0, 1)
            .toUpperCase();
        }
        item.append(face);
        var copy = document.createElement('span');
        copy.className = 'cast-person-copy';
        copy.append(document.createTextNode(c.name || ''));
        if (c.character) {
          copy.append(document.createElement('br'));
          var ch = db.characters.find(function (x) {
            return (
              String(x.name || '')
                .trim()
                .toLowerCase() === String(c.character).trim().toLowerCase() &&
              (x.movieId === m.id ||
                (!x.movieId &&
                  String(x.movieTitle || '').toLowerCase() === String(m.title || '').toLowerCase()))
            );
          });
          if (ch) {
            var link = document.createElement('button');
            link.type = 'button';
            link.className = 'character-credit-link';
            link.textContent = 'as ' + c.character;
            link.onclick = function () {
              showMovieCharacter(ch.id, m.id);
            };
            copy.append(link);
          } else {
            var label = document.createElement('small');
            label.textContent = 'as ' + c.character;
            copy.append(label);
          }
        }
        item.append(copy);
        cast.append(item);
      });
    }
    var area = box.querySelector('.movie-detail-main') || box.querySelector('.modalbody');
    if (!area) return;
    if (m.favoriteQuote && !area.querySelector('.favorite-film-quote')) {
      var q = document.createElement('section');
      q.className = 'movie-detail-subsection favorite-film-quote';
      var head = document.createElement('h3');
      head.textContent = 'Favorite quote';
      var quote = document.createElement('blockquote');
      quote.textContent = '“' + m.favoriteQuote + '”';
      q.append(head, quote);
      if (m.quoteSpeaker) {
        var credit = document.createElement('p');
        credit.textContent = '— ' + m.quoteSpeaker;
        q.append(credit);
      }
      area.append(q);
    }
    var chars = charactersFor(m),
      section = document.createElement('section');
    section.className = 'movie-detail-subsection movie-character-section';
    var title = document.createElement('h3');
    title.textContent = 'Favorite characters';
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn small';
    add.textContent = '＋ Add character';
    add.onclick = function () {
      editCharacter(m.id, null);
    };
    var heading = document.createElement('div');
    heading.className = 'sectionhead';
    heading.append(title, add);
    section.append(heading);
    var grid = document.createElement('div');
    grid.className = 'character-card-grid';
    chars.forEach(function (c) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'character-mini-card';
      if (c.photo) {
        var im = document.createElement('img');
        im.src = c.photo;
        im.alt = '';
        card.append(im);
      } else {
        var ph = document.createElement('span');
        ph.className = 'people-initial';
        ph.textContent = String(c.name || '?')
          .slice(0, 1)
          .toUpperCase();
        card.append(ph);
      }
      var copy = document.createElement('span'),
        b = document.createElement('b'),
        sm = document.createElement('small');
      b.textContent = c.name;
      sm.textContent = c.performer || 'Cast not added';
      copy.append(b, sm);
      card.append(copy);
      card.onclick = function () {
        showMovieCharacter(c.id, m.id);
      };
      grid.append(card);
    });
    section.append(grid);
    area.append(section);
  };
  var oldEdit = window.editFilmPerson;
  window.editFilmPerson = function (pid) {
    oldEdit(pid);
    var p = db.people.find(function (x) {
        return x.id === pid;
      }),
      form = document.querySelector('#overlay form.modalbody');
    if (!form || form.elements.galleryUrls) return;
    var f = document.createElement('div');
    f.className = 'formfield full';
    f.innerHTML =
      '<label>Additional photo URLs <span class="optional-label">(optional, one per line)</span></label><textarea class="field" name="galleryUrls" maxlength="3000"></textarea><span class="formhint">The main photo stays the profile picture. Extra photos appear in the gallery.</span>';
    var bio = form.querySelector('[name=bio]');
    if (bio) bio.closest('.formfield').after(f);
    else form.querySelector('.formgrid').append(f);
    f.querySelector('textarea').value = ((p && p.gallery) || []).join(String.fromCharCode(10));
  };
  var oldPersonSave = window.saveFilmPerson;
  window.saveFilmPerson = function (e, pid) {
    var form = e.currentTarget,
      urls = String((form.elements.galleryUrls && form.elements.galleryUrls.value) || '')
        .split(String.fromCharCode(10))
        .map(function (x) {
          return x.trim();
        })
        .filter(function (x) {
          return /^https?:\/\//i.test(x);
        })
        .slice(0, 20),
      name = form.elements.name.value.trim();
    oldPersonSave(e, pid);
    var p = db.people.find(function (x) {
      return pid
        ? x.id === pid
        : String(x.name || '')
            .trim()
            .toLowerCase() === name.toLowerCase();
    });
    if (p) {
      p.gallery = urls;
      save();
    }
  };
  var oldPersonShow = window.showFilmPerson;
  window.showFilmPerson = function (pid) {
    oldPersonShow(pid);
    var p = db.people.find(function (x) {
        return x.id === pid;
      }),
      body = document.querySelector('#overlay .modalbody');
    if (!p || !body || (p.gallery || []).length === 0 || body.querySelector('.film-person-gallery'))
      return;
    var sec = document.createElement('section');
    sec.className = 'film-person-gallery';
    var h = document.createElement('h3');
    h.className = 'sectionhead';
    h.textContent = 'Photo gallery';
    var grid = document.createElement('div');
    grid.className = 'person-gallery-grid';
    p.gallery.forEach(function (url) {
      var im = document.createElement('img');
      im.src = url;
      im.alt = p.name + ' photo';
      im.loading = 'lazy';
      grid.append(im);
    });
    sec.append(h, grid);
    var anchor = [].slice.call(body.querySelectorAll('h3')).find(function (x) {
      return x.textContent.includes('Watched films');
    });
    if (anchor) anchor.before(sec);
    else body.append(sec);
  };
})();
