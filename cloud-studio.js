/* Tujuan modul
 * Mengatur akun cloud, cache lokal, serta proses menyimpan dan mengambil arsip.
 */
(function () {
  'use strict';
  const MODE = 'movie-diary-storage-mode',
    GUEST = 'movie-diary-v1',
    CACHE = 'movie-diary-cloud-cache:';
  const originalSave = save,
    originalClear = clearWebsiteData;
  let configured = false,
    active = null,
    timer = 0,
    writing = false,
    pulling = false,
    serial = 0,
    status = 'Guest',
    conflict = null,
    manualSync = false,
    lastSync = 0,
    syncIssue = '';
  const valid = (x) =>
    x && Array.isArray(x.movies) && Array.isArray(x.logs) && Array.isArray(x.playlists);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  // Melengkapi koleksi opsional agar arsip lama tetap bisa dibaca.
  function normalizeArchive(x) {
    return {
      ...x,
      movies: x.movies,
      logs: x.logs,
      playlists: x.playlists,
      people: Array.isArray(x.people) ? x.people : [],
      characters: Array.isArray(x.characters) ? x.characters : [],
    };
  }
  function readGuest() {
    try {
      const x = JSON.parse(localStorage.getItem(GUEST));
      return valid(x) ? normalizeArchive(x) : fresh();
    } catch {
      return fresh();
    }
  }
  function cacheRead(uid) {
    try {
      return JSON.parse(localStorage.getItem(CACHE + uid));
    } catch {
      return null;
    }
  }
  // Menyimpan salinan pemulihan lokal, termasuk perubahan yang belum terkirim.
  function cacheWrite() {
    if (!active) return;
    try {
      const record = { data: db, revision: active.revision, pending: active.pending };
      // Keep a merge base while there are unsynced edits, when browser storage permits.
      try {
        localStorage.setItem(
          CACHE + active.uid,
          JSON.stringify({
            ...record,
            base: active.pending ? active.base : undefined,
            attempt: active.pending ? active.attempt : undefined,
          }),
        );
      } catch {
        localStorage.setItem(CACHE + active.uid, JSON.stringify(record));
      }
    } catch {
      toast('Local recovery cache is full. Export a backup before closing this page.');
    }
  }
  function updateBadge() {
    const b = document.getElementById('cloudAccountBtn');
    if (b) {
      b.textContent = active ? '☁ ' + status : '☁ Account';
      b.title = active
        ? 'Cloud account: ' + active.username + ' · ' + status
        : 'Guest or cloud account';
      b.setAttribute('aria-label', b.title);
    }
    const profileButton = document.getElementById('mdUserProfileButton');
    if (profileButton) {
      profileButton.dataset.cloudStatus = active ? status : 'Guest';
      profileButton.dataset.cloudUsername = active ? active.username : '';
      profileButton.title =
        (profileButton.querySelector('.md-user-profile-label')?.textContent || 'Movie Lover') +
        ' · ' +
        profileButton.dataset.cloudStatus;
      profileButton.setAttribute('aria-label', 'Profile and account · ' + profileButton.dataset.cloudStatus);
    }
    const brand = document.querySelector('.brandtag');
    if (brand)
      brand.textContent = active
        ? 'A personal film archive · cloud account'
        : 'A personal film archive · saved on this device';
    const notice = document.querySelector('.sidebar .notice');
    if (notice)
      notice.textContent = active
        ? 'Your archive syncs to your account. Export a JSON backup regularly.'
        : 'Your diary stays in this browser on this device. Export a backup regularly; use Import to restore it.';
    const line = document.getElementById('cloudStatusLine');
    if (line)
      line.textContent =
        status +
        (syncIssue ? ' · ' + syncIssue : '') +
        (lastSync
          ? ' · Last checked ' +
            new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : '');
    window.refreshUserProfileNavbar?.();
  }
  function setStatus(s) {
    status = s;
    if (s === 'Synced') syncIssue = '';
    updateBadge();
  }
  function reportSyncIssue(error, saving = false) {
    syncIssue =
      error?.status === 413
        ? 'Archive exceeds the cloud size limit (3 MB). Export a backup.'
        : error?.status === 401
          ? 'Please sign in again.'
          : error?.status === 403
            ? 'The server rejected this request.'
            : error?.status >= 500
              ? 'Cloud storage is temporarily unavailable.' +
                (error.diagnostic ? ' (' + error.diagnostic + ')' : '')
              : error?.status
                ? 'Server response: ' + error.status + '.'
                : error?.message === 'Cloud service is unavailable.'
                  ? 'The cloud endpoint returned an unexpected response.'
                  : 'Could not reach the cloud service. Check your connection and retry.';
    setStatus(error?.status === 401 ? 'Sign in again' : saving ? 'Offline / unsaved' : 'Offline');
  }
  function schedule() {
    clearTimeout(timer);
    if (active && !conflict) timer = setTimeout(() => flush(), 800);
  }
  save = function () {
    if (!active) return originalSave();
    serial++;
    active.pending = true;
    cacheWrite();
    setStatus(conflict ? 'Conflict' : 'Saving…');
    schedule();
  };
  async function api(action, fields = {}) {
    const response = await fetch('/api/cloud' + (action === 'status' ? '?action=status' : ''), {
      method: action === 'status' ? 'GET' : 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      ...(action === 'status'
        ? {}
        : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, ...fields }),
          }),
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw Error('Cloud service is unavailable.');
    }
    if (!response.ok) {
      const error = Error(result.error || 'Cloud request failed.');
      error.code = result.code;
      error.status = response.status;
      error.diagnostic = result.diagnostic;
      throw error;
    }
    return result;
  }
  async function remoteRow(uid = active?.uid) {
    return (await api('load', { userId: uid })).row;
  }
  // Mengubah password akun cloud melalui sesi yang sedang aktif.
  window.MovieCloudAccount = {
    changePassword(currentPassword, newPassword) {
      if (!active) return Promise.reject(Error('Sign in to a cloud account first.'));
      return api('change-password', {
        userId: active.uid,
        currentPassword,
        newPassword,
      });
    },
  };
  // Mengirim snapshot arsip. Jika revisi berubah, coba gabungkan dengan versi cloud.
  async function flush() {
    clearTimeout(timer);
    if (!active || !active.pending || conflict || writing) return false;
    const owner = active,
      version = serial,
      snapshot = clone(db),
      revision = owner.revision;
    writing = true;
    owner.attempt = clone(snapshot);
    cacheWrite();
    setStatus('Saving…');
    try {
      const response = await api('save', { userId: owner.uid, archive: snapshot, revision });
      if (active !== owner) return false;
      owner.revision = Number(response.revision);
      owner.base = clone(snapshot);
      owner.attempt = null;
      owner.pending = serial !== version;
      if (!owner.pending) lastSync = Date.now();
      cacheWrite();
      setStatus(owner.pending ? 'Saving…' : 'Synced');
      return !owner.pending;
    } catch (error) {
      if (active === owner) {
        if (error.code === 'conflict') {
          try {
            const remote = (await remoteRow(owner.uid)) || { archive: fresh(), revision: null };
            if (active !== owner) return false;
            const remoteData = normalizeArchive(remote.archive);
            const merged =
              owner.attempt && MovieArchiveMerge.equal(owner.attempt, remoteData)
                ? db
                : MovieArchiveMerge.merge(owner.base, db, remoteData);
            owner.attempt = null;
            if (merged) {
              owner.revision = remote.revision === null ? null : Number(remote.revision);
              owner.base = clone(remoteData);
              const changed = !MovieArchiveMerge.equal(db, merged);
              db = normalizeArchive(merged);
              serial++;
              owner.pending = !MovieArchiveMerge.equal(db, remoteData);
              conflict = null;
              cacheWrite();
              setStatus(owner.pending ? 'Saving…' : 'Synced');
              if (changed) render();
              if (owner.pending) schedule();
              return !owner.pending;
            }
            conflict = remote;
            setStatus('Conflict');
          } catch (error) {
            reportSyncIssue(error, true);
          }
        } else reportSyncIssue(error, true);
        cacheWrite();
      }
      return false;
    } finally {
      writing = false;
      if (active === owner && owner.pending && serial !== version && !conflict) schedule();
    }
  }
  // Memuat arsip akun dan memulihkan perubahan lokal yang masih tertunda.
  async function activate(user, offerImport) {
    if (!user?.id || !configured) return;
    const uid = user.id;
    if (active?.uid === uid) return;
    const row = await remoteRow(uid);
    if (row && !valid(row.archive)) throw Error('Cloud archive has an unsupported format.');
    const cached = cacheRead(uid),
      rev = row ? Number(row.revision) : null;
    active = {
      uid,
      username: user.username,
      revision: rev,
      pending: false,
      base: clone(row ? normalizeArchive(row.archive) : fresh()),
    };
    conflict = null;
    if (cached?.pending && valid(cached.data)) {
      db = normalizeArchive(cached.data);
      active.pending = true;
      active.revision = cached.revision == null ? null : Number(cached.revision);
      active.base = cached.base
        ? normalizeArchive(cached.base)
        : active.revision === rev
          ? clone(active.base)
          : null;
      active.attempt = cached.attempt || null;
      if (active.revision !== rev) {
        const remote = row || { archive: fresh(), revision: null };
        const remoteData = normalizeArchive(remote.archive);
        const merged =
          MovieArchiveMerge.equal(db, remoteData) ||
          (active.attempt && MovieArchiveMerge.equal(active.attempt, remoteData))
            ? db
            : MovieArchiveMerge.merge(active.base, db, remoteData);
        if (merged) {
          db = normalizeArchive(merged);
          active.revision = rev;
          active.base = clone(normalizeArchive(remote.archive));
          active.attempt = null;
          active.pending = !MovieArchiveMerge.equal(db, active.base);
        } else conflict = remote;
      }
    } else db = row ? normalizeArchive(row.archive) : fresh();
    localStorage.setItem(MODE, 'cloud');
    cacheWrite();
    serial++;
    if (!conflict && !active.pending) lastSync = Date.now();
    setStatus(conflict ? 'Conflict' : active.pending ? 'Saving…' : 'Synced');
    render();
    closeModal();
    if (active.pending && !conflict) schedule();
    const guest = readGuest();
    if (offerImport && Object.values(guest).some((v) => Array.isArray(v) && v.length))
      offerGuestImport();
    else if (conflict) accountPanel();
  }
  // Mengambil perubahan perangkat lain ketika tidak ada perubahan lokal yang tertunda.
  async function refreshFromCloud(force = false) {
    if (
      !active ||
      writing ||
      pulling ||
      conflict ||
      (!force && (document.hidden || document.querySelector('#overlay .modal')))
    )
      return false;
    if (active.pending) {
      await flush();
      return false;
    }
    const owner = active,
      version = serial;
    pulling = true;
    try {
      const row = await remoteRow(owner.uid);
      if (
        active !== owner ||
        owner.pending ||
        serial !== version ||
        (!force && document.querySelector('#overlay .modal'))
      )
        return false;
      const revision = row ? Number(row.revision) : null;
      if (revision !== owner.revision && row && valid(row.archive)) {
        db = normalizeArchive(row.archive);
        owner.revision = revision;
        owner.base = clone(db);
        serial++;
        cacheWrite();
        render();
      }
      lastSync = Date.now();
      setStatus('Synced');
      return true;
    } catch (error) {
      if (active === owner) reportSyncIssue(error);
      return false;
    } finally {
      pulling = false;
    }
  }
  // Menunggu penyimpanan yang berjalan lalu menyinkronkan arsip secara manual.
  async function syncNow() {
    if (!active || manualSync) return;
    manualSync = true;
    const owner = active,
      button = document.getElementById('ca-sync');
    if (button) {
      button.disabled = true;
      button.textContent = 'Syncing…';
    }
    try {
      if (conflict) {
        accountPanel();
        return;
      }
      // A save may already be in flight when the user taps Sync.
      const deadline = Date.now() + 25000;
      while (active === owner && Date.now() < deadline) {
        if (writing || pulling) {
          await new Promise((r) => setTimeout(r, 100));
          continue;
        }
        if (conflict) {
          accountPanel();
          return;
        }
        if (owner.pending) {
          const saved = await flush();
          if (!saved && !writing && !conflict && status !== 'Saving…') break;
          continue;
        }
        const loaded = await refreshFromCloud(true);
        if (loaded && !owner.pending) {
          toast('Cloud archive is up to date');
          return;
        }
        if (!loaded && !owner.pending) break;
      }
      if (conflict) accountPanel();
      else
        toast(
          owner.pending
            ? 'Changes are still unsynced. Please retry.'
            : 'Could not refresh cloud archive. Please retry.',
        );
    } finally {
      manualSync = false;
      if (button?.isConnected) {
        button.disabled = false;
        button.textContent = 'Sync now';
      }
      updateBadge();
    }
  }
  function mergeArchives(target, source) {
    const out = clone(target);
    Object.entries(source).forEach(([key, value]) => {
      if (!Array.isArray(value)) return;
      if (!Array.isArray(out[key])) out[key] = [];
      const ids = new Set(out[key].map((x) => x?.id).filter(Boolean));
      value.forEach((item) => {
        if (item?.id && ids.has(item.id)) return;
        out[key].push(item);
        if (item?.id) ids.add(item.id);
      });
    });
    return out;
  }
  function offerGuestImport() {
    if (!active) return;
    const guest = readGuest();
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Archive migration</span><h2>Bring your guest archive?</h2></div><button class="btn small ca-close" type="button">✕</button></div>' +
        '<div class="modalbody"><p>Your browser has a guest archive. Merge it into this cloud account, or keep the archives separate.</p>' +
        '<p class="cardmeta">' +
        guest.movies.length +
        ' films · ' +
        guest.logs.length +
        ' watch entries · ' +
        guest.playlists.length +
        ' playlists</p>' +
        '<div class="modalfoot"><button class="btn ca-close">Keep separate</button><button class="btn primary" id="ca-merge">Merge guest archive</button></div></div>',
    );
    document.querySelectorAll('.ca-close').forEach((b) => (b.onclick = () => closeModal()));
    document.getElementById('ca-merge').onclick = () => {
      db = mergeArchives(db, guest);
      save();
      render();
      closeModal();
      toast('Guest archive merged');
    };
  }
  function guestMode() {
    localStorage.setItem(MODE, 'guest');
    setStatus('Guest');
    closeModal();
  }
  async function signOut() {
    if (!active) return;
    if (active.pending && !conflict) {
      await flush();
      if (writing) {
        toast('Saving is still in progress. Try again shortly.');
        return;
      }
    }
    if (
      active.pending &&
      !(await MovieDialogs.confirm(
        'Some changes are not synced. Export a backup first if needed. Sign out and discard this device’s unsynced cloud cache?',
      ))
    )
      return;
    if (writing) {
      toast('Saving is still in progress. Try again shortly.');
      return;
    }
    const uid = active.uid;
    try {
      await api('logout', { userId: active.uid });
    } catch (error) {
      if (error.status !== 401) {
        toast(error.message);
        return;
      }
    }
    clearTimeout(timer);
    active = null;
    conflict = null;
    localStorage.removeItem(CACHE + uid);
    localStorage.setItem(MODE, 'guest');
    db = readGuest();
    setStatus('Guest');
    closeModal();
    render();
    toast('Signed out. Guest archive restored.');
  }
  clearWebsiteData = async function () {
    if (!active) return originalClear();
    if (
      !(await MovieDialogs.confirm(
        'Clear this cloud archive? This removes its films, history, playlists, people and characters from your account. Export a backup first.',
      ))
    )
      return;
    db = fresh();
    save();
    closeModal();
    render();
    toast('Cloud archive cleared');
  };
  function accountPanel() {
    if (!active) return welcome();
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Cloud account</span><h2>Archive sync</h2></div><button class="btn small ca-close">✕</button></div>' +
        '<div class="modalbody ca-panel"><p class="ca-email"></p><p id="cloudStatusLine" class="ca-status"></p>' +
        '<div class="ca-actions"><button class="btn" id="ca-sync">Sync now</button><button class="btn" id="ca-import-guest">Merge guest archive</button>' +
        '<button class="btn" id="ca-export">Export JSON</button><button class="btn" id="ca-signout">Sign out</button></div>' +
        '<div id="ca-conflict"></div><p class="cardmeta">JSON import replaces the active archive after confirmation. Export always uses the active archive.</p></div>',
    );
    document.querySelector('.ca-email').textContent = active.username;
    document.querySelector('.ca-close').onclick = () => closeModal();
    document.getElementById('ca-sync').onclick = syncNow;
    document.getElementById('ca-import-guest').onclick = offerGuestImport;
    document.getElementById('ca-export').onclick = () => exportData();
    document.getElementById('ca-signout').onclick = signOut;
    if (conflict) {
      const box = document.getElementById('ca-conflict');
      box.innerHTML =
        '<p>Another device changed this archive. Choose which version to keep.</p><div class="ca-actions"><button class="btn" id="ca-remote">Use cloud version</button><button class="btn" id="ca-local">Keep this device’s version</button></div>';
      document.getElementById('ca-remote').onclick = async () => {
        if (
          !(await MovieDialogs.confirm(
            'Replace this device’s unsynced changes with the cloud version?',
          ))
        )
          return;
        try {
          const row = await remoteRow(active.uid);
          if (row && !valid(row.archive)) throw Error('Unsupported archive');
          db = row ? normalizeArchive(row.archive) : fresh();
          active.revision = row ? Number(row.revision) : null;
          active.base = clone(db);
          active.pending = false;
          conflict = null;
          cacheWrite();
          setStatus('Synced');
          closeModal();
          render();
        } catch (e) {
          toast(e.message || 'Could not load cloud archive');
        }
      };
      document.getElementById('ca-local').onclick = async () => {
        if (
          !(await MovieDialogs.confirm('Overwrite the cloud version with this device’s archive?'))
        )
          return;
        try {
          const row = await remoteRow(active.uid);
          active.revision = row ? Number(row.revision) : null;
          active.base = clone(row ? normalizeArchive(row.archive) : fresh());
          conflict = null;
          active.pending = true;
          cacheWrite();
          await flush();
          accountPanel();
        } catch (e) {
          toast(e.message || 'Could not sync');
        }
      };
    }
    updateBadge();
  }
  function welcome() {
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Movie Diary storage</span><h2>Choose your archive</h2></div><button class="btn small ca-close">✕</button></div>' +
        '<div class="modalbody ca-panel"><p>Continue with your browser archive or sign in to sync across devices.</p>' +
        '<div class="ca-actions"><button class="btn" id="ca-guest">Continue as guest</button><button class="btn primary" id="ca-login">Cloud account</button></div></div>',
    );
    document.querySelector('.ca-close').onclick = () => guestMode();
    document.getElementById('ca-guest').onclick = guestMode;
    document.getElementById('ca-login').onclick = () =>
      configured ? authPanel(false) : openAccount();
  }
  function showRecoveryCode(user, code) {
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Cloud account</span><h2>Save your recovery code</h2></div></div>' +
        '<div class="modalbody ca-panel"><p>Keep this code somewhere safe. You will need it to reset your password. It is shown only once.</p>' +
        '<input class="field ca-recovery-code" readonly aria-label="Recovery code"><div class="ca-actions">' +
        '<button class="btn" id="ca-copy-code">Copy code</button><button class="btn primary" id="ca-code-done">I saved it</button></div></div>',
    );
    const input = document.querySelector('.ca-recovery-code');
    input.value = code;
    document.getElementById('ca-copy-code').onclick = async () => {
      try {
        await navigator.clipboard.writeText(code);
        toast('Recovery code copied');
      } catch {
        input.select();
      }
    };
    document.getElementById('ca-code-done').onclick = async () => {
      try {
        await activate(user, true);
      } catch (error) {
        toast(error.message);
      }
    };
  }
  function authPanel(signup, recovery = false) {
    modal(
      '<div class="modalhead"><div><span class="eyebrow">Cloud account</span><h2>' +
        (recovery ? 'Recover account' : signup ? 'Create an account' : 'Sign in') +
        '</h2></div><button class="btn small ca-close">✕</button></div>' +
        '<form class="modalbody ca-panel" id="ca-auth">' +
        '<label>Username<input class="field" name="username" autocomplete="username" pattern="[A-Za-z0-9_]{3,32}" required></label>' +
        (recovery
          ? '<label>Recovery code<input class="field" name="recoveryCode" autocomplete="off" required></label>'
          : '') +
        '<label>Password<input class="field" name="password" type="password" autocomplete="' +
        (signup || recovery ? 'new-password' : 'current-password') +
        '" minlength="' +
        (signup || recovery ? '12' : '1') +
        '" maxlength="128" required></label>' +
        '<p class="ca-message" role="status"></p><div class="ca-actions"><button class="btn primary" type="submit">' +
        (recovery ? 'Reset password' : signup ? 'Create account' : 'Sign in') +
        '</button>' +
        '<button class="btn ca-switch" type="button">' +
        (signup || recovery ? 'Sign in' : 'Create account') +
        '</button>' +
        (!signup && !recovery
          ? '<button class="btn ca-reset" type="button">Forgot password</button>'
          : '') +
        '</div></form>',
    );
    document.querySelector('.ca-close').onclick = () => closeModal();
    document.querySelector('.ca-switch').onclick = () => authPanel(!signup && !recovery);
    document.querySelector('.ca-reset')?.addEventListener('click', () => authPanel(false, true));
    const form = document.getElementById('ca-auth'),
      msg = form.querySelector('.ca-message');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      msg.textContent = 'Please wait…';
      try {
        const result = await api(recovery ? 'recover' : signup ? 'register' : 'login', {
          username: form.elements.username.value.trim(),
          password: form.elements.password.value,
          ...(recovery ? { recoveryCode: form.elements.recoveryCode.value.trim() } : {}),
        });
        if (result.recoveryCode) showRecoveryCode(result.user, result.recoveryCode);
        else await activate(result.user, true);
      } catch (error) {
        msg.textContent = error.message || 'Unable to sign in.';
      } finally {
        submit.disabled = false;
      }
    };
  }
  async function openAccount() {
    if (active) return accountPanel();
    if (!configured) {
      modal(
        '<div class="modalhead"><h2>Cloud account</h2><button class="btn small ca-close">✕</button></div>' +
          '<div class="modalbody"><p>Cloud is not configured on this deployment yet. Guest mode and JSON backup remain available.</p></div>',
      );
      document.querySelector('.ca-close').onclick = () => closeModal();
      return;
    }
    welcome();
  }
  function addButton() {
    const actions = document.querySelector('.topactions');
    if (!actions || document.getElementById('cloudAccountBtn')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'cloudAccountBtn';
    b.className = 'btn ca-navbar';
    b.onclick = openAccount;
    actions.prepend(b);
    updateBadge();
  }
  async function init() {
    addButton();
    const restoring = localStorage.getItem(MODE) === 'cloud';
    if (restoring)
      modal('<div class="modalbody ca-panel" role="status">Restoring your cloud archive…</div>');
    try {
      const result = await api('status');
      configured = !!result.configured;
      if (!configured) {
        if (restoring) throw Error('Cloud is not configured.');
        return;
      }
      if (result.user && restoring) await activate(result.user, false);
      else if (restoring) {
        authPanel(false);
        document.querySelector('.ca-message').textContent =
          'Sign in again to restore your cloud archive.';
      }
    } catch (error) {
      if (restoring) {
        modal(
          '<div class="modalhead"><h2>Restore cloud archive</h2></div><div class="modalbody ca-panel"><p>Could not load your cloud archive. Your guest archive is unchanged.</p><div class="ca-actions"><button class="btn" id="ca-retry">Retry</button><button class="btn" id="ca-use-guest">Use guest</button></div></div>',
        );
        document.getElementById('ca-retry').onclick = () => location.reload();
        document.getElementById('ca-use-guest').onclick = guestMode;
      }
    } finally {
      if (
        !localStorage.getItem(MODE) &&
        !document.querySelector('#overlay .modal') &&
        !Object.values(readGuest()).some((v) => Array.isArray(v) && v.length)
      )
        welcome();
    }
  }
  window.addEventListener('online', () => {
    if (active?.pending && !conflict) schedule();
    else refreshFromCloud();
  });
  window.addEventListener('focus', () => refreshFromCloud());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshFromCloud();
  });
  setInterval(() => refreshFromCloud(), 30000);
  window.addEventListener('beforeunload', (e) => {
    if (active?.pending) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  init();
})();
