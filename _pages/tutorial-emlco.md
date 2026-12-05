---
layout: tutorial
title: "Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation: An Interactive Tutorial"
permalink: /tutorials/emlco-tutorial/
excerpt: "A hands-on introduction to how evolutionary computation and machine learning work together to solve combinatorial optimisation problems, from learning heuristics with genetic programming to neural solvers and large language models, with interactive demos you can run in your browser."
author_profile: false
redirect_from:
  - /emlco-tutorial/
header:
  image: "https://meiyi1986.github.io/images/tutorials/tutorial-emlco.png"
---

<p class="theme-lead" data-code-base="/assets/code/tutorial-emlco/">Delivery routes, factory schedules, cloud resource allocation: many of the hardest decisions in industry are <b>combinatorial optimisation</b> problems. For decades they were tackled with hand-designed algorithms. Today, <b>evolutionary computation (EC)</b> and <b>machine learning (ML)</b> increasingly work together: evolution can <b>learn</b> new heuristics, and learning can make evolutionary and other search methods smarter. This tutorial is a gentle, hands-on introduction for newcomers to all three fields. Every demo runs real computations in your browser, and every demo has a <b>Show Python code</b> button with a complete program you can copy and run.</p>

<div class="gpt-callout"><b>Based on our GECCO 2026 tutorial.</b> This page follows the structure of the tutorial <i>Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation</i> by Yi Mei and Günther Raidl <cite class="eml-cite">[<a href="https://doi.org/10.1145/3795101.3807746">Mei &amp; Raidl, 2026</a>, GECCO '26 Companion]</cite>, and extends it with work published since, in particular on large language models, neural solvers and their generalisation.</div>

<section class="home-stats page-highlights" aria-label="About this tutorial">
  <div class="home-stat"><span class="home-stat__value">~60 min</span><span class="home-stat__label">reading and playing time</span></div>
  <div class="home-stat"><span class="home-stat__value">9</span><span class="home-stat__label">interactive demos</span></div>
  <div class="home-stat"><span class="home-stat__value">Python</span><span class="home-stat__label">code for every demo, ready to copy and run</span></div>
  <div class="home-stat"><span class="home-stat__value">Beginner</span><span class="home-stat__label">no EC, ML or optimisation background needed</span></div>
</section>

<nav class="pub-jump" aria-label="Tutorial sections">
  <a href="#intro">1. Introduction</a>
  <a href="#ec-learn">2. GP learns construction</a>
  <a href="#gls">3. GP learns local search</a>
  <a href="#llm">4. LLMs as GP operators</a>
  <a href="#ml-aid">5. ML configures EC solvers</a>
  <a href="#ml-search">6. ML guides the search</a>
  <a href="#neural">7. Beyond EC</a>
  <a href="#challenges">8. Challenges</a>
  <a href="#quiz">9. Quiz</a>
</nav>

<h2 id="intro">1. Introduction</h2>

<h3 id="co">1.1 Combinatorial optimisation in a nutshell</h3>

<div class="demo-cols">
<div class="demo-col">
<p>A <b>combinatorial optimisation problem (COP)</b> asks for the best choice among a finite but astronomically large set of possibilities. The classic example is the <b>travelling salesman problem (TSP)</b>: visit every city once and return home, travelling the shortest total distance. Variants of it, and its cousins, appear everywhere: vehicle routing in logistics, scheduling in manufacturing and cloud computing, cutting and packing, and sequence analysis in bioinformatics.</p>
<p>Most interesting COPs are <b>NP-hard</b>: no known algorithm solves every instance quickly, and the number of candidate solutions explodes. Three families of methods are used:</p>
<ul class="gpt-points">
  <li><b>Exact methods</b> (branch and bound, dynamic programming, integer programming) guarantee optimality but can take exponential time.</li>
  <li><b>Constructive heuristics</b> build one solution step by step with a simple rule, such as <i>go to the nearest unvisited city</i>. They are fast, but rarely optimal.</li>
  <li><b>Metaheuristics</b> (local search, evolutionary algorithms, ant colony optimisation…) improve solutions iteratively and give good solutions in reasonable time, without guarantees.</li>
</ul>
</div>
<div class="demo-col">
<figure class="gjs-fig eml-diag">
<svg viewBox="0 0 470 232" class="gjs-svg" role="img" aria-label="Three families of methods for combinatorial optimisation, trading solution quality against speed">
  <defs><marker id="emA1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <text x="10" y="16" class="gjs-t gjs-b">Three families of methods</text>
  <line x1="40" y1="190" x2="455" y2="190" class="gjs-axis" marker-end="url(#emA1)"/><text x="455" y="208" text-anchor="end" class="gjs-t gjs-xs">faster</text>
  <line x1="40" y1="190" x2="40" y2="34" class="gjs-axis" marker-end="url(#emA1)"/><text x="46" y="40" class="gjs-t gjs-xs">better solutions</text>
  <rect x="58" y="52" width="140" height="40" rx="6" class="gjs-mc"/><text x="128" y="68" text-anchor="middle" class="gjs-t gjs-b">Exact methods</text><text x="128" y="84" text-anchor="middle" class="gjs-t gjs-xs">optimal, may be very slow</text>
  <rect x="282" y="138" width="176" height="40" rx="6" class="gjs-mc gjs-mc--idle"/><text x="370" y="154" text-anchor="middle" class="gjs-t gjs-b">Constructive heuristics</text><text x="370" y="170" text-anchor="middle" class="gjs-t gjs-xs">instant, often far from optimal</text>
  <rect x="176" y="94" width="176" height="40" rx="6" class="gjs-mc gjs-mc--idle"/><text x="264" y="110" text-anchor="middle" class="gjs-t gjs-b">Metaheuristics</text><text x="264" y="126" text-anchor="middle" class="gjs-t gjs-xs">good solutions, no guarantee</text>
  <line x1="10" y1="214" x2="460" y2="214" class="gjs-sep"/>
  <text x="10" y="230" class="gjs-t gjs-xs">Learning can improve all three; this tutorial focuses on heuristics and metaheuristics.</text>
</svg>
<figcaption>The trade-off between solution quality and computation time.</figcaption>
</figure>
</div>
</div>

<div class="gpt-demo" data-demo="tsp" data-code="emlco1_tsp_basics.py">
  <div class="gpt-demo__title"><i class="fas fa-route" aria-hidden="true"></i> Demo 1 · The TSP playground</div>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Pick an instance.</b> The <b>Cities</b> slider sets the number of cities (6 to 12); <b>New instance</b> draws new random cities.</li>
    <li><b>Build your own tour.</b> Click the cities on the map one at a time, starting from city 0 (highlighted). After the last city the tour closes itself and its length appears in the table. Press <b>Build my own tour</b> to start again.</li>
    <li><b>Compare with algorithms.</b> Press <b>Nearest neighbour</b>, <b>+ 2-opt local search</b> and <b>Optimal tour</b>. Each one draws its tour on the map, explains how it works in the box, and adds its length and its gap to the optimal tour to the table.</li>
    <li><b>Count the tours.</b> The note under the table shows how many different tours exist for this number of cities.</li>
  </ol></div>
  <div class="gpt-controls">
    <label>Cities <input type="range" data-range="n" min="6" max="12" value="9"> <output data-out="n"></output></label>
    <button type="button" class="btn-action" data-act="new">New instance</button>
  </div>
  <div class="demo-cols">
    <div class="demo-col">
      <figure class="eml-fig"><svg class="eml-map eml-map--l" data-map viewBox="0 0 324 324" role="img" aria-label="The cities and a tour"></svg><figcaption>The cities (city 0, the start, in amber) and the current tour: the one you are building, or the last method's.</figcaption></figure>
    </div>
    <div class="demo-col">
      <div class="gpt-buttons">
        <button type="button" class="btn-action" data-act="mine">Build my own tour</button>
        <button type="button" class="btn-action" data-act="nn">Nearest neighbour</button>
        <button type="button" class="btn-action" data-act="two">+ 2-opt local search</button>
        <button type="button" class="btn-action" data-act="opt">Optimal tour</button>
      </div>
      <p class="gpt-explain gpt-explain--box" data-msg>Click the cities in order, starting from city 0 (highlighted), to build your own tour.</p>
      <p class="eml-tcap">Tour length of each method and its gap to the optimal tour (– = not run yet).</p>
      <div class="gjs-scroll" data-table></div>
      <p class="gpt-note" data-count></p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> build a tour by hand, then press the three method buttons. Nearest neighbour is quick but typically 10–25% longer than optimal; a few 2-opt moves close most of that gap. Now move the slider to 12 cities and watch the number of possible tours: exact methods soon become hopeless, which is why heuristics, and learning better heuristics, matter.
</div>

<h3 id="learning">1.2 Learning meets optimisation</h3>

<p>The machine learning boom has reached combinatorial optimisation too. But the idea of <b>learning while searching</b> is not new: many classical metaheuristics already adapt themselves to the problem at hand.</p>

<div class="gpt-cards eml-cards">
  <div class="gpt-card"><b>Self-adaptive evolution strategies</b><p>Mutation strengths are encoded in each individual and evolve along with the solution. <cite class="eml-cite">[<a href="https://doi.org/10.1023/A:1015059928466" title="Evolution strategies: a comprehensive introduction — Natural Computing">Beyer &amp; Schwefel, 2002</a>, Natural Computing]</cite></p></div>
  <div class="gpt-card"><b>Reactive tabu search</b><p>The tabu tenure grows when the search revisits solutions and shrinks otherwise <cite class="eml-cite">[<a href="https://doi.org/10.1287/ijoc.6.2.126" title="The reactive tabu search — ORSA Journal on Computing">Battiti &amp; Tecchiolli, 1994</a>, ORSA Journal on Computing]</cite>; GP can even evolve such self-adaptive rules. <cite class="eml-cite">[<a href="https://doi.org/10.1145/2739482.2764896" title="Evolving self-adaptive tabu search algorithm for storage location assignment problems — GECCO">Xie et al., 2015</a>, GECCO]</cite></p></div>
  <div class="gpt-card"><b>Guided local search</b><p>Penalties on solution features (such as long edges) are learned to escape local optima. <cite class="eml-cite">[<a href="https://doi.org/10.1016/S0377-2217(98)00099-X" title="Guided local search and its application to the traveling salesman problem — EJOR">Voudouris &amp; Tsang, 1999</a>, EJOR]</cite></p></div>
  <div class="gpt-card"><b>Adaptive large neighbourhood search</b><p>Destroy and repair operators are chosen with probabilities that follow their past success. <cite class="eml-cite">[<a href="https://doi.org/10.1287/trsc.1050.0135" title="An adaptive large neighborhood search heuristic for the pickup and delivery problem with time windows — Transportation Science">Ropke &amp; Pisinger, 2006</a>, Transportation Science]</cite></p></div>
  <div class="gpt-card"><b>Hyper-heuristics</b><p>Methods that select or generate heuristics, rather than solutions. <cite class="eml-cite">[<a href="https://doi.org/10.1057/jors.2013.71" title="Hyper-heuristics: a survey of the state of the art — JORS">Burke et al., 2013</a>, JORS]</cite></p></div>
  <div class="gpt-card"><b>Ant colony optimisation</b><p>Pheromone trails accumulate a memory of good solution components. <cite class="eml-cite">[<a href="https://doi.org/10.1109/4235.585892" title="Ant colony system: a cooperative learning approach to the traveling salesman problem — IEEE TEVC">Dorigo &amp; Gambardella, 1997</a>, IEEE TEVC]</cite></p></div>
</div>

<p><b>Ant colony optimisation (ACO)</b> is a good first example of learning inside search. Artificial ants build tours city by city, preferring short edges (heuristic information, weighted by β) and edges with strong <b>pheromone</b> (learned experience, weighted by α). After each iteration, pheromone evaporates everywhere (rate ρ) and is reinforced on the edges of good tours. Over time, the colony "learns" which edges belong in good solutions. The rule that combines pheromone and distance is itself designed by hand, and GP can learn it instead <cite class="eml-cite">[<a href="https://doi.org/10.1007/s12293-025-00435-9" title="Automated design of state transition rules in ant colony optimization by genetic programming: a comprehensive investigation — Memetic Computing">Lin et al., 2025</a>, Memetic Computing]</cite>, with the recipe of <a href="#ec-learn">Section 2</a>.</p>

<div class="gpt-demo" data-demo="aco" data-code="emlco2_aco.py">
  <div class="gpt-demo__title"><i class="fas fa-bug" aria-hidden="true"></i> Demo 2 · Ant colony optimisation learns pheromone trails</div>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Set the parameters</b> before you run: <b>α</b> (how strongly ants follow pheromone), <b>β</b> (how strongly they prefer short edges) and <b>ρ</b> (how fast pheromone evaporates). Changes take effect at the next run.</li>
    <li>Press <b>Run 100 iterations</b> (press it again to stop). In each iteration, 20 ants build tours and the pheromone is updated.</li>
    <li><b>Map:</b> amber lines show the pheromone (thicker means more); the dark line is the best tour so far.</li>
    <li><b>Chart:</b> the best tour so far, the best tour of each iteration, and the nearest-neighbour tour (dashed) for reference. The text above the chart gives the numbers.</li>
    <li><b>New instance</b> draws 30 new cities.</li>
  </ol></div>
  <div class="gpt-controls">
    <label>Pheromone weight α <input type="range" data-range="alpha" min="0" max="3" step="0.5" value="1"> <output data-out="alpha"></output></label>
    <label>Distance weight β <input type="range" data-range="beta" min="0" max="5" step="0.5" value="3"> <output data-out="beta"></output></label>
    <label>Evaporation ρ <input type="range" data-range="rho" min="0.02" max="0.5" step="0.02" value="0.1"> <output data-out="rho"></output></label>
    <span class="eml-btns"><button type="button" class="btn-action btn-action--primary" data-act="run">Run 100 iterations</button>
    <button type="button" class="btn-action" data-act="new">New instance</button></span>
  </div>
  <p class="gpt-stats" data-status></p>
  <div class="eml-aco-grid">
    <figure class="eml-fig"><svg class="eml-map" data-map viewBox="0 0 324 346" role="img" aria-label="Pheromone trails and the best tour"></svg><figcaption>Pheromone on each edge (thicker = more) and the best tour so far, on 30 cities with 20 ants per iteration.</figcaption></figure>
    <figure class="eml-fig"><svg class="gpt-chart" data-plot viewBox="0 0 520 346" role="img" aria-label="Tour length per iteration"></svg><figcaption>Tour length per iteration of the colony, with the nearest-neighbour tour for reference.</figcaption></figure>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> run with the defaults and watch the pheromone concentrate on a few edges. Then set α = 0 (no learning from experience): ants only follow distances, and results are clearly worse. Set β = 0 instead (no distance information): the colony struggles to start learning at all. Both ingredients matter.
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> averaged over 20 runs on each of three 30-city instances, the full ACO reached 0.88 of the nearest-neighbour tour length, versus 0.94 with α = 0 and 1.07 with β = 0. These numbers come from a simple ACO variant, a few instances and fixed parameters; other variants (such as MAX–MIN Ant System) and settings behave differently.</p>

<div class="demo-cols">
<div class="demo-col">
<p><b>Reinforcement learning (RL)</b>, a branch of ML, makes this idea explicit. An <b>agent</b> interacts with an <b>environment</b>: in each state it takes an action, receives a reward and moves to a new state, a <b>Markov decision process</b>. It learns a <b>policy</b> that maximises the total reward. Building a TSP tour city by city is exactly such a sequence of decisions, which is why RL appears throughout this tutorial.</p>
</div>
<div class="demo-col">
<figure class="gjs-fig eml-diag">
<svg viewBox="0 0 470 240" class="gjs-svg" role="img" aria-label="Reinforcement learning: an agent observes a state, takes an action and receives a reward from the environment">
  <defs><marker id="emA2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <text x="10" y="16" class="gjs-t gjs-b">Reinforcement learning</text>
  <rect x="150" y="36" width="170" height="44" rx="6" class="gjs-mc gjs-mc--idle"/><text x="235" y="54" text-anchor="middle" class="gjs-t gjs-b">Agent (policy)</text><text x="235" y="70" text-anchor="middle" class="gjs-t gjs-xs">e.g. a neural network</text>
  <rect x="150" y="140" width="170" height="44" rx="6" class="gjs-mc"/><text x="235" y="158" text-anchor="middle" class="gjs-t gjs-b">Environment</text><text x="235" y="174" text-anchor="middle" class="gjs-t gjs-xs">e.g. a partial TSP tour</text>
  <path d="M322,58 C410,58 410,162 324,162" class="gjs-arrow" marker-end="url(#emA2)"/><text x="400" y="104" class="gjs-t gjs-xs">action:</text><text x="400" y="118" class="gjs-t gjs-xs">next city</text>
  <path d="M148,162 C60,162 60,58 146,58" class="gjs-arrow" marker-end="url(#emA2)"/><text x="12" y="104" class="gjs-t gjs-xs">new state,</text><text x="12" y="118" class="gjs-t gjs-xs">reward</text>
  <line x1="10" y1="202" x2="460" y2="202" class="gjs-sep"/>
  <text x="10" y="220" class="gjs-t gjs-xs">Reward for a tour: for example, minus its length, received when the tour is complete.</text>
</svg>
<figcaption>The reinforcement learning loop.</figcaption>
</figure>
</div>
</div>

<div class="eml-further">
  <p class="eml-further__title"><i class="fas fa-book-open" aria-hidden="true"></i> <b>Surveys to go deeper</b></p>
  <ul>
    <li><span class="eml-ref"><span class="eml-ref__au">Bengio, Lodi &amp; Prouvost</span> (2021). <a href="https://doi.org/10.1016/j.ejor.2020.07.063">Machine learning for combinatorial optimization: a methodological tour d'horizon</a>. <i>EJOR</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Talbi</span> (2021). <a href="https://doi.org/10.1145/3459664">Machine learning into metaheuristics: a survey and taxonomy</a>. <i>ACM Computing Surveys</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Karimi-Mamaghan et al.</span> (2022). <a href="https://doi.org/10.1016/j.ejor.2021.04.032">Machine learning at the service of meta-heuristics for solving combinatorial optimization problems: a state-of-the-art</a>. <i>EJOR</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Mazyavkina et al.</span> (2021). <a href="https://doi.org/10.1016/j.cor.2021.105400">Reinforcement learning for combinatorial optimization: a survey</a>. <i>Computers &amp; Operations Research</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Zhang, Mei, Nguyen &amp; Zhang</span> (2024). <a href="https://doi.org/10.1109/TEVC.2023.3255246">Survey on genetic programming and machine learning techniques for heuristic design in job shop scheduling</a>. <i>IEEE TEVC</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Burke et al.</span> (2013). <a href="https://doi.org/10.1057/jors.2013.71">Hyper-heuristics: a survey of the state of the art</a>. <i>Journal of the Operational Research Society</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Branke, Nguyen, Pickardt &amp; Zhang</span> (2016). <a href="https://doi.org/10.1109/TEVC.2015.2429314">Automated design of production scheduling heuristics: a review</a>. <i>IEEE TEVC</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Nguyen, Mei &amp; Zhang</span> (2017). <a href="https://doi.org/10.1007/s40747-017-0036-x">Genetic programming for production scheduling: a survey with a unified framework</a>. <i>Complex &amp; Intelligent Systems</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Xu, Mei, Zhang &amp; Zhang</span> (2025). <a href="https://doi.org/10.1007/s10462-024-11059-9">Learn to optimise for job shop scheduling: a survey with comparison between genetic programming and reinforcement learning</a>. <i>Artificial Intelligence Review</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Pei, Mei, Liu, Zhang &amp; Yao</span> (2025). <a href="https://doi.org/10.1109/TAI.2025.3545792">Adaptive operator selection for meta-heuristics: a survey</a>. <i>IEEE Transactions on Artificial Intelligence</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Mei, Chen, Lensen, Xue &amp; Zhang</span> (2023). <a href="https://doi.org/10.1109/TEVC.2022.3225509">Explainable artificial intelligence by genetic programming: a survey</a>. <i>IEEE TEVC</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Wu et al.</span> (2025). <a href="https://doi.org/10.1109/TEVC.2024.3506731">Evolutionary computation in the era of large language model: survey and roadmap</a>. <i>IEEE TEVC</i>.</span></li>
    <li><span class="eml-ref"><span class="eml-ref__au">Liu et al.</span> (2024). <a href="https://doi.org/10.48550/arXiv.2410.14716">A systematic survey on large language models for algorithm design</a>. arXiv.</span></li>
  </ul>
</div>

<h3 id="structure">1.3 How this tutorial is organised</h3>

<p>The tutorial follows <b>two complementary directions</b>, each with its own family of sections. In the first, EC is the <b>learner</b>: it learns heuristics that solve combinatorial optimisation problems. In the second, ML is the <b>helper</b>: it makes EC solvers better.</p>

<div class="eml-roadmap">
  <div class="eml-roadmap__group eml-roadmap__group--ec">
    <p class="eml-roadmap__head"><b>EC for learning CO heuristics</b><span>Evolution searches a space of heuristics, both <b>constructive</b> (build a solution step by step) and <b>improvement</b> (repeatedly change a solution), and keeps those that work best on training instances.</span></p>
    <a class="eml-road" href="#ec-learn"><span class="eml-road__num">2</span><span class="eml-road__body"><span class="eml-road__title"><i class="fas fa-dna" aria-hidden="true"></i> GP learns a construction heuristic</span><span class="eml-road__text">GP evolves the rule that picks the next city when building a tour, and the design choices that make this work.</span><span class="eml-road__demo">Demo 3</span></span></a>
    <a class="eml-road" href="#gls"><span class="eml-road__num">3</span><span class="eml-road__body"><span class="eml-road__title"><i class="fas fa-redo" aria-hidden="true"></i> GP learns an improvement heuristic</span><span class="eml-road__text">GP evolves the utility function that tells guided local search which edge to penalise next.</span><span class="eml-road__demo">Demo 4</span></span></a>
    <a class="eml-road" href="#llm"><span class="eml-road__num">4</span><span class="eml-road__body"><span class="eml-road__title"><i class="fas fa-robot" aria-hidden="true"></i> LLMs replace the genetic operators</span><span class="eml-road__text">The same evolutionary loop, but a large language model writes the offspring code instead of GP's crossover and mutation.</span><span class="eml-road__demo">Demo 5</span></span></a>
  </div>
  <div class="eml-roadmap__group eml-roadmap__group--ml">
    <p class="eml-roadmap__head"><b>ML for improving EC solvers for CO</b><span>EC solvers are mostly <b>improvement</b> (search) heuristics that refine solutions over many iterations. ML helps them choose how to search.</span></p>
    <a class="eml-road" href="#ml-aid"><span class="eml-road__num">5</span><span class="eml-road__body"><span class="eml-road__title"><i class="fas fa-sliders-h" aria-hidden="true"></i> ML selects, composes and configures EC solvers</span><span class="eml-road__text">At the algorithm level: which algorithm, which operators and which parameter values, learned offline or during a run.</span><span class="eml-road__demo">Demo 6</span></span></a>
    <a class="eml-road" href="#ml-search"><span class="eml-road__num">6</span><span class="eml-road__body"><span class="eml-road__title"><i class="fas fa-compass" aria-hidden="true"></i> ML guides the search inside EC solvers</span><span class="eml-road__text">Inside a run: learned models tell the solver which components look promising, which part of a solution to change, and which new solutions to try.</span><span class="eml-road__demo">Demos 7–9</span></span></a>
  </div>
</div>

<p class="eml-roadmap__foot"><a href="#neural"><b>Section 7</b></a> then looks beyond EC, at end-to-end neural solvers and learning inside tree search and exact solvers, the main alternatives to compare against. <a href="#challenges"><b>Section 8</b></a> sums up the open challenges, and <a href="#quiz"><b>Section 9</b></a> checks your understanding. Demos 1 and 2 above (TSP and ant colony optimisation) give the background for all of them.</p>

<h2 id="ec-learn">2. Genetic Programming Learns a Construction Heuristic</h2>

<p>Learning for combinatorial optimisation can target two things: learning to <b>construct</b> (good initial) solutions, and learning to <b>search</b> the solution space (to improve solutions). It can use two kinds of signal: <b>supervised learning</b> imitates optimal solutions or decisions collected on training instances, which requires solving them first; <b>reinforcement learning</b> needs no solutions, only a way to score the solutions the learned policy produces. Neural networks trained in these ways are discussed in <a href="#neural">Section 7</a>.</p>

<p>EC offers a third route, which has much in common with RL but searches over <b>programs</b> instead of network weights. The two have been compared directly on dynamic scheduling: GP gives smaller, more interpretable rules that generalise well, while deep RL can use richer state information <cite class="eml-cite">[<a href="https://doi.org/10.1109/MCI.2024.3363970" title="Genetic programming and reinforcement learning on learning heuristics for dynamic scheduling: a preliminary comparison — IEEE CIM">Xu et al., 2024</a>, IEEE CIM; <a href="https://doi.org/10.1007/s10462-024-11059-9" title="Learn to optimise for job shop scheduling: a survey with comparison between genetic programming and reinforcement learning — Artificial Intelligence Review">Xu et al., 2025</a>, Artificial Intelligence Review]</cite>. They can also be combined, for example with GP learning the actions that a deep RL agent chooses between <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2024.3395699" title="Niching genetic programming to learn actions for deep reinforcement learning in dynamic flexible scheduling — IEEE TEVC">Xu et al., 2026</a>, IEEE TEVC]</cite>. In the literature, heuristics learned by GP are known as <b>GP hyper-heuristics</b>. To use EC to learn a heuristic, we must:</p>
<ol class="gpt-steplist">
  <li><b>Define a space of heuristics:</b> a <b>framework</b> (an algorithm template that takes an instance and returns a solution) with one or more components left open, and a <b>representation</b> for those components (for example, GP trees built from problem features).</li>
  <li><b>Define how to evaluate a heuristic:</b> <b>training instances</b> and a <b>performance measure</b> (solution quality, run time, interpretability…). The evaluation is a black box: noisy, non-differentiable and discrete.</li>
  <li><b>Search the space with EC</b>, which handles black-box, non-differentiable and multi-objective problems naturally.</li>
</ol>

<figure class="gjs-fig eml-diag eml-diag--wide">
<svg viewBox="0 0 900 282" class="gjs-svg" role="img" aria-label="Evolutionary computation searches the space of heuristics that plug into a framework, which turns instances into solutions">
  <defs><marker id="emA3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <rect x="8" y="8" width="606" height="190" rx="10" class="gjs-zone"/><text x="22" y="30" class="gjs-t gjs-b gjs-teal">Framework (designed by hand)</text>
  <rect x="28" y="62" width="130" height="50" rx="6" class="gjs-mc"/><text x="93" y="83" text-anchor="middle" class="gjs-t gjs-b">Instance</text><text x="93" y="100" text-anchor="middle" class="gjs-t gjs-xs">e.g. 30 cities</text>
  <rect x="196" y="44" width="240" height="106" rx="8" class="gjs-mc"/><text x="316" y="64" text-anchor="middle" class="gjs-t gjs-b">Algorithm template</text><text x="316" y="82" text-anchor="middle" class="gjs-t gjs-xs">start at a city; repeatedly append</text><text x="316" y="97" text-anchor="middle" class="gjs-t gjs-xs">the next city until all are visited</text>
  <rect x="236" y="122" width="160" height="50" rx="6" class="gjs-mc gjs-mc--idle"/><text x="316" y="143" text-anchor="middle" class="gjs-t gjs-b">Heuristic slot</text><text x="316" y="160" text-anchor="middle" class="gjs-t gjs-xs">"which city next?"</text>
  <rect x="474" y="62" width="124" height="50" rx="6" class="gjs-mc"/><text x="536" y="83" text-anchor="middle" class="gjs-t gjs-b">Solution</text><text x="536" y="100" text-anchor="middle" class="gjs-t gjs-xs">a complete tour</text>
  <path d="M160,87 L192,87" class="gjs-arrow" marker-end="url(#emA3)"/><path d="M438,87 L470,87" class="gjs-arrow" marker-end="url(#emA3)"/>
  <rect x="648" y="44" width="244" height="106" rx="8" class="gjs-mc"/><text x="770" y="66" text-anchor="middle" class="gjs-t gjs-b">Evolutionary search</text><text x="770" y="86" text-anchor="middle" class="gjs-t gjs-xs">population of candidate heuristics;</text><text x="770" y="102" text-anchor="middle" class="gjs-t gjs-xs">selection, crossover, mutation;</text><text x="770" y="118" text-anchor="middle" class="gjs-t gjs-xs">fitness = quality on training</text><text x="770" y="134" text-anchor="middle" class="gjs-t gjs-xs">instances</text>
  <path d="M600,87 L644,87" class="gjs-arrow gjs-arrow--dash" marker-end="url(#emA3)"/><text x="624" y="77" text-anchor="middle" class="gjs-t gjs-xs gjs-halo">quality</text>
  <path d="M770,152 L770,222 L316,222 L316,176" class="gjs-arrow" marker-end="url(#emA3)"/><text x="543" y="214" text-anchor="middle" class="gjs-t gjs-xs">plugs in each candidate heuristic</text>
  <line x1="10" y1="246" x2="890" y2="246" class="gjs-sep"/>
  <text x="10" y="268" class="gjs-t gjs-xs">The framework encodes human design knowledge; evolution fills in the component that is hardest to design by hand.</text>
</svg>
<figcaption>EC to learn combinatorial optimisation heuristics: the search plugs each candidate into the slot, and the solutions it produces score that candidate.</figcaption>
</figure>

<p>EC can learn both constructive and improvement heuristics. Two examples from the GECCO tutorial, one of each kind:</p>
<ul class="gpt-points">
  <li><b>Constructing TSP tours.</b> The framework starts with an empty tour and repeatedly appends an unvisited city until all are visited. The learned component decides <i>which city next</i>, as in the RL approach S2V-DQN <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1704.01665" title="Learning combinatorial optimization algorithms over graphs">Dai et al., 2017</a>, NeurIPS]</cite>.</li>
  <li><b>Guided local search for large vehicle routing problems.</b> The framework is guided local search, which repeatedly penalises the edge with the highest <i>utility</i> to escape local optima; GP learns the utility function in <b>GPGLS</b> <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-031-70055-2_3" title="GPGLS: genetic programming guided local search for large-scale vehicle routing problems">Liu et al., 2024</a>, PPSN]</cite>, extended with adaptive curriculum learning <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-032-23604-3_7" title="Adaptive curriculum learning in genetic programming-guided local search for large-scale vehicle routing problems">Liu et al., 2026</a>, EvoStar, Best Student Paper]</cite>. <a href="#gls">Section 3</a> builds a small version of this idea for the TSP.</li>
</ul>

<h3 id="gp-tsp">2.1 Example: GP learns a TSP construction heuristic</h3>

<p><b>Genetic programming (GP)</b> is the main EC technique for this. It evolves computer programs, usually represented as trees whose leaves are <b>terminals</b> (features and constants) and internal nodes are <b>functions</b> (+, −, ×, max…), using selection, subtree crossover and subtree mutation. (New to GP? See the <a href="/tutorials/gp-tutorial/">Genetic Programming tutorial</a>; for a full example on dynamic scheduling, see the <a href="/tutorials/gp-jss-tutorial/">GP for Job Shop Scheduling tutorial</a>.)</p>

<p>Let's make the TSP example real. The framework builds a tour from city 0. At each step it computes a <b>priority</b> for every unvisited city using five features, and moves to the city with the <b>smallest</b> priority:</p>
<div class="gjs-terms eml-feats">
  <div class="gjs-termgroup"><b>Features (terminals)</b><dl><dt>D</dt><dd>distance from the current city to the candidate</dd><dt>DS</dt><dd>distance from the candidate back to the start</dd><dt>NN</dt><dd>distance from the candidate to its nearest other unvisited city</dd><dt>AVG</dt><dd>average distance from the candidate to the other unvisited cities</dd><dt>R</dt><dd>fraction of cities still unvisited</dd></dl></div>
  <div class="gjs-termgroup gjs-termgroup--fn"><b>Functions</b><dl><dt>+ − × ÷</dt><dd>arithmetic (protected ÷: dividing by zero returns 1)</dd><dt>max, min</dt><dd>conditional choices: the larger or smaller of two values</dd></dl></div>
</div>
<h4 id="gp-fitness">Fitness: how good is a heuristic?</h4>
<p>In most evolutionary algorithms, each individual <b>is a solution</b>, such as one tour, and its fitness is simply its length. In a GP <b>hyper-heuristic</b>, each individual is a <b>rule for building solutions</b>. A rule has no length of its own: to find out how good it is, we have to <b>use it</b> and look at the tours it builds, just as a chess strategy is judged by the games it wins. GP evaluates each candidate tree in four steps, shown below with a running example: the tree <code>priority = D − AVG</code>. It likes cities that are close (small D), but subtracts their average distance to the other unvisited cities (AVG), so a city far from all the others gets a lower, better priority.</p>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 1</span> <b>Plug it in</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">Put the tree into the priority slot of the framework. Together they form a complete construction heuristic: at each step, compute the tree's priority for every unvisited city and move to the smallest.</p>
      <p><b>Example.</b> On training instance 2, the tour has gone 0 → 11 → 10 and must choose the next city. Two candidates are closest:</p>
      <ul class="eml-ex__list">
            <li><span class="eml-ex__key eml-ex__key--nn"></span><b>City 12</b>: D = 0.13, AVG = 0.48, priority = −0.35. It is the closest, so nearest neighbour goes here.</li>
            <li><span class="eml-ex__key eml-ex__key--ev"></span><b>City 16</b>: D = 0.15, AVG = 0.59, priority = <b>−0.43</b>. Slightly further, but far from the other unvisited cities (the long grey lines), so its priority is smaller and <code>D − AVG</code> goes here.</li>
          </ul>
      <p>Picking up this outlying city now avoids a long detour to fetch it later.</p>
    </div>
    <figure class="eml-fig eml-ex__fig"><svg class="eml-map eml-vx-map" viewBox="0 0 324 324" role="img" aria-label="One decision on training instance 2: from city 10, nearest neighbour picks city 12 and D minus AVG picks city 16"><rect x="1" y="1" width="322" height="322" rx="8" class="eml-map-bg"/><line x1="100.5" y1="271.6" x2="310.4" y2="32.6" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="193.9" y2="68.0" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="245.3" y2="175.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="95.6" y2="185.8" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="47.4" y2="197.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="217.1" y2="142.0" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="209.7" y2="200.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="206.6" y2="17.6" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="83.9" y2="49.5" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="127.8" y2="238.6" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="20.4" y2="169.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="196.8" y2="56.8" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="120.4" y2="157.8" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="73.2" y2="88.2" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="124.2" y2="180.1" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="299.3" y2="244.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="278.0" y2="87.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="220.2" y2="124.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="290.7" y2="97.1" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="209.1" y2="142.2" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="49.5" y2="165.3" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="210.2" y2="167.9" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="166.0" y2="29.0" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="182.9" y2="228.0" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="242.3" y2="197.0" class="eml-vx-avg"/><line x1="100.5" y1="271.6" x2="175.4" y2="44.4" class="eml-vx-avg"/><path d="M167.2,302.8L179.8,296.5L146.4,271.3" class="eml-tour"/><line x1="146.4" y1="271.3" x2="127.8" y2="238.6" class="eml-vx-nn"/><line x1="146.4" y1="271.3" x2="100.5" y2="271.6" class="eml-next"/><circle cx="167.2" cy="302.8" r="8" class="eml-city is-start is-visited"/><text x="167.2" y="306.3" text-anchor="middle" class="eml-city-lab">0</text><circle cx="310.4" cy="32.6" r="4" class="eml-city"/><circle cx="193.9" cy="68.0" r="4" class="eml-city"/><circle cx="245.3" cy="175.9" r="4" class="eml-city"/><circle cx="95.6" cy="185.8" r="4" class="eml-city"/><circle cx="47.4" cy="197.9" r="4" class="eml-city"/><circle cx="217.1" cy="142.0" r="4" class="eml-city"/><circle cx="209.7" cy="200.9" r="4" class="eml-city"/><circle cx="206.6" cy="17.6" r="4" class="eml-city"/><circle cx="83.9" cy="49.5" r="4" class="eml-city"/><circle cx="146.4" cy="271.3" r="8" class="eml-city is-visited is-current"/><text x="146.4" y="274.8" text-anchor="middle" class="eml-city-lab">10</text><circle cx="179.8" cy="296.5" r="4" class="eml-city is-visited"/><circle cx="127.8" cy="238.6" r="8" class="eml-city"/><text x="127.8" y="242.1" text-anchor="middle" class="eml-city-lab">12</text><circle cx="20.4" cy="169.9" r="4" class="eml-city"/><circle cx="196.8" cy="56.8" r="4" class="eml-city"/><circle cx="120.4" cy="157.8" r="4" class="eml-city"/><circle cx="100.5" cy="271.6" r="8" class="eml-city"/><text x="100.5" y="275.1" text-anchor="middle" class="eml-city-lab">16</text><circle cx="73.2" cy="88.2" r="4" class="eml-city"/><circle cx="124.2" cy="180.1" r="4" class="eml-city"/><circle cx="299.3" cy="244.9" r="4" class="eml-city"/><circle cx="278.0" cy="87.9" r="4" class="eml-city"/><circle cx="220.2" cy="124.9" r="4" class="eml-city"/><circle cx="290.7" cy="97.1" r="4" class="eml-city"/><circle cx="209.1" cy="142.2" r="4" class="eml-city"/><circle cx="49.5" cy="165.3" r="4" class="eml-city"/><circle cx="210.2" cy="167.9" r="4" class="eml-city"/><circle cx="166.0" cy="29.0" r="4" class="eml-city"/><circle cx="182.9" cy="228.0" r="4" class="eml-city"/><circle cx="242.3" cy="197.0" r="4" class="eml-city"/><circle cx="175.4" cy="44.4" r="4" class="eml-city"/></svg><figcaption>Training instance 2: the tour so far (teal), the current city 10 (thick ring), and the moves of nearest neighbour (coral dots) and <code>D − AVG</code> (black dashes). Grey lines: the distances AVG averages for city 16.</figcaption></figure>
  </div>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 2</span> <b>Run it</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">Build one tour with the heuristic on each of the 10 <b>training instances</b> (30 random cities each), making a decision like the one above at each of the 29 steps. The same 10 instances are used for every tree, so that the comparison is fair.</p>
      <p><b>Example.</b> On training instance 6 (right), nearest neighbour keeps grabbing the closest city, leaves outlying cities behind, and at the end has to fetch them with long jumps across the map: look for the long coral edges that cross the tour. <code>D − AVG</code> clears outlying cities on the way, so its tour has no such jumps.</p>
    </div>
    <figure class="eml-fig eml-ex__fig eml-ex__pair"><div class="eml-pair">
<figure><svg class="eml-map" viewBox="0 0 324 324" role="img" aria-label="Nearest-neighbour tour on training instance 6"><rect x="1" y="1" width="322" height="322" rx="8" class="eml-map-bg"/><path d="M247.7,32.3L235.5,45.0L218.4,52.0L179.4,46.0L174.9,25.1L162.1,66.3L181.4,103.4L154.2,109.0L118.5,92.9L76.8,109.6L68.3,161.6L62.1,213.1L83.5,241.1L98.7,219.9L135.7,203.9L172.3,182.1L184.6,212.0L183.0,227.1L209.7,272.3L221.1,282.4L253.2,236.1L307.1,228.2L277.5,145.0L284.1,113.3L267.6,61.8L225.5,101.3L70.5,38.6L70.3,37.9L33.2,30.8L65.0,264.3Z" class="eml-tour eml-tour--nn"/><circle cx="247.7" cy="32.3" r="4" class="eml-city is-start"/><circle cx="98.7" cy="219.9" r="4" class="eml-city"/><circle cx="218.4" cy="52.0" r="4" class="eml-city"/><circle cx="70.3" cy="37.9" r="4" class="eml-city"/><circle cx="277.5" cy="145.0" r="4" class="eml-city"/><circle cx="118.5" cy="92.9" r="4" class="eml-city"/><circle cx="209.7" cy="272.3" r="4" class="eml-city"/><circle cx="267.6" cy="61.8" r="4" class="eml-city"/><circle cx="62.1" cy="213.1" r="4" class="eml-city"/><circle cx="172.3" cy="182.1" r="4" class="eml-city"/><circle cx="235.5" cy="45.0" r="4" class="eml-city"/><circle cx="83.5" cy="241.1" r="4" class="eml-city"/><circle cx="179.4" cy="46.0" r="4" class="eml-city"/><circle cx="174.9" cy="25.1" r="4" class="eml-city"/><circle cx="70.5" cy="38.6" r="4" class="eml-city"/><circle cx="33.2" cy="30.8" r="4" class="eml-city"/><circle cx="184.6" cy="212.0" r="4" class="eml-city"/><circle cx="68.3" cy="161.6" r="4" class="eml-city"/><circle cx="76.8" cy="109.6" r="4" class="eml-city"/><circle cx="183.0" cy="227.1" r="4" class="eml-city"/><circle cx="65.0" cy="264.3" r="4" class="eml-city"/><circle cx="253.2" cy="236.1" r="4" class="eml-city"/><circle cx="284.1" cy="113.3" r="4" class="eml-city"/><circle cx="135.7" cy="203.9" r="4" class="eml-city"/><circle cx="162.1" cy="66.3" r="4" class="eml-city"/><circle cx="221.1" cy="282.4" r="4" class="eml-city"/><circle cx="181.4" cy="103.4" r="4" class="eml-city"/><circle cx="154.2" cy="109.0" r="4" class="eml-city"/><circle cx="307.1" cy="228.2" r="4" class="eml-city"/><circle cx="225.5" cy="101.3" r="4" class="eml-city"/></svg><figcaption><b class="eml-step__nn">Nearest neighbour</b>: length 5.79</figcaption></figure>
<figure><svg class="eml-map" viewBox="0 0 324 324" role="img" aria-label="D minus AVG tour on training instance 6"><rect x="1" y="1" width="322" height="322" rx="8" class="eml-map-bg"/><path d="M247.7,32.3L235.5,45.0L267.6,61.8L284.1,113.3L277.5,145.0L307.1,228.2L253.2,236.1L221.1,282.4L209.7,272.3L183.0,227.1L184.6,212.0L172.3,182.1L135.7,203.9L98.7,219.9L83.5,241.1L65.0,264.3L62.1,213.1L68.3,161.6L76.8,109.6L33.2,30.8L70.3,37.9L70.5,38.6L118.5,92.9L154.2,109.0L181.4,103.4L225.5,101.3L218.4,52.0L179.4,46.0L174.9,25.1L162.1,66.3Z" class="eml-tour"/><circle cx="247.7" cy="32.3" r="4" class="eml-city is-start"/><circle cx="98.7" cy="219.9" r="4" class="eml-city"/><circle cx="218.4" cy="52.0" r="4" class="eml-city"/><circle cx="70.3" cy="37.9" r="4" class="eml-city"/><circle cx="277.5" cy="145.0" r="4" class="eml-city"/><circle cx="118.5" cy="92.9" r="4" class="eml-city"/><circle cx="209.7" cy="272.3" r="4" class="eml-city"/><circle cx="267.6" cy="61.8" r="4" class="eml-city"/><circle cx="62.1" cy="213.1" r="4" class="eml-city"/><circle cx="172.3" cy="182.1" r="4" class="eml-city"/><circle cx="235.5" cy="45.0" r="4" class="eml-city"/><circle cx="83.5" cy="241.1" r="4" class="eml-city"/><circle cx="179.4" cy="46.0" r="4" class="eml-city"/><circle cx="174.9" cy="25.1" r="4" class="eml-city"/><circle cx="70.5" cy="38.6" r="4" class="eml-city"/><circle cx="33.2" cy="30.8" r="4" class="eml-city"/><circle cx="184.6" cy="212.0" r="4" class="eml-city"/><circle cx="68.3" cy="161.6" r="4" class="eml-city"/><circle cx="76.8" cy="109.6" r="4" class="eml-city"/><circle cx="183.0" cy="227.1" r="4" class="eml-city"/><circle cx="65.0" cy="264.3" r="4" class="eml-city"/><circle cx="253.2" cy="236.1" r="4" class="eml-city"/><circle cx="284.1" cy="113.3" r="4" class="eml-city"/><circle cx="135.7" cy="203.9" r="4" class="eml-city"/><circle cx="162.1" cy="66.3" r="4" class="eml-city"/><circle cx="221.1" cy="282.4" r="4" class="eml-city"/><circle cx="181.4" cy="103.4" r="4" class="eml-city"/><circle cx="154.2" cy="109.0" r="4" class="eml-city"/><circle cx="307.1" cy="228.2" r="4" class="eml-city"/><circle cx="225.5" cy="101.3" r="4" class="eml-city"/></svg><figcaption><b>D − AVG</b>: length 4.36</figcaption></figure>
</div><figcaption>Tours built on training instance 6 by nearest neighbour and by <code>D − AVG</code>. Ratio = 4.36 ÷ 5.79 = 0.75.</figcaption></figure>
  </div>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 3</span> <b>Normalise</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">Divide each tour length by the length of the nearest-neighbour tour on the same instance. A ratio of 0.9 means a tour 10% shorter than nearest neighbour's; 1.1 means 10% longer.</p>
      <p><b>Example.</b> On instance 6, the ratio is 4.36 ÷ 5.79 = <b>0.75</b>. Over all 10 training instances (right), <code>D − AVG</code> wins on 7 (bars below 1) and loses on 3 (bars above 1).</p>
    </div>
    <figure class="eml-fig eml-ex__fig"><svg class="gpt-chart" viewBox="0 0 520 300" role="img" aria-label="Tour length ratio of D minus AVG to nearest neighbour on each training instance"><line x1="46" x2="508" y1="260.0" y2="260.0" class="eml-vx-grid"/><text x="40" y="264.0" text-anchor="end" class="eml-vx-s">0.7</text><line x1="46" x2="508" y1="209.8" y2="209.8" class="eml-vx-grid"/><text x="40" y="213.8" text-anchor="end" class="eml-vx-s">0.8</text><line x1="46" x2="508" y1="159.6" y2="159.6" class="eml-vx-grid"/><text x="40" y="163.6" text-anchor="end" class="eml-vx-s">0.9</text><line x1="46" x2="508" y1="109.3" y2="109.3" class="eml-vx-grid"/><text x="40" y="113.3" text-anchor="end" class="eml-vx-s">1.0</text><line x1="46" x2="508" y1="59.1" y2="59.1" class="eml-vx-grid"/><text x="40" y="63.1" text-anchor="end" class="eml-vx-s">1.1</text><rect x="54.3" y="66.3" width="29.6" height="43.0" rx="2" class="eml-vx-bad"/><text x="69.1" y="62.3" text-anchor="middle" class="eml-vx-v">1.09</text><text x="69.1" y="276" text-anchor="middle" class="eml-vx-s">1</text><rect x="100.5" y="109.3" width="29.6" height="30.8" rx="2" class="eml-vx-good"/><text x="115.3" y="152.1" text-anchor="middle" class="eml-vx-v">0.94</text><text x="115.3" y="276" text-anchor="middle" class="eml-vx-s">2</text><rect x="146.7" y="47.7" width="29.6" height="61.6" rx="2" class="eml-vx-bad"/><text x="161.5" y="43.7" text-anchor="middle" class="eml-vx-v">1.12</text><text x="161.5" y="276" text-anchor="middle" class="eml-vx-s">3</text><rect x="192.9" y="109.3" width="29.6" height="11.2" rx="2" class="eml-vx-good"/><text x="207.7" y="132.5" text-anchor="middle" class="eml-vx-v">0.98</text><text x="207.7" y="276" text-anchor="middle" class="eml-vx-s">4</text><rect x="239.1" y="109.3" width="29.6" height="115.5" rx="2" class="eml-vx-good"/><text x="253.9" y="236.8" text-anchor="middle" class="eml-vx-v">0.77</text><text x="253.9" y="276" text-anchor="middle" class="eml-vx-s">5</text><rect x="285.3" y="109.3" width="29.6" height="124.4" rx="2" class="eml-vx-good"/><text x="300.1" y="245.7" text-anchor="middle" class="eml-vx-v">0.75</text><text x="300.1" y="276" text-anchor="middle" class="eml-vx-s">6</text><rect x="331.5" y="109.3" width="29.6" height="72.1" rx="2" class="eml-vx-good"/><text x="346.3" y="193.4" text-anchor="middle" class="eml-vx-v">0.86</text><text x="346.3" y="276" text-anchor="middle" class="eml-vx-s">7</text><rect x="377.7" y="109.3" width="29.6" height="52.4" rx="2" class="eml-vx-good"/><text x="392.5" y="173.7" text-anchor="middle" class="eml-vx-v">0.90</text><text x="392.5" y="276" text-anchor="middle" class="eml-vx-s">8</text><rect x="423.9" y="67.7" width="29.6" height="41.6" rx="2" class="eml-vx-bad"/><text x="438.7" y="63.7" text-anchor="middle" class="eml-vx-v">1.08</text><text x="438.7" y="276" text-anchor="middle" class="eml-vx-s">9</text><rect x="470.1" y="109.3" width="29.6" height="87.4" rx="2" class="eml-vx-good"/><text x="484.9" y="208.7" text-anchor="middle" class="eml-vx-v">0.83</text><text x="484.9" y="276" text-anchor="middle" class="eml-vx-s">10</text><line x1="46" x2="508" y1="109.3" y2="109.3" class="eml-vx-ref"/><line x1="46" x2="508" y1="144.1" y2="144.1" class="eml-vx-mean"/><line x1="50" x2="74" y1="12" y2="12" class="eml-vx-ref"/><text x="80" y="16" class="eml-vx-t">1 = nearest neighbour</text><line x1="236" x2="260" y1="12" y2="12" class="eml-vx-mean"/><text x="266" y="16" class="eml-vx-t"><tspan class="eml-vx-b">fitness</tspan> = average of the 10 ratios = <tspan class="eml-vx-b">0.931</tspan></text><text x="277" y="294" text-anchor="middle" class="eml-vx-s">training instance</text></svg><figcaption>Tour length of <code>D − AVG</code> ÷ nearest neighbour's on each training instance. Teal: shorter than nearest neighbour; coral: longer.</figcaption></figure>
  </div>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 4</span> <b>Average</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">The fitness is the average of the ratios over the training instances. <b>Lower is better</b>, and 1 means "as good as nearest neighbour".</p>
      <p><b>Example.</b> The average of the 10 ratios (the solid line in Step 3's chart) is <b>0.931</b>: the tours of <code>D − AVG</code> are about 7% shorter than nearest neighbour's on average. Averaging matters: judged on instance 3 alone, the tree would look 12% <i>worse</i> than nearest neighbour.</p>
      <p>GP computes a fitness like this for every tree in the population, and selection prefers lower values (right). <code>D</code> is nearest neighbour itself, so its fitness is exactly 1; <code>D + DS</code> prefers cities near the start and heads home too early.</p>
    </div>
    <figure class="eml-fig eml-ex__fig"><svg class="gpt-chart" viewBox="0 0 520 112" role="img" aria-label="Fitness of three trees"><text x="142" y="24" text-anchor="end" class="eml-vx-t eml-vx-b">D − AVG</text><rect x="150" y="11" width="248.2" height="18" rx="3" class="eml-vx-good"/><text x="514" y="24" text-anchor="end" class="eml-vx-t eml-vx-b">0.931</text><text x="142" y="54" text-anchor="end" class="eml-vx-t eml-vx-b">D (nearest neighbour)</text><rect x="150" y="41" width="266.7" height="18" rx="3" class="eml-vx-neutral"/><text x="514" y="54" text-anchor="end" class="eml-vx-t eml-vx-b">1.000</text><text x="142" y="84" text-anchor="end" class="eml-vx-t eml-vx-b">D + DS</text><rect x="150" y="71" width="307.2" height="18" rx="3" class="eml-vx-bad"/><text x="514" y="84" text-anchor="end" class="eml-vx-t eml-vx-b">1.152</text><line x1="416.7" x2="416.7" y1="4" y2="98" class="eml-vx-ref"/><text x="416.7" y="110" text-anchor="middle" class="eml-vx-s">1 = nearest neighbour</text></svg><figcaption>Fitness of three trees on the same 10 training instances (lower is better).</figcaption></figure>
  </div>
</div>

<p><b>Why divide by nearest neighbour?</b> Some instances naturally need longer tours than others: for example, nearest neighbour's tour is 6.26 long on training instance 10 but only 4.85 on instance 4. If we averaged raw lengths, the long instances would dominate the fitness. Ratios put every instance on the same scale, and give the fitness a clear meaning.</p>

<p><b>Training is not testing.</b> The fitness only measures performance on the training instances, which GP sees again and again, so a tree can fit them better than it deserves. After evolution, the best tree is therefore tested on <b>unseen</b> instances, including larger ones, to check that it generalises (Stage 2 of Demo 3). Fitness evaluation is also where the time goes: with the defaults (population 50, 20 generations), GP builds up to 50 × 21 × 10 ≈ 10,000 tours in one run.</p>
<p>Putting these pieces together, one GP run looks like this:</p>
<figure class="gjs-fig eml-diag eml-diag--wide">
<svg viewBox="0 0 900 300" class="gjs-svg" role="img" aria-label="GP flowchart for learning a TSP construction heuristic: initialise, evaluate by building tours, check the stopping condition, breed the next generation, and test the best heuristic">
  <defs><marker id="emA3b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <rect x="10" y="30" width="170" height="74" rx="8" class="gjs-mc"/><text x="95" y="54" text-anchor="middle" class="gjs-t gjs-b">1. Initialise</text><text x="95" y="73" text-anchor="middle" class="gjs-t gjs-xs">a population of random</text><text x="95" y="89" text-anchor="middle" class="gjs-t gjs-xs">priority trees</text>
  <rect x="220" y="30" width="240" height="74" rx="8" class="gjs-mc gjs-mc--idle"/><text x="340" y="54" text-anchor="middle" class="gjs-t gjs-b">2. Evaluate each tree</text><text x="340" y="73" text-anchor="middle" class="gjs-t gjs-xs">build a tour on every training instance;</text><text x="340" y="89" text-anchor="middle" class="gjs-t gjs-xs">fitness = average length ÷ NN's length</text>
  <polygon points="565,22 645,67 565,112 485,67" class="gjs-mc"/><text x="565" y="63" text-anchor="middle" class="gjs-t gjs-b">3. Last</text><text x="565" y="79" text-anchor="middle" class="gjs-t gjs-b">generation?</text>
  <rect x="700" y="30" width="190" height="74" rx="8" class="gjs-mc"/><text x="795" y="54" text-anchor="middle" class="gjs-t gjs-b">5. Output the best tree</text><text x="795" y="73" text-anchor="middle" class="gjs-t gjs-xs">and test it on unseen</text><text x="795" y="89" text-anchor="middle" class="gjs-t gjs-xs">(and larger) instances</text>
  <path d="M182,67 L216,67" class="gjs-arrow" marker-end="url(#emA3b)"/><path d="M462,67 L481,67" class="gjs-arrow" marker-end="url(#emA3b)"/>
  <path d="M647,67 L696,67" class="gjs-arrow" marker-end="url(#emA3b)"/><text x="672" y="59" text-anchor="middle" class="gjs-t gjs-xs">yes</text>
  <rect x="300" y="160" width="250" height="74" rx="8" class="gjs-mc"/><text x="425" y="184" text-anchor="middle" class="gjs-t gjs-b">4. Breed the next generation</text><text x="425" y="203" text-anchor="middle" class="gjs-t gjs-xs">keep the elites; pick parents by tournament;</text><text x="425" y="219" text-anchor="middle" class="gjs-t gjs-xs">subtree crossover or mutation</text>
  <path d="M565,114 L565,197 L554,197" class="gjs-arrow" marker-end="url(#emA3b)"/><text x="575" y="160" class="gjs-t gjs-xs">no</text>
  <path d="M340,158 L340,108" class="gjs-arrow" marker-end="url(#emA3b)"/>
  <rect x="10" y="140" width="250" height="106" rx="8" class="gjs-zone"/><text x="22" y="160" class="gjs-t gjs-b gjs-amber">Inside step 2 (one instance)</text>
  <text x="22" y="180" class="gjs-t gjs-xs">a. start at city 0</text><text x="22" y="198" class="gjs-t gjs-xs">b. compute the tree's priority for every</text><text x="34" y="214" class="gjs-t gjs-xs">unvisited city from D, DS, NN, AVG, R</text><text x="22" y="232" class="gjs-t gjs-xs">c. go to the smallest; repeat until done</text>
  <path d="M240,106 L240,136" class="gjs-arrow gjs-arrow--dash" marker-end="url(#emA3b)"/>
  <line x1="10" y1="262" x2="890" y2="262" class="gjs-sep"/>
  <text x="10" y="284" class="gjs-t gjs-xs">Population size, number of generations, tournament size, crossover and mutation rates, maximum depth and elites are all hyper-parameters you can tune in Demo 3.</text>
</svg>
<figcaption>GP for learning a TSP construction heuristic. Only step 2 is specific to the TSP: the rest is standard GP.</figcaption>
</figure>

<p>Nearest neighbour itself is the heuristic <code>priority = D</code>. Can evolution find something better?</p>

<div class="gpt-demo" data-demo="gp" data-code="emlco3_gp_heuristic.py">
  <div class="gpt-demo__title"><i class="fas fa-dna" aria-hidden="true"></i> Demo 3 · GP evolves a TSP construction heuristic</div>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Stage 1 · Training.</b> <b>Choose the building blocks:</b> tick the terminals (hover over each one to see what it means) and the functions that GP may use.</li>
    <li><b>Set the GP hyper-parameters</b> with the sliders, or keep the defaults (<b>Default settings</b> restores them).</li>
    <li>Press <b>Evolve</b> (press it again to stop). After each generation, the chart shows the best training ratio (tour length divided by nearest neighbour's; below the dashed line at 1 is better), and the best heuristic is shown as a formula and as a tree.</li>
    <li><b>Stage 2 · Deployment.</b> When evolution ends, the box in Stage 2 reports how the heuristic does on unseen 30- and 100-city instances, and the two maps compare its tour with nearest neighbour's on one 100-city instance.</li>
    <li><b>Watch your heuristic build a tour step by step</b> in the panel at the bottom. It shows the best heuristic when evolution ends, or when you press <b>Stop</b>, and builds a tour with it and with nearest neighbour on the same unseen 30-city instance.
      <ul>
        <li><b>Next step ▶</b> or <b>▶ Play</b> adds one city at a time to both tours; <b>◀ Back</b> undoes a step, and <b>Restart</b> goes back to city 0.</li>
        <li><b>First disagreement</b> jumps to the first step where the two rules choose different cities.</li>
        <li><b>Next instance</b> moves to another of the 20 unseen instances.</li>
        <li>On each map the dashed line is the next move. On the right map, a dotted line marks the closest city whenever your heuristic skips it.</li>
        <li>The table lists the feature values and scores of the best candidate cities. The box above it explains which features made your heuristic prefer a city that is further away.</li>
      </ul></li>
  </ol></div>
  <div class="eml-stage eml-stage--train">
    <p class="eml-stage__head"><span class="eml-stage__tag">Stage 1 · Training</span> <i class="fas fa-dna" aria-hidden="true"></i> <b>GP evolves a heuristic on the training instances</b></p>
    <p class="eml-stage__sub">GP sees only the training instances (30 cities each). Fitness is the mean tour length on them, divided by nearest neighbour's.</p>
    <div class="gjs-termpick"><span class="gpt-note">Terminal set:</span> <span data-terms></span></div>
    <div class="gjs-termpick"><span class="gpt-note">Function set:</span> <span data-funcs></span></div>
    <div class="gpt-controls eml-hp">
      <label>Population size <input type="range" data-range="pop" min="10" max="200" step="10" value="50"> <output data-out="pop"></output></label>
      <label>Generations <input type="range" data-range="gens" min="5" max="50" step="5" value="20"> <output data-out="gens"></output></label>
      <label>Tournament size <input type="range" data-range="tour" min="1" max="10" step="1" value="5"> <output data-out="tour"></output></label>
      <label>Crossover rate <input type="range" data-range="pc" min="0" max="1" step="0.05" value="0.8"> <output data-out="pc"></output></label>
      <label>Mutation rate <input type="range" data-range="pm" min="0" max="1" step="0.05" value="0.15"> <output data-out="pm"></output></label>
      <label>Maximum depth <input type="range" data-range="depth" min="2" max="10" step="1" value="6"> <output data-out="depth"></output></label>
      <label>Elites <input type="range" data-range="elite" min="0" max="10" step="1" value="1"> <output data-out="elite"></output></label>
      <label>Training instances <input type="range" data-range="ntrain" min="1" max="20" step="1" value="10"> <output data-out="ntrain"></output></label>
      <button type="button" class="btn-action btn-action--primary" data-act="run">Evolve</button>
      <button type="button" class="btn-action" data-act="reset">Default settings</button>
    </div>
    <p class="gpt-note">The rest of the offspring are copied unchanged (reproduction): if crossover + mutation exceeds 1, mutation is reduced to fit. Bigger populations, more generations and more training instances take longer.</p>
    <p class="gpt-stats" data-status>Press <b>Evolve</b>: with the default settings (population 50, 20 generations, 10 training instances) a run takes about one second.</p>
    <div class="gpt-formula eml-formula" data-formula>Best heuristic: <i>appears during evolution</i></div>
    <div class="demo-cols">
      <div class="demo-col">
        <figure class="eml-fig"><svg class="gpt-chart" data-plot viewBox="0 0 520 200" role="img" aria-label="Best training ratio per generation"></svg><figcaption>Best training ratio per generation: mean tour length on the training instances ÷ nearest neighbour's (lower is better).</figcaption></figure>
      </div>
      <div class="demo-col">
        <figure class="eml-treefig"><div class="eml-treebox"><svg class="gpt-tree eml-tree" data-tree role="img" aria-label="The best heuristic drawn as a GP tree"></svg></div><figcaption data-treecap>The best heuristic as a GP tree.</figcaption></figure>
      </div>
    </div>
    <p class="gpt-note">The formula is GP's best heuristic so far, redrawn after every generation. In the tree, leaves are terminals (features or constants) and each inner node applies its function to its two children.</p>
  </div>
  <div class="eml-stage eml-stage--test">
    <p class="eml-stage__head"><span class="eml-stage__tag">Stage 2 · Deployment</span> <i class="fas fa-rocket" aria-hidden="true"></i> <b>The evolved heuristic is used on unseen instances</b></p>
    <p class="eml-stage__sub">The heuristic is now fixed: no more evolution. It is applied to new instances it never saw in training, including larger ones, and compared with nearest neighbour.</p>
    <div class="demo-cols demo-cols--wide-right">
      <div class="demo-col">
        <p class="gpt-explain gpt-explain--box" data-test>When evolution finishes, the best heuristic is tested on unseen instances, including larger ones than it was trained on.</p>
        <p class="gpt-note">Both tours are built on the same unseen 100-city instance, larger than the 30-city training instances.</p>
      </div>
      <div class="demo-col">
        <div class="eml-pair">
          <figure><svg class="eml-map" data-map="gp" viewBox="0 0 324 324" role="img" aria-label="Tour built by the evolved heuristic"></svg><figcaption>Evolved heuristic: length <b data-len="gp">–</b></figcaption></figure>
          <figure><svg class="eml-map" data-map="nn" viewBox="0 0 324 324" role="img" aria-label="Tour built by nearest neighbour"></svg><figcaption>Nearest neighbour: length <b data-len="nn">–</b></figcaption></figure>
        </div>
      </div>
    </div>
    <div class="eml-step">
      <p class="eml-step__title"><i class="fas fa-shoe-prints" aria-hidden="true"></i> <b>Step by step: nearest neighbour vs your evolved heuristic</b></p>
      <p class="eml-step__text">Both heuristics start at city 0 and repeatedly move to the unvisited city with the smallest score. <b>Nearest neighbour</b> scores a city only by its distance <b>D</b> from the current city. Your <b>evolved heuristic</b> combines D with the other features: <b>DS</b> (distance back to city 0), <b>NN</b> (distance to the nearest other unvisited city), <b>AVG</b> (average distance to the other unvisited cities) and <b>R</b> (the fraction of cities still unvisited). Step through and look for the moments where it does <i>not</i> take the closest city, and for what that choice saves later.</p>
      <div class="gpt-buttons">
        <button type="button" class="btn-action" data-act="sreset">Restart</button>
        <button type="button" class="btn-action" data-act="sback">◀ Back</button>
        <button type="button" class="btn-action btn-action--primary" data-act="snext">Next step ▶</button>
        <button type="button" class="btn-action" data-act="splay">▶ Play</button>
        <button type="button" class="btn-action" data-act="sdiff">First disagreement</button>
        <button type="button" class="btn-action" data-act="sinst">Next instance</button>
        <span class="gpt-stats"><span data-sstep></span> <span class="gpt-note" data-sinstlab></span></span>
      </div>
      <p class="eml-step__formula">Your evolved heuristic: <code data-sformula>the evolved heuristic</code></p>
      <div class="eml-step__grid">
        <figure class="eml-fig"><svg class="eml-map" data-smap="nn" viewBox="0 0 324 346" role="img" aria-label="Nearest neighbour tour under construction"></svg><figcaption><b class="eml-step__nn">Nearest neighbour</b> (score = D): <span data-slen="nn">–</span></figcaption></figure>
        <figure class="eml-fig"><svg class="eml-map" data-smap="ev" viewBox="0 0 324 346" role="img" aria-label="Evolved heuristic tour under construction"></svg><figcaption><b>Evolved heuristic</b> (formula above): <span data-slen="ev">–</span></figcaption></figure>
        <div class="eml-step__cands">
          <p class="eml-tcap" data-stcap></p>
          <div class="gjs-scroll eml-steptable" data-stable></div>
        </div>
      </div>
      <p class="gpt-explain gpt-explain--box" data-smsg></p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> evolve a few times with the default settings. Typical evolved heuristics build tours several percent shorter than nearest neighbour on unseen 30-city instances. Check whether yours still works on 100-city instances: some do, some do not, which is the <b>generalisation</b> question of <a href="#design">Section 2.2</a>. In the step-by-step panel, press <b>First disagreement</b> to find where your heuristic first leaves nearest neighbour's path, and read which features made it do so. Then change one hyper-parameter at a time:
  <ul>
    <li><b>Training instances = 1:</b> the heuristic is tuned to a single instance and often does no better than nearest neighbour on unseen ones (overfitting). With 20, the training and test ratios move closer.</li>
    <li><b>Population size = 10:</b> too little diversity; evolution often stalls at nearest neighbour itself.</li>
    <li><b>Maximum depth = 2:</b> only tiny formulas are allowed, so the best heuristics cannot be expressed.</li>
    <li><b>Tournament size</b> (selection pressure) and the <b>crossover/mutation</b> balance: their effect is small in a run this short. Can you see one?</li>
    <li><b>Untick <code>D</code>:</b> without the most basic feature, evolution struggles.</li>
    <li><b>Function set:</b> keep only <code>+</code> and <code>−</code>, or only <code>max</code> and <code>min</code>. Which functions do good heuristics need? Smaller function sets also give shorter, more readable trees.</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> the hyper-parameter effects above are averages over six runs per setting on unseen 30-city instances (ratio 0.93 with the defaults; 1.03 with one training instance, 0.99 with population 10, 0.95 with depth 2); single runs vary a lot. With the default settings, in four of our runs, the evolved heuristics were 4–10% shorter than nearest neighbour on unseen 30-city instances, and three of the four were also 4–5% shorter on 100-city instances, while one was 1% longer. These are small, uniformly random instances, a short GP run and a simple framework; such results may not hold for other instance types or sizes. Constructive heuristics are also usually followed by local search in practice.</p>

<h3 id="design">2.2 Design questions</h3>

<p>Demo 3 fixed many design choices for you: the framework, the features, the training instances and the selection method. The GECCO tutorial organises these choices into four groups of questions, discussed in turn below.</p>

<div class="gjs-terms">
  <div class="gjs-termgroup"><b>Representation</b><p>Which framework? Which terminals and functions? Which model structure? Which grammar?</p></div>
  <div class="gjs-termgroup"><b>Evaluation</b><p>Which training instances? Which performance measures? How to make evaluation cheaper (surrogates)?</p></div>
  <div class="gjs-termgroup"><b>Search</b><p>How to select parents? How to design or adapt the genetic operators?</p></div>
  <div class="gjs-termgroup gjs-termgroup--fn"><b>Generality</b><p>How to learn for many related problems (multitask) and reuse knowledge (transfer)?</p></div>
</div>

<h4>Representation</h4>
<p>The <b>framework</b> is usually designed from intuition and domain knowledge: take an existing algorithm, identify the component(s) to learn, and parametrise them. In <b>flexible job shop scheduling</b>, for example, each operation can be processed by several machines, so two decisions are needed: <b>routing</b> (which machine) and <b>sequencing</b> (which operation next). The same rules can behave very differently in different frameworks.</p>
<p class="eml-tcap">Representation: strategies for the framework, the terminals, the model structure and the grammar.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Question</th><th>Strategy</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="2">Framework</th><td><b>Non-delay framework</b></td><td>Routes an operation to a machine as soon as the operation is ready. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-319-77553-1_19">Yska et al., 2018</a>, EuroGP]</cite></td></tr>
<tr><td><b>Delayed routing</b></td><td>Waits until a candidate machine is idle, so routing decisions use more up-to-date information. <cite class="eml-cite">[<a href="https://doi.org/10.1162/evco_a_00273">Xu et al., 2021</a>, Evolutionary Computation]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Terminals</th><td><b>Feature selection</b></td><td>Including every feature that might matter makes the search space huge. Important features are those used by many different good heuristics: collect a diverse set of good heuristics in a single GP run with <b>niching</b> and <b>surrogate</b> evaluation, measure each terminal's contribution, and keep the terminals with high aggregated importance. <cite class="eml-cite">[<a href="https://doi.org/10.1145/2908812.2908822">Mei et al., 2016</a>, GECCO; <a href="https://doi.org/10.1109/TETCI.2017.2743758">Mei et al., 2017</a>, IEEE TETCI]</cite> Extended to the two rules of flexible job shop scheduling. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TCYB.2020.3024849" title="Evolving scheduling heuristics via genetic programming with feature selection in dynamic flexible job-shop scheduling — IEEE Transactions on Cybernetics">Zhang et al., 2021</a>, IEEE Transactions on Cybernetics]</cite></td></tr>
<tr><td><b>Feature construction</b></td><td>Builds new high-level terminals from the original ones. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3205651.3205741" title="Feature construction in genetic programming hyper-heuristic for dynamic flexible job shop scheduling — GECCO">Yska et al., 2018</a>, GECCO]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="5">Model structure</th><td><b>Tree GP</b></td><td>Abstract syntax trees, as in Demo 3: the most common structure.</td></tr>
<tr><td><b>Linear GP</b></td><td>Sequences of register instructions, which represent directed acyclic graphs and make it easy to reuse building blocks. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3512290.3528730" title="Graph-based linear genetic programming: a case study of dynamic scheduling — GECCO">Huang et al., 2022</a>, GECCO; <a href="https://doi.org/10.1007/s10710-023-09478-8" title="Bridging directed acyclic graphs to linear representations in linear genetic programming — GPEM">Huang et al., 2024</a>, GPEM]</cite></td></tr>
<tr><td><b>Cross-representation GP</b></td><td>Evolves tree and linear representations together. <cite class="eml-cite">[<a href="https://doi.org/10.1162/evco.a.25">Huang et al., 2025</a>, Evolutionary Computation]</cite></td></tr>
<tr><td><b>Multi-tree GP</b></td><td>Each individual holds several cooperating rules, for example one for routing and one for sequencing. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-030-03991-2_43" title="Genetic programming with multi-tree representation for dynamic flexible job shop scheduling — AJCAI">Zhang et al., 2018</a>, AJCAI]</cite></td></tr>
<tr><td><b>Ensembles</b></td><td>Several rules vote on each decision. <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.asoc.2017.11.020" title="An investigation of ensemble combination schemes for genetic programming based hyper-heuristic approaches to dynamic job shop scheduling — Applied Soft Computing">Park et al., 2018</a>, Applied Soft Computing; <a href="https://doi.org/10.1109/TEVC.2023.3334626">Xu et al., 2024</a>, IEEE TEVC]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Grammar</th><td><b>Grammar-guided GP</b></td><td>Restricts how features may be combined: a smaller search space and more interpretable rules, at the risk of disconnecting the space and losing effectiveness. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2012.2227326">Nguyen et al., 2013</a>, IEEE TEVC]</cite> A grammar can also add control flow, such as if–else branches, to linear GP. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2024.3353207" title="Toward evolving dispatching rules with flow control operations by grammar-guided linear genetic programming — IEEE TEVC">Huang et al., 2025</a>, IEEE TEVC]</cite></td></tr>
<tr><td><b>Units-based type systems</b></td><td>Only combine features whose physical units match, so that rules stay meaningful, <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-319-68759-9_36" title="Constrained dimensionally aware genetic programming for evolving interpretable dispatching rules in dynamic job shop scheduling — SEAL">Mei et al., 2017</a>, SEAL]</cite> or repair rules whose units do not match <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2026.3660890" title="Genetic programming with model driven dimension repair for learning interpretable appointment rules — IEEE TEVC">Zhang et al., 2026</a>, IEEE TEVC]</cite>; see the <a href="/tutorials/xgp-tutorial/">Explainable AI by GP tutorial</a>.</td></tr>
</tbody></table></div>

<h4>Evaluation</h4>
<p>Fitness evaluation, usually by simulation on training instances, dominates the cost of GP. The strategies below choose what to evaluate on, what to measure and how to evaluate more cheaply.</p>
<p class="eml-tcap">Evaluation: strategies for the training instances, the performance measures and cheaper evaluation with surrogate models.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Question</th><th>Strategy</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Training instances</th><td><b>Instance rotation</b></td><td>Uses a different subset of training instances in each generation, like mini-batches in ML: a wide range of instances for generalisation without evaluating on all of them every time. <cite class="eml-cite">[<a href="https://doi.org/10.1145/1830483.1830530">Hildebrandt et al., 2010</a>, GECCO]</cite> Instance rotation can also serve as a cheap surrogate, combined with brood recombination. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2022.3180693" title="Instance rotation based surrogate in genetic programming with brood recombination for dynamic job shop scheduling — IEEE TEVC">Zhang et al., 2023</a>, IEEE TEVC]</cite></td></tr>
<tr><td><b>Active sampling</b></td><td>Picks the most informative instances: those that best distinguish good from bad heuristics, or that are not yet solved well. <cite class="eml-cite">[<a href="https://doi.org/10.1109/CEC.2019.8789923">Karunakaran et al., 2019</a>, IEEE CEC]</cite></td></tr>
<tr><td><b>Co-evolving instances</b></td><td>Evolves the training instances together with the solvers. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2021.3059661">Tang et al., 2021</a>, IEEE TEVC]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Performance measures</th><td><b>Average normalised quality</b></td><td>The usual measure of effectiveness, averaged over the training instances. Iterative frameworks need a stopping point during evaluation (a trade-off between accuracy and cost), and stochastic heuristics need several runs.</td></tr>
<tr><td><b>Multi-objective GP</b></td><td>Adds <b>model size</b>, a proxy for interpretability, as a second objective. The population easily collapses to small but poor rules; <b>α-dominance</b>, adapted during the search, controls this balance (shown for arc routing). <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2022.3195165">Wang et al., 2023</a>, IEEE TEVC]</cite> Other work makes the search interpretability-aware, or balances effectiveness against several measures of structural complexity in a many-objective, multiform search. <cite class="eml-cite">[<a href="https://doi.org/10.1109/CEC53210.2023.10253970" title="Interpretability-aware multi-objective genetic programming for scheduling heuristics learning — IEEE CEC">Shi et al., 2023</a>, IEEE CEC; <a href="https://doi.org/10.1109/TEVC.2026.3710449" title="Balancing effectiveness and structural complexities in scheduling heuristics via multi/many-objective multiform genetic programming — IEEE TEVC">Pang et al., 2026</a>, IEEE TEVC]</cite> <b>Pareto set learning</b> goes further and learns a mapping from trade-off preferences to rules, covering the whole Pareto front. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2025.3568375" title="Pareto set learning through genetic programming for multi-objective dynamic scheduling — IEEE TEVC">Xu et al., 2025</a>, IEEE TEVC]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="3">Surrogate models</th><td><b>Simplified models</b></td><td>Smaller, faster instances that remain correlated with the real ones. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TCYB.2016.2562674">Nguyen et al., 2017</a>, IEEE Transactions on Cybernetics]</cite></td></tr>
<tr><td><b>Phenotypic characterisation</b></td><td>Describes a rule by its <i>behaviour</i> on a fixed set of decision situations, then predicts its fitness from similar rules already evaluated. With <b>brood recombination</b>, many offspring are generated and only those with the best predicted fitness are fully evaluated. <cite class="eml-cite">[<a href="https://doi.org/10.1162/evco_a_00133">Hildebrandt &amp; Branke, 2015</a>, Evolutionary Computation]</cite></td></tr>
<tr><td><b>Multi-fidelity surrogates</b></td><td>Several sub-populations use surrogates of different fidelity and share parents; the highest-fidelity one produces the final rule. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TCYB.2021.3050141">Zhang et al., 2022</a>, IEEE Transactions on Cybernetics]</cite> Also applied to large-scale air traffic flow management. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2024.3512552" title="Genetic programming with multi-fidelity surrogates for large-scale dynamic air traffic flow management — IEEE TEVC">Guo et al., 2025</a>, IEEE TEVC]</cite></td></tr>
</tbody></table></div>
<p>The <a href="/tutorials/gp-jss-tutorial/#training">GP for Job Shop Scheduling tutorial</a> has a demo of how training instances affect generalisation.</p>

<h4>Search</h4>
<p class="eml-tcap">Search: strategies for selecting parents and for designing the genetic operators.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Question</th><th>Strategy</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Parent selection</th><td><b>Tournament selection</b></td><td>Compares individuals by one aggregated fitness, as in Demo 3.</td></tr>
<tr><td><b>Lexicase selection</b></td><td>Considers the training cases (here, instances) one at a time in random order, keeping only the individuals that are best on each case until one remains. It favours <b>specialists</b> that excel on some instances, which maintains diversity. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2014.2362729">Helmuth et al., 2015</a>, IEEE TEVC]</cite> It has been applied to large-scale dynamic flexible job shop scheduling. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2023.3244607">Xu et al., 2024</a>, IEEE TEVC]</cite></td></tr>
<tr><td><b>Diversity-aware selection</b></td><td>Keeps different kinds of good rules alive, for example by <b>niching</b> (individuals compete mainly with similar ones) or by choosing crossover partners that behave differently from the first parent. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2021.3095261" title="Genetic programming with niching for uncertain capacitated arc routing problem — IEEE TEVC">Wang et al., 2022</a>, IEEE TEVC; <a href="https://doi.org/10.1016/j.eswa.2026.132158" title="Genetic programming with advanced diverse partner selection for dynamic scheduling — Expert Systems with Applications">Xu et al., 2026</a>, Expert Systems with Applications]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Genetic operators</th><td><b>Adaptive mutation</b></td><td>Samples terminals more often if they occur in better individuals. <cite class="eml-cite">[<a href="https://doi.org/10.1109/CEC.2016.7744215">Riley et al., 2016</a>, IEEE CEC]</cite></td></tr>
<tr><td><b>Recombinative guidance</b></td><td>Replaces the subtrees that contribute less to an individual's behaviour, measured by correlation. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2021.3056143">Zhang et al., 2021</a>, IEEE TEVC]</cite></td></tr>
</tbody></table></div>
<p><a href="#llm">Section 4</a> takes operator design furthest: it replaces the genetic operators with a large language model, and keeps the rest of the recipe.</p>

<h4>Generality and beyond</h4>
<p>A single heuristic is rarely best for all scenarios, but learning a specialist for every scenario is too costly. Two strategies share what is learned across scenarios:</p>
<p class="eml-tcap">Generality: strategies for learning heuristics for many related scenarios.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Question</th><th>Strategy</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="2">Many scenarios at once</th><td><b>Surrogate-assisted multitask GP</b></td><td>Learns heuristics for several scenarios at once, with sub-populations that exchange material through crossover or migration; surrogate models assess the offspring cheaply. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2021.3065707">Zhang et al., 2021</a>, IEEE TEVC]</cite></td></tr>
<tr><td><b>Task-relatedness-based multitask GP</b></td><td>Measures how related the scenarios are, so that each one shares material mainly with related scenarios. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2022.3199783">Zhang et al., 2023</a>, IEEE TEVC]</cite> Multitask GP has also been used for generative hyper-heuristics, and in linear GP, where whole individuals are shared between tasks. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TCYB.2021.3065340" title="Multitask genetic programming based generative hyper-heuristics: a case study in dynamic scheduling — IEEE Transactions on Cybernetics">Zhang et al., 2022</a>, IEEE Transactions on Cybernetics; <a href="https://doi.org/10.1109/TEVC.2023.3263871" title="Multitask linear genetic programming with shared individuals and its application to dynamic job shop scheduling — IEEE TEVC">Huang et al., 2024</a>, IEEE TEVC]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Reusing earlier tasks</th><td><b>Transfer learning</b></td><td>Reuses knowledge from earlier tasks. It decides <b>what</b> to transfer (subtrees, feature importance), <b>when</b> (at initialisation or during breeding) and <b>how</b> (directly, or by adjusting probabilities), while avoiding negative transfer. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-030-72069-8_9" title="Knowledge transfer in genetic programming hyper-heuristics">Mei et al., 2021</a>, book chapter in <i>Automated Design of Machine Learning and Search Algorithms</i>; <a href="https://doi.org/10.1109/TEVC.2021.3129278">Ardeh et al., 2022</a>, IEEE TEVC]</cite> An auxiliary population can hold the knowledge transferred from the source task. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2022.3169289" title="Knowledge transfer genetic programming with auxiliary population for solving uncertain capacitated arc routing problem — IEEE TEVC">Ardeh et al., 2023</a>, IEEE TEVC]</cite></td></tr>
<tr><td><b>Lifelong learning</b></td><td>Scenarios arrive one after another over time: the rules for each new scenario are learned from earlier ones without forgetting them, with surrogates keeping the cost down. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2026.3752395" title="Lifelong learning of scheduling rules with surrogate-assisted genetic programming — IEEE TEVC">Zhu et al., 2026</a>, IEEE TEVC]</cite></td></tr>
</tbody></table></div>

<h2 id="gls">3. Genetic Programming Learns an Improvement Heuristic</h2>

<p>Section 2 learned a <b>constructive</b> heuristic, which builds one solution step by step. Many of the strongest solvers are <b>improvement</b> heuristics instead: they start from a complete solution and keep changing it. This section shows that GP can learn the key component of a classic improvement metaheuristic, <b>guided local search</b>, with exactly the same recipe as Section 2.</p>

<h3 id="gls-basics">3.1 Guided local search in a nutshell</h3>
<p>Local search, such as 2-opt in Demo 1, stops at a <b>local optimum</b>: no single move improves the tour, although better tours exist. <b>Guided local search (GLS)</b> escapes by changing the landscape instead of the moves <cite class="eml-cite">[<a href="https://doi.org/10.1016/S0377-2217(98)00099-X" title="Guided local search and its application to the traveling salesman problem — EJOR">Voudouris &amp; Tsang, 1999</a>, EJOR]</cite>:</p>
<ol class="gpt-steplist">
  <li>Every solution <b>feature</b>, here every edge, has a <b>penalty</b> <i>P</i>, initially 0.</li>
  <li>At a local optimum, compute the <b>utility</b> of penalising each edge in the tour. The classic utility is <i>C</i> / (1 + <i>P</i>): long edges are suspicious, but an edge that has already been penalised often deserves a rest.</li>
  <li>Penalise the edge with the highest utility: its <i>P</i> grows by 1.</li>
  <li>Run local search again on the <b>augmented cost</b>, the tour length plus λ times the penalties of the tour's edges. Penalised edges now look longer, so the search moves away from them. Keep the best real tour seen, and repeat.</li>
</ol>

<figure class="gjs-fig eml-diag eml-diag--wide">
<svg viewBox="0 0 900 250" class="gjs-svg" role="img" aria-label="Guided local search: local search on the augmented cost reaches a local optimum, the utility of each tour edge is computed, the edge with the highest utility is penalised, and local search runs again">
  <defs><marker id="emA5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <rect x="10" y="40" width="200" height="84" rx="8" class="gjs-mc"/><text x="110" y="64" text-anchor="middle" class="gjs-t gjs-b">2-opt local search</text><text x="110" y="84" text-anchor="middle" class="gjs-t gjs-xs">on the augmented cost:</text><text x="110" y="100" text-anchor="middle" class="gjs-t gjs-xs">length + λ × penalties</text><text x="110" y="116" text-anchor="middle" class="gjs-t gjs-xs">of the tour's edges</text>
  <rect x="250" y="40" width="170" height="84" rx="8" class="gjs-mc"/><text x="335" y="64" text-anchor="middle" class="gjs-t gjs-b">Local optimum</text><text x="335" y="84" text-anchor="middle" class="gjs-t gjs-xs">no 2-opt move helps;</text><text x="335" y="100" text-anchor="middle" class="gjs-t gjs-xs">keep it if it is the</text><text x="335" y="116" text-anchor="middle" class="gjs-t gjs-xs">best real tour so far</text>
  <rect x="460" y="40" width="220" height="84" rx="8" class="gjs-mc gjs-mc--idle"/><text x="570" y="64" text-anchor="middle" class="gjs-t gjs-b">Utility of each tour edge</text><text x="570" y="84" text-anchor="middle" class="gjs-t gjs-xs">classic: C / (1 + P)</text><text x="570" y="100" text-anchor="middle" class="gjs-t gjs-xs">GP: an evolved formula</text><text x="570" y="116" text-anchor="middle" class="gjs-t gjs-xs">of C, P and R</text>
  <rect x="720" y="40" width="170" height="84" rx="8" class="gjs-mc"/><text x="805" y="64" text-anchor="middle" class="gjs-t gjs-b">Penalise</text><text x="805" y="84" text-anchor="middle" class="gjs-t gjs-xs">the edge with the</text><text x="805" y="100" text-anchor="middle" class="gjs-t gjs-xs">highest utility:</text><text x="805" y="116" text-anchor="middle" class="gjs-t gjs-xs">its penalty P grows by 1</text>
  <path d="M212,82 L246,82" class="gjs-arrow" marker-end="url(#emA5)"/><path d="M422,82 L456,82" class="gjs-arrow" marker-end="url(#emA5)"/><path d="M682,82 L716,82" class="gjs-arrow" marker-end="url(#emA5)"/>
  <path d="M805,126 L805,170 L110,170 L110,128" class="gjs-arrow" marker-end="url(#emA5)"/><text x="458" y="162" text-anchor="middle" class="gjs-t gjs-xs">the penalised edge now looks longer, so the next local search moves away from it</text>
  <line x1="10" y1="200" x2="890" y2="200" class="gjs-sep"/>
  <text x="10" y="222" class="gjs-t gjs-xs">C = edge length relative to the tour's average edge; P = penalties so far; R = how far down each other's nearest-neighbour lists the two cities are.</text>
  <text x="10" y="240" class="gjs-t gjs-xs">The utility function (highlighted) is the only part GP learns; the rest of the framework is fixed.</text>
</svg>
<figcaption>Guided local search for the TSP. GP replaces the hand-written utility function.</figcaption>
</figure>

<p>The utility function decides where the search goes next, yet the classic one is a one-line formula designed by hand. Better choices exist:</p>
<p class="eml-tcap">Ways to design the GLS utility function, from hand-designed to learned.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Design</th><th>Approach</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Hand-designed</th><td><b>Classic utility</b></td><td><i>C</i> / (1 + <i>P</i>): penalise long edges that have not been penalised often. <cite class="eml-cite">[<a href="https://doi.org/10.1016/S0377-2217(98)00099-X" title="Guided local search and its application to the traveling salesman problem — EJOR">Voudouris &amp; Tsang, 1999</a>, EJOR]</cite></td></tr>
<tr><td><b>Knowledge-guided local search</b></td><td>Penalises vehicle routing edges using problem-specific features such as their "width". <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.cor.2019.01.002" title="Knowledge-guided local search for the vehicle routing problem — Computers &amp;amp; Operations Research">Arnold &amp; Sörensen, 2019</a>, Computers &amp; Operations Research]</cite></td></tr>
<tr><td><b>Adaptive neighbourhood size</b></td><td>Adapts the neighbourhood size of the local search inside GLS for large vehicle routing instances. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3512290.3528865" title="Guided local search with an adaptive neighbourhood size heuristic for large scale vehicle routing problems — GECCO">Costa et al., 2022</a>, GECCO]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="3">Learned by GP</th><td><b>Learned penalisation criterion</b></td><td>An earlier step: GP learns which edges GLS should penalise, for large-scale vehicle routing. <cite class="eml-cite">[<a href="https://doi.org/10.1109/SSCI50451.2021.9659939" title="Learning penalisation criterion of guided local search for large scale vehicle routing problem — IEEE SSCI">Costa et al., 2021</a>, IEEE SSCI]</cite></td></tr>
<tr><td><b>GPGLS</b></td><td>GP learns the utility function for large-scale vehicle routing. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-031-70055-2_3" title="GPGLS — PPSN">Liu et al., 2024</a>, PPSN]</cite></td></tr>
<tr><td><b>Curriculum learning</b></td><td>Trains GPGLS on gradually larger instances, making training on large instances affordable; the adaptive version adjusts the curriculum during training. <cite class="eml-cite">[<a href="https://doi.org/10.1109/CEC65147.2025.11042951" title="Curriculum learning in genetic programming guided local search for large-scale vehicle routing problems — IEEE CEC">Liu et al., 2025</a>, IEEE CEC; <a href="https://doi.org/10.1007/978-3-032-23604-3_7" title="Adaptive curriculum learning in genetic programming-guided local search for large-scale vehicle routing problems — EvoStar">Liu et al., 2026</a>, EvoStar]</cite></td></tr>
<tr><th scope="row">Learned by an LLM</th><td><b>ReEvo</b></td><td>LLM-driven evolution with reflection (<a href="#llm">Section 4</a>) also designs GLS penalty heuristics. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2402.01145" title="ReEvo: large language models as hyper-heuristics with reflective evolution — NeurIPS">Ye et al., 2024</a>, NeurIPS]</cite></td></tr>
</tbody></table></div>


<h3 id="gls-gp">3.2 Example: GP learns the GLS utility function for the TSP</h3>
<p>The recipe is the same as in Section 2, with a different framework and slot:</p>
<ul class="gpt-points">
  <li><b>Framework:</b> GLS with 2-opt, starting from the 2-opt local optimum of the nearest-neighbour tour, with 40 penalties and λ = 0.3 × (local optimum length ÷ number of cities).</li>
  <li><b>Slot:</b> the utility function. GP builds it from three features of an edge in the current tour, <code>C</code>, <code>P</code> and <code>R</code> (see the figure), and the constant <code>1</code>.</li>
  <li><b>Fitness:</b> on each training instance (40 cities), divide the best GLS tour by the local optimum it started from, and average. Lower is better. The classic utility scores about 0.97: GLS shortens the 2-opt tours by about 3%.</li>
</ul>

<div class="gpt-demo" data-demo="gls" data-code="emlco4_gp_gls.py">
  <div class="gpt-demo__title"><i class="fas fa-redo" aria-hidden="true"></i> Demo 4 · GP evolves the utility function of guided local search</div>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Stage 1 · Training.</b> <b>Choose the instance type</b>: 40 cities in clusters, or spread uniformly. If you like, untick terminals (hover over each one to see what it means) or functions.</li>
    <li><b>Set</b> the population size, the number of generations and the number of training instances, or keep the defaults (<b>Default settings</b> restores them).</li>
    <li>Press <b>Evolve</b> (press it again to stop); a run takes a few seconds. After each generation, the chart shows the best training ratio (the best GLS tour divided by the 2-opt local optimum it started from; lower is better), and the dashed line shows the classic utility C / (1 + P). The best utility is shown as a formula above the chart and as a tree beside it.</li>
    <li><b>Stage 2 · Deployment.</b> When evolution ends, the table compares the evolved and classic utilities on unseen instances (the better value is in bold), and two charts show how GLS converges with each utility, averaged over the unseen 40- and 80-city instances. The two maps and the small chart show both GLS runs on one unseen 80-city instance: which edges each utility penalised, and how the best tour improved with each penalty.</li>
  </ol></div>
  <div class="eml-stage eml-stage--train">
    <p class="eml-stage__head"><span class="eml-stage__tag">Stage 1 · Training</span> <i class="fas fa-dna" aria-hidden="true"></i> <b>GP evolves a utility function on the training instances</b></p>
    <p class="eml-stage__sub">GP sees only the training instances (40 cities each, of the chosen type). Fitness is the mean ratio of the best GLS tour to the 2-opt local optimum it started from.</p>
    <div class="gjs-termpick"><span class="gpt-note">Terminal set:</span> <span data-terms></span></div>
    <div class="gjs-termpick"><span class="gpt-note">Function set:</span> <span data-funcs></span></div>
    <div class="gpt-controls eml-hp">
      <label>Instance type <select data-kind><option value="clustered">Clustered (40 cities)</option><option value="uniform">Uniform (40 cities)</option></select></label>
      <label>Population size <input type="range" data-range="pop" min="10" max="100" step="10" value="30"> <output data-out="pop"></output></label>
      <label>Generations <input type="range" data-range="gens" min="5" max="40" step="5" value="15"> <output data-out="gens"></output></label>
      <label>Training instances <input type="range" data-range="ntrain" min="1" max="20" step="1" value="10"> <output data-out="ntrain"></output></label>
      <button type="button" class="btn-action btn-action--primary" data-act="run">Evolve</button>
      <button type="button" class="btn-action" data-act="reset">Default settings</button>
    </div>
    <p class="gpt-stats" data-status>Press <b>Evolve</b>: with the default settings a run takes a few seconds.</p>
    <div class="gpt-formula eml-formula" data-formula>Best utility: <i>appears during evolution</i></div>
    <div class="demo-cols">
      <div class="demo-col">
        <figure class="eml-fig"><svg class="gpt-chart" data-plot viewBox="0 0 520 200" role="img" aria-label="Best training ratio per generation"></svg><figcaption>Best training ratio per generation (best GLS tour ÷ the 2-opt local optimum it started from; lower is better), with the classic utility C / (1 + P) for reference.</figcaption></figure>
      </div>
      <div class="demo-col">
        <figure class="eml-treefig"><div class="eml-treebox"><svg class="gpt-tree eml-tree" data-tree role="img" aria-label="The best utility function drawn as a GP tree"></svg></div><figcaption data-treecap>The best utility function as a GP tree.</figcaption></figure>
      </div>
    </div>
    <p class="gpt-note">The formula is GP's best utility function so far, redrawn after every generation. In the tree, leaves are terminals (features or constants) and each inner node applies its function to its two children.</p>
  </div>
  <div class="eml-stage eml-stage--test">
    <p class="eml-stage__head"><span class="eml-stage__tag">Stage 2 · Deployment</span> <i class="fas fa-rocket" aria-hidden="true"></i> <b>GLS with the evolved utility is used on unseen instances</b></p>
    <p class="eml-stage__sub">The utility function is now fixed: no more evolution. GLS uses it on new instances it never saw in training, including larger 80-city ones, and is compared with GLS using the classic utility C / (1 + P).</p>
    <div class="demo-cols">
      <div class="demo-col">
        <p class="eml-tcap">Mean ratio on unseen instances of the chosen type, classic vs evolved utility (lower is better; the better one in bold).</p>
        <div class="gjs-scroll" data-table></div>
      </div>
      <div class="demo-col">
        <p class="gpt-explain gpt-explain--box" data-test>When evolution finishes, the best utility function is tested on unseen instances.</p>
      </div>
    </div>
    <p class="eml-stage__note"><b>Convergence on all unseen instances:</b> after each penalty, the best tour so far ÷ the 2-opt local optimum, averaged over the instances (lower is better).</p>
    <div class="demo-cols">
      <div class="demo-col">
        <figure class="eml-fig"><svg class="gpt-chart" data-plot="m40" viewBox="0 0 520 200" role="img" aria-label="Mean convergence on the 30 unseen 40-city instances, evolved vs classic utility"></svg><figcaption>30 unseen 40-city instances (training size): evolved <b data-v="m40e">–</b>, classic <b data-v="m40c">–</b> after 40 penalties.</figcaption></figure>
      </div>
      <div class="demo-col">
        <figure class="eml-fig"><svg class="gpt-chart" data-plot="m80" viewBox="0 0 520 200" role="img" aria-label="Mean convergence on the 10 unseen 80-city instances, evolved vs classic utility"></svg><figcaption>10 unseen 80-city instances (larger): evolved <b data-v="m80e">–</b>, classic <b data-v="m80c">–</b> after 40 penalties.</figcaption></figure>
      </div>
    </div>
    <p class="eml-stage__note"><b>A closer look at one unseen 80-city instance:</b> the edges each utility chose to penalise, and how the best tour improved.</p>
    <div class="eml-gls-grid">
      <figure class="eml-fig"><svg class="eml-map" data-map="c" viewBox="0 0 324 346" role="img" aria-label="Best tour and penalised edges of guided local search with the classic utility"></svg><figcaption><b class="eml-gls-c">Classic utility</b> C / (1 + P): best tour <b data-v="c">–</b>, <span data-v="pc">–</span> edges penalised.</figcaption></figure>
      <figure class="eml-fig"><svg class="eml-map" data-map="e" viewBox="0 0 324 346" role="img" aria-label="Best tour and penalised edges of guided local search with the evolved utility"></svg><figcaption><b class="eml-gls-e">Evolved utility</b>: best tour <b data-v="e">–</b>, <span data-v="pe">–</span> edges penalised.</figcaption></figure>
      <figure class="eml-fig"><svg class="gpt-chart" data-plot="conv" viewBox="0 0 520 427" role="img" aria-label="Best tour length against the number of penalties, for the evolved and classic utilities"></svg><figcaption>Best tour length so far on the same instance (2-opt local optimum <span data-v="l0">–</span>).</figcaption></figure>
    </div>
    <p class="gpt-note">On both maps, the orange edges are the ones GLS penalised; thicker means penalised more often (same scale on both maps). Both runs start from the same 2-opt local optimum and apply 40 penalties.</p>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> evolve a few times with the defaults. By the end of the run, the evolved utility usually beats the classic one on the <b>training</b> instances (the solid line ends below the dashed one). Then check the table: on unseen instances the advantage shrinks or disappears, which is the generalisation gap again. Then:
  <ul>
    <li><b>Read the formula.</b> Many evolved utilities subtract a multiple of <code>P</code>, so the same edge is not penalised over and over, and many use <code>R</code>, which the classic utility ignores.</li>
    <li><b>Untick <code>R</code>:</b> GP now has the same information as the classic utility. Can it still beat it?</li>
    <li><b>Training instances = 1:</b> the utility fits one instance and does worse on unseen ones.</li>
    <li><b>Switch to uniform instances</b> and compare with clustered ones: which instance type leaves more room for a learned utility?</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> in eight runs per instance type with the default settings, the evolved utilities were on average about as good as the classic one on unseen 40-city instances (ratio 0.971 vs 0.972 on clustered instances, 0.970 vs 0.971 on uniform ones). On the larger 80-city instances, all eight evolved utilities beat the classic one on clustered instances (0.971 vs 0.978 on average), and six of eight did on uniform ones. With one training instance the average on unseen clustered instances was 0.980; without <code>R</code>, 0.973; a random utility gave 0.990. These are small instances, a budget of 40 penalties and short GP runs; GPGLS reports its gains on large vehicle routing instances with much larger budgets.</p>

<h2 id="llm">4. Large Language Models Replace the Genetic Operators</h2>

<p>Sections 2 and 3 learned heuristics with the recipe of <a href="#ec-learn">Section 2</a>: a space of heuristics (a framework with a slot, and a representation for what fills the slot), an evaluation on training instances, and an evolutionary search. Since 2023, a family of methods has kept this recipe and changed one part of it: the <b>variation operators</b> of the search. Instead of GP's random subtree crossover and mutation, a <b>large language model (LLM)</b> reads the parents and writes their offspring. The framework, the training instances, the performance measure, parent selection and survivor selection work as in GP.</p>

<p>Replacing the operators has two knock-on effects. First, the <b>representation</b> changes: an LLM reads and writes text, so each heuristic is stored as <b>code</b>, usually with a sentence that describes its idea, rather than as a tree over a fixed set of terminals and functions. Second, variation is no longer <b>blind</b>: the LLM brings prior knowledge from the code and text it was trained on, and the prompt tells it what kind of change to make. Which offspring survive is still decided only by the evaluator. <a href="#generative">Section 6.3</a> uses the same idea one level down: there, a model trained on good solutions of the problem, or a pretrained LLM, proposes offspring <i>solutions</i> inside an EC solver, rather than offspring heuristics.</p>

<figure class="gjs-fig eml-diag eml-diag--wide">
<svg viewBox="0 0 900 330" class="gjs-svg" role="img" aria-label="LLM-driven evolution of heuristics: parents are selected from a population of programs, a prompt is built from them, the LLM writes a new program, an evaluator runs it, and the best programs survive">
  <defs><marker id="emA4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <rect x="10" y="36" width="170" height="96" rx="8" class="gjs-mc"/><text x="95" y="60" text-anchor="middle" class="gjs-t gjs-b">Population</text><text x="95" y="80" text-anchor="middle" class="gjs-t gjs-xs">heuristics, each with</text><text x="95" y="96" text-anchor="middle" class="gjs-t gjs-xs">an idea, its code</text><text x="95" y="112" text-anchor="middle" class="gjs-t gjs-xs">and its score</text>
  <rect x="228" y="36" width="206" height="96" rx="8" class="gjs-mc"/><text x="331" y="58" text-anchor="middle" class="gjs-t gjs-b">Prompt</text><text x="331" y="76" text-anchor="middle" class="gjs-t gjs-xs">task description;</text><text x="331" y="91" text-anchor="middle" class="gjs-t gjs-xs">parents' ideas, code, scores;</text><text x="331" y="106" text-anchor="middle" class="gjs-t gjs-xs">an instruction: explore,</text><text x="331" y="121" text-anchor="middle" class="gjs-t gjs-xs">combine, modify or tune</text>
  <rect x="482" y="36" width="160" height="96" rx="8" class="gjs-mc gjs-mc--idle"/><text x="562" y="66" text-anchor="middle" class="gjs-t gjs-b">LLM</text><text x="562" y="86" text-anchor="middle" class="gjs-t gjs-xs">writes a new idea</text><text x="562" y="102" text-anchor="middle" class="gjs-t gjs-xs">and its code</text>
  <rect x="690" y="36" width="200" height="96" rx="8" class="gjs-mc"/><text x="790" y="60" text-anchor="middle" class="gjs-t gjs-b">Evaluator</text><text x="790" y="80" text-anchor="middle" class="gjs-t gjs-xs">runs the code on training</text><text x="790" y="96" text-anchor="middle" class="gjs-t gjs-xs">instances; code that crashes</text><text x="790" y="112" text-anchor="middle" class="gjs-t gjs-xs">is discarded</text>
  <path d="M182,84 L224,84" class="gjs-arrow" marker-end="url(#emA4)"/><text x="204" y="74" text-anchor="middle" class="gjs-t gjs-xs gjs-halo">parents</text>
  <path d="M436,84 L478,84" class="gjs-arrow" marker-end="url(#emA4)"/><text x="458" y="74" text-anchor="middle" class="gjs-t gjs-xs gjs-halo">prompt</text>
  <path d="M644,84 L686,84" class="gjs-arrow" marker-end="url(#emA4)"/><text x="666" y="74" text-anchor="middle" class="gjs-t gjs-xs gjs-halo">code</text>
  <rect x="482" y="160" width="160" height="72" rx="8" class="gjs-mc gjs-mc--idle"/><text x="562" y="182" text-anchor="middle" class="gjs-t gjs-b">Reflection (optional)</text><text x="562" y="200" text-anchor="middle" class="gjs-t gjs-xs">the LLM explains why</text><text x="562" y="215" text-anchor="middle" class="gjs-t gjs-xs">some heuristics did better</text>
  <path d="M760,134 L760,196 L646,196" class="gjs-arrow gjs-arrow--dash" marker-end="url(#emA4)"/>
  <path d="M480,196 L331,196 L331,136" class="gjs-arrow gjs-arrow--dash" marker-end="url(#emA4)"/><text x="406" y="188" text-anchor="middle" class="gjs-t gjs-xs">hints</text>
  <path d="M850,134 L850,252 L95,252 L95,136" class="gjs-arrow" marker-end="url(#emA4)"/><text x="472" y="267" text-anchor="middle" class="gjs-t gjs-xs">scores: keep the best heuristics (survivor selection)</text>
  <line x1="10" y1="276" x2="890" y2="276" class="gjs-sep"/>
  <text x="10" y="296" class="gjs-t gjs-xs">Same loop as GP: only the variation operator changes, from random subtree edits to code written by a language model.</text>
  <text x="10" y="314" class="gjs-t gjs-xs">Variants add reflection (ReEvo), tree search over programs (MCTS-AHD), or islands of populations (FunSearch).</text>
</svg>
<figcaption>LLM-driven evolution of heuristics: the GP loop with an LLM as the variation operator. Demo 5 below walks through this loop one LLM call at a time.</figcaption>
</figure>

<p class="eml-tcap">What changes when an LLM replaces the genetic operators: each step of Demo 3's GP and its counterpart in Evolution of Heuristics (EoH), the method that Demo 5 follows.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--compare">
<thead><tr><th>Step</th><th>Genetic programming (Demo 3)</th><th>LLM-driven evolution (Demo 5)</th></tr></thead>
<tbody>
<tr><td>Framework and evaluation</td><td>Build a tour from city 0, moving to the city with the smallest priority; fitness = tour length ÷ nearest neighbour's on 10 training instances</td><td><i>Unchanged</i></td></tr>
<tr><td>Representation</td><td>A tree over the features D, DS, NN, AVG and R and the functions + − × ÷ max min</td><td>Python code over the same five features, with a one-sentence idea</td></tr>
<tr><td>Initialisation</td><td>Random trees</td><td>The LLM is asked for new heuristics</td></tr>
<tr><td>Parent selection</td><td>Tournament selection</td><td><i>Unchanged in principle</i>: rank-based selection</td></tr>
<tr><td>Crossover</td><td>Swap random subtrees of two parents</td><td>Prompt: combine the strengths of two parents (<b>combine</b>), or write a heuristic whose idea differs from both (<b>explore</b>)</td></tr>
<tr><td>Mutation</td><td>Replace a random subtree of one parent</td><td>Prompt: change one parent's idea (<b>modify</b>), or keep its idea and change its parameter values (<b>tune</b>)</td></tr>
<tr><td>Invalid offspring</td><td>Cannot occur: every tree is a valid formula</td><td>Code can crash; it is discarded, but the LLM call is already paid for</td></tr>
<tr><td>Survivor selection</td><td>Elitism, then a new generation</td><td>Keep the best few heuristics</td></tr>
</tbody></table></div>

<p class="eml-tcap">Representative LLM-driven methods, grouped by what they change besides the operator.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>What changes</th><th>Method</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="2">Only the operator</th><td><b>FunSearch</b></td><td>Evolves programs with an LLM and an evaluator, using islands of populations; found new constructions for the cap set problem and better heuristics for online bin packing. <cite class="eml-cite">[<a href="https://doi.org/10.1038/s41586-023-06924-6" title="Mathematical discoveries from program search with large language models — Nature">Romera-Paredes et al., 2024</a>, Nature]</cite></td></tr>
<tr><td><b>Evolution of Heuristics (EoH)</b></td><td>Evolves both natural-language "thoughts" and code with the five prompt operators used in Demo 5, designing heuristics for problems such as TSP and bin packing with far fewer LLM queries. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2401.02051" title="Evolution of heuristics — ICML">Liu et al., 2024</a>, ICML]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="1">A better-informed operator</th><td><b>ReEvo</b></td><td>Adds short- and long-term <b>reflection</b>: the LLM compares better and worse heuristics and writes "verbal gradients" that guide the next offspring; applied to many problems and solvers, including ACO and guided local search (<a href="#gls">Section 3</a>). <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2402.01145" title="ReEvo — NeurIPS">Ye et al., 2024</a>, NeurIPS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">The search around the operator</th><td><b>MCTS-AHD</b></td><td>Replaces the population with a Monte Carlo search tree over all generated heuristics, so that temporarily poor ideas are not discarded too early. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2501.08603" title="MCTS-AHD — ICML">Zheng et al., 2025</a>, ICML]</cite></td></tr>
<tr><td><b>HSEvo</b></td><td>Adds diversity measures and harmony search, which tunes the numeric parameters of each heuristic, to balance exploration and cost. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2412.14995" title="HSEvo: elevating automatic heuristic design with diversity-driven harmony search and genetic algorithm using LLMs — AAAI">Dat et al., 2025</a>, AAAI]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="3">A larger slot</th><td><b>LLaMEA</b></td><td>The slot is a whole metaheuristic: the LLM writes and refines complete algorithms, benchmarked on continuous black-box optimisation. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2024.3497793" title="LLaMEA — IEEE TEVC">van Stein &amp; Bäck, 2025</a>, IEEE TEVC]</cite></td></tr>
<tr><td><b>AlphaEvolve</b></td><td>The slot is a whole code base: an autonomous coding agent improves it against automated evaluators, reporting new results in mathematics and computing infrastructure. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2506.13131" title="AlphaEvolve — arXiv">Novikov et al., 2025</a>, arXiv]</cite></td></tr>
<tr><td><b>Cooperative operator ensembles</b></td><td>Evolves a set of operators that work together inside a metaheuristic, rather than a single heuristic, here for flow shop scheduling. <cite class="eml-cite">[<a href="/publications/" title="Large language model-driven cooperative operator ensemble evolution for permutation flow shop scheduling — IEEE TEVC">Xu et al., 2026</a>, IEEE TEVC]</cite></td></tr>
</tbody></table></div>

<p>Not every use of an LLM in optimisation works at this level. An LLM can also propose <i>solutions</i> directly, as a variation operator or as the whole optimiser for one instance, for example in optimisation by prompting <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2309.03409" title="Large language models as optimizers — ICLR">Yang et al., 2024</a>, ICLR]</cite>. Nothing learned there carries over to new instances; <a href="#generative">Section 6.3</a> covers these methods with the other models that propose solutions.</p>

<p class="eml-tcap">The consequences of the swap: genetic programming and LLM-driven evolution compared.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--compare">
<thead><tr><th></th><th>Genetic programming</th><th>LLM-driven evolution</th></tr></thead>
<tbody>
<tr><td>Search space</td><td>Expressions from the chosen terminals and functions</td><td>Arbitrary code, including loops and data structures</td></tr>
<tr><td>Domain knowledge</td><td>Built in through the terminal set and framework</td><td>Comes from the LLM's training data and the prompts</td></tr>
<tr><td>Cost per offspring</td><td>Microseconds to create; evaluation dominates</td><td>An LLM call (seconds and money); evaluation still needed</td></tr>
<tr><td>Interpretability</td><td>Small formulas, readable if kept small</td><td>Readable code, but can be long and hard to verify</td></tr>
<tr><td>Main risks</td><td>Bloat, overfitting to training instances</td><td>Cost, reproducibility, evaluation leakage, overfitting</td></tr>
</tbody></table></div>

<p>The two kinds of operator are complementary rather than competing: GP's are cheap, controllable and well understood; an LLM can propose richer algorithmic ideas. Hybrids are appearing, for example using LLMs to <b>explain</b> GP-evolved scheduling heuristics <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2510.02686" title="EvoSpeak — arXiv">Xu et al., 2025</a>, arXiv]</cite>, or feeding knowledge from GP-evolved heuristics into the LLM's prompts <cite class="eml-cite">[<a href="/publications/" title="Guiding large language models with genetic programming-evolved heuristic knowledge for dynamic multi-mode project scheduling — AJCAI">Tian et al., 2026</a>, AJCAI]</cite>. Platforms such as LLM4AD <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2412.17287" title="LLM4AD: a platform for algorithm design with large language model — arXiv">Liu et al., 2024</a>, arXiv]</cite> implement many of these methods on shared tasks, which makes fair comparison easier. For broad reviews, see the surveys by Liu et al. (2024) and Wu et al. (2025) listed in <a href="#learning">Section 1.2</a>.</p>

<p>Demo 5 shows the swap directly. It keeps Demo 3's framework, its five features (now the arguments of a Python function), its training instances and its fitness, and replaces the GP operators with a (simulated) LLM that uses the EoH operators from the table above: <b>explore</b>, <b>combine</b>, <b>modify</b> and <b>tune</b>.</p>

<div class="gpt-demo" data-demo="llm" data-code="emlco5_llm_operators.py">
  <div class="gpt-demo__title"><i class="fas fa-robot" aria-hidden="true"></i> Demo 5 · An LLM as the variation operator</div>
  <p class="gjs-caveat eml-simnote"><i class="fas fa-info-circle" aria-hidden="true"></i> No real LLM runs in your browser. A small <b>simulator</b> plays the LLM: it answers each prompt by writing a new idea and code, drawing on a fixed set of ideas an LLM might suggest, and it sometimes writes buggy code, as real LLMs do. Everything else is real: the prompts, the code evaluation on 10 training instances and the survivor selection. The Python code can call a real LLM instead.</p>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Set</b> the population size and how often the simulated LLM writes buggy code. Changing either one restarts the run.</li>
    <li>Press <b>Next LLM call</b> to run one step of the loop. The four numbered boxes on the left show it in order: the operator and parents chosen, the exact prompt, the LLM's reply (an idea and its code), and what happened when the code was evaluated.</li>
    <li>On the right, the table lists the current population, best first (hover over a row to see its code), and the chart tracks the best score against the number of LLM calls. The box below tests the best heuristic on unseen instances.</li>
    <li><b>Run 20 calls</b> plays 20 steps automatically (press it again to stop); <b>Restart</b> starts a new run.</li>
  </ol></div>
  <div class="gpt-controls">
    <label>Population size <input type="range" data-range="pop" min="3" max="10" step="1" value="6"> <output data-out="pop"></output></label>
    <label>Buggy-code rate <input type="range" data-range="bug" min="0" max="0.5" step="0.05" value="0.15"> <output data-out="bug"></output></label>
    <button type="button" class="btn-action btn-action--primary" data-act="step">Next LLM call</button>
    <button type="button" class="btn-action" data-act="run">Run 20 calls</button>
    <button type="button" class="btn-action" data-act="reset">Restart</button>
  </div>
  <p class="gpt-stats" data-status></p>
  <div class="demo-cols">
    <div class="demo-col">
      <ol class="eml-llmsteps">
        <li><b>Select parents and an operator</b><p data-s1>Press <b>Next LLM call</b>. The first calls ask the LLM for initial heuristics; nearest neighbour (<code>score = dist</code>) is already in the population.</p></li>
        <li><b>Prompt sent to the LLM</b><pre class="eml-prompt" data-prompt>…</pre></li>
        <li><b>LLM response</b><pre class="eml-prompt eml-prompt--resp" data-resp>…</pre></li>
        <li><b>Evaluate and select survivors</b><p data-s4>…</p></li>
      </ol>
    </div>
    <div class="demo-col">
      <p class="eml-tcap">The population, best first. Score = tour length ÷ nearest neighbour's on the training instances (lower is better). The newest heuristic is highlighted; hover over a row to see its code.</p>
      <div class="gjs-scroll"><table class="eml-table eml-table--pop" data-pop></table></div>
      <figure class="eml-fig"><svg class="gpt-chart" data-plot viewBox="0 0 520 200" role="img" aria-label="Best score in the population against the number of LLM calls"></svg><figcaption>Best score in the population against the number of LLM calls.</figcaption></figure>
      <p class="gpt-explain gpt-explain--box" data-test>After a few calls, the best heuristic is also tested on unseen instances.</p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> step through the first ten calls and read each prompt and response. Notice that:
  <ul>
    <li>the LLM sees the parents' <b>ideas, code and scores</b>, and its edits are meaningful ("pick up isolated cities"), not random subtree swaps;</li>
    <li>ideas that <b>sound</b> sensible can still score worse than nearest neighbour ("head home near the end" does), so the <b>evaluator</b>, not the LLM, decides what survives;</li>
    <li>some responses <b>crash</b> or duplicate an existing heuristic: each still costs an LLM call. Raise the buggy-code rate to see how much budget is wasted.</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> this is a teaching simulator, not a benchmark. How often it proposes each idea, and how often it writes buggy code, are our own choices, so its results (in our 20 runs, the best training score averaged 0.94 after 10 calls and 0.92 after 40, close to Demo 3's GP) say nothing about how well a real LLM would do. Real LLMs can propose ideas outside any fixed list, which is their main attraction, but also cost far more per offspring than GP.</p>

<h2 id="ml-aid">5. Machine Learning Selects, Composes and Configures EC Solvers</h2>

<p>The second family turns the direction around: ML helps EC solvers. Most EC solvers for combinatorial optimisation, such as genetic and memetic algorithms <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.swevo.2011.11.003" title="Memetic algorithms and memetic computing optimization: a literature review — Swarm and Evolutionary Computation">Neri &amp; Cotta, 2012</a>, Swarm and Evolutionary Computation]</cite>, ant colony optimisation and large neighbourhood search, are <b>improvement</b> (search) heuristics: they refine solutions over many iterations, and every run involves many choices. ML can help at two levels: the <b>algorithm level</b>, covered here, and <b>inside the search</b>, covered in <a href="#ml-search">Section 6</a>.</p>

<p>At the algorithm level, learning supports three design decisions. Learning can happen <b>offline</b> (before solving, from many training instances), <b>online</b> (while solving one instance), or both, with supervised, reinforcement or unsupervised learning:</p>
<p class="eml-tcap">Algorithm-level decisions that learning supports, with representative strategies. <b>Offline</b>: learned before solving, from training instances. <b>Online</b>: learned while solving one instance.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design eml-table--when">
<thead><tr><th>Decision</th><th>Strategy</th><th>When learned</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Algorithm selection<br><small>Which algorithm for this instance?</small></th><td><b>Feature-based selection</b></td><td><span class="eml-when eml-when--off">Offline</span></td><td>Describe training instances by features, run the candidate algorithms on them, and learn a model that predicts the best algorithm (or each algorithm's performance) from the features. For a new instance, compute its features and run the predicted algorithm. The same idea selects which construction heuristic initialises a vehicle routing solver. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3583131.3590397" title="Learning to select initialisation heuristic for vehicle routing problems — GECCO">Costa et al., 2023</a>, GECCO; <a href="https://doi.org/10.1162/evco_a_00242">Kerschke et al., 2019</a>, Evolutionary Computation]</cite></td></tr>
<tr><td><b>Instance space analysis</b></td><td><span class="eml-when eml-when--off">Offline</span></td><td>Projects instances into a 2D space based on their features and shows the region (footprint) where each algorithm performs well. It explains algorithms' strengths and weaknesses, reveals gaps in benchmark sets, and supports selection. <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.cor.2013.11.015">Smith-Miles et al., 2014</a>, Computers &amp; Operations Research]</cite></td></tr>
<tr><td><b>Algorithm portfolios</b></td><td><span class="eml-when eml-when--off">Offline</span></td><td>Instead of predicting one algorithm, run a small set of complementary algorithms (or configurations) in parallel, so that at least one does well on each instance. <cite class="eml-cite">[<a href="https://doi.org/10.1016/S0004-3702(00)00081-3" title="Algorithm portfolios — Artificial Intelligence">Gomes &amp; Selman, 2001</a>, Artificial Intelligence]</cite> The portfolio itself can be evolved on training instances, helped by transfer optimisation. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2025.3616385" title="Enhanced evolution of parallel algorithm portfolio for vehicle routing problem via transfer optimization — IEEE TEVC">Guo et al., 2026</a>, IEEE TEVC]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="3">Algorithm composition<br><small>Which components to combine?</small></th><td><b>Learned component prediction</b></td><td><span class="eml-when eml-when--off">Offline</span></td><td>An LSTM is trained to predict the algorithmic components, such as local search operators, of a local search algorithm, automating its design. <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.eswa.2023.121431">Meng &amp; Qu, 2024</a>, Expert Systems with Applications]</cite></td></tr>
<tr><td><b>Adaptive operator selection</b></td><td><span class="eml-when eml-when--off">Offline</span> or <span class="eml-when eml-when--on">online</span></td><td>Chooses which operator to apply at each step of the search, using credit from the operators' past improvements or features of the search state. The selection policy can be learned <b>online</b>, while solving one instance (for example adaptive pursuit or multi-armed bandits, as in the demo below), or <b>offline</b>, for example by RL on many training instances, and then applied to new ones. Online examples use credit from fitness landscape analysis or from how correlated the local optima are <cite class="eml-cite">[<a href="https://doi.org/10.1007/s00500-016-2126-x" title="Dynamic selection of evolutionary operators based on online learning and fitness landscape analysis — Soft Computing">Consoli et al., 2016</a>, Soft Computing; <a href="https://doi.org/10.1145/3583131.3590399" title="Local optima correlation assisted adaptive operator selection — GECCO">Pei et al., 2023</a>, GECCO]</cite>. Offline examples include deep RL agents that pick the next destroy and repair operator of large neighbourhood search from the search state, or that pick two kinds of operator at once <cite class="eml-cite">[<a href="https://doi.org/10.1145/3712256.3726372" title="Learning adaptive neighborhood search with dual operator selection for capacitated vehicle routing problems — GECCO">Chen et al., 2025</a>, GECCO]</cite>. See the survey of adaptive operator selection <cite class="eml-cite">[<a href="https://doi.org/10.1109/TAI.2025.3545792" title="Adaptive operator selection for meta-heuristics: a survey — IEEE TAI">Pei et al., 2025</a>, IEEE TAI]</cite> for a taxonomy. <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.ejor.2023.01.017" title="A general deep reinforcement learning hyperheuristic framework for solving combinatorial optimization problems — EJOR">Kallestad et al., 2023</a>, EJOR; <a href="https://doi.org/10.1007/978-3-031-34020-8_15" title="Graph reinforcement learning for operator selection in the ALNS metaheuristic — OLA">Johnn et al., 2023</a>, OLA]</cite></td></tr>
<tr><td><b>Hybrid offline–online selection</b></td><td><span class="eml-when eml-when--off">Offline</span> + <span class="eml-when eml-when--on">online</span></td><td>Two operator selection modules, one learned from offline experience on previously solved problems and one from online experience on the current problem, are combined by an adaptive policy that decides during the run how much to rely on each. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3638529.3654062">Pei et al., 2024</a>, GECCO]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="4">Algorithm configuration<br><small>Which parameter values?</small></th><td><b>irace</b></td><td><span class="eml-when eml-when--off">Offline</span></td><td>Iteratively samples configurations, biased towards the best ones found so far, and races them on training instances, using statistical tests to discard poor ones early. <cite class="eml-cite">[<a href="https://doi.org/10.1016/j.orp.2016.09.002">López-Ibáñez et al., 2016</a>, Operations Research Perspectives]</cite></td></tr>
<tr><td><b>SMAC</b></td><td><span class="eml-when eml-when--off">Offline</span></td><td>Sequential model-based optimisation: fits a model (a random forest) that predicts performance from the configuration and instance features, and uses it to choose which configurations to evaluate next. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-642-25566-3_40">Hutter et al., 2011</a>, LION]</cite></td></tr>
<tr><td><b>Dynamic algorithm configuration</b></td><td><span class="eml-when eml-when--off">Offline</span> training, <span class="eml-when eml-when--on">online</span> use</td><td>Learns a policy that changes parameter values during a run, depending on the state of the search. The policy is typically trained with RL on many training instances, then applied while solving new ones. <cite class="eml-cite">[<a href="https://doi.org/10.3233/FAIA200122">Biedenkapp et al., 2020</a>, ECAI; <a href="https://doi.org/10.1613/jair.1.13922">Adriaensen et al., 2022</a>, JAIR]</cite></td></tr>
<tr><td><b>Meta-black-box optimisation</b></td><td><span class="eml-when eml-when--off">Offline</span> training, <span class="eml-when eml-when--on">online</span> use</td><td>A meta-level policy, trained by RL across many problems, configures or even generates the optimiser for each new problem; benchmark platforms such as MetaBox support this. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2310.08252" title="MetaBox: a benchmark platform for meta-black-box optimization with reinforcement learning — NeurIPS">Ma et al., 2023</a>, NeurIPS]</cite> Lifelong learning lets the generator keep learning from new problems without forgetting earlier ones. <cite class="eml-cite">[<a href="https://doi.org/10.24963/ijcai.2025/991" title="LiBOG: lifelong learning for black-box optimizer generation — IJCAI">Pei et al., 2025</a>, IJCAI]</cite></td></tr>
</tbody></table></div>

<p>Here is online adaptive operator selection in action. A local search for the TSP has three operators: <b>2-opt</b> (reverse a segment), <b>swap</b> (exchange two cities) and <b>relocate</b> (move one city). Each step picks an operator, tries one random move with it, and keeps the move only if the tour gets shorter. The two versions differ only in how they pick the operator:</p>
<ul class="gpt-points">
  <li><b>Uniform</b> (no learning): picks each operator with probability 1/3 at every step, however well it has done so far. This is the baseline.</li>
  <li><b>Adaptive pursuit</b> (online learning) <cite class="eml-cite">[<a href="https://doi.org/10.1145/1068009.1068251" title="An adaptive pursuit strategy for allocating operator probabilities — GECCO">Thierens, 2005</a>, GECCO]</cite>: keeps, for each of the <i>K</i> = 3 operators, a <b>quality estimate</b> <i>Q</i> and a <b>selection probability</b> <i>P</i> (initially 1/<i>K</i>). After every move, it updates them in three steps:
    <ol>
      <li><b>Reward.</b> <i>r</i> measures how good the move was: by default, the percentage by which it shortened the tour (0 if the move was rejected). The demo also offers a <b>success</b> reward: <i>r</i> = 1 if the move was accepted, 0 otherwise.</li>
      <li><b>Quality.</b> Only the operator just used is updated: <i>Q</i> ← <i>Q</i> + <b>α</b> (<i>r</i> − <i>Q</i>), with <b>learning rate</b> α between 0 and 1. This moving average weights recent rewards most, so <i>Q</i> follows the operator's current usefulness as the search moves on.</li>
      <li><b>Pursuit.</b> The operator with the highest <i>Q</i> is the current winner. Every probability moves a fraction <b>β</b> (the <b>pursuit rate</b>) of the way towards a target: <i>P</i> ← <i>P</i> + β (target − <i>P</i>), where the target is <i>P</i><sub>max</sub> = 1 − (<i>K</i> − 1) <i>P</i><sub>min</sub> for the winner and <b><i>P</i><sub>min</sub></b> for the others. The probabilities always sum to 1, and none falls below <i>P</i><sub>min</sub>, so the other operators are still tried now and then and can take over if they become more useful.</li>
    </ol>
    The probabilities "pursue" the current best operator. Thierens proposed this instead of <b>probability matching</b>, which sets each <i>P</i> in proportion to <i>Q</i> and so gives the best operator a smaller share when all operators earn similar rewards.</li>
</ul>
<p>Each parameter controls a trade-off, which you can explore in Demo 6:</p>
<p class="eml-tcap">The parameters of adaptive pursuit (defaults in the demo in brackets).</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design eml-table--rows">
<thead><tr><th>Parameter</th><th>Small values</th><th>Large values</th></tr></thead>
<tbody>
<tr><th scope="row">Learning rate α (0.1)</th><td><i>Q</i> averages over many past moves: stable, but slow to react, so the probabilities move away from uniform later. α = 0 never learns.</td><td><i>Q</i> follows only the last few rewards, and most moves earn no reward, so the winner changes very often. At α = 1, <i>Q</i> is just the last reward, the winner is nearly random at every move, and selection ends up close to uniform.</td></tr>
<tr><th scope="row">Pursuit rate β (0.005)</th><td>The probabilities drift slowly, so selection stays close to uniform for longer. β = 0 is uniform selection.</td><td>The probabilities jump to the current winner almost at once, between <i>P</i><sub>max</sub> and <i>P</i><sub>min</sub>: greedy, and sensitive to a lucky reward.</td></tr>
<tr><th scope="row">Minimum probability <i>P</i><sub>min</sub> (0.1)</th><td>Strong exploitation of the winner; losing operators are rarely tried, so a change in which operator is best is noticed late. With <i>P</i><sub>min</sub> = 0, a losing operator's probability falls to almost 0; its <i>Q</i> is then never updated, and it returns only if the other operators' <i>Q</i> fall below its old estimate.</td><td>More exploration. <i>P</i><sub>min</sub> = 1/<i>K</i> ≈ 0.33 makes every target 1/<i>K</i>: uniform selection.</td></tr>
</tbody></table></div>


<div class="gpt-demo" data-demo="aos" data-code="emlco6_operator_selection.py">
  <div class="gpt-demo__title"><i class="fas fa-sliders-h" aria-hidden="true"></i> Demo 6 · Adaptive operator selection in local search</div>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li>Choose the <b>instance type</b>: 50 cities spread uniformly, or in clusters.</li>
    <li><b>Set the adaptive pursuit parameters</b> (explained above): the reward, the learning rate α, the pursuit rate β and the minimum probability <i>P</i><sub>min</sub>. <b>Default settings</b> restores α = 0.1, β = 0.005 and <i>P</i><sub>min</sub> = 0.1.</li>
    <li>Press <b>Run on a new instance</b> (press it again to stop). Two local searches start from the same random tour and try 20,000 moves each: one picks among 2-opt, swap and relocate <b>uniformly at random</b>, the other <b>adaptively</b>, with your parameters.</li>
    <li><b>Top chart:</b> the tour length of both versions. <b>Bottom chart:</b> the adaptive version's selection probability <i>P</i> of each operator, averaged over each block of 400 moves, with dashed lines at <i>P</i><sub>max</sub> and <i>P</i><sub>min</sub>. The map shows the adaptive version's current tour, and the text above the charts gives the numbers.</li>
    <li><b>Compare settings:</b> change a parameter and press <b>Re-run this instance</b>. The instance, the starting tour and the uniform run stay the same, so any change in the adaptive run comes from your parameters.</li>
  </ol></div>
  <div class="gpt-controls">
    <label>Instance type <select data-kind><option value="uniform">Uniform (50 cities)</option><option value="clustered">Clustered (50 cities)</option></select></label>
    <label>Reward <select data-reward><option value="improve">Improvement (%)</option><option value="success">Success (0 or 1)</option></select></label>
  </div>
  <div class="gpt-controls eml-hp">
    <label>Learning rate α <input type="range" data-range="alpha" min="0" max="1" step="0.01" value="0.1"> <output data-out="alpha"></output></label>
    <label>Pursuit rate β <input type="range" data-range="beta" min="0" max="0.1" step="0.001" value="0.005"> <output data-out="beta"></output></label>
    <label><span>Min. probability <i>P</i><sub>min</sub></span> <input type="range" data-range="pmin" min="0" max="0.33" step="0.01" value="0.1"> <output data-out="pmin"></output></label>
    <div class="eml-hp__btns">
      <button type="button" class="btn-action btn-action--primary" data-act="run">Run on a new instance</button>
      <button type="button" class="btn-action" data-act="rerun" disabled>Re-run this instance</button>
      <button type="button" class="btn-action" data-act="reset">Default settings</button>
    </div>
  </div>
  <p class="gpt-stats" data-status>Press <b>Run</b>: both versions start from the same random tour and use the same random numbers where possible.</p>
  <div class="eml-aos-grid">
    <figure class="eml-fig"><svg class="gpt-chart" data-plot="len" viewBox="0 0 324 346" role="img" aria-label="Tour length over moves"></svg><figcaption>Tour length against moves tried, for adaptive and uniform random operator selection.</figcaption></figure>
    <figure class="eml-fig"><svg class="gpt-chart" data-plot="prob" viewBox="0 0 324 346" role="img" aria-label="Operator probabilities over moves"></svg><figcaption>Adaptive selection: the probability <i>P</i> of choosing each operator, averaged over each block of 400 moves, with <i>P</i><sub>max</sub> and <i>P</i><sub>min</sub> dashed.</figcaption></figure>
    <figure class="eml-fig"><svg class="eml-map" data-map viewBox="0 0 324 324" role="img" aria-label="Current tour of the adaptive search"></svg><figcaption>Current tour of the adaptive search on the 50-city instance.</figcaption></figure>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> run it a few times on each instance type with the default settings. Early in the search, while improving moves are easy to find, the adaptive version usually gives 2-opt the highest probability and swap the lowest. Later, improvements become rare, the reward signal becomes noisy, and both versions end with similar tours. Single runs fluctuate a lot. Then use <b>Re-run this instance</b> to compare settings:
  <ul>
    <li><b>Pursuit rate:</b> with <b>β = 0.001</b>, the probabilities leave 1/3 slowly and smoothly; with <b>β = 0.1</b>, they swing between <i>P</i><sub>max</sub> and <i>P</i><sub>min</sub>.</li>
    <li><b>Why these defaults?</b> Try <b>β = 0.02</b> and <b><i>P</i><sub>min</sub> = 0.05</b>. The probabilities lock onto one operator for hundreds of moves, then flip to another. The losing operators are rarely tried, so their <i>Q</i> stays at an old value; the winner earns mostly zero rewards, so its <i>Q</i> sinks below that old value and the lead changes on noise. A slower β and a larger <i>P</i><sub>min</sub> keep every <i>Q</i> up to date.</li>
    <li><b>Minimum probability:</b> with <b><i>P</i><sub>min</sub> = 0</b>, an operator's probability can drop to 0 for long stretches; with <b><i>P</i><sub>min</sub> = 0.33</b>, all three stay at 1/3 and the adaptive run behaves like the uniform one.</li>
    <li><b>Learning rate:</b> with <b>α = 1</b>, the probabilities stay close to 1/3, although the winner changes all the time. Why? (Hint: most moves earn a reward of 0.)</li>
    <li><b>Success reward:</b> every accepted move counts the same, whatever its size. Does 2-opt still get the highest probability early on?</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> over 20 instances per type, with the default settings adaptive and uniform selection gave similar tours after 2,000 moves (7.67 vs 7.69 on uniform instances, 3.64 vs 3.68 on clustered) and slightly shorter tours after 20,000 (5.94 vs 5.98, 2.95 vs 2.98); 2-opt took about 42% of the moves in the first 4,000, falling to about 35% later. With β = 0.02 and <i>P</i><sub>min</sub> = 0.05, adaptive selection was faster early on uniform instances (7.36 after 2,000 moves) but its probabilities swing much more. The benefit of adaptive operator selection depends on the operator set, the reward definition, the parameters and the budget; with a good fixed operator mix, adaptation may bring little.</p>

<h2 id="ml-search">6. Machine Learning Guides the Search Inside EC Solvers</h2>

<p>Section 5 tuned the solver from the outside. ML can also work <b>inside</b> a run and tell the solver where to look. Each subsection answers one question: which solution components are promising (<a href="#heatmap">6.1</a>), which part of a solution to change (<a href="#lns">6.2</a>), and which new solutions to try (<a href="#generative">6.3</a>). Across the literature, the most competitive results often come from such <b>combinations</b> of learned models and search, rather than from learning alone.</p>

<h3 id="heatmap">6.1 Heatmaps that prune and bias the search</h3>
<p>A <b>heatmap</b> is an estimate, for each solution component (such as an edge of a TSP), of how likely it is to appear in a good solution. Two questions matter: how the heatmap <b>guides the search</b>, and how the heatmap is <b>obtained</b>, whether learned, generated or computed directly. Demo 7 then trains a simple heatmap and uses it to guide ant colony optimisation.</p>

<h4 id="heatmap-use">How a heatmap guides the search</h4>
<p>A heatmap is only an estimate, so it is rarely decoded greedily into a solution. Instead, a search algorithm uses it to decide where to look.</p>
<p class="eml-tcap">Ways to use a heatmap in search, with examples.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Use</th><th>Example</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Prune the search space</th><td><b>Candidate sets for LKH</b></td><td>The heatmap builds the candidate edge lists of the strong LKH local search, which only tries moves along candidate edges. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2110.07983" title="NeuroLKH — NeurIPS">Xin et al., 2021</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Problem reduction</b></td><td>Edges with a low score are removed before an exact or heuristic solver runs on the smaller problem; a second stage can sparsify the graph further. <cite class="eml-cite">[<a href="/publications/" title="Machine learning-based two-stage graph sparsification for the travelling salesman problem — PRICAI">Lin et al., 2026</a>, PRICAI; <a href="https://doi.org/10.1007/s00291-020-00604-x" title="Generalization of machine learning for problem reduction: a case study on travelling salesman problems — OR Spectrum">Sun et al., 2021</a>, OR Spectrum]</cite></td></tr>
<tr><td><b>Subset problems</b></td><td>The same idea for vertices: vertices unlikely to be in any optimal solution are removed before maximum clique enumeration. <cite class="eml-cite">[<a href="https://doi.org/10.1609/aaai.v33i01.33012314" title="Fine-grained search space classification for hard enumeration variants of subset problems — AAAI">Lauri &amp; Dutta, 2019</a>, AAAI]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Bias construction</th><td><b>DeepACO</b></td><td>The heatmap replaces the hand-made heuristic information η of ant colony optimisation. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-1895" title="DeepACO — NeurIPS">Ye et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><td><b>GFACS</b></td><td>As DeepACO, with a heatmap trained for diverse solutions (see below). <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2403.07041" title="Ant colony sampling with GFlowNets for combinatorial optimization — AISTATS">Kim et al., 2025</a>, AISTATS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Guide tree search</th><td><b>Beam search</b></td><td>Builds tours edge by edge and keeps the partial tours with the highest heatmap probability. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1906.01227" title="An efficient graph convolutional network technique for the travelling salesman problem — arXiv">Joshi et al., 2019</a>, arXiv]</cite></td></tr>
<tr><td><b>Monte Carlo tree search</b></td><td>The heatmap sets the prior of each move in MCTS, which then improves tours with k-opt moves. <cite class="eml-cite">[<a href="https://doi.org/10.1609/aaai.v35i8.16916" title="Generalize a small pre-trained model to arbitrarily large TSP instances — AAAI">Fu et al., 2021</a>, AAAI]</cite></td></tr>
<tr><th scope="row">Warm-start an exact solver</th><td><b>Solution prediction for MIP</b></td><td>The "heatmap" is a predicted value for each binary variable; a constraint keeps the MIP solver near the prediction, so it finds good solutions sooner. <cite class="eml-cite">[<a href="https://doi.org/10.1609/aaai.v34i02.5503" title="Accelerating primal solution findings for mixed integer programs based on solution prediction — AAAI">Ding et al., 2020</a>, AAAI]</cite></td></tr>
</tbody></table></div>

<h4 id="heatmap-learn">How a heatmap is obtained</h4>
<p>Heatmaps differ in where the training signal comes from: <b>labels</b> from solved instances, <b>rewards</b> from the solutions the search builds, a <b>surrogate loss</b>, a <b>generative model</b> of good solutions, or no learning at all.</p>
<p class="eml-tcap">How heatmaps are obtained, with examples.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Approach</th><th>Example</th><th>How it obtains the heatmap</th></tr></thead>
<tbody>
<tr><th scope="row">Supervised, hand-crafted features</th><td><b>Edge classifiers</b></td><td>Each edge of solved instances is labelled 1 if it is in the optimal tour (from the Concorde solver) and 0 otherwise. It is described by four cost features (its cost compared with the cheapest edges at its two ends) and two statistics from many random tours (how often it appears in the shorter ones, and how its presence correlates with tour length). A support vector machine learns to classify the edges; its score is the heatmap. <cite class="eml-cite">[<a href="https://doi.org/10.1007/s00291-020-00604-x" title="Generalization of machine learning for problem reduction: a case study on travelling salesman problems — OR Spectrum">Sun et al., 2021</a>, OR Spectrum]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="3">Supervised, graph neural networks</th><td><b>GCN heatmap</b></td><td>A deep graph convolutional network reads the city coordinates and distances and outputs a probability for every edge. It is trained with a cross-entropy loss against optimal tours from Concorde. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1906.01227" title="An efficient graph convolutional network technique for the travelling salesman problem — arXiv">Joshi et al., 2019</a>, arXiv]</cite></td></tr>
<tr><td><b>Att-GCN</b></td><td>A graph network is trained the same way, but only on small instances. For a large instance, many small subgraphs are sampled and rescaled, the network predicts a heatmap for each, and the sub-heatmaps are merged into one heatmap for the whole instance. <cite class="eml-cite">[<a href="https://doi.org/10.1609/aaai.v35i8.16916" title="Generalize a small pre-trained model to arbitrarily large TSP instances — AAAI">Fu et al., 2021</a>, AAAI]</cite></td></tr>
<tr><td><b>NeuroLKH</b></td><td>A sparse graph network, which only looks at each city's nearest neighbours, outputs a score for each edge and a penalty for each city. The edge scores are trained to match optimal tours (supervised). The penalties need no labels: they are trained to make the 1-tree lower bound on the tour length as large as possible, the same goal LKH pursues when it computes penalties itself (unsupervised). <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2110.07983" title="NeuroLKH — NeurIPS">Xin et al., 2021</a>, NeurIPS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Reinforcement learning <small>(no labels; as in Demo 7)</small></th><td><b>DeepACO</b></td><td>A graph network outputs the heatmap, and ants build tours from it. The network is trained with policy gradients (REINFORCE): edges used in tours shorter than the average of the batch are made more likely. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-1895" title="DeepACO — NeurIPS">Ye et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><td><b>DIMES</b></td><td>The heatmap is a set of continuous parameters over the edges that defines a distribution of tours. A graph network outputs these parameters, and REINFORCE trains it on many tours sampled in parallel. Meta-learning gives a starting point from which a few fine-tuning steps adapt the heatmap to each test instance. <cite class="eml-cite">[<a href="https://doi.org/10.52202/068431-1851" title="DIMES: a differentiable meta solver for combinatorial optimization problems — NeurIPS">Qiu et al., 2022</a>, NeurIPS]</cite></td></tr>
<tr><th scope="row">GFlowNets</th><td><b>GFACS</b></td><td>A graph network outputs the heatmap, as in DeepACO, but it is trained with a GFlowNet objective instead of REINFORCE. The ants then sample good tours more often, while still producing many different ones, not just the single best one. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2403.07041" title="Ant colony sampling with GFlowNets for combinatorial optimization — AISTATS">Kim et al., 2025</a>, AISTATS]</cite></td></tr>
<tr><th scope="row">Unsupervised surrogate loss</th><td><b>UTSP</b></td><td>A graph network outputs the heatmap and is trained with no solved instances. Its loss has two parts: the total edge length weighted by the heatmap, which favours short edges, and a surrogate term that pushes the heatmap to describe a single closed cycle through all cities. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-2047" title="Unsupervised learning for solving the travelling salesman problem — NeurIPS">Min et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Generative (diffusion)</th><td><b>DIFUSCO</b></td><td>Training takes optimal solutions, written as 0/1 edge indicators, adds random noise to them (Gaussian or Bernoulli) and teaches a graph network to remove it. To produce a heatmap, the network starts from pure noise and removes it step by step; repeating this with different noise gives several heatmaps. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-0164" title="DIFUSCO: graph-based diffusion solvers for combinatorial optimization — NeurIPS">Sun &amp; Yang, 2023</a>, NeurIPS]</cite></td></tr>
<tr><td><b>T2T</b></td><td>Trained as a diffusion model, like DIFUSCO. At test time, it repeatedly adds some noise to the current solution and removes it again, using the gradient of the objective to steer each step towards shorter tours. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-2176" title="T2T: from distribution learning in training to gradient search in testing for combinatorial optimization — NeurIPS">Li et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><th scope="row">No learning</th><td><b>SoftDist</b></td><td>No training. Each edge gets a score from a softmax over the negative edge lengths at each city, so short edges get high scores. One temperature parameter, tuned on validation instances, sets how sharply the scores favour short edges. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2406.03503" title="Position: rethinking post-hoc search-based neural approaches for solving large-scale traveling salesman problems — ICML">Xia et al., 2024</a>, ICML]</cite></td></tr>
</tbody></table></div>
<p>Supervised methods need solved instances, which become expensive for large problems; RL, GFlowNet and unsupervised methods avoid labels but are harder to train. Many methods are trained on small instances and must <b>generalise</b> to larger ones, by sparse graphs, subgraph merging or per-instance adaptation. <a href="#neural">Section 7</a> returns to DIMES and DIFUSCO as neural solvers.</p>


<div class="gpt-demo" data-demo="heatmap" data-code="emlco7_heatmap.py">
  <div class="gpt-demo__title"><i class="fas fa-fire" aria-hidden="true"></i> Demo 7 · Train a heatmap, then let it guide ant colony optimisation</div>
  <p class="eml-simnote">A small version of DeepACO <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-1895" title="DeepACO — NeurIPS">Ye et al., 2023</a>, NeurIPS]</cite>: the heatmap is trained by reinforcement learning and then replaces the heuristic information η of the ACO you met in Demo 2. Instead of a graph neural network, the heatmap is a simple formula with three learned weights.</p>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Stage 1:</b> choose the instance type and the number of epochs, then press <b>Train the heatmap</b>. In each epoch, 20 ants build tours on each of 20 training instances using the heatmap alone, and REINFORCE makes the choices of the shorter-than-average tours more likely. Watch the training curve fall and the heatmap on a training instance sharpen.</li>
    <li><b>Stage 2:</b> press <b>Run on a new instance</b>. ACO runs on one unseen, larger instance twice, side by side and with the same random numbers: once guided by the learned heatmap, once by the classic 1/<i>d</i><sup>β</sup>. The two maps show each version's best tour so far over its heuristic information (shading), and the chart draws both convergence curves, iteration by iteration.</li>
    <li>Change <b>β</b> of the classic heuristic and press <b>Re-run this instance</b>: the instance and the random numbers stay the same, so only β changes the outcome.</li>
  </ol></div>

  <div class="eml-stage eml-stage--train">
    <p class="eml-stage__head"><span class="eml-stage__tag">Stage 1 · Training</span> <i class="fas fa-fire" aria-hidden="true"></i> <b>Reinforcement learning shapes the heatmap</b></p>
    <p class="eml-stage__sub">Training sees only the 20 training instances (30 cities each) and needs no optimal tours: the only signal is the length of the tours the ants build. The weights start at 0, a uniform heatmap.</p>
    <div class="gpt-controls eml-hp">
      <label>Instance type <select data-kind><option value="uniform">Uniform</option><option value="clustered">Clustered</option></select></label>
      <label>Epochs <input type="range" data-range="epochs" min="10" max="150" step="10" value="60"> <output data-out="epochs"></output></label>
      <div class="eml-hp__btns"><button type="button" class="btn-action btn-action--primary" data-act="train">Train the heatmap</button></div>
    </div>
    <p class="gpt-stats" data-status="train">Press <b>Train the heatmap</b>: 60 epochs take about half a second, shown step by step.</p>
    <div class="gpt-formula eml-formula" data-formula>Heatmap: <i>appears during training</i></div>
    <div class="eml-hm-grid eml-hm-grid--train">
      <figure class="eml-fig"><svg class="gpt-chart" data-plot="train" viewBox="0 0 324 346" role="img" aria-label="Training curve"></svg><figcaption>Mean length of the tours the ants sample from the heatmap alone, ÷ the nearest-neighbour tour, averaged over the training instances (lower is better).</figcaption></figure>
      <figure class="eml-fig"><svg class="eml-map" data-map="train" viewBox="0 0 324 324" role="img" aria-label="Heatmap on a training instance"></svg><figcaption>The heatmap on one training instance: the darker and thicker an edge, the more likely an ant at either end is to take it (from the heatmap alone, before pheromone).</figcaption></figure>
    </div>
  </div>

  <div class="eml-stage eml-stage--test">
    <p class="eml-stage__head"><span class="eml-stage__tag">Stage 2 · Deployment</span> <i class="fas fa-rocket" aria-hidden="true"></i> <b>ACO guided by the heatmap on unseen instances</b></p>
    <p class="eml-stage__sub">The weights are now fixed. Each run takes one unseen 50-city instance of the same type, larger than the training instances, and runs ACO (20 ants, 100 iterations) with each kind of heuristic information η.</p>
    <div class="gpt-controls eml-hp">
      <label>Classic β <input type="range" data-range="beta" min="1" max="6" step="0.5" value="2"> <output data-out="beta"></output></label>
      <div class="eml-hp__btns"><button type="button" class="btn-action btn-action--primary" data-act="run" disabled>Run on a new instance</button><button type="button" class="btn-action" data-act="rerun" disabled>Re-run this instance</button></div>
    </div>
    <p class="gpt-stats" data-status="test">Train the heatmap first.</p>
    <div class="eml-hm-grid eml-hm-grid--test">
      <figure class="eml-fig"><svg class="eml-map" data-map="learned" viewBox="0 0 324 324" role="img" aria-label="Best tour so far of ACO guided by the learned heatmap"></svg><figcaption>ACO guided by the <b>learned heatmap</b> (shading) on unseen instance <span data-v="inst">–</span>: best tour so far after iteration <span data-v="it">–</span>, length <b data-v="ll">–</b>.</figcaption></figure>
      <figure class="eml-fig"><svg class="eml-map" data-map="classic" viewBox="0 0 324 324" role="img" aria-label="Best tour so far of ACO guided by the classic heuristic"></svg><figcaption>ACO guided by the <b>classic 1/<i>d</i><sup>β</sup></b> (β = <span data-v="beta">2</span>; shading) on the same instance: best tour so far after iteration <span data-v="it">–</span>, length <b data-v="lc">–</b>.</figcaption></figure>
      <figure class="eml-fig"><svg class="gpt-chart" data-plot="conv" viewBox="0 0 324 346" role="img" aria-label="Convergence of the two ACO versions"></svg><figcaption>Best tour so far ÷ the nearest-neighbour tour, iteration by iteration, for the two ACO versions on this instance (lower is better).</figcaption></figure>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li><b>Learned vs classic:</b> with the default β = 2, run a few new instances: the learned heatmap is ahead from the first iteration and ends with the shorter tour (on all of the first 10 instances of either type). Now raise <b>β to 6</b> and re-run: the classic heuristic catches up, and each version wins about half the time. Look at the learned weight on log relative length (about −4.8, like β = 4.8): training has rediscovered a sharp preference for short edges, plus a bonus for mutual near neighbours. A hand-tuned distance heatmap is a strong rival, which is the point of the SoftDist debate <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2406.03503" title="Position: rethinking post-hoc search-based neural approaches for solving large-scale traveling salesman problems — ICML">Xia et al., 2024</a>, ICML]</cite>.</li>
    <li><b>Fewer epochs:</b> train for 10 or 20 epochs. How far does the heatmap get, and does ACO still benefit?</li>
    <li><b>Instance types:</b> train on uniform instances, then switch to clustered and retrain. Do the learned weights change?</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> with the default 60 epochs, averaged over the first 10 unseen 50-city instances, ACO reached 0.88 (uniform) and 0.86 (clustered) of the nearest-neighbour tour after 100 iterations with the learned heatmap; 0.98 and 0.94 with 1/<i>d</i><sup>2</sup>; and 0.88 and 0.87 with 1/<i>d</i><sup>6</sup>. Single instances vary. With three weights, the heatmap can only reweight distance and neighbour ranks; DeepACO's graph neural network can learn far richer patterns, and pays off most when good components are <i>not</i> obvious from distances.</p>

<p>Heatmaps also have known <b>issues</b>:</p>
<ul class="gpt-points">
  <li><b>Symmetry.</b> When an instance has many optimal solutions (symmetries), the heatmap averages them: in the maximum independent set problem, every node may be equally likely, which carries no information.</li>
  <li><b>Feasibility.</b> Some components essential to feasibility do not look like typical solution components, so pruning by the heatmap can remove them <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-032-21480-5_13" title="Search space reduction through machine learning for the electric autonomous dial-a-ride problem — LOD">Bresich et al., 2025</a>, LOD]</cite>.</li>
</ul>

<h3 id="lns">6.2 Learning which part of a solution to change</h3>
<p>Most improvement steps change only <b>part</b> of a solution and keep the rest:</p>
<ul>
  <li>a <b>mutation</b> changes a few genes;</li>
  <li>a <b>local search</b> move swaps or reverses a few elements;</li>
  <li>a <b>ruin-and-recreate</b> (destroy-and-repair) step removes some components and puts them back, as in large neighbourhood search (LNS);</li>
  <li>a <b>decomposition</b> step fixes most of the solution and hands the rest, a sub-problem, to an exact solver.</li>
</ul>
<p>Each step must decide <b>where</b> to change. In a large solution, most parts are already fine, so a random choice wastes most of the effort. A good choice frees components that are wrong <i>together</i>, so that they can be fixed together.</p>
<p>A learned model turns this decision into a <b>prediction</b>. It scores each candidate part (a set of genes, variables, customers or jobs) by how much changing it is expected to improve the <b>current</b> solution, and the operator then works on the high-scoring parts. The model sees only cheap <b>features</b> of how the part sits in the current solution; the expensive test, actually changing the part, is needed only to create training data. There are several ways to learn the scores:</p>
<ul>
  <li><b>Supervised regression:</b> change many parts, record each improvement, and fit a model that predicts it (the example below).</li>
  <li><b>Imitation and contrastive learning:</b> learn to rank parts the way a slow expert would, from the expert's good and bad choices.</li>
  <li><b>Reinforcement learning:</b> no labels; the improvement after each step is the reward, so the model can also learn choices that pay off only several steps later.</li>
  <li><b>Online model building:</b> during the run, learn from the population which variables depend on each other, and change those groups together (linkage learning).</li>
</ul>

<h4 id="rebuild-example">Example: learning where to rebuild a tour</h4>
<p>The tours built by nearest neighbour in <a href="#gp-tsp">Section 2.1</a> are mostly good but have a few bad spots. An improvement step <b>rebuilds a region</b>: it removes a city and its 5 nearest cities from the tour and puts them back where they add the least length, trying every insertion order. Rebuilding one region takes much more time than computing a few features, so we want to know <i>before</i> rebuilding which region is worth it.</p>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 1</span> <b>Collect examples</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">Take the nearest-neighbour tour on each of 10 <b>training instances</b> (30 random cities each). Form 30 regions per instance, one around each city, and rebuild each region. The <b>label</b> is the improvement, as a percentage of the tour length (0 if the tour gets no shorter).</p>
      <p><b>Example.</b> On training instance 3 (right), rebuilding three regions gives very different results:</p>
      <ul class="eml-ex__list">
        <li><span class="eml-ex__key eml-rb-key--a"></span><b>Region A</b>: 10.5% shorter (4.98 → 4.46). Its tour edges take detours and cross other edges.</li>
        <li><span class="eml-ex__key eml-rb-key--b"></span><b>Region B</b>: 1.1% shorter.</li>
        <li><span class="eml-ex__key eml-rb-key--c"></span><b>Region C</b>: 0%. Rebuilding it finds nothing better, so the rebuild was wasted.</li>
      </ul>
      <p>Over the 300 regions, 80% improve the tour at all, but by very different amounts.</p>
    </div>
    <figure class="eml-fig eml-ex__fig eml-ex__pair"><div class="eml-pair">
<figure><svg class="eml-map" viewBox="0 0 324 324" role="img" aria-label="Training instance 3: the current tour with three regions A, B and C"><rect x="1" y="1" width="322" height="322" rx="8" class="eml-map-bg"/><path d="M150.5,271.5L174.9,249.5L259.7,188.3L294.4,258.5L269.2,301.9Z" class="eml-rb-hull eml-rb--a"/><path d="M19.8,80.2L52.6,42.3L60.7,37.4L79.6,97.5L78.8,167.2Z" class="eml-rb-hull eml-rb--b"/><path d="M157.3,188.5L206.4,81.4L213.9,148.1Z" class="eml-rb-hull eml-rb--c"/><path d="M123.2,286.8L150.5,271.5L174.9,249.5L157.3,188.5L173.7,161.3L182.7,148.9L190.7,158.4L213.9,148.1L259.7,188.3L287.7,175.0L284.0,167.5L266.3,82.6L286.6,57.3L296.7,57.3L206.4,81.4L177.3,65.6L148.1,61.2L145.1,40.4L60.7,37.4L52.6,42.3L34.6,88.8L19.8,80.2L79.6,97.5L78.8,167.2L79.4,169.6L75.5,264.0L99.0,265.0L269.2,301.9L274.7,274.5L294.4,258.5Z" class="eml-tour"/><circle cx="123.2" cy="286.8" r="4.2" class="eml-city"/><circle cx="75.5" cy="264.0" r="4.2" class="eml-city"/><circle cx="182.7" cy="148.9" r="4.2" class="eml-city"/><circle cx="266.3" cy="82.6" r="4.2" class="eml-city"/><circle cx="269.2" cy="301.9" r="4.2" class="eml-city"/><circle cx="150.5" cy="271.5" r="4.2" class="eml-city"/><circle cx="206.4" cy="81.4" r="4.2" class="eml-city"/><circle cx="173.7" cy="161.3" r="4.2" class="eml-city"/><circle cx="34.6" cy="88.8" r="4.2" class="eml-city"/><circle cx="190.7" cy="158.4" r="4.2" class="eml-city"/><circle cx="60.7" cy="37.4" r="4.2" class="eml-city"/><circle cx="284.0" cy="167.5" r="4.2" class="eml-city"/><circle cx="157.3" cy="188.5" r="4.2" class="eml-city"/><circle cx="174.9" cy="249.5" r="4.2" class="eml-city"/><circle cx="99.0" cy="265.0" r="4.2" class="eml-city"/><circle cx="287.7" cy="175.0" r="4.2" class="eml-city"/><circle cx="286.6" cy="57.3" r="4.2" class="eml-city"/><circle cx="79.4" cy="169.6" r="4.2" class="eml-city"/><circle cx="148.1" cy="61.2" r="4.2" class="eml-city"/><circle cx="259.7" cy="188.3" r="4.2" class="eml-city"/><circle cx="294.4" cy="258.5" r="4.2" class="eml-city"/><circle cx="78.8" cy="167.2" r="4.2" class="eml-city"/><circle cx="145.1" cy="40.4" r="4.2" class="eml-city"/><circle cx="177.3" cy="65.6" r="4.2" class="eml-city"/><circle cx="19.8" cy="80.2" r="4.2" class="eml-city"/><circle cx="296.7" cy="57.3" r="4.2" class="eml-city"/><circle cx="52.6" cy="42.3" r="4.2" class="eml-city"/><circle cx="274.7" cy="274.5" r="4.2" class="eml-city"/><circle cx="79.6" cy="97.5" r="4.2" class="eml-city"/><circle cx="213.9" cy="148.1" r="4.2" class="eml-city"/><text x="237.2" y="264.4" text-anchor="middle" class="eml-rb-lab eml-rb-lab--a">A</text><text x="54.4" y="92.6" text-anchor="middle" class="eml-rb-lab eml-rb-lab--b">B</text><text x="187.4" y="154.8" text-anchor="middle" class="eml-rb-lab eml-rb-lab--c">C</text></svg><figcaption>Current tour, length 4.98</figcaption></figure>
<figure><svg class="eml-map" viewBox="0 0 324 324" role="img" aria-label="The tour after rebuilding region A"><rect x="1" y="1" width="322" height="322" rx="8" class="eml-map-bg"/><path d="M150.5,271.5L174.9,249.5L259.7,188.3L294.4,258.5L269.2,301.9Z" class="eml-rb-hull eml-rb--a"/><path d="M123.2,286.8L150.5,271.5L174.9,249.5L157.3,188.5L173.7,161.3L182.7,148.9L190.7,158.4L213.9,148.1L259.7,188.3L274.7,274.5L269.2,301.9L294.4,258.5L287.7,175.0L284.0,167.5L266.3,82.6L286.6,57.3L296.7,57.3L206.4,81.4L177.3,65.6L148.1,61.2L145.1,40.4L60.7,37.4L52.6,42.3L34.6,88.8L19.8,80.2L79.6,97.5L78.8,167.2L79.4,169.6L75.5,264.0L99.0,265.0Z" class="eml-tour"/><circle cx="123.2" cy="286.8" r="4.2" class="eml-city"/><circle cx="75.5" cy="264.0" r="4.2" class="eml-city"/><circle cx="182.7" cy="148.9" r="4.2" class="eml-city"/><circle cx="266.3" cy="82.6" r="4.2" class="eml-city"/><circle cx="269.2" cy="301.9" r="4.2" class="eml-city"/><circle cx="150.5" cy="271.5" r="4.2" class="eml-city"/><circle cx="206.4" cy="81.4" r="4.2" class="eml-city"/><circle cx="173.7" cy="161.3" r="4.2" class="eml-city"/><circle cx="34.6" cy="88.8" r="4.2" class="eml-city"/><circle cx="190.7" cy="158.4" r="4.2" class="eml-city"/><circle cx="60.7" cy="37.4" r="4.2" class="eml-city"/><circle cx="284.0" cy="167.5" r="4.2" class="eml-city"/><circle cx="157.3" cy="188.5" r="4.2" class="eml-city"/><circle cx="174.9" cy="249.5" r="4.2" class="eml-city"/><circle cx="99.0" cy="265.0" r="4.2" class="eml-city"/><circle cx="287.7" cy="175.0" r="4.2" class="eml-city"/><circle cx="286.6" cy="57.3" r="4.2" class="eml-city"/><circle cx="79.4" cy="169.6" r="4.2" class="eml-city"/><circle cx="148.1" cy="61.2" r="4.2" class="eml-city"/><circle cx="259.7" cy="188.3" r="4.2" class="eml-city"/><circle cx="294.4" cy="258.5" r="4.2" class="eml-city"/><circle cx="78.8" cy="167.2" r="4.2" class="eml-city"/><circle cx="145.1" cy="40.4" r="4.2" class="eml-city"/><circle cx="177.3" cy="65.6" r="4.2" class="eml-city"/><circle cx="19.8" cy="80.2" r="4.2" class="eml-city"/><circle cx="296.7" cy="57.3" r="4.2" class="eml-city"/><circle cx="52.6" cy="42.3" r="4.2" class="eml-city"/><circle cx="274.7" cy="274.5" r="4.2" class="eml-city"/><circle cx="79.6" cy="97.5" r="4.2" class="eml-city"/><circle cx="213.9" cy="148.1" r="4.2" class="eml-city"/><text x="237.2" y="264.4" text-anchor="middle" class="eml-rb-lab eml-rb-lab--a">A</text></svg><figcaption>After rebuilding A, length 4.46</figcaption></figure>
</div><figcaption>Training instance 3: three regions of 6 cities each, and the tour after rebuilding region A.</figcaption></figure>
  </div>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 2</span> <b>Learn to predict the improvement</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">Describe each region by two <b>features</b>, computed from the current tour alone, without rebuilding:</p>
      <ul class="eml-ex__list">
        <li><b>detour</b>: the extra length the tour pays to visit each city of the region, <i>d</i>(prev, <i>c</i>) + <i>d</i>(<i>c</i>, next) − <i>d</i>(prev, next), averaged over the region and divided by the mean nearest-neighbour distance;</li>
        <li><b>crossings</b>: the number of crossings that involve the tour edges of the region.</li>
      </ul>
      <p>Least squares on the 300 examples gives the model</p>
      <p class="eml-rb-formula">predicted improvement (%) = 4.5 × detour + 1.2 × crossings − 1.1</p>
      <p><b>Example.</b> Region A (detour 0.82, 2 crossings) is predicted to improve by 5.0% (actual 10.5%); B (detour 0.64, 1 crossing) by 3.0% (actual 1.1%); C (detour 0.34, 1 crossing) by 1.7% (actual 0%). The predictions are far from exact, but they put the three regions in the right order, and over the 300 regions (right) they are clearly correlated with the actual improvement (correlation 0.64). That is all we need to <b>rank</b> the regions.</p>
    </div>
    <figure class="eml-fig eml-ex__fig"><svg class="gpt-chart" viewBox="0 0 520 300" role="img" aria-label="Predicted against actual improvement for the 300 training regions"><line x1="52" x2="508" y1="260.0" y2="260.0" class="eml-vx-grid"/><text x="46" y="264.0" text-anchor="end" class="eml-vx-s">0%</text><text x="52.0" y="276" text-anchor="middle" class="eml-vx-s">0%</text><line x1="52" x2="508" y1="232.9" y2="232.9" class="eml-vx-grid"/><text x="46" y="236.9" text-anchor="end" class="eml-vx-s">2%</text><text x="102.7" y="276" text-anchor="middle" class="eml-vx-s">2%</text><line x1="52" x2="508" y1="205.8" y2="205.8" class="eml-vx-grid"/><text x="46" y="209.8" text-anchor="end" class="eml-vx-s">4%</text><text x="153.3" y="276" text-anchor="middle" class="eml-vx-s">4%</text><line x1="52" x2="508" y1="178.7" y2="178.7" class="eml-vx-grid"/><text x="46" y="182.7" text-anchor="end" class="eml-vx-s">6%</text><text x="204.0" y="276" text-anchor="middle" class="eml-vx-s">6%</text><line x1="52" x2="508" y1="151.6" y2="151.6" class="eml-vx-grid"/><text x="46" y="155.6" text-anchor="end" class="eml-vx-s">8%</text><text x="254.7" y="276" text-anchor="middle" class="eml-vx-s">8%</text><line x1="52" x2="508" y1="124.4" y2="124.4" class="eml-vx-grid"/><text x="46" y="128.4" text-anchor="end" class="eml-vx-s">10%</text><text x="305.3" y="276" text-anchor="middle" class="eml-vx-s">10%</text><line x1="52" x2="508" y1="97.3" y2="97.3" class="eml-vx-grid"/><text x="46" y="101.3" text-anchor="end" class="eml-vx-s">12%</text><text x="356.0" y="276" text-anchor="middle" class="eml-vx-s">12%</text><line x1="52" x2="508" y1="70.2" y2="70.2" class="eml-vx-grid"/><text x="46" y="74.2" text-anchor="end" class="eml-vx-s">14%</text><text x="406.7" y="276" text-anchor="middle" class="eml-vx-s">14%</text><line x1="52" x2="508" y1="43.1" y2="43.1" class="eml-vx-grid"/><text x="46" y="47.1" text-anchor="end" class="eml-vx-s">16%</text><text x="457.3" y="276" text-anchor="middle" class="eml-vx-s">16%</text><line x1="52" x2="508" y1="16.0" y2="16.0" class="eml-vx-grid"/><text x="46" y="20.0" text-anchor="end" class="eml-vx-s">18%</text><text x="508.0" y="276" text-anchor="middle" class="eml-vx-s">18%</text><line x1="52.0" y1="260.0" x2="508.0" y2="16.0" class="eml-vx-ref"/><circle cx="100.7" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="91.8" cy="220.6" r="3" class="eml-rb-dot"/><circle cx="206.2" cy="148.4" r="3" class="eml-rb-dot"/><circle cx="197.1" cy="224.0" r="3" class="eml-rb-dot"/><circle cx="195.6" cy="194.9" r="3" class="eml-rb-dot"/><circle cx="89.0" cy="240.4" r="3" class="eml-rb-dot"/><circle cx="195.6" cy="194.9" r="3" class="eml-rb-dot"/><circle cx="280.7" cy="180.4" r="3" class="eml-rb-dot"/><circle cx="110.8" cy="236.5" r="3" class="eml-rb-dot"/><circle cx="92.7" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="147.1" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="215.5" cy="137.1" r="3" class="eml-rb-dot"/><circle cx="280.7" cy="180.4" r="3" class="eml-rb-dot"/><circle cx="84.9" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="195.6" cy="194.9" r="3" class="eml-rb-dot"/><circle cx="190.7" cy="224.2" r="3" class="eml-rb-dot"/><circle cx="176.6" cy="148.4" r="3" class="eml-rb-dot"/><circle cx="101.1" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="147.1" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="206.2" cy="148.4" r="3" class="eml-rb-dot"/><circle cx="193.3" cy="137.1" r="3" class="eml-rb-dot"/><circle cx="92.7" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="100.7" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="273.6" cy="148.9" r="3" class="eml-rb-dot"/><circle cx="193.3" cy="137.1" r="3" class="eml-rb-dot"/><circle cx="236.3" cy="198.7" r="3" class="eml-rb-dot"/><circle cx="163.2" cy="207.5" r="3" class="eml-rb-dot"/><circle cx="147.1" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="95.2" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="146.6" cy="207.1" r="3" class="eml-rb-dot"/><circle cx="118.9" cy="254.7" r="3" class="eml-rb-dot"/><circle cx="85.7" cy="254.9" r="3" class="eml-rb-dot"/><circle cx="84.7" cy="204.6" r="3" class="eml-rb-dot"/><circle cx="78.1" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="74.4" cy="252.9" r="3" class="eml-rb-dot"/><circle cx="87.1" cy="206.0" r="3" class="eml-rb-dot"/><circle cx="186.9" cy="207.2" r="3" class="eml-rb-dot"/><circle cx="184.8" cy="238.4" r="3" class="eml-rb-dot"/><circle cx="114.0" cy="197.4" r="3" class="eml-rb-dot"/><circle cx="116.5" cy="197.4" r="3" class="eml-rb-dot"/><circle cx="107.5" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="186.9" cy="207.2" r="3" class="eml-rb-dot"/><circle cx="127.9" cy="243.9" r="3" class="eml-rb-dot"/><circle cx="186.9" cy="207.2" r="3" class="eml-rb-dot"/><circle cx="173.7" cy="238.4" r="3" class="eml-rb-dot"/><circle cx="116.2" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="84.7" cy="204.6" r="3" class="eml-rb-dot"/><circle cx="78.1" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="85.7" cy="254.9" r="3" class="eml-rb-dot"/><circle cx="165.1" cy="233.2" r="3" class="eml-rb-dot"/><circle cx="116.5" cy="197.4" r="3" class="eml-rb-dot"/><circle cx="157.4" cy="254.7" r="3" class="eml-rb-dot"/><circle cx="194.0" cy="207.2" r="3" class="eml-rb-dot"/><circle cx="73.5" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="56.9" cy="256.1" r="3" class="eml-rb-dot"/><circle cx="97.7" cy="256.1" r="3" class="eml-rb-dot"/><circle cx="84.7" cy="204.6" r="3" class="eml-rb-dot"/><circle cx="74.4" cy="252.9" r="3" class="eml-rb-dot"/><circle cx="148.4" cy="224.5" r="3" class="eml-rb-dot"/><circle cx="79.4" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="177.6" cy="149.6" r="3" class="eml-rb-dot"/><circle cx="159.5" cy="160.2" r="3" class="eml-rb-dot"/><circle cx="93.6" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="100.7" cy="251.2" r="3" class="eml-rb-dot"/><circle cx="178.8" cy="118.1" r="3" class="eml-rb-dot"/><circle cx="177.6" cy="149.6" r="3" class="eml-rb-dot"/><circle cx="98.9" cy="257.2" r="3" class="eml-rb-dot"/><circle cx="93.6" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="128.1" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="69.5" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="141.6" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="165.2" cy="257.2" r="3" class="eml-rb-dot"/><circle cx="69.1" cy="257.2" r="3" class="eml-rb-dot"/><circle cx="159.0" cy="149.6" r="3" class="eml-rb-dot"/><circle cx="177.6" cy="149.6" r="3" class="eml-rb-dot"/><circle cx="165.2" cy="257.2" r="3" class="eml-rb-dot"/><circle cx="91.5" cy="251.2" r="3" class="eml-rb-dot"/><circle cx="120.1" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="140.4" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="133.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="173.5" cy="118.1" r="3" class="eml-rb-dot"/><circle cx="101.4" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="140.4" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="104.4" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="128.1" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="97.4" cy="251.2" r="3" class="eml-rb-dot"/><circle cx="141.6" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="185.1" cy="118.1" r="3" class="eml-rb-dot"/><circle cx="128.1" cy="244.8" r="3" class="eml-rb-dot"/><circle cx="99.4" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="122.8" cy="240.6" r="3" class="eml-rb-dot"/><circle cx="64.7" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="141.8" cy="252.7" r="3" class="eml-rb-dot"/><circle cx="226.9" cy="246.2" r="3" class="eml-rb-dot"/><circle cx="140.6" cy="148.7" r="3" class="eml-rb-dot"/><circle cx="106.7" cy="252.7" r="3" class="eml-rb-dot"/><circle cx="140.6" cy="148.7" r="3" class="eml-rb-dot"/><circle cx="98.0" cy="255.0" r="3" class="eml-rb-dot"/><circle cx="64.7" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="148.1" cy="137.3" r="3" class="eml-rb-dot"/><circle cx="98.0" cy="255.0" r="3" class="eml-rb-dot"/><circle cx="89.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="136.5" cy="137.3" r="3" class="eml-rb-dot"/><circle cx="64.9" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="122.8" cy="240.6" r="3" class="eml-rb-dot"/><circle cx="148.1" cy="137.3" r="3" class="eml-rb-dot"/><circle cx="140.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="98.0" cy="255.0" r="3" class="eml-rb-dot"/><circle cx="123.3" cy="252.7" r="3" class="eml-rb-dot"/><circle cx="93.6" cy="253.1" r="3" class="eml-rb-dot"/><circle cx="83.6" cy="240.6" r="3" class="eml-rb-dot"/><circle cx="106.7" cy="252.7" r="3" class="eml-rb-dot"/><circle cx="83.6" cy="240.6" r="3" class="eml-rb-dot"/><circle cx="140.6" cy="148.7" r="3" class="eml-rb-dot"/><circle cx="93.6" cy="253.1" r="3" class="eml-rb-dot"/><circle cx="93.6" cy="253.1" r="3" class="eml-rb-dot"/><circle cx="136.5" cy="137.3" r="3" class="eml-rb-dot"/><circle cx="74.8" cy="250.9" r="3" class="eml-rb-dot"/><circle cx="140.6" cy="148.7" r="3" class="eml-rb-dot"/><circle cx="94.1" cy="246.2" r="3" class="eml-rb-dot"/><circle cx="148.6" cy="231.4" r="3" class="eml-rb-dot"/><circle cx="149.5" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="144.0" cy="256.4" r="3" class="eml-rb-dot"/><circle cx="80.8" cy="205.0" r="3" class="eml-rb-dot"/><circle cx="146.8" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="98.1" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="178.1" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="100.7" cy="177.1" r="3" class="eml-rb-dot"/><circle cx="124.4" cy="213.8" r="3" class="eml-rb-dot"/><circle cx="79.6" cy="221.2" r="3" class="eml-rb-dot"/><circle cx="132.9" cy="170.1" r="3" class="eml-rb-dot"/><circle cx="95.0" cy="151.7" r="3" class="eml-rb-dot"/><circle cx="146.8" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="145.9" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="160.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.5" cy="254.6" r="3" class="eml-rb-dot"/><circle cx="145.9" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="100.7" cy="177.1" r="3" class="eml-rb-dot"/><circle cx="113.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="304.7" cy="60.9" r="3" class="eml-rb-dot"/><circle cx="145.2" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="80.8" cy="205.0" r="3" class="eml-rb-dot"/><circle cx="156.3" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="92.5" cy="222.1" r="3" class="eml-rb-dot"/><circle cx="92.5" cy="222.1" r="3" class="eml-rb-dot"/><circle cx="145.2" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="95.0" cy="151.7" r="3" class="eml-rb-dot"/><circle cx="160.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="132.9" cy="170.1" r="3" class="eml-rb-dot"/><circle cx="92.5" cy="222.1" r="3" class="eml-rb-dot"/><circle cx="148.1" cy="117.9" r="3" class="eml-rb-dot"/><circle cx="171.6" cy="31.4" r="3" class="eml-rb-dot"/><circle cx="125.8" cy="242.9" r="3" class="eml-rb-dot"/><circle cx="106.6" cy="212.6" r="3" class="eml-rb-dot"/><circle cx="343.3" cy="48.6" r="3" class="eml-rb-dot"/><circle cx="148.1" cy="117.9" r="3" class="eml-rb-dot"/><circle cx="95.2" cy="229.8" r="3" class="eml-rb-dot"/><circle cx="106.6" cy="212.6" r="3" class="eml-rb-dot"/><circle cx="129.2" cy="243.9" r="3" class="eml-rb-dot"/><circle cx="137.2" cy="186.9" r="3" class="eml-rb-dot"/><circle cx="118.6" cy="243.9" r="3" class="eml-rb-dot"/><circle cx="148.1" cy="117.9" r="3" class="eml-rb-dot"/><circle cx="137.0" cy="236.0" r="3" class="eml-rb-dot"/><circle cx="379.9" cy="48.6" r="3" class="eml-rb-dot"/><circle cx="125.9" cy="236.0" r="3" class="eml-rb-dot"/><circle cx="164.6" cy="231.8" r="3" class="eml-rb-dot"/><circle cx="98.6" cy="224.3" r="3" class="eml-rb-dot"/><circle cx="106.6" cy="212.6" r="3" class="eml-rb-dot"/><circle cx="118.6" cy="243.9" r="3" class="eml-rb-dot"/><circle cx="185.3" cy="236.9" r="3" class="eml-rb-dot"/><circle cx="379.9" cy="48.6" r="3" class="eml-rb-dot"/><circle cx="164.6" cy="231.8" r="3" class="eml-rb-dot"/><circle cx="123.6" cy="241.2" r="3" class="eml-rb-dot"/><circle cx="98.6" cy="224.3" r="3" class="eml-rb-dot"/><circle cx="123.6" cy="241.2" r="3" class="eml-rb-dot"/><circle cx="144.3" cy="235.8" r="3" class="eml-rb-dot"/><circle cx="149.2" cy="188.2" r="3" class="eml-rb-dot"/><circle cx="135.0" cy="229.5" r="3" class="eml-rb-dot"/><circle cx="117.4" cy="243.9" r="3" class="eml-rb-dot"/><circle cx="100.9" cy="233.0" r="3" class="eml-rb-dot"/><circle cx="136.0" cy="172.1" r="3" class="eml-rb-dot"/><circle cx="143.3" cy="208.3" r="3" class="eml-rb-dot"/><circle cx="101.6" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="97.7" cy="248.6" r="3" class="eml-rb-dot"/><circle cx="109.1" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="130.3" cy="235.5" r="3" class="eml-rb-dot"/><circle cx="131.5" cy="234.3" r="3" class="eml-rb-dot"/><circle cx="97.3" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="130.3" cy="235.5" r="3" class="eml-rb-dot"/><circle cx="112.5" cy="172.1" r="3" class="eml-rb-dot"/><circle cx="101.6" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="103.1" cy="219.7" r="3" class="eml-rb-dot"/><circle cx="114.5" cy="172.1" r="3" class="eml-rb-dot"/><circle cx="103.1" cy="219.7" r="3" class="eml-rb-dot"/><circle cx="131.7" cy="248.6" r="3" class="eml-rb-dot"/><circle cx="104.1" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="114.5" cy="172.1" r="3" class="eml-rb-dot"/><circle cx="103.4" cy="248.6" r="3" class="eml-rb-dot"/><circle cx="97.3" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="98.0" cy="259.1" r="3" class="eml-rb-dot"/><circle cx="106.9" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="77.3" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="104.2" cy="172.1" r="3" class="eml-rb-dot"/><circle cx="76.2" cy="240.0" r="3" class="eml-rb-dot"/><circle cx="76.2" cy="240.0" r="3" class="eml-rb-dot"/><circle cx="128.2" cy="172.1" r="3" class="eml-rb-dot"/><circle cx="131.5" cy="234.3" r="3" class="eml-rb-dot"/><circle cx="78.4" cy="240.0" r="3" class="eml-rb-dot"/><circle cx="104.5" cy="248.6" r="3" class="eml-rb-dot"/><circle cx="76.5" cy="240.0" r="3" class="eml-rb-dot"/><circle cx="75.1" cy="249.4" r="3" class="eml-rb-dot"/><circle cx="66.0" cy="218.2" r="3" class="eml-rb-dot"/><circle cx="75.1" cy="249.4" r="3" class="eml-rb-dot"/><circle cx="53.6" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="82.4" cy="249.4" r="3" class="eml-rb-dot"/><circle cx="95.0" cy="218.3" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="84.5" cy="236.2" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="247.8" r="3" class="eml-rb-dot"/><circle cx="66.2" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="164.2" cy="218.3" r="3" class="eml-rb-dot"/><circle cx="89.9" cy="249.4" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="58.5" cy="218.2" r="3" class="eml-rb-dot"/><circle cx="84.0" cy="249.4" r="3" class="eml-rb-dot"/><circle cx="56.6" cy="213.9" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="75.1" cy="248.7" r="3" class="eml-rb-dot"/><circle cx="75.1" cy="248.7" r="3" class="eml-rb-dot"/><circle cx="158.9" cy="220.3" r="3" class="eml-rb-dot"/><circle cx="57.1" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="80.2" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="57.9" cy="213.9" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="248.7" r="3" class="eml-rb-dot"/><circle cx="66.0" cy="218.2" r="3" class="eml-rb-dot"/><circle cx="75.1" cy="249.4" r="3" class="eml-rb-dot"/><circle cx="57.6" cy="248.7" r="3" class="eml-rb-dot"/><circle cx="66.0" cy="218.2" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="248.7" r="3" class="eml-rb-dot"/><circle cx="87.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="161.8" cy="189.8" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.9" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="94.4" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.6" cy="253.9" r="3" class="eml-rb-dot"/><circle cx="82.4" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="138.5" cy="189.8" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="92.5" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="75.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="60.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="87.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.4" cy="253.9" r="3" class="eml-rb-dot"/><circle cx="163.2" cy="189.8" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.5" cy="189.8" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="52.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="67.5" cy="189.8" r="3" class="eml-rb-dot"/><circle cx="60.0" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="95.2" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="87.8" cy="260.0" r="3" class="eml-rb-dot"/><circle cx="133.8" cy="220.0" r="3" class="eml-rb-dot"/><circle cx="128.5" cy="219.8" r="3" class="eml-rb-dot"/><circle cx="102.6" cy="255.5" r="3" class="eml-rb-dot"/><circle cx="140.5" cy="226.3" r="3" class="eml-rb-dot"/><circle cx="83.2" cy="244.7" r="3" class="eml-rb-dot"/><circle cx="127.5" cy="247.7" r="3" class="eml-rb-dot"/><circle cx="140.5" cy="226.3" r="3" class="eml-rb-dot"/><circle cx="135.1" cy="226.3" r="3" class="eml-rb-dot"/><circle cx="119.6" cy="214.7" r="3" class="eml-rb-dot"/><circle cx="82.8" cy="241.5" r="3" class="eml-rb-dot"/><circle cx="115.4" cy="220.0" r="3" class="eml-rb-dot"/><circle cx="108.3" cy="222.0" r="3" class="eml-rb-dot"/><circle cx="97.3" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="100.4" cy="257.5" r="3" class="eml-rb-dot"/><circle cx="140.5" cy="226.3" r="3" class="eml-rb-dot"/><circle cx="82.8" cy="256.1" r="3" class="eml-rb-dot"/><circle cx="122.6" cy="247.7" r="3" class="eml-rb-dot"/><circle cx="146.4" cy="212.7" r="3" class="eml-rb-dot"/><circle cx="104.3" cy="222.0" r="3" class="eml-rb-dot"/><circle cx="135.1" cy="226.3" r="3" class="eml-rb-dot"/><circle cx="118.4" cy="244.7" r="3" class="eml-rb-dot"/><circle cx="101.9" cy="222.0" r="3" class="eml-rb-dot"/><circle cx="135.7" cy="222.0" r="3" class="eml-rb-dot"/><circle cx="96.5" cy="258.0" r="3" class="eml-rb-dot"/><circle cx="108.3" cy="222.0" r="3" class="eml-rb-dot"/><circle cx="97.3" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="97.3" cy="242.5" r="3" class="eml-rb-dot"/><circle cx="119.6" cy="214.7" r="3" class="eml-rb-dot"/><circle cx="98.5" cy="242.6" r="3" class="eml-rb-dot"/><circle cx="123.2" cy="247.7" r="3" class="eml-rb-dot"/><text x="280" y="296" text-anchor="middle" class="eml-vx-t">predicted improvement (score)</text><text x="14" y="138" text-anchor="middle" transform="rotate(-90 14 138)" class="eml-vx-t">actual improvement</text></svg><figcaption>Each dot is one training region: predicted against actual improvement. Dots on the dashed line are predicted exactly.</figcaption></figure>
  </div>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 3</span> <b>Use it in the search</b></p>
  <div class="eml-ex">
    <div class="eml-ex__text">
      <p class="eml-fstep__rule">On a new tour, score all 30 regions (cheap: no rebuilding), rebuild the top-scored region, and repeat. A region that gives no improvement is skipped until the tour changes.</p>
      <p><b>Example.</b> On unseen instance 1 (right), the larger the halo, the higher the score. When each of the 30 regions is actually rebuilt, the top-scored region (outlined) turns out to be the third best: 9.0% shorter, against 12.7% for the best. A good pick, found without rebuilding anything.</p>
      <p>Over 10 unseen instances (chart, right), after 3 rebuilds the learned score has shortened the tour to <b>0.88</b> of its starting length, against 0.92 when the region is chosen at random. Trying all 30 regions at every step and keeping the best reaches 0.85, but needs 30 times as many rebuilds.</p>
    </div>
    <figure class="eml-fig eml-ex__fig eml-ex__pair"><div class="eml-pair">
<figure><svg class="eml-map" viewBox="0 0 324 324" role="img" aria-label="Unseen instance: each city shaded by the score of the region around it; the top-scored region is outlined"><rect x="1" y="1" width="322" height="322" rx="8" class="eml-map-bg"/><path d="M25.2,300.9L122.4,230.8L158.1,289.0Z" class="eml-rb-hull eml-rb--a"/><path d="M111.4,286.5L84.1,269.9L123.6,252.7L122.4,230.8L151.5,199.1L205.3,224.3L236.2,239.0L229.5,280.8L158.1,289.0L236.3,194.2L211.9,149.9L136.9,130.5L148.5,75.4L156.5,51.6L128.5,30.9L86.0,63.1L61.0,120.7L64.3,127.9L30.7,145.9L18.5,109.7L25.6,82.8L201.8,47.5L246.4,53.4L282.5,70.5L272.9,92.4L297.2,115.1L299.1,143.9L296.8,162.7L304.3,184.9L25.2,300.9Z" class="eml-tour"/><circle cx="111.4" cy="286.5" r="16.2" class="eml-rb-halo"/><circle cx="86.0" cy="63.1" r="6.4" class="eml-rb-halo"/><circle cx="25.6" cy="82.8" r="6.7" class="eml-rb-halo"/><circle cx="64.3" cy="127.9" r="6.7" class="eml-rb-halo"/><circle cx="282.5" cy="70.5" r="6.2" class="eml-rb-halo"/><circle cx="246.4" cy="53.4" r="6.5" class="eml-rb-halo"/><circle cx="136.9" cy="130.5" r="7.1" class="eml-rb-halo"/><circle cx="205.3" cy="224.3" r="8.6" class="eml-rb-halo"/><circle cx="304.3" cy="184.9" r="9.2" class="eml-rb-halo"/><circle cx="128.5" cy="30.9" r="7.0" class="eml-rb-halo"/><circle cx="236.3" cy="194.2" r="9.3" class="eml-rb-halo"/><circle cx="151.5" cy="199.1" r="7.2" class="eml-rb-halo"/><circle cx="272.9" cy="92.4" r="4.2" class="eml-rb-halo"/><circle cx="229.5" cy="280.8" r="10.5" class="eml-rb-halo"/><circle cx="297.2" cy="115.1" r="7.8" class="eml-rb-halo"/><circle cx="61.0" cy="120.7" r="6.7" class="eml-rb-halo"/><circle cx="123.6" cy="252.7" r="11.7" class="eml-rb-halo"/><circle cx="84.1" cy="269.9" r="16.2" class="eml-rb-halo"/><circle cx="25.2" cy="300.9" r="16.2" class="eml-rb-halo"/><circle cx="18.5" cy="109.7" r="6.7" class="eml-rb-halo"/><circle cx="201.8" cy="47.5" r="6.5" class="eml-rb-halo"/><circle cx="122.4" cy="230.8" r="11.7" class="eml-rb-halo"/><circle cx="296.8" cy="162.7" r="9.1" class="eml-rb-halo"/><circle cx="299.1" cy="143.9" r="7.8" class="eml-rb-halo"/><circle cx="30.7" cy="145.9" r="6.7" class="eml-rb-halo"/><circle cx="236.2" cy="239.0" r="9.8" class="eml-rb-halo"/><circle cx="156.5" cy="51.6" r="7.0" class="eml-rb-halo"/><circle cx="148.5" cy="75.4" r="7.0" class="eml-rb-halo"/><circle cx="158.1" cy="289.0" r="11.8" class="eml-rb-halo"/><circle cx="211.9" cy="149.9" r="8.8" class="eml-rb-halo"/><circle cx="111.4" cy="286.5" r="4.2" class="eml-city"/><circle cx="86.0" cy="63.1" r="4.2" class="eml-city"/><circle cx="25.6" cy="82.8" r="4.2" class="eml-city"/><circle cx="64.3" cy="127.9" r="4.2" class="eml-city"/><circle cx="282.5" cy="70.5" r="4.2" class="eml-city"/><circle cx="246.4" cy="53.4" r="4.2" class="eml-city"/><circle cx="136.9" cy="130.5" r="4.2" class="eml-city"/><circle cx="205.3" cy="224.3" r="4.2" class="eml-city"/><circle cx="304.3" cy="184.9" r="4.2" class="eml-city"/><circle cx="128.5" cy="30.9" r="4.2" class="eml-city"/><circle cx="236.3" cy="194.2" r="4.2" class="eml-city"/><circle cx="151.5" cy="199.1" r="4.2" class="eml-city"/><circle cx="272.9" cy="92.4" r="4.2" class="eml-city"/><circle cx="229.5" cy="280.8" r="4.2" class="eml-city"/><circle cx="297.2" cy="115.1" r="4.2" class="eml-city"/><circle cx="61.0" cy="120.7" r="4.2" class="eml-city"/><circle cx="123.6" cy="252.7" r="4.2" class="eml-city"/><circle cx="84.1" cy="269.9" r="4.2" class="eml-city"/><circle cx="25.2" cy="300.9" r="4.2" class="eml-city"/><circle cx="18.5" cy="109.7" r="4.2" class="eml-city"/><circle cx="201.8" cy="47.5" r="4.2" class="eml-city"/><circle cx="122.4" cy="230.8" r="4.2" class="eml-city"/><circle cx="296.8" cy="162.7" r="4.2" class="eml-city"/><circle cx="299.1" cy="143.9" r="4.2" class="eml-city"/><circle cx="30.7" cy="145.9" r="4.2" class="eml-city"/><circle cx="236.2" cy="239.0" r="4.2" class="eml-city"/><circle cx="156.5" cy="51.6" r="4.2" class="eml-city"/><circle cx="148.5" cy="75.4" r="4.2" class="eml-city"/><circle cx="158.1" cy="289.0" r="4.2" class="eml-city"/><circle cx="211.9" cy="149.9" r="4.2" class="eml-city"/></svg><figcaption>Scores on unseen instance 1</figcaption></figure>
<figure><svg class="gpt-chart" viewBox="0 0 324 324" role="img" aria-label="Tour length divided by the starting tour, over rebuild steps, for three ways to choose the region"><line x1="58" x2="312" y1="238.0" y2="238.0" class="eml-vx-grid"/><text x="52" y="243.0" text-anchor="end" class="eml-rb-ax">0.85</text><line x1="58" x2="312" y1="184.7" y2="184.7" class="eml-vx-grid"/><text x="52" y="189.7" text-anchor="end" class="eml-rb-ax">0.90</text><line x1="58" x2="312" y1="131.3" y2="131.3" class="eml-vx-grid"/><text x="52" y="136.3" text-anchor="end" class="eml-rb-ax">0.95</text><line x1="58" x2="312" y1="78.0" y2="78.0" class="eml-vx-grid"/><text x="52" y="83.0" text-anchor="end" class="eml-rb-ax">1.00</text><text x="58.0" y="290" text-anchor="middle" class="eml-rb-ax">0</text><text x="100.3" y="290" text-anchor="middle" class="eml-rb-ax">2</text><text x="142.7" y="290" text-anchor="middle" class="eml-rb-ax">4</text><text x="185.0" y="290" text-anchor="middle" class="eml-rb-ax">6</text><text x="227.3" y="290" text-anchor="middle" class="eml-rb-ax">8</text><text x="269.7" y="290" text-anchor="middle" class="eml-rb-ax">10</text><text x="312.0" y="290" text-anchor="middle" class="eml-rb-ax">12</text><text x="185" y="318" text-anchor="middle" class="eml-rb-ax">rebuild step</text><path d="M58.0,78.0L79.2,106.9L100.3,142.0L121.5,163.1L142.7,181.3L163.8,194.2L185.0,201.3L206.2,201.9L227.3,207.9L248.5,217.8L269.7,218.2L290.8,220.2L312.0,227.9" class="eml-rb-line eml-rb-line--random"/><path d="M58.0,78.0L79.2,173.1L100.3,212.6L121.5,234.2L142.7,240.9L163.8,244.6L185.0,245.5L206.2,245.5L227.3,245.5L248.5,245.5L269.7,245.5L290.8,245.5L312.0,245.5" class="eml-rb-line eml-rb-line--best"/><path d="M58.0,78.0L79.2,146.9L100.3,187.1L121.5,206.2L142.7,215.8L163.8,224.0L185.0,226.7L206.2,231.9L227.3,235.1L248.5,235.2L269.7,236.3L290.8,236.3L312.0,236.5" class="eml-rb-line eml-rb-line--learned"/><line x1="66" x2="92" y1="18" y2="18" class="eml-rb-line eml-rb-line--learned"/><text x="100" y="23" class="eml-rb-ax">learned score</text><line x1="66" x2="92" y1="38" y2="38" class="eml-rb-line eml-rb-line--random"/><text x="100" y="43" class="eml-rb-ax">random region</text><line x1="66" x2="92" y1="58" y2="58" class="eml-rb-line eml-rb-line--best"/><text x="100" y="63" class="eml-rb-ax">try all 30 (30× cost)</text></svg><figcaption>Tour length ÷ starting tour (mean over 10 unseen instances)</figcaption></figure>
</div></figure>
  </div>
</div>

<div class="gpt-demo" data-demo="rebuild" data-code="emlco8_rebuild_regions.py">
  <div class="gpt-demo__title"><i class="fas fa-crosshairs" aria-hidden="true"></i> Demo 8 · Learn where to rebuild a tour</div>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li><b>Stage 1 · Train.</b> Choose the features and the number of training instances, then press <b>Collect and fit</b>. Every region of every training tour is rebuilt to find its actual improvement (the label), and least squares fits the formula.</li>
    <li><b>Stage 2 · Use.</b> On an unseen instance, press <b>Rebuild next region</b>. Each press is one step for three strategies at once, each improving its own copy of the tour. The table says what each strategy did in that step; the map follows the learned-score strategy.</li>
    <li>A step can <b>shorten</b> the tour or find <b>no gain</b> (the tour stays the same, and that rebuild was wasted). After 12 steps, or when no strategy can improve further, the run is <b>finished</b>: press <b>Restart</b> or <b>New instance</b>.</li>
  </ol></div>
  <div class="eml-stage eml-stage--train">
  <p class="eml-stage__head"><span class="eml-stage__tag">Stage 1 · Train</span> <i class="fas fa-chart-line" aria-hidden="true"></i> <b>Train the model</b></p>
  <div class="gpt-controls">
    <label><input type="checkbox" data-feat="0" checked> detour</label>
    <label><input type="checkbox" data-feat="1" checked> crossings</label>
    <label>Training instances <input type="range" data-range="ntrain" min="1" max="10" step="1" value="10"> <output data-out="ntrain"></output></label>
    <button type="button" class="btn-action btn-action--primary" data-act="train">Collect and fit</button>
  </div>
  <p class="gpt-stats" data-status="train">Press <b>Collect and fit</b> to train the model.</p>
  <p class="eml-rb-formula" data-formula>predicted improvement (%) = …</p>
  <div class="demo-cols">
    <div class="demo-col"><figure class="eml-fig"><svg class="eml-map" data-map="train" viewBox="0 0 324 346" role="img" aria-label="A training instance, each city with a halo for the actual improvement of the region around it"></svg><figcaption><b>The training data, on one instance.</b> Each city's halo shows how much rebuilding the region around it actually shortens the tour (no halo: no gain). <span data-train-note></span></figcaption></figure></div>
    <div class="demo-col"><figure class="eml-fig"><svg class="gpt-chart" data-plot="fit" viewBox="0 0 324 346" role="img" aria-label="Predicted against actual improvement for every training region"></svg><figcaption><b>How well the formula fits.</b> Each dot is one training region: predicted improvement (horizontal) against actual improvement (vertical), in %. Amber dots are the 30 regions on the map on the left. Dots on the dashed line are predicted exactly.</figcaption></figure></div>
  </div>
  </div>
  <div class="eml-stage eml-stage--test">
  <p class="eml-stage__head"><span class="eml-stage__tag">Stage 2 · Use</span> <i class="fas fa-rocket" aria-hidden="true"></i> <b>Use the model on an unseen instance</b></p>
  <div class="gpt-controls">
    <button type="button" class="btn-action btn-action--primary" data-act="step">Rebuild next region</button>
    <button type="button" class="btn-action" data-act="run">Run 12 steps</button>
    <button type="button" class="btn-action" data-act="restart">Restart</button>
    <button type="button" class="btn-action" data-act="next">New instance</button>
  </div>
  <p class="gpt-stats" data-status="use"></p>
  <div class="gjs-scroll" data-log></div>
  <div class="demo-cols">
    <div class="demo-col"><figure class="eml-fig"><svg class="eml-map" data-map="use" viewBox="0 0 324 346" role="img" aria-label="The learned-score strategy's tour; halos show the learned score of each untried region"></svg><figcaption><b>The learned-score strategy.</b> Halos show the predicted improvement of each region not yet tried (computed without rebuilding). Amber: the region it will rebuild <b>next</b>. After a step, the region <b>just rebuilt</b> is teal if the tour got shorter and grey if not.</figcaption></figure></div>
    <div class="demo-col"><figure class="eml-fig"><svg class="gpt-chart" data-plot="use" viewBox="0 0 324 346" role="img" aria-label="Tour length divided by the starting tour over rebuild steps for three ways to choose the region"></svg><figcaption>Tour length ÷ starting tour after each step. A flat segment is a step with no gain. "Try all 30" rebuilds every untried region at each step, so it needs many more rebuilds (see the table).</figcaption></figure></div>
  </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Untick <b>crossings</b> and fit again, then untick <b>detour</b> instead. Which feature carries most of the signal? Watch the correlation and how far the learned curve falls behind "try all".</li>
    <li>Train on <b>1 instance</b> only. With 30 examples the model is noisier, but often still picks good regions.</li>
    <li>Step through an unseen instance and compare the rebuild counts: the learned score gets most of the benefit of "try all" at a small fraction of its cost.</li>
  </ul>
</div>

<p>The same recipe applies to other problems and operators: change <b>parts</b> (genes, variables, customers, jobs) and record the gain, describe each part by <b>features</b> of the current solution, and learn a <b>score</b>. Richer models, such as graph neural networks, replace our two hand-made features. Methods in the literature differ in what a "part" is and in how the score is learned:</p>
<p class="eml-tcap">Learning which part of a solution to change.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>What the part is</th><th>Method</th><th>How it learns which part to change</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="2">Genes varied together in an EA</th><td><b>Linkage learning</b> (GOMEA)</td><td>Online, during the run: learns from the population which variables depend on each other (a linkage tree), and varies each group together when mixing solutions. <cite class="eml-cite">[<a href="https://doi.org/10.1145/2001576.2001661" title="Optimal mixing evolutionary algorithms — GECCO">Thierens &amp; Bosman, 2011</a>, GECCO]</cite></td></tr>
<tr><td><b>Variable grouping</b> (cooperative co-evolution)</td><td>Learns which variables interact, from the effect of perturbing them, and optimises each group as a separate sub-problem; in arc routing, routes that are close to each other are grouped. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2013.2281543" title="Cooperative co-evolution with differential grouping for large scale optimization — IEEE TEVC">Omidvar et al., 2014</a>, IEEE TEVC; <a href="https://doi.org/10.1109/TEVC.2013.2281503" title="Cooperative coevolution with route distance grouping for large-scale capacitated arc routing problems — IEEE TEVC">Mei et al., 2014</a>, IEEE TEVC]</cite></td></tr>
<tr><th scope="row">Region of a solution to rewrite</th><td><b>Local rewriting</b></td><td>An RL region-picking policy chooses which part of the solution to rewrite, and a second policy chooses how to rewrite it; the reward is the improvement. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1810.00337" title="Learning to perform local rewriting for combinatorial optimization — NeurIPS">Chen &amp; Tian, 2019</a>, NeurIPS]</cite></td></tr>
<tr><th scope="row">Sub-problem for a solver</th><td><b>Learning to delegate</b></td><td>Supervised regression, as in our example: predicts how much re-optimising each sub-problem (a few nearby routes of a large vehicle routing problem) with a solver would improve the solution, and hands the best one to the solver. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2107.04139" title="Learning to delegate for large-scale vehicle routing — NeurIPS">Li et al., 2021</a>, NeurIPS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="7">Variables or components to free in large neighbourhood search</th><td><b>Learned decompositions</b> (integer programs)</td><td>Learns to split the variables into subsets to free and re-optimise in turn, by imitating the best decompositions found by sampling, or by RL. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2004.00422" title="A general large neighborhood search framework for solving integer linear programs — NeurIPS">Song et al., 2020</a>, NeurIPS]</cite></td></tr>
<tr><td><b>RL destroy policy</b></td><td>An RL policy decides, for each variable, whether to free it in the next step, with the solver re-optimising the freed variables. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2111.03466" title="Learning large neighborhood search policy for integer programming — NeurIPS">Wu et al., 2021</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Contrastive learning</b></td><td>Learns from good and bad destroy sets collected by a slow expert method, so that the model scores the variables in good destroy sets higher. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2302.01578" title="Searching large neighborhoods for integer linear programs with contrastive learning — ICML">Huang et al., 2023</a>, ICML]</cite></td></tr>
<tr><td><b>Learning LNS</b></td><td>Learns which part of a staff roster to destroy and rebuild. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-031-08011-1_20" title="A learning large neighborhood search for the staff rerostering problem — CPAIOR">Oberweger et al., 2022</a>, CPAIOR]</cite></td></tr>
<tr><td><b>Learning-aided neighbourhood search</b></td><td>Learned models guide the neighbourhood search in vehicle routing, for example by decoding operators from a learned embedding space. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TPAMI.2025.3554669" title="Learning-aided neighborhood search for vehicle routing problems — IEEE TPAMI">Guo et al., 2025</a>, IEEE TPAMI; <a href="https://doi.org/10.1145/3795095.3805099" title="MODE: manifold operator decoding embeddings for neural neighborhood search for vehicle routing problems — GECCO">Chen et al., 2026</a>, GECCO]</cite></td></tr>
<tr><td><b>RL-guided LNS for dynamic problems</b></td><td>An RL policy guides the destroy step as new requests arrive, in a dynamic dial-a-ride problem with electric vehicles. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-032-21480-5_28" title="A reinforcement learning guided large neighborhood search for the dynamic electric autonomous dial-a-ride problem — LOD">Tomandl et al., 2025</a>, LOD]</cite></td></tr>
<tr><td><b>GFlowNet destroy sets</b></td><td>Samples destroy sets in proportion to how much they are expected to improve the solution, giving diverse good choices (ongoing work in Günther Raidl's group).</td></tr>
</tbody></table></div>
<p>Which <b>operator</b> to apply (for example, which destroy and repair method) is a different, algorithm-level choice: it is adaptive operator selection, covered in <a href="#ml-aid">Section 5</a>.</p>

<h3 id="generative">6.3 Learned models as variation operators</h3>
<p>In an evolutionary algorithm, new candidate solutions come from <b>variation operators</b>: mutation, crossover, and the repair that often follows them to restore feasibility. Hand-made operators are usually <b>blind</b>: they change a solution at random, without knowing which changes tend to give good solutions, so most offspring are worse than their parents. A <b>learned</b> operator has seen many good solutions, or has been rewarded for producing them, so its offspring tend to land where good solutions are. The learned model only <b>proposes</b>; the EA still evaluates the offspring and selects as usual. <a href="#llm">Section 4</a> applies the same idea one level up: there, an LLM proposes offspring <i>heuristics</i> while EC learns a heuristic, rather than offspring solutions of one instance.</p>
<p>A learned model can propose solutions in two ways:</p>
<ul>
  <li><b>From scratch</b> for a given instance, for example to build an initial population or restart the search.</li>
  <li><b>From a parent</b>: it takes an existing solution, usually after part of it has been changed or destroyed, and completes it. This is a true variation operator, and it keeps the offspring close to a good parent.</li>
</ul>
<p>There are three main ways to learn it, and a fourth way to get one without any training:</p>
<ul>
  <li><b>Online, from the population:</b> estimation of distribution algorithms (EDAs) fit a probability model to the selected solutions in each generation and sample offspring from it. No training is needed before the run, but nothing is carried over to new instances.</li>
  <li><b>Offline, from good solutions:</b> corrupt good solutions with noise and learn to remove it. Diffusion models repeat this over many small steps.</li>
  <li><b>Offline, from rewards:</b> when no good solutions are available, RL rewards the model for producing good solutions; generative flow networks (GFlowNets) learn to sample solutions in proportion to their reward.</li>
  <li><b>In context, from a pretrained LLM:</b> a large language model is not trained on the problem at all. The prompt shows it parent solutions, often with their scores, and asks for offspring; the LLM draws on its general knowledge and on patterns in the examples. Every offspring costs an LLM call, and the solutions must fit into a prompt, so this has mainly been shown on small instances.</li>
</ul>

<h4 id="llmx-example">Example: an LLM as the crossover operator for the TSP</h4>
<p>The simplest way to use an LLM as a variation operator needs no training at all. Take a plain evolutionary algorithm for the TSP: a population of 8 tours, two parents chosen by tournament, and one offspring per step, which replaces the worst tour if it is shorter. Only the crossover changes: instead of a <b>blind</b> crossover (order crossover, which copies a random piece of one parent and fills in the rest in the order of the other), we <b>ask an LLM</b> for the offspring.</p>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 1</span> <b>Write the prompt</b></p>
  <p class="eml-fstep__rule">The prompt lists the coordinates of the 20 cities and the two parents, each with its length, and asks for a shorter tour in a fixed format:</p>
  <pre class="eml-prompt">You are given 20 cities with (x, y) coordinates:
0: (0.13, 0.04)
1: (0.31, 0.29)
…
Here are two tours that visit every city once and return to the start,
with their lengths (lower is better):
Tour A (length 9.683): 9,12,0,2,1,5,15,14,11,18,13,8,4,17,16,3,7,19,6,10
Tour B (length 10.131): 11,19,0,9,2,3,4,13,16,15,1,7,18,8,17,10,5,6,14,12

Write a new tour that is shorter than both. Visit every city exactly once.
Answer with one line, the tour as a comma-separated list of city numbers.</pre>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 2</span> <b>Read the answer</b></p>
  <p class="eml-fstep__rule">Parse the line of city numbers and check that it is a tour: every city exactly once. LLMs sometimes forget or repeat a city; such an answer is <b>discarded</b>, but the call has already been paid for.</p>
</div>

<div class="eml-fstep">
  <p class="eml-fstep__head"><span class="eml-fstep__num">Step 3</span> <b>Evaluate and select</b></p>
  <p class="eml-fstep__rule">Compute the length of the offspring. As in any steady-state EA, it replaces the worst tour of the population if it is shorter and not already there. The LLM proposes; the evaluation, not the LLM, decides what survives.</p>
</div>

<div class="gpt-demo" data-demo="llmx" data-code="emlco9_llm_crossover.py">
  <div class="gpt-demo__title"><i class="fas fa-robot" aria-hidden="true"></i> Demo 9 · An LLM as the crossover operator</div>
  <p class="gjs-caveat eml-simnote"><i class="fas fa-info-circle" aria-hidden="true"></i> No real LLM runs in your browser. A small <b>simulator</b> plays the LLM: it keeps the hops that both parents share and joins the pieces with short hops, sometimes choosing a longer hop than needed, and sometimes forgets or repeats a city. Everything else is real: the prompts, the parsing and validation, and the EA. The Python code can call a real LLM instead.</p>
  <div class="eml-howto"><p class="eml-howto__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> <b>How to use this demo</b></p><ol>
    <li>Press <b>Next offspring</b>. Two EAs on the same instance each make one offspring: one with the LLM crossover, one with the blind crossover. The boxes on the left follow the LLM's step: the parents, the exact prompt, the answer and what happened to it.</li>
    <li>The map shows the hops both parents share (amber) and the LLM's offspring. The chart tracks the best tour of each EA, divided by the nearest-neighbour tour.</li>
    <li><b>Run 200</b> and <b>Run to 2,000</b> play many steps (press again to stop). Set the <b>buggy-answer rate</b> to see how invalid answers waste calls; changing it restarts the run.</li>
  </ol></div>
  <div class="gpt-controls">
    <label>Buggy-answer rate <input type="range" data-range="bug" min="0" max="0.5" step="0.05" value="0.1"> <output data-out="bug"></output></label>
    <button type="button" class="btn-action btn-action--primary" data-act="step">Next offspring</button>
    <button type="button" class="btn-action" data-act="run" data-to="200">Run 200</button>
    <button type="button" class="btn-action" data-act="run" data-to="2000">Run to 2,000</button>
    <button type="button" class="btn-action" data-act="new">New instance</button>
  </div>
  <p class="gpt-stats" data-status></p>
  <div class="demo-cols demo-cols--wide-right">
    <div class="demo-col">
      <ol class="eml-llmsteps">
        <li><b>Select two parents</b><p data-s1>…</p></li>
        <li><b>Prompt sent to the LLM</b><pre class="eml-prompt" data-prompt>…</pre></li>
        <li><b>LLM response</b><pre class="eml-prompt eml-prompt--resp" data-resp>…</pre></li>
        <li><b>Validate, evaluate and select</b><p data-s4>…</p></li>
      </ol>
    </div>
    <div class="demo-col eml-lx-figs">
      <figure class="eml-fig"><svg class="eml-map" data-map viewBox="0 0 324 346" role="img" aria-label="The parents' shared hops and the offspring tour"></svg><figcaption>Hops shared by both parents (amber) and the offspring.</figcaption></figure>
      <figure class="eml-fig"><svg class="gpt-chart" data-plot viewBox="0 0 324 346" role="img" aria-label="Best tour divided by the nearest-neighbour tour against the number of offspring, for the LLM and blind crossover"></svg><figcaption>Best tour ÷ nearest-neighbour tour against the number of offspring.</figcaption></figure>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Run 200 offspring. The LLM crossover is far ahead after a few dozen calls; the blind crossover is still far behind.</li>
    <li>Then <b>Run to 2,000</b>. The LLM EA soon stops improving: its offspring keep the hops the parents share, so the population becomes too similar. The blind EA keeps improving and catches up or overtakes it, and each of its offspring costs microseconds, against seconds for an LLM call.</li>
    <li>Raise the buggy-answer rate to 0.5: half of the paid calls are now wasted.</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> the simulator is, in effect, a greedy edge-assembly crossover, and how often it slips or writes an invalid tour are our own choices. Over 20 instances, its EA reached 0.93 of the nearest-neighbour tour after 200 calls, against 1.31 for the blind EA; but the LLM EA then stalled at 0.93, while the blind EA reached 0.89 after 2,000 offspring. Real LLMs have been shown to work as crossover operators mainly on small instances, and each call costs seconds and money, so on a fixed time budget a blind operator with many cheap offspring can win.</p>

<p>Our example used a pretrained LLM, which needs no training on the problem. Other models are trained for it: collect good solutions (or a reward), learn a model that completes partial or corrupted solutions, and use it in place of a blind operator. Methods in the literature differ in the model and in how it is learned:</p>
<p class="eml-tcap">Learned and pretrained models that propose new solutions.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design eml-table--rows">
<thead><tr><th>Model</th><th>How it is learned</th><th>How it proposes new solutions</th><th>Uses</th></tr></thead>
<tbody>
<tr><th scope="row">Estimation of distribution algorithms (EDAs)</th><td>Online: fit to the selected solutions of the current population in each generation. <cite class="eml-cite">[<a href="https://doi.org/10.1007/3-540-61723-X_982" title="From recombination of genes to the estimation of distributions I. Binary parameters — PPSN">Mühlenbein &amp; Paaß, 1996</a>, PPSN]</cite></td><td>Sample offspring from the model, in place of crossover and mutation.</td><td>Binary and permutation problems</td></tr>
<tr><th scope="row">Denoising diffusion</th><td>Offline: learn to remove noise from good solutions, over many small steps. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-032-21477-5_1" title="A denoising diffusion-based evolutionary algorithm framework — LOD">Salvà Soler &amp; Raidl, 2025</a>, LOD]</cite></td><td>The variation operator of an EA: corrupt part of a parent, then let a neural network remove the noise over many denoising steps.</td><td>Maximum independent set</td></tr>
<tr><th scope="row">Neural repair operator</th><td>Offline, by RL: rewarded by the length of the repaired routes. <cite class="eml-cite">[<a href="https://doi.org/10.3233/FAIA200124" title="Neural large neighborhood search for the capacitated vehicle routing problem — ECAI">Hottung &amp; Tierney, 2020</a>, ECAI]</cite></td><td>After a hand-made destroy step, rebuilds the destroyed part of the routes; sampling gives many candidate repairs.</td><td>Vehicle routing (neural LNS)</td></tr>
<tr><th scope="row">Generative flow networks (GFlowNets)</th><td>Offline, by reward: learn to sample solutions with probability proportional to their reward. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2106.04399">Bengio et al., 2021</a>, NeurIPS; <a href="https://doi.org/10.52202/075280-0522">Zhang et al., 2023</a>, NeurIPS]</cite></td><td>Many diverse good solutions rather than one.</td><td>The prior of ACO (GFACS, <a href="#heatmap">Section 6.1</a>); destroy sets in LNS (<a href="#lns">Section 6.2</a>)</td></tr>
<tr><th scope="row">Large language models (LLMs)</th><td>Not trained on the problem: pretrained on text and code, then prompted with parent solutions as examples. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3694791" title="Language model crossover: variation through few-shot prompting — ACM TELO">Meyerson et al., 2024</a>, ACM TELO]</cite></td><td>As crossover: a few parents in the prompt, and the LLM writes an offspring that follows their pattern <cite class="eml-cite">[<a href="https://doi.org/10.1145/3694791" title="Language model crossover: variation through few-shot prompting — ACM TELO">Meyerson et al., 2024</a>, ACM TELO]</cite>. As a whole EA step: the LLM selects parents, crosses them over and mutates them <cite class="eml-cite">[<a href="https://doi.org/10.1109/CEC60901.2024.10611913" title="Large language models as evolutionary optimizers — IEEE CEC">Liu et al., 2024</a>, IEEE CEC]</cite>. As an optimiser: from a list of earlier solutions sorted by score <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2309.03409" title="Large language models as optimizers — ICLR">Yang et al., 2024</a>, ICLR]</cite>.</td><td>Bit strings, expressions, text and code; small TSP instances</td></tr>
</tbody></table></div>
<p>The two levels at which LLMs work have very different costs. In <a href="#llm">Section 4</a>, an LLM helps to write a heuristic once, and the heuristic then solves any number of instances in milliseconds. As a solution-level operator, the LLM is called for every offspring of every instance, and what it proposes for one instance is not kept for the next.</p>

<h2 id="neural">7. Beyond EC: Neural Solvers and Learning in Other Solvers</h2>

<p>Both families above keep EC at the centre. This section looks at related ML approaches without an EC solver: <b>end-to-end neural solvers</b>, which construct or improve solutions by themselves, and learned guidance inside <b>tree search and exact solvers</b>. They are the main alternatives to compare against, and several of their ideas, such as heatmaps, feed back into EC solvers (<a href="#ml-search">Section 6</a>).</p>

<h3>7.1 Neural construction: autoregressive and non-autoregressive solvers</h3>
<p><b>Autoregressive</b> models construct solutions one component at a time with a neural policy. <b>Non-autoregressive</b> and <b>diffusion</b> models predict whole solutions or heatmaps in a fixed number of steps and can sample many diverse solutions in parallel.</p>
<p class="eml-tcap">Representative neural construction solvers.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Family</th><th>Method</th><th>Key idea</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="6">Autoregressive</th><td><b>Pointer networks</b></td><td>A sequence-to-sequence model that outputs a permutation of its inputs, first trained by supervised learning on TSP tours <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1506.03134" title="Pointer networks — NeurIPS">Vinyals et al., 2015</a>, NeurIPS]</cite>, then by RL <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1611.09940" title="Neural combinatorial optimization with reinforcement learning — ICLR Workshop">Bello et al., 2017</a>, ICLR Workshop]</cite>.</td></tr>
<tr><td><b>S2V-DQN</b></td><td>A graph neural network trained with Q-learning. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1704.01665">Dai et al., 2017</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Attention Model</b></td><td>A transformer encoder–decoder trained with REINFORCE for TSP and vehicle routing. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1803.08475" title="Attention, learn to solve routing problems! — ICLR">Kool et al., 2019</a>, ICLR]</cite></td></tr>
<tr><td><b>POMO</b></td><td>Exploits multiple start points and symmetries for better training and inference. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2010.16011" title="POMO — NeurIPS">Kwon et al., 2020</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Sym-NCO</b></td><td>Uses the symmetries of the problem, such as rotating all cities, as an extra training signal. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2205.13209" title="Sym-NCO: leveraging symmetricity for neural combinatorial optimization — NeurIPS">Kim et al., 2022</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Arc routing</b></td><td>Neural construction for problems whose tasks are edges rather than nodes, which need different features. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TITS.2025.3611948" title="A neural solver with traversal-based feature representation and adjacent attention for capacitated arc routing problem — IEEE T-ITS">Jia et al., 2025</a>, IEEE T-ITS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="3">Non-autoregressive</th><td><b>DIMES</b></td><td>Learns a continuous heatmap with meta-learning, scaling to large TSPs. <cite class="eml-cite">[<a href="https://doi.org/10.52202/068431-1851">Qiu et al., 2022</a>, NeurIPS]</cite></td></tr>
<tr><td><b>DIFUSCO</b></td><td>A graph-based denoising diffusion model that generates heatmaps. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-0164">Sun &amp; Yang, 2023</a>, NeurIPS]</cite></td></tr>
<tr><td><b>T2T</b></td><td>Adds gradient search at test time to a diffusion model. <cite class="eml-cite">[<a href="https://doi.org/10.52202/075280-2176">Li et al., 2023</a>, NeurIPS]</cite></td></tr>
</tbody></table></div>
<p>Frequent <b>issues</b>:</p>
<ul class="gpt-points">
  <li><b>Training:</b> RL training can be unstable.</li>
  <li><b>Latency:</b> autoregressive models need one network call per component.</li>
  <li><b>Generalisation:</b> models often degrade on larger instances than those seen in training.</li>
  <li><b>Diversity:</b> policies can collapse to a single solution.</li>
  <li><b>Gap to classical solvers:</b> on many problems, state-of-the-art classical solvers are still better.</li>
  <li><b>Post-processing matters:</b> greedy decoding, local search or tree search remains important for good results.</li>
</ul>

<h3>7.2 Neural improvement</h3>
<p>Neural models can also learn <b>improvement</b> heuristics, or adapt themselves to each instance:</p>
<p class="eml-tcap">Representative neural improvement methods.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Approach</th><th>Method</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Learn local search moves</th><td><b>Learning improvement heuristics</b></td><td>A self-attention policy picks 2-opt moves for routing. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TNNLS.2021.3068828">Wu et al., 2022</a>, IEEE TNNLS]</cite></td></tr>
<tr><td><b>DACT</b></td><td>A dual-aspect collaborative transformer that encodes node and position information separately. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2110.02544" title="DACT — NeurIPS">Ma et al., 2021</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Neural k-opt</b></td><td>Learns flexible k-opt moves for routing problems. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2310.18264" title="Neural k-opt — NeurIPS">Ma et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="1">Adapt to each instance</th><td><b>Efficient active search</b></td><td>Fine-tunes a subset of the trained model's parameters on each test instance. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2106.05126" title="Efficient active search — ICLR">Hottung et al., 2022</a>, ICLR]</cite></td></tr>
</tbody></table></div>

<h3>7.3 Generalisation, foundation models and lifelong learning</h3>
<p>The biggest recent push is towards neural solvers that <b>generalise</b> across sizes and problem variants:</p>
<p class="eml-tcap">Responses to the generalisation challenge of neural solvers.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Challenge</th><th>Method</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Scale</th><td><b>LEHD</b></td><td>A light encoder with a heavy decoder, trained on small instances, generalises to TSP and CVRP instances with up to 1,000 nodes. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2310.07985" title="LEHD — NeurIPS">Luo et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><td><b>BQ-NCO</b></td><td>Reformulates construction so that each step sees only the remaining sub-problem, which generalises better to larger instances. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2301.03313" title="BQ-NCO: bisimulation quotienting for efficient neural combinatorial optimization — NeurIPS">Drakulic et al., 2023</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Distance-aware attention</b></td><td>Uses distances to reshape the attention scores, so that a model trained on small instances generalises better to large ones. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TNNLS.2025.3588209" title="Distance-aware attention reshaping for enhancing generalization of neural solvers — IEEE TNNLS">Wang et al., 2025</a>, IEEE TNNLS]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="4">Many variants, one model</th><td><b>MVMoE</b></td><td>A multi-task model with a mixture of experts. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2405.01029">Zhou et al., 2024</a>, ICML]</cite></td></tr>
<tr><td><b>RouteFinder</b></td><td>Covers 48 vehicle routing variants and adapts to new attributes with adapter layers. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2406.15007" title="RouteFinder — TMLR">Berto et al., 2025</a>, TMLR]</cite></td></tr>
<tr><td><b>GOAL</b></td><td>Shares one backbone across routing, scheduling, packing and graph problems. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2406.15079" title="GOAL — ICLR">Drakulic et al., 2025</a>, ICLR]</cite></td></tr>
<tr><td><b>Soft parameter sharing</b></td><td>Shares parameters softly across vehicle routing variants, for better generalisation across problems. <cite class="eml-cite">[<a href="https://doi.org/10.1109/TAI.2025.3576336" title="Soft parameter sharing model for cross-problem generalization in vehicle routing problems — IEEE TAI">Wang et al., 2025</a>, IEEE TAI]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="1">Lifelong learning</th><td><b>LLR-BC</b></td><td>When a deployed solver must learn new routing tasks over time, fine-tuning can cause <b>catastrophic forgetting</b>; LLR-BC consolidates past behaviour, weighting low-confidence decisions more. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2509.21765" title="Lifelong learning with behavior consolidation for vehicle routing — ICLR">Pei et al., 2026</a>, ICLR]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="1">Fair comparison</th><td><b>RL4CO</b></td><td>A benchmark library that unifies 27 problem environments and 23 baselines. <cite class="eml-cite">[<a href="https://doi.org/10.1145/3711896.3737433" title="RL4CO — KDD">Berto et al., 2025</a>, KDD]</cite></td></tr>
</tbody></table></div>

<h3>7.4 Learning inside tree search and exact solvers</h3>
<p class="eml-tcap">Learning inside tree search, beam search and exact solvers.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design">
<thead><tr><th>Setting</th><th>Method</th><th>How it works</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">Tree search</th><td><b>Learned probability maps</b></td><td>A graph convolutional network predicts several probability maps that guide a tree search for maximum independent set and related problems. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1810.10659">Li et al., 2018</a>, NeurIPS]</cite></td></tr>
<tr><td><b>AlphaZero-style search</b></td><td>AlphaZero amplifies a neural network's evaluations with Monte Carlo tree search through self-play <cite class="eml-cite">[<a href="https://doi.org/10.1126/science.aar6404">Silver et al., 2018</a>, Science]</cite>; it inspired solvers for graph problems. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1905.11623" title="arXiv">Abe et al., 2019</a>; <a href="https://doi.org/10.48550/arXiv.1902.10162" title="Coloring big graphs with AlphaGoZero — arXiv">Huang et al., 2019</a>, arXiv]</cite></td></tr>
<tr><td><b>Online planning with a learned policy</b></td><td>MCTS plans online on top of an offline-learned scheduling policy, making it more robust in dynamic job shops. <cite class="eml-cite">[<a href="/publications/" title="DyRo-MCTS: enhancing offline scheduling policies with robust online planning in dynamic job shops — PRICAI">Chen et al., 2026</a>, PRICAI]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="1">Beam search</th><td><b>Learning beam search</b></td><td>A neural network trained by self-play estimates the value of partial solutions to guide beam search, giving new best results on longest common subsequence benchmarks. <cite class="eml-cite">[<a href="https://doi.org/10.1007/978-3-030-95470-3_22">Huber &amp; Raidl, 2021</a>, LOD]</cite></td></tr>
<tr><th scope="rowgroup" rowspan="2">Exact solvers</th><td><b>Learning to branch</b></td><td>Graph neural networks imitate strong branching to speed up branch and bound. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.1906.01629">Gasse et al., 2019</a>, NeurIPS]</cite></td></tr>
<tr><td><b>Neural diving</b></td><td>Learns to fix variables to find good solutions quickly. <cite class="eml-cite">[<a href="https://doi.org/10.48550/arXiv.2012.13349" title="Solving mixed integer programs using neural networks — arXiv">Nair et al., 2020</a>, arXiv]</cite></td></tr>
</tbody></table></div>

<h2 id="challenges">8. Challenges and Future Directions</h2>
<p>This is a highly active area, and learning is promising for improving on classical optimisation. But:</p>
<p class="eml-tcap">Open challenges and current responses.</p>
<div class="gjs-scroll"><table class="eml-table eml-table--design eml-table--rows">
<thead><tr><th>Challenge</th><th>Why it matters</th><th>Responses</th></tr></thead>
<tbody>
<tr><th scope="row">Competitiveness</th><td>End-to-end ML approaches are usually not yet competitive with carefully engineered classical solvers on standard benchmarks.</td><td>Combine learning with search.</td></tr>
<tr><th scope="row">Generalisation</th><td>Models trained on small or uniform instances often fail on larger or structurally different ones.</td><td>Training instance design, multitask and lifelong learning <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2026.3752395" title="Lifelong learning of scheduling rules with surrogate-assisted genetic programming — IEEE TEVC">Zhu et al., 2026</a>, IEEE TEVC]</cite>, foundation models.</td></tr>
<tr><th scope="row">Data and training cost</th><td>Supervised learning needs (near-)optimal solutions, which are expensive; RL needs no labels but is often tricky to train; evolutionary and LLM-driven design need many evaluations, and LLM calls add monetary and environmental cost.</td><td>Surrogates, curricula, cheaper evaluation and fewer LLM queries.</td></tr>
<tr><th scope="row">Fair evaluation</th><td>Comparisons depend heavily on hardware, time limits and baselines, as the heatmap debate in <a href="#heatmap">Section 6.1</a> shows.</td><td>Shared benchmarks and reporting standards.</td></tr>
<tr><th scope="row">Interpretability and trust</th><td>Learned heuristics and neural policies must be understood before deployment in high-stakes settings.</td><td>Small symbolic models, simplification and explanation methods <cite class="eml-cite">[<a href="https://doi.org/10.1109/TEVC.2022.3225509" title="Explainable artificial intelligence by genetic programming: a survey — IEEE TEVC">Mei et al., 2023</a>, IEEE TEVC; <a href="https://doi.org/10.1007/978-3-031-04148-8_7" title="Simplifying dispatching rules in genetic programming for dynamic job shop scheduling — EvoCOP">Panda et al., 2022</a>, EvoCOP; <a href="https://doi.org/10.1109/TEVC.2023.3238741" title="Explaining genetic programming-evolved routing policies for uncertain capacitated arc routing problems — IEEE TEVC">Wang et al., 2024</a>, IEEE TEVC]</cite> (see the <a href="/tutorials/xgp-tutorial/">Explainable AI by GP tutorial</a>).</td></tr>
<tr><th scope="row">Reproducibility of LLM-based design</th><td>Proprietary models change over time, and their training data may already contain known heuristics, which complicates claims of discovery.</td><td>Open models, fixed versions and contamination checks.</td></tr>
</tbody></table></div>

<h2 id="quiz">9. Check Your Understanding</h2>

<div class="gpt-quiz" data-demo="quiz">
  <div class="gpt-q" data-q>
    <p><b>1.</b> Why do we use heuristics instead of exact methods for large TSP instances?</p>
    <button type="button" class="gpt-chip" data-why="Exact methods do find optimal solutions; the problem is their running time, which can grow exponentially.">Exact methods give wrong answers</button>
    <button type="button" class="gpt-chip" data-correct data-why="The number of possible tours explodes (Demo 1), and exact methods can need exponential time, so fast heuristics are used instead.">Exact methods can take exponential time on large instances</button>
    <button type="button" class="gpt-chip" data-why="Heuristics give no guarantee of optimality; their advantage is speed.">Heuristics always find the optimal tour</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>2.</b> In ant colony optimisation, what plays the role of learned experience?</p>
    <button type="button" class="gpt-chip" data-correct data-why="Pheromone accumulates on edges of good tours and evaporates elsewhere, a memory of good solution components.">The pheromone trails</button>
    <button type="button" class="gpt-chip" data-why="The distances are given by the instance; they are heuristic information, not learned.">The distances between cities</button>
    <button type="button" class="gpt-chip" data-why="The number of ants is a fixed parameter.">The number of ants</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>3.</b> When GP learns a heuristic, what does it search over?</p>
    <button type="button" class="gpt-chip" data-why="That is what a metaheuristic does for one instance; GP searches one level up.">Solutions of one instance</button>
    <button type="button" class="gpt-chip" data-correct data-why="GP evolves programs (heuristics) that plug into a framework and produce solutions for any instance.">Heuristics (programs) that produce solutions for many instances</button>
    <button type="button" class="gpt-chip" data-why="GP evolves symbolic programs; neural network weights are trained by other methods.">The weights of a neural network</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>4.</b> What makes a phenotypic-characterisation surrogate cheap?</p>
    <button type="button" class="gpt-chip" data-correct data-why="It only computes the rule's decisions on a small, fixed set of decision situations, instead of building complete solutions on many instances.">It only looks at the rule's decisions in a few fixed situations</button>
    <button type="button" class="gpt-chip" data-why="The structure of the tree is not used; two different trees with the same behaviour get the same characterisation.">It compares the shapes of the trees</button>
    <button type="button" class="gpt-chip" data-why="Training a large neural network would be expensive; a simple predictor based on the most similar evaluated rules is enough.">It trains a large neural network</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>5.</b> Which kind of individual does lexicase selection favour, compared with tournament selection?</p>
    <button type="button" class="gpt-chip" data-why="Tournament selection favours good averages; lexicase looks at cases one at a time.">Those with the best average fitness only</button>
    <button type="button" class="gpt-chip" data-correct data-why="Lexicase keeps individuals that are best on randomly ordered cases, so specialists that excel on some instances get selected, which preserves diversity.">Specialists that are best on some training instances</button>
    <button type="button" class="gpt-chip" data-why="Size plays no role in plain lexicase selection.">The smallest individuals</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>6.</b> In guided local search, what does the utility function decide?</p>
    <button type="button" class="gpt-chip" data-why="Local search on the augmented cost decides which moves to make; the utility only chooses what to penalise.">Which 2-opt move to make next</button>
    <button type="button" class="gpt-chip" data-correct data-why="At each local optimum, the edge with the highest utility is penalised, which steers the next local search away from it. GP can learn this function (Demo 4).">Which edge of the local optimum to penalise</button>
    <button type="button" class="gpt-chip" data-why="The number of penalties is a fixed budget (40 in Demo 4); the utility decides which edge gets each one.">When to stop the search</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>7.</b> In LLM-driven heuristic design such as FunSearch or EoH, what does the LLM replace?</p>
    <button type="button" class="gpt-chip" data-why="An automatic evaluator still scores every program; the LLM proposes programs.">The fitness evaluation</button>
    <button type="button" class="gpt-chip" data-correct data-why="The LLM acts as the variation operator, writing and modifying code, while selection and evaluation work as in evolutionary computation.">The variation operators (crossover and mutation)</button>
    <button type="button" class="gpt-chip" data-why="The heuristic must still be run to solve instances; the LLM designs it.">The heuristic that solves each instance</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>8.</b> What is a known weakness of learned heatmaps?</p>
    <button type="button" class="gpt-chip" data-why="Heatmaps are usually fast to apply; the issue is what they can represent.">They are too slow to compute</button>
    <button type="button" class="gpt-chip" data-correct data-why="With many symmetric optimal solutions, probabilities average out and carry little information, and some essential components may look unpromising.">With many symmetric optimal solutions they can become uninformative</button>
    <button type="button" class="gpt-chip" data-why="Heatmaps are often used precisely to prune candidates for local search.">They cannot be combined with local search</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
</div>

<h2 id="next">Where to Go Next</h2>
<ul class="gpt-points">
  <li><b>More tutorials:</b> <a href="/tutorials/gp-tutorial/">Genetic Programming</a>, <a href="/tutorials/jss-tutorial/">Job Shop Scheduling</a>, <a href="/tutorials/gp-jss-tutorial/">GP for Job Shop Scheduling</a> (training instances, surrogates and deployment in depth) and <a href="/tutorials/xgp-tutorial/">Explainable AI by GP</a>.</li>
  <li><b>Code and libraries:</b> RL4CO for neural combinatorial optimisation, irace for algorithm configuration, and <a href="https://github.com/meiyi1986/GPJSS">GPJSS</a> for GP hyper-heuristics in job shop scheduling.</li>
  <li><b>Books:</b> <span class="eml-ref"><span class="eml-ref__au">Zhang, Nguyen, Mei &amp; Zhang</span> (2021). <a href="https://doi.org/10.1007/978-981-16-4859-5">Genetic Programming for Production Scheduling</a>. Springer.</span></li>
  <li><b>My research:</b> the <a href="/research/machine-learning-optimisation/">machine learning for optimisation</a> and <a href="/research/genetic-programming/">genetic programming</a> research themes list our papers.</li>
</ul>

<h3 id="cite">How to cite</h3>
<p>If this tutorial helps your work, please cite the GECCO tutorial it is based on:</p>
<pre class="xgp-bib"><code>@inproceedings{mei2026emlco,
  author    = {Mei, Yi and Raidl, G{\"u}nther R.},
  title     = {Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation},
  booktitle = {Proceedings of the Genetic and Evolutionary Computation Conference Companion (GECCO '26 Companion)},
  year      = {2026},
  publisher = {ACM},
  doi       = {10.1145/3795101.3807746}
}</code></pre>

<nav class="action-row" aria-label="More">
  <a class="btn-action btn-action--primary" href="/research/machine-learning-optimisation/"><i class="fas fa-brain" aria-hidden="true"></i> ML for optimisation research theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
  <a class="btn-action" href="/resources/#tutorials"><i class="fas fa-graduation-cap" aria-hidden="true"></i> More tutorials</a>
</nav>

<script src="/assets/js/tutorial-common.js?v={{ site.time | date: '%s' }}" defer></script>
<script src="/assets/js/tutorial-emlco.js?v={{ site.time | date: '%s' }}" defer></script>
