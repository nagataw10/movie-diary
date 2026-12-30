/* Tujuan modul
 * Mengelola data dan tampilan dasar profil orang film.
 */
(function () {
  if (!Array.isArray(db.people)) db.people = [];
  var roles = [
    'Actor',
    'Actress',
    'Director',
    'Writer',
    'Producer',
    'Cinematographer',
    'Composer / Music Director',
    'Editor',
    'Other',
  ];
  function h(v) {
    return esc(String(v == null ? '' : v));
  }
  var oldNav = nav;
  nav = function () {
    oldNav();
    var n = document.getElementById('nav');
    if (n && !n.querySelector('[data-people]')) {
      var b = document.createElement('button');
      b.className = 'navbtn' + (page === 'people' ? ' active' : '');
      b.dataset.people = '1';
      b.textContent = 'Film People';
      b.onclick = function () {
        go('people');
      };
      var a = [...n.querySelectorAll('.navbtn')].find((x) => x.textContent.includes('Statistics'));
      a ? a.before(b) : n.append(b);
    }
    var s = document.getElementById('mobileNav');
    if (s && !s.querySelector('option[value=people]')) {
      var o = document.createElement('option');
      o.value = 'people';
      o.textContent = 'Film People';
      s.append(o);
    }
    if (s) s.value = page;
  };
  var oldGo = go;
  go = function (p) {
    oldGo(p);
    if (p === 'people') peoplePage();
  };
  var oldRender = render;
  render = function () {
    if (page === 'people') {
      nav();
      peoplePage();
      return;
    }
    oldRender();
    if (page === 'playlists') setTimeout(orderControls, 0);
  };
  function linked(p) {
    var name = p.name.toLowerCase();
    return db.movies.filter(function (m) {
      return (
        m.status === 'Watched' &&
        [m.cast, m.director, m.musicDirector].some(function (v) {
          return String(v || '')
            .split(',')
            .some(function (n) {
              return n.trim().toLowerCase() === name;
            });
        })
      );
    });
  }
  function peoplePage() {
    nav();
    var q = (document.getElementById('peopleSearch') || {}).value || '';
    var list = db.people.filter(function (p) {
      return (p.name + ' ' + (p.roles || []).join(' ')).toLowerCase().includes(q.toLowerCase());
    });
    document.getElementById('main').innerHTML =
      '<div class=headingrow><div><div class=eyebrow>People behind your favorite films</div><h1 class=title>Film People</h1><p class=subtitle>Keep your favorite actors and filmmakers close.</p></div><button class="btn primary" onclick="editFilmPerson()">＋ Add person</button></div><input id=peopleSearch class=field placeholder="Search film people..." value="' +
      h(q) +
      '" oninput="peopleQuery()" style="max-width:420px;margin-bottom:18px"><div class=people-grid>' +
      (list
        .map(function (p) {
          return (
            '<button class=people-card onclick="showFilmPerson(\x27' +
            p.id +
            '\x27)">' +
            (p.photo
              ? '<img class=people-face src="' +
                h(p.photo) +
                '" onerror="this.outerHTML=\x27<div class=people-face>\x27">'
              : '<span class="people-face people-initial">' +
                h(p.name.slice(0, 1).toUpperCase()) +
                '</span>') +
            '<b>' +
            h(p.name) +
            '</b><small>' +
            h((p.roles || []).slice(0, 2).join(' · ') || 'Film favorite') +
            '</small></button>'
          );
        })
        .join('') || '<p>No favorites added yet.</p>') +
      '</div>';
  }
  window.peopleQuery = peoplePage;
  window.editFilmPerson = function (id) {
    var p = db.people.find(function (x) {
        return x.id === id;
      }),
      r = new Set((p && p.roles) || []);
    modal(
      '<div class=modalhead><div><h2>' +
        (p ? 'Edit film person' : 'Add a film person') +
        '</h2></div><button class="btn small" onclick="closeModal()">✕</button></div><form class=modalbody onsubmit="saveFilmPerson(event,\x27' +
        (id || '') +
        '\x27)"><div class=formgrid><div class=formfield><label>Name *</label><input class=field name=name required value="' +
        h((p && p.name) || '') +
        '"><button type=button class="btn small" onclick="searchFilmPerson(false)">Search on Google ↗</button></div><div class=formfield><label>Date of birth</label><input class=field name=birthday type=date value="' +
        h((p && p.birthday) || '') +
        '"><button type=button class="btn small" onclick="searchFilmPerson(true)">Find birthday ↗</button></div><div class="formfield full"><label>Photo URL (optional)</label><input class=field name=photo type=url value="' +
        h((p && p.photo) || '') +
        '"></div><div class="formfield full"><label>Profile</label><textarea class=field name=bio>' +
        h((p && p.bio) || '') +
        '</textarea></div><div class="formfield full"><label>Film roles</label><div class=person-roles>' +
        roles
          .map(function (x) {
            return (
              '<label class=checkline><input type=checkbox name=roles value="' +
              x +
              '" ' +
              (r.has(x) ? 'checked' : '') +
              '> ' +
              x +
              '</label>'
            );
          })
          .join('') +
        '</div></div></div><div class=modalfoot><button type=button class=btn onclick="closeModal()">Cancel</button><button class="btn primary">Save person</button></div></form>',
    );
  };
  window.searchFilmPerson = function (bday) {
    var n = document.querySelector('[name=name]').value.trim();
    if (n)
      window.open(
        'https://www.google.com/search?q=' +
          encodeURIComponent(n + (bday ? ' date of birth' : ' film actor director')),
        '_blank',
        'noopener',
      );
  };
  window.saveFilmPerson = function (e, id) {
    e.preventDefault();
    var d = new FormData(e.currentTarget),
      p = db.people.find(function (x) {
        return x.id === id;
      });
    if (!p) {
      p = { id: String(Date.now()) };
      db.people.push(p);
    }
    Object.assign(p, {
      name: d.get('name').trim(),
      birthday: d.get('birthday'),
      photo: d.get('photo').trim(),
      bio: d.get('bio').trim(),
      roles: d.getAll('roles'),
    });
    save();
    closeModal();
    render();
    toast('Film person saved');
  };
  window.removeFilmPerson = async function (id) {
    if (await MovieDialogs.confirm('Remove this person from your favorites?')) {
      db.people = db.people.filter(function (p) {
        return p.id !== id;
      });
      save();
      closeModal();
      render();
    }
  };
  window.showFilmPerson = function (id) {
    var p = db.people.find(function (x) {
      return x.id === id;
    });
    if (!p) return;
    var films = linked(p);
    modal(
      '<div class=modalhead><div><div class=eyebrow>Your film person</div><h2>' +
        h(p.name) +
        '</h2></div><button class="btn small" onclick="closeModal()">✕</button></div><div class=modalbody><div style="display:flex;gap:16px;align-items:flex-start">' +
        (p.photo
          ? '<img src="' +
            h(p.photo) +
            '" style="width:120px;height:150px;object-fit:cover;border-radius:16px">'
          : '<div class="people-face people-initial" style="width:120px">' +
            h(p.name.slice(0, 1)) +
            '</div>') +
        '<div><div class=person-roles>' +
        (p.roles || [])
          .map(function (r) {
            return '<span class=person-role>' + h(r) + '</span>';
          })
          .join('') +
        '</div><p class=person-note>' +
        (p.birthday
          ? 'Born ' + h(new Date(p.birthday + 'T12:00:00').toLocaleDateString())
          : 'Birthday not added') +
        '</p><p>' +
        h(p.bio || '') +
        '</p><button class="btn small" onclick="window.open(\x27https://www.google.com/search?q=\x27+encodeURIComponent(\x27' +
        h(p.name) +
        ' date of birth\x27),\x27_blank\x27,\x27noopener\x27)">Search birthday ↗</button></div></div><h3 class=sectionhead>Watched films featuring ' +
        h(p.name) +
        ' (' +
        films.length +
        ')</h3>' +
        (films
          .map(function (m) {
            return (
              '<div class=linked-person-film onclick="closeModal();details(\x27' +
              m.id +
              '\x27)">' +
              (m.posterUrl ? '<img src="' + h(m.posterUrl) + '">' : '') +
              '<span><b>' +
              h(m.title) +
              '</b><br><small>' +
              h(m.year || '') +
              '</small></span></div>'
            );
          })
          .join('') || '<p class=person-note>No matching watched film credits yet.</p>') +
        '<div class=modalfoot><button class=btn onclick="editFilmPerson(\x27' +
        id +
        '\x27)">Edit profile</button><button class="btn danger" onclick="removeFilmPerson(\x27' +
        id +
        '\x27)">Remove</button><button class="btn primary" onclick="closeModal()">Done</button></div></div>',
    );
  };
  var oldShow = showPlaylist;
  showPlaylist = function (id) {
    oldShow(id);
    orderControls();
  };
  function orderControls() {
    var box = document.querySelector('.playlist-detail-film-list');
    if (!box) return;
    var cta = document.querySelector('.playlist-detail-add-cta'),
      match = cta && cta.getAttribute('onclick').match(/\x27([^\x27]+)\x27/),
      pid = match && match[1];
    if (!pid) return;
    [...box.children].forEach(function (row) {
      var b = row.querySelector('.playlist-detail-open'),
        m = b && b.getAttribute('onclick').match(/details\(\x27([^\x27]+)\x27/);
      if (!m) return;
      row.dataset.mid = m[1];
      if (row.querySelector('.playlist-order-tools')) return;
      var tools = document.createElement('span');
      tools.className = 'playlist-order-tools';
      tools.innerHTML =
        '<button aria-label="Move up">↑</button><button aria-label="Move down">↓</button><button class=playlist-drag aria-label="Drag to reorder">⠿</button>';
      row.prepend(tools);
      function persist() {
        var p = db.playlists.find(function (x) {
          return x.id === pid;
        });
        if (p) {
          p.movieIds = [...box.children]
            .map(function (x) {
              return x.dataset.mid;
            })
            .filter(Boolean);
          save();
        }
      }
      tools.children[0].onclick = function () {
        if (row.previousElementSibling) box.insertBefore(row, row.previousElementSibling);
        persist();
      };
      tools.children[1].onclick = function () {
        if (row.nextElementSibling) box.insertBefore(row.nextElementSibling, row);
        persist();
      };
      var drag = tools.children[2];
      drag.onpointerdown = function (e) {
        e.preventDefault();
        row.classList.add('is-dragging');
        drag.setPointerCapture(e.pointerId);
      };
      drag.onpointermove = function (e) {
        if (!row.classList.contains('is-dragging')) return;
        var t = document.elementFromPoint(e.clientX, e.clientY).closest('.playlist-detail-film');
        if (t && t !== row) {
          var r = t.getBoundingClientRect();
          box.insertBefore(row, e.clientY < r.top + r.height / 2 ? t : t.nextSibling);
        }
      };
      drag.onpointerup = function () {
        row.classList.remove('is-dragging');
        persist();
      };
      drag.onpointercancel = function () {
        row.classList.remove('is-dragging');
      };
    });
  }
  var oldOpen = openMovie;
  openMovie = function (id) {
    oldOpen(id);
    var f = document.getElementById('movieForm'),
      d = f && f.querySelector('[name=director]');
    if (!f || !d || f.querySelector('[name=musicDirector]')) return;
    var box = document.createElement('div');
    box.className = 'formfield';
    box.innerHTML =
      '<label>Composer / music director</label><input class=field name=musicDirector maxlength=140 placeholder="Comma separated names">';
    d.closest('.formfield').after(box);
    box.querySelector('input').value =
      (
        db.movies.find(function (m) {
          return m.id === id;
        }) || {}
      ).musicDirector || '';
  };
  var oldSave = saveMovie;
  saveMovie = async function (e) {
    var f = e.currentTarget,
      v =
        (f.querySelector('[name=musicDirector]') &&
          f.querySelector('[name=musicDirector]').value) ||
        '',
      title = f.querySelector('[name=title]').value.trim().toLowerCase();
    await oldSave(e);
    if (f.isConnected) return;
    var m = db.movies.find(function (x) {
      return x.title.toLowerCase() === title;
    });
    if (m) {
      m.musicDirector = v.trim();
      save();
    }
  };
  var oldImport = importData;
  importData = function (e) {
    oldImport(e);
    setTimeout(function () {
      if (!Array.isArray(db.people)) db.people = [];
      save();
    }, 100);
  };
})();
