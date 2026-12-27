// Network first, so updates arrive; the saved copy is used when offline.
const CACHE = 'brahmacharya-v8';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'logic.js', 'book.js', 'speech.js', 'timer.js', 'panchang.js', ...Array.from({ length: 33 }, (_, i) => `book/hi/${String(i + 1).padStart(2, '0')}.txt`), ...Array.from({ length: 33 }, (_, i) => `book/${String(i + 1).padStart(2, '0')}.txt`), 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
