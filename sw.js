// Network first, so updates arrive; the saved copy is used when offline.
const CACHE = 'brahmacharya-v10';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'logic.js', 'book.js', 'speech.js', 'timer.js', 'panchang.js', ...Array.from({ length: 33 }, (_, i) => `book/hi/${String(i + 1).padStart(2, '0')}.txt`), ...Array.from({ length: 33 }, (_, i) => `book/${String(i + 1).padStart(2, '0')}.txt`), 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', (event) => {
  // `reload` skips the browser's own cache, which may still hold the previous version.
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// Remove earlier versions, so they are never served again.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    // `no-cache` asks the server whether the file has changed instead of trusting an older copy.
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.open(CACHE).then((cache) => cache.match(event.request))),
  );
});
