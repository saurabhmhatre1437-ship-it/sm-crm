// SM CRM app shell: keeps the app's own page and icons on the phone so it opens fast.
// The CRM itself (Google Apps Script) always loads live from the internet.
const CACHE = 'sm-crm-v2';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Network first, so updates show at once; the saved copy is used when offline.
  e.respondWith(
    fetch(e.request)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});

// Notifications from the CRM: new tasks, offers and enquiries.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) { }
  e.waitUntil(self.registration.showNotification(d.title || 'SM CRM', { body: d.body || 'Open the app to see what is new.', icon: 'icon-192.png', vibrate: [150, 80, 150] }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
