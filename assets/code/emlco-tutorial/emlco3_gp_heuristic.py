"""
Demo 3: GP evolves a TSP construction heuristic
===============================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

Framework (designed by hand): start at city 0 and repeatedly move to the
unvisited city with the smallest PRIORITY. GP evolves the priority function
from five features of a candidate city:

  D    distance from the current city        DS   distance back to the start
  NN   distance to its nearest unvisited city
  AVG  average distance to the other unvisited cities
  R    fraction of cities still unvisited

Nearest neighbour is the heuristic "priority = D". Fitness is the average tour
length on 10 training instances (30 cities) divided by nearest neighbour's.
The best heuristic is then tested on unseen 30- and 100-city instances, and
both heuristics build a tour step by step on one unseen instance, so you can
see where (and why) the evolved heuristic leaves nearest neighbour's path.

Run it with Python 3.8 or newer (no extra packages needed). It takes about a
minute or less:

    python emlco3_gp_heuristic.py
    python emlco3_gp_heuristic.py --seed 2 --generations 30
    python emlco3_gp_heuristic.py --population 100 --tournament 3 --train 1   # try other settings
    python emlco3_gp_heuristic.py --functions +,-,max,min --terminals D,NN,AVG
    python emlco3_gp_heuristic.py --instance 3 --all-steps    # trace another instance, every step
    python emlco3_gp_heuristic.py --help                                      # list all options

Caveat: small uniformly random instances, a short GP run and a simple
framework; results vary between runs and may not hold for other instances.
"""

import argparse
import itertools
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


def held_karp(dist):
    """Exact TSP by dynamic programming over subsets: O(n^2 2^n), fine for n <= 13."""
    n = len(dist)
    best = {(1 << j, j): (dist[0][j], 0) for j in range(1, n)}
    for size in range(2, n):
        for subset in itertools.combinations(range(1, n), size):
            mask = sum(1 << j for j in subset)
            for j in subset:
                prev = mask & ~(1 << j)
                best[(mask, j)] = min((best[(prev, k)][0] + dist[k][j], k) for k in subset if k != j)
    full = sum(1 << j for j in range(1, n))
    length, last = min((best[(full, j)][0] + dist[j][0], j) for j in range(1, n))
    tour, mask = [], full
    while last:
        tour.append(last)
        mask, last = mask & ~(1 << last), best[(mask, last)][1]
    return [0] + tour[::-1], length

# ------------------------------------------- GP heuristics for TSP construction
FEATURES = ["D", "DS", "NN", "AVG", "R"]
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


def candidate_features(dist, cur, cand, unvisited, n):
    """The five features GP can use to score a candidate next city."""
    others = [dist[cand][u] for u in unvisited if u != cand]
    return {"D": dist[cur][cand], "DS": dist[cand][0], "NN": min(others) if others else 0.0,
            "AVG": sum(others) / len(others) if others else 0.0, "R": len(unvisited) / n}


def priority(tree, f):
    """The tree's priority for a candidate; NaN (e.g. inf - inf) counts as the worst."""
    v = evaluate(tree, f)
    return math.inf if v != v else v


def construct(dist, tree):
    """Framework: start at city 0, repeatedly go to the unvisited city with the SMALLEST priority."""
    n, tour = len(dist), [0]
    unvisited = set(range(1, n))
    while unvisited:
        cur = tour[-1]
        best = min(unvisited, key=lambda c: priority(tree, candidate_features(dist, cur, c, unvisited, n)))
        tour.append(best)
        unvisited.remove(best)
    return tour


def step_by_step(dist, tree, all_steps=False):
    """Build a tour with the evolved heuristic and print its decisions. A step is printed
    when the heuristic does not take the closest city (or always, with all_steps). For each
    such step it lists the features that favour its choice: giving the closest city the
    chosen city's value of that feature would lower the closest city's priority."""
    n, tour = len(dist), [0]
    unvisited = set(range(1, n))
    while unvisited:
        cur = tour[-1]
        feats = {c: candidate_features(dist, cur, c, unvisited, n) for c in unvisited}
        score = {c: priority(tree, f) for c, f in feats.items()}
        pick = min(unvisited, key=lambda c: score[c])
        near = min(unvisited, key=lambda c: dist[cur][c])
        step = len(tour)
        if pick != near:
            why = []
            for k in ("DS", "NN", "AVG"):
                swapped = dict(feats[near], **{k: feats[pick][k]})
                if evaluate(tree, swapped) < score[near] - 1e-9 and abs(feats[pick][k] - feats[near][k]) > 0.005:
                    why.append(f"{k} {feats[pick][k]:.2f} vs {feats[near][k]:.2f}")
            print(f"  step {step:>2}: at {cur:>2} -> {pick:>2}, skipping the closest city {near:>2} "
                  f"(D {feats[pick]['D']:.2f} vs {feats[near]['D']:.2f}; priority {score[pick]:+.3f} vs {score[near]:+.3f})"
                  + (f"; favoured by {', '.join(why)}" if why else ""))
        elif all_steps:
            print(f"  step {step:>2}: at {cur:>2} -> {pick:>2} (the closest city, same as nearest neighbour)")
        tour.append(pick)
        unvisited.remove(pick)
    return tour


def ratio(tree, instances, nn_lengths):
    """Fitness: average tour length relative to nearest neighbour (lower is better)."""
    total = 0.0
    for dist, nn in zip(instances, nn_lengths):
        try:
            total += tour_length(dist, construct(dist, tree)) / nn
        except (OverflowError, ValueError):
            return math.inf
    return total / len(instances)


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


def evolve(train, train_nn, pop_size=50, generations=20, tournament_size=5, p_crossover=0.8,
           p_mutation=0.15, max_depth=6, elites=1, terms=FEATURES, funcs=tuple(FUNCS), seed=1):
    """Generational GP; offspring not made by crossover or mutation are copied (reproduction)."""
    p_mutation = min(p_mutation, 1 - p_crossover)
    rng = random.Random(seed)
    pop = [random_tree(rng, 2 + i % 3, i % 2 == 0, terms, funcs) for i in range(pop_size)]

    def point(t):
        ps = list(paths(t))
        inner = [p for p in ps if isinstance(get(t, p), tuple)]
        return rng.choice(inner) if inner and rng.random() < 0.9 else rng.choice(ps)

    for gen in range(generations + 1):
        scored = sorted(((ratio(t, train, train_nn), size(t), t) for t in pop), key=lambda s: s[:2])
        print(f"  generation {gen:2d}: best training ratio {scored[0][0]:.3f}")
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
    parser = argparse.ArgumentParser(description="Evolve a TSP construction heuristic with GP")
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--population", type=int, default=50)
    parser.add_argument("--generations", type=int, default=20)
    parser.add_argument("--tournament", type=int, default=5, help="tournament size (selection pressure)")
    parser.add_argument("--crossover", type=float, default=0.8, help="crossover rate")
    parser.add_argument("--mutation", type=float, default=0.15, help="mutation rate")
    parser.add_argument("--max-depth", type=int, default=6)
    parser.add_argument("--elites", type=int, default=1)
    parser.add_argument("--train", type=int, default=10, help="number of training instances")
    parser.add_argument("--terminals", default=",".join(FEATURES), help="comma-separated, e.g. D,NN,AVG")
    parser.add_argument("--functions", default=",".join(FUNCS), help="comma-separated, e.g. +,-,max,min")
    parser.add_argument("--instance", type=int, default=1, help="which unseen 30-city instance (1-20) to trace step by step")
    parser.add_argument("--all-steps", action="store_true", help="print every step, not only those that differ from nearest neighbour")
    args = parser.parse_args()

    def nn_lengths(insts):
        return [tour_length(d, nearest_neighbour(d)) for d in insts]

    train = [make_instance(30, 100 + i)[1] for i in range(args.train)]
    test30 = [make_instance(30, 500 + i)[1] for i in range(20)]
    test100 = [make_instance(100, 700 + i)[1] for i in range(10)]
    best = evolve(train, nn_lengths(train), pop_size=args.population, generations=args.generations,
                  tournament_size=args.tournament, p_crossover=args.crossover, p_mutation=args.mutation,
                  max_depth=args.max_depth, elites=args.elites, seed=args.seed,
                  terms=args.terminals.split(","), funcs=tuple(args.functions.split(",")))
    print(f"\nBest heuristic: priority = {show(best)}")
    print("As a tree:")
    print("\n".join("    " + line for line in draw(best)))
    print(f"Unseen 30-city instances:  ratio {ratio(best, test30, nn_lengths(test30)):.3f} (1 = nearest neighbour)")
    print(f"Unseen 100-city instances: ratio {ratio(best, test100, nn_lengths(test100)):.3f}")

    dist = test30[(args.instance - 1) % len(test30)]
    print(f"\nStep by step on unseen 30-city instance {args.instance}: where the evolved heuristic leaves nearest neighbour's choice")
    tour = step_by_step(dist, best, args.all_steps)
    print(f"Nearest neighbour tour length {tour_length(dist, nearest_neighbour(dist)):.3f}; evolved heuristic {tour_length(dist, tour):.3f}")
