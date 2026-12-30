/* Tujuan modul
 * Menambahkan panel profil pengguna dan memindahkan aksi navbar ke panel tersebut.
 */
(function () {
  'use strict';

  const actions = document.querySelector('.topactions');
  if (!actions || document.getElementById('mdUserProfileButton')) return;

  const oldAccountButton = document.getElementById('cloudAccountBtn');
  const oldHowToButton = actions.querySelector('.howto-btn');
  const oldSettingsButton = actions.querySelector('.settings-btn');
  const oldExportButton = actions.querySelector('button[onclick="exportData()"]');
  [oldAccountButton, oldHowToButton, oldSettingsButton, oldExportButton].forEach((button) =>
    button?.remove(),
  );
  let accountReturnPage = 'dashboard';

  const guideSettingsButton = document.createElement('button');
  guideSettingsButton.type = 'button';
  guideSettingsButton.className = 'btn md-guide-settings-button';
  guideSettingsButton.textContent = '📖 Guide & Settings';
  guideSettingsButton.setAttribute('aria-label', 'Open guide and display settings');
  const addFilmButton = actions.querySelector('.btn.primary');
  if (addFilmButton) actions.insertBefore(guideSettingsButton, addFilmButton);
  else actions.append(guideSettingsButton);

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'mdUserProfileButton';
  button.className = 'btn md-user-profile-button';
  button.setAttribute('aria-label', 'Open user profile and account settings');
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML =
    '<span class="md-user-profile-avatar">MD</span><span class="md-user-profile-label">Profile</span>';
  actions.append(button);

  const profile = () => {
    if (!db.userProfile || typeof db.userProfile !== 'object') db.userProfile = {};
    return db.userProfile;
  };
  const initials = (name) =>
    String(name || 'Movie Lover')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase() || 'MD';
  const safeImage = (value) => {
    if (/^data:image\/(png|jpeg|webp);base64,/i.test(String(value || ''))) return String(value);
    try {
      const url = new URL(String(value || ''), location.href);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch {
      return '';
    }
  };
  const statCounts = () => ({
    films: (db.movies || []).length,
    watched: (db.movies || []).filter((movie) => movie.status === 'Watched').length,
    playlists: (db.playlists || []).length,
    sessions: (db.logs || []).length,
  });

  function refreshNavbar() {
    const saved = profile();
    const name = saved.displayName || 'Movie Lover';
    const avatar = button.querySelector('.md-user-profile-avatar');
    const image = safeImage(saved.avatarUrl);
    avatar.replaceChildren();
    if (image) {
      const img = document.createElement('img');
      img.src = image;
      img.alt = '';
      img.onerror = () => {
        img.remove();
        avatar.textContent = initials(name);
      };
      avatar.append(img);
    } else avatar.textContent = initials(name);
    button.querySelector('.md-user-profile-label').textContent = name;
    const accountStatus =
      button.dataset.cloudStatus || oldAccountButton?.textContent?.trim() || 'Guest';
    button.title = name + ' · ' + accountStatus;
    window.refreshUserProfileNavbar = refreshNavbar;
  }

  // First screen offers a short path to editing the profile or opening account details.
  function chooseProfileView() {
    const saved = profile();
    const counts = statCounts();
    modal(
      '<div class="modalhead md-profile-head"><div><span class="eyebrow">YOUR MOVIE DIARY</span><h2>Your account</h2></div><button class="btn small md-profile-close" type="button" aria-label="Close profile">✕</button></div>' +
        '<div class="modalbody md-profile-body"><div class="md-profile-hero"><div class="md-profile-avatar-large" id="mdChooserAvatar"></div><div class="md-profile-identity"><span class="eyebrow">DIARY MEMBER</span><h3 id="mdChooserName"></h3><p id="mdChooserBio"></p></div><div class="md-profile-stats"><span><b>' +
        counts.films +
        '</b> films</span><span><b>' +
        counts.watched +
        '</b> watched</span><span><b>' +
        counts.playlists +
        '</b> playlists</span></div></div><p class="md-profile-chooser-label">Choose what you want to open</p><div class="md-profile-choices"><button type="button" id="mdChooseEdit"><span>🎨</span><span><b>Edit profile</b><small>Update your display name, bio, and profile photo</small></span><span>↗</span></button><button type="button" id="mdChooseDetails"><span>🪪</span><span><b>Account details</b><small>See favorites, security, sync, and archive tools</small></span><span>↗</span></button></div><div class="md-profile-quick-actions"><button class="btn" type="button" id="mdChooserTools">📖 Guide &amp; Settings</button></div></div>',
    );
    document.querySelector('#overlay .modal')?.classList.add('md-profile-modal');
    document.querySelector('.md-profile-close').onclick = closeModal;
    document.getElementById('mdChooserName').textContent = saved.displayName || 'Movie Lover';
    document.getElementById('mdChooserBio').textContent =
      saved.bio || 'Your personal corner for the stories you love.';
    const target = document.getElementById('mdChooserAvatar');
    const image = safeImage(saved.avatarUrl);
    if (image) {
      const img = document.createElement('img');
      img.src = image;
      img.alt = '';
      img.onerror = () => {
        img.remove();
        target.textContent = initials(saved.displayName);
      };
      target.append(img);
    } else target.textContent = initials(saved.displayName);
    document.getElementById('mdChooseEdit').onclick = () => showProfile('profile');
    document.getElementById('mdChooseDetails').onclick = () => showAccountDetails('profile');
    document.getElementById('mdChooserTools').onclick = () => {
      closeModal();
      window.openMovieDiaryHub('guide');
    };
  }

  function showAccountDetails(tab = 'profile') {
    const saved = profile();
    const counts = statCounts();
    accountReturnPage = typeof page === 'string' ? page : 'dashboard';
    closeModal();
    const accountView = document.getElementById('view');
    accountView.innerHTML =
      '<section class="md-account-page"><header class="md-account-page-heading"><div><span class="eyebrow">ACCOUNT DETAILS</span><h2>Your account</h2></div><button class="btn" type="button" id="mdAccountBack">← Back to Movie Diary</button></header>' +
      '<div class="md-account-details"><div class="md-profile-hero"><div class="md-profile-avatar-large" id="mdAccountAvatar"></div><div class="md-profile-identity"><span class="eyebrow">DIARY MEMBER</span><h3 id="mdAccountName"></h3><p id="mdAccountBio"></p></div><div class="md-profile-stats"><span><b>' +
      counts.films +
      '</b> films</span><span><b>' +
      counts.watched +
      '</b> watched</span><span><b>' +
      counts.playlists +
      '</b> playlists</span></div></div><nav class="md-profile-tabs" aria-label="Account detail sections"><button type="button" data-md-account-tab="profile">🎨 Profile &amp; Favorites</button><button type="button" data-md-account-tab="security">🔒 Password &amp; Security</button><button type="button" data-md-account-tab="sync">☁ Sync &amp; Data</button></nav><section class="md-account-panel" data-md-account-panel="profile"><div class="md-account-profile-information"><section class="md-account-profile-card md-account-avatar-card"><h3>Avatar studio</h3><div class="md-profile-edit-avatar" id="mdDetailsProfileAvatar"></div><span class="md-profile-optional">Profile photo or initials</span></section><section class="md-account-profile-card"><h3>Profile information</h3><dl><div><dt>Display name</dt><dd id="mdDetailsDisplayName"></dd></div><div><dt>Email / username</dt><dd id="mdDetailsUsername"></dd></div><div><dt>Short bio / tagline</dt><dd id="mdDetailsBioText"></dd></div></dl></section></div><div class="md-profile-section-heading"><div><h3>Top 3 favorites showcase</h3><p>Pin your favorite movies, series, and film people from this archive.</p></div><button class="btn small" type="button" id="mdAccountEditProfile">Edit profile</button></div><div class="md-account-favorites" id="mdAccountFavorites"></div></section><section class="md-account-panel" data-md-account-panel="security" hidden><div class="md-profile-section-heading"><div><h3>Password &amp; security</h3><p>Manage your Movie Diary cloud account and recovery options.</p></div></div><div class="md-account-security-card"><div><b>Signed-in username</b><span id="mdAccountUsername"></span></div><p>Use a password with at least 12 characters. Updating it signs out your other devices.</p><form id="mdPasswordForm"><label>Current password<input class="field" name="currentPassword" type="password" autocomplete="current-password" required></label><label>New password<input class="field" name="newPassword" type="password" minlength="12" maxlength="128" autocomplete="new-password" required></label><label>Confirm new password<input class="field" name="confirmPassword" type="password" minlength="12" maxlength="128" autocomplete="new-password" required></label><div class="md-profile-actions"><span class="md-profile-save-note" id="mdPasswordMessage" role="status"></span><button class="btn primary" type="submit">Update password</button></div></form></div></section><section class="md-account-panel" data-md-account-panel="sync" hidden><div class="md-profile-section-heading"><div><h3>Sync &amp; data</h3><p>Back up your archive and keep your devices in sync.</p></div></div><div class="md-profile-account-summary"><span class="md-profile-account-icon">☁</span><div><b id="mdAccountCloudState"></b><small id="mdAccountCloudName"></small></div><button class="btn" type="button" id="mdAccountManageCloud">Manage account</button></div><div class="md-profile-action-list"><button type="button" id="mdAccountSync"><span>↻</span><span><b>Sync now</b><small>Save and fetch the latest cloud archive</small></span><span>↗</span></button><button type="button" id="mdAccountExport"><span>⇩</span><span><b>Export archive</b><small>Download a JSON backup</small></span><span>↗</span></button><button type="button" id="mdAccountImport"><span>⇧</span><span><b>Import archive</b><small>Restore a JSON backup</small></span><span>↗</span></button><button type="button" id="mdAccountTools"><span>📖</span><span><b>Guide &amp; display settings</b><small>Read the guide or change theme and film detail mode</small></span><span>↗</span></button></div><input type="file" id="mdAccountImportFile" accept="application/json,.json" hidden></section></div></div></section>';
    document.getElementById('mdAccountBack').onclick = () => window.go(accountReturnPage);
    document.getElementById('mdAccountName').textContent = saved.displayName || 'Movie Lover';
    document.getElementById('mdDetailsDisplayName').textContent =
      saved.displayName || 'Movie Lover';
    document.getElementById('mdDetailsUsername').textContent =
      button.dataset.cloudUsername || 'Guest account';
    document.getElementById('mdDetailsBioText').textContent =
      saved.bio || 'Your personal corner for the stories you love.';
    const detailsProfileAvatar = document.getElementById('mdDetailsProfileAvatar');
    const detailsProfileImage = safeImage(saved.avatarUrl);
    if (detailsProfileImage) {
      const image = document.createElement('img');
      image.src = detailsProfileImage;
      image.alt = '';
      image.onerror = () => {
        image.remove();
        detailsProfileAvatar.textContent = initials(saved.displayName);
      };
      detailsProfileAvatar.append(image);
    } else detailsProfileAvatar.textContent = initials(saved.displayName);
    document.getElementById('mdAccountBio').textContent =
      saved.bio || 'Your personal corner for the stories you love.';
    const avatarTarget = document.getElementById('mdAccountAvatar');
    const image = safeImage(saved.avatarUrl);
    if (image) {
      const img = document.createElement('img');
      img.src = image;
      img.alt = '';
      img.onerror = () => {
        img.remove();
        avatarTarget.textContent = initials(saved.displayName);
      };
      avatarTarget.append(img);
    } else avatarTarget.textContent = initials(saved.displayName);
    document.getElementById('mdAccountUsername').textContent =
      button.dataset.cloudUsername || 'Guest account';
    document.getElementById('mdAccountCloudState').textContent =
      '☁ ' + (button.dataset.cloudStatus || 'Guest');
    document.getElementById('mdAccountCloudName').textContent = button.dataset.cloudUsername
      ? 'Cloud account · ' + button.dataset.cloudUsername
      : 'Your archive is saved on this device';

    const choices = {
      movies: (db.movies || []).filter((movie) => movie.type !== 'series'),
      series: (db.movies || []).filter((movie) => movie.type === 'series'),
      people: db.people || [],
    };
    const labels = {
      movies: (item) => item.title + (item.year ? ' · ' + item.year : ''),
      series: (item) => (item.name || item.title) + (item.year ? ' · ' + item.year : ''),
      people: (item) => item.name,
    };
    const favoriteData = saved.favoritesByType || {};
    if (!saved.favoritesByType && Array.isArray(saved.favorites)) {
      for (const value of saved.favorites) {
        const [kind, id] = value.split(':');
        const category =
          kind === 'person'
            ? 'people'
            : choices.series.some((item) => String(item.id) === id)
              ? 'series'
              : 'movies';
        (favoriteData[category] ||= []).push(id);
      }
    }
    const favoritesRoot = document.getElementById('mdAccountFavorites');
    for (const [category, title, icon] of [
      ['movies', 'Top 3 Favorite Movies', '🎬'],
      ['series', 'Top 3 Favorite Series', '📺'],
      ['people', 'Top 3 Favorite Cast / People', '🌟'],
    ]) {
      const group = document.createElement('section');
      group.className = 'md-favorite-showcase';
      const head = document.createElement('div');
      head.className = 'md-favorite-showcase-heading';
      const heading = document.createElement('h3');
      heading.textContent = icon + ' ' + title;
      const count = document.createElement('span');
      count.className = 'md-favorite-count';
      head.append(heading, count);
      const slots = document.createElement('div');
      slots.className = 'md-favorite-slots';
      const selected = Array.isArray(favoriteData[category])
        ? favoriteData[category].slice(0, 3)
        : [];
      for (let index = 0; index < 3; index++) {
        const slot = document.createElement('article');
        slot.className = 'md-favorite-slot';
        const preview = document.createElement('div');
        preview.className = 'md-favorite-slot-preview';
        const art = document.createElement('span');
        art.className = 'md-favorite-slot-art';
        const copy = document.createElement('span');
        copy.className = 'md-favorite-slot-copy';
        const rank = document.createElement('small');
        rank.textContent = '#' + (index + 1) + ' FAVORITE';
        const name = document.createElement('b');
        const detail = document.createElement('small');
        copy.append(rank, name, detail);
        preview.append(art, copy);
        const select = document.createElement('select');
        select.className = 'field';
        select.setAttribute('aria-label', title + ' slot ' + (index + 1));
        select.add(new Option('＋ Add slot #' + (index + 1), ''));
        choices[category].forEach((item) =>
          select.add(new Option(labels[category](item), String(item.id))),
        );
        select.value = selected[index] || '';
        const updatePreview = () => {
          const item = choices[category].find((entry) => String(entry.id) === select.value);
          name.textContent = item ? item.title || item.name : 'Add a favorite';
          detail.textContent = item
            ? category === 'people'
              ? item.roles || item.role || 'Film person'
              : item.year || (category === 'series' ? 'Series' : 'Movie')
            : 'Choose from your archive';
          const imageUrl = item
            ? safeImage(
                category === 'people'
                  ? item.photo || item.photoUrl || item.imageUrl
                  : item.poster || item.posterUrl || item.posterURL,
              )
            : '';
          art.replaceChildren();
          art.textContent = initials(item ? item.title || item.name : '＋');
          if (imageUrl) {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.alt = '';
            img.onerror = () => {
              img.remove();
              art.textContent = initials(item.title || item.name);
            };
            art.replaceChildren(img);
          }
          slot.classList.toggle('is-filled', Boolean(item));
        };
        updatePreview();
        select.onchange = () => {
          const values = [...slots.querySelectorAll('select')]
            .map((entry) => entry.value)
            .filter(Boolean);
          if (new Set(values).size !== values.length) {
            toast('Choose a different favorite for each slot.');
            select.value = '';
            return;
          }
          profile().favoritesByType = { ...(profile().favoritesByType || {}), [category]: values };
          save();
          count.textContent = values.length + '/3 filled';
          updatePreview();
        };
        slot.append(preview, select);
        slots.append(slot);
      }
      count.textContent = selected.length + '/3 filled';
      group.append(head, slots);
      favoritesRoot.append(group);
    }

    document.querySelectorAll('[data-md-account-tab]').forEach((tabButton) => {
      tabButton.classList.toggle('active', tabButton.dataset.mdAccountTab === tab);
      tabButton.onclick = () => showAccountDetails(tabButton.dataset.mdAccountTab);
    });
    document.querySelectorAll('[data-md-account-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.mdAccountPanel !== tab;
    });
    document.getElementById('mdAccountEditProfile').onclick = () => showProfile('profile');
    const passwordForm = document.getElementById('mdPasswordForm');
    passwordForm.querySelectorAll('input[type="password"]').forEach((input) => {
      const control = document.createElement('span');
      control.className = 'md-password-control';
      input.before(control);
      control.append(input);

      const peek = document.createElement('button');
      peek.type = 'button';
      peek.className = 'md-password-peek';
      const eyeIcon = (hidden) =>
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle>' +
        (hidden ? '' : '<path d="m3 3 18 18"></path>') +
        '</svg>';
      peek.innerHTML = eyeIcon(true);
      peek.setAttribute('aria-label', 'Show password');
      peek.title = 'Show password';
      peek.onclick = () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        peek.innerHTML = eyeIcon(!show);
        peek.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        peek.title = show ? 'Hide password' : 'Show password';
      };
      control.append(peek);
    });
    passwordForm.onsubmit = async (event) => {
      event.preventDefault();
      const message = document.getElementById('mdPasswordMessage');
      const currentPassword = passwordForm.elements.currentPassword.value;
      const newPassword = passwordForm.elements.newPassword.value;
      if (newPassword !== passwordForm.elements.confirmPassword.value) {
        message.textContent = 'The new passwords do not match.';
        return;
      }
      if (!button.dataset.cloudUsername) {
        message.textContent = 'Sign in to a cloud account to change its password.';
        return;
      }
      const submit = passwordForm.querySelector('[type="submit"]');
      submit.disabled = true;
      message.textContent = 'Updating password…';
      try {
        await window.MovieCloudAccount.changePassword(currentPassword, newPassword);
        passwordForm.reset();
        message.textContent = 'Password updated.';
      } catch (error) {
        message.textContent = error.message || 'Could not update password.';
      } finally {
        submit.disabled = false;
      }
    };
    document.getElementById('mdAccountManageCloud').onclick = () => oldAccountButton?.click();
    document.getElementById('mdAccountSync').onclick = () => {
      closeModal();
      oldAccountButton?.click();
      setTimeout(() => document.getElementById('ca-sync')?.click(), 0);
    };
    document.getElementById('mdAccountExport').onclick = () => window.exportData();
    document.getElementById('mdAccountImport').onclick = () =>
      document.getElementById('mdAccountImportFile').click();
    document.getElementById('mdAccountImportFile').onchange = (event) => {
      if (!event.currentTarget.files?.[0]) return;
      closeModal();
      window.importData({ target: { files: event.currentTarget.files, value: '' } });
    };
    document.getElementById('mdAccountTools').onclick = () => {
      closeModal();
      window.openMovieDiaryHub('guide');
    };
  }

  function favoriteOptions() {
    return [
      ...(db.movies || []).map((movie) => ({
        value: 'movie:' + movie.id,
        label: '🎬 ' + movie.title + (movie.year ? ' (' + movie.year + ')' : ''),
      })),
      ...(db.people || []).map((person) => ({
        value: 'person:' + person.id,
        label: '🎭 ' + person.name,
      })),
    ];
  }

  function fillFavoriteSelects() {
    const saved = profile();
    const values = Array.isArray(saved.favorites) ? saved.favorites.slice(0, 3) : [];
    document.querySelectorAll('.md-profile-favorite').forEach((select, index) => {
      select.replaceChildren(new Option('Choose a film or film person', ''));
      favoriteOptions().forEach((item) => select.add(new Option(item.label, item.value)));
      select.value = values[index] || '';
    });
  }

  function showProfile(tab = 'profile') {
    const saved = profile();
    const counts = statCounts();
    modal(
      '<div class="modalhead md-profile-head"><div><span class="eyebrow">YOUR MOVIE DIARY</span><h2>Edit profile</h2></div><button class="btn small md-profile-close" type="button" aria-label="Close profile">✕</button></div>' +
        '<div class="modalbody md-profile-body">' +
        '<div class="md-profile-hero"><div class="md-profile-avatar-large" id="mdProfileAvatarLarge"></div><div class="md-profile-identity"><span class="eyebrow">DIARY MEMBER</span><h3 id="mdProfileHeading"></h3><p id="mdProfileBioPreview"></p></div><div class="md-profile-stats"><span><b>' +
        counts.films +
        '</b> films</span><span><b>' +
        counts.watched +
        '</b> watched</span><span><b>' +
        counts.playlists +
        '</b> playlists</span></div></div>' +
        '<nav class="md-profile-tabs" aria-label="Profile sections"><button type="button" data-md-profile-tab="profile">🎨 Profile</button><button type="button" data-md-profile-tab="settings">⚙ Settings</button><button type="button" data-md-profile-tab="account">☁ Account &amp; data</button></nav>' +
        '<section class="md-profile-panel" data-md-profile-panel="profile"><div class="md-profile-section-heading"><div><h3>About you</h3><p>Make this diary feel like yours.</p></div></div><label>Display name<input class="field" id="mdProfileName" maxlength="40" placeholder="Movie Lover"></label><label>Short bio<input class="field" id="mdProfileBio" maxlength="120" placeholder="Curating films, one story at a time"></label><label>Profile photo URL <span class="md-profile-optional">(optional)</span><input class="field" id="mdProfileAvatarUrl" type="url" placeholder="https://example.com/photo.jpg"></label><div class="md-profile-upload-row"><input type="file" id="mdProfileAvatarFile" accept="image/png,image/jpeg,image/webp" hidden><button type="button" class="btn" id="mdProfileChooseAvatar">📁 Upload photo</button><span class="md-profile-optional">PNG, JPG, or WebP up to 512 KB</span></div><div class="md-profile-section-heading md-profile-favorite-heading"><div><h3>Your top favorites</h3><p>Pin up to three films or Film People from your archive.</p></div></div><div class="md-profile-favorites"><label>Favorite 1<select class="field md-profile-favorite"></select></label><label>Favorite 2<select class="field md-profile-favorite"></select></label><label>Favorite 3<select class="field md-profile-favorite"></select></label></div><div class="md-profile-actions"><span class="md-profile-save-note">Saved with your diary archive</span><button type="button" class="btn primary" id="mdProfileSave">Save profile</button></div></section>' +
        '<section class="md-profile-panel" data-md-profile-panel="settings" hidden><div class="md-profile-section-heading"><div><h3>Diary settings</h3><p>Choose the look and detail layout for this device.</p></div></div><div class="md-profile-action-list"><button type="button" id="mdProfileTools"><span>📖</span><span><b>Guide &amp; display settings</b><small>Read the guide or change theme and film detail mode</small></span><span>↗</span></button></div></section>' +
        '<section class="md-profile-panel" data-md-profile-panel="account" hidden><div class="md-profile-section-heading"><div><h3>Account &amp; data</h3><p>Sync your archive, move it between devices, or keep a backup.</p></div></div><div class="md-profile-account-summary"><span class="md-profile-account-icon">☁</span><div><b id="mdProfileAccountState"></b><small id="mdProfileAccountName"></small></div><button type="button" class="btn" id="mdProfileCloudAccount">Manage account</button></div><div class="md-profile-action-list"><button type="button" id="mdProfileSync"><span>↻</span><span><b>Sync now</b><small>Save and fetch the latest cloud archive</small></span><span>↗</span></button><button type="button" id="mdProfileExport"><span>⇩</span><span><b>Export archive</b><small>Download a JSON backup</small></span><span>↗</span></button><button type="button" id="mdProfileImport"><span>⇧</span><span><b>Import archive</b><small>Restore a JSON backup</small></span><span>↗</span></button></div><input type="file" id="mdProfileImportFile" accept="application/json,.json" hidden><p class="md-profile-storage-note" id="mdProfileStorageNote"></p></section>' +
        '</div>',
    );

    document.querySelector('#overlay .modal')?.classList.add('md-profile-modal');

    const heading = document.getElementById('mdProfileHeading');
    const largeAvatar = document.getElementById('mdProfileAvatarLarge');
    const displayName = saved.displayName || '';
    heading.textContent = displayName || 'Movie Lover';
    document.getElementById('mdProfileBioPreview').textContent =
      saved.bio || 'Your personal corner for the stories you love.';
    const imageUrl = safeImage(saved.avatarUrl);
    if (imageUrl) {
      const img = document.createElement('img');
      img.src = imageUrl;
      img.alt = '';
      img.onerror = () => {
        img.remove();
        largeAvatar.textContent = initials(displayName);
      };
      largeAvatar.append(img);
    } else largeAvatar.textContent = initials(displayName);

    document.getElementById('mdProfileName').value = displayName;
    document.getElementById('mdProfileBio').value = saved.bio || '';
    document.getElementById('mdProfileAvatarUrl').value = saved.avatarUrl || '';
    fillFavoriteSelects();
    let pendingAvatarImage = '';
    document.getElementById('mdProfileChooseAvatar').onclick = () =>
      document.getElementById('mdProfileAvatarFile').click();
    document.getElementById('mdProfileAvatarFile').onchange = (event) => {
      const file = event.currentTarget.files?.[0];
      if (!file) return;
      if (
        !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
        file.size > 512 * 1024
      ) {
        toast('Choose a PNG, JPG, or WebP image up to 512 KB.');
        event.currentTarget.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        pendingAvatarImage = String(reader.result || '');
        document.getElementById('mdProfileAvatarUrl').value = '';
        const preview = document.getElementById('mdProfileAvatarLarge');
        const img = document.createElement('img');
        img.src = pendingAvatarImage;
        img.alt = '';
        preview.replaceChildren(img);
      };
      reader.readAsDataURL(file);
    };

    const accountState = '☁ ' + (button.dataset.cloudStatus || 'Guest');
    document.getElementById('mdProfileAccountState').textContent = accountState;
    document.getElementById('mdProfileAccountName').textContent = button.dataset.cloudUsername
      ? 'Cloud account · ' + button.dataset.cloudUsername
      : 'Your archive is saved on this device';
    document.getElementById('mdProfileStorageNote').textContent =
      'Your profile and favorites are included in the archive backup and cloud sync.';

    document.querySelector('.md-profile-close').onclick = closeModal;
    document.querySelectorAll('[data-md-profile-tab]').forEach((tabButton) => {
      tabButton.classList.toggle('active', tabButton.dataset.mdProfileTab === tab);
      tabButton.onclick = () => showProfile(tabButton.dataset.mdProfileTab);
    });
    document.querySelectorAll('[data-md-profile-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.mdProfilePanel !== tab;
    });

    document.getElementById('mdProfileSave').onclick = () => {
      const nextName = document.getElementById('mdProfileName').value.trim();
      const avatarUrl = document.getElementById('mdProfileAvatarUrl').value.trim();
      if (avatarUrl && !safeImage(avatarUrl)) {
        toast('Enter a valid http or https profile photo URL.');
        return;
      }
      const favorites = [...document.querySelectorAll('.md-profile-favorite')]
        .map((select) => select.value)
        .filter(Boolean);
      if (new Set(favorites).size !== favorites.length) {
        toast('Choose a different favorite for each slot.');
        return;
      }
      Object.assign(profile(), {
        displayName: nextName,
        bio: document.getElementById('mdProfileBio').value.trim(),
        avatarUrl: pendingAvatarImage || avatarUrl,
        favorites,
      });
      save();
      refreshNavbar();
      closeModal();
      toast('Profile saved');
    };
    document.getElementById('mdProfileTools').onclick = () => {
      closeModal();
      window.openMovieDiaryHub('guide');
    };
    document.getElementById('mdProfileCloudAccount').onclick = () => {
      closeModal();
      oldAccountButton?.click();
    };
    document.getElementById('mdProfileSync').onclick = () => {
      closeModal();
      oldAccountButton?.click();
      setTimeout(() => document.getElementById('ca-sync')?.click(), 0);
    };
    document.getElementById('mdProfileExport').onclick = () => window.exportData();
    document.getElementById('mdProfileImport').onclick = () =>
      document.getElementById('mdProfileImportFile').click();
    document.getElementById('mdProfileImportFile').onchange = (event) => {
      const input = event.currentTarget;
      if (input.files?.[0]) {
        closeModal();
        window.importData({ target: { files: input.files, value: '' } });
      }
    };
    refreshNavbar();
  }

  // A single navbar entry groups the help guide and per-device display preferences.
  function openMovieDiaryHub(tab = 'guide') {
    const guideGroups = [
      {
        title: 'Build your film archive',
        icon: '🎬',
        entries: [
          [
            'Add films manually or with TMDB',
            'Use Add a film, then choose manual entry or TMDB search. TMDB can fill film details and credits; review the fields before saving.',
          ],
          [
            'Movies, series, and release tracking',
            'Movies use runtime in minutes. Series can be ongoing or completed, track episode progress, and keep up to two upcoming episode dates. Upcoming films can include their release date.',
          ],
          [
            'Keep the details you care about',
            'Add multiple genres, studios, cast names and character roles, poster URLs, story recaps, personal reviews, and an optional favorite quote with its speaker. Unrated films are fine.',
          ],
        ],
      },
      {
        title: 'Log watches and memories',
        icon: '📓',
        entries: [
          [
            'Record a watch session',
            'Open a film and log its watch date, rating, notes, and rewatch status. Series sessions can record episode progress and calculate watched runtime.',
          ],
          [
            'Write recaps and reviews',
            'Save one overall recap or add series recaps by episode. Long recaps and personal reviews stay inside bounded scroll areas in film details.',
          ],
          [
            'Save favorite clips',
            'Add a clip from the Favorite Clips section or a film detail. Pick a watched film, add a title and optional description, then paste a YouTube or direct video URL. Some YouTube videos block embedded playback; use Open on YouTube when that happens.',
          ],
        ],
      },
      {
        title: 'Find, browse, and discover',
        icon: '🔎',
        entries: [
          [
            'Search your archive',
            'Use the navbar search for films, cast, and playlists. Collection pages also have filters for status, type, genre, year, and sorting.',
          ],
          [
            'Film People and characters',
            'Add people manually or import their TMDB filmography. Credits linked to your watched films open those film details; other credits are marked not watched. Link cast to character profiles and add character story notes.',
          ],
          [
            'For you, statistics, and calendar',
            'For you recommends from your own archive. Statistics summarize viewing patterns, ratings, and genres. Calendar views can switch dates and open a day to see its watch sessions.',
          ],
          [
            'Browse large collections',
            'Long film, clip, and playlist lists show a limited set at a time; use the arrows to move through the rest.',
          ],
        ],
      },
      {
        title: 'Curate and share',
        icon: '🗂️',
        entries: [
          [
            'Make playlists',
            'Create a collection, add watched films from your archive, and reorder the lineup by dragging or using the available controls.',
          ],
          [
            'Style and export a playlist',
            'Choose a background color or image URL. Export image asks for the name to print on the share card and saves a picture of the playlist.',
          ],
          [
            'Favorites and profiles',
            'Mark films as favorites. Your profile can store a display name, photo, and bio; Account details has separate top-three showcases for movies, series, and Film People.',
          ],
        ],
      },
      {
        title: 'Account, sync, and preferences',
        icon: '☁️',
        entries: [
          [
            'Guest or cloud account',
            'Guest mode keeps the archive on this browser. A cloud account can sync it between devices. Use Sync now after signing in, and merge a guest archive when you want to bring local data into the account.',
          ],
          [
            'Back up your data',
            'Export archive downloads a JSON backup; Import restores a backup and replaces the active archive after confirmation. Keep a recent backup before clearing browser data.',
          ],
          [
            'Password and security',
            'Account details contains cloud password controls. Password changes require the current password and sign out other devices.',
          ],
          [
            'Choose the look you want',
            'Open Guide & Settings in the navbar to switch Light/Dark theme and choose the classic film detail layout or book pages. These preferences are saved on this device.',
          ],
        ],
      },
    ];
    const guideHtml = guideGroups
      .map(
        (group) =>
          '<section class="md-hub-guide-group"><h3><span>' +
          group.icon +
          '</span>' +
          group.title +
          '</h3><div class="md-hub-guide-cards">' +
          group.entries
            .map((entry) => '<article><h4>' + entry[0] + '</h4><p>' + entry[1] + '</p></article>')
            .join('') +
          '</div></section>',
      )
      .join('');
    const currentTheme =
      localStorage.getItem('movie-diary-theme') || document.body.dataset.theme || 'light';
    const currentDetail = localStorage.getItem('movie-diary-detail-mode') || 'book';
    modal(
      '<div class="modalhead md-hub-head"><div><span class="eyebrow">MOVIE DIARY</span><h2>Guide &amp; Settings</h2></div><button type="button" class="btn small" id="mdHubClose" aria-label="Close guide and settings">✕</button></div><div class="md-hub-body"><nav class="md-hub-tabs" aria-label="Guide and settings"><button type="button" data-md-hub-tab="guide">📖 How to use</button><button type="button" data-md-hub-tab="settings">⚙ Display settings</button></nav><section class="md-hub-panel md-hub-guide" data-md-hub-panel="guide"><p class="md-hub-intro">A guide to the current Movie Diary features, grouped by what you want to do.</p>' +
        guideHtml +
        '</section><section class="md-hub-panel md-hub-settings" data-md-hub-panel="settings" hidden><p class="md-hub-intro">These choices apply to this device and can be changed any time.</p><section class="md-hub-setting-group"><div><h3>Color theme</h3><p>Choose a light scrapbook or a dark cinema look.</p></div><div class="md-hub-setting-choices"><button type="button" data-setting-theme="light" class="' +
        (currentTheme === 'light' ? 'selected' : '') +
        '">☀ Light</button><button type="button" data-setting-theme="dark" class="' +
        (currentTheme === 'dark' ? 'selected' : '') +
        '">☾ Dark</button></div></section><section class="md-hub-setting-group"><div><h3>Film detail layout</h3><p>Choose how a film opens from your archive.</p></div><div class="md-hub-setting-choices"><button type="button" data-setting-detail="classic" class="' +
        (currentDetail === 'classic' ? 'selected' : '') +
        '">▤ Classic details</button><button type="button" data-setting-detail="book" class="' +
        (currentDetail === 'book' ? 'selected' : '') +
        '">📖 Book pages</button></div></section><div class="md-hub-settings-note">Theme and detail layout are stored separately on each device.</div></section></div>',
    );
    document.querySelector('#overlay .modal')?.classList.add('md-guide-settings-modal');
    document.getElementById('mdHubClose').onclick = closeModal;
    const selectTab = (nextTab) => {
      document.querySelectorAll('[data-md-hub-tab]').forEach((control) => {
        control.classList.toggle('active', control.dataset.mdHubTab === nextTab);
      });
      document.querySelectorAll('[data-md-hub-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.mdHubPanel !== nextTab;
      });
    };
    document.querySelectorAll('[data-md-hub-tab]').forEach((control) => {
      control.onclick = () => selectTab(control.dataset.mdHubTab);
    });
    document.querySelectorAll('[data-setting-theme]').forEach((control) => {
      control.onclick = () => window.setMovieDiaryTheme(control.dataset.settingTheme);
    });
    document.querySelectorAll('[data-setting-detail]').forEach((control) => {
      control.onclick = () => window.setMovieDiaryDetailMode(control.dataset.settingDetail);
    });
    selectTab(tab);
  }

  const priorSave = window.save;
  if (typeof priorSave === 'function') {
    window.save = function () {
      const result = priorSave.apply(this, arguments);
      refreshNavbar();
      return result;
    };
  }
  window.openMovieDiaryHub = openMovieDiaryHub;
  window.openMovieDiarySettings = () => openMovieDiaryHub('settings');
  window.showHowTo = () => openMovieDiaryHub('guide');
  guideSettingsButton.onclick = () => openMovieDiaryHub('guide');
  button.onclick = chooseProfileView;
  refreshNavbar();
})();
