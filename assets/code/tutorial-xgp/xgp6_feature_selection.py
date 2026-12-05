"""
Demo 6: Feature selection and construction by GP
================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

120 examples have 8 features x1..x8 (uniform in [-1, 1]), but the class only
depends on x2 + x5 - x7 (with 4% of labels flipped as noise).

  * A GP classifier says "class 1" when its output is positive. Fitness is
    accuracy; ties go to the smaller tree (lexicographic parsimony).
  * FEATURE SELECTION: count how often each feature appears in the best model
    of many independent runs (frequency-based feature ranking).
  * FEATURE CONSTRUCTION: the evolved tree is itself a new feature. Compare how
    well it separates the classes with the best single original feature.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp6_feature_selection.py --runs 20

The random data differ slightly from the browser demo, but the conclusions are the same.
"""

import argparse
import random

NAMES = [f"x{i}" for i in range(1, 9)]
FUNCS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b}


def make_data(n=120, seed=11):
    rng, data = random.Random(seed), []
    for _ in range(n):
        x = {name: round(rng.uniform(-1, 1), 2) for name in NAMES}
        y = 1 if x["x2"] + x["x5"] - x["x7"] > 0 else 0
        if rng.random() < 0.04:
            y = 1 - y                                   # label noise
        data.append((x, y))
    return data


def evaluate(t, x):
    if isinstance(t, str):
        return x[t]
    return FUNCS[t[0]](evaluate(t[1], x), evaluate(t[2], x))


def size(t):
    return 1 if isinstance(t, str) else 1 + size(t[1]) + size(t[2])


def depth(t):
    return 0 if isinstance(t, str) else 1 + max(depth(t[1]), depth(t[2]))


def features_used(t):
    return {t} if isinstance(t, str) else features_used(t[1]) | features_used(t[2])


def show(t):
    return t if isinstance(t, str) else f"({show(t[1])} {t[0]} {show(t[2])})"


def random_tree(rng, d, full):
    if d == 0 or (not full and rng.random() < 0.35):
        return rng.choice(NAMES)
    return (rng.choice(list(FUNCS)), random_tree(rng, d - 1, full), random_tree(rng, d - 1, full))


def paths(t, p=()):
    yield p
    if not isinstance(t, str):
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
    inner = [p for p in ps if not isinstance(get(t, p), str)]
    return rng.choice(inner) if inner and rng.random() < 0.9 else rng.choice(ps)


def accuracy(t, data):
    return sum((evaluate(t, x) > 0) == bool(y) for x, y in data) / len(data)


def gp_run(data, seed, pop_size=120, gens=20):
    rng = random.Random(seed)
    pop = [random_tree(rng, 2 + i % 3, i % 2 == 0) for i in range(pop_size)]
    score = lambda t: (accuracy(t, data), -size(t))       # lexicographic: accuracy, then smaller
    for _ in range(gens):
        scored = [(score(t), t) for t in pop]

        def tournament():
            return max(rng.sample(scored, 4), key=lambda s: s[0])[1]

        nxt = [max(scored, key=lambda s: s[0])[1]]          # elitism
        while len(nxt) < pop_size:
            if rng.random() < 0.85:
                a, b = tournament(), tournament()
                child = put(a, pick_point(rng, a), get(b, pick_point(rng, b)))
            else:
                a = tournament()
                child = put(a, pick_point(rng, a), random_tree(rng, rng.randrange(4), False))
            nxt.append(child if depth(child) <= 6 else tournament())
        pop = nxt
    return max(pop, key=score)


def best_threshold_accuracy(values, labels):
    """Best accuracy of a rule 'value > threshold' (or '<') for separating the classes."""
    pairs = sorted(zip(values, labels))
    n, pos = len(pairs), sum(labels)
    best, left_pos = 0.0, 0
    for k in range(n + 1):
        if k:
            left_pos += pairs[k - 1][1]
        acc = ((k - left_pos) + (pos - left_pos)) / n     # left = class 0, right = class 1
        best = max(best, acc, 1 - acc)
    return best


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Feature selection and construction by GP")
    parser.add_argument("--runs", type=int, default=20)
    args = parser.parse_args()

    data = make_data()
    counts = {name: 0 for name in NAMES}
    bests = []
    for r in range(args.runs):
        best = gp_run(data, seed=1000 + r)
        bests.append(best)
        for f in features_used(best):
            counts[f] += 1

    print(f"Feature ranking: share of {args.runs} runs whose best model uses the feature")
    for name in NAMES:
        mark = "  <- relevant" if name in ("x2", "x5", "x7") else ""
        print(f"  {name}: {'#' * round(20 * counts[name] / args.runs):<20} {counts[name] / args.runs:5.0%}{mark}")

    top = max(bests, key=lambda t: (accuracy(t, data), -size(t)))
    labels = [y for _, y in data]
    print(f"\nBest model (a constructed feature): {show(top)}")
    print(f"  separates the classes with accuracy {best_threshold_accuracy([evaluate(top, x) for x, _ in data], labels):.0%}")
    single = {n: best_threshold_accuracy([x[n] for x, _ in data], labels) for n in NAMES}
    n_best = max(single, key=single.get)
    print(f"  the best single original feature ({n_best}) reaches only {single[n_best]:.0%}")
    hand = [x["x2"] + x["x5"] - x["x7"] for x, _ in data]
    print(f"  the hand-built feature x2 + x5 - x7 reaches {best_threshold_accuracy(hand, labels):.0%}")
