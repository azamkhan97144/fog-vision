// Service worker: keeps a copy of the app's own files (the "shell") on the device, so the app
// opens fast and works without a connection. It only ever stores the app's files: camera frames
// never pass through it (they are not network requests), and nothing is sent anywhere.
//
// The shell is the page plus every file it links to. Vite gives the JS and CSS new hashed names
// on each build, so instead of a fixed list the files are read from the page itself.
//
// Updates: the stored page is shown at once (fast, and it works offline); meanwhile the latest
// one is fetched and stored for next time. So a new version appears on the launch after.
// Only this app's own GET requests are handled; anything else goes to the network as usual.

const CACHE = 'fogvision-v1'; // change when this file's caching changes, to drop old caches
const ROOT = new URL('./', location).href; // the app's address, e.g. .../fog-vision/
const PAGE_ALIASES = [ROOT, `${ROOT}index.html`];

self.addEventListener('install', (event) => {
  event.waitUntil(storeLatestShell());
  self.skipWaiting(); // nothing to hand over from an older worker: start straight away
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
    await self.clients.claim(); // also serve the page that just installed it, from now on
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(ROOT)) return; // not ours: the browser handles it

  if (request.mode === 'navigate' && PAGE_ALIASES.includes(withoutQuery(request.url))) {
    event.respondWith((async () => (await caches.match(ROOT)) ?? fetch(request))());
    // Offline, or the update failed: the stored shell stays, and is tried again next launch.
    event.waitUntil(storeLatestShell().catch(() => {}));
    return;
  }

  // Stored copy if there is one, else the network. Files not in the shell aren't stored.
  event.respondWith((async () => (await caches.match(request)) ?? fetch(request))());
});

// Fetches the page and the files it links to, then replaces the stored shell with them.
// The page is stored last, so it never points to files that aren't stored; if anything fails,
// the old shell stays as it was.
async function storeLatestShell() {
  const response = await fetch(ROOT, { cache: 'no-cache' }); // ask the server, not the browser's cache
  if (!response.ok) throw new Error(`page: HTTP ${response.status}`);
  const files = linkedFiles(await response.clone().text());
  const cache = await caches.open(CACHE);
  // The page on screen may be the version being replaced, still loading its files, and the
  // host has deleted them. So that version's files are kept until the next update.
  const previous = await cache.match(ROOT);
  const keep = new Set([ROOT, ...files, ...(previous ? linkedFiles(await previous.text()) : [])]);
  await cache.addAll(files.map((url) => new Request(url, { cache: 'no-cache' })));
  await cache.put(ROOT, response);
  for (const request of await cache.keys()) if (!keep.has(request.url)) await cache.delete(request); // older versions' files
}

// This app's files named in src="..." and href="..." of the page.
function linkedFiles(html) {
  const urls = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((match) => new URL(match[1], ROOT).href);
  return [...new Set(urls.filter((url) => url.startsWith(ROOT)))];
}

function withoutQuery(url) {
  const u = new URL(url);
  u.search = '';
  u.hash = '';
  return u.href;
}
