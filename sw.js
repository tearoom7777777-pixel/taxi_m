// 서비스 워커: 앱 화면 파일은 저장해 두고, 지도·장소 정보는 항상 인터넷에서 최신으로.
// 파일을 고쳐 다시 올릴 때는 아래 버전 숫자를 하나 올려 주세요. (예: v2)
const CACHE = "taxi_m-v33";
const SHELL = ["./", "index.html", "css/style.css", "js/config.js", "js/data.js", "js/corp.js", "js/util.js", "js/map.js", "js/places.js", "js/app.js", "js/talk.js", "js/walk.js", "manifest.json", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))));
});
