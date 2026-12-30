/* Tujuan modul
 * Menyusun halaman dan modal profil Film People.
 */
(function () {
  function escHtml(v) {
    return esc(String(v == null ? '' : v));
  }
  function getFilms(person) {
    var n = String(person.name || '')
      .trim()
      .toLowerCase();
    return db.movies.filter(function (m) {
      if (m.status !== 'Watched') return false;
      var names = [];
      (m.castCredits || []).forEach(function (c) {
        if (c && c.name) names.push(c.name);
      });
      (Array.isArray(m.cast) ? m.cast : String(m.cast || '').split(',')).forEach(function (x) {
        names.push(x);
      });
      [m.director, m.musicDirector].forEach(function (x) {
        String(x || '')
          .split(',')
          .forEach(function (y) {
            names.push(y);
          });
      });
      return names.some(function (x) {
        return (
          String(x || '')
            .trim()
            .toLowerCase() === n
        );
      });
    });
  }
  function faceFor(person) {
    var direct = person.photo || person.photoUrl;
    if (direct) return direct;
    var key = String(person.name || '')
        .trim()
        .toLowerCase(),
      found = [];
    db.movies.forEach(function (m) {
      (Array.isArray(m.castCredits) ? m.castCredits : []).forEach(function (c) {
        if (
          c &&
          String(c.name || '')
            .trim()
            .toLowerCase() === key &&
          (c.photo || c.photoUrl)
        ) {
          found.push({
            url: c.photo || c.photoUrl,
            time:
              Number(c.photoUpdatedAt) || Number(m.updatedAt) || Date.parse(m.created || '') || 0,
          });
        }
      });
    });
    found.sort(function (a, b) {
      return b.time - a.time;
    });
    return found.length ? found[0].url : '';
  }
  function getCharacter(movie, person) {
    var n = String(person.name || '')
        .trim()
        .toLowerCase(),
      c = (movie.castCredits || []).find(function (x) {
        return (
          String(x.name || '')
            .trim()
            .toLowerCase() === n && x.character
        );
      });
    return (c && c.character) || '';
  }
  function movieRating(movie) {
    var base = Number(movie.rating);
    if (base > 0 && base <= 5) return base;
    var logs = db.logs
      .filter(function (l) {
        return l.movieId === movie.id && Number(l.rating) > 0;
      })
      .sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
    return logs.length ? Number(logs[0].rating) : 0;
  }
  function statsFor(person) {
    var films = getFilms(person),
      values = films.map(movieRating).filter(function (x) {
        return x > 0;
      });
    return {
      films: films,
      rating: values.length
        ? (
            values.reduce(function (a, b) {
              return a + b;
            }, 0) / values.length
          ).toFixed(1)
        : '',
    };
  }
  function favorite(person) {
    return !!(person.favorite || person.isFavorite);
  }
  function toggleFavorite(id) {
    var person = db.people.find(function (p) {
      return String(p.id) === String(id);
    });
    if (!person) return;
    person.favorite = !favorite(person);
    person.isFavorite = person.favorite;
    save();
    renderPeople();
  }
  function renderPeople() {
    if (!Array.isArray(db.people)) db.people = [];
    var view = document.getElementById('view');
    if (!view) return;
    var filter = window.filmPeopleFilter || 'ALL',
      sort = window.filmPeopleSort || 'featured',
      linkedIds = new Set();
    db.people.forEach(function (p) {
      p.__filmPeopleStats = statsFor(p);
      p.__filmPeopleStats.films.forEach(function (m) {
        linkedIds.add(m.id);
      });
    });
    var hero =
      '<section class="fp-hero"><div class="fp-hero-inner"><div><span class="fp-kicker">✦ &nbsp; People behind your favorite films</span><h1 class="fp-title">Film People</h1><p class="fp-tagline">Keep your favorite actors, directors, and filmmakers close.</p></div><div class="fp-summary"><span class="fp-stat"><b>' +
      db.people.length +
      '</b> saved people</span><span class="fp-stat teal"><b>' +
      linkedIds.size +
      '</b> linked films</span><button class="btn primary fp-add" type="button" data-add-person>＋ Add person</button></div></div></section>';
    var toolbar =
      '<div class="fp-toolbar"><div class="fp-searchwrap"><span class="fp-searchicon">⌕</span><input id="peopleSearch" class="field fp-search" type="search" placeholder="Search actors, directors, or films…" value="' +
      escHtml(window.filmPeopleQuery || '') +
      '" aria-label="Search film people" autocomplete="off"></div><div class="fp-controls"><div class="fp-filters" role="group" aria-label="Filter film people">' +
      [
        ['ALL', 'All'],
        ['Actor', 'Actors'],
        ['Director', 'Directors'],
        ['Producer', 'Producers'],
        ['Favorites', '💖 Favorites'],
      ]
        .map(function (x) {
          return (
            '<button type="button" class="fp-filter ' +
            (filter === x[0] ? 'active' : '') +
            '" data-filter="' +
            x[0] +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div><select id="peopleSort" class="field fp-sort" aria-label="Sort film people"><option value="featured" ' +
      (sort === 'featured' ? 'selected' : '') +
      '>Sort: Featured</option><option value="mostFilms" ' +
      (sort === 'mostFilms' ? 'selected' : '') +
      '>Most films</option><option value="highestRated" ' +
      (sort === 'highestRated' ? 'selected' : '') +
      '>Highest rated</option><option value="nameAZ" ' +
      (sort === 'nameAZ' ? 'selected' : '') +
      '>Name A–Z</option></select></div></div>';
    view.innerHTML =
      '<div class="fp-page">' +
      hero +
      toolbar +
      '<section class="fp-grid" aria-label="Film people gallery"></section></div>';
    var grid = view.querySelector('.fp-grid');
    var addPerson = view.querySelector('.fp-add');
    if (addPerson)
      addPerson.onclick = function () {
        window.editFilmPerson();
      };
    function renderGrid() {
      var query = window.filmPeopleQuery || '',
        currentFilter = window.filmPeopleFilter || 'ALL',
        currentSort = window.filmPeopleSort || 'featured',
        people = db.people.slice();
      people.forEach(function (p) {
        p.__filmPeopleStats = statsFor(p);
      });
      if (currentFilter === 'Favorites') people = people.filter(favorite);
      else if (currentFilter === 'Actor')
        people = people.filter(function (p) {
          return (p.roles || []).some(function (r) {
            return /actor|actress/i.test(r);
          });
        });
      else if (currentFilter !== 'ALL')
        people = people.filter(function (p) {
          return (p.roles || []).some(function (r) {
            return String(r).toLowerCase().includes(currentFilter.toLowerCase());
          });
        });
      if (query)
        people = people.filter(function (p) {
          var st = p.__filmPeopleStats;
          return [
            p.name,
            (p.roles || []).join(' '),
            st.films
              .map(function (m) {
                return m.title;
              })
              .join(' '),
          ]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase());
        });
      if (currentSort === 'mostFilms')
        people.sort(function (a, b) {
          return b.__filmPeopleStats.films.length - a.__filmPeopleStats.films.length;
        });
      else if (currentSort === 'highestRated')
        people.sort(function (a, b) {
          return Number(b.__filmPeopleStats.rating || 0) - Number(a.__filmPeopleStats.rating || 0);
        });
      else if (currentSort === 'nameAZ')
        people.sort(function (a, b) {
          return String(a.name).localeCompare(String(b.name));
        });
      var cards = people
        .map(function (person) {
          var st = person.__filmPeopleStats,
            known = st.films[0],
            photo = faceFor(person),
            roles = (person.roles || []).slice(0, 2).join(' · ') || 'Film favorite',
            initials = String(person.name || '?')
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map(function (x) {
                return x.charAt(0).toUpperCase();
              })
              .join('');
          return (
            '<article class="fp-card" role="button" tabindex="0" data-person-card="' +
            escHtml(person.id) +
            '"><div class="fp-portrait">' +
            (photo
              ? '<img src="' +
                escHtml(photo) +
                '" alt="' +
                escHtml(person.name) +
                ' portrait" loading="lazy"><span class="fp-monogram" hidden>' +
                escHtml(initials) +
                '</span>'
              : '<span class="fp-monogram">' + escHtml(initials) + '</span>') +
            '<button class="fp-heart" type="button" data-person-favorite="' +
            escHtml(person.id) +
            '" aria-label="' +
            (favorite(person) ? 'Remove from favorites' : 'Add to favorites') +
            '">' +
            (favorite(person) ? '💖' : '🤍') +
            '</button><div class="fp-portrait-bottom"><small>' +
            escHtml(roles) +
            '</small><strong>' +
            escHtml(person.name || 'Unnamed person') +
            '</strong></div></div><div class="fp-card-footer"><div class="fp-card-metrics"><span class="fp-film-count">🎞 ' +
            st.films.length +
            ' ' +
            (st.films.length === 1 ? 'film' : 'films') +
            '</span><span class="fp-avg">' +
            (st.rating ? '★ ' + st.rating + ' avg' : 'No rating') +
            '</span></div><p class="fp-known">' +
            (known
              ? 'Known for <b>' + escHtml(known.title) + '</b>'
              : 'Add a film credit to connect your archive') +
            '</p></div></article>'
          );
        })
        .join('');
      var empty = people.length
        ? ''
        : '<div class="fp-empty"><h3>' +
          (db.people.length && query
            ? 'No matches found'
            : 'Your film people collection is waiting') +
          '</h3><p>' +
          (db.people.length && query
            ? 'Try another name, role, or film title.'
            : 'Add favorite performers and filmmakers to start your collection.') +
          '</p></div>';
      var ghost =
        '<button type="button" class="fp-card fp-ghost" data-add-person><span class="fp-plus">＋</span><b>Add a film person</b><small>Save your favorite actor, director, composer, or other film creative.</small></button>';
      grid.innerHTML = empty + cards + ghost;
      grid.querySelectorAll('.fp-card img').forEach(function (img) {
        img.onerror = function () {
          var fallback = img.nextElementSibling;
          if (fallback) fallback.hidden = false;
          img.remove();
        };
      });
      view.querySelectorAll('[data-filter]').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.filter === currentFilter);
      });
    }
    var search = view.querySelector('#peopleSearch');
    search.oninput = function () {
      window.filmPeopleQuery = this.value;
      renderGrid();
    };
    view.querySelector('#peopleSort').onchange = function () {
      window.filmPeopleSort = this.value;
      renderGrid();
    };
    view.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.onclick = function () {
        window.filmPeopleFilter = btn.dataset.filter;
        renderGrid();
      };
    });
    grid.onclick = function (e) {
      var favoriteButton = e.target.closest('[data-person-favorite]');
      if (favoriteButton) {
        e.stopPropagation();
        toggleFavorite(favoriteButton.dataset.personFavorite);
        return;
      }
      var addButton = e.target.closest('[data-add-person]');
      if (addButton) {
        window.editFilmPerson();
        return;
      }
      var card = e.target.closest('[data-person-card]');
      if (card) window.showFilmPerson(card.dataset.personCard);
    };
    grid.onkeydown = function (e) {
      var card = e.target.closest('[data-person-card]');
      if (
        card &&
        !e.target.closest('[data-person-favorite]') &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        window.showFilmPerson(card.dataset.personCard);
      }
    };
    var mobile = document.getElementById('mobileNav');
    if (mobile) mobile.value = 'people';
    renderGrid();
  }

  function personModal(id) {
    var person = db.people.find(function (p) {
      return String(p.id) === String(id);
    });
    if (!person) return;
    var st = statsFor(person),
      photo = faceFor(person),
      initials = String(person.name || '?')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(function (x) {
          return x.charAt(0).toUpperCase();
        })
        .join(''),
      birthday = 'Birthday not added';
    if (person.birthday) {
      var date = new Date(person.birthday + 'T12:00:00');
      birthday = isNaN(date.getTime())
        ? escHtml(person.birthday)
        : date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });
    }
    var gallery = (person.gallery || []).filter(Boolean),
      photoMarkup = photo
        ? '<img src="' + escHtml(photo) + '" alt="' + escHtml(person.name) + ' portrait">'
        : '<div class="fp-profile-monogram">' + escHtml(initials) + '</div>';
    var filmCards = st.films
      .slice()
      .sort(function (a, b) {
        return String(b.year || '').localeCompare(String(a.year || ''));
      })
      .map(function (m) {
        var poster = m.poster || m.posterUrl || '',
          rating = movieRating(m),
          character = getCharacter(m, person),
          role =
            character ||
            (String(m.director || '')
              .toLowerCase()
              .includes(String(person.name || '').toLowerCase())
              ? 'Director'
              : String(m.musicDirector || '')
                    .toLowerCase()
                    .includes(String(person.name || '').toLowerCase())
                ? 'Music director'
                : '');
        return (
          '<button type="button" class="fp-film-card" data-film-open="' +
          escHtml(m.id) +
          '">' +
          (poster
            ? '<img class="fp-film-poster" src="' +
              escHtml(poster) +
              '" alt="" loading="lazy"><span class="fp-film-initial" hidden>' +
              escHtml(
                String(m.title || '?')
                  .slice(0, 2)
                  .toUpperCase(),
              ) +
              '</span>'
            : '<span class="fp-film-initial">' +
              escHtml(
                String(m.title || '?')
                  .slice(0, 2)
                  .toUpperCase(),
              ) +
              '</span>') +
          '<span class="fp-film-copy"><b>' +
          escHtml(m.title) +
          '</b><small>' +
          escHtml(m.year || 'Year not added') +
          (role ? ' · ' + escHtml(role) : '') +
          '</small></span>' +
          (rating ? '<span class="fp-film-rating">★ ' + rating.toFixed(1) + '</span>' : '') +
          '</button>'
        );
      })
      .join('');
    var roles = (person.roles || [])
        .map(function (role) {
          return '<span class="fp-role">' + escHtml(role) + '</span>';
        })
        .join(''),
      bio = person.bio || 'No profile notes added yet.',
      personalNote = person.personalNote || 'No personal note added yet.',
      galleryHtml = gallery.length
        ? '<section><h3 class="fp-section-title">Photo gallery</h3><div class="fp-gallery">' +
          gallery
            .map(function (url) {
              return (
                '<img src="' +
                escHtml(url) +
                '" alt="' +
                escHtml(person.name) +
                ' photo" loading="lazy">'
              );
            })
            .join('') +
          '</div></section>'
        : '',
      carouselControls =
        st.films.length > 3
          ? '<div class="fp-carousel-controls"><button type="button" class="btn small" data-film-scroll="-1" aria-label="Scroll films left">←</button><button type="button" class="btn small" data-film-scroll="1" aria-label="Scroll films right">→</button></div>'
          : '';
    var ratingChip = st.rating
      ? '<span class="fp-meta-chip rating">★ ' + st.rating + ' average</span>'
      : '<span class="fp-meta-chip">' +
        st.films.length +
        ' watched ' +
        (st.films.length === 1 ? 'film' : 'films') +
        '</span>';
    modal(
      '<div class="fp-modal"><header class="fp-profile-head"><div class="fp-profile-portrait">' +
        photoMarkup +
        '</div><div class="fp-profile-intro"><span class="fp-modal-kicker">✦ Film person profile</span><h2>' +
        escHtml(person.name) +
        '</h2><div class="fp-role-list">' +
        roles +
        '</div><div class="fp-meta-row"><span class="fp-meta-chip">🎂 ' +
        birthday +
        '</span>' +
        ratingChip +
        '</div></div><button type="button" class="fp-modal-close" aria-label="Close" onclick="closeModal()">×</button></header><div class="fp-modal-body"><div class="fp-note fp-note-scroll-limit"><span class="fp-note-label">Personal profile</span>' +
        escHtml(bio) +
        '</div><div class="fp-note fp-note-scroll-limit"><span class="fp-note-label">Personal note</span>' +
        escHtml(personalNote) +
        '</div>' +
        galleryHtml +
        '<section class="fp-filmography"><div class="fp-filmography-heading"><div><h3 class="fp-section-title">Watched films featuring ' +
        escHtml(person.name) +
        ' (' +
        st.films.length +
        ')</h3><p class="fp-note-hint">Select a film to open its details.</p></div>' +
        carouselControls +
        '</div><div class="fp-film-carousel" id="fpFilmCarousel">' +
        (filmCards || '<p class="person-note">No matching watched film credits yet.</p>') +
        '</div></section><div class="fp-modal-actions"><button type="button" class="btn" id="fpEditPerson">Edit profile</button><button type="button" class="btn danger" id="fpRemovePerson">Remove</button><button type="button" class="btn primary" onclick="closeModal()">Done</button></div></div></div>',
    );
    document.querySelectorAll('[data-film-open]').forEach(function (btn) {
      btn.onclick = function () {
        var mid = btn.dataset.filmOpen;
        closeModal();
        details(mid);
      };
    });
    document.querySelectorAll('[data-film-scroll]').forEach(function (btn) {
      btn.onclick = function () {
        var carousel = document.getElementById('fpFilmCarousel');
        if (carousel)
          carousel.scrollBy({
            left: Number(btn.dataset.filmScroll) * Math.max(carousel.clientWidth * 0.78, 240),
            behavior: 'smooth',
          });
      };
    });
    var edit = document.getElementById('fpEditPerson'),
      remove = document.getElementById('fpRemovePerson');
    if (edit)
      edit.onclick = function () {
        closeModal();
        editFilmPerson(person.id);
      };
    if (remove)
      remove.onclick = function () {
        removeFilmPerson(person.id);
      };
    var cover = document.querySelector('.fp-profile-portrait>img');
    if (cover)
      cover.onerror = function () {
        var fallback = document.createElement('div');
        fallback.className = 'fp-profile-monogram';
        fallback.textContent = initials;
        cover.replaceWith(fallback);
      };
    document.querySelectorAll('.fp-film-card img').forEach(function (img) {
      img.onerror = function () {
        var fallback = img.nextElementSibling;
        if (fallback) {
          fallback.hidden = false;
          img.remove();
        }
      };
    });
  }

  var baseEditPerson = window.editFilmPerson;
  window.editFilmPerson = function (pid) {
    baseEditPerson(pid);
    var person = db.people.find(function (p) {
        return String(p.id) === String(pid);
      }),
      form = document.querySelector('#overlay form.modalbody');
    if (!form || form.elements.personalNote) return;
    var field = document.createElement('div');
    field.className = 'formfield full';
    field.innerHTML =
      '<label>Personal note <span class="optional-label">(optional)</span></label><textarea class="field" name="personalNote" maxlength="2000" placeholder="What do you admire about this person?"></textarea><span class="formhint">Your thoughts about their work, style, or performances.</span>';
    var grid = form.querySelector('.formgrid'),
      bio = form.elements.bio;
    if (bio && bio.closest('.formfield')) bio.closest('.formfield').after(field);
    else if (grid) grid.append(field);
    field.querySelector('textarea').value = (person && person.personalNote) || '';
  };
  var baseSavePerson = window.saveFilmPerson;
  window.saveFilmPerson = function (e, pid) {
    var form = e.currentTarget,
      note = form.elements.personalNote ? form.elements.personalNote.value.trim() : '',
      name = form.elements.name.value.trim();
    baseSavePerson(e, pid);
    var saved = db.people.find(function (p) {
      return pid
        ? String(p.id) === String(pid)
        : String(p.name || '')
            .trim()
            .toLowerCase() === name.toLowerCase();
    });
    if (saved) {
      saved.personalNote = note;
      save();
    }
  };

  window.editFilmPerson = function (pid) {
    var person = db.people.find(function (p) {
        return String(p.id) === String(pid);
      }),
      formId = 'filmPersonStudioForm',
      roleOptions = [
        'Actor',
        'Actress',
        'Director',
        'Writer',
        'Producer',
        'Cinematographer',
        'Composer / Music Director',
        'Editor',
        'Other',
      ],
      chosen = new Set((person && person.roles) || []);
    function safe(v) {
      return esc(String(v == null ? '' : v));
    }
    var roleHtml = roleOptions
      .map(function (role) {
        return (
          '<label class="fp-studio-role ' +
          (chosen.has(role) ? 'selected' : '') +
          '"><input type="checkbox" name="roles" value="' +
          safe(role) +
          '" ' +
          (chosen.has(role) ? 'checked' : '') +
          '><span>' +
          safe(role) +
          '</span></label>'
        );
      })
      .join('');
    modal(
      '<div class="fp-studio-modal"><header class="fp-studio-header"><div class="fp-studio-header-icon">🎭</div><div><span class="fp-studio-eyebrow">New archive entry</span><h2>' +
        (person ? 'Edit film person' : 'Add a film person') +
        '</h2></div><button type="button" class="fp-studio-close" aria-label="Close" onclick="closeModal()">×</button></header><form id="' +
        formId +
        '" class="fp-studio-form" onsubmit="saveFilmPerson(event,\'' +
        (pid || '') +
        '\')"><div class="fp-studio-layout"><aside class="fp-studio-aside"><div class="fp-studio-preview"><div class="fp-studio-art" id="fpStudioArt"><span class="fp-studio-monogram" id="fpStudioInitials"></span><img id="fpStudioImage" alt="Person portrait preview" hidden><span class="fp-studio-preview-role" id="fpStudioRole">FILM PERSON</span><span class="fp-studio-preview-title" id="fpStudioName">New Film Person</span><span class="fp-studio-preview-birth" id="fpStudioBirth">Date of birth optional</span></div></div><div class="fp-studio-photo-box"><label for="fpStudioPhoto">🔗 Main photo URL <span>(optional)</span></label><input id="fpStudioPhoto" class="field" type="url" name="photo" value="' +
        safe((person && person.photo) || '') +
        '" placeholder="https://example.com/portrait.jpg"><small>Stays as the profile picture. Leave blank to use an editorial monogram card.</small></div><label class="fp-studio-favorite"><input type="checkbox" name="favorite" ' +
        (person && (person.favorite || person.isFavorite) ? 'checked' : '') +
        '><span>💖</span><b>Mark as Favorite</b></label></aside><section class="fp-studio-fields"><div class="fp-studio-grid"><div class="fp-studio-field"><div class="fp-studio-label-line"><label for="fpStudioNameInput">Name <em>*</em></label><button type="button" onclick="searchFilmPerson(false)">Search on Google ↗</button></div><input id="fpStudioNameInput" class="field" name="name" required value="' +
        safe((person && person.name) || '') +
        '" placeholder="e.g., Jennifer Lawrence"></div><div class="fp-studio-field"><div class="fp-studio-label-line"><label for="fpStudioBirthday">Date of birth</label><button type="button" onclick="searchFilmPerson(true)">Find birthday ↗</button></div><input id="fpStudioBirthday" class="field" type="date" name="birthday" value="' +
        safe((person && person.birthday) || '') +
        '"></div><div class="fp-studio-field fp-studio-field-full"><label>Film roles</label><div class="fp-studio-role-list">' +
        roleHtml +
        '</div></div><div class="fp-studio-field"><label for="fpStudioBio">Profile</label><textarea id="fpStudioBio" class="field" name="bio" maxlength="2000" placeholder="Short bio, nationality, or career highlights...">' +
        safe((person && person.bio) || '') +
        '</textarea></div><div class="fp-studio-field"><label for="fpStudioPersonalNote">Personal note <span>(optional)</span></label><textarea id="fpStudioPersonalNote" class="field" name="personalNote" maxlength="2000" placeholder="What do you admire about this person?">' +
        safe((person && person.personalNote) || '') +
        '</textarea><small>Your thoughts about their work, style, or performances.</small></div><div class="fp-studio-field fp-studio-field-full"><label for="fpStudioGallery">Additional photo URLs <span>(optional, one per line)</span></label><textarea id="fpStudioGallery" class="field fp-studio-gallery" name="galleryUrls" maxlength="3000" placeholder="https://example.com/gallery-1.jpg&#10;https://example.com/gallery-2.jpg">' +
        safe(((person && person.gallery) || []).join('\n')) +
        '</textarea><small>Extra photos will appear in the gallery.</small></div></div><footer class="fp-studio-footer"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button type="submit" class="btn primary">🎁 Save person</button></footer></section></div></form></div>',
    );
    var form = document.getElementById(formId),
      nameInput = form.elements.name,
      birthdayInput = form.elements.birthday,
      photoInput = form.elements.photo,
      art = document.getElementById('fpStudioArt'),
      img = document.getElementById('fpStudioImage'),
      initial = document.getElementById('fpStudioInitials'),
      rolePreview = document.getElementById('fpStudioRole'),
      namePreview = document.getElementById('fpStudioName'),
      birthPreview = document.getElementById('fpStudioBirth');
    function initials(value) {
      return String(value || 'New Film Person')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(function (part) {
          return part.charAt(0).toUpperCase();
        })
        .join('');
    }
    function updatePreview() {
      var full = nameInput.value.trim() || 'New Film Person',
        selected = form.querySelector('input[name="roles"]:checked'),
        birth = birthdayInput.value;
      namePreview.textContent = full;
      initial.textContent = initials(full);
      rolePreview.textContent = selected ? selected.value.toUpperCase() : 'FILM PERSON';
      birthPreview.textContent = birth ? 'b. ' + birth.slice(0, 4) : 'Date of birth optional';
      var url = photoInput.value.trim();
      if (!url) {
        img.hidden = true;
        img.removeAttribute('src');
        art.classList.remove('has-photo');
        return;
      }
      img.onload = function () {
        if (photoInput.value.trim() === url) {
          img.hidden = false;
          art.classList.add('has-photo');
        }
      };
      img.onerror = function () {
        if (photoInput.value.trim() === url) {
          img.hidden = true;
          art.classList.remove('has-photo');
        }
      };
      img.src = url;
    }
    nameInput.addEventListener('input', updatePreview);
    birthdayInput.addEventListener('input', updatePreview);
    photoInput.addEventListener('input', updatePreview);
    form.querySelectorAll('input[name="roles"]').forEach(function (input) {
      input.addEventListener('change', function () {
        form.querySelectorAll('.fp-studio-role').forEach(function (label) {
          label.classList.toggle('selected', label.querySelector('input').checked);
        });
        updatePreview();
      });
    });
    updatePreview();
  };
  var saveBeforeFavoriteStudio = window.saveFilmPerson;
  window.saveFilmPerson = function (e, pid) {
    var form = e.currentTarget,
      name = form.elements.name.value.trim(),
      favoriteValue = !!(form.elements.favorite && form.elements.favorite.checked);
    saveBeforeFavoriteStudio(e, pid);
    var person = db.people.find(function (p) {
      return pid
        ? String(p.id) === String(pid)
        : String(p.name || '')
            .trim()
            .toLowerCase() === name.toLowerCase();
    });
    if (person) {
      person.favorite = favoriteValue;
      person.isFavorite = favoriteValue;
      save();
    }
  };
  window.renderFilmPeople = renderPeople;
  window.showFilmPerson = personModal;
  window.filmPeopleToggleFavorite = toggleFavorite;
  var oldRender = window.render;
  window.render = function () {
    if (page === 'people') {
      window.nav();
      renderPeople();
      return;
    }
    oldRender();
  };
  window.go = function (next) {
    page = next;
    if (typeof window.toggleMobileMenu === 'function') window.toggleMobileMenu(false);
    window.render();
  };
  if (typeof window.nav === 'function') window.nav();
  if (page === 'people') renderPeople();
})();
