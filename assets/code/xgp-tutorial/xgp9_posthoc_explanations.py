"""
Demo 9: Explain a black box, globally and locally
=================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

Post-hoc interpretability (Section IV of the survey) explains a model that has
already been trained. We pretend not to see inside black_box(x1, x2).

  * GLOBAL explanation: sample 150 random inputs, ask the black box for its
    outputs, and evolve a small GP model (a SURROGATE) that imitates it, with a
    small size penalty. FIDELITY (R^2) measures how well it imitates.
  * LOCAL explanation (like LIME): sample 60 inputs from a Gaussian around one
    point and fit a linear model y = b0 + b1*x1 + b2*x2 by least squares. The
    coefficients say which input matters most NEAR that point.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp9_posthoc_explanations.py
    python xgp9_posthoc_explanations.py --point 0 0 --point 2.5 2.5
"""

import argparse
import math
import random


def black_box(x1, x2):
    """The model to be explained. (In real life you could not read this.)"""
    return math.tanh(1.5 * x1) + 0.3 * x2 * x2 + 0.2 * x1 * x2


# ----------------------------------------------------- local explanation
def solve(A, b):
    """Solve A z = b by Gauss-Jordan elimination with partial pivoting."""
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                M[r] = [M[r][k] - f * M[c][k] for k in range(n + 1)]
    return [M[i][n] / M[i][i] for i in range(n)]


def explain_locally(x1, x2, n=60, sigma=0.4, seed=0):
    rng = random.Random(seed)
    pts = [(x1 + sigma * rng.gauss(0, 1), x2 + sigma * rng.gauss(0, 1)) for _ in range(n)]
    ys = [black_box(a, b) for a, b in pts]
    rows = [(1.0, a, b) for a, b in pts]
    A = [[sum(r[i] * r[j] for r in rows) for j in range(3)] for i in range(3)]
    rhs = [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(3)]
    b0, b1, b2 = solve(A, rhs)
    ybar = sum(ys) / n
    ssr = sum((y - (b0 + b1 * a + b2 * b)) ** 2 for (a, b), y in zip(pts, ys))
    sst = sum((y - ybar) ** 2 for y in ys)
    return b0, b1, b2, 1 - ssr / sst


# ---------------------------------------------------- global explanation
FUNCS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
         "/": lambda a, b: a / b if abs(b) > 1e-6 else 1.0}
CONSTS = [0.5, 1, 2, 3]


def evaluate(t, x1, x2):
    if t == "x1":
        return x1
    if t == "x2":
        return x2
    if not isinstance(t, tuple):
        return t
    return FUNCS[t[0]](evaluate(t[1], x1, x2), evaluate(t[2], x1, x2))


def size(t):
    return 1 + size(t[1]) + size(t[2]) if isinstance(t, tuple) else 1


def depth(t):
    return 1 + max(depth(t[1]), depth(t[2])) if isinstance(t, tuple) else 0


def show(t):
    return f"({show(t[1])} {t[0]} {show(t[2])})" if isinstance(t, tuple) else str(t)


def random_tree(rng, d, full):
    if d == 0 or (not full and rng.random() < 0.35):
        return rng.choice(CONSTS) if rng.random() < 0.3 else rng.choice(["x1", "x2"])
    return (rng.choice(list(FUNCS)), random_tree(rng, d - 1, full), random_tree(rng, d - 1, full))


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
    ps = list(paths(t))
    inner = [p for p in ps if isinstance(get(t, p), tuple)]
    return rng.choice(inner) if inner and rng.random() < 0.9 else rng.choice(ps)


def global_surrogate(seed=1, n=150, pop_size=250, gens=50, beta=0.004):
    rng = random.Random(seed)
    sample = [(rng.uniform(-3, 3), rng.uniform(-3, 3)) for _ in range(n)]
    data = [(a, b, black_box(a, b)) for a, b in sample]      # the black box's answers

    def error(t):
        try:
            e = math.sqrt(sum((evaluate(t, a, b) - y) ** 2 for a, b, y in data) / n)
        except OverflowError:
            return 1e9
        return e if math.isfinite(e) else 1e9

    def fitness(t):
        return error(t) + beta * size(t)                      # parsimony pressure

    pop = [random_tree(rng, 2 + i % 3, i % 2 == 0) for i in range(pop_size)]
    for _ in range(gens):
        scored = [(fitness(t), t) for t in pop]
        tournament = lambda: min(rng.sample(scored, 4), key=lambda s: s[0])[1]
        nxt = [min(scored, key=lambda s: s[0])[1]]
        while len(nxt) < pop_size:
            r = rng.random()
            if r < 0.8:
                a, b = tournament(), tournament()
                child = put(a, pick_point(rng, a), get(b, pick_point(rng, b)))
            elif r < 0.95:
                a = tournament()
                child = put(a, pick_point(rng, a), random_tree(rng, rng.randrange(4), False))
            else:
                child = tournament()
            nxt.append(child if depth(child) <= 8 else tournament())
        pop = nxt
    best = min(pop, key=fitness)
    ybar = sum(y for _, _, y in data) / n
    sst = sum((y - ybar) ** 2 for _, _, y in data) / n
    return best, 1 - error(best) ** 2 / sst


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Global and local post-hoc explanations")
    parser.add_argument("--point", type=float, nargs=2, action="append", metavar=("X1", "X2"),
                        help="a point to explain locally (repeatable)")
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    print("LOCAL explanations (linear model fitted to samples around each point):")
    for x1, x2 in args.point or [(0, 0), (1.5, -2), (2.5, 2.5), (-2.5, -2.5)]:
        b0, b1, b2, r2 = explain_locally(x1, x2)
        main = "x1" if abs(b1) >= abs(b2) else "x2"
        print(f"  at ({x1:+.1f}, {x2:+.1f}): y ~ {b0:+.2f} {b1:+.2f}*x1 {b2:+.2f}*x2"
              f"   -> {main} matters most here (local R^2 = {r2:.3f})")

    print("\nGLOBAL explanation (evolving a GP surrogate, a few seconds)...")
    model, fidelity = global_surrogate(seed=args.seed)
    print(f"  surrogate: y ~ {show(model)}  (size {size(model)})")
    print(f"  fidelity to the black box: R^2 = {fidelity:.3f}")
