"""
Demo 8: Learn where to rebuild a tour
=====================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

An improvement step for the TSP REBUILDS A REGION: it removes a city and its 5
nearest cities from the tour and puts them back where they add the least
length, trying all 720 insertion orders. Rebuilding is expensive, so we learn
to predict WHICH region is worth rebuilding:

  Stage 1 (training): on the nearest-neighbour tour of each training instance,
      rebuild every region and record the improvement (the label). Describe each
      region by two cheap features of the current tour, and fit a linear model
      by least squares.
  Stage 2 (use): on unseen instances, repeatedly rebuild the region with the
      highest predicted improvement. Compare with a random region, and with
      trying all 30 regions at every step and keeping the best.

The instances are the same as in the browser demo, so the numbers match it.

    python emlco8_rebuild_regions.py
    python emlco8_rebuild_regions.py --features detour      # one feature only
    python emlco8_rebuild_regions.py --train 1 --no-try-all  # faster

The default run takes one to two minutes, mostly for the "try all 30" baseline.
"""

import argparse
import itertools
import math

K = 6                                              # region size: a city and its 5 nearest cities
PERMS = list(itertools.permutations(range(K)))     # all 720 insertion orders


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


def make_instance(n, seed=1):
    """n uniformly random cities in the unit square, the same as the browser demo's for this seed."""
    rand = mulberry32((seed * 2654435761) % 2**32 or 1)
    pts = [(rand(), rand()) for _ in range(n)]
    dist = [[math.hypot(p[0] - q[0], p[1] - q[1]) for q in pts] for p in pts]
    return pts, dist


def tour_length(dist, tour):
    """Adds the edges in the same order as the browser, so the totals agree to the last digit."""
    total, n = 0.0, len(tour)
    for i in range(n):
        total += dist[tour[i]][tour[(i + 1) % n]]
    return total


def nearest_neighbour(dist):
    n, tour, seen = len(dist), [0], {0}
    while len(tour) < n:
        cur = tour[-1]
        nxt = min((j for j in range(n) if j not in seen), key=lambda j: dist[cur][j])
        tour.append(nxt)
        seen.add(nxt)
    return tour


# ------------------------------------------------------------ regions and rebuilds
def region(dist, c):
    """City c and its K - 1 nearest cities."""
    return sorted(range(len(dist)), key=lambda j: dist[c][j])[:K]


def rebuild(dist, tour, R):
    """Remove the cities of R and reinsert them one by one at the cheapest place,
    trying every insertion order; return the best tour and its length."""
    inR = set(R)
    base = [c for c in tour if c not in inR]
    best, best_tour = math.inf, None
    for order in PERMS:
        u = base[:]
        for q in order:
            c, m = R[q], len(u)
            dc = dist[c]
            k = min(range(m), key=lambda i: dist[u[i]][c] + dc[u[(i + 1) % m]] - dist[u[i]][u[(i + 1) % m]])
            u.insert(k + 1, c)
        length = tour_length(dist, u)
        if length < best:
            best, best_tour = length, u
    return best_tour, best


def crosses(P, a, b, c, d):
    """Do the segments a-b and c-d cross?"""
    def o(p, q, r):
        return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    A, B, C, E = P[a], P[b], P[c], P[d]
    return o(A, B, C) * o(A, B, E) < 0 and o(C, E, A) * o(C, E, B) < 0


def features(pts, dist, tour, R):
    """[detour, crossings], computed from the current tour without rebuilding.
    detour: extra length paid to visit each city of R, averaged over R and divided
    by the mean nearest-neighbour distance. crossings: number of crossings that
    involve the tour edges of R."""
    n = len(tour)
    pos = {c: i for i, c in enumerate(tour)}
    dnn = sum(min(dist[i][j] for j in range(n) if j != i) for i in range(n)) / n
    det, edges = 0.0, []
    for c in R:
        k = pos[c]
        p, q = tour[k - 1], tour[(k + 1) % n]
        det += (dist[p][c] + dist[c][q] - dist[p][q]) / dnn
        for e in ((p, c), (c, q)):
            if e not in edges:
                edges.append(e)
    seen = set()
    for e in edges:
        for k in range(n):
            f = (tour[k], tour[(k + 1) % n])
            if len({*e, *f}) < 4 or not crosses(pts, e[0], e[1], f[0], f[1]):
                continue
            seen.add(frozenset((frozenset(e), frozenset(f))))
    return [det / len(R), len(seen)]


# ------------------------------------------------------------ Stage 1: training
def collect_examples(n_train, n_cities=30):
    rows = []
    for s in range(n_train):
        pts, dist = make_instance(n_cities, 5000 + s)
        tour = nearest_neighbour(dist)
        L0 = tour_length(dist, tour)
        for c in range(n_cities):
            R = region(dist, c)
            _, L1 = rebuild(dist, tour, R)
            rows.append((features(pts, dist, tour, R), max(0.0, L0 - L1) / L0))
    return rows


def least_squares(X, y):
    """Solve the normal equations (X'X) w = X'y by Gaussian elimination."""
    n = len(X[0])
    A = [[sum(x[i] * x[j] for x in X) for j in range(n)] for i in range(n)]
    b = [sum(x[i] * v for x, v in zip(X, y)) for i in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            f = A[j][i] / A[i][i]
            A[j] = [a - f * c for a, c in zip(A[j], A[i])]
            b[j] -= f * b[i]
    w = [0.0] * n
    for i in reversed(range(n)):
        w[i] = (b[i] - sum(A[i][j] * w[j] for j in range(i + 1, n))) / A[i][i]
    return w


def fit(rows, use):
    """use: indices of the features to use (0 = detour, 1 = crossings). Returns [w0, w_detour, w_crossings]."""
    X = [[1.0] + [r[0][k] for k in use] for r in rows]
    w = least_squares(X, [r[1] for r in rows])
    full = [w[0], 0.0, 0.0]
    for q, k in enumerate(use):
        full[k + 1] = w[q + 1]
    return full


def score(w, x):
    return w[0] + w[1] * x[0] + w[2] * x[1]


def correlation(a, b):
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    s = sum((u - ma) * (v - mb) for u, v in zip(a, b))
    return s / math.sqrt(sum((u - ma) ** 2 for u in a) * sum((v - mb) ** 2 for v in b))


# ------------------------------------------------------------ Stage 2: use
def search(pts, dist, mode, w, steps, rand):
    """Improve the nearest-neighbour tour by `steps` rebuilds. mode: "learned" (top
    score), "random" or "best" (rebuild all regions, keep the best). A region that
    gives no improvement is skipped until the tour changes."""
    n = len(dist)
    tour = nearest_neighbour(dist)
    L = L0 = tour_length(dist, tour)
    tried, rebuilds, history = set(), 0, [(1.0, 0)]
    for _ in range(steps):
        cands = [c for c in range(n) if c not in tried]
        if not cands:
            history.append((L / L0, rebuilds))
            continue
        res = None
        if mode == "learned":
            c = max(cands, key=lambda c: score(w, features(pts, dist, tour, region(dist, c))))   # first of ties, as in the browser
        elif mode == "random":
            c = cands[int(rand() * len(cands))]
        else:
            best = math.inf
            for cc in cands:
                r = rebuild(dist, tour, region(dist, cc))
                rebuilds += 1
                if r[1] < best:
                    best, c, res = r[1], cc, r
            rebuilds -= 1                           # counted once more below
        res = res or rebuild(dist, tour, region(dist, c))
        rebuilds += 1
        if res[1] < L - 1e-12:
            tour, L, tried = res[0], res[1], set()
        elif mode == "best":
            tried.update(cands)                     # no region improves: a local optimum
        else:
            tried.add(c)
        history.append((L / L0, rebuilds))
    return history


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Learn which region of a TSP tour to rebuild")
    parser.add_argument("--train", type=int, default=10, help="number of training instances (30 cities each)")
    parser.add_argument("--features", nargs="+", choices=["detour", "crossings"], default=["detour", "crossings"])
    parser.add_argument("--test", type=int, default=10, help="number of unseen instances")
    parser.add_argument("--steps", type=int, default=12, help="rebuild steps on each unseen instance")
    parser.add_argument("--no-try-all", action="store_true", help="skip the slow 'try all 30 regions' baseline")
    args = parser.parse_args()

    print(f"Stage 1: rebuilding all 30 regions of the nearest-neighbour tour on {args.train} training instances")
    rows = collect_examples(args.train)
    use = [["detour", "crossings"].index(f) for f in args.features]
    w = fit(rows, use)
    pred = [score(w, r[0]) for r in rows]
    actual = [r[1] for r in rows]
    terms = [f"{100 * w[k + 1]:.1f} x {name}" for k, name in enumerate(["detour", "crossings"]) if k in use]
    print(f"  {len(rows)} examples; {100 * sum(y > 0 for y in actual) / len(actual):.0f}% of the regions improve the tour")
    print(f"  predicted improvement (%) = {' + '.join(terms)} {'-' if w[0] < 0 else '+'} {abs(100 * w[0]):.1f}")
    print(f"  correlation between predicted and actual improvement: {correlation(pred, actual):.2f}")

    modes = ["learned", "random"] + ([] if args.no_try_all else ["best"])
    names = {"learned": "learned score", "random": "random region", "best": "try all 30"}
    print(f"\nStage 2: {args.steps} rebuild steps on {args.test} unseen instances; tour length / starting tour (rebuilds)")
    curves = {m: [] for m in modes}
    for s in range(args.test):
        pts, dist = make_instance(30, 6000 + s)
        for m in modes:
            curves[m].append(search(pts, dist, m, w, args.steps, mulberry32(s + 1)))
    show = [k for k in (1, 3, 6, args.steps) if k <= args.steps]
    print("  step:          " + "".join(f"{k:>16d}" for k in show))
    for m in modes:
        cells = []
        for k in show:
            ratio = sum(h[k][0] for h in curves[m]) / args.test
            rebuilds = sum(h[k][1] for h in curves[m]) / args.test
            cells.append(f"{ratio:.3f} ({rebuilds:5.0f})")
        print(f"  {names[m]:14s} " + "".join(f"{c:>16s}" for c in cells))
