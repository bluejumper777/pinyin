/* 熊猫老师 · sticker album (PARENT). Route: stickers */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  var SAY_INTRO = '这是你的贴纸本。学完一课，就能得到一张新贴纸哦！';
  var SAY_NONE = '你还没有贴纸。快去学一课吧！';
  var SAY_ALL = '哇！所有的贴纸，你都拿到啦！你真棒！';
  var SAY_HAVE = '你已经有';
  var SAY_HAVE_END = '贴纸啦！';
  var SAY_LOCKED = '继续学习，就能得到这张贴纸哦！';
  // Spoken counts must be literal strings (the audio build pre-generates every literal).
  var COUNT = ['一张', '两张', '三张', '四张', '五张', '六张', '七张', '八张', '九张', '十张',
    '十一张', '十二张', '十三张', '十四张', '十五张', '十六张', '十七张', '十八张', '十九张', '二十张',
    '二十一张', '二十二张', '二十三张', '二十四张', '二十五张', '二十六张', '二十七张', '二十八张', '二十九张', '三十张',
    '三十一张', '三十二张', '三十三张', '三十四张', '三十五张', '三十六张', '三十七张', '三十八张', '三十九张', '四十张',
    '四十一张', '四十二张', '四十三张', '四十四张', '四十五张', '四十六张'];
  var COLORS = ['#ffe3ec', '#e1f3ff', '#e3fae9', '#fff2c4', '#eee6ff', '#ffe8d6'];
  var RINGS = ['#ff9cc0', '#7cc8ff', '#6fdc9b', '#ffd23f', '#b49bff', '#ffab70'];

  /** Number of album slots: one sticker per pinyin lesson / hanzi unit (the store awards one per completion),
   *  never fewer than the stickers already earned, never more than the catalog. */
  function slotCount(earned) {
    var all = App.STICKERS.length;
    var lessons = (App.data.pinyin && App.data.pinyin.lessons) || [];
    var units = (App.data.hanzi && App.data.hanzi.units) || [];
    var n = lessons.length + units.length;
    if (!n) return all;
    return Math.max(earned, Math.min(all, n));
  }

  function countSay(have, total) {
    if (!have) return [SAY_NONE];
    if (have >= total) return [SAY_ALL];
    if (COUNT[have - 1]) return [SAY_HAVE, COUNT[have - 1], SAY_HAVE_END];
    return [];
  }

  App.route('stickers', function (el) {
    var mine = App.store.stickers();
    var catalog = App.STICKERS.slice();
    // stickers from older catalogs that are no longer listed still belong to the child
    mine.forEach(function (s) { if (catalog.indexOf(s) < 0) catalog.push(s); });
    var have = catalog.filter(function (s) { return mine.indexOf(s) >= 0; }).length;
    var total = slotCount(have);
    var slots = catalog.filter(function (s) { return mine.indexOf(s) >= 0; })
      .concat(catalog.filter(function (s) { return mine.indexOf(s) < 0; }))
      .slice(0, total);
    var latest = mine.length ? mine[mine.length - 1] : null;
    var intro = [SAY_INTRO, 300].concat(countSay(have, total));

    var s = App.ui.screen(el, { title: '我的贴纸', back: 'home', cls: 'stickers', sayTitle: intro });
    var body = s.body;

    body.appendChild(App.ui.mascot({ text: '学完一课，得一张贴纸！', say: intro }));

    var pct = total ? Math.round(have / total * 100) : 0;
    body.appendChild(h('div.stk-progress', { 'aria-label': have + ' / ' + total },
      h('div.stk-bar',
        h('div.stk-fill', { style: { width: pct + '%' } }),
        h('div.stk-rider', { style: { left: pct + '%' } }, '🐼'),
        h('div.stk-goal', '🏆')),
      h('div.stk-count', h('b', String(have)), ' / ' + total)));

    var grid = h('div.stk-grid');
    slots.forEach(function (emoji, i) {
      var got = mine.indexOf(emoji) >= 0;
      var b;
      if (got) {
        b = h('button.stk.got' + (emoji === latest ? '.latest' : ''), {
          type: 'button',
          'aria-label': '贴纸',
          style: { background: COLORS[i % COLORS.length], boxShadow: 'inset 0 0 0 5px ' + RINGS[i % RINGS.length] + ', 0 5px 0 rgba(0,0,0,0.08)' }
        }, h('span.stk-emoji', { style: { animationDelay: ((i % 7) * 0.22) + 's' } }, emoji));
        b.addEventListener('click', function () {
          b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
          App.audio.sfx(i % 2 ? 'pop' : 'star');
        });
      } else {
        b = h('button.stk.empty', { type: 'button', 'aria-label': '还没有得到' }, h('span.stk-q', '?'));
        b.addEventListener('click', function () {
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          App.audio.sfx('tap');
          App.audio.seq([SAY_LOCKED]);
        });
      }
      grid.appendChild(b);
    });
    body.appendChild(grid);

    var t = setTimeout(function () { App.audio.seq(intro); }, 350);
    return function () { clearTimeout(t); };
  });
})();
