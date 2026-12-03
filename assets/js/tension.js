// Animated uniaxial tension test (home page).
// A specimen made of strands x elements is pulled between two grips. Cracks form
// during strain hardening and localize after the peak, in sync with the
// stress-strain curve in window.TENSION_CURVE ([strain %, stress MPa] pairs).
(function () {
  var fig = document.querySelector("[data-tension]");
  if (!fig || !window.TENSION_CURVE) return;

  var NS = "http://www.w3.org/2000/svg";
  var CURVE = window.TENSION_CURVE;
  var EMAX = CURVE[CURVE.length - 1][0];      // last strain in the data
  var PEAK = CURVE.reduce(function (a, p) { return p[1] > a[1] ? p : a; });
  var DURATION = 8000;                        // ms for the whole test
  var q = function (k) { return fig.querySelector('[data-t="' + k + '"]'); };
  var el = function (tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var a in attrs) n.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // ---- deterministic pseudo-random numbers (same pattern on every visit) ----
  var seed = 20231;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // ---- specimen geometry ----
  var ROWS = 10, COLS = 90;
  var X0 = 60, LEN = 700, Y0 = 30, HGT = 90;   // undeformed specimen box
  var dx = LEN / COLS, dy = HGT / ROWS;

  // crack boundaries: denser towards the right grip (as in the simulation)
  var cracks = [], used = {};
  var NCRACK = 46;
  while (cracks.length < NCRACK) {
    var u = Math.pow(rnd(), 0.45);              // bias to the right
    var b = Math.min(COLS - 1, Math.max(3, Math.round(u * (COLS - 1))));
    if (used[b]) continue;
    used[b] = true;
    cracks.push({ b: b });
  }
  // onset strains spread over the hardening branch, first crack at ~0
  var order = cracks.slice().sort(function () { return rnd() - 0.5; });
  order.forEach(function (c, k) {
    c.onset = 0.01 + (PEAK[0] - 0.05) * Math.pow(k / (NCRACK - 1), 1.25);
    c.rows = [];
    for (var r = 0; r < ROWS; r++) c.rows.push({ delay: rnd() * 0.18, f: 0.35 + rnd() * 1.1 });
  });
  // localization: the cracks closest to the right grip open after the peak
  var byPos = cracks.slice().sort(function (a, b) { return b.b - a.b; });
  byPos.forEach(function (c, i) { c.loc = i < 9 ? (1 - i / 9) * (0.6 + rnd() * 0.8) : 0; });
  cracks.sort(function (a, b) { return a.b - b.b; });

  // ---- build specimen SVG ----
  var spec = q("spec");
  var body = el("rect", { class: "ts-body", x: X0, y: Y0, width: LEN, height: HGT }, spec);
  var lines = [];
  for (var i = 1; i < COLS; i++) lines.push(el("line", { class: "ts-el", y1: Y0, y2: Y0 + HGT }, spec));
  var crackRects = cracks.map(function (c) {
    return c.rows.map(function (rw, r) {
      return el("rect", { class: "ts-crack", y: Y0 + r * dy + 0.5, height: dy - 1, width: 0 }, spec);
    });
  });
  var edgeT = el("line", { class: "ts-edge", x1: X0, y1: Y0, x2: X0 + LEN, y2: Y0 }, spec);
  var edgeB = el("line", { class: "ts-edge", x1: X0, y1: Y0 + HGT, x2: X0 + LEN, y2: Y0 + HGT }, spec);
  el("rect", { class: "ts-grip", x: X0 - 46, y: Y0 - 14, width: 46, height: HGT + 28, rx: 2 }, spec);
  var gripR = el("rect", { class: "ts-grip", y: Y0 - 14, width: 46, height: HGT + 28, rx: 2 }, spec);
  var arrow = el("path", { class: "ts-arrow" }, spec);

  // ---- build curve SVG ----
  var CX0 = 80, CX1 = 960, CY0 = 250, CY1 = 25, SMAX = 5, XMAX = 5;
  var sx = function (e) { return CX0 + (e / XMAX) * (CX1 - CX0); };
  var sy = function (s) { return CY0 - (s / SMAX) * (CY0 - CY1); };
  var axes = q("axes");
  for (var t = 0; t <= 5; t++) {
    el("line", { class: "tc-grid", x1: sx(t), x2: sx(t), y1: CY0, y2: CY1 }, axes);
    el("line", { class: "tc-grid", x1: CX0, x2: CX1, y1: sy(t), y2: sy(t) }, axes);
    el("text", { class: "tc-tick", x: sx(t), y: CY0 + 28, "text-anchor": "middle" }, axes).textContent = t;
    el("text", { class: "tc-tick", x: CX0 - 12, y: sy(t) + 5, "text-anchor": "end" }, axes).textContent = t;
  }
  el("line", { class: "tc-axis", x1: CX0, x2: CX1, y1: CY0, y2: CY0 }, axes);
  el("line", { class: "tc-axis", x1: CX0, x2: CX0, y1: CY0, y2: CY1 }, axes);
  el("text", { class: "tc-label", x: (CX0 + CX1) / 2, y: CY0 + 64, "text-anchor": "middle" }, axes).textContent = "Tensile strain (%)";
  el("text", { class: "tc-label", x: 22, y: (CY0 + CY1) / 2, "text-anchor": "middle", transform: "rotate(-90 22 " + (CY0 + CY1) / 2 + ")" }, axes).textContent = "Stress (MPa)";
  var pathOf = function (pts) { return "M" + pts.map(function (p) { return sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join(" L"); };
  q("ghost").setAttribute("d", pathOf(CURVE));
  var line = q("line"), dot = q("dot");

  // ---- state at a given strain ----
  function stressAt(e) {
    for (var i = 1; i < CURVE.length; i++) {
      if (CURVE[i][0] >= e) {
        var a = CURVE[i - 1], b = CURVE[i], k = (e - a[0]) / ((b[0] - a[0]) || 1);
        return a[1] + k * (b[1] - a[1]);
      }
    }
    return CURVE[CURVE.length - 1][1];
  }
  function crackColor(w) {           // light terracotta -> terracotta -> near black
    var stops = [[0, [201, 138, 110]], [1.8, [163, 73, 47]], [6, [58, 26, 16]]];
    for (var i = 1; i < stops.length; i++) {
      if (w <= stops[i][0] || i === stops.length - 1) {
        var a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (w - a[0]) / (b[0] - a[0])));
        return "rgb(" + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + k * (b[1][j] - a[1][j])); }).join(",") + ")";
      }
    }
  }
  var nums = { strain: q("strain"), stress: q("stress"), cracks: q("cracks") };

  function render(e) {
    var post = Math.max(0, e - (PEAK[0] + 0.2)) / (EMAX - PEAK[0]);   // 0..~1 after peak
    var shift = 0, n = 0, colShift = new Array(COLS + 1).fill(0);
    var widths = cracks.map(function (c) {
      var open = e - c.onset;
      if (open > 0) n++;
      return c.rows.map(function (rw) {
        var o = open - rw.delay;
        if (o <= 0) return 0;
        var w = 1.5 * rw.f * (1 - Math.exp(-o / 0.45));
        if (post > 0 && c.loc) w += 9 * c.loc * rw.f * post;
        return w;
      });
    });
    // cumulative opening shifts the material to the right of each crack
    cracks.forEach(function (c, k) {
      var mean = widths[k].reduce(function (a, b) { return a + b; }, 0) / ROWS;
      shift += mean;
      for (var j = c.b + 1; j <= COLS; j++) colShift[j] = shift;
    });
    var elastic = e * 1.5;
    var xAt = function (j) { return X0 + j * dx + colShift[j] + elastic * (j / COLS); };
    var xEnd = xAt(COLS);
    body.setAttribute("width", xEnd - X0);
    edgeT.setAttribute("x2", xEnd); edgeB.setAttribute("x2", xEnd);
    lines.forEach(function (ln, j) { var x = xAt(j + 1); ln.setAttribute("x1", x); ln.setAttribute("x2", x); });
    cracks.forEach(function (c, k) {
      var x = X0 + c.b * dx + (c.b ? colShift[c.b] : 0) + elastic * (c.b / COLS);
      crackRects[k].forEach(function (r, i) {
        var w = widths[k][i];
        r.setAttribute("x", x);
        r.setAttribute("width", w > 0 ? Math.max(1.1, w) : 0);
        if (w > 0) r.setAttribute("fill", crackColor(w));
      });
    });
    gripR.setAttribute("x", xEnd);
    var ax = xEnd + 58, ay = Y0 + HGT / 2;
    arrow.setAttribute("d", "M" + ax + "," + ay + " h34 m-9,-7 l9,7 l-9,7");

    var shown = CURVE.filter(function (p) { return p[0] <= e; });
    var s = stressAt(e);
    shown.push([e, s]);
    line.setAttribute("d", pathOf(shown));
    dot.setAttribute("cx", sx(e)); dot.setAttribute("cy", sy(s));
    nums.strain.textContent = e.toFixed(2);
    nums.stress.textContent = s.toFixed(2);
    nums.cracks.textContent = n;
  }

  // ---- playback ----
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
  if (reduce || !("IntersectionObserver" in window)) {
    render(EMAX);
    replay.hidden = false;
    return;
  }
  render(0);
  var io = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) { io.disconnect(); play(); }
  }, { threshold: 0.35 });
  io.observe(fig);
})();
