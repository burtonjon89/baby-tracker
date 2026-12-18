// Offline support: keeps the app's own files on the phone.
// Supabase traffic is left alone: sync.js keeps its own offline copy of the data.
importScripts('sleep-note.js');
const CACHE = 'baby-tracker-v25';
const SHELL = ['./', 'index.html', 'serve.js', 'sync.js', 'sleep-note.js', 'sleep-notify.js', 'quiet-alert.js', 'updates.js', 'config.js', 'vendor/supabase-2.120.0.js', 'vendor/fonts/dm-sans-latin.woff2', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Vendored files (SDK, fonts) never change at a given URL: serve them from the cache first.
  if (url.pathname.includes('/vendor/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Everything else: the network when online, so updates show at once; the cache when offline.
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined))));
});

// "Baby Tracker updated" notifications (sent by the app-updates function after a deploy; turned on in Settings).
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  if (d.kind === 'sleep') {   // "Kai is asleep / woke up" from the baby-sleep function
    const n = self.BTSleepNote(d, self.registration.scope);
    e.waitUntil(self.registration.getNotifications({ tag: 'sleep' }).then(list => {
      // A late "asleep" for a sleep that has already ended keeps the "woke up" one (shown again,
      // because Chrome wants every push to show something).
      const cur = list[0] && list[0].data;
      const pick = d.state === 'asleep' && cur && cur.state === 'awake' && cur.start === d.start ? self.BTSleepNote(cur, self.registration.scope) : n;
      return self.registration.showNotification(pick.title, pick.options);
    }));
    return;
  }
  if (d.kind === 'quiet') {   // "Nothing logged for 4 hours" from the baby-quiet function
    const at = d.since ? new Date(d.since).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
    e.waitUntil(self.registration.showNotification('⏰ Nothing logged' + (at ? ' since ' + at : ' for a while'), {
      body: 'No feed, nappy or sleep logged for ' + (d.name || 'Baby') + ' in over ' + (d.hours || 4) + ' hours today. Tap to add one.',
      tag: 'quiet', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: self.registration.scope },
    }));
    return;
  }
  e.waitUntil(self.registration.showNotification(d.title || 'Baby Tracker', {
    body: d.body || '', tag: d.tag || 'update', renotify: true,
    icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: d.url || self.registration.scope },
  }));
});
self.addEventListener('notificationclick', e => {
  const nd = e.notification.data || {};
  // "☀️ Woke up" on the sleep notification: open the app, which stops the timer.
  if (e.action === 'wake' && nd.start) {
    e.notification.close();
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const open = list.find(c => c.url.startsWith(self.registration.scope));
      if (open) { open.postMessage({ type: 'sleep-wake', start: nd.start }); return open.focus(); }
      return self.clients.openWindow(self.registration.scope + '#wake=' + nd.start);
    }));
    return;
  }
  // Tapping the "asleep" one opens the app but leaves it up; others go away when tapped.
  if (nd.state !== 'asleep') e.notification.close();
  const url = nd.url || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
});
