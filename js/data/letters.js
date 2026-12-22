/* 熊猫老师 · 四线三格 stroke paths for the pinyin letters (LETTERS agent).
 *
 * App.data.letters = { a: { w: 0.92, strokes: [ [[x,y], ...], ... ] }, ... }
 *   Units: one space of the four-line grid = 1.  y = 0 top line, 1 second line, 2 baseline (third line),
 *   3 bottom line.  x runs 0..w (w = advance width incl. a small side bearing).
 *   Every stroke is a dense polyline in writing direction, strokes are listed in standard 笔顺 order.
 *   Shapes follow the primary-school pinyin handwriting standard (single-storey ɑ / ɡ, round o ...).
 */
(function () {
  'use strict';
  var App = window.App;
  App.data = App.data || {};

  var D2R = Math.PI / 180;
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function P(x, y) { return [r3(x), r3(y)]; }

  /** Ellipse arc, screen coordinates (y down). Angles in degrees from a0 to a1.
   *  Increasing angle = clockwise on screen, decreasing = counter-clockwise. */
  function arc(cx, cy, rx, ry, a0, a1) {
    var n = Math.max(12, Math.ceil(Math.abs(a1 - a0) / 7.5));
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var t = (a0 + (a1 - a0) * i / n) * D2R;
      pts.push(P(cx + rx * Math.cos(t), cy + ry * Math.sin(t)));
    }
    return pts;
  }
  /** Straight segment, densified (~0.1 units per point). */
  function line(x0, y0, x1, y1) {
    var len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    var n = Math.max(2, Math.ceil(len / 0.1));
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push(P(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n));
    return pts;
  }
  /** Concatenate polylines into one stroke (drops duplicated joints). */
  function join() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var part = arguments[i];
      for (var j = 0; j < part.length; j++) {
        var p = part[j], q = out[out.length - 1];
        if (q && Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6) continue;
        out.push(p);
      }
    }
    return out;
  }
  /** Polyline through corner points (one stroke with sharp turns, e.g. z, w). */
  function poly(corners) {
    var parts = [];
    for (var i = 1; i < corners.length; i++) {
      parts.push(line(corners[i - 1][0], corners[i - 1][1], corners[i][0], corners[i][1]));
    }
    return join.apply(null, parts);
  }
  /** A dot (点): a very short stroke written top-left to bottom-right. */
  function dot(x, y) { return [P(x - 0.025, y - 0.035), P(x, y), P(x + 0.025, y + 0.035)]; }
  function shiftX(strokes, dx) {
    return strokes.map(function (s) { return s.map(function (p) { return P(p[0] + dx, p[1]); }); });
  }

  /* ---------- shared shapes ---------- */
  var BR = 0.05;                 // side bearing
  var RX = 0.45, RY = 0.5, CY = 1.5; // round bowl filling the middle space
  var OPEN = 35;                 // where a bowl meets its stem (degrees from the horizontal)
  var COS_O = Math.cos(OPEN * D2R);

  // 左半圆 bowl (ɑ d q ɡ): starts at the stem top-right, counter-clockwise, ends at the stem bottom-right.
  var LCX = BR + RX;                       // bowl centre x
  var LSX = LCX + RX * COS_O;              // stem x on the right
  function bowlLeft() { return arc(LCX, CY, RX, RY, -OPEN, -360 + OPEN); }

  // 右半圆 bowl (b p): starts at the stem top-left, clockwise, ends at the stem bottom-left.
  var RSX = BR;                            // stem x on the left
  var RCX = RSX + RX * COS_O;              // bowl centre x
  function bowlRight() { return arc(RCX, CY, RX, RY, -180 + OPEN, 180 - OPEN); }
  var RW = RCX + RX + BR;                  // advance width of b / p

  // 左弯竖 arch (n h m): leaves the stem a little below the second line, arches over, straight down.
  function arch(x0, r) {
    var cx = x0 + r, cy = 1.34, ry = 0.34;
    return join(arc(cx, cy, r, ry, -175, 0), line(cx + r, cy, cx + r, 2));
  }

  // 竖右弯 of u: down the left side, round the bottom, up the right side to the second line.
  var UR = 0.36, UX = BR, UW = BR + 2 * UR + BR;
  function uBowl() {
    var cy = 1.62;
    return join(line(UX, 1, UX, cy), arc(UX + UR, cy, UR, 2 - cy, 180, 0), line(UX + 2 * UR, cy, UX + 2 * UR, 1));
  }

  // 竖左弯 of ɡ / j: down past the baseline, hook to the left in the lower space.
  function hookStem(x, r, ry, cy) {
    return join(line(x, 1, x, cy), arc(x - r, cy, r, ry, 0, 162));
  }

  var L = {};

  /* ---------- 单韵母 ---------- */
  L.a = { w: r3(LSX + BR), strokes: [bowlLeft(), line(LSX, 1, LSX, 2)] };
  L.o = { w: r3(2 * RX + 2 * BR), strokes: [arc(BR + RX, CY, RX, RY, -90, -450)] };
  L.e = {
    w: r3(2 * RX + 2 * BR),
    strokes: [join(line(BR, CY, BR + 2 * RX, CY), arc(BR + RX, CY, RX, RY, 0, -318))]
  };
  L.i = { w: 0.2, strokes: [line(0.1, 1, 0.1, 2), dot(0.1, 0.55)] };
  L.u = { w: r3(UW), strokes: [uBowl(), line(UX + 2 * UR, 1, UX + 2 * UR, 2)] };
  L['ü'] = {
    w: r3(UW),
    strokes: [uBowl(), line(UX + 2 * UR, 1, UX + 2 * UR, 2), dot(UX + 0.17, 0.55), dot(UX + 2 * UR - 0.17, 0.55)]
  };

  /* ---------- 声母 ---------- */
  L.b = { w: r3(RW), strokes: [line(RSX, 0, RSX, 2), bowlRight()] };
  L.p = { w: r3(RW), strokes: [line(RSX, 1, RSX, 2.9), bowlRight()] };
  L.m = { w: 1.3, strokes: [line(BR, 1, BR, 2), arch(BR, 0.3), arch(BR + 0.6, 0.3)] };
  L.f = (function () {
    var sx = 0.27;
    return {
      w: 0.81,
      strokes: [join(arc(sx + 0.25, 0.3, 0.25, 0.3, -20, -180), line(sx, 0.3, sx, 2)), line(0.05, 1, 0.6, 1)]
    };
  })();
  L.d = { w: r3(LSX + BR), strokes: [bowlLeft(), line(LSX, 0, LSX, 2)] };
  L.t = (function () {
    var sx = 0.27, cy = 1.72;
    return {
      w: 0.79,
      strokes: [join(line(sx, 0.35, sx, cy), arc(sx + 0.25, cy, 0.25, 2 - cy, 180, 30)), line(0.05, 1, 0.6, 1)]
    };
  })();
  L.n = { w: 0.82, strokes: [line(BR, 1, BR, 2), arch(BR, 0.36)] };
  L.l = { w: 0.2, strokes: [line(0.1, 0, 0.1, 2)] };
  L.g = { w: r3(LSX + BR), strokes: [bowlLeft(), hookStem(LSX, 0.3, 0.33, 2.55)] };
  L.k = {
    w: 0.73,
    strokes: [line(BR, 0, BR, 2), line(0.62, 1, 0.06, 1.6), line(0.26, 1.386, 0.68, 2)]
  };
  L.h = { w: 0.82, strokes: [line(BR, 0, BR, 2), arch(BR, 0.36)] };
  L.j = (function () {
    var r = 0.27, sx = BR + r - r * Math.cos(162 * D2R); // leftmost point of the hook sits on the bearing
    return { w: r3(sx + 0.1), strokes: [hookStem(sx, r, 0.3, 2.58), dot(sx, 0.55)] };
  })();
  L.q = { w: r3(LSX + BR), strokes: [bowlLeft(), line(LSX, 1, LSX, 2.9)] };
  L.x = { w: 0.8, strokes: [line(0.05, 1, 0.75, 2), line(0.75, 1, 0.05, 2)] };
  L.z = { w: 0.81, strokes: [poly([[0.08, 1], [0.72, 1], [0.06, 2], [0.76, 2]])] };
  L.c = { w: r3(BR + RX + RX * Math.cos(40 * D2R) + BR), strokes: [arc(BR + RX, CY, RX, RY, -40, -320)] };
  L.s = (function () {
    // upper lobe counter-clockwise, lower lobe clockwise; one stroke
    var top = arc(0.4, 1.245, 0.29, 0.245, -28, -270);
    var bot = arc(0.4, 1.745, 0.31, 0.255, -90, 150);
    return { w: 0.7, strokes: shiftX([join(top, bot)], -0.06) };
  })();
  L.r = {
    w: 0.62,
    strokes: [line(BR, 1, BR, 2), arc(BR + 0.33, 1.36, 0.33, 0.36, -175, -55)]
  };
  L.y = { w: 0.9, strokes: [line(0.05, 1, 0.482, 2), line(0.85, 1, 0.15, 2.9)] };
  L.w = { w: 1.1, strokes: [poly([[0.05, 1], [0.3, 2], [0.55, 1], [0.8, 2], [1.05, 1]])] };

  App.data.letters = L;
})();
