/* Interactive demos for the tutorial "Genetic Programming for Job Shop
   Scheduling" (/tutorials/gp-jss-tutorial/). Plain JavaScript, no
   dependencies. Each demo looks for its root element ([data-demo="..."]) and
   does nothing if it is missing. Quizzes and "Show Python code" panels live in
   tutorial-common.js. The simulation core also runs in Node for testing. */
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
  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function fmt(v, d) {
    if (!isFinite(v)) return "∞";
    var s = (+v).toFixed(d === undefined ? 2 : d);
    if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s === "-0" ? "0" : s;
  }

  /* ================================================ the dynamic job shop */
  // 6 machines; each job visits 2-6 different machines in random order;
  // processing times 1-49; Poisson arrivals at the rate that gives the chosen
  // utilisation; weights 1, 2, 4 (20%, 60%, 20%); due date = arrival + 4 x total work.
  var SHOP = { machines: 6, minOps: 2, maxOps: 6, maxPT: 49, allowance: 4 };
  function arrivalRate(util) {
    var meanOps = (SHOP.minOps + SHOP.maxOps) / 2, meanPT = (1 + SHOP.maxPT) / 2;
    return util * SHOP.machines / (meanOps * meanPT);
  }
  function newJob(r, id, t) {
    var k = SHOP.minOps + ri(SHOP.maxOps - SHOP.minOps + 1, r), ms = [], i;
    for (i = 0; i < SHOP.machines; i++) ms.push(i);
    for (i = ms.length - 1; i > 0; i--) { var j = ri(i + 1, r), x = ms[i]; ms[i] = ms[j]; ms[j] = x; }
    var route = [], work = 0;
    for (i = 0; i < k; i++) { var p = 1 + ri(SHOP.maxPT, r); route.push([ms[i], p]); work += p; }
    var u = r(), w = u < 0.2 ? 1 : u < 0.8 ? 2 : 4;
    return { id: id, arr: t, route: route, nxt: 0, w: w, due: t + SHOP.allowance * work, left: work, C: -1 };
  }

  // The terminals a rule can see about a waiting operation (smaller priority = processed first).
  var TERMINALS = [
    { k: "PT", d: "processing time of the operation", g: "operation" },
    { k: "NPT", d: "processing time of the job's next operation (0 if none)", g: "operation" },
    { k: "OWT", d: "operation waiting time: how long it has waited in this queue", g: "operation" },
    { k: "WKR", d: "work remaining: total processing time of the job's unfinished operations", g: "job" },
    { k: "NOR", d: "number of operations remaining for the job", g: "job" },
    { k: "W", d: "weight (importance) of the job: 1, 2 or 4", g: "job" },
    { k: "TIS", d: "time in system: how long since the job arrived", g: "job" },
    { k: "rDD", d: "relative due date: due date minus the current time", g: "job" },
    { k: "WINQ", d: "work in next queue: total processing time waiting at the job's next machine", g: "shop" },
    { k: "NINQ", d: "number of operations waiting at the job's next machine", g: "shop" }
  ];
  var TERM_KEYS = TERMINALS.map(function (t) { return t.k; });

  /* Simulate the shop with a rule (a function of a features object).
     cfg: {seed, util, warm, jobs}. Statistics cover jobs warm..warm+jobs-1.
     The job stream depends only on the seed, so every rule sees the same jobs
     (common random numbers). */
  function simulate(rule, cfg) {
    var r = mulberry32(cfg.seed * 7919 + 17), rate = arrivalRate(cfg.util), m = SHOP.machines;
    var warm = cfg.warm, total = cfg.warm + cfg.jobs;
    var queues = [], qwork = [], busy = [], ends = [], i;
    for (i = 0; i < m; i++) { queues.push([]); qwork.push(0); busy.push(null); ends.push(Infinity); }
    var t = 0, nextArr = -Math.log(1 - r()) / rate, made = 0, measuredDone = 0, jobs = [], decisions = 0;
    var f = {};
    function enqueue(job, now) {
      var mm = job.route[job.nxt][0];
      queues[mm].push({ job: job, qt: now });
      qwork[mm] += job.route[job.nxt][1];
    }
    function features(e, now) {
      var job = e.job, k = job.nxt, op = job.route[k], nx = job.route[k + 1];
      f.PT = op[1]; f.NPT = nx ? nx[1] : 0; f.OWT = now - e.qt;
      f.WKR = job.left; f.NOR = job.route.length - k; f.W = job.w;
      f.TIS = now - job.arr; f.rDD = job.due - now;
      f.WINQ = nx ? qwork[nx[0]] : 0; f.NINQ = nx ? queues[nx[0]].length : 0;
      return f;
    }
    // Candidate pool = operations waiting at idle machines. Start the best one,
    // which makes its machine busy, and repeat until the pool is empty.
    function dispatch(now) {
      for (;;) {
        var best = null, bestV = Infinity, bestM = -1, bestI = -1;
        for (var mm = 0; mm < m; mm++) {
          if (busy[mm]) continue;
          var q = queues[mm];
          for (var j = 0; j < q.length; j++) {
            var v = rule(features(q[j], now));
            if (v !== v) v = Infinity;                      // NaN counts as worst
            if (v < bestV || (v === bestV && best && q[j].job.id < best.job.id) || !best) { best = q[j]; bestV = v; bestM = mm; bestI = j; }
          }
        }
        if (!best) return;
        queues[bestM].splice(bestI, 1);
        var p = best.job.route[best.job.nxt][1];
        qwork[bestM] -= p; busy[bestM] = best.job; ends[bestM] = now + p;
        decisions++;
      }
    }
    while (measuredDone < cfg.jobs) {
      var tm = Infinity, mi = -1;
      for (i = 0; i < m; i++) if (ends[i] < tm) { tm = ends[i]; mi = i; }
      if (made < total && nextArr <= tm) {
        t = nextArr;
        var job = newJob(r, made, t); jobs.push(job); made++;
        nextArr = t + -Math.log(1 - r()) / rate;
        enqueue(job, t);
        dispatch(t);
      } else {
        if (mi < 0) break;
        t = tm;
        var jb = busy[mi]; busy[mi] = null; ends[mi] = Infinity;
        jb.left -= jb.route[jb.nxt][1]; jb.nxt++;
        if (jb.nxt === jb.route.length) { jb.C = t; if (jb.id >= warm && jb.id < total) measuredDone++; }
        else enqueue(jb, t);
        dispatch(t);
      }
    }
    var flow = 0, wt = 0, maxF = 0, n = 0;
    for (i = warm; i < total; i++) {
      var J = jobs[i], F = J.C - J.arr;
      flow += F; wt += J.w * Math.max(0, J.C - J.due); if (F > maxF) maxF = F; n++;
    }
    return { meanFlow: flow / n, meanWT: wt / n, maxFlow: maxF, decisions: decisions };
  }

  /* ============================================================ GP trees */
  var OPS = {
    "+": { s: "+", p: 1, f: function (a, b) { return a + b; } },
    "-": { s: "−", p: 1, f: function (a, b) { return a - b; } },
    "*": { s: "×", p: 2, f: function (a, b) { return a * b; } },
    "/": { s: "÷", p: 2, f: function (a, b) { return Math.abs(b) < 1e-9 ? 1 : a / b; } },
    max: { s: "max", fn: true, f: Math.max },
    min: { s: "min", fn: true, f: Math.min }
  };
  var OP_KEYS = Object.keys(OPS);
  function F(op, a, b) { return { op: op, k: [a, b] }; }
  function T(name) { return { v: name }; }
  function C(c) { return { c: c }; }
  function evalT(n, env) {
    if (n.c !== undefined) return n.c;
    if (n.v !== undefined) return env[n.v];
    return OPS[n.op].f(evalT(n.k[0], env), evalT(n.k[1], env));
  }
  // Turn a tree into a fast JavaScript function of the features.
  function compile(n) {
    if (n.c !== undefined) { var c = n.c; return function () { return c; }; }
    if (n.v !== undefined) { var v = n.v; return function (f) { return f[v]; }; }
    var a = compile(n.k[0]), b = compile(n.k[1]), op = OPS[n.op].f;
    return function (f) { return op(a(f), b(f)); };
  }
  function size(n) { return n.k ? 1 + size(n.k[0]) + size(n.k[1]) : 1; }
  function depth(n) { return n.k ? 1 + Math.max(depth(n.k[0]), depth(n.k[1])) : 0; }
  function copy(n) { return n.k ? { op: n.op, k: [copy(n.k[0]), copy(n.k[1])] } : n.v !== undefined ? { v: n.v } : { c: n.c }; }
  function walk(t) {
    var out = [];
    (function go(n, parent, i) { out.push({ n: n, parent: parent, i: i }); if (n.k) { go(n.k[0], n, 0); go(n.k[1], n, 1); } })(t, null, -1);
    return out;
  }
  function replaceAt(root, spot, sub) { if (!spot.parent) return sub; spot.parent.k[spot.i] = sub; return root; }
  function str(n, pp, right) {
    if (n.c !== undefined) return fmt(n.c, 3);
    if (n.v !== undefined) return n.v;
    var o = OPS[n.op];
    if (o.fn) return o.s + "(" + str(n.k[0], 0) + ", " + str(n.k[1], 0) + ")";
    if (n.op === "-" && n.k[0].c === 0) return "−" + str(n.k[1], 3);   // unary minus
    var s = str(n.k[0], o.p, false) + " " + o.s + " " + str(n.k[1], o.p, true);
    return (o.p < (pp || 0) || (o.p === pp && right)) ? "(" + s + ")" : s;
  }
  function label(n) { return n.c !== undefined ? fmt(n.c, 3) : n.v !== undefined ? n.v : OPS[n.op].s; }
  function termsUsed(t) {
    var u = {};
    walk(t).forEach(function (s) { if (s.n.v) u[s.n.v] = 1; });
    return Object.keys(u);
  }

  /* Parse a rule such as "2*PT + WINQ" or "max(PT, NPT) / W".
     Accepts + − × ÷ (or - * /), brackets, max(a, b), min(a, b), numbers and terminal names. */
  function parse(text) {
    var s = text.replace(/[−–]/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
    var toks = s.match(/\d+\.?\d*|\.\d+|[A-Za-z_]+|[()+\-*\/,]|\S/g) || [], i = 0;
    function peek() { return toks[i]; }
    function eat(x) { if (toks[i] !== x) throw new Error("expected '" + x + "'" + (toks[i] ? " but found '" + toks[i] + "'" : " at the end")); i++; }
    function expr() {
      var n = term();
      while (peek() === "+" || peek() === "-") { var op = toks[i++]; n = F(op, n, term()); }
      return n;
    }
    function term() {
      var n = factor();
      while (peek() === "*" || peek() === "/") { var op = toks[i++]; n = F(op, n, factor()); }
      return n;
    }
    function factor() {
      var t = toks[i];
      if (t === undefined) throw new Error("the rule ends too early");
      if (t === "(") { i++; var n = expr(); eat(")"); return n; }
      if (t === "-") { i++; return F("-", C(0), factor()); }
      if (/^[\d.]/.test(t)) { i++; return C(parseFloat(t)); }
      var low = t.toLowerCase();
      if (low === "max" || low === "min") { i++; eat("("); var a = expr(); eat(","); var b = expr(); eat(")"); return F(low, a, b); }
      var name = TERM_KEYS.filter(function (k) { return k.toLowerCase() === low; })[0];
      if (name) { i++; return T(name); }
      throw new Error("unknown name '" + t + "'. Use the terminals " + TERM_KEYS.join(", ") + ", numbers, + − × ÷, max and min");
    }
    var tree = expr();
    if (i < toks.length) throw new Error("unexpected '" + toks[i] + "'");
    return tree;
  }

  /* Common rules from the scheduling literature, as priority functions (smaller first). */
  var MANUAL = [
    { name: "FIFO", expr: "-OWT", note: "first in queue, first served" },
    { name: "SPT", expr: "PT", note: "shortest processing time" },
    { name: "LWKR", expr: "WKR", note: "least work remaining" },
    { name: "WSPT", expr: "PT / W", note: "weighted shortest processing time" },
    { name: "EDD", expr: "rDD", note: "earliest due date" },
    { name: "PT+WINQ", expr: "PT + WINQ", note: "look one step ahead" },
    { name: "2PT+WINQ+NPT", expr: "2*PT + WINQ + NPT", note: "a strong rule for flowtime" }
  ];
  MANUAL.forEach(function (m) { m.tree = parse(m.expr); m.f = compile(m.tree); });

  /* =========================================================== a small GP */
  function GPHH(cfg) {
    // cfg: {terms, ops, pop, gens, objective, util, rotate, seed, onGen}
    var r = mulberry32(cfg.seed || 1);
    var terms = cfg.terms, ops = cfg.ops || OP_KEYS;
    function gen(d, full) {
      if (d === 0 || (!full && r() < 0.3)) return T(pick(terms, r));
      return F(pick(ops, r), gen(d - 1, full), gen(d - 1, full));
    }
    function pickSpot(t) {
      var all = walk(t), inner = all.filter(function (s) { return s.n.k; });
      return (inner.length && r() < 0.9) ? pick(inner, r) : pick(all, r);
    }
    function crossover(a, b) { var c = copy(a); return replaceAt(c, pickSpot(c), copy(pickSpot(b).n)); }
    function mutate(a) { var c = copy(a); return replaceAt(c, pickSpot(c), gen(ri(4, r), false)); }
    var trainCfg = { util: cfg.util, warm: cfg.warm || 100, jobs: cfg.jobs || 500, seed: 1 };
    function objOf(res) { return cfg.objective === "meanWT" ? res.meanWT : res.meanFlow; }
    // With several training scenarios (cfg.scenarios = list of utilisations), fitness is the
    // average over scenarios of the rule's objective divided by PT+WINQ's on the same jobs,
    // so that busy scenarios (with much larger flowtimes) do not dominate.
    var refCache = {};
    function refFor(util, seed) {
      var key = util + ":" + seed;
      if (!(key in refCache)) refCache[key] = objOf(simulate(MANUAL[5].f, { util: util, warm: trainCfg.warm, jobs: trainCfg.jobs, seed: seed }));
      return refCache[key];
    }
    function evaluate(ind) {
      var f = compile(ind.t);
      if (cfg.scenarios) {
        ind.fit = mean(cfg.scenarios.map(function (u) {
          return objOf(simulate(f, { util: u, warm: trainCfg.warm, jobs: trainCfg.jobs, seed: trainCfg.seed })) / refFor(u, trainCfg.seed);
        }));
      } else ind.fit = objOf(simulate(f, trainCfg));
      return ind;
    }
    var pop = [], g = 0, history = [];
    for (var i = 0; i < cfg.pop; i++) pop.push({ t: gen(2 + i % 3, i % 2 === 0) });
    function tour() { var b = null; for (var i = 0; i < 5; i++) { var c = pick(pop, r); if (!b || c.fit < b.fit) b = c; } return b; }
    function step() {
      trainCfg.seed = cfg.rotate ? 1000 + g : 1000;          // a new set of jobs each generation, or always the same
      pop.forEach(function (ind) { if (cfg.rotate || ind.fit === undefined) evaluate(ind); });
      var refV = cfg.scenarios ? 1 : refFor(cfg.util, trainCfg.seed);   // PT+WINQ on the same jobs, for reference
      pop.sort(function (a, b) { return a.fit - b.fit || size(a.t) - size(b.t); });
      var rec = { gen: g, best: pop[0].fit, ref: refV, avgSize: mean(pop.map(function (p) { return size(p.t); })), tree: copy(pop[0].t) };
      history.push(rec);
      if (cfg.onGen) cfg.onGen(rec, pop);
      if (g >= cfg.gens) return false;
      var next = [{ t: copy(pop[0].t), fit: pop[0].fit }];   // elitism: the best rule survives
      while (next.length < cfg.pop) {
        var x = r(), t;
        if (x < 0.8) t = crossover(tour().t, tour().t);
        else if (x < 0.95) t = mutate(tour().t);
        else t = copy(tour().t);
        if (depth(t) > 6) t = copy(tour().t);
        next.push({ t: t });
      }
      pop = next; g++;
      return true;
    }
    return { step: step, history: history, pop: function () { return pop; } };
  }

  var CORE = { simulate: simulate, parse: parse, compile: compile, str: str, size: size, MANUAL: MANUAL, TERMINALS: TERMINALS,
    TERM_KEYS: TERM_KEYS, GPHH: GPHH, evalT: evalT, mulberry32: mulberry32, mean: mean, fmt: fmt };
  if (typeof document === "undefined") { if (typeof module !== "undefined") module.exports = CORE; return; }


  /* ========================================================= DOM helpers */
  function $(root, sel) { return root.querySelector(sel); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function svgEl(tag, attrs, text) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function bindRange(root, name, cb) {
    var input = $(root, '[data-range="' + name + '"]'), out = $(root, '[data-out="' + name + '"]');
    function update() { if (out) out.textContent = input.value; if (cb) cb(+input.value); }
    input.addEventListener("input", update); update();
    return function () { return +input.value; };
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  function drawTree(svg, tree, opts) {
    opts = opts || {};
    clear(svg);
    var leafX = 0, laid = [];
    (function place(n, d) {
      if (n.k) { place(n.k[0], d + 1); place(n.k[1], d + 1); n._x = (n.k[0]._x + n.k[1]._x) / 2; }
      else n._x = leafX++;
      n._d = d; laid.push(n);
    })(tree, 0);
    var sx = opts.sx || 46, sy = opts.sub ? 64 : 54, r = 16;
    var w = Math.max(1, leafX) * sx + 8, h = (depth(tree) + 1) * sy + (opts.sub ? 8 : 0);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.style.maxWidth = Math.min(w * 1.5, 900) + "px";
    function X(n) { return 4 + n._x * sx + sx / 2; }
    function Y(n) { return r + 6 + n._d * sy; }
    laid.forEach(function (n) { if (n.k) n.k.forEach(function (c) { svg.appendChild(svgEl("line", { x1: X(n), y1: Y(n), x2: X(c), y2: Y(c), "class": "gpt-edge" })); }); });
    laid.forEach(function (n) {
      var g = svgEl("g", { "class": "gpt-node gpt-node--" + (n.k ? "fn" : "term") });
      g.appendChild(svgEl("circle", { cx: X(n), cy: Y(n), r: r }));
      var lab = label(n);
      g.appendChild(svgEl("text", { x: X(n), y: Y(n) + 4.5, "text-anchor": "middle", "class": lab.length > 3 ? "is-long" : "" }, lab));
      if (opts.sub) g.appendChild(svgEl("text", { x: X(n), y: Y(n) + r + 13, "text-anchor": "middle", "class": "gpt-val" }, opts.sub(n)));
      svg.appendChild(g);
    });
  }
  function lineChart(svg, series, o) {
    clear(svg);
    var W = 520, H = o.H || 240, L = 50, R = 10, Tp = 10, B = 32;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var xs = [], ys = [];
    series.forEach(function (s) { s.pts.forEach(function (p) { if (isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } }); });
    if (!xs.length) { xs = [0, 1]; ys = [0, 1]; }
    var xmin = o.xmin !== undefined ? o.xmin : Math.min.apply(null, xs), xmax = o.xmax !== undefined ? o.xmax : Math.max.apply(null, xs);
    var ymin = o.ymin !== undefined ? o.ymin : Math.min.apply(null, ys), ymax = o.ymax !== undefined ? o.ymax : Math.max.apply(null, ys);
    var pad = (ymax - ymin) * 0.08 || 1; if (o.ymin === undefined) ymin -= pad; if (o.ymax === undefined) ymax += pad;
    if (xmax - xmin < 1e-9) xmax += 1;
    function X(v) { return L + (v - xmin) / (xmax - xmin) * (W - L - R); }
    function Y(v) { v = Math.max(ymin, Math.min(ymax, v)); return Tp + (1 - (v - ymin) / (ymax - ymin)) * (H - Tp - B); }
    for (var i = 0; i <= 4; i++) {
      var gv = ymin + (ymax - ymin) * i / 4, gy = Y(gv);
      svg.appendChild(svgEl("line", { x1: L, x2: W - R, y1: gy, y2: gy, "class": "gpt-grid" }));
      svg.appendChild(svgEl("text", { x: L - 5, y: gy + 4, "text-anchor": "end", "class": "gpt-axis" }, fmt(gv, o.yd || 0)));
    }
    if (!o.noX) [xmin, (xmin + xmax) / 2, xmax].forEach(function (v) { svg.appendChild(svgEl("text", { x: X(v), y: H - B + 15, "text-anchor": "middle", "class": "gpt-axis" }, String(Math.round(v)))); });
    if (o.xlabel) svg.appendChild(svgEl("text", { x: (L + W - R) / 2, y: H - 3, "text-anchor": "middle", "class": "gpt-axis" }, o.xlabel));
    series.forEach(function (s) {
      if (s.kind === "dots") s.pts.forEach(function (p) { svg.appendChild(svgEl("circle", { cx: X(p[0]), cy: Y(p[1]), r: s.r || 3.5, "class": s.cls })); });
      else if (s.kind === "segs") s.pts.forEach(function (p) { svg.appendChild(svgEl("line", { x1: X(p[0]), y1: Y(p[1]), x2: X(p[2]), y2: Y(p[3]), "class": s.cls })); });
      else {
        var d = s.pts.filter(function (p) { return isFinite(p[1]); }).map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join("");
        if (d) svg.appendChild(svgEl("path", { d: d, "class": s.cls }));
      }
    });
  }
  function bars(svg, items, o) {
    // items: [{label, value, cls}] drawn as horizontal bars
    clear(svg);
    var W = 520, rowH = 24, L = 120, H = items.length * rowH + 22;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var vmax = Math.max.apply(null, items.map(function (i) { return i.value; })) || 1;
    items.forEach(function (it, i) {
      var y = 4 + i * rowH, w = it.value / vmax * (W - L - 70);
      svg.appendChild(svgEl("text", { x: L - 8, y: y + 15, "text-anchor": "end", "class": "gjs-blab" + (it.cls ? " " + it.cls : "") }, it.label));
      svg.appendChild(svgEl("rect", { x: L, y: y + 3, width: Math.max(w, 1), height: rowH - 8, rx: 3, "class": "gjs-bar" + (it.cls ? " " + it.cls : "") }));
      svg.appendChild(svgEl("text", { x: L + w + 6, y: y + 15, "class": "gjs-bval" }, fmt(it.value, o && o.d !== undefined ? o.d : 1)));
    });
  }

  // Shared between demos: the best rule evolved in Demo 4 (used by Demo 5).
  var SHARED = { evolved: null, listeners: [] };
  var EXAMPLE_RULE = "PT * (PT * max(WKR * NINQ - WINQ, NOR + PT))";

  /* ====================================== Demo 1: a dispatching rule in action */
  function demoRule(root) {
    var CANDS = [
      { job: "J4", PT: 12, NPT: 30, OWT: 25, WKR: 60, NOR: 3, W: 2, TIS: 80, rDD: 150, WINQ: 45, NINQ: 2 },
      { job: "J7", PT: 35, NPT: 0, OWT: 10, WKR: 35, NOR: 1, W: 4, TIS: 140, rDD: 20, WINQ: 0, NINQ: 0 },
      { job: "J9", PT: 8, NPT: 40, OWT: 5, WKR: 90, NOR: 4, W: 1, TIS: 30, rDD: 330, WINQ: 70, NINQ: 4 },
      { job: "J12", PT: 20, NPT: 15, OWT: 40, WKR: 50, NOR: 2, W: 2, TIS: 40, rDD: 160, WINQ: 10, NINQ: 1 }
    ];
    var sel = $(root, "[data-rule]"), input = $(root, "[data-expr]");
    MANUAL.forEach(function (m) { var o = document.createElement("option"); o.value = m.expr; o.textContent = m.name + ": " + m.expr; sel.appendChild(o); });
    var o2 = document.createElement("option"); o2.value = EXAMPLE_RULE; o2.textContent = "Example rule evolved by GP (mean flowtime)"; sel.appendChild(o2);
    sel.value = "2*PT + WINQ + NPT";
    var row = 0;
    function render() {
      var tree;
      try { tree = parse(input.value); $(root, "[data-err]").textContent = ""; }
      catch (e) { $(root, "[data-err]").textContent = "⚠ " + e.message; return; }
      var vals = CANDS.map(function (c) { return evalT(tree, c); });
      var best = 0;
      vals.forEach(function (v, i) { if (v < vals[best]) best = i; });
      var head = "<tr><th>Job</th>" + TERM_KEYS.map(function (k) { return "<th>" + k + "</th>"; }).join("") + "<th>Priority</th></tr>";
      var used = termsUsed(tree);
      var body = CANDS.map(function (c, i) {
        return '<tr class="' + (i === best ? "is-best " : "") + (i === row ? "is-sel" : "") + '" data-row="' + i + '"><td><b>' + c.job + "</b></td>" +
          TERM_KEYS.map(function (k) { return '<td class="' + (used.indexOf(k) >= 0 ? "is-used" : "") + '">' + c[k] + "</td>"; }).join("") +
          "<td><b>" + fmt(vals[i], 2) + "</b>" + (i === best ? " ✓" : "") + "</td></tr>";
      }).join("");
      $(root, "[data-table]").innerHTML = '<table class="gjs-table gjs-table--click"><thead>' + head + "</thead><tbody>" + body + "</tbody></table>";
      $$(root, "[data-row]").forEach(function (r) { r.addEventListener("click", function () { row = +r.getAttribute("data-row"); render(); }); });
      drawTree($(root, "[data-tree]"), tree, { sub: function (n) { return "= " + fmt(evalT(n, CANDS[row]), 1); } });
      $(root, "[data-explain]").innerHTML = "The rule gives each waiting operation a <b>priority</b>; the <b>smallest</b> wins. Here <b>" + CANDS[best].job +
        "</b> starts next on M3. The tree shows how the priority of <b>" + CANDS[row].job + "</b> is computed (click a row to switch).";
    }
    sel.addEventListener("change", function () { input.value = sel.value; render(); });
    input.addEventListener("input", render);
    input.value = sel.value;
    render();
  }

  /* =============================== Demo 2: compare rules, and write your own */
  var COMPARE = { seeds: [1, 2, 3, 4, 5], warm: 200, jobs: 1000, utils: [0.85, 0.95] };
  function evalRule(f, util, seeds, warm, jobs) {
    var fl = [], wt = [];
    seeds.forEach(function (s) { var r = simulate(f, { seed: s, util: util, warm: warm, jobs: jobs }); fl.push(r.meanFlow); wt.push(r.meanWT); });
    return { flow: mean(fl), wt: mean(wt) };
  }
  function demoCompare(root) {
    var cache = null, custom = null;
    var input = $(root, "[data-expr]");
    $(root, "[data-palette]").innerHTML = TERMINALS.map(function (t) { return '<button type="button" class="gjs-tok" title="' + esc(t.d) + '" data-ins="' + t.k + '">' + t.k + "</button>"; }).join("") +
      ["+", "−", "×", "÷", "max(", "min(", ",", "(", ")"].map(function (t) { return '<button type="button" class="gjs-tok gjs-tok--fn" data-ins="' + t + '">' + t + "</button>"; }).join("");
    $$(root, "[data-ins]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-ins"), pos = input.selectionStart || input.value.length;
        var add = /^[A-Za-z]/.test(t) || t === "(" || /\($/.test(t) ? t : " " + t + " ";
        input.value = input.value.slice(0, pos) + add + input.value.slice(pos);
        input.focus();
      });
    });
    function compute() {
      if (!cache) {
        cache = MANUAL.map(function (m) {
          return { name: m.name, expr: m.expr, res: COMPARE.utils.map(function (u) { return evalRule(m.f, u, COMPARE.seeds, COMPARE.warm, COMPARE.jobs); }) };
        });
      }
      var rows = cache.slice();
      if (custom) rows.push(custom);
      render(rows);
    }
    function render(rows) {
      var cols = [["flow", 0, "Mean flowtime, util 0.85"], ["flow", 1, "Mean flowtime, util 0.95"], ["wt", 0, "Mean weighted tardiness, util 0.85"], ["wt", 1, "Mean weighted tardiness, util 0.95"]];
      var best = cols.map(function (c) { return Math.min.apply(null, rows.map(function (r) { return r.res[c[1]][c[0]]; })); });
      var head = "<tr><th>Rule (priority function)</th>" + cols.map(function (c) { return "<th>" + c[2] + "</th>"; }).join("") + "</tr>";
      var body = rows.map(function (r) {
        return '<tr class="' + (r.mine ? "is-mine" : "") + '"><td><b>' + esc(r.name) + "</b> <code>" + esc(r.expr) + "</code></td>" + cols.map(function (c, i) {
          var v = r.res[c[1]][c[0]];
          return '<td class="' + (v === best[i] ? "is-best" : "") + '">' + fmt(v, 1) + (v === best[i] ? " ★" : "") + "</td>";
        }).join("") + "</tr>";
      }).join("");
      $(root, "[data-table]").innerHTML = '<table class="gjs-table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table>";
    }
    $(root, "[data-act=run]").addEventListener("click", function () {
      var b = this; b.disabled = true; b.textContent = "Simulating…";
      setTimeout(function () { compute(); b.textContent = "Simulated ✓"; }, 30);
    });
    $(root, "[data-act=mine]").addEventListener("click", function () {
      var tree;
      try { tree = parse(input.value); $(root, "[data-err]").textContent = ""; }
      catch (e) { $(root, "[data-err]").textContent = "⚠ " + e.message; return; }
      drawTree($(root, "[data-tree]"), tree, {});
      var f = compile(tree);
      var b = this; b.disabled = true;
      setTimeout(function () {
        custom = { name: "Your rule", expr: str(tree), mine: true, res: COMPARE.utils.map(function (u) { return evalRule(f, u, COMPARE.seeds, COMPARE.warm, COMPARE.jobs); }) };
        compute(); b.disabled = false;
        $(root, "[data-act=run]").textContent = "Simulated ✓"; $(root, "[data-act=run]").disabled = true;
      }, 30);
    });
  }

  /* ====================================== Demo 3: fitness evaluation is noisy */
  function demoNoise(root) {
    var selA = $(root, "[data-a]"), selB = $(root, "[data-b]");
    MANUAL.forEach(function (m) {
      [selA, selB].forEach(function (s) { var o = document.createElement("option"); o.value = m.name; o.textContent = m.name; s.appendChild(o); });
    });
    selA.value = "2PT+WINQ+NPT"; selB.value = "PT+WINQ";
    var getJobs = bindRange(root, "jobs"), getReps = bindRange(root, "reps", function () { if (data) summarise(); });
    var data = null, N = 30;
    function rule(name) { return MANUAL.filter(function (m) { return m.name === name; })[0].f; }
    function run() {
      var jobs = getJobs(), crn = $(root, "[data-crn]").checked, a = rule(selA.value), b = rule(selB.value);
      var t0 = performance.now();
      data = { A: [], B: [], crn: crn, jobs: jobs };
      for (var s = 1; s <= N; s++) {
        data.A.push(simulate(a, { seed: s, util: 0.95, warm: 100, jobs: jobs }).meanFlow);
        data.B.push(simulate(b, { seed: crn ? s : s + 5000, util: 0.95, warm: 100, jobs: jobs }).meanFlow);
      }
      data.ms = (performance.now() - t0) / (2 * N);
      summarise();
    }
    function summarise() {
      var k = getReps(), A = data.A, B = data.B;
      var trueAWins = mean(A) < mean(B);
      // how often does an evaluation with k simulations per rule agree with the 30-simulation verdict?
      var r = mulberry32(99), agree = 0, trials = 2000;
      for (var t = 0; t < trials; t++) {
        var sa = 0, sb = 0;
        for (var i = 0; i < k; i++) {
          var ia = ri(N, r), ib = data.crn ? ia : ri(N, r);
          sa += A[ia]; sb += B[ib];
        }
        if ((sa < sb) === trueAWins) agree++;
      }
      var segs = A.map(function (v, i) { return [0, v, 1, B[i]]; });
      lineChart($(root, "[data-plot]"), [
        { kind: "segs", cls: "gjs-pair", pts: data.crn ? segs : [] },
        { kind: "dots", cls: "gjs-dot-a", pts: A.map(function (v) { return [0, v]; }) },
        { kind: "dots", cls: "gjs-dot-b", pts: B.map(function (v) { return [1, v]; }) }
      ], { xmin: -0.3, xmax: 1.3, H: 260, xlabel: "", noX: true });
      var svg = $(root, "[data-plot]");
      svg.appendChild(svgEl("text", { x: 50 + (0.3 / 1.6) * 460, y: 252, "text-anchor": "middle", "class": "gpt-axis" }, "A: " + selA.value));
      svg.appendChild(svgEl("text", { x: 50 + (1.3 / 1.6) * 460, y: 252, "text-anchor": "middle", "class": "gpt-axis" }, "B: " + selB.value));
      var aBetter = A.filter(function (v, i) { return v < B[i]; }).length;
      $(root, "[data-summary]").innerHTML =
        "Each dot is the mean flowtime of one replication (" + data.jobs + " measured jobs, utilisation 0.95)." + (data.crn ? " Lines join replications on the <b>same instance</b>." : "") +
        "<br>Over all " + N + " replications, <b>" + (trueAWins ? "A" : "B") + "</b> is better on average (" + fmt(mean(A), 1) + " vs " + fmt(mean(B), 1) + ")" +
        (data.crn ? ", but A wins on only " + aBetter + " of the " + N + " instances." : ".") +
        "<br>With <b>" + k + "</b> replication" + (k > 1 ? "s" : "") + " per rule, the fitness evaluation ranks them correctly <b>" + Math.round(100 * agree / trials) + "%</b> of the time," +
        " at a cost of about " + fmt(data.ms * k, 1) + " ms per rule in your browser.";
    }
    $(root, "[data-act=run]").addEventListener("click", run);
    [selA, selB, $(root, "[data-crn]")].forEach(function (e) { e.addEventListener("change", run); });
    $(root, '[data-range="jobs"]').addEventListener("change", run);
    run();
  }

  /* ========================================= Demo 4: evolve a dispatching rule */
  function demoEvolve(root) {
    var getPop = bindRange(root, "pop"), getGens = bindRange(root, "gens");
    $(root, "[data-terms]").innerHTML = TERMINALS.map(function (t) {
      return '<label class="gjs-term" title="' + esc(t.d) + '"><input type="checkbox" data-term="' + t.k + '" checked> ' + t.k + "</label>";
    }).join("");
    var gp = null, timer = null, hist = [];
    function terms() { return $$(root, "[data-term]").filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute("data-term"); }); }
    function stop() { if (timer) clearTimeout(timer); timer = null; $(root, "[data-act=run]").textContent = "Evolve"; }
    function start() {
      var ts = terms();
      if (!ts.length) { $(root, "[data-status]").textContent = "Choose at least one terminal."; return; }
      var obj = $(root, "[data-obj]").value;
      hist = [];
      gp = GPHH({ terms: ts, pop: getPop(), gens: getGens(), objective: obj, util: +$(root, "[data-util]").value, rotate: $(root, "[data-rotate]").checked,
        seed: (Math.random() * 1e9) | 0, warm: 200, jobs: 1000,
        onGen: function (rec, pop) { hist.push(rec); draw(rec, pop, obj); } });
      $(root, "[data-act=run]").textContent = "Stop";
      (function loop() {
        var more = gp.step();
        if (more) timer = setTimeout(loop, 10);
        else { stop(); finish(obj); }
      })();
    }
    function draw(rec, pop, obj) {
      var label = obj === "meanWT" ? "mean weighted tardiness" : "mean flowtime";
      var ratios = hist.map(function (h) { return h.best / h.ref; });
      lineChart($(root, "[data-plot]"), [
        { pts: [[0, 1], [getGens(), 1]], cls: "gpt-line gjs-ref" },
        { pts: hist.map(function (h, i) { return [h.gen, ratios[i]]; }), cls: "gpt-line" }
      ], { xmin: 0, xmax: getGens(), ymin: Math.min(0.8, Math.min.apply(null, ratios) - 0.02), ymax: Math.max(1.15, Math.max.apply(null, ratios) + 0.02),
           xlabel: "generation", H: 220, yd: 2 });
      $(root, "[data-status]").innerHTML = "Generation <b>" + rec.gen + "</b> / " + getGens() + " · best training " + label + " <b>" + fmt(rec.best, 1) +
        "</b> (PT+WINQ on the same instance: " + fmt(rec.ref, 1) + ") · average rule size " + fmt(rec.avgSize, 1) + " nodes";
      $(root, "[data-formula]").innerHTML = "Best rule (" + size(rec.tree) + " nodes): <code>" + esc(str(rec.tree)) + "</code>";
      drawTree($(root, "[data-tree]"), rec.tree, { sx: 40 });
      // terminal usage in the 10 best rules
      var top = pop.slice(0, 10), counts = TERM_KEYS.map(function (k) { return top.filter(function (p) { return termsUsed(p.t).indexOf(k) >= 0; }).length; });
      bars($(root, "[data-usage]"), TERM_KEYS.map(function (k, i) { return { label: k, value: counts[i] }; }), { d: 0 });
    }
    function finish(obj) {
      var last = hist[hist.length - 1];
      if (!last) return;
      SHARED.evolved = { tree: last.tree, obj: obj };
      SHARED.listeners.forEach(function (f) { f(); });
      $(root, "[data-status]").innerHTML += "<br>✓ Done. The best rule is now available in <b>Demo 6</b> for testing on unseen instances.";
    }
    $(root, "[data-act=run]").addEventListener("click", function () { if (timer) stop(); else start(); });
  }


  /* ========================== Demo 5: choosing the training simulations */
  var TEST_UTILS = [0.8, 0.85, 0.9, 0.95, 0.97];
  var DESIGNS = {
    fixed:   { label: "Fixed training instance, utilisation 0.95", util: 0.95, rotate: false, jobs: 1000 },
    rot95:   { label: "Seed rotation, utilisation 0.95", util: 0.95, rotate: true, jobs: 1000 },
    rot85:   { label: "Seed rotation, utilisation 0.85", util: 0.85, rotate: true, jobs: 1000 },
    mixed:   { label: "Seed rotation, two scenarios (0.85 and 0.95)", util: 0.95, rotate: true, jobs: 1000, scenarios: [0.85, 0.95] },
    short95: { label: "Seed rotation, short runs (200 jobs), utilisation 0.95", util: 0.95, rotate: true, jobs: 200 }
  };
  var testRefCache = {};
  function testRatio(f, u) {
    // mean flowtime on 10 unseen test instances, normalised by PT+WINQ on the same instances
    var key = String(u);
    if (!(key in testRefCache)) testRefCache[key] = mean([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (s) { return simulate(MANUAL[5].f, { seed: 500 + s, util: u, warm: 200, jobs: 2000 }).meanFlow; }));
    var v = mean([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (s) { return simulate(f, { seed: 500 + s, util: u, warm: 200, jobs: 2000 }).meanFlow; }));
    return v / testRefCache[key];
  }
  function demoTraining(root) {
    var sel = $(root, "[data-design]"), runs = [], busy = false, CLS = ["gjs-l0", "gjs-l1", "gjs-l2", "gjs-l3", "gjs-l4", "gjs-l5", "gjs-l6", "gjs-l7"];
    Object.keys(DESIGNS).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = DESIGNS[k].label; sel.appendChild(o); });
    sel.value = "fixed";
    function draw() {
      var series = [{ pts: [[0.8, 1], [0.97, 1]], cls: "gpt-line gjs-ref" }];
      runs.forEach(function (r, i) {
        series.push({ pts: TEST_UTILS.map(function (u, j) { return [u * 100, r.test[j]]; }).map(function (p) { return [p[0], p[1]]; }), cls: "gpt-line " + CLS[i % CLS.length] });
        series.push({ kind: "dots", r: 3, cls: "gjs-dotl " + CLS[i % CLS.length], pts: TEST_UTILS.map(function (u, j) { return [u * 100, r.test[j]]; }) });
      });
      series[0].pts = [[80, 1], [97, 1]];
      var all = [1]; runs.forEach(function (r) { all = all.concat(r.test); });
      lineChart($(root, "[data-plot]"), series, { xmin: 80, xmax: 97, ymin: Math.min(0.85, Math.min.apply(null, all) - 0.01), ymax: Math.max(1.1, Math.max.apply(null, all) + 0.01), xlabel: "test utilisation (%)", H: 250, yd: 2 });
      $(root, "[data-legend]").innerHTML = runs.map(function (r, i) { return '<span class="gjs-lkey ' + CLS[i % CLS.length] + '"><i></i>' + (i + 1) + ". " + esc(r.label) + "</span>"; }).join("");
      $(root, "[data-table]").innerHTML = runs.length ? '<table class="gjs-table"><thead><tr><th>Run · training design</th><th>Simulation runs</th><th>Time</th><th>Training fitness</th><th>Test, training utilisation</th><th>Rule size (nodes)</th></tr></thead><tbody>' +
        runs.map(function (r, i) {
          return "<tr><td>" + (i + 1) + ". " + esc(r.label) + "</td><td>" + r.sims.toLocaleString() + "</td><td>" + fmt(r.ms / 1000, 1) + " s</td><td>" + fmt(r.train, 3) + "</td><td><b>" + fmt(r.testOwn, 3) + "</b></td><td>" + r.size + "</td></tr>";
        }).join("") + "</tbody></table>" : "";
    }
    function run() {
      if (busy) return;
      busy = true;
      var d = DESIGNS[sel.value], btn = $(root, "[data-act=run]");
      btn.disabled = true;
      var t0 = performance.now(), sims = 0, gens = 25, pop = 60;
      var gp = GPHH({ terms: TERM_KEYS, pop: pop, gens: gens, objective: "meanFlow", util: d.util, rotate: d.rotate, scenarios: d.scenarios,
        seed: (Math.random() * 1e9) | 0, warm: d.jobs < 500 ? 100 : 200, jobs: d.jobs,
        onGen: function (rec) { $(root, "[data-status]").textContent = "Training… generation " + rec.gen + " / " + gens; } });
      (function loop() {
        if (gp.step()) { setTimeout(loop, 5); return; }
        var ms = performance.now() - t0, h = gp.history, best = h[h.length - 1];
        $(root, "[data-status]").textContent = "Testing on unseen instances…";
        setTimeout(function () {
          var f = compile(best.tree);
          var test = TEST_UTILS.map(function (u) { return testRatio(f, u); });
          var nsc = d.scenarios ? d.scenarios.length : 1;
          sims = nsc * (d.rotate ? pop * (gens + 1) : pop + (pop - 1) * gens);
          runs.push({ label: d.label, train: best.best / best.ref, test: test, testOwn: test[TEST_UTILS.indexOf(d.util)], ms: ms, sims: sims, size: size(best.tree), tree: best.tree });
          if (runs.length > 8) runs.shift();
          draw();
          $(root, "[data-status]").innerHTML = "Done. Rule: <code>" + esc(str(best.tree)) + "</code>";
          busy = false; btn.disabled = false;
        }, 20);
      })();
    }
    $(root, "[data-act=run]").addEventListener("click", run);
    $(root, "[data-act=clear]").addEventListener("click", function () { runs = []; draw(); clear($(root, "[data-plot]")); });
  }

  /* ============================================ Demo 6: test and deploy a rule */
  function demoDeploy(root) {
    var sel = $(root, "[data-which]");
    function options() {
      sel.innerHTML = (SHARED.evolved ? '<option value="evolved">Your rule from Demo 4</option>' : "") +
        '<option value="example">Example rule evolved by GP (mean flowtime)</option><option value="custom">Type a rule…</option>';
    }
    options();
    SHARED.listeners.push(function () { options(); sel.value = "evolved"; if (SHARED.evolved) $(root, "[data-obj]").value = SHARED.evolved.obj; changed(); });
    function current() {
      if (sel.value === "evolved" && SHARED.evolved) return SHARED.evolved.tree;
      if (sel.value === "custom") return parse($(root, "[data-expr]").value);
      return parse(EXAMPLE_RULE);
    }
    function changed() {
      $(root, "[data-expr]").closest("label").style.display = sel.value === "custom" ? "" : "none";
      try { var t = current(); $(root, "[data-err]").textContent = ""; $(root, "[data-formula]").innerHTML = "Rule (" + size(t) + " nodes): <code>" + esc(str(t)) + "</code>"; }
      catch (e) { $(root, "[data-err]").textContent = "⚠ " + e.message; }
    }
    sel.addEventListener("change", changed);
    $(root, "[data-expr]").addEventListener("input", changed);
    changed();
    function test() {
      var tree;
      try { tree = current(); } catch (e) { $(root, "[data-err]").textContent = "⚠ " + e.message; return; }
      var obj = $(root, "[data-obj]").value, key = obj === "meanWT" ? "wt" : "flow", f = compile(tree);
      var seeds = [], i;
      for (i = 1; i <= 10; i++) seeds.push(500 + i);                // never used in training
      var cand = [{ name: "GP rule", f: f, gp: true }].concat(MANUAL.map(function (m) { return { name: m.name, f: m.f }; }));
      var res = cand.map(function (c) { return { name: c.name, gp: c.gp, v: [0.85, 0.95].map(function (u) { return evalRule(c.f, u, seeds, 200, 2000)[key]; }) }; });
      [0, 1].forEach(function (k) {
        var sorted = res.slice().sort(function (a, b) { return a.v[k] - b.v[k]; });
        bars($(root, '[data-bars="' + k + '"]'), sorted.map(function (r) { return { label: r.name, value: r.v[k], cls: r.gp ? "is-gp" : "" }; }));
      });
      // speed of one priority calculation
      var fe = { PT: 10, NPT: 20, OWT: 5, WKR: 60, NOR: 3, W: 2, TIS: 80, rDD: 100, WINQ: 40, NINQ: 2 }, n = 200000, t0 = performance.now(), acc = 0;
      for (i = 0; i < n; i++) { fe.PT = 1 + (i % 49); acc += f(fe); }
      var us = (performance.now() - t0) * 1000 / n;
      var rank = [0, 1].map(function (k) { return 1 + res.filter(function (r) { return r.v[k] < res[0].v[k]; }).length; });
      $(root, "[data-summary]").innerHTML = "Tested on <b>10 unseen instances</b> (2,000 measured jobs each, after a warm-up) at each of two utilisation levels. The GP rule ranks <b>#" + rank[0] + "</b> at 0.85 and <b>#" + rank[1] +
        "</b> at 0.95 among " + res.length + " rules on these instances. One priority calculation takes about <b>" + fmt(us, 3) + " µs</b> in your browser" + (acc === 42 ? "" : "") + ": fast enough for real-time decisions.";
    }
    $(root, "[data-act=test]").addEventListener("click", function () {
      var b = this; b.disabled = true; b.textContent = "Testing…";
      setTimeout(function () { test(); b.disabled = false; b.textContent = "Test again"; }, 30);
    });
  }

  /* =================================================================== boot */
  function boot() {
    var map = { rule: demoRule, compare: demoCompare, noise: demoNoise, evolve: demoEvolve, training: demoTraining, deploy: demoDeploy };
    document.querySelectorAll("[data-demo]").forEach(function (e) {
      var f = map[e.getAttribute("data-demo")];
      if (f) { try { f(e); } catch (err) { console.error("GP-JSS tutorial demo failed:", err); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
