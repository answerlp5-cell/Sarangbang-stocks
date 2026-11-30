/* 사랑방 종목 기록장 – 서비스 워커
   GitHub Pages 프로젝트 경로(/Sarangbang-stocks/)에서도 동작하도록 모든 경로는 상대경로입니다.

   전략
   - 문서(navigate)와 data.json: 네트워크 우선. data.json은 항상 no-store로 받아
     정기 감시 작업이 push한 최신 기록이 즉시 보이게 합니다.
   - 그 밖의 앱 셸(아이콘·매니페스트): 네트워크 우선, 실패 시 캐시.
   - 오프라인이면 마지막으로 받은 data.json과 앱 셸로 화면을 보여줍니다.
*/
'use strict';

var CACHE_NAME = 'sarangbang-stocks-v3';
var NAV_TIMEOUT = 4000; /* 문서 요청 네트워크 대기 한도(ms) */
var DATA_KEY = './data.json';
var APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  DATA_KEY
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    (async function () {
      var cache = await caches.open(CACHE_NAME);
      await Promise.all(
        APP_SHELL.map(async function (url) {
          try {
            var res = await fetch(url, { cache: 'reload' });
            if (res && res.ok) await cache.put(url, res);
          } catch (e) {
            /* 한 항목이 실패해도 설치 자체는 계속 진행 */
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    (async function () {
      var keys = await caches.keys();
      await Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) return caches.delete(key);
          return null;
        })
      );
      await self.clients.claim();
    })()
  );
});

function withTimeout(promise, ms) {
  return new Promise(function (resolve) {
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      resolve(null);
    }, ms);
    promise.then(function (value) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    });
  });
}

/* HTTP 캐시를 건너뛰고 네트워크에서 새로 받아옵니다. */
function fetchFresh(request) {
  var first;
  try {
    first = Promise.resolve(fetch(request, { cache: 'no-cache' }));
  } catch (e) {
    first = Promise.reject(e);
  }
  return first.catch(function () {
    return fetch(request);
  });
}

/* data.json: 네트워크 우선(no-store) → 실패 시 캐시 */
function handleData(request) {
  var network = fetch(request, { cache: 'no-store' }).then(async function (res) {
    if (res && res.ok) {
      try {
        var cache = await caches.open(CACHE_NAME);
        await cache.put(DATA_KEY, res.clone());
      } catch (e) {}
    }
    return res;
  });

  return network.catch(async function () {
    var cache = await caches.open(CACHE_NAME);
    var cached = await cache.match(DATA_KEY);
    if (cached) return cached;
    return new Response(JSON.stringify({ version: 1, records: [] }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  });
}

/* 문서 요청: 네트워크 우선 → 제한 시간 초과·실패 시 캐시 */
function handleNavigate(request) {
  return (async function () {
    var cache = await caches.open(CACHE_NAME);

    var network = fetchFresh(request).then(async function (res) {
      if (res && res.ok) {
        try {
          await cache.put('./index.html', res.clone());
        } catch (e) {}
      }
      return res;
    }).catch(function () {
      return null;
    });

    var fresh = await withTimeout(network, NAV_TIMEOUT);
    if (fresh && fresh.ok) return fresh;

    var cached = (await cache.match('./index.html')) || (await cache.match('./'));
    if (cached) return cached;

    var late = await network;
    if (late && late.ok) return late;

    return (await cache.match('./index.html')) || new Response(
      '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>사랑방 종목 기록장</title></head>' +
        '<body style="margin:0;background:#F4F2EC;color:#41505F;font-family:sans-serif;' +
        'display:flex;align-items:center;justify-content:center;height:100vh;text-align:center">' +
        '<p>네트워크에 연결된 뒤 다시 열어 주세요.</p></body></html>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  })();
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (/\/data\.json$/.test(url.pathname)) {
    event.respondWith(handleData(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(request));
    return;
  }

  event.respondWith(
    (async function () {
      var cache = await caches.open(CACHE_NAME);
      try {
        var res = await fetch(request);
        if (res && res.ok && res.type === 'basic') {
          try {
            await cache.put(request, res.clone());
          } catch (e) {}
        }
        return res;
      } catch (e) {
        var cached = await cache.match(request);
        if (cached) return cached;
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })()
  );
});
