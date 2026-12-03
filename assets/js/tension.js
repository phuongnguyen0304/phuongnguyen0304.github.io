// Animated uniaxial tension test (home page).
// - A 3D (oblique projection) specimen is pulled between two grips.
// - Every load drop of >= 0.3 MPa before the peak in window.TENSION_CURVE creates a
//   new crack; after the peak a single crack localizes and opens.
// - Crack openings add up to the real elongation (strain x gauge length).
// - The bar chart shows matrix stress at 8 stations along the gauge length.
(function () {
  var fig = document.querySelector("[data-tension]");
  if (!fig || !window.TENSION_CURVE) return;

  var NS = "http://www.w3.org/2000/svg";
  var CURVE = window.TENSION_CURVE, GHOSTS = window.TENSION_GHOSTS || [];
  var XMAX = 24, SMAX = 10;                       // axis limits (%, MPa)
  var EMAX = Math.min(XMAX, CURVE[CURVE.length - 1][0]);
  var ipk = 0;
  CURVE.forEach(function (p, i) { if (p[1] > CURVE[ipk][1]) ipk = i; });
  var PEAK = CURVE[ipk];
  var DURATION = 10000;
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

  // ---------- geometry (oblique projection) ----------
  var X0 = 70, L = 600, YT = 72, H = 68, YB = YT + H, DX = 34, DY = -26, ROWS = 6, COLS = 60;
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
    c.rowf = [];
    var sum = 0;
    for (var r = 0; r < ROWS; r++) { var f = 0.55 + rnd() * 0.9; c.rowf.push(f); sum += f; }
    c.rowf = c.rowf.map(function (f) { return f * ROWS / sum; });
  });
  var loc = cracks.length ? cracks[Math.floor(cracks.length * (0.35 + rnd() * 0.3))] : null;
  var byPos = cracks.slice().sort(function (a, b) { return a.u - b.u; });

  // ---------- build specimen ----------
  var spec = q("spec");
  var gripL = drawBlock(spec, X0 - 52, 52);
  var front = el("polygon", { class: "ts-front" }, spec);
  var top = el("polygon", { class: "ts-top" }, spec);
  var elLines = [];
  for (var j = 1; j < COLS; j++) elLines.push(el("line", { class: "ts-el", y1: YT, y2: YB }, spec));
  var crackEls = cracks.map(function (c) {
    return {
      rows: c.rowf.map(function (f, r) { return el("rect", { class: "ts-crack", y: YT + r * (H / ROWS) + 0.4, height: H / ROWS - 0.8, width: 0 }, spec); }),
      top: el("polygon", { class: "ts-crack" }, spec)
    };
  });
  var edges = el("path", { class: "ts-edge" }, spec);
  var gripR = drawBlock(spec, 0, 52);
  var arrow = el("path", { class: "ts-arrow" }, spec);
  var stTicks = [], stLabels = [];
  for (var s = 0; s < NST; s++) {
    stTicks.push(el("line", { class: "ts-station" }, spec));
    stLabels.push(el("text", { class: "ts-st-label", "text-anchor": "middle", y: YB + 34 }, spec));
    stLabels[s].textContent = ((s + 0.5) * GAUGE_MM / NST).toFixed(0);
  }
  el("text", { class: "ts-st-label", x: X0 - 52, y: YB + 34, "text-anchor": "start" }, spec).textContent = "x (mm)";

  function drawBlock(parent, x, w) {
    var g = el("g", {}, parent);
    var yt = YT - 14, yb = YB + 14;
    g._front = el("rect", { class: "ts-grip", y: yt, width: w, height: yb - yt }, g);
    g._top = el("polygon", { class: "ts-grip-top" }, g);
    g._side = el("polygon", { class: "ts-grip-side" }, g);
    g._w = w;
    placeBlock(g, x);
    return g;
  }
  function placeBlock(g, x) {
    var yt = YT - 14, yb = YB + 14, w = g._w;
    g._front.setAttribute("x", x);
    g._top.setAttribute("points", [x, yt, x + w, yt, x + w + DX, yt + DY, x + DX, yt + DY].join(" "));
    g._side.setAttribute("points", [x + w, yt, x + w + DX, yt + DY, x + w + DX, yb + DY, x + w, yb].join(" "));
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
  GHOSTS.forEach(function (g) { el("path", { class: "tc-ghost", d: pathOf(g) }, q("ghosts")); });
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
    var stops = [[0, [205, 150, 125]], [2.6, [163, 73, 47]], [10, [52, 24, 15]]];
    for (var i = 1; i < stops.length; i++) {
      if (w <= stops[i][0] || i === stops.length - 1) {
        var a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (w - a[0]) / (b[0] - a[0])));
        return "rgb(" + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + k * (b[1][j] - a[1][j])); }).join(",") + ")";
      }
    }
  }
  function openings(e, sigma) {
    var D = (e / 100) * L;                         // total elongation in px
    var pre = Math.min(e, PEAK[0]);
    var Dpre = (pre / 100) * L;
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
  var nums = { strain: q("strain"), stress: q("stress"), cracks: q("cracks") };

  function render(e) {
    var sigma = stressAt(e);
    var w = openings(e, sigma);
    var open = cracks.filter(function (c) { return e >= c.e; });
    var xAt = function (u) {                        // deformed position of material point u
      var x = X0 + u;
      for (var k = 0; k < cracks.length; k++) if (cracks[k].u < u) x += w[k];
      return x;
    };
    var xEnd = xAt(L + 0.001);
    front.setAttribute("points", [X0, YT, xEnd, YT, xEnd, YB, X0, YB].join(" "));
    top.setAttribute("points", [X0, YT, xEnd, YT, xEnd + DX, YT + DY, X0 + DX, YT + DY].join(" "));
    edges.setAttribute("d", "M" + X0 + "," + YT + " H" + xEnd + " M" + X0 + "," + YB + " H" + xEnd +
      " M" + (X0 + DX) + "," + (YT + DY) + " H" + (xEnd + DX));
    elLines.forEach(function (ln, j) { var x = xAt((j + 1) * L / COLS); ln.setAttribute("x1", x); ln.setAttribute("x2", x); });
    cracks.forEach(function (c, k) {
      var x = xAt(c.u - 0.001), wk = w[k];
      var ce = crackEls[k];
      ce.rows.forEach(function (r, i) {
        var wr = wk * (1 + (c.rowf[i] - 1) * Math.min(1, 3 / Math.max(wk, 0.01)));   // wide cracks open evenly
        r.setAttribute("x", x); r.setAttribute("width", e >= c.e ? Math.max(0.9, wr) : 0);
        if (e >= c.e) r.setAttribute("fill", crackColor(wr));
      });
      var wt = e >= c.e ? Math.max(0.9, wk) : 0;
      ce.top.setAttribute("points", [x, YT, x + wt, YT, x + wt + DX, YT + DY, x + DX, YT + DY].join(" "));
      if (e >= c.e) ce.top.setAttribute("fill", crackColor(wk));
    });
    placeBlock(gripR, xEnd);
    var ax = xEnd + 52 + DX + 12, ay = YT + H / 2 + DY / 2;
    arrow.setAttribute("d", "M" + ax + "," + ay + " h30 m-9,-7 l9,7 l-9,7");

    // stations (material points) and matrix stress
    for (var s = 0; s < NST; s++) {
      var u = (s + 0.5) * L / NST, xs = xAt(u);
      stTicks[s].setAttribute("x1", xs); stTicks[s].setAttribute("x2", xs);
      stTicks[s].setAttribute("y1", YB + 4); stTicks[s].setAttribute("y2", YB + 14);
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
  }

  // ---------- playback ----------
  var replay = q("replay"), raf = null;
  function play() {
    cancelAnimationFrame(raf);
    replay.hidden = true;
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / DURATION);
      render(k * EMAX);
      if (k < 1) raf = requestAnimationFrame(step); else replay.hidden = false;
    }
    raf = requestAnimationFrame(step);
  }
  replay.addEventListener("click", play);

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) { render(EMAX); replay.hidden = false; return; }
  render(0);
  var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.3 });
  io.observe(fig);
})();
