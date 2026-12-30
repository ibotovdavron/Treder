// Internetsiz ham ochilishi uchun. Sahifa va kod: avval tarmoq; og'ir kutubxonalar: avval xotira.
const V = "lahza-2", CORE = ["./", "index.html", "app.css", "manifest.webmanifest", "namuna.bin", "js/app.js", "js/analyze.js", "js/scene.js", "js/montage.js", "js/music.js", "js/video.js", "js/store.js", "js/worker.js"], HEAVY = /\/(vendor|fonts|icons)\//;
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => c.addAll(CORE))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V && !x.includes("eski")).map((x) => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/eski/")) return;
  const put = (r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((x) => x.put(e.request, c)); } return r; }, net = () => fetch(e.request).then(put);
  e.respondWith(HEAVY.test(u.pathname) ? caches.match(e.request).then((r) => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))); });
