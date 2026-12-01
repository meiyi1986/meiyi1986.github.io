"""
Demo 1: Spot the Clever Hans
============================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei, Q. Chen, A. Lensen, B. Xue and M. Zhang, "Explainable
Artificial Intelligence by Genetic Programming: A Survey", IEEE Transactions
on Evolutionary Computation, 27(3):621-641, 2023.

Two models learn to tell wolves from huskies from three facts about each photo:
weight (kg), blue eyes (0/1) and snow in the background (0/1).

  * The BLACK BOX is a logistic regression. It only reports an answer and a
    confidence, as a black-box model would.
  * The READABLE model is the best one-rule decision tree
    ("IF feature > threshold THEN Wolf"), the smallest tree GP could evolve.

In the training photos every wolf stands in snow, so the readable model learns
"snow -> wolf": a Clever Hans rule that the black box silently shares. Adding a
few counter-examples fixes it.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp1_clever_hans.py
"""

import math

FEATURES = ["weight", "blue eyes", "snow in background"]
# (label, weight, blue eyes, snow)
BIASED = [
    ("Wolf", 42, 0, 1), ("Wolf", 36, 0, 1), ("Wolf", 31, 1, 1), ("Wolf", 47, 0, 1), ("Wolf", 28, 0, 1), ("Wolf", 39, 1, 1),
    ("Husky", 24, 1, 0), ("Husky", 30, 1, 0), ("Husky", 21, 0, 0), ("Husky", 33, 1, 0), ("Husky", 26, 0, 0), ("Husky", 19, 1, 0),
]
EXTRA = [("Husky", 22, 1, 1), ("Husky", 27, 0, 1), ("Wolf", 44, 0, 0), ("Wolf", 38, 1, 0)]
TESTS = [("Husky", 23, 1, 1, "a husky playing in the snow"), ("Wolf", 41, 0, 0, "a wolf on a summer meadow"),
         ("Wolf", 45, 0, 1, "a wolf in the snow"), ("Husky", 25, 1, 0, "a husky on a lawn")]


def learn_rule(data):
    """Try every feature, threshold and direction; keep the most accurate rule
    (the first one found wins ties)."""
    best = None
    for j in range(3):
        values = sorted({d[j + 1] for d in data})
        thresholds = [values[0] - 1] + [(a + b) / 2 for a, b in zip(values, values[1:])]
        for th in thresholds:
            for direction in (1, -1):
                correct = sum(rule_predict((j, th, direction), d) == d[0] for d in data)
                if best is None or correct > best[0]:
                    best = (correct, (j, th, direction))
    return best[1]


def rule_predict(rule, d):
    j, th, direction = rule
    above = d[j + 1] > th if direction > 0 else d[j + 1] < th
    return "Wolf" if above else "Husky"


def rule_text(rule):
    j, th, direction = rule
    if j == 0:
        return f"IF weight {'>' if direction > 0 else '<'} {th:g} kg THEN Wolf ELSE Husky"
    return f"IF {'' if direction > 0 else 'NOT '}{FEATURES[j]} THEN Wolf ELSE Husky"


def learn_black_box(data, steps=3000, lr=0.1):
    """Logistic regression on standardised inputs, trained by gradient descent."""
    n = len(data)
    mu = [sum(d[j + 1] for d in data) / n for j in range(3)]
    sd = [math.sqrt(sum((d[j + 1] - mu[j]) ** 2 for d in data) / n) or 1 for j in range(3)]
    w, b = [0.0, 0.0, 0.0], 0.0

    def z(d):
        return b + sum(w[j] * (d[j + 1] - mu[j]) / sd[j] for j in range(3))

    for _ in range(steps):
        gw, gb = [0.0, 0.0, 0.0], 0.0
        for d in data:
            err = 1 / (1 + math.exp(-z(d))) - (d[0] == "Wolf")
            for j in range(3):
                gw[j] += err * (d[j + 1] - mu[j]) / sd[j]
            gb += err
        w = [w[j] - lr * (gw[j] / n + 0.01 * w[j]) for j in range(3)]
        b -= lr * gb / n
    return lambda d: 1 / (1 + math.exp(-z(d)))   # probability of "Wolf"


def report(title, data):
    print(f"\n=== {title} ({len(data)} training photos) ===")
    rule, box = learn_rule(data), learn_black_box(data)
    print("Readable model:", rule_text(rule))
    for t in TESTS:
        p = box(t)
        say_box = "Wolf" if p >= 0.5 else "Husky"
        say_gp = rule_predict(rule, t)
        mark = lambda s: "right" if s == t[0] else "WRONG"
        print(f"  {t[4]:<28} black box: {say_box:<5} ({max(p, 1 - p):.0%} sure, {mark(say_box)}),"
              f" readable: {say_gp:<5} ({mark(say_gp)})")


if __name__ == "__main__":
    report("Biased photos: every wolf is in the snow", BIASED)
    print("The readable rule exposes the shortcut: it looks at the snow, not the animal.")
    report("With huskies in snow and wolves on grass added", BIASED + EXTRA)
    print("Now the rule uses weight, a real difference between the animals.")
