/* 熊猫老师 · 四线三格 pinyin letter writer (LETTERS agent).
 *
 *   App.letterWriter.mount(el, { text: 'b' | 'ai', onDone(result), demo: true, sound: ['@bo1'] }) -> { destroy() }
 *       result = { mistakes, stars }
 *   App.letterWriter.has(text)        -> true if every letter of text has path data
 *   App.letterWriter.preview(text, {height, debug}) -> <canvas> static letter on a four-line grid
 *
 * Flow: teacher demo (pencil writes every stroke) -> child traces stroke by stroke with a finger
 * (green start dot + arrows) -> lenient shape check -> stars + 再写一次 / 完成.
 * Letter paths come from App.data.letters (js/data/letters.js), in grid units (one space = 1).
 */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  /* ---------- tuning (grid units: one space of the grid = 1) ---------- */
  var GAP = 0.25;          // gap between letters of a multi-letter text
  var PAD_Y = 0.2;         // room above the top line / below the bottom line
  var MARGIN_X = 0.45;     // minimum room left / right of the text
  var MAX_W = 760, MAX_S = 170, MIN_S = 30;
  var N_RES = 32;          // resample size for checking
  var DOT_LEN = 0.2;       // strokes shorter than this are dots
  var TAP_LEN = 0.06;      // child paths shorter than this are taps, not attempts
  var SPEED = 1.7;         // demo writing speed, units per second
  var W_FAINT = 0.2, W_INK = 0.13, W_LETTER = 0.13, W_HI = 0.2;
  var C = {
    line: '#97d8b2', base: '#ff8f8f', band: 'rgba(151,216,178,0.13)',
    faint: '#ebe4dc', hi: 'rgba(255,203,80,0.62)', arrow: '#ff8a1f',
    demo: '#3fa9f5', ink: '#ff6fa5', done: '#ff6fa5'
  };
  var DEBUG_COLORS = ['#2f8ff0', '#f0558f', '#20b866', '#7f5cf2', '#ff7a2f', '#c99a00'];

  /* ---------- geometry ---------- */
  function dist(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }
  function cumLen(pts) {
    var c = [0];
    for (var i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1], pts[i]));
    return c;
  }
  function pointAt(pts, cum, d) {
    var n = pts.length - 1;
    if (d <= 0 || n < 1) return [pts[0][0], pts[0][1]];
    if (d >= cum[n]) return [pts[n][0], pts[n][1]];
    var i = 1;
    while (i < n && cum[i] < d) i++;
    var seg = cum[i] - cum[i - 1], f = seg > 0 ? (d - cum[i - 1]) / seg : 0;
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  }
  function resample(pts, n) {
    var cum = cumLen(pts), total = cum[cum.length - 1], out = [];
    for (var i = 0; i < n; i++) out.push(pointAt(pts, cum, total * i / (n - 1)));
    return out;
  }
  function segDist(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    var x = a[0] + dx * t - p[0], y = a[1] + dy * t - p[1];
    return Math.sqrt(x * x + y * y);
  }
  function polyDist(p, pts) {
    if (pts.length < 2) return dist(p, pts[0]);
    var m = Infinity;
    for (var i = 1; i < pts.length; i++) { var d = segDist(p, pts[i - 1], pts[i]); if (d < m) m = d; }
    return m;
  }
  /** Shoelace area of the path closed by its chord; sign = turning direction. */
  function signedArea(pts) {
    var a = 0, n = pts.length;
    for (var i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
    return a / 2;
  }

  function prep(pts) {
    var cum = cumLen(pts), len = cum[cum.length - 1];
    var st = { pts: pts, cum: cum, len: len, dot: len < DOT_LEN, area: signedArea(pts) };
    if (st.dot) {
      var sx = 0, sy = 0;
      pts.forEach(function (p) { sx += p[0]; sy += p[1]; });
      st.center = [sx / pts.length, sy / pts.length];
    }
    return st;
  }

  /* ---------- text -> strokes ---------- */
  function chars(text) {
    var s = String(text === undefined || text === null ? '' : text);
    if (s.normalize) s = s.normalize('NFC');
    s = s.toLowerCase().replace(/\s+/g, '').replace(/v/g, '\u00fc').replace(/\u0251/g, 'a').replace(/\u0261/g, 'g');
    return s.split('');
  }
  function compose(text) {
    var data = App.data.letters || {}, x = 0, strokes = [], letters = [];
    chars(text).forEach(function (ch) {
      var d = data[ch];
      if (!d) return;
      if (letters.length) x += GAP;
      var first = strokes.length;
      d.strokes.forEach(function (s) {
        strokes.push(prep(s.map(function (p) { return [p[0] + x, p[1]]; })));
      });
      letters.push({ ch: ch, x: x, w: d.w, first: first, n: d.strokes.length });
      x += d.w;
    });
    return { w: x, strokes: strokes, letters: letters };
  }
  function has(text) {
    var data = App.data.letters || {}, cs = chars(text);
    if (!cs.length) return false;
    for (var i = 0; i < cs.length; i++) if (!data[cs[i]]) return false;
    return true;
  }

  /* ---------- checking a child's stroke ---------- */
  function check(path, st) {
    var cum = cumLen(path), len = cum[cum.length - 1];
    if (st.dot) {
      if (len < TAP_LEN) return { ok: dist(path[0], st.center) < 0.45, dot: true };
      var c = [0, 0];
      path.forEach(function (p) { c[0] += p[0]; c[1] += p[1]; });
      c[0] /= path.length; c[1] /= path.length;
      return { ok: dist(c, st.center) < 0.45 && dist(path[0], st.center) < 0.55 && len < 0.9, dot: true };
    }
    if (len < TAP_LEN) return { tap: true, ok: false };
    var rc = resample(path, N_RES), rr = resample(st.pts, N_RES);
    var mean = 0, ordered = 0;
    for (var i = 0; i < N_RES; i++) { mean += polyDist(rc[i], st.pts); ordered += dist(rc[i], rr[i]); }
    mean /= N_RES; ordered /= N_RES;
    var r = {
      mean: mean, ordered: ordered,
      start: dist(rc[0], rr[0]), end: dist(rc[N_RES - 1], rr[N_RES - 1]),
      ratio: len / st.len, area: signedArea(rc)
    };
    var dirOk = true;
    if (Math.abs(st.area) > 0.12) dirOk = r.area * st.area > 0; // loops: same turning direction
    // short strokes (t / f bars) get a little absolute slack for over-long starts and ends
    var maxRatio = Math.max(2, 1 + 0.6 / st.len);
    r.ok = r.mean < 0.3 && r.start < 0.5 && r.end < 0.55 && r.ratio >= 0.45 && r.ratio <= maxRatio &&
      r.ordered < 0.5 && dirOk;
    return r;
  }

  /* ---------- drawing ---------- */
  function makeLayout(comp, availW, maxH) {
    var units = 3 + 2 * PAD_Y;
    var W = Math.max(140, Math.min(availW, MAX_W));
    var s = Math.min(W / (comp.w + 2 * MARGIN_X), maxH / units, MAX_S);
    s = Math.max(MIN_S, s);
    W = Math.round(W);
    return { W: W, H: Math.round(s * units), s: s, ox: (W - comp.w * s) / 2, oy: PAD_Y * s };
  }
  function fixedLayout(comp, height, marginX) {
    var units = 3 + 2 * PAD_Y, s = height / units, m = marginX === undefined ? 0.35 : marginX;
    var W = Math.round((comp.w + 2 * m) * s);
    return { W: W, H: Math.round(height), s: s, ox: (W - comp.w * s) / 2, oy: PAD_Y * s };
  }
  function sizeCanvas(cv, L, dpr) {
    cv.width = Math.round(L.W * dpr);
    cv.height = Math.round(L.H * dpr);
    cv.style.width = L.W + 'px';
    cv.style.height = L.H + 'px';
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  function X(L, x) { return L.ox + x * L.s; }
  function Y(L, y) { return L.oy + y * L.s; }

  function drawGrid(ctx, L) {
    ctx.clearRect(0, 0, L.W, L.H);
    ctx.fillStyle = C.band;
    ctx.fillRect(0, Y(L, 1), L.W, L.s);
    for (var k = 0; k < 4; k++) {
      ctx.strokeStyle = k === 2 ? C.base : C.line;
      ctx.lineWidth = k === 2 ? Math.max(2, L.s * 0.024) : Math.max(1.25, L.s * 0.014);
      ctx.beginPath();
      ctx.moveTo(0, Y(L, k));
      ctx.lineTo(L.W, Y(L, k));
      ctx.stroke();
    }
  }
  /** Draw a stroke (optionally only its first `upto` units of length). */
  function drawStroke(ctx, L, st, color, wu, upto) {
    var full = upto === undefined || upto >= st.len;
    if (st.dot) {
      var f = full ? 1 : Math.max(0, upto / st.len);
      if (f <= 0) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(X(L, st.center[0]), Y(L, st.center[1]), Math.max(1, wu * L.s * 0.7 * (0.35 + 0.65 * f)), 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    var pts = st.pts, cum = st.cum;
    ctx.strokeStyle = color;
    ctx.lineWidth = wu * L.s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(X(L, pts[0][0]), Y(L, pts[0][1]));
    for (var i = 1; i < pts.length; i++) {
      if (!full && cum[i] > upto) {
        var p = pointAt(pts, cum, upto);
        ctx.lineTo(X(L, p[0]), Y(L, p[1]));
        break;
      }
      ctx.lineTo(X(L, pts[i][0]), Y(L, pts[i][1]));
    }
    ctx.stroke();
  }
  function tangent(st, d) {
    var a = pointAt(st.pts, st.cum, Math.max(0, d - 0.05)), b = pointAt(st.pts, st.cum, Math.min(st.len, d + 0.05));
    var dx = b[0] - a[0], dy = b[1] - a[1], m = Math.sqrt(dx * dx + dy * dy) || 1;
    return [dx / m, dy / m];
  }
  function chevron(ctx, L, p, dir, size, minPx) {
    var a = Math.max(size * L.s, minPx || 0), b = a * 0.95;
    var cx = X(L, p[0]), cy = Y(L, p[1]);
    var px = -dir[1], py = dir[0];
    ctx.beginPath();
    ctx.moveTo(cx - dir[0] * a * 0.5 + px * b, cy - dir[1] * a * 0.5 + py * b);
    ctx.lineTo(cx + dir[0] * a * 0.7, cy + dir[1] * a * 0.7);
    ctx.lineTo(cx - dir[0] * a * 0.5 - px * b, cy - dir[1] * a * 0.5 - py * b);
    ctx.stroke();
  }
  /** Direction arrows along the current stroke. */
  function drawArrows(ctx, L, st, color) {
    if (st.dot) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, 0.034 * L.s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var first = Math.min(0.3, st.len * 0.4);
    for (var d = first; d <= st.len - 0.08; d += 0.4) chevron(ctx, L, pointAt(st.pts, st.cum, d), tangent(st, d), 0.07, 7);
  }
  /** Debug rendering: stroke colors, numbered start points, arrowheads at the ends. */
  function drawDebug(ctx, L, comp) {
    comp.strokes.forEach(function (st, i) {
      var col = DEBUG_COLORS[i % DEBUG_COLORS.length];
      drawStroke(ctx, L, st, col, 0.1);
      if (!st.dot) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = Math.max(1.5, 0.025 * L.s);
        ctx.lineCap = 'round';
        chevron(ctx, L, pointAt(st.pts, st.cum, st.len * 0.55), tangent(st, st.len * 0.55), 0.045);
      }
    });
    comp.strokes.forEach(function (st, i) {
      var p = st.dot ? st.center : st.pts[0], col = DEBUG_COLORS[i % DEBUG_COLORS.length];
      var r = Math.max(6, 0.075 * L.s);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(X(L, p[0]) + (st.dot ? r * 1.4 : 0), Y(L, p[1]), r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + Math.round(r * 1.4) + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), X(L, p[0]) + (st.dot ? r * 1.4 : 0), Y(L, p[1]) + 0.5);
    });
  }

  /** Static letter on a four-line grid (gallery, previews). */
  function preview(text, o) {
    o = o || {};
    var comp = compose(text);
    var L = fixedLayout(comp, o.height || 120, o.marginX);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cv = h('canvas.lw-preview');
    var ctx = sizeCanvas(cv, L, dpr);
    drawGrid(ctx, L);
    if (o.debug) drawDebug(ctx, L, comp);
    else comp.strokes.forEach(function (st) { drawStroke(ctx, L, st, o.color || '#4a3426', W_LETTER); });
    return cv;
  }

  /* ---------- the interactive writer ---------- */
  var active = null; // most recent instance (debug helpers)

  function mount(host, opts) {
    opts = opts || {};
    var comp = compose(opts.text);
    var N = comp.strokes.length;
    var sound = opts.sound ? [].concat(opts.sound) : null;
    var alive = true, tok = 0, raf = 0, timers = [];
    var phase = 'init', cur = 0, fails = 0, mistakes = 0, result = null, finished = false, lastCheck = null;
    var showFaint = false, fxMode = 'none', demoUpto = null; // demoUpto: {i, d, color}
    var L = null, lastW = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var ctxBg = null, ctxFx = null, ctxInk = null;
    var startPt = null, pencilPt = null;
    var ink = [], inkDrawn = 0, activeId = null, rect = null, inkRaf = 0;

    var cvBg = h('canvas.lw-cv'), cvFx = h('canvas.lw-cv.lw-fx'), cvInk = h('canvas.lw-cv.lw-ink');
    var startDot = h('div.lw-start.hidden', h('i'));
    var pencil = h('div.lw-pencil.hidden', { 'aria-hidden': 'true' }, '\u270f\ufe0f');
    var stage = h('div.lw-stage', cvBg, cvFx, startDot, cvInk, pencil);
    var stepsEl = h('div.lw-steps');
    var replayBtn = h('button.lw-replay', { type: 'button', 'aria-label': '再看一遍' }, '\ud83d\udc40');
    var bar = h('div.lw-bar', replayBtn, stepsEl);
    var doneBox = h('div.lw-done.hidden');
    var root = h('div.lw', stage, bar, doneBox);
    host.appendChild(root);

    if (!N) {
      stage.classList.add('hidden');
      bar.classList.add('hidden');
    }

    /* ----- small async helpers (all cancel themselves when tok changes) ----- */
    function stale(t) { return !alive || t !== tok; }
    function wait(ms) {
      return new Promise(function (resolve) {
        var id = setTimeout(function () { resolve(); }, ms);
        timers.push(id);
      });
    }
    function speak(seq, cap) {
      var p = App.audio.seq(seq);
      return cap ? Promise.race([p, wait(cap)]) : p;
    }
    function animate(dur, onFrame) {
      var t = tok;
      return new Promise(function (resolve) {
        var t0 = 0;
        function frame(now) {
          if (stale(t)) { resolve(false); return; }
          if (!t0) t0 = now;
          var p = Math.min(1, (now - t0) / dur);
          onFrame(p);
          if (p < 1) raf = requestAnimationFrame(frame);
          else resolve(true);
        }
        raf = requestAnimationFrame(frame);
      });
    }
    function ease(p) { return 0.5 - 0.5 * Math.cos(Math.PI * p); }

    /* ----- layout ----- */
    var measured = false; // false while the host is not in the document yet
    function availWidth() {
      var w = root.clientWidth || host.clientWidth;
      measured = w > 0;
      return w || Math.max(200, (window.innerWidth || 360) - 32);
    }
    function relayout(force) {
      if (!alive || !N) return;
      var aw = availWidth();
      if (activeId !== null) rect = stage.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 640;
      var maxH = opts.maxHeight || vh * 0.55;
      var nl = makeLayout(comp, aw, maxH);
      if (!force && L && nl.W === L.W && nl.H === L.H) return;
      L = nl;
      lastW = aw;
      stage.style.width = L.W + 'px';
      stage.style.height = L.H + 'px';
      ctxBg = sizeCanvas(cvBg, L, dpr);
      ctxFx = sizeCanvas(cvFx, L, dpr);
      ctxInk = sizeCanvas(cvInk, L, dpr);
      var r = Math.round(Math.max(13, Math.min(24, 0.12 * L.s)));
      startDot.style.width = startDot.style.height = (2 * r) + 'px';
      startDot.style.marginLeft = startDot.style.marginTop = (-r) + 'px';
      pencil.style.fontSize = Math.round(Math.max(30, Math.min(66, 0.42 * L.s))) + 'px';
      redrawAll();
    }
    var resizeQueued = false;
    function onResize() {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () { resizeQueued = false; relayout(false); });
    }
    var ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { if (availWidth() !== lastW) onResize(); });
      ro.observe(root);
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    /* ----- rendering ----- */
    function drawBase() {
      drawGrid(ctxBg, L);
      if (showFaint) comp.strokes.forEach(function (st) { drawStroke(ctxBg, L, st, C.faint, W_FAINT); });
      for (var i = 0; i < cur && i < N; i++) drawStroke(ctxBg, L, comp.strokes[i], C.done, W_LETTER);
    }
    function drawFx() {
      ctxFx.clearRect(0, 0, L.W, L.H);
      if (fxMode === 'guide' && cur < N) {
        var st = comp.strokes[cur];
        drawStroke(ctxFx, L, st, C.hi, W_HI);
        drawArrows(ctxFx, L, st, C.arrow);
      } else if (fxMode === 'demo' && demoUpto) {
        for (var i = demoUpto.from; i < demoUpto.i; i++) drawStroke(ctxFx, L, comp.strokes[i], demoUpto.color, W_LETTER);
        drawStroke(ctxFx, L, comp.strokes[demoUpto.i], demoUpto.color, W_LETTER, demoUpto.d);
      } else if (fxMode === 'final') {
        comp.strokes.forEach(function (st) { drawStroke(ctxFx, L, st, C.done, W_LETTER); });
      }
    }
    function redrawInk() {
      ctxInk.clearRect(0, 0, L.W, L.H);
      inkDrawn = 0;
      drawInk();
    }
    function redrawAll() {
      if (!L) return;
      drawBase();
      drawFx();
      redrawInk();
      placeStart(startPt);
      placePencil(pencilPt);
    }
    function placeStart(p) {
      startPt = p;
      if (!p || !L) { startDot.classList.add('hidden'); return; }
      startDot.classList.remove('hidden');
      startDot.style.transform = 'translate(' + X(L, p[0]).toFixed(1) + 'px,' + Y(L, p[1]).toFixed(1) + 'px)';
    }
    function placePencil(p) {
      pencilPt = p;
      if (!p || !L) { pencil.classList.add('hidden'); return; }
      pencil.classList.remove('hidden');
      var fs = parseFloat(pencil.style.fontSize) || 40;
      pencil.style.transform = 'translate(' + (X(L, p[0]) - fs * 0.12).toFixed(1) + 'px,' + (Y(L, p[1]) - fs * 0.9).toFixed(1) + 'px)';
    }
    function startOf(st) { return st.dot ? st.center : st.pts[0]; }

    function updateSteps() {
      if (stepsEl.childNodes.length !== N) {
        stepsEl.innerHTML = '';
        for (var i = 0; i < N; i++) stepsEl.appendChild(h('span'));
      }
      Array.prototype.forEach.call(stepsEl.childNodes, function (d, i) {
        d.className = i < cur ? 'done' : (i === cur && phase !== 'demo' && phase !== 'done' ? 'now' : '');
      });
      replayBtn.disabled = phase !== 'trace';
    }

    /* ----- demo ----- */
    function demoStroke(i, from, color) {
      var t = tok, st = comp.strokes[i];
      placeStart(startOf(st));
      placePencil(startOf(st));
      fxMode = 'demo';
      demoUpto = { from: from, i: i, d: 0, color: color };
      drawFx();
      return wait(260).then(function () {
        if (stale(t)) return false;
        var dur = st.dot ? 300 : Math.min(2400, 250 + st.len / SPEED * 1000);
        return animate(dur, function (p) {
          var d = ease(p) * st.len;
          demoUpto.d = d;
          drawFx();
          placePencil(st.dot ? st.center : pointAt(st.pts, st.cum, d));
        });
      });
    }
    function fadeFx() {
      cvFx.classList.add('lw-fade');
      return wait(380).then(function () {
        cvFx.classList.remove('lw-fade');
      });
    }
    function runDemo() {
      var t = ++tok;
      phase = 'demo';
      showFaint = false;
      cur = 0;
      fxMode = 'none';
      clearInkNow();
      hideDone();
      redrawAll();
      updateSteps();
      return speak(['看熊猫老师写一写。'], 3500).then(function () {
        if (stale(t)) return false;
        var i = 0;
        function next() {
          if (stale(t)) return Promise.resolve(false);
          if (i >= N) return Promise.resolve(true);
          var k = i++;
          return demoStroke(k, 0, C.demo).then(function (ok) {
            if (!ok || stale(t)) return false;
            return wait(220).then(next);
          });
        }
        return next();
      }).then(function (ok) {
        if (!ok || stale(t)) return false;
        placePencil(null);
        placeStart(null);
        return (sound ? speak(sound, 2500) : Promise.resolve()).then(function () { return wait(450); });
      }).then(function (ok) {
        if (ok === false || stale(t)) return false;
        return fadeFx().then(function () {
          if (stale(t)) return false;
          startTrace(true);
          return true;
        });
      });
    }

    /* ----- tracing ----- */
    function startTrace(sayIt) {
      tok++;
      phase = 'trace';
      cur = 0; fails = 0; mistakes = 0; result = null; finished = false;
      showFaint = true;
      fxMode = 'guide';
      demoUpto = null;
      clearInkNow();
      hideDone();
      placePencil(null);
      placeStart(N ? startOf(comp.strokes[0]) : null);
      redrawAll();
      updateSteps();
      if (sayIt) App.audio.seq(['轮到你啦！跟着箭头写一写。']);
    }
    function nextStroke() {
      cur += 1;
      fails = 0;
      drawBase();
      if (cur >= N) { finish(); return; }
      phase = 'trace';
      fxMode = 'guide';
      drawFx();
      placeStart(startOf(comp.strokes[cur]));
      placePencil(null);
      updateSteps();
    }
    function accept() {
      App.audio.sfx('correct');
      clearInkNow();
      nextStroke();
    }
    function reject() {
      var t = ++tok;
      App.audio.sfx('wrong');
      mistakes += 1;
      fails += 1;
      phase = 'busy';
      updateSteps();
      fadeInk();
      if (fails >= 3) {
        // never get stuck: the teacher finishes this stroke
        App.audio.seq(['没关系，看老师帮你写。']);
        return wait(420).then(function () {
          if (stale(t)) return;
          fxMode = 'none';
          drawFx();
          return demoStroke(cur, cur, C.done).then(function (ok) {
            if (!ok || stale(t)) return;
            placePencil(null);
            fxMode = 'none';
            drawFx();
            nextStroke();
          });
        });
      }
      App.audio.seq(['再试一次，从绿点开始写。']);
      return wait(420).then(function () {
        if (stale(t)) return;
        return demoStroke(cur, cur, C.demo).then(function (ok) {
          if (!ok || stale(t)) return;
          return wait(300).then(function () {
            if (stale(t)) return;
            placePencil(null);
            phase = 'trace';
            fxMode = 'guide';
            drawFx();
            placeStart(startOf(comp.strokes[cur]));
            updateSteps();
          });
        });
      });
    }
    function replay() {
      if (!alive || !N) return;
      App.audio.sfx('tap');
      if (phase === 'trace' && cur < N) {
        var t = ++tok;
        phase = 'busy';
        updateSteps();
        clearInkNow();
        App.audio.seq(['看熊猫老师写一写。']);
        demoStroke(cur, cur, C.demo).then(function (ok) {
          if (!ok || stale(t)) return;
          return wait(300).then(function () {
            if (stale(t)) return;
            placePencil(null);
            phase = 'trace';
            fxMode = 'guide';
            drawFx();
            placeStart(startOf(comp.strokes[cur]));
            updateSteps();
          });
        });
      }
    }
    replayBtn.addEventListener('click', replay);

    function hint() {
      startDot.classList.remove('lw-ping');
      void startDot.offsetWidth;
      startDot.classList.add('lw-ping');
      if (!App.audio.speaking()) App.audio.seq(['从绿点开始写。']);
    }

    function finish() {
      tok++;
      phase = 'done';
      finished = true;
      placeStart(null);
      placePencil(null);
      showFaint = false;
      cur = N;
      drawBase();
      fxMode = 'final';
      drawFx();
      updateSteps();
      var stars = mistakes === 0 ? 3 : (mistakes <= 2 ? 2 : 1);
      result = { mistakes: mistakes, stars: stars };
      var c = comp.w / 2, cx = X(L, c), cy = Y(L, 1.5);
      cvFx.style.transformOrigin = cx.toFixed(0) + 'px ' + cy.toFixed(0) + 'px';
      cvFx.classList.remove('lw-happy');
      void cvFx.offsetWidth;
      cvFx.classList.add('lw-happy');
      sparkles(cx, cy);
      App.audio.sfx('star');
      App.audio.seq((sound ? sound.concat([200]) : []).concat(['写得真好！']));
      showDone(stars);
    }
    function sparkles(cx, cy) {
      var em = ['\u2b50', '\u2728', '\ud83c\udf1f', '\u2b50', '\u2728', '\ud83c\udf1f'];
      em.forEach(function (e, i) {
        var a = (i / em.length) * Math.PI * 2 - Math.PI / 2, r = L.s * 1.15;
        var sp = h('span.lw-spark', { style: { left: cx + 'px', top: cy + 'px', animationDelay: (i * 0.04) + 's' } }, e);
        sp.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px');
        sp.style.setProperty('--dy', Math.round(Math.sin(a) * r * 0.8) + 'px');
        stage.appendChild(sp);
        var id = setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 1400);
        timers.push(id);
      });
    }
    function showDone(stars) {
      doneBox.innerHTML = '';
      var starsEl = App.ui.starsView(stars);
      starsEl.classList.add('lw-stars');
      var again = App.ui.btn('再写一次', { icon: '\ud83d\udd01', cls: 'blue', onclick: function () { startTrace(true); } });
      var ok = App.ui.btn('完成', {
        icon: '\u2705', cls: 'big primary pulse',
        onclick: function () {
          if (!result) return;
          var r = result;
          if (typeof opts.onDone === 'function') opts.onDone({ mistakes: r.mistakes, stars: r.stars });
        }
      });
      doneBox.appendChild(starsEl);
      doneBox.appendChild(h('div.lw-done-btns', again, ok));
      doneBox.classList.remove('hidden');
      bar.classList.add('hidden');
      var id = setTimeout(function () {
        if (!alive || !doneBox.getBoundingClientRect) return;
        var r = doneBox.getBoundingClientRect(), vh = window.innerHeight || 0;
        if (vh && r.bottom > vh) {
          try { doneBox.scrollIntoView({ block: 'end', behavior: 'smooth' }); } catch (e) { doneBox.scrollIntoView(false); }
        }
      }, 450);
      timers.push(id);
    }
    function hideDone() {
      doneBox.classList.add('hidden');
      doneBox.innerHTML = '';
      bar.classList.remove('hidden');
      cvFx.classList.remove('lw-happy');
    }

    /* ----- child ink ----- */
    function clearInkNow() {
      ink = [];
      inkDrawn = 0;
      cvInk.classList.remove('lw-fade');
      if (ctxInk && L) ctxInk.clearRect(0, 0, L.W, L.H);
    }
    function fadeInk() {
      cvInk.classList.add('lw-fade');
      var id = setTimeout(function () {
        if (!alive) return;
        if (activeId === null) {
          ink = [];
          inkDrawn = 0;
          if (ctxInk) ctxInk.clearRect(0, 0, L.W, L.H);
        }
        cvInk.classList.remove('lw-fade');
      }, 380);
      timers.push(id);
    }
    function drawInk() {
      inkRaf = 0;
      if (!ctxInk || !L || !ink.length) return;
      var c = ctxInk;
      c.strokeStyle = C.ink;
      c.fillStyle = C.ink;
      c.lineWidth = W_INK * L.s;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      if (inkDrawn === 0) {
        c.beginPath();
        c.arc(X(L, ink[0][0]), Y(L, ink[0][1]), W_INK * L.s / 2, 0, Math.PI * 2);
        c.fill();
        inkDrawn = 1;
      }
      if (inkDrawn >= ink.length) return;
      // smooth with midpoint quadratic curves
      c.beginPath();
      var i = Math.max(1, inkDrawn);
      var p0 = ink[i - 1];
      var m0 = i >= 2 ? [(ink[i - 2][0] + p0[0]) / 2, (ink[i - 2][1] + p0[1]) / 2] : p0;
      c.moveTo(X(L, m0[0]), Y(L, m0[1]));
      for (; i < ink.length; i++) {
        var a = ink[i - 1], b = ink[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        c.quadraticCurveTo(X(L, a[0]), Y(L, a[1]), X(L, m[0]), Y(L, m[1]));
      }
      c.stroke();
      inkDrawn = ink.length;
    }
    function finishInkLine() {
      // the smoothed path stops at the last midpoint: draw the tail to the final point
      if (!ink.length || !ctxInk) return;
      var n = ink.length;
      if (n >= 2) {
        var a = ink[n - 2], b = ink[n - 1];
        ctxInk.beginPath();
        ctxInk.moveTo(X(L, (a[0] + b[0]) / 2), Y(L, (a[1] + b[1]) / 2));
        ctxInk.lineTo(X(L, b[0]), Y(L, b[1]));
        ctxInk.stroke();
      }
    }
    function queueInk() { if (!inkRaf) inkRaf = requestAnimationFrame(drawInk); }
    function toGrid(e) {
      return [(e.clientX - rect.left - L.ox) / L.s, (e.clientY - rect.top - L.oy) / L.s];
    }
    function addPoint(e) {
      var p = toGrid(e), q = ink[ink.length - 1];
      if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.012) return;
      ink.push(p);
    }
    function down(e) {
      if (!alive || phase !== 'trace' || activeId !== null || !L) return;
      if (e.button !== undefined && e.button > 0) return;
      if (e.preventDefault) e.preventDefault();
      activeId = e.pointerId === undefined ? 'touch' : e.pointerId;
      if (e.pointerId !== undefined && stage.setPointerCapture) {
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      rect = stage.getBoundingClientRect();
      clearInkNow();
      ink.push(toGrid(e));
      queueInk();
    }
    function move(e) {
      if (activeId === null || (e.pointerId !== undefined && e.pointerId !== activeId)) return;
      if (e.preventDefault) e.preventDefault();
      var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (list && list.length) list.forEach(addPoint);
      else addPoint(e);
      queueInk();
    }
    function up(e) {
      if (activeId === null || (e.pointerId !== undefined && e.pointerId !== activeId)) return;
      if (e.clientX !== undefined) addPoint(e);
      activeId = null;
      if (inkRaf) { cancelAnimationFrame(inkRaf); inkRaf = 0; }
      drawInk();
      finishInkLine();
      if (phase !== 'trace') return;
      var res = check(ink, comp.strokes[cur]);
      lastCheck = res;
      if (res.tap) { clearInkNow(); hint(); return; }
      if (res.ok) accept();
      else reject();
    }
    function cancel(e) {
      if (activeId === null || (e.pointerId !== undefined && e.pointerId !== activeId)) return;
      activeId = null;
      clearInkNow();
    }

    var listeners = [];
    function listen(target, type, fn, opt) { target.addEventListener(type, fn, opt); listeners.push([target, type, fn, opt]); }
    if (window.PointerEvent) {
      listen(stage, 'pointerdown', down);
      listen(stage, 'pointermove', move);
      listen(stage, 'pointerup', up);
      listen(stage, 'pointercancel', cancel);
      listen(stage, 'lostpointercapture', function (e) { if (activeId === e.pointerId) up(e); });
    } else {
      // very old browsers (iOS 12): touch + mouse fallback. Follow only the finger that started the stroke:
      // a resting palm or second finger must not end the stroke or add points to it.
      var touchId = null;
      var touchXY = function (fn, start) {
        return function (e) {
          var list = e.changedTouches, t = null;
          if (!list || !list.length) return;
          e.preventDefault();
          if (start) {
            if (touchId !== null && e.touches && e.touches.length > 1) return;
            t = list[0];
            touchId = t.identifier;
          } else {
            for (var i = 0; i < list.length; i++) if (list[i].identifier === touchId) t = list[i];
            if (!t) return;
            if (e.type !== 'touchmove') touchId = null;
          }
          fn({ clientX: t.clientX, clientY: t.clientY, preventDefault: function () { /* done */ } });
        };
      };
      listen(stage, 'touchstart', touchXY(down, true), { passive: false });
      listen(stage, 'touchmove', touchXY(move), { passive: false });
      listen(stage, 'touchend', touchXY(up), { passive: false });
      listen(stage, 'touchcancel', touchXY(cancel), { passive: false });
      listen(stage, 'mousedown', down);
      listen(window, 'mousemove', move);
      listen(window, 'mouseup', up);
    }

    /* ----- lifecycle ----- */
    function destroy() {
      if (!alive) return;
      alive = false;
      tok++;
      if (raf) cancelAnimationFrame(raf);
      if (inkRaf) cancelAnimationFrame(inkRaf);
      timers.forEach(clearTimeout);
      timers = [];
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners = [];
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (ro) ro.disconnect();
      if (root.parentNode) root.parentNode.removeChild(root);
      if (active === api) active = null;
    }

    var api = {
      destroy: destroy,
      restart: function () { startTrace(true); },
      _state: function () {
        return { phase: phase, stroke: cur, strokes: N, mistakes: mistakes, fails: fails, result: result, finished: finished, check: lastCheck };
      },
      _screenPoints: function (i, n) {
        if (!L || i < 0 || i >= N) return [];
        var st = comp.strokes[i], r = stage.getBoundingClientRect();
        var pts = st.dot ? [st.center, [st.center[0] + 0.01, st.center[1] + 0.01]] : resample(st.pts, n || 24);
        return pts.map(function (p) { return [Math.round((r.left + X(L, p[0])) * 10) / 10, Math.round((r.top + Y(L, p[1])) * 10) / 10]; });
      },
      _layout: function () { return L; }
    };
    active = api;

    relayout(true);
    if (!measured && N) {
      // host not in the document yet: measure again on the next frames
      var tries = 0;
      var retry = function () {
        if (!alive) return;
        tries++;
        relayout(false);
        if (!measured && tries < 60) requestAnimationFrame(retry);
      };
      requestAnimationFrame(retry);
    }
    if (N) {
      if (opts.demo === false) {
        var t0 = setTimeout(function () { if (alive) startTrace(true); }, 200);
        timers.push(t0);
      } else {
        runDemo();
      }
    }
    return api;
  }

  App.letterWriter = {
    mount: mount,
    has: has,
    preview: preview,
    compose: compose,
    check: check,
    /** Debug: page (viewport) coordinates of stroke i of the most recently mounted writer. */
    _debugScreenPoints: function (i, n) { return active ? active._screenPoints(i, n) : []; },
    _debugState: function () { return active ? active._state() : null; },
    _debugActive: function () { return active; }
  };

  /* ---------- dev route: #/dev-letters?all=1 (gallery) or #/dev-letters?t=ang&demo=0 ---------- */
  App.route('dev-letters', function (el, params) {
    var s = App.ui.screen(el, { title: 'dev letters', back: 'home' });
    var body = s.body;
    if (params.all) {
      var size = parseInt(params.h, 10) || 150;
      var order = 'a o e i u ü b p m f d t n l g k h j q x z c s r y w'.split(' ');
      var extra = (params.words || 'ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong zh ch sh').split(' ');
      var gal = h('div.lw-gallery');
      order.concat(params.words === '0' ? [] : extra).forEach(function (t) {
        gal.appendChild(h('div.lw-cell', preview(t, { height: size, debug: params.plain ? false : true }),
          h('div.lw-cell-label.py', t + (App.letterWriter.has(t) ? '' : ' ?'))));
      });
      body.appendChild(gal);
      return null;
    }
    var text = params.t || 'b';
    var links = h('div.lw-devlinks');
    'a o e i u ü b p m f d t n l g k h j q x z c s r y w ai ang üe zh ing'.split(' ').forEach(function (t) {
      links.appendChild(h('a.py', { href: '#/dev-letters?t=' + encodeURIComponent(t) + (params.demo ? '&demo=' + params.demo : '') }, t));
    });
    var holder = h('div.lw-devholder');
    body.appendChild(holder);
    body.appendChild(links);
    var w = mount(holder, {
      text: text,
      demo: params.demo !== '0',
      sound: params.s ? params.s.split(',') : null,
      onDone: function (r) { App.letterWriter._lastResult = r; App.ui.toast('done ' + r.stars + ' / ' + r.mistakes); }
    });
    return function () { w.destroy(); };
  });
})();
