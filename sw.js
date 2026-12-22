/* 熊猫老师 · service worker (PARENT). Classic script, registered by js/core/router.js when served over http(s).
 * - install: precache the app shell (missing files are skipped, they never break install)
 * - audio/*: cache-first with runtime caching; answers Range requests (Safari needs 206 for media)
 * - other same-origin GETs: stale-while-revalidate
 * - message {type:'cache-all'}: download every file listed in audio/files.json (6 at a time),
 *   broadcasting {type:'cache-progress', done, total, failed, finished}; errors → {type:'cache-error'}
 * - message {type:'cache-status'}: replies {type:'cache-status', cached, total}
 * - activate: delete old caches of this app */
(function () {
  'use strict';

  var VERSION = '1.1.0';
  var SHELL_CACHE = 'xmls-shell-' + VERSION;
  var AUDIO_CACHE = 'xmls-audio-v1'; // audio file names are stable/content-hashed, so it survives app updates
  var KEEP = [SHELL_CACHE, AUDIO_CACHE];
  var CONCURRENCY = 6;

  // App shell: index.html and every css/js file it references, plus lazy data, font, icons and manifest.
  var SHELL = [
    './',
    'index.html',
    'manifest.webmanifest',
    'css/app.css',
    'css/pinyin.css',
    'css/hanzi.css',
    'css/letter-writer.css',
    'css/games.css',
    'css/parent.css',
    'css/today.css',
    'js/core/util.js',
    'js/core/store.js',
    'js/core/audio.js',
    'js/core/ui.js',
    'js/core/quiz.js',
    'js/core/rest.js',
    'js/data/audio-manifest.js',
    'js/data/pinyin.js',
    'js/data/hanzi.js',
    'js/data/letters.js',
    'js/lib/hanzi-writer.min.js',
    'js/components/letter-writer.js',
    'js/screens/home.js',
    'js/screens/pinyin.js',
    'js/screens/hanzi.js',
    'js/screens/games.js',
    'js/screens/chart.js',
    'js/screens/stickers.js',
    'js/screens/parent.js',
    'js/screens/today.js',
    'js/core/router.js',
    'js/data/hanzi-strokes.js',
    'js/lib/qrcode.js',
    'fonts/andika-pinyin.woff2',
    'icons/icon.svg',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png'
  ];

  var SCOPE = (self.registration && self.registration.scope) || self.location.href.replace(/[^/]*$/, '');
  var AUDIO_PREFIX = SCOPE + 'audio/';
  var LIST_URL = AUDIO_PREFIX + 'files.json';

  /* ---------- lifecycle ---------- */
  self.addEventListener('install', function (event) {
    event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(SHELL.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { /* missing: skip */ });
      }));
    }).then(function () { return self.skipWaiting(); }));
  });

  self.addEventListener('activate', function (event) {
    event.waitUntil(caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('xmls-') === 0 && KEEP.indexOf(k) < 0;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
  });

  /* ---------- fetch ---------- */
  self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (req.method !== 'GET') return;
    var url = req.url;
    if (url.indexOf(self.location.origin + '/') !== 0) return; // cross-origin: browser default
    if (url.indexOf(AUDIO_PREFIX) === 0 && !/\.json(\?|#|$)/i.test(url)) {
      event.respondWith(audioFirst(req));
      return;
    }
    event.respondWith(staleWhileRevalidate(event, req));
  });

  function stripSearch(u) { return u.split('#')[0].split('?')[0]; }

  function cacheable(res) { return res && res.status === 200 && (res.type === 'basic' || res.type === 'default'); }

  function audioFirst(req) {
    var key = req.url.split('#')[0];
    return caches.open(AUDIO_CACHE).then(function (cache) {
      return cache.match(key).then(function (hit) {
        if (hit) return ranged(req, hit);
        // fetch the whole file (no Range header) so it can be cached, then answer the requested range
        return fetch(key, { credentials: 'same-origin' }).then(function (res) {
          if (cacheable(res)) cache.put(key, res.clone()).catch(function () { /* quota */ });
          return ranged(req, res);
        });
      });
    }).catch(function () {
      return new Response('', { status: 504, statusText: 'Offline' });
    });
  }

  /** Serve a Range request from a full 200 response (Safari plays media only with proper 206 answers). */
  function ranged(req, res) {
    var range = req.headers.get('range');
    if (!range || !res || res.status !== 200) return res;
    var m = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
    if (!m || (m[1] === '' && m[2] === '')) return res;
    return res.arrayBuffer().then(function (buf) {
      var size = buf.byteLength, start, end;
      if (m[1] === '') {
        start = Math.max(0, size - parseInt(m[2], 10));
        end = size - 1;
      } else {
        start = parseInt(m[1], 10);
        end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
      }
      if (!(start < size) || start > end) {
        return new Response('', { status: 416, statusText: 'Range Not Satisfiable', headers: { 'Content-Range': 'bytes */' + size } });
      }
      var body = buf.slice(start, end + 1);
      return new Response(body, {
        status: 206,
        statusText: 'Partial Content',
        headers: {
          'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
          'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
          'Content-Length': String(body.byteLength),
          'Accept-Ranges': 'bytes'
        }
      });
    });
  }

  function staleWhileRevalidate(event, req) {
    var isNav = req.mode === 'navigate';
    return caches.open(SHELL_CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: isNav }).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (cacheable(res) && !req.headers.get('range')) {
            cache.put(isNav ? stripSearch(req.url) : req, res.clone()).catch(function () { /* quota */ });
          }
          return res;
        });
        if (hit) {
          event.waitUntil(net.catch(function () { /* offline: keep the cached copy */ }));
          return hit;
        }
        return net.catch(function () {
          if (isNav) {
            return cache.match('index.html').then(function (idx) {
              return idx || new Response('', { status: 504, statusText: 'Offline' });
            });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      });
    });
  }

  /* ---------- messages ---------- */
  function broadcast(msg) {
    return self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then(function (list) {
      list.forEach(function (c) { try { c.postMessage(msg); } catch (e) { /* closed */ } });
    });
  }

  /** audio/files.json → absolute URLs. Entries may be relative to the site root ('audio/syl/ma1.mp3')
   *  or to the list itself ('syl/ma1.mp3'); {files:[...]} is accepted too. */
  function loadList() {
    return fetch(LIST_URL, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('files.json HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      var arr = Array.isArray(j) ? j : (j && Array.isArray(j.files) ? j.files : []);
      var seen = {}, out = [];
      arr.forEach(function (p) {
        if (typeof p !== 'string' || !p) return;
        var u;
        try { u = new URL(p, /^(\.\/)?audio\//.test(p) ? SCOPE : LIST_URL).href; } catch (e) { return; }
        if (u.indexOf(self.location.origin + '/') !== 0 || seen[u]) return;
        seen[u] = 1;
        out.push(u);
      });
      return out;
    });
  }

  var running = null;
  function cacheAll() {
    if (running) return running;
    running = loadList().then(function (urls) {
      return caches.open(AUDIO_CACHE).then(function (cache) {
        var total = urls.length, done = 0, failed = 0, next = 0, lastPost = 0;
        function progress(force) {
          var now = Date.now();
          if (!force && now - lastPost < 200) return;
          lastPost = now;
          broadcast({ type: 'cache-progress', done: done, total: total, failed: failed, finished: false });
        }
        function worker() {
          if (next >= total) return Promise.resolve();
          var u = urls[next++];
          return cache.match(u).then(function (hit) {
            if (hit) return null;
            return fetch(u, { credentials: 'same-origin' }).then(function (res) {
              if (!cacheable(res)) throw new Error('HTTP ' + res.status);
              return cache.put(u, res);
            });
          }).catch(function () { failed += 1; }).then(function () {
            done += 1;
            progress(false);
            return worker();
          });
        }
        progress(true);
        var workers = [];
        for (var k = 0; k < Math.min(CONCURRENCY, Math.max(1, total)); k++) workers.push(worker());
        return Promise.all(workers).then(function () {
          return broadcast({ type: 'cache-progress', done: done, total: total, failed: failed, finished: true });
        });
      });
    }).catch(function (e) {
      return broadcast({ type: 'cache-error', message: String((e && e.message) || e) });
    }).then(function () { running = null; });
    return running;
  }

  function cacheStatus() {
    return caches.open(AUDIO_CACHE).then(function (cache) {
      return cache.keys().then(function (keys) {
        var have = {};
        keys.forEach(function (r) { have[r.url] = 1; });
        return loadList().then(function (urls) {
          var cached = urls.filter(function (u) { return have[u]; }).length;
          return broadcast({ type: 'cache-status', cached: cached, total: urls.length });
        }, function () {
          return broadcast({ type: 'cache-status', cached: keys.length, total: 0 });
        });
      });
    });
  }

  self.addEventListener('message', function (event) {
    var data = event.data || {};
    var p = null;
    if (data.type === 'cache-all') p = cacheAll();
    else if (data.type === 'cache-status') p = cacheStatus();
    else if (data.type === 'skip-waiting') p = self.skipWaiting();
    if (p && event.waitUntil) event.waitUntil(p);
  });
})();
