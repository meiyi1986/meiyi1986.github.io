---
layout: tutorial
title: "Genetic Programming: An Interactive Tutorial"
permalink: /tutorials/gp-tutorial/
excerpt: "A hands-on introduction to evolutionary computation and genetic programming, with interactive demos you can run in your browser."
author_profile: false
redirect_from:
  - /gp-tutorial/
header:
  image: "https://meiyi1986.github.io/images/tutorials/gp-tutorial.png"
---

<p class="theme-lead" data-code-base="/assets/code/gp-tutorial/">Can a computer <b>write a program by itself</b>, just by being told what a good answer looks like? Genetic programming (GP) does exactly that, by borrowing a trick from nature: <b>evolution</b>. This tutorial assumes no background in evolutionary computation. Every idea comes with a demo you can play with in your browser, and every demo has a <b>Show Python code</b> button with a complete, commented program you can copy and run yourself.</p>

<section class="home-stats page-highlights" aria-label="About this tutorial">
  <div class="home-stat"><span class="home-stat__value">~30 min</span><span class="home-stat__label">reading and playing time</span></div>
  <div class="home-stat"><span class="home-stat__value">5</span><span class="home-stat__label">interactive demos</span></div>
  <div class="home-stat"><span class="home-stat__value">Python</span><span class="home-stat__label">code for every demo, ready to copy and run</span></div>
  <div class="home-stat"><span class="home-stat__value">Beginner</span><span class="home-stat__label">high-school maths is enough</span></div>
</section>

<nav class="pub-jump" aria-label="Tutorial sections">
  <a href="#evolution">1. Evolution</a>
  <a href="#trees">2. Programs as trees</a>
  <a href="#operators">3. Crossover &amp; mutation</a>
  <a href="#fitness">4. Fitness</a>
  <a href="#run">5. Run GP</a>
  <a href="#bloat">6. Bloat</a>
  <a href="#real-world">7. Real world</a>
  <a href="#quiz">8. Quiz</a>
</nav>

<h2 id="evolution">1. Evolution in a Nutshell</h2>

<p>Evolutionary computation solves problems the way nature produces well-adapted organisms. You start with a <b>population</b> of random candidate solutions, and repeat four steps for many <b>generations</b>:</p>

<div class="gpt-cycle" aria-label="The evolutionary loop">
  <div class="gpt-cycle__step"><span>1</span><b>Evaluate</b><small>Score each candidate with a <i>fitness</i> function.</small></div>
  <div class="gpt-cycle__step"><span>2</span><b>Select</b><small>Fitter candidates are more likely to become parents.</small></div>
  <div class="gpt-cycle__step"><span>3</span><b>Vary</b><small><i>Crossover</i> mixes two parents; <i>mutation</i> makes small random changes.</small></div>
  <div class="gpt-cycle__step"><span>4</span><b>Replace</b><small>The children form the next generation. Repeat!</small></div>
</div>

<p>No single step is clever. The power comes from <b>selection accumulating small improvements</b> over many generations. Try it: the demo below evolves random letters into a target phrase. Guessing the phrase at random would take longer than the age of the universe; evolution usually needs only a few dozen generations.</p>

<div class="gpt-callout"><b>Note: Demo 1 is a genetic algorithm (GA), not genetic programming.</b> Each candidate is a fixed-length <b>string of letters</b>, not a program. We use it because the evolutionary loop is easiest to see on strings. Genetic programming, from Section 2 onwards, runs the <b>same loop</b> on <b>programs</b> (trees) of varying size and shape.</div>

<div class="gpt-demo" data-demo="phrase" data-code="demo1_evolve_phrase.py">
  <div class="gpt-demo__title"><i class="fas fa-flask" aria-hidden="true"></i> Demo 1 · Evolve a phrase with a genetic algorithm (GA)</div>
  <div class="gpt-controls">
    <label>Target phrase <input type="text" data-target value="GENETIC PROGRAMMING" maxlength="40"></label>
    <label>Population <input type="range" data-range="pop" min="20" max="500" step="10" value="200"> <output data-out="pop"></output></label>
    <label>Mutation rate (%) <input type="range" data-range="mut" min="0" max="20" step="0.5" value="2"> <output data-out="mut"></output></label>
    <label>Tournament size <input type="range" data-range="tour" min="1" max="10" value="3"> <output data-out="tour"></output></label>
  </div>
  <div class="gpt-buttons">
    <button type="button" class="btn-action btn-action--primary" data-act="run">Run</button>
    <button type="button" class="btn-action" data-act="step">Step 1 generation</button>
    <button type="button" class="btn-action" data-act="reset">Reset</button>
  </div>
  <div class="gpt-split">
    <div>
      <p class="gpt-stats">Generation <b data-stat="gen"></b> · correct letters <b data-stat="best"></b></p>
      <p class="gpt-best" data-best aria-live="polite"></p>
      <p class="gpt-note">Other individuals in the population:</p>
      <ol class="gpt-top" data-top></ol>
      <p class="gpt-note">Chance of guessing the phrase at random: <b data-stat="odds"></b></p>
    </div>
    <svg class="gpt-chart" role="img" aria-label="Best fitness per generation"></svg>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Set the <b>mutation rate to 0</b>. Evolution gets stuck once the population loses the letters it needs. Mutation keeps <i>diversity</i> alive.</li>
    <li>Set it to <b>20%</b>. Good letters get destroyed as fast as they are found. Too much randomness is as bad as too little.</li>
    <li>Set the <b>tournament size to 1</b> (random parents, no selection). Progress stalls: without selection there is no evolution.</li>
  </ul>
</div>

<h2 id="trees">2. From Strings to Programs: Trees</h2>

<p>In Demo 1 each candidate was a fixed-length string: that was a <b>genetic algorithm</b>. <b>Genetic programming evolves computer programs</b> instead, and programs are naturally represented as <b>trees</b>:</p>

<ul class="gpt-points">
  <li><b>Functions</b> sit at the inner nodes: <code>+</code>, <code>−</code>, <code>×</code>, <code>÷</code> here, but they could be <code>if</code>, <code>max</code>, <code>sin</code> or any operation useful for the problem.</li>
  <li><b>Terminals</b> sit at the leaves: inputs such as <code>x</code>, and constants such as <code>1</code>, <code>2</code>, <code>0.5</code>.</li>
  <li>To <b>run</b> the program, evaluate from the leaves up: each function node combines the values of its children.</li>
</ul>

<p>Together, the function set and terminal set are GP's <b>building blocks</b>: they define what programs can possibly be evolved. Division is <b>protected</b> (dividing by zero returns 1), so that every random program can run without crashing.</p>

<div class="gpt-demo" data-demo="tree" data-code="demo2_program_trees.py">
  <div class="gpt-demo__title"><i class="fas fa-sitemap" aria-hidden="true"></i> Demo 2 · Sample a random program, step by step</div>
  <div class="demo-cols">
    <div class="demo-col">
  <div class="gpt-sets">
      <div class="gpt-set">
        <b>Function set F</b> <span class="gpt-note">(inner nodes, each takes 2 inputs)</span>
        <div><span class="gpt-sym gpt-sym--fn" data-sym="+">+</span><span class="gpt-sym gpt-sym--fn" data-sym="-">−</span><span class="gpt-sym gpt-sym--fn" data-sym="*">×</span><span class="gpt-sym gpt-sym--fn" data-sym="/">÷</span></div>
        <small>÷ is protected: dividing by (almost) zero returns 1.</small>
      </div>
      <div class="gpt-set">
        <b>Terminal set T</b> <span class="gpt-note">(leaves, take no inputs)</span>
        <div><span class="gpt-sym" data-sym="x">x</span><span class="gpt-sym" data-sym="1">1</span><span class="gpt-sym" data-sym="2">2</span><span class="gpt-sym" data-sym="3">3</span><span class="gpt-sym" data-sym="0.5">0.5</span></div>
        <small>The input <code>x</code> is chosen 60% of the time, a constant 40%.</small>
      </div>
    </div>
    <div class="gpt-controls">
      <span class="gpt-toggle"><button type="button" class="gpt-chip is-on" data-method="grow">Grow</button><button type="button" class="gpt-chip" data-method="full">Full</button></span>
      <label>Maximum depth <input type="range" data-range="depth" min="1" max="4" value="3"> <output data-out="depth"></output></label>
      <label>Input x = <input type="range" data-range="x" min="-3" max="3" step="0.5" value="1"> <output data-out="x"></output></label>
    </div>
    <div class="gpt-buttons">
      <button type="button" class="btn-action" data-act="prev">◀ Back</button>
      <button type="button" class="btn-action btn-action--primary" data-act="next">Next step ▶</button>
      <button type="button" class="btn-action" data-act="play">Play</button>
      <button type="button" class="btn-action" data-act="end">Skip to end</button>
      <button type="button" class="btn-action" data-act="new">New random program</button>
      <span class="gpt-note">Step <b data-step></b> of <b data-steps></b></span>
    </div>
    <p class="gpt-explain gpt-explain--box" data-explain aria-live="polite"></p>
    </div>
    <div class="demo-col">
  <svg class="gpt-tree" role="img" aria-label="The program tree being sampled"></svg>
    <div class="gpt-formula">Program: <code data-formula></code> &nbsp;→&nbsp; output <b data-result></b> <span class="gpt-note" data-sizes>(size <span data-stat="size"></span> nodes, depth <span data-stat="depth"></span>)</span></div>
    <p class="gpt-note">The <b class="gpt-tag-a">orange</b> node was just decided; the dashed <b>?</b> slot is the next one to fill. The symbol just picked is highlighted in the sets above.</p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> Step through a <b>Full</b> tree (every slot above the maximum depth is a function, so every branch reaches the maximum depth) and then a <b>Grow</b> tree (each slot draws a random number, so branches may stop early). GP usually starts with a mix of both, called <b>ramped half-and-half</b>, so the first generation contains programs of many shapes and sizes.
</div>

<h2 id="operators">3. Crossover and Mutation on Trees</h2>

<p>The variation operators from Demo 1 have tree versions:</p>
<ul class="gpt-points">
  <li><b>Subtree crossover</b> picks a random node in each of two parents and <b>swaps the subtrees</b> below them. Useful sub-expressions found by one program can be combined with those of another.</li>
  <li><b>Subtree mutation</b> picks a random node and <b>replaces its subtree</b> with a new random one, bringing new genetic material into the population.</li>
</ul>

<div class="gpt-demo" data-demo="ops" data-code="demo3_crossover_mutation.py">
  <div class="gpt-demo__title"><i class="fas fa-random" aria-hidden="true"></i> Demo 3 · Crossover and mutation, step by step</div>
  <div class="demo-cols">
    <div class="demo-col">
  <div class="gpt-controls">
      <span class="gpt-toggle"><button type="button" class="gpt-chip is-on" data-mode="x">Crossover</button><button type="button" class="gpt-chip" data-mode="m">Mutation</button></span>
    </div>
    <div class="gpt-buttons">
      <button type="button" class="btn-action" data-act="prev">◀ Back</button>
      <button type="button" class="btn-action btn-action--primary" data-act="next">Next step ▶</button>
      <button type="button" class="btn-action" data-act="play">Play</button>
      <button type="button" class="btn-action" data-act="end">Skip to end</button>
      <button type="button" class="btn-action" data-act="again">New random points</button>
      <button type="button" class="btn-action" data-act="new">New parents</button>
      <span class="gpt-note">Step <b data-step></b> of <b data-steps></b></span>
    </div>
    <ol class="gpt-steplist" data-steplist></ol>
    <p class="gpt-explain gpt-explain--box" data-explain aria-live="polite"></p>
    </div>
    <div class="demo-col">
  <div class="gpt-ops">
      <figure data-cell><svg class="gpt-tree" role="img" aria-label="Parent 1"></svg><figcaption></figcaption></figure>
      <figure data-cell><svg class="gpt-tree" role="img" aria-label="Parent 2 or new subtree"></svg><figcaption></figcaption></figure>
      <figure data-cell><svg class="gpt-tree" role="img" aria-label="Child 1"></svg><figcaption></figcaption></figure>
      <figure data-cell><svg class="gpt-tree" role="img" aria-label="Child 2"></svg><figcaption></figcaption></figure>
    </div>
    </div>
  </div>
</div>

<h2 id="fitness">4. Fitness: How Good Is a Program?</h2>

<p>Evolution needs a way to compare programs. A common first task for GP is <b>symbolic regression</b>: given some data points, find a formula that fits them. Here the hidden formula is <code>x² + x</code>, and we only see 21 sample points.</p>

<p>The <b>fitness</b> of a program is how far its outputs are from the data. We use the <b>root mean squared error (RMSE)</b>: run the program on every input, square each error, average them, and take the square root. Lower is better; 0 means a perfect fit.</p>

<div class="gpt-demo" data-demo="fitness" data-code="demo4_fitness.py">
  <div class="gpt-demo__title"><i class="fas fa-bullseye" aria-hidden="true"></i> Demo 4 · Score some candidate programs</div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-buttons" data-cands><span class="gpt-note">Pick a candidate:</span></div>
      <svg class="gpt-chart" role="img" aria-label="Target data, candidate program and its errors"></svg>
      <p class="gpt-big">RMSE = <b data-rmse></b> <span class="gpt-note" data-verdict></span></p>
      <p class="gpt-note">Dots are the target data. The line is the candidate's output. The red bars are its errors at each data point: the fitness summarises them in one number.</p>
    </div>
    <div class="demo-col">
      <p class="gpt-note"><b>The fitness cases.</b> Each row is one <b>fitness case</b>: an input <code>x</code> and the output <code>y</code> the program should produce. Run the program on the input, compare with the target, and square the error. Hover over a row to see its error on the chart.</p>
      <div class="gpt-cases">
        <table data-cases>
          <thead><tr><th>#</th><th>input x</th><th>target y = x² + x</th><th>program output</th><th>error (output − y)</th><th>squared error</th></tr></thead>
          <tbody></tbody>
          <tfoot></tfoot>
        </table>
      </div>
    </div>
  </div>
</div>

<p>Selection then favours programs with lower error. GP never needs to know <i>how</i> to solve the problem, only how to <b>measure</b> a solution. This is what makes it so general.</p>

<h2 id="run">5. Putting It Together: Run Genetic Programming</h2>

<p>Now everything comes together. The demo below runs a real GP algorithm in your browser:</p>
<ol class="gpt-points">
  <li>Create a random population with ramped half-and-half.</li>
  <li>Measure every program's error on the 21 data points.</li>
  <li>Choose parents by <b>tournament selection</b>: pick a few programs at random and keep the best.</li>
  <li>Make each child with one operator: crossover (80% of children), mutation (the mutation rate), or copying a parent unchanged (the rest). The best program always survives (<b>elitism</b>).</li>
  <li>Repeat until the formula is found or the generations run out.</li>
</ol>

<div class="gpt-demo" data-demo="run" data-code="demo5_gp_symbolic_regression.py">
  <div class="gpt-demo__title"><i class="fas fa-play-circle" aria-hidden="true"></i> Demo 5 · Evolve a formula (symbolic regression)</div>
  <div class="gpt-controls">
    <label>Target formula
      <select data-target-fn>
        <option value="koza" selected>x⁴ + x³ + x² + x (Koza's classic)</option>
        <option value="quad">x² + x (easy)</option>
        <option value="cubic">x³ − x</option>
        <option value="shift">2x² − 3</option>
        <option value="sine">sin(x) (not expressible exactly!)</option>
      </select>
    </label>
    <label>Population <input type="range" data-range="pop" min="50" max="1000" step="50" value="300"> <output data-out="pop"></output></label>
    <label>Generations <input type="range" data-range="gens" min="10" max="200" step="10" value="60"> <output data-out="gens"></output></label>
    <label>Tournament size <input type="range" data-range="tour" min="1" max="10" value="4"> <output data-out="tour"></output></label>
    <label>Mutation rate (%) <input type="range" data-range="mut" min="0" max="20" value="10"> <output data-out="mut"></output></label>
    <label class="gpt-check"><input type="checkbox" data-parsimony> Penalise large programs (parsimony pressure)</label>
  </div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-buttons">
        <button type="button" class="btn-action btn-action--primary" data-act="run">Run</button>
        <button type="button" class="btn-action" data-act="step">Step 1 generation</button>
        <button type="button" class="btn-action" data-act="reset">New random population</button>
      </div>
      <p class="gpt-stats">Generation <b data-stat="gen"></b> · best error <b data-stat="err"></b> · best program size <b data-stat="size"></b> · average size <b data-stat="avg"></b></p>
      <p class="gpt-solved" data-solved hidden>🎉 Perfect fit found! GP has rediscovered the target formula, although perhaps written in an unusual way.</p>
      <div class="gpt-formula">Best program: <code data-formula></code></div>
      <p class="gpt-note">The best program as a tree:</p>
      <svg class="gpt-tree" data-tree role="img" aria-label="Best program tree"></svg>
    </div>
    <div class="demo-col">
      <div class="gpt-grid3">
        <figure><svg class="gpt-chart" data-plot="fit" role="img" aria-label="Target data and the best program"></svg><figcaption>How well the best program fits the data</figcaption></figure>
        <figure><svg class="gpt-chart" data-plot="err" role="img" aria-label="Best error per generation"></svg><figcaption>Best error over generations</figcaption></figure>
        <figure><svg class="gpt-chart" data-plot="size" role="img" aria-label="Average program size per generation"></svg><figcaption>Average program size over generations</figcaption></figure>
      </div>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Press <b>Run</b> on <b>Koza's quartic</b> <code>x⁴ + x³ + x² + x</code>, the classic benchmark from John Koza's 1992 book. It is usually found within 5–15 generations. Press <i>New random population</i> and run again: every run takes a <i>different</i> path, because GP is stochastic.</li>
    <li>Try <code>x² + x</code>: it is so simple that a perfect program is sometimes already in the random first generation. Then try a <b>population of 50</b> and see how much harder the search becomes.</li>
    <li>Try <code>sin(x)</code>. With only <code>+ − × ÷</code> GP cannot write sin exactly, but it finds a good <i>approximation</i>, much like a Taylor series.</li>
    <li>Set the <b>tournament size to 1</b> again: without selection pressure, the error barely improves.</li>
  </ul>
</div>

<h2 id="bloat">6. Bloat: When Programs Grow Too Big</h2>

<p>Watch the <b>average program size</b> chart in Demo 5 during a long run (try <code>sin(x)</code> with 200 generations). Programs often keep growing even when the error stops improving. This is called <b>bloat</b>.</p>

<div class="gpt-split gpt-split--text">
  <div>
    <p>Bloat happens largely because of <b>introns</b>: pieces of code that have no effect, such as <code>(x − x)</code> or <code>× 1</code>. They protect useful code from destructive crossover, so they get selected for, and they accumulate.</p>
    <p>Bloat makes evolution slower and the results harder to read. Common remedies are depth limits (Demo 5 caps trees at depth 8), simplifying programs, and <b>parsimony pressure</b>, which adds a small penalty for size to the fitness.</p>
  </div>
  <div class="gpt-callout">
    <b>Experiment:</b> run <code>sin(x)</code> for 200 generations twice, once with <i>Penalise large programs</i> off and once on. Compare the average-size charts and the readability of the best programs.
  </div>
</div>

<p>Keeping programs small is also central to <b>explainable AI</b>: a short formula can be read and trusted by people. You can find out more on my <a href="/research/explainable-ai/">Explainable AI</a> research page.</p>

<h2 id="real-world">7. Genetic Programming in the Real World</h2>

<p>Symbolic regression is just the start. Because GP evolves <i>programs</i>, it can design <b>decision rules</b> for problems where people normally hand-craft heuristics. In my research, GP evolves rules that make real-time decisions in dynamic environments:</p>

<div class="gpt-cards">
  <div class="gpt-card"><i class="fas fa-industry" aria-hidden="true"></i><b>Job shop scheduling</b><p>Which waiting job should a machine process next? GP evolves priority rules such as <code>PT + WINQ ÷ NOR</code>, built from features like processing time (PT) and work in the next queue (WINQ).</p></div>
  <div class="gpt-card"><i class="fas fa-truck" aria-hidden="true"></i><b>Vehicle and arc routing</b><p>Which task should a vehicle serve next when demands are uncertain? GP evolves routing policies that react instantly.</p></div>
  <div class="gpt-card"><i class="fas fa-traffic-light" aria-hidden="true"></i><b>Traffic signal control</b><p>When should a light change? Evolved policies won the GP track Best Paper Award at GECCO 2024.</p></div>
  <div class="gpt-card"><i class="fas fa-cloud" aria-hidden="true"></i><b>Cloud computing</b><p>Where should tasks and containers run? GP learns scheduling heuristics for workflows in the cloud.</p></div>
</div>

<p>The recipe is the same as in Demo 5. Replace the data points with a <b>simulation</b> of the factory, fleet or network, use features of the current situation as terminals, and measure fitness by how well the rule performs in simulation. Read more on my research page, <a href="/research/genetic-programming/">Genetic Programming for Real-time Optimisation and Decision-Making</a>.</p>

<h2 id="quiz">8. Check Your Understanding</h2>

<div class="gpt-quiz" data-demo="quiz">
  <div class="gpt-q" data-q>
    <p><b>1.</b> In a GP tree, where do the inputs (such as <code>x</code>) appear?</p>
    <button type="button" class="gpt-chip" data-why="The root is usually a function that combines everything below it.">At the root</button>
    <button type="button" class="gpt-chip" data-correct data-why="Inputs and constants are terminals, which have no children, so they always sit at the leaves.">At the leaves, as terminals</button>
    <button type="button" class="gpt-chip" data-why="Inner nodes hold functions such as + or ×, which need children to work on.">At the inner nodes, as functions</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>2.</b> What happens if you switch off mutation entirely?</p>
    <button type="button" class="gpt-chip" data-why="Without new material, the population can lose the pieces it needs and get stuck. Recall Demo 1 with mutation at 0.">Evolution always becomes faster</button>
    <button type="button" class="gpt-chip" data-correct data-why="Crossover only recombines existing material. Once diversity is lost, the population can stall, as in Demo 1 with mutation at 0.">The population can lose diversity and get stuck</button>
    <button type="button" class="gpt-chip" data-why="Selection and crossover still work without mutation; the risk is losing diversity.">Nothing can ever improve</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>3.</b> Two programs both fit the data perfectly: <code>x × x + x</code> and <code>((x × x) + (x − x)) + (x ÷ 1)</code>. Which would parsimony pressure prefer?</p>
    <button type="button" class="gpt-chip" data-correct data-why="Both have zero error, so the size penalty decides: the smaller, more readable program wins.">The first, because it is smaller</button>
    <button type="button" class="gpt-chip" data-why="Parsimony pressure penalises size, so the larger program scores worse.">The second, because it has more building blocks</button>
    <button type="button" class="gpt-chip" data-why="The size penalty breaks the tie in favour of the smaller program.">Neither: they are equally fit</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>4.</b> What does GP need to be told in order to solve a problem?</p>
    <button type="button" class="gpt-chip" data-why="GP discovers the method itself; you only need to score candidate solutions.">The algorithm that solves it</button>
    <button type="button" class="gpt-chip" data-correct data-why="Give GP building blocks (functions and terminals) and a fitness measure, and evolution does the rest.">The building blocks and a way to measure how good a program is</button>
    <button type="button" class="gpt-chip" data-why="GP starts from random programs; no example solution is needed.">An example of a correct program</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
</div>

<h2 id="next">Where to Go Next</h2>

<ul class="gpt-points">
  <li><b>Read:</b> <a href="http://www.gp-field-guide.org.uk/">A Field Guide to Genetic Programming</a> by Poli, Langdon and McPhee, a free, friendly introduction.</li>
  <li><b>Code:</b> try GP in Python with <a href="https://deap.readthedocs.io/en/master/">DEAP</a> or <a href="http://gplearn.readthedocs.io/en/stable/">gplearn</a>, or in Java with <a href="https://cs.gmu.edu/~eclab/projects/ecj/">ECJ</a>.</li>
  <li><b>More tutorials:</b> <a href="/tutorials/gp-jss-tutorial/">Genetic Programming for Job Shop Scheduling</a> uses GP to learn dispatching rules, <a href="/tutorials/xgp-tutorial/">Explainable AI by Genetic Programming</a> shows how to keep evolved programs small and readable, and <a href="/tutorials/jss-tutorial/">Job Shop Scheduling</a> introduces the scheduling problem itself.</li>
  <li><b>The bigger picture:</b> <a href="/tutorials/emlco-tutorial/">Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation</a> shows how GP, neural networks and large language models learn heuristics for hard optimisation problems.</li>
  <li><b>Explore my code:</b> <a href="https://github.com/meiyi1986/GPJSS">GPJSS</a> evolves job shop scheduling rules, and my <a href="https://github.com/meiyi1986/tutorials">Jupyter tutorials</a> cover more AI and optimisation topics. See all my <a href="/resources/">resources</a>.</li>
  <li><b>Go deeper:</b> our book <a href="https://doi.org/10.1007/978-981-16-4859-5">Genetic Programming for Production Scheduling</a> (Springer, 2021) and survey <a href="https://doi.org/10.1109/TEVC.2022.3225509">Explainable Artificial Intelligence by Genetic Programming</a> (IEEE TEVC).</li>
</ul>

<nav class="action-row" aria-label="More">
  <a class="btn-action btn-action--primary" href="/research/genetic-programming/"><i class="fas fa-bolt" aria-hidden="true"></i> GP research theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
  <a class="btn-action" href="/resources/"><i class="fas fa-toolbox" aria-hidden="true"></i> Resources</a>
</nav>

<script src="/assets/js/tutorial-common.js?v={{ site.time | date: '%s' }}" defer></script>
<script src="/assets/js/gp-tutorial.js?v={{ site.time | date: '%s' }}" defer></script>
