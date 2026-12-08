// TORMAT · Service Worker
// Hält die App-Dateien und Bibliotheken auf dem Gerät, damit TORMAT auch ohne Empfang startet.
// Kundendaten werden hier NICHT gespeichert (die liegen in Supabase und im lokalen Zwischenspeicher der App).
// Bei jeder neuen Version VERSION hochzählen.
const VERSION = 'tormat-v3';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/store.js', 'js/demo.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-180.png'];
const LIBS = /^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === self.location.origin) {
    // Netz zuerst, damit Updates ankommen; offline aus dem Speicher.
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
  } else if (LIBS.test(u.hostname)) {
    // Bibliotheken und Schriften: aus dem Speicher, im Hintergrund auffrischen.
    e.respondWith(caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
  // Alles andere (Supabase, Links) geht direkt ins Netz.
});
