"""
Demo 8: Teach the computer your own interpretability measure
===========================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

Interpretability is subjective. Following the idea of Virgolin et al.
(Section III-E of the survey), we LEARN an interpretability measure from human
answers. Each formula is described by four features:

    size, number of operations, number of non-arithmetic operations,
    number of nested (consecutive) non-arithmetic operations

You are repeatedly shown two random formulas and pick the one that is easier
to understand. A Bradley-Terry (logistic) model learns weights w so that

    P(A is easier than B) = sigmoid( w . (features(B) - features(A)) )

A positive weight means "more of this feature makes a formula harder for you".
The learned score -w . features can then be used as a GP fitness objective,
as in the human-in-the-loop system ML-PIE.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp8_learn_interpretability.py              # answer questions yourself
    python xgp8_learn_interpretability.py --simulate   # a simulated user who dislikes exp/log
"""

import argparse
import math
import random

BINARY = ["+", "-", "*", "/"]
UNARY = ["sin", "exp", "log"]
FEATURE_NAMES = ["size", "operations", "non-arithmetic ops", "nested non-arithmetic ops"]


def random_formula(rng, d, full):
    if d == 0 or (not full and rng.random() < 0.35):
        return rng.choice([1, 2, 3]) if rng.random() < 0.25 else rng.choice("xyz")
    op = rng.choice(BINARY + UNARY)
    if op in UNARY:
        return (op, random_formula(rng, d - 1, full))
    return (op, random_formula(rng, d - 1, full), random_formula(rng, d - 1, full))


def show(t):
    if not isinstance(t, tuple):
        return str(t)
    if t[0] in UNARY:
        return f"{t[0]}({show(t[1])})"
    return f"({show(t[1])} {t[0]} {show(t[2])})"


def nodes(t, parent=None):
    yield t, parent
    if isinstance(t, tuple):
        for c in t[1:]:
            yield from nodes(c, t)


def features(t):
    all_nodes = list(nodes(t))
    is_na = lambda n: isinstance(n, tuple) and n[0] in UNARY
    return [len(all_nodes),
            sum(isinstance(n, tuple) for n, _ in all_nodes),
            sum(is_na(n) for n, _ in all_nodes),
            sum(is_na(n) and is_na(p) for n, p in all_nodes)]


def make_pool(n=40, seed=21):
    rng, pool, seen = random.Random(seed), [], set()
    while len(pool) < n:
        t = random_formula(rng, 1 + rng.randrange(4), rng.random() < 0.3)
        s = show(t)
        if s in seen or not 3 <= len(list(nodes(t))) <= 19 or not any(c in s for c in "xyz"):
            continue
        seen.add(s)
        pool.append((s, features(t)))
    return pool


def fit(pool, answers, steps=400, lr=0.2, l2=0.05):
    """answers: list of (easier index, harder index). Returns standardised weights."""
    k = len(FEATURE_NAMES)
    mu = [sum(p[1][j] for p in pool) / len(pool) for j in range(k)]
    sd = [math.sqrt(sum((p[1][j] - mu[j]) ** 2 for p in pool) / len(pool)) or 1 for j in range(k)]
    w = [0.0] * k
    for _ in range(steps):
        grad = [0.0] * k
        for a, b in answers:
            d = [(pool[b][1][j] - pool[a][1][j]) / sd[j] for j in range(k)]
            p = 1 / (1 + math.exp(-sum(w[j] * d[j] for j in range(k))))
            for j in range(k):
                grad[j] += (p - 1) * d[j]
        w = [w[j] - lr * (grad[j] / max(1, len(answers)) + l2 * w[j]) for j in range(k)]
    return w, sd


def report(pool, w, sd):
    print("\nLearned weights (positive = makes formulas harder for you):")
    for name, wj in zip(FEATURE_NAMES, w):
        print(f"  {name:<27} {wj:+.2f}")
    score = lambda p: -sum(w[j] * p[1][j] / sd[j] for j in range(len(w)))
    ranked = sorted(pool, key=score, reverse=True)
    print("Easiest for you:", " | ".join(p[0] for p in ranked[:3]))
    print("Hardest for you:", " | ".join(p[0] for p in ranked[-3:]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Learn a personal interpretability measure")
    parser.add_argument("--questions", type=int, default=15)
    parser.add_argument("--simulate", action="store_true", help="use a simulated user instead of asking you")
    args = parser.parse_args()

    pool, rng, answers = make_pool(), random.Random(), []
    for q in range(args.questions):
        a, b = rng.sample(range(len(pool)), 2)
        if args.simulate:
            # a simulated user who mostly dislikes non-arithmetic functions, and a bit size
            cost = lambda i: 3 * pool[i][1][2] + 0.3 * pool[i][1][0] + rng.gauss(0, 0.5)
            first_easier = cost(a) <= cost(b)
        else:
            print(f"\nQuestion {q + 1}:  A = {pool[a][0]}\n              B = {pool[b][0]}")
            first_easier = input("Which is easier to understand, A or B? ").strip().upper() != "B"
        answers.append((a, b) if first_easier else (b, a))
    w, sd = fit(pool, answers)
    report(pool, w, sd)
