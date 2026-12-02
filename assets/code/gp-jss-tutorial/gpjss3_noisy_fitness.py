"""
Demo 3: Fitness from simulation is noisy
========================================

From the interactive tutorial "Genetic Programming for Job Shop Scheduling"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-jss-tutorial/

A rule's fitness is measured by simulation, and every simulation is one random
sample of job arrivals. This script runs two rules on 30 instances (random seeds)
and asks: if a fitness evaluation used only k replications per rule, how often
would it rank the two rules the same way as all 30 replications do?

  * with COMMON RANDOM NUMBERS both rules are evaluated on the same instances;
  * without, they are evaluated on different instances, which adds noise.

Run it with Python 3.8 or newer (no extra packages needed):

    python gpjss3_noisy_fitness.py
    python gpjss3_noisy_fitness.py --jobs 2000 --no-crn

Caveat: any conclusion drawn from this script's output comes from a small,
simplified simulation set-up and a few runs. It may not hold for other shop
configurations, objectives, terminal sets or GP parameter settings.
"""

import argparse
import math
import random

# ======================================================= the dynamic job shop
# 6 machines; each job visits 2-6 different machines in a random order;
# processing times 1-49; Poisson arrivals at the rate that keeps machines busy
# for the chosen share of time (utilisation); weights 1, 2, 4 (20%, 60%, 20%);
# due date = arrival + 4 x total processing time.
MACHINES, MIN_OPS, MAX_OPS, MAX_PT, ALLOWANCE = 6, 2, 6, 49, 4


def arrival_rate(util):
    mean_ops, mean_pt = (MIN_OPS + MAX_OPS) / 2, (1 + MAX_PT) / 2
    return util * MACHINES / (mean_ops * mean_pt)


class Job:
    def __init__(self, rng, job_id, now):
        k = rng.randint(MIN_OPS, MAX_OPS)
        machines = rng.sample(range(MACHINES), k)
        self.route = [(m, rng.randint(1, MAX_PT)) for m in machines]
        self.id, self.arrival, self.next = job_id, now, 0
        self.left = sum(p for _, p in self.route)               # work remaining
        u = rng.random()
        self.weight = 1 if u < 0.2 else 2 if u < 0.8 else 4
        self.due = now + ALLOWANCE * self.left
        self.completion = None


def simulate(rule, seed=1, util=0.95, warm=200, jobs=1000):
    """Run the shop with a dispatching rule: a function of a dict of terminals
    returning a priority (smaller = first). The jobs depend only on the seed,
    so all rules see the same jobs (common random numbers). Statistics cover
    the `jobs` jobs after the first `warm` (warm-up) jobs."""
    rng = random.Random(seed)
    rate, total = arrival_rate(util), warm + jobs
    queues = [[] for _ in range(MACHINES)]          # waiting (job, time joined)
    qwork = [0] * MACHINES                          # total work waiting at each machine
    busy = [None] * MACHINES
    ends = [math.inf] * MACHINES
    all_jobs, next_arrival, measured_done = [], rng.expovariate(rate), 0

    def enqueue(job, now):
        m, p = job.route[job.next]
        queues[m].append((job, now))
        qwork[m] += p

    def terminals(job, joined, now):
        k = job.next
        nxt = job.route[k + 1] if k + 1 < len(job.route) else None
        return {"PT": job.route[k][1], "NPT": nxt[1] if nxt else 0, "OWT": now - joined,
                "WKR": job.left, "NOR": len(job.route) - k, "W": job.weight,
                "TIS": now - job.arrival, "rDD": job.due - now,
                "WINQ": qwork[nxt[0]] if nxt else 0, "NINQ": len(queues[nxt[0]]) if nxt else 0}

    def dispatch(now):
        # Candidate pool = operations waiting at idle machines. Start the one
        # with the smallest priority (its machine becomes busy); repeat.
        while True:
            best = None
            for m in range(MACHINES):
                if busy[m] is None:
                    for i, (job, joined) in enumerate(queues[m]):
                        v = rule(terminals(job, joined, now))
                        if v != v:
                            v = math.inf                    # NaN counts as worst
                        if best is None or (v, job.id) < (best[0], best[3].id):
                            best = (v, m, i, job)
            if best is None:
                return
            _, m, i, job = best
            queues[m].pop(i)
            p = job.route[job.next][1]
            qwork[m] -= p
            busy[m], ends[m] = job, now + p

    while measured_done < jobs:
        m_next = min(range(MACHINES), key=lambda m: ends[m])
        if len(all_jobs) < total and next_arrival <= ends[m_next]:
            now = next_arrival
            job = Job(rng, len(all_jobs), now)
            all_jobs.append(job)
            next_arrival = now + rng.expovariate(rate)
            enqueue(job, now)
        else:
            now = ends[m_next]
            job = busy[m_next]
            busy[m_next], ends[m_next] = None, math.inf
            job.left -= job.route[job.next][1]
            job.next += 1
            if job.next == len(job.route):
                job.completion = now
                if warm <= job.id < total:
                    measured_done += 1
            else:
                enqueue(job, now)
        dispatch(now)

    measured = all_jobs[warm:total]
    flow = [j.completion - j.arrival for j in measured]
    wt = [j.weight * max(0, j.completion - j.due) for j in measured]
    return {"mean_flowtime": sum(flow) / len(flow), "mean_weighted_tardiness": sum(wt) / len(wt)}


# ================================================ rules as trees, and a parser
# A rule is a tree: ("+", left, right), a terminal name such as "PT", or a number.
TERMINALS = ["PT", "NPT", "OWT", "WKR", "NOR", "W", "TIS", "rDD", "WINQ", "NINQ"]
FUNCS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
         "/": lambda a, b: 1.0 if abs(b) < 1e-9 else a / b,      # protected division
         "max": max, "min": min}


def evaluate(tree, t):
    if isinstance(tree, str):
        return t[tree]
    if not isinstance(tree, tuple):
        return tree
    return FUNCS[tree[0]](evaluate(tree[1], t), evaluate(tree[2], t))


def as_rule(tree):
    return lambda t: evaluate(tree, t)


def show(tree):
    if not isinstance(tree, tuple):
        return str(tree)
    if tree[0] in ("max", "min"):
        return f"{tree[0]}({show(tree[1])}, {show(tree[2])})"
    return f"({show(tree[1])} {tree[0]} {show(tree[2])})"


def parse(text):
    """Parse a rule such as '2*PT + WINQ + NPT' or 'max(PT, NPT) / W'."""
    import re
    tokens = re.findall(r"\d+\.?\d*|[A-Za-z]+|[()+\-*/,]", text)
    pos = 0

    def peek():
        return tokens[pos] if pos < len(tokens) else None

    def take(expected=None):
        nonlocal pos
        tok = peek()
        if expected and tok != expected:
            raise ValueError(f"expected {expected!r}, found {tok!r}")
        pos += 1
        return tok

    def expr():
        node = term()
        while peek() in ("+", "-"):
            node = (take(), node, term())
        return node

    def term():
        node = factor()
        while peek() in ("*", "/"):
            node = (take(), node, factor())
        return node

    def factor():
        tok = take()
        if tok == "(":
            node = expr()
            take(")")
            return node
        if tok == "-":
            return ("-", 0, factor())
        if tok in ("max", "min"):
            take("(")
            a = expr()
            take(",")
            b = expr()
            take(")")
            return (tok, a, b)
        if tok in TERMINALS:
            return tok
        try:
            return float(tok)
        except (TypeError, ValueError):
            raise ValueError(f"unknown name {tok!r}; use {', '.join(TERMINALS)}, numbers, + - * /, max, min")

    tree = expr()
    if pos != len(tokens):
        raise ValueError(f"unexpected {peek()!r}")
    return tree


MANUAL = {
    "FIFO": "-OWT", "SPT": "PT", "LWKR": "WKR", "WSPT": "PT / W", "EDD": "rDD",
    "PT+WINQ": "PT + WINQ", "2PT+WINQ+NPT": "2*PT + WINQ + NPT",
}


def agreement(a, b, k, crn, trials=2000, seed=99):
    """Share of random k-simulation evaluations that agree with the 30-simulation verdict."""
    rng, n = random.Random(seed), len(a)
    truth = sum(a) < sum(b)
    agree = 0
    for _ in range(trials):
        ia = [rng.randrange(n) for _ in range(k)]
        ib = ia if crn else [rng.randrange(n) for _ in range(k)]
        agree += (sum(a[i] for i in ia) < sum(b[i] for i in ib)) == truth
    return agree / trials


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="How noisy is simulation-based fitness?")
    parser.add_argument("--a", default="2PT+WINQ+NPT", choices=MANUAL)
    parser.add_argument("--b", default="PT+WINQ", choices=MANUAL)
    parser.add_argument("--jobs", type=int, default=500, help="jobs per simulation (default 500)")
    parser.add_argument("--no-crn", action="store_true", help="give the two rules different jobs")
    args = parser.parse_args()

    crn = not args.no_crn
    ra, rb = as_rule(parse(MANUAL[args.a])), as_rule(parse(MANUAL[args.b]))
    a = [simulate(ra, s, 0.95, 100, args.jobs)["mean_flowtime"] for s in range(1, 31)]
    b = [simulate(rb, s if crn else s + 5000, 0.95, 100, args.jobs)["mean_flowtime"] for s in range(1, 31)]
    print(f"Mean flowtime over 30 simulations of {args.jobs} jobs (utilisation 0.95, {'same' if crn else 'different'} jobs):")
    print(f"  A = {args.a}: {sum(a) / 30:.1f}    B = {args.b}: {sum(b) / 30:.1f}")
    if crn:
        print(f"  A beats B on {sum(x < y for x, y in zip(a, b))} of the 30 instances")
    for k in (1, 2, 5, 10):
        print(f"  with {k:2d} simulation(s) per rule, the evaluation agrees with the 30-run verdict {agreement(a, b, k, crn):.0%} of the time")
