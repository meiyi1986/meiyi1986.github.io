"""
Demo 1: The TSP playground
==========================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/
(based on the GECCO 2026 tutorial by Yi Mei and Guenther Raidl)

Three families of methods on the travelling salesman problem (TSP):
  * a constructive heuristic: nearest neighbour,
  * a local search (metaheuristic building block): 2-opt,
  * an exact method: Held-Karp dynamic programming.
It also shows how quickly the number of possible tours, (n-1)!/2, explodes.

Run it with Python 3.8 or newer (no extra packages needed):

    python emlco1_tsp_basics.py
    python emlco1_tsp_basics.py --cities 11 --seed 7

The cities are the same as in the browser for the same number of cities and seed.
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


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Constructive heuristic, local search and exact method on the TSP")
    parser.add_argument("--cities", type=int, default=9)
    parser.add_argument("--seed", type=int, default=13)          # the browser demo's first instance
    args = parser.parse_args()

    pts, dist = make_instance(args.cities, args.seed)
    nn = nearest_neighbour(dist)
    opt_tour, opt = held_karp(dist)
    for name, tour in [("Nearest neighbour", nn), ("Nearest neighbour + 2-opt", two_opt(dist, nn)), ("Optimal (Held-Karp)", opt_tour)]:
        length = tour_length(dist, tour)
        print(f"{name:<28} length {length:.3f}   gap {100 * (length / opt - 1):5.1f}%   tour {tour}")
    print()
    for n in (5, 10, 15, 20, 50, 100):
        print(f"{n:>4} cities: {math.factorial(n - 1) // 2:.3e} possible tours")
