---
layout: tutorial
title: "Explainable AI by Genetic Programming: An Interactive Tutorial"
permalink: /tutorials/xgp-tutorial/
excerpt: "A hands-on introduction to explainable AI and how genetic programming can learn models that people can read, check and trust, with interactive demos you can run in your browser."
author_profile: false
redirect_from:
  - /xgp-tutorial/
header:
  image: "https://meiyi1986.github.io/images/tutorials/xgp-tutorial.png"
---

<p class="theme-lead" data-code-base="/assets/code/xgp-tutorial/">Machine learning models now help decide who gets a loan, which patient is seen first and how a self-driving car brakes. When such a model makes a decision, we want to know <b>why</b>. This tutorial introduces <b>explainable artificial intelligence (XAI)</b> and shows how <b>genetic programming (GP)</b>, a branch of evolutionary computation, can learn models that people can actually read. It assumes no background in XAI, evolutionary computation or GP. Every idea comes with a demo you can play with, and every demo has a <b>Show Python code</b> button with a complete, commented program you can copy and run.</p>

<div class="gpt-callout"><b>Based on our survey.</b> This tutorial follows the structure of <a href="https://doi.org/10.1109/TEVC.2022.3225509">Y. Mei, Q. Chen, A. Lensen, B. Xue and M. Zhang, "Explainable Artificial Intelligence by Genetic Programming: A Survey", <i>IEEE Transactions on Evolutionary Computation</i>, 27(3):621–641, 2023</a>, which reviews more than 200 studies. Diagrams marked "adapted from the survey" are simplified redrawings of its figures. <a href="#cite">How to cite</a>.</div>

<section class="home-stats page-highlights" aria-label="About this tutorial">
  <div class="home-stat"><span class="home-stat__value">~45 min</span><span class="home-stat__label">reading and playing time</span></div>
  <div class="home-stat"><span class="home-stat__value">9</span><span class="home-stat__label">interactive demos</span></div>
  <div class="home-stat"><span class="home-stat__value">Python</span><span class="home-stat__label">code for every demo, ready to copy and run</span></div>
  <div class="home-stat"><span class="home-stat__value">Beginner</span><span class="home-stat__label">no XAI or GP background needed</span></div>
</section>

<nav class="pub-jump" aria-label="Tutorial sections">
  <a href="#why">1. Why explain?</a>
  <a href="#concepts">2. Key ideas</a>
  <a href="#gp">3. GP &amp; XAI</a>
  <a href="#size">4. Smaller models</a>
  <a href="#complexity">5. Simpler models</a>
  <a href="#features">6. Fewer features</a>
  <a href="#structure">7. Meaningful structure</a>
  <a href="#learned">8. Learned measures</a>
  <a href="#posthoc">9. Post-hoc</a>
  <a href="#visual">10. Visualisation</a>
  <a href="#challenges">11. Challenges</a>
  <a href="#quiz">12. Quiz</a>
</nav>

<h2 id="why">1. Why Should a Model Explain Itself?</h2>

<p>A model that is right 99% of the time sounds great. But if nobody can see <i>how</i> it decides, nobody can tell whether it is right for the right reasons. The survey gives four reasons why explanations matter:</p>

<div class="gpt-cards xgp-reasons">
  <div class="gpt-card"><b><i class="fas fa-horse-head" aria-hidden="true"></i> Catch "Clever Hans" models</b><p>Clever Hans was a horse that seemed to do arithmetic but was really reading its trainer's body language. Models do the same: a famous image classifier told wolves from huskies by looking for <b>snow</b>, because most wolf photos in its training data had snowy backgrounds.</p></div>
  <div class="gpt-card"><b><i class="fas fa-balance-scale" aria-hidden="true"></i> Trust and fairness</b><p>A bank that declines a loan must say why. The COMPAS system, used in US courts to predict reoffending, was found to be racially biased: an explanation would have exposed that.</p></div>
  <div class="gpt-card"><b><i class="fas fa-gavel" aria-hidden="true"></i> The law</b><p>Regulations such as the EU's General Data Protection Regulation (GDPR) give people a right to meaningful information about automated decisions.</p></div>
  <div class="gpt-card"><b><i class="fas fa-lightbulb" aria-hidden="true"></i> New knowledge</b><p>AlphaGo played moves that experts first thought were mistakes. If a model can explain such a move, people can learn from it.</p></div>
</div>

<p>Let's catch a Clever Hans ourselves. Two models learn to tell wolves from huskies using three facts about each photo: the animal's weight, whether it has blue eyes, and whether there is snow in the background. One model is a <b>black box</b>: it only gives an answer and a confidence. The other is a tiny <b>readable model</b>, a one-rule decision tree of the kind GP can evolve.</p>

<div class="gpt-demo" data-demo="hans" data-code="xgp1_clever_hans.py">
  <div class="gpt-demo__title"><i class="fas fa-search" aria-hidden="true"></i> Demo 1 · Spot the Clever Hans</div>
  <div class="demo-cols">
    <div class="demo-col">
      <p class="gpt-note"><b>Training photos</b> (snowy background = blue tint, grass = green tint):</p>
      <div class="xgp-photos" data-train></div>
      <div class="gpt-buttons"><button type="button" class="btn-action" data-fix></button></div>
    </div>
    <div class="demo-col">
      <p class="gpt-note"><b>Pick a new photo to classify:</b></p>
      <div class="xgp-photos" data-tests></div>
      <div class="xgp-vs">
        <div class="xgp-vs__box"><span class="section-label">Black box says</span><p data-box></p></div>
        <div class="xgp-vs__box xgp-vs__box--gp"><span class="section-label">Readable model says</span><p data-gp></p></div>
      </div>
      <p class="gpt-explain" data-why></p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> classify the <b>husky in the snow</b>. Both models get it wrong, but only the readable model shows you <i>why</i>. Then press the button to add a few counter-example photos, and watch the readable rule switch to a sensible feature.
</div>

<h2 id="concepts">2. Key Ideas in Explainable AI</h2>

<h3>Interpretability and explainability</h3>
<p>You will meet many similar words: understandability, comprehensibility, interpretability, explainability, transparency. Their exact definitions differ slightly, but like the survey we use <b>interpretable</b> and <b>explainable</b> interchangeably: a model is interpretable if a person can understand how it turns inputs into outputs. Lipton describes three levels of <b>transparency</b>:</p>

<div class="gpt-cycle xgp-levels" aria-label="Three levels of transparency">
  <div class="gpt-cycle__step"><span>1</span><b>Simulatability</b><small>Can a person work through the whole model in their head, like following a recipe?</small></div>
  <div class="gpt-cycle__step"><span>2</span><b>Decomposability</b><small>Does each part of the model (each input, each piece) have an understandable meaning?</small></div>
  <div class="gpt-cycle__step"><span>3</span><b>Algorithmic transparency</b><small>Do we understand the process that goes from any input to the final output?</small></div>
</div>

<p>What makes a <i>good</i> explanation? The social scientist Tim Miller argues that people like explanations that are <b>contrastive</b> ("why A <i>rather than</i> B?"), <b>selected</b> (one or two main causes, not all of them) and <b>social</b> (part of a conversation).</p>

<h3>How do we measure interpretability?</h3>
<p>Doshi-Velez and Kim describe three ways to evaluate an explanation, from most to least expensive:</p>
<ul class="gpt-points">
  <li><b>Application-grounded:</b> real users judge the explanation on the real task, for example doctors rating an AI diagnosis tool.</li>
  <li><b>Human-grounded:</b> simpler experiments with ordinary people. In a <b>forward simulation</b> test, people get the model and an input and must predict the output. In a <b>counterfactual</b> test, they must say how to change the input to get a different output.</li>
  <li><b>Functionally-grounded:</b> no humans at all. Use a <b>proxy measure</b> such as model size, and optimise it alongside accuracy. Most GP research uses this, because it is cheap.</li>
</ul>

<p>Try a human-grounded test on yourself. Three models predict daily ice-cream sales from the temperature <code>T</code> (°C) and whether it rains (<code>R</code> = 1) or not (<code>R</code> = 0). <b>All three give sensible answers.</b> Predict what each one says, and see how long it takes you.</p>

<div class="gpt-demo" data-demo="simulate" data-code="xgp2_simulatability.py">
  <div class="gpt-demo__title"><i class="fas fa-user-clock" aria-hidden="true"></i> Demo 2 · Be the model: a forward simulation test</div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-toggle">
        <button type="button" class="gpt-chip" data-model="gp">Small GP model</button>
        <button type="button" class="gpt-chip" data-model="big">Bloated GP model</button>
        <button type="button" class="gpt-chip" data-model="nn">Neural network</button>
      </div>
      <div class="gpt-formula" data-formula></div>
      <svg class="gpt-tree" data-tree role="img" aria-label="The model as a tree"></svg>
    </div>
    <div class="demo-col">
      <p data-q></p>
      <div class="xgp-answer">
        <input type="number" data-answer aria-label="Your prediction" placeholder="your answer">
        <button type="button" class="btn-action btn-action--primary" data-check>Check</button>
        <button type="button" class="btn-action" data-next>Next question</button>
      </div>
      <p class="gpt-explain" data-result aria-live="polite"></p>
      <table class="xgp-table"><thead><tr><th>Model</th><th>Complexity</th><th>Correct</th><th>Average time</th></tr></thead><tbody data-score></tbody></table>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> answer one question with each model (a calculator is allowed!). The small GP model takes seconds. The bloated GP model computes <i>exactly the same function</i>, yet is slower to follow: size matters. The neural network needs <code>tanh</code> and two hidden units, and you cannot tell what any weight "means". This is what <b>simulatability</b> measures.
</div>

<h3>The accuracy–interpretability trade-off</h3>

<div class="demo-cols">
<div class="demo-col">
<p>Gunning and Aha sketched a famous <b>trade-off</b>: the most accurate models (deep neural networks, ensembles) tend to be the hardest to explain, while easy-to-read models (linear models, decision trees, rules) may be less accurate. The chart is notional, not measured, but it explains why XAI is hard: we usually want <b>both</b>.</p>
<p>GP sits in an interesting place. Its models are <b>symbolic</b> (formulas and programs you can read), yet it searches a much richer space than a greedy decision-tree learner, so it can often find models that are both accurate <i>and</i> readable.</p>
</div>
<div class="demo-col">
<figure class="xgp-fig">
<svg viewBox="0 0 450 250" class="xgp-svg" role="img" aria-label="Notional trade-off between accuracy and explainability">
  <line x1="50" y1="210" x2="400" y2="210" class="xgp-axisline"/><line x1="50" y1="210" x2="50" y2="15" class="xgp-axisline"/>
  <text x="225" y="240" text-anchor="middle" class="xgp-t">explainability →</text>
  <text x="18" y="112" text-anchor="middle" class="xgp-t" transform="rotate(-90 18 112)">accuracy →</text>
  <path d="M70,35 C160,45 260,120 385,190" class="xgp-curve"/>
  <circle cx="80" cy="36" r="7" class="xgp-pt"/><text x="92" y="32" class="xgp-t">deep neural nets</text>
  <circle cx="150" cy="48" r="7" class="xgp-pt"/><text x="162" y="52" class="xgp-t">ensembles</text>
  <circle cx="225" cy="80" r="7" class="xgp-pt"/><text x="237" y="78" class="xgp-t">SVMs</text>
  <circle cx="300" cy="128" r="7" class="xgp-pt"/><text x="312" y="126" class="xgp-t">decision trees</text>
  <circle cx="370" cy="178" r="7" class="xgp-pt"/><text x="330" y="168" class="xgp-t">linear</text>
  <circle cx="290" cy="58" r="9" class="xgp-pt xgp-pt--gp"/><text x="304" y="50" class="xgp-t xgp-t--gp">GP's goal:</text><text x="304" y="64" class="xgp-t xgp-t--gp">accurate &amp; readable</text>
</svg>
<figcaption>Notional trade-off, adapted from the survey (after Gunning and Aha).</figcaption>
</figure>
</div>
</div>

<h3>Intrinsic or post-hoc?</h3>

<p>Murdoch et al. separate two kinds of accuracy. <b>Predictive accuracy</b> is how well the model fits the data. <b>Descriptive accuracy</b> is how well an explanation describes what the model has learned. There are two ways to get explanations:</p>

<figure class="xgp-fig">
<svg viewBox="0 0 760 170" class="xgp-svg" role="img" aria-label="Intrinsic versus post-hoc interpretability">
  <rect x="10" y="60" width="110" height="50" rx="8" class="xgp-box"/><text x="65" y="90" text-anchor="middle" class="xgp-t">Data</text>
  <rect x="170" y="60" width="150" height="50" rx="8" class="xgp-box xgp-box--teal"/><text x="245" y="83" text-anchor="middle" class="xgp-t">Train a model</text><text x="245" y="99" text-anchor="middle" class="xgp-t xgp-small">(predictive accuracy)</text>
  <rect x="370" y="60" width="150" height="50" rx="8" class="xgp-box"/><text x="445" y="90" text-anchor="middle" class="xgp-t">Trained model</text>
  <rect x="570" y="60" width="180" height="50" rx="8" class="xgp-box xgp-box--amber"/><text x="660" y="83" text-anchor="middle" class="xgp-t">Explain it afterwards</text><text x="660" y="99" text-anchor="middle" class="xgp-t xgp-small">(descriptive accuracy)</text>
  <path d="M120,85 L166,85" class="xgp-arr"/><path d="M320,85 L366,85" class="xgp-arr"/><path d="M520,85 L566,85" class="xgp-arr"/>
  <text x="245" y="35" text-anchor="middle" class="xgp-t xgp-t--teal"><tspan font-weight="700">Intrinsic:</tspan> make the model itself readable</text>
  <path d="M245,42 L245,56" class="xgp-arr xgp-arr--teal"/>
  <text x="660" y="140" text-anchor="middle" class="xgp-t xgp-t--amber"><tspan font-weight="700">Post-hoc:</tspan> a second, simpler model</text>
  <text x="660" y="156" text-anchor="middle" class="xgp-t xgp-t--amber">explains the first one</text>
</svg>
<figcaption>Where interpretability enters the machine learning process, adapted from the survey (after Murdoch et al.).</figcaption>
</figure>

<ul class="gpt-points">
  <li><b>Intrinsic interpretability:</b> build interpretability into training, so the final model explains itself. This improves descriptive accuracy, sometimes at a small cost in predictive accuracy. For <b>high-stakes decisions</b>, Cynthia Rudin argues this is the right choice, and it is often possible because many different models fit the data almost equally well (a large "Rashomon set").</li>
  <li><b>Post-hoc interpretability:</b> train any model you like, then explain it with a second, more readable model. Predictive accuracy is untouched, but the explanation is only an approximation.</li>
</ul>

<h2 id="gp">3. Genetic Programming, and Why It Suits XAI</h2>

<div class="demo-cols">
<div class="demo-col">
<p><b>Genetic programming</b> evolves computer programs, often written as <b>trees</b>. Leaves are inputs and constants (<b>terminals</b>); inner nodes are operations (<b>functions</b>). The tree on the right reads <code>x × (x + 1)</code>. GP starts from random trees and repeats an evolutionary loop:</p>
<ol class="gpt-steplist">
  <li><b>Evaluate</b> each program with a <b>fitness</b> function (for example, its error on the data).</li>
  <li><b>Select</b> good programs as parents (for example, by a <b>tournament</b>: pick a few at random, keep the best).</li>
  <li><b>Vary</b> them: <b>crossover</b> swaps subtrees between two parents, <b>mutation</b> replaces a subtree with a random one.</li>
  <li><b>Replace</b> the old population with the children, and repeat for many <b>generations</b>.</li>
</ol>
<p>New to GP? The <a href="/tutorials/gp-tutorial/">Genetic Programming tutorial</a> lets you watch every step.</p>
</div>
<div class="demo-col">
<figure class="xgp-fig">
<svg viewBox="0 0 220 170" class="xgp-svg xgp-svg--small" role="img" aria-label="The tree for x times (x plus 1)">
  <line x1="110" y1="30" x2="60" y2="85" class="xgp-edge"/><line x1="110" y1="30" x2="160" y2="85" class="xgp-edge"/>
  <line x1="160" y1="85" x2="125" y2="140" class="xgp-edge"/><line x1="160" y1="85" x2="195" y2="140" class="xgp-edge"/>
  <circle cx="110" cy="30" r="17" class="xgp-fn"/><text x="110" y="35" text-anchor="middle" class="xgp-fn-t">×</text>
  <circle cx="60" cy="85" r="17" class="xgp-term"/><text x="60" y="90" text-anchor="middle" class="xgp-term-t">x</text>
  <circle cx="160" cy="85" r="17" class="xgp-fn"/><text x="160" y="90" text-anchor="middle" class="xgp-fn-t">+</text>
  <circle cx="125" cy="140" r="17" class="xgp-term"/><text x="125" y="145" text-anchor="middle" class="xgp-term-t">x</text>
  <circle cx="195" cy="140" r="17" class="xgp-term"/><text x="195" y="145" text-anchor="middle" class="xgp-term-t">1</text>
</svg>
<figcaption>A GP tree: functions (filled) and terminals (light).</figcaption>
</figure>
</div>
</div>

<p>The survey highlights three reasons why GP is a natural fit for XAI:</p>
<div class="gpt-cards">
  <div class="gpt-card"><b>Readable by design</b><p>GP models are symbolic: formulas, rules and programs built from operators people know. GP can also learn other readable model types, such as decision trees, rule sets and fuzzy pattern trees, often more accurately than greedy learners like C4.5.</p></div>
  <div class="gpt-card"><b>A population of trade-offs</b><p>GP searches with a whole population, so it can return many models at once, from tiny and rough to large and precise, and let a person choose.</p></div>
  <div class="gpt-card"><b>No gradients needed</b><p>Measures of interpretability (size, number of features, unit consistency…) are discrete and not differentiable. Evolution does not care: anything you can compute can be optimised.</p></div>
</div>

<p>But "readable by design" is not enough. Left alone, GP tends to evolve <b>huge</b> programs. The survey groups the ways to fix this into a taxonomy, which the rest of this tutorial follows:</p>

<figure class="xgp-fig">
<svg viewBox="0 0 860 250" class="xgp-svg" role="img" aria-label="Taxonomy of explainable AI by GP approaches">
  <rect x="345" y="8" width="170" height="40" rx="8" class="xgp-box xgp-box--dark"/><text x="430" y="33" text-anchor="middle" class="xgp-t xgp-t--white">XAI by GP (XGP)</text>
  <path d="M430,48 L430,62 L130,62 L130,76 M430,62 L500,62 L500,76 M430,62 L745,62 L745,76" class="xgp-edge" fill="none"/>
  <rect x="20" y="76" width="220" height="36" rx="8" class="xgp-box xgp-box--teal"/><text x="130" y="99" text-anchor="middle" class="xgp-t"><tspan font-weight="700">Intrinsic</tspan> (87% of studies)</text>
  <rect x="400" y="76" width="200" height="36" rx="8" class="xgp-box xgp-box--amber"/><text x="500" y="99" text-anchor="middle" class="xgp-t" font-weight="700">Post-hoc</text>
  <rect x="650" y="76" width="190" height="36" rx="8" class="xgp-box xgp-box--indigo"/><text x="745" y="99" text-anchor="middle" class="xgp-t" font-weight="700">Visualisation</text>
  <g class="xgp-t xgp-leaf">
    <a href="#size"><rect x="20" y="124" width="220" height="22" rx="5" class="xgp-chipbox"/><text x="30" y="139">§4 Smaller model size</text></a>
    <a href="#complexity"><rect x="20" y="150" width="220" height="22" rx="5" class="xgp-chipbox"/><text x="30" y="165">§5 Lower (non-size) complexity</text></a>
    <a href="#features"><rect x="20" y="176" width="220" height="22" rx="5" class="xgp-chipbox"/><text x="30" y="191">§6 Fewer distinct features</text></a>
    <a href="#structure"><rect x="20" y="202" width="220" height="22" rx="5" class="xgp-chipbox"/><text x="30" y="217">§7 Interpretable structures</text></a>
    <a href="#learned"><rect x="20" y="228" width="220" height="22" rx="5" class="xgp-chipbox"/><text x="30" y="243">§8 Learned interpretability measures</text></a>
    <a href="#posthoc"><rect x="400" y="124" width="200" height="22" rx="5" class="xgp-chipbox"/><text x="410" y="139">§9 Global: explain all inputs</text></a>
    <a href="#posthoc"><rect x="400" y="150" width="200" height="22" rx="5" class="xgp-chipbox"/><text x="410" y="165">§9 Local: explain one input</text></a>
    <a href="#visual"><rect x="650" y="124" width="190" height="22" rx="5" class="xgp-chipbox"/><text x="660" y="139">§10 Visualisation by GP</text></a>
    <a href="#visual"><rect x="650" y="150" width="190" height="22" rx="5" class="xgp-chipbox"/><text x="660" y="165">§10 Visualisation for GP</text></a>
  </g>
</svg>
<figcaption>Taxonomy of explainable AI by GP, adapted from the survey. Click a box to jump to its section.</figcaption>
</figure>

<h2 id="size">4. Intrinsic Strategy 1: Smaller Models</h2>

<p>The most common proxy for interpretability is <b>model size</b>, such as the number of nodes in the tree. Smaller programs take fewer steps to simulate in your head. The enemy is <b>bloat</b>: as evolution goes on, GP programs grow quickly, often filling up with code that does nothing useful (like <code>x − x</code> or <code>× 1</code>). Controlling bloat is one of the oldest topics in GP. The survey groups the strategies by where they act in the GP loop:</p>

<figure class="xgp-fig">
<svg viewBox="0 0 970 210" class="xgp-svg" role="img" aria-label="Strategies to reduce GP model size and the stages of GP where they act">
  <g class="xgp-t">
    <rect x="205" y="10" width="130" height="40" rx="8" class="xgp-box"/><text x="270" y="35" text-anchor="middle">Initialisation</text>
    <rect x="355" y="10" width="130" height="40" rx="8" class="xgp-box"/><text x="420" y="35" text-anchor="middle">Evaluation</text>
    <rect x="505" y="10" width="130" height="40" rx="8" class="xgp-box"/><text x="570" y="35" text-anchor="middle">Parent selection</text>
    <rect x="655" y="10" width="150" height="40" rx="8" class="xgp-box"/><text x="730" y="35" text-anchor="middle">Making offspring</text>
    <rect x="825" y="10" width="130" height="40" rx="8" class="xgp-box"/><text x="890" y="27" text-anchor="middle">Survivor</text><text x="890" y="43" text-anchor="middle">selection</text>
    <path d="M335,30 L351,30 M485,30 L501,30 M635,30 L651,30 M805,30 L821,30" class="xgp-arr"/>
  </g>
  <g class="xgp-grid-lines">
    <line x1="10" y1="92" x2="960" y2="92" class="xgp-rowline"/><line x1="10" y1="120" x2="960" y2="120" class="xgp-rowline"/>
    <line x1="10" y1="148" x2="960" y2="148" class="xgp-rowline"/><line x1="10" y1="176" x2="960" y2="176" class="xgp-rowline"/>
  </g>
  <g class="xgp-t xgp-small">
    <text x="10" y="82" font-weight="700">Depth / size limit</text>
    <circle cx="270" cy="78" r="6" class="xgp-dotm"/><circle cx="730" cy="78" r="6" class="xgp-dotm"/><circle cx="890" cy="78" r="6" class="xgp-dotm"/>
    <text x="10" y="110" font-weight="700">Parsimony pressure</text>
    <circle cx="420" cy="106" r="6" class="xgp-dotm"/><circle cx="570" cy="106" r="6" class="xgp-dotm"/>
    <text x="10" y="138" font-weight="700">Anti-bloat operators</text>
    <circle cx="730" cy="134" r="6" class="xgp-dotm"/>
    <text x="10" y="166" font-weight="700">Size distribution control</text>
    <circle cx="570" cy="162" r="6" class="xgp-dotm"/><circle cx="890" cy="162" r="6" class="xgp-dotm"/>
    <text x="10" y="194" font-weight="700">Explicit simplification</text>
    <text x="580" y="194" text-anchor="middle">an extra step, anywhere in the loop or after it</text>
  </g>
</svg>
<figcaption>Strategies to reduce GP model size, and the stages where they act. Adapted from the survey.</figcaption>
</figure>

<ul class="gpt-points">
  <li><b>Depth/size limits.</b> Discard (or never create) programs above a limit. Variants adapt the limit during the run, or use fixed-size templates, as Cartesian GP does with its grid of nodes.</li>
  <li><b>Parsimony pressure.</b> Penalise size in the fitness: <code>g = f + p(s)</code>, where <code>f</code> is the error and <code>s</code> the size. A <b>death penalty</b> gives oversized programs the worst fitness; a <b>linear penalty</b> uses <code>p(s) = β × s</code>. <b>Lexicographic</b> selection compares error first and size only to break ties; <b>double tournament</b> runs a size tournament before a fitness tournament. <b>Multi-objective</b> GP (with NSGA-II or SPEA2) treats size as a second objective and returns a whole front of trade-offs.</li>
  <li><b>Genetic operators against bloat.</b> Make children no bigger than their parents: one-point and homologous crossover swap matching parts, size-fair crossover and mutation swap subtrees of similar size, and point mutation changes a single node.</li>
  <li><b>Size distribution control.</b> Shape the sizes of the whole population, for example with <b>operator equalisation</b>, which accepts children only if they keep the population's size histogram close to a target.</li>
</ul>

<p>Compare the strategies yourself. GP fits noisy data from <code>y = x³ − x + 1</code>. Run it once with each strategy: the size chart keeps every run so you can compare them.</p>

<div class="gpt-demo" data-demo="bloat" data-code="xgp3_bloat_control.py">
  <div class="gpt-demo__title"><i class="fas fa-compress-alt" aria-hidden="true"></i> Demo 3 · Bloat control strategies, side by side</div>
  <div class="gpt-controls">
    <label>Strategy
      <select data-strategy>
        <option value="none">No control</option>
        <option value="depth">Depth limit</option>
        <option value="penalty">Parsimony: linear penalty</option>
        <option value="lexi">Parsimony: lexicographic</option>
        <option value="double">Parsimony: double tournament</option>
        <option value="moo">Multi-objective (NSGA-II)</option>
      </select>
    </label>
    <label data-for="beta">Penalty β (×1000) <input type="range" data-range="beta" min="1" max="100" value="5"> <output data-out="beta"></output></label>
    <label data-for="maxdepth">Maximum depth <input type="range" data-range="maxdepth" min="3" max="10" value="5"> <output data-out="maxdepth"></output></label>
  </div>
  <p class="gpt-explain" data-explain></p>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-buttons">
        <button type="button" class="btn-action btn-action--primary" data-act="run">Run 40 generations</button>
        <button type="button" class="btn-action" data-act="clear">Clear charts</button>
      </div>
      <p class="gpt-stats">Generation <b data-stat="gen">–</b> · average size <b data-stat="avg">–</b> · programs on the front <b data-stat="front">–</b></p>
      <div class="gpt-formula xgp-formula" data-formula></div>
      <figure class="xgp-fig-tight"><svg class="gpt-chart" data-plot="front" role="img" aria-label="Error against size for the final population"></svg><figcaption>Last population: error vs size. Big dots form the <b>Pareto front</b> (no other program is both smaller and more accurate).</figcaption></figure>
    </div>
    <div class="demo-col">
      <div class="xgp-legend" data-legend></div>
      <figure class="xgp-fig-tight"><svg class="gpt-chart" data-plot="size" role="img" aria-label="Average program size per generation"></svg><figcaption>Average program size (one line per run)</figcaption></figure>
      <figure class="xgp-fig-tight"><svg class="gpt-chart" data-plot="err" role="img" aria-label="Best error per generation"></svg><figcaption>Best error (RMSE)</figcaption></figure>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Run <b>No control</b>, then <b>Linear penalty</b>. Plain GP's average size usually keeps climbing while its error hardly improves: that is bloat. With the default β = 0.005, the penalty keeps programs many times smaller, typically with a similar error. (Every run is different, so try each strategy a few times.)</li>
    <li>Raise β to 50 (= 0.05): programs become tiny but inaccurate. Lower it to 1 (= 0.001): bloat creeps back. Choosing β is the hard part.</li>
    <li>Try <b>Lexicographic</b>: errors on noisy data rarely tie, so it controls size much less than the penalty here. It works much better when fitness takes few values (such as classification accuracy, used in Demo 6).</li>
    <li>Run <b>Multi-objective</b> and click points on the Pareto front: you get a menu of models, from <code>x × x × x</code>-sized to larger and more precise.</li>
  </ul>
</div>

<h3>Explicit simplification</h3>

<p>The fifth strategy is to <b>simplify</b> programs explicitly. The design decisions are <i>when</i> (every <i>k</i> generations, or only at the end), <i>which</i> programs (all, the best, random ones, or the parents) and <i>how</i>. Simplifying too often can destroy useful building blocks, so these choices go together. There are two ways to simplify:</p>
<ul class="gpt-points">
  <li><b>Genotypic</b> (by structure): algebra rules such as <code>x − x → 0</code> and <code>x ÷ x → 1</code>, or domain rules such as <code>max(x, x − y) → x</code> when <code>y</code> is always positive. The program computes exactly the same thing.</li>
  <li><b>Phenotypic</b> (by behaviour): replace a subtree with something smaller that behaves almost the same on the data. A popular test is the <b>permutation test</b>: shuffle a subtree's outputs across data points; if the model's error barely changes, the subtree is not contributing.</li>
</ul>

<div class="gpt-demo" data-demo="simplify" data-code="xgp4_simplification.py">
  <div class="gpt-demo__title"><i class="fas fa-cut" aria-hidden="true"></i> Demo 4 · Simplify a bloated program, step by step</div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="gpt-buttons">
        <button type="button" class="btn-action btn-action--primary" data-act="next">Next step ▶</button>
        <button type="button" class="btn-action" data-act="reset">Start again</button>
      </div>
      <p class="gpt-stats">Size <b data-stat="size"></b> nodes · error on the data <b data-stat="err"></b></p>
      <p class="gpt-explain gpt-explain--box" data-explain aria-live="polite"></p>
      <div data-table></div>
    </div>
    <div class="demo-col">
      <div class="gpt-formula">Program: <code data-formula></code></div>
      <svg class="gpt-tree" data-tree role="img" aria-label="The program being simplified"></svg>
      <p class="gpt-note">Orange: the part about to change. Green: what replaced it. The data come from <code>y = x² + x + 1</code>.</p>
    </div>
  </div>
</div>

<h2 id="complexity">5. Intrinsic Strategy 2: Lower Complexity</h2>

<p>Size is only part of the story. <code>sin(exp(x × x))</code> has just 5 nodes, but few people can picture it. The survey describes two families of complexity measures beyond size:</p>
<ul class="gpt-points">
  <li><b>Structural complexity</b> looks at the shape of the tree. <b>Visitation length</b> (also called expressional complexity) adds up the sizes of all subtrees, so deep, lopsided trees score higher than flat, balanced trees of the same size. Other measures weight hard functions such as <code>sin</code>, <code>cos</code> and <code>exp</code> more heavily, especially when nested.</li>
  <li><b>Functional (behavioural) complexity</b> looks at what the model computes. Examples: the degree of a Chebyshev polynomial that approximates it, its <b>curvature</b> (how often its slope changes), Tikhonov regularisation, the VC dimension, the Hessian, Rademacher complexity (how well it can fit random noise), or simply how long it takes to evaluate.</li>
  <li><b>Indirect methods</b> such as evaluating each generation on a random sample or bootstrap of the data reduce overfitting, and with it unnecessary complexity.</li>
</ul>

<div class="gpt-demo" data-demo="complexity" data-code="xgp5_complexity_measures.py">
  <div class="gpt-demo__title"><i class="fas fa-ruler-combined" aria-hidden="true"></i> Demo 5 · Which model is simplest? It depends on the measure</div>
  <p class="gpt-note">Click a column header to rank the models by that measure, and a row to see the model.</p>
  <div data-table></div>
  <div class="demo-cols">
    <div class="demo-col"><svg class="gpt-tree" data-tree role="img" aria-label="The selected model as a tree"></svg><p class="gpt-note" data-caption></p></div>
    <div class="demo-col"><figure><svg class="gpt-chart" data-plot role="img" aria-label="The selected model's output for x from -3 to 3"></svg><figcaption>Output of the selected model for x from −3 to 3</figcaption></figure></div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> models A and B have the same size (7) but different depths and visitation lengths: the lopsided tree B counts as more complex. Rank by <b>size</b>: E (5 nodes) looks simpler than A, B and F. Now rank by <b>slope changes</b> or <b>nested non-arithmetic</b> operations: E becomes by far the hardest, because <code>sin(exp(x²))</code> oscillates faster and faster as x grows, and F follows. Each measure captures a different aspect, which is why the survey recommends considering size, complexity, features and structure <i>together</i>.
</div>

<h2 id="features">6. Intrinsic Strategy 3: Fewer Features</h2>

<p>Miller's "selected" property says a good explanation names one or two causes, not fifty. In GP terms: use <b>few distinct features</b>. GP has two built-in abilities here:</p>
<ul class="gpt-points">
  <li><b>Feature selection.</b> A tree only contains the features evolution found useful, so it selects features automatically. Features can also be <b>ranked</b> by how often they appear in good GP models, or by permutation importance. On gene-expression data with thousands of features, GP has picked out fewer than 1% of them without losing accuracy.</li>
  <li><b>Feature construction.</b> A GP tree is itself a new, high-level feature, such as <code>gene₁ + gene₂ − gene₃ − gene₄</code>, that can separate classes far better than any original feature. <b>Multi-tree GP</b> builds one feature per class, each using only that class's most relevant inputs.</li>
</ul>

<p>Here, 120 examples have 8 features, but the class depends only on <code>x2 + x5 − x7</code> (with 4% label noise). GP classifiers say "class 1" when their output is positive; ties in accuracy go to the smaller tree.</p>

<div class="gpt-demo" data-demo="features" data-code="xgp6_feature_selection.py">
  <div class="gpt-demo__title"><i class="fas fa-filter" aria-hidden="true"></i> Demo 6 · Feature selection and construction by GP</div>
  <div class="demo-cols">
    <div class="demo-col">
      <p class="gpt-note"><b>A. Feature ranking.</b> How often each feature appears in the best model of a GP run (relevant features in orange).</p>
      <div class="gpt-buttons"><button type="button" class="btn-action btn-action--primary" data-act="run">Run GP 10 times</button> <span class="gpt-note">Runs so far: <b data-runs>0</b></span></div>
      <svg class="gpt-chart" data-bars role="img" aria-label="How often each feature is used"></svg>
      <p class="gpt-note">Best models so far:</p>
      <ul class="xgp-models" data-models></ul>
    </div>
    <div class="demo-col">
      <p class="gpt-note"><b>B. Build a feature yourself.</b> Click features to add (+), subtract (−) or drop (·) them. Each dot is an example, placed by its value of your feature.</p>
      <div class="xgp-toggles" data-toggles></div>
      <svg class="gpt-chart xgp-strip" data-strip role="img" aria-label="Examples placed along the constructed feature"></svg>
      <p class="gpt-explain" data-sep></p>
      <button type="button" class="btn-action" data-usegp disabled>Use GP's best model as the feature</button>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> run GP a few times. The bars for x2, x5 and x7 shoot up while the others stay low: GP has <b>selected</b> the relevant features. Then build <code>x2 + x5 − x7</code> yourself and see the two classes pull apart, compared with any single feature alone. That combined feature is exactly what GP <b>constructs</b>.
</div>

<h2 id="structure">7. Intrinsic Strategy 4: Meaningful Structures</h2>

<p>A model is easier to <b>decompose</b> when each part means something. The survey describes three ways to give GP models meaningful structure.</p>

<h3>Interpretable function nodes</h3>
<p>Instead of generic <code>+</code>, <code>exp</code> or <code>AND</code>, give GP domain-specific building blocks. In image classification, nodes can be "detect this rectangular region", "apply a Gaussian filter" or "take the standard deviation". <b>Strongly typed GP</b> makes sure such nodes only receive the right kind of input (an image, a region, a number), so an evolved tree reads like a recipe: <i>look at the top-right corner, measure its brightness, compare with the centre</i>. GP can also evolve classic readable models directly: decision trees (each node a feature test), oblique decision trees with tests on small linear combinations, rule sets and fuzzy pattern trees.</p>

<div class="demo-cols">
<div class="demo-col">
<figure class="xgp-fig">
<svg viewBox="0 0 400 200" class="xgp-svg" role="img" aria-label="An image classification GP tree with meaningful nodes">
  <g class="xgp-t xgp-small">
    <rect x="140" y="8" width="120" height="30" rx="6" class="xgp-box xgp-box--dark"/><text x="200" y="28" text-anchor="middle" class="xgp-t--white">Sub → class</text>
    <path d="M170,38 L100,68 M230,38 L300,68" class="xgp-edge"/>
    <rect x="45" y="68" width="110" height="28" rx="6" class="xgp-box xgp-box--teal"/><text x="100" y="87" text-anchor="middle">Std (spread)</text>
    <rect x="245" y="68" width="110" height="28" rx="6" class="xgp-box xgp-box--teal"/><text x="300" y="87" text-anchor="middle">Mean (brightness)</text>
    <path d="M100,96 L100,118 M300,96 L300,118" class="xgp-edge"/>
    <rect x="35" y="118" width="130" height="28" rx="6" class="xgp-box xgp-box--amber"/><text x="100" y="137" text-anchor="middle">Gaussian filter</text>
    <rect x="235" y="118" width="130" height="28" rx="6" class="xgp-box xgp-box--amber"/><text x="300" y="137" text-anchor="middle">Region(x, y, w, h)</text>
    <path d="M100,146 L100,166 M300,146 L300,166" class="xgp-edge"/>
    <rect x="35" y="166" width="130" height="26" rx="6" class="xgp-box"/><text x="100" y="184" text-anchor="middle">Region(x, y, w, h)</text>
    <rect x="235" y="166" width="130" height="26" rx="6" class="xgp-box"/><text x="300" y="184" text-anchor="middle">image</text>
  </g>
</svg>
<figcaption>Typed image-processing nodes: region detection, feature extraction and construction (inspired by the survey's examples).</figcaption>
</figure>
</div>
<div class="demo-col">
<h3 class="xgp-h3-tight">Interpretable combinations of nodes</h3>
<p>Even with plain arithmetic, some combinations make no sense. In physics, adding a <b>mass</b> to a <b>length</b> is meaningless. <b>Dimensionally aware GP</b> gives every node a unit type, written as exponents over kilograms, metres and seconds: speed is <code>[0, 1, −1]</code> (m·s⁻¹). Then:</p>
<ul class="gpt-points">
  <li><code>a + b</code> and <code>a − b</code> need the <b>same</b> unit, and keep it;</li>
  <li><code>a × b</code> <b>adds</b> exponents; <code>a ÷ b</code> <b>subtracts</b> them.</li>
</ul>
<p>Programs that break the rules are penalised. This has rediscovered conservation laws and Feynman equations, and produced readable scheduling rules.</p>
</div>
</div>

<div class="gpt-demo" data-demo="units" data-code="xgp7_dimension_aware.py">
  <div class="gpt-demo__title"><i class="fas fa-balance-scale-left" aria-hidden="true"></i> Demo 7 · Check the units of candidate energy formulas</div>
  <p class="gpt-note">Variables: mass <code>m</code> [kg], speed <code>v</code> [m·s⁻¹], height <code>h</code> [m], time <code>t</code> [s], gravity <code>g</code> [m·s⁻²]. The target is an energy <code>E</code> in joules [kg·m²·s⁻²].</p>
  <div class="demo-cols">
    <div class="demo-col">
      <p class="gpt-note"><b>Formulas a free GP might evolve:</b></p>
      <div class="xgp-cands" data-cands></div>
      <p class="gpt-note"><b>Or build your own:</b> <code>(a op b) op (c op d)</code></p>
      <div class="xgp-builder">
        (<select data-b="a"><option>m</option><option selected>v</option><option>h</option><option>t</option><option>g</option><option>2</option><option>0.5</option></select>
        <select data-b="op1"><option value="*">×</option><option value="/">÷</option><option value="+">+</option><option value="-">−</option></select>
        <select data-b="b"><option>m</option><option selected>v</option><option>h</option><option>t</option><option>g</option><option>2</option><option>0.5</option></select>)
        <select data-b="op"><option value="*">×</option><option value="/">÷</option><option value="+">+</option><option value="-">−</option></select>
        (<select data-b="c"><option selected>m</option><option>v</option><option>h</option><option>t</option><option>g</option><option>2</option><option>0.5</option></select>
        <select data-b="op2"><option value="*" selected>×</option><option value="/">÷</option><option value="+">+</option><option value="-">−</option></select>
        <select data-b="d"><option>m</option><option>v</option><option>h</option><option>t</option><option>g</option><option>2</option><option selected>0.5</option></select>)
      </div>
    </div>
    <div class="demo-col">
      <svg class="gpt-tree" data-tree role="img" aria-label="The formula with the unit of every node"></svg>
      <p class="gpt-explain gpt-explain--box" data-verdict aria-live="polite"></p>
    </div>
  </div>
</div>

<p>A more general way to restrict structure is a <b>grammar</b>. <b>Grammar-guided GP</b> and <b>grammatical evolution</b> only produce programs that follow a context-free grammar written by an expert, for example for scheduling heuristics or physics laws. Even with no domain knowledge, a grammar can force a readable shape: the <b>canonical form</b> alternates "linear" layers (sums of simple polynomial terms) with "nonlinear" layers (a polynomial times one nonlinear function of another linear layer), for example <code>2x + 3 + y · sin(x − 1)</code>.</p>

<h3>Problem decomposition</h3>
<p>Instead of one giant model, learn several small, understandable pieces:</p>
<ul class="gpt-points">
  <li><b>Sequential:</b> solve easier sub-problems first and reuse their solutions as building blocks, as in <b>automatically defined functions</b> (ADFs), <b>layered learning</b> and run-transferable libraries.</li>
  <li><b>Parallel:</b> each piece handles part of the data and the pieces work as a <b>team</b> or ensemble, as in cooperative co-evolution, orthogonal evolution of teams and <b>tangled program graphs</b>.</li>
</ul>

<h2 id="learned">8. Intrinsic Strategy 5: Learn What "Interpretable" Means</h2>

<p>All the measures so far are guesses about what humans find easy. Interpretability is <b>subjective</b>: it depends on who is reading. Virgolin and colleagues therefore asked people to judge many random formulas and <b>learned</b> an interpretability measure from their answers: a weighted sum of four features (size, number of operations, number of non-arithmetic operations, and number of consecutive non-arithmetic operations). Optimising this learned measure gave GP models that were more accurate than just minimising size, at the same level of interpretability. Their later system, <b>ML-PIE</b>, keeps a human <b>in the loop</b>: during evolution it shows the user pairs of models, asks which is easier to read, and updates its interpretability objective as it goes.</p>

<p>Do it yourself: pick the formula you find <b>easier to understand</b>. After each answer, a logistic (Bradley–Terry) model learns how much each feature makes a formula harder <i>for you</i>.</p>

<div class="gpt-demo" data-demo="prefs" data-code="xgp8_learn_interpretability.py">
  <div class="gpt-demo__title"><i class="fas fa-user-check" aria-hidden="true"></i> Demo 8 · Teach the computer your own interpretability measure</div>
  <div class="demo-cols">
    <div class="demo-col">
      <p class="gpt-note">Which formula is easier to understand? (Answers so far: <b data-count>0</b>)</p>
      <div class="xgp-pair">
        <button type="button" class="xgp-pick" data-pick="a"><span class="section-label">Formula A</span><span data-a></span></button>
        <button type="button" class="xgp-pick" data-pick="b"><span class="section-label">Formula B</span><span data-b></span></button>
      </div>
      <div class="gpt-buttons">
        <button type="button" class="btn-action" data-pick="skip">Can't decide, skip</button>
        <button type="button" class="btn-action" data-pick="reset">Forget my answers</button>
      </div>
    </div>
    <div class="demo-col">
      <p class="gpt-note"><b>What makes a formula hard for you</b> (bar to the right = more of this makes it harder):</p>
      <svg class="gpt-chart" data-weights role="img" aria-label="Learned weights"></svg>
      <div class="xgp-grid2">
        <div><p class="gpt-note"><b>Easiest for you</b> (of 40 formulas):</p><ol class="xgp-models" data-top></ol></div>
        <div><p class="gpt-note"><b>Hardest for you:</b></p><ol class="xgp-models" data-bottom></ol></div>
      </div>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> answer about 15 questions, then ask a friend to do the same after pressing <i>Forget my answers</i>. Your weights will probably differ: one person hates long formulas, another hates <code>exp</code> and <code>log</code>. This is why learned and personalised measures matter, and also why collecting enough human feedback is expensive.
</div>

<h2 id="posthoc">9. Post-hoc Explanations by GP</h2>

<p>Sometimes the model already exists, perhaps a deep neural network or a random forest, and we need to explain it after the fact. Post-hoc XGP methods train a GP model to imitate it. The survey notes that far fewer studies take this route.</p>
<ul class="gpt-points">
  <li><b>Global explanation</b> imitates the black box <b>everywhere</b>. Sample many inputs, ask the black box for its outputs, and evolve a small GP model (a <b>surrogate</b>) that reproduces them. How well it does is called <b>fidelity</b>. Multi-objective GP has replaced a large neural network with a 4-level decision tree giving the same predictions; G-REX extracts compact rules from opaque models.</li>
  <li><b>Local explanation</b> imitates the black box only <b>near one input</b>, answering "why this prediction?". Sample inputs close to it (for example from a Gaussian around it), and fit a simple model, as LIME does with linear models. GP can evolve the local model, and a linear model can in turn explain a complex GP model locally. For sequential decisions, a linear model can explain why a GP policy <i>ranks</i> one action above the others in a given state.</li>
</ul>

<div class="gpt-demo" data-demo="posthoc" data-code="xgp9_posthoc_explanations.py">
  <div class="gpt-demo__title"><i class="fas fa-box-open" aria-hidden="true"></i> Demo 9 · Explain a black box, globally and locally</div>
  <div class="demo-cols">
    <div class="demo-col">
      <p class="gpt-note"><b>The black box</b> (colour = its output; amber high, teal low). <b>Click anywhere</b> to explain that prediction locally.</p>
      <svg class="xgp-map" data-map="box" role="img" aria-label="Black box output over two inputs"></svg>
      <p class="gpt-explain gpt-explain--box" data-local aria-live="polite"></p>
    </div>
    <div class="demo-col">
      <p class="gpt-note"><b>A global GP surrogate</b> trained only on the black box's answers at 150 random points, with a small size penalty.</p>
      <svg class="xgp-map" data-map="gp" role="img" aria-label="GP surrogate output over two inputs"></svg>
      <div class="gpt-buttons"><button type="button" class="btn-action btn-action--primary" data-act="global">Evolve a global explanation</button></div>
      <p class="gpt-explain" data-global aria-live="polite">Press the button to evolve a surrogate (50 generations).</p>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> click near the centre of the black box map, then near one of its corners: the local explanation says <code>x₁</code> matters most in the middle, while <code>x₂</code> takes over in the corners. One local explanation is simple and faithful, but only <i>locally</i>. The global surrogate describes the whole map in one formula, at the price of lower fidelity. Run it twice: GP may find different, equally good formulas.
</div>

<h2 id="visual">10. Visualisation</h2>

<div class="demo-cols">
<div class="demo-col">
<p>People understand pictures much faster than tables of numbers. The survey covers two directions:</p>
<ul class="gpt-points">
  <li><b>Visualisation by GP.</b> To plot high-dimensional data in 2D, GP can evolve the mapping itself, as readable formulas. <b>GP-MaL</b> (manifold learning) keeps each point's neighbours in the same order, and <b>GP-tSNE</b> uses the t-SNE objective; both compete with standard methods but also tell you <i>which features</i> make up each axis. Multi-objective versions such as <b>MOG3P</b> trade off class separation, visual clarity and formula simplicity. Even the constructed features of Demo 6 can serve as the axes of a scatter plot.</li>
  <li><b>Visualisation for GP.</b> Plots of fitness and diversity over time, heat maps of how often subtrees are used, ancestry graphs of a whole run and maps of evolved scheduling rules help researchers understand <i>how</i> GP found its models, and how to improve it.</li>
</ul>
</div>
<div class="demo-col">
<figure class="xgp-fig">
<svg viewBox="0 0 300 220" class="xgp-svg" role="img" aria-label="Two classes plotted against two GP-constructed features">
  <line x1="40" y1="190" x2="290" y2="190" class="xgp-axisline"/><line x1="40" y1="190" x2="40" y2="10" class="xgp-axisline"/>
  <text x="165" y="212" text-anchor="middle" class="xgp-t xgp-small">axis 1 = x₂ + x₅ − x₇</text>
  <text x="14" y="100" text-anchor="middle" class="xgp-t xgp-small" transform="rotate(-90 14 100)">axis 2 = x₁ × x₃</text>
  <g class="xgp-c0"><circle cx="70" cy="60" r="5"/><circle cx="85" cy="120" r="5"/><circle cx="100" cy="90" r="5"/><circle cx="60" cy="150" r="5"/><circle cx="110" cy="40" r="5"/><circle cx="125" cy="140" r="5"/><circle cx="90" cy="170" r="5"/><circle cx="140" cy="100" r="5"/></g>
  <g class="xgp-c1"><circle cx="200" cy="70" r="5"/><circle cx="220" cy="130" r="5"/><circle cx="240" cy="50" r="5"/><circle cx="260" cy="110" r="5"/><circle cx="210" cy="165" r="5"/><circle cx="185" cy="105" r="5"/><circle cx="270" cy="160" r="5"/><circle cx="235" cy="90" r="5"/></g>
  <line x1="162" y1="15" x2="162" y2="185" class="xgp-th"/>
</svg>
<figcaption>Illustration: a scatter plot whose axes are readable GP formulas.</figcaption>
</figure>
</div>
</div>

<h2 id="challenges">11. Applications and Open Challenges</h2>

<p>Interpretable GP models are already used across many domains:</p>
<div class="gpt-cards xgp-apps">
  <div class="gpt-card"><b><i class="fas fa-seedling" aria-hidden="true"></i> Primary industries</b><p>Agriculture, aquaculture, water resources, seafood and ocean industries.</p></div>
  <div class="gpt-card"><b><i class="fas fa-heartbeat" aria-hidden="true"></i> Health and medicine</b><p>Disease diagnosis, biomarker detection, drug discovery, melanoma detection.</p></div>
  <div class="gpt-card"><b><i class="fas fa-globe-asia" aria-hidden="true"></i> Environment and climate</b><p>Global temperature change, natural disaster prediction.</p></div>
  <div class="gpt-card"><b><i class="fas fa-industry" aria-hidden="true"></i> High-tech industry</b><p>Control, robotics, games, cybersecurity, sustainable energy, scheduling.</p></div>
  <div class="gpt-card"><b><i class="fas fa-users" aria-hidden="true"></i> Society and economy</b><p>Education, price-index prediction, council resource management.</p></div>
</div>

<p>XGP is still a young field. The survey highlights open challenges:</p>
<ul class="gpt-points">
  <li><b>What is interpretability, really?</b> It depends on the reader's expertise, culture and priorities. Proxies like size are convenient, but there is little evidence of how well they match real human understanding, and "small" is not automatically "interpretable". We need more human studies and automatic, user-specific explanations.</li>
  <li><b>The trade-off is hard to optimise.</b> It is much harder to make a small model accurate than a large one with many parameters, and search easily gets stuck. Post-hoc simplification is limited by the structure the tree already has.</li>
  <li><b>Many objectives at once.</b> Size, complexity, features and structure can conflict with each other and with accuracy, turning XGP into a difficult <b>many-objective</b> optimisation problem.</li>
</ul>

<h2 id="quiz">12. Check Your Understanding</h2>

<div class="gpt-quiz" data-demo="quiz">
  <div class="gpt-q" data-q>
    <p><b>1.</b> A model separates wolves from huskies almost perfectly, but only by detecting snow. What is this called?</p>
    <button type="button" class="gpt-chip" data-why="Overfitting is related, but the point here is a model exploiting a coincidental pattern that happens to work on the training data.">Bloat</button>
    <button type="button" class="gpt-chip" data-correct data-why="Like the horse Clever Hans, the model gets the right answers for the wrong reason, exploiting a coincidence in the data. An interpretable model makes this visible.">A "Clever Hans" predictor</button>
    <button type="button" class="gpt-chip" data-why="A Pareto front is a set of trade-off solutions, not a flaw in one model.">A Pareto front</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>2.</b> You give people a model and an input, and ask them to work out the output. What are you testing?</p>
    <button type="button" class="gpt-chip" data-correct data-why="This is a forward simulation test, a human-grounded evaluation of simulatability.">Simulatability (a human-grounded test)</button>
    <button type="button" class="gpt-chip" data-why="Functionally-grounded evaluation uses proxy measures, with no humans involved.">A functionally-grounded proxy</button>
    <button type="button" class="gpt-chip" data-why="Fidelity measures how well a post-hoc explanation imitates a black box.">Fidelity</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>3.</b> Which approach returns a whole set of models with different size–accuracy trade-offs?</p>
    <button type="button" class="gpt-chip" data-why="A depth limit returns one best model under the limit.">A depth limit</button>
    <button type="button" class="gpt-chip" data-why="A linear penalty merges error and size into one number, so it returns one best model for each β.">A linear size penalty</button>
    <button type="button" class="gpt-chip" data-correct data-why="Multi-objective GP keeps error and size as separate objectives and returns the Pareto front, as in Demo 3.">Multi-objective GP</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>4.</b> Shuffling a subtree's outputs barely changes the model's error. What does phenotypic simplification do?</p>
    <button type="button" class="gpt-chip" data-correct data-why="The permutation test shows the subtree contributes little, so it can be replaced by something smaller, such as its average value.">Replaces the subtree by something smaller, such as a constant</button>
    <button type="button" class="gpt-chip" data-why="The point is that the subtree does not matter, so there is no reason to keep or duplicate it.">Copies the subtree elsewhere</button>
    <button type="button" class="gpt-chip" data-why="Phenotypic simplification uses behaviour on data, not just algebra rules.">Nothing: only algebra rules may simplify a program</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>5.</b> A dimensionally aware GP sees <code>m + v × v</code> (mass plus speed squared). What happens?</p>
    <button type="button" class="gpt-chip" data-why="Multiplying is fine (exponents add); the problem is adding kg to m²·s⁻².">It is accepted, because × is always allowed</button>
    <button type="button" class="gpt-chip" data-correct data-why="Addition needs both sides to have the same unit. kg and m²·s⁻² differ, so the program is penalised.">It is penalised, because + needs matching units</button>
    <button type="button" class="gpt-chip" data-why="Units are checked on every node, not only at the root.">Only the final unit is checked</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>6.</b> What does a post-hoc <i>local</i> explanation describe?</p>
    <button type="button" class="gpt-chip" data-why="That is a global explanation (surrogate).">The black box's behaviour on all possible inputs</button>
    <button type="button" class="gpt-chip" data-correct data-why="It imitates the black box only near one input, answering 'why this prediction?', as in Demo 9.">The black box's behaviour near one particular input</button>
    <button type="button" class="gpt-chip" data-why="Post-hoc methods explain a model after training; they do not change it.">How to retrain the black box to be smaller</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
</div>

<h2 id="next">Where to Go Next</h2>

<ul class="gpt-points">
  <li><b>Read the survey:</b> <a href="https://doi.org/10.1109/TEVC.2022.3225509">Explainable Artificial Intelligence by Genetic Programming: A Survey</a>, with references to all the methods mentioned here.</li>
  <li><b>Learn GP first:</b> the <a href="/tutorials/gp-tutorial/">Genetic Programming tutorial</a> explains trees, crossover, mutation and bloat step by step.</li>
  <li><b>See it applied:</b> the <a href="/tutorials/gp-jss-tutorial/">Genetic Programming for Job Shop Scheduling tutorial</a> evolves the kind of decision rules discussed here, and my <a href="/research/explainable-ai/">explainable AI research theme</a> lists our papers.</li>
  <li><b>Learning to optimise:</b> <a href="/tutorials/emlco-tutorial/">Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation</a> shows where learned, interpretable heuristics fit among other ways of learning to optimise.</li>
  <li><b>Try it in code:</b> <a href="https://deap.readthedocs.io/en/master/">DEAP</a> (Python) supports multi-objective GP and custom bloat control; <a href="https://github.com/marcovirgolin/pyNSGP">pyNSGP</a> and <a href="https://github.com/marcovirgolin/GP-GOMEA">GP-GOMEA</a> focus on small, interpretable symbolic regression models.</li>
</ul>

<h3 id="cite">How to cite</h3>
<p>If this tutorial helps your work, please cite the survey:</p>
<pre class="xgp-bib"><code>@article{mei2023xgp,
  author  = {Mei, Yi and Chen, Qi and Lensen, Andrew and Xue, Bing and Zhang, Mengjie},
  title   = {Explainable Artificial Intelligence by Genetic Programming: A Survey},
  journal = {IEEE Transactions on Evolutionary Computation},
  volume  = {27},
  number  = {3},
  pages   = {621--641},
  year    = {2023},
  doi     = {10.1109/TEVC.2022.3225509}
}</code></pre>

<nav class="action-row" aria-label="More">
  <a class="btn-action btn-action--primary" href="/research/explainable-ai/"><i class="fas fa-eye" aria-hidden="true"></i> Explainable AI research theme <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
  <a class="btn-action" href="/resources/#tutorials"><i class="fas fa-graduation-cap" aria-hidden="true"></i> More tutorials</a>
</nav>

<script src="/assets/js/tutorial-common.js?v={{ site.time | date: '%s' }}" defer></script>
<script src="/assets/js/xgp-tutorial.js?v={{ site.time | date: '%s' }}" defer></script>
