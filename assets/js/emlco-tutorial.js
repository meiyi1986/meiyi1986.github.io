/* Interactive demos for the tutorial "Evolutionary Computation Meets Machine
   Learning for Combinatorial Optimisation" (/tutorials/emlco-tutorial/).
   Plain JavaScript, no dependencies. Every demo uses the travelling salesman
   problem (TSP). Each demo looks for its root element ([data-demo="..."]) and
   does nothing if it is missing. Quizzes and "Show Python code" panels live in
   tutorial-common.js. The computational core also runs in Node for testing. */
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
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = ri(i + 1, r), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ================================================================== TSP */
  // An instance: n points in the unit square (uniform, or clustered).
  function instance(n, seed, kind) {
    var r = mulberry32(seed * 2654435761 >>> 0 || 1), pts = [], i;
    if (kind === "clustered") {
      var k = 3 + ri(3, r), cs = [];
      for (i = 0; i < k; i++) cs.push([0.15 + 0.7 * r(), 0.15 + 0.7 * r()]);
      for (i = 0; i < n; i++) {
        var c = cs[i % k], u = 1 - r(), v = r(), g = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v), h = Math.sqrt(-2 * Math.log(u)) * Math.sin(2 * Math.PI * v);
        pts.push([Math.min(0.99, Math.max(0.01, c[0] + 0.07 * g)), Math.min(0.99, Math.max(0.01, c[1] + 0.07 * h))]);
      }
    } else for (i = 0; i < n; i++) pts.push([r(), r()]);
    return withDist(pts);
  }
  function withDist(pts) {
    var n = pts.length, D = [];
    for (var i = 0; i < n; i++) { D.push(new Float64Array(n)); }
    for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
      var d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      D[i][j] = D[j][i] = d;
    }
    return { pts: pts, n: n, D: D };
  }
  function tourLen(I, t) {
    var s = 0;
    for (var i = 0; i < t.length; i++) s += I.D[t[i]][t[(i + 1) % t.length]];
    return s;
  }
  function nearestNeighbour(I, start) {
    var n = I.n, seen = new Uint8Array(n), t = [start || 0]; seen[t[0]] = 1;
    for (var k = 1; k < n; k++) {
      var c = t[t.length - 1], best = -1, bd = Infinity;
      for (var j = 0; j < n; j++) if (!seen[j] && I.D[c][j] < bd) { bd = I.D[c][j]; best = j; }
      t.push(best); seen[best] = 1;
    }
    return t;
  }
  // 2-opt local search (first improvement). With candidate lists, only moves that
  // create an edge to a listed neighbour are tried (much faster on large instances).
  function twoOpt(I, tour, cand, maxPass) {
    var t = tour.slice(), n = t.length, D = I.D, pos = new Int32Array(n), improved = true, pass = 0, moves = 0;
    while (improved && pass < (maxPass || 1000)) {
      improved = false; pass++;
      for (var i = 0; i < n; i++) pos[t[i]] = i;
      for (var a = 0; a < n - 1; a++) {
        var A = t[a], list = cand ? cand[A] : null, m = list ? list.length : n;
        for (var q = 0; q < m; q++) {
          var c = list ? pos[list[q]] : q;
          if (c <= a + 1 || (a === 0 && c === n - 1)) continue;
          var B = t[a + 1], C = t[c], Dn = t[(c + 1) % n];
          var delta = D[A][C] + D[B][Dn] - D[A][B] - D[C][Dn];
          if (delta < -1e-12) {
            for (var x = a + 1, y = c; x < y; x++, y--) { var tmp = t[x]; t[x] = t[y]; t[y] = tmp; pos[t[x]] = x; pos[t[y]] = y; }
            improved = true; moves++;
          }
        }
      }
    }
    return { tour: t, moves: moves };
  }
  // Exact TSP by Held-Karp dynamic programming (n <= 13).
  function heldKarp(I) {
    var n = I.n, D = I.D, N = 1 << (n - 1), INF = 1e18;
    var dp = new Float64Array(N * (n - 1)).fill(INF), par = new Int8Array(N * (n - 1)).fill(-1);
    for (var j = 0; j < n - 1; j++) dp[(1 << j) * (n - 1) + j] = D[0][j + 1];
    for (var S = 1; S < N; S++) {
      for (j = 0; j < n - 1; j++) {
        if (!(S & (1 << j))) continue;
        var cur = dp[S * (n - 1) + j]; if (cur >= INF) continue;
        for (var k = 0; k < n - 1; k++) {
          if (S & (1 << k)) continue;
          var S2 = S | (1 << k), v = cur + D[j + 1][k + 1], idx = S2 * (n - 1) + k;
          if (v < dp[idx]) { dp[idx] = v; par[idx] = j; }
        }
      }
    }
    var full = N - 1, best = INF, last = -1;
    for (j = 0; j < n - 1; j++) { var v2 = dp[full * (n - 1) + j] + D[j + 1][0]; if (v2 < best) { best = v2; last = j; } }
    var t = [], S3 = full, cj = last;
    while (cj >= 0) { t.push(cj + 1); var p = par[S3 * (n - 1) + cj]; S3 &= ~(1 << cj); cj = p; }
    t.push(0); t.reverse();
    return { tour: t, len: best };
  }
  function factorialCount(n) { var s = 1; for (var i = 2; i < n; i++) s *= i; return s / 2; }   // (n-1)!/2

  /* ============================================================ GP trees */
  var OPS = {
    "+": { s: "+", p: 1, f: function (a, b) { return a + b; } },
    "-": { s: "−", p: 1, f: function (a, b) { return a - b; } },
    "*": { s: "×", p: 2, f: function (a, b) { return a * b; } },
    "/": { s: "÷", p: 2, f: function (a, b) { return Math.abs(b) < 1e-9 ? 1 : a / b; } },
    max: { s: "max", fn: true, f: Math.max },
    min: { s: "min", fn: true, f: Math.min }
  };
  function F(op, a, b) { return { op: op, k: [a, b] }; }
  function T(v) { return { v: v }; }
  function evalT(n, e) { return n.v !== undefined ? e[n.v] : n.c !== undefined ? n.c : OPS[n.op].f(evalT(n.k[0], e), evalT(n.k[1], e)); }
  function compile(n) {
    if (n.v !== undefined) { var v = n.v; return function (e) { return e[v]; }; }
    if (n.c !== undefined) { var c = n.c; return function () { return c; }; }
    var a = compile(n.k[0]), b = compile(n.k[1]), f = OPS[n.op].f;
    return function (e) { return f(a(e), b(e)); };
  }
  function size(n) { return n.k ? 1 + size(n.k[0]) + size(n.k[1]) : 1; }
  function depth(n) { return n.k ? 1 + Math.max(depth(n.k[0]), depth(n.k[1])) : 0; }
  function copy(n) { return n.k ? { op: n.op, k: [copy(n.k[0]), copy(n.k[1])] } : n.v !== undefined ? { v: n.v } : { c: n.c }; }
  function walk(t) { var out = []; (function go(n, p, i) { out.push({ n: n, parent: p, i: i }); if (n.k) { go(n.k[0], n, 0); go(n.k[1], n, 1); } })(t, null, -1); return out; }
  function replaceAt(root, s, sub) { if (!s.parent) return sub; s.parent.k[s.i] = sub; return root; }
  function str(n, pp, right) {
    if (n.v !== undefined) return n.v;
    if (n.c !== undefined) return fmt(n.c, 3);
    var o = OPS[n.op];
    if (o.fn) return o.s + "(" + str(n.k[0], 0) + ", " + str(n.k[1], 0) + ")";
    var s = str(n.k[0], o.p, false) + " " + o.s + " " + str(n.k[1], o.p, true);
    return (o.p < (pp || 0) || (o.p === pp && right)) ? "(" + s + ")" : s;
  }

  /* A construction framework for the TSP: start at city 0; repeatedly append the
     unvisited city with the SMALLEST priority given by a heuristic of these features. */
  var FEATURES = [
    { k: "D", d: "distance from the current city to the candidate" },
    { k: "DS", d: "distance from the candidate back to the start city" },
    { k: "NN", d: "distance from the candidate to its nearest other unvisited city" },
    { k: "AVG", d: "average distance from the candidate to the other unvisited cities" },
    { k: "R", d: "fraction of cities still unvisited (1 at the start, close to 0 at the end)" }
  ];
  var FKEYS = FEATURES.map(function (f) { return f.k; }), OPKEYS = Object.keys(OPS);
  function construct(I, rule, trace) {
    var n = I.n, D = I.D, seen = new Uint8Array(n), t = [0], e = {}; seen[0] = 1;
    var states = trace ? [] : null;
    for (var step = 1; step < n; step++) {
      var c = t[t.length - 1], best = -1, bv = Infinity, unv = [];
      for (var j = 0; j < n; j++) if (!seen[j]) unv.push(j);
      var cands = [];
      for (var a = 0; a < unv.length; a++) {
        var j2 = unv[a], nn = Infinity, sum = 0;
        for (var b = 0; b < unv.length; b++) { if (b === a) continue; var d = D[j2][unv[b]]; if (d < nn) nn = d; sum += d; }
        e.D = D[c][j2]; e.DS = D[j2][0]; e.NN = unv.length > 1 ? nn : 0; e.AVG = unv.length > 1 ? sum / (unv.length - 1) : 0; e.R = unv.length / n;
        var v = rule(e); if (v !== v) v = Infinity;
        if (trace) cands.push({ j: j2, f: { D: e.D, DS: e.DS, NN: e.NN, AVG: e.AVG, R: e.R } });
        if (v < bv) { bv = v; best = j2; }
      }
      if (trace) states.push({ cur: c, cands: cands });
      t.push(best); seen[best] = 1;
    }
    return trace ? { tour: t, states: states } : t;
  }
  // Fitness: average over instances of (tour length / nearest-neighbour tour length). Lower is better.
  function ratioOn(rule, insts, nnLens) {
    var s = 0;
    for (var i = 0; i < insts.length; i++) s += tourLen(insts[i], construct(insts[i], rule)) / nnLens[i];
    return s / insts.length;
  }

  function GP(cfg) {
    var r = mulberry32(cfg.seed || 1), terms = cfg.terms || FKEYS, ops = cfg.ops || OPKEYS;
    function gen(d, full) {
      if (d === 0 || (!full && r() < 0.3)) return T(pick(terms, r));
      return F(pick(ops, r), gen(d - 1, full), gen(d - 1, full));
    }
    function spot(t) { var all = walk(t), inner = all.filter(function (s) { return s.n.k; }); return inner.length && r() < 0.9 ? pick(inner, r) : pick(all, r); }
    var pop = [], g = 0, hist = [];
    for (var i = 0; i < cfg.pop; i++) pop.push({ t: gen(2 + i % 3, i % 2 === 0) });
    function ev(ind) { ind.fit = cfg.fitness(compile(ind.t), g); return ind; }
    function tour() { var b = null; for (var i = 0; i < (cfg.tour || 5); i++) { var c = pick(pop, r); if (!b || c.fit < b.fit) b = c; } return b; }
    function step() {
      pop.forEach(function (ind) { if (cfg.rotate || ind.fit === undefined) ev(ind); });
      pop.sort(function (a, b) { return a.fit - b.fit || size(a.t) - size(b.t); });
      var rec = { gen: g, best: pop[0].fit, avg: mean(pop.map(function (p) { return Math.min(p.fit, 3); })), tree: copy(pop[0].t) };
      hist.push(rec); if (cfg.onGen) cfg.onGen(rec, pop);
      if (g >= cfg.gens) return false;
      // elitism: copy the best few unchanged; fill the rest by crossover, mutation or reproduction
      var pc = cfg.pc === undefined ? 0.8 : cfg.pc, pm = cfg.pm === undefined ? 0.15 : cfg.pm, md = cfg.maxDepth || 6;
      var next = pop.slice(0, cfg.elite === undefined ? 1 : cfg.elite).map(function (p) { return { t: copy(p.t), fit: p.fit }; });
      while (next.length < cfg.pop) {
        var x = r(), t;
        if (x < pc) { var c = copy(tour().t); t = replaceAt(c, spot(c), copy(spot(tour().t).n)); }
        else if (x < pc + pm) { var m = copy(tour().t); t = replaceAt(m, spot(m), gen(ri(4, r), false)); }
        else t = copy(tour().t);
        if (depth(t) > md) t = copy(tour().t);
        next.push({ t: t });
      }
      pop = next; g++;
      return true;
    }
    return { step: step, hist: hist, pop: function () { return pop; } };
  }

  /* ===================== Guided local search (GLS) with a learned utility function
     GLS for the TSP (Voudouris and Tsang, 1999): run 2-opt on an AUGMENTED cost
     (length + lambda x penalties). At each local optimum, penalise the tour edge with
     the HIGHEST utility, so that the next local search is pushed away from it. The
     classic utility is C / (1 + P); GP evolves the utility from these features. */
  var GLS_FEATURES = [
    { k: "C", d: "length of the edge, divided by the average edge length of the current tour" },
    { k: "P", d: "number of times the edge has been penalised so far" },
    { k: "R", d: "neighbour rank of the edge: 1 if its two cities are each other's nearest neighbours, larger if they are far down each other's lists" },
    { k: "1", d: "the constant 1" }
  ];
  var GLS_KEYS = GLS_FEATURES.map(function (f) { return f.k; }), GLS_K = 40, GLS_A = 0.3;
  var GLS_CLASSIC = function (e) { return e.C / (1 + e.P); };
  function neighbourRanks(I) {
    if (I.R) return I.R;
    var n = I.n, R = [];
    for (var i = 0; i < n; i++) {
      var ord = Array.from({ length: n }, function (_, j) { return j; }).filter(function (j) { return j !== i; }).sort(function (a, b) { return I.D[i][a] - I.D[i][b]; });
      var r = new Float64Array(n); ord.forEach(function (j, k) { r[j] = k + 1; }); R.push(r);
    }
    return (I.R = R);
  }
  function gls(I, util, K, trace) {
    var n = I.n, D = I.D, R = neighbourRanks(I), e = { "1": 1 };
    var t = twoOpt(I, nearestNeighbour(I, 0)).tour, L0 = tourLen(I, t), best = t.slice(), bestL = L0;
    var lam = GLS_A * L0 / n, A = D.map(function (row) { return Float64Array.from(row); }), P = D.map(function () { return new Float64Array(n); });
    var aug = { n: n, D: A }, hist = trace ? [[0, L0]] : null;
    for (var k = 0; k < (K || GLS_K); k++) {
      var avg = tourLen(I, t) / n, bu = -Infinity, bi = t[0], bj = t[1];
      for (var q = 0; q < n; q++) {
        var i = t[q], j = t[(q + 1) % n];
        e.C = D[i][j] / avg; e.P = P[i][j]; e.R = (R[i][j] + R[j][i]) / 2;
        var u = util(e); if (u !== u) u = -Infinity;
        if (u > bu) { bu = u; bi = i; bj = j; }
      }
      P[bi][bj]++; P[bj][bi]++; A[bi][bj] += lam; A[bj][bi] += lam;   // penalise the edge
      t = twoOpt(aug, t).tour;                                         // local search on the augmented cost
      var L = tourLen(I, t); if (L < bestL - 1e-12) { bestL = L; best = t.slice(); }
      if (trace) hist.push([k + 1, bestL]);
    }
    return { best: best, bestL: bestL, L0: L0, hist: hist, P: P };
  }
  // Fitness: average over instances of (best GLS tour / 2-opt local optimum). Lower is better.
  function glsRatio(util, insts) { var s = 0; for (var i = 0; i < insts.length; i++) { var r = gls(insts[i], util); s += r.bestL / r.L0; } return s / insts.length; }
  // Mean convergence over instances: for each number of penalties k, the mean of (best tour so far / 2-opt local optimum).
  function glsCurve(util, insts) {
    var acc = new Float64Array(GLS_K + 1);
    for (var i = 0; i < insts.length; i++) { var r = gls(insts[i], util, GLS_K, true); for (var k = 0; k <= GLS_K; k++) acc[k] += r.hist[k][1] / r.L0; }
    var pts = []; for (k = 0; k <= GLS_K; k++) pts.push([k, acc[k] / insts.length]);
    return pts;
  }
  var GLSDATA = {};
  function glsData(kind) {
    if (GLSDATA[kind]) return GLSDATA[kind];
    var tr = [], te = [], big = [], i;
    for (i = 0; i < 20; i++) tr.push(instance(40, 3000 + i, kind));
    for (i = 0; i < 30; i++) te.push(instance(40, 3500 + i, kind));
    for (i = 0; i < 10; i++) big.push(instance(80, 3800 + i, kind));
    return (GLSDATA[kind] = { train: tr, test: te, big: big, classic: {} });
  }

  /* ================================== LLM as an evolutionary operator (simulated)
     No language model runs in the browser. A heuristic is a short Python-like
     function built from "ideas"; the simulated LLM answers EoH-style prompts by
     picking, combining, adding, removing or re-weighting ideas, sometimes writing
     buggy code, just as a real LLM sometimes does. Ideas that sound sensible are
     not always good: only the evaluator can tell. */
  var LLM_IDEAS = {
    remote: { prior: 0.26, sign: -1, term: "avg_dist", f: function (e) { return e.AVG; }, idea: "visit remote cities before they become long detours", note: "visit remote cities first" },
    isolated: { prior: 0.2, sign: -1, term: "nn_dist", f: function (e) { return e.NN; }, idea: "pick up isolated cities now, while we are near them", note: "pick up isolated cities" },
    home: { prior: 0.2, sign: 1, term: "dist_to_start * (1 - frac_left)", f: function (e) { return e.DS * (1 - e.R); }, idea: "near the end of the tour, stay close to the start so the closing edge is short", note: "head home near the end" },
    farfirst: { prior: 0.14, sign: -1, term: "dist_to_start * frac_left", f: function (e) { return e.DS * e.R; }, idea: "early on, go far from the start and leave nearby cities for the way back", note: "go far first" },
    dense: { prior: 0.1, sign: 1, term: "nn_dist", f: function (e) { return e.NN; }, idea: "stay in dense areas so that the next moves are short", note: "stay in dense areas" },
    central: { prior: 0.1, sign: 1, term: "avg_dist", f: function (e) { return e.AVG; }, idea: "prefer central cities, which are close to everything", note: "prefer central cities" }
  };
  var LLM_KEYS = Object.keys(LLM_IDEAS), LLM_W = [0.25, 0.5, 1, 2];
  var LLM_TASK = "Task: write a Python function priority(dist, nn_dist, avg_dist, dist_to_start, frac_left) " +
    "for building a travelling salesman tour. At each step the tour moves to the unvisited city with the SMALLEST priority. " +
    "dist = distance from the current city; nn_dist = distance from the candidate to its nearest unvisited city; " +
    "avg_dist = its average distance to the unvisited cities; dist_to_start = its distance to the start city; " +
    "frac_left = fraction of cities still unvisited.";
  var LLM_OPS = {
    I1: { name: "Initialise", parents: 0, ask: "Describe a new heuristic in one sentence, then implement it." },
    E1: { name: "Explore", parents: 2, ask: "Create a new heuristic whose idea is totally different from these. Describe the idea in one sentence, then implement it." },
    E2: { name: "Combine", parents: 2, ask: "Identify what these heuristics have in common, then create a new heuristic that combines their strengths. Describe the idea, then implement it." },
    M1: { name: "Modify", parents: 1, ask: "Create a modified version of this heuristic that may perform better. Describe the change, then implement it." },
    M2: { name: "Tune", parents: 1, ask: "Keep the idea of this heuristic but change its parameter values. Describe the change, then implement it." }
  };
  function llmKey(h) { return LLM_KEYS.filter(function (k) { return h[k]; }).map(function (k) { return k + h[k]; }).join("|"); }
  function llmIdea(h) {
    var ks = LLM_KEYS.filter(function (k) { return h[k]; });
    if (!ks.length) return "Go to the nearest unvisited city.";
    var s = "Start from the distance, but " + ks.map(function (k) { return LLM_IDEAS[k].idea; }).join("; and ") + ".";
    return s;
  }
  function llmCode(h, bug) {
    var lines = ["def priority(dist, nn_dist, avg_dist, dist_to_start, frac_left):", "    score = dist"];
    LLM_KEYS.forEach(function (k) {
      if (!h[k]) return;
      var I = LLM_IDEAS[k], term = I.term, w = h[k];
      if (bug === "name" && k === bug_target(h)) term = term.replace("avg_dist", "avg_distance").replace("nn_dist", "nearest_dist").replace("dist_to_start", "start_dist");
      lines.push("    score " + (I.sign < 0 ? "-=" : "+=") + " " + w + " * " + term + "   # " + I.note);
    });
    if (bug === "zero") lines.push("    score /= nn_dist - nn_dist          # normalise");
    if (bug !== "noreturn") lines.push("    return score");
    return lines.join("\n");
  }
  function bug_target(h) { return LLM_KEYS.filter(function (k) { return h[k]; })[0]; }
  function llmCompile(h) {
    return function (e) { var s = e.D; for (var k in h) if (h[k]) s += LLM_IDEAS[k].sign * h[k] * LLM_IDEAS[k].f(e); return s; };
  }
  function priorPick(r, avoid) {
    var ks = LLM_KEYS.filter(function (k) { return !avoid || !avoid[k]; });
    if (!ks.length) ks = LLM_KEYS;
    var tot = ks.reduce(function (s, k) { return s + LLM_IDEAS[k].prior; }, 0), x = r() * tot;
    for (var i = 0; i < ks.length; i++) { x -= LLM_IDEAS[ks[i]].prior; if (x <= 0) return ks[i]; }
    return ks[ks.length - 1];
  }
  // The simulated LLM: returns { h, idea, code, bug } for an operator and its parents.
  function simulatedLLM(op, parents, r, bugRate) {
    var h = {}, change = "", k, i;
    function fresh(avoid) { var n = 1 + (r() < 0.4 ? 1 : 0), g = {}; for (i = 0; i < n; i++) { var c = priorPick(r, Object.assign({}, avoid, g)); g[c] = pick(LLM_W, r); } return g; }
    if (op === "I1") h = fresh({});
    else if (op === "E1") { var avoid = {}; parents.forEach(function (p) { for (var q in p.h) avoid[q] = 1; }); h = fresh(avoid); }
    else if (op === "E2") {
      parents.forEach(function (p) { for (var q in p.h) h[q] = h[q] ? LLM_W[Math.min(3, Math.max(0, Math.round((LLM_W.indexOf(h[q]) + LLM_W.indexOf(p.h[q])) / 2)))] : p.h[q]; });
      var ks = Object.keys(h); if (ks.length > 2 && r() < 0.5) delete h[pick(ks, r)];
    } else if (op === "M1") {
      h = Object.assign({}, parents[0].h); var have = Object.keys(h);
      if (!have.length || r() < 0.65) { k = priorPick(r, h); h[k] = pick(LLM_W, r); change = "add the idea: " + LLM_IDEAS[k].idea; }
      else { k = pick(have, r); delete h[k]; change = "drop the idea: " + LLM_IDEAS[k].idea; }
    } else if (op === "M2") {
      h = Object.assign({}, parents[0].h); var hv = Object.keys(h);
      if (!hv.length) { k = priorPick(r, h); h[k] = 0.5; change = "give some weight to the idea: " + LLM_IDEAS[k].idea; }
      else { k = pick(hv, r); var j = LLM_W.indexOf(h[k]) + (r() < 0.5 ? -1 : 1); j = Math.max(0, Math.min(3, j)); if (LLM_W[j] === h[k]) j = j === 0 ? 1 : j - 1; change = "change the weight of “" + LLM_IDEAS[k].note + "” from " + h[k] + " to " + LLM_W[j]; h[k] = LLM_W[j]; }
    }
    var bug = null;
    if (r() < bugRate) bug = Object.keys(h).length ? pick(["name", "zero", "noreturn"], r) : pick(["zero", "noreturn"], r);
    return { h: h, idea: llmIdea(h), change: change, code: llmCode(h, bug), bug: bug };
  }
  function llmPrompt(op, parents) {
    var s = LLM_TASK + "\n\n";
    if (parents.length) {
      s += (parents.length > 1 ? "I have " + parents.length + " existing heuristics (lower score is better):\n\n" : "Here is an existing heuristic (lower score is better):\n\n");
      parents.forEach(function (p, i) { s += "No. " + (i + 1) + " (score " + fmt(p.fit, 3) + ")\nIdea: " + p.idea + "\n" + p.code + "\n\n"; });
    }
    return s + LLM_OPS[op].ask;
  }
  var BUG_MSG = { name: "NameError: name is not defined", zero: "ZeroDivisionError: float division by zero", noreturn: "TypeError: priority() returned None" };
  // One run of LLM-driven evolution of heuristics (EoH-style): each call to step() is one LLM query.
  function LLMEvo(cfg) {
    var r = mulberry32(cfg.seed || 1), popN = cfg.pop || 6, bugRate = cfg.bugRate === undefined ? 0.15 : cfg.bugRate;
    var seed = { h: {}, idea: llmIdea({}), code: llmCode({}) }; seed.fit = cfg.fitness(llmCompile(seed.h));
    var pop = [seed], calls = 0, failed = 0, accepted = 0, hist = [{ calls: 0, best: seed.fit }], cycle = ["E1", "E2", "M1", "M2"], ci = 0;
    function selectParents(n) {
      // rank-based: the k-th best is chosen with probability proportional to 1 / (k + popN)
      var w = pop.map(function (_, k) { return 1 / (k + 1 + popN); }), out = [];
      while (out.length < Math.min(n, pop.length)) {
        var tot = w.reduce(function (a, b) { return a + b; }, 0), x = r() * tot, k;
        for (k = 0; k < w.length; k++) { x -= w[k]; if (x <= 0) break; }
        k = Math.min(k, w.length - 1); out.push(pop[k]); w[k] = 0;
        if (w.every(function (v) { return v === 0; })) break;
      }
      return out;
    }
    function step() {
      var op = pop.length < 4 ? "I1" : cycle[ci++ % 4], parents = selectParents(LLM_OPS[op].parents);
      var prompt = llmPrompt(op, parents), resp = simulatedLLM(op, parents, r, bugRate), res = { op: op, parents: parents, prompt: prompt, resp: resp };
      calls++;
      if (resp.bug) { failed++; res.outcome = "error"; res.error = BUG_MSG[resp.bug]; }
      else {
        var key = llmKey(resp.h), dup = pop.filter(function (p) { return llmKey(p.h) === key; })[0];
        if (dup) { res.outcome = "duplicate"; res.fit = dup.fit; }
        else {
          var child = { h: resp.h, idea: resp.idea, code: resp.code, fit: cfg.fitness(llmCompile(resp.h)), born: calls };
          res.fit = child.fit;
          pop.push(child); pop.sort(function (a, b) { return a.fit - b.fit; });
          var rank = pop.indexOf(child);
          if (pop.length > popN) res.removed = pop.pop();
          if (pop.indexOf(child) >= 0) { accepted++; res.outcome = "accepted"; res.rank = rank + 1; } else { res.outcome = "rejected"; res.removed = null; }
        }
      }
      hist.push({ calls: calls, best: pop[0].fit });
      return res;
    }
    return { step: step, pop: function () { return pop; }, hist: hist, stats: function () { return { calls: calls, failed: failed, accepted: accepted }; } };
  }

  /* =============================================== Ant colony optimisation */
  function ACO(I, cfg, r) {
    var n = I.n, D = I.D, tau = [], eta = [], i, j;
    var nnLen = tourLen(I, nearestNeighbour(I, 0)), tau0 = 1 / (n * nnLen);
    for (i = 0; i < n; i++) { tau.push(new Float64Array(n).fill(tau0)); eta.push(new Float64Array(n)); for (j = 0; j < n; j++) eta[i][j] = i === j ? 0 : cfg.eta ? cfg.eta[i][j] : 1 / D[i][j]; }   // cfg.eta: a heuristic matrix (e.g. a heatmap) instead of 1/d
    var best = null, bestLen = Infinity, it = 0;
    function antTour() {
      var start = ri(n, r), seen = new Uint8Array(n), t = [start], w = new Float64Array(n); seen[start] = 1;
      for (var k = 1; k < n; k++) {
        var c = t[t.length - 1], s = 0;
        for (var q = 0; q < n; q++) { w[q] = seen[q] ? 0 : Math.pow(tau[c][q], cfg.alpha) * Math.pow(eta[c][q], cfg.beta); s += w[q]; }
        var x = r() * s, nx = -1;
        for (q = 0; q < n; q++) { if (seen[q]) continue; x -= w[q]; if (x <= 0) { nx = q; break; } }
        if (nx < 0) for (q = n - 1; q >= 0; q--) if (!seen[q]) { nx = q; break; }
        t.push(nx); seen[nx] = 1;
      }
      return t;
    }
    function iterate() {
      var ants = [], k;
      for (k = 0; k < cfg.ants; k++) { var t = antTour(); ants.push({ t: t, L: tourLen(I, t) }); }
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) tau[i][j] *= (1 - cfg.rho);      // evaporation
      ants.sort(function (a, b) { return a.L - b.L; });
      if (ants[0].L < bestLen) { bestLen = ants[0].L; best = ants[0].t.slice(); }
      // reinforcement: the iteration-best and the best-so-far ants deposit pheromone
      [ants[0], { t: best, L: bestLen }].forEach(function (a) {
        for (var p = 0; p < n; p++) { var u = a.t[p], v = a.t[(p + 1) % n]; tau[u][v] += 1 / a.L; tau[v][u] += 1 / a.L; }
      });
      it++;
      return { it: it, iterBest: ants[0].L, bestLen: bestLen };
    }
    return { iterate: iterate, tau: tau, best: function () { return best; }, nnLen: nnLen };
  }

  /* ======================================= Local search with operator selection */
  function localSearch(I, cfg, r) {
    // operators propose a random move; it is accepted only if it improves the tour
    var n = I.n, D = I.D, t = shuffle(Array.from({ length: n }, function (_, i) { return i; }), r), L = tourLen(I, t);
    var OPSN = ["2-opt", "swap", "relocate"];
    var q = [1, 1, 1], p = [1 / 3, 1 / 3, 1 / 3], use = [0, 0, 0], gain = [0, 0, 0], psum = [0, 0, 0];   // psum: running sum of P, for block averages
    function at(i) { return t[(i + n) % n]; }
    function tryOp(o) {
      var a = ri(n, r), b = ri(n, r); if (a === b) return 0;
      if (a > b) { var s = a; a = b; b = s; }
      var delta;
      if (o === 0) {                                  // 2-opt: reverse t[a+1..b]
        if (b - a < 2 || (a === 0 && b === n - 1)) return 0;
        delta = D[at(a)][at(b)] + D[at(a + 1)][at(b + 1)] - D[at(a)][at(a + 1)] - D[at(b)][at(b + 1)];
        if (delta < -1e-12) { for (var x = a + 1, y = b; x < y; x++, y--) { var tmp = t[x]; t[x] = t[y]; t[y] = tmp; } return -delta; }
        return 0;
      }
      if (o === 1) {                                  // swap two cities
        var nt = t.slice(), tmp2 = nt[a]; nt[a] = nt[b]; nt[b] = tmp2;
        var L2 = tourLen(I, nt); delta = L2 - L;
        if (delta < -1e-12) { t = nt; return -delta; }
        return 0;
      }
      var nt2 = t.slice(), city = nt2.splice(a, 1)[0]; nt2.splice(b, 0, city);   // relocate a city
      var L3 = tourLen(I, nt2); delta = L3 - L;
      if (delta < -1e-12) { t = nt2; return -delta; }
      return 0;
    }
    var evals = 0;
    function choose() {
      if (cfg.mode === "uniform") return ri(3, r);
      var x = r(), s = 0;
      for (var o = 0; o < 3; o++) { s += p[o]; if (x <= s) return o; }
      return 2;
    }
    function step(k) {
      for (var i = 0; i < k; i++) {
        psum[0] += p[0]; psum[1] += p[1]; psum[2] += p[2];
        var o = choose(), g = tryOp(o); L -= g; evals++; use[o]++; gain[o] += g;
        if (cfg.mode !== "uniform") {
          // adaptive pursuit: reward = improvement; move probabilities towards the best operator
          // credit: success (1 if the move improved the tour) or relative improvement
          var reward = cfg.credit === "success" ? (g > 0 ? 1 : 0) : (g > 0 ? g / L * 100 : 0);
          q[o] = q[o] + cfg.lr * (reward - q[o]);
          var qmax = Math.max.apply(null, q), ties = [0, 1, 2].filter(function (u) { return q[u] === qmax; });
          var bestO = ties.length > 1 ? ties[ri(ties.length, r)] : ties[0], pmin = cfg.pmin === undefined ? 0.1 : cfg.pmin, pmax = 1 - 2 * pmin;   // K = 3 operators
          for (var u = 0; u < 3; u++) p[u] = p[u] + cfg.beta * ((u === bestO ? pmax : pmin) - p[u]);
        }
      }
      return { L: L, evals: evals, p: p.slice(), psum: psum.slice(), use: use.slice() };
    }
    return { step: step, tour: function () { return t; }, ops: OPSN };
  }

  /* ===================== A heatmap trained by reinforcement learning (DeepACO-style) */
  // Three symmetric features per edge (i, j): log of its length relative to the two cities'
  // nearest-neighbour distances, and 1 / rank for the closer and the farther of the two
  // neighbour ranks (rank of j among i's neighbours, and of i among j's).
  var HM_NF = 3, HM_NAMES = ["log relative length", "1 / smaller rank", "1 / larger rank"];
  function hmFeatures(I) {
    var n = I.n, D = I.D, rank = [], nn1 = new Float64Array(n), F = new Float64Array(n * n * HM_NF);
    for (var i = 0; i < n; i++) {
      var ord = Array.from({ length: n }, function (_, j) { return j; }).filter(function (j) { return j !== i; }).sort(function (a, b) { return D[i][a] - D[i][b]; });
      var rk = new Int32Array(n); ord.forEach(function (j, k) { rk[j] = k + 1; }); rank.push(rk); nn1[i] = D[i][ord[0]];
    }
    for (i = 0; i < n; i++) for (var j = 0; j < n; j++) if (i !== j) {
      var a = rank[i][j], b = rank[j][i], o = (i * n + j) * HM_NF;
      F[o] = Math.log(D[i][j] / ((nn1[i] + nn1[j]) / 2)); F[o + 1] = 1 / Math.min(a, b); F[o + 2] = 1 / Math.max(a, b);
    }
    return F;
  }
  // heatmap logits z_ij = w . x_ij; the heatmap itself is exp(z_ij)
  function hmLogits(I, F, w) {
    var n = I.n, Z = [];
    for (var i = 0; i < n; i++) {
      var row = new Float64Array(n);
      for (var j = 0; j < n; j++) if (i !== j) { var o = (i * n + j) * HM_NF, z = 0; for (var d = 0; d < HM_NF; d++) z += w[d] * F[o + d]; row[j] = z; }
      Z.push(row);
    }
    return Z;
  }
  // One ant builds a tour from the heatmap alone (next city with probability proportional to exp(z)).
  // With g, it also adds the gradient of log P(tour) with respect to w.
  function hmSample(I, Z, r, F, g) {
    var n = I.n, seen = new Uint8Array(n), p = new Float64Array(n), s0 = ri(n, r), t = [s0]; seen[s0] = 1;
    for (var k = 1; k < n; k++) {
      var c = t[t.length - 1], mx = -Infinity, s = 0, q;
      for (q = 0; q < n; q++) if (!seen[q] && Z[c][q] > mx) mx = Z[c][q];
      for (q = 0; q < n; q++) { p[q] = seen[q] ? 0 : Math.exp(Z[c][q] - mx); s += p[q]; }
      var x = r() * s, nx = -1;
      for (q = 0; q < n; q++) { if (seen[q]) continue; x -= p[q]; if (x <= 0) { nx = q; break; } }
      if (nx < 0) for (q = n - 1; q >= 0; q--) if (!seen[q]) { nx = q; break; }
      if (g) for (var d = 0; d < HM_NF; d++) {
        var e = 0; for (q = 0; q < n; q++) if (!seen[q]) e += p[q] / s * F[(c * n + q) * HM_NF + d];
        g[d] += F[(c * n + nx) * HM_NF + d] - e;
      }
      t.push(nx); seen[nx] = 1;
    }
    return t;
  }
  // REINFORCE: each epoch, every training instance gets a batch of ants; tours shorter than the
  // batch average push w towards the choices they made, longer ones push it away.
  function hmTrainer(insts, cfg, r) {
    var w = new Float64Array(HM_NF), Fs = insts.map(hmFeatures), nnL = insts.map(function (I) { return tourLen(I, nearestNeighbour(I, 0)); }), ep = 0;
    function epoch() {
      var G = new Float64Array(HM_NF), ratio = 0;
      insts.forEach(function (I, k) {
        var Z = hmLogits(I, Fs[k], w), batch = [];
        for (var a = 0; a < cfg.ants; a++) { var g = new Float64Array(HM_NF), t = hmSample(I, Z, r, Fs[k], g); batch.push({ L: tourLen(I, t), g: g }); }
        var m = mean(batch.map(function (b) { return b.L; }));
        ratio += m / nnL[k];
        batch.forEach(function (b) { var adv = (m - b.L) / m; for (var d = 0; d < HM_NF; d++) G[d] += adv * b.g[d]; });
      });
      for (var d = 0; d < HM_NF; d++) w[d] += cfg.lr * G[d] / (insts.length * cfg.ants);
      ep++;
      return { epoch: ep, ratio: ratio / insts.length, w: Array.from(w) };
    }
    return { epoch: epoch, w: function () { return Array.from(w); } };
  }
  // Heuristic information for ACO: "none" (all 1), "classic" (1/d, raised to beta by ACO) or the learned heatmap
  function hmEta(I, kind, w) {
    var n = I.n, E = [], Z = kind === "learned" ? hmLogits(I, hmFeatures(I), w) : null;
    for (var i = 0; i < n; i++) {
      var row = new Float64Array(n), mx = -Infinity, j;
      if (Z) for (j = 0; j < n; j++) if (j !== i && Z[i][j] > mx) mx = Z[i][j];
      for (j = 0; j < n; j++) row[j] = i === j ? 0 : kind === "none" ? 1 : kind === "classic" ? 1 / I.D[i][j] : Math.exp(Z[i][j] - mx);   // shifting a row does not change the ants' choices
      E.push(row);
    }
    return E;
  }
  // heatmap for display: the probability that an ant at either end takes the edge (the larger of the two),
  // from the heatmap alone. w: learned weights; or a number beta for the classic (1/d)^beta, i.e. z = -beta log d
  function hmDisplay(I, w) {
    var n = I.n, Z = typeof w === "number" ? I.D.map(function (row, i) { return Array.from(row, function (d, j) { return i === j ? 0 : -w * Math.log(d); }); }) : hmLogits(I, hmFeatures(I), w), P = [], i, j;
    for (i = 0; i < n; i++) {
      var row = new Float64Array(n), m = -Infinity, s = 0;
      for (j = 0; j < n; j++) if (j !== i && Z[i][j] > m) m = Z[i][j];
      for (j = 0; j < n; j++) if (j !== i) { row[j] = Math.exp(Z[i][j] - m); s += row[j]; }
      for (j = 0; j < n; j++) row[j] /= s;
      P.push(row);
    }
    var edges = [];
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) edges.push([i, j, Math.min(1, Math.max(P[i][j], P[j][i]) / 0.35), "eml-edge-h"]);   // the larger of the two directions; probability 0.35 or more = darkest
    return edges.sort(function (a, b) { return a[2] - b[2]; });
  }

  var CORE = { mulberry32: mulberry32, instance: instance, tourLen: tourLen, nearestNeighbour: nearestNeighbour, twoOpt: twoOpt, heldKarp: heldKarp,
    construct: construct, ratioOn: ratioOn, GP: GP, compile: compile, str: str, size: size, F: F, T: T, FKEYS: FKEYS, ACO: ACO, localSearch: localSearch,
    hmFeatures: hmFeatures, hmLogits: hmLogits, hmSample: hmSample, hmTrainer: hmTrainer, hmEta: hmEta, hmDisplay: hmDisplay, mean: mean, factorialCount: factorialCount, LLMEvo: LLMEvo, simulatedLLM: simulatedLLM, llmCompile: llmCompile, gpData: gpData, gls: gls, glsRatio: glsRatio, glsData: glsData, GLS_CLASSIC: GLS_CLASSIC, GLS_KEYS: GLS_KEYS };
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
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function bindRange(root, name, cb) {
    var input = $(root, '[data-range="' + name + '"]'), out = $(root, '[data-out="' + name + '"]');
    function update() { if (out) out.textContent = input.value; if (cb) cb(+input.value); }
    input.addEventListener("input", update); update();
    return function () { return +input.value; };
  }
  function drawTree(svg, tree) {
    // tidy layout: leaves spaced evenly left to right, each parent centred over its children
    clear(svg);
    var leafX = 0, laid = [];
    (function place(n, d) {
      if (n.k) { place(n.k[0], d + 1); place(n.k[1], d + 1); n._x = (n.k[0]._x + n.k[1]._x) / 2; }
      else n._x = leafX++;
      n._d = d; laid.push(n);
    })(tree, 0);
    var sx = 44, sy = 52, r = 16, w = Math.max(1, leafX) * sx + 8, h = (depth(tree) + 1) * sy;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    // scale the tree to fit its fixed-size box, so the layout does not jump between generations
    var box = svg.parentNode, bw = (box && box.clientWidth) || 600, bh = (box && box.clientHeight) || 320, sc = Math.min(1.3, bw / w, bh / h);
    svg.style.maxWidth = "none"; svg.style.width = Math.floor(w * sc) + "px"; svg.style.height = Math.floor(h * sc) + "px";
    function X(n) { return 4 + n._x * sx + sx / 2; }
    function Y(n) { return r + 6 + n._d * sy; }
    laid.forEach(function (n) { if (n.k) n.k.forEach(function (c) { svg.appendChild(svgEl("line", { x1: X(n), y1: Y(n), x2: X(c), y2: Y(c), "class": "gpt-edge" })); }); });
    laid.forEach(function (n) {
      var g = svgEl("g", { "class": "gpt-node gpt-node--" + (n.k ? "fn" : "term") }), lab = n.k ? OPS[n.op].s : n.v !== undefined ? n.v : fmt(n.c, 3);
      g.appendChild(svgEl("circle", { cx: X(n), cy: Y(n), r: r }));
      g.appendChild(svgEl("text", { x: X(n), y: Y(n) + 4.5, "text-anchor": "middle", "class": lab.length > 2 ? "is-long" : "" }, lab));
      svg.appendChild(g);
    });
  }
  function lineChart(svg, series, o) {
    clear(svg);
    var W = o.W || 520, H = o.H || 230, L = 52, R = 10, Tp = 10, B = 32, LG = o.legend ? 18 : 0;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var xs = [], ys = [];
    series.forEach(function (s) { s.pts.forEach(function (p) { if (isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } }); });
    if (!xs.length) { xs = [0, 1]; ys = [0, 1]; }
    var xmin = o.xmin !== undefined ? o.xmin : Math.min.apply(null, xs), xmax = o.xmax !== undefined ? o.xmax : Math.max.apply(null, xs);
    var ymin = o.ymin !== undefined ? o.ymin : Math.min.apply(null, ys), ymax = o.ymax !== undefined ? o.ymax : Math.max.apply(null, ys);
    if (o.ymin === undefined || o.ymax === undefined) { var pad = (ymax - ymin) * 0.08 || 0.5; if (o.ymin === undefined) ymin -= pad; if (o.ymax === undefined) ymax += pad; }
    if (xmax - xmin < 1e-9) xmax += 1;
    function X(v) { return L + (v - xmin) / (xmax - xmin) * (W - L - R); }
    function Y(v) { v = Math.max(ymin, Math.min(ymax, v)); return Tp + LG + (1 - (v - ymin) / (ymax - ymin)) * (H - Tp - LG - B); }
    for (var i = 0; i <= 4; i++) {
      var gv = ymin + (ymax - ymin) * i / 4, gy = Y(gv);
      svg.appendChild(svgEl("line", { x1: L, x2: W - R, y1: gy, y2: gy, "class": "gpt-grid" }));
      svg.appendChild(svgEl("text", { x: L - 5, y: gy + 4, "text-anchor": "end", "class": "gpt-axis" }, fmt(gv, o.yd === undefined ? 2 : o.yd)));
    }
    if (!o.noX) [xmin, (xmin + xmax) / 2, xmax].forEach(function (v) { svg.appendChild(svgEl("text", { x: X(v), y: H - B + 15, "text-anchor": "middle", "class": "gpt-axis" }, o.xfmt ? o.xfmt(v) : String(Math.round(v)))); });
    if (o.xlabel) svg.appendChild(svgEl("text", { x: (L + W - R) / 2, y: H - 3, "text-anchor": "middle", "class": "gpt-axis" }, o.xlabel));
    series.forEach(function (s) {
      if (s.kind === "dots") s.pts.forEach(function (p) { svg.appendChild(svgEl("circle", { cx: X(p[0]), cy: Y(p[1]), r: s.r || 3, "class": s.cls })); });
      else {
        var d = s.pts.filter(function (p) { return isFinite(p[1]); }).map(function (p, i) { return (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); }).join("");
        if (d) svg.appendChild(svgEl("path", { d: d, "class": s.cls }));
      }
    });
    if (o.legend) legend(svg, o.legend, W - R, Tp + 3);
    return { X: X, Y: Y };
  }
  // A legend drawn inside a figure: items [{cls, label}] (a line sample) or {ring: true, label}, right-aligned at x.
  function legend(svg, items, xRight, yTop) {
    var cw = 5.9, widths = items.map(function (it) { return 24 + it.label.length * cw; }), total = widths.reduce(function (a, b) { return a + b; }, 0) + 10 * (items.length - 1);
    var x = xRight - total - 8, y = yTop + 8, g = svgEl("g", { "class": "eml-legend" });
    g.appendChild(svgEl("rect", { x: x - 6, y: yTop - 2, width: total + 12, height: 20, rx: 4, "class": "eml-legend-bg" }));
    items.forEach(function (it, i) {
      if (it.ring) g.appendChild(svgEl("circle", { cx: x + 9, cy: y, r: 5, "class": "eml-city is-current" }));
      else g.appendChild(svgEl("path", { d: "M" + x + "," + y + "h18", "class": it.cls, "stroke-width": it.w || 2.2 }));
      g.appendChild(svgEl("text", { x: x + 23, y: y + 4, "class": "eml-legend-text" }, it.label));
      x += widths[i] + 10;
    });
    svg.appendChild(g);
  }
  // Maps with a legend get an extra band at the bottom of the same figure.
  function mapLegend(svg, items) {
    svg.setAttribute("viewBox", "0 0 324 346");
    legend(svg, items, 318, 326);
  }
  // A placeholder that keeps a figure's size before its content exists.
  function placeholder(svg, w, h, text) {
    clear(svg); svg.setAttribute("viewBox", "0 0 " + w + " " + h); svg.style.width = svg.style.height = svg.style.maxWidth = "";
    svg.appendChild(svgEl("rect", { x: 1, y: 1, width: w - 2, height: h - 2, rx: 8, "class": "eml-ph" }));
    svg.appendChild(svgEl("text", { x: w / 2, y: h / 2 + 4, "text-anchor": "middle", "class": "eml-ph-text" }, text));
  }
  function bars(svg, items, o) {
    clear(svg);
    var W = 520, rowH = 22, L = o && o.L || 110, H = items.length * rowH + 8;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var vmax = (o && o.max) || Math.max.apply(null, items.map(function (i) { return i.value; })) || 1;
    items.forEach(function (it, i) {
      var y = 4 + i * rowH, w = it.value / vmax * (W - L - 60);
      svg.appendChild(svgEl("text", { x: L - 8, y: y + 14, "text-anchor": "end", "class": "eml-blab" }, it.label));
      svg.appendChild(svgEl("rect", { x: L, y: y + 3, width: Math.max(w, 1), height: rowH - 8, rx: 3, "class": "eml-bar" + (it.cls ? " " + it.cls : "") }));
      svg.appendChild(svgEl("text", { x: L + w + 6, y: y + 14, "class": "eml-bval" }, it.text !== undefined ? it.text : fmt(it.value, 0)));
    });
  }
  // Draw an instance: cities, an optional tour, optional weighted edges (heatmap / pheromone).
  function drawMap(svg, I, o) {
    clear(svg); o = o || {};
    var S = 300, P = 12;
    svg.setAttribute("viewBox", "0 0 " + (S + 2 * P) + " " + (S + 2 * P));
    function X(p) { return P + p[0] * S; } function Y(p) { return P + (1 - p[1]) * S; }
    svg.appendChild(svgEl("rect", { x: 1, y: 1, width: S + 2 * P - 2, height: S + 2 * P - 2, rx: 8, "class": "eml-map-bg" }));
    if (o.edges) o.edges.forEach(function (e) {
      svg.appendChild(svgEl("line", { x1: X(I.pts[e[0]]), y1: Y(I.pts[e[0]]), x2: X(I.pts[e[1]]), y2: Y(I.pts[e[1]]), "class": e[3] || "eml-edge-w", "stroke-opacity": Math.max(0.04, Math.min(1, e[2])), "stroke-width": 0.6 + 3.4 * Math.min(1, e[2]) }));
    });
    if (o.tour && o.tour.length > 1) {
      var d = o.tour.map(function (c, i) { return (i ? "L" : "M") + X(I.pts[c]).toFixed(1) + "," + Y(I.pts[c]).toFixed(1); }).join("") + (o.open ? "" : "Z");
      svg.appendChild(svgEl("path", { d: d, "class": o.tourCls || "eml-tour" }));
    }
    if (o.tour2 && o.tour2.length > 1) {
      var d2 = o.tour2.map(function (c, i) { return (i ? "L" : "M") + X(I.pts[c]).toFixed(1) + "," + Y(I.pts[c]).toFixed(1); }).join("") + "Z";
      svg.appendChild(svgEl("path", { d: d2, "class": "eml-tour eml-tour--opt" }));
    }
    I.pts.forEach(function (p, i) {
      var c = svgEl("circle", { cx: X(p), cy: Y(p), r: o.big ? 8 : 4, "class": "eml-city" + (i === 0 && o.markStart ? " is-start" : "") + (o.visited && o.visited[i] ? " is-visited" : "") });
      if (o.onClick) { c.style.cursor = "pointer"; c.addEventListener("click", function () { o.onClick(i); }); }
      svg.appendChild(c);
      if (o.labels) svg.appendChild(svgEl("text", { x: X(p), y: Y(p) + 3.5, "text-anchor": "middle", "class": "eml-city-lab" }, String(i)));
    });
  }

  /* =================================================== Demo 1: TSP playground */
  function demoTSP(root) {
    var I, seed = 13, user, res = {};
    var getN = bindRange(root, "n", function () { if (I) reset(); });
    function reset(newSeed) {
      if (newSeed) seed++;
      I = instance(getN(), seed); user = [0]; res = {};
      $(root, "[data-count]").innerHTML = "With <b>" + I.n + "</b> cities there are <b>" + factorialCount(I.n).toLocaleString() + "</b> different tours. With 20 cities: about 6 × 10<sup>16</sup>; with 50: about 3 × 10<sup>62</sup>.";
      draw();
    }
    function draw(extra) {
      var visited = {}; user.forEach(function (c) { visited[c] = 1; });
      drawMap($(root, "[data-map]"), I, { big: true, labels: true, markStart: true, visited: visited, tour: extra || user, open: !extra && user.length < I.n, tourCls: extra ? "eml-tour" : "eml-tour eml-tour--user", onClick: extra ? null : click });
      var opt = res.opt;
      var rows = [["Your tour", res.user], ["Nearest neighbour (constructive heuristic)", res.nn], ["Nearest neighbour + 2-opt (local search)", res.two], ["Optimal (exact dynamic programming)", opt]];
      $(root, "[data-table]").innerHTML = '<table class="eml-table"><thead><tr><th>Method</th><th>Length</th><th>Gap to optimal</th></tr></thead><tbody>' + rows.map(function (r) {
        return "<tr><td>" + r[0] + "</td><td>" + (r[1] ? fmt(r[1], 3) : "–") + "</td><td>" + (r[1] && opt ? fmt(100 * (r[1] / opt - 1), 1) + "%" : "–") + "</td></tr>";
      }).join("") + "</tbody></table>";
    }
    function click(i) {
      if (user.indexOf(i) >= 0) return;
      user.push(i);
      if (user.length === I.n) { res.user = tourLen(I, user); res.opt = res.opt || heldKarp(I).len; $(root, "[data-msg]").innerHTML = "Tour complete. Compare it with the methods below."; }
      draw();
    }
    $(root, "[data-act=nn]").addEventListener("click", function () { var t = nearestNeighbour(I, 0); res.nn = tourLen(I, t); res.opt = res.opt || heldKarp(I).len; draw(t); $(root, "[data-msg]").innerHTML = "<b>Nearest neighbour</b> always moves to the closest unvisited city: fast and simple, but it often has to make long jumps at the end."; });
    $(root, "[data-act=two]").addEventListener("click", function () { var r2 = twoOpt(I, nearestNeighbour(I, 0)); res.two = tourLen(I, r2.tour); res.nn = res.nn || tourLen(I, nearestNeighbour(I, 0)); res.opt = res.opt || heldKarp(I).len; draw(r2.tour); $(root, "[data-msg]").innerHTML = "<b>2-opt</b> repeatedly removes two edges and reconnects the tour the other way whenever that is shorter (" + r2.moves + " improving moves here), until no such move remains: a <b>local optimum</b>."; });
    $(root, "[data-act=opt]").addEventListener("click", function () { var h = heldKarp(I); res.opt = h.len; draw(h.tour); $(root, "[data-msg]").innerHTML = "The <b>optimal</b> tour, by exact dynamic programming (Held–Karp). Its cost grows like n² × 2ⁿ, so it is only practical for small instances."; });
    $(root, "[data-act=mine]").addEventListener("click", function () { user = [0]; delete res.user; draw(); $(root, "[data-msg]").innerHTML = "Click the cities in order, starting from city 0 (highlighted)."; });
    $(root, "[data-act=new]").addEventListener("click", function () { reset(true); $(root, "[data-msg]").innerHTML = "New instance. Click the cities in order, starting from city 0."; });

    reset();
  }

  /* ============================================ Demo 2: ant colony optimisation */
  function demoACO(root) {
    var getA = bindRange(root, "alpha"), getB = bindRange(root, "beta"), getRho = bindRange(root, "rho");
    var I = instance(30, 41), aco = null, hist = [], timer = null, seed = 1;
    function draw() {
      var n = I.n, edges = [], mx = 0, i, j;
      if (aco) { for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (aco.tau[i][j] > mx) mx = aco.tau[i][j];
        for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) { var v = aco.tau[i][j] / mx; if (v > 0.08) edges.push([i, j, v, "eml-edge-p"]); } }
      drawMap($(root, "[data-map]"), I, { edges: edges, tour: aco && aco.best() });
      mapLegend($(root, "[data-map]"), [{ cls: "eml-edge-p", label: "pheromone", w: 3 }, { cls: "eml-tour", label: "best tour so far" }]);
      var nn = tourLen(I, nearestNeighbour(I, 0));
      lineChart($(root, "[data-plot]"), [
        { pts: [[0, nn], [Math.max(1, hist.length), nn]], cls: "gpt-line eml-ref" },
        { pts: hist.map(function (h) { return [h.it, h.iterBest]; }), cls: "gpt-line eml-l2" },
        { pts: hist.map(function (h) { return [h.it, h.bestLen]; }), cls: "gpt-line" }
      ], { xmin: 0, xmax: 100, xlabel: "iteration", H: 290, legend: [{ cls: "gpt-line", label: "best so far" }, { cls: "gpt-line eml-l2", label: "best of the iteration" }, { cls: "gpt-line eml-ref", label: "nearest neighbour" }] });
      var last = hist[hist.length - 1];
      $(root, "[data-status]").innerHTML = last ? "Iteration <b>" + last.it + "</b> · best tour <b>" + fmt(last.bestLen, 3) + "</b> (nearest neighbour: " + fmt(nn, 3) + ", " + fmt(100 * (1 - last.bestLen / nn), 1) + "% shorter)" : "Press <b>Run</b>.";
    }
    function stop() { if (timer) clearTimeout(timer); timer = null; $(root, "[data-act=run]").textContent = "Run 100 iterations"; }
    function run() {
      if (timer) { stop(); return; }
      aco = ACO(I, { alpha: getA(), beta: getB(), rho: getRho(), ants: 20 }, mulberry32(seed++)); hist = [];
      $(root, "[data-act=run]").textContent = "Stop";
      (function loop() { hist.push(aco.iterate()); draw(); if (hist.length < 100) timer = setTimeout(loop, 30); else stop(); })();
    }
    $(root, "[data-act=run]").addEventListener("click", run);
    $(root, "[data-act=new]").addEventListener("click", function () { stop(); I = instance(30, 41 + seed * 7); aco = null; hist = []; draw(); });
    draw();
  }

  /* Step-by-step construction on one instance: nearest neighbour vs an evolved heuristic.
     Works for any priority function of the FEATURES (smallest priority wins). */
  function stepper(root) {
    var I = null, rule = null, runs = null, k = 0, play = null, optLen = 0, cfg = {};
    var FT = ["D", "DS", "NN", "AVG"];
    function el(sel) { return $(root, sel); }
    function sg(v, d) { return fmt(v, d).replace(/^-/, "−"); }
    function stopPlay() { if (play) clearInterval(play); play = null; el("[data-act=splay]").textContent = "▶ Play"; }
    function enable(on) { $$(root, ".eml-step [data-act]").forEach(function (b) { b.disabled = !on; }); }
    function clearPanel(msg) {
      stopPlay(); rule = null; enable(false);
      ["nn", "ev"].forEach(function (key) { placeholder(el("[data-smap=" + key + "]"), 324, 346, "Waiting for an evolved heuristic"); el("[data-slen=" + key + "]").textContent = "–"; });
      el("[data-sstep]").textContent = ""; el("[data-stable]").innerHTML = ""; el("[data-sformula]").textContent = "the evolved heuristic";
      el("[data-stcap]").textContent = "Candidates of the evolved heuristic at the current city, with their features and scores.";
      el("[data-smsg]").innerHTML = msg;
    }
    function setRule(f, label) { rule = f; el("[data-sformula]").textContent = label; enable(true); build(); }
    function setInstance(inst) { I = inst; if (rule) build(); }
    function build() {
      stopPlay();
      runs = { nn: construct(I, function (e) { return e.D; }, true), ev: construct(I, rule, true) };
      runs.nn.len = tourLen(I, runs.nn.tour); runs.ev.len = tourLen(I, runs.ev.tour);
      var n = I.n, firstDiff = 0; while (firstDiff < n && runs.nn.tour[firstDiff] === runs.ev.tour[firstDiff]) firstDiff++;
      runs.firstDiff = firstDiff;
      k = 0; draw();
    }
    function partLen(t, m) { var s = 0; for (var i = 0; i < Math.min(m, I.n - 1); i++) s += I.D[t[i]][t[i + 1]]; if (m >= I.n) s += I.D[t[I.n - 1]][t[0]]; return s; }
    function overlay(svg, a, b, cls) {
      var P = 12, S = 300, pa = I.pts[a], pb = I.pts[b];
      svg.insertBefore(svgEl("line", { x1: P + pa[0] * S, y1: P + (1 - pa[1]) * S, x2: P + pb[0] * S, y2: P + (1 - pb[1]) * S, "class": cls }), svg.querySelector("circle.eml-city"));
    }
    function scored(st) {
      return st.cands.map(function (c) { var v = rule(c.f); return { j: c.j, f: c.f, s: v === v ? v : Infinity }; }).sort(function (a, b) { return a.s - b.s; });
    }
    function draw() {
      var n = I.n;
      ["nn", "ev"].forEach(function (key) {
        var run = runs[key], t = run.tour, part = t.slice(0, Math.min(k, n - 1) + 1), visited = {}, svg = el("[data-smap=" + key + "]");
        part.forEach(function (c) { visited[c] = 1; });
        drawMap(svg, I, { big: true, labels: true, markStart: true, visited: visited, tour: part, open: k < n, tourCls: key === "nn" ? "eml-tour eml-tour--nn" : "eml-tour" });
        var cur = part[part.length - 1];
        if (k < n - 1) {
          if (key === "ev") { var near = run.states[k].cands.reduce(function (a, c) { return c.f.D < a.f.D ? c : a; }); if (near.j !== t[k + 1]) overlay(svg, cur, near.j, "eml-skip"); }
          overlay(svg, cur, t[k + 1], "eml-next");
        } else if (k === n - 1) overlay(svg, cur, t[0], "eml-next");
        if (k < n) svg.querySelectorAll("circle.eml-city")[cur].classList.add("is-current");
        mapLegend(svg, [{ ring: true, label: "current" }, { cls: "eml-next", label: "next move", w: 2 }].concat(key === "ev" ? [{ cls: "eml-skip", label: "skipped closest", w: 1.6 }] : []));
        el("[data-slen=" + key + "]").textContent = (k >= n ? "tour length " : "length so far ") + fmt(partLen(t, k), 3);
      });
      el("[data-sstep]").textContent = k >= n ? "Done" : "Step " + (k + 1) + " of " + n;
      el("[data-act=sback]").disabled = k === 0;
      el("[data-act=snext]").disabled = k >= n;
      var msg, tbl = "";
      if (k < n - 1) {
        var nnS = runs.nn.states[k], st = runs.ev.states[k], cur = st.cur, cands = scored(st), pick = cands[0];
        var near = cands.reduce(function (a, c) { return c.f.D < a.f.D ? c : a; });
        msg = "<b>Nearest neighbour</b> is at city " + nnS.cur + " and moves to the closest unvisited city, <b>" + runs.nn.tour[k + 1] + "</b>.<br><b>Evolved heuristic</b> is at city " + cur + " and moves to city <b>" + pick.j + "</b>, ";
        if (pick.j === near.j) msg += "which is also the closest city: here both rules agree.";
        else {
          // which features tip the balance? Give the closest city the picked city's value of one feature at a time.
          var why = [];
          FT.forEach(function (key) {
            if (key === "D") return;
            var e = {}; for (var q in near.f) e[q] = near.f[q]; e[key] = pick.f[key];
            var v = rule(e), gain = near.s - v;
            if (v === v && gain > 1e-6 && Math.abs(pick.f[key] - near.f[key]) > 0.005) why.push({ k: key, g: gain });
          });
          why.sort(function (a, b) { return b.g - a.g; });
          msg += "<b>not</b> the closest city " + near.j + " (D " + fmt(pick.f.D, 2) + " vs " + fmt(near.f.D, 2) + "). Its score " + sg(pick.s, 3) + " beats " + sg(near.s, 3) + " (dotted line). " +
            (why.length ? "What tips the balance: " + why.map(function (w) { return "<b>" + w.k + "</b> (" + fmt(pick.f[w.k], 2) + " vs " + fmt(near.f[w.k], 2) + ")"; }).join(", ") + ". Giving city " + near.j + " city " + pick.j + "'s value of " + (why.length > 1 ? "any of these features" : "this feature") + " would lower its score." :
             "No single feature explains it: the features act together.");
        }
        var shown = cands.slice(0, 6); if (shown.indexOf(near) < 0) shown.push(near);
        el("[data-stcap]").innerHTML = "Candidates of the evolved heuristic at city " + cur + ": the " + (shown.length < cands.length ? "best-scored of " + cands.length + " unvisited cities" : "unvisited cities") + ", best score first (smallest score wins; R = " + fmt(st.cands[0].f.R, 2) + " for every city at this step).";
        tbl = '<table class="eml-table eml-table--step"><thead><tr><th>City</th>' + FT.map(function (f) { return "<th>" + f + "</th>"; }).join("") + "<th>Score</th><th></th></tr></thead><tbody>" +
          shown.map(function (c) {
            var note = [c === pick ? "chosen" : "", c === near ? "closest" : ""].filter(Boolean).join(" · ");
            return '<tr class="' + (c === pick ? "is-chosen" : "") + '"><td>' + c.j + "</td>" + FT.map(function (f) { return "<td>" + fmt(c.f[f], 3) + "</td>"; }).join("") + "<td>" + sg(c.s, 3) + "</td><td>" + note + "</td></tr>";
          }).join("") + "</tbody></table>";
      } else if (k === n - 1) {
        var a = runs.nn.tour[n - 1], b = runs.ev.tour[n - 1];
        msg = "Every city is visited. The last step returns to city 0: nearest neighbour from city " + a + " (an edge of length <b>" + fmt(I.D[a][0], 3) + "</b>), the evolved heuristic from city " + b + " (<b>" + fmt(I.D[b][0], 3) + "</b>).";
      } else {
        var dv = 100 * (1 - runs.ev.len / runs.nn.len);
        msg = "Final tours: nearest neighbour <b>" + fmt(runs.nn.len, 3) + "</b>, evolved heuristic <b>" + fmt(runs.ev.len, 3) + "</b>. " +
          (dv > 0.05 ? "The evolved heuristic is <b>" + fmt(dv, 1) + "% shorter</b>: choices that looked worse locally saved long jumps later." :
           dv < -0.05 ? "Here the evolved heuristic is <b>" + fmt(-dv, 1) + "% longer</b>. Press <b>Next instance</b> to try another one: a heuristic is judged by its average over many instances." :
           "Both rules build tours of the same length on this instance.");
      }
      el("[data-smsg]").innerHTML = msg;
      if (!tbl) el("[data-stcap]").textContent = "Candidates of the evolved heuristic at the current city: none left at this step.";
      el("[data-stable]").innerHTML = tbl;
    }
    function go(d) { if (!rule) return; k = Math.max(0, Math.min(I.n, k + d)); draw(); if (k >= I.n) stopPlay(); }
    el("[data-act=snext]").addEventListener("click", function () { stopPlay(); go(1); });
    el("[data-act=sback]").addEventListener("click", function () { stopPlay(); go(-1); });
    el("[data-act=sdiff]").addEventListener("click", function () { stopPlay(); k = Math.min(runs.firstDiff - 1, I.n); if (k < 0) k = 0; draw(); });
    el("[data-act=sreset]").addEventListener("click", function () { stopPlay(); k = 0; draw(); });
    el("[data-act=splay]").addEventListener("click", function () {
      if (play) { stopPlay(); return; }
      if (k >= I.n) { k = 0; draw(); }
      el("[data-act=splay]").textContent = "❚❚ Pause";
      play = setInterval(function () { go(1); }, 900);
    });
    el("[data-act=sinst]").addEventListener("click", function () { if (cfg.next) cfg.next(); });
    return { clear: clearPanel, setRule: setRule, setInstance: setInstance, cfg: cfg, firstDiff: function () { return runs ? runs.firstDiff : 0; } };
  }

  /* ======================= Demo 3: GP learns a construction heuristic for the TSP */
  var GPDATA = null;
  function gpData() {
    if (GPDATA) return GPDATA;
    var tr = [], te = [], tb = [], i;
    for (i = 0; i < 20; i++) tr.push(instance(30, 100 + i));
    for (i = 0; i < 20; i++) te.push(instance(30, 500 + i));
    for (i = 0; i < 10; i++) tb.push(instance(100, 700 + i));
    function nn(L) { return L.map(function (I) { return tourLen(I, nearestNeighbour(I, 0)); }); }
    var trAll = tr, trAllNN = nn(tr); tr = trAll.slice(0, 10);
    GPDATA = { trainAll: trAll, trainAllNN: trAllNN, train: tr, trNN: trAllNN.slice(0, 10), test: te, teNN: nn(te), big: tb, bigNN: nn(tb) };
    return GPDATA;
  }
  function demoGP(root) {
    $(root, "[data-funcs]").innerHTML = OPKEYS.map(function (k) { return '<label class="eml-term"><input type="checkbox" data-fn="' + esc(k) + '" checked> ' + esc(OPS[k].s) + "</label>"; }).join("");
    $(root, "[data-terms]").innerHTML = FEATURES.map(function (f) { return '<label class="eml-term" title="' + esc(f.d) + '"><input type="checkbox" data-term="' + f.k + '" checked> ' + f.k + "</label>"; }).join("");
    var timer = null, hist = [], G = 20, sp = stepper(root), instIdx = 0;
    function showInst() { sp.setInstance(gpData().test[instIdx]); $(root, "[data-sinstlab]").textContent = "Unseen 30-city instance " + (instIdx + 1) + " of 20"; }
    sp.cfg.next = function () { instIdx = (instIdx + 1) % 20; showInst(); };
    function useBest(rec) { showInst(); sp.setRule(compile(rec.tree), "priority = " + str(rec.tree)); }
    sp.clear("Press <b>Evolve</b> above. When evolution ends, its best heuristic appears here and you can watch it build a tour.");
    lineChart($(root, "[data-plot]"), [], { xmin: 0, xmax: 20, ymin: 0.82, ymax: 1.12, xlabel: "generation", H: 200, legend: [{ cls: "gpt-line", label: "best heuristic" }, { cls: "gpt-line eml-ref", label: "nearest neighbour (= 1)" }] });
    placeholder($(root, "[data-tree]"), 400, 300, "The best heuristic's tree appears here");
    placeholder($(root, "[data-map=gp]"), 324, 324, "Press Evolve");
    placeholder($(root, "[data-map=nn]"), 324, 324, "Press Evolve");
    var get = {}; ["pop", "gens", "tour", "pc", "pm", "depth", "elite", "ntrain"].forEach(function (k) { get[k] = bindRange(root, k); });
    function terms() { return $$(root, "[data-term]").filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute("data-term"); }); }
    function funcs() { return $$(root, "[data-fn]").filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute("data-fn"); }); }
    function stop() { if (timer) clearTimeout(timer); timer = null; $(root, "[data-act=run]").textContent = "Evolve"; }
    function start() {
      var ts = terms(), fs = funcs();
      if (!ts.length || !fs.length) { $(root, "[data-status]").textContent = "Choose at least one terminal and one function."; return; }
      var d = gpData(); hist = []; G = get.gens();
      var pc = get.pc(), pm = Math.min(get.pm(), 1 - pc), nt = get.ntrain();
      var tr = d.trainAll.slice(0, nt), trNN = d.trainAllNN.slice(0, nt);
      var gp = GP({ pop: get.pop(), gens: G, tour: get.tour(), pc: pc, pm: pm, maxDepth: get.depth(), elite: get.elite(), seed: (Math.random() * 1e9) | 0, terms: ts, ops: fs,
        fitness: function (f) { return ratioOn(f, tr, trNN); },
        onGen: function (rec, pop) { hist.push(rec); drawProgress(rec); } });
      $(root, "[data-act=run]").textContent = "Stop";
      sp.clear("Evolving… the best heuristic will appear here when evolution ends (or when you press <b>Stop</b>).");
      (function loop() { if (gp.step()) timer = setTimeout(loop, 10); else { stop(); finish(hist[hist.length - 1]); } })();
    }
    function drawProgress(rec) {
      lineChart($(root, "[data-plot]"), [
        { pts: [[0, 1], [G, 1]], cls: "gpt-line eml-ref" },
        { pts: hist.map(function (h) { return [h.gen, h.best]; }), cls: "gpt-line" }
      ], { xmin: 0, xmax: G, ymin: 0.82, ymax: 1.12, xlabel: "generation", H: 200, legend: [{ cls: "gpt-line", label: "best heuristic" }, { cls: "gpt-line eml-ref", label: "nearest neighbour (= 1)" }] });
      $(root, "[data-status]").innerHTML = "Generation <b>" + rec.gen + "</b>/" + G + " · best training ratio <b>" + fmt(rec.best, 3) + "</b> (1 = nearest neighbour; lower is better)";
      $(root, "[data-formula]").innerHTML = "Best heuristic: <code>priority = " + esc(str(rec.tree)) + "</code>";
      drawTree($(root, "[data-tree]"), rec.tree);
      $(root, "[data-treecap]").textContent = "The best heuristic as a GP tree (" + size(rec.tree) + " nodes, depth " + depth(rec.tree) + ").";
    }
    function finish(rec) {
      useBest(rec);
      var d = gpData(), f = compile(rec.tree);
      var r30 = ratioOn(f, d.test, d.teNN), r100 = ratioOn(f, d.big, d.bigNN);
      $(root, "[data-test]").innerHTML = "On <b>20 unseen 30-city</b> instances: ratio <b>" + fmt(r30, 3) + "</b> (" + fmt(100 * (1 - r30), 1) + "% shorter than nearest neighbour). On <b>10 unseen 100-city</b> instances: ratio <b>" + fmt(r100, 3) + "</b>" + (r100 < 1 ? "." : ": it does <i>not</i> generalise to larger instances.");
      var I = d.big[0];
      drawMap($(root, "[data-map=gp]"), I, { tour: construct(I, f) });
      drawMap($(root, "[data-map=nn]"), I, { tour: nearestNeighbour(I, 0) });
      $(root, "[data-len=gp]").textContent = fmt(tourLen(I, construct(I, f)), 3);
      $(root, "[data-len=nn]").textContent = fmt(tourLen(I, nearestNeighbour(I, 0)), 3);
    }
    $(root, "[data-act=run]").addEventListener("click", function () { if (timer) { stop(); if (hist.length) useBest(hist[hist.length - 1]); } else start(); });
    $(root, "[data-act=reset]").addEventListener("click", function () {
      $$(root, "[data-range]").forEach(function (inp) { inp.value = inp.defaultValue; inp.dispatchEvent(new Event("input")); });
      $$(root, "[data-term], [data-fn]").forEach(function (c) { c.checked = true; });
    });
  }

  /* ============================== Demo 4: an LLM as the variation operator (simulated) */
  function demoLLM(root) {
    var E = null, timer = null, d = null, lastBest = null, ready = false;
    var getPop = bindRange(root, "pop", function () { if (ready) reset(); }), getBug = bindRange(root, "bug", function () { if (ready) reset(); });
    function ideaShort(h) {
      var ks = LLM_KEYS.filter(function (k) { return h[k]; });
      return ks.length ? ks.map(function (k) { return LLM_IDEAS[k].note + " <span class=\"eml-w\">×" + h[k] + "</span>"; }).join(" + ") : "nearest neighbour (<code>score = dist</code>)";
    }
    function drawPop(newest) {
      var pop = E.pop();
      $(root, "[data-pop]").innerHTML = "<thead><tr><th>Rank</th><th>Ideas in the code (weight)</th><th>Score</th></tr></thead><tbody>" +
        pop.map(function (p, i) { return '<tr class="' + (p === newest ? "is-new" : "") + '" title="' + esc(p.code) + '"><td>' + (i + 1) + "</td><td>" + ideaShort(p.h) + "</td><td>" + fmt(p.fit, 3) + "</td></tr>"; }).join("") +
        Array.apply(null, Array(Math.max(0, getPop() - pop.length))).map(function (_, i) { return '<tr class="is-empty"><td>' + (pop.length + i + 1) + "</td><td>(empty slot)</td><td>–</td></tr>"; }).join("") + "</tbody>";
      var h = E.hist, st = E.stats();
      lineChart($(root, "[data-plot]"), [
        { pts: [[0, 1], [Math.max(20, st.calls), 1]], cls: "gpt-line eml-ref" },
        { pts: h.map(function (x) { return [x.calls, x.best]; }), cls: "gpt-line" }
      ], { xmin: 0, xmax: Math.max(20, st.calls), ymin: 0.85, ymax: 1.05, xlabel: "LLM calls", H: 200, yd: 2, legend: [{ cls: "gpt-line", label: "best in the population" }, { cls: "gpt-line eml-ref", label: "nearest neighbour (= 1)" }] });
      $(root, "[data-status]").innerHTML = "LLM calls <b>" + st.calls + "</b> · code that crashed <b>" + st.failed + "</b> · accepted into the population <b>" + st.accepted + "</b>";
      if (pop[0] !== lastBest) {
        lastBest = pop[0];
        if (!lastBest.h || !Object.keys(lastBest.h).length) $(root, "[data-test]").innerHTML = "The best heuristic is still nearest neighbour.";
        else {
          var r30 = ratioOn(llmCompile(lastBest.h), d.test, d.teNN);
          $(root, "[data-test]").innerHTML = "Best heuristic so far scores <b>" + fmt(lastBest.fit, 3) + "</b> on the training instances and <b>" + fmt(r30, 3) + "</b> on <b>20 unseen</b> 30-city instances (" + fmt(100 * (1 - r30), 1) + "% shorter tours than nearest neighbour).";
        }
      }
    }
    function show(res) {
      var op = LLM_OPS[res.op];
      $(root, "[data-s1]").innerHTML = "Operator <b>" + res.op + " · " + op.name + "</b>" +
        (res.parents.length ? ", with " + res.parents.length + " parent" + (res.parents.length > 1 ? "s" : "") + " chosen by rank (better heuristics are more likely): " +
          res.parents.map(function (p) { return "score " + fmt(p.fit, 3); }).join(" and ") + "." : ": no parents; the LLM writes an initial heuristic from the task description alone.");
      $(root, "[data-prompt]").textContent = res.prompt;
      $(root, "[data-resp]").textContent = (res.resp.change ? "Change: " + res.resp.change + ".\n" : "") + "Idea: " + res.resp.idea + "\n\n" + res.resp.code;
      var msg;
      if (res.outcome === "error") msg = "The code <b>crashed</b> (<code>" + esc(res.error) + "</code>), so it gets no score and is discarded. The LLM call was wasted.";
      else if (res.outcome === "duplicate") msg = "The code is the same as a heuristic already in the population (score " + fmt(res.fit, 3) + "), so it is discarded.";
      else if (res.outcome === "accepted") msg = "Score <b>" + fmt(res.fit, 3) + "</b> on the 10 training instances" + (res.fit < 1 ? " (" + fmt(100 * (1 - res.fit), 1) + "% shorter tours than nearest neighbour)" : " (no better than nearest neighbour)") + ". It enters the population at <b>rank " + res.rank + "</b>" + (res.removed ? "; the worst heuristic (score " + fmt(res.removed.fit, 3) + ") is removed." : ".");
      else msg = "Score <b>" + fmt(res.fit, 3) + "</b>: worse than every heuristic in the full population, so it is not kept.";
      $(root, "[data-s4]").innerHTML = msg;
      var newest = res.outcome === "accepted" ? E.pop()[res.rank - 1] : null;
      drawPop(newest);
    }
    function stopRun() { if (timer) clearTimeout(timer); timer = null; $(root, "[data-act=run]").textContent = "Run 20 calls"; }
    function reset() {
      stopRun(); d = gpData(); lastBest = null;
      E = LLMEvo({ seed: (Math.random() * 1e9) | 0, pop: getPop(), bugRate: getBug(), fitness: function (f) { return ratioOn(f, d.train, d.trNN); } });
      $(root, "[data-s1]").innerHTML = "Press <b>Next LLM call</b>. The first calls ask the LLM for initial heuristics; nearest neighbour (<code>score = dist</code>) is already in the population.";
      $(root, "[data-prompt]").textContent = "…"; $(root, "[data-resp]").textContent = "…"; $(root, "[data-s4]").textContent = "…";
      drawPop(null);
    }
    $(root, "[data-act=step]").addEventListener("click", function () { stopRun(); show(E.step()); });
    $(root, "[data-act=reset]").addEventListener("click", reset);
    $(root, "[data-act=run]").addEventListener("click", function () {
      if (timer) { stopRun(); return; }
      var left = 20; $(root, "[data-act=run]").textContent = "Stop";
      (function loop() { show(E.step()); if (--left > 0) timer = setTimeout(loop, 250); else stopRun(); })();
    });
    setTimeout(function () { reset(); ready = true; }, 60);
  }

  /* ============== Demo 5: GP evolves the utility function of guided local search */
  function demoGLS(root) {
    $(root, "[data-funcs]").innerHTML = OPKEYS.map(function (k) { return '<label class="eml-term"><input type="checkbox" data-fn="' + esc(k) + '" checked> ' + esc(OPS[k].s) + "</label>"; }).join("");
    $(root, "[data-terms]").innerHTML = GLS_FEATURES.map(function (f) { return '<label class="eml-term" title="' + esc(f.d) + '"><input type="checkbox" data-term="' + esc(f.k) + '" checked> ' + esc(f.k) + "</label>"; }).join("");
    var timer = null, hist = [], G = 15, classicTrain = 1, kind = "clustered";
    // Tall enough to match the two maps beside it (maps 324×346 in columns 1fr 1fr 1.3fr).
    var GLS_CONV_H = 427;
    var CONVLEG = [{ cls: "gpt-line", label: "evolved utility" }, { cls: "gpt-line eml-l2", label: "classic utility" }];
    function skeleton() {
      $(root, "[data-table]").innerHTML = '<table class="eml-table"><thead><tr><th>Unseen instances</th><th>Classic utility</th><th>Evolved utility</th></tr></thead><tbody><tr><td>30 × 40 cities (training size)</td><td>–</td><td>–</td></tr><tr><td>10 × 80 cities (larger)</td><td>–</td><td>–</td></tr></tbody></table>';
      lineChart($(root, "[data-plot]"), [], { xmin: 0, xmax: get.gens ? get.gens() : 15, ymin: 0.96, ymax: 1, xlabel: "generation", H: 200, yd: 3, legend: [{ cls: "gpt-line", label: "best evolved utility" }, { cls: "gpt-line eml-ref", label: "classic utility" }] });
      placeholder($(root, "[data-tree]"), 400, 300, "The best utility's tree appears here");
      placeholder($(root, "[data-map=c]"), 324, 346, "Appears when evolution ends");
      placeholder($(root, "[data-map=e]"), 324, 346, "Appears when evolution ends");
      lineChart($(root, "[data-plot=conv]"), [], { xmin: 0, xmax: GLS_K, ymin: 0, ymax: 1, xlabel: "penalties applied (GLS iterations)", H: GLS_CONV_H, yd: 2, legend: CONVLEG });
      ["m40", "m80"].forEach(function (k) { lineChart($(root, "[data-plot=" + k + "]"), [], { xmin: 0, xmax: GLS_K, ymin: 0.95, ymax: 1, xlabel: "penalties applied (GLS iterations)", H: 200, yd: 3, legend: CONVLEG }); });
      ["e", "c", "l0", "pc", "pe", "m40e", "m40c", "m80e", "m80c"].forEach(function (k) { $(root, "[data-v=" + k + "]").textContent = "–"; });
    }
    var get = {}; ["pop", "gens", "ntrain"].forEach(function (k) { get[k] = bindRange(root, k); });
    skeleton();
    function checked(sel, attr) { return $$(root, sel).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute(attr); }); }
    function stop() { if (timer) clearTimeout(timer); timer = null; $(root, "[data-act=run]").textContent = "Evolve"; }
    function start() {
      var ts = checked("[data-term]", "data-term"), fs = checked("[data-fn]", "data-fn");
      if (!ts.length || !fs.length) { $(root, "[data-status]").textContent = "Choose at least one terminal and one function."; return; }
      kind = $(root, "[data-kind]").value;
      var d = glsData(kind), nt = get.ntrain(), tr = d.train.slice(0, nt);
      classicTrain = glsRatio(GLS_CLASSIC, tr); hist = []; G = get.gens();
      $(root, "[data-test]").innerHTML = "When evolution finishes, the best utility function is tested on unseen instances.";
      skeleton();
      var gp = GP({ pop: get.pop(), gens: G, tour: 5, pc: 0.8, pm: 0.15, maxDepth: 5, elite: 1, seed: (Math.random() * 1e9) | 0, terms: ts, ops: fs,
        fitness: function (f) { return glsRatio(f, tr); },
        onGen: function (rec) { hist.push(rec); progress(rec); } });
      $(root, "[data-act=run]").textContent = "Stop";
      $(root, "[data-status]").innerHTML = "Evaluating the initial population…";
      timer = setTimeout(function loop() { if (gp.step()) timer = setTimeout(loop, 10); else { stop(); finish(hist[hist.length - 1]); } }, 20);
    }
    function progress(rec) {
      var ys = hist.map(function (h) { return h.best; }).concat([classicTrain]);
      lineChart($(root, "[data-plot]"), [
        { pts: [[0, classicTrain], [G, classicTrain]], cls: "gpt-line eml-ref" },
        { pts: hist.map(function (h) { return [h.gen, h.best]; }), cls: "gpt-line" }
      ], { xmin: 0, xmax: G, ymin: Math.min.apply(null, ys) - 0.006, ymax: Math.max.apply(null, ys) + 0.006, xlabel: "generation", H: 200, yd: 3, legend: [{ cls: "gpt-line", label: "best evolved utility" }, { cls: "gpt-line eml-ref", label: "classic utility" }] });
      $(root, "[data-status]").innerHTML = "Generation <b>" + rec.gen + "</b>/" + G + " · best training ratio <b>" + fmt(rec.best, 4) + "</b> · classic utility <b>" + fmt(classicTrain, 4) + "</b> (lower is better)";
      $(root, "[data-formula]").innerHTML = "Best utility: <code>utility = " + esc(str(rec.tree)) + "</code>";
      drawTree($(root, "[data-tree]"), rec.tree);
      $(root, "[data-treecap]").textContent = "The best utility function as a GP tree (" + size(rec.tree) + " nodes, depth " + depth(rec.tree) + ").";
    }
    function finish(rec) {
      var d = glsData(kind), f = compile(rec.tree);
      if (d.classic.testCurve === undefined) { d.classic.testCurve = glsCurve(GLS_CLASSIC, d.test); d.classic.bigCurve = glsCurve(GLS_CLASSIC, d.big); d.classic.test = d.classic.testCurve[GLS_K][1]; d.classic.big = d.classic.bigCurve[GLS_K][1]; }
      var c40 = glsCurve(f, d.test), c80 = glsCurve(f, d.big), e40 = c40[GLS_K][1], e80 = c80[GLS_K][1];
      [["m40", c40, d.classic.testCurve], ["m80", c80, d.classic.bigCurve]].forEach(function (m) {
        var ys = m[1].concat(m[2]).map(function (q) { return q[1]; });
        lineChart($(root, "[data-plot=" + m[0] + "]"), [{ pts: m[2], cls: "gpt-line eml-l2" }, { pts: m[1], cls: "gpt-line" }],
          { xmin: 0, xmax: GLS_K, ymin: Math.min.apply(null, ys) - 0.003, ymax: 1.002, xlabel: "penalties applied (GLS iterations)", H: 200, yd: 3, legend: CONVLEG });
      });
      $(root, "[data-v=m40e]").textContent = fmt(e40, 4); $(root, "[data-v=m40c]").textContent = fmt(d.classic.test, 4);
      $(root, "[data-v=m80e]").textContent = fmt(e80, 4); $(root, "[data-v=m80c]").textContent = fmt(d.classic.big, 4);
      function cell(v, other) { return "<td>" + (v <= other ? "<b>" + fmt(v, 4) + "</b>" : fmt(v, 4)) + "</td>"; }
      $(root, "[data-table]").innerHTML = '<table class="eml-table"><thead><tr><th>Unseen ' + kind + ' instances</th><th>Classic utility</th><th>Evolved utility</th></tr></thead><tbody>' +
        "<tr><td>30 × 40 cities (training size)</td>" + cell(d.classic.test, e40) + cell(e40, d.classic.test) + "</tr>" +
        "<tr><td>10 × 80 cities (larger)</td>" + cell(d.classic.big, e80) + cell(e80, d.classic.big) + "</tr></tbody></table>";
      $(root, "[data-test]").innerHTML = "Ratio = best GLS tour ÷ the 2-opt local optimum it started from, after " + GLS_K + " penalties. The evolved utility is " +
        (e40 < d.classic.test ? "<b>better</b>" : "<b>not better</b>") + " than the classic one on unseen 40-city instances, and " + (e80 < d.classic.big ? "<b>better</b>" : "<b>not better</b>") + " on the larger 80-city ones.";
      var I = d.big[0], rc = gls(I, GLS_CLASSIC, GLS_K, true), re = gls(I, f, GLS_K, true), mx = 0, n = I.n, i, j;
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) mx = Math.max(mx, re.P[i][j], rc.P[i][j]);
      function drawPen(sel, r, tourCls) {
        var edges = [], cnt = 0;
        for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (r.P[i][j] > 0) { cnt++; edges.push([i, j, 0.35 + 0.65 * r.P[i][j] / mx, "eml-edge-pen"]); }
        drawMap($(root, sel), I, { edges: edges, tour: r.best, tourCls: tourCls });
        mapLegend($(root, sel), [{ cls: tourCls, label: "best tour" }, { cls: "eml-edge-pen", label: "penalised edge", w: 3 }]);
        return cnt;
      }
      $(root, "[data-v=pc]").textContent = drawPen("[data-map=c]", rc, "eml-tour eml-tour--classic");
      $(root, "[data-v=pe]").textContent = drawPen("[data-map=e]", re, "eml-tour");
      lineChart($(root, "[data-plot=conv]"), [
        { pts: rc.hist, cls: "gpt-line eml-l2" },
        { pts: re.hist, cls: "gpt-line" }
      ], { xmin: 0, xmax: GLS_K, xlabel: "penalties applied (GLS iterations)", H: GLS_CONV_H, yd: 2, legend: CONVLEG });
      $(root, "[data-v=e]").textContent = fmt(re.bestL, 3); $(root, "[data-v=c]").textContent = fmt(rc.bestL, 3); $(root, "[data-v=l0]").textContent = fmt(re.L0, 3);
    }
    $(root, "[data-act=run]").addEventListener("click", function () { if (timer) stop(); else start(); });
    $(root, "[data-act=reset]").addEventListener("click", function () {
      $$(root, "[data-range]").forEach(function (inp) { inp.value = inp.defaultValue; inp.dispatchEvent(new Event("input")); });
      $$(root, "[data-term], [data-fn]").forEach(function (c) { c.checked = true; });
      $(root, "[data-kind]").value = "clustered";
    });
  }

  /* ============================================ Demo 6: adaptive operator selection */
  function demoAOS(root) {
    var timer = null, seed = 1, last = null, AOS_W = 400, AOS_H = 324;   // charts as tall as the 324 x 324 map
    var get = {}; ["alpha", "beta", "pmin"].forEach(function (k) { get[k] = bindRange(root, k); });
    function kfmt(v) { return Math.round(v / 1000) + "k"; }
    function charts(hu, ha, hp, total, pmin) {
      lineChart($(root, "[data-plot=len]"), [{ pts: hu, cls: "gpt-line eml-l2" }, { pts: ha, cls: "gpt-line" }], { xmin: 0, xmax: total, xlabel: "moves tried", W: AOS_W, H: AOS_H, xfmt: kfmt, ymin: hu.length ? undefined : 0, ymax: hu.length ? undefined : 1, legend: [{ cls: "gpt-line", label: "adaptive selection" }, { cls: "gpt-line eml-l2", label: "uniform random selection" }] });
      var refs = pmin === undefined ? [] : [{ pts: [[0, 1 - 2 * pmin], [total, 1 - 2 * pmin]], cls: "gpt-line eml-ref" }, { pts: [[0, pmin], [total, pmin]], cls: "gpt-line eml-ref" }];
      lineChart($(root, "[data-plot=prob]"), refs.concat([{ pts: hp[0], cls: "gpt-line" }, { pts: hp[1], cls: "gpt-line eml-l2" }, { pts: hp[2], cls: "gpt-line eml-l3" }]), { xmin: 0, xmax: total, ymin: 0, ymax: 1, xlabel: "moves tried", W: AOS_W, H: AOS_H, xfmt: kfmt, legend: [{ cls: "gpt-line", label: "2-opt" }, { cls: "gpt-line eml-l2", label: "swap" }, { cls: "gpt-line eml-l3", label: "relocate" }, { cls: "gpt-line eml-ref", label: "Pmax, Pmin" }] });
    }
    charts([], [], [[], [], []], 20000);
    placeholder($(root, "[data-map]"), 324, 324, "Press Run");
    function stop(label) { if (timer) clearTimeout(timer); timer = null; $(root, "[data-act=run]").textContent = label || "Run on a new instance"; }
    function run(same) {
      if (timer) { stop(); return; }
      if (!same || !last) { var kind = $(root, "[data-kind]").value; last = { I: instance(50, 900 + seed, kind), rs: seed++, kind: kind }; }
      var I = last.I, rs = last.rs, cfg = { mode: "adaptive", lr: get.alpha(), beta: get.beta(), pmin: get.pmin(), credit: $(root, "[data-reward]").value === "success" ? "success" : "improve" };
      var U = localSearch(I, { mode: "uniform" }, mulberry32(rs)), A = localSearch(I, cfg, mulberry32(rs));
      var hu = [], ha = [], hp = [[], [], []], ev = 0, total = 20000, chunk = 400, prevSum = [0, 0, 0];
      $(root, "[data-act=run]").textContent = "Stop"; $(root, "[data-act=rerun]").disabled = false;
      var setting = "α = " + fmt(cfg.lr, 2) + ", β = " + fmt(cfg.beta, 3) + ", <i>P</i><sub>min</sub> = " + fmt(cfg.pmin, 2) + ", " + (cfg.credit === "success" ? "success" : "improvement") + " reward";
      (function loop() {
        var su = U.step(chunk), sa = A.step(chunk); ev += chunk;
        hu.push([ev, su.L]); ha.push([ev, sa.L]);
        // average probability of each operator over this block of 400 moves (P itself flickers from move to move)
        sa.psum.forEach(function (v, o) { hp[o].push([ev - chunk / 2, (v - prevSum[o]) / chunk]); }); prevSum = sa.psum.slice();
        charts(hu, ha, hp, total, cfg.pmin);
        drawMap($(root, "[data-map]"), I, { tour: A.tour() });
        $(root, "[data-status]").innerHTML = "After <b>" + ev.toLocaleString() + "</b> moves (" + setting + "): uniform random selection <b>" + fmt(su.L, 3) + "</b> · adaptive selection <b>" + fmt(sa.L, 3) + "</b>. Adaptive operator use so far: 2-opt " + sa.use[0] + ", swap " + sa.use[1] + ", relocate " + sa.use[2] + ".";
        if (ev < total) timer = setTimeout(loop, 15); else stop();
      })();
    }
    $(root, "[data-act=run]").addEventListener("click", function () { run(false); });
    $(root, "[data-act=rerun]").addEventListener("click", function () { if (timer) stop(); run(true); });
    $(root, "[data-act=reset]").addEventListener("click", function () {
      $$(root, "[data-range]").forEach(function (inp) { inp.value = inp.defaultValue; inp.dispatchEvent(new Event("input")); });
      $(root, "[data-reward]").value = "improve";
    });
  }

  /* ============ Demo 7: train a heatmap by RL (DeepACO-style), then let it guide ACO */
  function demoHeatmap(root) {
    var CH_W = 400, CH_H = 324, TRAIN_N = 30, TEST_N = 50, N_TRAIN = 20, ITERS = 100;
    var getEp = bindRange(root, "epochs"), getBeta = bindRange(root, "beta");
    var trainer = null, w = null, hist = [], trainI = [], timer = null, kind = "uniform", next = 0, cur = null;
    var VERS = [{ key: "learned", label: "learned heatmap", cls: "gpt-line" }, { key: "classic", label: "classic 1/dᵝ", cls: "gpt-line eml-l2" }];
    function wfmt(v) { return (v < 0 ? "− " : "+ ") + fmt(Math.abs(v), 2); }
    function setV(k, text) { $$(root, '[data-v="' + k + '"]').forEach(function (e) { e.textContent = text; }); }
    function formula() {
      if (!w) { $(root, "[data-formula]").innerHTML = "Heatmap: <i>appears during training</i>"; return; }
      $(root, "[data-formula]").innerHTML = "heatmap(<i>i</i>, <i>j</i>) = exp( " + (w[0] < 0 ? "−" : "") + fmt(Math.abs(w[0]), 2) + " × log(<i>d<sub>ij</sub></i> / <i>d</i><sub>nn</sub>) " + wfmt(w[1]) + " × 1/(smaller rank) " + wfmt(w[2]) + " × 1/(larger rank) )";
    }
    function trainChart() {
      lineChart($(root, "[data-plot=train]"), [{ pts: hist, cls: "gpt-line" }], { xmin: 0, xmax: getEp(), ymin: hist.length ? undefined : 0, ymax: hist.length ? undefined : 3, xlabel: "training epoch", W: CH_W, H: CH_H, legend: [{ cls: "gpt-line", label: "mean tour ÷ nearest-neighbour tour" }] });
    }
    function shading(I, ww) { return hmDisplay(I, ww).filter(function (e) { return e[2] > 0.02; }); }
    function convChart(h, ymax) {
      lineChart($(root, "[data-plot=conv]"), h ? [{ pts: h.classic, cls: VERS[1].cls }, { pts: h.learned, cls: VERS[0].cls }] : [],
        { xmin: 0, xmax: ITERS, ymin: 0.75, ymax: ymax || 1.3, xlabel: "ACO iteration", W: CH_W, H: CH_H, legend: VERS.map(function (v) { return { cls: v.cls, label: v.label }; }) });
    }
    function testSkeleton(msg) {
      convChart(null);
      placeholder($(root, "[data-map=learned]"), 324, 324, msg);
      placeholder($(root, "[data-map=classic]"), 324, 324, msg);
      ["lc", "ll", "it", "inst"].forEach(function (k) { setV(k, "–"); });
      setV("beta", fmt(getBeta(), 1));
    }
    function setButtons(running) {
      $(root, "[data-act=run]").textContent = running ? "Stop" : "Run on a new instance";
      $(root, "[data-act=run]").disabled = !w;
      $(root, "[data-act=rerun]").disabled = !w || !cur || running;
    }
    function stop() { if (timer) clearTimeout(timer); timer = null; }
    function train() {
      stop(); kind = $(root, "[data-kind]").value; trainI = []; cur = null; next = 0;
      for (var i = 0; i < N_TRAIN; i++) trainI.push(instance(TRAIN_N, (kind === "uniform" ? 3000 : 3500) + i, kind));
      trainer = hmTrainer(trainI, { ants: 20, lr: 1 }, mulberry32(7)); w = null; hist = [];
      var total = getEp(), btn = $(root, "[data-act=train]"); btn.disabled = true; btn.textContent = "Training…";
      setButtons(false); testSkeleton("Train first");
      $(root, "[data-status=test]").innerHTML = "Waiting for training to finish.";
      (function loop() {
        var e;
        for (var k = 0; k < 2 && hist.length < total; k++) { e = trainer.epoch(); hist.push([e.epoch, e.ratio]); }
        var ww = trainer.w(); trainChart();
        w = ww; formula(); w = hist.length < total ? null : ww;   // Stage 2 stays locked until training ends
        drawMap($(root, "[data-map=train]"), trainI[0], { edges: shading(trainI[0], ww) });
        $(root, "[data-status=train]").innerHTML = "Epoch <b>" + hist.length + "</b> of " + total + ": the ants' tours, sampled from the heatmap alone, average <b>" + fmt(hist[hist.length - 1][1], 2) + "×</b> the nearest-neighbour tour on the " + N_TRAIN + " training instances.";
        if (hist.length < total) { timer = setTimeout(loop, 20); return; }
        timer = null; btn.disabled = false; btn.textContent = "Retrain"; setButtons(false);
        testSkeleton("Press Run on a new instance");
        $(root, "[data-status=test]").innerHTML = "The heatmap is trained. Press <b>Run on a new instance</b>.";
      })();
    }
    // one unseen instance: both ACO versions run side by side, iteration by iteration, with the same random numbers
    function run(same) {
      if (timer) { stop(); setButtons(false); return; }
      if (!w) return;
      if (!same || !cur) { cur = { idx: next++ }; cur.I = instance(TEST_N, (kind === "uniform" ? 4000 : 4500) + cur.idx, kind); }
      var I = cur.I, beta = getBeta(), A = {}, h = { learned: [], classic: [] }, last = {}, it = 0, ymax = null;
      var sh = { learned: shading(I, w), classic: shading(I, beta) };
      A.learned = ACO(I, { alpha: 1, rho: 0.1, ants: 20, beta: 1, eta: hmEta(I, "learned", w) }, mulberry32(cur.idx + 1));
      A.classic = ACO(I, { alpha: 1, rho: 0.1, ants: 20, beta: beta }, mulberry32(cur.idx + 1));
      setV("beta", fmt(beta, 1)); setV("inst", "#" + (cur.idx + 1));
      setButtons(true);
      (function loop() {
        var changed = {};
        for (var k = 0; k < 2 && it < ITERS; k++) {
          it++;
          VERS.forEach(function (v) {
            var st = A[v.key].iterate();
            h[v.key].push([it, st.bestLen / A[v.key].nnLen]);
            if (st.bestLen !== last[v.key]) { last[v.key] = st.bestLen; changed[v.key] = true; }
          });
        }
        if (ymax === null) ymax = Math.ceil(Math.max(h.learned[0][1], h.classic[0][1]) * 20 + 0.5) / 20;   // fixed for the run, so the axes do not jump
        if (changed.learned) drawMap($(root, "[data-map=learned]"), I, { edges: sh.learned, tour: A.learned.best() });
        if (changed.classic) drawMap($(root, "[data-map=classic]"), I, { edges: sh.classic, tour: A.classic.best(), tourCls: "eml-tour eml-tour--classic" });
        setV("ll", fmt(last.learned, 2)); setV("lc", fmt(last.classic, 2)); setV("it", String(it));
        convChart(h, ymax);
        var rl = h.learned[it - 1][1], rc = h.classic[it - 1][1];
        $(root, "[data-status=test]").innerHTML = "Unseen instance <b>#" + (cur.idx + 1) + "</b> (" + TEST_N + " cities, " + kind + "), iteration <b>" + it + "</b> of " + ITERS + ". Best tour so far ÷ nearest-neighbour tour: learned heatmap <b>" + rl.toFixed(3) + "</b> · classic 1/<i>d</i><sup>β</sup> (β = " + fmt(beta, 1) + ") <b>" + rc.toFixed(3) + "</b>." +
          (it === ITERS ? (rl < rc ? " The learned heatmap found the shorter tour." : rl > rc ? " The classic heuristic found the shorter tour." : " Both found tours of the same length.") : "");
        if (it < ITERS) timer = setTimeout(loop, 30); else { timer = null; setButtons(false); }
      })();
    }
    trainChart(); formula(); testSkeleton("Train first"); setButtons(false);
    placeholder($(root, "[data-map=train]"), 324, 324, "Press Train the heatmap");
    $(root, "[data-act=train]").addEventListener("click", train);
    $(root, "[data-act=run]").addEventListener("click", function () { run(false); });
    $(root, "[data-act=rerun]").addEventListener("click", function () { run(true); });
    $(root, "[data-kind]").addEventListener("change", function () { if (w) $(root, "[data-status=train]").innerHTML = "Instance type changed: press <b>Retrain</b> to train on the new type."; });
  }

  /* =================================================================== boot */
  function boot() {
    var map = { tsp: demoTSP, aco: demoACO, gp: demoGP, gls: demoGLS, aos: demoAOS, heatmap: demoHeatmap, llm: demoLLM };
    document.querySelectorAll("[data-demo]").forEach(function (e) {
      var f = map[e.getAttribute("data-demo")];
      if (f) { try { f(e); } catch (err) { console.error("EMLCO tutorial demo failed:", err); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
