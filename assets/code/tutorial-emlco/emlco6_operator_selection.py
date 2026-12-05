"""
Demo 6: Adaptive operator selection in local search
===================================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

A TSP local search with three operators: 2-opt (reverse a segment), swap
(exchange two cities) and relocate (move one city). Each step picks an
operator, tries one random move and keeps it only if the tour gets shorter.

  uniform   picks operators uniformly at random
  adaptive  ADAPTIVE PURSUIT (K = 3 operators). After each move with operator o:
              reward  r = improvement in % of the tour length (or 1/0 for
                      success/failure with --reward success)
              quality Q[o] <- Q[o] + alpha * (r - Q[o])
              pursuit P[i] <- P[i] + beta * (target - P[i]), where the target
                      is P_max = 1 - (K-1) * P_min for the operator with the
                      highest Q (ties broken at random) and P_min for the others
            Defaults: alpha = 0.1, beta = 0.005, P_min = 0.1.

Run it with Python 3.8 or newer (no extra packages needed):

    python emlco6_operator_selection.py
    python emlco6_operator_selection.py --kind clustered
    python emlco6_operator_selection.py --beta 0.02 --pmin 0.05
    python emlco6_operator_selection.py --reward success
    python emlco6_operator_selection.py --runs 20      # the numbers in the tutorial's caveat

Run k uses the browser demo's k-th instance (50 cities) and its random-number
generator, so it gives exactly the browser's tours for that instance.

Caveat: the benefit of adaptive operator selection depends on the operator
set, the reward, the parameters and the budget, and results vary across
instances and seeds; try several settings and more --runs.
"""

import argparse
import itertools
import math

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


def ri(n, rand):
    """A random integer in 0..n-1, as in the browser."""
    return int(rand() * n)


def pick_weighted(weights, seen, rand):
    """An unvisited city, chosen with probability proportional to its weight, exactly
    as in the browser (visited cities have weight 0)."""
    x = rand() * sum_plain(weights)
    for q, w in enumerate(weights):
        if q in seen:
            continue
        x -= w
        if x <= 0:
            return q
    return max(q for q in range(len(weights)) if q not in seen)


def sum_plain(values):
    total = 0.0
    for v in values:
        total += v
    return total


def local_search(dist, mode, moves=20000, seed=1, alpha=0.1, beta=0.005, pmin=0.1, reward="improve",
                 checkpoints=(2000, 5000, 20000)):
    """Uses the browser's random-number generator and the same sequence of random
    choices, so it gives exactly the browser demo's tours for the same instance and seed."""
    rand, n = mulberry32(seed), len(dist)
    tour = list(range(n))
    for i in range(n - 1, 0, -1):                                # Fisher-Yates shuffle, as in the browser
        j = ri(i + 1, rand)
        tour[i], tour[j] = tour[j], tour[i]
    length = tour_length(dist, tour)
    q, p, use, out = [1.0] * 3, [1 / 3] * 3, [0] * 3, {}

    def at(i):
        return tour[(i + n) % n]

    def try_move(op):
        """One random move with the operator; returns the gain (0 if it is not kept)."""
        nonlocal tour
        a, b = ri(n, rand), ri(n, rand)
        if a == b:
            return 0.0                                           # not a move
        a, b = min(a, b), max(a, b)
        if op == 0:                                              # 2-opt: reverse tour[a+1..b]
            if b - a < 2 or (a == 0 and b == n - 1):
                return 0.0
            delta = dist[at(a)][at(b)] + dist[at(a + 1)][at(b + 1)] - dist[at(a)][at(a + 1)] - dist[at(b)][at(b + 1)]
            if delta < -1e-12:
                tour[a + 1:b + 1] = tour[a + 1:b + 1][::-1]
                return -delta
            return 0.0
        new = tour[:]
        if op == 1:
            new[a], new[b] = new[b], new[a]                      # swap two cities
        else:
            new.insert(b, new.pop(a))                            # relocate a city
        delta = tour_length(dist, new) - length
        if delta < -1e-12:
            tour = new
            return -delta
        return 0.0

    for step in range(1, moves + 1):
        if mode == "uniform":
            op = ri(3, rand)
        else:
            x, s, op = rand(), 0.0, 2
            for o in range(3):
                s += p[o]
                if x <= s:
                    op = o
                    break
        gain = try_move(op)
        length -= gain
        use[op] += 1
        if mode == "adaptive":
            r = (1.0 if gain > 0 else 0.0) if reward == "success" else (gain / length * 100 if gain > 0 else 0.0)
            q[op] += alpha * (r - q[op])                          # quality estimate
            top = max(q)
            ties = [i for i in range(3) if q[i] == top]
            best = ties[ri(len(ties), rand)] if len(ties) > 1 else ties[0]
            pmax = 1 - 2 * pmin                                   # K = 3 operators
            p = [pi + beta * ((pmax if i == best else pmin) - pi) for i, pi in enumerate(p)]
        if step in checkpoints:
            out[step] = length
    return out, use


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Uniform vs adaptive operator selection")
    parser.add_argument("--kind", choices=["uniform", "clustered"], default="uniform")
    parser.add_argument("--runs", type=int, default=5, help="number of instances (the browser's first ones)")
    parser.add_argument("--alpha", type=float, default=0.1, help="quality learning rate (0-1)")
    parser.add_argument("--beta", type=float, default=0.005, help="pursuit rate (0-1)")
    parser.add_argument("--pmin", type=float, default=0.1, help="minimum probability (0-1/3)")
    parser.add_argument("--reward", choices=["improve", "success"], default="improve")
    args = parser.parse_args()

    for mode in ("uniform", "adaptive"):
        results, uses = {}, [0, 0, 0]
        for s in range(1, args.runs + 1):
            dist = make_instance(50, 900 + s, args.kind)[1]
            res, use = local_search(dist, mode, seed=s, alpha=args.alpha, beta=args.beta,
                                    pmin=args.pmin, reward=args.reward)
            for k, v in res.items():
                results.setdefault(k, []).append(v)
            uses = [u + v for u, v in zip(uses, use)]
        line = "  ".join(f"after {k:>5} moves: {sum(v) / len(v):.3f}" for k, v in sorted(results.items()))
        share = [round(u / sum(uses), 2) for u in uses]
        print(f"{mode:<9} {line}   operator shares (2-opt, swap, relocate) {share}")
