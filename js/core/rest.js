/* 熊猫老师 · eye-care rest reminder (PARENT).
 * Counts active-use seconds from the router's 'tick' events. When the count reaches settings.restEvery minutes
 * (0 = off), a full-screen overlay (.overlay.keep.rest, kept by the router across navigation) asks the child to
 * rest for settings.restFor minutes. The child cannot dismiss it; a parent can end it early through the
 * parental gate (App.parent.gate, defined in js/screens/parent.js).
 * State is kept in sessionStorage, so reloading the page does not skip a rest.
 * Exposes App.rest = { start(ms?), end(), active(), state() } (used by tests and the parent center). */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;
  var KEY = 'xiongmao-laoshi.rest';
  var SAY_START = ['小眼睛累了，我们休息一下吧。看看远处的绿色。'];
  var SAY_END = ['休息好啦！我们继续学习吧。'];
  var RING_R = 88;
  var RING_C = 2 * Math.PI * RING_R;

  /* ---------- persisted state: {acc: active seconds since last rest, until: rest end (ms), len: rest length (ms)} */
  function load() {
    var s = null;
    try { s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    return { acc: Number(s.acc) || 0, until: Number(s.until) || 0, len: Number(s.len) || 0 };
  }
  var st = load();
  function save() {
    try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode: memory only */ }
  }

  function num(v, def) {
    v = Number(v);
    return isFinite(v) && v >= 0 ? v : def;
  }
  function settings() { return App.store.settings(); }

  /* ---------- counting ---------- */
  var lastSec = 0; // last 'tick' value seen on this page (the router's counter restarts at 0 on reload)
  App.on('tick', function (d) {
    var sec = d && typeof d.sec === 'number' ? d.sec : 0;
    var delta = sec - lastSec;
    lastSec = sec;
    if (delta <= 0 || st.until) return;          // counter restarted, or already resting
    var every = num(settings().restEvery, 20);
    if (!every) return;                           // reminder switched off
    var cur = App.current ? App.current() : null;
    if (cur && cur.name === 'parent') return;     // a parent using the parent center is not the child's screen time
    st.acc += delta;
    save();
    if (st.acc >= every * 60) start();
  });

  App.on('settings', function (s) {
    if (s && !num(s.restEvery, 20) && st.acc) { st.acc = 0; save(); }
  });

  /* ---------- overlay ---------- */
  var overlay = null, timer = null, ringFill = null, timeEl = null, shownSec = -1;

  function start(ms) {
    if (st.until) { if (!overlay) show(true); return; }
    var len = typeof ms === 'number' && ms > 0 ? ms : Math.max(1, num(settings().restFor, 3) || 3) * 60000;
    st.until = Date.now() + len;
    st.len = len;
    st.acc = 0;
    save();
    show(true);
  }

  function say() { return App.audio.seq(SAY_START); }

  function show(speak) {
    if (overlay) return;
    var ringBox = h('div.rest-ring', {
      html: '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<circle class="rest-ring-track" cx="100" cy="100" r="' + RING_R + '"></circle>' +
        '<circle class="rest-ring-fill" cx="100" cy="100" r="' + RING_R + '" transform="rotate(-90 100 100)"></circle>' +
        '</svg>'
    });
    timeEl = h('div.rest-time', { 'aria-live': 'off' }, '');
    ringBox.appendChild(timeEl);
    ringFill = ringBox.querySelector('.rest-ring-fill');
    ringFill.setAttribute('stroke-dasharray', RING_C.toFixed(1));
    shownSec = -1;

    var panda = h('button.rest-panda', { type: 'button', 'aria-label': '再听一次' },
      h('span.rest-panda-face', '🐼'), h('span.rest-zzz', '💤'));
    panda.addEventListener('click', function () {
      panda.classList.remove('wiggle'); void panda.offsetWidth; panda.classList.add('wiggle');
      say();
    });

    var parentBtn = h('button.rest-parent', { type: 'button' }, '家长');
    parentBtn.addEventListener('click', parentEnd);

    overlay = h('div.overlay.keep.rest', { role: 'dialog', 'aria-modal': 'true', 'aria-label': '休息时间' },
      h('div.rest-sun', '☀️'),
      h('div.rest-cloud.c1', '☁️'), h('div.rest-cloud.c2', '☁️'),
      parentBtn,
      h('div.rest-box',
        panda,
        h('div.rest-title', '休息一下'),
        ringBox,
        h('div.rest-hint', '👀 看看远处的绿色')),
      h('div.rest-hills', h('span', '🌳'), h('span', '🌲'), h('span', '🌳'), h('span', '🌲'), h('span', '🌳')));
    // nothing underneath can be touched or scrolled while resting
    overlay.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    overlay.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
    document.body.appendChild(overlay);

    clearInterval(timer);
    timer = setInterval(update, 250);
    update();
    App.emit('rest', { active: true });
    if (speak) say();
  }

  function update() {
    if (!overlay) return;
    var left = st.until - Date.now();
    if (left <= 0) { finish(); return; }
    var secLeft = Math.ceil(left / 1000);
    if (secLeft !== shownSec) {
      shownSec = secLeft;
      var m = Math.floor(secLeft / 60), s = secLeft % 60;
      timeEl.textContent = m + ':' + (s < 10 ? '0' : '') + s;
    }
    var frac = st.len ? Math.max(0, Math.min(1, left / st.len)) : 0;
    ringFill.setAttribute('stroke-dashoffset', (RING_C * (1 - frac)).toFixed(1));
  }

  function finish() {
    clearInterval(timer);
    timer = null;
    st.until = 0; st.len = 0; st.acc = 0;
    save();
    if (overlay) {
      var o = overlay;
      overlay = null;
      o.classList.add('out');
      setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 300);
    }
    App.emit('rest', { active: false });
    App.audio.seq([{ sfx: 'star' }].concat(SAY_END));
  }

  function parentEnd() {
    App.audio.sfx('tap');
    var gate = App.parent && App.parent.gate;
    if (typeof gate !== 'function') return;
    gate({ note: '答对后可以提前结束休息' }).then(function (ok) {
      if (ok && st.until) finish();
    });
  }

  /* ---------- restore after reload (after the boot splash, so audio is unlocked) ---------- */
  function restore() {
    if (!st.until) return;
    if (st.until <= Date.now()) { st.until = 0; st.len = 0; st.acc = 0; save(); return; }
    show(true);
  }
  function firstRoute() { App.off('route', firstRoute); restore(); }
  App.on('route', firstRoute);

  // Countdown runs on wall-clock time; refresh immediately when the page becomes visible again.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) update(); });

  App.rest = {
    start: function (ms) { start(ms); },
    end: function () { if (st.until) finish(); },
    active: function () { return !!st.until; },
    state: function () { return { acc: st.acc, until: st.until, len: st.len, showing: !!overlay }; }
  };
})();
