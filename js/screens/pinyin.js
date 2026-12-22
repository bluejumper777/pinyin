/* 熊猫老师 · 学拼音 screens (PINYIN agent)
 *   pinyin                  journey map: one big round node per lesson along a winding road
 *   pinyin-lesson {id}      lesson overview: big title, step buttons, one big 开始/继续 button
 *   pinyin-step {id, step}  learn 认一认 | listen 听一听 | tones 声调 | spell 拼一拼 | write 写一写 | game 玩一玩
 * Exposes App.pinyin.learnedLetters(), App.pinyin.learnedSyllables(), App.pinyin.nextLesson()
 * (see tools/DEV-CONTRACT.md). Curriculum: App.data.pinyin.lessons (js/data/pinyin.js). */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;
  var TRACK = 'py';
  var SVGNS = 'http://www.w3.org/2000/svg';

  var STEPS = {
    learn: { name: '认一认', icon: '👀', color: 'orange', say: ['认一认'],
      doneTitle: '都认识啦！', doneSay: ['真棒！', '这些拼音你都认识啦！'] },
    listen: { name: '听一听', icon: '👂', color: 'blue', say: ['听一听'],
      doneTitle: '耳朵真灵！', doneSay: ['你的耳朵真灵！'] },
    tones: { name: '声调', icon: '🎵', color: 'purple', say: ['声调'],
      doneTitle: '声调真棒！', doneSay: ['四个声调，你听得真准！'] },
    spell: { name: '拼一拼', icon: '🧩', color: 'pink', say: ['拼一拼'],
      doneTitle: '拼得真好！', doneSay: ['你会拼音节啦！'] },
    write: { name: '写一写', icon: '✏️', color: 'green', say: ['写一写'],
      doneTitle: '写得真好！', doneSay: ['这些字母你都会写啦！'] },
    game: { name: '玩一玩', icon: '🎈', color: 'teal', say: ['玩一玩'],
      doneTitle: '玩得真棒！', doneSay: ['气球都找到啦！'] }
  };
  var DEFAULT_STEPS = ['learn', 'listen', 'write', 'game'];

  // textbook colours: 声母 blue, 韵母 red, 整体认读 green (cls = text colour, box = container accent)
  var KINDS = {
    initial: { cls: 'k-ini', box: 'kc-ini', name: '声母', say: ['声母'] },
    final: { cls: 'k-fin', box: 'kc-fin', name: '韵母', say: ['韵母'] },
    whole: { cls: 'k-whole', box: 'kc-whole', name: '整体认读', say: ['整体认读音节'] }
  };
  var INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x',
    'r', 'z', 'c', 's', 'y', 'w'];
  // letters children mix up: preferred as listen-quiz distractors
  var CONFUSE = [['b', 'd', 'p', 'q'], ['m', 'n'], ['f', 't'], ['n', 'l'], ['zh', 'z'], ['ch', 'c'], ['sh', 's'],
    ['ui', 'iu'], ['ie', 'üe'], ['an', 'ang'], ['in', 'ing'], ['en', 'eng'], ['un', 'ün'], ['ai', 'ei'], ['ao', 'ou']];
  var XS = [50, 76, 50, 24]; // map: node x positions (% of width), repeating

  /* ------------------------------------------------------------------ small helpers */
  function arr(x) { return Array.isArray(x) ? x.slice() : (x === undefined || x === null || x === '' ? [] : [x]); }
  /** seq with '@…' file aliases fixed (App.chart knows ju4 -> jv4); empty items dropped */
  function fix(seq) {
    var s = arr(seq).filter(function (x) { return x !== undefined && x !== null && x !== ''; });
    return App.chart && typeof App.chart.fixSound === 'function' ? App.chart.fixSound(s) : s;
  }
  function norm(t) { return String(t || '').toLowerCase().replace(/v/g, 'ü'); }
  function pureZh(s) {
    return typeof s === 'string' && /[\u3400-\u9fff]/.test(s) && !/[A-Za-z\u00c0-\u024f\u1e00-\u1eff]/.test(s);
  }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function lenCls(t) {
    var n = String(t || '').length;
    return n >= 6 ? 'py-l6' : (n >= 4 ? 'py-l4' : (n === 3 ? 'py-l3' : ''));
  }
  function toneOf(marked) {
    var m = /([1-5])$/.exec(App.sylId(marked));
    return m ? Number(m[1]) : 5;
  }
  function toneSvg(t) {
    if (!(t >= 1 && t <= 4) || !App.games || typeof App.games.toneSvg !== 'function') return null;
    try { return App.games.toneSvg(t); } catch (e) { return null; }
  }
  function isInitial(t) { return INITIALS.indexOf(norm(t)) >= 0; }
  function setBtn(b, label, icon) {
    var l = b.querySelector('.btn-lbl'), i = b.querySelector('.btn-ico');
    if (l) l.textContent = label;
    if (i && icon) i.textContent = icon;
  }
  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
    return e;
  }
  function centerOn(el) {
    if (!el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect(), vh = window.innerHeight || 640;
    if (r.top >= 96 && r.bottom <= vh - 40) return;
    var y = Math.max(0, r.top + (window.pageYOffset || 0) - vh / 2 + r.height / 2);
    try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  /** Per-route lifetime: timers, cleanup callbacks, alive flag. */
  function scope() {
    var timers = [], fns = [], alive = true;
    var sc = {
      alive: function () { return alive; },
      later: function (fn, ms) {
        var id = setTimeout(function () {
          var i = timers.indexOf(id);
          if (i >= 0) timers.splice(i, 1);
          if (alive) fn();
        }, ms || 0);
        timers.push(id);
        return id;
      },
      /** resolves after ms while the route is alive (never after leaving) */
      wait: function (ms) { return new Promise(function (resolve) { sc.later(function () { resolve(true); }, ms); }); },
      add: function (fn) { fns.push(fn); },
      dispose: function () {
        if (!alive) return;
        alive = false;
        timers.forEach(clearTimeout);
        timers = [];
        fns.splice(0).forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      }
    };
    return sc;
  }

  /* ------------------------------------------------------------------ data helpers */
  function lessons() { return (App.data.pinyin && App.data.pinyin.lessons) || []; }
  function findLesson(id) {
    var ls = lessons();
    for (var i = 0; i < ls.length; i++) if (ls[i] && ls[i].id === id) return { lesson: ls[i], index: i };
    return null;
  }
  function lessonUnlocked(i) {
    var ls = lessons();
    return App.store.isUnlocked(TRACK, i, i > 0 && ls[i - 1] ? ls[i - 1].id : null);
  }
  function lessonDone(l) { return App.store.isLessonDone(TRACK, l.id); }
  function stepsOf(l) {
    var list = Array.isArray(l.steps) && l.steps.length ? l.steps : DEFAULT_STEPS;
    var seen = {};
    return list.filter(function (s) {
      if (!STEPS[s] || seen[s]) return false;
      seen[s] = 1;
      return true;
    });
  }
  function stepStars(l, step) { return App.store.stepStars(TRACK, l.id, step) || 0; }
  /** steps open one after another (a step opens when the previous one has a star) */
  function stepOpen(l, k) {
    if (k <= 0 || App.store.settings().unlockAll || lessonDone(l)) return true;
    return stepStars(l, stepsOf(l)[k - 1]) >= 1;
  }
  /** 0..3 stars for the map: the lesson's step stars summed, scaled to 3 */
  function lessonStars(l) {
    var st = stepsOf(l);
    if (!st.length) return 0;
    var rec = App.store.lessonSteps(TRACK, l.id) || {};
    var sum = 0;
    st.forEach(function (s) { sum += Math.min(3, rec[s] || 0); });
    return Math.max(0, Math.min(3, Math.round(sum / st.length)));
  }
  function allStepsStarred(l) {
    var st = stepsOf(l);
    return st.length > 0 && st.every(function (s) { return stepStars(l, s) > 0; });
  }
  /** Close lessons whose steps all have stars but were never marked done (app closed during the last
   *  celebration, or progress set by a parent tool). Their celebration waits in `pendingDone` until the
   *  map or the lesson page is shown. */
  var pendingDone = []; // [{id, sticker}]
  function heal() {
    lessons().forEach(function (l) {
      if (l && !lessonDone(l) && allStepsStarred(l)) pendingDone.push({ id: l.id, sticker: App.store.completeLesson(TRACK, l.id) });
    });
  }
  /** pending celebrations (of one lesson, or all when id is omitted), removed from the queue */
  function takePending(id) {
    var out = pendingDone.filter(function (p) { return !id || p.id === id; });
    pendingDone = pendingDone.filter(function (p) { return !!id && p.id !== id; });
    return out;
  }
  function celebrateHealed(sc, list, then) {
    var sticker = null;
    list.forEach(function (p) { if (!sticker && p.sticker) sticker = p.sticker; });
    var l = findLesson(list[list.length - 1].id);
    sc.later(function () {
      App.ui.celebrate({ stars: l ? lessonStars(l.lesson) : 3, title: '这一课学完啦！', sticker: sticker, say: ['太棒了！', '这一课你全部学会啦！'] })
        .then(function () { if (sc.alive() && then) then(); });
    }, 300);
  }
  function lessonTouched(l) {
    if (lessonDone(l)) return true;
    var rec = App.store.lessonSteps(TRACK, l.id) || {};
    return Object.keys(rec).some(function (k) { return rec[k] > 0; });
  }
  function isLetter(c) { return !!c && (c.type === 'letter' || (!c.type && !!c.text)) && !!c.id && !!c.text; }
  function kindOf(c) { return KINDS[c && c.kind] || KINDS.final; }
  function soundOf(c) { return fix(c && c.sound); }
  function sayOf(c) { var s = arr(c && c.say); return s.length ? fix(s) : soundOf(c); }
  function soundKey(c) { return arr(c && c.sound).join('|'); }

  /** all letter cards of all lessons by id: { map: {id: {card, li}}, list: [{card, li}] } */
  var indexCache = null, indexFor = null;
  function cardIndex() {
    var ls = lessons();
    if (indexCache && indexFor === ls) return indexCache;
    var map = {}, list = [];
    ls.forEach(function (l, li) {
      (l.cards || []).forEach(function (c) {
        if (!isLetter(c) || map[c.id]) return;
        var e = { card: c, li: li };
        map[c.id] = e;
        list.push(e);
      });
    });
    indexCache = { map: map, list: list };
    indexFor = ls;
    return indexCache;
  }

  /* ------------------------------------------------------------------ public API */
  function learnedLetters() {
    var out = [], seen = {};
    lessons().forEach(function (l) {
      if (!lessonTouched(l)) return;
      (l.cards || []).forEach(function (c) {
        if (!isLetter(c) || seen[c.id]) return;
        seen[c.id] = 1;
        out.push({ id: 'py:' + c.id, label: c.text, sound: arr(c.sound), kind: c.kind || 'final' });
      });
    });
    return out;
  }
  function learnedSyllables() {
    var out = [], seen = {};
    function add(label, sound) {
      if (!label) return;
      var sid = App.sylId(label), id = 'syl:' + sid;
      if (seen[id]) return;
      seen[id] = 1;
      var snd = arr(sound);
      if (!snd.length && /[1-4]$/.test(sid)) snd = ['@' + sid];
      out.push({ id: id, label: label, sound: snd });
    }
    lessons().forEach(function (l) {
      if (stepStars(l, 'spell') > 0) {
        arr(l.spellQuiz).forEach(function (q) { if (q) add(q.answer, q.sound); });
        arr(l.spellDemo).forEach(function (d) { if (d) add(d.result, d.sound); });
      }
      if (stepStars(l, 'tones') > 0) arr(l.tones).forEach(function (t) { if (t) add(t.answer, t.sound); });
    });
    return out;
  }
  function nextLesson() {
    heal();
    var ls = lessons();
    for (var i = 0; i < ls.length; i++) {
      if (ls[i] && !lessonDone(ls[i]) && lessonUnlocked(i)) return { id: ls[i].id, title: ls[i].title, index: i };
    }
    return null;
  }
  App.pinyin = { learnedLetters: learnedLetters, learnedSyllables: learnedSyllables, nextLesson: nextLesson };

  /* ================================================================== pinyin: journey map */
  // rough advance widths (em) of the pinyin font, used to fit node titles into the circle
  var GLYPH_EM = { ' ': 0.27, m: 0.88, w: 0.8, i: 0.28, l: 0.28, j: 0.3, f: 0.36, t: 0.38, r: 0.4 };
  function textEm(s) {
    var w = 0;
    for (var i = 0; i < s.length; i++) w += GLYPH_EM[s.charAt(i)] || 0.58;
    return w;
  }
  /** 'an en in un ün' -> ['an en in', 'un ün'] + font size as a fraction of the node diameter */
  function titleLines(title) {
    var words = String(title || '').trim().split(/\s+/).filter(Boolean);
    var full = words.join(' ');
    var lines = [full];
    if (full.length > 7 && words.length > 1) {
      var best = null;
      for (var k = 1; k < words.length; k++) {
        var a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
        var m = Math.max(textEm(a), textEm(b));
        if (!best || m < best.m) best = { m: m, lines: [a, b] };
      }
      lines = best.lines;
    }
    var widest = 0;
    lines.forEach(function (x) { widest = Math.max(widest, textEm(x)); });
    // biggest size whose widest line fits the chord of the inner circle (radius 0.44) at the line's far edge
    var f = 0.34;
    for (; f > 0.12; f -= 0.01) {
      var edge = (lines.length > 1 ? 1.04 : 0.52) * f;
      var chord = 2 * Math.sqrt(Math.max(0, 0.44 * 0.44 - edge * edge)) * 0.9;
      if (widest * f <= chord) break;
    }
    return { lines: lines, size: 'calc(var(--node) * ' + f.toFixed(2) + ')' };
  }

  /** Winding road through the node centres (viewBox: 100 wide, 100 per row, stretched to the track). */
  function buildRoad(n, reached) {
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push([XS[i % XS.length], i * 100 + 50]);
    function through(to) {
      var d = 'M' + pts[0][0] + ' ' + pts[0][1];
      for (var j = 1; j <= to; j++) {
        var a = pts[j - 1], b = pts[j];
        d += ' C' + a[0] + ' ' + (a[1] + 50) + ' ' + b[0] + ' ' + (b[1] - 50) + ' ' + b[0] + ' ' + b[1];
      }
      return d;
    }
    var svg = svgEl('svg', { 'class': 'py-road', viewBox: '0 0 100 ' + ((n + 1) * 100), preserveAspectRatio: 'none',
      'aria-hidden': 'true', focusable: 'false' });
    var all = through(n);
    var layers = [['py-road-edge', all], ['py-road-base', all]];
    if (reached > 0) layers.push(['py-road-done', through(reached)]);
    layers.push(['py-road-dash', all]);
    layers.forEach(function (x) {
      svg.appendChild(svgEl('path', { 'class': x[0], d: x[1], 'vector-effect': 'non-scaling-stroke' }));
    });
    return svg;
  }

  App.route('pinyin', function (el) {
    var sc = scope();
    heal();
    var healed = takePending();
    var ls = lessons();
    var s = App.ui.screen(el, { title: '学拼音', back: 'home', cls: 'py-map-screen', sayTitle: ['学拼音'] });
    var next = nextLesson();
    var allDone = ls.length > 0 && !next;
    var say, text;
    if (!ls.length) { say = ['拼音课还没有准备好。']; text = '拼音课还没有准备好'; }
    else if (allDone) { say = ['拼音全部学完啦！你真棒！', '想复习哪一课，就点一点它。']; text = '全部学完啦！点一点，复习一下'; }
    else if (!lessonTouched(ls[0])) { say = ['我们来学拼音吧！', '点一点跳动的圆圈，开始第一课。']; text = '点一点跳动的圆圈，开始学吧！'; }
    else { say = ['接着学拼音吧！', '点一点跳动的圆圈。']; text = '点一点跳动的圆圈'; }
    s.body.appendChild(App.ui.mascot({ text: text, say: say, small: true }));

    if (!ls.length) {
      s.body.appendChild(h('div.py-note', App.ui.btn('回到首页', { icon: '🏠', cls: 'big primary', onclick: function () { App.go('home'); } })));
      sc.later(function () { App.audio.seq(say); }, 350);
      return sc.dispose;
    }

    var n = ls.length;
    var reached = allDone ? n : (next ? next.index : 0);
    var track = h('div.py-track', buildRoad(n, reached));
    var currentNode = null;
    ls.forEach(function (l, i) {
      var unlocked = lessonUnlocked(i), done = lessonDone(l), current = !!(next && next.id === l.id);
      var state = done ? 'done' : (current ? 'current' : (unlocked ? 'open' : 'locked'));
      var tl = titleLines(l.title);
      var node = h('button.py-node.c-' + (i % 6) + '.' + state + (current ? '.pulse' : ''), {
        type: 'button', 'aria-label': '第' + (i + 1) + '课 ' + (l.title || ''), style: { left: XS[i % XS.length] + '%' }
      },
      h('span.py-node-num', String(i + 1)),
      h('span.py-node-title.py', { style: { fontSize: tl.size } }, tl.lines.map(function (t) { return h('span', t); })),
      done ? h('span.py-node-check', '✓') : null,
      unlocked ? null : h('span.py-node-lock', '🔒'),
      unlocked ? h('span.py-node-stars', App.ui.starsView(lessonStars(l))) : null,
      current ? h('span.py-flag', h('span.py-flag-in', '🚩 开始')) : null);
      node.addEventListener('click', function () {
        if (!unlocked) {
          App.audio.sfx('wrong');
          restart(node, 'shake');
          App.audio.seq(['先学完前面的课哦。']);
          return;
        }
        App.audio.sfx('tap');
        App.go('pinyin-lesson', { id: l.id });
      });
      if (current) currentNode = node;
      track.appendChild(h('div.py-row.t' + (i % 4) + (Math.floor(i / 4) % 2 ? '.lap' : ''), node));
    });
    var goal = h('button.py-goal' + (allDone ? '.on' : ''), { type: 'button', 'aria-label': '奖杯', style: { left: XS[n % XS.length] + '%' } });
    goal.addEventListener('click', function () {
      restart(goal, 'wiggle');
      App.audio.seq(allDone ? ['你真棒！拼音全部学完啦！'] : ['学完所有的课，就能拿到奖杯哦！']);
    });
    track.appendChild(h('div.py-row.py-goal-row.t' + (n % 4), goal));

    s.body.appendChild(h('div.py-map',
      h('div.py-sky', { 'aria-hidden': 'true' }, h('i.py-sun'), h('i.py-cloud.c1'), h('i.py-cloud.c2'), h('i.py-cloud.c3')),
      track));

    if (currentNode) sc.later(function () { centerOn(currentNode); }, 180);
    if (healed.length) {
      celebrateHealed(sc, healed, function () { App.audio.seq(say); });
    } else {
      sc.later(function () { App.audio.seq(say); }, 350);
    }
    return sc.dispose;
  });

  /* ================================================================== pinyin-lesson: overview */
  function titleTokens(l) {
    var words = String(l.title || '').trim().split(/\s+/).filter(Boolean);
    var cards = (l.cards || []).filter(isLetter);
    return words.map(function (w) {
      var c = null;
      for (var i = 0; i < cards.length && !c; i++) if (norm(cards[i].text) === norm(w)) c = cards[i];
      var tok = h('button.py-tok.py.' + (c ? kindOf(c).cls : 'k-none'), { type: 'button', 'aria-label': w }, w);
      tok.addEventListener('click', function () {
        restart(tok, 'py-boing');
        if (c) App.audio.seq(soundOf(c));
      });
      return tok;
    });
  }

  App.route('pinyin-lesson', function (el, params) {
    var f = findLesson(params.id);
    if (!f || !lessonUnlocked(f.index)) { App.go('pinyin'); return null; }
    var l = f.lesson, sc = scope(), steps = stepsOf(l);
    heal();
    var healed = takePending(l.id);
    var s = App.ui.screen(el, { title: '第' + (f.index + 1) + '课', back: 'pinyin', cls: 'py-lesson-screen', sayTitle: fix(l.intro) });

    var doneN = steps.filter(function (st) { return stepStars(l, st) > 0; }).length;
    var allDone = steps.length > 0 && doneN === steps.length;
    var nextK = -1;
    for (var k = 0; k < steps.length; k++) if (!stepStars(l, steps[k])) { nextK = k; break; }

    var say, text;
    if (!steps.length) { say = ['这一课还没有准备好。']; text = '这一课还没有准备好'; }
    else if (!doneN) { say = fix(l.intro).concat([300, '点一点大按钮，开始吧！']); text = '点一点大按钮，开始吧！'; }
    else if (!allDone) { say = ['接着学吧！', 200].concat(STEPS[steps[nextK]].say); text = '接着学：' + STEPS[steps[nextK]].name; }
    else { say = ['这一课学完啦！', '想再学一次，就点一点大按钮。']; text = '这一课学完啦！'; }

    var tl = String(l.title || '').replace(/\s+/g, '').length;
    var head = h('div.py-lhead.c-' + (f.index % 6),
      h('div.py-ltitle.' + (tl > 9 ? 'lt-l' : (tl > 6 ? 'lt-m' : 'lt-s')), titleTokens(l)),
      l.name ? h('div.py-lname', l.name) : null);
    s.body.appendChild(h('div.py-ltop', head, App.ui.mascot({ text: text, say: say, small: true })));

    var grid = h('div.py-steps.n' + steps.length);
    steps.forEach(function (st, k) {
      var d = STEPS[st], stars = stepStars(l, st), open = stepOpen(l, k);
      var state = stars > 0 ? 'done' : (k === nextK && open ? 'next' : (open ? 'open' : 'locked'));
      var b = h('button.py-step.s-' + d.color + '.' + state, { type: 'button', 'aria-label': d.name },
        h('span.py-step-num', String(k + 1)),
        h('span.py-step-ico', d.icon),
        h('span.py-step-lbl', d.name),
        open ? App.ui.starsView(stars) : h('span.py-step-lock', '🔒'),
        stars > 0 ? h('span.py-step-check', '✓') : null);
      b.addEventListener('click', function () {
        if (!open) {
          App.audio.sfx('wrong');
          restart(b, 'shake');
          App.audio.seq(['先学完前面的一步哦。']);
          return;
        }
        App.audio.sfx('tap');
        App.go('pinyin-step', { id: l.id, step: st });
      });
      grid.appendChild(b);
    });
    s.body.appendChild(grid);

    if (steps.length) {
      var target = allDone ? steps[0] : steps[nextK];
      s.root.appendChild(App.ui.nextStepBar({
        label: allDone ? '再学一次' : (doneN ? '继续' : '开始'), icon: allDone ? '🔁' : '👉',
        onclick: function () { App.go('pinyin-step', { id: l.id, step: target }); }
      }));
    }

    if (healed.length) celebrateHealed(sc, healed, function () { App.go('pinyin'); });
    else sc.later(function () { App.audio.seq(say); }, 350);
    return sc.dispose;
  });

  /* ================================================================== pinyin-step */
  function stepPills(l, steps, k) {
    return h('div.py-pills', steps.map(function (st, j) {
      var d = STEPS[st];
      var cls = j === k ? '.now' : (stepStars(l, st) > 0 ? '.done' : '');
      return h('div.py-pill' + cls, h('span.py-pill-ico', d.icon), h('span.py-pill-lbl', d.name));
    }));
  }
  function nextStepAfter(l, k) {
    var st = stepsOf(l);
    if (k + 1 < st.length) return st[k + 1];
    for (var i = 0; i < st.length; i++) if (!stepStars(l, st[i])) return st[i];
    return null;
  }

  /** Friendly "nothing to do here" panel with a 继续 button (never a dead end). */
  function emptyStep(ctx, o) {
    o = o || {};
    ctx.body.appendChild(h('div.py-note.card.pop-in',
      h('div.py-note-ico', '🐼'),
      h('div.py-note-text', o.text || '这一步先跳过，我们继续吧！')));
    ctx.s.root.appendChild(App.ui.nextStepBar({ label: '继续', onclick: function () { ctx.done(3); } }));
    ctx.sc.later(function () { App.audio.seq(o.say || ['这一步先跳过，我们继续吧！']); }, 350);
  }

  /** Shrink el's font-size (from its CSS size) until it is no wider than box. */
  function fitWidth(el, box, min) {
    function run() {
      if (!el.parentNode) return;
      el.style.fontSize = '';
      var fs = parseFloat(window.getComputedStyle(el).fontSize) || 100;
      var max = box.clientWidth - 8;
      for (var g = 0; max > 0 && el.offsetWidth > max && fs > min && g < 40; g++) {
        fs -= 4;
        el.style.fontSize = fs + 'px';
      }
    }
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  }

  /* ---------- learn 认一认 ---------- */
  function fitBig(el) {
    function run() {
      if (!el.parentNode) return;
      el.style.fontSize = '';
      var max = el.parentNode.clientWidth - 6;
      var fs = parseFloat(window.getComputedStyle(el).fontSize) || 160;
      for (var guard = 0; max > 0 && el.offsetWidth > max && fs > 72 && guard < 24; guard++) {
        fs -= 8;
        el.style.fontSize = fs + 'px';
      }
    }
    requestAnimationFrame(run);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  }

  function toneRow(c, sc, k) {
    var snds = arr(c.toneSounds);
    var tok = 0;
    var btns = c.tones.map(function (t, j) {
      var b = h('button.py-tone.' + k.cls + '.tone-' + (j + 1) + (lenCls(t) ? '.' + lenCls(t) : ''), { type: 'button', 'aria-label': t },
        h('span.py-tone-txt.py', t), toneSvg(j + 1));
      b.addEventListener('click', function () { playOne(j); });
      return b;
    });
    var all = h('button.py-tone-all', { type: 'button', 'aria-label': '四个声调' }, '🔊');
    all.addEventListener('click', function () { App.audio.sfx('tap'); playAll(); });
    function light(j) { btns.forEach(function (b, x) { b.classList.toggle('on', x === j); }); }
    function stop() { tok += 1; light(-1); all.classList.remove('playing'); }
    function playOne(j) {
      var my = ++tok;
      all.classList.remove('playing');
      light(j);
      Promise.all([App.audio.seq(fix(snds[j])), App.sleep(500)]).then(function () { if (my === tok) light(-1); });
    }
    function playAll() {
      var my = ++tok, j = 0;
      all.classList.add('playing');
      (function step() {
        if (my !== tok || !sc.alive()) return;
        if (j >= btns.length) { stop(); return; }
        var cur = j++;
        light(cur);
        Promise.all([App.audio.seq(fix(snds[cur])), App.sleep(520)]).then(function (r) {
          if (my !== tok) return;
          if (r[0] === false) { stop(); return; } // other speech took over
          sc.later(step, 180);
        });
      })();
    }
    return { el: h('div.py-tones', all, btns), stop: stop };
  }

  function letterView(c, sc) {
    var k = kindOf(c);
    var big = h('button.py-big.py.' + k.cls + (String(c.text).length > 2 ? '.long' : ''), { type: 'button', 'aria-label': c.text }, c.text);
    big.addEventListener('click', function () { restart(big, 'py-boing'); App.audio.seq(soundOf(c)); });
    var tag = h('button.py-kind.' + k.box, { type: 'button' }, k.name);
    tag.addEventListener('click', function () { App.audio.seq(k.say); });
    var pic = null;
    if (c.emoji || c.picture) {
      var emo = c.emoji ? h('span.py-pic-emoji', c.emoji) : null;
      pic = h('button.py-pic', { type: 'button', 'aria-label': c.picture || c.text }, emo, c.picture ? h('span.py-pic-cap', c.picture) : null);
      pic.addEventListener('click', function () { if (emo) restart(emo, 'wiggle'); App.audio.seq(sayOf(c)); });
    }
    var tones = c.tones && c.tones.length ? toneRow(c, sc, k) : null;
    var el = h('div.py-card.py-lcard.' + k.box + '.pop-in',
      h('div.py-lmain', tag, h('div.py-big-wrap', big), tones ? tones.el : null),
      h('div.py-lside', pic,
        h('div.py-rhyme-row', c.rhyme ? h('div.py-rhyme.py-mix', c.rhyme) : null,
          App.ui.speakerBtn(function () { return sayOf(c); }))));
    return { el: el, say: sayOf(c), fit: function () { fitBig(big); }, destroy: function () { if (tones) tones.stop(); } };
  }

  function tipView(c) {
    var items = arr(c.show), snds = arr(c.showSounds);
    var chips = items.map(function (t, j) {
      var b = h('button.py-chip.py.' + (lenCls(t) || 'py-l1'), { type: 'button', 'aria-label': t }, t);
      b.addEventListener('click', function () { restart(b, 'py-boing'); App.audio.seq(fix(snds[j])); });
      return b;
    });
    var el = h('div.py-card.py-tcard.pop-in',
      h('div.py-tip-head', h('span.py-tip-ico', '💡'), c.title ? h('span.py-tip-title.py-mix', c.title) : null),
      c.text ? h('div.py-tip-text.py-mix', c.text) : null,
      chips.length ? h('div.py-chips', chips) : null,
      App.ui.speakerBtn(function () { return sayOf(c); }));
    return { el: el, say: sayOf(c) };
  }

  function runLearn(ctx) {
    var sc = ctx.sc;
    var cards = (ctx.lesson.cards || []).filter(function (c) { return isLetter(c) || (c && c.type === 'tip'); });
    if (!cards.length) { emptyStep(ctx); return; }
    var idx = -1, tok = 0, view = null;
    var dots = h('div.quiz-progress.py-dots');
    var dotEls = cards.map(function () { var d = h('span.dot'); dots.appendChild(d); return d; });
    var stage = h('div.py-learn-stage');
    var nextBtn = App.ui.btn('下一个', { icon: '👉', cls: 'big primary py-next', onclick: function () { show(idx + 1); } });
    ctx.body.appendChild(h('div.py-learn', dots, stage));
    ctx.s.root.appendChild(h('div.next-bar.py-bar', nextBtn));
    sc.add(function () { if (view && view.destroy) view.destroy(); });

    function show(n) {
      if (!sc.alive()) return;
      if (view && view.destroy) view.destroy();
      if (n >= cards.length) { App.audio.stop(); ctx.done(3); return; }
      idx = n;
      var my = ++tok;
      dotEls.forEach(function (d, j) { d.className = 'dot' + (j < n ? ' done' : '') + (j === n ? ' now' : ''); });
      var c = cards[n];
      view = c.type === 'tip' ? tipView(c) : letterView(c, sc);
      stage.innerHTML = '';
      stage.appendChild(view.el);
      if (view.fit) view.fit();
      var last = n === cards.length - 1;
      setBtn(nextBtn, last ? '完成' : '下一个', last ? '✅' : '👉');
      nextBtn.classList.remove('pulse');
      var lead = n === 0 ? ['认一认。', 250] : [];
      sc.later(function () {
        if (my !== tok) return;
        App.audio.seq(lead.concat(view.say)).then(function () { if (my === tok) nextBtn.classList.add('pulse'); });
      }, n === 0 ? 450 : 250);
      sc.later(function () { if (my === tok) nextBtn.classList.add('pulse'); }, 8000);
      if (n > 0) window.scrollTo(0, 0);
    }
    show(0);
  }

  /* ---------- listen 听一听 ---------- */
  function pickDistractors(card, li, n) {
    var key = soundKey(card), txt = norm(card.text), conf = {};
    CONFUSE.forEach(function (g) {
      if (g.indexOf(txt) >= 0) g.forEach(function (t) { if (t !== txt) conf[t] = 1; });
    });
    var scored = cardIndex().list.filter(function (e) {
      // same-sounding letters (i / y / yi …) would make the question unfair
      return e.li <= li && e.card.id !== card.id && norm(e.card.text) !== txt && (!key || soundKey(e.card) !== key);
    }).map(function (e) {
      var k = (conf[norm(e.card.text)] ? 10 : 0) + (e.li === li ? 4 : 0) + (e.card.kind === card.kind ? 2 : 0) + Math.random() * 3;
      return { c: e.card, k: k };
    }).sort(function (a, b) { return b.k - a.k; });
    var out = [], keys = {}, txts = {};
    keys[key] = 1;
    txts[txt] = 1;
    for (var i = 0; i < scored.length && out.length < n; i++) {
      var c = scored[i].c, ck = soundKey(c), ct = norm(c.text);
      if ((ck && keys[ck]) || txts[ct]) continue;
      keys[ck] = 1;
      txts[ct] = 1;
      out.push(c);
    }
    return out;
  }

  function listenQuestions(l, li, ids) {
    var map = cardIndex().map, targets = [];
    arr(ids).forEach(function (id) { var e = map[id]; if (e && targets.indexOf(e.card) < 0) targets.push(e.card); });
    if (!targets.length) (l.cards || []).filter(isLetter).forEach(function (c) { targets.push(c); });
    if (!targets.length) return [];
    var count = Math.min(8, Math.max(6, targets.length));
    var order = [];
    while (order.length < count) {
      var lap = App.shuffle(targets);
      if (order.length && lap.length > 1 && lap[0] === order[order.length - 1]) lap.push(lap.shift());
      order = order.concat(lap);
    }
    return order.slice(0, count).map(function (c) {
      var snd = soundOf(c);
      return {
        prompt: ['听一听，是哪一个？'].concat(snd),
        promptView: h('div.prompt-view.py-qv', '👂'),
        options: App.shuffle([c].concat(pickDistractors(c, li, 2))).map(function (o) {
          return { value: o.id, label: o.text, cls: lenCls(o.text) };
        }),
        answer: c.id,
        item: 'py:' + c.id,
        after: snd
      };
    });
  }

  function runListen(ctx) {
    var qs = listenQuestions(ctx.lesson, ctx.index, ctx.lesson.listen);
    if (!qs.length) { emptyStep(ctx); return; }
    App.quiz.run(ctx.body, { questions: qs, optionCls: 'py' }).then(function (r) { ctx.done(r.stars); });
  }

  /* ---------- tones 声调 ---------- */
  function runTones(ctx) {
    var list = arr(ctx.lesson.tones).filter(function (t) { return t && t.answer && arr(t.options).length > 1; });
    if (!list.length) { emptyStep(ctx); return; }
    var qs = App.shuffle(list).map(function (t) {
      var snd = fix(t.sound);
      return {
        prompt: ['听一听，是第几声？'].concat(snd),
        promptView: h('div.prompt-view.py-qv', '🎵'),
        options: arr(t.options).map(function (o) {
          return { value: o, label: o, view: h('span.py-topt', h('span.py-topt-txt', o), toneSvg(toneOf(o))) };
        }),
        answer: t.answer,
        item: 'syl:' + App.sylId(t.answer),
        after: snd
      };
    });
    var n = qs[0].options.length;
    App.quiz.run(ctx.body, { questions: qs, optionCls: 'py', columns: n === 4 ? 4 : undefined })
      .then(function (r) { ctx.done(r.stars); });
  }

  /* ---------- spell 拼一拼 ---------- */
  function spellDemo(ctx, box, demos, onDone) {
    var sc = ctx.sc, i = 0, tok = 0, ruleSaid = false;
    var parts = [], partsBox = null, result = null, burst = null;
    var dots = h('div.quiz-progress.py-dots');
    var dotEls = demos.map(function () { var d = h('span.dot'); dots.appendChild(d); return d; });
    var stage = h('div.py-sp-stage');
    var word = h('div.py-sp-word.hidden');
    var replay = App.ui.btn('再看一遍', { icon: '🔁', cls: 'blue py-sp-replay', onclick: function () { play(); } });
    var nextBtn = App.ui.btn('下一个', { icon: '👉', cls: 'big primary py-next', onclick: function () { go(i + 1); } });
    var barEl = h('div.next-bar.py-bar', nextBtn);
    box.appendChild(h('div.py-sp', dots, h('div.py-sp-card.card', stage, word), h('div.py-sp-ctrl', replay)));
    ctx.s.root.appendChild(barEl);

    function resultView(d, firstIni) {
      var r = String(d.result), p0 = String(arr(d.parts)[0] || '');
      if (firstIni && r.indexOf(p0) === 0 && r.length > p0.length) return [h('span.k-ini', p0), h('span.k-fin', r.slice(p0.length))];
      return [h('span.k-fin', r)];
    }
    function build(d) {
      var ps = arr(d.parts), pss = arr(d.partSounds);
      var firstIni = ps.length > 1 && isInitial(ps[0]);
      stage.innerHTML = '';
      word.innerHTML = '';
      word.className = 'py-sp-word hidden';
      partsBox = h('div.py-sp-parts');
      parts = ps.map(function (p, j) {
        if (j > 0) partsBox.appendChild(h('span.py-sp-plus', h('span', '+')));
        var pe = h('button.py-sp-part.py.' + (j === 0 && firstIni ? 'k-ini' : 'k-fin'), { type: 'button', 'aria-label': p }, p);
        pe.addEventListener('click', function () { restart(pe, 'py-boing'); App.audio.seq(fix(pss[j])); });
        partsBox.appendChild(pe);
        return pe;
      });
      result = h('button.py-sp-result.py.hidden', { type: 'button', 'aria-label': d.result }, resultView(d, firstIni));
      result.addEventListener('click', function () { restart(result, 'py-boing'); App.audio.seq(fix(d.sound)); });
      burst = h('div.py-sp-burst');
      stage.appendChild(partsBox);
      stage.appendChild(result);
      stage.appendChild(burst);
      fitWidth(partsBox, stage, 40);
      if (d.emoji || d.word) {
        var wb = h('button.py-sp-wordbtn', { type: 'button' },
          d.emoji ? h('span.py-sp-emoji', d.emoji) : null,
          d.word ? h('span.py-sp-hz.kai', d.word) : null);
        wb.addEventListener('click', function () { App.audio.seq(fix(d.sound).concat(pureZh(d.word) ? [d.word] : [])); });
        word.appendChild(wb);
      }
    }
    function play() {
      if (!sc.alive()) return;
      var my = ++tok, d = demos[i], pss = arr(d.partSounds);
      function ok() { return my === tok && sc.alive(); }
      App.audio.stop();
      build(d);
      nextBtn.classList.remove('pulse');
      var chain = sc.wait(350);
      if (!ruleSaid) {
        chain = chain.then(function () {
          if (!ok()) return null;
          ruleSaid = true;
          var rule = arr(d.parts).length >= 3 ? ['声轻介快韵母响，三音连读很顺当。'] : ['前音轻短后音重，两音相连猛一碰。'];
          return App.audio.seq(rule).then(function () { return sc.wait(250); });
        });
      }
      parts.forEach(function (pe, j) {
        chain = chain.then(function () {
          if (!ok()) return null;
          pe.classList.add('on');
          return Promise.all([App.audio.seq(fix(pss[j])), sc.wait(550)]).then(function () {
            pe.classList.remove('on');
            return sc.wait(120);
          });
        });
      });
      chain.then(function () {
        if (!ok()) return null;
        partsBox.classList.add('join');
        App.audio.sfx('whoosh');
        return sc.wait(470);
      }).then(function () {
        if (!ok()) return null;
        App.audio.sfx('pop');
        partsBox.classList.add('merged');
        restart(burst, 'go');
        result.classList.remove('hidden');
        fitWidth(result, stage, 48);
        restart(result, 'pop-in');
        return Promise.all([App.audio.seq(fix(d.sound)), sc.wait(700)]);
      }).then(function () {
        if (!ok()) return null;
        if (d.emoji || d.word) { word.classList.remove('hidden'); restart(word, 'pop-in'); }
        if (pureZh(d.word)) return Promise.all([App.audio.seq([d.word]), sc.wait(400)]);
        return null;
      }).then(function () {
        if (ok()) nextBtn.classList.add('pulse');
      });
    }
    function go(n) {
      if (!sc.alive()) return;
      if (n >= demos.length) {
        tok += 1;
        App.audio.stop();
        if (barEl.parentNode) barEl.parentNode.removeChild(barEl);
        onDone();
        return;
      }
      i = n;
      dotEls.forEach(function (dd, j) { dd.className = 'dot' + (j < n ? ' done' : '') + (j === n ? ' now' : ''); });
      setBtn(nextBtn, '下一个', '👉');
      play();
    }
    go(0);
  }

  function runSpell(ctx) {
    var l = ctx.lesson, sc = ctx.sc;
    var demos = arr(l.spellDemo).filter(function (d) { return d && arr(d.parts).length && d.result; });
    var quiz = arr(l.spellQuiz).filter(function (q) { return q && q.answer && arr(q.options).length; });
    if (!demos.length && !quiz.length) { emptyStep(ctx); return; }
    var box = h('div.py-spell');
    ctx.body.appendChild(box);
    if (demos.length) spellDemo(ctx, box, demos, startQuiz);
    else startQuiz();

    function startQuiz() {
      if (!sc.alive()) return;
      box.innerHTML = '';
      window.scrollTo(0, 0);
      if (!quiz.length) { ctx.done(3); return; }
      var qs = App.shuffle(quiz).map(function (q) {
        var snd = fix(q.sound);
        return {
          prompt: ['听一听，选出正确的音节。'].concat(snd),
          promptView: h('div.prompt-view.py-qv', '🧩'),
          options: App.shuffle(arr(q.options)).map(function (o) { return { value: o, label: o, cls: lenCls(o) }; }),
          answer: q.answer,
          item: 'syl:' + App.sylId(q.answer),
          after: snd
        };
      });
      App.quiz.run(box, { intro: demos.length ? ['轮到你啦！'] : null, questions: qs, optionCls: 'py' })
        .then(function (r) { ctx.done(r.stars); });
    }
  }

  /* ---------- write 写一写 ---------- */
  function runWrite(ctx) {
    var lw = App.letterWriter, sc = ctx.sc;
    var cards = (ctx.lesson.cards || []).filter(function (c) {
      return isLetter(c) && c.write && lw && typeof lw.has === 'function' && lw.has(c.write);
    });
    if (!lw || typeof lw.mount !== 'function' || !cards.length) {
      emptyStep(ctx, { text: '这一课不用写字母，我们继续吧！', say: ['这一课不用写字母，我们继续吧！'] });
      return;
    }
    var results = [], writer = null, cur = 0;
    var dots = h('div.quiz-progress.py-dots');
    var dotEls = cards.map(function () { var d = h('span.dot'); dots.appendChild(d); return d; });
    var count = h('span.py-wcount');
    var letter = h('button.py-wletter.py', { type: 'button' });
    letter.addEventListener('click', function () { restart(letter, 'py-boing'); App.audio.seq(soundOf(cards[cur])); });
    var holder = h('div.py-wholder');
    ctx.body.appendChild(h('div.py-write',
      h('div.py-whead', h('div.py-wbadge', h('span.py-wico', '✏️'), count), letter, dots),
      holder));
    function destroyWriter() {
      if (!writer) return;
      try { writer.destroy(); } catch (e) { console.error(e); }
      writer = null;
    }
    sc.add(destroyWriter);

    function mountAt(n) {
      if (!sc.alive()) return;
      destroyWriter();
      if (n >= cards.length) {
        var sum = 0;
        results.forEach(function (x) { sum += x; });
        ctx.done(Math.round(sum / Math.max(1, results.length)));
        return;
      }
      cur = n;
      var c = cards[n];
      count.textContent = (n + 1) + '/' + cards.length;
      letter.className = 'py-wletter py ' + kindOf(c).cls;
      letter.textContent = c.text;
      letter.setAttribute('aria-label', c.text);
      dotEls.forEach(function (d, j) { d.className = 'dot' + (j < n ? ' done' : '') + (j === n ? ' now' : ''); });
      holder.innerHTML = '';
      var vh = window.innerHeight || 700;
      writer = lw.mount(holder, {
        text: c.write,
        sound: soundOf(c),
        maxHeight: Math.max(180, Math.min(vh * 0.55, vh - 320)),
        onDone: function (r) {
          if (!sc.alive() || cur !== n) return;
          results[n] = Math.max(1, Math.min(3, (r && r.stars) || 1));
          mountAt(n + 1);
        }
      });
      if (n > 0) window.scrollTo(0, 0);
    }
    mountAt(0);
  }

  /* ---------- game 玩一玩 ---------- */
  function gameItems(l, li) {
    var idx = cardIndex(), out = [], sounds = {}, texts = {};
    function add(c) {
      if (!c) return;
      var k = soundKey(c), t = norm(c.text);
      if (texts[t] || (k && sounds[k])) return; // same-sounding balloons would be unfair
      texts[t] = 1;
      if (k) sounds[k] = 1;
      out.push({ value: c.id, label: c.text, sound: soundOf(c), id: 'py:' + c.id });
    }
    var ids = arr(l.letters);
    if (ids.length) ids.forEach(function (id) { var e = idx.map[id]; if (e) add(e.card); });
    else (l.cards || []).filter(isLetter).forEach(add);
    if (out.length < 3) {
      // too few balloons: add letters of earlier lessons (latest first, same kind first)
      var mine = out.length ? idx.map[out[0].value] : null;
      var kind = mine ? mine.card.kind : null;
      idx.list.filter(function (e) { return e.li < li; }).sort(function (a, b) {
        return (b.li - a.li) + ((b.card.kind === kind ? 1 : 0) - (a.card.kind === kind ? 1 : 0)) * 100;
      }).forEach(function (e) { if (out.length < 3) add(e.card); });
    }
    return out;
  }

  function runGame(ctx) {
    var items = gameItems(ctx.lesson, ctx.index);
    if (!items.length) { emptyStep(ctx); return; }
    if (!App.games || typeof App.games.balloon !== 'function') {
      var qs = listenQuestions(ctx.lesson, ctx.index, ctx.lesson.letters);
      if (!qs.length) { emptyStep(ctx); return; }
      App.quiz.run(ctx.body, { questions: qs, optionCls: 'py' }).then(function (r) { ctx.done(r.stars); });
      return;
    }
    var p = App.games.balloon(ctx.body, {
      items: items,
      rounds: Math.min(8, Math.max(6, items.length * 2)),
      title: '气球找拼音',
      labelCls: 'py',
      intro: ['气球飞上天啦！', '听一听，点一点对的气球。']
    });
    ctx.sc.add(function () { if (p && typeof p.stop === 'function') p.stop(); });
    p.then(function (r) { ctx.done(r && r.stars); });
  }

  var RUNNERS = { learn: runLearn, listen: runListen, tones: runTones, spell: runSpell, write: runWrite, game: runGame };

  App.route('pinyin-step', function (el, params) {
    var f = findLesson(params.id);
    if (!f || !lessonUnlocked(f.index)) { App.go('pinyin'); return null; }
    var l = f.lesson, steps = stepsOf(l), k = steps.indexOf(params.step);
    if (k < 0 || !stepOpen(l, k)) { App.go('pinyin-lesson', { id: l.id }); return null; }
    var step = steps[k], d = STEPS[step], sc = scope();
    var s = App.ui.screen(el, {
      title: d.name, cls: 'py-step-screen py-step-' + step, sayTitle: d.say,
      back: function () { App.go('pinyin-lesson', { id: l.id }); }
    });
    s.body.appendChild(stepPills(l, steps, k));
    var finished = false;
    var ctx = {
      lesson: l, index: f.index, step: step, s: s, body: s.body, sc: sc,
      /** step finished: save stars, celebrate, then guide on to the next step (or close the lesson) */
      done: function (stars) {
        if (finished || !sc.alive()) return;
        finished = true;
        stars = Math.max(1, Math.min(3, Math.round(stars) || 1));
        App.store.completeStep(TRACK, l.id, step, stars);
        App.ui.celebrate({ stars: stars, title: d.doneTitle, say: d.doneSay }).then(function () {
          if (!sc.alive()) return;
          var nx = nextStepAfter(l, k);
          if (nx) {
            if (App.plan && App.plan.onDone('py', { id: l.id, step: step, stars: stars })) return;
            App.go('pinyin-step', { id: l.id, step: nx });
            return;
          }
          var sticker = App.store.completeLesson(TRACK, l.id);
          takePending(l.id).forEach(function (p) { if (!sticker && p.sticker) sticker = p.sticker; });
          App.ui.celebrate({ stars: lessonStars(l), title: '这一课学完啦！', sticker: sticker, say: ['太棒了！', '这一课你全部学会啦！'] })
            .then(function () {
              if (!sc.alive()) return;
              if (App.plan && App.plan.onDone('py', { id: l.id, step: step, stars: stars })) return;
              App.go('pinyin');
            });
        });
      }
    };
    try {
      RUNNERS[step](ctx);
    } catch (e) {
      console.error(e);
      emptyStep(ctx);
    }
    return sc.dispose;
  });
})();
