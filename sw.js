// Preprost service worker: aplikacija se naloži tudi brez povezave.
// Ob vsaki spremembi datotek povečaj VERSION.
const VERSION = 'v1';
const CACHE = 'skener-hranil-' + VERSION;
const SHELL = ['/', '/index.html', '/style.css', '/app.js', '/zxing/reader.js', '/zxing/zxing_reader.wasm', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('skener-hranil-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Lastne datoteke: najprej iz predpomnilnika, v ozadju osveži. Open Food Facts gre vedno na splet.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
