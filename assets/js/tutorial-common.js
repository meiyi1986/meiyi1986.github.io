/* Shared by the interactive tutorials (/tutorials/...): quizzes and the
   "Show Python code" panels. Plain JavaScript, no dependencies.

   Quiz:        <div data-demo="quiz"> with [data-q] blocks of buttons
                (mark the right one with data-correct, explain with data-why).
   Code panels: any element with data-code="file.py"; the folder comes from
                data-code-base="/assets/code/<tutorial>/" on any element. */
(function () {
  "use strict";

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
  // Folder of the Python files: set by data-code-base on any element of the page.
  function codeBase() {
    var el = document.querySelector("[data-code-base]");
    return el ? el.getAttribute("data-code-base") : "/assets/code/";
  }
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
    var file = demo.getAttribute("data-code"), path = codeBase() + file, source = null;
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

  function boot() {
    document.querySelectorAll('[data-demo="quiz"]').forEach(quiz);
    document.querySelectorAll("[data-code]").forEach(codePanel);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
