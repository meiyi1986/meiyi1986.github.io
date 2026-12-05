"""
Demo 2: Ant colony optimisation learns pheromone trails
=======================================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

Ants build TSP tours city by city. From city i, an unvisited city j is chosen
with probability proportional to  tau[i][j]**alpha * (1/d[i][j])**beta, where
tau is the pheromone (learned experience) and 1/d the heuristic information.
After each iteration pheromone evaporates (rate rho) everywhere and is
reinforced on the edges of the iteration-best and best-so-far tours.

The script compares the full ACO with alpha = 0 (no pheromone learning) and
beta = 0 (no distance information).

Run it with Python 3.8 or newer (no extra packages needed):

    python emlco2_aco.py
    python emlco2_aco.py --alpha 1 --beta 3 --rho 0.1 --iterations 100 --runs 5

Caveat: a simple ACO variant on a few small instances; other variants
(e.g. MAX-MIN Ant System) and parameter settings behave differently.
The three instances are the browser demo's first instance and the next two. The
ants use the browser's random-number generator, so a run gives exactly the same
tours as the browser with the same seed; single runs vary a lot, so the script
averages several runs per instance (use --runs 20 for the tutorial's caveat).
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


def aco(dist, alpha=1.0, beta=3.0, rho=0.1, ants=20, iterations=100, seed=1):
    rand, n = mulberry32(seed), len(dist)
    tau0 = 1 / (n * tour_length(dist, nearest_neighbour(dist)))
    tau = [[tau0] * n for _ in range(n)]
    eta = [[0 if i == j else 1 / dist[i][j] for j in range(n)] for i in range(n)]
    best, best_len = None, math.inf
    for _ in range(iterations):
        tours = []
        for _ in range(ants):
            start = ri(n, rand)
            tour, seen = [start], {start}
            while len(tour) < n:
                c = tour[-1]
                weights = [0.0 if j in seen else math.pow(tau[c][j], alpha) * math.pow(eta[c][j], beta) for j in range(n)]
                nxt = pick_weighted(weights, seen, rand)
                tour.append(nxt)
                seen.add(nxt)
            tours.append((tour_length(dist, tour), tour))
        tours.sort(key=lambda x: x[0])                       # stable, as in the browser
        if tours[0][0] < best_len:
            best_len, best = tours[0]
        for i in range(n):                                   # evaporation
            for j in range(n):
                tau[i][j] *= 1 - rho
        for length, tour in (tours[0], (best_len, best)):    # reinforcement
            for k in range(n):
                a, b = tour[k], tour[(k + 1) % n]
                tau[a][b] += 1 / length
                tau[b][a] += 1 / length
    return best, best_len


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Ant colony optimisation for the TSP")
    parser.add_argument("--alpha", type=float, default=1.0)
    parser.add_argument("--beta", type=float, default=3.0)
    parser.add_argument("--rho", type=float, default=0.1)
    parser.add_argument("--iterations", type=int, default=100)
    parser.add_argument("--runs", type=int, default=5, help="runs per instance (single runs vary a lot)")
    args = parser.parse_args()

    instances = [make_instance(30, 41 + s)[1] for s in range(3)]
    for label, a, b in [("full ACO", args.alpha, args.beta), ("alpha = 0 (no pheromone)", 0, args.beta), ("beta = 0 (no distances)", args.alpha, 0)]:
        ratios = []
        for k, dist in enumerate(instances):
            for run in range(args.runs):
                _, length = aco(dist, a, b, args.rho, 20, args.iterations, seed=100 * k + run + 1)
                ratios.append(length / tour_length(dist, nearest_neighbour(dist)))
        print(f"{label:<26} best tour / nearest neighbour = {sum(ratios) / len(ratios):.3f}"
              f"   (mean of {len(ratios)} runs)")
