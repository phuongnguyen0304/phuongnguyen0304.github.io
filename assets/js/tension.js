// Animated uniaxial tension test (home page).
// - A 3D (oblique projection) specimen is pulled between two grips.
// - Every load drop of >= 0.3 MPa before the peak in window.TENSION_CURVE creates a
//   new crack; after the peak a single crack localizes and opens.
// - Crack openings add up to the real elongation (strain x gauge length).
// - The bar chart shows matrix stress at 8 stations along the gauge length.
// - Controls: play/pause, strain slider, drag the specimen or the curve to pull
//   left/right, and zoom (1x-8x) with panning and a millimetre scale bar.
(function () {
  var fig = document.querySelector("[data-tension]");
  if (!fig || !window.TENSION_CURVE) return;

  var NS = "http://www.w3.org/2000/svg";
  var CURVE = window.TENSION_CURVE;
  var XMAX = 24, SMAX = 10;                       // axis limits (%, MPa)
  var EMAX = Math.min(XMAX, CURVE[CURVE.length - 1][0]);
  var ipk = 0;
  CURVE.forEach(function (p, i) { if (p[1] > CURVE[ipk][1]) ipk = i; });
  var PEAK = CURVE[ipk];
  var DURATION = 12000;
  var GAUGE_MM = 80, NST = 8, ELL = 0.5;          // gauge length, stations, transfer length (mm)
  var q = function (k) { return fig.querySelector('[data-t="' + k + '"]'); };
  var el = function (tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var a in attrs) n.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(n);
    return n;
  };
  var seed = 4021;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // ---------- crack events from the curve ----------
  var cracks = [];
  for (var i = 1; i < CURVE.length - 1; i++) {
    if (i > ipk) break;
    if (CURVE[i + 1][1] <= CURVE[i][1] - 0.3 && CURVE[i][1] >= CURVE[i - 1][1]) cracks.push({ e: CURVE[i][0] });
  }
  var FIRST = cracks.length ? cracks[0].e : PEAK[0];
  var SCR = 0;                                     // first-cracking stress
  CURVE.forEach(function (p) { if (p[0] === FIRST) SCR = p[1]; });

  // ---------- geometry: JSCE dumbbell, 330 mm long (85 + 40 + 80 + 40 + 85), drawn to scale ----------
  var K = 2.5;                                            // drawing units per mm
  var END_MM = 85, TR_MM = 40, GRIP_MM = 65, W_END = 60, W_GAUGE = 30, T_MM = 13;
  // transition half-width profile [s, hw] (mm) from the gauge edge outwards, with the R = 25 mm fillet
  var PROF = [[0,15],[1.02,15.02],[2.03,15.08],[3.04,15.19],[4.05,15.33],[5.05,15.51],[6.04,15.74],[7.02,16.01],[7.99,16.31],[8.94,16.65],[9.88,17.04],[40,30]];
  var XL = 30, YC = 108;                                  // left end of the specimen, centre line
  var L = GAUGE_MM * K;                                   // gauge length in drawing units (200)
  var X0 = XL + (END_MM + TR_MM) * K;                     // gauge start
  var H = W_GAUGE * K, YT = YC - H / 2, YB = YC + H / 2;  // gauge section on the front face
  var DX = 12.5, DY = -10.5;                              // 13 mm thickness, oblique projection
  var NSEG = 16, FIB = 13;
  // crack positions: each new crack forms in the largest uncracked segment
  var posList = [];
  cracks.forEach(function (c) {
    var pts = [0].concat(posList.slice().sort(function (a, b) { return a - b; }), [L]);
    var best = 0;
    for (var k = 1; k < pts.length; k++) if (pts[k] - pts[k - 1] > pts[best + 1] - pts[best]) best = k - 1;
    var a = pts[best], b = pts[best + 1], gap = b - a;
    c.u = a + gap * (0.5 + (rnd() - 0.5) * 0.5);
    if (a === 0 && posList.length === 0) c.u = L * (0.35 + rnd() * 0.3);
    posList.push(c.u);
    // tortuous crack path: lateral offsets and local width factors along the height
    c.off = []; c.wf = []; var sum = 0, o = 0;
    for (var r = 0; r <= NSEG; r++) {
      o = Math.max(-1.6, Math.min(1.6, o + (rnd() - 0.5) * 1.1));
      c.off.push(o);
      var f = 0.55 + rnd() * 0.9; c.wf.push(f); sum += f;
    }
    c.wf = c.wf.map(function (f) { return f * (NSEG + 1) / sum; });
    c.toff = [0, (rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4, c.off[0]];
    // bridging fibers: height, inclination, rupture opening and failure mode
    c.fib = [];
    for (var m = 0; m < FIB; m++) {
      c.fib.push({
        y: YT + 2 + (H - 4) * (m + 0.15 + rnd() * 0.7) / FIB,
        tilt: (rnd() - 0.5) * 0.9,                       // vertical drift across the gap
        wr: 0.35 + 6 * Math.pow(rnd(), 1.6),             // opening at which it fails (drawing units)
        pull: rnd() < 0.3,                               // pull-out instead of rupture
        side: rnd() < 0.5 ? -1 : 1,
        curl: (rnd() - 0.5) * 2.2
      });
    }
  });
  var loc = cracks.length ? cracks[Math.floor(cracks.length * (0.35 + rnd() * 0.3))] : null;

  // ---------- build specimen ----------
  var spec = q("spec");
  var defs = el("defs", {}, spec);
  var gF = el("linearGradient", { id: "tsFrontGrad", gradientUnits: "userSpaceOnUse", x1: 0, y1: YC - (W_END / 2) * K, x2: 0, y2: YC + (W_END / 2) * K }, defs);
  el("stop", { offset: "0", "stop-color": "#E2DED7" }, gF); el("stop", { offset: "1", "stop-color": "#C7C2B9" }, gF);
  var gT = el("linearGradient", { id: "tsTopGrad", x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
  el("stop", { offset: "0", "stop-color": "#F0EDE8" }, gT); el("stop", { offset: "1", "stop-color": "#E2DED7" }, gT);
  var gG = el("linearGradient", { id: "tsGripGrad", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el("stop", { offset: "0", "stop-color": "#59605D" }, gG); el("stop", { offset: "0.5", "stop-color": "#3C4240" }, gG); el("stop", { offset: "1", "stop-color": "#2A2E2D" }, gG);
  var blur = el("filter", { id: "tsShadow", x: "-10%", y: "-50%", width: "120%", height: "200%" }, defs);
  el("feGaussianBlur", { stdDeviation: 5 }, blur);

  // outline of one rigid end + transition, as top-edge points from the outer end to the gauge
  function partTopEdge(dir) {                             // dir = -1 left part, +1 right part
    var xg = dir < 0 ? X0 : X0 + L, pts = [];
    pts.push([xg + dir * (END_MM + TR_MM) * K, YC - (W_END / 2) * K]);
    for (var i = PROF.length - 1; i >= 0; i--) pts.push([xg + dir * PROF[i][0] * K, YC - PROF[i][1] * K]);
    return pts;
  }
  function hwAt(sMm) {                                    // half-width (mm) at distance s from the gauge edge
    if (sMm >= TR_MM) return W_END / 2;
    for (var i = 1; i < PROF.length; i++) if (PROF[i][0] >= sMm) {
      var a = PROF[i - 1], b = PROF[i]; return a[1] + (b[1] - a[1]) * (sMm - a[0]) / (b[0] - a[0]);
    }
    return W_GAUGE / 2;
  }
  function buildPart(dir) {
    var g = el("g", {}, spec), te = partTopEdge(dir);
    var be = te.map(function (p) { return [p[0], 2 * YC - p[1]]; });
    var frontPts = te.concat(be.slice().reverse());
    if (dir > 0) frontPts = te.slice().reverse().concat(be);
    el("polygon", { class: "ts-front", fill: "url(#tsFrontGrad)", points: frontPts.map(function (p) { return p.join(","); }).join(" ") }, g);
    var topPts = te.concat(te.slice().reverse().map(function (p) { return [p[0] + DX, p[1] + DY]; }));
    el("polygon", { class: "ts-top", fill: "url(#tsTopGrad)", points: topPts.map(function (p) { return p.join(","); }).join(" ") }, g);
    // static texture on the rigid part
    var xg = dir < 0 ? X0 : X0 + L;
    for (var n = 0; n < 900; n++) {
      var sMm = rnd() * (END_MM + TR_MM), hw = hwAt(sMm) * K - 1, y = YC + (rnd() * 2 - 1) * hw;
      var pore = rnd() < 0.3;
      el("circle", { class: pore ? "ts-pore" : "ts-grain", cx: xg + dir * sMm * K, cy: y, r: pore ? 0.12 + rnd() * 0.35 : 0.15 + rnd() * 0.45 }, g);
    }
    var d = "M" + te.map(function (p) { return p.join(","); }).join(" L") + " M" + be.map(function (p) { return p.join(","); }).join(" L") +
      " M" + te.map(function (p) { return (p[0] + DX) + "," + (p[1] + DY); }).join(" L");
    el("path", { class: "ts-edge", d: d }, g);
    el("path", { class: "ts-highlight", d: "M" + te.map(function (p) { return p[0] + "," + (p[1] + 0.8); }).join(" L") }, g);
    return g;
  }

  var shadow = el("rect", { class: "ts-shadow", y: YC + (W_END / 2) * K + 16, height: 9, rx: 4.5, filter: "url(#tsShadow)" }, spec);
  buildPart(-1);
  var front = el("polygon", { class: "ts-front", fill: "url(#tsFrontGrad)" }, spec);
  var top = el("polygon", { class: "ts-top", fill: "url(#tsTopGrad)" }, spec);
  var grains = [];
  for (var gi = 0; gi < 700; gi++) {
    var pore = rnd() < 0.3;
    grains.push({ u: rnd() * L, n: el("circle", { class: pore ? "ts-pore" : "ts-grain", cy: YT + 1 + rnd() * (H - 2), r: pore ? 0.12 + rnd() * 0.3 : 0.15 + rnd() * 0.38 }, spec) });
  }
  var crackEls = cracks.map(function (c) {
    var g = el("g", { class: "ts-crack-g" }, spec);
    return {
      front: el("polygon", { class: "ts-crack" }, g),
      top: el("polygon", { class: "ts-crack" }, g),
      fibers: c.fib.map(function () {
        return { a: el("path", { class: "ts-fiber" }, g), b: el("path", { class: "ts-fiber" }, g) };
      })
    };
  });
  var edges = el("path", { class: "ts-edge" }, spec);
  var highlight = el("path", { class: "ts-highlight" }, spec);
  var rightPart = buildPart(1);                           // moves rigidly with the right grip
  var gripL = drawBlock(spec, XL - 4, GRIP_MM * K + 4);
  var gripR = drawBlock(spec, 0, GRIP_MM * K + 4);
  var XR0 = XL + 330 * K;                                 // undeformed right end
  var arrow = el("path", { class: "ts-arrow" }, spec);
  var stTicks = [], stLabels = [];
  for (var s = 0; s < NST; s++) {
    stTicks.push(el("line", { class: "ts-station" }, spec));
    stLabels.push(el("text", { class: "ts-st-label", "text-anchor": "middle", y: YB + 30 }, spec));
    stLabels[s].textContent = ((s + 0.5) * GAUGE_MM / NST).toFixed(0);
  }
  var xmmLabel = el("text", { class: "ts-st-label", x: X0 - 14, y: YB + 30, "text-anchor": "end" }, spec);
  xmmLabel.textContent = "y (mm)";
  var gaugeEnd = X0 + L;

  function drawBlock(parent, x, w) {
    var g = el("g", {}, parent);
    var hh = (W_END / 2 + 3) * K;
    g._yt = YC - hh; g._yb = YC + hh;
    g._front = el("rect", { class: "ts-grip", y: g._yt, width: w, height: g._yb - g._yt, fill: "url(#tsGripGrad)" }, g);
    g._top = el("polygon", { class: "ts-grip-top" }, g);
    g._side = el("polygon", { class: "ts-grip-side" }, g);
    g._bolts = [0, 1, 2, 3].map(function () { return el("circle", { class: "ts-bolt", r: 4.2 }, g); });
    g._w = w; placeBlock(g, x); return g;
  }
  function placeBlock(g, x) {
    var yt = g._yt, yb = g._yb, w = g._w, dx = DX * 1.6, dy = DY * 1.6;
    g._front.setAttribute("x", x);
    g._top.setAttribute("points", [x, yt, x + w, yt, x + w + dx, yt + dy, x + dx, yt + dy].join(" "));
    g._side.setAttribute("points", [x + w, yt, x + w + dx, yt + dy, x + w + dx, yb + dy, x + w, yb].join(" "));
    [[0.25, 0.2], [0.75, 0.2], [0.25, 0.8], [0.75, 0.8]].forEach(function (f, i) {
      g._bolts[i].setAttribute("cx", x + w * f[0]); g._bolts[i].setAttribute("cy", yt + (yb - yt) * f[1]);
    });
  }

  // ---------- build stress-strain chart ----------
  var CX0 = 62, CX1 = 620, CY0 = 270, CY1 = 18;
  var sx = function (e) { return CX0 + (Math.min(e, XMAX) / XMAX) * (CX1 - CX0); };
  var sy = function (v) { return CY0 - (v / SMAX) * (CY0 - CY1); };
  var axes = q("axes");
  for (var t = 0; t <= XMAX; t += 4) {
    el("line", { class: "tc-grid", x1: sx(t), x2: sx(t), y1: CY0, y2: CY1 }, axes);
    el("text", { class: "tc-tick", x: sx(t), y: CY0 + 24, "text-anchor": "middle" }, axes).textContent = t;
  }
  for (var v = 0; v <= SMAX; v += 2) {
    el("line", { class: "tc-grid", x1: CX0, x2: CX1, y1: sy(v), y2: sy(v) }, axes);
    el("text", { class: "tc-tick", x: CX0 - 10, y: sy(v) + 5, "text-anchor": "end" }, axes).textContent = v;
  }
  el("line", { class: "tc-axis", x1: CX0, x2: CX1, y1: CY0, y2: CY0 }, axes);
  el("line", { class: "tc-axis", x1: CX0, x2: CX0, y1: CY0, y2: CY1 }, axes);
  el("text", { class: "tc-label", x: (CX0 + CX1) / 2, y: CY0 + 54, "text-anchor": "middle" }, axes).textContent = "Tensile strain (%)";
  el("text", { class: "tc-label", x: 16, y: (CY0 + CY1) / 2, "text-anchor": "middle", transform: "rotate(-90 16 " + (CY0 + CY1) / 2 + ")" }, axes).textContent = "Tensile stress (MPa)";
  var pathOf = function (pts) {
    return "M" + pts.filter(function (p) { return p[0] <= XMAX; })
      .map(function (p) { return sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join(" L");
  };
  var line = q("line"), dot = q("dot");

  // ---------- build bar chart (matrix stress along the gauge length) ----------
  var BX0 = 58, BX1 = 388, BY0 = 270, BY1 = 18;
  var by = function (v) { return BY0 - (v / SMAX) * (BY0 - BY1); };
  var bars = q("bars");
  for (var v2 = 0; v2 <= SMAX; v2 += 2) {
    el("line", { class: "tc-grid", x1: BX0, x2: BX1, y1: by(v2), y2: by(v2) }, bars);
    el("text", { class: "tc-tick", x: BX0 - 10, y: by(v2) + 5, "text-anchor": "end" }, bars).textContent = v2;
  }
  var slot = (BX1 - BX0) / NST, barEls = [];
  for (var s2 = 0; s2 < NST; s2++) {
    var cx = BX0 + slot * (s2 + 0.5);
    barEls.push(el("rect", { class: "tb-bar", x: cx - slot * 0.32, width: slot * 0.64, y: BY0, height: 0 }, bars));
    el("text", { class: "tc-tick", x: cx, y: BY0 + 24, "text-anchor": "middle" }, bars).textContent = ((s2 + 0.5) * GAUGE_MM / NST).toFixed(0);
  }
  el("line", { class: "tc-axis", x1: BX0, x2: BX1, y1: BY0, y2: BY0 }, bars);
  el("line", { class: "tc-axis", x1: BX0, x2: BX0, y1: BY0, y2: BY1 }, bars);
  var nominal = el("line", { class: "tb-nominal", x1: BX0, x2: BX1 }, bars);
  var nomLabel = el("text", { class: "tb-nom-label", x: BX1, "text-anchor": "end" }, bars);
  nomLabel.textContent = "applied stress";
  el("text", { class: "tc-label", x: (BX0 + BX1) / 2, y: BY0 + 54, "text-anchor": "middle" }, bars).textContent = "Position along gauge length (mm)";
  el("text", { class: "tc-label", x: 14, y: (BY0 + BY1) / 2, "text-anchor": "middle", transform: "rotate(-90 14 " + (BY0 + BY1) / 2 + ")" }, bars).textContent = "Matrix stress (MPa)";

  // ---------- state ----------
  function stressAt(e) {
    for (var i = 1; i < CURVE.length; i++) {
      if (CURVE[i][0] >= e) {
        var a = CURVE[i - 1], b = CURVE[i], k = (e - a[0]) / ((b[0] - a[0]) || 1);
        return a[1] + k * (b[1] - a[1]);
      }
    }
    return CURVE[CURVE.length - 1][1];
  }
  function crackColor(w) {
    var stops = [[0, [96, 90, 84]], [1.0, [58, 53, 49]], [4.5, [24, 22, 20]]];
    for (var i = 1; i < stops.length; i++) {
      if (w <= stops[i][0] || i === stops.length - 1) {
        var a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (w - a[0]) / (b[0] - a[0])));
        return "rgb(" + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + k * (b[1][j] - a[1][j])); }).join(",") + ")";
      }
    }
  }
  // crack openings are scaled so that the mean crack width at the peak equals the measured value
  var CW_UM = window.TENSION_CRACK_WIDTH_UM || 0;
  var SCALE_W = CW_UM && cracks.length ? (cracks.length * CW_UM / 1000 * K) / ((PEAK[0] / 100) * L) : 1;
  function openings(e, sigma) {
    var pre = Math.min(e, PEAK[0]);
    var Dpre = (pre / 100) * L * SCALE_W;                // total crack opening up to the peak
    var D = Dpre + (Math.max(0, e - PEAK[0]) / 100) * L;  // after the peak: extra opening goes to one crack
    var weights = cracks.map(function (c) { return pre > c.e ? 1 - Math.exp(-(pre - c.e) / 0.8) : 0; });
    var sw = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
    var w = weights.map(function (a) { return Dpre * a / sw; });
    if (e > PEAK[0] && loc) {
      var close = 0.88 + 0.12 * sigma / PEAK[1];   // unloading cracks close slightly
      var others = 0;
      w = w.map(function (x, k) { if (cracks[k] === loc) return x; var y = x * close; others += y; return y; });
      w[cracks.indexOf(loc)] = Math.max(0, D - others);
    }
    return w;
  }
  var wPeak = null;
  var nums = { strain: q("strain"), stress: q("stress"), cracks: q("cracks"), fibers: q("fibers"), cw: q("cw") };

  function render(e) {
    if (!wPeak) wPeak = openings(PEAK[0], PEAK[1]);
    var sigma = stressAt(e);
    var w = openings(e, sigma);
    var open = cracks.filter(function (c) { return e >= c.e; });
    var xAt = function (u) {                        // deformed position of material point u
      var x = X0 + u;
      for (var k = 0; k < cracks.length; k++) if (cracks[k].u < u) x += w[k];
      return x;
    };
    var xEnd = xAt(L + 0.001), shift = xEnd - (X0 + L);
    gaugeEnd = xEnd;
    front.setAttribute("points", [X0, YT, xEnd, YT, xEnd, YB, X0, YB].join(" "));
    top.setAttribute("points", [X0, YT, xEnd, YT, xEnd + DX, YT + DY, X0 + DX, YT + DY].join(" "));
    edges.setAttribute("d", "M" + X0 + "," + YT + " H" + xEnd + " M" + X0 + "," + YB + " H" + xEnd +
      " M" + (X0 + DX) + "," + (YT + DY) + " H" + (xEnd + DX));
    highlight.setAttribute("d", "M" + X0 + "," + (YT + 0.8) + " H" + xEnd);
    grains.forEach(function (g) { g.n.setAttribute("cx", xAt(g.u).toFixed(2)); });
    rightPart.setAttribute("transform", "translate(" + shift.toFixed(2) + ",0)");
    var xR = XR0 + shift;
    placeBlock(gripR, xR - GRIP_MM * K);
    shadow.setAttribute("x", XL + 8); shadow.setAttribute("width", xR + DX * 1.6 - XL - 8);

    var ruptured = 0;
    var wmax = e > PEAK[0] ? w.map(function (x, k) { return cracks[k] === loc ? x : Math.max(x, wPeak[k]); }) : w;
    cracks.forEach(function (c, k) {
      var x = xAt(c.u - 0.001), wk = w[k], wkMax = wmax[k];
      var ce = crackEls[k];
      if (e < c.e) {
        ce.front.setAttribute("points", ""); ce.top.setAttribute("points", "");
        ce.fibers.forEach(function (f) { f.a.setAttribute("d", ""); f.b.setAttribute("d", ""); });
        return;
      }
      var even = Math.min(1, 1.2 / Math.max(wk, 0.01));    // wide cracks open more evenly
      var left = [], right = [], edgeL = [], edgeR = [];
      for (var i = 0; i <= NSEG; i++) {
        var yy = YT + (i / NSEG) * H;
        var wi = Math.max(0.35, wk * (1 + (c.wf[i] - 1) * even));
        var xc = x + wk / 2 + c.off[i];
        edgeL.push(xc - wi / 2); edgeR.push(xc + wi / 2);
        left.push((xc - wi / 2).toFixed(2) + "," + yy.toFixed(2));
        right.unshift((xc + wi / 2).toFixed(2) + "," + yy.toFixed(2));
      }
      ce.front.setAttribute("points", left.concat(right).join(" "));
      ce.front.setAttribute("fill", crackColor(wk));
      var tl = [], tr = [], wt = Math.max(0.35, wk);
      for (var j2 = 0; j2 < 4; j2++) {
        var t2 = j2 / 3, xt = x + wk / 2 + c.toff[j2] + DX * t2, yt2 = YT + DY * t2;
        tl.push((xt - wt / 2).toFixed(2) + "," + yt2.toFixed(2));
        tr.unshift((xt + wt / 2).toFixed(2) + "," + yt2.toFixed(2));
      }
      ce.top.setAttribute("points", tl.concat(tr).join(" "));
      ce.top.setAttribute("fill", crackColor(wk));
      // bridging fibers across the crack faces at their heights
      c.fib.forEach(function (fb, m) {
        var t = (fb.y - YT) / H * NSEG, i0 = Math.floor(t), fr = t - i0, i1 = Math.min(NSEG, i0 + 1);
        var xl = edgeL[i0] + (edgeL[i1] - edgeL[i0]) * fr, xr = edgeR[i0] + (edgeR[i1] - edgeR[i0]) * fr;
        var gap = xr - xl, y0 = fb.y, y1 = fb.y + fb.tilt * Math.min(gap, 4);
        var fe = ce.fibers[m];
        var failed = wkMax >= fb.wr;
        if (failed) ruptured++;                          // counted whether or not it is drawn
        if (gap < 0.4) { fe.a.setAttribute("d", ""); fe.b.setAttribute("d", ""); return; }
        if (wkMax < fb.wr) {                             // intact: taut fiber spanning the crack (failure is irreversible)
          fe.a.setAttribute("d", "M" + (xl - 0.6).toFixed(2) + "," + y0.toFixed(2) + " L" + (xr + 0.6).toFixed(2) + "," + y1.toFixed(2));
          fe.b.setAttribute("d", "");
          fe.a.setAttribute("class", "ts-fiber");
        } else {                                         // failed: rupture or pull-out
          var cu = fb.curl * Math.min(1, gap / 4);           // keep curled ends inside the crack
          var stub = Math.min(gap * 0.45, 1 + fb.wr * 0.25);
          if (fb.pull) {                                 // pulled out of one face, slack end
            var len = Math.min(gap * 0.8, fb.wr * 0.9);
            var xs = fb.side < 0 ? xl : xr, dirn = fb.side < 0 ? 1 : -1;
            fe.a.setAttribute("d", "M" + (xs - dirn * 0.6).toFixed(2) + "," + y0.toFixed(2) + " q" + (dirn * len * 0.5).toFixed(2) + "," + cu.toFixed(2) + " " + (dirn * len).toFixed(2) + "," + (cu * 1.6).toFixed(2));
            fe.b.setAttribute("d", "");
          } else {                                       // ruptured: two recoiled broken ends
            fe.a.setAttribute("d", "M" + (xl - 0.6).toFixed(2) + "," + y0.toFixed(2) + " q" + (stub * 0.5).toFixed(2) + "," + (cu * 0.6).toFixed(2) + " " + stub.toFixed(2) + "," + cu.toFixed(2));
            fe.b.setAttribute("d", "M" + (xr + 0.6).toFixed(2) + "," + y1.toFixed(2) + " q" + (-stub * 0.5).toFixed(2) + "," + (-cu * 0.6).toFixed(2) + " " + (-stub).toFixed(2) + "," + (-cu).toFixed(2));
          }
          fe.a.setAttribute("class", "ts-fiber ts-fiber-broken");
          fe.b.setAttribute("class", "ts-fiber ts-fiber-broken");
        }
      });
    });
    var ax = xR + 4 + DX * 1.6 + 10, ay = YC + DY * 0.8;
    arrow.setAttribute("d", "M" + ax + "," + ay + " h30 m-9,-7 l9,7 l-9,7");
    if (nums.fibers) nums.fibers.textContent = ruptured;

    // stations (material points) and matrix stress
    for (var s = 0; s < NST; s++) {
      var u = (s + 0.5) * L / NST, xs = xAt(u);
      stTicks[s].setAttribute("x1", xs); stTicks[s].setAttribute("x2", xs);
      stTicks[s].setAttribute("y1", YB + 5); stTicks[s].setAttribute("y2", YB + 14);
      stLabels[s].setAttribute("x", xs);
      var sm;
      if (!open.length) sm = sigma;
      else {
        var d = Infinity;
        open.forEach(function (c) { d = Math.min(d, Math.abs(c.u - u)); });
        var dmm = d * GAUGE_MM / L;
        sm = Math.min(sigma, SCR) * (1 - Math.exp(-dmm / ELL));
        if (e > PEAK[0]) sm *= sigma / PEAK[1];
      }
      barEls[s].setAttribute("y", by(sm)); barEls[s].setAttribute("height", BY0 - by(sm));
    }
    nominal.setAttribute("y1", by(sigma)); nominal.setAttribute("y2", by(sigma));
    nomLabel.setAttribute("y", by(sigma) - 7);

    var shown = CURVE.filter(function (p) { return p[0] <= e; });
    shown.push([e, sigma]);
    line.setAttribute("d", pathOf(shown));
    dot.setAttribute("cx", sx(e)); dot.setAttribute("cy", sy(sigma));
    nums.strain.textContent = e.toFixed(2);
    nums.stress.textContent = sigma.toFixed(2);
    nums.cracks.textContent = open.length;
    if (nums.cw) {
      var sumw = 0; cracks.forEach(function (c, k) { if (e >= c.e) sumw += w[k]; });
      nums.cw.textContent = open.length ? Math.round(sumw / open.length / K * 1000) : 0;
    }
  }

  // ---------- view (zoom & pan) ----------
  var svg = q("specsvg"), VBW = 1000, VBH = 215;
  var view = { z: 1, cx: VBW / 2, cy: VBH / 2 };
  var ZOOMS = [1, 2, 4, 8, 16], PX_PER_MM = L / GAUGE_MM;
  var scalebar = q("scalebar");
  var sbLine = el("path", { class: "ts-sb-line" }, scalebar);
  var sbText = el("text", { class: "ts-sb-text", "text-anchor": "middle" }, scalebar);
  function applyView() {
    var z = view.z, w = VBW / z, h = VBH / z;
    view.cx = Math.max(w / 2, Math.min(VBW - w / 2, view.cx));
    view.cy = Math.max(h / 2, Math.min(VBH - h / 2, view.cy));
    var x = view.cx - w / 2, y = view.cy - h / 2;
    svg.setAttribute("viewBox", [x, y, w, h].map(function (n) { return n.toFixed(2); }).join(" "));
    // keep text a constant size on screen
    var r = svg.getBoundingClientRect();
    var k = r.width ? w / r.width : 1 / z;            // svg units per screen pixel
    var fs = (r.width && r.width < 600 ? 11 : 14) * k;
    stLabels.concat([xmmLabel]).forEach(function (t) { t.style.fontSize = fs + "px"; });
    // thin out station labels when they would overlap on screen
    var spacingPx = (L / NST) / k, step = Math.max(1, Math.ceil(26 / spacingPx));
    stLabels.forEach(function (t, i) { t.style.display = (i % step === 0 || i === NST - 1) && !(step > 1 && i === NST - 2 && (NST - 1) % step !== 0) ? "" : "none"; });
    // scale bar: pick a round length about 60-110 units on screen
    var mm = [20, 10, 5, 2, 1, 0.5].filter(function (m) { return m * PX_PER_MM / k <= 110; })[0] || 0.5;
    var len = mm * PX_PER_MM, bx1 = x + w - 12 * k, bx0 = bx1 - len, byy = y + h - 8 * k;
    sbLine.setAttribute("d", "M" + bx0 + "," + (byy - 5 * k) + " V" + byy + " H" + bx1 + " V" + (byy - 5 * k));
    sbText.setAttribute("x", (bx0 + bx1) / 2); sbText.setAttribute("y", byy - 8 * k);
    sbText.style.fontSize = (12 * k) + "px";
    sbText.textContent = mm + " mm";
    scalebar.style.display = z > 1 ? "" : "none";
    svg.style.touchAction = z > 1 ? "none" : "pan-y";
    svg.style.cursor = z > 1 ? "grab" : "";
    q("zoomlevel").textContent = z + "×";
    q("zoomout").disabled = z === 1; q("zoomin").disabled = z === ZOOMS[ZOOMS.length - 1];
    q("hint").textContent = z > 1
      ? "Drag the specimen to move along it. Use the slider or the curve to change the strain."
      : "Drag the specimen or the curve to pull left and right. Zoom in to see fibers bridging the cracks.";
  }
  function setZoom(z) {
    if (view.z === 1 && z > 1) {                     // first zoom: centre on the specimen face
      view.cx = (X0 + gaugeEnd) / 2;
      view.cy = YT + H / 2;
    }
    view.z = z; applyView();
  }
  q("zoomin").addEventListener("click", function () { var i = ZOOMS.indexOf(view.z); if (i < ZOOMS.length - 1) setZoom(ZOOMS[i + 1]); });
  q("zoomout").addEventListener("click", function () { var i = ZOOMS.indexOf(view.z); if (i > 0) setZoom(ZOOMS[i - 1]); });
  q("zoomreset").addEventListener("click", function () { view = { z: 1, cx: VBW / 2, cy: VBH / 2 }; applyView(); });

  // ---------- current strain, playback and scrubbing ----------
  var cur = 0, raf = null, playing = false;
  var playBtn = q("play"), scrub = q("scrub");
  scrub.max = EMAX.toFixed(2);
  function setStrain(e) {
    cur = Math.max(0, Math.min(EMAX, e));
    render(cur);
    scrub.value = cur.toFixed(2);
  }
  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? "Pause" : (cur >= EMAX - 1e-6 ? "Replay" : "Play");
    playBtn.setAttribute("aria-label", on ? "Pause the tension test" : "Play the tension test");
  }
  function play() {
    cancelAnimationFrame(raf);
    if (cur >= EMAX - 1e-6) cur = 0;
    var e0 = cur, t0 = null;
    setPlaying(true);
    function step(ts) {
      if (t0 === null) t0 = ts;
      var e = e0 + ((ts - t0) / DURATION) * EMAX;
      setStrain(e);
      if (e < EMAX && playing) raf = requestAnimationFrame(step); else setPlaying(false);
    }
    raf = requestAnimationFrame(step);
  }
  function pause() { cancelAnimationFrame(raf); setPlaying(false); }
  playBtn.addEventListener("click", function () { if (playing) pause(); else play(); });
  scrub.addEventListener("input", function () { pause(); setStrain(parseFloat(scrub.value)); });

  // drag on the specimen: pull (zoom 1x) or pan (zoomed in)
  function svgUnitsPerPx() { var r = svg.getBoundingClientRect(); return (VBW / view.z) / (r.width || 1); }
  var drag = null;
  svg.addEventListener("pointerdown", function (ev) {
    drag = { x: ev.clientX, y: ev.clientY, e: cur, cx: view.cx, cy: view.cy, k: svgUnitsPerPx() };
    svg.setPointerCapture(ev.pointerId); pause(); svg.classList.add("dragging");
  });
  svg.addEventListener("pointermove", function (ev) {
    if (!drag) return;
    var dx = (ev.clientX - drag.x) * drag.k, dy = (ev.clientY - drag.y) * drag.k;
    if (view.z === 1) setStrain(drag.e + (dx / L) * 100);
    else { view.cx = drag.cx - dx; view.cy = drag.cy - dy; applyView(); }
  });
  function endDrag() { drag = null; svg.classList.remove("dragging"); }
  svg.addEventListener("pointerup", endDrag); svg.addEventListener("pointercancel", endDrag);

  // drag on the stress-strain chart: jump to that strain
  var csvg = q("curvesvg");
  function curveStrain(ev) {
    var pt = csvg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    var p = pt.matrixTransform(csvg.getScreenCTM().inverse());
    return ((p.x - CX0) / (CX1 - CX0)) * XMAX;
  }
  var cdrag = false;
  csvg.addEventListener("pointerdown", function (ev) { cdrag = true; csvg.setPointerCapture(ev.pointerId); pause(); setStrain(curveStrain(ev)); });
  csvg.addEventListener("pointermove", function (ev) { if (cdrag) setStrain(curveStrain(ev)); });
  csvg.addEventListener("pointerup", function () { cdrag = false; });
  csvg.addEventListener("pointercancel", function () { cdrag = false; });

  // ---------- start ----------
  applyView();
  window.addEventListener("resize", applyView);
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) { setStrain(EMAX); setPlaying(false); return; }
  setStrain(0);
  var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.3 });
  io.observe(fig);
})();
