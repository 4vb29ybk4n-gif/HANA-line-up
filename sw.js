// 오프라인에서도 열리게 하되, 인터넷이 있으면 항상 최신 화면을 먼저 받는다.
// (캐시를 먼저 보면 금리를 갱신해도 홈 화면 앱은 옛날 화면을 계속 보여준다)
const CACHE = "lineup-pilot-v14";
const FILES = ["./","./index.html","./board.html",
               "./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"];

self.addEventListener("install", e => {
  // 아직 없는 파일이 있어도 설치는 계속되도록 하나씩 담는다
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  const isPage = e.request.mode === "navigate"
              || e.request.destination === "document"
              || url.pathname.endsWith(".html")
              || url.pathname.endsWith("/");

  if (isPage) {
    // 화면은 네트워크 우선. 끊겨 있으면 캐시로 연다.
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
    );
  } else {
    // 아이콘처럼 바뀌지 않는 파일은 캐시 우선
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  }
});
