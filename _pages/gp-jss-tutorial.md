---
layout: tutorial
title: "Genetic Programming for Job Shop Scheduling: An Interactive Tutorial"
permalink: /tutorials/gp-jss-tutorial/
excerpt: "A hands-on introduction to learning dispatching rules for dynamic job shop scheduling with genetic programming hyper-heuristics, with interactive demos you can run in your browser."
author_profile: false
redirect_from:
  - /gp-jss-tutorial/
header:
  image: "https://meiyi1986.github.io/images/tutorials/gp-jss-tutorial.png"
---

<p class="theme-lead" data-code-base="/assets/code/gp-jss-tutorial/">A factory floor changes every minute: new orders arrive, machines finish jobs, priorities shift. Each time a machine becomes free, someone must decide <b>which waiting job goes next</b>. Simple <b>dispatching rules</b> make these decisions instantly, but designing a good rule by hand is hard. This tutorial shows how <b>genetic programming (GP)</b> can <b>learn</b> such rules automatically from simulation. It assumes no background in scheduling, evolutionary computation, GP or hyper-heuristics. Every idea comes with a demo you can play with, and every demo has a <b>Show Python code</b> button with a complete, commented program you can copy and run.</p>

<section class="home-stats page-highlights" aria-label="About this tutorial">
  <div class="home-stat"><span class="home-stat__value">~50 min</span><span class="home-stat__label">reading and playing time</span></div>
  <div class="home-stat"><span class="home-stat__value">6</span><span class="home-stat__label">interactive demos</span></div>
  <div class="home-stat"><span class="home-stat__value">Python</span><span class="home-stat__label">code for every demo, ready to copy and run</span></div>
  <div class="home-stat"><span class="home-stat__value">Beginner</span><span class="home-stat__label">no scheduling or GP background needed</span></div>
</section>

<nav class="pub-jump" aria-label="Tutorial sections">
  <a href="#jss">1. Job shops</a>
  <a href="#rules">2. Dispatching rules</a>
  <a href="#hh">3. Hyper-heuristics</a>
  <a href="#gp">4. GP in brief</a>
  <a href="#framework">5. Framework</a>
  <a href="#terminals">6. Terminals &amp; functions</a>
  <a href="#fitness">7. Fitness evaluation</a>
  <a href="#training">8. Training instances</a>
  <a href="#evolve">9. Evolve a rule</a>
  <a href="#deploy">10. Test &amp; deploy</a>
  <a href="#beyond">11. Going further</a>
  <a href="#quiz">12. Quiz</a>
</nav>

<div class="gjs-roadmap" aria-label="Tutorial roadmap">
  <div class="gjs-roadmap__step"><span>1–2</span><b>The problem</b><small>Dynamic job shop scheduling and dispatching rules</small></div>
  <div class="gjs-roadmap__step"><span>3–4</span><b>The idea</b><small>Hyper-heuristics: let GP design the rule</small></div>
  <div class="gjs-roadmap__step"><span>5–9</span><b>The design</b><small>Framework, terminals &amp; functions, fitness, training instances, evolution</small></div>
  <div class="gjs-roadmap__step"><span>10</span><b>The payoff</b><small>Test on unseen instances and deploy</small></div>
</div>

<h2 id="jss">1. Job Shop Scheduling in Two Minutes</h2>

<div class="demo-cols">
<div class="demo-col">
<p>A <b>job shop</b> has <b>machines</b> and <b>jobs</b>. Each job is a sequence of <b>operations</b> that must be processed in a given order (its <b>route</b>), each on a specific machine for a given <b>processing time</b>. Different jobs have different routes. A machine processes at most one operation at a time, without interruption, and operations wait in a <b>queue</b> in front of a busy machine.</p>
<p>In <b>dynamic</b> job shop scheduling (DJSS), new jobs <b>arrive over time</b>, and their arrival times and attributes are unknown until they arrive. A complete schedule cannot be computed in advance, so decisions are made in real time, each time a machine becomes idle. Common objectives (to be minimised) are:</p>
<ul class="gpt-points">
  <li><b>Mean flowtime:</b> the average time a job spends in the shop, from arrival to completion.</li>
  <li><b>Mean weighted tardiness:</b> the average of each job's <b>weight</b> times its tardiness, where tardiness is how long after its <b>due date</b> the job completes (zero if on time).</li>
</ul>
<p class="gpt-note">New to job shops? The <a href="/tutorials/jss-tutorial/">Job Shop Scheduling tutorial</a> lets you build schedules by hand, explains why the problem is hard, and runs a live dynamic shop.</p>
</div>
<div class="demo-col">
<figure class="gjs-fig">
<svg viewBox="0 0 480 312" class="gjs-svg" role="img" aria-label="A dynamic job shop: jobs arrive at random times, each with its own route; operations wait in machine queues; an idle machine is a decision point; completed jobs leave">
  <text x="10" y="16" class="gjs-t gjs-b">Jobs arrive at random times, unknown in advance</text>
  <line x1="10" y1="56" x2="462" y2="56" class="gjs-axis"/><path d="M462,52 L470,56 L462,60 Z" class="gjs-axis-head"/>
  <text x="440" y="72" class="gjs-t gjs-xs">time</text>
  <line x1="33" y1="50" x2="33" y2="62" class="gjs-axis"/><rect x="20" y="28" width="26" height="16" rx="3" class="gjs-j1"/><text x="33" y="40" text-anchor="middle" class="gjs-jt">J5</text><text x="50" y="40" class="gjs-t gjs-xs">route M2→M1→M3</text>
  <line x1="178" y1="50" x2="178" y2="62" class="gjs-axis"/><rect x="165" y="28" width="26" height="16" rx="3" class="gjs-j2"/><text x="178" y="40" text-anchor="middle" class="gjs-jt">J6</text><text x="195" y="40" class="gjs-t gjs-xs">route M1→M3</text>
  <line x1="298" y1="50" x2="298" y2="62" class="gjs-axis"/><rect x="285" y="28" width="26" height="16" rx="3" class="gjs-j3"/><text x="298" y="40" text-anchor="middle" class="gjs-jt">J7</text><text x="315" y="40" class="gjs-t gjs-xs">route M3→M2</text>
  <rect x="402" y="28" width="26" height="16" rx="3" class="gjs-jfut"/><text x="415" y="40" text-anchor="middle" class="gjs-t gjs-xs">?</text><text x="432" y="40" class="gjs-t gjs-xs">future</text>
  <text x="10" y="92" class="gjs-t gjs-xs">A new job joins the</text>
  <text x="10" y="105" class="gjs-t gjs-xs">queue of its first</text>
  <text x="10" y="118" class="gjs-t gjs-xs">machine; after each</text>
  <text x="10" y="131" class="gjs-t gjs-xs">operation it joins the</text>
  <text x="10" y="144" class="gjs-t gjs-xs">queue of its next one.</text>
  <text x="150" y="82" class="gjs-t gjs-xs gjs-b">waiting queue</text><text x="266" y="82" class="gjs-t gjs-xs gjs-b">machine</text>
  <path d="M128,105 L184,105" class="gjs-qline"/><rect x="186" y="97" width="24" height="16" rx="3" class="gjs-j2"/><text x="198" y="109" text-anchor="middle" class="gjs-jt">J2</text><rect x="214" y="97" width="24" height="16" rx="3" class="gjs-j4"/><text x="226" y="109" text-anchor="middle" class="gjs-jt">J3</text>
  <rect x="246" y="88" width="88" height="36" rx="6" class="gjs-mc"/><text x="290" y="102" text-anchor="middle" class="gjs-t gjs-b">M1</text><text x="290" y="118" text-anchor="middle" class="gjs-t gjs-xs">processing J1</text>
  <text x="344" y="102" class="gjs-t gjs-xs">J1 then joins</text><text x="344" y="118" class="gjs-t gjs-xs">the queue of M3</text>
  <path d="M128,160 L212,160" class="gjs-qline"/><rect x="214" y="152" width="24" height="16" rx="3" class="gjs-j1"/><text x="226" y="164" text-anchor="middle" class="gjs-jt">J4</text>
  <rect x="246" y="143" width="88" height="36" rx="6" class="gjs-mc"/><text x="290" y="157" text-anchor="middle" class="gjs-t gjs-b">M2</text><text x="290" y="173" text-anchor="middle" class="gjs-t gjs-xs">processing J5</text>
  <text x="344" y="157" class="gjs-t gjs-xs">busy until its</text><text x="344" y="173" class="gjs-t gjs-xs">operation ends</text>
  <path d="M128,215 L156,215" class="gjs-qline"/><rect x="158" y="207" width="24" height="16" rx="3" class="gjs-j3"/><text x="170" y="219" text-anchor="middle" class="gjs-jt">J7</text><rect x="186" y="207" width="24" height="16" rx="3" class="gjs-j2"/><text x="198" y="219" text-anchor="middle" class="gjs-jt">J6</text><rect x="214" y="207" width="24" height="16" rx="3" class="gjs-j4"/><text x="226" y="219" text-anchor="middle" class="gjs-jt">J9</text>
  <rect x="246" y="198" width="88" height="36" rx="6" class="gjs-mc gjs-mc--idle"/><text x="290" y="212" text-anchor="middle" class="gjs-t gjs-b">M3</text><text x="290" y="228" text-anchor="middle" class="gjs-t gjs-xs">idle</text>
  <text x="344" y="212" class="gjs-t gjs-xs gjs-b gjs-amber">Decision point:</text><text x="344" y="228" class="gjs-t gjs-xs gjs-amber">which job starts next?</text>
  <line x1="10" y1="246" x2="470" y2="246" class="gjs-sep"/>
  <text x="10" y="266" class="gjs-t gjs-xs">After its last operation, a job leaves the shop.</text>
  <text x="10" y="284" class="gjs-t gjs-xs">Flowtime = completion time − arrival time.</text><text x="10" y="302" class="gjs-t gjs-xs">Tardiness = max(0, completion time − due date).</text>
</svg>
<figcaption>A dynamic job shop: stochastic job arrivals, job-specific routes, machine queues, and a decision whenever a machine becomes idle.</figcaption>
</figure>
</div>
</div>

<h2 id="rules">2. Dispatching Rules</h2>

<p>A <b>dispatching rule</b> makes those decisions. It is a <b>priority function</b>: it computes a priority value for every waiting operation from features of the operation, the job and the shop. <b>The operation with the smallest priority starts first.</b> For example, <b>SPT</b> (shortest processing time) uses the priority <code>PT</code>, so short operations go first, and <b>EDD</b> (earliest due date) uses the time left until the job's due date.</p>

<p>Whenever machines are idle, the rule looks at the <b>candidate pool</b>: all operations waiting at idle machines. It starts the one with the smallest priority, which makes that machine busy, and repeats until the pool is empty. Rules are popular in practice because they are computationally cheap, react immediately to new events and are easy to interpret.</p>

<p>Try it on one decision. Machine M3 has just become idle and four operations are waiting. The table lists the features the rule can use for each one (the <b>terminals</b>, explained in Section 6). Pick a rule or type your own.</p>

<div class="gpt-demo" data-demo="rule" data-code="gpjss1_rule_in_action.py">
  <div class="gpt-demo__title"><i class="fas fa-random" aria-hidden="true"></i> Demo 1 · A dispatching rule makes one decision</div>
  <div class="gpt-controls">
    <label>Rule <select data-rule></select></label>
    <label class="gjs-grow">Priority function <input type="text" data-expr spellcheck="false" aria-label="Priority function"></label>
  </div>
  <p class="gjs-err" data-err aria-live="polite"></p>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gjs-scroll" data-table></div>
      <p class="gpt-explain" data-explain></p>
      <p class="gpt-note">Highlighted columns are the terminals this rule uses.</p>
    </div>
    <div class="demo-col">
      <svg class="gpt-tree" data-tree role="img" aria-label="The rule as a tree, with the value at each node"></svg>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> switch between rules. SPT picks the shortest operation (J9), EDD the most urgent job (J7), WSPT weighs length against importance (J4), and PT+WINQ also looks at how busy each job's <i>next</i> machine is (J12). Different rules, different decisions, all from the same information. Then type something like <code>PT / W + NOR</code> and watch the tree compute it.
</div>

<h2 id="hh">3. No Rule Is Best: Enter Hyper-heuristics</h2>

<p>Dozens of dispatching rules have been designed manually over the decades. Which one should a shop use? Let's compare them by simulation.</p>

<p class="gjs-setup"><b>Simulation set-up used throughout this tutorial.</b> A dynamic job shop with <b>6 machines</b>. Each job has 2 to 6 operations on distinct machines in a random order, with integer processing times uniform in [1, 49]. Jobs arrive as a Poisson process whose rate gives the chosen <b>utilisation level</b> (the expected proportion of time machines are busy), here 0.85 or 0.95. Job weights are 1, 2 or 4 (probabilities 0.2, 0.6, 0.2), and due date = arrival time + 4 × total processing time. Statistics are collected after a warm-up period. All rules are evaluated on the same simulated instances (common random numbers). This set-up is deliberately small, so that every demo runs in a browser.</p>

<div class="gpt-demo" data-demo="compare" data-code="gpjss2_compare_rules.py">
  <div class="gpt-demo__title"><i class="fas fa-balance-scale" aria-hidden="true"></i> Demo 2 · Compare rules, and write your own</div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-buttons"><button type="button" class="btn-action btn-action--primary" data-act="run">Simulate the classic rules</button></div>
      <p class="gpt-note">Each number is an average over 5 simulation replications (1,000 jobs measured after a 200-job warm-up). Lower is better; ★ marks the best.</p>
    </div>
    <div class="demo-col">
      <p class="gpt-note"><b>Your own rule:</b> type a priority function or click the buttons (hover for a terminal's meaning).</p>
      <div class="gjs-palette" data-palette></div>
      <div class="gjs-inputrow"><input type="text" data-expr spellcheck="false" value="PT + NPT" aria-label="Your rule"><button type="button" class="btn-action" data-act="mine">Add my rule</button></div>
      <p class="gjs-err" data-err aria-live="polite"></p>
    </div>
  </div>
  <div class="gjs-scroll" data-table></div>
  <svg class="gpt-tree gjs-tree-small" data-tree role="img" aria-label="Your rule as a tree"></svg>
</div>

<div class="gpt-try">
  <b>Try this:</b> run the simulation. For mean flowtime, <b>PT+WINQ</b> is best at utilisation 0.85 but <b>2PT+WINQ+NPT</b> is best at 0.95. For mean weighted tardiness, <b>WSPT</b> is best. The best rule depends on the objective <i>and</i> on the shop conditions. Can you write a rule that beats them all in one column?
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> this ranking is specific to the simulation set-up described above and 5 replications per rule. It may differ for other shop configurations, due-date settings, utilisation levels or objectives.</p>

<p>This is why researchers turned to <b>hyper-heuristics</b>. A <b>heuristic</b> is a method that quickly finds good, though not necessarily optimal, solutions; a dispatching rule is a heuristic for scheduling. A <b>hyper-heuristic</b> works one level up: it searches the space of heuristics, <b>selecting or generating</b> them, rather than the space of solutions. There are two main kinds:</p>

<div class="demo-cols">
<div class="demo-col">
<ul class="gpt-points">
  <li><b>Selection hyper-heuristics</b> choose among existing low-level heuristics, for example switching from SPT to EDD when many jobs are late.</li>
  <li><b>Generation hyper-heuristics</b> construct <b>new heuristics</b> from basic components. A <b>genetic programming hyper-heuristic (GPHH)</b> uses GP to do this.</li>
</ul>
<p>The key shift: instead of searching for a good <b>schedule</b> (which becomes outdated as soon as a new job arrives), GPHH searches for a good <b>rule</b>, which can then make scheduling decisions in real time for any jobs that arrive in the future.</p>
</div>
<div class="demo-col">
<figure class="gjs-fig">
<svg viewBox="0 0 470 252" class="gjs-svg" role="img" aria-label="A GP hyper-heuristic searches the space of rules; each rule builds schedules; the quality of the schedules gives the fitness of each rule">
  <defs><marker id="gjsA3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <text x="10" y="16" class="gjs-t gjs-b">Two levels of search</text>
  <rect x="10" y="36" width="170" height="40" rx="6" class="gjs-mc"/><text x="95" y="52" text-anchor="middle" class="gjs-t gjs-b">GP hyper-heuristic</text><text x="95" y="68" text-anchor="middle" class="gjs-t gjs-xs">searches the space of rules</text>
  <path d="M182,56 L286,56" class="gjs-arrow" marker-end="url(#gjsA3)"/><text x="234" y="49" text-anchor="middle" class="gjs-t gjs-xs">generates</text>
  <rect x="290" y="36" width="170" height="40" rx="6" class="gjs-mc gjs-mc--idle"/><text x="375" y="52" text-anchor="middle" class="gjs-t gjs-b">Dispatching rule</text><text x="375" y="68" text-anchor="middle" class="gjs-t gjs-xs">e.g. 2PT + WINQ + NPT</text>
  <path d="M375,78 L375,130" class="gjs-arrow" marker-end="url(#gjsA3)"/><text x="382" y="108" class="gjs-t gjs-xs">makes decisions</text>
  <rect x="290" y="134" width="170" height="40" rx="6" class="gjs-mc"/><text x="375" y="150" text-anchor="middle" class="gjs-t gjs-b">Schedule</text><text x="375" y="166" text-anchor="middle" class="gjs-t gjs-xs">built decision by decision</text>
  <path d="M288,154 L95,154 L95,80" class="gjs-arrow gjs-arrow--dash" marker-end="url(#gjsA3)"/>
  <text x="102" y="172" class="gjs-t gjs-xs gjs-b gjs-amber">how good is each heuristic/rule?</text>
  <text x="102" y="187" class="gjs-t gjs-xs gjs-amber">(the fitness of the rule)</text>
  <line x1="10" y1="204" x2="460" y2="204" class="gjs-sep"/>
  <text x="10" y="224" class="gjs-t gjs-xs">The hyper-heuristic does not build schedules itself: it searches for rules,</text>
  <text x="10" y="242" class="gjs-t gjs-xs">and each rule builds schedules for whatever jobs arrive.</text>
</svg>
<figcaption>A hyper-heuristic works one level above the schedule: it searches the space of heuristics (rules).</figcaption>
</figure>
</div>
</div>

<h2 id="gp">4. Genetic Programming in Brief</h2>

<div class="demo-cols">
<div class="demo-col">
<p><b>Genetic programming</b> is an evolutionary computation technique that evolves computer programs, commonly represented as <b>trees</b>: leaf nodes are inputs (<b>terminals</b>) and internal nodes are operators (<b>functions</b>). A dispatching rule is exactly such a program: the tree on the right is the priority function <code>2 × PT + WINQ + NPT</code>.</p>
<p>GP initialises a <b>population</b> of random trees (individuals) and then repeats, for a number of <b>generations</b>:</p>
<ol class="gpt-steplist">
  <li><b>Evaluate</b> each individual with a <b>fitness function</b>.</li>
  <li><b>Select</b> parents, typically by <b>tournament selection</b>: sample a few individuals at random and choose the fittest.</li>
  <li>Apply <b>genetic operators</b>: <b>subtree crossover</b> swaps randomly chosen subtrees between two parents; <b>subtree mutation</b> replaces a randomly chosen subtree with a new random one; <b>reproduction</b> copies a parent unchanged.</li>
  <li>The <b>offspring</b> form the next generation, usually with the best individuals copied over unchanged (<b>elitism</b>).</li>
</ol>
<p class="gpt-note">New to GP? The <a href="/tutorials/gp-tutorial/">Genetic Programming tutorial</a> shows each of these steps in action.</p>
</div>
<div class="demo-col">
<figure class="gjs-fig">
<svg viewBox="0 0 470 262" class="gjs-svg" role="img" aria-label="The dispatching rule 2 times PT plus WINQ plus NPT as a GP tree, evaluated for one waiting operation">
  <text x="10" y="16" class="gjs-t gjs-b">A dispatching rule as a GP tree</text>
  <g transform="translate(0,6)"><line x1="150" y1="48" x2="100" y2="74" class="gjs-edge"/><line x1="150" y1="48" x2="210" y2="74" class="gjs-edge"/><line x1="100" y1="98" x2="60" y2="124" class="gjs-edge"/><line x1="100" y1="98" x2="140" y2="124" class="gjs-edge"/><line x1="60" y1="148" x2="30" y2="174" class="gjs-edge"/><line x1="60" y1="148" x2="90" y2="174" class="gjs-edge"/><rect x="133.0" y="24" width="34" height="24" rx="5" class="gjs-mc"/><text x="150" y="40.5" text-anchor="middle" class="gjs-t gjs-b">+</text><rect x="83.0" y="74" width="34" height="24" rx="5" class="gjs-mc"/><text x="100" y="90.5" text-anchor="middle" class="gjs-t gjs-b">+</text><rect x="188.0" y="74" width="44" height="24" rx="5" class="gjs-tm"/><text x="210" y="90.5" text-anchor="middle" class="gjs-t gjs-xs gjs-b">NPT</text><rect x="43.0" y="124" width="34" height="24" rx="5" class="gjs-mc"/><text x="60" y="140.5" text-anchor="middle" class="gjs-t gjs-b">×</text><rect x="118.0" y="124" width="44" height="24" rx="5" class="gjs-tm"/><text x="140" y="140.5" text-anchor="middle" class="gjs-t gjs-xs gjs-b">WINQ</text><rect x="13.0" y="174" width="34" height="24" rx="5" class="gjs-tm"/><text x="30" y="190.5" text-anchor="middle" class="gjs-t gjs-xs gjs-b">2</text><rect x="73.0" y="174" width="34" height="24" rx="5" class="gjs-tm"/><text x="90" y="190.5" text-anchor="middle" class="gjs-t gjs-xs gjs-b">PT</text></g>
  <rect x="262" y="40" width="34" height="22" rx="5" class="gjs-mc"/><text x="279" y="55" text-anchor="middle" class="gjs-t gjs-b">+</text><text x="304" y="55" class="gjs-t gjs-xs">function node (operator)</text>
  <rect x="262" y="72" width="34" height="22" rx="5" class="gjs-tm"/><text x="279" y="87" text-anchor="middle" class="gjs-t gjs-xs gjs-b">PT</text><text x="304" y="87" class="gjs-t gjs-xs">terminal node (feature)</text>
  <text x="262" y="122" class="gjs-t gjs-xs">Evaluated bottom-up for each waiting</text>
  <text x="262" y="137" class="gjs-t gjs-xs">operation, e.g. J4 in Demo 1:</text>
  <text x="262" y="158" class="gjs-t gjs-xs">PT = 12, WINQ = 45, NPT = 30</text>
  <text x="262" y="176" class="gjs-t gjs-xs gjs-b gjs-amber">priority = 2 × 12 + 45 + 30 = 99</text>
  <line x1="10" y1="214" x2="460" y2="214" class="gjs-sep"/>
  <text x="10" y="234" class="gjs-t gjs-xs">The operation with the smallest priority is processed first.</text>
  <text x="10" y="252" class="gjs-t gjs-xs">GP searches the space of all such trees built from the terminal and function sets.</text>
</svg>
<figcaption>A dispatching rule is a GP tree: the priority function 2 × PT + WINQ + NPT.</figcaption>
</figure>
</div>
</div>

<p>To use GP for dispatching rules, we must make five design decisions: the overall framework, the terminals and functions, the fitness evaluation, the training instances, and how to test and deploy the result. The rest of this tutorial walks through each one.</p>

<h2 id="framework">5. Design Step 1: The Overall Framework</h2>

<p>A GPHH has two phases. In the <b>training phase</b>, which happens <b>offline</b>, GP evolves rules and evaluates each one by running it in a <b>discrete-event simulation</b> of the shop on a set of <b>training instances</b>. The best rule is then evaluated on unseen <b>test instances</b>. In the <b>deployment phase</b>, which happens <b>online</b>, the chosen rule runs in the real shop and makes every decision instantly.</p>

<figure class="gjs-fig">
<svg viewBox="0 0 900 300" class="gjs-svg" role="img" aria-label="The GPHH framework: offline training with simulation, testing on unseen instances, and online deployment">
  <defs><marker id="gjsA5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" class="gjs-axis-head"/></marker></defs>
  <rect x="8" y="8" width="560" height="236" rx="10" class="gjs-zone"/><text x="22" y="30" class="gjs-t gjs-b gjs-teal">Training phase (offline)</text>
  <rect x="590" y="8" width="302" height="236" rx="10" class="gjs-zone gjs-zone--amber"/><text x="604" y="30" class="gjs-t gjs-b gjs-amber">Deployment phase (online)</text>
  <rect x="30" y="50" width="150" height="46" rx="6" class="gjs-mc"/><text x="105.0" y="69" text-anchor="middle" class="gjs-t gjs-b">Population</text><text x="105.0" y="86" text-anchor="middle" class="gjs-t gjs-xs">candidate rules (trees)</text>
  <rect x="230" y="50" width="150" height="46" rx="6" class="gjs-mc"/><text x="305.0" y="69" text-anchor="middle" class="gjs-t gjs-b">Simulation</text><text x="305.0" y="86" text-anchor="middle" class="gjs-t gjs-xs">training instances</text>
  <rect x="230" y="150" width="150" height="46" rx="6" class="gjs-mc"/><text x="305.0" y="169" text-anchor="middle" class="gjs-t gjs-b">Fitness</text><text x="305.0" y="186" text-anchor="middle" class="gjs-t gjs-xs">e.g. mean flowtime</text>
  <rect x="30" y="150" width="150" height="46" rx="6" class="gjs-mc"/><text x="105.0" y="169" text-anchor="middle" class="gjs-t gjs-b">Selection &amp; operators</text><text x="105.0" y="186" text-anchor="middle" class="gjs-t gjs-xs">offspring rules</text>
  <path d="M182,73 L226,73" class="gjs-arrow" marker-end="url(#gjsA5)"/><text x="205" y="44" text-anchor="middle" class="gjs-t gjs-xs">each rule</text>
  <path d="M305,98 L305,146" class="gjs-arrow" marker-end="url(#gjsA5)"/>
  <path d="M228,173 L184,173" class="gjs-arrow" marker-end="url(#gjsA5)"/>
  <path d="M105,148 L105,100" class="gjs-arrow" marker-end="url(#gjsA5)"/><text x="112" y="128" class="gjs-t gjs-xs">next generation</text>
  <rect x="420" y="100" width="130" height="46" rx="6" class="gjs-mc"/><text x="485.0" y="119" text-anchor="middle" class="gjs-t gjs-b">Test</text><text x="485.0" y="136" text-anchor="middle" class="gjs-t gjs-xs">unseen instances</text>
  <path d="M382,73 C404,73 410,96 424,98" class="gjs-arrow gjs-arrow--dash" marker-end="url(#gjsA5)"/><text x="392" y="62" class="gjs-t gjs-xs">best rule</text>
  <rect x="620" y="56" width="140" height="46" rx="6" class="gjs-mc gjs-mc--idle"/><text x="690.0" y="75" text-anchor="middle" class="gjs-t gjs-b">Best rule</text><text x="690.0" y="92" text-anchor="middle" class="gjs-t gjs-xs">fast, interpretable</text>
  <rect x="620" y="160" width="250" height="46" rx="6" class="gjs-mc"/><text x="745.0" y="179" text-anchor="middle" class="gjs-t gjs-b">Real shop</text><text x="745.0" y="196" text-anchor="middle" class="gjs-t gjs-xs">jobs arrive, machines become idle</text>
  <path d="M552,123 C584,123 594,84 616,80" class="gjs-arrow" marker-end="url(#gjsA5)"/>
  <path d="M690,104 L690,156" class="gjs-arrow" marker-end="url(#gjsA5)"/><text x="697" y="134" class="gjs-t gjs-xs">priorities</text>
  <path d="M800,158 L800,79 L764,79" class="gjs-arrow" marker-end="url(#gjsA5)"/><text x="806" y="116" class="gjs-t gjs-xs">state at each</text><text x="806" y="130" class="gjs-t gjs-xs">decision point</text>
  <line x1="10" y1="262" x2="890" y2="262" class="gjs-sep"/>
  <text x="10" y="284" class="gjs-t gjs-xs">Offline: thousands of simulation runs to evolve and test rules (minutes to hours). Online: one priority calculation per waiting operation (microseconds).</text>
</svg>
<figcaption>The GP hyper-heuristic framework for learning dispatching rules.</figcaption>
</figure>

<div class="gpt-cards">
  <div class="gpt-card"><b>Why offline?</b><p>Evaluating thousands of candidate rules by simulation takes minutes to hours, which is acceptable offline but not at a decision point. Online, the rule only computes a few priority values.</p></div>
  <div class="gpt-card"><b>Why simulation?</b><p>A rule's quality emerges only over many decisions and many jobs. A simulator can generate thousands of realistic job arrivals in seconds, without disrupting the real shop.</p></div>
  <div class="gpt-card"><b>Why separate test instances?</b><p>The training instances are only a sample. Evaluating the rule on unseen test instances measures its <b>generalisation</b>, and reveals <b>overfitting</b> to the training instances.</p></div>
</div>

<h2 id="terminals">6. Design Step 2: Terminals and Functions</h2>

<p>The <b>terminal set</b> defines the features (inputs) a rule can use; the <b>function set</b> defines how they can be combined. Together they define the <b>search space</b>: every rule GP can construct. The terminals used in this tutorial are common in the literature, in three groups:</p>

<div class="gjs-terms">
  <div class="gjs-termgroup"><b><i class="fas fa-cog" aria-hidden="true"></i> Operation</b>
    <dl><dt>PT</dt><dd>processing time of this operation</dd><dt>NPT</dt><dd>processing time of the job's next operation</dd><dt>OWT</dt><dd>how long the operation has waited in this queue</dd></dl></div>
  <div class="gjs-termgroup"><b><i class="fas fa-box" aria-hidden="true"></i> Job</b>
    <dl><dt>WKR</dt><dd>work remaining for the job</dd><dt>NOR</dt><dd>number of operations remaining</dd><dt>W</dt><dd>weight (importance)</dd><dt>TIS</dt><dd>time since the job arrived</dd><dt>rDD</dt><dd>time left until the due date</dd></dl></div>
  <div class="gjs-termgroup"><b><i class="fas fa-industry" aria-hidden="true"></i> Shop</b>
    <dl><dt>WINQ</dt><dd>work waiting at the job's next machine</dd><dt>NINQ</dt><dd>number of operations waiting there</dd></dl></div>
  <div class="gjs-termgroup gjs-termgroup--fn"><b><i class="fas fa-calculator" aria-hidden="true"></i> Functions</b>
    <dl><dt>+ − ×</dt><dd>arithmetic</dd><dt>÷</dt><dd><b>protected</b> division: returns 1 when dividing by 0, so every tree can be evaluated</dd><dt>max, min</dt><dd>choose between two quantities, like an if-then rule</dd></dl></div>
</div>

<p>Good choices follow a few principles:</p>
<ul class="gpt-points">
  <li><b>Sufficiency:</b> the terminals must contain the information a good rule needs. Without <code>W</code> or <code>rDD</code>, no rule can favour important or urgent jobs.</li>
  <li><b>Compactness:</b> every extra terminal enlarges the search space, and irrelevant or redundant terminals waste search effort and make rules harder to interpret. <b>Feature selection</b> methods can identify the relevant terminals automatically.</li>
  <li><b>Closure:</b> every function must accept the output of every other function and terminal, which is why division is protected.</li>
  <li><b>Interpretability:</b> simple, meaningful building blocks give rules that people can understand, verify and trust.</li>
</ul>
<p>In Demo 5 (Section 9) you can switch terminals off and see how the evolved rules change.</p>

<h2 id="fitness">7. Design Step 3: Fitness Evaluation</h2>

<p>The fitness of a rule is its performance in simulation: run the simulated shop with the rule and measure the objective, for example the mean flowtime. Because job arrivals are random, this is a <b>stochastic</b> (noisy) fitness evaluation. Several choices matter:</p>
<ul class="gpt-points">
  <li><b>Warm-up period:</b> the simulated shop starts empty, which is not representative. The first jobs (here 100 to 200) are discarded, so that statistics are collected closer to <b>steady state</b>.</li>
  <li><b>Simulation length and replications:</b> one simulation run (one random seed) is one sample of job arrivals. Longer runs, or several <b>replications</b> with different random seeds, reduce the variance of the fitness estimate at a higher computational cost.</li>
  <li><b>Common random numbers:</b> evaluate all rules on <b>the same instances</b> (the same random seeds), so that differences in fitness come from the rules rather than from sampling noise.</li>
  <li><b>Which instances to train on:</b> the scenarios, the instances and how they change during evolution are the next design step (Section 8).</li>
  <li><b>Computational cost:</b> fitness evaluation dominates the cost of GPHH. A run with a population of 60 for 25 generations needs about 1,500 simulation runs. <b>Surrogate-assisted</b> GP reduces this by approximating fitness with cheaper models.</li>
</ul>

<div class="gpt-demo" data-demo="noise" data-code="gpjss3_noisy_fitness.py">
  <div class="gpt-demo__title"><i class="fas fa-dice" aria-hidden="true"></i> Demo 3 · Fitness from simulation is noisy</div>
  <div class="gpt-controls">
    <label>Rule A <select data-a></select></label>
    <label>Rule B <select data-b></select></label>
    <label>Measured jobs per replication <input type="range" data-range="jobs" min="200" max="3000" step="100" value="500"> <output data-out="jobs"></output></label>
    <label>Replications per rule <input type="range" data-range="reps" min="1" max="10" value="1"> <output data-out="reps"></output></label>
    <label class="gpt-check"><input type="checkbox" data-crn checked> Same instances for both rules (common random numbers)</label>
  </div>
  <div class="demo-cols">
    <div class="demo-col">
      <svg class="gpt-chart" data-plot role="img" aria-label="Mean flowtime of each rule in 30 simulations"></svg>
    </div>
    <div class="demo-col">
      <div class="gpt-buttons"><button type="button" class="btn-action" data-act="run">Re-run the 30 replications</button></div>
      <p class="gpt-explain gpt-explain--box" data-summary aria-live="polite"></p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> with one 500-job replication per rule, the evaluation ranks these two similar rules correctly only about two times in three. With 5 replications per rule, or longer runs, it is almost always correct, at a higher cost. Now untick <b>same instances</b>: the comparison becomes close to a coin toss, even with 10 replications each, and even the 30-replication verdict may change. This is why GPHH evaluates rules with common random numbers.
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> the exact percentages depend on the two rules compared, the simulation set-up and the random seeds; they illustrate the effect of noise rather than general values.</p>

<h2 id="training">8. Design Step 4: Choosing the Training Instances</h2>

<p>In machine learning, a model is only as good as its <b>training data</b>. In GPHH, the training data are the <b>simulation instances</b> used to compute fitness, and they need as much care as the terminal set or the GP parameters. Three questions define them:</p>

<div class="gjs-terms gjs-terms--3">
  <div class="gjs-termgroup"><b><i class="fas fa-industry" aria-hidden="true"></i> Which scenarios?</b><p>A <b>scenario</b> is a problem configuration: number of machines, utilisation level, due-date tightness, job mix and objective. A rule learns the patterns of the scenarios it is trained on.</p></div>
  <div class="gjs-termgroup"><b><i class="fas fa-dice" aria-hidden="true"></i> Which instances?</b><p>Each random <b>seed</b> generates a new <b>instance</b> (a new stream of arriving jobs) of a scenario, like a new training example. Keep the same training instances throughout, or use new ones each generation (<b>seed rotation</b>)?</p></div>
  <div class="gjs-termgroup"><b><i class="fas fa-ruler-horizontal" aria-hidden="true"></i> How much?</b><p>How many jobs per simulation run (after the warm-up), and how many replications per fitness evaluation? More gives lower-variance fitness, at a higher cost.</p></div>
</div>

<p>Each choice affects both <b>training</b> (solution quality and computational cost) and <b>generalisation</b> (performance on unseen test instances):</p>
<ul class="gpt-points">
  <li><b>Cover the conditions the rule will face, especially the hard ones.</b> A rule trained at low utilisation rarely encounters long queues, so it may handle them poorly. When it is unclear which conditions matter, training on <b>multiple scenarios</b> is a safe choice.</li>
  <li><b>Normalise fitness across scenarios.</b> Flowtimes at high utilisation are much larger than at low utilisation, so simply summing them would let the busiest scenario dominate. A common approach is to divide each scenario's objective value by that of a <b>reference rule</b> (here PT+WINQ) on the same instance, then average.</li>
  <li><b>Rotate the training instances.</b> Training on the same instances every generation allows GP to <b>overfit</b> them. With <b>seed rotation</b>, a rule must keep performing well on new instances to survive, which favours rules that generalise.</li>
  <li><b>Make simulations long enough.</b> Short runs are cheap but have high variance, and they are dominated by the transient phase rather than steady-state behaviour. Selection then favours rules that were lucky, or that perform well only in the transient phase.</li>
  <li><b>Mind the computational budget.</b> Every extra scenario or replication multiplies the number of simulation runs. Under a fixed budget, there is a trade-off between more scenarios, longer runs, a larger population and more generations.</li>
  <li><b>Always keep unseen test instances</b>, including scenarios outside the training range, to measure generalisation.</li>
</ul>

<p>Try it yourself. Each run below evolves a rule with the same GP (population size 60, 25 generations, objective mean flowtime; the full algorithm is shown in Section 9) but a different <b>training design</b>, then evaluates it on 10 unseen test instances at each of five utilisation levels, from 0.80 to 0.97.</p>

<div class="gpt-demo" data-demo="training" data-code="gpjss5_training_data.py">
  <div class="gpt-demo__title"><i class="fas fa-flask" aria-hidden="true"></i> Demo 4 · How the training instances affect generalisation</div>
  <div class="gpt-controls">
    <label>Training design <select data-design></select></label>
    <button type="button" class="btn-action btn-action--primary" data-act="run">Train and test</button>
    <button type="button" class="btn-action" data-act="clear">Clear</button>
  </div>
  <p class="gpt-stats" data-status>Pick a design and press <b>Train and test</b> (1–15 seconds). Runs accumulate, so you can compare designs.</p>
  <div class="demo-cols">
    <div class="demo-col">
      <svg class="gpt-chart" data-plot role="img" aria-label="Test performance of each trained rule across utilisation levels"></svg>
      <p class="gpt-note">Test performance: mean flowtime on unseen test instances, <b>normalised</b> by PT+WINQ on the same instances (dashed line = 1). Below 1 is better.</p>
    </div>
    <div class="demo-col">
      <div class="gjs-legend" data-legend></div>
      <div class="gjs-scroll" data-table></div>
      <p class="gpt-note"><b>Training fitness</b>: the best rule's normalised fitness on its training instance(s). Compare it with its normalised <b>test performance</b> at the training utilisation: the difference is the <b>generalisation gap</b>.</p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> run each design once or twice (GP is random, so single runs vary), then compare with the averages below.
  <ul>
    <li><b>Utilisation 0.85 vs 0.95:</b> rules trained at 0.85 perform comparably at low utilisation but fall behind at high utilisation. The reverse did not happen in our runs: rules trained at 0.95 also performed well at low utilisation, plausibly because high-utilisation instances contain the harder decisions.</li>
    <li><b>Mixed 0.85 + 0.95:</b> clearly better than training at 0.85 only when tested at high utilisation, at about 1.7 times the cost. In our runs it did not outperform training at 0.95 only; whether multi-scenario training pays off depends on how different the scenarios are.</li>
    <li><b>Short simulations:</b> training is about five times faster and the training fitness looks excellent, but the test performance is worse, often worse than PT+WINQ itself: a large generalisation gap.</li>
    <li><b>Fixed training instance:</b> its rules performed consistently worse on the test instances than those trained with seed rotation.</li>
  </ul>
</div>

<div class="gjs-results">
<p><b>Our results</b> (mean of 6 independent GP runs per design; mean flowtime normalised by PT+WINQ, lower is better; training fitness on the training instances, test columns on 10 unseen test instances per utilisation level):</p>
<div class="gjs-scroll"><table class="gjs-table">
<thead><tr><th>Training design</th><th>Training time</th><th>Training fitness</th><th>Test 0.80</th><th>Test 0.85</th><th>Test 0.90</th><th>Test 0.95</th><th>Test 0.97</th></tr></thead>
<tbody>
<tr><td>Seed rotation, utilisation 0.95</td><td>1×</td><td>0.905</td><td>0.972</td><td>0.958</td><td>0.939</td><td><b>0.906</b></td><td><b>0.891</b></td></tr>
<tr><td>Seed rotation, utilisation 0.85</td><td>0.6×</td><td>0.948</td><td>0.976</td><td>0.967</td><td>0.957</td><td>0.939</td><td>0.940</td></tr>
<tr><td>Seed rotation, two scenarios (0.85 and 0.95)</td><td>1.7×</td><td>0.948</td><td>0.976</td><td>0.963</td><td>0.952</td><td>0.928</td><td>0.921</td></tr>
<tr><td>Fixed training instance, utilisation 0.95</td><td>0.8×</td><td>0.944</td><td>0.988</td><td>0.979</td><td>0.971</td><td>0.950</td><td>0.950</td></tr>
<tr><td>Seed rotation, short runs (200 jobs), utilisation 0.95</td><td>0.2×</td><td>0.922</td><td>0.998</td><td>0.998</td><td>1.009</td><td>1.023</td><td>1.031</td></tr>
</tbody></table></div>
<p class="gpt-note">In this set-up: training scenarios should be at least as demanding as those the rule will meet; seed rotation helped; and very short simulation runs were a false economy. The training fitness of the short-run design (0.922) promised more than its test performance delivered (above 1): exactly the kind of overfitting that the test phase is designed to detect.</p>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> these results come from 6 runs per design under the simulation set-up of this tutorial (Section 3), a single objective (mean flowtime) and fixed GP parameters. They may not hold for other shop configurations, objectives, terminal sets, GP parameters or numbers of runs; published studies use larger simulations, more runs and statistical significance tests.</p>
</div>

<h2 id="evolve">9. Putting It Together: Evolve a Dispatching Rule</h2>

<p>Here is a complete GPHH running in your browser: ramped half-and-half initialisation, fitness by simulation (200 warm-up jobs, then 1,000 measured jobs), tournament selection of size 5, subtree crossover (80%), subtree mutation (15%), reproduction (5%), elitism of 1, and a maximum tree depth of 6. Following Section 8, it uses <b>seed rotation</b> by default. Because the training instance changes every generation, raw fitness values are not comparable across generations, so the chart shows the best rule's fitness <b>normalised</b> by that of PT+WINQ on the same instance.</p>

<div class="gpt-demo" data-demo="evolve" data-code="gpjss4_gphh.py">
  <div class="gpt-demo__title"><i class="fas fa-dna" aria-hidden="true"></i> Demo 5 · Evolve a dispatching rule with GP</div>
  <div class="gpt-controls">
    <label>Objective <select data-obj><option value="meanFlow" selected>Mean flowtime</option><option value="meanWT">Mean weighted tardiness</option></select></label>
    <label>Utilisation <select data-util><option value="0.85">0.85</option><option value="0.95" selected>0.95</option></select></label>
    <label>Population size <input type="range" data-range="pop" min="20" max="150" step="10" value="60"> <output data-out="pop"></output></label>
    <label>Generations <input type="range" data-range="gens" min="5" max="50" value="25"> <output data-out="gens"></output></label>
    <label class="gpt-check"><input type="checkbox" data-rotate checked> Seed rotation (new training instance each generation)</label>
  </div>
  <div class="gjs-termpick"><span class="gpt-note">Terminal set:</span> <span data-terms></span></div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-buttons"><button type="button" class="btn-action btn-action--primary" data-act="run">Evolve</button></div>
      <p class="gpt-stats" data-status>Press <b>Evolve</b>. The default run takes about 5–15 seconds.</p>
      <svg class="gpt-chart" data-plot role="img" aria-label="Best training fitness per generation"></svg>
      <p class="gpt-note"><span class="gjs-key gjs-key--gp"></span> best individual's fitness, normalised by <span class="gjs-key gjs-key--ref"></span> PT+WINQ on the same training instance (= 1). Below 1 means better.</p>
    </div>
    <div class="demo-col">
      <div class="gpt-formula gjs-formula" data-formula></div>
      <svg class="gpt-tree" data-tree role="img" aria-label="Best evolved rule"></svg>
      <p class="gpt-note"><b>Terminals used by the 10 best rules:</b></p>
      <svg class="gpt-chart gjs-usage" data-usage role="img" aria-label="Terminal usage among the best rules"></svg>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Run with the defaults. Within a generation or two the best rule outperforms PT+WINQ on the training instance. Look at which terminals the best rules rely on: for flowtime, <code>PT</code> is in nearly every good rule and <code>WINQ</code> in most, while <code>W</code> and <code>rDD</code> are rarely used.</li>
    <li>Switch the objective to <b>mean weighted tardiness</b>: now <code>W</code> appears in practically every good rule, and <code>rDD</code> appears too. GP identifies which features matter for each objective.</li>
    <li>Untick <code>PT</code> and run again: without it, GP needs several generations even to match PT+WINQ, and the final rules are clearly worse (sufficiency of the terminal set).</li>
    <li>Untick <b>seed rotation</b>: the run trains on one fixed instance, the "fixed training instance" design of Section 8. Test the result in Demo 6.</li>
  </ul>
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> the terminal usage patterns and convergence speed described here were observed in a few runs under the simulation set-up of this tutorial (Section 3). They may not hold for other shop configurations, objectives, terminal sets or GP parameter settings.</p>

<h2 id="deploy">10. Design Step 5: Test and Deploy</h2>

<p>A rule is only useful if it performs well on instances it has never seen. Before deployment, a GPHH rule is:</p>
<ul class="gpt-points">
  <li><b>Tested</b> on many unseen instances (new random seeds), ideally across several scenarios such as different utilisation levels, and compared with the best manual rules, with statistical significance tests.</li>
  <li><b>Interpreted:</b> GP rules are symbolic expressions, so experts can read them, simplify them and check that they make sense. (The <a href="/tutorials/xgp-tutorial/">Explainable AI by GP tutorial</a> shows how to keep them small and readable.)</li>
  <li><b>Deployed:</b> in the real shop, whenever machines become idle, the rule computes a priority for each waiting operation. This takes microseconds, so decisions are made in real time.</li>
  <li><b>Maintained:</b> if the shop changes substantially (new machines, a different product mix), the rule is retrained offline with an updated simulation model.</li>
</ul>

<div class="gpt-demo" data-demo="deploy" data-code="gpjss4_gphh.py">
  <div class="gpt-demo__title"><i class="fas fa-rocket" aria-hidden="true"></i> Demo 6 · Test a GP rule on unseen instances</div>
  <div class="gpt-controls">
    <label>Rule <select data-which></select></label>
    <label class="gjs-grow"><input type="text" data-expr spellcheck="false" value="2*PT + WINQ + NPT" hidden aria-label="Rule to test"></label>
    <label>Objective <select data-obj><option value="meanFlow" selected>Mean flowtime</option><option value="meanWT">Mean weighted tardiness</option></select></label>
    <button type="button" class="btn-action btn-action--primary" data-act="test">Test on unseen instances</button>
  </div>
  <p class="gjs-err" data-err aria-live="polite"></p>
  <div class="gpt-formula gjs-formula" data-formula></div>
  <div class="demo-cols">
    <div class="demo-col"><p class="gpt-note"><b>Utilisation 0.85</b> (lower is better)</p><svg class="gpt-chart gjs-barchart" data-bars="0" role="img" aria-label="Test results at utilisation 0.85"></svg></div>
    <div class="demo-col"><p class="gpt-note"><b>Utilisation 0.95</b> (lower is better)</p><svg class="gpt-chart gjs-barchart" data-bars="1" role="img" aria-label="Test results at utilisation 0.95"></svg></div>
  </div>
  <p class="gpt-explain gpt-explain--box" data-summary aria-live="polite">Press <b>Test</b> to evaluate the rules on 10 unseen instances at each utilisation level (about a second).</p>
</div>

<div class="gpt-try">
  <b>Try this:</b> test the example rule, which GP evolved for mean flowtime at utilisation 0.95: on these test instances it outperforms every manual rule at both utilisation levels. Then evolve your own rule in Demo 5 and test it here, or test a mean-flowtime rule on <b>mean weighted tardiness</b>: a rule is only as good as the objective it was trained for.
</div>
<p class="gjs-caveat"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i> <b>Caveat:</b> the example rule was selected from one of our runs and tested on 10 instances of this tutorial's set-up (Section 3). Its advantage over the manual rules may not hold in other shop configurations or objectives, and a different run may evolve a weaker rule.</p>

<h2 id="beyond">11. Going Further</h2>

<p>This tutorial covered the core of GPHH for dynamic job shop scheduling. Research has extended it in many directions:</p>
<div class="gpt-cards">
  <div class="gpt-card"><b>Several decisions at once</b><p>In <b>flexible</b> job shops an operation can run on several machines, so two rules are needed: a <b>routing</b> rule (which machine) and a <b>sequencing</b> rule (which job). <b>Multi-tree GP</b> evolves both together.</p></div>
  <div class="gpt-card"><b>Faster evaluation</b><p><b>Surrogate-assisted</b> GP estimates fitness cheaply, for example from a rule's decisions on a set of sample decision situations, so that only promising rules are fully simulated.</p></div>
  <div class="gpt-card"><b>Feature selection</b><p>Identifies the relevant terminals, giving a smaller search space and simpler rules.</p></div>
  <div class="gpt-card"><b>Multitask learning</b><p><b>Multitask</b> GP learns rules for several scenarios simultaneously, transferring knowledge between them.</p></div>
  <div class="gpt-card"><b>Multiple objectives</b><p><b>Multi-objective</b> GP returns a Pareto front of rules, trading off, for example, flowtime against tardiness, or performance against rule size.</p></div>
  <div class="gpt-card"><b>Interpretability</b><p>Simplification, bloat control and visualisation keep evolved rules interpretable, so that people can trust them.</p></div>
</div>

<h2 id="quiz">12. Check Your Understanding</h2>

<div class="gpt-quiz" data-demo="quiz">
  <div class="gpt-q" data-q>
    <p><b>1.</b> A dispatching rule gives priorities 24, 9 and 15 to three waiting operations. Which starts first?</p>
    <button type="button" class="gpt-chip" data-why="In this tutorial, the smallest priority wins.">The one with priority 24</button>
    <button type="button" class="gpt-chip" data-correct data-why="The operation with the smallest priority value starts first.">The one with priority 9</button>
    <button type="button" class="gpt-chip" data-why="The rule decides; it does not use the order of arrival unless its formula says so.">The one that arrived first</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>2.</b> What does a GP hyper-heuristic search for?</p>
    <button type="button" class="gpt-chip" data-why="A schedule would be out of date as soon as a new job arrives. GPHH searches one level up.">The best schedule for today's jobs</button>
    <button type="button" class="gpt-chip" data-correct data-why="It generates new heuristics: priority functions that then make every scheduling decision.">A good dispatching rule (a priority function)</button>
    <button type="button" class="gpt-chip" data-why="That would be a selection hyper-heuristic; GPHH builds new rules from terminals and functions.">The best of the existing manual rules</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>3.</b> Why is division protected in the function set?</p>
    <button type="button" class="gpt-chip" data-why="Speed is not the issue; dividing by zero would give an undefined priority.">To make rules faster</button>
    <button type="button" class="gpt-chip" data-correct data-why="Closure: every tree must give a valid number, even when a terminal such as NPT or WINQ is 0.">So that every possible tree gives a valid priority (closure)</button>
    <button type="button" class="gpt-chip" data-why="Division is still allowed; it just returns 1 when dividing by zero.">To stop GP from using division</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>4.</b> Two rules are compared with one short simulation run each, on different random instances. What is the main risk?</p>
    <button type="button" class="gpt-chip" data-correct data-why="Fitness from one short run has high variance, and different instances add more noise. Use common random numbers and enough replications, as in Demo 3.">Sampling noise, not the rules, decides the comparison</button>
    <button type="button" class="gpt-chip" data-why="Short simulations are cheap; the problem is their noise.">It takes too long</button>
    <button type="button" class="gpt-chip" data-why="A simulation always produces a number; the question is how reliable it is.">The simulation cannot evaluate GP rules</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>5.</b> A rule has excellent training fitness but mediocre test performance on unseen instances. What happened?</p>
    <button type="button" class="gpt-chip" data-why="The test shows the rule is not better in general, so the training fitness was misleading.">The test instances are too hard</button>
    <button type="button" class="gpt-chip" data-correct data-why="It overfitted the training instances. Seed rotation and evaluation on unseen test instances guard against this.">It overfitted the training instances</button>
    <button type="button" class="gpt-chip" data-why="More generations on the same instances would make overfitting worse, not better.">It needs more generations on the same instances</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>6.</b> A shop has low utilisation in the mornings and high utilisation in the afternoons. How should the training scenarios be chosen?</p>
    <button type="button" class="gpt-chip" data-why="A rule trained only at low utilisation rarely encounters long queues, and performed worse at high utilisation in Demo 4.">Simulate only the low-utilisation mornings: it is cheaper</button>
    <button type="button" class="gpt-chip" data-correct data-why="Train on both scenarios (normalising each by a reference rule), so that the training data cover the conditions the rule will meet.">Include both low- and high-utilisation scenarios in training</button>
    <button type="button" class="gpt-chip" data-why="Short runs have high variance and are dominated by the transient phase; in Demo 4 they led to over-optimistic training fitness and worse rules.">Use many very short simulation runs</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>7.</b> Why is training done offline and not in the real shop?</p>
    <button type="button" class="gpt-chip" data-correct data-why="Evaluating thousands of rules needs thousands of simulations. Offline this is fine; online only the final rule runs, in microseconds.">Evaluating thousands of candidate rules takes far too long for real-time decisions</button>
    <button type="button" class="gpt-chip" data-why="The evolved rule does run in the real shop; only the training is offline.">GP rules cannot be used in real shops</button>
    <button type="button" class="gpt-chip" data-why="Real data can help build the simulator; the reason is the cost of evaluating many rules.">Real shops have no data</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
</div>

<h2 id="next">Where to Go Next</h2>

<ul class="gpt-points">
  <li><b>The building blocks:</b> the <a href="/tutorials/jss-tutorial/">Job Shop Scheduling tutorial</a> and the <a href="/tutorials/gp-tutorial/">Genetic Programming tutorial</a> explain the problem and the method in more depth.</li>
  <li><b>Readable rules:</b> the <a href="/tutorials/xgp-tutorial/">Explainable AI by Genetic Programming tutorial</a> shows how to keep evolved rules small and interpretable.</li>
  <li><b>The bigger picture:</b> <a href="/tutorials/emlco-tutorial/">Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation</a> places GP hyper-heuristics among LLM-driven design, neural solvers and learning-guided search.</li>
  <li><b>Code:</b> <a href="https://github.com/meiyi1986/GPJSS">GPJSS</a> is a Java framework for evolving dispatching rules for dynamic job shop scheduling with GP.</li>
  <li><b>The book:</b> F. Zhang, S. Nguyen, Y. Mei and M. Zhang, <a href="https://doi.org/10.1007/978-981-16-4859-5">Genetic Programming for Production Scheduling: An Evolutionary Learning Approach</a> (Springer, 2021) covers everything here and much more.</li>
  <li><b>My research:</b> the <a href="/research/genetic-programming/">genetic programming research theme</a> lists our papers on GP for scheduling and routing.</li>
</ul>

<nav class="action-row" aria-label="More">
  <a class="btn-action btn-action--primary" href="/research/genetic-programming/"><i class="fas fa-bolt" aria-hidden="true"></i> GP research theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
  <a class="btn-action" href="/resources/#tutorials"><i class="fas fa-graduation-cap" aria-hidden="true"></i> More tutorials</a>
</nav>

<script src="/assets/js/tutorial-common.js?v={{ site.time | date: '%s' }}" defer></script>
<script src="/assets/js/gp-jss-tutorial.js?v={{ site.time | date: '%s' }}" defer></script>
