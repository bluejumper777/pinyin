/* 熊猫老师 · 音节表 (syllable chart): 声母 / 韵母 / 整体认读 tiles + initial × final syllable grid with a 4-tone panel.
   Also exposes App.chart (syllable/tone availability, letter sounds) used by games.js. */
(function () {
  'use strict';
  var App = window.App;
  var h = App.h;

  /* 412 Putonghua syllables (toneless, ü written v), generated from the file names in tools/_cache/syllabs
     (cmn-<id>.mp3; cmn-_* interjections and the non-standard fe / fiao / yai dropped). A bare base has
     recordings for tones 1-4; a base followed by digits has only those tones. */
  var SYL_DATA =
    'a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce ' +
    'cei cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun ' +
    'chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong ' +
    'dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen ' +
    'geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai ' +
    'huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke ' +
    'kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang ' +
    'liao lie lin ling liu lo long lou lu luan lun luo lv lve ma mai man mang mao me mei men meng mi mian miao ' +
    'mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou ' +
    'nu nuan nun nuo nv nve o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia ' +
    'qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui ' +
    'run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai ' +
    'shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te tei teng ti tian tiao tie ' +
    'ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing ' +
    'xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yong you yu yuan yue yun za zai zan zang zao ze zei ' +
    'zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun ' +
    'zhuo zi zong zou zu zuan zui zun zuo';
  // Recordings whose source file name differs from the regular id: jù was recorded as cmn-jv4.mp3.
  var FILE_ALIAS = { ju4: 'jv4' };

  var INITIALS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x',
    'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
  var FINALS = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er',
    'an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'];
  var WHOLE = ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'];
  // 呼读音 (DEV-CONTRACT audio table)
  var LETTER_SOUND = {
    'b': 'bo1', 'p': 'po1', 'm': 'mo1', 'f': 'fo2', 'd': 'de2', 't': 'te4', 'n': 'ne4', 'l': 'le4',
    'g': 'ge1', 'k': 'ke1', 'h': 'he1', 'j': 'ji1', 'q': 'qi1', 'x': 'xi1', 'zh': 'zhi1', 'ch': 'chi1',
    'sh': 'shi1', 'r': 'ri4', 'z': 'zi1', 'c': 'ci2', 's': 'si1', 'y': 'yi1', 'w': 'wu1',
    'a': 'a1', 'o': 'o1', 'e': 'e1', 'i': 'yi1', 'u': 'wu1', 'ü': 'yu1', 'ai': 'ai1', 'ei': 'ei1',
    'ui': 'wei1', 'ao': 'ao1', 'ou': 'ou1', 'iu': 'you1', 'ie': 'ye1', 'üe': 'yue1', 'er': 'er2',
    'an': 'an1', 'en': 'en1', 'in': 'yin1', 'un': 'wen1', 'ün': 'yun1', 'ang': 'ang1', 'eng': 'eng1',
    'ing': 'ying1', 'ong': 'ong1'
  };

  /* grid columns: finals grouped 开口 / 齐齿 / 合口 / 撮口 (g = group index, used for colour) */
  var COLS = [
    ['a', 0], ['o', 0], ['e', 0], ['er', 0], ['ai', 0], ['ei', 0], ['ao', 0], ['ou', 0], ['an', 0], ['en', 0],
    ['ang', 0], ['eng', 0], ['ong', 0],
    ['i', 1], ['ia', 1], ['ie', 1], ['iao', 1], ['iu', 1], ['ian', 1], ['in', 1], ['iang', 1], ['ing', 1], ['iong', 1],
    ['u', 2], ['ua', 2], ['uo', 2], ['uai', 2], ['ui', 2], ['uan', 2], ['un', 2], ['uang', 2], ['ueng', 2],
    ['ü', 3], ['üe', 3], ['üan', 3], ['ün', 3]
  ];
  var Y_COL = { i: 'i', a: 'ia', e: 'ie', ao: 'iao', ou: 'iu', an: 'ian', 'in': 'in', ang: 'iang', ing: 'ing',
    ong: 'iong', u: 'ü', ue: 'üe', uan: 'üan', un: 'ün', o: 'o' };
  var W_COL = { u: 'u', a: 'ua', o: 'uo', ai: 'uai', ei: 'ui', an: 'uan', en: 'un', ang: 'uang', eng: 'ueng' };
  var JQX_COL = { u: 'ü', ue: 'üe', uan: 'üan', un: 'ün' };

  var TONES = {};
  var BASES = [];
  SYL_DATA.split(' ').forEach(function (tok) {
    var m = /^([a-z]+)(\d*)$/.exec(tok);
    if (!m) return;
    TONES[m[1]] = m[2] ? m[2].split('').map(Number) : [1, 2, 3, 4];
    BASES.push(m[1]);
  });

  function normBase(b) { return String(b || '').toLowerCase().replace(/ü|u:/g, 'v'); }
  function display(base) { return String(base).replace(/v/g, 'ü'); }
  function tonesOf(base) { return (TONES[normBase(base)] || []).slice(); }

  /* ---------- file aliases (ju4 → jv4) ----------
     tools/build-syllables.py copies cmn-<id>.mp3 to audio/syl/<id>.mp3, so jù ships as jv4.mp3 while App.sylId('jù')
     gives 'ju4'. We play the alias; a one-time probe of the alias file switches back to ju4.mp3 only if jv4.mp3 is
     missing (e.g. if the build ever renames it). */
  var aliasState = {};
  function probeOne(id) {
    var alias = FILE_ALIAS[id];
    var url = App.audio && App.audio.urlFor ? App.audio.urlFor('@' + alias) : 'audio/syl/' + alias + '.mp3';
    var done = false, timer = null, a = null;
    function fin(state) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (state) aliasState[id] = state;
      if (a) { try { a.removeAttribute('src'); a.load(); } catch (e) { /* ignore */ } }
    }
    timer = setTimeout(function () { fin(null); }, 6000);
    try {
      if (/^https?:$/.test(location.protocol) && window.XMLHttpRequest) {
        var x = new XMLHttpRequest();
        x.open('GET', url, true);
        x.onload = function () { fin(x.status >= 200 && x.status < 300 ? 'alias' : 'own'); };
        x.onerror = function () { fin(null); };
        x.send();
      } else { // file:// — desktop browsers load media metadata without a user gesture
        a = new Audio();
        a.preload = 'metadata';
        a.addEventListener('loadedmetadata', function () { fin('alias'); });
        a.addEventListener('error', function () { fin('own'); });
        a.src = url;
        a.load();
      }
    } catch (e) { fin(null); }
  }
  var probed = false;
  function probeAliases() {
    if (probed) return;
    probed = true;
    Object.keys(FILE_ALIAS).forEach(probeOne);
  }
  /** Recording id to play for a syllable id, e.g. 'ba1' → 'ba1', 'ju4' → 'jv4' unless ju4.mp3 exists. */
  function fileId(id) {
    id = normBase(id);
    var al = FILE_ALIAS[id];
    return al && aliasState[id] !== 'own' ? al : id;
  }
  function sylSound(id) { return ['@' + fileId(id)]; }
  /** Same remapping for '@…' items of any seq (e.g. sounds coming from other modules). */
  function fixSound(seq) {
    return (Array.isArray(seq) ? seq : [seq]).map(function (it) {
      if (typeof it !== 'string' || it.charAt(0) !== '@') return it;
      var id = it.slice(1);
      return FILE_ALIAS[id] ? '@' + fileId(id) : it;
    });
  }

  /** 'zhuang' → ['zh', 'uang'] (column key of the grid), null if it doesn't fit the table. */
  function cellOf(base) {
    var ini = '';
    for (var i = 0; i < INITIALS.length; i++) {
      var x = INITIALS[i];
      if (base.indexOf(x) === 0 && x.length > ini.length) ini = x;
    }
    var fin = base.slice(ini.length);
    if (ini === 'y') fin = Y_COL[fin];
    else if (ini === 'w') fin = W_COL[fin];
    else if (ini === 'j' || ini === 'q' || ini === 'x') fin = JQX_COL[fin] || fin;
    else fin = fin.replace(/v/g, 'ü');
    return fin ? [ini, fin] : null;
  }

  App.chart = {
    INITIALS: INITIALS,
    FINALS: FINALS,
    WHOLE: WHOLE,
    bases: function () { return BASES.slice(); },
    tonesOf: tonesOf,
    /** true if a recording exists for a syllable id like 'ba1' / 'lv4' */
    has: function (id) {
      var m = /^([a-zü:]+)([1-4])$/.exec(String(id || '').toLowerCase());
      return !!m && tonesOf(m[1]).indexOf(Number(m[2])) >= 0;
    },
    fileId: fileId,
    sylSound: sylSound,
    fixSound: fixSound,
    letterSound: function (label) {
      var k = String(label || '').toLowerCase().replace(/v/g, 'ü');
      return LETTER_SOUND[k] ? ['@' + LETTER_SOUND[k]] : [];
    },
    display: display,
    prepare: probeAliases
  };

  /* ---------- screen ---------- */
  var TABS = [
    { id: 'sm', label: '声母', say: ['声母'] },
    { id: 'ym', label: '韵母', say: ['韵母'] },
    { id: 'zt', label: '整体认读', say: ['整体认读音节'] },
    { id: 'yj', label: '音节', say: ['音节', '点一点音节，听一听四个声调。'] }
  ];
  var lastTab = 'sm';

  function toneSvg(t) {
    if (App.games && App.games.toneSvg) return App.games.toneSvg(t);
    return null;
  }

  App.route('chart', function (el, params) {
    probeAliases();
    var s = App.ui.screen(el, { title: '音节表', back: 'home', cls: 'chart-screen', sayTitle: ['音节表'] });
    var tabBar = h('div.chart-tabs');
    var pane = h('div.chart-pane');
    s.body.appendChild(tabBar);
    s.body.appendChild(pane);

    var views = {};
    var tabBtns = {};
    var playToken = 0;
    var panel = null;
    var alive = true;
    var timers = [];

    TABS.forEach(function (tab) {
      var b = h('button.chart-tab', { type: 'button', 'data-tab': tab.id }, tab.label);
      b.addEventListener('click', function () {
        if (b.classList.contains('on')) { App.audio.seq(tab.say); return; }
        App.audio.sfx('tap');
        select(tab.id, true);
      });
      tabBtns[tab.id] = b;
      tabBar.appendChild(b);
    });

    function select(id, speak) {
      var tab = TABS.filter(function (t) { return t.id === id; })[0] || TABS[0];
      lastTab = tab.id;
      Object.keys(tabBtns).forEach(function (k) { tabBtns[k].classList.toggle('on', k === tab.id); });
      Object.keys(views).forEach(function (k) { views[k].style.display = k === tab.id ? '' : 'none'; });
      if (!views[tab.id]) {
        views[tab.id] = tab.id === 'yj' ? buildGrid() : buildTiles(tab.id);
        pane.appendChild(views[tab.id]);
      }
      pane.scrollTop = 0;
      pane.scrollLeft = 0;
      if (speak) App.audio.seq(tab.say);
    }

    /* ----- letter tiles ----- */
    function buildTiles(id) {
      var list = id === 'sm' ? INITIALS : id === 'ym' ? FINALS : WHOLE;
      var wrap = h('div.chart-tiles.chart-' + id);
      list.forEach(function (lbl) {
        var t = h('button.chart-tile', { type: 'button', 'data-l': lbl },
          h('span.chart-tile-lbl.py' + (lbl.length >= 3 && id !== 'zt' ? '.long' : ''), lbl));
        wrap.appendChild(t);
      });
      wrap.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.chart-tile') : null;
        if (!t) return;
        var lbl = t.getAttribute('data-l');
        hop(t);
        if (id === 'zt') { openPanel(lbl); return; }
        playToken += 1;
        App.audio.seq(App.chart.letterSound(lbl));
      });
      return wrap;
    }

    function hop(node) {
      node.classList.remove('hop');
      void node.offsetWidth;
      node.classList.add('hop');
    }

    /* ----- syllable grid ----- */
    function buildGrid() {
      var cells = {};
      var unmapped = [];
      BASES.forEach(function (b) {
        var c = cellOf(b);
        if (!c || COLS.every(function (col) { return col[0] !== c[1]; })) { unmapped.push(b); return; }
        cells[c[0] + '|' + c[1]] = b;
      });
      if (unmapped.length) console.warn('chart: syllables without a cell', unmapped.join(' '));

      var grid = h('div.chart-grid');
      grid.style.gridTemplateColumns = 'auto repeat(' + COLS.length + ', auto)';
      grid.appendChild(h('div.chart-corner'));
      COLS.forEach(function (col) {
        grid.appendChild(h('div.chart-colh.py.g' + col[1], col[0]));
      });
      [''].concat(INITIALS).forEach(function (ini) {
        grid.appendChild(h('div.chart-rowh.py' + (ini ? '' : '.zero'), ini || '·'));
        COLS.forEach(function (col) {
          var b = cells[ini + '|' + col[0]];
          grid.appendChild(b
            ? h('button.chart-cell.py.g' + col[1], { type: 'button', 'data-b': b }, display(b))
            : h('div.chart-empty'));
        });
      });
      grid.addEventListener('click', function (e) {
        var c = e.target && e.target.closest ? e.target.closest('.chart-cell') : null;
        if (!c) return;
        hop(c);
        openPanel(c.getAttribute('data-b'));
      });
      return h('div.chart-grid-wrap', grid);
    }

    /* ----- 4-tone panel ----- */
    function openPanel(base) {
      base = normBase(base);
      closePanel(true);
      var tones = tonesOf(base);
      if (!tones.length) return;
      App.audio.sfx('pop');
      var btns = {};
      var row = h('div.chart-tones.n' + tones.length);
      tones.forEach(function (t) {
        var b = h('button.chart-tone.t' + t, { type: 'button' },
          h('span.chart-tone-curve', toneSvg(t)),
          h('span.chart-tone-syl.py', App.toneMark(base + t)));
        b.addEventListener('click', function () { playTones(base, [t], btns); });
        btns[t] = b;
        row.appendChild(b);
      });
      var all = h('button.speaker-btn.chart-all', { type: 'button', 'aria-label': '再听一次' }, '🔊');
      all.addEventListener('click', function () { playTones(base, tones, btns); });
      var close = h('button.chart-close', { type: 'button', 'aria-label': '关闭' }, '✖');
      close.addEventListener('click', function () { App.audio.sfx('tap'); closePanel(); });
      var box = h('div.chart-panel.pop-in',
        h('div.chart-panel-head', all, h('div.chart-panel-title.py', display(base)), close),
        row);
      var ov = h('div.overlay.chart-overlay', box);
      ov.addEventListener('click', function (e) { if (e.target === ov) closePanel(); });
      document.body.appendChild(ov);
      panel = ov;
      timers.push(setTimeout(function () { if (panel === ov) playTones(base, tones, btns); }, 220));
    }

    function closePanel(silent) {
      if (!panel) return;
      var ov = panel;
      panel = null;
      playToken += 1;
      if (!silent) App.audio.stop();
      ov.classList.add('out');
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220);
    }

    function playTones(base, tones, btns) {
      var my = ++playToken;
      var i = 0;
      function mark(t) {
        Object.keys(btns).forEach(function (k) { btns[k].classList.toggle('on', Number(k) === t); });
      }
      function next() {
        if (!alive || my !== playToken) return;
        if (i >= tones.length) { mark(0); return; }
        var t = tones[i++];
        mark(t);
        App.audio.seq(sylSound(base + t)).then(function (ok) {
          if (!ok || my !== playToken) return;
          timers.push(setTimeout(next, 160));
        });
      }
      next();
    }

    var startTab = params && params.tab && TABS.some(function (t) { return t.id === params.tab; }) ? params.tab : lastTab;
    select(startTab, false);
    timers.push(setTimeout(function () {
      if (alive) App.audio.seq(['这是音节表。', '点一点，听一听。']);
    }, 350));

    return function () {
      alive = false;
      playToken += 1;
      timers.forEach(clearTimeout);
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      panel = null;
    };
  });
})();
