/* 碰碰 App 離線快取：優先連網取最新版，沒網路時用快取。更新檔案後改 VERSION 即可清舊快取。 */
const VERSION = "pengpeng-free-v1";
const FILES = [
  "./", "./index.html", "./english.html", "./emotions.html", "./colors.html", "./privacy.html", "./gate.js",
  "./pengpeng.png", "./pengpeng_colors.png", "./manifest.json",
  "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("./index.html")))
  );
});
