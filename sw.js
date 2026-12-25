/* ============================================================================
   콘티코드 · ContiChord — Service Worker (오프라인 캐시)
   · 정적 파일(cache-first): 한 번 받아 둔 앱 파일은 인터넷이 없어도 그대로 엽니다.
   · 캐시 갱신: 이 파일의 CACHE_VERSION 을 올려 배포하면 설치 단계에서 새 캐시를
     만들고, 활성화 단계에서 예전 'contichord-pwa-*' 캐시를 지웁니다.
   · 서버 전송 없음: 사용자 데이터(곡·주차·악보 사진)는 localStorage / IndexedDB 에만
     있고 이 캐시에는 앱 파일만 들어갑니다.
   ============================================================================ */
const CACHE_VERSION = 'v1';
const CACHE_PREFIX = 'contichord-pwa-';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const PRECACHE_URLS = [
  './',
  './index.html',
  './css/style.css',
  './js/chords.js',
  './js/store.js',
  './js/app.js',
  './manifest.webmanifest',
  './privacy-policy.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon-180.png',
  './fonts/PretendardVariable.ttf',
  './fonts/Hahmlet.ttf',
  './fonts/JetBrainsMono.ttf'
];

const INDEX_URL = new URL('./index.html', self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  /* 페이지 이동(새로고침·홈 화면 실행·해시 라우팅)은 캐시된 index.html 로 먼저 응답 */
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match(INDEX_URL, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(INDEX_URL, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  /* 정적 파일: cache-first → 없으면 네트워크에서 받아 캐시에 넣기 */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
