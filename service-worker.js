// Service worker ARENA57: menyimpan salinan halaman agar tetap bisa dibuka saat sinyal buruk.
const CACHE_NAME = "arena57-v2026-12-09";
const ASSETS_TO_CACHE = [
  "./", "./index.html", "./admin.html", "./penjadwal.js", "./data-master.js", "./firebase-config.js",
  "./arena-guard.js", "./print-templates.js", "./manifest.json", "./logo-smpn57.png", "./logo-smpn57.jpg"
];

self.addEventListener("install", (event) => {
  // Setiap file disimpan sendiri-sendiri. Jika satu file tidak ada (404), file lain tetap tersimpan.
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS_TO_CACHE.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const salinan = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, salinan));
        }
        return response;
      })
      .catch(async () => {
        const cocok = await caches.match(event.request);
        if (cocok) return cocok;
        if (event.request.mode === "navigate") return (await caches.match("./index.html")) || Response.error();
        return Response.error();
      })
  );
});
