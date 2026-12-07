/**
 * ARENA57 — Service Worker
 * Cache aman untuk tampilan Live Score, Panel Admin & aset statis
 */

const CACHE_NAME = "arena57-v2026-12-07";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./data-master.js",
  "./arena-guard.js",
  "./print-templates.js",
  "./manifest.json",
  "./logo-smpn57.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        STATIC_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Jangan intersep request lintas domain (mis. Firebase Realtime Database, CDN, Google Auth)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Untuk navigasi halaman (/, /admin, /juri, /wasit) gunakan Network-First dengan fallback ke index.html / admin.html
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/juri") || url.pathname.startsWith("/wasit")) {
            return (await caches.match("./admin.html")) || (await caches.match("./index.html"));
          }
          return (await caches.match("./index.html")) || Response.error();
        })
    );
    return;
  }

  // Untuk aset lokal (JS, JSON, gambar, CSS): Network-First agar pembaruan cepat muncul, fallback ke cache
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        return cached || Response.error();
      })
  );
});
