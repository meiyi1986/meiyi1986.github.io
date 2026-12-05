---
layout: tutorial
title: "Job Shop Scheduling: An Interactive Tutorial"
permalink: /tutorials/jss-tutorial/
excerpt: "A hands-on introduction to job shop scheduling and dynamic job shop scheduling, with interactive demos you can run in your browser."
author_profile: false
redirect_from:
  - /jss-tutorial/
header:
  image: "https://meiyi1986.github.io/images/tutorials/jss-tutorial.png"
---

<p class="theme-lead" data-code-base="/assets/code/jss-tutorial/">Every factory, hospital, print shop and cloud data centre faces the same question many times a day: <b>which job should be done next, and where?</b> Good answers finish work sooner and keep promises to customers; poor answers create queues and missed deadlines. This tutorial introduces <b>job shop scheduling</b> from scratch, then shows what changes when jobs keep arriving in real time: <b>dynamic job shop scheduling</b>. No background is needed. Every idea comes with a demo, and the main demos have a <b>Show Python code</b> button with a complete program you can copy and run.</p>

<section class="home-stats page-highlights" aria-label="About this tutorial">
  <div class="home-stat"><span class="home-stat__value">~30 min</span><span class="home-stat__label">reading and playing time</span></div>
  <div class="home-stat"><span class="home-stat__value">6</span><span class="home-stat__label">interactive demos</span></div>
  <div class="home-stat"><span class="home-stat__value">Python</span><span class="home-stat__label">code for the main demos, ready to copy and run</span></div>
  <div class="home-stat"><span class="home-stat__value">Beginner</span><span class="home-stat__label">no maths beyond adding up times</span></div>
</section>

<nav class="pub-jump" aria-label="Tutorial sections">
  <a href="#problem">1. The problem</a>
  <a href="#gantt">2. Schedules</a>
  <a href="#objectives">3. Objectives</a>
  <a href="#hard">4. Why it is hard</a>
  <a href="#rules">5. Dispatching rules</a>
  <a href="#dynamic">6. Dynamic JSS</a>
  <a href="#compare">7. Which rule?</a>
  <a href="#quiz">8. Quiz</a>
</nav>

<h2 id="problem">1. What Is Job Shop Scheduling?</h2>

<p>Picture a small <b>car repair workshop</b> with three stations: a diagnosis bay, a repair bay and a paint booth. Each car needs some of these stations, <b>in its own order</b>, for different lengths of time. One car needs diagnosis, then repair, then paint; another needs diagnosis, paint touch-up, then repair. Each station can work on only one car at a time. In what order should each station work on the cars?</p>

<p>That is a <b>job shop</b>. The same structure appears in machining workshops, semiconductor fabs, hospitals (patients visiting scans, labs and wards) and computing clusters. The vocabulary:</p>

<div class="gpt-cards jss-terms">
  <div class="gpt-card"><i class="fas fa-box" aria-hidden="true"></i><b>Job</b><p>A piece of work to be done, such as a car or a customer order. We write J1, J2, …</p></div>
  <div class="gpt-card"><i class="fas fa-cogs" aria-hidden="true"></i><b>Machine</b><p>A resource that processes jobs, <b>one job at a time</b>. We write M1, M2, …</p></div>
  <div class="gpt-card"><i class="fas fa-route" aria-hidden="true"></i><b>Operation and route</b><p>Each job is a sequence of operations, each on a given machine. The order is the job's <b>route</b>, and it differs between jobs.</p></div>
  <div class="gpt-card"><i class="fas fa-hourglass-half" aria-hidden="true"></i><b>Processing time</b><p>How long an operation takes on its machine. Once started, it runs to the end (no interruptions).</p></div>
</div>

<p>Here is the small example used in the next demos: <b>3 jobs on 3 machines</b>. Each row is a job's route, read left to right. Each block is one operation: its <b>colour</b> shows the job, its <b>fill pattern</b> shows the machine, and its <b>length</b> is the processing time.</p>

<div class="jss-instance" data-instance="small"></div>

<p>A <b>schedule</b> fixes when each operation starts. It is <b>feasible</b> if it obeys three rules:</p>
<ol class="gpt-points">
  <li><b>Route order:</b> a job's operations happen in the order of its route, one after another. J2 cannot go to M3 until it has finished on M1.</li>
  <li><b>One job per machine:</b> a machine never works on two operations at the same time.</li>
  <li><b>No interruptions:</b> an operation, once started, runs for its full processing time.</li>
</ol>

<h2 id="gantt">2. Building a Schedule: Gantt Charts</h2>

<p>Schedules are drawn as <b>Gantt charts</b>: one row per machine, time running left to right, and one bar per operation. A simple way to build a schedule is to repeatedly pick a job and place its <b>next operation</b> as early as possible: it starts when <b>both</b> the job is free (its previous operation has finished) <b>and</b> the machine is free.</p>

<div class="gpt-demo" data-demo="build" data-code="jss1_static_schedules.py">
  <div class="gpt-demo__title"><i class="fas fa-hand-pointer" aria-hidden="true"></i> Demo 1 · Build your own schedule</div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="jss-instance" data-instance="small"></div>
      <p class="gpt-note"><b>Possible actions:</b> click a job to schedule its next operation. Try to finish all three jobs as early as possible.</p>
      <div class="jss-acts" data-jobs></div>
      <div class="gpt-buttons">
        <button type="button" class="btn-action" data-act="undo">↶ Undo</button>
        <button type="button" class="btn-action" data-act="reset">Reset</button>
        <button type="button" class="btn-action" data-act="naive">One job at a time</button>
        <button type="button" class="btn-action" data-act="best">Show an optimal schedule</button>
      </div>
      <p class="gpt-explain gpt-explain--box" data-explain aria-live="polite"></p>
    </div>
    <div class="demo-col">
      <span class="gpt-toggle"><button type="button" class="gpt-chip is-on" data-view="machine">Machine view</button><button type="button" class="gpt-chip" data-view="job">Job view</button></span>
      <svg class="jss-gantt" role="img" aria-label="Gantt chart of your schedule"></svg>
      <p class="jss-status" data-status></p>
      <p class="gpt-note"><b>Actions so far</b> (the small numbers under the bars are the start times):</p>
      <ol class="jss-actions" data-actions></ol>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Click <b>One job at a time</b>: finishing J1 completely, then J2, then J3 leaves machines idle and takes 20 time units.</li>
    <li>Now interleave the jobs so that the machines work <b>in parallel</b>. The best possible finishing time for this example is <b>11</b>.</li>
    <li>Switch to <b>Job view</b> to follow each job through its route instead of each machine.</li>
  </ul>
</div>

<h2 id="objectives">3. What Makes a Schedule Good?</h2>

<p>"Good" depends on what you care about. Three common <b>objectives</b>, where the completion time <i>C</i> of a job is when its last operation ends:</p>

<div class="gpt-cards">
  <div class="gpt-card"><i class="fas fa-flag-checkered" aria-hidden="true"></i><b>Makespan</b><p>When does the <b>last</b> job finish? max <i>C</i>. Short makespan means the whole batch is done early and the machines are used efficiently.</p></div>
  <div class="gpt-card"><i class="fas fa-stopwatch" aria-hidden="true"></i><b>Flowtime</b><p>How long does each job spend in the shop, from arrival to completion? We add it up (total) or average it. Short flowtime means less work in progress and faster service.</p></div>
  <div class="gpt-card"><i class="fas fa-calendar-times" aria-hidden="true"></i><b>Tardiness</b><p>Each job has a <b>due date</b> <i>d</i>. Its tardiness is how late it is: max(0, <i>C</i> − <i>d</i>). Early jobs have tardiness 0. Low tardiness means promises are kept.</p></div>
</div>

<p>Different objectives can prefer <b>different schedules</b>. Let us give the jobs due dates: J1 is due at 12, J2 at 7 and J3 at 9. The two schedules below are both the best possible, but for different objectives (both found by checking all 1,680 possible ways to build a schedule for this example).</p>

<div class="gpt-demo" data-demo="objectives" data-code="jss1_static_schedules.py">
  <div class="gpt-demo__title"><i class="fas fa-balance-scale" aria-hidden="true"></i> Demo 2 · One problem, two "best" schedules</div>
  <div class="jss-pair">
    <figure><figcaption data-cap="a"></figcaption><svg class="jss-gantt" role="img" aria-label="Schedule A"></svg></figure>
    <figure><figcaption data-cap="b"></figcaption><svg class="jss-gantt" role="img" aria-label="Schedule B"></svg></figure>
  </div>
  <div class="gpt-cases jss-table"><table data-table></table></div>
  <p class="gpt-note">Gantt charts in machine view: one row per machine, bars labelled by job, start times under the bars. The table shows when each job finishes compared with its due date.</p>
</div>

<p>Schedule A finishes everything sooner, but J2 and J3 miss their due dates. Schedule B takes one time unit longer overall, yet only J2 is late, and only by one unit. <b>Which is better depends on the objective</b>, so the objective must be chosen to match what the business actually needs.</p>

<h2 id="hard">4. Why Is It Hard?</h2>

<p>For 3 jobs we could check every option. But the number of ways to order <i>n</i> jobs on one machine is <i>n</i>! (<i>n</i> factorial: 3! = 6, 10! = 3,628,800), and each of the <i>m</i> machines has its own order, giving up to <b>(<i>n</i>!)<sup><i>m</i></sup></b> combinations. This number explodes:</p>

<div class="gpt-demo" data-demo="explode">
  <div class="gpt-demo__title"><i class="fas fa-bomb" aria-hidden="true"></i> Demo 3 · How many schedules are there?</div>
  <div class="gpt-controls">
    <label>Jobs <i>n</i> <input type="range" data-range="n" min="2" max="50" value="10"> <output data-out="n"></output></label>
    <label>Machines <i>m</i> <input type="range" data-range="m" min="1" max="20" value="10"> <output data-out="m"></output></label>
  </div>
  <div class="gpt-buttons">
    <span class="gpt-note">Presets:</span>
    <button type="button" class="gpt-chip" data-preset="3,3">Our 3 × 3 example</button>
    <button type="button" class="gpt-chip" data-preset="10,10">FT10 benchmark (10 × 10)</button>
    <button type="button" class="gpt-chip" data-preset="50,20">A real workshop (50 × 20)</button>
  </div>
  <p class="gpt-big" data-count></p>
  <div class="jss-scale" data-scale></div>
  <p data-time></p>
</div>

<p>The famous <b>FT10</b> instance, with just 10 jobs and 10 machines, was published in 1963, and its optimal schedule was only <b>proven</b> in 1989, 26 years later. Job shop scheduling is <b>NP-hard</b>: no known method finds optimal schedules quickly for large instances. In practice we use <b>heuristics</b>: fast methods that find good, though not always optimal, schedules.</p>

<h2 id="rules">5. Dispatching Rules: Simple, Fast Decisions</h2>

<p>The most widely used heuristics in real factories are <b>dispatching rules</b>. Instead of planning the whole schedule, they build it one small decision at a time, using a <b>candidate pool</b>:</p>
<ol class="gpt-points">
  <li>The pool holds every operation that is <b>waiting at an idle machine</b>, across <b>all</b> idle machines.</li>
  <li>The rule gives every candidate a <b>priority</b> value. The candidate with the best (smallest) value starts on its machine.</li>
  <li>The pool is updated: that machine is now busy, so its other waiting operations <b>leave the pool</b> (they stay in its queue). Repeat while the pool is not empty.</li>
  <li>When the pool is empty, the clock jumps to the next time an operation finishes. That machine becomes idle, so its queue <b>joins the pool</b>, and the job that just finished an operation joins the queue of its next machine.</li>
</ol>

<div class="gpt-cases jss-table jss-rules-table">
  <table>
    <thead><tr><th>Rule</th><th>Picks the job with…</th><th>Priority (smaller = first)</th><th>Idea</th></tr></thead>
    <tbody>
      <tr><td><b>FIFO</b></td><td>the earliest arrival in the queue</td><td>time it joined the queue</td><td>First come, first served: fair and simple.</td></tr>
      <tr><td><b>SPT</b></td><td>the shortest processing time</td><td>PT</td><td>Quick jobs first: many jobs leave the queue fast.</td></tr>
      <tr><td><b>LPT</b></td><td>the longest processing time</td><td>−PT</td><td>Big jobs first (usually a poor idea, as you will see).</td></tr>
      <tr><td><b>EDD</b></td><td>the earliest due date</td><td>due date</td><td>Most urgent job first.</td></tr>
      <tr><td><b>MWKR</b></td><td>the most work remaining</td><td>−(work remaining)</td><td>Jobs with a long way to go start early.</td></tr>
      <tr><td><b>PT+WINQ</b></td><td>short time here and a quiet next machine</td><td>PT + WINQ</td><td>Look ahead: WINQ is the work already waiting in the queue of the job's next machine.</td></tr>
    </tbody>
  </table>
</div>

<p>Watch the rules at work on a small problem: 4 jobs and 3 machines, each job visiting every machine in its own order. Use <b>Next Decision Point</b> to move to the next moment a decision is needed and see the candidate pool, then <b>Make Decision</b> to let the rule choose and see how the pool and the shop change.</p>

<div class="gpt-demo" data-demo="rules" data-code="jss2_dispatching_rules.py">
  <div class="gpt-demo__title"><i class="fas fa-list-ol" aria-hidden="true"></i> Demo 4 · Dispatching rules, decision by decision</div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="jss-instance" data-instance="rules"></div>
      <div class="gpt-controls"><span class="gpt-toggle" data-rule-chips></span></div>
      <div class="gpt-buttons">
        <button type="button" class="btn-action" data-act="prev">◀ Back</button>
        <button type="button" class="btn-action btn-action--primary" data-act="point">Next Decision Point ▶</button>
        <button type="button" class="btn-action btn-action--primary" data-act="decide">Make Decision ✓</button>
        <button type="button" class="btn-action" data-act="play">Play</button>
        <button type="button" class="btn-action" data-act="end">Skip to end</button>
      </div>
      <p class="gpt-note" data-status></p>
      <p class="gpt-explain gpt-explain--box" data-explain aria-live="polite"></p>
      <p class="jss-after" data-after></p>
      <p class="gpt-note"><b>Compare all six rules on this problem</b> (best value in each column in green):</p>
      <div class="gpt-cases jss-table"><table data-compare></table></div>
    </div>
    <div class="demo-col">
      <div data-pool-wrap>
        <p class="jss-poolhead"><i class="fas fa-layer-group" aria-hidden="true"></i> Candidate pool at this decision</p>
        <div class="gpt-cases jss-table"><table data-pool></table></div>
      </div>
      <p class="gpt-note"><b>Machines and queues</b> (highlighted chips are in the pool):</p>
      <div class="jss-queues" data-queues></div>
      <svg class="jss-gantt" role="img" aria-label="Gantt chart built by the rule"></svg>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b> look at the comparison table. <b>MWKR</b> gives the shortest makespan (18): starting the jobs with the most work left first means no job is left far behind. <b>SPT</b> gives the lowest total flowtime but the <i>longest</i> makespan (24), and <b>EDD</b> gives the least tardiness. No rule is best for every objective, and a rule that wins on one problem may lose on another.
</div>

<h2 id="dynamic">6. Dynamic Job Shop Scheduling</h2>

<p>So far every job was known at time 0. Real shops are not like that: <b>new jobs keep arriving</b>, and we do not know what they will be or when. Other things go wrong too: machines break down, urgent orders jump in, processing takes longer than planned. This is <b>dynamic job shop scheduling (DJSS)</b>.</p>

<div class="gpt-split gpt-split--text">
  <div>
    <p>A perfect plan made in the morning is out of date by lunchtime. Re-optimising the whole schedule after every event is too slow when decisions are needed in seconds. This is where dispatching rules shine: they need only the <b>current state</b> of the shop, and they decide <b>instantly</b>, every time a machine becomes free.</p>
    <p>Because the future is uncertain, we judge a rule by its <b>long-run average</b> performance over many jobs, measured by <b>simulation</b>, rather than by one schedule.</p>
  </div>
  <div class="gpt-callout">
    <b>In this simulation:</b> 5 machines. Each new job visits 2 to 5 different machines in a random order, with processing times from 1 to 9. Jobs arrive at random times, at a rate that keeps the machines busy for the chosen share of time (the <b>utilisation</b>). Each job is due at its arrival time plus 3 × its total processing time.
  </div>
</div>

<div class="gpt-demo" data-demo="dynamic" data-code="jss3_dynamic_job_shop.py">
  <div class="gpt-demo__title"><i class="fas fa-industry" aria-hidden="true"></i> Demo 5 · A live dynamic job shop</div>
  <div class="gpt-controls">
    <label>Rule <select data-rule></select></label>
    <label>Utilisation <input type="range" data-range="util" min="0.5" max="0.98" step="0.01" value="0.85"> <output data-out="util"></output></label>
    <label>Speed <input type="range" data-range="speed" min="1" max="40" value="8"> <output data-out="speed"></output></label>
  </div>
  <div class="gpt-buttons">
    <button type="button" class="btn-action btn-action--primary" data-act="run">Run</button>
    <button type="button" class="btn-action" data-act="point">Next Decision Point</button>
    <button type="button" class="btn-action" data-act="decide">Make Decision</button>
    <button type="button" class="btn-action" data-act="reset">Reset</button>
    <button type="button" class="btn-action" data-act="break"><i class="fas fa-tools" aria-hidden="true"></i> Break a machine</button>
    <button type="button" class="btn-action" data-act="rush"><i class="fas fa-bolt" aria-hidden="true"></i> Add a rush job</button>
  </div>
  <div class="demo-cols">
    <div class="demo-col">
      <div class="jss-shop" data-shop></div>
      <div class="jss-side">
        <div class="jss-kpis" data-kpis></div>
        <div><p class="gpt-note">Jobs in the shop over time</p>
        <svg class="jss-spark" data-spark role="img" aria-label="Jobs in the shop over time"></svg></div>
      </div>
      <p class="gpt-note">The last 60 time units (hatched = machine broken down):</p>
      <svg class="jss-gantt" data-gantt role="img" aria-label="Rolling Gantt chart"></svg>
    </div>
    <div class="demo-col">
      <div class="jss-poolbox">
        <p class="jss-poolhead"><i class="fas fa-layer-group" aria-hidden="true"></i> Candidate pool</p>
        <p class="gpt-note" data-poolnow></p>
        <p class="gpt-note" data-pool-cap></p>
        <div class="gpt-cases jss-table"><table data-pool></table></div>
      </div>
      <p class="jss-poolhead"><i class="fas fa-truck-loading" aria-hidden="true"></i> Recently arrived jobs <span class="gpt-note">(newest first; faded = done, outlined = current operation)</span></p>
      <div class="jss-arrivals" data-arrivals></div>
      <p class="gpt-note"><b>Latest decisions</b> (newest first):</p>
      <ol class="jss-log" data-log></ol>
    </div>
  </div>
</div>

<div class="gpt-try">
  <b>Try this:</b>
  <ul>
    <li>Push <b>utilisation</b> to 0.95 with <b>FIFO</b>: queues grow long and jobs wait. Switch to <b>SPT</b> while it runs and watch the queues shrink.</li>
    <li>Pause, then alternate <b>Next Decision Point</b> and <b>Make Decision</b>. The <b>candidate pool</b> fills when a machine becomes idle or a job arrives at an idle machine, and empties as the rule starts operations.</li>
    <li>Click <b>Break a machine</b>: jobs pile up in front of it, its queue stays out of the pool until it is repaired, and the effect spreads to other machines afterwards.</li>
    <li>Add a <b>rush job</b> under <b>EDD</b>, then under <b>SPT</b>. Which one gets it out on time?</li>
  </ul>
</div>

<h2 id="compare">7. Which Rule Is Best?</h2>

<p>To compare rules fairly, we simulate each one on <b>exactly the same</b> stream of random jobs, many times over, and average the results. The first 500 jobs are ignored as a <b>warm-up</b>, because the shop starts empty, and the next 2,000 jobs are measured.</p>

<div class="gpt-demo" data-demo="compare" data-code="jss3_dynamic_job_shop.py">
  <div class="gpt-demo__title"><i class="fas fa-chart-bar" aria-hidden="true"></i> Demo 6 · Compare rules by simulation</div>
  <div class="gpt-controls">
    <label>Utilisation <input type="range" data-range="util" min="0.6" max="0.95" step="0.05" value="0.95"> <output data-out="util"></output></label>
    <label>Due-date allowance <input type="range" data-range="due" min="1.5" max="6" step="0.5" value="4"> <output data-out="due"></output> × total processing time</label>
  </div>
  <div class="gpt-buttons">
    <span class="gpt-note">Scenarios:</span>
    <button type="button" class="gpt-chip" data-preset="0.95,4">Busy shop</button>
    <button type="button" class="gpt-chip" data-preset="0.7,5">Quiet shop, relaxed due dates</button>
    <button type="button" class="btn-action btn-action--primary" data-act="run">Run 10 simulations per rule</button>
    <span class="gpt-note" data-progress></span>
  </div>
  <div class="jss-bars" data-bars></div>
  <p data-verdict></p>
</div>

<p>Three lessons stand out:</p>
<ul class="gpt-points">
  <li><b>The objective matters.</b> SPT and PT+WINQ give short <i>average</i> flowtime, but their <i>maximum</i> flowtime is the worst: long jobs can be overtaken again and again and wait a very long time. FIFO and EDD treat long jobs more fairly.</li>
  <li><b>The situation matters.</b> In a quiet shop with relaxed due dates, EDD gives the lowest average tardiness. In a busy shop, PT+WINQ does, and EDD falls well behind.</li>
  <li><b>Combining information helps.</b> PT+WINQ, which adds a look at the next machine to SPT, beats each simple rule on average flowtime.</li>
</ul>

<p>So which rule should a factory use? Designing a good rule for each shop and objective by hand takes experts a lot of trial and error. This is exactly where <b>genetic programming</b> helps: it can <b>evolve</b> new priority formulas, built from features such as PT, WINQ and due dates, and test them by simulation, as in Demo 6. Evolved rules often outperform the best manual rules. Learn how GP works in my <a href="/tutorials/gp-tutorial/">interactive GP tutorial</a>, and see my research on <a href="/research/genetic-programming/">Genetic Programming for Real-time Optimisation and Decision-Making</a>.</p>

<h2 id="quiz">8. Check Your Understanding</h2>

<div class="gpt-quiz" data-demo="quiz">
  <div class="gpt-q" data-q>
    <p><b>1.</b> What makes a <i>job shop</i> different from a production line where every product visits the machines in the same order?</p>
    <button type="button" class="gpt-chip" data-why="Both kinds of shop can have several machines; the difference is the routes.">It has more machines</button>
    <button type="button" class="gpt-chip" data-correct data-why="Each job has its own route through the machines, so jobs cross paths and compete for machines in different orders.">Each job has its own route through the machines</button>
    <button type="button" class="gpt-chip" data-why="In the classic job shop, operations are not interrupted once started.">Jobs can be interrupted at any time</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>2.</b> In Demo 1, an operation starts at max(time the job is free, time the machine is free). Why the maximum?</p>
    <button type="button" class="gpt-chip" data-correct data-why="Both must be ready: the job must have finished its previous operation (route order), and the machine must have finished its previous job (one job at a time).">Because both the job and the machine must be free</button>
    <button type="button" class="gpt-chip" data-why="Starting as late as possible would waste time; the rule starts the operation as early as both constraints allow.">To start operations as late as possible</button>
    <button type="button" class="gpt-chip" data-why="Due dates do not affect when an operation can start; they only affect how we score the schedule.">Because of the due date</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>3.</b> A schedule finishes all jobs early (small makespan) but several jobs miss their due dates. Is it a good schedule?</p>
    <button type="button" class="gpt-chip" data-why="Demo 2 showed that the schedule with the best makespan is not the best for tardiness.">Yes: the smallest makespan is always best</button>
    <button type="button" class="gpt-chip" data-correct data-why="It depends on the objective. If keeping due dates matters most, a schedule with slightly longer makespan but less tardiness is better, as in Demo 2.">It depends on which objective matters</button>
    <button type="button" class="gpt-chip" data-why="Missing a due date does not make a schedule infeasible; it just scores worse on tardiness.">No: it is infeasible</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>4.</b> Why are dispatching rules popular for <i>dynamic</i> job shops?</p>
    <button type="button" class="gpt-chip" data-why="Rules are heuristics: they are usually good, not guaranteed optimal.">They always find the optimal schedule</button>
    <button type="button" class="gpt-chip" data-correct data-why="Future jobs are unknown, so a full plan soon goes out of date. A rule only needs the current state and decides instantly whenever a machine becomes free.">They decide instantly using only the current state of the shop</button>
    <button type="button" class="gpt-chip" data-why="Rules work with whatever jobs are waiting now; they do not need future arrivals.">They know which jobs will arrive in the future</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
  <div class="gpt-q" data-q>
    <p><b>5.</b> SPT gives a short <i>average</i> flowtime. What is its main weakness?</p>
    <button type="button" class="gpt-chip" data-why="SPT finishes many short jobs quickly; average flowtime is its strength.">Most jobs wait a long time</button>
    <button type="button" class="gpt-chip" data-correct data-why="Long jobs keep being overtaken by shorter ones, so a few of them wait a very long time: SPT has a large maximum flowtime (Demo 6).">Long jobs can wait a very long time</button>
    <button type="button" class="gpt-chip" data-why="SPT uses only the processing time, which is known when the job is in the queue.">It needs to know the future</button>
    <p class="gpt-feedback" data-feedback aria-live="polite"></p>
  </div>
</div>

<h2 id="next">Where to Go Next</h2>

<ul class="gpt-points">
  <li><b>Learn genetic programming:</b> my <a href="/tutorials/gp-tutorial/">interactive GP tutorial</a> shows how evolution can design programs, including scheduling rules.</li>
  <li><b>Learn rules automatically:</b> the <a href="/tutorials/gp-jss-tutorial/">Genetic Programming for Job Shop Scheduling tutorial</a> shows how GP evolves dispatching rules that beat the classic ones.</li>
  <li><b>Make the rules explainable:</b> the <a href="/tutorials/xgp-tutorial/">Explainable AI by Genetic Programming tutorial</a> shows how GP keeps evolved rules small, simple and readable.</li>
  <li><b>Learning and optimisation:</b> <a href="/tutorials/emlco-tutorial/">Evolutionary Computation Meets Machine Learning for Combinatorial Optimisation</a> surveys how learning improves scheduling, routing and other combinatorial problems.</li>
  <li><b>Explore my code:</b> <a href="https://github.com/meiyi1986/GPJSS">GPJSS</a> is a Java framework for evolving dispatching rules for dynamic job shop scheduling with GP. See all my <a href="/resources/">resources</a>.</li>
  <li><b>Go deeper:</b> our book <a href="https://doi.org/10.1007/978-981-16-4859-5">Genetic Programming for Production Scheduling</a> (Springer, 2021) covers dynamic job shop scheduling and learning scheduling heuristics in depth.</li>
  <li><b>Classic reading:</b> <i>Scheduling: Theory, Algorithms, and Systems</i> by Michael Pinedo, the standard textbook on scheduling.</li>
</ul>

<nav class="action-row" aria-label="More">
  <a class="btn-action btn-action--primary" href="/tutorials/gp-tutorial/"><i class="fas fa-graduation-cap" aria-hidden="true"></i> GP tutorial <i class="fas fa-arrow-right" aria-hidden="true"></i></a>
  <a class="btn-action" href="/research/genetic-programming/"><i class="fas fa-bolt" aria-hidden="true"></i> GP research theme</a>
  <a class="btn-action" href="/resources/"><i class="fas fa-toolbox" aria-hidden="true"></i> Resources</a>
</nav>

<script src="/assets/js/tutorial-common.js?v={{ site.time | date: '%s' }}" defer></script>
<script src="/assets/js/jss-tutorial.js?v={{ site.time | date: '%s' }}" defer></script>
