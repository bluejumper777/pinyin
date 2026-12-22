/* 熊猫老师 · core utilities. Defines the global App namespace. */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  App.data = App.data || {};
  App.version = '1.0.0';

  /* ---------- DOM builder ---------- */
  function appendChildren(el, children) {
    for (var i = 0; i < children.length; i++) {
      var c = children[i];
      if (c === null || c === undefined || c === false || c === true) continue;
      if (Array.isArray(c)) { appendChildren(el, c); continue; }
      if (typeof c === 'string' || typeof c === 'number') { el.appendChild(document.createTextNode(String(c))); continue; }
      el.appendChild(c);
    }
  }

  App.h = function (tag, attrs) {
    var parts = String(tag || 'div').split('.');
    var name = parts[0] || 'div';
    var idSplit = name.split('#');
    var el = document.createElement(idSplit[0] || 'div');
    if (idSplit[1]) el.id = idSplit[1];
    if (parts.length > 1) el.className = parts.slice(1).join(' ');
    var children = Array.prototype.slice.call(arguments, 2);
    if (attrs && (attrs.nodeType || typeof attrs === 'string' || typeof attrs === 'number' || Array.isArray(attrs))) {
      children.unshift(attrs);
      attrs = null;
    }
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class' || k === 'className') {
          el.className = (el.className ? el.className + ' ' : '') + v;
        } else if (k === 'style') {
          if (typeof v === 'string') el.style.cssText += v;
          else Object.keys(v).forEach(function (s) { el.style[s] = v[s]; });
        } else if (k === 'text') {
          el.textContent = v;
        } else if (k === 'html') {
          el.innerHTML = v;
        } else if (k.slice(0, 2) === 'on' && typeof v === 'function') {
          el.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (v === true) {
          el.setAttribute(k, '');
        } else {
          el.setAttribute(k, v);
        }
      });
    }
    appendChildren(el, children);
    return el;
  };

  App.$ = function (sel, root) { return (root || document).querySelector(sel); };
  App.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- random / timing ---------- */
  App.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  App.sample = function (arr, n) { return App.shuffle(arr).slice(0, n); };
  App.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  App.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var uidN = 0;
  App.uid = function () { uidN += 1; return 'u' + Date.now().toString(36) + uidN; };
  App.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  /* ---------- events ---------- */
  var listeners = {};
  App.on = function (evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); };
  App.off = function (evt, fn) {
    var l = listeners[evt]; if (!l) return;
    var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1);
  };
  App.emit = function (evt, data) {
    (listeners[evt] || []).slice().forEach(function (fn) {
      try { fn(data); } catch (e) { console.error(e); }
    });
  };

  /* ---------- route registry (router.js, loaded last, renders them) ---------- */
  App.routes = App.routes || {};
  App.route = function (name, handler) { App.routes[name] = handler; };

  /* ---------- lazy scripts ---------- */
  var loaded = {};
  App.loadScript = function (src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { delete loaded[src]; reject(new Error('load failed: ' + src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  };

  /* ---------- pinyin helpers ---------- */
  var TONES = {
    a: ['ā', 'á', 'ǎ', 'à'], o: ['ō', 'ó', 'ǒ', 'ò'], e: ['ē', 'é', 'ě', 'è'],
    i: ['ī', 'í', 'ǐ', 'ì'], u: ['ū', 'ú', 'ǔ', 'ù'], 'ü': ['ǖ', 'ǘ', 'ǚ', 'ǜ']
  };
  var MARKED = {};
  Object.keys(TONES).forEach(function (v) {
    TONES[v].forEach(function (m, i) { MARKED[m] = { v: v, t: i + 1 }; });
  });

  /** 'lv4' -> 'lǜ', 'ma1' -> 'mā', 'men5' -> 'men' */
  App.toneMark = function (id) {
    var m = /^([a-zv:ü]+)([0-5])?$/i.exec(String(id || '').trim());
    if (!m) return id;
    var s = m[1].toLowerCase().replace(/v|u:/g, 'ü');
    var t = m[2] ? parseInt(m[2], 10) : 5;
    if (t < 1 || t > 4) return s;
    var idx = -1;
    if (s.indexOf('a') >= 0) idx = s.indexOf('a');
    else if (s.indexOf('e') >= 0) idx = s.indexOf('e');
    else if (s.indexOf('ou') >= 0) idx = s.indexOf('o');
    else {
      for (var i = s.length - 1; i >= 0; i--) {
        if ('aoeiuü'.indexOf(s[i]) >= 0) { idx = i; break; }
      }
    }
    if (idx < 0) return s;
    return s.slice(0, idx) + TONES[s[idx]][t - 1] + s.slice(idx + 1);
  };

  /** 'lǜ' -> 'lv4', 'mā' -> 'ma1', 'ju' -> 'ju5' */
  App.sylId = function (marked) {
    var s = String(marked || '').trim().toLowerCase();
    var tone = 5, out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (MARKED[ch]) { tone = MARKED[ch].t; ch = MARKED[ch].v; }
      out += ch;
    }
    out = out.replace(/ü/g, function (_, pos) {
      var prev = out[pos - 1];
      return (prev === 'n' || prev === 'l') ? 'v' : 'u';
    });
    return out + tone;
  };

  /** Strip tone marks: 'lǜ' -> 'lü' */
  App.plain = function (marked) {
    var s = String(marked || ''), out = '';
    for (var i = 0; i < s.length; i++) out += MARKED[s[i]] ? MARKED[s[i]].v : s[i];
    return out;
  };

  /* ---------- flex `gap` fallback for old WebKit (iOS/iPadOS < 14.1) ----------
   * Old Safari understands `gap` for grid but ignores it in flex containers, so buttons and cards touch.
   * Where unsupported, add the gap as margins on flex children that have no margin of their own.
   * Force it in a modern browser with ?gapfix to check (spacing then looks doubled). */
  App.flexGapSupported = (function () {
    try {
      var d = document.createElement('div');
      d.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
      d.appendChild(document.createElement('div'));
      d.appendChild(document.createElement('div'));
      (document.body || document.documentElement).appendChild(d);
      var ok = d.scrollHeight === 1;
      d.parentNode.removeChild(d);
      return ok;
    } catch (e) { return true; }
  })();
  if (!App.flexGapSupported || /[?&]gapfix/.test(location.search)) {
    document.documentElement.className += ' no-flexgap';
    var px = function (v) { var n = parseFloat(v); return isFinite(n) ? n : 0; };
    var gapPending = false;
    var fixGaps = function () {
      gapPending = false;
      if (!document.body) return;
      var all = document.body.getElementsByTagName('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.__gap === false) continue;
        if (!el.__gap) {
          var cs = window.getComputedStyle(el);
          var flex = cs.display === 'flex' || cs.display === 'inline-flex' || cs.display === '-webkit-flex';
          var rg = flex ? px(cs.rowGap) : 0, cg = flex ? px(cs.columnGap) : 0;
          if (!rg && !cg) { el.__gap = false; continue; }
          el.__gap = { rg: rg, cg: cg, col: cs.flexDirection.indexOf('column') === 0, wrap: !!cs.flexWrap && cs.flexWrap !== 'nowrap' };
        }
        var g = el.__gap, seen = 0;
        for (var k = 0; k < el.children.length; k++) {
          var c = el.children[k];
          var ccs = window.getComputedStyle(c);
          if (ccs.display === 'none' || ccs.position === 'absolute' || ccs.position === 'fixed') continue;
          seen += 1;
          if (c.__gapDone) continue;
          c.__gapDone = true;
          if (g.wrap) {
            if (g.cg && !px(ccs.marginRight)) c.style.marginRight = g.cg + 'px';
            if (g.rg && !px(ccs.marginBottom)) c.style.marginBottom = g.rg + 'px';
          } else if (seen > 1) {
            if (g.col) { if (g.rg && !px(ccs.marginTop)) c.style.marginTop = g.rg + 'px'; }
            else if (g.cg && !px(ccs.marginLeft)) c.style.marginLeft = g.cg + 'px';
          }
        }
      }
    };
    var scheduleGaps = function () {
      if (gapPending) return;
      gapPending = true;
      (window.requestAnimationFrame || setTimeout)(fixGaps);
    };
    if (window.MutationObserver) new MutationObserver(scheduleGaps).observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('load', scheduleGaps);
    scheduleGaps();
  }

  App.todayKey = function (d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  };
})();
