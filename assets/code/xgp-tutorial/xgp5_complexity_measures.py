"""
Demo 5: Which model is simplest? It depends on the measure
=========================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

Measures of model complexity from Section III-B of the survey:

  size                   number of nodes
  depth                  longest path from the root to a leaf
  visitation length      sum of the sizes of all subtrees (also called
                         expressional complexity): deep, lopsided trees score higher
  non-arith. ops         sin, cos, exp, log ... (harder to picture than + - * /)
  nested non-arith.      non-arithmetic functions applied directly to the
                         output of another non-arithmetic function, e.g. sin(exp(.))
  slope changes          a simple functional (behavioural) measure of curvature:
                         how often the slope changes sign for x in [-3, 3]

A program is a nested tuple: ("+", left, right), ("sin", child), "x", or a number.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp5_complexity_measures.py
    python xgp5_complexity_measures.py --sort curv
"""

import argparse
import math

BINARY = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
          "/": lambda a, b: a / b if abs(b) > 1e-6 else 1.0}
UNARY = {"sin": math.sin, "cos": math.cos, "exp": lambda a: math.exp(min(a, 20)),
         "log": lambda a: math.log(abs(a) + 1e-6)}          # the non-arithmetic functions

MODELS = {
    "A": ("+", ("+", "x", "x"), ("+", "x", "x")),             # balanced
    "B": ("+", "x", ("+", "x", ("+", "x", "x"))),             # same size, skewed
    "C": ("*", ("*", "x", "x"), "x"),                         # a cubic
    "D": ("+", ("sin", "x"), "x"),                            # one non-arithmetic function
    "E": ("sin", ("exp", ("*", "x", "x"))),                   # nested non-arithmetic functions
    "F": ("*", ("cos", ("*", 3, "x")), ("sin", "x")),         # small but wiggly
}


def evaluate(t, x):
    if t == "x":
        return x
    if not isinstance(t, tuple):
        return t
    if t[0] in UNARY:
        return UNARY[t[0]](evaluate(t[1], x))
    return BINARY[t[0]](evaluate(t[1], x), evaluate(t[2], x))


def nodes(t, parent=None):
    """Yield (node, parent) for every node."""
    yield t, parent
    if isinstance(t, tuple):
        for child in t[1:]:
            yield from nodes(child, t)


def size(t):
    return 1 + sum(size(c) for c in t[1:]) if isinstance(t, tuple) else 1


def depth(t):
    return 1 + max(depth(c) for c in t[1:]) if isinstance(t, tuple) else 0


def is_non_arith(t):
    return isinstance(t, tuple) and t[0] in UNARY


def slope_changes(t, lo=-3.0, hi=3.0, n=400):
    changes, prev = 0, 0
    for i in range(n + 1):
        x = lo + (hi - lo) * i / n
        s = evaluate(t, x + 1e-4) - evaluate(t, x)
        sign = 0 if abs(s) < 1e-9 else (1 if s > 0 else -1)
        if sign and prev and sign != prev:
            changes += 1
        if sign:
            prev = sign
    return changes


def measures(t):
    all_nodes = list(nodes(t))
    return {
        "size": size(t),
        "depth": depth(t),
        "vis": sum(size(n) for n, _ in all_nodes),
        "nao": sum(is_non_arith(n) for n, _ in all_nodes),
        "naoc": sum(is_non_arith(n) and is_non_arith(p) for n, p in all_nodes),
        "curv": slope_changes(t),
    }


def show(t):
    if not isinstance(t, tuple):
        return str(t)
    if t[0] in UNARY:
        return f"{t[0]}({show(t[1])})"
    return f"({show(t[1])} {t[0]} {show(t[2])})"


if __name__ == "__main__":
    cols = [("size", "size"), ("depth", "depth"), ("vis", "visit.len"), ("nao", "non-arith"),
            ("naoc", "nested"), ("curv", "slope chg")]
    parser = argparse.ArgumentParser(description="Compare complexity measures of GP models")
    parser.add_argument("--sort", choices=[c for c, _ in cols], default="size")
    args = parser.parse_args()

    table = {name: measures(t) for name, t in MODELS.items()}
    order = sorted(MODELS, key=lambda n: (table[n][args.sort], n))
    print(f"{'model':<28}" + "".join(f"{label:>10}" for _, label in cols))
    for name in order:
        print(f"{name}: {show(MODELS[name]):<25}" + "".join(f"{table[name][c]:>10}" for c, _ in cols))
    print(f"\nSorted by {args.sort}. Try --sort curv or --sort naoc: the ranking changes.")
