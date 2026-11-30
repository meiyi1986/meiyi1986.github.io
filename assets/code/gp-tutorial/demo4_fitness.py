"""
Demo 4: Fitness - how good is a program?
========================================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

In symbolic regression, GP looks for a formula that fits some data. Here the
hidden formula is x^2 + x, and we only see 21 sample points between -1 and 1.

The fitness of a program is its root mean squared error (RMSE) on the data:
run the program on every input, square each error, average them, and take the
square root. Lower is better, and 0 means a perfect fit. Each data point
(an input x and its target output y) is called a fitness case.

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

    # The fitness cases behind one fitness value: the table under the chart
    # in the browser demo. Change NAME to see the table for another candidate.
    NAME = "x * x + 1"
    tree = CANDIDATES[NAME]
    print(f"\nFitness cases for the program '{NAME}'")
    print("Each fitness case is an input x and the output y the program should produce.\n")
    print(f"{'#':>3} {'input x':>8} {'target y':>9} {'output':>8} {'error':>8} {'squared':>8}")
    sse = 0.0
    for i, (x, y) in enumerate(DATA, start=1):
        output = evaluate(tree, x)
        error = output - y
        sse += error ** 2
        print(f"{i:>3} {x:>8.2f} {y:>9.4f} {output:>8.4f} {error:>+8.4f} {error ** 2:>8.4f}")
    mse = sse / len(DATA)
    print(f"\nSum of squared errors over the {len(DATA)} fitness cases = {sse:.4f}")
    print(f"Mean squared error = {sse:.4f} / {len(DATA)} = {mse:.4f}")
    print(f"RMSE (the fitness)  = sqrt({mse:.4f}) = {math.sqrt(mse):.3f}")
