/* 熊猫老师 · 今天的学习 (TODAY-PLAN)
 *   today   a short daily plan so nobody has to pick what to study:
 *           复习 warm-up (inline quiz) → next pinyin step → next character(s) → done screen
 * Home shows one big 开始今天的学习 button (App.plan.homeButton()).
 * Plan: built once per day, saved under its own localStorage key (KEY). A task counts as done when the store
 * has stars for its target or when App.plan.onDone() reported it. It is rebuilt the same day only when an
 * open task can no longer be reached (progress reset / imported).
 * Plan mode: App.plan.active() is true after 开始/继续 launched a task. pinyin-step, hanzi-char, the hanzi
 * unit game and the review games call `if (App.plan && App.plan.onDone(kind, info)) return;` after their
 * celebration: in plan mode it goes back to 'today' and returns true (the caller skips its own navigation).
 *   kind/info: 'py' {id, step, stars} · 'hz' {unit, c, stars} · 'hz-game' {unit, stars} · 'game' {type, stars}
 * Plan mode ends on the way home (route 'home', e.g. the back button) or when the plan is finished. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;
  var KEY = 'xiongmao-laoshi.today.v1';
  var REVIEW_N = 5;
  var PY_STEPS = ['learn', 'listen', 'tones', 'spell', 'write', 'game'];
  var PY_DEFAULT = ['learn', 'listen', 'write', 'game'];
  var STEP = {
    learn: { name: '认一认', say: ['认一认'] },
    listen: { name: '听一听', say: ['听一听'] },
    tones: { name: '声调', say: ['声调'] },
    spell: { name: '拼一拼', say: ['拼一拼'] },
    write: { name: '写一写', say: ['写一写'] },
    game: { name: '玩一玩', say: ['玩一玩'] }
  };
  var GAME = {
    balloon: { label: '气球找拼音', say: ['气球找拼音'] },
    hzballoon: { label: '汉字气球', say: ['汉字气球'] }
  };
  var COUNT_SAY = [
    ['今天有一个小任务，我们开始吧！'],
    ['今天有一个小任务，我们开始吧！'],
    ['今天有两个小任务，我们一个一个来！'],
    ['今天有三个小任务，我们一个一个来！'],
    ['今天有四个小任务，我们一个一个来！']
  ];
  var STREAK_SAY = [
    ['明天也要来学习哦！'],
    ['明天也要来学习哦！'],
    ['你已经连续学习两天啦！'],
    ['你已经连续学习三天啦！'],
    ['你已经连续学习四天啦！'],
    ['你已经连续学习五天啦！'],
    ['你已经连续学习六天啦！'],
    ['你已经连续学习七天啦！']
  ];
  var STREAK_LONG = ['你每天都来学习，真了不起！'];
  var TROPHY = { icon: '🏆', color: 'gold', label: '完成', say: ['做完小任务，就能得到奖杯哦！'] };

  var active = false;  // plan mode
  var memPlan = null;  // last loaded/saved plan (also the fallback when localStorage is unavailable)

  /* ------------------------------------------------------------------ helpers */
  function arr(x) { return Array.isArray(x) ? x.slice() : (x === undefined || x === null || x === '' ? [] : [x]); }
  /** seq with '@…' file aliases fixed (App.chart knows them); empty items dropped */
  function fixSnd(seq) {
    var s = arr(seq).filter(function (x) { return x !== undefined && x !== null && x !== ''; });
    return App.chart && typeof App.chart.fixSound === 'function' ? App.chart.fixSound(s) : s;
  }
  function stars(track, id, step) { return App.store.stepStars(track, id, step) || 0; }
  function clamp3(n) { return Math.max(1, Math.min(3, Math.round(n) || 1)); }
  function pyLessons() { return (App.data.pinyin && App.data.pinyin.lessons) || []; }
  function hzUnits() { return (App.data.hanzi && App.data.hanzi.units) || []; }
  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return { item: list[i], index: i };
    return null;
  }
  function unlocked(track, list, i) {
    return App.store.isUnlocked(track, i, i > 0 && list[i - 1] ? list[i - 1].id : null);
  }
  /** a lesson's steps in order (same rule as pinyin.js) */
  function pySteps(l) {
    var seen = {};
    return arr(Array.isArray(l.steps) && l.steps.length ? l.steps : PY_DEFAULT).filter(function (s) {
      if (PY_STEPS.indexOf(s) < 0 || seen[s]) return false;
      seen[s] = 1;
      return true;
    });
  }
  function charOf(u, c) {
    var list = (u && u.chars) || [];
    for (var i = 0; i < list.length; i++) if (list[i].c === c) return list[i];
    return null;
  }
  /** ['@ri4', '日出']; neutral tone has no recording -> word only (same as hanzi.js) */
  function charSound(ch) {
    var id = App.sylId(ch.py);
    return fixSnd(/[1-4]$/.test(id) ? ['@' + id, ch.word] : [ch.word]);
  }
  function learned() {
    var py = [], hz = [];
    try { py = App.pinyin && App.pinyin.learnedLetters ? App.pinyin.learnedLetters() : []; } catch (e) { console.error(e); }
    try { hz = App.hanzi && App.hanzi.learnedChars ? App.hanzi.learnedChars() : []; } catch (e) { console.error(e); }
    return {
      py: (py || []).filter(function (x) { return x && x.id && x.label && arr(x.sound).length; }),
      hz: (hz || []).filter(function (x) { return x && x.id && x.c; })
    };
  }

  /* ------------------------------------------------------------------ the plan */
  function pyTask() {
    var n = App.pinyin && App.pinyin.nextLesson ? App.pinyin.nextLesson() : null;
    var f = n ? find(pyLessons(), n.id) : null;
    if (!f) return null;
    var st = pySteps(f.item);
    for (var i = 0; i < st.length; i++) if (!stars('py', f.item.id, st[i])) return { kind: 'py', id: f.item.id, step: st[i] };
    return null;
  }
  /** up to `max` unwritten characters of the current unit; the unit game once all of them are planned */
  function hzTasks(max) {
    var n = App.hanzi && App.hanzi.nextUnit ? App.hanzi.nextUnit() : null;
    var f = n ? find(hzUnits(), n.id) : null;
    if (!f) return [];
    var u = f.item, out = [], left = 0;
    (u.chars || []).forEach(function (ch) {
      if (stars('hz', u.id, 'c:' + ch.c)) return;
      left += 1;
      if (out.length < max) out.push({ kind: 'hz', unit: u.id, c: ch.c });
    });
    if (out.length < max && left === out.length) out.push({ kind: 'hz-game', unit: u.id });
    return out;
  }
  function build() {
    var L = learned(), tasks = [];
    if (L.py.length + L.hz.length >= 3) tasks.push({ kind: 'review' });
    var py = pyTask();
    if (py) tasks.push(py);
    var hz = hzTasks(py ? 1 : 2);
    tasks = tasks.concat(hz);
    if (!py && !hz.length) { // everything learned: a review game instead
      var type = L.py.length >= 3 && (L.hz.length < 3 || new Date().getDate() % 2) ? 'balloon' : (L.hz.length >= 3 ? 'hzballoon' : null);
      if (type) tasks.push({ kind: 'game', type: type });
    }
    return { v: 1, date: App.todayKey(), tasks: tasks };
  }
  function isDone(t) {
    if (!t || t.done) return true;
    if (t.kind === 'py') return stars('py', t.id, t.step) > 0;
    if (t.kind === 'hz') return stars('hz', t.unit, 'c:' + t.c) > 0;
    if (t.kind === 'hz-game') return App.store.isLessonDone('hz', t.unit);
    return false;
  }
  /** can an open task still be started? (progress may have been reset or imported since) */
  function valid(t, L) {
    if (t.kind === 'review') return L.py.length + L.hz.length >= 3;
    if (t.kind === 'game') return !!GAME[t.type];
    if (t.kind === 'py') {
      var ls = pyLessons(), f = find(ls, t.id);
      if (!f || !unlocked('py', ls, f.index)) return false;
      var st = pySteps(f.item), k = st.indexOf(t.step);
      return k === 0 || (k > 0 && (App.store.settings().unlockAll || App.store.isLessonDone('py', t.id) || stars('py', t.id, st[k - 1]) > 0));
    }
    if (t.kind === 'hz' || t.kind === 'hz-game') {
      var us = hzUnits(), g = find(us, t.unit);
      if (!g || !unlocked('hz', us, g.index)) return false;
      return t.kind === 'hz-game' || !!charOf(g.item, t.c);
    }
    return false;
  }
  /** today's saved plan or null (never builds) */
  function peek() {
    var p = memPlan;
    if (!p) { try { p = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { p = null; } }
    return p && p.v === 1 && p.date === App.todayKey() && Array.isArray(p.tasks) ? p : null;
  }
  function save(p) {
    memPlan = p;
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage full or disabled */ }
  }
  /** today's plan, built on first use */
  function getPlan() {
    var p = peek();
    if (p) {
      var L = learned();
      if (!p.tasks.every(function (t) { return isDone(t) || valid(t, L); })) p = null;
    }
    if (!p) { p = build(); save(p); }
    return p;
  }
  function status(p) {
    var cur = -1, doneN = 0;
    p.tasks.forEach(function (t, i) { if (isDone(t)) doneN += 1; else if (cur < 0) cur = i; });
    return { cur: cur, doneN: doneN, total: p.tasks.length, allDone: cur < 0 };
  }
  function matches(t, kind, info) {
    if (t.kind !== kind) return false;
    if (kind === 'py') return t.id === info.id && t.step === info.step;
    if (kind === 'hz') return t.unit === info.unit && t.c === info.c;
    if (kind === 'hz-game') return t.unit === info.unit;
    if (kind === 'game') return !info.type || t.type === info.type;
    return true;
  }
  function record(kind, info) {
    var p = peek(), hit = false;
    if (!p) return;
    p.tasks.forEach(function (t) {
      if (!hit && !t.done && matches(t, kind, info)) { hit = true; t.done = true; t.stars = clamp3(info.stars); }
    });
    if (hit) save(p);
  }
  function taskStars(t) {
    if (t.kind === 'py') return stars('py', t.id, t.step) || t.stars || 1;
    if (t.kind === 'hz') return stars('hz', t.unit, 'c:' + t.c) || t.stars || 1;
    if (t.kind === 'hz-game') return stars('hz', t.unit, 'game') || t.stars || 1;
    return t.stars || 3;
  }
  /** days in a row with at least one finished step; today counts (the plan is done) */
  function streakDays() {
    var days = App.store.days() || {}, n = 1, d = new Date();
    for (var i = 0; i < 366; i++) {
      d.setDate(d.getDate() - 1);
      var rec = days[App.todayKey(d)];
      if (!rec || !(rec.steps > 0)) break;
      n += 1;
    }
    return n;
  }

  /* ------------------------------------------------------------------ review warm-up */
  /** how much an item needs practice (weights the random pick) */
  function needOf(id, weak) {
    var st = App.store.itemStats(id), w = 2; // never practised in a quiz yet: worth a look
    if (st && st.n) {
      var age = Math.min(7, (Date.now() - (st.last || 0)) / 86400000);
      w = 0.6 + (1 - st.ok / st.n) * 4 + age * 0.3 - Math.min(st.streak || 0, 5) * 0.2;
      var r = weak.indexOf(id);
      if (r >= 0 && st.ok < st.n) w += 3 - r; // the store's weakest items come first
    }
    return Math.max(0.3, w);
  }
  function pickWeighted(list, n, weak) {
    var pool = list.map(function (it) { return { it: it, w: needOf(it.id, weak) }; }), out = [];
    while (out.length < n && pool.length) {
      var sum = 0, k = 0;
      pool.forEach(function (p) { sum += p.w; });
      var r = Math.random() * sum;
      for (; k < pool.length - 1; k++) { r -= pool[k].w; if (r <= 0) break; }
      out.push(pool.splice(k, 1)[0].it);
    }
    return out;
  }
  /** n items (repeats only when fewer items are learned) */
  function takeN(list, n, weak) {
    var out = [];
    while (out.length < n && list.length) out = out.concat(pickWeighted(list, Math.min(n - out.length, list.length), weak));
    return out;
  }
  function letterPool() {
    var out = [], seen = {};
    pyLessons().forEach(function (l) {
      ((l && l.cards) || []).forEach(function (c) {
        if (!c || !c.id || !c.text || (c.type && c.type !== 'letter') || seen[c.id]) return;
        seen[c.id] = 1;
        out.push({ id: 'py:' + c.id, label: c.text, sound: arr(c.sound) });
      });
    });
    return out;
  }
  function charPool() {
    var out = [];
    hzUnits().forEach(function (u) {
      (u.chars || []).forEach(function (ch) { out.push({ id: 'hz:' + ch.c, c: ch.c, py: ch.py }); });
    });
    return out;
  }
  function pyKeys(x) { return ['t:' + String(x.label).toLowerCase(), 's:' + fixSnd(x.sound).join('|')]; }
  function hzKeys(x) { return ['c:' + x.c, 's:' + App.plain(String(x.py || ''))]; }
  /** n distractors, learned ones first; never the same text or the same sound as the answer */
  function others(target, first, rest, keys, n) {
    var used = {}, out = [];
    keys(target).forEach(function (k) { used[k] = 1; });
    App.shuffle(first).concat(App.shuffle(rest)).forEach(function (x) {
      if (out.length >= n) return;
      var ks = keys(x);
      if (ks.some(function (k) { return used[k]; })) return;
      ks.forEach(function (k) { used[k] = 1; });
      out.push(x);
    });
    return out;
  }
  function lenCls(t) { var n = String(t || '').length; return n >= 4 ? '.tl4' : (n === 3 ? '.tl3' : ''); }
  function pyQuestion(x, L, pool) {
    var opts = [x].concat(others(x, L.py, pool, pyKeys, 2));
    return {
      prompt: ['找一找拼音', 200].concat(fixSnd(x.sound)),
      options: App.shuffle(opts).map(function (o) { return { value: o.id, label: o.label, cls: 'py' + lenCls(o.label) }; }),
      answer: x.id, item: x.id
    };
  }
  function hzQuestion(x, L, pool) {
    var opts = [x].concat(others(x, L.hz, pool, hzKeys, 2));
    return {
      prompt: ['找一找汉字', 200].concat(fixSnd(x.sound)),
      promptView: x.emoji ? h('div.prompt-view.today-emoji', x.emoji) : undefined,
      options: App.shuffle(opts).map(function (o) { return { value: o.c, label: o.c, cls: 'hz' }; }),
      answer: x.c, item: x.id
    };
  }
  /** 5 questions weighted toward weak items: letters (sound → letter) mixed with characters (sound + word → char) */
  function reviewQuestions() {
    var L = learned(), total = L.py.length + L.hz.length;
    if (total < 3) return [];
    var nPy = !L.hz.length ? REVIEW_N : (!L.py.length ? 0
      : Math.max(1, Math.min(REVIEW_N - 1, Math.round(REVIEW_N * L.py.length / total))));
    var lp = letterPool(), cp = charPool();
    var qs = takeN(L.py, nPy, App.store.weakItems('py:', 3)).map(function (x) { return pyQuestion(x, L, lp); })
      .concat(takeN(L.hz, REVIEW_N - nPy, App.store.weakItems('hz:', 3)).map(function (x) { return hzQuestion(x, L, cp); }))
      .filter(function (q) { return q.options.length >= 2; });
    var best = qs; // mix them, avoiding the same item twice in a row
    for (var t = 0; t < 10; t++) {
      best = App.shuffle(qs);
      if (best.every(function (q, i) { return !i || q.item !== best[i - 1].item; })) break;
    }
    return best;
  }

  /* ------------------------------------------------------------------ public API */
  function onDone(kind, info) {
    info = info || {};
    try { record(kind, info); } catch (e) { console.error(e); }
    if (!active) return false;
    App.go('today');
    return true;
  }
  function homeButton() {
    var p = peek(), st = p ? status(p) : null;
    var done = !!(st && st.total && st.allDone);
    var label = done ? '今天的任务完成啦' : (st && st.doneN ? '继续今天的学习' : '开始今天的学习');
    return h('div.today-home', App.ui.btn(label, {
      icon: done ? '🏆' : '▶', cls: 'big today-go ' + (done ? 'green' : 'primary pulse'),
      onclick: function () { App.go('today'); }
    }));
  }
  // Plan mode ends as soon as the child leaves the plan's own screens (home, a lesson map, a back button...).
  App.on('route', function (r) {
    if (!r) return;
    var inPlan = r.name === 'today' || r.name === 'pinyin-step' || r.name === 'hanzi-char' || r.name === 'game' ||
      (r.name === 'hanzi-unit' && r.params && r.params.game);
    if (!inPlan) active = false;
  });

  App.plan = {
    active: function () { return active; },
    onDone: onDone,
    homeButton: homeButton,
    /** today's plan {date, tasks:[{kind, …, done?, stars?}]} (built on first use) */
    get: getPlan,
    status: function () { return status(getPlan()); },
    reviewQuestions: reviewQuestions,
    /** forget today's plan (parents / tests) */
    reset: function () { memPlan = null; active = false; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };

  /* ------------------------------------------------------------------ today screen */
  function cardInfo(t) {
    if (t.kind === 'review') return { icon: '🔁', color: 'purple', label: '复习', say: ['复习学过的'] };
    if (t.kind === 'py') {
      var f = find(pyLessons(), t.id), d = STEP[t.step] || STEP.learn;
      return {
        icon: '🅰️', color: 'orange', label: '学拼音', say: ['学拼音', 200].concat(d.say),
        sub: h('span.today-sub', f && f.item.title ? h('span.py', f.item.title) : null, h('span.today-step', d.name))
      };
    }
    if (t.kind === 'hz') {
      var g = find(hzUnits(), t.unit), ch = g ? charOf(g.item, t.c) : null;
      return {
        icon: '✍️', color: 'blue', label: '写字', say: ['写字', 200].concat(ch ? charSound(ch) : []),
        sub: h('span.today-sub', h('span.today-char.kai', t.c))
      };
    }
    if (t.kind === 'hz-game') return { icon: '🎮', color: 'green', label: '认字游戏', say: ['认字游戏'] };
    var gm = GAME[t.type] || GAME.balloon;
    return { icon: '🎈', color: 'pink', label: gm.label, say: gm.say };
  }
  function card(info, done, now, badge) {
    var b = h('button.today-card.c-' + info.color + (done ? '.done' : '') + (now ? '.now' : ''),
      { type: 'button', 'aria-label': info.label },
      h('span.today-ico', { 'aria-hidden': 'true' }, info.icon),
      h('span.today-text', h('span.today-label', info.label), info.sub || null),
      badge === null ? null : h('span.today-check', done ? '✓' : String(badge)));
    b.addEventListener('click', function () {
      App.audio.sfx('tap');
      App.audio.seq(info.say);
    });
    return b;
  }

  App.route('today', function (el) {
    var alive = true, timers = [], reviewing = false;
    function later(fn, ms) { timers.push(setTimeout(function () { if (alive) fn(); }, ms)); }
    var s = App.ui.screen(el, {
      title: '今天的学习', cls: 'today-screen', sayTitle: ['今天的学习'],
      back: function () {
        if (reviewing) { App.go('today'); return; } // leave the warm-up: back to the plan
        active = false;
        App.go('home');
      }
    });
    var p = getPlan(), st = status(p), bar = null;

    if (!st.total) { // nothing to plan (curriculum missing)
      s.body.appendChild(App.ui.mascot({ text: '想学什么呀？', say: ['想学什么呀？点一点下面的大按钮吧。'] }));
      s.root.appendChild(App.ui.nextStepBar({ label: '回到首页', icon: '🏠', onclick: function () { App.go('home'); } }));
    } else if (st.allDone) {
      doneView();
    } else {
      listView();
    }
    return function () { alive = false; timers.forEach(clearTimeout); };

    function listView() {
      var list = h('div.today-list');
      p.tasks.forEach(function (t, i) { list.appendChild(card(cardInfo(t), isDone(t), i === st.cur, i + 1)); });
      list.appendChild(card(TROPHY, false, false, null));
      var say, text;
      if (!st.doneN) {
        say = COUNT_SAY[Math.min(4, st.total)].concat([300, '点一点大按钮，开始吧！']);
        text = COUNT_SAY[Math.min(4, st.total)][0];
      } else {
        say = ['真棒！又完成了一个小任务。', 200, '下一个是'].concat(cardInfo(p.tasks[st.cur]).say);
        text = '真棒！又完成了一个小任务。';
      }
      s.body.appendChild(App.ui.mascot({ text: text, say: say, small: true }));
      s.body.appendChild(list);
      bar = App.ui.nextStepBar({
        label: st.doneN ? '继续' : '开始', icon: '▶',
        onclick: function () { launch(p.tasks[st.cur]); }
      });
      s.root.appendChild(bar);
      later(function () { App.audio.seq(say); }, 350);
    }

    function launch(t) {
      if (!t) return;
      active = true;
      if (t.kind === 'review') runReview();
      else if (t.kind === 'py') App.go('pinyin-step', { id: t.id, step: t.step });
      else if (t.kind === 'hz') App.go('hanzi-char', { unit: t.unit, c: t.c });
      else if (t.kind === 'hz-game') App.go('hanzi-unit', { id: t.unit, game: 1 });
      else if (t.kind === 'game') App.go('game', { type: t.type });
    }

    function runReview() {
      var qs = reviewQuestions();
      if (!qs.length) { record('review', { stars: 3 }); App.go('today'); return; }
      reviewing = true;
      App.audio.stop();
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      s.setTitle('复习', ['复习']);
      s.body.innerHTML = '';
      App.quiz.run(s.body, { intro: ['先来复习一下吧！'], questions: qs, columns: 3 }).then(function (r) {
        if (!alive) return;
        var n = clamp3(r && r.stars);
        record('review', { stars: n });
        App.store.addStars(n);
        App.ui.celebrate({ stars: n, title: '复习完啦！', say: ['复习完啦！', '你记得真牢！'] }).then(function () {
          if (alive) App.go('today');
        });
      });
    }

    function doneView() {
      active = false;
      var first = !p.finished;
      if (first) { p.finished = Date.now(); save(p); }
      var n = streakDays(), sum = 0;
      p.tasks.forEach(function (t) { sum += taskStars(t); });
      var avg = clamp3(sum / p.tasks.length);
      var starRow = h('div.today-stars');
      for (var i = 0; i < 3; i++) {
        starRow.appendChild(h('span' + (i < avg ? '.on' : '.off'), { style: { animationDelay: (0.2 + i * 0.2) + 's' } }, '★'));
      }
      var say = ['今天的任务完成啦！'].concat(STREAK_SAY[n] || STREAK_LONG, [300, '休息一下眼睛吧！']);
      var box = h('div.today-done.pop-in',
        h('div.today-trophy', { 'aria-hidden': 'true' }, '🏆'),
        h('div.today-done-title', '今天的任务完成啦！'),
        starRow,
        h('div.today-facts',
          h('div.today-fact', '⭐ ' + App.store.today().stars),
          h('div.today-fact', '🔥 连续 ' + n + ' 天')),
        h('div.today-rest', '👀 休息一下眼睛吧'));
      box.addEventListener('click', function () { App.audio.seq(say); });
      s.body.appendChild(box);
      s.root.appendChild(App.ui.nextStepBar({ label: '回到首页', icon: '🏠', onclick: function () { App.go('home'); } }));
      if (first) { App.ui.confetti(); App.audio.sfx('win'); }
      later(function () { App.audio.seq(say); }, first ? 700 : 350);
    }
  });
})();
