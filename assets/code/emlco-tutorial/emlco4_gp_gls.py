"""
Demo 4: GP evolves the utility function of guided local search
==============================================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

Framework (designed by hand): guided local search (GLS) for the TSP
(Voudouris and Tsang, 1999). Start from a 2-opt local optimum. Then repeat:
  1. compute the UTILITY of every edge in the current tour;
  2. penalise the edge with the highest utility (its penalty P grows by 1);
  3. run 2-opt again on the augmented cost  length + lambda * (sum of penalties),
     which pushes the search away from the penalised edges.
The best real tour length seen is returned. The classic utility is C / (1 + P).

GP evolves the utility from features of an edge in the current tour:

  C   edge length / average edge length of the current tour
  P   number of times the edge has been penalised so far
  R   neighbour rank: 1 if the two cities are each other's nearest
      neighbours, larger if they are far down each other's lists
  1   the constant 1

Fitness: the average, over training instances (40 cities), of the best GLS tour
length divided by the 2-opt local optimum it started from (lower is better).
The best utility is then compared with the classic one on unseen instances.

Run it with Python 3.8 or newer (no extra packages needed). The default run
takes under a minute; larger settings take proportionally longer.

    python emlco4_gp_gls.py
    python emlco4_gp_gls.py --kind uniform --seed 2
    python emlco4_gp_gls.py --population 30 --generations 15 --train 10   # closer to the browser demo
    python emlco4_gp_gls.py --terminals C,P,1                                # without the neighbour rank
    python emlco4_gp_gls.py --help                                           # list all options

Caveat: small random instances, a short GLS budget and a short GP run; results
vary between runs and may not hold for other instances or problems.
"""

import argparse
import math
import random

# ---------------------------------------------------------------- TSP basics
def mulberry32(seed):
    """The browser demos' random-number generator (returns floats in [0, 1))."""
    a = seed & 0xFFFFFFFF

    def rand():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return rand


def make_instance(n, seed=1, kind="uniform"):
    """n cities in the unit square: uniformly random, or in a few clusters. It uses the
    browser demos' generator, so a seed gives the same cities here as in the browser."""
    rand = mulberry32((seed * 2654435761) % 2**32 or 1)
    if kind == "clustered":
        k = 3 + int(rand() * 3)
        centres = [(0.15 + 0.7 * rand(), 0.15 + 0.7 * rand()) for _ in range(k)]
        pts = []
        for i in range(n):
            cx, cy = centres[i % k]
            u, v = 1 - rand(), rand()                          # Box-Muller: two normal numbers
            g = math.sqrt(-2 * math.log(u))
            pts.append((min(0.99, max(0.01, cx + 0.07 * g * math.cos(2 * math.pi * v))),
                        min(0.99, max(0.01, cy + 0.07 * g * math.sin(2 * math.pi * v)))))
    else:
        pts = [(rand(), rand()) for _ in range(n)]
    dist = [[math.hypot(p[0] - q[0], p[1] - q[1]) for q in pts] for p in pts]
    return pts, dist


def tour_length(dist, tour):
    """Adds the edges in the same order as the browser, so the totals agree to the last digit."""
    total, n = 0.0, len(tour)
    for i in range(n):
        total += dist[tour[i]][tour[(i + 1) % n]]
    return total


def nearest_neighbour(dist, start=0):
    n, tour, seen = len(dist), [start], {start}
    while len(tour) < n:
        cur = tour[-1]
        nxt = min((j for j in range(n) if j not in seen), key=lambda j: dist[cur][j])
        tour.append(nxt)
        seen.add(nxt)
    return tour


def two_opt(dist, tour):
    """2-opt local search: reverse a segment whenever that shortens the tour."""
    t, n, improved = tour[:], len(tour), True
    while improved:
        improved = False
        for a in range(n - 1):
            for c in range(a + 2, n):
                if a == 0 and c == n - 1:
                    continue
                A, B, C, D = t[a], t[a + 1], t[c], t[(c + 1) % n]
                if dist[A][C] + dist[B][D] < dist[A][B] + dist[C][D] - 1e-12:
                    t[a + 1:c + 1] = reversed(t[a + 1:c + 1])
                    improved = True
    return t



# --------------------------------------------- guided local search for the TSP
FEATURES = ["C", "P", "R", "1"]
ITERATIONS, ALPHA = 40, 0.3      # number of penalties per GLS run; lambda = ALPHA * L0 / n


def classic(f):
    return f["C"] / (1 + f["P"])


def neighbour_ranks(dist):
    n, ranks = len(dist), []
    for i in range(n):
        order = sorted((j for j in range(n) if j != i), key=lambda j: dist[i][j])
        r = [0] * n
        for k, j in enumerate(order):
            r[j] = k + 1
        ranks.append(r)
    return ranks


def gls(dist, utility, iterations=ITERATIONS, ranks=None):
    """Guided local search; `utility(features)` decides which tour edge to penalise.
    Returns (best tour length, length of the starting 2-opt local optimum)."""
    n = len(dist)
    ranks = ranks or neighbour_ranks(dist)
    tour = two_opt(dist, nearest_neighbour(dist))
    start = best = tour_length(dist, tour)
    lam = ALPHA * start / n
    penalty = [[0] * n for _ in range(n)]
    aug = [row[:] for row in dist]                     # augmented cost: length + lambda * penalty
    for _ in range(iterations):
        avg = tour_length(dist, tour) / n
        edges = [(tour[q], tour[(q + 1) % n]) for q in range(n)]

        def score(e):
            i, j = e
            u = utility({"C": dist[i][j] / avg, "P": penalty[i][j], "R": (ranks[i][j] + ranks[j][i]) / 2, "1": 1.0})
            return -math.inf if u != u else u          # NaN counts as lowest utility

        i, j = max(edges, key=score)
        penalty[i][j] += 1
        penalty[j][i] += 1
        aug[i][j] += lam
        aug[j][i] += lam
        tour = two_opt(aug, tour)                      # local search on the augmented cost
        best = min(best, tour_length(dist, tour))
    return best, start


def ratio(tree, instances):
    """Fitness: best GLS tour / starting 2-opt local optimum, averaged (lower is better)."""
    total = 0.0
    for dist, ranks in instances:
        try:
            best, start = gls(dist, lambda f: evaluate(tree, f), ranks=ranks)
        except (OverflowError, ValueError):
            return math.inf
        total += best / start
    return total / len(instances)


def classic_ratio(instances):
    return sum(b / s for b, s in (gls(d, classic, ranks=r) for d, r in instances)) / len(instances)

# ---------------------------------------------- GP for the utility function
FUNCS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
         "/": lambda a, b: a / b if abs(b) > 1e-9 else 1.0, "max": max, "min": min}


def evaluate(tree, f):
    if isinstance(tree, str):
        return f[tree]
    return FUNCS[tree[0]](evaluate(tree[1], f), evaluate(tree[2], f))


def show(tree):
    if isinstance(tree, str):
        return tree
    if tree[0] in ("max", "min"):
        return f"{tree[0]}({show(tree[1])}, {show(tree[2])})"
    return f"({show(tree[1])} {tree[0]} {show(tree[2])})"


def random_tree(rng, depth, full, terms=FEATURES, funcs=tuple(FUNCS)):
    if depth == 0 or (not full and rng.random() < 0.3):
        return rng.choice(terms)
    return (rng.choice(funcs), random_tree(rng, depth - 1, full, terms, funcs), random_tree(rng, depth - 1, full, terms, funcs))


def draw(tree):
    """Lines that print a tree sideways: functions are inner nodes, terminals are leaves."""
    if isinstance(tree, str):
        return [tree]
    lines = [tree[0]]
    for i, child in enumerate(tree[1:]):
        last = i == 1
        sub = draw(child)
        lines.append(("└── " if last else "├── ") + sub[0])
        lines += [("    " if last else "│   ") + s for s in sub[1:]]
    return lines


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


def depth(t):
    return 1 + max(depth(t[1]), depth(t[2])) if isinstance(t, tuple) else 0


def size(t):
    return 1 + size(t[1]) + size(t[2]) if isinstance(t, tuple) else 1


def evolve(train, pop_size=20, generations=10, tournament_size=5, p_crossover=0.8,
           p_mutation=0.15, max_depth=5, elites=1, terms=FEATURES, funcs=tuple(FUNCS), seed=1):
    """Generational GP; offspring not made by crossover or mutation are copied (reproduction)."""
    p_mutation = min(p_mutation, 1 - p_crossover)
    rng = random.Random(seed)
    pop = [random_tree(rng, 2 + i % 3, i % 2 == 0, terms, funcs) for i in range(pop_size)]

    def point(t):
        ps = list(paths(t))
        inner = [p for p in ps if isinstance(get(t, p), tuple)]
        return rng.choice(inner) if inner and rng.random() < 0.9 else rng.choice(ps)

    for gen in range(generations + 1):
        scored = sorted(((ratio(t, train), size(t), t) for t in pop), key=lambda s: s[:2])
        print(f"  generation {gen:2d}: best training ratio {scored[0][0]:.4f}  ({show(scored[0][2])})")
        if gen == generations:
            return scored[0][2]
        tournament = lambda: min((rng.choice(scored) for _ in range(tournament_size)), key=lambda s: s[:2])[2]
        nxt = [s[2] for s in scored[:elites]]                        # elitism
        while len(nxt) < pop_size:
            r = rng.random()
            if r < p_crossover:
                a, b = tournament(), tournament()
                child = put(a, point(a), get(b, point(b)))          # subtree crossover
            elif r < p_crossover + p_mutation:
                a = tournament()
                child = put(a, point(a), random_tree(rng, rng.randrange(4), False, terms, funcs))   # subtree mutation
            else:
                child = tournament()                               # reproduction
            nxt.append(child if depth(child) <= max_depth else tournament())
        pop = nxt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evolve the utility function of guided local search with GP")
    parser.add_argument("--kind", choices=["clustered", "uniform"], default="clustered", help="instance type")
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--population", type=int, default=20)
    parser.add_argument("--generations", type=int, default=10)
    parser.add_argument("--tournament", type=int, default=5, help="tournament size (selection pressure)")
    parser.add_argument("--crossover", type=float, default=0.8, help="crossover rate")
    parser.add_argument("--mutation", type=float, default=0.15, help="mutation rate")
    parser.add_argument("--max-depth", type=int, default=5)
    parser.add_argument("--train", type=int, default=5, help="number of training instances")
    parser.add_argument("--terminals", default=",".join(FEATURES), help="comma-separated, e.g. C,P,1")
    parser.add_argument("--functions", default=",".join(FUNCS), help="comma-separated, e.g. +,-,*,/")
    args = parser.parse_args()

    def instances(n, seeds):
        out = []
        for s in seeds:
            dist = make_instance(n, s, args.kind)[1]
            out.append((dist, neighbour_ranks(dist)))
        return out

    train = instances(40, range(3000, 3000 + args.train))
    test40 = instances(40, range(3500, 3530))                # the browser demo's 30 and 10 unseen instances
    test80 = instances(80, range(3800, 3810))
    print(f"Classic utility C / (1 + P) on the training instances: ratio {classic_ratio(train):.4f}")
    best = evolve(train, pop_size=args.population, generations=args.generations,
                  tournament_size=args.tournament, p_crossover=args.crossover, p_mutation=args.mutation,
                  max_depth=args.max_depth, seed=args.seed,
                  terms=args.terminals.split(","), funcs=tuple(args.functions.split(",")))
    print(f"\nBest utility: {show(best)}")
    print("As a tree:")
    print("\n".join("    " + line for line in draw(best)))
    print("Ratio = best GLS tour / starting 2-opt local optimum (lower is better)")
    print(f"Unseen 40-city instances: evolved {ratio(best, test40):.4f}  classic {classic_ratio(test40):.4f}")
    print(f"Unseen 80-city instances: evolved {ratio(best, test80):.4f}  classic {classic_ratio(test80):.4f}")
