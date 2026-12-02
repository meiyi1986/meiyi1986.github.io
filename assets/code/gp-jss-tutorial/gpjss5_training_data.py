"""
Demo 5: Train here, test there - choosing the training simulations
==================================================================

From the interactive tutorial "Genetic Programming for Job Shop Scheduling"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-jss-tutorial/

In GPHH the "training data" are the simulations used to compute fitness. This
script evolves a dispatching rule (mean flowtime) under one TRAINING DESIGN and
evaluates it on 10 unseen test instances at utilisation 0.80, 0.85, 0.90, 0.95
and 0.97.

Training designs:
  fixed    a fixed training instance (same seed every generation), utilisation 0.95
  rot95    seed rotation (new training instance every generation), utilisation 0.95
  rot85    seed rotation, utilisation 0.85
  mixed    seed rotation, two scenarios (utilisation 0.85 and 0.95)
  short95  seed rotation, short simulation runs (200 jobs), utilisation 0.95

Fitness is the rule's mean flowtime normalised by that of PT+WINQ on the same
instance (averaged over scenarios), so high-utilisation scenarios do not
dominate and results are comparable. Below 1 means better than PT+WINQ.

Run it with Python 3.8 or newer (no extra packages needed). One run takes
about 1-3 minutes in Python (the browser demo is faster):

    python gpjss5_training_data.py --design rot85
    python gpjss5_training_data.py --design mixed --seed 2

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


# =========================================================== genetic programming
def random_tree(rng, terms, depth, full):
    if depth == 0 or (not full and rng.random() < 0.3):
        return rng.choice(terms)
    return (rng.choice(list(FUNCS)), random_tree(rng, terms, depth - 1, full), random_tree(rng, terms, depth - 1, full))


def size(t):
    return 1 + size(t[1]) + size(t[2]) if isinstance(t, tuple) else 1


def depth(t):
    return 1 + max(depth(t[1]), depth(t[2])) if isinstance(t, tuple) else 0


def paths(t, p=()):
    yield p
    if isinstance(t, tuple):
        yield from paths(t[1], p + (1,))
        yield from paths(t[2], p + (2,))


def get(t, p):
    for i in p:
        t = t[i]
    return t


def put(t, p, sub):
    if not p:
        return sub
    parts = list(t)
    parts[p[0]] = put(t[p[0]], p[1:], sub)
    return tuple(parts)


def pick_point(rng, t):
    """Koza's 90/10 rule: an inner node 90% of the time."""
    ps = list(paths(t))
    inner = [p for p in ps if isinstance(get(t, p), tuple)]
    return rng.choice(inner) if inner and rng.random() < 0.9 else rng.choice(ps)



DESIGNS = {
    "fixed":   dict(scenarios=[0.95], rotate=False, jobs=1000),
    "rot95":   dict(scenarios=[0.95], rotate=True, jobs=1000),
    "rot85":   dict(scenarios=[0.85], rotate=True, jobs=1000),
    "mixed":   dict(scenarios=[0.85, 0.95], rotate=True, jobs=1000),
    "short95": dict(scenarios=[0.95], rotate=True, jobs=200),
}
REFERENCE = as_rule(parse("PT + WINQ"))
TEST_UTILS = [0.80, 0.85, 0.90, 0.95, 0.97]


def evolve(design, pop_size=60, gens=25, seed=1):
    d = DESIGNS[design]
    rng = random.Random(seed)
    warm = 100 if d["jobs"] < 500 else 200
    pop = [random_tree(rng, TERMINALS, 2 + i % 3, i % 2 == 0) for i in range(pop_size)]
    ref_cache = {}

    def normalised(tree, gen):
        """Average over scenarios of (rule's mean flowtime / PT+WINQ's) on the same jobs."""
        train_seed = 1000 + gen if d["rotate"] else 1000
        total = 0.0
        for util in d["scenarios"]:
            key = (util, train_seed)
            if key not in ref_cache:
                ref_cache[key] = simulate(REFERENCE, train_seed, util, warm, d["jobs"])["mean_flowtime"]
            total += simulate(as_rule(tree), train_seed, util, warm, d["jobs"])["mean_flowtime"] / ref_cache[key]
        return total / len(d["scenarios"])

    for gen in range(gens + 1):
        scored = sorted(((normalised(t, gen), size(t), t) for t in pop), key=lambda s: (s[0], s[1]))
        print(f"  generation {gen:2d}: best training score {scored[0][0]:.3f} (size {scored[0][1]})")
        if gen == gens:
            return scored[0][2], scored[0][0]

        def tournament():
            return min(rng.sample(scored, 5), key=lambda s: (s[0], s[1]))[2]

        nxt = [scored[0][2]]
        while len(nxt) < pop_size:
            r = rng.random()
            if r < 0.8:
                a, b = tournament(), tournament()
                child = put(a, pick_point(rng, a), get(b, pick_point(rng, b)))
            elif r < 0.95:
                a = tournament()
                child = put(a, pick_point(rng, a), random_tree(rng, TERMINALS, rng.randrange(4), False))
            else:
                child = tournament()
            nxt.append(child if depth(child) <= 6 else tournament())
        pop = nxt


def test_ratio(rule, util):
    """Mean flowtime on 10 unseen test instances, normalised by PT+WINQ on the same instances."""
    a = sum(simulate(rule, 500 + s, util, 200, 2000)["mean_flowtime"] for s in range(1, 11))
    b = sum(simulate(REFERENCE, 500 + s, util, 200, 2000)["mean_flowtime"] for s in range(1, 11))
    return a / b


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="How training simulations affect generalisation")
    parser.add_argument("--design", choices=DESIGNS, default="rot95")
    parser.add_argument("--pop", type=int, default=60)
    parser.add_argument("--gens", type=int, default=25)
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    print(f"Training design: {args.design} {DESIGNS[args.design]}")
    best, train_score = evolve(args.design, args.pop, args.gens, args.seed)
    print(f"\nBest rule (size {size(best)}): {show(best)}")
    print(f"Training fitness: {train_score:.3f}  (normalised by PT+WINQ on the training instances; below 1 is better)")
    print("Test performance on unseen instances (normalised by PT+WINQ on the same instances):")
    for util in TEST_UTILS:
        print(f"  utilisation {util:.2f}: {test_ratio(as_rule(best), util):.3f}")
