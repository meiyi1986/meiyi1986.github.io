"""
Demo 4: Fitness - how good is a program?
========================================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

In symbolic regression, GP looks for a formula that fits some data. Here the
hidden formula is x^2 + x, and we only see 21 sample points between -1 and 1.

The fitness of a program is its root mean squared error (RMSE) on the data:
run the program on every input, square each error, average them, and take the
square root. Lower is better, and 0 means a perfect fit.

Run it with Python 3.8 or newer (no extra packages needed):

    python demo4_fitness.py
"""

import math


def protected_div(a, b):
    return 1.0 if abs(b) < 1e-6 else a / b


OPERATIONS = {
    "+": lambda a, b: a + b,
    "-": lambda a, b: a - b,
    "*": lambda a, b: a * b,
    "/": protected_div,
}


def evaluate(tree, x):
    """A tree is "x", a constant, or (op, left, right)."""
    if tree == "x":
        return x
    if isinstance(tree, (int, float)):
        return tree
    op, left, right = tree
    return OPERATIONS[op](evaluate(left, x), evaluate(right, x))


# --------------------------------------------------------------- the data
def target(x):
    """The hidden formula. GP never sees this function, only the data below."""
    return x * x + x


DATA = [(x, target(x)) for x in (-1 + 2 * i / 20 for i in range(21))]


def rmse(tree, data):
    """Root mean squared error of a program on the data (its fitness)."""
    squared_errors = [(evaluate(tree, x) - y) ** 2 for x, y in data]
    return math.sqrt(sum(squared_errors) / len(squared_errors))


# ------------------------------------------- the candidates from the demo
CANDIDATES = {
    "x":         "x",
    "x * x":     ("*", "x", "x"),
    "x * x + 1": ("+", ("*", "x", "x"), 1.0),
    "x * x + x": ("+", ("*", "x", "x"), "x"),
}

if __name__ == "__main__":
    print(f"{'program':<12}{'RMSE':>8}   verdict")
    for name, tree in CANDIDATES.items():
        error = rmse(tree, DATA)
        verdict = ("perfect fit: this is the target program!" if error < 1e-9
                   else "close: small errors remain" if error < 0.3
                   else "poor fit: large errors")
        print(f"{name:<12}{error:8.3f}   {verdict}")

    # The individual errors behind one fitness value (the red bars in the demo)
    print("\nErrors of 'x * x + 1' at each data point:")
    for x, y in DATA[::4]:
        prediction = evaluate(CANDIDATES["x * x + 1"], x)
        print(f"  x = {x:5.2f}   target {y:6.3f}   program {prediction:6.3f}   error {prediction - y:+.3f}")
