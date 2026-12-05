"""
Demos 5 and 6: Simulating a dynamic job shop
============================================

From the interactive tutorial "Job Shop Scheduling: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/jss-tutorial/

In a DYNAMIC job shop, jobs keep arriving at random times and nobody knows
the future. A full plan would soon be out of date, so a dispatching rule makes
each decision on the spot. After every event, the candidate pool holds the
operations waiting at idle machines; the rule picks the best candidate, its
machine becomes busy (its other waiting operations leave the pool), and this
repeats until the pool is empty.

The simulated shop (the same set-up as the browser demos):
  * 5 machines
  * each job visits 2 to 5 different machines, in a random order
  * processing times are whole numbers from 1 to 9
  * jobs arrive at random (exponential gaps between arrivals), at a rate that
    keeps the machines busy for the chosen share of time (the utilisation)
  * due date = arrival time + allowance x total processing time

This is a discrete-event simulation: the clock jumps from one event (a job
arriving, an operation finishing) to the next. Rules are judged by their
long-run averages, ignoring a warm-up period while the empty shop fills up.

Run it with Python 3.8 or newer (no extra packages needed):

    python jss3_dynamic_job_shop.py --rule SPT --trace       # watch decisions
    python jss3_dynamic_job_shop.py --compare                # Demo 6: all rules
    python jss3_dynamic_job_shop.py --compare --utilisation 0.7 --allowance 5

The numbers differ slightly from the browser (different random numbers), but
the conclusions are the same.
"""

import argparse
import math
import random

NUM_MACHINES = 5
MIN_OPS = 2
MAX_PT = 9

# Priority functions: smaller value = processed first. f describes a waiting job.
RULES = {
    "FIFO":    lambda f: f["queue_time"],
    "SPT":     lambda f: f["pt"],
    "LPT":     lambda f: -f["pt"],
    "EDD":     lambda f: f["due"],
    "MWKR":    lambda f: -f["work_left"],
    "PT+WINQ": lambda f: f["pt"] + f["winq"],
}


class Job:
    def __init__(self, job_id, arrival, route, allowance):
        self.id = job_id
        self.arrival = arrival
        self.route = route                    # list of (machine, processing time)
        self.next = 0                         # index of the next operation
        self.due = arrival + allowance * sum(p for _, p in route)
        self.completion = None

    def pt(self):
        return self.route[self.next][1]

    def machine(self):
        return self.route[self.next][0]


def arrival_rate(utilisation):
    """Jobs per time unit so that machines are busy `utilisation` of the time.
    Expected work per job = E[number of operations] x E[processing time],
    shared between all machines."""
    mean_ops = (MIN_OPS + NUM_MACHINES) / 2
    mean_pt = (1 + MAX_PT) / 2
    return utilisation * NUM_MACHINES / (mean_ops * mean_pt)


def new_job(rng, job_id, now, allowance):
    k = rng.randint(MIN_OPS, NUM_MACHINES)
    machines = rng.sample(range(NUM_MACHINES), k)        # k different machines, random order
    route = [(m, rng.randint(1, MAX_PT)) for m in machines]
    return Job(job_id, now, route, allowance)


def simulate(rule_name, seed=1, utilisation=0.85, allowance=3.0, warmup=500, jobs=2000, trace=0):
    """Simulate the shop with one rule. Returns statistics over the measured jobs
    (the `jobs` jobs that arrive after the first `warmup` jobs)."""
    rng = random.Random(seed)
    rule = RULES[rule_name]
    rate = arrival_rate(utilisation)
    total = warmup + jobs

    queues = [[] for _ in range(NUM_MACHINES)]   # waiting (job, time joined)
    queue_work = [0] * NUM_MACHINES              # total processing time waiting at each machine
    busy = [None] * NUM_MACHINES                 # job being processed, or None
    finish = [math.inf] * NUM_MACHINES           # when the current operation ends
    all_jobs = []
    next_arrival = rng.expovariate(rate)
    finished = 0
    decisions = 0

    def enqueue(job, now):
        m = job.machine()
        queues[m].append((job, now))
        queue_work[m] += job.pt()

    def dispatch_pool(now):
        """Candidate pool = operations waiting at idle machines. Keep starting the
        best candidate (smallest priority) until the pool is empty."""
        nonlocal decisions
        while True:
            pool = [(job, joined, m) for m in range(NUM_MACHINES) if busy[m] is None for job, joined in queues[m]]
            if not pool:
                return
            scored = []
            for job, joined, m in pool:
                k = job.next
                nxt = job.route[k + 1][0] if k + 1 < len(job.route) else None
                f = {"pt": job.pt(), "due": job.due, "queue_time": joined,
                     "work_left": sum(p for _, p in job.route[k:]),
                     "winq": queue_work[nxt] if nxt is not None else 0}
                scored.append((rule(f), job.id, job, m))
            _, _, chosen, m = min(scored, key=lambda s: (s[0], s[1]))   # ties: earlier job
            queues[m] = [e for e in queues[m] if e[0] is not chosen]
            queue_work[m] -= chosen.pt()
            busy[m] = chosen
            finish[m] = now + chosen.pt()
            decisions += 1
            if decisions <= trace:
                cands = ", ".join(f"J{j.id + 1}@M{mm + 1} ({p:g})" for p, _, j, mm in scored)
                print(f"t = {now:7.2f}: pool (priority): {cands}. {rule_name} picks J{chosen.id + 1} on M{m + 1}.")

    while finished < total:
        m_next = min(range(NUM_MACHINES), key=lambda m: finish[m])
        if len(all_jobs) < total and next_arrival <= finish[m_next]:
            # Event: a new job arrives and joins the queue of its first machine
            now = next_arrival
            job = new_job(rng, len(all_jobs), now, allowance)
            all_jobs.append(job)
            next_arrival = now + rng.expovariate(rate)
            enqueue(job, now)
            dispatch_pool(now)
        else:
            # Event: machine m_next finishes its operation
            now = finish[m_next]
            job = busy[m_next]
            busy[m_next] = None
            finish[m_next] = math.inf
            job.next += 1
            if job.next == len(job.route):
                job.completion = now
                finished += 1
            else:
                enqueue(job, now)
            dispatch_pool(now)

    measured = all_jobs[warmup:]
    flow = [j.completion - j.arrival for j in measured]
    tard = [max(0.0, j.completion - j.due) for j in measured]
    return {"mean_flowtime": sum(flow) / len(flow),
            "mean_tardiness": sum(tard) / len(tard),
            "max_flowtime": max(flow),
            "late_share": sum(t > 0 for t in tard) / len(tard)}


def compare(args):
    print(f"Utilisation {args.utilisation}, due-date allowance {args.allowance}, "
          f"{args.runs} runs per rule, {args.warmup} warm-up + {args.jobs} measured jobs each.")
    print("Every rule sees exactly the same jobs in run i (same random seed).\n")
    keys = [("mean_flowtime", "mean flow"), ("mean_tardiness", "mean tard"), ("max_flowtime", "max flow")]
    results = {}
    for name in RULES:
        runs = [simulate(name, seed=s, utilisation=args.utilisation, allowance=args.allowance,
                         warmup=args.warmup, jobs=args.jobs) for s in range(1, args.runs + 1)]
        results[name] = {k: sum(r[k] for r in runs) / len(runs) for k, _ in keys}
        print(f"  simulated {name}")
    print(f"\n{'rule':<8}" + "".join(f"{label:>12}" for _, label in keys))
    best = {k: min(r[k] for r in results.values()) for k, _ in keys}
    for name, r in results.items():
        print(f"{name:<8}" + "".join(f"{r[k]:>11.1f}{'*' if r[k] == best[k] else ' '}" for k, _ in keys))
    print("* = best (lowest) in that column.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Dynamic job shop simulation with dispatching rules")
    parser.add_argument("--rule", choices=RULES, default="SPT", help="rule for a single run (default: SPT)")
    parser.add_argument("--compare", action="store_true", help="compare all rules (Demo 6)")
    parser.add_argument("--utilisation", type=float, default=0.95, help="share of time machines are busy (default: 0.95)")
    parser.add_argument("--allowance", type=float, default=4.0, help="due date = arrival + allowance x work (default: 4)")
    parser.add_argument("--runs", type=int, default=5, help="runs per rule when comparing (default: 5)")
    parser.add_argument("--warmup", type=int, default=500, help="jobs ignored at the start (default: 500)")
    parser.add_argument("--jobs", type=int, default=2000, help="jobs measured after the warm-up (default: 2000)")
    parser.add_argument("--seed", type=int, default=1, help="random seed for a single run")
    parser.add_argument("--trace", action="store_true", help="print the first 20 decisions")
    args = parser.parse_args()

    if args.compare:
        compare(args)
    else:
        stats = simulate(args.rule, seed=args.seed, utilisation=args.utilisation, allowance=args.allowance,
                         warmup=args.warmup, jobs=args.jobs, trace=20 if args.trace else 0)
        print(f"\n{args.rule} at utilisation {args.utilisation}:")
        print(f"  mean flowtime   {stats['mean_flowtime']:.1f}")
        print(f"  mean tardiness  {stats['mean_tardiness']:.1f}")
        print(f"  max flowtime    {stats['max_flowtime']:.1f}")
        print(f"  late jobs       {stats['late_share']:.0%}")
