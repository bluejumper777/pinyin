/* 熊猫老师 · parent center (PARENT). Route: parent
 * - Parental gate: random a×b (3–9) on a big keypad, 3 tries; passing unlocks for 10 minutes (sessionStorage).
 *   Also used by the rest reminder: App.parent.gate(opts) → Promise<boolean>.
 * - Dashboard (adult UI): summary + 7-day chart, pinyin / hanzi progress with weak items, settings,
 *   progress code export/import/reset, other devices (QR), offline audio download, credits.
 * Only the gate is voiced; the dashboard is for adults. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  var GATE_KEY = 'xiongmao-laoshi.gate';
  var UNLOCK_MS = 10 * 60 * 1000;
  var SAY_GATE = ['请爸爸妈妈来回答。'];
  var SAY_GATE_FAIL = ['这里是爸爸妈妈用的哦。'];
  var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  /* ======================= gate ======================= */
  var memUnlock = 0;
  function unlockedUntil() {
    var v = memUnlock;
    try { v = Number(sessionStorage.getItem(GATE_KEY)) || 0; } catch (e) { /* use memory */ }
    return v;
  }
  function isUnlocked() { return unlockedUntil() > Date.now(); }
  function setUnlock(until) {
    memUnlock = until;
    try {
      if (until) sessionStorage.setItem(GATE_KEY, String(until));
      else sessionStorage.removeItem(GATE_KEY);
    } catch (e) { /* memory only */ }
  }
  function rnd39() { return 3 + Math.floor(Math.random() * 7); }

  /** Gate UI. opts: {onPass(), onFail(), note}. Returns {el, destroy()}. */
  function gateView(opts) {
    opts = opts || {};
    var tries = 3, a = 0, b = 0, typed = '', done = false;
    var qEl = h('div.gate-q');
    var inEl = h('div.gate-input', { 'aria-live': 'polite' });
    var msgEl = h('div.gate-msg');
    var pad = h('div.gate-pad');

    function newQuestion() {
      var na, nb;
      do { na = rnd39(); nb = rnd39(); } while (na === a && nb === b);
      a = na; b = nb;
      qEl.textContent = a + ' × ' + b + ' = ?';
    }
    function draw() { inEl.textContent = typed; } // empty → CSS shows a "?" placeholder
    function press(k) {
      if (done) return;
      if (k === 'ok') { submit(); return; }
      if (k === 'del') typed = typed.slice(0, -1);
      else if (typed.length < 2) typed += k;
      App.audio.sfx('tap');
      draw();
    }
    function submit() {
      if (!typed) { inEl.classList.remove('shake'); void inEl.offsetWidth; inEl.classList.add('shake'); return; }
      if (Number(typed) === a * b) {
        done = true;
        setUnlock(Date.now() + UNLOCK_MS);
        App.audio.sfx('correct');
        if (opts.onPass) opts.onPass();
        return;
      }
      tries -= 1;
      typed = '';
      App.audio.sfx('wrong');
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      if (tries <= 0) {
        done = true;
        msgEl.textContent = '答错 3 次，请家长来操作。';
        App.$$('button', pad).forEach(function (x) { x.disabled = true; });
        draw();
        if (opts.onFail) opts.onFail();
        return;
      }
      msgEl.textContent = '不对哦，换一题。还可以试 ' + tries + ' 次。';
      newQuestion();
      draw();
    }

    [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7'], ['8', '8'], ['9', '9'],
      ['del', '⌫'], ['0', '0'], ['ok', '✓']].forEach(function (k) {
      var btn = h('button.gate-key' + (k[0] === 'ok' ? '.ok' : k[0] === 'del' ? '.del' : ''),
        { type: 'button', 'data-k': k[0], 'aria-label': k[0] === 'ok' ? '确定' : k[0] === 'del' ? '删除' : k[1] }, k[1]);
      btn.addEventListener('click', function () { press(k[0]); });
      pad.appendChild(btn);
    });

    function onKey(e) {
      if (done) return;
      var gates = App.$$('.gate');
      if (gates[gates.length - 1] !== box) return; // only the topmost gate (overlays come last in the DOM)
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter') { press('ok'); e.preventDefault(); }
    }
    document.addEventListener('keydown', onKey);

    var box = h('div.gate',
      h('div.gate-lock', '🔒'),
      h('div.gate-title', '家长验证'),
      h('div.gate-sub', opts.note || '请家长回答下面的算式'),
      qEl, inEl, msgEl, pad);
    newQuestion();
    draw();
    return {
      el: box,
      destroy: function () { done = true; document.removeEventListener('keydown', onKey); }
    };
  }

  /** Gate as an overlay above everything (also above the rest overlay). Resolves true when passed. */
  function gateOverlay(opts) {
    opts = opts || {};
    if (isUnlocked() && !opts.force) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var overlay = null, g = null;
      function close(v) {
        if (!overlay) return;
        g.destroy();
        var o = overlay;
        overlay = null;
        if (o.parentNode) o.parentNode.removeChild(o);
        resolve(v);
      }
      g = gateView({
        note: opts.note,
        onPass: function () { setTimeout(function () { close(true); }, 250); },
        onFail: function () {
          App.audio.seq(SAY_GATE_FAIL);
          setTimeout(function () { close(false); }, 1600);
        }
      });
      var x = h('button.gate-close', { type: 'button', 'aria-label': '关闭' }, '✕');
      x.addEventListener('click', function () { App.audio.sfx('tap'); close(false); });
      overlay = h('div.overlay.keep.gate-overlay', h('div.dialog.gate-dialog.pop-in', x, g.el));
      document.body.appendChild(overlay);
      App.audio.seq(SAY_GATE);
    });
  }

  App.parent = {
    gate: gateOverlay,
    isUnlocked: isUnlocked,
    lock: function () { setUnlock(0); }
  };

  /* ======================= helpers ======================= */
  function pyLessons() { return (App.data.pinyin && App.data.pinyin.lessons) || []; }
  function hzUnits() { return (App.data.hanzi && App.data.hanzi.units) || []; }
  function countDone(track, list) {
    return list.filter(function (l) { return App.store.isLessonDone(track, l.id); }).length;
  }
  function section(id, icon, title) {
    var sec = h('section.card.pc-sec', { id: 'pc-' + id },
      h('h2.pc-h', h('span.pc-h-ico', icon), h('span', title)));
    return sec;
  }
  function note(text, cls) { return h('p.pc-note' + (cls ? '.' + cls : ''), text); }
  function steps(list) {
    return h('ol.pc-steps', list.map(function (t) { return h('li', t); }));
  }
  function copyText(text, ta) {
    function fallback() {
      var ok = false;
      try {
        if (ta) {
          var ro = ta.readOnly;
          ta.readOnly = false; // iOS only selects editable fields
          ta.focus();
          ta.select();
          ta.setSelectionRange(0, ta.value.length);
          ok = document.execCommand('copy');
          ta.readOnly = ro;
          ta.blur();
        }
      } catch (e) { ok = false; }
      App.ui.toast(ok ? '已复制' : '请长按文本框，手动全选复制');
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { App.ui.toast('已复制'); }, fallback);
    } else fallback();
  }
  function itemLabel(id) {
    if (id.indexOf('syl:') === 0) return App.toneMark(id.slice(4));
    if (id.indexOf('py:') === 0) return id.slice(3).replace(/v/g, 'ü');
    if (id.indexOf('hz:') === 0) return id.slice(3);
    return id;
  }
  /** Items with one of the prefixes and accuracy < 70 %, weakest first. */
  function weakList(prefixes) {
    var items = (App.store.state && App.store.state.items) || {};
    return Object.keys(items).filter(function (k) {
      return prefixes.some(function (p) { return k.indexOf(p) === 0; });
    }).map(function (k) {
      var it = items[k] || {};
      var n = Number(it.n) || 0;
      return { id: k, n: n, acc: n ? (Number(it.ok) || 0) / n : 0 };
    }).filter(function (x) { return x.n > 0 && x.acc < 0.7; })
      .sort(function (p, q) { return p.acc - q.acc || q.n - p.n; });
  }
  function weakChips(prefixes, cls) {
    var list = weakList(prefixes).slice(0, 40);
    if (!list.length) return note('暂时没有薄弱项，继续保持！', 'ok');
    return h('div.pc-chips', list.map(function (x) {
      return h('span.pc-chip', { title: '答对 ' + Math.round(x.acc * 100) + '%（共 ' + x.n + ' 次）' },
        h('span.pc-chip-t' + (cls ? '.' + cls : ''), itemLabel(x.id)),
        h('span.pc-chip-p', Math.round(x.acc * 100) + '%'));
    }));
  }
  function stepStarsView(track, id) {
    var rec = App.store.lessonSteps(track, id) || {};
    var keys = Object.keys(rec);
    if (!keys.length) return null;
    return h('span.pc-steps-stars', keys.map(function (k) { return App.ui.starsView(Number(rec[k]) || 0); }));
  }
  function status(track, id) {
    if (App.store.isLessonDone(track, id)) return h('span.pc-tag.done', '已完成');
    if (App.store.isLessonStarted && App.store.isLessonStarted(track, id)) return h('span.pc-tag.doing', '学习中');
    return h('span.pc-tag', '未开始');
  }

  /* ======================= QR ======================= */
  function qrSvg(text) {
    var qr = window.qrcode(0, 'M');
    qr.addData(unescape(encodeURIComponent(text)), 'Byte'); // UTF-8 bytes
    qr.make();
    var n = qr.getModuleCount(), m = 4, size = n + m * 2, d = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size +
      '" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="' + size + '" height="' + size +
      '" fill="#fff"></rect><path d="' + d + '" fill="#2b1d12"></path></svg>';
  }

  /* ======================= sections ======================= */
  function summarySection() {
    var sec = section('sum', '📊', '学习概览');
    var lessons = pyLessons(), units = hzUnits();
    var today = App.store.today();
    function stat(icon, value, label) {
      return h('div.pc-stat', h('div.pc-stat-ico', icon), h('div.pc-stat-v', String(value)), h('div.pc-stat-l', label));
    }
    sec.appendChild(h('div.pc-stats',
      stat('⭐', App.store.stars(), '星星'),
      stat('🎁', App.store.stickers().length, '贴纸'),
      stat('🅰️', countDone('py', lessons) + ' / ' + lessons.length, '拼音课'),
      stat('✍️', countDone('hz', units) + ' / ' + units.length, '写字组'),
      stat('⏱', Math.floor((today.sec || 0) / 60), '今天（分钟）')));

    // last 7 days
    var days = App.store.days() || {};
    var list = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() - i);
      var rec = days[App.todayKey(d)];
      list.push({
        label: i === 0 ? '今天' : WEEK[d.getDay()],
        date: (d.getMonth() + 1) + '/' + d.getDate(),
        min: rec ? Math.floor((rec.sec || 0) / 60) : 0,
        stars: rec ? rec.stars || 0 : 0
      });
    }
    var max = Math.max.apply(null, [15].concat(list.map(function (x) { return x.min; })));
    var total = list.reduce(function (s, x) { return s + x.min; }, 0);
    var activeDays = list.filter(function (x) { return x.min > 0; }).length;
    var chart = h('div.pc-chart', { role: 'img', 'aria-label': '最近7天学习分钟' },
      list.map(function (x, idx) {
        return h('div.pc-bar' + (idx === 6 ? '.today' : ''),
          h('div.pc-bar-v', x.min ? String(x.min) : ''),
          h('div.pc-bar-track', h('div.pc-bar-fill', { style: { height: Math.round(x.min / max * 100) + '%' } })),
          h('div.pc-bar-l', x.label),
          h('div.pc-bar-d', x.date));
      }));
    sec.appendChild(h('h3.pc-h3', '最近 7 天学习时间（分钟）'));
    sec.appendChild(chart);
    sec.appendChild(note('7 天共 ' + total + ' 分钟，学习了 ' + activeDays + ' 天。建议每天 10–15 分钟，少量多次。'));
    return sec;
  }

  function pinyinSection() {
    var sec = section('py', '🅰️', '拼音进度');
    var lessons = pyLessons();
    if (!lessons.length) sec.appendChild(note('拼音课程还没有加载。'));
    else {
      sec.appendChild(h('div.pc-list', lessons.map(function (l, i) {
        return h('div.pc-row',
          h('div.pc-row-n', '第' + (i + 1) + '课'),
          h('div.pc-row-main',
            h('div.pc-row-t', h('span.py', l.title || ''), l.name && l.name !== l.title ? h('span.pc-row-sub', l.name) : null),
            stepStarsView('py', l.id)),
          status('py', l.id));
      })));
    }
    sec.appendChild(h('h3.pc-h3', '需要加强（正确率低于 70%）'));
    sec.appendChild(weakChips(['py:', 'syl:'], 'py'));
    return sec;
  }

  function hanziSection() {
    var sec = section('hz', '✍️', '写字进度');
    var units = hzUnits();
    if (!units.length) sec.appendChild(note('写字课程还没有加载。'));
    else {
      sec.appendChild(h('div.pc-list', units.map(function (u, i) {
        var chars = (u.chars || []).map(function (c) { return c && c.c ? c.c : ''; }).join('');
        return h('div.pc-row',
          h('div.pc-row-n', '第' + (i + 1) + '组'),
          h('div.pc-row-main',
            h('div.pc-row-t', h('span', u.title || ''), chars ? h('span.pc-row-chars.kai', chars) : null),
            stepStarsView('hz', u.id)),
          status('hz', u.id));
      })));
    }
    sec.appendChild(h('h3.pc-h3', '需要加强的字（正确率低于 70%）'));
    sec.appendChild(weakChips(['hz:'], 'kai'));
    return sec;
  }

  function settingsSection() {
    var sec = section('set', '⚙️', '设置');
    function seg(label, key, options, hint) {
      var cur = App.store.settings()[key];
      var box = h('div.pc-seg', { role: 'group', 'aria-label': label });
      options.forEach(function (o) {
        var b = h('button.pc-seg-btn' + (o[0] === cur ? '.on' : ''), { type: 'button', 'aria-pressed': o[0] === cur ? 'true' : 'false' }, o[1]);
        b.addEventListener('click', function () {
          App.store.setSetting(key, o[0]);
          App.$$('.pc-seg-btn', box).forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
          b.classList.add('on');
          b.setAttribute('aria-pressed', 'true');
          App.audio.sfx('tap');
          App.ui.toast('已保存');
        });
        box.appendChild(b);
      });
      return h('div.pc-set', h('div.pc-set-l', label), box, hint ? h('div.pc-set-hint', hint) : null);
    }
    sec.appendChild(seg('休息提醒', 'restEvery',
      [[0, '关闭'], [10, '10 分钟'], [15, '15 分钟'], [20, '20 分钟'], [30, '30 分钟']],
      '连续学习这么久后，熊猫老师会让孩子休息眼睛。'));
    sec.appendChild(seg('休息时长', 'restFor', [[1, '1 分钟'], [3, '3 分钟'], [5, '5 分钟']]));
    sec.appendChild(seg('音效', 'sfx', [[true, '开'], [false, '关']]));
    sec.appendChild(seg('语音', 'voice', [[true, '开'], [false, '关']], '孩子还不识字，建议保持开启。'));
    sec.appendChild(seg('课程顺序', 'unlockAll', [[false, '按顺序解锁'], [true, '全部解锁']],
      '全部解锁后，孩子可以直接进入任意一课。'));
    return sec;
  }

  function dataSection(rebuild) {
    var sec = section('data', '💾', '数据与进度');
    sec.appendChild(note('学习进度只保存在这台设备的浏览器里。换设备时，先在旧设备上生成进度码，再到新设备的家长中心里导入。'));

    var outBox = h('div.pc-code.hidden');
    var outTa = h('textarea.pc-ta', { readonly: true, rows: 3, 'aria-label': '进度码' });
    var copyBtn = App.ui.btn('复制', { icon: '📋', cls: 'blue', onclick: function () { copyText(outTa.value, outTa); } });
    outBox.appendChild(outTa);
    outBox.appendChild(h('div.pc-btns', copyBtn));
    sec.appendChild(h('h3.pc-h3', '导出进度码'));
    sec.appendChild(h('div.pc-btns', App.ui.btn('生成进度码', {
      icon: '📤', cls: 'primary', onclick: function () {
        outTa.value = App.store.exportCode();
        outBox.classList.remove('hidden');
        outTa.focus();
        outTa.select();
      }
    })));
    sec.appendChild(outBox);

    var inTa = h('textarea.pc-ta', { rows: 3, placeholder: '把进度码粘贴到这里', 'aria-label': '粘贴进度码' });
    sec.appendChild(h('h3.pc-h3', '导入进度码'));
    sec.appendChild(inTa);
    sec.appendChild(h('div.pc-btns', App.ui.btn('导入', {
      icon: '📥', cls: 'green', onclick: function () {
        var code = inTa.value.replace(/\s+/g, '');
        if (!code) { App.ui.toast('请先粘贴进度码'); return; }
        App.ui.confirm('导入后，这台设备上现在的进度会被替换。确定导入吗？', '导入').then(function (ok) {
          if (!ok) return;
          if (App.store.importCode(code)) { App.ui.toast('导入成功！'); rebuild(); }
          else App.ui.toast('进度码不正确，请检查是否完整复制');
        });
      }
    })));

    sec.appendChild(h('h3.pc-h3', '清除进度'));
    sec.appendChild(h('div.pc-btns', App.ui.btn('清除全部学习记录', {
      icon: '🗑️', cls: 'ghost pc-danger', onclick: function () {
        App.ui.confirm('确定要清除全部学习记录吗？星星、贴纸和课程进度都会被删除。', '清除').then(function (ok) {
          if (!ok) return null;
          return App.ui.confirm('真的要清除吗？此操作无法撤销。建议先导出进度码备份。', '确认清除');
        }).then(function (ok2) {
          if (!ok2) return;
          App.store.reset();
          App.ui.toast('已清除');
          rebuild();
        });
      }
    })));
    return sec;
  }

  function devicesSection(alive) {
    var sec = section('dev', '📱', '在其他设备上使用');
    var host = location.hostname || '';
    var isHttp = /^https?:$/.test(location.protocol);
    var local = !host || host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1' || /\.localhost$/.test(host);
    if (isHttp && !local) {
      var url = location.protocol + '//' + location.host + location.pathname;
      var qrBox = h('div.pc-qr', note('正在生成二维码…'));
      sec.appendChild(h('div.pc-qr-wrap', qrBox,
        h('div.pc-qr-side',
          h('div.pc-url', url),
          steps([
            '手机或平板连接网络后，用相机或微信“扫一扫”扫描这个二维码。',
            '在浏览器里打开后，点“分享”或菜单，选择“添加到主屏幕”。以后像 App 一样点图标打开。',
            '微信里打开时，先点右上角“…”，选“在浏览器打开”。',
            '每台设备的进度是分开的，可以用“数据与进度”里的进度码同步。'
          ]))));
      App.loadScript('js/lib/qrcode.js').then(function () {
        if (!alive() || typeof window.qrcode !== 'function') return;
        qrBox.innerHTML = qrSvg(url);
      }).catch(function () {
        if (alive()) { qrBox.innerHTML = ''; qrBox.appendChild(note('二维码组件加载失败，请直接在设备上输入上面的网址。')); }
      });
    } else {
      sec.appendChild(h('h3.pc-h3', '方法一：同一个 Wi-Fi 下用手机、平板'));
      sec.appendChild(steps([
        '在电脑上，双击熊猫老师文件夹里的“手机平板一起用.bat”（和 web 文件夹放在一起）。',
        'Windows 防火墙弹窗时，勾选“专用网络”，点“允许访问”。',
        '浏览器会显示一个二维码，用手机或平板的相机/微信扫一扫打开。',
        '在手机浏览器里选择“添加到主屏幕”。用的时候电脑上的黑色窗口不要关。'
      ]));
      sec.appendChild(h('h3.pc-h3', '方法二：放到网上，随时随地用'));
      sec.appendChild(steps([
        '把 web 文件夹上传到免费的静态网站托管，例如 Netlify Drop（把文件夹拖进网页即可）或 GitHub Pages。',
        '在任何设备上打开得到的网址，再“添加到主屏幕”。',
        '第一次打开后会自动缓存，之后没有网络也能用。'
      ]));
      sec.appendChild(note('每台设备的进度是分开的，可以用“数据与进度”里的进度码同步。'));
    }
    return sec;
  }

  function offlineSection(alive, cleanups) {
    var sec = section('off', '📦', '离线使用');
    var swOk = 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
    if (!swOk) {
      var why = '这个浏览器不支持离线缓存。';
      if (location.protocol === 'file:') why = '现在是直接打开电脑上的文件，所有内容都在本机，不需要网络。';
      else if (window.isSecureContext === false) {
        why = '现在是通过局域网地址打开的：使用时电脑上的窗口要一直开着，这种方式不能离线缓存。' +
          '想离线使用，请把 web 文件夹放到 https 网址上（例如 GitHub Pages、Netlify）。';
      }
      sec.appendChild(note(why));
      return sec;
    }
    var statusEl = note('正在检查离线状态…');
    var bar = h('div.pc-prog.hidden', h('div.pc-prog-fill'), h('div.pc-prog-t', ''));
    var btnBox = h('div.pc-btns');
    sec.appendChild(statusEl);
    sec.appendChild(btnBox);
    sec.appendChild(bar);

    var worker = null, running = false;
    var dlBtn = App.ui.btn('下载全部语音（离线可用）', {
      icon: '⬇️', cls: 'primary', onclick: function () {
        if (!worker || running) return;
        running = true;
        dlBtn.disabled = true;
        statusEl.textContent = '正在下载语音，请保持本页打开…';
        setProgress(0, 0);
        worker.postMessage({ type: 'cache-all' });
      }
    });
    function setProgress(done, total) {
      bar.classList.remove('hidden');
      var pct = total ? Math.round(done / total * 100) : 0;
      bar.firstChild.style.width = pct + '%';
      bar.lastChild.textContent = done + ' / ' + total;
    }
    function onMsg(e) {
      var m = e.data || {};
      if (!alive()) return;
      if (m.type === 'cache-progress') {
        setProgress(m.done || 0, m.total || 0);
        if (m.finished) {
          running = false;
          dlBtn.disabled = false;
          if (!m.total) statusEl.textContent = '语音清单是空的，没有需要下载的文件。';
          else if (m.failed) statusEl.textContent = '下载完成，但有 ' + m.failed + ' 个文件失败。可以稍后再点一次补全。';
          else statusEl.textContent = '全部语音已下载 ✓ 现在没有网络也能正常发音。';
        }
      } else if (m.type === 'cache-status') {
        if (running) return;
        if (m.total) {
          setProgress(m.cached || 0, m.total);
          statusEl.textContent = m.cached >= m.total
            ? '全部语音已下载 ✓ 没有网络也能正常发音。'
            : '页面已可离线打开。已下载语音 ' + (m.cached || 0) + ' / ' + m.total + '，点下面的按钮下载其余语音。';
        } else {
          statusEl.textContent = '页面已可离线打开。学过的语音会自动保存；点下面的按钮可一次下载全部语音。';
        }
      } else if (m.type === 'cache-error') {
        running = false;
        dlBtn.disabled = false;
        statusEl.textContent = '下载失败：没有找到语音清单，或网络不通。请稍后再试。';
      }
    }
    navigator.serviceWorker.addEventListener('message', onMsg);
    cleanups.push(function () { navigator.serviceWorker.removeEventListener('message', onMsg); });

    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!alive()) return;
      worker = reg ? (reg.active || navigator.serviceWorker.controller) : navigator.serviceWorker.controller;
      if (!worker) {
        statusEl.textContent = '离线功能正在准备，请稍后刷新本页。';
        return;
      }
      statusEl.textContent = '页面已可离线打开。';
      btnBox.appendChild(dlBtn);
      worker.postMessage({ type: 'cache-status' });
    }).catch(function () {
      if (alive()) statusEl.textContent = '无法检查离线状态。';
    });
    return sec;
  }

  function aboutSection() {
    var sec = section('about', 'ℹ️', '关于与授权');
    function credit(what, name, license, who, url) {
      return h('li.pc-credit',
        h('div.pc-credit-w', what),
        h('div.pc-credit-n', name, license ? h('span.pc-lic', license) : null),
        who ? h('div.pc-credit-a', who) : null,
        url ? h('a.pc-link', { href: url, target: '_blank', rel: 'noopener noreferrer' }, url) : null);
    }
    sec.appendChild(h('ul.pc-credits',
      credit('真人拼音音节录音', 'Audio-CMN', 'CC BY-SA 4.0', 'Chen Wang, Hugo Lopez', 'https://github.com/hugolpz/audio-cmn'),
      credit('笔顺动画', 'Hanzi Writer', 'MIT', 'David Chanin', 'https://github.com/chanind/hanzi-writer'),
      credit('笔画数据', 'Make Me a Hanzi / hanzi-writer-data', 'Arphic Public License', null, 'https://github.com/skishore/makemeahanzi'),
      credit('笔画名称', 'cnchar', 'MIT', null, 'https://github.com/theajack/cnchar'),
      credit('拼音字体', 'Andika', 'SIL OFL 1.1', 'SIL International', 'https://software.sil.org/andika/'),
      credit('二维码', 'qrcode-generator', 'MIT', 'Kazuhiko Arase', 'https://github.com/kazuhikoarase/qrcode-generator'),
      credit('语音', 'Microsoft Edge 神经网络语音（晓晓）', null, null, null)));
    sec.appendChild(h('div.pc-privacy',
      h('b', '🔒 隐私'),
      h('span', '所有学习数据只保存在这台设备上，不上传、不联网统计，没有广告，也不需要注册账号。')));
    sec.appendChild(note('熊猫老师 版本 ' + (App.version || '')));
    return sec;
  }

  /* ======================= dashboard ======================= */
  function dashboard(body, ctx) {
    var nav = h('nav.pc-nav');
    var lockBtn = App.ui.btn('锁定', {
      icon: '🔒', cls: 'ghost pc-lock', onclick: function () { setUnlock(0); App.go('home'); }
    });
    body.appendChild(h('div.pc-top',
      h('div.pc-hello', h('b', '家长您好'), h('span', '这里可以查看孩子的学习情况、调整设置。答题验证后 10 分钟内不用再验证。')),
      lockBtn));
    body.appendChild(nav);

    var secs = [
      summarySection(),
      pinyinSection(),
      hanziSection(),
      settingsSection(),
      dataSection(ctx.rebuild),
      devicesSection(ctx.alive),
      offlineSection(ctx.alive, ctx.cleanups),
      aboutSection()
    ];
    var names = ['概览', '拼音', '写字', '设置', '数据', '其他设备', '离线', '关于'];
    secs.forEach(function (sec, i) {
      body.appendChild(sec);
      var b = h('button.pc-nav-btn', { type: 'button' }, names[i]);
      b.addEventListener('click', function () {
        var top = sec.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 86;
        try { window.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, top); }
      });
      nav.appendChild(b);
    });
  }

  App.route('parent', function (el) {
    var s = App.ui.screen(el, { title: '家长中心', back: 'home', cls: 'parent' });
    var body = s.body;
    var isAlive = true;
    var cleanups = [];
    var timers = [];
    function runCleanups() {
      cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }
    var ctx = {
      alive: function () { return isAlive; },
      cleanups: cleanups,
      rebuild: function () {
        runCleanups();
        body.innerHTML = '';
        dashboard(body, ctx);
      }
    };

    if (isUnlocked()) {
      dashboard(body, ctx);
    } else {
      var g = gateView({
        onPass: function () {
          timers.push(setTimeout(function () {
            if (!isAlive) return;
            g.destroy();
            App.audio.stop();
            body.innerHTML = '';
            dashboard(body, ctx);
            window.scrollTo(0, 0);
          }, 250));
        },
        onFail: function () {
          // leave after the sentence, but never keep the child waiting on a slow speech fallback
          Promise.race([App.audio.seq(SAY_GATE_FAIL), App.sleep(3000)]).then(function () {
            timers.push(setTimeout(function () { if (isAlive) App.go('home'); }, 400));
          });
        }
      });
      cleanups.push(g.destroy);
      body.appendChild(h('div.gate-page', g.el));
      timers.push(setTimeout(function () { if (isAlive) App.audio.seq(SAY_GATE); }, 300));
    }

    return function () {
      isAlive = false;
      timers.forEach(clearTimeout);
      runCleanups();
    };
  });
})();
