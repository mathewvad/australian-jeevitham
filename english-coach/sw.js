// Offline support for the installed app. Lessons, slang and tips work without internet;
// the AI coach (a different website) always goes to the network. The Firebase sign-in scripts are
// kept too, so returning users can open the app offline.
// Bump VERSION whenever the app's files change, together with the ?v= numbers in index.html.
const VERSION = 'v54';
const CACHE = 'english-coach-' + VERSION;
const FILES = [
  './',
  'index.html',
  'app.css?v=54',
  'lessons.js?v=54',
  'vocab.js?v=54',
  'natives.js?v=54',
  'uk.js?v=54',
  'in.js?v=54',
  'course.js?v=54',
  'interview.js?v=54',
  'ielts.js?v=54',
  'oet.js?v=54',
  'osce.js?v=54',
  'pte.js?v=54',
  'help.js?v=54',
  'app.js?v=54',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/favicon-64.png',
  'icons/badge-96.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('english-coach-') || k.startsWith('aussie-english-')) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameSite = url.origin === self.location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const firebaseJs = url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  if (!sameSite && !fonts && !firebaseJs) return;

  // Pages: try the network first so updates show straight away, fall back to the saved copy offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        // Only a good page is saved. On a server error, show the saved copy if there is one.
        if (!res.ok) return caches.match('index.html').then((saved) => saved || res);
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('index.html', copy));
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }

  // Everything else: use the saved copy, and refresh it in the background.
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

// Notifications from English Coach, sent with `node manage.mjs push` in the worker folder. The
// message is { title, body, url, tag }; url is an app page such as "#/talk?pm=<message id>".
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  const url = typeof d.url === 'string' && /^#\//.test(d.url) ? d.url : '#/';
  event.waitUntil(self.registration.showNotification(String(d.title || 'English Coach').slice(0, 80), {
    body: String(d.body || '').slice(0, 400),
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',   // the small white shape in the phone's status bar
    tag: typeof d.tag === 'string' ? d.tag : 'english-coach',
    data: { url }
  }));
});

// Tapping a notification opens its page: in the app if it is already open, otherwise in a new window.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '#/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => c.url.startsWith(self.registration.scope));
    if (win) { win.postMessage({ open: url }); return win.focus(); }
    return self.clients.openWindow(new URL(url, self.registration.scope).href);
  }));
});
