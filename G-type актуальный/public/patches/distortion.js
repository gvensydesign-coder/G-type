/* «Искажение» в ящике настроек. Математика знака из proto/iskazhenie.html. */
(function () {
  "use strict";
  if (window.__GT_DISTORT_PATCH__) return;
  window.__GT_DISTORT_PATCH__ = true;

  var OUT = null;
  var FONT = "volt";

  var POS = [
    { id: "slant", name: "Наклон", min: -25, max: 25, def: 0, fmt: function (v) { return v + "°"; } },
    { id: "sx", name: "Ширина знаков", min: 60, max: 150, def: 100, fmt: function (v) { return v + "%"; } },
    { id: "sy", name: "Высота знаков", min: 60, max: 150, def: 100, fmt: function (v) { return v + "%"; } },
    { id: "jit", name: "Разброс поворота", min: 0, max: 20, def: 0, fmt: function (v) { return v + "°"; }, letter: true },
  ];
  var FX_ON = { twist: 55, lens: 46, wave: 48, noise: 26, spikes: 58, slice: 46, pix: 42 };
  var JIT_HINT = "Включите «Свои на букву»: разброс поворота действует на каждую букву отдельно.";
  var FX = [
    { id: "twist", name: "Вихрь", min: -100, max: 100, def: 0, fmt: function (v) { return (v > 0 ? "+" : "") + v; }, sub: [{ id: "twistR", name: "Радиус", min: 30, max: 150, def: 90, fmt: function (v) { return v + "%"; } }] },
    { id: "lens", name: "Линза", min: -100, max: 100, def: 0, fmt: function (v) { return (v > 0 ? "+" : "") + v; }, sub: [{ id: "lensR", name: "Радиус", min: 30, max: 150, def: 90, fmt: function (v) { return v + "%"; } }] },
    { id: "wave", name: "Волна", min: 0, max: 100, def: 0, fmt: function (v) { return String(v); }, sub: [{ id: "waveL", name: "Длина волны", min: 150, max: 1400, def: 600, fmt: function (v) { return v + " ед."; } }, { id: "waveD", name: "Направление", min: 0, max: 90, def: 0, fmt: function (v) { return v + "°"; } }] },
    { id: "noise", name: "Дрожь", min: 0, max: 100, def: 0, fmt: function (v) { return String(v); }, sub: [{ id: "noiseS", name: "Крупность", min: 20, max: 220, def: 90, fmt: function (v) { return v + " ед."; } }] },
    { id: "spikes", name: "Шипы", min: 0, max: 100, def: 0, fmt: function (v) { return String(v); }, sub: [{ id: "spikeP", name: "Шаг шипов", min: 16, max: 80, def: 34, fmt: function (v) { return v + " ед."; } }] },
    { id: "slice", name: "Срез", min: 0, max: 100, def: 0, fmt: function (v) { return String(v); }, sub: [{ id: "sliceN", name: "Число полос", min: 2, max: 14, def: 6, fmt: function (v) { return String(v); } }] },
    { id: "pix", name: "Пиксели", min: 0, max: 100, def: 0, fmt: function (v) { return v === 0 ? "0" : cellOf(v) + " ед."; }, sub: [] },
  ];
  function cellOf(a) { return Math.round(90 - ((90 - 16) * a) / 100); }
  var ALLP = POS.concat(FX.reduce(function (a, f) { return a.concat([f], f.sub); }, []));
  var DEF = {};
  ALLP.forEach(function (p) { DEF[p.id] = p.def; });

  var S = {
    text: "ЖЕЛЕЗО",
    seed: 17,
    p: Object.assign({}, DEF),
    perLetter: false,
    selCh: "",
    letterP: {},
    variants: false,
    variantSeed: 17,
    mode: "whole",
    same: 0,
  };

  var ui = {};
  var hiddenViews = [];
  var open = false;
  var cv, ctx, cvw, dpr = 1, cw = 480, ch = 280;
  var flatCache = {};
  var drawTmr = 0;

  function hash(a, b) {
    var h = (a ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ (b + 0x7f4a7c15 | 0), 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }
  var rnd = function (a, b) { return hash(a | 0, b | 0) / 4294967296; };
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    function g(i, j) { return rnd(s + i * 374761393, j * 668265263) * 2 - 1; }
    var a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return a + (b - a) * u + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  var area = function (P) {
    var s = 0;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  function flatGlyph(fid, ch) {
    var k = fid + ch;
    if (flatCache[k]) return flatCache[k];
    if (!OUT || !OUT[fid] || !OUT[fid].gl[ch]) return null;
    var g = OUT[fid].gl[ch];
    var polys = [];
    for (var ci = 0; ci < g.cs.length; ci++) {
      var c = g.cs[ci], n = c.n, L = n.length, pts = [];
      for (var i = 0; i < L; i++) {
        var a = n[i], b = n[(i + 1) % L];
        var p0 = [a[0], a[1]], p1 = a[4] != null ? [a[4], a[5]] : p0,
          p2 = b[2] != null ? [b[2], b[3]] : [b[0], b[1]], p3 = [b[0], b[1]];
        pts.push(p0);
        if (p1 === p0 && p2[0] === p3[0] && p2[1] === p3[1]) continue;
        var len = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
        var m = Math.max(2, Math.min(28, Math.ceil(len / 16)));
        for (var j = 1; j < m; j++) {
          var t = j / m, u = 1 - t;
          pts.push([
            u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
          ]);
        }
      }
      var ar = area(pts);
      if (c.h ? ar > 0 : ar < 0) pts.reverse();
      polys.push(pts);
    }
    return (flatCache[k] = { adv: g.adv, polys: polys });
  }
  function clone(P) { return P.map(function (q) { return q.map(function (p) { return [p[0], p[1]]; }); }); }
  function bbox(polys) {
    var a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (var pi = 0; pi < polys.length; pi++)
      for (var qi = 0; qi < polys[pi].length; qi++) {
        var p = polys[pi][qi];
        if (p[0] < a) a = p[0];
        if (p[0] > c) c = p[0];
        if (p[1] < b) b = p[1];
        if (p[1] > d) d = p[1];
      }
    return a > c ? null : [a, b, c, d];
  }
  function densify(P, step) {
    var o = [];
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length];
      o.push(a);
      var d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(d / step);
      for (var j = 1; j < m; j++) {
        var t = j / m;
        o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return o;
  }
  function uniform(P, step) {
    var L = 0, seg = [];
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length];
      var d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      seg.push(d);
      L += d;
    }
    var n = Math.max(4, Math.round(L / step));
    if (n % 2) n++;
    var o = [], si = 0, acc = 0;
    for (var k = 0; k < n; k++) {
      var t = (k * L) / n;
      while (si < P.length - 1 && acc + seg[si] < t) { acc += seg[si]; si++; }
      var a = P[si], b = P[(si + 1) % P.length], f = seg[si] ? (t - acc) / seg[si] : 0;
      o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return o;
  }
  function layout(text, fid) {
    var words = text.split(" ").filter(Boolean), lines = [], cur = [], w = 0, MAXW = 7200;
    function adv(ch) { var g = OUT[fid].gl[ch]; return g ? g.adv : 0; }
    for (var wi = 0; wi < words.length; wi++) {
      var word = words[wi], ww = 0;
      for (var ci = 0; ci < word.length; ci++) ww += adv(word[ci]);
      if (cur.length && w + ww > MAXW) { lines.push(cur); cur = []; w = 0; }
      cur.push(word);
      w += ww + 300;
    }
    if (cur.length) lines.push(cur);
    return lines.slice(0, 4);
  }
  function glyphList(text, fid) {
    var lines = layout(text, fid), res = [], idx = 0, maxW = 0, lineH = 1080;
    lines.forEach(function (ws, li) {
      var x = 0;
      ws.forEach(function (word) {
        for (var ci = 0; ci < word.length; ci++) {
          var ch = word[ci], g = flatGlyph(fid, ch);
          if (!g) continue;
          res.push({ ch: ch, idx: idx++, x: x, y: -li * lineH, adv: g.adv, line: li });
          x += g.adv;
        }
        x += 300;
      });
      maxW = Math.max(maxW, x - 300);
    });
    return { res: res, W: maxW, H: Math.max(1, lines.length) * lineH, nl: Math.max(1, lines.length), lineH: lineH };
  }
  function clipBand(P, y0, y1) {
    var o = P;
    function clip(poly, keep, y) {
      var r = [];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length];
        var ia = keep(a), ib = keep(b);
        if (ia) r.push(a);
        if (ia !== ib) {
          var t = (y - a[1]) / (b[1] - a[1]);
          r.push([a[0] + (b[0] - a[0]) * t, y]);
        }
      }
      return r;
    }
    if (isFinite(y0)) { o = clip(o, function (p) { return p[1] >= y0; }, y0); if (o.length < 3) return null; }
    if (isFinite(y1)) { o = clip(o, function (p) { return p[1] <= y1; }, y1); if (o.length < 3) return null; }
    return o;
  }
  function place(polys, g, sx) {
    for (var pi = 0; pi < polys.length; pi++)
      for (var qi = 0; qi < polys[pi].length; qi++) {
        polys[pi][qi][0] += g.x;
        polys[pi][qi][1] += g.y;
      }
    return polys;
  }
  var SPIKE_FREE = 0.35;
  var SPIKE_BEND = 0.75;
  function spikeClearance(polys, R) {
    var bb = bbox(polys), E = [], i, pi;
    if (!bb) return null;
    var CELL = 48, W = Math.ceil((bb[2] - bb[0] + 2 * R) / CELL) + 1, grid = {};
    function cellOf2(x, y) { return [Math.floor((x - bb[0] + R) / CELL), Math.floor((y - bb[1] + R) / CELL)]; }
    for (pi = 0; pi < polys.length; pi++) {
      var P = polys[pi], n = P.length;
      for (i = 0; i < n; i++) {
        var a = P[i], b = P[(i + 1) % n], id = E.length;
        E.push([a[0], a[1], b[0] - a[0], b[1] - a[1], pi, i]);
        var c0 = cellOf2(Math.min(a[0], b[0]), Math.min(a[1], b[1])), c1 = cellOf2(Math.max(a[0], b[0]), Math.max(a[1], b[1]));
        for (var cx = c0[0]; cx <= c1[0]; cx++)
          for (var cy = c0[1]; cy <= c1[1]; cy++) (grid[cy * W + cx] || (grid[cy * W + cx] = [])).push(id);
      }
    }
    var seen = new Int32Array(E.length), stamp = 0, out = [];
    for (pi = 0; pi < polys.length; pi++) {
      var Q = polys[pi], m = Q.length, lim = new Array(m);
      for (i = 0; i < m; i++) {
        var pa = Q[(i + m - 1) % m], pb = Q[(i + 1) % m], px = Q[i][0], py = Q[i][1];
        var tx = pb[0] - pa[0], ty = pb[1] - pa[1], ll = Math.hypot(tx, ty) || 1, dir = i % 2 === 1 ? 1 : -1, nx = (dir * ty) / ll, ny = (-dir * tx) / ll, best = Infinity;
        stamp++;
        var r0 = cellOf2(Math.min(px, px + nx * R), Math.min(py, py + ny * R)), r1 = cellOf2(Math.max(px, px + nx * R), Math.max(py, py + ny * R));
        for (var gx = r0[0]; gx <= r1[0]; gx++)
          for (var gy = r0[1]; gy <= r1[1]; gy++) {
            var ids = grid[gy * W + gx];
            if (!ids) continue;
            for (var k = 0; k < ids.length; k++) {
              var e = E[ids[k]];
              if (seen[ids[k]] === stamp) continue;
              seen[ids[k]] = stamp;
              if (e[4] === pi && (e[5] === i || e[5] === (i + m - 1) % m)) continue;
              var den = nx * e[3] - ny * e[2];
              if (Math.abs(den) < 1e-9) continue;
              var qx = e[0] - px, qy = e[1] - py;
              var t = (qx * e[3] - qy * e[2]) / den, u = (qx * ny - qy * nx) / den;
              if (t > 0.5 && t < best && t <= R && u >= 0 && u <= 1) best = t;
            }
          }
        var bx = px - pa[0], by = py - pa[1], cx2 = pb[0] - px, cy2 = pb[1] - py, cr = bx * cy2 - by * cx2;
        if (Math.abs(cr) > 1e-6) {
          var rad = (Math.hypot(bx, by) * Math.hypot(cx2, cy2) * Math.hypot(tx, ty)) / (2 * Math.abs(cr));
          if (dir === 1 && ((pa[0] + pb[0]) / 2 - px) * nx + ((pa[1] + pb[1]) / 2 - py) * ny > 0) best = Math.min(best, (rad * SPIKE_BEND) / SPIKE_FREE);
        }
        lim[i] = best;
      }
      out.push(lim);
    }
    return out;
  }
  function spikeCrossings(polys) {
    var bb = bbox(polys), E = [], pi, i;
    if (!bb) return [];
    var CELL = 48, W = Math.ceil((bb[2] - bb[0]) / CELL) + 2, grid = {};
    function cc(v, lo) { return Math.floor((v - lo) / CELL); }
    for (pi = 0; pi < polys.length; pi++) {
      var P = polys[pi], n = P.length;
      for (i = 0; i < n; i++) {
        var a = P[i], b = P[(i + 1) % n], id = E.length;
        E.push([a[0], a[1], b[0], b[1], pi, i, n]);
        var x0 = cc(Math.min(a[0], b[0]), bb[0]), x1 = cc(Math.max(a[0], b[0]), bb[0]);
        var y0 = cc(Math.min(a[1], b[1]), bb[1]), y1 = cc(Math.max(a[1], b[1]), bb[1]);
        for (var gx = x0; gx <= x1; gx++)
          for (var gy = y0; gy <= y1; gy++) (grid[gy * W + gx] || (grid[gy * W + gx] = [])).push(id);
      }
    }
    var seen = new Int32Array(E.length).fill(-1), bad = {}, res = [];
    function orient(ax, ay, bx, by, qx, qy) { return (bx - ax) * (qy - ay) - (by - ay) * (qx - ax); }
    function mark(e) {
      var v = e[5] % 2 === 1 ? e[5] : (e[5] + 1) % e[6], k = e[4] * 1e6 + v;
      if (!bad[k]) { bad[k] = 1; res.push([e[4], v]); }
    }
    for (var id1 = 0; id1 < E.length; id1++) {
      var e1 = E[id1];
      var xa = cc(Math.min(e1[0], e1[2]), bb[0]), xb = cc(Math.max(e1[0], e1[2]), bb[0]);
      var ya = cc(Math.min(e1[1], e1[3]), bb[1]), yb = cc(Math.max(e1[1], e1[3]), bb[1]);
      for (var gx2 = xa; gx2 <= xb; gx2++)
        for (var gy2 = ya; gy2 <= yb; gy2++) {
          var ids = grid[gy2 * W + gx2];
          if (!ids) continue;
          for (var k = 0; k < ids.length; k++) {
            var id2 = ids[k];
            if (id2 <= id1 || seen[id2] === id1) continue;
            seen[id2] = id1;
            var e2 = E[id2];
            if (e1[4] === e2[4] && (e2[5] === (e1[5] + 1) % e1[6] || e1[5] === (e2[5] + 1) % e2[6])) continue;
            var d1 = orient(e1[0], e1[1], e1[2], e1[3], e2[0], e2[1]), d2 = orient(e1[0], e1[1], e1[2], e1[3], e2[2], e2[3]);
            if (d1 * d2 >= 0) continue;
            var d3 = orient(e2[0], e2[1], e2[2], e2[3], e1[0], e1[1]), d4 = orient(e2[0], e2[1], e2[2], e2[3], e1[2], e1[3]);
            if (d3 * d4 >= 0) continue;
            mark(e1);
            mark(e2);
          }
        }
    }
    return res;
  }
  function spikeOut(polys, A, seedG) {
    var clear = spikeClearance(polys, A / SPIKE_FREE), V = [], out = polys, it;
    if (!clear) return polys;
    polys.forEach(function (P, pi) {
      var n = P.length, nrm = new Array(n), kk = new Array(n), sc = new Array(n);
      for (var i = 0; i < n; i++) {
        var a = P[(i + n - 1) % n], b = P[(i + 1) % n], ttx = b[0] - a[0], tty = b[1] - a[1], ll = Math.hypot(ttx, tty) || 1;
        nrm[i] = [tty / ll, -ttx / ll];
        kk[i] = i % 2 === 1 ? Math.min(A * (0.55 + 0.45 * rnd(seedG, pi * 1000 + i)), SPIKE_FREE * clear[pi][i]) : -Math.min(A * 0.12, SPIKE_FREE * clear[pi][i]);
        sc[i] = 1;
      }
      V.push({ P: P, nrm: nrm, kk: kk, sc: sc });
    });
    for (it = 0; it < 17; it++) {
      out = V.map(function (v) {
        return v.P.map(function (q, i) {
          var k = v.kk[i] * v.sc[i];
          return [q[0] + v.nrm[i][0] * k, q[1] + v.nrm[i][1] * k];
        });
      });
      if (it === 16) break;
      var bad = spikeCrossings(out.map(function (P) { return P.map(function (q) { return [Math.round(q[0]), Math.round(q[1])]; }); }));
      if (!bad.length) break;
      for (var b2 = 0; b2 < bad.length; b2++) V[bad[b2][0]].sc[bad[b2][1]] *= 0.6;
    }
    return out;
  }
  function pixelate(polys, cell, xo) {
    var bb = bbox(polys);
    if (!bb) return polys;
    var out = [], gx0 = xo + Math.floor((bb[0] - xo) / cell) * cell, gy0 = Math.floor(bb[1] / cell) * cell;
    for (var y = gy0; y < bb[3]; y += cell) {
      var yc = y + cell / 2, xs = [];
      for (var pi = 0; pi < polys.length; pi++) {
        var P = polys[pi];
        for (var i = 0; i < P.length; i++) {
          var a = P[i], b = P[(i + 1) % P.length];
          if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      xs.sort(function (m, n) { return m - n; });
      var run = null, cells = Math.ceil((bb[2] - gx0) / cell);
      for (var c = 0; c < cells; c++) {
        var xc = gx0 + c * cell + cell / 2, inside = false;
        for (var k = 0; k + 1 < xs.length; k += 2) if (xc >= xs[k] && xc < xs[k + 1]) { inside = true; break; }
        if (inside) {
          if (!run) run = [c, c];
          else run[1] = c;
        } else if (run) {
          out.push([[gx0 + run[0] * cell, y], [gx0 + (run[1] + 1) * cell, y], [gx0 + (run[1] + 1) * cell, y + cell], [gx0 + run[0] * cell, y + cell]]);
          run = null;
        }
      }
      if (run) out.push([[gx0 + run[0] * cell, y], [gx0 + (run[1] + 1) * cell, y], [gx0 + (run[1] + 1) * cell, y + cell], [gx0 + run[0] * cell, y + cell]]);
    }
    return out;
  }
  function buildGlyph(g, env, off) {
    var p = env.p, fx = env.fx, fl = flatGlyph(env.font, g.ch);
    if (!fl) return [];
    var polys = clone(fl.polys);
    var seedG = env.mode === "letter" ? hash(env.seed, g.ch.codePointAt(0) || 0) : env.seed;
    if (off) return place(polys, g, 0);
    var sx = p.sx / 100, sy = p.sy / 100, tn = Math.tan((-p.slant * Math.PI) / 180);
    for (var pi = 0; pi < polys.length; pi++)
      for (var qi = 0; qi < polys[pi].length; qi++) {
        polys[pi][qi][0] *= sx;
        polys[pi][qi][1] *= sy;
        polys[pi][qi][0] += polys[pi][qi][1] * tn;
      }
    if (p.jit > 0 && env.mode === "letter") {
      var bb = bbox(polys), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
      var a = (rnd(seedG, 5) * 2 - 1) * p.jit * (Math.PI / 180), c = Math.cos(a), s = Math.sin(a);
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          var dx = polys[pi][qi][0] - cx, dy = polys[pi][qi][1] - cy;
          polys[pi][qi][0] = cx + dx * c - dy * s;
          polys[pi][qi][1] = cy + dx * s + dy * c;
        }
    }
    polys = place(polys, g, sx);
    var warp = fx.twist || fx.lens || fx.wave || fx.noise;
    if (fx.spikes) polys = polys.map(function (P) { return uniform(P, p.spikeP / 2); });
    else if (warp) polys = polys.map(function (P) { return densify(P, 14); });
    var cx, cy, Rbase, ox = 0, oy = 0;
    if (env.mode === "letter") {
      var bb2 = bbox(polys);
      cx = (bb2[0] + bb2[2]) / 2;
      cy = (bb2[1] + bb2[3]) / 2;
      Rbase = Math.hypot(bb2[2] - bb2[0], bb2[3] - bb2[1]) * 0.62;
      ox = cx;
      oy = cy;
    } else {
      cx = env.cx;
      cy = env.cy;
      Rbase = Math.hypot(env.W, env.H) * 0.45;
    }
    if (fx.twist) {
      var R = (Rbase * p.twistR) / 100, th = (p.twist / 100) * 1.4;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          var dx = polys[pi][qi][0] - cx, dy = polys[pi][qi][1] - cy, r = Math.hypot(dx, dy);
          if (r >= R) continue;
          var f = 1 - r / R, aa = th * f * f, cc = Math.cos(aa), ss = Math.sin(aa);
          polys[pi][qi][0] = cx + dx * cc - dy * ss;
          polys[pi][qi][1] = cy + dx * ss + dy * cc;
        }
    }
    if (fx.lens) {
      R = (Rbase * p.lensR) / 100;
      var kk = (p.lens / 100) * 0.6;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          dx = polys[pi][qi][0] - cx;
          dy = polys[pi][qi][1] - cy;
          r = Math.hypot(dx, dy);
          if (r >= R || r < 1e-6) continue;
          var t = r / R, ff = 1 + kk * (1 - t * t);
          polys[pi][qi][0] = cx + dx * ff;
          polys[pi][qi][1] = cy + dy * ff;
        }
    }
    if (fx.wave) {
      var A = (p.wave / 100) * 70, Lw = p.waveL, ang = (p.waveD * Math.PI) / 180,
        tx = Math.cos(ang), ty = Math.sin(ang),
        phi = env.mode === "letter" ? rnd(seedG, 11) * 6.283 : rnd(env.seed, 3) * 6.283;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          var u = (polys[pi][qi][0] - ox) * tx + (polys[pi][qi][1] - oy) * ty;
          var d = A * Math.sin(6.2832 * (u / Lw) + phi);
          polys[pi][qi][0] += -ty * d;
          polys[pi][qi][1] += tx * d;
        }
    }
    if (fx.noise) {
      A = (p.noise / 100) * 45;
      var Sx = p.noiseS, s1 = hash(seedG, 21), s2 = hash(seedG, 22), nu, nv;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          nu = (polys[pi][qi][0] - ox) / Sx;
          nv = (polys[pi][qi][1] - oy) / Sx;
          polys[pi][qi][0] += A * vnoise(nu, nv, s1);
          polys[pi][qi][1] += A * vnoise(nu, nv, s2);
        }
    }
    if (fx.spikes) {
      polys = spikeOut(polys, (p.spikes / 100) * 80, seedG);
    }
    if (fx.slice) {
      var N = Math.round(p.sliceN), As = (p.slice / 100) * 110, yA, yB;
      if (env.mode === "letter") { yA = -60; yB = 780; }
      else { yA = -(env.L.nl - 1) * env.L.lineH - 100; yB = 800; }
      var h = (yB - yA) / N, out2 = [];
      for (var k = 0; k < N; k++) {
        var y0 = k === 0 ? -Infinity : yA + k * h, y1 = k === N - 1 ? Infinity : yA + (k + 1) * h;
        var sh = (rnd(seedG, 100 + k) * 2 - 1) * As;
        for (pi = 0; pi < polys.length; pi++) {
          var cc2 = clipBand(polys[pi], y0, y1);
          if (cc2) out2.push(cc2.map(function (q) { return [q[0] + sh, q[1]]; }));
        }
      }
      polys = out2;
    }
    if (fx.pix && p.pix > 0) polys = pixelate(polys, cellOf(p.pix), env.mode === "letter" ? g.x : 0);
    return polys;
  }

  function sampleFromPage() {
    var t = document.getElementById("txt");
    if (t && t.value.trim()) {
      var line = t.value.trim().split("\n")[0];
      return line.slice(0, 40) || "ЖЕЛЕЗО";
    }
    return "ЖЕЛЕЗО";
  }

  var altBase = { font: null, map: null };
  function baseCh(name) {
    if (typeof name !== "string" || name.length < 2) return name;
    var cp0 = name.codePointAt(0);
    if (name.length === (cp0 > 0xffff ? 2 : 1)) return name;
    var m = /^uni([0-9A-Fa-f]{4,6})(?:\.|$)/.exec(name);
    if (m) return String.fromCodePoint(parseInt(m[1], 16));
    try {
      var font = typeof CUR_FONT !== "undefined" ? CUR_FONT : "";
      if (altBase.font !== font) {
        altBase.font = font;
        altBase.map = {};
        if (typeof otAlternates === "function") otAlternates().forEach(function (a) { if (a && a.name && a.base) altBase.map[a.name] = a.base; });
      }
      if (altBase.map[name]) return baseCh(altBase.map[name]);
    } catch (e) {}
    var dot = name.indexOf(".");
    if (dot > 0) {
      var head = name.slice(0, dot), c0 = head.codePointAt(0);
      if (head.length === (c0 > 0xffff ? 2 : 1)) return head;
    }
    return name;
  }
  function paramsForGlyph(ch) {
    ch = baseCh(ch);
    var base = S.p;
    if (S.perLetter && S.letterP[ch]) base = Object.assign({}, S.p, S.letterP[ch]);
    return base;
  }

  function envNow(seed, text) {
    var fx = {};
    FX.forEach(function (f) { fx[f.id] = S.p[f.id] !== 0; });
    var L = glyphList(text || S.text, FONT);
    return {
      p: S.p,
      fx: fx,
      font: FONT,
      mode: S.perLetter ? "letter" : "whole",
      same: S.same,
      seed: seed != null ? seed : S.seed,
      W: L.W,
      H: L.H,
      cx: L.W / 2,
      cy: (-(L.nl - 1) * L.lineH) / 2 + 350,
      L: L,
    };
  }

  function renderPreview(targetCv, targetCtx, seed, text, variant) {
    if (!OUT || !targetCv || !targetCtx) return;
    var env = envNow(seed, text);
    if (variant && env.mode === "whole") {
      var p2 = Object.assign({}, env.p);
      var fx0 = {};
      FX.forEach(function (f) { fx0[f.id] = p2[f.id] !== 0; });
      if (!(fx0.wave || fx0.noise || fx0.slice || p2.jit > 0)) {
        p2.noise = Math.max(p2.noise, 8 + Math.round(rnd(seed, 2) * 44));
        if (!p2.noiseS) p2.noiseS = DEF.noiseS;
        env.p = p2;
        env.fx = Object.assign({}, env.fx, { noise: true });
      }
    }
    var L = env.L;
    var all = [];
    for (var gi = 0; gi < L.res.length; gi++) {
      var g = L.res[gi];
      var glyphEnv = env;
      if (S.perLetter) {
        var pp = paramsForGlyph(g.ch);
        var fx2 = {};
        FX.forEach(function (f) { fx2[f.id] = pp[f.id] !== 0; });
        glyphEnv = Object.assign({}, env, { p: pp, fx: fx2, mode: "letter" });
      }
      all.push(buildGlyph(g, glyphEnv, false));
    }
    var r = targetCv.getBoundingClientRect();
    var w = Math.max(32, Math.round(r.width));
    var h = Math.max(32, Math.round(r.height));
    if (w < 40 || h < 40) {
      w = targetCv.id === "dst-cv" ? Math.max(80, cw) : 72;
      h = targetCv.id === "dst-cv" ? Math.max(80, ch) : 60;
    }
    var ratio = Math.min(3, window.devicePixelRatio || 1);
    targetCv.width = w * ratio;
    targetCv.height = h * ratio;
    targetCv.style.width = w + "px";
    targetCv.style.height = h + "px";
    var pad = Math.max(12, Math.min(w, h) * 0.08);
    var lay = { y0: -(L.nl - 1) * L.lineH - 90, y1: 800 };
    var lcx = env.cx, lcy = env.cy;
    var sc = Math.min((w - 2 * pad) / Math.max(1, L.W), (h - 2 * pad) / Math.max(1, lay.y1 - lay.y0));
    var ex = 1e-9, ey = 1e-9;
    for (var ai = 0; ai < all.length; ai++)
      for (var pi = 0; pi < all[ai].length; pi++)
        for (var qi = 0; qi < all[ai][pi].length; qi++) {
          ex = Math.max(ex, Math.abs(all[ai][pi][qi][0] - lcx));
          ey = Math.max(ey, Math.abs(all[ai][pi][qi][1] - lcy));
        }
    sc = Math.min(sc, (w / 2 - pad) / ex, (h / 2 - pad) / ey);
    function X(x) { return w / 2 + (x - lcx) * sc; }
    function Y(y) { return h / 2 - (y - lcy) * sc; }
    targetCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    targetCtx.clearRect(0, 0, w, h);
    var ink = getComputedStyle(document.documentElement).getPropertyValue("--glyph").trim() ||
      getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#000";
    targetCtx.fillStyle = ink;
    targetCtx.beginPath();
    for (ai = 0; ai < all.length; ai++)
      for (pi = 0; pi < all[ai].length; pi++) {
        var P = all[ai][pi];
        if (!P.length) continue;
        targetCtx.moveTo(X(P[0][0]), Y(P[0][1]));
        for (qi = 1; qi < P.length; qi++) targetCtx.lineTo(X(P[qi][0]), Y(P[qi][1]));
        targetCtx.closePath();
      }
    targetCtx.fill("nonzero");
  }

  function fitMain() {
    if (!cvw || !cv) return;
    var r = cvw.getBoundingClientRect();
    cw = Math.max(100, Math.round(r.width));
    ch = Math.max(100, Math.round(r.height));
  }

  function draw() {
    if (!open) return;
    fitMain();
    renderPreview(cv, ctx, S.seed, S.text);
    if (S.variants) renderVariants();
    syncSliders();
    refreshLetters();
  }

  function queueDraw() {
    clearTimeout(drawTmr);
    drawTmr = setTimeout(draw, 60);
  }

  function renderVariants() {
    if (!ui.varRow) return;
    ui.varRow.hidden = false;
    var items = ui.varRow.querySelectorAll("canvas");
    for (var i = 0; i < 5; i++) {
      var seed = S.variantSeed + i * 97;
      renderPreview(items[i], items[i].getContext("2d"), seed, S.text, true);
    }
  }

  function hideVariants() {
    if (ui.varRow) ui.varRow.hidden = true;
  }

  function setRange(el, def, v) {
    var inp = el.querySelector('input[type="range"]');
    var out = el.querySelector("output");
    inp.value = v;
    var lo = def.min < 0 ? Math.min(50, ((v - def.min) / (def.max - def.min)) * 100) : 0;
    var hi = ((v - def.min) / (def.max - def.min)) * 100;
    var a = def.min < 0 ? Math.min(50, hi) : 0;
    var b = def.min < 0 ? Math.max(50, hi) : hi;
    inp.style.setProperty("--lo", a + "%");
    inp.style.setProperty("--hi", b + "%");
    out.textContent = def.fmt(v);
    el.classList.toggle("act", v !== def.def);
  }

  function syncSliders() {
    var key = S.perLetter && S.selCh ? S.selCh : null;
    var bag = key ? Object.assign({}, S.p, S.letterP[key] || {}) : S.p;
    ALLP.forEach(function (p) {
      var el = ui.sliders[p.id];
      if (!el) return;
      setRange(el, p, bag[p.id] != null ? bag[p.id] : DEF[p.id]);
    });
    FX.forEach(function (f) {
      (f.sub || []).forEach(function (s) {
        var sub = ui.sliders[s.id];
        if (!sub) return;
        sub.hidden = (bag[f.id] || 0) === 0;
      });
    });
    if (ui.fxChips) {
      FX.forEach(function (f, i) {
        var chip = ui.fxChips[i];
        if (!chip) return;
        var on = (bag[f.id] || 0) !== 0;
        chip.classList.toggle("on", on);
        chip.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    var jitCtl = ui.sliders.jit;
    if (jitCtl) {
      var jitInp = jitCtl.querySelector("input");
      var jitHint = jitCtl.querySelector(".dst-letter-hint");
      if (jitInp) {
        jitInp.disabled = !S.perLetter;
        jitCtl.classList.toggle("off", !S.perLetter);
      }
      if (jitHint) jitHint.hidden = !!S.perLetter;
    }
    if (ui.swPer) ui.swPer.checked = S.perLetter;
    if (ui.swVar) ui.swVar.checked = S.variants;
    if (ui.spec) ui.spec.textContent = S.text;
    syncArt();
    var note = document.getElementById("dst-disclaimer");
    if (note) note.textContent = distortActive()
      ? "Эффект записывается в скачиваемый файл. Каждый знак искажается от своего центра. Пять вариантов остаются на экране: в файл попадает основной вид."
      : "Сдвиньте ползунок: эффект запишется в TTF, OTF, WOFF и WOFF2, в семейство и в вариативный файл. Каждый знак искажается от своего центра.";
  }

  function setParam(id, v) {
    if (S.perLetter && S.selCh) {
      if (!S.letterP[S.selCh]) S.letterP[S.selCh] = {};
      S.letterP[S.selCh][id] = v;
    } else {
      S.p[id] = v;
    }
    queueDraw();
    scheduleSave();
    syncArt();
    refreshView();
  }

  var saveTmr = 0;
  var LS_KEY = "gtype-distort-v1";
  function snapshot() {
    return {
      p: JSON.parse(JSON.stringify(S.p)),
      perLetter: !!S.perLetter,
      letterP: JSON.parse(JSON.stringify(S.letterP || {})),
      seed: S.seed,
      variants: !!S.variants,
      selCh: S.selCh || "",
    };
  }
  function applySnap(o) {
    if (!o || !o.p || typeof o.p !== "object") return;
    ALLP.forEach(function (def) {
      var v = o.p[def.id];
      if (typeof v !== "number" || !isFinite(v)) return;
      S.p[def.id] = Math.max(def.min, Math.min(def.max, Math.round(v)));
    });
    S.perLetter = !!o.perLetter;
    S.letterP = {};
    if (o.letterP && typeof o.letterP === "object") {
      Object.keys(o.letterP).forEach(function (ch) {
        if (!ch || ch.length > 2 || typeof o.letterP[ch] !== "object") return;
        var bag = {};
        ALLP.forEach(function (def) {
          var v = o.letterP[ch][def.id];
          if (typeof v === "number" && isFinite(v)) bag[def.id] = Math.max(def.min, Math.min(def.max, Math.round(v)));
        });
        S.letterP[ch] = bag;
      });
    }
    if (typeof o.seed === "number" && isFinite(o.seed)) S.seed = o.seed | 0;
    S.variants = !!o.variants;
    if (typeof o.selCh === "string") S.selCh = o.selCh.slice(0, 2);
    syncSliders();
    if (ui.swPer) ui.swPer.checked = S.perLetter;
    if (ui.swVar) ui.swVar.checked = S.variants;
    refreshLetters();
    queueDraw();
    refreshView();
  }
  function scheduleSave() {
    clearTimeout(saveTmr);
    saveTmr = setTimeout(function () {
      try { localStorage.setItem(LS_KEY, JSON.stringify(snapshot())); } catch (e) {}
    }, 200);
  }
  function restoreLocal() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) applySnap(JSON.parse(raw));
    } catch (e) {}
  }
  function hookProject() {
    if (typeof window.projectJSON === "function" && !window.projectJSON.__gtDistort) {
      var orig = window.projectJSON;
      var fn = function () {
        var o = orig.apply(this, arguments);
        if (o && typeof o === "object") o.distort = snapshot();
        return o;
      };
      fn.__gtDistort = true;
      window.projectJSON = fn;
    }
    if (typeof window.applyProject === "function" && !window.applyProject.__gtDistort) {
      var origA = window.applyProject;
      var fa = function (pr) {
        var ok = origA.apply(this, arguments);
        if (pr && pr.distort) {
          applySnap(pr.distort);
          scheduleSave();
        }
        return ok;
      };
      fa.__gtDistort = true;
      window.applyProject = fa;
    }
  }

  function refreshLetters() {
    if (!ui.letters) return;
  ui.letters.hidden = !S.perLetter;
    if (!S.perLetter) return;
    var seen = {}, chars = [];
    for (var i = 0; i < S.text.length; i++) {
      var c = S.text[i];
      if (c === " " || seen[c]) continue;
      seen[c] = 1;
      chars.push(c);
    }
    ui.letters.innerHTML = chars
      .map(function (c) {
        return '<button type="button" class="chip sm' + (c === S.selCh ? " on" : "") + '" data-ch="' + c + '">' + c + "</button>";
      })
      .join("");
  }

  function injectStyles() {
    if (document.getElementById("distort-patch-css")) return;
    var st = document.createElement("style");
    st.id = "distort-patch-css";
    st.textContent =
      "#view-distort{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) min(420px,38vw);gap:var(--wg);padding:var(--pad);box-sizing:border-box;overflow:hidden}" +
      "#view-distort .dst-stage{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh-1);padding:var(--s3);display:flex;flex-direction:column;gap:var(--s2);min-width:0;min-height:0}" +
      "#view-distort .dst-cvw{flex:1;position:relative;background:var(--canvas);border-radius:var(--r-md);min-height:200px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--line)}" +
      "#view-distort .dst-cvw canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
      "#view-distort .dst-side{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh-1);padding:var(--s4);overflow:auto;min-height:0;display:flex;flex-direction:column;gap:var(--s4)}" +
      "#view-distort .dst-art{width:min(168px,100%);aspect-ratio:1303/1416;flex:none;align-self:center;background:url(\"art/distort.webp\") center/contain no-repeat}" +
      "#view-distort .dst-h{display:flex;align-items:center;gap:var(--s2);margin:0}" +
      "#view-distort .dst-h h2{margin:0 auto 0 0;font:600 var(--fs-lg)/1 var(--f-ui)}" +
      "#view-distort .dst-note{margin:0;font-size:var(--fs-md);color:var(--text-2);line-height:1.45}" +
      "#view-distort .dst-fx{display:flex;flex-wrap:wrap;gap:var(--s1)}" +
      "#view-distort .dst-fx .chip{height:var(--h-sm);padding:0 var(--s3);font-size:var(--fs-sm);background:var(--surface-2);border:0;border-radius:var(--r-pill);cursor:pointer;color:var(--text)}" +
      "#view-distort .dst-fx .chip.on{background:var(--ink);color:var(--on-ink)}" +
      "#view-distort .dst-sec{display:flex;flex-direction:column;gap:var(--s3)}" +
      "#view-distort .dst-sec h3{margin:0;font-size:var(--fs-md);font-weight:600;color:var(--text-2)}" +
      "#view-distort .dst-sw{display:flex;align-items:center;gap:var(--s2);font-size:var(--fs-md);cursor:pointer}" +
      "#view-distort .dst-sw input{accent-color:var(--ink)}" +
      "#view-distort .dst-ctl{display:flex;flex-direction:column;gap:2px}" +
      "#view-distort .dst-ctl label{display:flex;justify-content:space-between;gap:var(--s2);font-size:var(--fs-md)}" +
      "#view-distort .dst-ctl output{font-variant-numeric:tabular-nums;color:var(--text-2)}" +
      "#view-distort .dst-ctl input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:24px;background:transparent;margin:0;cursor:pointer;accent-color:var(--ink);--lo:0%;--hi:0%}" +
      "#view-distort .dst-ctl input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:linear-gradient(90deg,var(--track) 0 var(--lo),var(--ink) var(--lo) var(--hi),var(--track) var(--hi) 100%)}" +
      "#view-distort .dst-ctl input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:var(--ink);border:2px solid var(--card);margin-top:-6px}" +
      "#view-distort .dst-sub{margin-left:var(--s3);padding-left:var(--s3);border-left:2px solid var(--line)}" +
      "#view-distort .dst-vars{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--s2)}" +
      "#view-distort .dst-vars canvas{background:var(--canvas);border-radius:var(--r-xs);box-shadow:inset 0 0 0 1px var(--line);width:100%;aspect-ratio:1.2}" +
      "#view-distort .btn.pri-accent{background:var(--accent-press);color:var(--on-accent)}" +
      "#view-distort .btn.pri-accent:hover{background:var(--accent-hover)}" +
      "#view-distort .btn.pri-accent:active{background:var(--accent-press)}" +
      "#view-distort .nb-close{width:var(--h-md);height:var(--h-md);border:0;border-radius:var(--r-pill);background:var(--surface-2);cursor:pointer;display:grid;place-items:center;color:var(--text)}" +
      "#rb-distort{display:none!important}" +
      "#view-distort{position:fixed!important;left:-4000px!important;top:0!important;width:8px!important;height:8px!important;overflow:hidden!important;visibility:hidden!important;pointer-events:none!important}" +
      "#gt-dst-grp.shut .gt-dst-body{display:none!important}" +
      "#gt-dst-grp .dst-h,#gt-dst-grp .dst-note{display:none}" +
      "#gt-dst-grp .dst-side{display:flex;flex-direction:column;gap:var(--s3);margin:0;padding:0 0 var(--s2);background:transparent;box-shadow:none;border-radius:0;min-height:0;overflow:visible}" +
      "#gt-dst-grp .dst-art{width:min(168px,72%);aspect-ratio:1303/1416;margin:0 auto var(--s2);flex:none;align-self:center;background:url(\"art/distort.webp\") center/contain no-repeat}" +
      "#gt-dst-grp .dst-art[hidden]{display:none!important}" +
      "#gt-dst-grp .dst-sec h3{margin:var(--s2) 0 var(--s1);font:600 var(--fs-xs)/1.2 var(--f-ui);letter-spacing:.04em;text-transform:uppercase;color:var(--text-2)}" +
      "#gt-dst-grp .dst-fx{display:flex;flex-wrap:wrap;gap:var(--s1)}" +
      "#gt-dst-grp .dst-sw{display:flex;align-items:center;gap:var(--s2);min-height:var(--h-sm);font-size:var(--fs-sm);color:var(--text);cursor:pointer}" +
      "#gt-dst-grp .dst-sw input{accent-color:var(--ink);width:16px;height:16px}" +
      "#gt-dst-grp .dst-sub{margin-left:var(--s3);padding-left:var(--s3);border-left:2px solid var(--line)}" +
      "#gt-dst-grp .dst-vars{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--s2);isolation:isolate}" +
      "#gt-dst-grp .dst-vars canvas{display:block;width:100%;aspect-ratio:1.2;background:var(--canvas);border-radius:var(--r-xs);box-shadow:inset 0 0 0 1px var(--line)}" +
      "#gt-dst-grp .dst-fx .chip[aria-disabled=true]{opacity:.72;cursor:default;pointer-events:none}" +
      "#gt-dst-grp .dst-ctl.off input[type=range]{opacity:.45;cursor:not-allowed}" +
      "#gt-dst-grp .dst-letter-hint{margin:0;font-size:var(--fs-xs);color:var(--text-2);line-height:1.35}" +
      "#gt-dst-grp .dst-art{max-height:min(168px,28vh);overflow:hidden}" +
      "#gt-dst-grp .btn.pri-accent{align-self:flex-start;background:var(--accent-press);color:var(--on-accent)}" +
      "#gt-dst-grp .btn.pri-accent:hover{background:var(--accent-hover)}" +
      "@media(max-width:960px){#view-distort{grid-template-columns:1fr;grid-template-rows:minmax(180px,34vh) minmax(0,1fr)}}";
    document.head.appendChild(st);
  }

  function mkSlider(def, parent, sub) {
    var d = document.createElement("div");
    d.className = "dst-ctl ctl" + (sub ? " dst-sub" : "") + (def.letter ? " dst-letter" : "");
    d.dataset.id = def.id;
    if (def.letter) d.dataset.letter = "1";
    d.innerHTML =
      '<label for="dst-r-' +
      def.id +
      '"><span>' +
      def.name +
      '</span><output></output></label><input type="range" id="dst-r-' +
      def.id +
      '" min="' +
      def.min +
      '" max="' +
      def.max +
      '" step="1">';
    if (def.letter) d.innerHTML += '<p class="dst-note dst-letter-hint" hidden>' + JIT_HINT + "</p>";
    parent.appendChild(d);
    var inp = d.querySelector("input");
    inp.addEventListener("input", function () {
      setParam(def.id, +inp.value);
    });
    ui.sliders[def.id] = d;
    return d;
  }

  function buildPanel() {
    injectStyles();
    var app = document.querySelector(".app");
    if (!app || document.getElementById("view-distort")) return;
    var sec = document.createElement("section");
    sec.id = "view-distort";
    sec.hidden = true;
    sec.setAttribute("aria-label", "Искажение");
    sec.innerHTML =
      '<div class="dst-stage">' +
      '<div class="dst-h"><h2>Предпросмотр</h2><span id="dst-spec" class="dst-note"></span></div>' +
      '<div class="dst-cvw" id="dst-cvw"><canvas id="dst-cv" role="img" aria-label="Образец с искажением"></canvas></div>' +
      '<p class="dst-note" id="dst-disclaimer">Сдвиньте ползунок: эффект запишется в TTF, OTF, WOFF и WOFF2, в семейство и в вариативный файл. Каждый знак искажается от своего центра.</p>' +
      "</div>" +
      '<aside class="dst-side">' +
      '<div class="dst-art" aria-hidden="true"></div>' +
      '<div class="dst-h"><h2>Искажение</h2><button type="button" class="nb-close" id="dst-close" aria-label="Закрыть"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="dst-sec"><h3>Эффекты</h3><div class="dst-fx" id="dst-fxnames"></div></div>' +
      '<div class="dst-sec"><h3>Общие настройки</h3><div id="dst-shared"></div></div>' +
      '<label class="dst-sw"><input type="checkbox" id="dst-per">Свои на букву</label>' +
      '<div class="dst-fx" id="dst-letters" hidden></div>' +
      '<label class="dst-sw"><input type="checkbox" id="dst-var">Варианты</label>' +
      '<div class="dst-vars" id="dst-vars" hidden></div>' +
      '<button type="button" class="btn pri-accent" id="dst-apply" style="align-self:flex-start">Применить к образцу</button>' +
      "</aside>";
    app.appendChild(sec);

    ui.panel = sec;
    ui.shared = sec.querySelector("#dst-shared");
    ui.letters = sec.querySelector("#dst-letters");
    ui.varRow = sec.querySelector("#dst-vars");
    ui.swPer = sec.querySelector("#dst-per");
    ui.swVar = sec.querySelector("#dst-var");
    ui.spec = sec.querySelector("#dst-spec");
    ui.sliders = {};

    cvw = sec.querySelector("#dst-cvw");
    cv = sec.querySelector("#dst-cv");
    ctx = cv.getContext("2d");

    var fxNames = sec.querySelector("#dst-fxnames");
    ui.fxChips = [];
    FX.forEach(function (f) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip sm";
      b.textContent = f.name;
      b.dataset.fx = f.id;
      b.setAttribute("aria-pressed", "false");
      fxNames.appendChild(b);
      ui.fxChips.push(b);
    });
    fxNames.addEventListener("click", function (e) {
      var b = e.target.closest("[data-fx]");
      if (!b) return;
      var id = b.dataset.fx;
      var def = FX.filter(function (x) { return x.id === id; })[0];
      if (!def) return;
      var bag = S.perLetter && S.selCh ? Object.assign({}, S.p, S.letterP[S.selCh] || {}) : S.p;
      var cur = bag[id] != null ? bag[id] : DEF[id];
      var next = cur !== 0 ? 0 : FX_ON[id] != null ? FX_ON[id] : Math.round((def.min + def.max) / 4);
      setParam(id, next);
      syncSliders();
    });

    POS.forEach(function (p) { mkSlider(p, ui.shared); });
    FX.forEach(function (f) {
      mkSlider(f, ui.shared);
      (f.sub || []).forEach(function (s) { mkSlider(s, ui.shared, true); });
    });

    for (var vi = 0; vi < 5; vi++) {
      var c = document.createElement("canvas");
      c.width = 120;
      c.height = 96;
      c.setAttribute("aria-hidden", "true");
      ui.varRow.appendChild(c);
    }

    sec.querySelector("#dst-close").addEventListener("click", closePanel);
    sec.querySelector("#dst-apply").addEventListener("click", function () {
      S.text = sampleFromPage();
      if (ui.spec) ui.spec.textContent = S.text;
      scheduleSave();
      refreshView();
      queueDraw();
    });

    ui.swPer.addEventListener("change", function () {
      S.perLetter = ui.swPer.checked;
      scheduleSave();
      if (S.perLetter && !S.selCh) {
        var t = S.text.replace(/\s/g, "");
        S.selCh = t[0] || "";
      }
      refreshLetters();
      queueDraw();
    });

    ui.swVar.addEventListener("change", function () {
      S.variants = ui.swVar.checked;
      scheduleSave();
      if (S.variants) {
        S.variantSeed = S.seed;
        ui.varRow.hidden = false;
        if (OUT) renderVariants();
        else loadOut(function () { if (S.variants) renderVariants(); });
      } else hideVariants();
    });

    ui.letters.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ch]");
      if (!b) return;
      S.selCh = b.dataset.ch;
      refreshLetters();
      syncSliders();
    });

    if (window.ResizeObserver)
      new ResizeObserver(function () {
        if (open) queueDraw();
      }).observe(cvw);
    window.addEventListener("resize", function () {
      if (open) queueDraw();
    });
  }

  function rememberViews() {
    hiddenViews = [];
    var app = document.querySelector(".app");
    if (!app) return;
    app.querySelectorAll(":scope > section:not(#view-distort),:scope > div.cols").forEach(function (el) {
      if (el.id === "view-distort") return;
      if (!el.hidden) {
        hiddenViews.push(el);
        el.hidden = true;
      }
    });
  }

  function restoreViews() {
    hiddenViews.forEach(function (el) {
      el.hidden = false;
    });
    hiddenViews = [];
  }

  function openPanel() {
    if (open) return;
    buildPanel();
    if (!OUT) {
      loadOut(function () {
        openPanel();
      });
      return;
    }
    S.text = sampleFromPage();
    open = true;
    rememberViews();
    if (ui.panel) ui.panel.hidden = false;
    var btn = document.getElementById("rb-distort");
    if (btn) {
      btn.setAttribute("aria-pressed", "true");
      btn.classList.add("on");
    }
    draw();
  }

  function closePanel() {
    if (!open) return;
    open = false;
    if (ui.panel) ui.panel.hidden = true;
    if (document.body.classList.contains("rm-work")) restoreViews();
    else hiddenViews = [];
    hideVariants();
    var btn = document.getElementById("rb-distort");
    if (btn) {
      btn.setAttribute("aria-pressed", "false");
      btn.classList.remove("on");
    }
  }

  function togglePanel() {
    if (open) closePanel();
    else openPanel();
  }

  function parseOut(html) {
    var start = html.indexOf("window.__OUT=");
    if (start < 0) return null;
    var i = start + "window.__OUT=".length;
    if (html[i] !== "{") return null;
    var depth = 0;
    for (var j = i; j < html.length; j++) {
      var c = html[j];
      if (c === "{") depth++;
      else if (c === "}") {
        depth--;
        if (depth === 0) return JSON.parse(html.slice(i, j + 1));
      }
    }
    return null;
  }

  function loadOut(cb) {
    fetch("/proto/iskazhenie.html")
      .then(function (r) {
        return r.text();
      })
      .then(function (t) {
        OUT = parseOut(t);
        flatCache = {};
        if (cb) cb();
      })
      .catch(function () {
        OUT = null;
      });
  }

  function paramsDiffer(p) {
    for (var i = 0; i < ALLP.length; i++) {
      var id = ALLP[i].id;
      if ((p[id] == null ? DEF[id] : p[id]) !== DEF[id]) return true;
    }
    return false;
  }

  function distortActive() {
    var base = S.perLetter ? S.p : Object.assign({}, S.p, { jit: 0 });
    if (paramsDiffer(base)) return true;
    if (!S.perLetter) return false;
    var keys = Object.keys(S.letterP);
    for (var i = 0; i < keys.length; i++) {
      if (paramsDiffer(Object.assign({}, S.p, S.letterP[keys[i]]))) return true;
    }
    return false;
  }

  function polysOfCs(cs) {
    var polys = [];
    for (var ci = 0; ci < cs.length; ci++) {
      var n = cs[ci].nodes || [];
      var L = n.length;
      if (L < 2) continue;
      var pts = [];
      for (var i = 0; i < L; i++) {
        var a = n[i], b = n[(i + 1) % L];
        var p0x = a.x, p0y = a.y;
        var p1x = a.b ? a.b.x : p0x, p1y = a.b ? a.b.y : p0y;
        var p2x = b.a ? b.a.x : b.x, p2y = b.a ? b.a.y : b.y;
        var p3x = b.x, p3y = b.y;
        pts.push([p0x, p0y]);
        var straight = Math.hypot(p1x - p0x, p1y - p0y) < 0.4 && Math.hypot(p2x - p3x, p2y - p3y) < 0.4;
        if (straight) continue;
        var len = Math.hypot(p3x - p0x, p3y - p0y) + Math.hypot(p1x - p0x, p1y - p0y) + Math.hypot(p2x - p1x, p2y - p1y);
        var m = Math.max(2, Math.min(16, Math.ceil(len / 32)));
        for (var j = 1; j < m; j++) {
          var t = j / m, u = 1 - t;
          pts.push([
            u * u * u * p0x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * p3x,
            u * u * u * p0y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * p3y,
          ]);
        }
      }
      if (pts.length < 3) continue;
      var ar = area(pts);
      if (cs[ci].hole ? ar > 0 : ar < 0) pts.reverse();
      polys.push(pts);
    }
    return polys;
  }

  function csOfPolys(polys) {
    var cs = [];
    for (var i = 0; i < polys.length; i++) {
      var P = polys[i];
      if (!P || P.length < 3) continue;
      cs.push({
        hole: area(P) < 0,
        nodes: P.map(function (p) { return { x: p[0], y: p[1], a: null, b: null }; }),
      });
    }
    return cs;
  }

  function warpLetter(polys, p, fx, seedG, jitter, rec) {
    var sx = p.sx / 100, sy = p.sy / 100, tn = Math.tan((-p.slant * Math.PI) / 180);
    var pi, qi;
    for (pi = 0; pi < polys.length; pi++)
      for (qi = 0; qi < polys[pi].length; qi++) {
        polys[pi][qi][0] *= sx;
        polys[pi][qi][1] *= sy;
        polys[pi][qi][0] += polys[pi][qi][1] * tn;
      }
    if (jitter && p.jit > 0) {
      var bb = bbox(polys);
      if (bb) {
        var cx0 = (bb[0] + bb[2]) / 2, cy0 = (bb[1] + bb[3]) / 2;
        var ang = (rnd(seedG, 5) * 2 - 1) * p.jit * (Math.PI / 180), cc0 = Math.cos(ang), ss0 = Math.sin(ang);
        for (pi = 0; pi < polys.length; pi++)
          for (qi = 0; qi < polys[pi].length; qi++) {
            var ddx = polys[pi][qi][0] - cx0, ddy = polys[pi][qi][1] - cy0;
            polys[pi][qi][0] = cx0 + ddx * cc0 - ddy * ss0;
            polys[pi][qi][1] = cy0 + ddx * ss0 + ddy * cc0;
          }
        if (rec) rec.jit = { cx0: cx0, cy0: cy0, cc: cc0, ss: ss0 };
      }
    }
    var warp = fx.twist || fx.lens || fx.wave || fx.noise;
    if (fx.spikes) polys = polys.map(function (P) { return uniform(P, p.spikeP / 2); });
    else if (warp) polys = polys.map(function (P) { return densify(P, 18); });
    var bb2 = bbox(polys);
    if (!bb2) return polys;
    var cx = (bb2[0] + bb2[2]) / 2, cy = (bb2[1] + bb2[3]) / 2;
    var Rbase = Math.hypot(bb2[2] - bb2[0], bb2[3] - bb2[1]) * 0.62;
    var ox = cx, oy = cy;
    if (rec) rec.field = { cx: cx, cy: cy, Rbase: Rbase, ox: ox, oy: oy };
    if (fx.twist) {
      var R = (Rbase * p.twistR) / 100, th = (p.twist / 100) * 1.4;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          var dx = polys[pi][qi][0] - cx, dy = polys[pi][qi][1] - cy, r = Math.hypot(dx, dy);
          if (r >= R) continue;
          var f = 1 - r / R, aa = th * f * f, cc = Math.cos(aa), ss = Math.sin(aa);
          polys[pi][qi][0] = cx + dx * cc - dy * ss;
          polys[pi][qi][1] = cy + dx * ss + dy * cc;
        }
    }
    if (fx.lens) {
      R = (Rbase * p.lensR) / 100;
      var kk = (p.lens / 100) * 0.6;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          dx = polys[pi][qi][0] - cx;
          dy = polys[pi][qi][1] - cy;
          r = Math.hypot(dx, dy);
          if (r >= R || r < 1e-6) continue;
          var t = r / R, ff = 1 + kk * (1 - t * t);
          polys[pi][qi][0] = cx + dx * ff;
          polys[pi][qi][1] = cy + dy * ff;
        }
    }
    if (fx.wave) {
      var A = (p.wave / 100) * 70, Lw = p.waveL, angW = (p.waveD * Math.PI) / 180;
      var tx = Math.cos(angW), ty = Math.sin(angW), phi = rnd(seedG, 11) * 6.283;
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          var u = (polys[pi][qi][0] - ox) * tx + (polys[pi][qi][1] - oy) * ty;
          var d = A * Math.sin(6.2832 * (u / Lw) + phi);
          polys[pi][qi][0] += -ty * d;
          polys[pi][qi][1] += tx * d;
        }
    }
    if (fx.noise) {
      A = (p.noise / 100) * 45;
      var Sx = p.noiseS, s1 = hash(seedG, 21), s2 = hash(seedG, 22);
      for (pi = 0; pi < polys.length; pi++)
        for (qi = 0; qi < polys[pi].length; qi++) {
          var nu = (polys[pi][qi][0] - ox) / Sx, nv = (polys[pi][qi][1] - oy) / Sx;
          polys[pi][qi][0] += A * vnoise(nu, nv, s1);
          polys[pi][qi][1] += A * vnoise(nu, nv, s2);
        }
    }
    if (fx.spikes) {
      polys = spikeOut(polys, (p.spikes / 100) * 80, seedG);
    }
    if (fx.slice) {
      var N = Math.round(p.sliceN), As = (p.slice / 100) * 110, yA = -60, yB = 780;
      var h = (yB - yA) / N, out2 = [];
      if (rec) rec.slice = { N: N, yA: yA, h: h, sh: [] };
      for (var k = 0; k < N; k++) {
        var y0 = k === 0 ? -Infinity : yA + k * h, y1 = k === N - 1 ? Infinity : yA + (k + 1) * h;
        var sh = (rnd(seedG, 100 + k) * 2 - 1) * As;
        if (rec) rec.slice.sh[k] = sh;
        for (pi = 0; pi < polys.length; pi++) {
          var cc2 = clipBand(polys[pi], y0, y1);
          if (cc2) out2.push(cc2.map(function (q) { return [q[0] + sh, q[1]]; }));
        }
      }
      polys = out2;
    }
    if (fx.pix && p.pix > 0) {
      var sign = 1, best = 0;
      for (pi = 0; pi < polys.length; pi++) {
        var ar = area(polys[pi]);
        if (Math.abs(ar) > Math.abs(best)) { best = ar; sign = ar >= 0 ? 1 : -1; }
      }
      polys = pixelate(polys, cellOf(p.pix), 0);
      if (sign < 0) polys = polys.map(function (P) { return P.slice().reverse(); });
    }
    return polys.map(function (P) { return P.length > 480 ? uniform(P, 28) : P; });
  }

  function edgeShift(before, bb, whole) {
    var sh = before && bb && bb[0] < before[0] - 1 ? before[0] - bb[0] : 0;
    return whole && sh ? Math.round(sh) : sh;
  }
  function bakeGlyphCs(cs, adv, ch) {
    var key = typeof ch === "string" ? baseCh(ch) : "";
    var p = paramsForGlyph(key);
    if (!S.perLetter) p = Object.assign({}, p, { jit: 0 });
    if (!paramsDiffer(p)) return null;
    var polys = polysOfCs(cs);
    if (!polys.length) return null;
    var before = bbox(polys);
    var fx = {};
    FX.forEach(function (f) { fx[f.id] = p[f.id] !== 0; });
    var cp = key.codePointAt(0) || 0;
    var seedG = hash(S.seed, cp);
    polys = warpLetter(polys, p, fx, seedG, !!S.perLetter);
    if (!polys.length) return null;
    var bb = bbox(polys);
    if (!bb) return null;
    var shift = edgeShift(before, bb, fx.spikes);
    if (shift) {
      for (var si = 0; si < polys.length; si++)
        for (var sj = 0; sj < polys[si].length; sj++) polys[si][sj][0] += shift;
      bb = bbox(polys);
    }
    var adv2 = Math.max(1, Math.round(adv * Math.abs(p.sx / 100)));
    if (bb && bb[2] + 8 > adv2) adv2 = Math.ceil(bb[2] + 16);
    return { cs: csOfPolys(polys), adv: adv2 };
  }

  /* Каркас (скелет, перо, своя обводка, сетка) живёт в координатах построения.
     Заливка берётся из уже искажённого getFinal. Точка каркаса проходит тот же
     расчёт: направляющие, затем масштаб, наклон, вихрь, линза, волна, дрожь,
     сдвиг полосы среза и общий сдвиг контура. Шипы и пиксели меняют только
     край обводки, средняя линия остаётся в теле знака. */
  var frameMemo = { paramKey: "", editKey: "", fr: null };
  var framing = 0;
  function editorS() {
    try { return (0, eval)("S"); } catch (e) { return null; }
  }
  function edCh() {
    var ES = editorS();
    return ES && ES.sel ? ES.sel : "";
  }
  function editSig(ch) {
    try {
      var ES = editorS();
      var ed = ES && ES.edits && ES.edits[ch];
      return JSON.stringify(ed || null) + "|" + JSON.stringify(cur().p);
    } catch (e) {
      return "";
    }
  }
  function plainEditorGlyph(ch) {
    if (typeof window.getFinal !== "function") return null;
    plainDepth++;
    try {
      var ES = editorS();
      var key = (ES && ES.style) || "regular";
      return window.getFinal(ch, key, { warp: false, slant: false, subdiv: false, rough: false });
    } catch (e) {
      return null;
    } finally {
      plainDepth--;
    }
  }
  function frameFor(ch) {
    if (framing || !distortActive() || !ch) return framing && frameMemo.fr ? frameMemo.fr : null;
    var p = paramsForGlyph(ch);
    if (!S.perLetter) p = Object.assign({}, p, { jit: 0 });
    if (!paramsDiffer(p)) return null;
    var font = typeof CUR_FONT !== "undefined" ? CUR_FONT : "";
    var ES = editorS();
    var style = (ES && ES.style) || "";
    var paramKey = font + "|" + ch + "|" + style + "|" + S.seed + "|" + (S.perLetter ? 1 : 0) + "|" + JSON.stringify(p);
    var dragging = false;
    try { dragging = typeof drag !== "undefined" && drag && (drag.kind === "sk" || drag.kind === "cu" || drag.kind === "pn" || drag.kind === "lat"); } catch (e) {}
    var editKey = dragging ? frameMemo.editKey : editSig(ch);
    if (frameMemo.fr && frameMemo.paramKey === paramKey && (dragging || frameMemo.editKey === editKey)) return frameMemo.fr;
    framing++;
    try {
      var g = plainEditorGlyph(ch);
      if (!g || !g.cs || !g.cs.length) return null;
      var polys = polysOfCs(g.cs);
      if (!polys.length) return null;
      var before = bbox(polys);
      var fx = {};
      FX.forEach(function (f) { fx[f.id] = p[f.id] !== 0; });
      var seedG = hash(S.seed, baseCh(ch).codePointAt(0) || 0);
      var rec = {};
      var warped = warpLetter(clone(polys), p, fx, seedG, !!S.perLetter, rec);
      var bb = bbox(warped);
      var shift = edgeShift(before, bb, fx.spikes);
      var fr = { p: p, fx: fx, seedG: seedG, jit: rec.jit || null, field: rec.field || null, slice: rec.slice || null, shift: shift,
        ink: fx.pix && p.pix > 0 && warped.length ? warped : null, cell: cellOf(p.pix) };
      frameMemo = { paramKey: paramKey, editKey: editKey, fr: fr };
      return fr;
    } catch (e) {
      return null;
    } finally {
      framing--;
    }
  }
  function fieldForward(x, y, fr) {
    var p = fr.p;
    var sx = p.sx / 100, sy = p.sy / 100, tn = Math.tan((-p.slant * Math.PI) / 180);
    x *= sx;
    y *= sy;
    x += y * tn;
    if (fr.jit) {
      var ddx = x - fr.jit.cx0, ddy = y - fr.jit.cy0;
      x = fr.jit.cx0 + ddx * fr.jit.cc - ddy * fr.jit.ss;
      y = fr.jit.cy0 + ddx * fr.jit.ss + ddy * fr.jit.cc;
    }
    var F = fr.field;
    if (!F) return [x, y];
    var cx = F.cx, cy = F.cy, Rbase = F.Rbase, ox = F.ox, oy = F.oy, R, dx, dy, r;
    if (fr.fx.twist) {
      R = (Rbase * p.twistR) / 100;
      var th = (p.twist / 100) * 1.4;
      dx = x - cx;
      dy = y - cy;
      r = Math.hypot(dx, dy);
      if (r < R) {
        var f = 1 - r / R, aa = th * f * f, cc = Math.cos(aa), ss = Math.sin(aa);
        x = cx + dx * cc - dy * ss;
        y = cy + dx * ss + dy * cc;
      }
    }
    if (fr.fx.lens) {
      R = (Rbase * p.lensR) / 100;
      var kk = (p.lens / 100) * 0.6;
      dx = x - cx;
      dy = y - cy;
      r = Math.hypot(dx, dy);
      if (r < R && r >= 1e-6) {
        var t = r / R, ff = 1 + kk * (1 - t * t);
        x = cx + dx * ff;
        y = cy + dy * ff;
      }
    }
    if (fr.fx.wave) {
      var A = (p.wave / 100) * 70, Lw = p.waveL, angW = (p.waveD * Math.PI) / 180;
      var tx = Math.cos(angW), ty = Math.sin(angW), phi = rnd(fr.seedG, 11) * 6.283;
      var u = (x - ox) * tx + (y - oy) * ty;
      var d = A * Math.sin(6.2832 * (u / Lw) + phi);
      x += -ty * d;
      y += tx * d;
    }
    if (fr.fx.noise) {
      A = (p.noise / 100) * 45;
      var Sc = p.noiseS, s1 = hash(fr.seedG, 21), s2 = hash(fr.seedG, 22);
      var nu = (x - ox) / Sc, nv = (y - oy) / Sc;
      x += A * vnoise(nu, nv, s1);
      y += A * vnoise(nu, nv, s2);
    }
    return [x, y];
  }
  function sliceShift(y, sl) {
    var N = sl.N, yA = sl.yA, h = sl.h;
    for (var k = 0; k < N; k++) {
      var y0 = k === 0 ? -Infinity : yA + k * h;
      var y1 = k === N - 1 ? Infinity : yA + (k + 1) * h;
      if (y >= y0 && y < y1) return sl.sh[k] || 0;
    }
    return 0;
  }
  function mapFont(x, y, fr) {
    var q = fieldForward(x, y, fr);
    x = q[0];
    y = q[1];
    if (fr.slice) x += sliceShift(y, fr.slice);
    x += fr.shift || 0;
    return [x, y];
  }
  function inkInside(polys, x, y) {
    var w = 0;
    for (var pi = 0; pi < polys.length; pi++) {
      var P = polys[pi];
      for (var i = 0; i < P.length; i++) {
        var a = P[i], b = P[(i + 1) % P.length];
        if ((a[1] <= y) !== (b[1] <= y) && a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) > x) w += b[1] > a[1] ? 1 : -1;
      }
    }
    return w !== 0;
  }
  function pullInk(q, fr) {
    if (!fr || !fr.ink) return q;
    var x = q[0] - (fr.shift || 0), y = q[1];
    if (inkInside(fr.ink, x, y)) return q;
    var best = 1e18, bx = x, by = y;
    for (var pi = 0; pi < fr.ink.length; pi++) {
      var P = fr.ink[pi];
      for (var i = 0; i < P.length; i++) {
        var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
        var t = l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var cx = a[0] + t * dx, cy = a[1] + t * dy, d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
        if (d < best) { best = d; bx = cx; by = cy; }
      }
    }
    var dist = Math.sqrt(best);
    if (!(dist > 2) || dist > fr.cell * 1.5) return q;
    var nudge = Math.min(6, fr.cell / 8);
    return [bx + ((bx - x) / dist) * nudge + (fr.shift || 0), by + ((by - y) / dist) * nudge];
  }
  var pullMemo = { d: null, fr: null, map: null };
  function pullOffsets(d, fr, base) {
    if (!d) return null;
    if (pullMemo.d === d && pullMemo.fr === fr) return pullMemo.map;
    var map = {};
    function offOf(x, y) {
      var pre = toW.apply(null, base.s(x, y)), q0 = mapFont(pre[0], pre[1], fr), q1 = pullInk(q0, fr);
      return [q1[0] - q0[0], q1[1] - q0[1]];
    }
    function reg(pt, off) { map[pt.x + "," + pt.y] = off; }
    d.disp.forEach(function (st) {
      if (st.dot) { reg(st, offOf(st.x, st.y)); return; }
      (st.nodes || []).forEach(function (n) {
        var o = offOf(n.x, n.y);
        reg(n, o);
        if (n.a) reg(n.a, o);
        if (n.b) reg(n.b, o);
      });
    });
    pullMemo = { d: d, fr: fr, map: map };
    return map;
  }
  function unmapFont(x, y, fr) {
    x -= fr.shift || 0;
    if (fr.slice) x -= sliceShift(y, fr.slice);
    var p = fr.p;
    var sx = p.sx / 100 || 1, sy = p.sy / 100 || 1, tn = Math.tan((-p.slant * Math.PI) / 180);
    var px = (x - y * tn) / sx, py = y / sy;
    for (var it = 0; it < 14; it++) {
      var f = fieldForward(px, py, fr);
      var ex = f[0] - x, ey = f[1] - y;
      if (ex * ex + ey * ey < 0.04) return [px, py];
      var eps = 0.5;
      var fx = fieldForward(px + eps, py, fr);
      var fy = fieldForward(px, py + eps, fr);
      var j00 = (fx[0] - f[0]) / eps, j01 = (fy[0] - f[0]) / eps;
      var j10 = (fx[1] - f[1]) / eps, j11 = (fy[1] - f[1]) / eps;
      var det = j00 * j11 - j01 * j10;
      if (Math.abs(det) < 1e-8) break;
      var stepx = (j11 * ex - j01 * ey) / det;
      var stepy = (-j10 * ex + j00 * ey) / det;
      var step = Math.hypot(stepx, stepy);
      if (step > 400) { stepx *= 400 / step; stepy *= 400 / step; }
      px -= stepx;
      py -= stepy;
    }
    return [px, py];
  }
  function pathBent(fr) {
    return !!(fr && (fr.jit || fr.fx.twist || fr.fx.lens || fr.fx.wave || fr.fx.noise || fr.fx.slice));
  }
  function bezPoint(P, t) {
    var u = 1 - t;
    return [
      u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
      u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1],
    ];
  }
  function guidePair() {
    var g = null;
    try { if (typeof rawGlyph === "function") g = rawGlyph(); } catch (e) {}
    return { fx: g && g.fx, fy: g && g.fy };
  }
  function guideFwd(x, y, G) {
    return [G.fx && G.fx.active ? G.fx.f(x) : x, G.fy && G.fy.active ? G.fy.f(y) : y];
  }
  function guideBack(x, y, G) {
    return [G.fx && G.fx.active ? G.fx.inv(x) : x, G.fy && G.fy.active ? G.fy.inv(y) : y];
  }
  function editGlyph(ch) {
    if (typeof window.getFinal !== "function") return null;
    plainDepth++;
    try {
      var ES = editorS();
      return window.getFinal(ch, (ES && ES.style) || "regular", { warp: false, slant: false, subdiv: false, keepOff: true, rough: false, union: false });
    } catch (e) {
      return null;
    } finally {
      plainDepth--;
    }
  }
  function drawMappedPoints(c, raw) {
    var ES = editorS();
    var fr = frameFor(ES && ES.sel);
    var g = ES && editGlyph(ES.sel);
    if (!fr || !g) return;
    var acc = css("--sel");
    if (typeof latActive === "function" && latActive(cur().lat)) {
      var fin = finalGlyph(ES.sel, cur(), ES.edits, { slant: false });
      if (fin) { c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1; c.stroke(pathOf(fin.cs, toS)); }
    }
    var on = raw.cs.filter(function (q) { return !q.off; });
    var U = getFinal(ES.sel, ES.style, { warp: false, slant: false, subdiv: false, rough: false });
    var Pth = pathOf(U ? U.cs : on, toS);
    c.fillStyle = css("--glyph-fill");
    c.fill(Pth, "nonzero");
    c.strokeStyle = acc;
    c.lineWidth = 1.5;
    c.stroke(Pth);
    on.forEach(function (cn) {
      if (cn.op === "sub") return;
      c.strokeStyle = "rgba(0,0,0,.18)";
      c.lineWidth = 1;
      c.stroke(pathOf([cn], toS));
    });
    raw.cs.forEach(function (cn) {
      if (!cn.off) return;
      c.setLineDash([3, 4]);
      c.strokeStyle = "rgba(0,0,0,.3)";
      c.lineWidth = 1;
      c.stroke(pathOf([cn], toS));
      c.setLineDash([]);
    });
    if (ES.hover != null && raw.cs[ES.hover]) {
      c.strokeStyle = "#000";
      c.lineWidth = 2.4;
      c.stroke(pathOf([raw.cs[ES.hover]], toS));
    }
    var MK = [];
    function okMk(x, y) {
      for (var i = 0; i < MK.length; i++) if (Math.abs(MK[i][0] - x) < 13 && Math.abs(MK[i][1] - y) < 13) return false;
      MK.push([x, y]);
      return true;
    }
    NODE_MARKS = MK;
    var items = [];
    g.cs.forEach(function (cn, ci) {
      if (cn.off || (cn.op === "sub" && !ES.parts)) return;
      cn.nodes.forEach(function (n, ni) {
        var sel = ES.node && !ES.node.lat && ES.node.ci === ci && ES.node.ni === ni;
        var q = mapFont(n.x, n.y, fr);
        items.push({ n: n, ci: ci, ni: ni, sel: sel, p: toS(q[0], q[1]) });
      });
    });
    var shown = new Set();
    items.filter(function (it) { return it.sel; }).forEach(function (it) { MK.push(it.p); shown.add(it); });
    items.filter(function (it) { return !it.sel; }).forEach(function (it) { if (okMk(it.p[0], it.p[1])) shown.add(it); });
    items.forEach(function (it) {
      var n = it.n, sel = it.sel, ax = it.p[0], ay = it.p[1], part;
      for (var pi = 0; pi < 2; pi++) {
        part = pi ? "b" : "a";
        var hd = n[part];
        if (!hd || near1(hd, n)) continue;
        var hq = mapFont(hd.x, hd.y, fr);
        var xy = toS(hq[0], hq[1]);
        var hs = sel && ES.node.part === part;
        if (hs) MK.push(xy);
        else if (!okMk(xy[0], xy[1])) continue;
        c.strokeStyle = sel ? acc : "rgba(0,0,0,.35)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(xy[0], xy[1]);
        c.stroke();
        c.fillStyle = hs ? acc : "#fff";
        c.strokeStyle = hs ? acc : "#000";
        c.beginPath();
        c.arc(xy[0], xy[1], 3.6, 0, 7);
        c.fill();
        c.stroke();
      }
      if (!shown.has(it)) return;
      var ss = sel && ES.node.part === "p";
      c.fillStyle = ss ? acc : "#000";
      c.fillRect(ax - 3.5, ay - 3.5, 7, 7);
      if (ss) { c.strokeStyle = acc; c.lineWidth = 1; c.strokeRect(ax - 6.5, ay - 6.5, 13, 13); }
    });
  }
  var SKEL_TIP = "Скелет есть у шрифтов на пере: «Линия», «Пропись», «Ренесса», «Устав» и «Ротунда»";
  var SKEL_TIP_OLD = "Скелет есть у шрифтов на пере — «Линия» и «Пропись»";
  function hookNodes() {
    if (typeof drawPoints === "function" && !drawPoints.__gtNodes) {
      var origPts = drawPoints;
      drawPoints = function (c, raw) {
        var ES = editorS();
        if (!ES || ES.mode !== "points" || ES.parts || !frameFor(ES.sel) || !raw) return origPts(c, raw);
        drawMappedPoints(c, raw);
      };
      drawPoints.__gtNodes = true;
    }
    if (typeof hitPoints === "function" && !hitPoints.__gtNodes) {
      var origHit = hitPoints;
      hitPoints = function (sx, sy) {
        var ES = editorS();
        var fr = ES && frameFor(ES.sel);
        if (!ES || ES.mode !== "points" || !fr) return origHit(sx, sy);
        var g = editGlyph(ES.sel);
        if (!g) return origHit(sx, sy);
        var best = null, bd = 11;
        g.cs.forEach(function (cn, ci) {
          if (cn.off || (cn.op === "sub" && !ES.parts)) return;
          cn.nodes.forEach(function (n, ni) {
            var part, hd, q, s, d;
            for (var pi = 0; pi < 2; pi++) {
              part = pi ? "b" : "a";
              hd = n[part];
              if (!hd || near1(hd, n)) continue;
              q = mapFont(hd.x, hd.y, fr);
              s = toS(q[0], q[1]);
              d = Math.hypot(s[0] - sx, s[1] - sy);
              if (d < bd - 1) { bd = d + 1; best = { ci: ci, ni: ni, part: part }; }
            }
            q = mapFont(n.x, n.y, fr);
            s = toS(q[0], q[1]);
            d = Math.hypot(s[0] - sx, s[1] - sy);
            if (d < bd) { bd = d; best = { ci: ci, ni: ni, part: "p" }; }
          });
        });
        return best;
      };
      hitPoints.__gtNodes = true;
    }
    if (typeof nodePos === "function" && !nodePos.__gtNodes) {
      var origPos = nodePos;
      nodePos = function (hit) {
        var ES = editorS();
        var fr = ES && frameFor(ES.sel);
        if (!fr) return origPos(hit);
        var g = editGlyph(ES.sel);
        var n = g && g.cs[hit.ci] && g.cs[hit.ci].nodes[hit.ni];
        if (!n) return origPos(hit);
        var src = hit.part === "p" ? n : (n[hit.part] || n);
        var q = mapFont(src.x, src.y, fr);
        return { x: q[0], y: q[1] };
      };
      nodePos.__gtNodes = true;
    }
    if (typeof setNodeDisplay === "function" && !setNodeDisplay.__gtNodes) {
      var origSet = setNodeDisplay;
      setNodeDisplay = function (hit, tx, ty) {
        var ES = editorS();
        var fr = ES && frameFor(ES.sel);
        if (fr) {
          var pre = unmapFont(tx, ty, fr);
          var g = editGlyph(ES.sel);
          var n = g && g.cs[hit.ci] && g.cs[hit.ci].nodes[hit.ni];
          if (n) {
            var src = hit.part === "p" ? n : (n[hit.part] || n);
            if (Math.hypot(pre[0] - src.x, pre[1] - src.y) < 0.4) { tx = src.x; ty = src.y; }
            else { tx = pre[0]; ty = pre[1]; }
          } else { tx = pre[0]; ty = pre[1]; }
        }
        return origSet(hit, tx, ty);
      };
      setNodeDisplay.__gtNodes = true;
    }
    if (typeof toast === "function" && !toast.__gtSkel) {
      var origToast = toast;
      toast = function (m) {
        if (m === SKEL_TIP_OLD) m = SKEL_TIP;
        return origToast(m);
      };
      toast.__gtSkel = true;
    }
    if (typeof syncPanel === "function" && !syncPanel.__gtSkelTip) {
      var origSync = syncPanel;
      syncPanel = function () {
        var result = origSync.apply(this, arguments);
        var b = document.querySelector("[data-mode=skel]");
        if (b && b.title === SKEL_TIP_OLD) b.title = SKEL_TIP;
        return result;
      };
      syncPanel.__gtSkelTip = true;
    }
  }
  function hookSkeleton() {
    if (typeof skMap === "function" && !skMap.__gtWarp) {
      var origMap = skMap;
      skMap = function () {
        var base = origMap();
        var ch = edCh();
        var fr = frameFor(ch);
        if (!fr || typeof toS !== "function" || typeof toW !== "function") return base;
        var pull = null;
        if (fr.ink) {
          try { pull = pullOffsets(skData(), fr, base); } catch (e) { pull = null; }
        }
        return {
          s: function (x, y) {
            var pre = toW.apply(null, base.s(x, y));
            var q = mapFont(pre[0], pre[1], fr);
            var off = pull && pull[x + "," + y];
            return off ? toS(q[0] + off[0], q[1] + off[1]) : toS(q[0], q[1]);
          },
          inv: function (sx, sy) {
            var font = toW(sx, sy);
            var pre = unmapFont(font[0], font[1], fr);
            var scr = toS(pre[0], pre[1]);
            return base.inv(scr[0], scr[1]);
          },
        };
      };
      skMap.__gtWarp = true;
    }
    if (typeof skStrokePath === "function" && !skStrokePath.__gtWarp) {
      var origStroke = skStrokePath;
      skStrokePath = function (st, f) {
        var fr = typeof S !== "undefined" ? frameFor(edCh()) : null;
        if (!pathBent(fr) || !st || !st.nodes || st.nodes.length < 2 || typeof skSeg !== "function") return origStroke(st, f);
        var P = new Path2D(), ns = st.nodes, n = ns.length, m = st.closed ? n : n - 1, first = true;
        for (var i = 0; i < m; i++) {
          var seg = skSeg(st, i);
          var len = Math.hypot(seg[3][0] - seg[0][0], seg[3][1] - seg[0][1]);
          var steps = Math.max(4, Math.min(36, Math.ceil(len / 16)));
          for (var k = 0; k <= steps; k++) {
            if (k === 0 && i > 0) continue;
            var xy = bezPoint(seg, k / steps);
            var q = f(xy[0], xy[1]);
            if (first) { P.moveTo(q[0], q[1]); first = false; }
            else P.lineTo(q[0], q[1]);
          }
        }
        if (st.closed) P.closePath();
        return P;
      };
      skStrokePath.__gtWarp = true;
    }
    if (typeof skDirAt === "function" && !skDirAt.__gtWarp) {
      var origDir = skDirAt;
      skDirAt = function (st, i, t, f) {
        var fr = typeof S !== "undefined" ? frameFor(edCh()) : null;
        if (!pathBent(fr) || typeof skSeg !== "function") return origDir(st, i, t, f);
        var seg = skSeg(st, i);
        var a = bezPoint(seg, Math.max(0, t - 0.02));
        var b = bezPoint(seg, Math.min(1, t + 0.02));
        var c = bezPoint(seg, t);
        var pa = f(a[0], a[1]), pb = f(b[0], b[1]), pc = f(c[0], c[1]);
        var dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = Math.hypot(dx, dy) || 1;
        return [pc, [dx / l, dy / l]];
      };
      skDirAt.__gtWarp = true;
    }
    if (typeof skHitSeg === "function" && !skHitSeg.__gtWarp) {
      var origHit = skHitSeg;
      skHitSeg = function (sx, sy) {
        var fr = typeof S !== "undefined" ? frameFor(edCh()) : null;
        if (!pathBent(fr) || typeof skData !== "function" || typeof skSeg !== "function") return origHit(sx, sy);
        var d = skData();
        if (!d) return null;
        var f = skMap().s, best = null, bd = (typeof skR === "function" ? skR() : 11) + 2;
        d.disp.forEach(function (st, si) {
          if (st.dot) return;
          var n = st.nodes.length, m = st.closed ? n : n - 1;
          for (var i = 0; i < m; i++) {
            var seg = skSeg(st, i);
            for (var k = 1; k < 28; k++) {
              var t = k / 28, xy = bezPoint(seg, t), q = f(xy[0], xy[1]);
              var dd = Math.hypot(q[0] - sx, q[1] - sy);
              if (dd < bd) { bd = dd; best = { si: si, i: i, t: t }; }
            }
          }
        });
        return best;
      };
      skHitSeg.__gtWarp = true;
    }
    if (typeof drawGrid === "function" && !drawGrid.__gtWarp && typeof gridPoint === "function" && typeof ffdPoint === "function") {
      var origGrid = drawGrid;
      drawGrid = function (c) {
        var fr = typeof S !== "undefined" ? frameFor(edCh()) : null;
        if (!fr) return origGrid(c);
        var st = cur(), l = st.lat, w = V.w, acc = css("--sel");
        var ES = editorS();
        var U = getFinal(edCh(), (ES && ES.style) || "regular", { warp: false, slant: false, subdiv: false, rough: false });
        if (U) {
          var Pth = pathOf(U.cs, toS);
          c.fillStyle = css("--glyph-fill");
          c.fill(Pth, "nonzero");
          c.strokeStyle = acc;
          c.lineWidth = 1.5;
          c.stroke(Pth);
        }
        var G = guidePair();
        function mapS(x, y) {
          var p = guideFwd(x, y, G);
          var q = mapFont(p[0], p[1], fr);
          return toS(q[0], q[1]);
        }
        c.strokeStyle = "rgba(252,71,60,.28)";
        c.lineWidth = 1;
        var M = 8, SEG = 24, a, k, q, s;
        for (a = 0; a <= M; a++) {
          c.beginPath();
          for (k = 0; k <= SEG; k++) {
            q = ffdPoint(l, w, a / M * w, BOX_Y0 + k / SEG * BOX_H);
            s = mapS(q[0], q[1]);
            if (k) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]);
          }
          c.stroke();
          c.beginPath();
          for (k = 0; k <= SEG; k++) {
            q = ffdPoint(l, w, k / SEG * w, BOX_Y0 + a / M * BOX_H);
            s = mapS(q[0], q[1]);
            if (k) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]);
          }
          c.stroke();
        }
        c.strokeStyle = "rgba(0,0,0,.35)";
        var i, j, g;
        for (i = 0; i < LAT_N; i++) {
          c.beginPath();
          for (j = 0; j < LAT_N; j++) { g = gridPoint(i, j, l, w); s = mapS(g.x, g.y); if (j) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
          c.stroke();
          c.beginPath();
          for (j = 0; j < LAT_N; j++) { g = gridPoint(j, i, l, w); s = mapS(g.x, g.y); if (j) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
          c.stroke();
        }
        for (i = 0; i < LAT_N; i++) for (j = 0; j < LAT_N; j++) {
          g = gridPoint(i, j, l, w);
          s = mapS(g.x, g.y);
          var on = ES.node && ES.node.lat && ES.node.i === i && ES.node.j === j;
          var moved = Math.abs(l.dx[i][j]) > 1e-4 || Math.abs(l.dy[i][j]) > 1e-4;
          c.fillStyle = (on || moved) ? acc : "#fff";
          c.strokeStyle = on ? acc : "#000";
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(s[0], s[1], 5, 0, 7);
          c.fill();
          c.stroke();
        }
      };
      drawGrid.__gtWarp = true;
    }
    if (typeof hitGrid === "function" && !hitGrid.__gtWarp && typeof gridPoint === "function") {
      var origGridHit = hitGrid;
      hitGrid = function (sx, sy) {
        var fr = typeof S !== "undefined" ? frameFor(edCh()) : null;
        if (!fr) return origGridHit(sx, sy);
        var l = cur().lat, best = null, bd = 13, G = guidePair();
        for (var i = 0; i < LAT_N; i++) for (var j = 0; j < LAT_N; j++) {
          var g = gridPoint(i, j, l, V.w);
          var p0 = guideFwd(g.x, g.y, G);
          var q = mapFont(p0[0], p0[1], fr);
          var s = toS(q[0], q[1]);
          var d = Math.hypot(s[0] - sx, s[1] - sy);
          if (d < bd) { bd = d; best = { lat: true, i: i, j: j }; }
        }
        return best;
      };
      hitGrid.__gtWarp = true;
    }
    if (typeof onMove === "function" && !onMove.__gtLat) {
      var origMove = onMove;
      onMove = function (e) {
        if (typeof drag !== "undefined" && drag && drag.kind === "lat") {
          var fr = frameFor(edCh());
          if (fr) {
            var xy = pt(e), w = toW(xy[0], xy[1]), back = unmapFont(w[0], w[1], fr), pre = guideBack(back[0], back[1], guidePair());
            var l = cur().lat, g = gridPoint(drag.i, drag.j, l, V.w);
            var dx = (pre[0] - g.rx) / V.w, dy = (pre[1] - g.ry) / BOX_H;
            if (e.shiftKey) { if (Math.abs(dx * V.w) > Math.abs(dy * BOX_H)) dy = 0; else dx = 0; }
            l.dx[drag.i][drag.j] = Math.max(-0.12, Math.min(0.12, dx));
            l.dy[drag.i][drag.j] = Math.max(-0.08, Math.min(0.08, dy));
            bump();
            syncNodeInfo();
            return;
          }
        }
        return origMove(e);
      };
      onMove.__gtLat = true;
    }
  }

  var bakeDepth = 0;
  var plainDepth = 0;
  var viewNest = 0;
  function warpView(g, ch) {
    if (!g || !g.cs || !g.cs.length || !distortActive() || bakeDepth || plainDepth) return g;
    try {
      var baked = bakeGlyphCs(g.cs, g.adv, g.ch || ch);
      if (!baked) return g;
      var copy = {};
      for (var k in g) copy[k] = g[k];
      copy.cs = baked.cs;
      copy.adv = baked.adv;
      return copy;
    } catch (e) {
      return g;
    }
  }
  var impSeen = -1;
  function syncImpCache() {
    try {
      if (typeof IMP === "undefined" || !IMP || IMP.ver == null || IMP.ver === impSeen) return;
      impSeen = IMP.ver;
      if (typeof GCACHE !== "undefined" && GCACHE && GCACHE.clear) GCACHE.clear();
      if (typeof cache !== "undefined" && cache && cache.clear) cache.clear();
    } catch (e) {}
  }
  function wrapView(name) {
    var orig = window[name];
    if (typeof orig !== "function" || orig.__gtView) return;
    var fn = function (ch) {
      syncImpCache();
      var nested = viewNest > 0, g;
      viewNest++;
      try { g = orig.apply(this, arguments); }
      finally { viewNest--; }
      return nested ? g : warpView(g, ch);
    };
    fn.__gtView = true;
    window[name] = fn;
  }
  function refreshView() {
    try { if (typeof window.schedule === "function") window.schedule(); } catch (e) {}
    try { if (window.HEAT && window.HEAT.refresh) window.HEAT.refresh(); } catch (e) {}
  }
  function plainGlyph(ch, key) {
    plainDepth++;
    try { return window.gfSmart(ch, key || "regular"); }
    catch (e) { return null; }
    finally { plainDepth--; }
  }
  function bboxPolys(polys) {
    var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, n = 0;
    for (var i = 0; i < polys.length; i++) {
      var P = polys[i];
      for (var j = 0; j < P.length; j++) {
        var x = P[j][0], y = P[j][1];
        if (x !== x || y !== y) continue;
        if (x < minx) minx = x;
        if (y < miny) miny = y;
        if (x > maxx) maxx = x;
        if (y > maxy) maxy = y;
        n++;
      }
    }
    return n ? [minx, miny, maxx, maxy] : null;
  }
  function rasterPolys(polys, box, N) {
    var bits = new Uint8Array(N * N);
    var x0 = box[0], y0 = box[1], sx = (box[2] - box[0]) / N, sy = (box[3] - box[1]) / N;
    if (!(sx > 0) || !(sy > 0)) return bits;
    for (var row = 0; row < N; row++) {
      var y = y0 + (row + 0.5) * sy, xs = [];
      for (var pi = 0; pi < polys.length; pi++) {
        var P = polys[pi], L = P.length;
        for (var i = 0; i < L; i++) {
          var p = P[i], q = P[(i + 1) % L];
          if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) {
            var t = (y - p[1]) / (q[1] - p[1]);
            xs.push(p[0] + t * (q[0] - p[0]));
          }
        }
      }
      xs.sort(function (u, v) { return u - v; });
      for (var k = 0; k + 1 < xs.length; k += 2) {
        var c0 = Math.floor((xs[k] - x0) / sx), c1 = Math.ceil((xs[k + 1] - x0) / sx);
        if (c0 < 0) c0 = 0;
        if (c1 > N) c1 = N;
        for (var c = c0; c < c1; c++) bits[row * N + c] = 1;
      }
    }
    return bits;
  }
  function shapeDelta(plain, warp) {
    if (!plain || !plain.cs || !warp || !warp.cs) return null;
    var pw, ww;
    try { pw = polysOfCs(plain.cs); ww = polysOfCs(warp.cs); }
    catch (e) { return null; }
    if (!pw.length || !ww.length) return null;
    var box = bboxPolys(pw.concat(ww));
    if (!box) return null;
    var pad = Math.max(4, ((box[2] - box[0]) + (box[3] - box[1])) * 0.02);
    box = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
    var N = 24, a = rasterPolys(pw, box, N), b = rasterPolys(ww, box, N);
    var diff = 0, uni = 0, ia = 0, ib = 0;
    for (var i = 0; i < a.length; i++) {
      if (a[i]) ia++;
      if (b[i]) ib++;
      if (a[i] || b[i]) uni++;
      if (!a[i] !== !b[i]) diff++;
    }
    if (!uni || !ia) return null;
    return { xor: diff / uni, net: (ib - ia) / ia };
  }
  function xSpan(g) {
    var min = 1e9, max = -1e9;
    if (!g || !g.cs) return null;
    for (var ci = 0; ci < g.cs.length; ci++) {
      var n = g.cs[ci].nodes;
      if (!n) continue;
      for (var i = 0; i < n.length; i++) {
        if (n[i].x < min) min = n[i].x;
        if (n[i].x > max) max = n[i].x;
      }
    }
    if (!(max > min)) return null;
    return { min: min, max: max, adv: g.adv || 0 };
  }
  function gapOf(a, b) {
    if (!a || !b) return NaN;
    return a.adv + b.min - a.max;
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function median(arr) {
    if (!arr.length) return 0;
    var s = arr.slice().sort(function (x, y) { return x - y; });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function letterish(ch) { return typeof ch === "string" && /[\p{L}\p{N}]/u.test(ch); }
  function clsOf(ch) {
    if (/\p{Lu}/u.test(ch)) return "u";
    if (/\p{Ll}/u.test(ch)) return "l";
    if (/\p{Nd}/u.test(ch)) return "d";
    return "p";
  }
  function heatBefore(items) {
    if (!distortActive() || !items || !items.length) return;
    var cache = {};
    function pair(ch, key) {
      var id = (key || "") + "|" + ch;
      if (cache[id]) return cache[id];
      var w = window.gfSmart(ch, key);
      var p = plainGlyph(ch, key);
      cache[id] = { w: w, p: p, sw: xSpan(w), sp: xSpan(p) };
      return cache[id];
    }
    var tones = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.t !== "tone" || !letterish(it.ch)) continue;
      var g = pair(it.gn || it.ch, it.key);
      var sh = shapeDelta(g.p, g.w);
      if (!sh) continue;
      tones.push({ it: it, xor: sh.xor, net: sh.net, cls: clsOf(it.ch) });
    }
    var byCls = {};
    for (i = 0; i < tones.length; i++) {
      var ck = tones[i].cls;
      if (!byCls[ck]) byCls[ck] = [];
      byCls[ck].push(tones[i]);
    }
    for (i = 0; i < tones.length; i++) {
      var t = tones[i];
      var pool = byCls[t.cls] && byCls[t.cls].length >= 3 ? byCls[t.cls] : tones;
      var mx = median(pool.map(function (x) { return x.xor; }));
      var mn = median(pool.map(function (x) { return x.net; }));
      var dx = t.xor - mx, dn = t.net - mn;
      var mag = Math.max(Math.abs(dn), Math.abs(dx) > 0.06 ? Math.abs(dx) : 0);
      var sev = clamp01((mag - 0.07) / 0.18);
      if (sev > t.it.sev) {
        t.it.sev = sev;
        t.it.dev = Math.abs(dn) >= Math.abs(dx) ? dn : dx;
        t.it.warp = true;
        t.it.shape = Math.abs(dn) < 0.06;
      }
    }
    var pairs = [];
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.t !== "pair" || !letterish(it.a) || !letterish(it.b)) continue;
      var A = pair(it.gnA || it.a, it.key), B = pair(it.gnB || it.b, it.key);
      var gw = gapOf(A.sw, B.sw), gp = gapOf(A.sp, B.sp);
      if (!(gp > 20) || !(gw > 0)) continue;
      pairs.push({ it: it, d: gw / gp - 1 });
    }
    var mid = median(pairs.map(function (x) { return x.d; }));
    for (i = 0; i < pairs.length; i++) {
      var dev = pairs[i].d - mid;
      var sevP = clamp01((Math.abs(dev) - 0.05) / 0.18);
      if (sevP > pairs[i].it.sev) { pairs[i].it.sev = sevP; pairs[i].it.dev = dev; pairs[i].it.warp = true; }
    }
  }
  function hookHeat() {
    if (!window.HEAT || typeof window.HEAT.analyze !== "function" || window.HEAT.analyze.__gtDistort) return;
    var orig = window.HEAT.analyze;
    var analyze = function () {
      var res = orig.apply(this, arguments);
      if (!distortActive() || !res || !res.items || typeof window.HEAT.summarize !== "function") return res;
      try { heatBefore(res.items); } catch (e) { return res; }
      var again = window.HEAT.summarize(res.items, res.lines, res.refs);
      var hidden = [];
      for (var hi = 0; hi < again.items.length; hi++) {
        var hit = again.items[hi];
        if (hit.warp && hit.intended) { hit.intended = false; hidden.push(hit); }
      }
      if (hidden.length && again.score != null) {
        var mean = 0;
        for (hi = 0; hi < hidden.length; hi++) mean += hidden[hi].sev;
        mean /= hidden.length;
        var pen = 22 * mean;
        var lim = Math.min(hidden.length, 8);
        for (hi = 0; hi < lim; hi++) pen += 6 * Math.pow(hidden[hi].sev, 1.2);
        again.score = Math.max(0, Math.min(100, Math.round(again.score - pen)));
      }
      again.ms = res.ms;
      if (res.sc) again.sc = res.sc;
      return again;
    };
    analyze.__gtDistort = true;
    window.HEAT.analyze = analyze;
    if (typeof window.HEAT.text !== "function" || window.HEAT.text.__gtDistort) return;
    var origText = window.HEAT.text;
    var text = function (it) {
      if (it && it.warp) {
        var pc = Math.round(Math.abs(it.dev || 0) * 100);
        if (it.t === "tone" && it.shape) return { h: "«" + it.ch + "»", p: "искажение изменило рисунок знака." };
        if (it.t === "tone") return { h: "«" + it.ch + "»", p: "искажение сделало знак на " + pc + "% " + (it.dev < 0 ? "светлее." : "темнее.") };
        if (it.t === "pair") return { h: (it.a || "") + (it.b || ""), p: "искажение сделало промежуток на " + pc + "% " + (it.dev < 0 ? "уже." : "шире.") };
      }
      return origText.apply(this, arguments);
    };
    text.__gtDistort = true;
    window.HEAT.text = text;
  }
  function installBake() {
    if (window.__GT_BAKE_INSTALLED) return;
    if (typeof window.finalGlyph !== "function" || typeof window.buildTTF !== "function") return;
    window.__GT_BAKE_INSTALLED = true;
    var origFG = window.finalGlyph;
    window.finalGlyph = function (ch, st, edits, opt) {
      var fg = origFG.apply(this, arguments);
      if (!bakeDepth || !fg || !fg.cs || !fg.cs.length) return fg;
      try {
        var baked = bakeGlyphCs(fg.cs, fg.adv, fg.ch || ch);
        if (!baked) return fg;
        var copy = {};
        for (var k in fg) copy[k] = fg[k];
        copy.cs = baked.cs;
        copy.adv = baked.adv;
        return copy;
      } catch (err) {
        return fg;
      }
    };
    function wrap(name) {
      var orig = window[name];
      if (typeof orig !== "function" || orig.__gtBake) return;
      var fn = function () {
        var on = distortActive();
        if (on) bakeDepth++;
        var left = false;
        function leave() {
          if (left) return;
          left = true;
          if (on) bakeDepth--;
        }
        try {
          var args = arguments;
          if (name === "buildTTF" && on && args[1] && args[1].family && String(args[1].family).indexOf("Искаж") < 0) {
            args = [args[0], Object.assign({}, args[1], { family: args[1].family + " Искаж" }), args[2]];
          }
          var result = orig.apply(this, args);
          if (result && typeof result.then === "function") {
            return result.then(function (v) { leave(); return v; }, function (e) { leave(); throw e; });
          }
          leave();
          return result;
        } catch (e) {
          leave();
          throw e;
        }
      };
      fn.__gtBake = true;
      window[name] = fn;
    }
    wrap("buildTTF");
    wrap("buildVariableTTF");
    wrap("buildVariablePair");
    wrap("famBuildAll");
    wrapView("getFinal");
    wrapView("gfSmart");
    hookHeat();
    if (typeof window.autoKern === "function" && !window.autoKern.__gtPlain) {
      var origKern = window.autoKern;
      var kernFn = function () {
        plainDepth++;
        try { return origKern.apply(this, arguments); }
        finally { plainDepth--; }
      };
      kernFn.__gtPlain = true;
      window.autoKern = kernFn;
    }
    window.__GT_DISTORT_API = {
      active: distortActive,
      params: function () { return JSON.parse(JSON.stringify(S.p)); },
      snapshot: snapshot,
      set: function (partial, flags) {
        Object.assign(S.p, partial || {});
        if (flags && typeof flags.perLetter === "boolean") S.perLetter = flags.perLetter;
        if (flags && flags.letterP && typeof flags.letterP === "object") S.letterP = flags.letterP;
        syncSliders();
        scheduleSave();
        queueDraw();
        refreshView();
      },
      fontPoint: function (x, y, ch) {
        var fr = frameFor(ch || edCh());
        if (!fr) return [x, y];
        return mapFont(x, y, fr);
      },
      unfontPoint: function (x, y, ch) {
        var fr = frameFor(ch || edCh());
        if (!fr) return [x, y];
        return unmapFont(x, y, fr);
      },
    };
  }

  function syncArt() {
    var art = document.querySelector(".dst-art");
    if (!art) return;
    art.hidden = distortActive();
  }

  function undock() {
    var view = document.getElementById("view-distort");
    var side = document.querySelector(".dst-side");
    if (view && side && side.parentNode !== view) view.appendChild(side);
  }

  function dockIntoParams() {
    var params = document.getElementById("params");
    var side = document.querySelector(".dst-side");
    var btn = document.getElementById("rb-distort");
    if (btn) btn.remove();
    if (!params || !side || !params.querySelector(".grp:not(#gt-dst-grp)")) return;
    var grp = document.getElementById("gt-dst-grp");
    if (!grp) {
      grp = document.createElement("div");
      grp.id = "gt-dst-grp";
      grp.className = "grp shut";
      grp.innerHTML = '<h5>Искажение</h5><div class="gt-dst-body"></div>';
    }
    var body = grp.querySelector(".gt-dst-body");
    if (body && side.parentNode !== body) body.appendChild(side);
    if (grp.parentNode !== params || params.lastElementChild !== grp) params.appendChild(grp);
    if (ui.panel) ui.panel.hidden = true;
    open = true;
    syncArt();
  }

  function hookPanel() {
    if (typeof window.buildPanel !== "function" || window.buildPanel.__gtDock) return;
    var orig = window.buildPanel;
    var fn = function () {
      undock();
      var result = orig.apply(this, arguments);
      dockIntoParams();
      return result;
    };
    fn.__gtDock = true;
    window.buildPanel = fn;
  }

  function boot() {
    buildPanel();
    loadOut();
    installBake();
    restoreLocal();
    hookProject();
    hookPanel();
    hookSkeleton();
    hookNodes();
    var hookN = 0;
    var hookT = setInterval(function () {
      hookProject();
      hookPanel();
      hookSkeleton();
      hookNodes();
      dockIntoParams();
      hookN += 1;
      var proj = window.projectJSON && window.projectJSON.__gtDistort && window.applyProject && window.applyProject.__gtDistort;
      if (proj && document.getElementById("gt-dst-grp")) clearInterval(hookT);
      if (hookN > 40) clearInterval(hookT);
    }, 250);
    dockIntoParams();
    var obs = new MutationObserver(function () {
      dockIntoParams();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();