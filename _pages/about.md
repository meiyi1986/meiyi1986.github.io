---
permalink: /
title: "Prof. Yi Mei"
layout: home
body_class: home-page
seo_title: "Prof. Yi Mei – Victoria University of Wellington"
excerpt: "Yi Mei is a Professor at Victoria University of Wellington specialising in genetic programming hyper-heuristics for dynamic scheduling and routing, evolutionary combinatorial optimisation, and explainable AI by genetic programming."
redirect_from: 
  - /about/
  - /about.html
---
<!-- Layout: _layouts/home.html (profile card and at-a-glance rail are in _includes/home-profile.html and _includes/home-side.html). -->

<!-- ===================== JOIN ===================== -->
<div class="home-banner-wrap" markdown="0">
<aside class="recruiting-announcement" id="join" aria-label="Prospective students">
  <div class="announcement-icon" aria-hidden="true"><i class="fas fa-bullhorn"></i></div>
  <div class="announcement-copy">
    <p class="section-label">Prospective students / 招生</p>
    <h2>I am recruiting PhD, MSc, Honours and Summer Research students</h2>
    <p class="announcement-cn"><span lang="zh-Hans">中国国家留学基金委（CSC）联合培养奖学金：请点击<a href="/vuw-csc/">这里</a>了解详情。</span></p>
    <p>If your interests align with my <a href="#research-interests">research themes</a>, please email me with your CV and transcripts.</p>
    <p class="announcement-tutorials"><i class="fas fa-graduation-cap" aria-hidden="true"></i> New to the area? Try my <a href="#tutorials">interactive tutorials</a> first: no background needed, with demos you can run in your browser.</p>
  </div>
  <a class="announcement-action" href="mailto:yi.mei@ecs.vuw.ac.nz">Email me</a>
</aside>

<!-- ===================== TUTORIALS SPOTLIGHT ===================== -->
<aside class="tutorial-spotlight" aria-labelledby="tutorial-spotlight-title">
  <div class="tutorial-spotlight__head">
    <div class="tutorial-spotlight__icon" aria-hidden="true"><i class="fas fa-graduation-cap"></i></div>
    <div class="tutorial-spotlight__copy">
      <p class="section-label">Learn by doing · free, no sign-up</p>
      <h2 id="tutorial-spotlight-title">Interactive tutorials</h2>
      <p>No background needed: play with live demos in your browser, copy runnable Python code, and check yourself with a short quiz.</p>
    </div>
    <a class="tutorial-spotlight__action" href="#tutorials">Browse all <i class="fas fa-arrow-down" aria-hidden="true"></i></a>
  </div>
  <ul class="tutorial-spotlight__list">
    <li><a class="tut-chip" href="/tutorials/gp-tutorial/">Genetic Programming</a></li>
    <li><a class="tut-chip tut-chip--jss" href="/tutorials/jss-tutorial/">Job Shop Scheduling</a></li>
    <li><a class="tut-chip tut-chip--gpjss" href="/tutorials/gp-jss-tutorial/">GP for Job Shop Scheduling</a></li>
    <li><a class="tut-chip tut-chip--xgp" href="/tutorials/xgp-tutorial/">Explainable AI by GP</a></li>
    <li><a class="tut-chip tut-chip--emlco" href="/tutorials/emlco-tutorial/">EC + ML for Combinatorial Optimisation</a></li>
  </ul>
</aside>

</div>

<!-- ===================== NEWS ===================== -->
<section class="content-section">
  <div class="section-heading">
    <p>Latest</p>
    <h2>Recent Updates</h2>
  </div>
  <ul class="clean-list">
    <li><time>2026</time><span>Qi Deng's paper "<a href="https://openreview.net/forum?id=LdyTLszA0f">LIFTing UAV Schedules: Diffusion Policies for Iterative Improvement</a>" was accepted at the <i>International Conference on Learning Representations (ICLR) 2027</i>.</span></li>
    <li><time>2026</time><span>Meng Xu's paper "<a href="https://doi.org/10.1109/MCI.2024.3363970">Genetic Programming and Reinforcement Learning on Learning Heuristics for Dynamic Scheduling: A Preliminary Comparison</a>" won the <strong class="accolade">IEEE Computational Intelligence Magazine Outstanding Paper Award</strong>.</span></li>
    <li><time>2026</time><span>Saining Liu's paper "<a href="https://link.springer.com/chapter/10.1007/978-3-032-23604-3_7">Adaptive Curriculum Learning in Genetic Programming–Guided Local Search for Large-Scale Vehicle Routing Problems</a>" won the <strong class="accolade">Best Student Paper Award</strong> at <i><a href="https://www.evostar.org/2026/">EvoStar 2026</a></i>.</span></li>
    <li><time>2026</time><span>Recognised as an <strong class="accolade">Outstanding Associate Editor</strong> of <i>IEEE Transactions on Evolutionary Computation</i> for the third consecutive year (2024–2026).</span></li>
    <li><time>2025</time><span>Dedy Hendro's paper "<a href="https://ieeexplore.ieee.org/document/11302604">An Investigation of Feature-Grouping for Robust SHAP Explanations in IoT Intrusion Detection</a>" won the <strong class="accolade">Best Student Paper Award</strong> at the <i>IEEE International Telecommunication Networks and Applications Conference (ITNAC) 2025</i>.</span></li>
    <li><time>2025</time><span>Honoured to receive the Victoria University of Wellington <strong class="accolade">Ki te Pae Research Excellence Award</strong>.</span></li>
  </ul>
  <a class="text-link" href="/awards/">View all honours &amp; awards <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
</section>

<!-- ===================== RESEARCH THEMES ===================== -->
<!-- Generated by _scripts/research_pages.py -->
<section class="content-section" id="research-interests">
  <div class="section-heading">
    <p>Research</p>
    <h2>Learning to optimise and make decisions in complex, dynamic systems</h2>
  </div>
  <div class="research-list">
    <article>
      <a class="research-list__demo" href="/research/evolutionary-combinatorial-optimisation/" aria-hidden="true" tabindex="-1"><svg class="theme-svg theme-card__svg" viewBox="0 0 160 110" role="img" aria-label="Vehicle routes from a depot"><title>Vehicle routes from a depot</title><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="svg-arrowhead"/></marker></defs><line x1="80" y1="55" x2="30" y2="20" class="svg-road"/><line x1="80" y1="55" x2="25" y2="85" class="svg-road"/><line x1="80" y1="55" x2="135" y2="20" class="svg-road"/><line x1="80" y1="55" x2="140" y2="88" class="svg-road"/><line x1="80" y1="55" x2="80" y2="100" class="svg-road"/><line x1="80" y1="55" x2="80" y2="12" class="svg-road"/><polyline points="80,55 30,20 25,85 80,55" class="svg-route svg-route--1" fill="none"/><polyline points="80,55 135,20 140,88 80,55" class="svg-route svg-route--2" fill="none"/><polyline points="80,55 80,12" class="svg-route svg-route--3" fill="none"/><circle cx="30" cy="20" r="4" class="svg-term"/><circle cx="25" cy="85" r="4" class="svg-term"/><circle cx="135" cy="20" r="4" class="svg-term"/><circle cx="140" cy="88" r="4" class="svg-term"/><circle cx="80" cy="100" r="4" class="svg-term"/><circle cx="80" cy="12" r="4" class="svg-term"/><rect x="72" y="47" width="16" height="16" rx="3" class="svg-fn"/></svg></a>
      <div class="research-list__body">
        <h3><a href="/research/evolutionary-combinatorial-optimisation/">Evolutionary Computation for Combinatorial Optimisation</a></h3>
        <p>Designing evolutionary and memetic algorithms that find high-quality solutions to hard routing, scheduling and allocation problems — and scaling them to very large instances by decomposition.</p>
        <p class="research-list__contrib"><b>Contributions:</b> MAENS and decomposition-based memetic algorithms for arc routing; differential grouping and cooperative co-evolution for large-scale optimisation (IEEE TEVC Outstanding Paper Award).</p>
        <p class="research-list__meta"><a class="text-link" href="/research/evolutionary-combinatorial-optimisation/">Explore this theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a><span>78 papers</span></p>
      </div>
    </article>
    <article>
      <a class="research-list__demo" href="/research/genetic-programming/" aria-hidden="true" tabindex="-1"><svg class="theme-svg theme-card__svg" viewBox="0 0 160 110" role="img" aria-label="A GP rule tree"><title>A GP rule tree</title><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="svg-arrowhead"/></marker></defs><line x1="80" y1="22" x2="40" y2="62" class="svg-edge"/><line x1="80" y1="22" x2="120" y2="62" class="svg-edge"/><line x1="120" y1="62" x2="98" y2="96" class="svg-edge"/><line x1="120" y1="62" x2="142" y2="96" class="svg-edge"/><circle cx="80" cy="22" r="14" class="svg-fn"/><text x="80" y="27" text-anchor="middle" class="svg-fn-text">+</text><circle cx="40" cy="62" r="14" class="svg-term"/><text x="40" y="67" text-anchor="middle" class="svg-term-text">PT</text><circle cx="120" cy="62" r="14" class="svg-fn"/><text x="120" y="67" text-anchor="middle" class="svg-fn-text">÷</text><circle cx="98" cy="96" r="12" class="svg-term"/><text x="98" y="101" text-anchor="middle" class="svg-term-text">W</text><circle cx="142" cy="96" r="12" class="svg-term"/><text x="142" y="101" text-anchor="middle" class="svg-term-text">N</text></svg></a>
      <div class="research-list__body">
        <h3><a href="/research/genetic-programming/">Genetic Programming for Real-time Optimisation and Decision-Making</a></h3>
        <p>Evolving compact, interpretable decision rules with genetic programming that react instantly to dynamic events in factories, vehicle fleets, cloud data centres and traffic networks.</p>
        <p class="research-list__contrib"><b>Contributions:</b> GP hyper-heuristics for dynamic scheduling and routing; the first book on the topic; EuroGP and GECCO Best Paper Awards; HUMIES Silver Award.</p>
        <p class="research-list__meta"><a class="text-link" href="/research/genetic-programming/">Explore this theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a><span>172 papers</span></p>
      </div>
    </article>
    <article>
      <a class="research-list__demo" href="/research/machine-learning-optimisation/" aria-hidden="true" tabindex="-1"><svg class="theme-svg theme-card__svg" viewBox="0 0 160 110" role="img" aria-label="Learned components in an optimiser"><title>Learned components in an optimiser</title><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="svg-arrowhead"/></marker></defs><rect x="20" y="14" width="120" height="34" rx="6" class="svg-box svg-box--accent"/><text y="36.0" text-anchor="middle" class="svg-label"><tspan x="80.0" dy="0">optimiser</tspan></text><rect x="8" y="70" width="44" height="28" rx="6" class="svg-box svg-box--gold"/><text y="89.0" text-anchor="middle" class="svg-label svg-small"><tspan x="30.0" dy="0">ML</tspan></text><path d="M30,70 L40,50" class="svg-arrow svg-arrow--gold" marker-end="url(#arr)"/><rect x="58" y="70" width="44" height="28" rx="6" class="svg-box svg-box--gold"/><text y="89.0" text-anchor="middle" class="svg-label svg-small"><tspan x="80.0" dy="0">ML</tspan></text><path d="M80,70 L65,50" class="svg-arrow svg-arrow--gold" marker-end="url(#arr)"/><rect x="108" y="70" width="44" height="28" rx="6" class="svg-box svg-box--gold"/><text y="89.0" text-anchor="middle" class="svg-label svg-small"><tspan x="130.0" dy="0">ML</tspan></text><path d="M130,70 L90,50" class="svg-arrow svg-arrow--gold" marker-end="url(#arr)"/></svg></a>
      <div class="research-list__body">
        <h3><a href="/research/machine-learning-optimisation/">Machine Learning and Automated Algorithm Design for Optimisation</a></h3>
        <p>Using machine learning to make optimisers smarter — learning which operator to apply, where to search, and even how to design the algorithm itself.</p>
        <p class="research-list__contrib"><b>Contributions:</b> Adaptive operator selection; learned and neural neighbourhood search for routing; GP-designed algorithm components; IEEE CIM Outstanding Paper Award; EvoStar 2026 Best Student Paper.</p>
        <p class="research-list__meta"><a class="text-link" href="/research/machine-learning-optimisation/">Explore this theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a><span>116 papers</span></p>
      </div>
    </article>
    <article>
      <a class="research-list__demo" href="/research/explainable-ai/" aria-hidden="true" tabindex="-1"><svg class="theme-svg theme-card__svg" viewBox="0 0 160 110" role="img" aria-label="Interpretability trade-off"><title>Interpretability trade-off</title><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="svg-arrowhead"/></marker></defs><line x1="12" y1="98" x2="152" y2="98" class="svg-edge"/><line x1="12" y1="8" x2="12" y2="98" class="svg-edge"/><polyline points="20,20 32,50 52,68 80,80 115,86 145,89" class="svg-front"/><circle cx="20" cy="20" r="4" class="svg-fn"/><circle cx="32" cy="50" r="4" class="svg-fn"/><circle cx="52" cy="68" r="4" class="svg-fn"/><circle cx="80" cy="80" r="4" class="svg-fn"/><circle cx="115" cy="86" r="4" class="svg-fn"/><circle cx="145" cy="89" r="4" class="svg-fn"/><circle cx="52" cy="68" r="9" class="svg-knee"/></svg></a>
      <div class="research-list__body">
        <h3><a href="/research/explainable-ai/">Explainable AI</a></h3>
        <p>Making AI decisions understandable — by evolving models that are interpretable by design, and by explaining the decisions of black-box models.</p>
        <p class="research-list__contrib"><b>Contributions:</b> Survey on explainable AI by GP; local and counterfactual explanations for evolved policies; interpretability-aware GP; GECCO 2022 Best Paper Award; ITNAC 2025 Best Student Paper.</p>
        <p class="research-list__meta"><a class="text-link" href="/research/explainable-ai/">Explore this theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a><span>19 papers</span></p>
      </div>
    </article>
    <article>
      <a class="research-list__demo" href="/research/transfer-multitask-lifelong-learning/" aria-hidden="true" tabindex="-1"><svg class="theme-svg theme-card__svg" viewBox="0 0 160 110" role="img" aria-label="Knowledge shared across tasks"><title>Knowledge shared across tasks</title><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="svg-arrowhead"/></marker></defs><rect x="10" y="40" width="40" height="30" rx="6" class="svg-box svg-box--accent"/><text y="60.0" text-anchor="middle" class="svg-label"><tspan x="30.0" dy="0">A</tspan></text><rect x="110" y="40" width="40" height="30" rx="6" class="svg-box svg-box--accent"/><text y="60.0" text-anchor="middle" class="svg-label"><tspan x="130.0" dy="0">C</tspan></text><rect x="60" y="8" width="40" height="30" rx="6" class="svg-box svg-box--accent"/><text y="28.0" text-anchor="middle" class="svg-label"><tspan x="80.0" dy="0">B</tspan></text><path d="M50,48 L60,32" class="svg-arrow" marker-end="url(#arr)"/><path d="M100,32 L110,48" class="svg-arrow" marker-end="url(#arr)"/><path d="M50,62 L106,62" class="svg-arrow" marker-end="url(#arr)"/><rect x="20" y="82" width="120" height="22" rx="6" class="svg-box svg-box--gold"/><text y="98.0" text-anchor="middle" class="svg-label svg-small"><tspan x="80.0" dy="0">shared knowledge</tspan></text></svg></a>
      <div class="research-list__body">
        <h3><a href="/research/transfer-multitask-lifelong-learning/">Transfer, Multitask, and Lifelong Machine Learning</a></h3>
        <p>Reusing knowledge across related problems so that learning is faster and generalises better — from one task to another, across tasks at once, and over a lifetime of tasks.</p>
        <p class="research-list__contrib"><b>Contributions:</b> Knowledge-transfer and multitask GP; lifelong learning for optimiser generation and neural routing solvers (IJCAI 2025, ICLR 2026); EuroGP 2022 Best Paper Award.</p>
        <p class="research-list__meta"><a class="text-link" href="/research/transfer-multitask-lifelong-learning/">Explore this theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a><span>36 papers</span></p>
      </div>
    </article>
  </div>
  <a class="text-link" href="/publications/">View full publication list <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
</section>

<!-- ===================== RESEARCH DEMOS ===================== -->
<section class="content-section" id="research-demos" aria-labelledby="research-demos-heading">
  <div class="section-heading">
    <h2 id="research-demos-heading">Research demos</h2>
  </div>
  <p>Compare hand-designed and learned decision rules side by side on the same simulated events.</p>
  <ul>
    <li><a href="/demos/ambulance-dispatch/">Wellington ambulance dispatch</a> · Compare dispatch decisions and first-response times across call priorities.</li>
    <li><a href="/demos/air-traffic-flow-management/">Dynamic air traffic flow management</a> · Compare routing, flight release order and arrivals during a simulated Cook Strait weather disruption.</li>
    <li><a href="/demos/traffic-signal-control/">Real-time traffic signal control</a> · Compare signal timing, queues and travel times at two linked intersections.</li>
  </ul>
</section>

<!-- ===================== TUTORIALS ===================== -->
<section class="content-section" id="tutorials">
  <div class="section-heading">
    <p>Learn</p>
    <h2>Interactive Tutorials</h2>
  </div>
  <p class="tutorial-intro">New to my research area? Start here. Hands-on tutorials with step-by-step demos you can play with in the browser, runnable Python code, and a short quiz.</p>
  <div class="tutorial-grid">
    <a class="tutorial-card" href="/tutorials/gp-tutorial/">
      <span class="tutorial-card__art" aria-hidden="true"><svg class="theme-svg" viewBox="0 0 160 110"><line x1="80" y1="22" x2="40" y2="62" class="svg-edge"/><line x1="80" y1="22" x2="120" y2="62" class="svg-edge"/><line x1="120" y1="62" x2="98" y2="96" class="svg-edge"/><line x1="120" y1="62" x2="142" y2="96" class="svg-edge"/><circle cx="80" cy="22" r="14" class="svg-fn"/><text x="80" y="27" text-anchor="middle" class="svg-fn-text">+</text><circle cx="40" cy="62" r="14" class="svg-term"/><text x="40" y="67" text-anchor="middle" class="svg-term-text">x</text><circle cx="120" cy="62" r="14" class="svg-fn"/><text x="120" y="67" text-anchor="middle" class="svg-fn-text">×</text><circle cx="98" cy="96" r="12" class="svg-term"/><text x="98" y="101" text-anchor="middle" class="svg-term-text">x</text><circle cx="142" cy="96" r="12" class="svg-term"/><text x="142" y="101" text-anchor="middle" class="svg-term-text">2</text></svg></span>
      <span class="tutorial-card__body">
        <span class="tutorial-card__title">Genetic Programming</span>
        <span class="tutorial-card__desc">See evolution at work, then evolve programs as trees: random sampling, crossover and mutation, fitness, and a full run that discovers a formula.</span>
        <span class="tutorial-card__foot"><span class="tutorial-card__go">Start the tutorial <i class="fas fa-arrow-right" aria-hidden="true"></i></span><span class="tutorial-card__meta">5 demos · Python code · quiz</span></span>
      </span>
    </a>
    <a class="tutorial-card tutorial-card--jss" href="/tutorials/jss-tutorial/">
      <span class="tutorial-card__art" aria-hidden="true"><svg class="theme-svg" viewBox="0 0 160 110"><text x="6" y="27" class="tut-g-label">M1</text><text x="6" y="58" class="tut-g-label">M2</text><text x="6" y="89" class="tut-g-label">M3</text><rect x="28" y="14" width="36" height="18" rx="3" class="tut-g tut-g--1"/><rect x="64" y="14" width="24" height="18" rx="3" class="tut-g tut-g--2"/><rect x="100" y="14" width="22" height="18" rx="3" class="tut-g tut-g--3"/><rect x="28" y="45" width="46" height="18" rx="3" class="tut-g tut-g--3"/><rect x="78" y="45" width="26" height="18" rx="3" class="tut-g tut-g--1"/><rect x="108" y="45" width="44" height="18" rx="3" class="tut-g tut-g--2"/><rect x="64" y="76" width="14" height="18" rx="3" class="tut-g tut-g--2"/><rect x="78" y="76" width="34" height="18" rx="3" class="tut-g tut-g--3"/><rect x="112" y="76" width="24" height="18" rx="3" class="tut-g tut-g--1"/><line x1="28" y1="102" x2="154" y2="102" class="svg-edge"/></svg></span>
      <span class="tutorial-card__body">
        <span class="tutorial-card__title">Job Shop Scheduling</span>
        <span class="tutorial-card__desc">Build schedules on a Gantt chart, see why the problem is hard, then watch dispatching rules run a dynamic shop as new jobs arrive.</span>
        <span class="tutorial-card__foot"><span class="tutorial-card__go">Start the tutorial <i class="fas fa-arrow-right" aria-hidden="true"></i></span><span class="tutorial-card__meta">6 demos · Python code · quiz</span></span>
      </span>
    </a>
    <a class="tutorial-card tutorial-card--gpjss" href="/tutorials/gp-jss-tutorial/">
      <span class="tutorial-card__art" aria-hidden="true"><svg class="theme-svg" viewBox="0 0 160 110"><line x1="80" y1="18" x2="44" y2="52" class="svg-edge"/><line x1="80" y1="18" x2="116" y2="52" class="svg-edge"/><circle cx="80" cy="18" r="11" class="svg-fn"/><text x="80" y="22" text-anchor="middle" class="svg-fn-text">+</text><circle cx="44" cy="52" r="11" class="svg-term"/><text x="44" y="56" text-anchor="middle" class="svg-term-text">PT</text><circle cx="116" cy="52" r="11" class="svg-term"/><text x="116" y="55" text-anchor="middle" class="svg-term-text" font-size="8">WINQ</text><rect x="14" y="76" width="34" height="12" rx="2" class="tut-g tut-g--1"/><rect x="48" y="76" width="22" height="12" rx="2" class="tut-g tut-g--2"/><rect x="74" y="76" width="40" height="12" rx="2" class="tut-g tut-g--3"/><rect x="30" y="92" width="44" height="12" rx="2" class="tut-g tut-g--3"/><rect x="74" y="92" width="26" height="12" rx="2" class="tut-g tut-g--1"/><rect x="104" y="92" width="40" height="12" rx="2" class="tut-g tut-g--2"/></svg></span>
      <span class="tutorial-card__body">
        <span class="tutorial-card__title">Genetic Programming for Job Shop Scheduling</span>
        <span class="tutorial-card__desc">Learn dispatching rules with a GP hyper-heuristic: the framework, terminal and function sets, fitness evaluation by simulation, choosing training data, and testing and deployment.</span>
        <span class="tutorial-card__foot"><span class="tutorial-card__go">Start the tutorial <i class="fas fa-arrow-right" aria-hidden="true"></i></span><span class="tutorial-card__meta">6 demos · Python code · quiz</span></span>
      </span>
    </a>
    <a class="tutorial-card tutorial-card--xgp" href="/tutorials/xgp-tutorial/">
      <span class="tutorial-card__art" aria-hidden="true"><svg class="theme-svg" viewBox="0 0 160 110"><line x1="20" y1="96" x2="152" y2="96" class="svg-edge"/><line x1="20" y1="8" x2="20" y2="96" class="svg-edge"/><polyline points="28,20 44,52 66,70 96,80 128,86 148,88" class="tut-x-front"/><circle cx="28" cy="20" r="5" class="tut-g--2"/><circle cx="44" cy="52" r="5" class="tut-g--2"/><circle cx="66" cy="70" r="7" class="tut-x-knee"/><circle cx="96" cy="80" r="5" class="tut-g--2"/><circle cx="128" cy="86" r="5" class="tut-g--2"/><circle cx="148" cy="88" r="5" class="tut-g--2"/></svg></span>
      <span class="tutorial-card__body">
        <span class="tutorial-card__title">Explainable AI by Genetic Programming</span>
        <span class="tutorial-card__desc">Why models should explain themselves, and how GP evolves small, readable models: bloat control, simplification, feature selection, units and post-hoc explanations.</span>
        <span class="tutorial-card__foot"><span class="tutorial-card__go">Start the tutorial <i class="fas fa-arrow-right" aria-hidden="true"></i></span><span class="tutorial-card__meta">9 demos · Python code · quiz</span></span>
      </span>
    </a>
    <a class="tutorial-card tutorial-card--emlco" href="/tutorials/emlco-tutorial/">
      <span class="tutorial-card__art" aria-hidden="true"><svg class="theme-svg" viewBox="0 0 160 110"><polyline points="14,78 34,52 66,60 94,44 126,56 148,48 150,88 120,98 80,92 44,100 14,78" class="tut-x-front" fill="none"/><circle cx="14" cy="78" r="4" class="tut-g--1"/><circle cx="34" cy="52" r="4" class="tut-g--1"/><circle cx="66" cy="60" r="4" class="tut-g--1"/><circle cx="94" cy="44" r="4" class="tut-g--1"/><circle cx="126" cy="56" r="4" class="tut-g--1"/><circle cx="148" cy="48" r="4" class="tut-g--1"/><circle cx="150" cy="88" r="4" class="tut-g--1"/><circle cx="120" cy="98" r="4" class="tut-g--1"/><circle cx="80" cy="92" r="4" class="tut-g--1"/><circle cx="44" cy="100" r="4" class="tut-g--1"/><line x1="80" y1="14" x2="58" y2="34" class="svg-edge"/><line x1="80" y1="14" x2="102" y2="34" class="svg-edge"/><circle cx="80" cy="14" r="9" class="svg-fn"/><circle cx="58" cy="34" r="8" class="svg-term"/><circle cx="102" cy="34" r="8" class="svg-term"/></svg></span>
      <span class="tutorial-card__body">
        <span class="tutorial-card__title">Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation</span>
        <span class="tutorial-card__desc">How evolution learns heuristics and how learning improves search: GP-evolved heuristics, surrogates and lexicase selection, LLM-driven design, operator selection, heatmaps and neural solvers.</span>
        <span class="tutorial-card__foot"><span class="tutorial-card__go">Start the tutorial <i class="fas fa-arrow-right" aria-hidden="true"></i></span><span class="tutorial-card__meta">7 demos · Python code · quiz</span></span>
      </span>
    </a>
  </div>
  <a class="text-link" href="/resources/#tutorials">More tutorials, notebooks &amp; talks <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
</section>

<!-- ===================== BIOGRAPHY ===================== -->
<section class="content-section">
  <div class="section-heading">
    <p>About</p>
    <h2>Biography</h2>
  </div>
  <div class="bio-text">
  <p>Yi Mei is a Professor at the School of Engineering and Computer Science, Victoria University of Wellington, Wellington, New Zealand. He specialises in <b>genetic programming hyper-heuristics</b> that learn scheduling and routing heuristics for dynamic environments, such as <b>dynamic job shop scheduling</b> and <b>arc routing</b>; <b>evolutionary combinatorial optimisation</b>; and <b>explainable AI by genetic programming</b>. He is a co-author of the book <i>Genetic Programming for Production Scheduling: An Evolutionary Learning Approach</i> (Springer, 2021) and the lead author of the survey <i>Explainable Artificial Intelligence by Genetic Programming</i> (IEEE Transactions on Evolutionary Computation, 2023).</p>
  <p>His research interests include evolutionary computation for combinatorial optimisation, genetic programming, automatic algorithm design, explainable AI, multi-objective optimisation, transfer/multitask learning and optimisation. He has published in top journals in EC and Operations Research (OR) such as IEEE TEVC, IEEE TCYB, EJOR, IEEE Transactions on Services Computing, and ACM Transactions on Mathematical Software. He won an IEEE Transactions on Evolutionary Computation Outstanding Paper Award 2017, GECCO Best Paper Awards in 2022, 2023, 2024, the EuroGP Best Paper Award 2022, and the EvoStar Best Student Paper Award 2026.</p>
  <p>He is an Associate Editor of IEEE Transactions on Evolutionary Computation, IEEE Computational Intelligence Magazine, IEEE Transactions on Artificial Intelligence, IEEE Computational Intelligence Letters, Journal of Scheduling, and an Editorial Board Member/Associate Editor of four other international journals. He serves as the Chair of IEEE CIS Evolutionary Computation Technical Committee and Education Portal Subcommittee. He is the Chair of IEEE New Zealand Council. He was the Chair of the IEEE CIS Taskforce on Evolutionary Scheduling and Combinatorial Optimisation. He was the Chair of the IEEE CIS Travel Grant Subcommittee, a Vice-Chair of the IEEE CIS Emergent Technologies Technical Committee, a member of three IEEE CIS Task Forces and two IEEE CIS Technical Committees. He has been recognised as one of the Stanford University/Elsevier <b>World's Top 2% Scientists</b> since 2021. He is a <b>Fellow of Engineering New Zealand</b> and an IEEE Senior Member.</p>
  </div>
</section>
