/* Interactive demos for the job shop scheduling tutorial (/tutorials/jss-tutorial/).
   Plain JavaScript, no dependencies. Each demo looks for its root element and
   does nothing if that element is missing. Quizzes and the Python code panels
   come from tutorial-common.js. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ utils */
  function $(root, sel) { return root.querySelector(sel); }
  function svgEl(tag, attrs, text) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function fmt(v, d) {
    if (!isFinite(v)) return "∞";
    var s = (+v).toFixed(d === undefined ? 1 : d);
    return s.indexOf(".") >= 0 ? s.replace(/\.?0+$/, "") : s;
  }
  function bindRange(root, name, cb) {
    var input = $(root, '[data-range="' + name + '"]');
    var out = $(root, '[data-out="' + name + '"]');
    function update() { if (out) out.textContent = input.value; if (cb) cb(+input.value); }
    input.addEventListener("input", update);
    update();
    return { get: function () { return +input.value; }, set: function (v) { input.value = v; update(); } };
  }
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }

  var COLORS = ["#11685f", "#d9822b", "#4f5bd5", "#c0392b", "#7b4fa0", "#2e8b57", "#b5651d", "#1f7fa6", "#a83279", "#6b8e23"];
  function jobColor(j) { return COLORS[j % COLORS.length]; }
  function J(j) { return "J" + (j + 1); }
  function M(m) { return "M" + (m + 1); }
  // each machine also has a symbol, so machines are easy to tell apart from jobs (colours)
  // machines are told apart by their FILL PATTERN (jobs by colour):
  // M1 solid, M2 diagonal stripes, M3 dots, M4 horizontal stripes, M5 crosshatch
  function swatch(m) { return '<span class="jss-sw jss-pat-' + m + '" aria-hidden="true"></span>'; }
  function MS(m) { return '<span class="jss-mach">' + swatch(m) + M(m) + "</span>"; }
  var PAT_ID = 0;
  // SVG versions of the same patterns: white marks drawn over the job colour
  function addPatterns(svg) {
    var uid = "jsp" + (++PAT_ID), defs = svgEl("defs", {}), W = { fill: "#fff", "fill-opacity": 0.55 };
    function ext(a) { for (var k in W) a[k] = W[k]; return a; }
    function pat(i, size, rot, shapes) {
      var p = svgEl("pattern", { id: uid + "-" + i, width: size, height: size, patternUnits: "userSpaceOnUse" });
      if (rot) p.setAttribute("patternTransform", "rotate(" + rot + ")");
      shapes.forEach(function (sh) { p.appendChild(svgEl(sh[0], ext(sh[1]))); });
      defs.appendChild(p);
    }
    pat(1, 8, 45, [["rect", { x: 0, y: 0, width: 3, height: 8 }]]);
    pat(2, 7, 0, [["circle", { cx: 3.5, cy: 3.5, r: 1.8 }]]);
    pat(3, 7, 0, [["rect", { x: 0, y: 0, width: 7, height: 2.6 }]]);
    pat(4, 8, 45, [["rect", { x: 0, y: 0, width: 2.6, height: 8 }], ["rect", { x: 0, y: 0, width: 8, height: 2.6 }]]);
    svg.appendChild(defs);
    return function (m) { return m > 0 ? "url(#" + uid + "-" + m + ")" : null; };
  }

  /* seeded random numbers (mulberry32), so every rule can see the same jobs */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randInt(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }

  /* ------------------------------------------------------------ the data */
  // Each job is a route of [machine, processing time] pairs (machines 0-based).
  var SMALL = {
    routes: [[[0, 3], [1, 2], [2, 2]], [[0, 2], [2, 1], [1, 4]], [[1, 4], [2, 3], [0, 1]]],
    due: [12, 7, 9], machines: 3
  };
  // 4 jobs x 3 machines; each job visits every machine once in its own order.
  var RULES_INST = {
    routes: [[[2, 3], [1, 2], [0, 2]], [[2, 6], [0, 4], [1, 3]], [[0, 2], [2, 4], [1, 1]], [[1, 5], [2, 4], [0, 5]]],
    due: [11, 20, 9, 21], machines: 3
  };

  /* ------------------------------------------------- dispatching rules */
  // priority(c): smaller is better. c = {qt, pt, due, wkr, winq}
  var RULES = {
    "FIFO":    { f: function (c) { return c.qt; }, show: function (c) { return "joined queue at " + fmt(c.qt); } },
    "SPT":     { f: function (c) { return c.pt; }, show: function (c) { return "PT = " + c.pt; } },
    "LPT":     { f: function (c) { return -c.pt; }, show: function (c) { return "−PT = " + (-c.pt); } },
    "EDD":     { f: function (c) { return c.due; }, show: function (c) { return "due = " + fmt(c.due); } },
    "MWKR":    { f: function (c) { return -c.wkr; }, show: function (c) { return "−work left = " + (-c.wkr); } },
    "PT+WINQ": { f: function (c) { return c.pt + c.winq; }, show: function (c) { return c.pt + " + " + c.winq + " = " + (c.pt + c.winq); } }
  };
  var RULE_NAMES = Object.keys(RULES);

  /* --------------------------------------------------------- instances */
  // Each job is a row; each operation is a block whose length is proportional
  // to its processing time. Colour = job, symbol = machine.
  var ARROW_REM = 0.9;   // width of the arrow between two operations
  // one operation block; its width is proportional to the processing time.
  // Widths leave room for the arrows, so blocks are comparable across rows.
  function opBlock(job, m, p, frac, maxOps, extraClass, title) {
    return '<span class="jss-op jss-pat-' + m + (extraClass || "") + '" style="--c:' + jobColor(job) + ";width:calc((100% - " +
      ((maxOps - 1) * ARROW_REM) + "rem) * " + frac + ')" title="' + title + '" data-full="' + M(m) + " · " + p + '" data-mid="' + M(m) + " " + p +
      '" data-short="' + p + '"><span class="jss-op__lab"></span></span>';
  }
  function routeBlocks(job, route, maxT, maxOps, classOf) {
    return route.map(function (op, k) {
      return (k ? '<span class="jss-arr" aria-hidden="true">→</span>' : "") +
        opBlock(job, op[0], op[1], op[1] / maxT, maxOps, classOf ? classOf(k) : "", "operation " + (k + 1) + ": " + M(op[0]) + " for " + op[1]);
    }).join("");
  }
  /* --------------------------------------------------------- instances */
  // Each job is a row; each operation is a block whose length is proportional
  // to its processing time. Colour = job, fill pattern = machine.
  function renderInstance(el, inst, withDue) {
    var totals = inst.routes.map(function (r) { return sum(r.map(function (o) { return o[1]; })); });
    var maxT = Math.max.apply(null, totals), maxOps = Math.max.apply(null, inst.routes.map(function (r) { return r.length; }));
    var unit = maxT >= 20 ? 5 : 2, legend = [];
    for (var m = 0; m < inst.machines; m++) legend.push(MS(m));
    var h = '<p class="jss-legend">Colour = job · Fill pattern = machine: ' + legend.join(" ") +
      ' · Block length = processing time (<span class="jss-scale-bar" data-unit="' + unit + '"></span> = ' + unit + ' time units)</p><div class="jss-routes">';
    inst.routes.forEach(function (route, j) {
      h += '<div class="jss-route"><span class="jss-job" style="--c:' + jobColor(j) + '">' + J(j) + '</span><div class="jss-track">' +
        routeBlocks(j, route, maxT, maxOps) + "</div>" + (withDue ? '<span class="jss-due">due ' + inst.due[j] + "</span>" : "") + "</div>";
    });
    el.innerHTML = h + "</div>";
    fitLabels(el);
  }
  // use the longest label that fits inside each block
  function fitLabels(el) {
    // the scale bar matches the real block scale: measure one block
    var first = el.querySelector(".jss-op"), bar = el.querySelector(".jss-scale-bar");
    if (first && bar) bar.style.width = (first.getBoundingClientRect().width / +first.getAttribute("data-short") * +bar.getAttribute("data-unit")) + "px";
    el.querySelectorAll(".jss-op").forEach(function (b) {
      var lab = b.querySelector(".jss-op__lab"), opts = ["data-full", "data-mid", "data-short"];
      for (var i = 0; i < opts.length; i++) {
        lab.textContent = b.getAttribute(opts[i]);
        if (lab.scrollWidth <= b.clientWidth - 4) break;
      }
    });
  }

  /* ------------------------------------------------------- Gantt charts */
  function niceStep(span) {
    var raw = span / 8, p = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / p;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p;
  }
  /* ops: [{job, m, s, e, rush, hl}]
     o: {rows, view: 'machine'|'job', tmin, tmax, now, dues, downs, rowH, starts (label start times)} */
  function gantt(svg, ops, o) {
    clear(svg);
    // draw at the width actually available, so labels keep a readable size on phones
    var W = Math.max(320, Math.min(900, svg.getBoundingClientRect().width || 640)), L = 46, R = 10, T = 6, rowH = o.rowH || 28, B = 24;
    if (W < 520) rowH = Math.round(rowH * 0.85);
    var H = T + o.rows * rowH + B, tmin = o.tmin || 0, tmax = Math.max(o.tmax, tmin + 1);
    var barTop = 4, barH = rowH - (o.starts ? 18 : 8);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var patFill = addPatterns(svg);
    function X(t) { return L + (t - tmin) / (tmax - tmin) * (W - L - R); }
    function Y(r) { return T + r * rowH; }
    var step = niceStep(tmax - tmin);
    for (var t = Math.ceil(tmin / step) * step; t <= tmax + 1e-9; t += step) {
      svg.appendChild(svgEl("line", { x1: X(t), x2: X(t), y1: T, y2: Y(o.rows), "class": "jss-grid" }));
      svg.appendChild(svgEl("text", { x: X(t), y: Y(o.rows) + 15, "text-anchor": "middle", "class": "jss-axis" }, fmt(t, 0)));
    }
    for (var r = 0; r < o.rows; r++) {
      svg.appendChild(svgEl("rect", { x: L, y: Y(r) + 2, width: W - L - R, height: rowH - 4, "class": "jss-lane" }));
      svg.appendChild(svgEl("text", { x: L - 6, y: Y(r) + barTop + barH / 2 + 4, "text-anchor": "end", "class": "jss-rowlab" },
        o.view === "job" ? J(r) : M(r)));
      if (o.view !== "job") {                       // machine swatch next to the row label
        var sy = Y(r) + barTop + barH / 2 - 6;
        svg.appendChild(svgEl("rect", { x: 2, y: sy, width: 12, height: 12, rx: 2, "class": "jss-swatch" }));
        if (patFill(r)) svg.appendChild(svgEl("rect", { x: 2, y: sy, width: 12, height: 12, rx: 2, fill: patFill(r) }));
      }
    }
    (o.downs || []).forEach(function (d) {
      var x1 = X(Math.max(d.s, tmin)), x2 = X(Math.min(d.e, o.now !== undefined && o.now !== null ? o.now : tmax, tmax));
      if (x2 > x1) svg.appendChild(svgEl("rect", { x: x1, y: Y(d.m) + 3, width: x2 - x1, height: rowH - 6, "class": "jss-down" }));
    });
    ops.forEach(function (op) {
      var row = o.view === "job" ? op.job : op.m;
      var x1 = X(Math.max(op.s, tmin)), x2 = X(Math.min(op.e, tmax));
      if (x2 <= x1) return;
      var g = svgEl("g", { "class": "jss-bar" + (op.hl ? " is-hl" : "") + (op.rush ? " is-rush" : "") });
      g.appendChild(svgEl("rect", { x: x1, y: Y(row) + barTop, width: Math.max(1, x2 - x1 - 1), height: barH, rx: 4, fill: jobColor(op.job) }));
      if (patFill(op.m)) g.appendChild(svgEl("rect", { x: x1, y: Y(row) + barTop, width: Math.max(1, x2 - x1 - 1), height: barH, rx: 4, fill: patFill(op.m), "class": "jss-patlayer" }));
      var lab = o.view === "job" ? M(op.m) : J(op.job);
      if (x2 - x1 > 20) g.appendChild(svgEl("text", { x: (x1 + x2) / 2, y: Y(row) + barTop + barH / 2 + 4, "text-anchor": "middle" }, lab));
      if (o.starts) g.appendChild(svgEl("text", { x: x1 + 1, y: Y(row) + rowH - 3, "class": "jss-start" }, "t=" + fmt(op.s)));
      g.appendChild(svgEl("title", {}, J(op.job) + " on " + M(op.m) + ": starts " + fmt(op.s) + ", ends " + fmt(op.e)));
      svg.appendChild(g);
    });
    if (o.dues) o.dues.forEach(function (d, j) {
      if (d < tmin || d > tmax) return;
      svg.appendChild(svgEl("line", { x1: X(d), x2: X(d), y1: Y(j) + 1, y2: Y(j) + rowH - 1, "class": "jss-dueline" }));
    });
    if (o.now !== undefined && o.now !== null) {
      svg.appendChild(svgEl("line", { x1: X(o.now), x2: X(o.now), y1: T - 2, y2: Y(o.rows), "class": "jss-now" }));
    }
  }

  /* -------------------------------------- building schedules from a sequence */
  // Place each job's next operation as early as possible: start = max(job free, machine free).
  function decode(inst, seq) {
    var n = inst.routes.length, nxt = [], jr = [], mr = [], ops = [];
    for (var j = 0; j < n; j++) { nxt.push(0); jr.push(0); }
    for (var m = 0; m < inst.machines; m++) mr.push(0);
    seq.forEach(function (j) {
      var op = inst.routes[j][nxt[j]], s = Math.max(jr[j], mr[op[0]]);
      ops.push({ job: j, k: nxt[j], m: op[0], p: op[1], s: s, e: s + op[1], jobFree: jr[j], machFree: mr[op[0]] });
      jr[j] = s + op[1]; mr[op[0]] = s + op[1]; nxt[j]++;
    });
    return { ops: ops, C: jr, nxt: nxt };
  }
  function scores(inst, C) {
    return {
      makespan: Math.max.apply(null, C),
      flow: sum(C),
      tard: sum(C.map(function (c, j) { return Math.max(0, c - inst.due[j]); }))
    };
  }
  // all sequences in which each job appears once per operation, in lexicographic order
  function allSequences(inst) {
    var out = [], counts = inst.routes.map(function (r) { return r.length; }), total = sum(counts), cur = [];
    (function rec() {
      if (cur.length === total) { out.push(cur.slice()); return; }
      for (var j = 0; j < counts.length; j++) if (counts[j] > 0) {
        counts[j]--; cur.push(j); rec(); cur.pop(); counts[j]++;
      }
    })();
    return out;
  }
  // first sequence (in lexicographic order) that is best on key()
  function bestSequence(inst, key) {
    var best = null, bk = null;
    allSequences(inst).forEach(function (s) {
      var k = key(scores(inst, decode(inst, s).C));
      if (!bk || k[0] < bk[0] || (k[0] === bk[0] && k[1] < bk[1])) { best = s; bk = k; }
    });
    return best;
  }
  var cache = {};
  function smallBest(kind) {
    if (!cache[kind]) cache[kind] = bestSequence(SMALL, kind === "makespan"
      ? function (s) { return [s.makespan, s.tard]; } : function (s) { return [s.tard, s.makespan]; });
    return cache[kind];
  }

  /* ================================================ Demo 1: build a schedule */
  function demoBuild(root) {
    var seq = [], view = "machine", inst = SMALL, total = sum(inst.routes.map(function (r) { return r.length; }));
    var OPT = scores(inst, decode(inst, smallBest("makespan")).C).makespan;
    renderInstance($(root, "[data-instance]"), inst, false);
    var jobsEl = $(root, "[data-jobs]");
    inst.routes.forEach(function (r, j) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "jss-act"; b.style.setProperty("--c", jobColor(j));
      b.addEventListener("click", function () { if (decode(inst, seq).nxt[j] < r.length) { seq.push(j); render(); } });
      jobsEl.appendChild(b);
    });
    function render() {
      var d = decode(inst, seq), last = d.ops[d.ops.length - 1];
      // machine free times, to show when each possible action would start
      var mFree = []; for (var m = 0; m < inst.machines; m++) mFree.push(0);
      d.ops.forEach(function (o) { mFree[o.m] = Math.max(mFree[o.m], o.e); });
      jobsEl.querySelectorAll("button").forEach(function (b, j) {
        var k = d.nxt[j], route = inst.routes[j];
        b.disabled = k >= route.length;
        if (k >= route.length) { b.innerHTML = '<span class="jss-act__job">' + J(j) + ' <span class="jss-act__what">done ✓</span></span>'; return; }
        var op = route[k], start = Math.max(d.C[j], mFree[op[0]]);
        b.innerHTML = '<span class="jss-act__job">' + J(j) + ' <span class="jss-act__what">op ' + (k + 1) + ": <b>" + MS(op[0]) + "</b> · " + op[1] +
          '</span></span><span class="jss-act__when">would run <b>t = ' + start + "–" + (start + op[1]) + "</b></span>";
      });
      var tmax = Math.max(20, d.ops.length ? Math.max.apply(null, d.ops.map(function (o) { return o.e; })) : 0);
      var ops = d.ops.map(function (o, i) { return { job: o.job, m: o.m, s: o.s, e: o.e, hl: i === d.ops.length - 1 }; });
      gantt($(root, "svg"), ops, { rows: view === "job" ? inst.routes.length : inst.machines, view: view, tmax: tmax, rowH: 46, starts: true });
      var h;
      if (!last) h = "<b>Start:</b> nothing is scheduled yet. Each button above is a possible action: it shows the job's next operation, its machine and when it would start. Click one.";
      else {
        h = "<b>Action " + d.ops.length + ": " + J(last.job) + "</b>, operation " + (last.k + 1) + ", on <b>" + MS(last.m) + "</b> for " + last.p + ". " +
          J(last.job) + " is free at t = " + last.jobFree + (last.k ? " (after its previous operation)" : "") + " and " + MS(last.m) +
          " is free at t = " + last.machFree + ", so it starts at max(" + last.jobFree + ", " + last.machFree + ") = <b>t = " + last.s +
          "</b> and ends at t = " + last.e + ".";
        if (last.machFree > last.jobFree) h += " The job had to <b>wait</b> " + (last.machFree - last.jobFree) + " for the machine.";
        else if (last.jobFree > last.machFree) h += " The machine sat <b>idle</b> for " + (last.jobFree - last.machFree) + " waiting for the job.";
      }
      $(root, "[data-explain]").innerHTML = h;
      $(root, "[data-actions]").innerHTML = d.ops.map(function (o) {
        return '<li><span class="jss-chip" style="--c:' + jobColor(o.job) + '">' + J(o.job) + '</span> op ' + (o.k + 1) + ' on <b class="jss-mach">' + MS(o.m) +
          "</b>: starts <b>t = " + o.s + "</b>, ends t = " + o.e + "</li>";
      }).join("") || '<li class="jss-idle">No actions yet.</li>';
      var st = $(root, "[data-status]");
      if (seq.length < total) st.innerHTML = "Scheduled " + seq.length + " of " + total + " operations.";
      else {
        var ms = scores(inst, d.C).makespan;
        st.innerHTML = "All jobs finished. <b>Makespan = " + ms + "</b>. " + (ms === OPT
          ? '<span class="gpt-done">Optimal! No schedule can finish earlier.</span>'
          : "The best possible is " + OPT + ": can you find it?");
      }
      $(root, '[data-act="undo"]').disabled = !seq.length;
    }
    $(root, '[data-act="undo"]').addEventListener("click", function () { seq.pop(); render(); });
    $(root, '[data-act="reset"]').addEventListener("click", function () { seq = []; render(); });
    $(root, '[data-act="naive"]').addEventListener("click", function () { seq = [0, 0, 0, 1, 1, 1, 2, 2, 2]; render(); });
    $(root, '[data-act="best"]').addEventListener("click", function () { seq = smallBest("makespan").slice(); render(); });
    root.querySelectorAll("[data-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        view = b.getAttribute("data-view");
        root.querySelectorAll("[data-view]").forEach(function (o) { o.classList.toggle("is-on", o === b); });
        render();
      });
    });
    render();
    window.addEventListener("resize", render);
  }

  /* ============================================ Demo 2: two "best" schedules */
  function demoObjectives(root) {
    var inst = SMALL, sets = [["a", "makespan", "Schedule A: best makespan"], ["b", "tard", "Schedule B: least total tardiness"]];
    var res = {};
    function draw() {
      sets.forEach(function (x, i) {
        var d = decode(inst, smallBest(x[1]));
        res[x[0]] = { d: d, s: scores(inst, d.C) };
        $(root, '[data-cap="' + x[0] + '"]').textContent = x[2];
        gantt(root.querySelectorAll("svg")[i], d.ops, { rows: inst.machines, view: "machine", tmax: 13, rowH: 44, starts: true });
      });
    }
    draw();
    window.addEventListener("resize", draw);
    var A = res.a, B = res.b;
    function cell(v, w) { return "<td" + (w ? ' class="is-best"' : "") + ">" + v + "</td>"; }
    var h = "<thead><tr><th></th><th>Schedule A</th><th>Schedule B</th></tr></thead><tbody>";
    inst.routes.forEach(function (r, j) {
      function c(x) { var late = Math.max(0, x.d.C[j] - inst.due[j]); return x.d.C[j] + (late ? ' <span class="gpt-neg">(' + late + " late)</span>" : " (on time)"); }
      h += '<tr><td><span class="jss-chip" style="--c:' + jobColor(j) + '">' + J(j) + "</span> finishes (due " + inst.due[j] + ")</td><td>" + c(A) + "</td><td>" + c(B) + "</td></tr>";
    });
    [["Makespan (last finish)", "makespan"], ["Total flowtime", "flow"], ["Total tardiness", "tard"]].forEach(function (row) {
      var a = A.s[row[1]], b = B.s[row[1]];
      h += '<tr class="jss-sumrow"><td><b>' + row[0] + "</b></td>" + cell(a, a < b) + cell(b, b < a) + "</tr>";
    });
    $(root, "[data-table]").innerHTML = h + "</tbody>";
  }

  /* ============================================ Demo 3: combinatorial explosion */
  function demoExplode(root) {
    var nR, mR;
    function update() {
      if (!nR || !mR) return;
      var n = nR.get(), m = mR.get(), lg = 0;
      for (var i = 2; i <= n; i++) lg += Math.log10(i);
      lg *= m;                                   // log10((n!)^m)
      var count = lg < 15 ? Math.round(Math.pow(10, lg)).toLocaleString("en") : "about 10<sup>" + Math.floor(lg) + "</sup>";
      $(root, "[data-count]").innerHTML = "(" + n + "!)<sup>" + m + "</sup> = <b>" + count + "</b> possible combinations";
      var secs = lg - 9;                         // log10 seconds at a billion schedules per second
      var marks = [[0, "1 second"], [Math.log10(3.156e7), "1 year"], [Math.log10(4.35e17), "age of the universe"]];
      var top = Math.max(20, secs + 2), pos = function (v) { return Math.max(0, Math.min(100, (v + 9) / (top + 9) * 100)); };
      var sc = '<div class="jss-scale__track"><div class="jss-scale__fill" style="width:' + pos(secs) + '%"></div>';
      marks.forEach(function (mk) { sc += '<span class="jss-scale__mark" style="left:' + pos(mk[0]) + '%"><i></i>' + mk[1] + "</span>"; });
      $(root, "[data-scale]").innerHTML = sc + "</div>";
      var t, YEAR = Math.log10(3.156e7), UNIVERSE = Math.log10(4.35e17);
      if (secs < 0) t = "less than a second";
      else if (secs < Math.log10(3600)) t = fmt(Math.pow(10, secs), 0) + " seconds";
      else if (secs < Math.log10(86400 * 2)) t = fmt(Math.pow(10, secs) / 3600, 1) + " hours";
      else if (secs < YEAR + Math.log10(2)) t = fmt(Math.pow(10, secs) / 86400, 0) + " days";
      else if (secs < YEAR + 6) t = Math.round(Math.pow(10, secs - YEAR)).toLocaleString("en") + " years";
      else if (secs < UNIVERSE) t = "about 10<sup>" + Math.floor(secs - YEAR) + "</sup> years";
      else if (secs < UNIVERSE + 3) t = Math.round(Math.pow(10, secs - UNIVERSE)).toLocaleString("en") + " times the age of the universe";
      else t = "about 10<sup>" + Math.floor(secs - UNIVERSE) + "</sup> times the age of the universe";
      $(root, "[data-time]").innerHTML = "Checking a <b>billion</b> combinations per second, trying them all would take <b>" + t + "</b>.";
    }
    nR = bindRange(root, "n", update);
    mR = bindRange(root, "m", update);
    update();
    root.querySelectorAll("[data-preset]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-preset").split(","); nR.set(+p[0]); mR.set(+p[1]);
      });
    });
  }

  /* ========================== static shop simulation with a dispatching rule */
  // All jobs are ready at time 0. The CANDIDATE POOL holds every operation
  // waiting at an idle machine. At each decision the rule scores every
  // candidate, the best one starts on its machine, and the pool is updated:
  // that machine is now busy, so its other waiting operations leave the pool.
  // When the pool is empty, the clock jumps to the next time an operation
  // finishes; that machine is idle again, so its queue joins the pool.
  function simulateStatic(inst, ruleName) {
    var rule = RULES[ruleName].f, n = inst.routes.length, m = inst.machines;
    var nxt = [], queue = [], busy = [], ends = [], C = [], ops = [], decisions = [], t = 0, done = 0, j, mm, events = [];
    for (j = 0; j < n; j++) nxt.push(0);
    for (mm = 0; mm < m; mm++) { queue.push([]); busy.push(null); ends.push(Infinity); }
    for (j = 0; j < n; j++) queue[inst.routes[j][0][0]].push({ job: j, qt: 0 });
    function queueWork(mc) { return sum(queue[mc].map(function (e) { return inst.routes[e.job][nxt[e.job]][1]; })); }
    function snapshot() {
      return queue.map(function (q, i) { return { busy: busy[i], until: ends[i], waiting: q.map(function (e) { return e.job; }) }; });
    }
    while (done < n) {
      var firstAtT = true;
      for (;;) {
        var idle = [], pool = [];
        for (mm = 0; mm < m; mm++) if (busy[mm] === null) idle.push(mm);
        idle.forEach(function (mc) {
          queue[mc].forEach(function (e) {
            var r = inst.routes[e.job], k = nxt[e.job];
            var c = { job: e.job, m: mc, qt: e.qt, pt: r[k][1], due: inst.due[e.job],
                      wkr: sum(r.slice(k).map(function (o) { return o[1]; })),
                      winq: k + 1 < r.length ? queueWork(r[k + 1][0]) : 0 };
            c.prio = rule(c);
            pool.push(c);
          });
        });
        if (!pool.length) break;
        var best = pool.reduce(function (a, b) { return b.prio < a.prio || (b.prio === a.prio && b.job < a.job) ? b : a; });
        var leaving = pool.filter(function (c) { return c.m === best.m && c.job !== best.job; }).map(function (c) { return c.job; });
        var snap = snapshot();
        queue[best.m] = queue[best.m].filter(function (e) { return e.job !== best.job; });
        busy[best.m] = best.job; ends[best.m] = t + best.pt;
        ops.push({ job: best.job, m: best.m, s: t, e: t + best.pt });
        var remaining = pool.filter(function (c) { return c.m !== best.m; });
        decisions.push({ t: t, idle: idle, pool: pool, chosen: best, leaving: leaving, remaining: remaining, snap: snap,
                         snapAfter: snapshot(), nOps: ops.length, firstAtT: firstAtT, events: firstAtT ? events : [] });
        if (firstAtT) events = [];                  // events since the previous decision
        firstAtT = false;
      }
      // the pool is empty: jump to the next time an operation finishes
      t = Math.min.apply(null, ends);
      for (mm = 0; mm < m; mm++) if (ends[mm] === t) {
        j = busy[mm]; busy[mm] = null; ends[mm] = Infinity; nxt[j]++;
        var to = nxt[j] === inst.routes[j].length ? -1 : inst.routes[j][nxt[j]][0];
        events.push({ t: t, m: mm, job: j, to: to });
        if (to < 0) { C[j] = t; done++; }
        else queue[to].push({ job: j, qt: t });
      }
    }
    return { ops: ops, decisions: decisions, C: C, s: scores(inst, C) };
  }

  /* ========================================== Demo 4: dispatching rules */
  // Two kinds of step: "Next decision point" shows the candidate pool with the
  // rule's priorities; "Make decision" applies the rule and updates the pool.
  function demoRules(root) {
    var inst = RULES_INST, ruleName = "SPT", sim, steps, k = 0, timer = null;
    renderInstance($(root, "[data-instance]"), inst, true);
    var chips = $(root, "[data-rule-chips]");
    RULE_NAMES.forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "gpt-chip" + (name === ruleName ? " is-on" : ""); b.textContent = name;
      b.addEventListener("click", function () {
        ruleName = name;
        chips.querySelectorAll("button").forEach(function (o) { o.classList.toggle("is-on", o === b); });
        restart();
      });
      chips.appendChild(b);
    });
    // comparison table of every rule on this problem
    var all = RULE_NAMES.map(function (name) { return { name: name, s: simulateStatic(inst, name).s }; });
    var cols = [["makespan", "Makespan"], ["flow", "Total flowtime"], ["tard", "Total tardiness"]];
    var h = "<thead><tr><th>Rule</th>" + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>";
    all.forEach(function (r) {
      h += "<tr><td><b>" + r.name + "</b></td>" + cols.map(function (c) {
        var best = Math.min.apply(null, all.map(function (x) { return x.s[c[0]]; }));
        return "<td" + (r.s[c[0]] === best ? ' class="is-best"' : "") + ">" + r.s[c[0]] + "</td>";
      }).join("") + "</tr>";
    });
    $(root, "[data-compare]").innerHTML = h + "</tbody>";

    function chip(j, cls) { return '<span class="jss-chip' + (cls || "") + '" style="--c:' + jobColor(j) + '">' + J(j) + "</span>"; }
    function list(jobs) { return jobs.map(function (j) { return chip(j); }).join(" "); }
    var playBtn = $(root, '[data-act="play"]'), pointBtn = $(root, '[data-act="point"]'), decideBtn = $(root, '[data-act="decide"]');
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = "Play"; }
    function restart() {
      stop(); sim = simulateStatic(inst, ruleName); steps = [];
      sim.decisions.forEach(function (d, i) { steps.push({ kind: "point", d: d, i: i }); steps.push({ kind: "decide", d: d, i: i }); });
      k = 0; show();
    }
    function poolTable(d, decided) {
      return "<thead><tr><th>Candidate</th><th>Machine</th><th>PT</th><th>Due</th><th>Work left</th><th>WINQ</th><th>" + ruleName +
        " priority</th><th>" + (decided ? "Result" : "Status") + "</th></tr></thead><tbody>" +
        d.pool.map(function (c) {
          var chosen = decided && c.job === d.chosen.job, leaves = decided && d.leaving.indexOf(c.job) >= 0;
          return "<tr class=\"" + (chosen ? "is-chosen" : leaves ? "is-leaving" : "") + "\"><td>" + chip(c.job) + "</td><td>" + MS(c.m) + "</td><td>" + c.pt +
            "</td><td>" + c.due + "</td><td>" + c.wkr + "</td><td>" + c.winq + "</td><td>" + RULES[ruleName].show(c) + "</td><td>" +
            (!decided ? "waiting" : chosen ? "<b>✓ starts now</b>" : leaves ? "leaves the pool (" + M(c.m) + " busy)" : "stays in the pool") + "</td></tr>";
        }).join("") + "</tbody>";
    }
    function queues(snap, d) {
      return snap.map(function (s, i) {
        var idle = s.busy === null, inPool = idle && s.waiting.length;
        return '<div class="jss-q' + (d && i === d.chosen.m ? " is-on" : "") + '"><b>' + MS(i) + "</b> " +
          (idle ? '<span class="jss-idle">idle</span>' : chip(s.busy) + " busy until t = " + s.until) +
          (s.waiting.length ? " · queue: " + s.waiting.map(function (j) { return chip(j, inPool ? " jss-chip--pool" : " jss-chip--wait"); }).join(" ") +
            (inPool ? ' <span class="jss-new">in pool</span>' : ' <span class="jss-idle">(not in pool: machine busy)</span>') : "") + "</div>";
      }).join("");
    }
    function show() {
      var cur = steps[k - 1], next = steps[k], done = k === steps.length;
      var nDec = sim.decisions.length, d = cur ? cur.d : null, decided = cur && cur.kind === "decide";
      pointBtn.disabled = !next || next.kind !== "point";
      decideBtn.disabled = !next || next.kind !== "decide";
      $(root, '[data-act="prev"]').disabled = k === 0;
      $(root, "[data-status]").innerHTML = !cur ? "Not started" : (decided ? "Decision " : "Decision point ") + (cur.i + 1) + " of " + nDec +
        (decided ? " made" : ": waiting for <b>Make Decision</b>");
      if (done) stop();
      var nOps = !d ? 0 : decided ? d.nOps : d.nOps - 1;
      var ops = sim.ops.slice(0, nOps).map(function (o, i) { return { job: o.job, m: o.m, s: o.s, e: o.e, hl: decided && i === nOps - 1 }; });
      gantt($(root, "svg"), ops, { rows: inst.machines, view: "machine", tmax: 26, now: d && !done ? d.t : null, rowH: 40, starts: true });
      var ex, after = "";
      if (!d) {
        ex = "<b>Start:</b> the shop is empty and every job is waiting at the first machine of its route. Rule: <b>" + ruleName +
          "</b>. Press <b>Next Decision Point</b> to collect the candidate pool.";
      } else if (!decided) {
        if (cur.i === 0) ex = "<b>Decision point at t = 0.</b> ";
        else if (d.firstAtT) ex = "<b>Decision point at t = " + d.t + ".</b> The pool was empty, so the clock moved on. Since the last decision: " +
          d.events.map(function (f) {
            return "at t = " + f.t + ", " + MS(f.m) + " finished " + J(f.job) + (f.to < 0 ? " (" + J(f.job) + " is complete)" : ", which joins the queue of " + MS(f.to));
          }).join("; ") + ". ";
        else ex = "<b>Another decision point at t = " + d.t + ".</b> The pool is not empty yet. ";
        ex += "Idle machines: " + d.idle.map(function (i) { return MS(i); }).join(", ") + ". The <b>candidate pool</b> holds the " + d.pool.length +
          " operation" + (d.pool.length > 1 ? "s" : "") + " waiting at them, and " + ruleName + " has computed each one's priority. Press <b>Make Decision</b>.";
      } else {
        ex = "<b>Decision at t = " + d.t + ":</b> " + ruleName + " picks <b>" + J(d.chosen.job) + " on " + MS(d.chosen.m) + "</b>" +
          (d.pool.length > 1 ? ", the candidate with the smallest priority value" : ", the only candidate") +
          ". It runs from t = " + d.t + " to " + (d.t + d.chosen.pt) + ".";
        if (d.leaving.length) after += MS(d.chosen.m) + " is now busy, so " + list(d.leaving) + (d.leaving.length > 1 ? " leave" : " leaves") +
          " the pool and wait" + (d.leaving.length > 1 ? "" : "s") + " in its queue. ";
        if (d.remaining.length) after += "<b>Updated pool:</b> " + d.remaining.map(function (c) { return chip(c.job) + " at " + MS(c.m); }).join(", ") +
          ". The next decision point is at the same time.";
        else if (!done) after += "<b>The pool is now empty.</b> The next decision point comes when a machine finishes its operation.";
      }
      if (done) after += (after ? "<br>" : "") + '<span class="gpt-done">All jobs done.</span> Makespan ' + sim.s.makespan + ", total flowtime " + sim.s.flow +
        ", total tardiness " + sim.s.tard + ".";
      $(root, "[data-explain]").innerHTML = ex;
      $(root, "[data-pool]").innerHTML = d ? poolTable(d, decided) : "";
      $(root, "[data-pool-wrap]").style.display = d ? "" : "none";
      $(root, "[data-after]").innerHTML = after;
      $(root, "[data-after]").style.display = after ? "" : "none";
      $(root, "[data-queues]").innerHTML = queues(!d ? sim.decisions[0].snap : decided ? d.snapAfter : d.snap, decided ? d : null);
    }
    function go(i) { k = Math.max(0, Math.min(steps.length, i)); show(); }
    $(root, '[data-act="prev"]').addEventListener("click", function () { stop(); go(k - 1); });
    pointBtn.addEventListener("click", function () { stop(); go(k + 1); });
    decideBtn.addEventListener("click", function () { stop(); go(k + 1); });
    $(root, '[data-act="end"]').addEventListener("click", function () { stop(); go(steps.length); });
    playBtn.addEventListener("click", function () {
      if (timer) return stop();
      if (k === steps.length) k = 0;
      playBtn.textContent = "Pause";
      timer = setInterval(function () { go(k + 1); }, 1100);
    });
    window.addEventListener("resize", function () { fitLabels($(root, "[data-instance]")); show(); });
    restart();
  }

  /* ================================ the dynamic job shop: shared definitions */
  var DYN = { machines: 5, minOps: 2, maxPT: 9 };
  // arrival rate that keeps machines busy `util` of the time:
  // expected work per job = E[#ops] x E[PT]; spread over all machines
  function arrivalRate(util) {
    var eOps = (DYN.minOps + DYN.machines) / 2, ePT = (1 + DYN.maxPT) / 2;
    return util * DYN.machines / (eOps * ePT);
  }
  function expo(r, rate) { return -Math.log(1 - r()) / rate; }
  function newJob(r, id, t, allowance) {
    var k = randInt(r, DYN.minOps, DYN.machines), ms = [], i;
    for (i = 0; i < DYN.machines; i++) ms.push(i);
    for (i = 0; i < k; i++) { var x = i + Math.floor(r() * (DYN.machines - i)), tmp = ms[i]; ms[i] = ms[x]; ms[x] = tmp; }
    var route = ms.slice(0, k).map(function (m) { return [m, randInt(r, 1, DYN.maxPT)]; });
    var work = sum(route.map(function (o) { return o[1]; }));
    return { id: id, arr: t, route: route, nxt: 0, due: t + allowance * work, C: null };
  }
  function candidate(job, qt, queueWork, m) {
    var r = job.route, k = job.nxt, next = k + 1 < r.length ? r[k + 1][0] : -1;
    return {
      job: job, m: m, qt: qt, pt: r[k][1], due: job.due,
      wkr: sum(r.slice(k).map(function (o) { return o[1]; })), winq: next < 0 ? 0 : queueWork[next]
    };
  }
  function pick(cands, rule) {
    var best = null;
    cands.forEach(function (c) {
      c.prio = rule(c);
      if (!best || c.prio < best.prio || (c.prio === best.prio && c.job.id < best.job.id)) best = c;
    });
    return best;
  }

  /* fast simulation of one run, for the comparison demo */
  function simulateDynamic(ruleName, seed, util, allowance, warm, rec) {
    var r = rng(seed), rule = RULES[ruleName].f, rate = arrivalRate(util), m = DYN.machines;
    var queues = [], qwork = [], busy = [], ends = [], t = 0, nextArr = expo(r, rate), made = 0, total = warm + rec, done = 0, jobs = [];
    for (var i = 0; i < m; i++) { queues.push([]); qwork.push(0); busy.push(null); ends.push(Infinity); }
    function enqueue(job, now) { var mm = job.route[job.nxt][0]; queues[mm].push({ job: job, qt: now }); qwork[mm] += job.route[job.nxt][1]; }
    // candidate pool = operations waiting at idle machines; keep picking the best until it is empty
    function dispatchPool(now) {
      for (;;) {
        var pool = [];
        for (var i = 0; i < m; i++) if (!busy[i]) queues[i].forEach(function (e) { pool.push(candidate(e.job, e.qt, qwork, i)); });
        if (!pool.length) return;
        var best = pick(pool, rule), mm = best.m;
        queues[mm] = queues[mm].filter(function (e) { return e.job !== best.job; });
        qwork[mm] -= best.pt; busy[mm] = best.job; ends[mm] = now + best.pt;
      }
    }
    while (done < total) {
      var tm = Infinity, mm = -1;
      for (i = 0; i < m; i++) if (ends[i] < tm) { tm = ends[i]; mm = i; }
      if (made < total && nextArr <= tm) {
        t = nextArr;
        var job = newJob(r, made, t, allowance); jobs.push(job); made++;
        nextArr = t + expo(r, rate);
        enqueue(job, t); dispatchPool(t);
      } else {
        t = tm;
        var jb = busy[mm]; busy[mm] = null; ends[mm] = Infinity; jb.nxt++;
        if (jb.nxt === jb.route.length) { jb.C = t; done++; }
        else enqueue(jb, t);
        dispatchPool(t);
      }
    }
    var R = jobs.slice(warm), F = R.map(function (j) { return j.C - j.arr; });
    return {
      meanFlow: sum(F) / R.length,
      meanTard: sum(R.map(function (j) { return Math.max(0, j.C - j.due); })) / R.length,
      maxFlow: Math.max.apply(null, F)
    };
  }

  /* ============================================ Demo 5: live dynamic job shop */
  function demoDynamic(root) {
    var ALLOW = 3, DOWN = 25, WINDOW = 60;
    var sel = $(root, "[data-rule]");
    RULE_NAMES.forEach(function (n) { var o = document.createElement("option"); o.value = n; o.textContent = n; sel.appendChild(o); });
    sel.value = "FIFO";
    var util = bindRange(root, "util"), speed = bindRange(root, "speed");
    var S, raf = null, lastFrame = 0, r = Math.random;

    function reset() {
      stop();
      S = { t: 0, nextId: 0, jobs: [], machines: [], ops: [], downs: [], log: [], done: [], spark: [], nextSample: 0, events: [], pointEvents: null };
      for (var i = 0; i < DYN.machines; i++) S.machines.push({ queue: [], cur: null, end: Infinity, downUntil: -1, seg: null });
      S.nextArr = expo(r, arrivalRate(util.get()));
      render();
    }
    function queueWork() { return S.machines.map(function (mc) { return sum(mc.queue.map(function (e) { return e.job.route[e.job.nxt][1]; })); }); }
    function enqueue(job) { S.machines[job.route[job.nxt][0]].queue.push({ job: job, qt: S.t }); }
    function arrive(rush) {
      var job = newJob(r, S.nextId++, S.t, rush ? 1.2 : ALLOW);
      job.rush = !!rush;
      S.jobs.push(job); enqueue(job);
      return job;
    }
    // the candidate pool: operations waiting at machines that are idle (and not broken)
    function currentPool() {
      var qw = queueWork(), pool = [];
      S.machines.forEach(function (mc, i) {
        if (mc.cur || mc.downUntil > S.t) return;
        mc.queue.forEach(function (e) { pool.push(candidate(e.job, e.qt, qw, i)); });
      });
      return pool;
    }
    // make ONE decision: the rule picks the best candidate in the pool
    function decideOne() {
      var pool = currentPool();
      if (!pool.length) return false;
      {
        var best = pick(pool, RULES[sel.value].f), i = best.m, mc = S.machines[i];
        mc.queue = mc.queue.filter(function (e) { return e.job !== best.job; });
        mc.cur = best.job; mc.start = S.t; mc.end = S.t + best.pt;
        mc.seg = { job: best.job.id, m: i, s: S.t, e: mc.end, rush: best.job.rush };
        S.ops.push(mc.seg);
        var entry = { t: S.t, m: i, rule: sel.value, chosen: best.job, pool: pool,
                      leaving: pool.filter(function (c) { return c.m === i && c.job !== best.job; }) };
        S.last = entry;
        S.log.unshift(entry);
        if (S.log.length > 3) S.log.pop();
      }
      return true;
    }
    // keep deciding until the pool is empty (used while running)
    function dispatchAll() { while (decideOne()) { /* repeat */ } }
    function nextEventTime() {
      var tn = S.nextArr;
      S.machines.forEach(function (mc) {
        if (mc.cur && mc.downUntil <= S.t) tn = Math.min(tn, mc.end);
        if (mc.downUntil > S.t) tn = Math.min(tn, mc.downUntil);
      });
      return tn;
    }
    // move the clock to the next event and handle everything that happens then
    function processEvents() {
      S.t = nextEventTime();
      S.machines.forEach(function (mc, i) {
        if (mc.downUntil === S.t) {                 // repaired: resume the interrupted job
          S.events.push(M(i) + " repaired");
          if (mc.cur) { mc.seg = { job: mc.cur.id, m: i, s: S.t, e: mc.end, rush: mc.cur.rush }; S.ops.push(mc.seg); }
        }
        if (mc.cur && mc.end === S.t && mc.downUntil <= S.t) {   // operation finished
          var job = mc.cur; mc.cur = null; mc.end = Infinity; job.nxt++;
          if (job.nxt === job.route.length) { job.C = S.t; S.done.push(job); S.events.push(M(i) + " finished " + J(job.id) + " (job complete)"); }
          else { enqueue(job); S.events.push(M(i) + " finished " + J(job.id) + ", which joins the queue of " + M(job.route[job.nxt][0])); }
        }
      });
      if (S.nextArr === S.t) {
        var nj = arrive(false); S.nextArr = S.t + expo(r, arrivalRate(util.get()));
        S.events.push(J(nj.id) + " arrived (" + routeText(nj) + ") and joins the queue of " + M(nj.route[0][0]));
      }
    }
    // run mode: advance the clock to `target`, making every decision as it comes
    function advance(target) {
      dispatchAll();
      for (var guard = 0; guard < 10000; guard++) {
        if (nextEventTime() > target) { S.t = target; break; }
        S.events = [];
        processEvents();
        dispatchAll();
      }
      sample();
    }
    // step mode: move to the next decision point (the pool is not empty) without deciding
    function nextPoint() {
      stop();
      if (!currentPool().length) {
        S.events = [];
        for (var guard = 0; guard < 10000 && !currentPool().length; guard++) processEvents();
        sample();
      }
      S.pointEvents = S.events.slice();
      render();
    }
    function makeDecision() { stop(); decideOne(); S.pointEvents = null; render(); }
    function sample() {
      while (S.nextSample <= S.t) {
        S.spark.push([S.nextSample, inSystem()]);
        if (S.spark.length > 400) S.spark.shift();
        S.nextSample += 1;
      }
      if (S.ops.length > 600) S.ops = S.ops.filter(function (o) { return o.e > S.t - WINDOW; });
    }
    function inSystem() { return S.jobs.length - S.done.length; }
    function breakMachine() {
      var up = S.machines.map(function (mc, i) { return i; }).filter(function (i) { return S.machines[i].downUntil <= S.t; });
      if (!up.length) return;
      var i = up[Math.floor(r() * up.length)], mc = S.machines[i];
      mc.downUntil = S.t + DOWN;
      S.downs.push({ m: i, s: S.t, e: S.t + DOWN });
      if (mc.cur) { mc.seg.e = S.t; mc.end += DOWN; }   // the job is paused and resumes after repair
      S.log.unshift({ t: S.t, m: i, broken: true, paused: mc.cur ? mc.cur.id : null });
      if (S.log.length > 3) S.log.pop();
      render();
    }
    function rush() {
      var job = arrive(true);
      S.events = ["rush job " + J(job.id) + " arrived (" + routeText(job) + ") and joins the queue of " + M(job.route[0][0])];
      S.log.unshift({ t: S.t, rush: job });
      if (S.log.length > 3) S.log.pop();
      render();
    }

    // a job's route in words, e.g. "M3 for 4 → M1 for 2, due at 45.6"
    function routeText(job) {
      return job.route.map(function (o) { return M(o[0]) + " for " + o[1]; }).join(" → ") + ", due at " + fmt(job.due);
    }
    // recent arrivals: full route as blocks (length = processing time, pattern = machine) and progress
    var MAX_WORK = DYN.machines * DYN.maxPT;
    function arrivals() {
      return S.jobs.slice(-4).reverse().map(function (job) {
        var mi = S.machines.map(function (mc) { return mc.cur; }).indexOf(job), work = sum(job.route.map(function (o) { return o[1]; }));
        var status;
        if (job.C !== null) {
          var late = job.C - job.due;
          status = "finished at t = " + fmt(job.C) + (late > 1e-9 ? ' <span class="gpt-neg">(' + fmt(late) + " late)</span>" : " (on time)");
        } else if (mi >= 0) status = "op " + (job.nxt + 1) + "/" + job.route.length + " running on " + MS(mi) +
          (S.machines[mi].downUntil > S.t ? " (paused: machine broken)" : "");
        else status = "op " + (job.nxt + 1) + "/" + job.route.length + " waiting at " + MS(job.route[job.nxt][0]);
        var blocks = routeBlocks(job.id, job.route, MAX_WORK, DYN.machines, function (k) {
          return job.C !== null || k < job.nxt ? " is-done" : k === job.nxt ? " is-cur" : "";
        });
        return '<div class="jss-arrival' + (job.rush ? " is-rush" : "") + '"><div class="jss-arrival__head">' + chip(job) + " arrived t = " + fmt(job.arr) +
          " · <b>due " + fmt(job.due) + "</b> · work " + work + " · " + status + "</div>" +
          '<div class="jss-track">' + blocks + "</div></div>";
      }).join("") || '<p class="jss-idle">No jobs have arrived yet.</p>';
    }
    function chip(job, extra) {
      return '<span class="jss-chip' + (job.rush ? " is-rush" : "") + (extra || "") + '" style="--c:' + jobColor(job.id) + '">' +
        (job.rush ? "⚡" : "") + J(job.id) + "</span>";
    }
    function render() {
      // shop floor
      var h = "";
      S.machines.forEach(function (mc, i) {
        var down = mc.downUntil > S.t, st = down ? "down" : mc.cur ? "busy" : "idle";
        var prog = mc.cur ? Math.min(1, Math.max(0, (S.t - mc.start) / (mc.end - mc.start))) : 0;
        h += '<div class="jss-machine is-' + st + '"><div class="jss-machine__head"><b>' + MS(i) + '</b><span class="jss-pill">' +
          (down ? "broken, fixed at " + fmt(mc.downUntil, 0) : st) + "</span></div>" +
          '<div class="jss-machine__cur">' + (mc.cur ? chip(mc.cur) + '<span class="jss-prog"><i style="width:' + (prog * 100).toFixed(0) + '%"></i></span>' : '<span class="jss-idle">—</span>') + "</div>" +
          '<div class="jss-machine__queue">' + (mc.queue.length ? mc.queue.slice(0, 10).map(function (e) { return chip(e.job, st === "idle" ? " jss-chip--pool" : " jss-chip--wait"); }).join("") +
            (mc.queue.length > 10 ? '<span class="jss-more">+' + (mc.queue.length - 10) + "</span>" : "") : '<span class="jss-idle">empty queue</span>') + "</div></div>";
      });
      $(root, "[data-shop]").innerHTML = h;
      // KPIs over finished jobs
      var D = S.done, n = D.length;
      var mf = n ? sum(D.map(function (j) { return j.C - j.arr; })) / n : 0;
      var mt = n ? sum(D.map(function (j) { return Math.max(0, j.C - j.due); })) / n : 0;
      var pl = n ? D.filter(function (j) { return j.C > j.due + 1e-9; }).length / n : 0;
      $(root, "[data-kpis]").innerHTML = [["Time", fmt(S.t, 0)], ["Jobs in shop", inSystem()], ["Finished", n],
        ["Mean flowtime", n ? fmt(mf, 1) : "–"], ["Mean tardiness", n ? fmt(mt, 1) : "–"], ["Late jobs", n ? Math.round(pl * 100) + "%" : "–"]]
        .map(function (k) { return '<div class="jss-kpi"><span>' + k[0] + "</span><b>" + k[1] + "</b></div>"; }).join("");
      // sparkline
      var sv = $(root, "[data-spark]"); clear(sv);
      sv.setAttribute("viewBox", "0 0 300 80");
      if (S.spark.length > 1) {
        var ymax = Math.max(5, Math.max.apply(null, S.spark.map(function (p) { return p[1]; })));
        var t0 = S.spark[0][0], t1 = Math.max(t0 + 1, S.spark[S.spark.length - 1][0]);
        var d = S.spark.map(function (p, i) { return (i ? "L" : "M") + (4 + (p[0] - t0) / (t1 - t0) * 292).toFixed(1) + "," + (76 - p[1] / ymax * 68).toFixed(1); }).join("");
        sv.appendChild(svgEl("path", { d: d, "class": "jss-spark__line" }));
        sv.appendChild(svgEl("text", { x: 4, y: 10, "class": "jss-axis" }, "max " + ymax));
      }
      // rolling Gantt
      var tmin = Math.max(0, S.t - WINDOW), ops = S.ops.filter(function (o) { return o.e > tmin; }).map(function (o) {
        return { job: o.job, m: o.m, s: o.s, e: Math.min(o.e, S.t), rush: o.rush };
      });
      gantt($(root, "[data-gantt]"), ops, { rows: DYN.machines, view: "machine", tmin: tmin, tmax: tmin + WINDOW, now: S.t, downs: S.downs, rowH: 24 });
      var arrEl = $(root, "[data-arrivals]");
      arrEl.innerHTML = arrivals();
      fitLabels(arrEl);
      // candidate pool: right now, and at the latest decision
      var R = RULES[sel.value], nowPool = currentPool();
      var blocked = S.machines.filter(function (mc) { return mc.queue.length && (mc.cur || mc.downUntil > S.t); }).length;
      $(root, "[data-poolnow]").innerHTML = "<b>Pool right now (t = " + fmt(S.t) + "):</b> " + (nowPool.length
        ? nowPool.map(function (c) { return chip(c.job, " jss-chip--pool") + " at " + MS(c.m); }).join(", ")
        : "empty. " + (blocked ? "Every waiting operation is queued at a busy or broken machine, so it joins the pool only when that machine becomes free."
                               : "No operation is waiting at an idle machine."));
      var e = S.last, pending = nowPool.length > 0;
      $(root, '[data-act="point"]').disabled = pending;
      $(root, '[data-act="decide"]').disabled = !pending;
      if (pending) {
        nowPool.forEach(function (c) { c.prio = R.f(c); });
        $(root, "[data-pool-cap]").innerHTML = "<b>Decision point at t = " + fmt(S.t) + ".</b> " +
          (S.pointEvents && S.pointEvents.length ? "What just happened: " + S.pointEvents.join("; ") + ". " : "") +
          "The pool holds " + nowPool.length + " candidate" + (nowPool.length > 1 ? "s" : "") + " and " + sel.value +
          " has scored " + (nowPool.length > 1 ? "them" : "it") + ". Press <b>Make Decision</b>.";
        $(root, "[data-pool]").innerHTML = "<thead><tr><th>Candidate</th><th>Machine</th><th>PT</th><th>Due</th><th>Work left</th><th>WINQ</th><th>" + sel.value +
          " priority</th><th>Status</th></tr></thead><tbody>" + nowPool.map(function (c) {
            return "<tr><td>" + chip(c.job) + "</td><td>" + MS(c.m) + "</td><td>" + c.pt + "</td><td>" + fmt(c.due) + "</td><td>" + c.wkr + "</td><td>" + c.winq +
              "</td><td>" + R.show(c) + "</td><td>waiting</td></tr>";
          }).join("") + "</tbody>";
      } else {
        $(root, "[data-pool-cap]").innerHTML = e ? "<b>Latest decision, t = " + fmt(e.t) + ":</b> the pool held " + e.pool.length + " candidate" +
          (e.pool.length > 1 ? "s" : "") + "; " + e.rule + " picked " + J(e.chosen.id) + " on " + MS(e.m) + ". Press <b>Next Decision Point</b> to move on." :
          "No decisions yet. Press <b>Run</b>, or <b>Next Decision Point</b> to step through.";
        $(root, "[data-pool]").innerHTML = e ? "<thead><tr><th>Candidate</th><th>Machine</th><th>PT</th><th>Due</th><th>Work left</th><th>WINQ</th><th>" + e.rule +
          " priority</th><th>Result</th></tr></thead><tbody>" + e.pool.map(function (c) {
            var chosen = c.job === e.chosen, leaves = e.leaving.indexOf(c) >= 0;
            return '<tr class="' + (chosen ? "is-chosen" : leaves ? "is-leaving" : "") + '"><td>' + chip(c.job) + "</td><td>" + MS(c.m) + "</td><td>" + c.pt +
              "</td><td>" + fmt(c.due) + "</td><td>" + c.wkr + "</td><td>" + c.winq + "</td><td>" + RULES[e.rule].show(c) + "</td><td>" +
              (chosen ? "<b>✓ starts</b>" : leaves ? "leaves pool (" + M(c.m) + " busy)" : "stays in pool") + "</td></tr>";
          }).join("") + "</tbody>" : "";
      }
      // decision log
      $(root, "[data-log]").innerHTML = S.log.map(function (e) {
        if (e.broken) return '<li class="is-alert">t = ' + fmt(e.t) + ": <b>" + MS(e.m) + " broke down</b> for " + DOWN + " time units." +
          (e.paused !== null ? " Its current job, " + J(e.paused) + ", is paused and resumes after the repair." : " Its queue stays out of the pool until it is repaired.") + "</li>";
        if (e.rush) return '<li class="is-alert">t = ' + fmt(e.t) + ": <b>rush job " + J(e.rush.id) + "</b> arrived: " + routeText(e.rush) + ".</li>";
        return "<li>t = " + fmt(e.t) + ": pool = {" + e.pool.map(function (c) { return J(c.job.id) + " at " + M(c.m) + " (" + RULES[e.rule].show(c) + ")"; }).join(", ") +
          "} → " + e.rule + " picks <b>" + J(e.chosen.id) + " on " + MS(e.m) + "</b>." + (e.leaving.length ? " " + e.leaving.map(function (c) { return J(c.job.id); }).join(", ") +
          " leave" + (e.leaving.length > 1 ? "" : "s") + " the pool (machine busy)." : "") + "</li>";
      }).join("") || "<li>No decisions yet. Press <b>Run</b> or <b>Next decision</b>.</li>";
    }
    function frame(ts) {
      if (!lastFrame) lastFrame = ts;
      var dt = Math.min(0.25, (ts - lastFrame) / 1000); lastFrame = ts;
      advance(S.t + dt * speed.get());
      render();
      raf = requestAnimationFrame(frame);
    }
    function run() { if (raf) return; lastFrame = 0; raf = requestAnimationFrame(frame); $(root, '[data-act="run"]').textContent = "Pause"; }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; $(root, '[data-act="run"]').textContent = "Run"; }
    $(root, '[data-act="run"]').addEventListener("click", function () { raf ? stop() : run(); });
    $(root, '[data-act="point"]').addEventListener("click", nextPoint);
    $(root, '[data-act="decide"]').addEventListener("click", makeDecision);
    $(root, '[data-act="reset"]').addEventListener("click", reset);
    $(root, '[data-act="break"]').addEventListener("click", breakMachine);
    $(root, '[data-act="rush"]').addEventListener("click", rush);
    reset();
  }

  /* ============================================ Demo 6: compare rules */
  function demoCompare(root) {
    var util = bindRange(root, "util"), due = bindRange(root, "due"), RUNS = 10, WARM = 500, REC = 2000, busy = false;
    var MEASURES = [["meanFlow", "Mean flowtime", "average time a job spends in the shop"],
                    ["meanTard", "Mean tardiness", "average lateness, counting on-time jobs as 0"],
                    ["maxFlow", "Maximum flowtime", "the longest time any job spent in the shop"]];
    root.querySelectorAll("[data-preset]").forEach(function (b) {
      b.addEventListener("click", function () { var p = b.getAttribute("data-preset").split(","); util.set(+p[0]); due.set(+p[1]); run(); });
    });
    function run() {
      if (busy) return;
      busy = true;
      var u = util.get(), a = due.get(), res = {}, jobs = [];
      RULE_NAMES.forEach(function (n) { res[n] = []; for (var s = 1; s <= RUNS; s++) jobs.push([n, s]); });
      var i = 0, prog = $(root, "[data-progress]");
      (function chunk() {
        var t0 = performance.now();
        while (i < jobs.length && performance.now() - t0 < 40) {
          res[jobs[i][0]].push(simulateDynamic(jobs[i][0], 1000 + jobs[i][1], u, a, WARM, REC)); i++;
        }
        prog.textContent = "Simulating… " + Math.round(i / jobs.length * 100) + "%";
        if (i < jobs.length) return setTimeout(chunk, 0);
        busy = false;
        prog.textContent = "Done: " + RUNS + " runs × " + (WARM + REC).toLocaleString("en") + " jobs per rule, utilisation " + u + ", allowance " + a + ".";
        draw(res, u, a);
      })();
    }
    function draw(res, u, a) {
      var avg = {};
      RULE_NAMES.forEach(function (n) {
        avg[n] = {};
        MEASURES.forEach(function (ms) { avg[n][ms[0]] = sum(res[n].map(function (x) { return x[ms[0]]; })) / res[n].length; });
      });
      var h = "", wins = {};
      MEASURES.forEach(function (ms) {
        var vals = RULE_NAMES.map(function (n) { return avg[n][ms[0]]; }), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
        var best = RULE_NAMES.filter(function (n) { return avg[n][ms[0]] === mn; })[0];
        wins[ms[0]] = best;
        h += '<div class="jss-barset"><p><b>' + ms[1] + "</b> <span class=\"gpt-note\">(" + ms[2] + "; lower is better)</span></p>";
        RULE_NAMES.forEach(function (n) {
          var v = avg[n][ms[0]];
          h += '<div class="jss-barrow' + (n === best ? " is-best" : "") + '"><span>' + n + '</span><span class="jss-barrow__track"><i style="width:' +
            Math.max(0.5, v / mx * 100).toFixed(1) + '%"></i></span><b>' + fmt(v, 1) + (n === best ? " ★" : "") + "</b></div>";
        });
        h += "</div>";
      });
      $(root, "[data-bars]").innerHTML = h;
      $(root, "[data-verdict]").innerHTML = "In this scenario, <b>" + wins.meanFlow + "</b> is best for mean flowtime, <b>" + wins.meanTard +
        "</b> for mean tardiness and <b>" + wins.maxFlow + "</b> for maximum flowtime." +
        (wins.meanFlow === wins.meanTard && wins.meanTard === wins.maxFlow ? "" : " <b>No single rule wins on every measure.</b>") +
        " Try the other scenario.";
    }
    $(root, '[data-act="run"]').addEventListener("click", run);
    run();
  }

  /* ============================================================ boot */
  function boot() {
    document.querySelectorAll("[data-instance]").forEach(function (el) {
      if (el.closest("[data-demo]")) return;        // demos render their own
      renderInstance(el, el.getAttribute("data-instance") === "rules" ? RULES_INST : SMALL, false);
    });
    var map = { build: demoBuild, objectives: demoObjectives, explode: demoExplode, rules: demoRules, dynamic: demoDynamic, compare: demoCompare };
    document.querySelectorAll("[data-demo]").forEach(function (el) {
      var f = map[el.getAttribute("data-demo")];
      if (f) { try { f(el); } catch (e) { console.error("JSS tutorial demo failed:", e); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
