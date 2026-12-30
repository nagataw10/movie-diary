const test = require('node:test'),
  assert = require('node:assert/strict'),
  vm = require('node:vm'),
  fs = require('node:fs');
const merge = require('../archive-merge');
const source = fs.readFileSync(require.resolve('../cloud-studio.js'), 'utf8');
const fresh = () => ({ movies: [], logs: [], playlists: [], people: [], characters: [] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn) {
  for (let i = 0; i < 150; i++) {
    if (fn()) return;
    await sleep(10);
  }
  throw Error('Timed out waiting for sync');
}
function device(server) {
  const storage = new Map([['movie-diary-storage-mode', 'cloud']]),
    nodes = new Map(),
    events = {};
  let modalOpen = false;
  const node = (id) => {
    if (!nodes.has(id))
      nodes.set(id, {
        id,
        disabled: false,
        textContent: '',
        title: '',
        setAttribute() {},
        onclick: null,
      });
    return nodes.get(id);
  };
  const actions = {
    prepend(n) {
      nodes.set(n.id, n);
    },
  };
  const document = {
    hidden: false,
    querySelector(sel) {
      if (sel === '.topactions') return actions;
      if (sel === '#overlay .modal') return modalOpen ? {} : null;
      if (sel === '.ca-email' || sel === '.ca-close' || sel === '.brandtag') return node(sel);
      return null;
    },
    getElementById: (id) => nodes.get(id) || null,
    createElement: () => ({ setAttribute() {} }),
    addEventListener() {},
  };
  const localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  };
  const fetch = async (_url, options) => {
    const body = options.body ? JSON.parse(options.body) : {},
      action = body.action || 'status';
    let result;
    if (action === 'status')
      result = { configured: true, user: { id: 'user', username: 'tester' } };
    else if (action === 'load') result = { row: structuredClone(server.row) };
    else if (action === 'save') {
      const revision = server.row?.revision ?? null;
      if (body.revision !== revision)
        return {
          ok: false,
          status: 409,
          json: async () => ({ code: 'conflict', error: 'Conflict' }),
        };
      server.row = { revision: (revision || 0) + 1, archive: structuredClone(body.archive) };
      result = { revision: server.row.revision };
    }
    return { ok: true, status: 200, json: async () => result };
  };
  const context = vm.createContext({
    document,
    localStorage,
    fetch,
    MovieArchiveMerge: merge,
    MovieDialogs: { confirm: async () => false },
    db: fresh(),
    fresh,
    save() {},
    clearWebsiteData() {},
    render() {},
    toast() {},
    exportData() {},
    modal(html) {
      modalOpen = true;
      for (const m of html.matchAll(/id="([^"]+)"/g)) node(m[1]);
    },
    closeModal() {
      modalOpen = false;
    },
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    Date,
    JSON,
    Promise,
    addEventListener: (name, fn) => {
      events[name] = fn;
    },
  });
  context.window = context;
  vm.runInContext(source, context);
  return { context, node, events, open: () => node('cloudAccountBtn').onclick() };
}
test('manual sync pulls another device’s saved changes even with the account modal open', async () => {
  const server = { row: { revision: 1, archive: fresh() } },
    phone = device(server),
    pc = device(server);
  await until(
    () =>
      phone.node('cloudAccountBtn').textContent.includes('Synced') &&
      pc.node('cloudAccountBtn').textContent.includes('Synced'),
  );
  phone.context.db.movies.push({ id: 'm1', title: 'Dune' });
  phone.context.save();
  await phone.open();
  await phone.node('ca-sync').onclick();
  assert.equal(server.row.archive.movies[0].title, 'Dune');
  assert.equal(pc.context.db.movies.length, 0);
  await pc.open();
  await pc.node('ca-sync').onclick();
  assert.equal(pc.context.db.movies[0].title, 'Dune');
  assert.match(pc.node('cloudAccountBtn').textContent, /Synced/);
});
