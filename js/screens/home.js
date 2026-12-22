/* 熊猫老师 · home screen. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;
  var greeted = false;

  function progressBar(done, total) {
    var pct = total ? Math.round(done / total * 100) : 0;
    return h('div.progress', h('div.progress-fill', { style: { width: pct + '%' } }), h('span.progress-text', done + ' / ' + total));
  }

  function countDone(track, list) {
    return (list || []).filter(function (l) { return App.store.isLessonDone(track, l.id); }).length;
  }

  App.route('home', function (el) {
    var s = App.ui.screen(el, { title: '熊猫老师', back: false, cls: 'home', sayTitle: ['熊猫老师'] });
    var body = s.body;

    var greet = greeted
      ? ['想学什么呀？点一点下面的大按钮吧。']
      : ['小朋友，你好！我是熊猫老师。', '今天想学什么呀？点一点下面的大按钮吧。'];
    var mascot = App.ui.mascot({ text: '小朋友，你好！今天想学什么呀？', say: greet });
    body.appendChild(mascot);
    if (App.plan && App.plan.homeButton) body.appendChild(App.plan.homeButton());

    var lessons = (App.data.pinyin && App.data.pinyin.lessons) || [];
    var units = (App.data.hanzi && App.data.hanzi.units) || [];
    var nextPy = App.pinyin && App.pinyin.nextLesson ? App.pinyin.nextLesson() : null;
    var nextHz = App.hanzi && App.hanzi.nextUnit ? App.hanzi.nextUnit() : null;

    function tile(opts) {
      var t = h('button.tile.' + opts.color, { type: 'button' },
        h('div.tile-ico', opts.icon),
        h('div.tile-text',
          h('div.tile-title', opts.title),
          opts.sub ? h('div.tile-sub' + (opts.subPy ? '.py' : ''), opts.sub) : null,
          opts.progress || null));
      t.addEventListener('click', function () {
        App.audio.sfx('tap');
        App.go(opts.route, opts.params);
      });
      return t;
    }

    var grid = h('div.home-tiles',
      tile({
        icon: '🅰️', title: '学拼音', color: 'orange', route: 'pinyin',
        sub: nextPy ? '第' + (nextPy.index + 1) + '课  ' + nextPy.title : (lessons.length ? '全部学完啦！' : ''),
        subPy: !!nextPy,
        progress: lessons.length ? progressBar(countDone('py', lessons), lessons.length) : null
      }),
      tile({
        icon: '✍️', title: '学写字', color: 'blue', route: 'hanzi',
        sub: nextHz ? '第' + (nextHz.index + 1) + '组  ' + nextHz.title : (units.length ? '全部学完啦！' : ''),
        progress: units.length ? progressBar(countDone('hz', units), units.length) : null
      }),
      tile({ icon: '🎮', title: '玩游戏', color: 'green', route: 'games', sub: '复习学过的' })
    );
    body.appendChild(grid);

    var today = App.store.today();
    var mins = Math.floor(today.sec / 60);
    body.appendChild(h('div.home-mini',
      mini('🎁', '贴纸', 'stickers'),
      mini('🔤', '音节表', 'chart'),
      mini('👨‍👩‍👧', '家长', 'parent')));
    body.appendChild(h('div.home-today',
      h('span', '今天：'), h('span.home-today-stars', '⭐ ' + today.stars), h('span.home-today-time', '⏱ ' + mins + ' 分钟')));

    function mini(icon, label, route) {
      var b = h('button.mini-btn', { type: 'button' }, h('span.mini-ico', icon), h('span.mini-lbl', label));
      b.addEventListener('click', function () { App.audio.sfx('tap'); App.go(route); });
      return b;
    }

    var t = setTimeout(function () { App.audio.seq(greet); greeted = true; }, 350);
    return function () { clearTimeout(t); };
  });
})();
