"""
Demos 4 and 5: Evolve a dispatching rule with GP, then test it
==============================================================

From the interactive tutorial "Genetic Programming for Job Shop Scheduling"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-jss-tutorial/

A GP hyper-heuristic (GPHH) for dynamic job shop scheduling:

  TRAINING (offline)
    * a population of random rules (trees of terminals and functions)
    * fitness = mean flowtime (or mean weighted tardiness) in a simulation of
      200 warm-up + 1,000 measured jobs, with seed rotation (a new training
      instance every generation)
    * ramped half-and-half initialisation, tournament selection (size 5),
      80% subtree crossover, 15% subtree mutation, 5% reproduction,
      elitism of 1, maximum tree depth 6
  TEST
    * the best rule and the manual rules are evaluated on 10 UNSEEN test
      instances (new random seeds) at utilisation 0.85 and 0.95

Run it with Python 3.8 or newer (no extra packages needed). The default run
takes about a minute and a half in Python (the browser demo is faster):

    python gpjss4_gphh.py
    python gpjss4_gphh.py --objective mean_weighted_tardiness --pop 60 --gens 25
    python gpjss4_gphh.py --terminals PT NPT WINQ NOR      # a smaller terminal set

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


def evolve(terms, objective, pop_size=60, gens=25, util=0.95, rotate=True, seed=1, verbose=True):
    rng = random.Random(seed)
    pop = [random_tree(rng, terms, 2 + i % 3, i % 2 == 0) for i in range(pop_size)]

    def fitness(tree, gen):
        train_seed = 1000 + gen if rotate else 1000           # seed rotation: a new training instance each generation
        return simulate(as_rule(tree), train_seed, util, 200, 1000)[objective]

    for gen in range(gens + 1):
        scored = sorted(((fitness(t, gen), size(t), t) for t in pop), key=lambda s: (s[0], s[1]))
        if verbose:
            ref = simulate(as_rule(parse("PT + WINQ")), 1000 + gen if rotate else 1000, util, 200, 1000)[objective]
            print(f"  generation {gen:2d}: best {scored[0][0]:8.1f} (PT+WINQ on the same jobs {ref:8.1f}), size {scored[0][1]}")
        if gen == gens:
            return scored[0][2]

        def tournament():
            return min(rng.sample(scored, 5), key=lambda s: (s[0], s[1]))[2]

        nxt = [scored[0][2]]                                   # elitism
        while len(nxt) < pop_size:
            r = rng.random()
            if r < 0.8:
                a, b = tournament(), tournament()
                child = put(a, pick_point(rng, a), get(b, pick_point(rng, b)))
            elif r < 0.95:
                a = tournament()
                child = put(a, pick_point(rng, a), random_tree(rng, terms, rng.randrange(4), False))
            else:
                child = tournament()
            nxt.append(child if depth(child) <= 6 else tournament())
        pop = nxt


def test(rule, objective, util):
    """10 unseen test instances (seeds 501-510), 200 warm-up + 2,000 measured jobs."""
    return sum(simulate(rule, 500 + s, util, 200, 2000)[objective] for s in range(1, 11)) / 10


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evolve a dispatching rule with GP and test it")
    parser.add_argument("--objective", default="mean_flowtime", choices=["mean_flowtime", "mean_weighted_tardiness"])
    parser.add_argument("--pop", type=int, default=60)
    parser.add_argument("--gens", type=int, default=25)
    parser.add_argument("--util", type=float, default=0.95, help="training utilisation (default 0.95)")
    parser.add_argument("--fixed", action="store_true", help="no seed rotation: always train on the same instance")
    parser.add_argument("--terminals", nargs="+", default=TERMINALS, choices=TERMINALS)
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    print(f"Training: {args.pop} rules x {args.gens} generations, objective {args.objective}")
    best = evolve(args.terminals, args.objective, args.pop, args.gens, args.util, not args.fixed, args.seed)
    print(f"\nBest rule (size {size(best)}): {show(best)}")

    print("\nTest on 10 unseen instances (lower is better):")
    rules = {"GP rule": as_rule(best)}
    rules.update({name: as_rule(parse(text)) for name, text in MANUAL.items()})
    for util in (0.85, 0.95):
        results = sorted(((test(r, args.objective, util), name) for name, r in rules.items()))
        print(f"  utilisation {util}:")
        for v, name in results:
            print(f"    {name:<14}{v:9.1f}")
