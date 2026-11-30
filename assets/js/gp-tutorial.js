/* Interactive demos for the genetic programming tutorial (/tutorials/gp-tutorial/).
   Plain JavaScript, no dependencies. Each demo looks for its root element and
   does nothing if that element is missing. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ utils */
  var rand = Math.random;
  function randInt(n) { return Math.floor(rand() * n); }
  function pick(arr) { return arr[randInt(arr.length)]; }
  function $(root, sel) { return root.querySelector(sel); }
  function svgEl(tag, attrs, text) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function fmt(v, d) {
    if (!isFinite(v)) return "∞";
    var s = (+v).toFixed(d === undefined ? 2 : d);
    return s.replace(/\.?0+$/, "") || "0";
  }
  function bindRange(root, name, cb) {
    var input = $(root, '[data-range="' + name + '"]');
    var out = $(root, '[data-out="' + name + '"]');
    function update() { if (out) out.textContent = input.value; if (cb) cb(+input.value); }
    input.addEventListener("input", update);
    update();
    return function () { return +input.value; };
  }

  /* ------------------------------------------------- GP trees: representation */
  var FUNCS = {
    "+": { arity: 2, label: "+", f: function (a, b) { return a + b; } },
    "-": { arity: 2, label: "−", f: function (a, b) { return a - b; } },
    "*": { arity: 2, label: "×", f: function (a, b) { return a * b; } },
    "/": { arity: 2, label: "÷", f: function (a, b) { return Math.abs(b) < 1e-6 ? 1 : a / b; } }
  };
  var FUNC_KEYS = Object.keys(FUNCS);
  var CONSTS = [1, 2, 3, 0.5];

  function leaf() {
    return rand() < 0.6 ? { t: "x" } : { t: "c", v: pick(CONSTS) };
  }
  function grow(depth, full) {
    // full: functions until max depth; grow: mix of functions and terminals
    if (depth === 0 || (!full && rand() < 0.35)) return leaf();
    var op = pick(FUNC_KEYS);
    return { t: "f", op: op, k: [grow(depth - 1, full), grow(depth - 1, full)] };
  }
  function copy(n) {
    var c = { t: n.t };
    if (n.t === "c") c.v = n.v;
    if (n.t === "f") { c.op = n.op; c.k = n.k.map(copy); }
    return c;
  }
  function evaluate(n, x) {
    if (n.t === "x") return x;
    if (n.t === "c") return n.v;
    return FUNCS[n.op].f(evaluate(n.k[0], x), evaluate(n.k[1], x));
  }
  function size(n) { return n.t === "f" ? 1 + size(n.k[0]) + size(n.k[1]) : 1; }
  function depth(n) { return n.t === "f" ? 1 + Math.max(depth(n.k[0]), depth(n.k[1])) : 0; }
  function nodes(n, out) {
    out = out || [];
    out.push(n);
    if (n.t === "f") { nodes(n.k[0], out); nodes(n.k[1], out); }
    return out;
  }
  function label(n) { return n.t === "x" ? "x" : n.t === "c" ? fmt(n.v) : FUNCS[n.op].label; }
  function toStr(n, top) {
    if (n.t !== "f") return label(n);
    var s = toStr(n.k[0]) + " " + FUNCS[n.op].label + " " + toStr(n.k[1]);
    return top ? s : "(" + s + ")";
  }
  /* pick a random node, preferring internal nodes (90/10, as in Koza's GP) */
  function randomNode(tree) {
    var all = nodes(tree), inner = all.filter(function (n) { return n.t === "f"; });
    if (inner.length && rand() < 0.9) return pick(inner);
    return pick(all.filter(function (n) { return n.t !== "f"; }));
  }
  /* replace node `target` inside `tree` (in place) by `rep`; returns new root */
  function replace(tree, target, rep) {
    if (tree === target) return rep;
    if (tree.t === "f") { tree.k[0] = replace(tree.k[0], target, rep); tree.k[1] = replace(tree.k[1], target, rep); }
    return tree;
  }
  function mark(n, tag) { nodes(n).forEach(function (m) { m.hl = tag; }); }
  function unmark(n) { nodes(n).forEach(function (m) { delete m.hl; }); }

  /* subtree crossover: returns two children (copies); marks swapped parts when `show` */
  function crossover(p1, p2, maxDepth, show) {
    for (var tries = 0; tries < 10; tries++) {
      var a = copy(p1), b = copy(p2);
      var na = randomNode(a), nb = randomNode(b);
      var ia = nodes(a).indexOf(na), ib = nodes(b).indexOf(nb);
      var sa = copy(na), sb = copy(nb);
      if (show) { mark(sa, "a"); mark(sb, "b"); }
      var c1 = replace(a, na, sb), c2 = replace(b, nb, sa);
      if (!maxDepth || (depth(c1) <= maxDepth && depth(c2) <= maxDepth)) {
        return { c1: c1, c2: c2, idx1: ia, idx2: ib };
      }
    }
    return { c1: copy(p1), c2: copy(p2) };
  }
  function mutate(p, maxDepth, show) {
    for (var tries = 0; tries < 10; tries++) {
      var c = copy(p), n = randomNode(c), idx = nodes(c).indexOf(n), sub = grow(1 + randInt(3), false);
      if (show) mark(sub, "m");
      c = replace(c, n, sub);
      if (!maxDepth || depth(c) <= maxDepth) return { child: c, idx: idx };
    }
    return { child: copy(p) };
  }

  /* ----------------------------------------------------------- tree drawing */
  function drawTree(svg, tree, opts) {
    opts = opts || {};
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var leafX = 0, laid = [];
    (function place(n, d) {
      if (n.t === "f") {
        place(n.k[0], d + 1); place(n.k[1], d + 1);
        n._x = (n.k[0]._x + n.k[1]._x) / 2;
      } else {
        n._x = leafX++;
      }
      n._d = d;
      laid.push(n);
    })(tree, 0);
    var sx = 46, sy = 62, pad = 26;
    var w = Math.max(1, leafX) * sx + pad, h = (depth(tree) + 1) * sy + (opts.values ? 18 : 6);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.style.maxWidth = Math.min(w * 1.2, 900) + "px";
    function X(n) { return pad / 2 + n._x * sx + sx / 2 - 10; }
    function Y(n) { return 26 + n._d * sy; }
    laid.forEach(function (n) {
      if (n.t === "f") n.k.forEach(function (c) {
        svg.appendChild(svgEl("line", { x1: X(n), y1: Y(n), x2: X(c), y2: Y(c), "class": "gpt-edge" + (c.hl ? " gpt-hl-" + c.hl : "") }));
      });
    });
    laid.forEach(function (n) {
      var cls = "gpt-node gpt-node--" + (n.t === "f" ? "fn" : "term") + (n.hl ? " gpt-hl-" + n.hl : "");
      var g = svgEl("g", { "class": cls });
      g.appendChild(svgEl("circle", { cx: X(n), cy: Y(n), r: 17 }));
      g.appendChild(svgEl("text", { x: X(n), y: Y(n) + 5, "text-anchor": "middle" }, label(n)));
      if (opts.values) {
        g.appendChild(svgEl("text", { x: X(n), y: Y(n) + 33, "text-anchor": "middle", "class": "gpt-val" },
          "= " + fmt(evaluate(n, opts.x), 2)));
      }
      svg.appendChild(g);
    });
  }

  /* ---------------------------------------------------------- simple charts */
  function plot(svg, series, o) {
    // series: [{pts:[[x,y]], kind:'line'|'dots', cls}], o: {xmin,xmax,ymin,ymax,log,xlabel,ylabel}
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 520, H = 300, L = 48, R = 12, T = 12, B = 34;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var ys = [], xs = [];
    series.forEach(function (s) { s.pts.forEach(function (p) { if (isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } }); });
    var xmin = o.xmin !== undefined ? o.xmin : Math.min.apply(null, xs);
    var xmax = o.xmax !== undefined ? o.xmax : Math.max.apply(null, xs);
    var tf = o.log ? function (v) { return Math.log10(Math.max(v, 1e-4)); } : function (v) { return v; };
    var ymin = o.ymin !== undefined ? o.ymin : Math.min.apply(null, ys.map(tf));
    var ymax = o.ymax !== undefined ? o.ymax : Math.max.apply(null, ys.map(tf));
    if (ymax - ymin < 1e-9) { ymax += 1; ymin -= 1; }
    if (xmax - xmin < 1e-9) { xmax += 1; }
    function X(v) { return L + (v - xmin) / (xmax - xmin) * (W - L - R); }
    function Y(v) { var t = tf(v); t = Math.max(ymin, Math.min(ymax, t)); return T + (1 - (t - ymin) / (ymax - ymin)) * (H - T - B); }
    for (var i = 0; i <= 4; i++) {
      var gv = ymin + (ymax - ymin) * i / 4, gy = T + (1 - i / 4) * (H - T - B);
      svg.appendChild(svgEl("line", { x1: L, x2: W - R, y1: gy, y2: gy, "class": "gpt-grid" }));
      svg.appendChild(svgEl("text", { x: L - 6, y: gy + 4, "text-anchor": "end", "class": "gpt-axis" }, o.log ? fmt(Math.pow(10, gv), 3) : fmt(gv, 1)));
    }
    [xmin, (xmin + xmax) / 2, xmax].forEach(function (v) {
      svg.appendChild(svgEl("text", { x: X(v), y: H - B + 16, "text-anchor": "middle", "class": "gpt-axis" }, fmt(v, 1)));
    });
    if (o.xlabel) svg.appendChild(svgEl("text", { x: (L + W - R) / 2, y: H - 4, "text-anchor": "middle", "class": "gpt-axis" }, o.xlabel));
    series.forEach(function (s) {
      if (s.kind === "dots") {
        s.pts.forEach(function (p) { svg.appendChild(svgEl("circle", { cx: X(p[0]), cy: Y(p[1]), r: 4, "class": s.cls })); });
      } else {
        var d = s.pts.filter(function (p) { return isFinite(p[1]); })
          .map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join("");
        if (d) svg.appendChild(svgEl("path", { d: d, "class": s.cls }));
      }
    });
  }

  /* ======================================================= Demo 1: phrases */
  function demoPhrase(root) {
    var ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ ";
    var input = $(root, "[data-target]");
    var getPop = bindRange(root, "pop"), getMut = bindRange(root, "mut"), getTour = bindRange(root, "tour");
    var pop, gen, timer, target, history;

    function fitness(s) { var f = 0; for (var i = 0; i < s.length; i++) if (s[i] === target[i]) f++; return f; }
    function randStr() { var s = ""; for (var i = 0; i < target.length; i++) s += pick(ALPHA); return s; }
    function tournament() {
      var best = null;
      for (var i = 0; i < getTour(); i++) { var c = pick(pop); if (!best || c.f > best.f) best = c; }
      return best.s;
    }
    function reset() {
      stop();
      target = (input.value || "GENETIC PROGRAMMING").toUpperCase().replace(/[^A-Z ]/g, "").slice(0, 40) || "GENETIC PROGRAMMING";
      input.value = target;
      pop = [];
      for (var i = 0; i < getPop(); i++) { var s = randStr(); pop.push({ s: s, f: fitness(s) }); }
      gen = 0; history = [];
      render();
    }
    function step() {
      var next = [], best = pop.reduce(function (a, b) { return b.f > a.f ? b : a; });
      next.push(best); // elitism: keep the best
      while (next.length < getPop()) {
        var a = tournament(), b = tournament(), cut = randInt(target.length), child = "";
        for (var i = 0; i < target.length; i++) {
          var ch = i < cut ? a[i] : b[i];
          if (rand() < getMut() / 100) ch = pick(ALPHA);
          child += ch;
        }
        next.push({ s: child, f: fitness(child) });
      }
      pop = next; gen++;
      render();
      if (pop[0].f === target.length || gen >= 2000) stop();
    }
    function render() {
      var sorted = pop.slice().sort(function (a, b) { return b.f - a.f; });
      var best = sorted[0];
      history.push([gen, best.f]);
      $(root, '[data-stat="gen"]').textContent = gen;
      $(root, '[data-stat="best"]').textContent = best.f + " / " + target.length;
      $(root, '[data-stat="odds"]').textContent = "1 in 27^" + target.length + " ≈ 10^" + Math.round(target.length * Math.log10(27));
      var html = "";
      for (var i = 0; i < best.s.length; i++) {
        var ok = best.s[i] === target[i];
        html += '<span class="' + (ok ? "gpt-ok" : "gpt-bad") + '">' + (best.s[i] === " " ? "&nbsp;" : best.s[i]) + "</span>";
      }
      $(root, "[data-best]").innerHTML = html;
      $(root, "[data-top]").innerHTML = sorted.slice(1, 7).map(function (p) {
        return "<li><code>" + p.s.replace(/ /g, "·") + "</code> <span>" + p.f + "</span></li>";
      }).join("");
      plot($(root, "svg"), [{ pts: history, kind: "line", cls: "gpt-line" }],
        { xmin: 0, xmax: Math.max(10, gen), ymin: 0, ymax: target.length, xlabel: "generation" });
    }
    function run() { stop(); timer = setInterval(step, 40); setRunning(true); }
    function stop() { clearInterval(timer); timer = null; setRunning(false); }
    function setRunning(on) { $(root, '[data-act="run"]').textContent = on ? "Pause" : "Run"; }

    $(root, '[data-act="run"]').addEventListener("click", function () { timer ? stop() : run(); });
    $(root, '[data-act="step"]').addEventListener("click", function () { stop(); step(); });
    $(root, '[data-act="reset"]').addEventListener("click", reset);
    input.addEventListener("change", reset);
    reset();
  }

  /* ==================================================== Demo 2: tree explorer */
  function demoTree(root) {
    var tree, getDepth = bindRange(root, "depth", function () { if (tree) newTree(); });
    var getX = bindRange(root, "x", function () { if (tree) render(); });
    var method = "grow";
    function newTree() {
      do { tree = grow(getDepth(), method === "full"); } while (method === "grow" && depth(tree) < 2 && getDepth() >= 2);
      render();
    }
    function render() {
      drawTree($(root, "svg"), tree, { values: true, x: getX() });
      $(root, "[data-formula]").textContent = toStr(tree, true);
      $(root, "[data-result]").textContent = fmt(evaluate(tree, getX()), 3);
      $(root, '[data-stat="size"]').textContent = size(tree);
      $(root, '[data-stat="depth"]').textContent = depth(tree);
    }
    root.querySelectorAll("[data-method]").forEach(function (b) {
      b.addEventListener("click", function () {
        method = b.getAttribute("data-method");
        root.querySelectorAll("[data-method]").forEach(function (o) { o.classList.toggle("is-on", o === b); });
        newTree();
      });
    });
    $(root, '[data-act="new"]').addEventListener("click", newTree);
    newTree();
  }

  /* =============================================== Demo 3: genetic operators */
  function demoOps(root) {
    var p1, p2, mode = "x";
    function parents() {
      p1 = grow(3, false); p2 = grow(3, false);
      while (depth(p1) < 2) p1 = grow(3, false);
      while (depth(p2) < 2) p2 = grow(3, false);
    }
    function crossoverShow() {
      mode = "x";
      var r = crossover(p1, p2, 7, true);
      var a = copy(p1), b = copy(p2);
      // highlight the chosen subtrees in copies of the parents
      var na = nodes(a)[r.idx1], nb = nodes(b)[r.idx2];
      if (na) mark(na, "a"); if (nb) mark(nb, "b");
      draw(a, b, r.c1, r.c2, "Parent 1", "Parent 2", "Child 1", "Child 2");
      $(root, "[data-explain]").innerHTML = 'Crossover picked the <b class="gpt-tag-a">orange</b> subtree in parent 1 and the <b class="gpt-tag-b">blue</b> subtree in parent 2, then <b>swapped</b> them. Each child keeps most of one parent and borrows a building block from the other.';
    }
    function mutationShow() {
      mode = "m";
      var r = mutate(p1, 7, true);
      var a = copy(p1), na = nodes(a)[r.idx];
      if (na) mark(na, "a");
      draw(a, null, r.child, null, "Parent", "", "Child", "");
      $(root, "[data-explain]").innerHTML = 'Mutation picked the <b class="gpt-tag-a">orange</b> subtree and replaced it with a brand-new <b class="gpt-tag-m">green</b> random subtree. It brings in fresh material that no parent had.';
    }
    function draw(a, b, c1, c2, la, lb, lc1, lc2) {
      var cells = root.querySelectorAll("[data-cell]");
      [[a, la], [b, lb], [c1, lc1], [c2, lc2]].forEach(function (pair, i) {
        var cell = cells[i];
        cell.style.display = pair[0] ? "" : "none";
        if (!pair[0]) return;
        cell.querySelector("figcaption").textContent = pair[1] + ":  " + toStr(pair[0], true);
        drawTree(cell.querySelector("svg"), pair[0]);
      });
    }
    $(root, '[data-act="x"]').addEventListener("click", crossoverShow);
    $(root, '[data-act="m"]').addEventListener("click", mutationShow);
    $(root, '[data-act="new"]').addEventListener("click", function () { parents(); mode === "x" ? crossoverShow() : mutationShow(); });
    parents(); crossoverShow();
  }

  /* ================================================== Targets for regression */
  var TARGETS = {
    quad: { label: "x² + x", f: function (x) { return x * x + x; }, lo: -1, hi: 1 },
    cubic: { label: "x³ − x", f: function (x) { return x * x * x - x; }, lo: -1.5, hi: 1.5 },
    koza: { label: "x⁴ + x³ + x² + x", f: function (x) { return x * x * x * x + x * x * x + x * x + x; }, lo: -1, hi: 1 },
    shift: { label: "2x² − 3", f: function (x) { return 2 * x * x - 3; }, lo: -2, hi: 2 },
    sine: { label: "sin(x)", f: Math.sin, lo: -3, hi: 3 }
  };
  function dataFor(t) {
    var pts = [];
    for (var i = 0; i <= 20; i++) { var x = t.lo + (t.hi - t.lo) * i / 20; pts.push([x, t.f(x)]); }
    return pts;
  }
  function rmse(tree, data) {
    var s = 0;
    for (var i = 0; i < data.length; i++) { var e = evaluate(tree, data[i][0]) - data[i][1]; s += e * e; }
    var r = Math.sqrt(s / data.length);
    return isFinite(r) ? r : 1e9;
  }
  function curve(tree, t) {
    var pts = [];
    for (var i = 0; i <= 100; i++) { var x = t.lo + (t.hi - t.lo) * i / 100; pts.push([x, evaluate(tree, x)]); }
    return pts;
  }

  /* ===================================================== Demo 4: fitness lab */
  function demoFitness(root) {
    var t = TARGETS.quad, data = dataFor(t);
    var candidates = [
      { label: "x", tree: { t: "x" } },
      { label: "x × x", tree: { t: "f", op: "*", k: [{ t: "x" }, { t: "x" }] } },
      { label: "x × x + 1", tree: { t: "f", op: "+", k: [{ t: "f", op: "*", k: [{ t: "x" }, { t: "x" }] }, { t: "c", v: 1 }] } },
      { label: "x × x + x", tree: { t: "f", op: "+", k: [{ t: "f", op: "*", k: [{ t: "x" }, { t: "x" }] }, { t: "x" }] } }
    ];
    var btns = $(root, "[data-cands]");
    candidates.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "gpt-chip"; b.textContent = c.label;
      b.addEventListener("click", function () { show(i); });
      btns.appendChild(b);
    });
    function show(i) {
      var c = candidates[i];
      btns.querySelectorAll("button").forEach(function (b, j) { b.classList.toggle("is-on", i === j); });
      var series = [{ pts: data, kind: "dots", cls: "gpt-target" }, { pts: curve(c.tree, t), kind: "line", cls: "gpt-line" }];
      // error bars from each point to the candidate
      plot($(root, "svg"), series, { xmin: t.lo, xmax: t.hi, ymin: -1, ymax: 2.5, xlabel: "x" });
      var svg = $(root, "svg"), W = 520, H = 300, L = 48, R = 12, T = 12, B = 34;
      data.forEach(function (p) {
        var X = L + (p[0] - t.lo) / (t.hi - t.lo) * (W - L - R);
        var y1 = T + (1 - (p[1] + 1) / 3.5) * (H - T - B), y2 = T + (1 - (Math.max(-1, Math.min(2.5, evaluate(c.tree, p[0]))) + 1) / 3.5) * (H - T - B);
        svg.insertBefore(svgEl("line", { x1: X, x2: X, y1: y1, y2: y2, "class": "gpt-err" }), svg.firstChild);
      });
      var e = rmse(c.tree, data);
      $(root, "[data-rmse]").textContent = fmt(e, 3);
      $(root, "[data-verdict]").textContent = e < 1e-9 ? "Perfect fit: this is the target program!" : e < 0.3 ? "Close: small errors remain." : "Poor fit: large errors.";
    }
    show(0);
  }

  /* ===================================================== Demo 5: a full GP run */
  function demoRun(root) {
    var getPop = bindRange(root, "pop"), getGens = bindRange(root, "gens"), getTour = bindRange(root, "tour");
    var getMut = bindRange(root, "mut");
    var sel = $(root, "[data-target-fn]"), pars = $(root, "[data-parsimony]");
    var pop, gen, timer, t, data, hist;
    var MAXD = 8;

    function score(ind) { return ind.e + (pars.checked ? 0.002 * ind.size : 0); }
    function evalInd(tree) { return { tree: tree, e: rmse(tree, data), size: size(tree) }; }
    function tournament() {
      var best = null;
      for (var i = 0; i < getTour(); i++) { var c = pick(pop); if (!best || score(c) < score(best)) best = c; }
      return best;
    }
    function reset() {
      stop();
      t = TARGETS[sel.value]; data = dataFor(t);
      pop = []; hist = [];
      var n = getPop();
      for (var i = 0; i < n; i++) {
        // ramped half-and-half: depths 2–4, half full and half grow
        var d = 2 + (i % 3), full = i % 2 === 0;
        pop.push(evalInd(grow(d, full)));
      }
      gen = 0;
      record(); render();
    }
    function record() {
      var best = pop.reduce(function (a, b) { return b.e < a.e ? b : a; });
      var avg = pop.reduce(function (s, p) { return s + p.size; }, 0) / pop.length;
      hist.push({ gen: gen, best: best.e, avg: avg });
    }
    function step() {
      var n = getPop(), pm = getMut() / 100, next = [];
      var elite = pop.reduce(function (a, b) { return score(b) < score(a) ? b : a; });
      next.push(elite);
      // each new child is made by exactly one operator, so the rates are per child:
      // mutation with probability pm, crossover 0.8, otherwise reproduction
      while (next.length < n) {
        var r = rand();
        if (r < pm) {
          next.push(evalInd(mutate(tournament().tree, MAXD).child));
        } else if (r < pm + 0.8) {
          // one-offspring crossover: keep the first child of the swap
          next.push(evalInd(crossover(tournament().tree, tournament().tree, MAXD).c1));
        } else {
          next.push(tournament()); // reproduction: copy unchanged
        }
      }
      pop = next; gen++;
      record(); render();
      var best = pop.reduce(function (a, b) { return b.e < a.e ? b : a; });
      if (gen >= getGens() || best.e < 1e-6) stop();
    }
    function render() {
      var best = pop.reduce(function (a, b) { return b.e < a.e ? b : a; });
      $(root, '[data-stat="gen"]').textContent = gen;
      $(root, '[data-stat="err"]').textContent = fmt(best.e, 4);
      $(root, '[data-stat="size"]').textContent = best.size;
      $(root, '[data-stat="avg"]').textContent = fmt(hist[hist.length - 1].avg, 1);
      $(root, "[data-formula]").textContent = toStr(best.tree, true);
      $(root, "[data-solved]").hidden = best.e >= 1e-6;
      var ys = data.map(function (p) { return p[1]; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), m = (hi - lo) * 0.25 + 0.2;
      plot($(root, '[data-plot="fit"]'), [{ pts: data, kind: "dots", cls: "gpt-target" }, { pts: curve(best.tree, t), kind: "line", cls: "gpt-line" }],
        { xmin: t.lo, xmax: t.hi, ymin: lo - m, ymax: hi + m, xlabel: "x   (dots: target data, line: best program)" });
      plot($(root, '[data-plot="err"]'), [{ pts: hist.map(function (h) { return [h.gen, h.best]; }), kind: "line", cls: "gpt-line" }],
        { xmin: 0, xmax: Math.max(5, gen), log: true, ymin: -3, ymax: 1, xlabel: "generation   (best error, log scale)" });
      plot($(root, '[data-plot="size"]'), [{ pts: hist.map(function (h) { return [h.gen, h.avg]; }), kind: "line", cls: "gpt-line gpt-line--amber" }],
        { xmin: 0, xmax: Math.max(5, gen), ymin: 0, xlabel: "generation   (average program size)" });
      drawTree($(root, '[data-tree]'), best.tree);
    }
    function run() { stop(); timer = setInterval(step, 160); setRunning(true); }
    function stop() { clearInterval(timer); timer = null; setRunning(false); }
    function setRunning(on) { $(root, '[data-act="run"]').textContent = on ? "Pause" : "Run"; }

    $(root, '[data-act="run"]').addEventListener("click", function () {
      if (timer) return stop();
      if (gen >= getGens()) reset();
      run();
    });
    $(root, '[data-act="step"]').addEventListener("click", function () { stop(); step(); });
    $(root, '[data-act="reset"]').addEventListener("click", reset);
    sel.addEventListener("change", reset);
    reset();
  }

  /* ============================================================ Quiz */
  function quiz(root) {
    root.querySelectorAll("[data-q]").forEach(function (q) {
      var fb = q.querySelector("[data-feedback]");
      q.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          var ok = b.hasAttribute("data-correct");
          q.querySelectorAll("button").forEach(function (o) { o.classList.remove("is-right", "is-wrong"); });
          b.classList.add(ok ? "is-right" : "is-wrong");
          fb.textContent = (ok ? "✓ Correct. " : "✗ Not quite. ") + b.getAttribute("data-why");
          fb.className = "gpt-feedback " + (ok ? "is-right" : "is-wrong");
        });
      });
    });
  }

  /* ======================================================= Python code panels */
  var CODE_BASE = "/assets/code/gp-tutorial/";
  var PY_KEYWORDS = ("False None True and as assert break class continue def del elif else except finally for " +
    "from global if import in is lambda nonlocal not or pass raise return try while with yield").split(" ");

  function escapeHtml(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* A small Python highlighter: comments, strings, keywords, function names and numbers. */
  function highlightPython(src) {
    var out = "", i = 0, n = src.length, m;
    function span(cls, text) { return '<span class="' + cls + '">' + escapeHtml(text) + "</span>"; }
    while (i < n) {
      var rest = src.slice(i);
      if (src[i] === "#") {
        var end = src.indexOf("\n", i); if (end < 0) end = n;
        out += span("py-com", src.slice(i, end)); i = end;
      } else if ((m = rest.match(/^[rbfRBF]{0,2}("""|''')/))) {
        var close = src.indexOf(m[1], i + m[0].length);
        close = close < 0 ? n : close + 3;
        out += span("py-str", src.slice(i, close)); i = close;
      } else if ((m = rest.match(/^[rbfRBF]{0,2}("|')/))) {
        var quote = m[1], j = i + m[0].length;
        while (j < n && src[j] !== quote && src[j] !== "\n") j += src[j] === "\\" ? 2 : 1;
        out += span("py-str", src.slice(i, j + 1)); i = j + 1;
      } else if ((m = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/))) {
        var word = m[0];
        if (PY_KEYWORDS.indexOf(word) >= 0) out += span("py-kw", word);
        else if (/\b(def|class)\s+$/.test(src.slice(Math.max(0, i - 10), i))) out += span("py-def", word);
        else out += escapeHtml(word);
        i += word.length;
      } else if ((m = rest.match(/^\d+(\.\d+)?(e[-+]?\d+)?/))) {
        out += span("py-num", m[0]); i += m[0].length;
      } else {
        out += escapeHtml(src[i]); i++;
      }
    }
    return out;
  }

  /* Copy text to the clipboard. Tries the modern Clipboard API, then the older
     execCommand method; if both are blocked, selects the code so the user can
     press Ctrl/Cmd+C. */
  function copyText(text, button, codeEl) {
    var old = button.innerHTML;
    function done(ok) {
      if (!ok) {
        var range = document.createRange();
        range.selectNodeContents(codeEl);
        var selection = window.getSelection();
        selection.removeAllRanges(); selection.addRange(range);
      }
      button.innerHTML = ok ? '<i class="fas fa-check" aria-hidden="true"></i> Copied!' : "Code selected: press Ctrl/Cmd+C";
      setTimeout(function () { button.innerHTML = old; }, 2500);
    }
    function legacy() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
    } else {
      legacy();
    }
  }

  /* Adds a "Show Python code" button to a demo; the code is fetched when first opened. */
  function codePanel(demo) {
    var file = demo.getAttribute("data-code"), path = CODE_BASE + file, source = null;
    var bar = document.createElement("div");
    bar.className = "gpt-codebar";
    bar.innerHTML = '<button type="button" class="btn-action" aria-expanded="false">' +
      '<i class="fab fa-python" aria-hidden="true"></i> <span>Show Python code</span></button>';
    var panel = document.createElement("div");
    panel.className = "gpt-code";
    panel.hidden = true;
    panel.innerHTML =
      '<div class="gpt-code__head"><span class="gpt-code__file"><i class="fab fa-python" aria-hidden="true"></i> ' + file + "</span>" +
      '<span class="gpt-code__actions">' +
      '<button type="button" class="gpt-chip" data-copy><i class="fas fa-copy" aria-hidden="true"></i> Copy</button>' +
      '<a class="gpt-chip" href="' + path + '" download><i class="fas fa-download" aria-hidden="true"></i> Download .py</a>' +
      "</span></div>" +
      '<p class="gpt-code__how">Runs with Python 3.8+ and no extra packages: save the file and run <code>python ' + file + "</code></p>" +
      '<pre><code class="language-python">Loading…</code></pre>';
    demo.appendChild(bar);
    demo.appendChild(panel);

    var toggle = bar.querySelector("button"), codeEl = panel.querySelector("pre code");
    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector("span").textContent = open ? "Hide Python code" : "Show Python code";
      if (open && source === null) {
        fetch(location.origin + path).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(function (text) { source = text; codeEl.innerHTML = highlightPython(text); })
          .catch(function () { codeEl.textContent = "Could not load the code. Use the Download button instead."; });
      }
    });
    panel.querySelector("[data-copy]").addEventListener("click", function () {
      if (source !== null) copyText(source, this, codeEl);
    });
  }

  /* ============================================================ boot */
  function boot() {
    var map = { phrase: demoPhrase, tree: demoTree, ops: demoOps, fitness: demoFitness, run: demoRun, quiz: quiz };
    document.querySelectorAll("[data-demo]").forEach(function (el) {
      var f = map[el.getAttribute("data-demo")];
      if (f) { try { f(el); } catch (e) { console.error("GP tutorial demo failed:", e); } }
    });
    document.querySelectorAll("[data-code]").forEach(codePanel);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
