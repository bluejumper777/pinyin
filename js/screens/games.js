/* 熊猫老师 · games: App.games.balloon (balloon pop, also the last step of pinyin lessons),
   games hub (route 'games') and six review games (route 'game' {type}). */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  var TONE_COLORS = ['#3fa9f5', '#22c06e', '#ff8a3d', '#ff5c7a'];
  var TONE_NAMES = ['第一声', '第二声', '第三声', '第四声'];
  var BALLOON_COLORS = [
    ['#ff5c7a', '#fff'], ['#ff9f1c', '#fff'], ['#3fa9f5', '#fff'], ['#2fc77a', '#fff'],
    ['#9b7bff', '#fff'], ['#ff6fc0', '#fff'], ['#ffd23f', '#7a5200'], ['#22c1c3', '#fff']
  ];
  var STRING_SVG = '<svg viewBox="0 0 24 60" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M12 0 C 4 14, 20 26, 12 40 S 6 54, 12 60" fill="none" stroke="rgba(90,70,50,.55)" ' +
    'stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  var INITIALS2 = ['zh', 'ch', 'sh'];
  var INITIALS1 = 'bpmfdtnlgkhjqxrzcsyw';

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function arr(x) { return Array.isArray(x) ? x.slice() : (x === undefined || x === null || x === '' ? [] : [x]); }
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function uniqBy(list, key) {
    var seen = {};
    return list.filter(function (x) {
      var k = key(x);
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
  }
  function timers() {
    var ids = [];
    return {
      later: function (fn, ms) {
        var id = setTimeout(function () {
          var i = ids.indexOf(id);
          if (i >= 0) ids.splice(i, 1);
          fn();
        }, ms || 0);
        ids.push(id);
        return id;
      },
      clear: function () { ids.forEach(clearTimeout); ids = []; }
    };
  }
  function splitIni(base) {
    if (INITIALS2.indexOf(base.slice(0, 2)) >= 0) return [base.slice(0, 2), base.slice(2)];
    if (base && INITIALS1.indexOf(base[0]) >= 0) return [base[0], base.slice(1)];
    return ['', base];
  }

  /* ---------- weighting toward weak items (store item stats) ---------- */
  function weakSet(items) {
    var set = {};
    var first = items.filter(function (x) { return x && x.id; })[0];
    if (!first || !App.store.weakItems) return set;
    var prefix = String(first.id).split(':')[0] + ':';
    App.store.weakItems(prefix, 5).forEach(function (id) { set[id] = 1; });
    return set;
  }
  function weightOf(id, weak) {
    var st = id && App.store.itemStats ? App.store.itemStats(id) : null;
    var w;
    if (!st || !st.n) w = 1.6; // never practised
    else {
      var acc = st.ok / st.n;
      var age = Math.min(7, (Date.now() - (st.last || 0)) / 86400000);
      w = 0.5 + (1 - acc) * 3 + age * 0.15 - Math.min(st.streak || 0, 5) * 0.1;
    }
    if (weak[id]) w += 1;
    return Math.max(0.25, w);
  }
  /** up to n distinct items, weighted toward weak ones */
  function pickWeighted(items, n) {
    var weak = weakSet(items);
    var pool = items.map(function (it) { return { it: it, w: weightOf(it.id, weak) }; });
    var out = [];
    while (out.length < n && pool.length) {
      var sum = 0, i;
      for (i = 0; i < pool.length; i++) sum += pool[i].w;
      var r = Math.random() * sum;
      for (i = 0; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
      out.push(pool[i].it);
      pool.splice(i, 1);
    }
    return out;
  }
  /** `rounds` targets: weighted, repeats allowed but never twice in a row, coverage spread out */
  function roundSeq(items, rounds) {
    var weak = weakSet(items);
    var ws = items.map(function (it) { return weightOf(it.id, weak); });
    var out = [], last = -1;
    for (var k = 0; k < rounds; k++) {
      var idx = [], sum = 0, i;
      for (i = 0; i < items.length; i++) {
        if (i !== last || items.length === 1) { idx.push(i); sum += ws[i]; }
      }
      var r = Math.random() * sum, pick = idx[idx.length - 1];
      for (i = 0; i < idx.length; i++) { r -= ws[idx[i]]; if (r <= 0) { pick = idx[i]; break; } }
      out.push(items[pick]);
      ws[pick] *= 0.45;
      last = pick;
    }
    return out;
  }

  /* ---------- tone curve graphic (flat / rising / dip / falling) ---------- */
  var TONE_PATHS = ['M8 11 L56 11', 'M8 33 L56 9', 'M8 15 L27 33 L56 8', 'M8 9 L56 33'];
  function toneSvg(t) {
    var i = clamp((t | 0) - 1, 0, 3);
    var wrap = h('span.gm-tone-svg');
    wrap.innerHTML = '<svg viewBox="0 0 64 42" aria-hidden="true">' +
      '<path d="' + TONE_PATHS[i] + '" fill="none" stroke="' + TONE_COLORS[i] + '" stroke-width="8" ' +
      'stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + TONE_PATHS[i] + '" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 6" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return wrap;
  }

  /* =====================================================================
     A. Balloon pop:  App.games.balloon(el, {items:[{value,label,sound,id?}], rounds, title, prompt, labelCls, intro})
        → Promise<{correct, mistakes, stars, total}> (+ .stop() to abort early)
     ===================================================================== */
  function balloon(el, opts) {
    opts = opts || {};
    var items = uniqBy((opts.items || []).filter(function (x) {
      return x && x.value !== undefined && x.value !== null;
    }), function (x) { return String(x.value); });
    var rounds = Math.max(1, Math.round(opts.rounds || 8));
    var userPrompt = typeof opts.prompt === 'function' ? opts.prompt : null;
    var promptFn = function (it) { return fixSound(userPrompt ? userPrompt(it) : ['找一找'].concat(arr(it.sound))); };
    prepareAudio();
    var labelCls = opts.labelCls || 'py';
    var resolveFn;
    var promise = new Promise(function (r) { resolveFn = r; });
    promise.stop = function () {};
    if (!items.length) { resolveFn({ correct: 0, mistakes: 0, stars: 3, total: 0 }); return promise; }

    var T = timers();
    var targets = roundSeq(items, rounds);
    var current = null;

    var speaker = App.ui.speakerBtn(function () { return current ? promptFn(current) : []; },
      { size: window.innerWidth >= 600 ? 'big' : '' });
    var dots = h('div.quiz-progress.gm-dots');
    var dotEls = range(rounds).map(function () { var d = h('span.dot'); dots.appendChild(d); return d; });
    var play = h('div.gm-bln-play',
      h('div.gm-cloud-lane.l1', h('div.gm-cloud')),
      h('div.gm-cloud-lane.l2', h('div.gm-cloud')),
      h('div.gm-hills'));
    var root = h('div.gm-bln-game',
      h('div.gm-bln-top', speaker,
        h('div.gm-bln-info', opts.title ? h('div.gm-bln-title', opts.title) : null, dots)),
      play);
    el.appendChild(root);

    var W = 360, H = 480, lanesN = 3, bw = 90, bh = 106;
    var balloons = [];
    var round = 0, wrongInRound = 0, firstTry = 0, mistakes = 0;
    var locked = true, finished = false, done = false, alive = true, wasAttached = false;
    var raf = 0, lastTs = 0, clock = 0, promptTimer = null;
    var colorIdx = Math.floor(Math.random() * BALLOON_COLORS.length);

    function attached() { return document.body.contains(root); }
    function isAlive() { return alive && (!wasAttached || attached()); }

    function fit() {
      var r = play.getBoundingClientRect();
      var docTop = r.top + (window.pageYOffset || document.documentElement.scrollTop || 0);
      var vh = window.innerHeight || document.documentElement.clientHeight || 640;
      var hh = Math.max(220, Math.round(vh - docTop - 14));
      var oldH = H;
      play.style.height = hh + 'px';
      // the caller's padding / content below us must not make the page scroll
      var over = (document.documentElement.scrollHeight || 0) - vh;
      if (over > 0 && attached()) { hh = Math.max(220, hh - over); play.style.height = hh + 'px'; }
      W = play.clientWidth || r.width || 360;
      H = hh;
      var maxLanes = clamp(Math.floor(W / 86), 3, 5);
      lanesN = clamp(Math.min(maxLanes, Math.max(3, items.length)), 3, 5);
      bw = Math.round(Math.min((W / lanesN) * 0.84, 150, H * 0.24));
      bh = Math.round(bw * 1.18);
      balloons.forEach(function (b) {
        b.y = b.y * H / oldH;
        if (b.yE !== undefined) b.yE = b.yE * H / oldH;
        b.y0 = b.y0 * H / oldH;
        b.lane = Math.min(b.lane, lanesN - 1);
        sizeBalloon(b);
      });
    }

    function sizeBalloon(b) {
      b.el.style.width = bw + 'px';
      b.el.style.height = bh + 'px';
      var len = String(b.item.label).length;
      var f = labelCls === 'hz' ? (len > 1 ? 0.62 / len : 0.64) : [0.58, 0.58, 0.48, 0.4, 0.33, 0.28, 0.24][Math.min(len, 6)];
      b.lbl.style.fontSize = Math.round(bw * f) + 'px';
      b.str.style.height = Math.round(bh * 0.62) + 'px';
      b.amp = clamp((W / lanesN - bw) / 2 - 2, 2, 9); // sway stays inside the balloon's lane
    }

    function makeBalloon(item, lane, yE, delay) {
      var col = BALLOON_COLORS[colorIdx++ % BALLOON_COLORS.length];
      var lblCls = labelCls === 'hz' ? 'kai' : (labelCls === 'py' ? 'py' : labelCls);
      var lbl = h('span.gm-bln-lbl.' + lblCls + '.gm-lbl-' + labelCls, String(item.label));
      var str = h('span.gm-bln-str', { html: STRING_SVG });
      var inner = h('div.gm-bln-inner', h('div.gm-bln-body', lbl), str);
      var node = h('div.gm-bln', { 'data-value': String(item.value), style: { color: col[1] } }, inner);
      node.style.setProperty('--c', col[0]);
      var b = {
        el: node, inner: inner, lbl: lbl, str: str, item: item, lane: lane, color: col[0],
        state: 'enter', age: 0, delay: delay, dur: 0.9 + Math.random() * 0.35,
        y0: H + 10 + Math.random() * bh * 0.4, yE: yE, y: 0,
        v: (H / 15) * (0.85 + Math.random() * 0.3), vy: 0,
        ph: Math.random() * 6.28, sf: 0.8 + Math.random() * 0.5, amp: 8, sway: 0, wobbleUntil: 0
      };
      b.y = b.y0;
      sizeBalloon(b);
      node.style.transform = 'translate3d(-999px,' + Math.round(b.y) + 'px,0)';
      play.appendChild(node);
      balloons.push(b);
      return b;
    }

    function pickDistractors(target, n) {
      var others = items.filter(function (x) { return String(x.value) !== String(target.value); });
      var out = [], pool = [];
      while (out.length < n) {
        if (!others.length) { out.push(target); continue; }
        if (!pool.length) pool = App.shuffle(others);
        out.push(pool.pop());
      }
      return out;
    }

    function spawnWave(target) {
      var n = lanesN;
      var lanes = App.shuffle(range(n));
      var fr = App.shuffle(range(n).map(function (k) { return 0.16 + 0.46 * (n === 1 ? 0.5 : k / (n - 1)); }));
      var ti = 0;
      for (var k = 0; k < n; k++) { if (fr[k] >= 0.2 && fr[k] <= 0.64) { ti = k; break; } }
      var others = pickDistractors(target, n - 1);
      for (k = 0; k < n; k++) {
        var item = k === ti ? target : others.shift();
        makeBalloon(item, lanes[k], fr[k] * H + (Math.random() - 0.5) * H * 0.04, k * 0.09 + Math.random() * 0.08);
      }
    }

    function isMatch(b) { return !!current && String(b.item.value) === String(current.value); }

    function leave(b) {
      if (b.state === 'popped' || b.state === 'leave') return;
      b.state = 'leave';
      b.vy = b.v;
      b.el.classList.remove('hint');
      b.el.classList.add('leaving');
    }

    function removeBalloon(b) {
      var i = balloons.indexOf(b);
      if (i >= 0) balloons.splice(i, 1);
      if (b.el.parentNode) b.el.parentNode.removeChild(b.el);
    }

    function respawn(b) {
      // reappear already (mostly) visible at the bottom, so 3-5 balloons stay on screen; the target fully
      var keep = !finished && isMatch(b);
      b.y = keep ? H - bh * 1.02 : H - bh * (0.5 + Math.random() * 0.3);
      b.el.classList.remove('respawn');
      void b.el.offsetWidth;
      b.el.classList.add('respawn');
      T.later(function () { b.el.classList.remove('respawn'); }, 450);
    }

    function burst(cx, cy, color) {
      var fx = h('div.gm-burst', { style: { transform: 'translate3d(' + cx + 'px,' + cy + 'px,0)' } },
        h('div.gm-burst-ring'), h('div.gm-burst-star', '⭐'));
      var bits = [];
      for (var i = 0; i < 12; i++) {
        var bit = h('i.gm-bit', { style: { background: i % 3 === 0 ? '#ffd23f' : (i % 3 === 1 ? color : '#fff') } });
        fx.appendChild(bit);
        bits.push(bit);
      }
      play.appendChild(fx);
      void fx.offsetWidth;
      bits.forEach(function (bit, i) {
        var a = (i / bits.length) * Math.PI * 2 + Math.random() * 0.4;
        var d = bw * (0.55 + Math.random() * 0.45);
        bit.style.transform = 'translate3d(' + (Math.cos(a) * d).toFixed(1) + 'px,' + (Math.sin(a) * d).toFixed(1) +
          'px,0) rotate(' + Math.round(Math.random() * 360) + 'deg) scale(0.35)';
        bit.style.opacity = '0';
      });
      T.later(function () { if (fx.parentNode) fx.parentNode.removeChild(fx); }, 900);
    }

    function pop(b) {
      b.state = 'popped';
      b.el.classList.remove('hint');
      b.el.classList.add('popped');
      burst(b.x + b.sway, b.y + bh * 0.45, b.color);
      T.later(function () { removeBalloon(b); }, 300);
    }

    function paintDots() {
      dotEls.forEach(function (d, i) {
        if (i < round) return;
        d.className = 'dot' + (i === round && !finished ? ' now' : '');
      });
    }

    function speak(seq, delay) {
      if (promptTimer) clearTimeout(promptTimer);
      promptTimer = T.later(function () {
        promptTimer = null;
        if (isAlive()) App.audio.seq(seq);
      }, delay || 0);
    }

    function startRound() {
      if (!isAlive()) return;
      if (round >= rounds) { finishGame(); return; }
      current = targets[round];
      wrongInRound = 0;
      paintDots();
      balloons.forEach(leave);
      if (round > 0) App.audio.sfx('whoosh');
      spawnWave(current);
      locked = false;
      root.setAttribute('data-target', String(current.value));
      var say = promptFn(current);
      if (round === 0 && opts.intro) say = arr(opts.intro).concat([250], arr(say));
      speak(say, round === 0 ? 450 : 320);
    }

    function onCorrect(b) {
      locked = true;
      if (promptTimer) { clearTimeout(promptTimer); promptTimer = null; }
      var first = wrongInRound === 0;
      if (first) firstTry += 1;
      if (current.id) App.store.answer(current.id, first);
      if (dotEls[round]) dotEls[round].className = 'dot done' + (first ? ' perfect' : '');
      pop(b);
      App.audio.sfx('pop');
      T.later(function () { App.audio.sfx('correct'); }, 130);
      var said = App.audio.seq([280].concat(App.ui.praise()));
      Promise.race([said, App.sleep(2600)]).then(function () {
        if (!isAlive()) return;
        T.later(function () { round += 1; startRound(); }, 220);
      });
    }

    function onWrong(b) {
      var now = Date.now();
      if (now < b.wobbleUntil) return;
      b.wobbleUntil = now + 550;
      mistakes += 1;
      wrongInRound += 1;
      b.inner.classList.remove('wobble');
      void b.inner.offsetWidth;
      b.inner.classList.add('wobble');
      App.audio.sfx('wrong');
      if (wrongInRound >= 2) {
        balloons.forEach(function (x) { if (isMatch(x) && x.state !== 'leave') x.el.classList.add('hint'); });
      }
      speak(promptFn(current), 380);
    }

    function tap(b) {
      if (!isAlive() || locked || finished) return;
      if (b.state === 'popped' || b.state === 'leave') return;
      if (isMatch(b)) onCorrect(b); else onWrong(b);
    }

    function finishGame() {
      finished = true;
      locked = true;
      current = null;
      root.removeAttribute('data-target');
      paintDots();
      balloons.forEach(leave);
      App.audio.sfx('whoosh');
      T.later(function () {
        done = true;
        var stars = mistakes === 0 ? 3 : (mistakes <= 2 ? 2 : 1);
        resolveFn({ correct: firstTry, mistakes: mistakes, stars: stars, total: rounds });
      }, 700);
    }

    function frame(ts) {
      raf = 0;
      if (!alive) return;
      var on = attached();
      if (!on) {
        if (wasAttached) { destroy(); return; }
        raf = requestAnimationFrame(frame);
        return;
      }
      if (!wasAttached) { wasAttached = true; fit(); }
      var dt = lastTs ? Math.min(0.1, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
      lastTs = ts;
      clock += dt;
      if (play.scrollTop) play.scrollTop = 0;
      if (play.scrollLeft) play.scrollLeft = 0;
      var laneW = W / lanesN;
      for (var i = balloons.length - 1; i >= 0; i--) {
        var b = balloons[i];
        if (b.state === 'popped') continue;
        if (b.state === 'enter') {
          b.age += dt;
          var p = clamp((b.age - b.delay) / b.dur, 0, 1);
          var e = 1 - Math.pow(1 - p, 3);
          b.y = b.y0 + (b.yE - b.y0) * e;
          if (p >= 1) b.state = 'rise';
        } else if (b.state === 'rise') {
          b.y -= b.v * dt;
          if (b.y + bh * 1.65 < 0) respawn(b);
        } else if (b.state === 'leave') {
          b.vy = Math.min(b.vy + 1900 * dt, 1500);
          b.y -= b.vy * dt;
          if (b.y + bh * 1.7 < 0) { removeBalloon(b); continue; }
        }
        b.x = (b.lane + 0.5) * laneW;
        b.sway = Math.sin(clock * b.sf + b.ph) * b.amp;
        var rot = Math.sin(clock * b.sf * 0.8 + b.ph + 1) * 4;
        b.el.style.transform = 'translate3d(' + (b.x - bw / 2 + b.sway).toFixed(1) + 'px,' + b.y.toFixed(1) +
          'px,0) rotate(' + rot.toFixed(2) + 'deg)';
      }
      if (done && !balloons.length) { destroy(); return; }
      raf = requestAnimationFrame(frame);
    }

    function onDown(e) {
      var t = e.target;
      var node = t && t.closest ? t.closest('.gm-bln') : null;
      if (!node) return;
      if (e.cancelable) e.preventDefault();
      for (var i = 0; i < balloons.length; i++) {
        if (balloons[i].el === node) { tap(balloons[i]); return; }
      }
    }
    function onResize() { if (alive) fit(); }

    var downEvents = window.PointerEvent ? ['pointerdown'] : ['touchstart', 'mousedown'];
    downEvents.forEach(function (ev) { play.addEventListener(ev, onDown, { passive: false }); });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    function destroy() {
      if (!alive) return;
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      T.clear();
      promptTimer = null;
      downEvents.forEach(function (ev) { play.removeEventListener(ev, onDown, { passive: false }); });
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    }
    promise.stop = destroy;

    if (attached()) { wasAttached = true; fit(); }
    startRound();
    raf = requestAnimationFrame(frame);
    return promise;
  }

  /* =====================================================================
     learned content (other agents' APIs, used defensively)
     ===================================================================== */
  function listFrom(obj, fn) {
    if (!obj || typeof obj[fn] !== 'function') return [];
    try {
      var r = obj[fn]();
      return Array.isArray(r) ? r : [];
    } catch (e) { console.error(e); return []; }
  }
  function letterSound(label) { return App.chart && App.chart.letterSound ? App.chart.letterSound(label) : []; }
  function sylSound(id) { return App.chart && App.chart.sylSound ? App.chart.sylSound(id) : ['@' + id]; }
  function fixSound(seq) { return App.chart && App.chart.fixSound ? App.chart.fixSound(arr(seq)) : arr(seq); }
  function prepareAudio() { if (App.chart && App.chart.prepare) App.chart.prepare(); }

  function normSyl(x) {
    if (!x) return null;
    var sid = x.id ? String(x.id).replace(/^syl:/, '') : (x.label ? App.sylId(x.label) : '');
    sid = sid.toLowerCase().replace(/ü/g, 'v');
    var m = /^([a-z]+)([1-5])?$/.exec(sid);
    if (!m) return null;
    var tone = m[2] ? Number(m[2]) : 5;
    var snd = fixSound(x.sound);
    return {
      id: x.id || null, sid: m[1] + tone, base: m[1], tone: tone,
      label: x.label || App.toneMark(m[1] + tone),
      sound: snd.length ? snd : (tone < 5 ? sylSound(m[1] + tone) : [])
    };
  }
  function normChar(x) {
    var py = String(x.py || '').split(/[\s,，\/]+/)[0];
    var syl = py ? App.sylId(py) : '';
    var sound = /[1-4]$/.test(syl) ? sylSound(syl) : fixSound(x.sound);
    return { id: x.id || null, c: String(x.c), py: x.py || '', syl: syl, word: x.word || '', emoji: x.emoji || '', sound: sound };
  }

  function gather() {
    prepareAudio();
    var letters = uniqBy(listFrom(App.pinyin, 'learnedLetters').filter(function (x) { return x && x.label; })
      .map(function (x) {
        var s = fixSound(x.sound);
        return { id: x.id || null, value: String(x.label), label: String(x.label), sound: s.length ? s : letterSound(x.label), kind: x.kind };
      }), function (x) { return x.value; });
    var syls = uniqBy(listFrom(App.pinyin, 'learnedSyllables').map(normSyl).filter(Boolean),
      function (x) { return x.sid; });
    var chars = uniqBy(listFrom(App.hanzi, 'learnedChars').filter(function (x) { return x && x.c; }).map(normChar),
      function (x) { return x.c; });
    return {
      letters: letters,
      syls: syls,
      tonal: syls.filter(function (s) { return s.tone >= 1 && s.tone <= 4; }),
      chars: chars,
      charsPic: chars.filter(function (c) { return !!c.emoji; })
    };
  }

  /* =====================================================================
     game builders: each returns a Promise<{stars, ...}>; reg(stopFn) registers cleanup
     ===================================================================== */
  function lenCls(label) {
    var n = String(label).length;
    return n >= 6 ? 'gm-xlong' : (n >= 4 ? 'gm-long' : '');
  }

  function runLetterBalloon(body, c, reg) {
    var p = balloon(body, {
      items: c.letters.map(function (l) { return { id: l.id, value: l.value, label: l.label, sound: l.sound }; }),
      rounds: 8, labelCls: 'py',
      intro: ['气球飞上天啦！', '听一听，点一点对的气球。']
    });
    reg(p.stop);
    return p;
  }

  function runCharBalloon(body, c, reg) {
    var p = balloon(body, {
      items: c.chars.map(function (ch) {
        return { id: ch.id, value: ch.c, label: ch.c, sound: ch.sound.concat(ch.word ? [ch.word] : []) };
      }),
      rounds: 8, labelCls: 'hz',
      intro: ['汉字气球飞上天啦！', '听一听，点一点对的汉字。']
    });
    reg(p.stop);
    return p;
  }

  function similarity(a, b) {
    var s = 0;
    if (a.base === b.base) s += 3;
    var ia = splitIni(a.base), ib = splitIni(b.base);
    if (ia[0] && ia[0] === ib[0]) s += 2;
    if (ia[1] === ib[1]) s += 2;
    if (a.tone === b.tone) s += 0.5;
    return s + Math.random() * 2.5;
  }

  function runListen(body, c) {
    var syls = uniqBy(c.syls.filter(function (s) { return s.sound.length; }), function (s) { return s.label; });
    var nOpt = Math.min(4, syls.length);
    var questions = roundSeq(syls, 6).map(function (t) {
      var others = syls.filter(function (s) { return s.label !== t.label; })
        .map(function (s) { return { s: s, k: similarity(t, s) }; })
        .sort(function (a, b) { return b.k - a.k; })
        .slice(0, nOpt - 1)
        .map(function (x) { return x.s; });
      return {
        prompt: t.sound,
        options: App.shuffle([t].concat(others)).map(function (o) {
          return { value: o.sid, label: o.label, cls: lenCls(o.label) };
        }),
        answer: t.sid,
        item: t.id || undefined
      };
    });
    return App.quiz.run(body, {
      intro: ['听一听，选出你听到的音节。'],
      questions: questions,
      optionCls: 'py',
      columns: nOpt === 3 ? 3 : 2
    });
  }

  function toneCar(base, t) {
    return h('div.gm-car',
      toneSvg(t),
      h('div.gm-car-syl.py', App.toneMark(base + t)),
      h('div.gm-car-wheels', h('i'), h('i')));
  }

  function runTone(body, c) {
    var learnedIds = {};
    c.tonal.forEach(function (s) { learnedIds[s.sid] = s.id || ''; });
    var lastTone = 0;
    var questions = roundSeq(c.tonal, 6).map(function (s) {
      var avail = App.chart && App.chart.tonesOf ? App.chart.tonesOf(s.base) : [];
      if (!avail.length) avail = [s.tone];
      // mostly other tones of the same syllable (when recorded), sometimes the learned one
      var pool = avail.filter(function (t) { return t !== lastTone || avail.length === 1; });
      var t = (Math.random() < 0.35 && pool.indexOf(s.tone) >= 0) ? s.tone : App.pick(pool);
      lastTone = t;
      var id = s.base + t;
      var snd = id === s.sid ? s.sound : sylSound(id);
      return {
        prompt: snd,
        promptView: h('div.gm-tone-prompt',
          h('span.gm-loco', '🚂'),
          h('span.gm-tone-base.py', App.toneMark(s.base))),
        options: [1, 2, 3, 4].map(function (tn) {
          return { value: tn, label: String(tn), view: toneCar(s.base, tn), cls: 'gm-tone-opt gm-t' + tn };
        }),
        answer: t,
        item: learnedIds[id] || undefined,
        after: [TONE_NAMES[t - 1]]
      };
    });
    return App.quiz.run(body, {
      intro: ['声调小火车开来啦！', '听一听，是第几声？'],
      questions: questions,
      columns: 4
    });
  }

  function runPicture(body, c) {
    var pool = c.charsPic;
    var questions = roundSeq(pool, 6).map(function (t) {
      var others = App.shuffle(c.chars.filter(function (x) {
        return x.c !== t.c && String(t.word).indexOf(x.c) < 0;
      })).slice(0, 3);
      var prompt = (t.word ? [t.word] : []).concat(t.sound.length ? [250].concat(t.sound) : []);
      return {
        prompt: prompt,
        promptView: h('div.prompt-view.gm-pic', t.emoji),
        options: App.shuffle([t].concat(others)).map(function (o) { return { value: o.c, label: o.c }; }),
        answer: t.c,
        item: t.id || undefined
      };
    });
    return App.quiz.run(body, {
      intro: ['看一看，听一听，选出对的字。'],
      questions: questions,
      optionCls: 'hz'
    });
  }

  function runMemory(body, c, reg) {
    var mode = c.charsPic.length >= 3 ? 'hz' : 'py';
    var pool = mode === 'hz' ? c.charsPic : c.letters;
    var chosen = pickWeighted(pool, clamp(pool.length, 3, 6));
    var nPairs = chosen.length;
    var cards = [];
    chosen.forEach(function (it, k) {
      if (mode === 'hz') {
        cards.push({ key: k, kind: 'hz', text: it.c, say: it.sound });
        cards.push({ key: k, kind: 'emoji', text: it.emoji, say: it.word ? [it.word] : it.sound });
      } else {
        cards.push({ key: k, kind: 'py', text: it.label, say: it.sound });
        cards.push({ key: k, kind: 'py', text: it.label, say: it.sound });
      }
    });
    cards = App.shuffle(cards);

    var T = timers();
    var alive = true;
    var grid = h('div.gm-mem-grid');
    var wrap = h('div.gm-mem', grid);
    body.appendChild(wrap);
    cards.forEach(function (cd) {
      cd.txt = h('span.gm-mem-txt.' + cd.kind + (cd.kind === 'hz' ? '.kai' : (cd.kind === 'py' ? '.py' : '')), cd.text);
      cd.el = h('button.gm-mem-card', { type: 'button', 'aria-label': '卡片', 'data-k': String(cd.key) },
        h('div.gm-mem-inner',
          h('div.gm-mem-face.gm-mem-back', h('span.gm-mem-paw', '🐼')),
          h('div.gm-mem-face.gm-mem-front', cd.txt)));
      cd.el.addEventListener('click', function () { flip(cd); });
      grid.appendChild(cd.el);
    });

    function isAlive() { return alive && document.body.contains(wrap); }

    function layout() {
      if (!isAlive()) return;
      var n = cards.length;
      var W = wrap.clientWidth || 360;
      var r = grid.getBoundingClientRect();
      var top = r.top + (window.pageYOffset || document.documentElement.scrollTop || 0);
      var avail = Math.max(260, (window.innerHeight || 640) - top - 18);
      var gap = W < 500 ? 10 : 14;
      var best = null;
      for (var cols = 2; cols <= 6; cols++) {
        var rows = Math.ceil(n / cols);
        var cw = (W - gap * (cols - 1)) / cols;
        var chh = (avail - gap * (rows - 1)) / rows;
        var w = Math.min(cw, chh / 1.1, 170);
        var hh = Math.min(chh, w * 1.4); // card shape between 1:1.1 and 1:1.4, filling the screen
        if (!best || w * hh > best.w * best.h + 1) best = { cols: cols, w: w, h: hh };
      }
      var size = Math.max(64, Math.floor(best.w));
      var cardH = Math.max(Math.round(size * 1.1), Math.floor(best.h));
      grid.style.gridTemplateColumns = 'repeat(' + best.cols + ', ' + size + 'px)';
      grid.style.gridGap = gap + 'px';
      grid.style.gap = gap + 'px';
      cards.forEach(function (cd) {
        cd.el.style.width = size + 'px';
        cd.el.style.height = cardH + 'px';
        var len = String(cd.text).length;
        var f = cd.kind === 'hz' ? 0.62 : (cd.kind === 'emoji' ? 0.54 : (len <= 1 ? 0.58 : (len === 2 ? 0.46 : 0.36)));
        cd.txt.style.fontSize = Math.round(size * f) + 'px';
      });
    }

    var open = [], lock = false, matched = 0, mismatches = 0, resolveFn;
    var promise = new Promise(function (r) { resolveFn = r; });

    function flip(cd) {
      if (!isAlive() || lock || cd.done || cd.up) return;
      cd.up = true;
      cd.el.classList.add('up');
      App.audio.sfx('flip');
      open.push(cd);
      if (open.length === 1) { App.audio.seq(cd.say); return; }
      lock = true;
      var a = open[0], b = open[1];
      open = [];
      if (a.key === b.key) {
        matched += 1;
        var last = matched === nPairs;
        var said = App.audio.seq(arr(b.say).concat([{ sfx: 'correct' }], App.ui.praise()));
        T.later(function () {
          a.done = b.done = true;
          a.el.classList.add('done');
          b.el.classList.add('done');
          lock = last;
        }, 450);
        if (last) {
          Promise.race([said, App.sleep(3000)]).then(function () {
            if (!isAlive()) return;
            var stars = mismatches <= nPairs ? 3 : (mismatches <= nPairs * 2 ? 2 : 1);
            T.later(function () { resolveFn({ correct: nPairs, mistakes: mismatches, stars: stars, total: nPairs }); }, 300);
          });
        }
      } else {
        mismatches += 1;
        App.audio.seq(b.say);
        T.later(function () {
          a.up = b.up = false;
          a.el.classList.remove('up');
          b.el.classList.remove('up');
          lock = false;
        }, 1300);
      }
    }

    layout();
    T.later(layout, 60);
    window.addEventListener('resize', layout);
    var intro = mode === 'hz' ? ['翻翻看！', '翻开卡片，帮汉字找到它的图片。'] : ['翻翻看！', '翻开卡片，找到一样的两张。'];
    T.later(function () { if (isAlive()) App.audio.seq(intro); }, 350);
    reg(function () {
      alive = false;
      T.clear();
      window.removeEventListener('resize', layout);
    });
    return promise;
  }

  /* =====================================================================
     B. hub + game route
     ===================================================================== */
  var HINT_PY = '先去学几个拼音，再来玩吧！';
  var HINT_HZ = '先去学几个汉字，再来玩吧！';
  var HINT_ANY = '先去学几个拼音或者汉字，再来玩吧！';

  function joinLabels(list, key, n) {
    return list.slice(0, n).map(function (x) { return x[key]; }).join(' ');
  }

  var GAMES = [
    {
      type: 'balloon', title: '气球找拼音', icon: '🎈', color: 'orange', hint: HINT_PY,
      ok: function (c) { return c.letters.length >= 3; },
      sub: function (c) { return joinLabels(c.letters, 'label', 3); }, subCls: 'py',
      run: runLetterBalloon
    },
    {
      type: 'listen', title: '听音选音节', icon: '👂', color: 'blue', hint: HINT_PY,
      ok: function (c) { return uniqBy(c.syls, function (s) { return s.label; }).length >= 3; },
      sub: function (c) { return joinLabels(c.syls, 'label', 3); }, subCls: 'py',
      run: runListen
    },
    {
      type: 'tone', title: '声调小火车', icon: '🚂', color: 'green', hint: HINT_PY,
      ok: function (c) { return c.tonal.length >= 1; },
      sub: function () { return 'ā á ǎ à'; }, subCls: 'py',
      run: runTone
    },
    {
      type: 'hzballoon', title: '汉字气球', icon: '🎈', badge: '字', color: 'pink', hint: HINT_HZ,
      ok: function (c) { return c.chars.length >= 3; },
      sub: function (c) { return joinLabels(c.chars, 'c', 4); }, subCls: 'kai',
      run: runCharBalloon
    },
    {
      type: 'picture', title: '看图找字', icon: '🖼️', color: 'purple', hint: HINT_HZ,
      ok: function (c) { return c.charsPic.length >= 3; },
      sub: function (c) { return joinLabels(c.charsPic, 'emoji', 3); },
      run: runPicture
    },
    {
      type: 'memory', title: '翻翻看', icon: '🃏', color: 'teal', hint: HINT_ANY,
      ok: function (c) { return c.charsPic.length >= 3 || c.letters.length >= 3; },
      sub: function (c) { return c.charsPic.length >= 3 ? joinLabels(c.charsPic, 'emoji', 3) : joinLabels(c.letters, 'label', 3); },
      run: runMemory
    }
  ];
  function byType(type) { return GAMES.filter(function (g) { return g.type === type; })[0] || null; }

  function gameCard(g, c) {
    var ok = g.ok(c);
    var sub = ok && g.sub ? g.sub(c) : '';
    var card = h('button.gm-card.' + g.color + (ok ? '' : '.locked'), { type: 'button', 'data-game': g.type },
      h('div.gm-card-ico', g.icon, g.badge ? h('span.gm-card-badge.kai', g.badge) : null),
      h('div.gm-card-title', g.title),
      sub ? h('div.gm-card-sub' + (g.subCls ? '.' + g.subCls : ''), sub) : null,
      ok ? null : h('div.gm-card-lock', '🔒'));
    card.addEventListener('click', function () {
      if (ok) {
        App.audio.sfx('tap');
        App.go('game', { type: g.type });
        return;
      }
      App.audio.sfx('tap');
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      App.audio.seq([g.title, 150, g.hint]);
    });
    return card;
  }

  App.route('games', function (el) {
    var c = gather();
    var s = App.ui.screen(el, { title: '玩游戏', back: 'home', cls: 'gm-hub', sayTitle: ['玩游戏'] });
    var any = c.letters.length || c.syls.length || c.chars.length;
    var say = any ? ['想玩什么游戏呀？', '点一点吧！'] : ['先去学一课，再来玩游戏吧！'];
    s.body.appendChild(App.ui.mascot({ text: any ? '想玩什么游戏呀？' : '先去学一课，再来玩游戏吧！', say: say }));
    if (!any) {
      s.body.appendChild(h('div.gm-empty',
        App.ui.btn('去学拼音', { icon: '🅰️', cls: 'big primary pulse', onclick: function () { App.go('pinyin'); } })));
    }
    var grid = h('div.gm-cards');
    GAMES.forEach(function (g) { grid.appendChild(gameCard(g, c)); });
    s.body.appendChild(grid);
    var t = setTimeout(function () { App.audio.seq(say); }, 350);
    return function () { clearTimeout(t); };
  });

  App.route('game', function (el, params) {
    var g = byType(params && params.type);
    if (!g) return App.routes.games(el, {});
    var c = gather();
    var s = App.ui.screen(el, { title: g.title, back: 'games', cls: 'gm-screen gm-type-' + g.type, sayTitle: [g.title] });
    if (!g.ok(c)) {
      s.body.appendChild(App.ui.mascot({ text: g.hint, say: [g.hint] }));
      s.body.appendChild(h('div.gm-empty',
        App.ui.btn('回去', { icon: '⬅', cls: 'big primary', onclick: function () { App.go('games'); } })));
      var t0 = setTimeout(function () { App.audio.seq([g.hint]); }, 350);
      return function () { clearTimeout(t0); };
    }
    var alive = true;
    var stopFn = null;
    var p;
    try {
      p = g.run(s.body, c, function (fn) { stopFn = fn; });
    } catch (e) {
      console.error(e);
      p = Promise.resolve(null);
    }
    p.then(function (res) {
      if (!alive || !res) return null;
      var stars = clamp(res.stars || 1, 1, 3);
      App.store.addStars(stars);
      return App.ui.celebrate({ stars: stars }).then(function () {
        if (!alive) return;
        if (App.plan && App.plan.onDone('game', { type: g.type, stars: stars })) return;
        App.go('games');
      });
    });
    return function () {
      alive = false;
      if (stopFn) { try { stopFn(); } catch (e) { console.error(e); } }
    };
  });

  App.games = {
    balloon: balloon,
    toneSvg: toneSvg,
    TONE_COLORS: TONE_COLORS
  };
})();
