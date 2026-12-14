// 꾹꾹 대기실 service worker: makes the site installable as an app and keeps loads quick.
// The page itself and version.txt always come from the network (so the ?v=N update check keeps working);
// versioned scripts (?v=N), emoji and icons are kept after the first load, and older versions of the same file are dropped.
const CACHE = "kk-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.endsWith("/version.txt") || url.pathname.endsWith("/sw.js")) return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r.ok && /\/(index\.html)?$/.test(url.pathname)) { const c = await caches.open(CACHE); c.put("./", r.clone()); }
        return r;
      } catch (err) {
        return (await caches.match("./")) || Response.error();
      }
    })());
    return;
  }
  const kept = url.searchParams.has("v") || /\/(img|icons)\//.test(url.pathname);
  if (!kept) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok) {
      if (url.searchParams.has("v")) for (const k of await c.keys()) { const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) c.delete(k); }
      c.put(req, r.clone());
    }
    return r;
  })());
});
