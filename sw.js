const PREFIX = 'exercise-timer-';
const CACHE = PREFIX + 'v1.91';
const ROOT = new URL('./', self.location.href);
const SHELL = ['index.html','manifest.webmanifest','manifest-v186.webmanifest','pwa.js','sortable.min.js','icon-v189-192.png','icon-v191-192.png','icon-v191-512.png','favicon-v190.png'];
const URLS = SHELL.map(path => new URL(path, ROOT).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(URLS.map(url => new Request(url, {cache: 'reload'})))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;

  if (request.mode === 'navigate' && (url.pathname === ROOT.pathname || url.pathname === new URL('index.html', ROOT).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // Always serve the complete, consistent installed app version until the next
      // worker activates; ongoing workouts are never interrupted by an update.
      return (await cache.match(URLS[0])) || fetch(request);
    })());
    return;
  }
  if (URLS.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});