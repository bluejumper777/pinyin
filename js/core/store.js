/* 熊猫老师 · progress & settings storage (localStorage, per device). */
(function () {
  'use strict';
  var App = window.App;
  var KEY = 'xiongmao-laoshi.v1';

  // Sticker catalog: awarded in order of completion (one per finished lesson/unit).
  App.STICKERS = [
    '🐶', '🐱', '🐰', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵',
    '🐔', '🐧', '🐦', '🐤', '🦆', '🦉', '🐴', '🦄', '🐝', '🦋', '🐞', '🐢',
    '🐙', '🐠', '🐬', '🐳', '🦀', '🐘', '🦒', '🦓', '🦘', '🐿️', '🦔', '🐲',
    '🌈', '⭐', '🌻', '🍓', '🍉', '🍦', '🎈', '🚀', '🏆', '👑'
  ];

  var DEFAULT_SETTINGS = { restEvery: 20, restFor: 3, unlockAll: false, sfx: true, voice: true };

  function fresh() {
    return {
      v: 1, created: Date.now(), stars: 0, stickers: [], lessons: {}, items: {}, days: {},
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS))
    };
  }

  var state;
  try {
    state = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) { state = null; }
  if (!state || state.v !== 1) state = fresh();
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (state.settings[k] === undefined) state.settings[k] = DEFAULT_SETTINGS[k];
  });

  var saveTimer = null;
  function saveNow() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or disabled */ }
  }
  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = null; saveNow(); }, 300);
  }
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });

  function lessonKey(track, id) { return track + ':' + id; }
  function lessonRec(track, id) {
    var k = lessonKey(track, id);
    if (!state.lessons[k]) state.lessons[k] = { steps: {}, done: false };
    return state.lessons[k];
  }
  function day() {
    var k = App.todayKey();
    if (!state.days[k]) state.days[k] = { sec: 0, stars: 0, steps: 0 };
    return state.days[k];
  }

  var store = App.store = {
    get state() { return state; },
    save: save,
    saveNow: saveNow,

    stars: function () { return state.stars; },
    addStars: function (n) {
      if (!n) return state.stars;
      state.stars += n;
      day().stars += n;
      save();
      App.emit('stars', state.stars);
      return state.stars;
    },

    stepStars: function (track, id, step) {
      var rec = state.lessons[lessonKey(track, id)];
      return rec && rec.steps[step] ? rec.steps[step] : 0;
    },
    completeStep: function (track, id, step, stars) {
      stars = Math.max(1, Math.min(3, stars || 1));
      var rec = lessonRec(track, id);
      var prev = rec.steps[step] || 0;
      var gained = Math.max(0, stars - prev);
      rec.steps[step] = Math.max(prev, stars);
      rec.last = Date.now();
      day().steps += 1;
      save();
      if (gained) store.addStars(gained);
      return { gained: gained, total: state.stars };
    },
    lessonSteps: function (track, id) {
      var rec = state.lessons[lessonKey(track, id)];
      return rec ? rec.steps : {};
    },
    isLessonStarted: function (track, id) {
      var rec = state.lessons[lessonKey(track, id)];
      return !!(rec && (rec.done || Object.keys(rec.steps).length));
    },
    isLessonDone: function (track, id) {
      var rec = state.lessons[lessonKey(track, id)];
      return !!(rec && rec.done);
    },
    completeLesson: function (track, id) {
      var rec = lessonRec(track, id);
      var first = !rec.done;
      rec.done = true;
      rec.doneAt = rec.doneAt || Date.now();
      var sticker = null;
      if (first) {
        var next = App.STICKERS.filter(function (s) { return state.stickers.indexOf(s) < 0; })[0];
        if (next) { state.stickers.push(next); sticker = next; }
      }
      save();
      return sticker;
    },
    isUnlocked: function (track, index, prevLessonId) {
      if (index <= 0 || state.settings.unlockAll) return true;
      return store.isLessonDone(track, prevLessonId);
    },

    answer: function (itemId, correct) {
      if (!itemId) return;
      var it = state.items[itemId] || (state.items[itemId] = { n: 0, ok: 0, last: 0, streak: 0 });
      it.n += 1;
      if (correct) { it.ok += 1; it.streak = (it.streak || 0) + 1; } else { it.streak = 0; }
      it.last = Date.now();
      save();
    },
    itemStats: function (itemId) { return state.items[itemId] || null; },
    /** Items (with given id prefix, e.g. 'py:' or 'hz:') that most need review. */
    weakItems: function (prefix, n) {
      var now = Date.now();
      var list = Object.keys(state.items).filter(function (k) { return k.indexOf(prefix) === 0; }).map(function (k) {
        var it = state.items[k];
        var acc = it.n ? it.ok / it.n : 0;
        var ageDays = (now - (it.last || 0)) / 86400000;
        var need = (1 - acc) * 3 + Math.min(ageDays, 7) * 0.3 - Math.min(it.streak || 0, 5) * 0.4;
        return { id: k, need: need };
      });
      list.sort(function (a, b) { return b.need - a.need; });
      return list.slice(0, n || list.length).map(function (x) { return x.id; });
    },

    stickers: function () { return state.stickers.slice(); },

    settings: function () { return state.settings; },
    setSetting: function (k, v) { state.settings[k] = v; save(); App.emit('settings', state.settings); },

    addTime: function (sec) { day().sec += sec; save(); },
    days: function () { return state.days; },
    today: function () { return day(); },

    exportCode: function () {
      try { return btoa(unescape(encodeURIComponent(JSON.stringify(state)))); } catch (e) { return ''; }
    },
    importCode: function (code) {
      try {
        var s = JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))));
        if (!s || s.v !== 1 || !s.lessons) return false;
        state = s;
        Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
          if (state.settings[k] === undefined) state.settings[k] = DEFAULT_SETTINGS[k];
        });
        saveNow();
        App.emit('stars', state.stars);
        return true;
      } catch (e) { return false; }
    },
    reset: function () {
      state = fresh();
      saveNow();
      App.emit('stars', state.stars);
    }
  };
})();
