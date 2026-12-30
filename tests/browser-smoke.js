const { chromium } = require('playwright-core');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/cloud') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ configured: false, user: null }));
  }
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function main() {
  const executablePath =
    process.env.CHROME_PATH ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find(fs.existsSync);
  if (!executablePath) throw Error('Set CHROME_PATH to a Chromium executable.');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 850 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript(() => {
        localStorage.setItem('movie-diary-storage-mode', 'guest');
        localStorage.setItem(
          'movie-diary-v1',
          JSON.stringify({ movies: [], logs: [], playlists: [], people: [], characters: [] }),
        );
      });
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
      });
      await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'load' });
      await page.locator('#mdUserProfileButton').waitFor();
      assert.equal(await page.locator('.topactions .howto-btn').count(), 0);
      assert.equal(await page.locator('.topactions .settings-btn').count(), 0);
      await page.locator('#mdUserProfileButton').click();
      await page.locator('.md-profile-modal').waitFor();
      assert.equal(await page.locator('.md-profile-panel').count(), 3);
      await page.locator('#mdProfileName').fill('Test Diary');
      await page.locator('#mdProfileBio').fill('A profile smoke test');
      await page.locator('#mdProfileSave').click();
      assert.equal(await page.evaluate(() => db.userProfile.displayName), 'Test Diary');
      assert.equal(
        await page.locator('#mdUserProfileButton .md-user-profile-label').textContent(),
        'Test Diary',
      );
      await page.evaluate(() => window.openMovie());
      const select = page.locator('.tmdb-studio-search select');
      await select.waitFor();
      const style = await select.evaluate((el) => {
        const css = getComputedStyle(el);
        return {
          appearance: css.appearance,
          padding: parseInt(css.paddingRight),
          position: css.backgroundPosition,
        };
      });
      assert.equal(style.appearance, 'none');
      assert.ok(style.padding >= 32);
      assert.match(style.position, /12px/);
      await page.evaluate(() => {
        void window.MovieDialogs.addFilm('Dune', '/favicon.png');
      });
      await page.locator('.md-dialog-art--film').waitFor();
      await page.locator('.swal2-cancel').click();
      await page.evaluate(() => {
        void window.MovieDialogs.addPerson('Jennifer Lawrence', '');
      });
      await page.locator('.md-dialog-art--person').waitFor();
      await page.locator('.swal2-cancel').click();
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Browser smoke passed at width ' + width);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch((error) => {
  console.error(error);
  server.close();
  process.exitCode = 1;
});
