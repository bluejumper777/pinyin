/* 熊猫老师 · generic "listen and choose" quiz runner. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  function starsFor(firstTry, total) {
    if (!total) return 3;
    var rate = firstTry / total;
    if (rate >= 0.999) return 3;
    if (rate >= 0.75) return 2;
    return 1;
  }

  App.quiz = {
    starsFor: starsFor,

    run: function (el, opts) {
      opts = opts || {};
      var qs = opts.questions || [];
      var total = qs.length;
      var idx = 0, firstTry = 0, mistakes = 0;
      var alive = true;

      var dots = h('div.quiz-progress');
      qs.forEach(function () { dots.appendChild(h('span.dot')); });
      var promptBox = h('div.quiz-prompt');
      var optionsBox = h('div.quiz-options');
      var wrap = h('div.quiz', dots, promptBox, optionsBox);
      el.appendChild(wrap);

      // stop timers when the quiz element leaves the DOM (navigation)
      function isAlive() { return alive && document.body.contains(wrap); }

      return new Promise(function (resolve) {
        function finish() {
          alive = false;
          resolve({ correct: firstTry, mistakes: mistakes, total: total, stars: starsFor(firstTry, total) });
        }

        function show() {
          if (!isAlive()) return;
          if (idx >= total) { finish(); return; }
          var q = qs[idx];
          var wrongCount = 0, locked = false;
          App.$$('.dot', dots).forEach(function (d, i) {
            d.className = 'dot' + (i < idx ? ' done' : '') + (i === idx ? ' now' : '');
          });

          promptBox.innerHTML = '';
          var speaker = App.ui.speakerBtn(function () { return q.prompt; }, { size: 'big' });
          if (q.promptView) {
            var pv = typeof q.promptView === 'string' ? h('div.prompt-view', q.promptView) : q.promptView;
            pv.addEventListener('click', function () { App.audio.seq(q.prompt); });
            promptBox.appendChild(pv);
          }
          promptBox.appendChild(speaker);

          optionsBox.innerHTML = '';
          var n = q.options.length;
          var cols = opts.columns || (n <= 2 ? 2 : n === 4 ? 2 : 3);
          optionsBox.className = 'quiz-options cols-' + cols;
          var btns = q.options.map(function (o) {
            var b = h('button.option' + (opts.optionCls ? '.' + opts.optionCls : '') + (o.cls ? '.' + o.cls : ''),
              { type: 'button' }, o.view || h('span.option-label', o.label));
            b.addEventListener('click', function () { choose(o, b); });
            optionsBox.appendChild(b);
            return { o: o, b: b };
          });

          function choose(o, b) {
            if (locked || !isAlive()) return;
            if (o.value === q.answer) {
              locked = true;
              b.classList.add('correct');
              App.audio.sfx('correct');
              if (wrongCount === 0) firstTry += 1;
              if (q.item) App.store.answer(q.item, wrongCount === 0);
              var d = App.$$('.dot', dots)[idx];
              if (d) d.className = 'dot done' + (wrongCount === 0 ? ' perfect' : '');
              var seqAfter = App.ui.praise();
              if (q.after) seqAfter = q.after.concat ? q.after.concat(seqAfter) : seqAfter;
              // Move on when the feedback audio has finished (with a safety cap).
              var moved = false;
              var next = function () { if (moved) return; moved = true; idx += 1; show(); };
              var startedAt = Date.now();
              App.audio.seq(seqAfter).then(function () {
                setTimeout(next, Math.max(250, 900 - (Date.now() - startedAt)));
              });
              setTimeout(next, q.after ? 7000 : 4000);
            } else {
              wrongCount += 1;
              if (wrongCount === 1) mistakes += 1;
              b.classList.remove('shake'); void b.offsetWidth; b.classList.add('wrong', 'shake');
              App.audio.sfx('wrong');
              setTimeout(function () { b.disabled = true; }, 400);
              if (wrongCount >= 2) {
                btns.forEach(function (x) { if (x.o.value === q.answer) x.b.classList.add('hint'); });
              }
              App.audio.seq(App.ui.encourage().concat([200]).concat(q.prompt || []));
            }
          }

          var first = idx === 0 && opts.intro ? [].concat(opts.intro, [300], q.prompt || []) : (q.prompt || []);
          setTimeout(function () { if (isAlive()) App.audio.seq(first); }, idx === 0 ? 250 : 150);
        }

        show();
      });
    }
  };
})();
