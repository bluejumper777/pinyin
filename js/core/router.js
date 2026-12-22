/* 熊猫老师 · hash router + app boot. Loaded last. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;
  var routes = App.routes; // filled by App.route() calls in screen files (defined in util.js)
  var appEl = document.getElementById('app');
  var cleanup = null;
  var current = { name: 'home', params: {} };
  var navCount = 0;

  function parse() {
    var raw = (location.hash || '').replace(/^#\/?/, '');
    var parts = raw.split('?');
    var params = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (kv) {
        if (!kv) return;
        var i = kv.indexOf('=');
        var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i));
        var v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1));
        params[k] = v;
      });
    }
    return { name: parts[0] || 'home', params: params };
  }

  function build(name, params) {
    var q = params ? Object.keys(params).filter(function (k) { return params[k] !== undefined && params[k] !== null; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&') : '';
    return '#/' + name + (q ? '?' + q : '');
  }

  App.go = function (name, params) {
    var hash = build(name, params);
    if (location.hash === hash) { render(); return; }
    navCount += 1;
    location.hash = hash;
  };
  App.back = function () {
    if (navCount > 0 && history.length > 1) { navCount -= 1; history.back(); }
    else App.go('home');
  };
  App.current = function () { return current; };

  function render() {
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.error(e); } }
    cleanup = null;
    App.audio.stop();
    App.$$('.overlay:not(.keep)').forEach(function (o) { if (o.parentNode) o.parentNode.removeChild(o); });
    appEl.innerHTML = '';
    current = parse();
    var handler = routes[current.name];
    if (!handler) { current = { name: 'home', params: {} }; handler = routes.home; }
    try {
      cleanup = handler ? handler(appEl, current.params) : null;
    } catch (e) {
      console.error(e);
      appEl.appendChild(h('div.center.col.gap', { style: 'padding:40px' },
        h('div', { style: 'font-size:64px' }, '🐼'),
        h('div', '哎呀，出了点小问题。'),
        App.ui.btn('回到首页', { cls: 'primary big', onclick: function () { App.go('home'); } })));
    }
    window.scrollTo(0, 0);
    App.emit('route', current);
  }
  App.render = render;

  /* ---------- active-time ticker (used by rest reminder & parent report) ---------- */
  var lastInteract = Date.now();
  var sessionSec = 0;
  // touchstart/mousedown too: iOS 12 and older Android webviews have no Pointer Events
  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { lastInteract = Date.now(); }, { capture: true, passive: true });
  });
  setInterval(function () {
    if (document.hidden) return;
    if (Date.now() - lastInteract > 120000) return; // idle
    sessionSec += 15;
    App.store.addTime(15);
    App.emit('tick', { sec: sessionSec });
  }, 15000);
  App.sessionSeconds = function () { return sessionSec; };

  /* ---------- kid-proofing ---------- */
  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault();
  });
  // pinch-zoom off on iOS (double-tap zoom is disabled via CSS touch-action: manipulation)
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* ---------- offline support when hosted ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* ignore */ });
    });
  }

  /* ---------- boot ---------- */
  function start() {
    window.addEventListener('hashchange', render);
    render();
  }

  var skipSplash = /[?&]nosplash/.test(location.search);
  if (skipSplash) { start(); return; }

  var splash = h('div.splash',
    h('div.splash-panda.bounce', '🐼'),
    h('div.splash-title', '熊猫老师'),
    h('div.splash-sub', '学拼音 · 学写字'),
    h('button.btn.big.primary.pulse.splash-go', { type: 'button' }, h('span.btn-ico', '▶'), h('span.btn-lbl', '点我开始')));
  document.body.appendChild(splash);
  var started = false;
  function go() {
    if (started) return;
    started = true;
    App.audio.unlock();
    App.audio.sfx('pop');
    splash.classList.add('out');
    setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 350);
    start();
  }
  splash.addEventListener('click', go);
})();
