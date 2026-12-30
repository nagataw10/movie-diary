/* Tujuan modul
 * Menyempurnakan alur dan tampilan formulir film.
 */
(function () {
  var priorOpen = openMovie;
  openMovie = function (id) {
    priorOpen(id);
    var form = document.getElementById('movieForm'),
      aside = form && form.querySelector('.film-studio-aside'),
      quick = form && form.querySelector('.film-studio-quick');
    if (!form || !aside || !quick || form.dataset.referenceControls) return;
    form.dataset.referenceControls = '1';
    var poster = form.querySelector('[name=posterUrl]'),
      status = form.querySelector('[name=status]'),
      fav = form.querySelector('[name=favorite]'),
      spoiler = form.querySelector('[name=spoiler]'),
      statusBox = status && status.closest('.formfield'),
      posterBox = poster && poster.closest('.formfield'),
      favBox = fav && fav.closest('.formfield'),
      spoilerBox = spoiler && spoiler.closest('.formfield'),
      title = form.elements.title,
      year = form.elements.year,
      preview = form.querySelector('.film-studio-preview'),
      image = preview && preview.querySelector('img'),
      fallback = preview && preview.querySelector('.film-studio-preview-fallback');
    if (posterBox) {
      posterBox.classList.add('film-studio-poster-field');
      var label = posterBox.querySelector('label');
      if (label) {
        label.innerHTML =
          '<span>🖇 Poster Image URL</span><span style=\\"font-weight:500;color:#998872\\">Optional</span>';
      }
      var btn = posterBox.querySelector('button');
      if (btn) {
        btn.classList.add('film-studio-poster-search');
        btn.innerHTML = '🔍 Search Google for posters ↗';
        var group = btn.parentElement,
          inp = group.querySelector('input'),
          paste = document.createElement('button');
        paste.type = 'button';
        paste.className = 'btn small';
        paste.textContent = 'Paste';
        paste.onclick = async function () {
          try {
            inp.value = await navigator.clipboard.readText();
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          } catch (e) {
            toast('Clipboard access is unavailable. Paste the URL manually.');
          }
        };
        group.append(paste);
      }
    }
    quick.innerHTML = '';
    if (posterBox) quick.append(posterBox);
    var backLabel = document.createElement('button');
    backLabel.type = 'button';
    backLabel.className = 'film-studio-backdrop-row';
    backLabel.textContent = '+ Optional backdrop banner URL';
    var backInput = document.createElement('input');
    backInput.type = 'url';
    backInput.className = 'field film-studio-backdrop-input';
    backInput.placeholder = 'https://example.com/backdrop.jpg';
    backInput.value =
      (
        db.movies.find(function (m) {
          return m.id === id;
        }) || {}
      ).backdropUrl || '';
    backInput.hidden = true;
    backLabel.onclick = function () {
      backInput.hidden = !backInput.hidden;
      if (!backInput.hidden) backInput.focus();
    };
    quick.append(backLabel, backInput);
    var stateTitle = document.createElement('strong');
    stateTitle.textContent = 'Viewing Status';
    var stateBox = document.createElement('div');
    stateBox.className = 'film-studio-status-area';
    stateBox.append(stateTitle);
    var buttons = document.createElement('div');
    buttons.className = 'film-studio-status-buttons';
    stateBox.append(buttons);
    var statusValues = [
      ['Want to Watch', '🔖 Want to Watch'],
      ['Watched', '✅ Watched'],
      ['Currently Watching', '🍿 Watching'],
      ['Dropped', '⏸ Dropped'],
      ['Upcoming', '📅 Upcoming'],
    ];
    statusValues.forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'film-studio-status-button';
      b.textContent = pair[1];
      b.dataset.value = pair[0];
      b.setAttribute('aria-pressed', String(status.value === pair[0]));
      b.onclick = function () {
        status.value = pair[0];
        status.dispatchEvent(new Event('change', { bubbles: true }));
        buttons.querySelectorAll('button').forEach(function (x) {
          x.classList.toggle('active', x === b);
          x.setAttribute('aria-pressed', String(x === b));
        });
      };
      if (status.value === pair[0]) b.classList.add('active');
      buttons.append(b);
    });
    if (statusBox) {
      statusBox.classList.add('film-studio-source-hidden');
      statusBox.setAttribute('aria-hidden', 'true');
      form.append(statusBox);
    }
    quick.append(stateBox);
    var toggles = document.createElement('div');
    toggles.className = 'film-studio-toggle-row';
    [
      [fav, favBox, '💜 Favorite'],
      [spoiler, spoilerBox, '🛡 No spoilers'],
    ].forEach(function (item) {
      var input = item[0],
        box = item[1],
        label = item[2];
      if (box) {
        box.classList.add('film-studio-source-hidden');
        box.setAttribute('aria-hidden', 'true');
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'film-studio-toggle' + (input && input.checked ? ' active' : '');
      b.textContent = (input && input.checked ? '♥ ' : '') + label;
      b.setAttribute('aria-pressed', String(!!(input && input.checked)));
      b.onclick = function () {
        if (!input) return;
        input.checked = !input.checked;
        b.classList.toggle('active', input.checked);
        b.setAttribute('aria-pressed', String(input.checked));
        b.textContent = (input.checked ? '♥ ' : '') + label;
      };
      toggles.append(b);
    });
    quick.append(toggles);
    var titlePreview = fallback && fallback.querySelector('strong');
    function previewUpdate() {
      if (titlePreview) titlePreview.textContent = title.value.trim() || 'Untitled Film';
      var small = fallback && fallback.querySelectorAll('small');
      if (small && small[0])
        small[0].textContent = form.elements.type.value === 'series' ? 'SERIES' : 'MOVIE';
      if (small && small[1]) small[1].textContent = year.value || 'PERSONAL ARCHIVE';
    }
    poster.addEventListener('input', previewUpdate);
    title.addEventListener('input', previewUpdate);
    year.addEventListener('input', previewUpdate);
    previewUpdate();
    var panel = form.querySelector('[data-panel=journal]'),
      rating = form.querySelector('[name=rating]')?.closest('.formfield');
    if (panel && rating && !panel.querySelector('.film-studio-breakdown')) {
      var card = document.createElement('div');
      card.className = 'film-studio-rating-card';
      card.innerHTML =
        '<div class=film-studio-rating-kicker>OVERALL SCORE</div><div class=film-studio-rating-head"><strong>Your Rating</strong></div>';
      rating.classList.add('film-studio-rating-field');
      card.append(rating);
      var breakdown = document.createElement('details');
      breakdown.className = 'film-studio-breakdown';
      breakdown.innerHTML =
        '<summary>＋ Optional category breakdown (Story, Acting, Visuals, Music, Entertainment)</summary><div class=film-studio-breakdown-grid></div>';
      var grid = breakdown.querySelector('div');
      ['Story', 'Acting', 'Visuals', 'Music', 'Entertainment'].forEach(function (key) {
        var label = document.createElement('label');
        label.textContent = key;
        var input = document.createElement('input');
        input.type = 'number';
        input.min = '0';
        input.max = '5';
        input.step = '0.1';
        input.placeholder = '—';
        input.dataset.category = key.toLowerCase();
        input.value =
          ((
            db.movies.find(function (m) {
              return m.id === id;
            }) || {}
          ).ratingBreakdown || {})[key.toLowerCase()] || '';
        label.append(input);
        grid.append(label);
      });
      card.append(breakdown);
      panel.insertBefore(card, panel.firstChild);
    }
    var castPanel = form.querySelector('[data-panel=cast]');
    if (castPanel) {
      var rows = castPanel.querySelectorAll('.cast-editor-row');
      rows.forEach(function (row) {
        if (row.dataset.referenceStyled) return;
        row.dataset.referenceStyled = '1';
        row.classList.add('film-studio-cast-row');
        var actor = row.querySelector('[data-actor]'),
          character = row.querySelector('[data-character]'),
          face = row.querySelector('[data-face-url]'),
          tools = row.querySelector('span:last-child');
        if (!actor) return;
        var avatar = document.createElement('div');
        avatar.className = 'cast-row-avatar';
        avatar.textContent = (actor.value || 'Cast')
          .split(/\\s+/)
          .slice(0, 2)
          .map(function (t) {
            return t.charAt(0);
          })
          .join('')
          .toUpperCase();
        row.prepend(avatar);
        var role = document.createElement('select');
        role.className = 'field';
        role.dataset.billingRole = '1';
        ['Lead', 'Supporting', 'Guest', 'Cameo'].forEach(function (r) {
          var o = new Option(r.toUpperCase(), r.toLowerCase());
          role.add(o);
        });
        role.value = row.dataset.billingRole || 'lead';
        if (character) character.after(role);
        row.dataset.billingRole = role.value;
        if (face) {
          var photoLabel = document.createElement('small');
          photoLabel.className = 'cast-photo-label';
          photoLabel.textContent = '🖼 Photo URL:';
          row.append(photoLabel);
          var clear = document.createElement('button');
          clear.type = 'button';
          clear.className = 'btn small';
          clear.textContent = 'Clear';
          clear.onclick = function () {
            face.value = '';
            row.dataset.faceUrl = '';
            updateAvatar();
          };
          var find = document.createElement('button');
          find.type = 'button';
          find.className = 'btn small';
          find.textContent = 'Find photo ↗';
          find.onclick = function () {
            var actorName = actor.value.trim(),
              characterName = character.value.trim(),
              query = [actorName, characterName, 'actor actress headshot']
                .filter(Boolean)
                .join(' ');
            if (actorName)
              window.open(
                'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(query),
                '_blank',
                'noopener',
              );
          };
          if (tools) {
            tools.classList.add('cast-row-tools');
            tools.append(clear, find);
          }
          function updateAvatar() {
            var url = face.value.trim();
            if (url) {
              var im = new Image();
              im.onload = function () {
                avatar.innerHTML = '';
                avatar.append(im);
              };
              im.onerror = function () {
                avatar.textContent = (actor.value || 'Cast')
                  .split(/\\s+/)
                  .slice(0, 2)
                  .map(function (t) {
                    return t.charAt(0);
                  })
                  .join('')
                  .toUpperCase();
              };
              im.src = url;
            } else
              avatar.textContent = (actor.value || 'Cast')
                .split(/\\s+/)
                .slice(0, 2)
                .map(function (t) {
                  return t.charAt(0);
                })
                .join('')
                .toUpperCase();
          }
          face.addEventListener('input', updateAvatar);
          actor.addEventListener('input', function () {
            avatar.textContent = (actor.value || 'Cast')
              .split(/\\s+/)
              .slice(0, 2)
              .map(function (t) {
                return t.charAt(0);
              })
              .join('')
              .toUpperCase();
          });
          updateAvatar();
        }
        role.addEventListener('change', function () {
          row.dataset.billingRole = role.value;
        });
      });
    }
    var castObserver = new MutationObserver(function () {
      castPanel.querySelectorAll('.cast-editor-row').forEach(function (row) {
        if (row.dataset.referenceStyled) return;
        var actor = row.querySelector('[data-actor]'),
          character = row.querySelector('[data-character]'),
          tools = row.querySelector('span:last-child');
        if (!actor || !character) return;
        row.dataset.referenceStyled = '1';
        row.classList.add('film-studio-cast-row');
        var actorList = document.createElement('datalist'),
          characterList = document.createElement('datalist'),
          suggestionId = 'cast-suggestions-' + Math.random().toString(36).slice(2);
        actorList.id = suggestionId + '-actors';
        characterList.id = suggestionId + '-characters';
        actor.setAttribute('list', actorList.id);
        character.setAttribute('list', characterList.id);
        row.append(actorList, characterList);
        function savedCredits() {
          return db.movies.reduce(function (all, m) {
            var items =
              Array.isArray(m.castCredits) && m.castCredits.length
                ? m.castCredits
                : (m.cast || []).map(function (name) {
                    return { name: name, character: '' };
                  });
            return all.concat(items);
          }, []);
        }
        function fillOptions(list, values) {
          list.replaceChildren();
          Array.from(new Set(values.filter(Boolean))).forEach(function (value) {
            var option = document.createElement('option');
            option.value = value;
            list.append(option);
          });
        }
        function refreshActorSuggestions() {
          fillOptions(
            actorList,
            savedCredits()
              .map(function (item) {
                return String(item.name || '').trim();
              })
              .filter(function (name) {
                return name && name.toLowerCase() !== actor.value.trim().toLowerCase();
              }),
          );
          refreshCharacterSuggestions();
        }
        function refreshCharacterSuggestions() {
          var name = actor.value.trim().toLowerCase(),
            names = savedCredits()
              .filter(function (item) {
                return (
                  String(item.name || '')
                    .trim()
                    .toLowerCase() === name
                );
              })
              .map(function (item) {
                return String(item.character || '').trim();
              })
              .filter(Boolean);
          fillOptions(characterList, names);
        }
        actor.addEventListener('input', refreshActorSuggestions);
        character.addEventListener('focus', refreshCharacterSuggestions);
        refreshActorSuggestions();
        var avatar = document.createElement('div');
        avatar.className = 'cast-row-avatar';
        function initials() {
          return (actor.value || 'Cast')
            .split(/\\s+/)
            .slice(0, 2)
            .map(function (t) {
              return t.charAt(0);
            })
            .join('')
            .toUpperCase();
        }
        avatar.textContent = initials();
        row.prepend(avatar);
        var role = document.createElement('select');
        role.className = 'field';
        role.dataset.billingRole = '1';
        ['Lead', 'Supporting', 'Guest', 'Cameo'].forEach(function (v) {
          role.add(new Option(v.toUpperCase(), v.toLowerCase()));
        });
        role.value = 'lead';
        character.after(role);
        var face = document.createElement('input');
        face.type = 'url';
        face.className = 'field';
        face.dataset.faceUrl = '1';
        face.placeholder = 'Face image URL (optional)';
        role.after(face);
        var photoLabel = document.createElement('small');
        photoLabel.className = 'cast-photo-label';
        photoLabel.textContent = '🖼 Photo URL:';
        row.append(photoLabel);
        var clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'btn small';
        clear.textContent = 'Clear';
        clear.onclick = function () {
          face.value = '';
          avatar.textContent = initials();
        };
        var find = document.createElement('button');
        find.type = 'button';
        find.className = 'btn small';
        find.textContent = 'Find photo ↗';
        find.onclick = function () {
          var actorName = actor.value.trim(),
            characterName = character ? character.value.trim() : '',
            query = [actorName, characterName, 'actor actress headshot'].filter(Boolean).join(' ');
          if (actorName)
            window.open(
              'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(query),
              '_blank',
              'noopener',
            );
        };
        if (tools) {
          tools.classList.add('cast-row-tools');
          tools.append(clear, find);
        }
        face.addEventListener('input', function () {
          var src = face.value.trim();
          if (src) {
            var image = new Image();
            image.onload = function () {
              avatar.innerHTML = '';
              avatar.append(image);
            };
            image.onerror = function () {
              avatar.textContent = initials();
            };
            image.src = src;
          } else avatar.textContent = initials();
        });
      });
    });
    castObserver.observe(castPanel, { childList: true, subtree: true });
    var footer = form.querySelector('.modalfoot'),
      next = document.createElement('button');
    next.type = 'button';
    next.className = 'film-studio-next';
    var cancel = footer.querySelector('.btn:not(.primary)');
    var submit = footer.querySelector('.btn.primary');
    footer.insertBefore(next, cancel);
    function labelNext() {
      var active = form.querySelector('.film-studio-tab.active')?.dataset.tab;
      next.textContent =
        active === 'info'
          ? 'Next: Cast & Credits →'
          : active === 'cast'
            ? 'Next: Rating & Journal →'
            : '';
      next.hidden = active === 'journal';
      submit.innerHTML = '🍿 ' + (id ? 'Save changes' : 'Save film');
    }
    next.onclick = function () {
      var active = form.querySelector('.film-studio-tab.active')?.dataset.tab,
        target = active === 'info' ? 'cast' : 'journal',
        tab = form.querySelector('[data-tab=' + target + ']');
      if (tab) tab.click();
    };
    form.querySelectorAll('.film-studio-tab').forEach(function (tab) {
      tab.addEventListener('click', labelNext);
    });
    labelNext();
    form._extraReferenceData = function () {
      var breakdown = {};
      form.querySelectorAll('[data-category]').forEach(function (input) {
        if (input.value !== '') breakdown[input.dataset.category] = Number(input.value);
      });
      return {
        backdropUrl: backInput.value.trim(),
        ratingBreakdown: breakdown,
        billing: Array.from(form.querySelectorAll('[data-billing-role]')).map(function (el) {
          return el.value;
        }),
      };
    };
  };
  var previousSave = saveMovie;
  saveMovie = async function (e) {
    var form = e.currentTarget,
      extras = form._extraReferenceData ? form._extraReferenceData() : {},
      movieId = form.dataset.movieId,
      title = form.elements.title.value.trim().toLowerCase(),
      year = form.elements.year.value;
    await previousSave(e);
    if (form.isConnected) return;
    var movie = db.movies.find(function (m) {
      return movieId
        ? m.id === movieId
        : m.title.toLowerCase() === title && String(m.year || '') === String(year || '');
    });
    if (movie) {
      movie.backdropUrl = extras.backdropUrl || '';
      movie.ratingBreakdown = extras.ratingBreakdown || {};
      if (Array.isArray(movie.castCredits))
        movie.castCredits = movie.castCredits.map(function (c, i) {
          return Object.assign({}, c, {
            billingRole: extras.billing[i] || c.billingRole || 'lead',
            order: i + 1,
          });
        });
      save();
    }
  };
  var previousDetails = details;
  details = function (id, playlist) {
    previousDetails(id, playlist);
    var modal = document.querySelector('.movie-detail-modal'),
      hero = modal && modal.querySelector('.movie-detail-hero'),
      movie = db.movies.find(function (m) {
        return m.id === id;
      });
    if (hero && movie && movie.backdropUrl)
      hero.style.backgroundImage =
        'linear-gradient(0deg,var(--panel),#261a1680),url(' +
        JSON.stringify(movie.backdropUrl) +
        ')';
    if (modal && movie && movie.ratingBreakdown && Object.keys(movie.ratingBreakdown).length) {
      var main = modal.querySelector('.movie-detail-main'),
        card = document.createElement('div');
      card.className = 'movie-detail-schedule';
      card.innerHTML =
        '<b>Rating breakdown</b> · ' +
        Object.entries(movie.ratingBreakdown)
          .map(function (entry) {
            return (
              esc(entry[0].charAt(0).toUpperCase() + entry[0].slice(1)) +
              ': ' +
              Number(entry[1]).toFixed(1)
            );
          })
          .join(' · ');
      if (main) main.append(card);
    }
  };
  window.details = details;
})();
