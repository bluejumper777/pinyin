/* 熊猫老师 · shared UI building blocks. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  var PRAISE = ['真棒！', '答对啦！', '太厉害了！', '你真聪明！', '好极了！', '好样的！', '就是这样！', '你做到啦！',
    '哇，真不错！', '给你点个赞！'];
  var ENCOURAGE = ['再想一想。', '没关系，再试一次。', '再听一听。', '不是这个哦。', '换一个试试吧。', '不要急，慢慢来。',
    '加油，你可以的！'];

  // random line that is not the same as the previous one of its kind
  var lastPicked = {};
  function pickFresh(list, kind) {
    var v = App.pick(list);
    if (list.length > 1 && v === lastPicked[kind]) v = list[(list.indexOf(v) + 1) % list.length];
    lastPicked[kind] = v;
    return v;
  }

  function goBack(back) {
    App.audio.sfx('tap');
    if (typeof back === 'function') return back();
    if (typeof back === 'string') return App.go(back);
    if (back && back.name) return App.go(back.name, back.params);
    App.back();
  }

  function starCounter() {
    return h('div.star-count', { title: '我的星星' }, h('span.star-ico', '⭐'), h('span.star-num', String(App.store.stars())));
  }
  App.on('stars', function (n) {
    App.$$('.star-count .star-num').forEach(function (el) {
      el.textContent = String(n);
      el.parentNode.classList.remove('bump');
      void el.parentNode.offsetWidth;
      el.parentNode.classList.add('bump');
    });
  });

  var ui = App.ui = {
    PRAISE: PRAISE,
    ENCOURAGE: ENCOURAGE,

    screen: function (el, opts) {
      opts = opts || {};
      var header = h('header.topbar',
        opts.back === false ? h('div.topbar-spacer') :
          h('button.back-btn', { 'aria-label': '返回', onclick: function () { goBack(opts.back === undefined ? 'home' : opts.back); } }, '⬅'),
        h('div.topbar-title', {
          onclick: function () { if (opts.sayTitle) App.audio.seq(opts.sayTitle); }
        }, opts.title || ''),
        starCounter()
      );
      var body = h('main.screen-body');
      var root = h('div.screen' + (opts.cls ? '.' + opts.cls.split(' ').join('.') : ''), header, body);
      el.appendChild(root);
      var titleEl = header.querySelector('.topbar-title');
      return {
        root: root, body: body, header: header,
        /** Change the title text and what tapping it says. */
        setTitle: function (text, say) {
          titleEl.textContent = text || '';
          if (say !== undefined) opts.sayTitle = say;
        }
      };
    },

    mascot: function (opts) {
      opts = opts || {};
      var bubble = h('div.bubble', opts.text || '');
      var face = h('div.mascot-face', { 'aria-hidden': 'true' }, '🐼');
      var el = h('div.mascot' + (opts.mood ? '.mood-' + opts.mood : '') + (opts.small ? '.small' : ''), face, opts.text ? bubble : null);
      var say = opts.say;
      el.addEventListener('click', function () {
        if (!say) return;
        face.classList.remove('wiggle'); void face.offsetWidth; face.classList.add('wiggle');
        App.audio.seq(say);
      });
      el.update = function (text, newSay) {
        if (text !== undefined) {
          bubble.textContent = text;
          if (!bubble.parentNode && text) el.appendChild(bubble);
        }
        if (newSay !== undefined) say = newSay;
        face.classList.remove('wiggle'); void face.offsetWidth; face.classList.add('wiggle');
      };
      el.talk = function (text, newSay) {
        el.update(text, newSay);
        return App.audio.seq(newSay || say || []);
      };
      return el;
    },

    btn: function (label, opts) {
      opts = opts || {};
      var b = h('button.btn' + (opts.cls ? '.' + opts.cls.split(' ').join('.') : ''), { type: 'button' },
        opts.icon ? h('span.btn-ico', opts.icon) : null,
        label ? h('span.btn-lbl', label) : null);
      b.addEventListener('click', function (e) {
        if (b.disabled) return;
        if (!opts.silent) App.audio.sfx('tap');
        if (opts.onclick) opts.onclick(e);
      });
      return b;
    },

    speakerBtn: function (seq, opts) {
      opts = opts || {};
      var b = h('button.speaker-btn' + (opts.size === 'big' ? '.big' : ''), { type: 'button', 'aria-label': '再听一次' }, '🔊');
      b.addEventListener('click', function () {
        b.classList.add('playing');
        var s = typeof seq === 'function' ? seq() : seq;
        App.audio.seq(s).then(function () { b.classList.remove('playing'); });
      });
      return b;
    },

    starsView: function (n, max) {
      max = max || 3;
      var el = h('span.stars');
      for (var i = 0; i < max; i++) el.appendChild(h('span' + (i < n ? '.on' : '.off'), '★'));
      return el;
    },

    praise: function () { return [pickFresh(PRAISE, 'p')]; },
    encourage: function () { return [pickFresh(ENCOURAGE, 'e')]; },

    toast: function (text, ms) {
      var t = h('div.toast', text);
      document.body.appendChild(t);
      setTimeout(function () { t.classList.add('out'); }, ms || 1800);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, (ms || 1800) + 500);
    },

    confetti: function (count) {
      var colors = ['#ff6fa5', '#ffd23f', '#4cb4ff', '#4cd18a', '#9b7bff', '#ff8c42'];
      var layer = h('div.confetti-layer');
      for (var i = 0; i < (count || 60); i++) {
        var piece = h('i', {
          style: {
            left: (Math.random() * 100) + '%',
            background: colors[i % colors.length],
            animationDelay: (Math.random() * 0.6) + 's',
            animationDuration: (1.6 + Math.random() * 1.4) + 's',
            transform: 'rotate(' + Math.floor(Math.random() * 360) + 'deg)',
            width: (8 + Math.random() * 8) + 'px',
            height: (10 + Math.random() * 10) + 'px'
          }
        });
        layer.appendChild(piece);
      }
      document.body.appendChild(layer);
      setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 3400);
    },

    /** Full-screen reward. Resolves when the child taps 继续. */
    celebrate: function (opts) {
      opts = opts || {};
      return new Promise(function (resolve) {
        var stars = Math.max(0, Math.min(3, opts.stars || 0));
        var starRow = h('div.celebrate-stars');
        for (var i = 0; i < 3; i++) starRow.appendChild(h('span' + (i < stars ? '.on' : '.off'), { style: { animationDelay: (0.25 + i * 0.25) + 's' } }, '★'));
        var stickerEl = opts.sticker ? h('div.celebrate-sticker',
          h('div.sticker-big', opts.sticker),
          h('div.sticker-note', '获得新贴纸！')) : null;
        var cont = ui.btn('继续', { icon: '👉', cls: 'big primary pulse', onclick: close });
        var box = h('div.celebrate-box.pop-in',
          h('div.celebrate-panda', '🐼'),
          h('div.celebrate-title', opts.title || '太棒了！'),
          starRow, stickerEl, cont);
        var overlay = h('div.overlay.celebrate', box);
        document.body.appendChild(overlay);
        ui.confetti();
        App.audio.sfx('win');
        var say = opts.say || ['太棒了！', '你完成了！'];
        if (opts.sticker) say = say.concat([300, '你得到了一张新贴纸！']);
        setTimeout(function () { App.audio.seq(say); }, 500);
        var closed = false;
        function close() {
          if (closed) return;
          closed = true;
          App.audio.stop();
          overlay.classList.add('out');
          setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); resolve(); }, 250);
        }
      });
    },

    /** Sticky bottom bar with one big call-to-action. Returns the bar element. */
    nextStepBar: function (opts) {
      opts = opts || {};
      var b = ui.btn(opts.label || '继续', { icon: opts.icon || '👉', cls: 'big primary pulse', onclick: opts.onclick });
      return h('div.next-bar', b);
    },

    /** Simple confirm dialog for parents (not for kids). */
    confirm: function (text, okLabel) {
      return new Promise(function (resolve) {
        var overlay;
        function done(v) { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); resolve(v); }
        overlay = h('div.overlay', h('div.dialog.pop-in',
          h('div.dialog-text', text),
          h('div.row.gap.center',
            ui.btn('取消', { cls: 'ghost', onclick: function () { done(false); } }),
            ui.btn(okLabel || '确定', { cls: 'primary', onclick: function () { done(true); } }))));
        document.body.appendChild(overlay);
      });
    }
  };
})();
