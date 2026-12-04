"""
Demo 7: Train a heatmap, then let it guide ant colony optimisation
==================================================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

A small version of DeepACO (Ye et al., NeurIPS 2023). A HEATMAP gives each
edge (i, j) a score; ants pick the next city with probability proportional
to it. Instead of a graph neural network, our heatmap is a formula with three
weights w:

    heatmap(i, j) = exp( w1 * log(d_ij / d_nn) + w2 / smaller rank + w3 / larger rank )

where d_nn is the mean nearest-neighbour distance of i and j, and the ranks
are the rank of j among i's neighbours and of i among j's.

Stage 1 - training (REINFORCE, no optimal tours needed): in each epoch, ants
  build tours on every training instance from the heatmap alone; tours
  shorter than the batch average push w towards the choices they made.
Stage 2 - deployment: on unseen, larger instances, ACO uses the heatmap as
  its heuristic information eta, compared with the classic 1/d^beta and with
  no heuristic at all.

Run it with Python 3.8 or newer (no extra packages needed; about 15 seconds
with the defaults, the same sizes as the browser demo):

    python emlco7_heatmap.py
    python emlco7_heatmap.py --kind clustered --beta 6

Caveat: three weights can only reweight distance and neighbour ranks, so a
well-tuned classic beta can match the learned heatmap; a graph neural network
can learn far richer patterns.
"""

import argparse
import math
import random

NF = 3  # number of edge features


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
    return sum(dist[tour[i]][tour[(i + 1) % len(tour)]] for i in range(len(tour)))


def nearest_neighbour(dist, start=0):
    n, tour, seen = len(dist), [start], {start}
    while len(tour) < n:
        cur = tour[-1]
        nxt = min((j for j in range(n) if j not in seen), key=lambda j: dist[cur][j])
        tour.append(nxt)
        seen.add(nxt)
    return tour


# ---------------------------------------------------------------- the heatmap
def edge_features(dist):
    """X[i][j] = [log relative length, 1 / smaller rank, 1 / larger rank] (symmetric)."""
    n = len(dist)
    rank, nn1 = [], []
    for i in range(n):
        order = sorted((j for j in range(n) if j != i), key=lambda j: dist[i][j])
        rk = [0] * n
        for k, j in enumerate(order):
            rk[j] = k + 1
        rank.append(rk)
        nn1.append(dist[i][order[0]])
    X = [[None] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                a, b = rank[i][j], rank[j][i]
                X[i][j] = (math.log(dist[i][j] / ((nn1[i] + nn1[j]) / 2)), 1 / min(a, b), 1 / max(a, b))
    return X


def logits(X, w):
    n = len(X)
    return [[0.0 if i == j else sum(w[d] * X[i][j][d] for d in range(NF)) for j in range(n)] for i in range(n)]


def sample_tour(dist, Z, X, rng):
    """One ant builds a tour from the heatmap alone; also returns d log P(tour) / d w."""
    n = len(dist)
    start = rng.randrange(n)
    tour, unvisited, grad = [start], set(range(n)) - {start}, [0.0] * NF
    while unvisited:
        c = tour[-1]
        cand = list(unvisited)
        m = max(Z[c][q] for q in cand)
        p = [math.exp(Z[c][q] - m) for q in cand]
        s = sum(p)
        nxt = rng.choices(cand, weights=p)[0]
        for d in range(NF):                      # gradient of log softmax: chosen feature - expected feature
            grad[d] += X[c][nxt][d] - sum(pq / s * X[c][q][d] for pq, q in zip(p, cand))
        tour.append(nxt)
        unvisited.remove(nxt)
    return tour, grad


def train(instances, epochs, ants, lr=1.0, seed=7):
    """REINFORCE with the batch-average tour length as the baseline."""
    rng, w = random.Random(seed), [0.0] * NF
    Xs = [edge_features(dist) for dist in instances]
    nn_len = [tour_length(dist, nearest_neighbour(dist)) for dist in instances]
    for ep in range(1, epochs + 1):
        G, ratio = [0.0] * NF, 0.0
        for dist, X, L_nn in zip(instances, Xs, nn_len):
            Z = logits(X, w)
            batch = []
            for _ in range(ants):
                tour, g = sample_tour(dist, Z, X, rng)
                batch.append((tour_length(dist, tour), g))
            mean_L = sum(L for L, _ in batch) / ants
            ratio += mean_L / L_nn
            for L, g in batch:
                adv = (mean_L - L) / mean_L          # shorter than average: positive
                for d in range(NF):
                    G[d] += adv * g[d]
        w = [w[d] + lr * G[d] / (len(instances) * ants) for d in range(NF)]
        if ep == 1 or ep % 10 == 0 or ep == epochs:
            print(f"  epoch {ep:>3}: sampled tours average {ratio / len(instances):.3f} x nearest neighbour;"
                  f"  w = [{w[0]:.2f}, {w[1]:.2f}, {w[2]:.2f}]")
    return w


# ---------------------------------------------------------------- ACO
def heuristic(dist, kind, w=None, beta=2.0):
    """Heuristic information eta: none (all 1), classic (1/d)^beta, or the learned heatmap exp(z)."""
    n = len(dist)
    if kind == "none":
        return [[0.0 if i == j else 1.0 for j in range(n)] for i in range(n)]
    if kind == "classic":
        return [[0.0 if i == j else (1 / dist[i][j]) ** beta for j in range(n)] for i in range(n)]
    Z = logits(edge_features(dist), w)
    eta = []
    for i in range(n):
        m = max(Z[i][j] for j in range(n) if j != i)    # shifting a row does not change the ants' choices
        eta.append([0.0 if i == j else math.exp(Z[i][j] - m) for j in range(n)])
    return eta


def aco(dist, eta, ants=10, iterations=50, alpha=1.0, rho=0.1, seed=1):
    """Ant system: iteration-best and best-so-far ants deposit pheromone. Returns best length per iteration."""
    rng, n = random.Random(seed), len(dist)
    nn_len = tour_length(dist, nearest_neighbour(dist))
    tau = [[1 / (n * nn_len)] * n for _ in range(n)]
    best, best_len, hist = None, math.inf, []
    for _ in range(iterations):
        tours = []
        for _ in range(ants):
            start = rng.randrange(n)
            tour, unvisited = [start], set(range(n)) - {start}
            while unvisited:
                c = tour[-1]
                cand = list(unvisited)
                nxt = rng.choices(cand, weights=[tau[c][q] ** alpha * eta[c][q] for q in cand])[0]
                tour.append(nxt)
                unvisited.remove(nxt)
            tours.append((tour_length(dist, tour), tour))
        tours.sort(key=lambda x: x[0])
        if tours[0][0] < best_len:
            best_len, best = tours[0]
        for i in range(n):
            for j in range(n):
                tau[i][j] *= 1 - rho
        for L, t in (tours[0], (best_len, best)):
            for k in range(n):
                a, b = t[k], t[(k + 1) % n]
                tau[a][b] += 1 / L
                tau[b][a] += 1 / L
        hist.append(best_len / nn_len)
    return hist


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train a heatmap by REINFORCE, then use it in ACO")
    parser.add_argument("--kind", choices=["uniform", "clustered"], default="uniform")
    parser.add_argument("--epochs", type=int, default=60)
    parser.add_argument("--train", type=int, default=20, help="number of 30-city training instances")
    parser.add_argument("--ants", type=int, default=20, help="ants per instance in training and in ACO")
    parser.add_argument("--test", type=int, default=10, help="number of unseen 50-city instances")
    parser.add_argument("--iterations", type=int, default=100, help="ACO iterations")
    parser.add_argument("--beta", type=float, default=2.0, help="beta of the classic heuristic 1/d^beta")
    args = parser.parse_args()

    print(f"Stage 1: training the heatmap on {args.train} {args.kind} 30-city instances")
    first = {"uniform": 0, "clustered": 500}[args.kind]            # the browser demo's seeds
    train_set = [make_instance(30, 3000 + first + s, args.kind)[1] for s in range(args.train)]
    w = train(train_set, args.epochs, args.ants)

    print(f"\nStage 2: ACO on {args.test} unseen {args.kind} 50-city instances "
          f"({args.ants} ants, {args.iterations} iterations); best tour / nearest-neighbour tour")
    names = {"learned": "learned heatmap", "classic": f"classic 1/d^{args.beta:g}", "none": "no heuristic"}
    results = {k: [] for k in names}
    for s in range(args.test):
        dist = make_instance(50, 4000 + first + s, args.kind)[1]
        for k in names:
            hist = aco(dist, heuristic(dist, k, w, args.beta), ants=args.ants, iterations=args.iterations, seed=s + 1)
            results[k].append(hist)
    early = min(10, args.iterations)
    for k, name in names.items():
        a = sum(h[early - 1] for h in results[k]) / args.test
        b = sum(h[-1] for h in results[k]) / args.test
        print(f"  {name:<18} after {early} iterations: {a:.3f}   after {args.iterations}: {b:.3f}")
