// Service worker — رصيد إجازاتي: تشغيل أوفلاين بعد أول فتح
// ملحوظة كاش: كل نسخة جديدة ترفع رقم الكاش ورقم ?v= لملف logic.js في index.html معًا،
// عشان الملفات توصل متطابقة وما يحصلش index جديد مع logic قديم من كاش المتصفح.
var CACHE = 'egazaty-v1.3';
var ASSETS = [
  './',
  './index.html',
  './logic.js?v=1.3',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // reload: تجاوز كاش HTTP عشان التخزين المسبق يجيب النسخة الجديدة فعلًا
      return Promise.all(ASSETS.map(function (url) {
        return fetch(new Request(url, { cache: 'reload' })).then(function (res) {
          if (res && res.ok) return c.put(url, res);
        }).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// الشبكة أولًا مع إعادة تحقق (no-cache) عشان التحديثات توصل متطابقة، والكاش بديل أوفلاين
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var sameOrigin = new URL(e.request.url).origin === self.location.origin;
  var request = sameOrigin ? new Request(e.request, { cache: 'no-cache' }) : e.request;
  e.respondWith(
    fetch(request).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    })
  );
});
