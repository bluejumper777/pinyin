/* 熊猫老师 · 学写字 screens:
 *   hanzi                 unit map (17 units, unlocked one after another)
 *   hanzi-unit {id}       6 character cards + 认字游戏 card; {id, game: 1} runs the unit game
 *   hanzi-char {unit, c}  guided flow: 认一认 -> 看笔顺 -> 描一描 -> 写一写 (Hanzi Writer on a 田字格)
 * Exposes App.hanzi.learnedChars() and App.hanzi.nextUnit() (see tools/DEV-CONTRACT.md). */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  var STROKES_SRC = 'js/data/hanzi-strokes.js';
  var COLORS = ['orange', 'blue', 'green', 'pink', 'purple', 'yellow'];
  // Stroke names are spoken with human syllable recordings (correct tones), one per part of the name.
  var PART_SYL = { 横: '@heng2', 竖: '@shu4', 撇: '@pie3', 捺: '@na4', 点: '@dian3', 提: '@ti2',
    折: '@zhe2', 钩: '@gou1', 弯: '@wan1', 斜: '@xie2', 卧: '@wo4' };
  var STEPS = [
    { name: '认一认', icon: '👀' },
    { name: '看笔顺', icon: '🎬' },
    { name: '描一描', icon: '✏️' },
    { name: '写一写', icon: '✍️' }
  ];

  /* ------------------------------------------------------------------ data helpers */
  function units() { return (App.data.hanzi && App.data.hanzi.units) || []; }
  function findUnit(id) {
    var list = units();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return { unit: list[i], index: i };
    return null;
  }
  function isUnlocked(index) {
    var list = units();
    return App.store.isUnlocked('hz', index, index > 0 ? list[index - 1].id : null);
  }
  /** Spoken intro of a char: ['@ri4', '日出']; neutral tone (们 了) has no recording -> word only. */
  function charSound(ch) {
    var id = App.sylId(ch.py);
    return /[1-4]$/.test(id) ? ['@' + id, ch.word] : [ch.word];
  }
  /** '横折钩' -> ['@heng2', '@zhe2', '@gou1'] */
  function strokeSeq(name) {
    var out = [];
    for (var i = 0; name && i < name.length; i++) {
      var s = PART_SYL[name.charAt(i)];
      if (s) out.push(s);
    }
    return out;
  }
  function charStars(unitId, c) { return App.store.stepStars('hz', unitId, 'c:' + c); }
  function gameStars(unitId) { return App.store.stepStars('hz', unitId, 'game'); }
  function doneChars(u) { return u.chars.filter(function (ch) { return charStars(u.id, ch.c) > 0; }); }
  function firstUndone(u) {
    for (var i = 0; i < u.chars.length; i++) if (!charStars(u.id, u.chars[i].c)) return u.chars[i];
    return null;
  }
  /** 0..3 stars for a unit: average over its 6 characters + the game. */
  function unitStars(u) {
    var sum = gameStars(u.id);
    u.chars.forEach(function (ch) { sum += charStars(u.id, ch.c); });
    return Math.round(sum / (u.chars.length + 1));
  }
  function nextUnit() {
    var list = units();
    for (var i = 0; i < list.length; i++) {
      if (!App.store.isLessonDone('hz', list[i].id)) return { id: list[i].id, title: list[i].title, index: i };
    }
    return null;
  }
  function learnedChars() {
    var out = [];
    units().forEach(function (u) {
      var unitDone = App.store.isLessonDone('hz', u.id);
      u.chars.forEach(function (ch) {
        if (!unitDone && !charStars(u.id, ch.c)) return;
        out.push({ id: 'hz:' + ch.c, c: ch.c, py: ch.py, sound: charSound(ch), word: ch.word, wordPy: ch.wordPy,
          emoji: ch.emoji || '', unit: u.id });
      });
    });
    return out;
  }
  function loadStrokes() {
    if (App.data.hanziStrokes) return Promise.resolve();
    return App.loadScript(STROKES_SRC);
  }

  App.hanzi = { learnedChars: learnedChars, nextUnit: nextUnit };

  function shakeEl(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  /* ------------------------------------------------------------------ hanzi: unit map */
  App.route('hanzi', function (el) {
    var s = App.ui.screen(el, { title: '学写字', back: 'home', cls: 'hz-map-screen', sayTitle: ['学写字'] });
    var next = nextUnit();
    var greet = next
      ? ['学写字啦！点一点跳动的那一组，我们接着学。']
      : ['所有的字都学完啦！你真棒！选一组，再练一练吧。'];
    s.body.appendChild(App.ui.mascot({ text: next ? '点一点，选一组字吧！' : '全部学完啦！', say: greet, small: true }));

    var grid = h('div.hz-map');
    var currentCard = null;
    units().forEach(function (u, i) {
      var unlocked = isUnlocked(i);
      var done = App.store.isLessonDone('hz', u.id);
      var current = !!(next && next.id === u.id);
      var card = h('button.hz-unit-card.c-' + COLORS[i % COLORS.length] + (unlocked ? '' : '.locked') +
          (current ? '.current.pulse' : '') + (done ? '.done' : ''), { type: 'button', 'aria-label': u.title },
        current ? h('span.hz-here', '🐼') : null,
        done ? h('span.hz-badge', '✅') : null,
        h('div.hz-unit-head', h('span.hz-unit-num', String(i + 1)), h('span.hz-unit-title', u.title)),
        h('div.hz-unit-chars.kai', u.chars.map(function (ch) {
          return h('span' + (done || charStars(u.id, ch.c) ? '.on' : ''), ch.c);
        })),
        h('div.hz-unit-foot', unlocked ? App.ui.starsView(unitStars(u)) : h('span.hz-lock', '🔒')));
      card.addEventListener('click', function () {
        if (!unlocked) {
          App.audio.sfx('wrong');
          shakeEl(card);
          App.audio.seq(['这一组还锁着呢。先学完前面的字吧！']);
          return;
        }
        App.audio.sfx('tap');
        App.go('hanzi-unit', { id: u.id });
      });
      if (current) currentCard = card;
      grid.appendChild(card);
    });
    s.body.appendChild(grid);

    var t1 = setTimeout(function () {
      if (currentCard && currentCard.getBoundingClientRect().bottom > window.innerHeight) {
        try { currentCard.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { currentCard.scrollIntoView(); }
      }
    }, 120);
    var t2 = setTimeout(function () { App.audio.seq(greet); }, 350);
    return function () { clearTimeout(t1); clearTimeout(t2); };
  });

  /* ------------------------------------------------------------------ hanzi-unit: characters + game */
  App.route('hanzi-unit', function (el, params) {
    var f = findUnit(params.id);
    if (!f || !isUnlocked(f.index)) { App.go('hanzi'); return null; }
    if (params.game === '1' && gameOpen(f.unit)) return gameView(el, f.unit);
    return unitView(el, f.unit, f.index);
  });

  /** The unit game opens once all 6 characters are written (or when the parent unlocked everything). */
  function gameOpen(u) { return doneChars(u).length === u.chars.length || !!App.store.settings().unlockAll; }

  function unitView(el, u, index) {
    var s = App.ui.screen(el, { title: u.title, back: 'hanzi', cls: 'hz-unit-screen', sayTitle: [u.title] });
    var done = doneChars(u).length;
    var allDone = done === u.chars.length;
    var gStars = gameStars(u.id);
    var canPlay = gameOpen(u);
    var nextCh = firstUndone(u);

    var say, text;
    if (!done) { say = [u.title, '这一组有六个字。点大按钮，开始学吧！']; text = '这一组有六个字'; }
    else if (!allDone) { say = [u.title, '接着学下一个字吧！']; text = '接着学下一个字'; }
    else if (!gStars) { say = [u.title, '六个字都写好啦！来玩认字游戏吧！']; text = '来玩认字游戏吧'; }
    else { say = [u.title, '这一组都学会啦！想再练一练吗？']; text = '这一组都学会啦'; }
    s.body.appendChild(App.ui.mascot({ text: '第' + (index + 1) + '组 · ' + text, say: say, small: true }));

    var grid = h('div.hz-chars');
    u.chars.forEach(function (ch) {
      var st = charStars(u.id, ch.c);
      var card = h('button.hz-char-card' + (st ? '.done' : '') + (nextCh && nextCh.c === ch.c ? '.current' : ''),
        { type: 'button', 'aria-label': ch.c },
        st ? h('span.hz-check', '✓') : null,
        h('span.hz-char-py.py', ch.py),
        h('span.hz-char-big.kai', ch.c),
        App.ui.starsView(st));
      card.addEventListener('click', function () {
        App.audio.sfx('tap');
        App.go('hanzi-char', { unit: u.id, c: ch.c });
      });
      grid.appendChild(card);
    });
    s.body.appendChild(grid);

    var gameCard = h('button.hz-game-card' + (canPlay ? '' : '.locked') + (allDone && !gStars ? '.current.pulse' : ''),
      { type: 'button', 'aria-label': '认字游戏' },
      h('span.hz-game-ico', canPlay ? '🎮' : '🔒'),
      h('span.hz-game-title', '认字游戏'),
      canPlay ? App.ui.starsView(gStars) : h('span.hz-game-note', done + ' / ' + u.chars.length));
    gameCard.addEventListener('click', function () {
      if (!canPlay) {
        App.audio.sfx('wrong');
        shakeEl(gameCard);
        App.audio.seq(['先把六个字都写一写，就能玩游戏啦！']);
        return;
      }
      App.audio.sfx('tap');
      App.go('hanzi-unit', { id: u.id, game: 1 });
    });
    s.body.appendChild(gameCard);

    var label, icon = '👉', action;
    if (nextCh) {
      label = done ? '继续' : '开始';
      action = function () { App.go('hanzi-char', { unit: u.id, c: nextCh.c }); };
    } else if (!gStars) {
      label = '玩游戏'; icon = '🎮';
      action = function () { App.go('hanzi-unit', { id: u.id, game: 1 }); };
    } else {
      label = '再练一练';
      action = function () { App.go('hanzi-char', { unit: u.id, c: u.chars[0].c }); };
    }
    s.root.appendChild(App.ui.nextStepBar({ label: label, icon: icon, onclick: action }));

    var t = setTimeout(function () { App.audio.seq(say); }, 350);
    return function () { clearTimeout(t); };
  }

  /* ------------------------------------------------------------------ unit game (认字游戏) */
  function gameQuestions(u) {
    var chars = u.chars;
    var order = App.shuffle(chars);
    var extra = App.shuffle(chars).filter(function (ch) { return ch.c !== order[order.length - 1].c; }).slice(0, 2);
    order = order.concat(extra); // 8 questions, every character at least once
    var n = Math.min(4, chars.length);
    return order.map(function (ch, i) {
      var others = App.sample(chars.filter(function (x) { return x.c !== ch.c; }), n - 1);
      var q = {
        options: App.shuffle([ch].concat(others)).map(function (x) { return { value: x.c, label: x.c }; }),
        answer: ch.c,
        item: 'hz:' + ch.c,
        after: charSound(ch)
      };
      if (ch.emoji && i % 2 === 1) {
        q.promptView = h('div.prompt-view.hz-emoji', ch.emoji);
        q.prompt = ['看一看，这是哪个字？'];
      } else {
        q.prompt = charSound(ch);
      }
      return q;
    });
  }

  function gameView(el, u) {
    var alive = true;
    var s = App.ui.screen(el, {
      title: '认字游戏', cls: 'hz-game-screen', sayTitle: ['认字游戏'],
      back: function () { App.go('hanzi-unit', { id: u.id }); }
    });
    App.quiz.run(s.body, {
      intro: ['认字游戏！听一听，看一看，找出对的字。'],
      questions: gameQuestions(u),
      optionCls: 'hz',
      columns: 2
    }).then(function (res) {
      if (!alive) return null;
      App.store.completeStep('hz', u.id, 'game', res.stars);
      var finished = doneChars(u).length === u.chars.length && gameStars(u.id) > 0;
      var sticker = finished ? App.store.completeLesson('hz', u.id) : null;
      return App.ui.celebrate({
        stars: res.stars,
        title: finished ? '这一组学完啦！' : '游戏完成！',
        sticker: sticker,
        say: finished ? ['太棒了！这一组的字，你都学会了！'] : ['真棒！游戏完成了！']
      }).then(function () {
        if (!alive) return;
        if (App.plan && App.plan.onDone('hz-game', { unit: u.id, stars: res.stars })) return;
        if (finished) App.go('hanzi');
        else App.go('hanzi-unit', { id: u.id });
      });
    });
    return function () { alive = false; };
  }

  /* ------------------------------------------------------------------ hanzi-char: guided 4-step flow */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
    return e;
  }
  /** Red/pink 田字格: square border + dashed center lines, drawn at pixel size S. */
  function gridSvg(S) {
    var b = Math.max(3, Math.round(S / 85));
    var d = Math.max(1.5, Math.round(S / 200 * 10) / 10);
    var dash = Math.max(6, Math.round(S / 34));
    var svg = svgEl('svg', { 'class': 'hz-grid', width: S, height: S, viewBox: '0 0 ' + S + ' ' + S, 'aria-hidden': 'true' });
    svg.appendChild(svgEl('rect', { x: b / 2, y: b / 2, width: S - b, height: S - b, rx: Math.round(S * 0.025),
      fill: '#fffaf6', stroke: '#f26d6d', 'stroke-width': b }));
    var line = { stroke: '#f7a3a3', 'stroke-width': d, 'stroke-dasharray': dash + ' ' + Math.round(dash * 0.75) };
    svg.appendChild(svgEl('line', Object.assign({ x1: S / 2, y1: b, x2: S / 2, y2: S - b }, line)));
    svg.appendChild(svgEl('line', Object.assign({ x1: b, y1: S / 2, x2: S - b, y2: S / 2 }, line)));
    return svg;
  }
  function stageSize() {
    var vw = window.innerWidth || 390, vh = window.innerHeight || 700;
    var wide = vw >= 760 && vw > vh * 1.15;
    return Math.max(200, Math.floor(Math.min(vw * (wide ? 0.55 : 0.92), vh * 0.58, 440)));
  }
  function padFor(S) { return Math.round(S * 0.06); }

  App.route('hanzi-char', function (el, params) {
    var f = findUnit(params.unit);
    var ch = null;
    if (f) f.unit.chars.forEach(function (x) { if (x.c === params.c) ch = x; });
    if (!f || !ch || !isUnlocked(f.index)) { App.go('hanzi'); return null; }
    var u = f.unit;
    var charIndex = u.chars.indexOf(ch);

    var alive = true;
    var stepToken = 0, playToken = 0;
    var timers = [];
    var stepIdx = 0;
    var writer = null;
    var names = null;       // stroke names (omitted by the build if they did not match the stroke data)
    var strokeCount = 0;
    var mistakes = [0, 0]; // 描一描, 写一写
    var size = stageSize();
    var ready = loadStrokes();
    ready.catch(function () { /* handled in withWriter() */ });

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function nameOf(i) { return names && names[i] ? names[i] : ''; }

    var s = App.ui.screen(el, { title: STEPS[0].name, cls: 'hz-char-screen', back: function () { App.go('hanzi-unit', { id: u.id }); } });
    var titleEl = App.$('.topbar-title', s.header);
    titleEl.addEventListener('click', function () { App.audio.seq([STEPS[stepIdx].name]); });

    var pills = STEPS.map(function (st) {
      return h('div.hz-step', h('span.hz-step-ico', st.icon), h('span.hz-step-lbl', st.name));
    });
    var head = h('div.hz-head');
    var grid = gridSvg(size);
    var big = h('div.hz-big.kai', ch.c);
    var writerEl = h('div.hz-writer.hidden');
    var stage = h('div.hz-stage', grid, big, writerEl);
    var foot = h('div.hz-foot');
    var actions = h('div.hz-actions');
    var nextBtn = App.ui.btn('下一步', { icon: '👉', cls: 'big primary pulse hz-next', onclick: function () { goStep(stepIdx + 1); } });
    s.body.appendChild(h('div.hz-steps', pills));
    s.body.appendChild(h('div.hz-layout', h('div.hz-left', head, stage), h('div.hz-right', foot, actions)));

    function applySize() {
      stage.style.width = size + 'px';
      stage.style.height = size + 'px';
      big.style.fontSize = Math.round(size * 0.78) + 'px';
      big.style.lineHeight = size + 'px';
    }
    applySize();
    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var S = stageSize();
        if (!alive || S === size) return;
        size = S;
        var g = gridSvg(size);
        stage.replaceChild(g, grid);
        grid = g;
        applySize();
        if (writer) writer.updateDimensions({ width: size, height: size, padding: padFor(size) });
      }, 150);
    }
    window.addEventListener('resize', onResize);

    function setHead() { head.innerHTML = ''; for (var i = 0; i < arguments.length; i++) if (arguments[i]) head.appendChild(arguments[i]); }
    function setFoot() { foot.innerHTML = ''; for (var i = 0; i < arguments.length; i++) if (arguments[i]) foot.appendChild(arguments[i]); }
    function setActions(list, showNext) {
      actions.innerHTML = '';
      (list || []).forEach(function (b) { if (b) actions.appendChild(b); });
      nextBtn.classList.toggle('hidden', !showNext);
      actions.appendChild(nextBtn);
    }
    function strokeCaption(i) {
      if (i >= strokeCount) { setHead(h('span.hz-stroke-name', '写好啦！')); return; }
      setHead(h('span.hz-stroke-no', '第' + (i + 1) + '笔'), nameOf(i) ? h('span.hz-stroke-name', nameOf(i)) : null);
    }
    function showWriter(on) {
      big.classList.toggle('hidden', on);
      writerEl.classList.toggle('hidden', !on);
    }
    function showError() {
      setHead(null);
      setFoot(h('div.hz-error', '哎呀，这个字还没准备好。'));
      setActions([App.ui.btn('回去', { icon: '⬅', cls: 'big', onclick: function () { App.go('hanzi-unit', { id: u.id }); } })], false);
    }

    /** Creates the Hanzi Writer once the stroke data is loaded (resolves null on failure). */
    function withWriter() {
      return ready.then(function () {
        if (!alive) return null;
        var data = App.data.hanziStrokes && App.data.hanziStrokes[ch.c];
        if (!data || typeof window.HanziWriter === 'undefined') return null;
        strokeCount = data.strokes.length;
        names = (App.data.hanziStrokeNames || {})[ch.c] || null;
        if (names && names.length !== strokeCount) names = null;
        if (!writer) {
          try { writer = createWriter(); } catch (e) { writer = null; }
        }
        return writer;
      }, function () { return null; });
    }
    function createWriter() {
      return window.HanziWriter.create(writerEl, ch.c, {
        width: size, height: size, padding: padFor(size),
        showOutline: true, showCharacter: false,
        strokeColor: '#3b2a1e', outlineColor: '#e4cfb6', radicalColor: null,
        highlightColor: '#ffb21a', highlightCompleteColor: '#3ccf7e',
        // kids: thick finger ink, slower animation and hints
        drawingColor: '#2f8ff0', drawingWidth: Math.max(12, Math.round(size * 0.055)),
        strokeAnimationSpeed: 0.7, strokeHighlightSpeed: 0.9, strokeFadeDuration: 250, delayBetweenStrokes: 500,
        charDataLoader: function (c, onLoad, onError) {
          var d = App.data.hanziStrokes && App.data.hanziStrokes[c];
          if (d) onLoad(d); else onError(new Error('no stroke data for ' + c));
        },
        onLoadCharDataError: function () { if (alive) showError(); }
      });
    }

    function updatePills() {
      pills.forEach(function (p, i) {
        p.className = 'hz-step' + (i < stepIdx ? ' done' : '') + (i === stepIdx ? ' now' : '');
      });
      titleEl.textContent = STEPS[stepIdx].name;
    }

    function goStep(i) {
      stepToken += 1;
      playToken += 1;
      clearTimers();
      App.audio.stop();
      if (i >= STEPS.length) return;
      stepIdx = i;
      updatePills();
      [stepSee, stepWatch, stepTrace, stepWrite][i](stepToken);
    }

    /* ---- 1. 认一认 */
    function stepSee() {
      showWriter(false);
      var say = function () { App.audio.seq(charSound(ch)); };
      big.onclick = say;
      setHead(h('span.hz-py.py', ch.py));
      var word = h('button.hz-word', { type: 'button', onclick: say },
        ch.emoji ? h('span.hz-word-emoji', ch.emoji) : null,
        h('span.hz-word-text', h('span.hz-word-py.py', ch.wordPy), h('span.hz-word-hz.kai', ch.word)));
      setFoot(word);
      setActions([App.ui.speakerBtn(function () { return charSound(ch); })], true);
      later(function () { App.audio.seq(['认一认。', 150].concat(charSound(ch))); }, 300);
    }

    /* ---- 2. 看笔顺: stroke-by-stroke animation, each stroke name spoken as it starts */
    function stepWatch(my) {
      showWriter(true);
      big.onclick = null;
      setHead(h('span.hz-stroke-no', '…'));
      setFoot(null);
      var again = App.ui.btn('再看一遍', { icon: '🔁', cls: 'blue', onclick: function () { play(); } });
      setActions([again], false);
      withWriter().then(function (w) {
        if (my !== stepToken) return;
        if (!w) { showError(); return; }
        w.cancelQuiz();
        w.showOutline({ duration: 0 });
        play(true);
      });
      function play(first) {
        if (!writer || my !== stepToken) return;
        var mine = ++playToken;
        App.audio.stop();
        clearTimers();
        writer.hideCharacter({ duration: 0 }).then(function () {
          if (mine !== playToken) return null;
          return first ? App.audio.seq(['看笔顺。']) : App.sleep(200);
        }).then(function () { stroke(0); });
        function stroke(i) {
          if (mine !== playToken || !alive || !writer) return;
          if (i >= strokeCount) { finish(); return; }
          strokeCaption(i);
          var a = App.audio.seq(strokeSeq(nameOf(i)));
          var b = writer.animateStroke(i);
          Promise.all([a, b]).then(function (r) {
            if (mine !== playToken) return;
            if (r[1] && r[1].canceled) return;
            later(function () { stroke(i + 1); }, 380);
          });
        }
        function finish() {
          if (mine !== playToken) return;
          setHead(h('span.hz-stroke-name', '记住了吗？'));
          App.audio.seq(['你记住了吗？']);
          nextBtn.classList.remove('hidden');
        }
      }
    }

    /* ---- 3. 描一描 / 4. 写一写: Hanzi Writer quiz */
    function startQuiz(my, opts) {
      withWriter().then(function (w) {
        if (my !== stepToken) return;
        if (!w) { showError(); return; }
        if (opts.outline) w.showOutline({ duration: 0 }); else w.hideOutline({ duration: 0 });
        strokeCaption(0);
        App.audio.seq(opts.intro);
        if (opts.guide) later(function () { if (my === stepToken && writer) writer.highlightStroke(0); }, 900);
        w.quiz({
          leniency: 1.5,
          showHintAfterMisses: opts.hintAfter,
          markStrokeCorrectAfterMisses: opts.forceAfter,
          highlightOnComplete: true,
          onCorrectStroke: function (d) {
            if (my !== stepToken || !alive) return;
            App.audio.sfx('correct');
            if (d.strokesRemaining > 0) {
              App.audio.seq(strokeSeq(nameOf(d.strokeNum)));
              strokeCaption(d.strokeNum + 1);
              if (opts.guide) later(function () { if (my === stepToken && writer) writer.highlightStroke(d.strokeNum + 1); }, 500);
            }
          },
          onMistake: function (d) {
            if (my !== stepToken || !alive) return;
            App.audio.sfx('wrong');
            if (d.mistakesOnStroke === opts.hintAfter) App.audio.seq(['看，跟着亮起来的地方写。']);
            else if (d.mistakesOnStroke === 1 && nameOf(d.strokeNum)) App.audio.seq(['这一笔是'].concat(strokeSeq(nameOf(d.strokeNum))));
          },
          onComplete: function (d) {
            if (my !== stepToken || !alive) return;
            strokeCaption(strokeCount);
            opts.done(d.totalMistakes || 0, strokeSeq(nameOf(strokeCount - 1)));
          }
        });
      });
    }

    function stepTrace(my) {
      showWriter(true);
      big.onclick = null;
      setFoot(null);
      setActions([App.ui.speakerBtn(function () { return ['描一描。用手指，跟着灰色的字写。']; })], false);
      startQuiz(my, {
        outline: true, guide: true, hintAfter: 2, forceAfter: 5,
        intro: ['描一描。用手指，跟着灰色的字写。'],
        done: function (m, lastName) {
          mistakes[0] = m;
          App.audio.seq(lastName.concat([250, { sfx: 'star' }], App.ui.praise()));
          later(function () { if (my === stepToken) nextBtn.classList.remove('hidden'); }, 600);
        }
      });
    }

    function stepWrite(my) {
      showWriter(true);
      big.onclick = null;
      setFoot(null);
      setActions([App.ui.speakerBtn(function () { return ['写一写。自己写出来吧！']; })], false);
      startQuiz(my, {
        outline: false, guide: false, hintAfter: 3, forceAfter: 6,
        intro: ['写一写。自己写出来吧！'],
        done: function (m) {
          mistakes[1] = m;
          var total = mistakes[0] + mistakes[1];
          var stars = total <= 1 ? 3 : (total <= 4 ? 2 : 1);
          App.store.completeStep('hz', u.id, 'c:' + ch.c, stars);
          App.store.answer('hz:' + ch.c, true);
          later(function () {
            if (my !== stepToken) return;
            App.ui.celebrate({ stars: stars, title: '写会啦！', say: ['太棒了！你会写这个字啦！'] }).then(function () {
              if (!alive) return;
              if (App.plan && App.plan.onDone('hz', { unit: u.id, c: ch.c, stars: stars })) return;
              var nextCh = u.chars[charIndex + 1];
              if (nextCh) App.go('hanzi-char', { unit: u.id, c: nextCh.c });
              else App.go('hanzi-unit', { id: u.id });
            });
          }, 900);
        }
      });
    }

    goStep(0);

    return function () {
      alive = false;
      stepToken += 1;
      playToken += 1;
      clearTimers();
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      if (writer) { try { writer.cancelQuiz(); } catch (e) { /* ignore */ } }
      writer = null;
    };
  });
})();
