/* 熊猫老师 · audio engine: human syllables, pre-generated TTS, speechSynthesis fallback, synthesized SFX. */
(function () {
  'use strict';
  var App = window.App;
  var SYL_BASE = 'audio/syl/';
  var TTS_BASE = 'audio/tts/';
  var GAP = 110; // ms between items of a sequence

  var voice = new Audio();
  voice.preload = 'auto';
  var token = 0;          // increments on every new utterance; stale sequences stop themselves
  var pending = null;     // { cancel() } of the clip currently playing
  var busy = false;

  function manifest() { return App.data.audioManifest || {}; }
  function gain(kind) {
    var g = App.data.audioGain || {};
    return typeof g[kind] === 'number' ? Math.max(0, Math.min(1, g[kind])) : 1;
  }

  /* ---------- prefetch (warms HTTP cache so the next clip starts instantly) ---------- */
  var prefetchPool = [];
  function prefetch(url) {
    if (!url) return;
    for (var i = 0; i < prefetchPool.length; i++) if (prefetchPool[i].dataset.u === url) return;
    var a = new Audio();
    a.preload = 'auto';
    a.dataset.u = url;
    a.src = url;
    prefetchPool.push(a);
    if (prefetchPool.length > 6) prefetchPool.shift();
  }

  function urlFor(item) {
    if (typeof item !== 'string' || !item) return null;
    if (item.charAt(0) === '@') {
      var id = item.slice(1);
      if (!/[1-4]$/.test(id)) return null; // neutral tone: no recording
      return SYL_BASE + id + '.mp3';
    }
    var h = manifest()[item];
    return h ? TTS_BASE + h + '.mp3' : null;
  }

  /* ---------- low level playback ---------- */
  function playUrl(url, kind, myToken) {
    return new Promise(function (resolve) {
      if (myToken !== token) { resolve(false); return; }
      var done = false, guard = null;
      function finish(result) {
        if (done) return;
        done = true;
        voice.removeEventListener('ended', onEnd);
        voice.removeEventListener('error', onErr);
        voice.removeEventListener('loadedmetadata', onMeta);
        clearTimeout(guard);
        if (pending === entry) pending = null;
        resolve(result);
      }
      function onEnd() { finish(true); }
      function onErr() { finish('error'); }
      function onMeta() {
        if (isFinite(voice.duration) && voice.duration > 0) {
          clearTimeout(guard);
          guard = setTimeout(function () { finish(true); }, voice.duration * 1000 + 1500);
        }
      }
      var entry = { cancel: function () { try { voice.pause(); } catch (e) { /* ignore */ } finish(false); } };
      pending = entry;
      voice.addEventListener('ended', onEnd);
      voice.addEventListener('error', onErr);
      voice.addEventListener('loadedmetadata', onMeta);
      guard = setTimeout(function () { finish('timeout'); }, 12000);
      try {
        voice.volume = gain(kind);
        voice.src = url;
        var p = voice.play();
        if (p && typeof p.catch === 'function') p.catch(function (err) {
          if (!done && err && err.name !== 'AbortError') finish('error');
        });
      } catch (e) { finish('error'); }
    });
  }

  /* ---------- speechSynthesis fallback ---------- */
  var zhVoice = null;
  function findZhVoice() {
    if (!window.speechSynthesis) return null;
    var vs = window.speechSynthesis.getVoices() || [];
    var best = null;
    for (var i = 0; i < vs.length; i++) {
      var l = (vs[i].lang || '').toLowerCase().replace('_', '-');
      if (l === 'zh-cn' || l === 'cmn-hans-cn' || l.indexOf('zh-hans') === 0) {
        if (!best || /xiaoxiao|natural|online|tingting|huihui/i.test(vs[i].name)) best = vs[i];
      }
    }
    if (!best) {
      for (var j = 0; j < vs.length; j++) {
        if ((vs[j].lang || '').toLowerCase().indexOf('zh') === 0 && !/hk|tw/i.test(vs[j].lang)) { best = vs[j]; break; }
      }
    }
    return best;
  }
  if (window.speechSynthesis) {
    zhVoice = findZhVoice();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', function () { zhVoice = findZhVoice(); });
    } catch (e) { /* old browsers */ }
  }

  function estimate(text) { return 400 + String(text).length * 230; }

  function speakFallback(text, myToken) {
    return new Promise(function (resolve) {
      if (myToken !== token) { resolve(false); return; }
      var synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance || !zhVoice) {
        // No Chinese voice on this device: keep the rhythm so the text bubble can be read.
        var t = setTimeout(function () { finish(true); }, Math.min(estimate(text), 2500));
        var done0 = false;
        var finish = function (r) { if (done0) return; done0 = true; clearTimeout(t); if (pending === e0) pending = null; resolve(r); };
        var e0 = { cancel: function () { finish(false); } };
        pending = e0;
        return;
      }
      var done = false;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.voice = zhVoice;
      u.rate = 0.9;
      function fin(r) { if (done) return; done = true; clearTimeout(g); if (pending === e1) pending = null; resolve(r); }
      var e1 = { cancel: function () { try { synth.cancel(); } catch (e) { /* ignore */ } fin(false); } };
      pending = e1;
      u.onend = function () { fin(true); };
      u.onerror = function () { fin('error'); };
      var g = setTimeout(function () { fin('timeout'); }, estimate(text) * 2 + 2000);
      try { synth.cancel(); synth.speak(u); } catch (e) { fin('error'); }
    });
  }

  function playItem(item, myToken) {
    if (typeof item === 'number') return App.sleep(item).then(function () { return myToken === token; });
    if (item && typeof item === 'object') {
      if (item.sfx) { sfx(item.sfx); return App.sleep(item.wait || 180).then(function () { return myToken === token; }); }
      return Promise.resolve(true);
    }
    if (typeof item !== 'string' || !item.trim()) return Promise.resolve(true);
    var isSyl = item.charAt(0) === '@';
    var url = urlFor(item);
    if (isSyl) {
      if (!url) return Promise.resolve(true);
      return playUrl(url, 'syl', myToken);
    }
    if (!url) return speakFallback(item, myToken);
    return playUrl(url, 'tts', myToken).then(function (r) {
      if (r === 'error' && myToken === token) return speakFallback(item, myToken);
      return r;
    });
  }

  function cancelCurrent() {
    token += 1;
    if (pending) pending.cancel();
    pending = null;
    try { voice.pause(); } catch (e) { /* ignore */ }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  }

  function seq(items) {
    if (!Array.isArray(items)) items = [items];
    cancelCurrent();
    var my = token;
    var s = App.store && App.store.settings ? App.store.settings() : null;
    if (s && s.voice === false) {
      // voice off: only keep sfx
      items.forEach(function (it) { if (it && it.sfx) sfx(it.sfx); });
      return Promise.resolve(true);
    }
    busy = true;
    return (async function () {
      for (var i = 0; i < items.length; i++) {
        if (my !== token) return false;
        prefetch(urlFor(items[i + 1]));
        var r = await playItem(items[i], my);
        if (r === false || my !== token) return false;
        if (typeof items[i] === 'string' && i < items.length - 1 && typeof items[i + 1] !== 'number') {
          await App.sleep(GAP);
        }
      }
      return my === token;
    })().then(function (ok) {
      if (my === token) busy = false;
      return ok;
    });
  }

  /* ---------- sound effects (Web Audio, no files) ---------- */
  var ctx = null, master = null;
  function ensureCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function tone(freq, start, dur, type, vol, freqEnd) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(master);
    o.start(start);
    o.stop(start + dur + 0.05);
  }
  function sfx(name) {
    var s = App.store && App.store.settings ? App.store.settings() : null;
    if (s && s.sfx === false) return;
    if (!ensureCtx()) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* ignore */ } }
    var t = ctx.currentTime + 0.01;
    switch (name) {
      case 'correct':
        tone(880, t, 0.16, 'triangle', 0.35); tone(1318.5, t + 0.11, 0.3, 'triangle', 0.35); break;
      case 'wrong':
        tone(311, t, 0.22, 'sine', 0.3, 233); tone(233, t + 0.18, 0.3, 'sine', 0.25, 185); break;
      case 'pop':
        tone(420, t, 0.09, 'sine', 0.4, 1200); break;
      case 'star':
        [1046.5, 1318.5, 1568, 2093].forEach(function (f, i) { tone(f, t + i * 0.07, 0.18, 'triangle', 0.22); }); break;
      case 'win':
        [523.25, 659.25, 783.99].forEach(function (f, i) { tone(f, t + i * 0.13, 0.2, 'triangle', 0.3); });
        tone(1046.5, t + 0.39, 0.6, 'triangle', 0.32); tone(1318.5, t + 0.39, 0.6, 'sine', 0.15); break;
      case 'whoosh':
        tone(300, t, 0.28, 'sine', 0.12, 900); break;
      case 'flip':
        tone(520, t, 0.06, 'square', 0.06); tone(780, t + 0.05, 0.07, 'square', 0.06); break;
      default: // tap
        tone(660, t, 0.05, 'sine', 0.15);
    }
  }

  /* ---------- unlock (must run inside a user gesture) ---------- */
  var unlocked = false;
  function silentWavUri() {
    var n = 400, sr = 8000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function w(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    var bytes = new Uint8Array(buf), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'data:audio/wav;base64,' + btoa(bin);
  }
  function unlock() {
    if (ensureCtx()) {
      try {
        if (ctx.state === 'suspended') ctx.resume();
        var b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource();
        src.buffer = b; src.connect(ctx.destination); src.start(0);
      } catch (e) { /* ignore */ }
    }
    if (!unlocked) {
      unlocked = true;
      try {
        voice.src = silentWavUri();
        var p = voice.play();
        if (p && p.catch) p.catch(function () { /* ignore */ });
      } catch (e) { /* ignore */ }
    }
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) cancelCurrent(); });

  App.audio = {
    seq: seq,
    say: function (text) { return seq([text]); },
    syl: function (id) { return seq(['@' + String(id).replace(/^@/, '')]); },
    stop: function () { cancelCurrent(); busy = false; },
    sfx: sfx,
    unlock: unlock,
    speaking: function () { return busy; },
    has: function (text) { return !!manifest()[text]; },
    urlFor: urlFor,
    preload: function (items) { (items || []).slice(0, 6).forEach(function (it) { prefetch(urlFor(it)); }); }
  };
})();
