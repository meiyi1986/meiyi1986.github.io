"""
Demo 4: Simplify a bloated program, step by step
================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

Two kinds of explicit simplification (Section III-A5 of the survey):

  * GENOTYPIC: algebra rules that never change what the program computes,
    such as a - a -> 0, a / a -> 1, 0 * a -> 0, a + 0 -> a, 1 * a -> a and
    folding constants (2 * 0.5 -> 1).
  * PHENOTYPIC: a PERMUTATION TEST shuffles a subtree's outputs across the
    data points. If the model's error barely changes, the subtree contributes
    almost nothing and is replaced by its average output.

A program is a nested tuple: ("+", left, right), "x", or a number.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp4_simplification.py
"""

import math
import random

FUNCS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
         "/": lambda a, b: a / b if abs(b) > 1e-6 else 1.0}
DATA = [(x, x * x + x + 1) for x in [-2 + 0.2 * i for i in range(21)]]   # y = x^2 + x + 1

# x*(x+0) + (x-x)*3 + (x/x)*x + 2*0.5 + 0.01*x
BLOATED = ("+",
           ("+", ("*", "x", ("+", "x", 0)), ("*", ("-", "x", "x"), 3)),
           ("+", ("*", ("/", "x", "x"), "x"), ("+", ("*", 2, 0.5), ("*", 0.01, "x"))))


def evaluate(t, x):
    if t == "x":
        return x
    if not isinstance(t, tuple):
        return t
    return FUNCS[t[0]](evaluate(t[1], x), evaluate(t[2], x))


def size(t):
    return 1 + size(t[1]) + size(t[2]) if isinstance(t, tuple) else 1


def show(t):
    if not isinstance(t, tuple):
        return f"{t:g}" if isinstance(t, (int, float)) else t
    return f"({show(t[1])} {'×' if t[0] == '*' else '÷' if t[0] == '/' else t[0]} {show(t[2])})"


def rmse(t):
    return math.sqrt(sum((evaluate(t, x) - y) ** 2 for x, y in DATA) / len(DATA))


def is_const(t):
    return not isinstance(t, tuple) and t != "x"


# ------------------------------------------------------- genotypic rules
def rewrite(t):
    """Return (rule name, replacement) if a rule applies at the root of t."""
    if not isinstance(t, tuple):
        return None
    op, a, b = t
    if op == "-" and a == b:
        return "a − a → 0", 0
    if op == "/" and a == b and not is_const(a):
        return "a ÷ a → 1", 1
    if op == "*" and (a == 0 or b == 0):
        return "0 × a → 0", 0
    if op == "+" and (a == 0 or b == 0):
        return "a + 0 → a", b if a == 0 else a
    if op == "-" and b == 0:
        return "a − 0 → a", a
    if op == "*" and (a == 1 or b == 1):
        return "1 × a → a", b if a == 1 else a
    if op == "/" and b == 1:
        return "a ÷ 1 → a", a
    if is_const(a) and is_const(b):
        return "constant folding", round(FUNCS[op](a, b), 6)
    return None


def simplify_once(t):
    """Apply the first rule found, children before parents (bottom-up)."""
    if isinstance(t, tuple):
        for i in (1, 2):
            done = simplify_once(t[i])
            if done:
                name, before, new_child = done
                parts = list(t)
                parts[i] = new_child
                return name, before, tuple(parts)
    hit = rewrite(t)
    return (hit[0], t, hit[1]) if hit else None


# ---------------------------------------------- phenotypic: permutation test
def subtrees(t, path=()):
    yield path, t
    if isinstance(t, tuple):
        yield from subtrees(t[1], path + (1,))
        yield from subtrees(t[2], path + (2,))


def replace(t, path, sub):
    if not path:
        return sub
    parts = list(t)
    parts[path[0]] = replace(t[path[0]], path[1:], sub)
    return tuple(parts)


def error_with_outputs(t, path, outputs):
    """Error of t when the subtree at `path` returns the given output on each data point."""
    total = 0.0
    for (x, y), o in zip(DATA, outputs):
        total += (evaluate(replace(t, path, o), x) - y) ** 2
    return math.sqrt(total / len(DATA))


def permutation_test(t, repeats=20, seed=3):
    rng, base, results = random.Random(seed), rmse(t), []
    for path, sub in subtrees(t):
        if not path or not isinstance(sub, tuple):
            continue                                  # skip the root and the leaves
        outputs = [evaluate(sub, x) for x, _ in DATA]
        increase = 0.0
        for _ in range(repeats):
            shuffled = outputs[:]
            rng.shuffle(shuffled)
            increase += error_with_outputs(t, path, shuffled) - base
        results.append((increase / repeats, path, sub, sum(outputs) / len(outputs)))
    return sorted(results, key=lambda r: r[0])


if __name__ == "__main__":
    tree = BLOATED
    print(f"Start: size {size(tree)}, error {rmse(tree):.4f}\n  {show(tree)}\n")
    print("Genotypic simplification:")
    while True:
        step = simplify_once(tree)
        if not step:
            break
        name, before, tree = step
        print(f"  {name:<17} on {show(before):<14} -> size {size(tree):2d}: {show(tree)}")

    print("\nPhenotypic simplification (permutation test, error increase when shuffled):")
    results = permutation_test(tree)
    for inc, path, sub, avg in results:
        print(f"  {show(sub):<28} {inc:8.4f}")
    inc, path, sub, avg = results[0]
    if inc < 0.05:
        avg = round(avg, 3) + 0.0          # + 0.0 turns -0.0 into 0.0
        print(f"  -> {show(sub)} barely matters: replace it by its average output {avg:g}")
        tree = replace(tree, path, avg)
        while True:
            step = simplify_once(tree)
            if not step:
                break
            name, before, tree = step
            print(f"  {name:<17} on {show(before):<14} -> size {size(tree):2d}: {show(tree)}")

    print(f"\nDone: size {size(BLOATED)} -> {size(tree)}, error {rmse(BLOATED):.4f} -> {rmse(tree):.4f}")
    print(f"  {show(tree)}")
