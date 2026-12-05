/* Interactive demos for the tutorial "Explainable AI by Genetic Programming"
   (/tutorials/xgp-tutorial/). Plain JavaScript, no dependencies. Each demo
   looks for its root element ([data-demo="..."]) and does nothing if missing.
   Quizzes and "Show Python code" panels live in tutorial-common.js. */
(function () {
  "use strict";

  /* ================================================================ utils */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function ri(n, r) { return Math.floor(r() * n); }
  function pick(a, r) { return a[ri(a.length, r)]; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function $(root, sel) { return root.querySelector(sel); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function svgEl(tag, attrs, text) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function fmt(v, d) {
    if (!isFinite(v)) return "∞";
    var s = (+v).toFixed(d === undefined ? 2 : d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s === "-0" ? "0" : s;
  }
  function bindRange(root, name, cb) {
    var input = $(root, '[data-range="' + name + '"]');
    var out = $(root, '[data-out="' + name + '"]');
    function update() { if (out) out.textContent = input.value; if (cb) cb(+input.value); }
    input.addEventListener("input", update);
    update();
    return function () { return +input.value; };
  }
  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }

  /* ============================================================ GP trees */
  // A node is {op, k:[children]}, {v:"name"} (a variable) or {c:number} (a constant).
  var OPS = {
    "+": { a: 2, s: "+", p: 1, f: function (a, b) { return a + b; } },
    "-": { a: 2, s: "−", p: 1, f: function (a, b) { return a - b; } },
    "*": { a: 2, s: "×", p: 2, f: function (a, b) { return a * b; } },
    "/": { a: 2, s: "÷", p: 2, f: function (a, b) { return Math.abs(b) < 1e-6 ? 1 : a / b; } },
    sin: { a: 1, s: "sin", f: Math.sin, na: true },
    cos: { a: 1, s: "cos", f: Math.cos, na: true },
    exp: { a: 1, s: "exp", f: function (a) { return Math.exp(Math.min(a, 20)); }, na: true },
    log: { a: 1, s: "log", f: function (a) { return Math.log(Math.abs(a) + 1e-6); }, na: true }
  };
  function F(op) { return { op: op, k: Array.prototype.slice.call(arguments, 1) }; }
  function V(name) { return { v: name }; }
  function C(c) { return { c: c }; }
  function isC(n) { return n.c !== undefined; }
  function evalT(n, env) {
    if (n.c !== undefined) return n.c;
    if (n.v !== undefined) return env[n.v];
    var o = OPS[n.op];
    return o.a === 1 ? o.f(evalT(n.k[0], env)) : o.f(evalT(n.k[0], env), evalT(n.k[1], env));
  }
  function size(n) { return n.k ? n.k.reduce(function (s, c) { return s + size(c); }, 1) : 1; }
  function depth(n) { return n.k ? 1 + Math.max.apply(null, n.k.map(depth)) : 0; }
  function copy(n) { return n.k ? { op: n.op, k: n.k.map(copy) } : n.v !== undefined ? { v: n.v } : { c: n.c }; }
  // Pre-order list of {n, parent, i} so that subtrees can be replaced in place.
  function walk(t) {
    var out = [];
    (function go(n, parent, i) { out.push({ n: n, parent: parent, i: i }); if (n.k) n.k.forEach(function (c, j) { go(c, n, j); }); })(t, null, -1);
    return out;
  }
  function replaceAt(root, spot, sub) { if (!spot.parent) return sub; spot.parent.k[spot.i] = sub; return root; }
  function fmtC(c) { return fmt(c, 3); }
  function str(n, pp, right) {
    if (n.c !== undefined) return n.c < 0 ? "(" + fmtC(n.c) + ")" : fmtC(n.c);
    if (n.v !== undefined) return n.v;
    var o = OPS[n.op];
    if (o.a === 1) return o.s + "(" + str(n.k[0], 0) + ")";
    var s = str(n.k[0], o.p, false) + " " + o.s + " " + str(n.k[1], o.p, true);
    return (o.p < (pp || 0) || (o.p === pp && right)) ? "(" + s + ")" : s;
  }
  function label(n) { return n.c !== undefined ? fmtC(n.c) : n.v !== undefined ? n.v : OPS[n.op].s; }

  /* Draw a tree. opts.cls(n) adds a class, opts.sub(n) writes a line under a node. */
  function drawTree(svg, tree, opts) {
    opts = opts || {};
    clear(svg);
    var leafX = 0, laid = [];
    (function place(n, d) {
      if (n.k) {
        n.k.forEach(function (c) { place(c, d + 1); });
        n._x = (n.k[0]._x + n.k[n.k.length - 1]._x) / 2;
      } else n._x = leafX++;
      n._d = d; laid.push(n);
    })(tree, 0);
    var sx = opts.sx || 44, sy = opts.sy || (opts.sub ? 66 : 56), r = opts.r || 16;
    var w = Math.max(1, leafX) * sx + 8, h = (depth(tree) + 1) * sy + (opts.sub ? 10 : 0);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.style.maxWidth = Math.min(w * (opts.scale || 1.1), 900) + "px";
    function X(n) { return 4 + n._x * sx + sx / 2; }
    function Y(n) { return r + 6 + n._d * sy; }
    laid.forEach(function (n) {
      if (n.k) n.k.forEach(function (c) {
        var extra = opts.cls ? opts.cls(c) : "";
        svg.appendChild(svgEl("line", { x1: X(n), y1: Y(n), x2: X(c), y2: Y(c), "class": "gpt-edge" + (extra ? " " + extra : "") }));
      });
    });
    laid.forEach(function (n) {
      var extra = opts.cls ? opts.cls(n) : "";
      var g = svgEl("g", { "class": "gpt-node gpt-node--" + (n.k ? "fn" : "term") + (extra ? " " + extra : "") });
      g.appendChild(svgEl("circle", { cx: X(n), cy: Y(n), r: r }));
      var lab = label(n);
      g.appendChild(svgEl("text", { x: X(n), y: Y(n) + 4.5, "text-anchor": "middle", "class": lab.length > 3 ? "is-long" : "" }, lab));
      if (opts.sub) {
        var s = opts.sub(n);
        if (s) g.appendChild(svgEl("text", { x: X(n), y: Y(n) + r + 13, "text-anchor": "middle", "class": "gpt-val" }, s));
      }
      svg.appendChild(g);
    });
  }

  /* =========================================================== a small GP */
  // cfg: {vars, ops, consts, pConst, rng}
  function GPKit(cfg) {
    var r = cfg.rng;
    function term() { return (cfg.consts.length && r() < cfg.pConst) ? C(pick(cfg.consts, r)) : V(pick(cfg.vars, r)); }
    function gen(d, full) {
      if (d === 0 || (!full && r() < 0.35)) return term();
      var op = pick(cfg.ops, r), o = OPS[op], k = [];
      for (var i = 0; i < o.a; i++) k.push(gen(d - 1, full));
      return { op: op, k: k };
    }
    function init(n, minD, maxD) {
      var pop = [];
      for (var i = 0; i < n; i++) pop.push(gen(minD + i % (maxD - minD + 1), i % 2 === 0));
      return pop;
    }
    // Koza's 90/10 rule: pick an inner node 90% of the time.
    function pickSpot(t) {
      var all = walk(t), inner = all.filter(function (s) { return s.n.k; });
      return (inner.length && r() < 0.9) ? pick(inner, r) : pick(all, r);
    }
    function crossover(a, b) {
      var c = copy(a), s = pickSpot(c), d = pickSpot(b);
      return replaceAt(c, s, copy(d.n));
    }
    function mutate(a) {
      var c = copy(a), s = pickSpot(c);
      return replaceAt(c, s, gen(ri(4, r), false));
    }
    return { gen: gen, init: init, crossover: crossover, mutate: mutate, rng: r };
  }
  function rmse(t, data) {
    var s = 0;
    for (var i = 0; i < data.length; i++) { var e = evalT(t, data[i].env) - data[i].y; s += e * e; }
    var v = Math.sqrt(s / data.length);
    return isFinite(v) ? v : 1e9;
  }

  /* ================================================================ charts */
  function lineChart(svg, series, o) {
    clear(svg);
    var W = 520, H = o.H || 260, L = 46, R = 10, T = 10, B = 32;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var xs = [], ys = [];
    series.forEach(function (s) { s.pts.forEach(function (p) { if (isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } }); });
    if (!xs.length) { xs = [0, 1]; ys = [0, 1]; }
    var xmin = o.xmin !== undefined ? o.xmin : Math.min.apply(null, xs), xmax = o.xmax !== undefined ? o.xmax : Math.max.apply(null, xs);
    var ymin = o.ymin !== undefined ? o.ymin : Math.min.apply(null, ys), ymax = o.ymax !== undefined ? o.ymax : Math.max.apply(null, ys);
    if (ymax - ymin < 1e-9) { ymax += 1; ymin -= 1; }
    if (xmax - xmin < 1e-9) xmax += 1;
    function X(v) { return L + (v - xmin) / (xmax - xmin) * (W - L - R); }
    function Y(v) { v = Math.max(ymin, Math.min(ymax, v)); return T + (1 - (v - ymin) / (ymax - ymin)) * (H - T - B); }
    for (var i = 0; i <= 4; i++) {
      var gv = ymin + (ymax - ymin) * i / 4, gy = Y(gv);
      svg.appendChild(svgEl("line", { x1: L, x2: W - R, y1: gy, y2: gy, "class": "gpt-grid" }));
      svg.appendChild(svgEl("text", { x: L - 5, y: gy + 4, "text-anchor": "end", "class": "gpt-axis" }, fmt(gv, Math.abs(ymax - ymin) < 5 ? 2 : 0)));
    }
    [xmin, (xmin + xmax) / 2, xmax].forEach(function (v) {
      svg.appendChild(svgEl("text", { x: X(v), y: H - B + 15, "text-anchor": "middle", "class": "gpt-axis" }, o.xint ? String(Math.round(v)) : fmt(v, 1)));
    });
    if (o.xlabel) svg.appendChild(svgEl("text", { x: (L + W - R) / 2, y: H - 3, "text-anchor": "middle", "class": "gpt-axis" }, o.xlabel));
    series.forEach(function (s) {
      if (s.kind === "dots") {
        s.pts.forEach(function (p) {
          var c = svgEl("circle", { cx: X(p[0]), cy: Y(p[1]), r: s.r || 3.5, "class": s.cls + (p[2] && p[2].cls ? " " + p[2].cls : "") });
          if (p[2] && p[2].onclick) { c.style.cursor = "pointer"; c.addEventListener("click", p[2].onclick); }
          if (p[2] && p[2].title) c.appendChild(svgEl("title", {}, p[2].title));
          svg.appendChild(c);
        });
      } else {
        var d = s.pts.filter(function (p) { return isFinite(p[1]); })
          .map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join("");
        if (d) svg.appendChild(svgEl("path", { d: d, "class": s.cls }));
      }
    });
    return { X: X, Y: Y };
  }
  // Diverging colour from teal (low) through white to amber (high), t in [0,1].
  function heat(t) {
    t = Math.max(0, Math.min(1, t));
    var a = [17, 104, 95], m = [247, 247, 242], b = [197, 138, 31], c;
    if (t < 0.5) { var u = t / 0.5; c = a.map(function (v, i) { return Math.round(v + (m[i] - v) * u); }); }
    else { var w = (t - 0.5) / 0.5; c = m.map(function (v, i) { return Math.round(v + (b[i] - v) * w); }); }
    return "rgb(" + c.join(",") + ")";
  }

  /* =================================== Demo 1: spot the Clever Hans model */
  function demoHans(root) {
    // Training photos: weight (kg), blue eyes (0/1), snow in the background (0/1).
    var BIASED = [
      ["Wolf", 42, 0, 1], ["Wolf", 36, 0, 1], ["Wolf", 31, 1, 1], ["Wolf", 47, 0, 1], ["Wolf", 28, 0, 1], ["Wolf", 39, 1, 1],
      ["Husky", 24, 1, 0], ["Husky", 30, 1, 0], ["Husky", 21, 0, 0], ["Husky", 33, 1, 0], ["Husky", 26, 0, 0], ["Husky", 19, 1, 0]
    ];
    var EXTRA = [["Husky", 22, 1, 1], ["Husky", 27, 0, 1], ["Wolf", 44, 0, 0], ["Wolf", 38, 1, 0]];
    var TESTS = [["Husky", 23, 1, 1, "a husky playing in the snow"], ["Wolf", 41, 0, 0, "a wolf on a summer meadow"],
      ["Wolf", 45, 0, 1, "a wolf in the snow"], ["Husky", 25, 1, 0, "a husky on a lawn"]];
    var FEATS = [{ name: "weight", unit: " kg" }, { name: "blue eyes", bin: true }, { name: "snow in background", bin: true }];
    var fixed = false, sel = 0;

    // Learn the best one-rule model "IF feature > threshold THEN Wolf" (the smallest tree GP could evolve).
    function learnRule(data) {
      var best = null;
      FEATS.forEach(function (f, j) {
        var vals = data.map(function (d) { return d[j + 1]; }).sort(function (a, b) { return a - b; });
        vals.forEach(function (v, i) {
          if (i && vals[i - 1] === v) return;
          var th = i ? (vals[i - 1] + v) / 2 : v - 1;
          [1, -1].forEach(function (dir) {
            var ok = data.filter(function (d) { return ((dir > 0 ? d[j + 1] > th : d[j + 1] < th) ? "Wolf" : "Husky") === d[0]; }).length;
            if (!best || ok > best.ok) best = { j: j, th: th, dir: dir, ok: ok };
          });
        });
      });
      return best;
    }
    function ruleText(rule) {
      var f = FEATS[rule.j];
      if (f.bin) return "IF " + (rule.dir > 0 ? "" : "NOT ") + f.name + " THEN Wolf ELSE Husky";
      return "IF " + f.name + (rule.dir > 0 ? " > " : " < ") + fmt(rule.th, 1) + f.unit + " THEN Wolf ELSE Husky";
    }
    function applyRule(rule, d) { return (rule.dir > 0 ? d[rule.j + 1] > rule.th : d[rule.j + 1] < rule.th) ? "Wolf" : "Husky"; }
    // The "black box": logistic regression on standardised inputs, trained by gradient descent.
    function learnBox(data) {
      var mu = [0, 1, 2].map(function (j) { return mean(data.map(function (d) { return d[j + 1]; })); });
      var sd = [0, 1, 2].map(function (j) { return Math.sqrt(mean(data.map(function (d) { return Math.pow(d[j + 1] - mu[j], 2); }))) || 1; });
      var w = [0, 0, 0], b = 0;
      for (var it = 0; it < 3000; it++) {
        var gw = [0, 0, 0], gb = 0;
        data.forEach(function (d) {
          var z = b, y = d[0] === "Wolf" ? 1 : 0;
          for (var j = 0; j < 3; j++) z += w[j] * (d[j + 1] - mu[j]) / sd[j];
          var e = 1 / (1 + Math.exp(-z)) - y;
          for (j = 0; j < 3; j++) gw[j] += e * (d[j + 1] - mu[j]) / sd[j];
          gb += e;
        });
        for (var j2 = 0; j2 < 3; j2++) w[j2] -= 0.1 * (gw[j2] / data.length + 0.01 * w[j2]);
        b -= 0.1 * gb / data.length;
      }
      return function (d) { var z = b; for (var j = 0; j < 3; j++) z += w[j] * (d[j + 1] - mu[j]) / sd[j]; return 1 / (1 + Math.exp(-z)); };
    }
    function photo(d, cls) {
      var wolf = d[0] === "Wolf";
      return '<span class="xgp-photo ' + (d[3] ? "is-snow " : "is-grass ") + (cls || "") + '">' +
        '<span class="xgp-photo__icon" aria-hidden="true">' + (wolf ? "🐺" : "🐕") + '</span>' +
        '<span class="xgp-photo__cap"><b>' + d[0] + '</b> · ' + d[1] + ' kg' + (d[2] ? ' · blue eyes' : '') + '</span></span>';
    }
    function render() {
      var data = fixed ? BIASED.concat(EXTRA) : BIASED;
      $(root, "[data-train]").innerHTML = data.map(function (d, i) { return photo(d, i >= BIASED.length ? "is-new" : ""); }).join("");
      var rule = learnRule(data), box = learnBox(data), t = TESTS[sel];
      var pBox = box(t), boxSays = pBox >= 0.5 ? "Wolf" : "Husky", gpSays = applyRule(rule, t);
      $(root, "[data-tests]").innerHTML = TESTS.map(function (d, i) {
        return '<button type="button" class="xgp-photo-btn' + (i === sel ? " is-on" : "") + '" data-t="' + i + '">' + photo(d) + '</button>';
      }).join("");
      $$(root, "[data-t]").forEach(function (b) { b.addEventListener("click", function () { sel = +b.getAttribute("data-t"); render(); }); });
      function verdict(say) { return say === t[0] ? '<span class="gpt-ok">✓ right</span>' : '<span class="gpt-bad">✗ wrong</span>'; }
      $(root, "[data-box]").innerHTML = '<b>' + boxSays + '</b> (' + Math.round(100 * Math.max(pBox, 1 - pBox)) + '% sure) ' + verdict(boxSays) +
        '<br><small>Why? The black box cannot tell you.</small>';
      $(root, "[data-gp]").innerHTML = '<b>' + gpSays + '</b> ' + verdict(gpSays) + '<br><code>' + ruleText(rule) + '</code>';
      var spurious = rule.j === 2;
      $(root, "[data-why]").innerHTML = spurious
        ? "<b>Caught a Clever Hans!</b> The readable model shows it learned <i>snow → wolf</i>, a coincidence of the training photos (every wolf was photographed in snow), not a property of wolves. The black box makes the same mistake on the husky in the snow, but nothing in its output warns you."
        : "<b>Fixed.</b> With huskies in the snow and wolves on grass in the training data, snow no longer predicts the label, and the readable model now uses <i>weight</i>, a real difference between the animals. Reading the model told us exactly what data to collect.";
      $(root, "[data-fix]").textContent = fixed ? "Back to the original photos" : "Add 4 photos: huskies in snow, wolves on grass";
    }
    $(root, "[data-fix]").addEventListener("click", function () { fixed = !fixed; render(); });
    render();
  }

  /* ============================================ Demo 2: be the model (simulate) */
  function demoSimulate(root) {
    var MODELS = {
      gp: { name: "Small GP model", tree: F("-", F("*", C(10), V("T")), F("*", C(50), V("R"))) },
      big: { name: "Bloated GP model", tree: F("+", F("-", F("*", V("T"), F("+", C(5), C(5))), F("*", V("R"), F("-", C(60), C(10)))), F("*", F("-", V("T"), V("T")), V("R"))) },
      nn: { name: "Neural network", nn: { w1: [[0.09, -1.2], [0.05, 0.8]], b1: [-1.5, -0.6], w2: [160, 70], b2: 150 } }
    };
    var TASKS = [{ T: 25, R: 0 }, { T: 18, R: 1 }, { T: 31, R: 1 }, { T: 12, R: 0 }];
    var cur = "gp", task = 0, started = 0, times = {};
    function predict(m, T, R) {
      if (m.tree) return evalT(m.tree, { T: T, R: R });
      var h = m.nn.w1.map(function (w, i) { return Math.tanh(w[0] * T + w[1] * R + m.nn.b1[i]); });
      return m.nn.b2 + m.nn.w2[0] * h[0] + m.nn.w2[1] * h[1];
    }
    function nnText(n) {
      return "h₁ = tanh(" + n.w1[0][0] + "·T " + (n.w1[0][1] < 0 ? "− " : "+ ") + Math.abs(n.w1[0][1]) + "·R − " + Math.abs(n.b1[0]) + ")<br>" +
        "h₂ = tanh(" + n.w1[1][0] + "·T + " + n.w1[1][1] + "·R − " + Math.abs(n.b1[1]) + ")<br>" +
        "sales = " + n.b2 + " + " + n.w2[0] + "·h₁ + " + n.w2[1] + "·h₂";
    }
    function show() {
      var m = MODELS[cur], t = TASKS[task];
      $$(root, "[data-model]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-model") === cur); });
      var svg = $(root, "[data-tree]");
      if (m.tree) {
        svg.style.display = ""; drawTree(svg, m.tree, { sx: 40, sy: 50, r: 15 });
        $(root, "[data-formula]").innerHTML = "<code>sales = " + str(m.tree) + "</code>";
      } else {
        svg.style.display = "none";
        $(root, "[data-formula]").innerHTML = '<code class="xgp-nn">' + nnText(m.nn) + "</code>";
      }
      $(root, "[data-q]").innerHTML = "Temperature <b>T = " + t.T + " °C</b>, rain <b>R = " + t.R + "</b> (" + (t.R ? "raining" : "dry") + "). How many ice creams does this model predict?";
      $(root, "[data-answer]").value = "";
      $(root, "[data-result]").innerHTML = "";
      started = performance.now();
    }
    function check() {
      var m = MODELS[cur], t = TASKS[task], truth = predict(m, t.T, t.R);
      var guess = parseFloat($(root, "[data-answer]").value);
      if (!isFinite(guess)) { $(root, "[data-result]").innerHTML = "Type a number first."; return; }
      var secs = (performance.now() - started) / 1000, ok = Math.abs(guess - truth) <= Math.max(5, 0.05 * Math.abs(truth));
      times[cur] = times[cur] || [];
      times[cur].push({ s: secs, ok: ok });
      $(root, "[data-result]").innerHTML = (ok ? '<span class="gpt-ok">✓ Correct</span>' : '<span class="gpt-bad">✗ Not quite</span>') +
        " The model says <b>" + fmt(truth, 1) + "</b>. You took <b>" + fmt(secs, 1) + " s</b>.";
      score();
    }
    function score() {
      $(root, "[data-score]").innerHTML = Object.keys(MODELS).map(function (k) {
        var t = times[k] || [];
        var ok = t.filter(function (x) { return x.ok; }).length;
        return "<tr><td>" + MODELS[k].name + "</td><td>" + (MODELS[k].tree ? size(MODELS[k].tree) + " nodes" : "6 weights + 3 biases, 2 tanh") +
          "</td><td>" + (t.length ? ok + " / " + t.length : "–") + "</td><td>" + (t.length ? fmt(mean(t.map(function (x) { return x.s; })), 1) + " s" : "–") + "</td></tr>";
      }).join("");
    }
    $$(root, "[data-model]").forEach(function (b) { b.addEventListener("click", function () { cur = b.getAttribute("data-model"); show(); }); });
    $(root, "[data-check]").addEventListener("click", check);
    $(root, "[data-answer]").addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    $(root, "[data-next]").addEventListener("click", function () { task = (task + 1) % TASKS.length; show(); });
    show(); score();
  }

  /* ======================================== Demo 3: bloat control strategies */
  function demoBloat(root) {
    var DATA = (function () {
      var r = mulberry32(7), out = [];
      for (var i = 0; i <= 20; i++) { var x = -2 + i * 0.2; out.push({ env: { x: x }, y: x * x * x - x + 1 + 0.15 * gauss(r) }); }
      return out;
    })();
    var NAMES = { none: "No control", depth: "Depth limit", penalty: "Linear penalty", lexi: "Lexicographic", double: "Double tournament", moo: "Multi-objective" };
    var history = {}, timer = null, state = null;
    var getBeta = bindRange(root, "beta"), getDepth = bindRange(root, "maxdepth");
    var strategySel = $(root, "[data-strategy]");
    function syncControls() {
      var s = strategySel.value;
      $(root, "[data-for=beta]").hidden = s !== "penalty";
      $(root, "[data-for=maxdepth]").hidden = s !== "depth";
      $(root, "[data-explain]").innerHTML = {
        none: "Plain GP: fitness is the error only. A generous depth cap of 17 (Koza's default) only stops programs exploding completely.",
        depth: "<b>Depth/size limit.</b> Any child deeper than the limit is thrown away and a parent is copied instead. Simple, but you must guess a good limit.",
        penalty: "<b>Parsimony pressure, linear penalty.</b> Fitness g = error + β × size. A larger β prefers smaller programs, at some cost in accuracy.",
        lexi: "<b>Lexicographic parsimony pressure.</b> In tournaments, lower error wins; if errors tie (rounded to 0.01), the smaller program wins.",
        double: "<b>Double tournament.</b> Contestants first win a small 'qualifier' tournament on size (the smaller wins 70% of the time), then the qualifiers compete on error.",
        moo: "<b>Multi-objective GP (NSGA-II).</b> Error and size are two objectives. Instead of one answer you get a <b>Pareto front</b> of trade-offs to choose from."
      }[s];
    }
    strategySel.addEventListener("change", syncControls);
    syncControls();

    function newRun() {
      var s = strategySel.value, r = mulberry32((Math.random() * 1e9) | 0);
      var kit = GPKit({ vars: ["x"], ops: ["+", "-", "*", "/"], consts: [1, 2, 0.5], pConst: 0.25, rng: r });
      var pop = kit.init(200, 2, 4).map(function (t) { return mk(t); });
      state = { s: s, kit: kit, r: r, pop: pop, gen: 0, beta: getBeta() / 1000, maxD: s === "depth" ? getDepth() : 17, sizes: [], errs: [] };
      history[s] = { sizes: state.sizes, errs: state.errs, label: NAMES[s] + (s === "penalty" ? " β=" + fmt(state.beta, 3) : s === "depth" ? " " + state.maxD : "") };
      record();
    }
    function mk(t) { return { t: t, err: rmse(t, DATA), size: size(t) }; }
    function key(ind) {
      var s = state.s;
      if (s === "penalty") return ind.err + state.beta * ind.size;
      return ind.err;
    }
    function better(a, b) {
      if (state.s === "lexi") {
        var ea = Math.round(a.err * 100), eb = Math.round(b.err * 100);
        return ea !== eb ? ea < eb : a.size < b.size;
      }
      return key(a) < key(b);
    }
    function tour(k) {
      var best = null;
      for (var i = 0; i < k; i++) { var c = pick(state.pop, state.r); if (!best || better(c, best)) best = c; }
      return best;
    }
    function select() {
      if (state.s === "double") {
        var best = null;
        for (var i = 0; i < 4; i++) {
          var a = pick(state.pop, state.r), b = pick(state.pop, state.r);
          var small = a.size <= b.size ? a : b, big = small === a ? b : a;
          var q = state.r() < 0.7 ? small : big;
          if (!best || q.err < best.err) best = q;
        }
        return best;
      }
      return tour(4);
    }
    function child(p1, p2) {
      var x = state.r(), t;
      if (x < 0.8) t = state.kit.crossover(p1.t, p2.t);
      else if (x < 0.95) t = state.kit.mutate(p1.t);
      else t = copy(p1.t);
      if (depth(t) > state.maxD) t = copy(p1.t);
      return mk(t);
    }
    // NSGA-II: non-dominated fronts and crowding distance on (error, size).
    function fronts(pop) {
      var n = pop.length, S = [], cnt = [], F = [[]];
      for (var i = 0; i < n; i++) {
        S[i] = []; cnt[i] = 0;
        for (var j = 0; j < n; j++) {
          if (i === j) continue;
          var a = pop[i], b = pop[j];
          if (a.err <= b.err && a.size <= b.size && (a.err < b.err || a.size < b.size)) S[i].push(j);
          else if (b.err <= a.err && b.size <= a.size && (b.err < a.err || b.size < a.size)) cnt[i]++;
        }
        if (!cnt[i]) { pop[i].rank = 0; F[0].push(i); }
      }
      for (var f = 0; F[f].length; f++) {
        var next = [];
        F[f].forEach(function (i) { S[i].forEach(function (j) { if (--cnt[j] === 0) { pop[j].rank = f + 1; next.push(j); } }); });
        F.push(next);
      }
      F.pop();
      F.forEach(function (fr) {
        fr.forEach(function (i) { pop[i].crowd = 0; });
        ["err", "size"].forEach(function (k) {
          var s = fr.slice().sort(function (a, b) { return pop[a][k] - pop[b][k]; });
          var lo = pop[s[0]][k], hi = pop[s[s.length - 1]][k];
          pop[s[0]].crowd = pop[s[s.length - 1]].crowd = Infinity;
          for (var m = 1; m < s.length - 1; m++) pop[s[m]].crowd += (pop[s[m + 1]][k] - pop[s[m - 1]][k]) / ((hi - lo) || 1);
        });
      });
      return F.map(function (fr) { return fr.map(function (i) { return pop[i]; }); });
    }
    function step() {
      var N = 200, next;
      if (state.s === "moo") {
        fronts(state.pop);
        function bt() {
          var a = pick(state.pop, state.r), b = pick(state.pop, state.r);
          return a.rank !== b.rank ? (a.rank < b.rank ? a : b) : (a.crowd >= b.crowd ? a : b);
        }
        var kids = [];
        while (kids.length < N) kids.push(child(bt(), bt()));
        var all = state.pop.concat(kids);
        // drop exact duplicates of (error, size) so the front stays diverse
        var seen = {};
        all = all.filter(function (i) { var k = i.err.toFixed(6) + ":" + i.size; if (seen[k]) return false; seen[k] = 1; return true; });
        next = [];
        fronts(all).some(function (fr) {
          if (next.length + fr.length <= N) { next = next.concat(fr); return false; }
          fr.sort(function (a, b) { return b.crowd - a.crowd; });
          next = next.concat(fr.slice(0, N - next.length));
          return true;
        });
        while (next.length < N) next.push(child(pick(state.pop, state.r), pick(state.pop, state.r)));
      } else {
        var elite = state.pop.reduce(function (b, c) { return better(c, b) ? c : b; });
        next = [elite];
        while (next.length < N) next.push(child(select(), select()));
      }
      state.pop = next; state.gen++;
      record();
    }
    function bestOf() {
      if (state.s === "moo") return state.pop.reduce(function (b, c) { return c.err < b.err || (c.err === b.err && c.size < b.size) ? c : b; });
      return state.pop.reduce(function (b, c) { return better(c, b) ? c : b; });
    }
    function record() {
      state.sizes.push([state.gen, mean(state.pop.map(function (i) { return i.size; }))]);
      state.errs.push([state.gen, Math.min.apply(null, state.pop.map(function (i) { return i.err; }))]);
      draw();
    }
    function showModel(ind, note) {
      $(root, "[data-formula]").innerHTML = (note || "Best program") + " (size " + ind.size + ", error " + fmt(ind.err, 3) + "): <code>" + str(ind.t) + "</code>";
    }
    function draw() {
      var CLS = { none: "xgp-l0", depth: "xgp-l1", penalty: "xgp-l2", lexi: "xgp-l3", double: "xgp-l4", moo: "xgp-l5" };
      var keys = Object.keys(history);
      lineChart($(root, "[data-plot=size]"), keys.map(function (k) { return { pts: history[k].sizes, cls: "gpt-line " + CLS[k] }; }), { xmin: 0, xmax: 40, ymin: 0, xlabel: "generation", H: 175, xint: 1 });
      lineChart($(root, "[data-plot=err]"), keys.map(function (k) { return { pts: history[k].errs, cls: "gpt-line " + CLS[k] }; }), { xmin: 0, xmax: 40, ymin: 0, xlabel: "generation", H: 175, xint: 1 });
      $(root, "[data-legend]").innerHTML = keys.map(function (k) { return '<span class="xgp-key ' + CLS[k] + '"><i></i>' + history[k].label + "</span>"; }).join("");
      if (!state) return;
      // final population: error vs size, Pareto front highlighted and clickable
      var F0 = fronts(state.pop.slice())[0];
      var front = {};
      F0.forEach(function (i) { front[i.err.toFixed(6) + ":" + i.size] = i; });
      var fpts = Object.keys(front).map(function (k) { return front[k]; }).sort(function (a, b) { return a.size - b.size; });
      lineChart($(root, "[data-plot=front]"), [
        { kind: "dots", cls: "xgp-dot", r: 2.5, pts: state.pop.map(function (i) { return [i.size, Math.min(i.err, 3)]; }) },
        { pts: fpts.map(function (i) { return [i.size, i.err]; }), cls: "xgp-front-line" },
        { kind: "dots", cls: "xgp-dot xgp-dot--front", r: 5, pts: fpts.map(function (i) { return [i.size, i.err, { title: str(i.t), onclick: function () { showModel(i, "Front model"); } }]; }) }
      ], { xmin: 0, ymin: 0, ymax: 3, H: 220, xint: 1, xlabel: "program size (nodes); click a big dot to see that program" });
      $(root, "[data-stat=gen]").textContent = state.gen;
      var b = bestOf();
      $(root, "[data-stat=avg]").textContent = fmt(mean(state.pop.map(function (i) { return i.size; })), 1);
      $(root, "[data-stat=front]").textContent = fpts.length;
      showModel(b);
    }
    function stop() { if (timer) { clearTimeout(timer); timer = null; } $(root, "[data-act=run]").textContent = "Run 40 generations"; }
    function loop() {
      if (state.gen >= 40) { stop(); return; }
      step();
      timer = setTimeout(loop, 20);
    }
    $(root, "[data-act=run]").addEventListener("click", function () {
      if (timer) { stop(); return; }
      newRun();
      $(root, "[data-act=run]").textContent = "Stop";
      loop();
    });
    $(root, "[data-act=clear]").addEventListener("click", function () { stop(); history = {}; state = null; draw(); clear($(root, "[data-plot=front]")); $(root, "[data-formula]").textContent = ""; });
    draw();
  }

  /* =========================================== Demo 4: simplify, step by step */
  function demoSimplify(root) {
    var DATA = [];
    for (var i = 0; i <= 20; i++) { var x = -2 + i * 0.2; DATA.push({ env: { x: x }, y: x * x + x + 1 }); }
    function start() {
      return F("+",
        F("+", F("*", V("x"), F("+", V("x"), C(0))), F("*", F("-", V("x"), V("x")), C(3))),
        F("+", F("*", F("/", V("x"), V("x")), V("x")), F("+", F("*", C(2), C(0.5)), F("*", C(0.01), V("x")))));
    }
    function same(a, b) { return str(a) === str(b); }
    var RULES = [
      { name: "a − a → 0", test: function (n) { return n.op === "-" && same(n.k[0], n.k[1]); }, make: function () { return C(0); } },
      { name: "a ÷ a → 1", test: function (n) { return n.op === "/" && same(n.k[0], n.k[1]) && !isC(n.k[0]); }, make: function () { return C(1); } },
      { name: "0 × a → 0", test: function (n) { return n.op === "*" && (n.k[0].c === 0 || n.k[1].c === 0); }, make: function () { return C(0); } },
      { name: "a + 0 → a", test: function (n) { return (n.op === "+" && (n.k[0].c === 0 || n.k[1].c === 0)) || (n.op === "-" && n.k[1].c === 0); }, make: function (n) { return copy(n.k[0].c === 0 && n.op === "+" ? n.k[1] : n.k[0]); } },
      { name: "1 × a → a", test: function (n) { return (n.op === "*" && (n.k[0].c === 1 || n.k[1].c === 1)) || (n.op === "/" && n.k[1].c === 1); }, make: function (n) { return copy(n.k[0].c === 1 && n.op === "*" ? n.k[1] : n.k[0]); } },
      { name: "constant folding", test: function (n) { return n.k && n.k.every(isC); }, make: function (n) { return C(+evalT(n, {}).toFixed(6)); } }
    ];
    var tree, pending, done, log, phase, lastNew;
    function reset() { tree = start(); pending = null; done = false; log = []; phase = "geno"; lastNew = null; render("Press <b>Next step</b>. GP first tries <b>genotypic</b> simplification: algebra rules that never change what the program computes."); }
    // Find the first node (bottom-up) where a rule applies.
    function findRule() {
      var spots = walk(tree).reverse();
      for (var i = 0; i < spots.length; i++) for (var j = 0; j < RULES.length; j++) if (spots[i].n.k && RULES[j].test(spots[i].n)) return { spot: spots[i], rule: RULES[j] };
      return null;
    }
    // Permutation test: shuffle a subtree's outputs over the data and see how much the error grows.
    function contributions() {
      var base = rmse(tree, DATA), out = [], r = mulberry32(3);
      walk(tree).forEach(function (s) {
        if (!s.parent || !s.n.k) return;
        var outs = DATA.map(function (d) { return evalT(s.n, d.env); }), inc = 0;
        for (var rep = 0; rep < 20; rep++) {
          var sh = outs.slice();
          for (var a = sh.length - 1; a > 0; a--) { var b = ri(a + 1, r), t = sh[a]; sh[a] = sh[b]; sh[b] = t; }
          var err = 0;
          DATA.forEach(function (d, k) {
            var saved = s.parent.k[s.i]; s.parent.k[s.i] = C(sh[k]);
            var e = evalT(tree, d.env) - d.y; err += e * e;
            s.parent.k[s.i] = saved;
          });
          inc += Math.sqrt(err / DATA.length) - base;
        }
        out.push({ spot: s, inc: inc / 20, mean: mean(outs) });
      });
      return out.sort(function (a, b) { return a.inc - b.inc; });
    }
    function next() {
      if (done) return;
      if (pending) {
        var sub = pending.make(pending.spot.n);
        tree = replaceAt(tree, pending.spot, sub);
        lastNew = sub; pending = null;
        render(log[log.length - 1] + " Applied: the tree now has <b>" + size(tree) + "</b> nodes.");
        return;
      }
      lastNew = null;
      var f = findRule();
      if (f) {
        pending = { spot: f.spot, make: f.rule.make, n: f.spot.n };
        log.push("Rule <b>" + f.rule.name + "</b> matches <code>" + str(f.spot.n) + "</code> (highlighted).");
        render(log[log.length - 1] + " Press <b>Next step</b> to apply it.");
        return;
      }
      if (phase === "geno") {
        phase = "pheno";
        var c = contributions(), low = c[0];
        var rows = c.slice(0, 4).map(function (x) { return "<tr><td><code>" + str(x.spot.n) + "</code></td><td>" + fmt(x.inc, 4) + "</td></tr>"; }).join("");
        $(root, "[data-table]").innerHTML = '<table class="xgp-table"><thead><tr><th>subtree</th><th>error increase when shuffled</th></tr></thead><tbody>' + rows + "</tbody></table>";
        if (low.inc < 0.05) {
          pending = { spot: low.spot, n: low.spot.n, make: function () { return C(+low.mean.toFixed(3)); } };
          log.push("No algebra rule applies any more. Now <b>phenotypic</b> simplification: a <b>permutation test</b> shuffles each subtree's outputs across the data points. Shuffling <code>" + str(low.spot.n) + "</code> barely changes the error, so it contributes almost nothing: replace it by its average output, " + fmt(low.mean, 3) + ".");
          render(log[log.length - 1]);
          return;
        }
      }
      done = true;
      render("<b>Done.</b> " + size(start()) + " nodes became <b>" + size(tree) + "</b>: <code>" + str(tree) + "</code>. Error went from " + fmt(rmse(start(), DATA), 4) + " to " + fmt(rmse(tree, DATA), 4) + " (the 0.01 × x part was fitting nothing useful).");
    }
    function render(msg) {
      var hl = pending ? pending.n : null, nn = {};
      if (hl) walk(hl).forEach(function (s) { s.n._hl = 1; });
      if (lastNew) walk(lastNew).forEach(function (s) { s.n._new = 1; });
      drawTree($(root, "[data-tree]"), tree, { sx: 40, sy: 52, r: 15, cls: function (n) { return n._hl ? "gpt-hl-a" : n._new ? "gpt-hl-m" : ""; } });
      walk(tree).forEach(function (s) { delete s.n._hl; delete s.n._new; });
      $(root, "[data-explain]").innerHTML = msg;
      $(root, "[data-stat=size]").textContent = size(tree);
      $(root, "[data-stat=err]").textContent = fmt(rmse(tree, DATA), 4);
      $(root, "[data-formula]").textContent = str(tree);
      if (phase === "geno") $(root, "[data-table]").innerHTML = "";
      $(root, "[data-act=next]").disabled = done;
    }
    $(root, "[data-act=next]").addEventListener("click", next);
    $(root, "[data-act=reset]").addEventListener("click", reset);
    reset();
  }

  /* =========================================== Demo 5: measures of complexity */
  function nonArith(n) { return n.k && OPS[n.op].na; }
  function measures(t) {
    var all = walk(t);
    var vis = all.reduce(function (s, x) { return s + size(x.n); }, 0);
    var nao = all.filter(function (x) { return nonArith(x.n); }).length;
    var naoc = all.filter(function (x) { return nonArith(x.n) && x.parent && nonArith(x.parent); }).length;
    var ops = all.filter(function (x) { return x.n.k; }).length;
    var feats = {};
    all.forEach(function (x) { if (x.n.v !== undefined) feats[x.n.v] = 1; });
    return { size: size(t), depth: depth(t), vis: vis, ops: ops, nao: nao, naoc: naoc, feats: Object.keys(feats).length };
  }
  function curvature(t) {
    var prev = null, changes = 0, N = 400;
    for (var i = 0; i <= N; i++) {
      var x = -3 + 6 * i / N, s = evalT(t, { x: x + 1e-4 }) - evalT(t, { x: x });
      var sign = Math.abs(s) < 1e-9 ? 0 : s > 0 ? 1 : -1;
      if (sign && prev && sign !== prev) changes++;
      if (sign) prev = sign;
    }
    return changes;
  }
  function demoComplexity(root) {
    var MODELS = [
      { id: "A", t: F("+", F("+", V("x"), V("x")), F("+", V("x"), V("x"))), note: "balanced" },
      { id: "B", t: F("+", V("x"), F("+", V("x"), F("+", V("x"), V("x")))), note: "same size, but skewed" },
      { id: "C", t: F("*", F("*", V("x"), V("x")), V("x")), note: "a cubic" },
      { id: "D", t: F("+", F("sin", V("x")), V("x")), note: "one non-arithmetic function" },
      { id: "E", t: F("sin", F("exp", F("*", V("x"), V("x")))), note: "nested non-arithmetic functions" },
      { id: "F", t: F("*", F("cos", F("*", C(3), V("x"))), F("sin", V("x"))), note: "small but wiggly" }
    ];
    MODELS.forEach(function (m) { m.m = measures(m.t); m.m.curv = curvature(m.t); });
    var COLS = [["size", "Size"], ["depth", "Depth"], ["vis", "Visitation length"], ["nao", "Non-arith. ops"], ["naoc", "Nested non-arith."], ["curv", "Slope changes"]];
    var sortKey = "size", sel = "A";
    function render() {
      var rows = MODELS.slice().sort(function (a, b) { return a.m[sortKey] - b.m[sortKey] || a.id.localeCompare(b.id); });
      var head = "<tr><th>Model</th>" + COLS.map(function (c) { return '<th><button type="button" data-sort="' + c[0] + '" class="' + (c[0] === sortKey ? "is-on" : "") + '">' + c[1] + (c[0] === sortKey ? " ▲" : "") + "</button></th>"; }).join("") + "</tr>";
      var body = rows.map(function (m, i) {
        return '<tr class="' + (m.id === sel ? "is-sel" : "") + '" data-row="' + m.id + '"><td><b>' + (i + 1) + ". " + m.id + "</b> <code>" + str(m.t) + "</code></td>" +
          COLS.map(function (c) { return "<td" + (c[0] === sortKey ? ' class="is-key"' : "") + ">" + m.m[c[0]] + "</td>"; }).join("") + "</tr>";
      }).join("");
      $(root, "[data-table]").innerHTML = '<table class="xgp-table xgp-table--click"><thead>' + head + "</thead><tbody>" + body + "</tbody></table>";
      $$(root, "[data-sort]").forEach(function (b) { b.addEventListener("click", function () { sortKey = b.getAttribute("data-sort"); render(); }); });
      $$(root, "[data-row]").forEach(function (r) { r.addEventListener("click", function () { sel = r.getAttribute("data-row"); render(); }); });
      var m = MODELS.filter(function (x) { return x.id === sel; })[0];
      drawTree($(root, "[data-tree]"), m.t, { sx: 42, sy: 50, r: 15, sub: function (n) { return n.k ? "" + size(n) : ""; } });
      var pts = [];
      for (var i = 0; i <= 200; i++) { var x = -3 + 6 * i / 200; pts.push([x, evalT(m.t, { x: x })]); }
      lineChart($(root, "[data-plot]"), [{ pts: pts, cls: "gpt-line" }], { xmin: -3, xmax: 3, ymin: Math.max(-12, Math.min.apply(null, pts.map(function (p) { return p[1]; }))), ymax: Math.min(12, Math.max.apply(null, pts.map(function (p) { return p[1]; }))), xlabel: "x" });
      $(root, "[data-caption]").innerHTML = "<b>Model " + m.id + "</b> (" + m.note + "). Numbers under the function nodes are subtree sizes: their total plus the leaves is the visitation length, " + m.m.vis + ".";
    }
    render();
  }

  /* ================================================ Demo 6: fewer features */
  function demoFeatures(root) {
    var NF = 8, NAMES = [];
    for (var f = 1; f <= NF; f++) NAMES.push("x" + f);
    var DATA = (function () {
      var r = mulberry32(11), out = [];
      for (var i = 0; i < 120; i++) {
        var env = {};
        NAMES.forEach(function (n) { env[n] = +(2 * r() - 1).toFixed(2); });
        var y = env.x2 + env.x5 - env.x7 > 0 ? 1 : 0;
        if (r() < 0.04) y = 1 - y;
        out.push({ env: env, y: y });
      }
      return out;
    })();
    var counts = NAMES.map(function () { return 0; }), runs = 0, models = [], signs = NAMES.map(function () { return 0; }), custom = null;
    function acc(t) { return DATA.filter(function (d) { return (evalT(t, d.env) > 0 ? 1 : 0) === d.y; }).length / DATA.length; }
    function oneRun(seed) {
      var r = mulberry32(seed);
      var kit = GPKit({ vars: NAMES, ops: ["+", "-", "*"], consts: [], pConst: 0, rng: r });
      var pop = kit.init(120, 2, 4).map(function (t) { return { t: t, a: acc(t), s: size(t) }; });
      function better(a, b) { return a.a !== b.a ? a.a > b.a : a.s < b.s; }   // lexicographic: accuracy, then size
      function tour() { var b = null; for (var i = 0; i < 4; i++) { var c = pick(pop, r); if (!b || better(c, b)) b = c; } return b; }
      for (var g = 0; g < 20; g++) {
        var next = [pop.reduce(function (b, c) { return better(c, b) ? c : b; })];
        while (next.length < pop.length) {
          var t = r() < 0.85 ? kit.crossover(tour().t, tour().t) : kit.mutate(tour().t);
          if (depth(t) > 6) t = copy(tour().t);
          next.push({ t: t, a: acc(t), s: size(t) });
        }
        pop = next;
      }
      return pop.reduce(function (b, c) { return better(c, b) ? c : b; });
    }
    function runBatch() {
      for (var k = 0; k < 10; k++) {
        var best = oneRun(1000 + runs * 31 + k * 7 + ((Math.random() * 1e6) | 0));
        var used = {};
        walk(best.t).forEach(function (s) { if (s.n.v) used[s.n.v] = 1; });
        NAMES.forEach(function (n, i) { if (used[n]) counts[i]++; });
        models.push(best);
      }
      runs += 10;
      renderRanking();
    }
    function renderRanking() {
      var svg = $(root, "[data-bars]");
      clear(svg);
      var W = 520, H = 210, L = 34, B = 26, T = 8, bw = (W - L - 10) / NF;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var maxC = Math.max(1, runs);
      [0, 0.5, 1].forEach(function (q) {
        var y = T + (1 - q) * (H - T - B);
        svg.appendChild(svgEl("line", { x1: L, x2: W - 10, y1: y, y2: y, "class": "gpt-grid" }));
        svg.appendChild(svgEl("text", { x: L - 4, y: y + 4, "text-anchor": "end", "class": "gpt-axis" }, Math.round(q * 100) + "%"));
      });
      NAMES.forEach(function (n, i) {
        var h = (counts[i] / maxC) * (H - T - B), x = L + i * bw + 6;
        var rel = n === "x2" || n === "x5" || n === "x7";
        svg.appendChild(svgEl("rect", { x: x, y: H - B - h, width: bw - 12, height: Math.max(h, 0.5), rx: 3, "class": "xgp-bar" + (rel ? " is-rel" : "") }));
        svg.appendChild(svgEl("text", { x: x + (bw - 12) / 2, y: H - B + 15, "text-anchor": "middle", "class": "gpt-axis" + (rel ? " xgp-rel" : "") }, n));
      });
      $(root, "[data-runs]").textContent = runs;
      var top = models.slice().sort(function (a, b) { return b.a - a.a || a.s - b.s; }).slice(0, 3);
      $(root, "[data-models]").innerHTML = top.length ? top.map(function (m) {
        return '<li><code>' + str(m.t) + "</code> · accuracy " + Math.round(m.a * 100) + "% · size " + m.s + "</li>";
      }).join("") : "<li>No runs yet.</li>";
      $(root, "[data-usegp]").disabled = !top.length;
    }
    // Constructed feature: a signed sum of chosen features, or a GP tree.
    function featureValue(d) {
      if (custom) return evalT(custom, d.env);
      return NAMES.reduce(function (s, n, i) { return s + signs[i] * d.env[n]; }, 0);
    }
    function bestThreshold(vals) {
      var idx = vals.map(function (v, i) { return i; }).sort(function (a, b) { return vals[a] - vals[b]; });
      var best = { acc: 0, th: 0, dir: 1 }, pos = DATA.filter(function (d) { return d.y; }).length, n = DATA.length;
      var leftPos = 0;
      for (var k = 0; k <= n; k++) {
        if (k > 0) leftPos += DATA[idx[k - 1]].y;
        var th = k === 0 ? vals[idx[0]] - 1 : k === n ? vals[idx[n - 1]] + 1 : (vals[idx[k - 1]] + vals[idx[k]]) / 2;
        var accUp = ((k - leftPos) + (pos - leftPos)) / n;   // left = class 0, right = class 1
        if (accUp > best.acc) best = { acc: accUp, th: th, dir: 1 };
        if (1 - accUp > best.acc) best = { acc: 1 - accUp, th: th, dir: -1 };
      }
      return best;
    }
    function renderStrip() {
      var vals = DATA.map(featureValue), bt = bestThreshold(vals);
      var svg = $(root, "[data-strip]");
      clear(svg);
      var W = 520, H = 120, L = 10, R = 10;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
      if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
      function X(v) { return L + (v - lo) / (hi - lo) * (W - L - R); }
      svg.appendChild(svgEl("line", { x1: L, x2: W - R, y1: 60, y2: 60, "class": "gpt-grid" }));
      var r = mulberry32(5);
      DATA.forEach(function (d, i) {
        var y = d.y ? 30 + r() * 22 : 68 + r() * 22;
        svg.appendChild(svgEl("circle", { cx: X(vals[i]), cy: y, r: 3.2, "class": d.y ? "xgp-c1" : "xgp-c0" }));
      });
      svg.appendChild(svgEl("line", { x1: X(bt.th), x2: X(bt.th), y1: 20, y2: 100, "class": "xgp-th" }));
      svg.appendChild(svgEl("text", { x: L, y: 14, "class": "gpt-axis" }, "class 1 ●"));
      svg.appendChild(svgEl("text", { x: L, y: 114, "class": "gpt-axis" }, "class 0 ●"));
      var single = NAMES.map(function (n) { return bestThreshold(DATA.map(function (d) { return d.env[n]; })).acc; });
      var bi = single.indexOf(Math.max.apply(null, single));
      var nUsed = custom ? (function () { var u = {}; walk(custom).forEach(function (s) { if (s.n.v) u[s.n.v] = 1; }); return Object.keys(u).length; })() : signs.filter(function (s) { return s; }).length;
      var desc = custom ? "GP feature <code>" + str(custom) + "</code>" :
        nUsed ? "Constructed feature <code>" + NAMES.map(function (n, i) { return signs[i] ? (signs[i] > 0 ? "+ " : "− ") + n : ""; }).join(" ").trim().replace(/^\+ /, "") + "</code>" : "No feature chosen yet: switch some features to + or −.";
      $(root, "[data-sep]").innerHTML = desc + (nUsed ? " · uses <b>" + nUsed + "</b> of 8 features · best threshold accuracy <b>" + Math.round(bt.acc * 100) + "%</b>" : "") +
        "<br><small>For comparison, the best <i>single</i> original feature (" + NAMES[bi] + ") reaches " + Math.round(single[bi] * 100) + "%.</small>";
    }
    function renderToggles() {
      $(root, "[data-toggles]").innerHTML = NAMES.map(function (n, i) {
        var s = signs[i];
        return '<button type="button" class="xgp-sign' + (s > 0 ? " is-pos" : s < 0 ? " is-neg" : "") + '" data-sign="' + i + '">' + (s > 0 ? "+" : s < 0 ? "−" : "·") + " " + n + "</button>";
      }).join("");
      $$(root, "[data-sign]").forEach(function (b) {
        b.addEventListener("click", function () {
          var i = +b.getAttribute("data-sign");
          signs[i] = signs[i] === 0 ? 1 : signs[i] === 1 ? -1 : 0;
          custom = null; renderToggles(); renderStrip();
        });
      });
    }
    $(root, "[data-act=run]").addEventListener("click", function () {
      var btn = this; btn.disabled = true; btn.textContent = "Running…";
      setTimeout(function () { runBatch(); btn.disabled = false; btn.textContent = "Run GP 10 more times"; }, 30);
    });
    $(root, "[data-usegp]").addEventListener("click", function () {
      var top = models.slice().sort(function (a, b) { return b.a - a.a || a.s - b.s; })[0];
      if (top) { custom = top.t; renderStrip(); }
    });
    renderRanking(); renderToggles(); renderStrip();
  }

  /* ================================= Demo 7: dimensionally aware GP (units) */
  function demoUnits(root) {
    // Units are exponent vectors over [kg, m, s].
    var VARS = {
      m: { u: [1, 0, 0], d: "mass" }, v: { u: [0, 1, -1], d: "speed" }, h: { u: [0, 1, 0], d: "height" },
      t: { u: [0, 0, 1], d: "time" }, g: { u: [0, 1, -2], d: "gravity" }
    };
    var TARGET = [1, 2, -2];
    function unitStr(u) {
      if (!u) return "✗";
      var parts = [], names = ["kg", "m", "s"];
      u.forEach(function (e, i) { if (e) parts.push(names[i] + (e !== 1 ? sup(e) : "")); });
      return parts.length ? parts.join("·") : "1";
    }
    function sup(e) { return String(e).replace(/-/g, "⁻").replace(/\d/g, function (d) { return "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]; }); }
    function unitOf(n, bad) {
      var u;
      if (n.c !== undefined) u = [0, 0, 0];
      else if (n.v !== undefined) u = VARS[n.v].u.slice();
      else {
        var a = unitOf(n.k[0], bad), b = unitOf(n.k[1], bad);
        if (!a || !b) u = null;
        else if (n.op === "+" || n.op === "-") { u = a.join() === b.join() ? a : null; if (!u) bad.push(n); }
        else if (n.op === "*") u = a.map(function (x, i) { return x + b[i]; });
        else u = a.map(function (x, i) { return x - b[i]; });
      }
      n._u = u;
      return u;
    }
    var CANDS = [
      { t: F("/", F("*", V("m"), F("*", V("v"), V("v"))), C(2)) },
      { t: F("*", V("m"), F("*", V("g"), V("h"))) },
      { t: F("+", V("m"), F("*", V("v"), V("v"))) },
      { t: F("*", V("m"), F("+", V("v"), V("g"))) },
      { t: F("+", F("/", F("*", V("m"), F("*", V("v"), V("v"))), C(2)), F("*", V("m"), F("*", V("g"), V("h")))) },
      { t: F("/", F("*", V("h"), V("v")), V("t")) }
    ];
    var cur = 0, mode = "list";
    function analyse(t) {
      var bad = [], u = unitOf(t, bad);
      var ok = u && u.join() === TARGET.join();
      drawTree($(root, "[data-tree]"), t, { sx: 54, sy: 60, r: 15, sub: function (n) { return unitStr(n._u); }, cls: function (n) { return bad.indexOf(n) >= 0 ? "xgp-bad" : ""; } });
      var msg = "<code>E = " + str(t) + "</code><br>";
      if (bad.length) msg += '<span class="gpt-bad">✗ Not interpretable</span> It adds or subtracts quantities with different units (' + bad.map(function (n) { return unitStr(unitOf(n.k[0], [])) + " + " + unitStr(unitOf(n.k[1], [])); }).join("; ") + "): as meaningless as adding kilograms to metres. A dimensionally aware GP penalises this.";
      else if (!ok) msg += '<span class="gpt-bad">✗ Wrong unit</span> Every step is valid, but the result is in ' + unitStr(u) + ", not joules (kg·m²·s⁻²). It cannot be an energy.";
      else msg += '<span class="gpt-ok">✓ Valid</span> Every addition matches units and the result is in kg·m²·s⁻² (joules): a physically meaningful candidate.';
      $(root, "[data-verdict]").innerHTML = msg;
    }
    function renderList() {
      $(root, "[data-cands]").innerHTML = CANDS.map(function (c, i) {
        return '<button type="button" class="gpt-chip' + (mode === "list" && i === cur ? " is-on" : "") + '" data-cand="' + i + '"><code>' + str(c.t) + "</code></button>";
      }).join("");
      $$(root, "[data-cand]").forEach(function (b) { b.addEventListener("click", function () { cur = +b.getAttribute("data-cand"); mode = "list"; renderList(); analyse(CANDS[cur].t); }); });
    }
    function leafOf(val) { return val === "2" ? C(2) : val === "0.5" ? C(0.5) : V(val); }
    function build() {
      var g = function (k) { return $(root, '[data-b="' + k + '"]').value; };
      mode = "build"; renderList();
      analyse(F(g("op"), F(g("op1"), leafOf(g("a")), leafOf(g("b"))), F(g("op2"), leafOf(g("c")), leafOf(g("d")))));
    }
    $$(root, "[data-b]").forEach(function (s) { s.addEventListener("change", build); });
    renderList(); analyse(CANDS[0].t);
  }

  /* ======================== Demo 8: learn YOUR interpretability measure */
  function demoPrefs(root) {
    var r = mulberry32(21);
    var kit = GPKit({ vars: ["x", "y", "z"], ops: ["+", "-", "*", "/", "sin", "exp", "log"], consts: [1, 2, 3], pConst: 0.25, rng: r });
    var POOL = [], seen = {};
    while (POOL.length < 40) {
      var t = kit.gen(1 + ri(4, r), r() < 0.3), s = str(t);
      if (seen[s] || size(t) < 3 || size(t) > 19 || !/[xyz]/.test(s)) continue;
      seen[s] = 1;
      var m = measures(t);
      POOL.push({ t: t, s: s, phi: [m.size, m.ops, m.nao, m.naoc] });
    }
    var FN = ["size (all nodes)", "number of operations", "non-arithmetic operations", "nested non-arithmetic operations"];
    var answers = [], pair = null, w = [0, 0, 0, 0];
    function newPair() {
      var a, b;
      do { a = ri(POOL.length, Math.random); b = ri(POOL.length, Math.random); } while (a === b);
      pair = [a, b];
      $(root, "[data-a]").innerHTML = "<code>" + POOL[a].s + "</code>";
      $(root, "[data-b]").innerHTML = "<code>" + POOL[b].s + "</code>";
    }
    // Bradley–Terry / logistic model: P(A easier than B) = σ(w · (φ(B) − φ(A))); w ≥ 0 means "more of this is harder".
    function fit() {
      var mu = [0, 1, 2, 3].map(function (j) { return mean(POOL.map(function (p) { return p.phi[j]; })); });
      var sd = [0, 1, 2, 3].map(function (j) { return Math.sqrt(mean(POOL.map(function (p) { return Math.pow(p.phi[j] - mu[j], 2); }))) || 1; });
      w = [0, 0, 0, 0];
      for (var it = 0; it < 400; it++) {
        var g = [0, 0, 0, 0];
        answers.forEach(function (ans) {
          var A = POOL[ans[0]].phi, B = POOL[ans[1]].phi, z = 0, d = [];
          for (var j = 0; j < 4; j++) { d[j] = (B[j] - A[j]) / sd[j]; z += w[j] * d[j]; }
          var e = 1 / (1 + Math.exp(-z)) - 1;
          for (j = 0; j < 4; j++) g[j] += e * d[j];
        });
        for (var j2 = 0; j2 < 4; j2++) w[j2] -= 0.2 * (g[j2] / Math.max(1, answers.length) + 0.05 * w[j2]);
      }
      return sd;
    }
    function render() {
      var sd = fit(), n = answers.length;
      $(root, "[data-count]").textContent = n;
      var svg = $(root, "[data-weights]");
      clear(svg);
      var W = 560, H = 150, L = 240, maxW = Math.max(0.5, Math.max.apply(null, w.map(Math.abs)));
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var mid = L + (W - L - 10) / 2;
      svg.appendChild(svgEl("line", { x1: mid, x2: mid, y1: 4, y2: H - 4, "class": "gpt-grid" }));
      FN.forEach(function (f, j) {
        var y = 10 + j * 34, len = w[j] / maxW * (W - L - 10) / 2;
        svg.appendChild(svgEl("text", { x: L - 8, y: y + 14, "text-anchor": "end", "class": "xgp-wlab" }, f));
        svg.appendChild(svgEl("rect", { x: len >= 0 ? mid : mid + len, y: y, width: Math.max(Math.abs(len), 1), height: 20, rx: 3, "class": len >= 0 ? "xgp-bar" : "xgp-bar is-neg" }));
      });
      var score = function (p) { return -p.phi.reduce(function (s, v, j) { return s + w[j] * v / sd[j]; }, 0); };
      var ranked = POOL.slice().sort(function (a, b) { return score(b) - score(a); });
      $(root, "[data-top]").innerHTML = n ? ranked.slice(0, 3).map(function (p) { return "<li><code>" + p.s + "</code></li>"; }).join("") : "<li>Answer a few questions first.</li>";
      $(root, "[data-bottom]").innerHTML = n ? ranked.slice(-3).reverse().map(function (p) { return "<li><code>" + p.s + "</code></li>"; }).join("") : "<li>…</li>";
    }
    function answer(first) {
      answers.push(first ? [pair[0], pair[1]] : [pair[1], pair[0]]);
      newPair(); render();
    }
    $(root, "[data-pick=a]").addEventListener("click", function () { answer(true); });
    $(root, "[data-pick=b]").addEventListener("click", function () { answer(false); });
    $(root, "[data-pick=skip]").addEventListener("click", newPair);
    $(root, "[data-pick=reset]").addEventListener("click", function () { answers = []; newPair(); render(); });
    newPair(); render();
  }

  /* ============================================ Demo 9: post-hoc explanations */
  function demoPosthoc(root) {
    // The "black box" we pretend not to see inside.
    function box(x1, x2) { return Math.tanh(1.5 * x1) + 0.3 * x2 * x2 + 0.2 * x1 * x2; }
    var LO = -3, HI = 3, G = 30, timer = null, local = null;
    var SAMPLE = (function () {
      var r = mulberry32(17), out = [];
      for (var i = 0; i < 150; i++) { var a = LO + (HI - LO) * r(), b = LO + (HI - LO) * r(); out.push({ env: { x1: a, x2: b }, y: box(a, b) }); }
      return out;
    })();
    var VMIN = -1.2, VMAX = 5.5;
    function heatmap(svg, f, onClick) {
      clear(svg);
      var S = 240, cell = S / G;
      svg.setAttribute("viewBox", "0 0 " + (S + 30) + " " + (S + 26));
      for (var i = 0; i < G; i++) for (var j = 0; j < G; j++) {
        var x1 = LO + (i + 0.5) * (HI - LO) / G, x2 = HI - (j + 0.5) * (HI - LO) / G, v = f(x1, x2);
        svg.appendChild(svgEl("rect", { x: 26 + i * cell, y: j * cell, width: cell + 0.3, height: cell + 0.3, fill: heat((v - VMIN) / (VMAX - VMIN)) }));
      }
      svg.appendChild(svgEl("text", { x: 26 + S / 2, y: S + 20, "text-anchor": "middle", "class": "gpt-axis" }, "x₁ (−3 to 3)"));
      svg.appendChild(svgEl("text", { x: 10, y: S / 2, "text-anchor": "middle", "class": "gpt-axis", transform: "rotate(-90 10 " + S / 2 + ")" }, "x₂"));
      if (onClick) {
        svg.style.cursor = "crosshair";
        svg.onclick = function (e) {
          var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
          var p = pt.matrixTransform(svg.getScreenCTM().inverse());
          if (p.x < 26 || p.x > 26 + S || p.y < 0 || p.y > S) return;
          onClick(LO + (p.x - 26) / S * (HI - LO), HI - p.y / S * (HI - LO));
        };
      }
      return { X: function (v) { return 26 + (v - LO) / (HI - LO) * S; }, Y: function (v) { return (HI - v) / (HI - LO) * S; } };
    }
    function drawBox() {
      var ax = heatmap($(root, "[data-map=box]"), box, explainLocal);
      if (local) {
        var svg = $(root, "[data-map=box]");
        local.pts.forEach(function (p) { svg.appendChild(svgEl("circle", { cx: ax.X(p.x1), cy: ax.Y(p.x2), r: 1.8, "class": "xgp-nb" })); });
        var L = Math.hypot(local.b1, local.b2) || 1, k = 0.9 / L;
        svg.appendChild(svgEl("line", { x1: ax.X(local.x1), y1: ax.Y(local.x2), x2: ax.X(local.x1 + local.b1 * k), y2: ax.Y(local.x2 + local.b2 * k), "class": "xgp-arrow" }));
        svg.appendChild(svgEl("circle", { cx: ax.X(local.x1), cy: ax.Y(local.x2), r: 5, "class": "xgp-here" }));
      }
    }
    // Local explanation: sample around the point, fit y ≈ b0 + b1·x1 + b2·x2 by least squares (like LIME).
    function explainLocal(x1, x2) {
      var r = mulberry32(((x1 + 5) * 1000 + (x2 + 5) * 7) | 0), pts = [];
      for (var i = 0; i < 60; i++) { var a = x1 + 0.4 * gauss(r), b = x2 + 0.4 * gauss(r); pts.push({ x1: a, x2: b, y: box(a, b) }); }
      var S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], t = [0, 0, 0];
      pts.forEach(function (p) {
        var z = [1, p.x1, p.x2];
        for (var a2 = 0; a2 < 3; a2++) { t[a2] += z[a2] * p.y; for (var b2 = 0; b2 < 3; b2++) S[a2][b2] += z[a2] * z[b2]; }
      });
      var beta = solve3(S, t), ybar = mean(pts.map(function (p) { return p.y; }));
      var ssr = 0, sst = 0;
      pts.forEach(function (p) { var e = p.y - (beta[0] + beta[1] * p.x1 + beta[2] * p.x2); ssr += e * e; sst += Math.pow(p.y - ybar, 2); });
      local = { x1: x1, x2: x2, b1: beta[1], b2: beta[2], pts: pts };
      drawBox();
      var bigger = Math.abs(beta[1]) >= Math.abs(beta[2]) ? "x₁" : "x₂";
      $(root, "[data-local]").innerHTML = "At (x₁, x₂) = (" + fmt(x1, 1) + ", " + fmt(x2, 1) + ") the black box outputs <b>" + fmt(box(x1, x2), 2) + "</b>. Nearby, it behaves like<br><code>y ≈ " + fmt(beta[0], 2) +
        (beta[1] < 0 ? " − " : " + ") + fmt(Math.abs(beta[1]), 2) + "·x₁" + (beta[2] < 0 ? " − " : " + ") + fmt(Math.abs(beta[2]), 2) + "·x₂</code><br>so here <b>" + bigger + "</b> matters most. Local fidelity R² = " + fmt(1 - ssr / sst, 3) + ". The arrow shows the direction in which the output grows fastest.";
    }
    function solve3(A, b) {
      var M = A.map(function (row, i) { return row.concat([b[i]]); });
      for (var c = 0; c < 3; c++) {
        var p = c;
        for (var r2 = c + 1; r2 < 3; r2++) if (Math.abs(M[r2][c]) > Math.abs(M[p][c])) p = r2;
        var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
        for (r2 = 0; r2 < 3; r2++) if (r2 !== c) { var f = M[r2][c] / M[c][c]; for (var k = c; k < 4; k++) M[r2][k] -= f * M[c][k]; }
      }
      return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
    }
    // Global explanation: GP (with lexicographic parsimony) fits the black box's outputs.
    function runGlobal() {
      var r = mulberry32((Math.random() * 1e9) | 0);
      var kit = GPKit({ vars: ["x1", "x2"], ops: ["+", "-", "*", "/"], consts: [0.5, 1, 2, 3], pConst: 0.3, rng: r });
      var beta = 0.004;
      function mk(t) { var e = rmse(t, SAMPLE); return { t: t, e: e, s: size(t), g: e + beta * size(t) }; }
      var pop = kit.init(250, 2, 4).map(mk), gen = 0;
      function tour() { var b = null; for (var i = 0; i < 4; i++) { var c = pick(pop, r); if (!b || c.g < b.g) b = c; } return b; }
      function one() {
        var best = pop.reduce(function (b, c) { return c.g < b.g ? c : b; }), next = [best];
        while (next.length < pop.length) {
          var x = r(), t = x < 0.8 ? kit.crossover(tour().t, tour().t) : x < 0.95 ? kit.mutate(tour().t) : copy(tour().t);
          if (depth(t) > 8) t = copy(tour().t);
          next.push(mk(t));
        }
        pop = next; gen++;
        best = pop.reduce(function (b, c) { return c.g < b.g ? c : b; });
        var ybar = mean(SAMPLE.map(function (d) { return d.y; }));
        var sst = mean(SAMPLE.map(function (d) { return Math.pow(d.y - ybar, 2); }));
        heatmap($(root, "[data-map=gp]"), function (a, b) { return evalT(best.t, { x1: a, x2: b }); });
        $(root, "[data-global]").innerHTML = "Generation " + gen + ". Surrogate <code>y ≈ " + str(best.t) + "</code> (size " + best.s + ")<br>Fidelity to the black box: R² = <b>" + fmt(1 - best.e * best.e / sst, 3) + "</b> on 150 sampled points.";
        if (gen < 50) timer = setTimeout(one, 15); else { timer = null; $(root, "[data-act=global]").disabled = false; }
      }
      $(root, "[data-act=global]").disabled = true;
      one();
    }
    $(root, "[data-act=global]").addEventListener("click", function () { if (!timer) runGlobal(); });
    drawBox();
    heatmap($(root, "[data-map=gp]"), function () { return 0.6; });
    explainLocal(1.5, -2);
  }

  /* ===================================== in-page links inside SVG figures */
  // Links in SVG diagrams (e.g. the taxonomy) are not plain HTML links, so the
  // theme's smooth-scroll plugin cannot handle them. Scroll to the section here,
  // leaving room for the sticky top menu.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("svg a");
    if (!a) return;
    var href = a.getAttribute("href") || a.getAttribute("xlink:href") || "";
    if (href.charAt(0) !== "#") return;
    var target = document.getElementById(href.slice(1));
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    var top = target.getBoundingClientRect().top + window.pageYOffset - 80;
    window.scrollTo({ top: top, behavior: "smooth" });
    try { history.pushState(null, "", location.pathname + location.search + href); } catch (err) { /* ignore */ }
  }, true);

  /* =================================================================== boot */
  function boot() {
    var map = { hans: demoHans, simulate: demoSimulate, bloat: demoBloat, simplify: demoSimplify, complexity: demoComplexity,
      features: demoFeatures, units: demoUnits, prefs: demoPrefs, posthoc: demoPosthoc };
    document.querySelectorAll("[data-demo]").forEach(function (e) {
      var f = map[e.getAttribute("data-demo")];
      if (f) { try { f(e); } catch (err) { console.error("XGP tutorial demo failed:", err); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
