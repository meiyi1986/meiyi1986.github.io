"""
Demo 3: Bloat control strategies, side by side
==============================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

GP fits noisy data from y = x^3 - x + 1 (symbolic regression). Left alone, GP
programs grow ("bloat"). This script compares the strategies of the survey's
Section III-A that act on selection and evaluation:

  none     fitness = error; only a generous depth cap of 17
  depth    children deeper than a limit are replaced by a copy of the parent
  penalty  parsimony pressure, linear penalty: g = error + beta * size
  lexi     lexicographic parsimony: lower error wins, ties (to 0.01) go to the smaller
  double   double tournament: a size "qualifier" before a fitness "final"
  moo      multi-objective GP (NSGA-II) on (error, size): returns a Pareto front

A program is a nested tuple: ("+", left, right), "x", or a number.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp3_bloat_control.py                    # compare all strategies
    python xgp3_bloat_control.py --strategy moo     # one strategy, show its front
"""

import argparse
import math
import random

FUNCS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
         "/": lambda a, b: a / b if abs(b) > 1e-6 else 1.0}   # protected division
CONSTS = [1, 2, 0.5]
POP, GENS, TOURNAMENT = 200, 40, 4


def make_data(seed=7):
    rng = random.Random(seed)
    xs = [-2 + 0.2 * i for i in range(21)]
    return [(x, x ** 3 - x + 1 + 0.15 * rng.gauss(0, 1)) for x in xs]


# ------------------------------------------------------------------ trees
def evaluate(t, x):
    if t == "x":
        return x
    if not isinstance(t, tuple):
        return t
    return FUNCS[t[0]](evaluate(t[1], x), evaluate(t[2], x))


def size(t):
    return 1 + size(t[1]) + size(t[2]) if isinstance(t, tuple) else 1


def depth(t):
    return 1 + max(depth(t[1]), depth(t[2])) if isinstance(t, tuple) else 0


def show(t):
    if not isinstance(t, tuple):
        return str(t)
    return f"({show(t[1])} {t[0]} {show(t[2])})"


def random_tree(rng, d, full):
    if d == 0 or (not full and rng.random() < 0.35):
        return rng.choice(CONSTS) if rng.random() < 0.25 else "x"
    return (rng.choice(list(FUNCS)), random_tree(rng, d - 1, full), random_tree(rng, d - 1, full))


def paths(t, path=()):
    """All node positions; a path is the sequence of child indices (1 or 2)."""
    yield path
    if isinstance(t, tuple):
        yield from paths(t[1], path + (1,))
        yield from paths(t[2], path + (2,))


def get(t, path):
    for i in path:
        t = t[i]
    return t


def put(t, path, sub):
    if not path:
        return sub
    parts = list(t)
    parts[path[0]] = put(t[path[0]], path[1:], sub)
    return tuple(parts)


def pick_point(rng, t):
    """Koza's rule: an inner node 90% of the time."""
    all_paths = list(paths(t))
    inner = [p for p in all_paths if isinstance(get(t, p), tuple)]
    return rng.choice(inner) if inner and rng.random() < 0.9 else rng.choice(all_paths)


def crossover(rng, a, b):
    return put(a, pick_point(rng, a), get(b, pick_point(rng, b)))


def mutate(rng, a):
    return put(a, pick_point(rng, a), random_tree(rng, rng.randrange(4), False))


# ----------------------------------------------------------- individuals
class Ind:
    def __init__(self, tree, data):
        self.tree, self.size = tree, size(tree)
        try:
            err = math.sqrt(sum((evaluate(tree, x) - y) ** 2 for x, y in data) / len(data))
        except OverflowError:
            err = 1e9
        self.err = err if math.isfinite(err) else 1e9


def better(a, b, strategy, beta):
    """Is a better than b, according to the strategy's parsimony rule?"""
    if strategy == "penalty":
        return a.err + beta * a.size < b.err + beta * b.size
    if strategy == "lexi":
        ea, eb = round(a.err, 2), round(b.err, 2)
        return ea < eb if ea != eb else a.size < b.size
    return a.err < b.err


def select(rng, pop, strategy, beta):
    if strategy == "double":
        # qualifiers: in pairs, the smaller program wins 70% of the time; final: lowest error
        best = None
        for _ in range(TOURNAMENT):
            a, b = rng.choice(pop), rng.choice(pop)
            small, big = (a, b) if a.size <= b.size else (b, a)
            q = small if rng.random() < 0.7 else big
            if best is None or q.err < best.err:
                best = q
        return best
    best = None
    for _ in range(TOURNAMENT):
        c = rng.choice(pop)
        if best is None or better(c, best, strategy, beta):
            best = c
    return best


def make_child(rng, p1, p2, max_depth, data):
    r = rng.random()
    t = crossover(rng, p1.tree, p2.tree) if r < 0.8 else mutate(rng, p1.tree) if r < 0.95 else p1.tree
    if depth(t) > max_depth:
        t = p1.tree                       # too deep: copy the parent instead
    return Ind(t, data)


# --------------------------------------------------------------- NSGA-II
def dominates(a, b):
    return a.err <= b.err and a.size <= b.size and (a.err < b.err or a.size < b.size)


def nondominated_fronts(pop):
    fronts, rest = [], list(pop)
    while rest:
        front = [p for p in rest if not any(dominates(q, p) for q in rest)]
        fronts.append(front)
        rest = [p for p in rest if p not in front]
    for rank, front in enumerate(fronts):
        for p in front:
            p.rank, p.crowd = rank, 0.0
        for key in ("err", "size"):
            s = sorted(front, key=lambda p: getattr(p, key))
            lo, hi = getattr(s[0], key), getattr(s[-1], key)
            s[0].crowd = s[-1].crowd = math.inf
            for i in range(1, len(s) - 1):
                s[i].crowd += (getattr(s[i + 1], key) - getattr(s[i - 1], key)) / ((hi - lo) or 1)
    return fronts


def nsga2_generation(rng, pop, data, max_depth):
    nondominated_fronts(pop)

    def binary_tournament():
        a, b = rng.choice(pop), rng.choice(pop)
        if a.rank != b.rank:
            return a if a.rank < b.rank else b
        return a if a.crowd >= b.crowd else b

    kids = [make_child(rng, binary_tournament(), binary_tournament(), max_depth, data) for _ in range(POP)]
    seen, merged = set(), []
    for p in pop + kids:                       # drop duplicate (error, size) pairs
        key = (round(p.err, 6), p.size)
        if key not in seen:
            seen.add(key)
            merged.append(p)
    nxt = []
    for front in nondominated_fronts(merged):
        if len(nxt) + len(front) <= POP:
            nxt += front
        else:
            front.sort(key=lambda p: -p.crowd)
            nxt += front[:POP - len(nxt)]
            break
    while len(nxt) < POP:
        nxt.append(make_child(rng, rng.choice(pop), rng.choice(pop), max_depth, data))
    return nxt


# ------------------------------------------------------------------- run
def run(strategy, seed=1, beta=0.005, max_depth=5, verbose=False):
    rng, data = random.Random(seed), make_data()
    limit = max_depth if strategy == "depth" else 17
    pop = [Ind(random_tree(rng, 2 + i % 3, i % 2 == 0), data) for i in range(POP)]   # ramped half-and-half
    for gen in range(1, GENS + 1):
        if strategy == "moo":
            pop = nsga2_generation(rng, pop, data, limit)
        else:
            elite = pop[0]
            for p in pop:
                if better(p, elite, strategy, beta):
                    elite = p
            pop = [elite] + [make_child(rng, select(rng, pop, strategy, beta), select(rng, pop, strategy, beta), limit, data)
                             for _ in range(POP - 1)]
        if verbose and gen % 10 == 0:
            print(f"  generation {gen:2d}: average size {sum(p.size for p in pop) / POP:6.1f},"
                  f" best error {min(p.err for p in pop):.3f}")
    return pop


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Compare bloat control strategies in GP")
    parser.add_argument("--strategy", choices=["none", "depth", "penalty", "lexi", "double", "moo"])
    parser.add_argument("--beta", type=float, default=0.005, help="penalty per node (default 0.005)")
    parser.add_argument("--max-depth", type=int, default=5, help="depth limit (default 5)")
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    strategies = [args.strategy] if args.strategy else ["none", "depth", "penalty", "lexi", "double", "moo"]
    for s in strategies:
        print(f"\n=== {s} ===")
        pop = run(s, args.seed, args.beta, args.max_depth, verbose=True)
        best = min(pop, key=lambda p: (p.err, p.size)) if s == "moo" else \
            min(pop, key=lambda p: p.err + (args.beta * p.size if s == "penalty" else 0))
        print(f"  best program (size {best.size}, error {best.err:.3f}): {show(best.tree)}")
        if s == "moo" or args.strategy:
            front = sorted({(p.size, round(p.err, 3)): p for p in nondominated_fronts(list(pop))[0]}.values(),
                           key=lambda p: p.size)
            print("  Pareto front (size, error, program):")
            for p in front:
                print(f"    {p.size:3d}  {p.err:.3f}  {show(p.tree)}")
