// Network first, so a new push shows up at once; the cache only serves offline visits.
const CACHE = "studytrail-" + self.registration.scope;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // "no-cache" asks the server every time; otherwise GitHub Pages files stay stale for 10 minutes.
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith((own ? fetch(e.request, { cache: "no-cache" }) : fetch(e.request)).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(e.request)).then(r => r || Response.error())));
});
