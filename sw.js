// Bump CACHE on every deploy so phones pick up the new files.
// Names start with "rhythm-": this app shares its github.io origin with Workout and others,
// and must only ever clear its own caches.
const CACHE = 'rhythm-v12';

const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'vendor/preact-htm.js',
  'src/main.js', 'src/app.js',
  'src/core/ids.js', 'src/core/dates.js', 'src/core/rhythm.js',
  'src/core/tags.js', 'src/core/habits.js', 'src/core/nav.js', 'src/core/logs.js', 'src/core/counts.js',
  'src/core/backup.js', 'src/core/seed.js', 'src/core/theme.js', 'src/core/state.js',
  'src/data/db.js', 'src/data/store.js',
  'src/ui/components.js', 'src/ui/update.js', 'src/ui/editSheet.js', 'src/ui/all.js',
  'src/ui/datePicker.js', 'src/ui/upnext.js', 'src/ui/chorePage.js', 'src/ui/habits.js',
  'src/ui/settings.js',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser HTTP cache (GitHub Pages sets max-age=600), so a new
  // version never stores the previous version's files. The new version then waits until the
  // owner taps "Reload" on the update banner (SKIP_WAITING), or the app is fully reopened.
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('rhythm-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache-first for same-origin GETs; the app shell never needs the network after install.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit ?? fetch(e.request)));
});
