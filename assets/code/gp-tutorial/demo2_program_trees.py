"""
Demo 2: Programs as trees
=========================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

Genetic programming (GP) represents a program as a tree:

  * Functions sit at the inner nodes:  +  -  *  /
  * Terminals sit at the leaves: the input x, and constants such as 1, 2, 3, 0.5

A tree is evaluated from the leaves up: each function node combines the
values computed by its two children. This script creates random trees with
the "grow" and "full" methods, prints them, and evaluates them step by step.

Run it with Python 3.8 or newer (no extra packages needed):

    python demo2_program_trees.py
"""

import random

# ------------------------------------------------------- the building blocks
# A tree is either
#   "x"                       the input variable (a terminal)
#   a number, e.g. 2.0        a constant (a terminal)
#   (op, left, right)         a function node with two subtrees
FUNCTIONS = ["+", "-", "*", "/"]
CONSTANTS = [1.0, 2.0, 3.0, 0.5]


def protected_div(a, b):
    """Division that never crashes: dividing by (almost) zero returns 1.
    GP needs this because random programs often divide by zero."""
    return 1.0 if abs(b) < 1e-6 else a / b


OPERATIONS = {
    "+": lambda a, b: a + b,
    "-": lambda a, b: a - b,
    "*": lambda a, b: a * b,
    "/": protected_div,
}


def random_terminal():
    """Return x (60% of the time) or a random constant."""
    return "x" if random.random() < 0.6 else random.choice(CONSTANTS)


def random_tree(max_depth, method="grow"):
    """Create a random tree no deeper than max_depth.

    method="full": every branch has exactly max_depth levels of functions.
    method="grow": branches may stop early, giving trees of varied shapes.
    """
    if max_depth == 0 or (method == "grow" and random.random() < 0.35):
        return random_terminal()
    op = random.choice(FUNCTIONS)
    return (op, random_tree(max_depth - 1, method), random_tree(max_depth - 1, method))


def evaluate(tree, x):
    """Run the program: evaluate the tree for input x, from the leaves up."""
    if tree == "x":
        return x
    if isinstance(tree, float):
        return tree
    op, left, right = tree
    return OPERATIONS[op](evaluate(left, x), evaluate(right, x))


def to_string(tree):
    """Write the tree as a familiar formula, e.g. (x * x) + x."""
    if not isinstance(tree, tuple):
        return "x" if tree == "x" else f"{tree:g}"
    op, left, right = tree
    return f"({to_string(left)} {op} {to_string(right)})"


def size(tree):
    """Number of nodes in the tree."""
    return 1 if not isinstance(tree, tuple) else 1 + size(tree[1]) + size(tree[2])


def depth(tree):
    """Number of edges on the longest path from the root to a leaf."""
    return 0 if not isinstance(tree, tuple) else 1 + max(depth(tree[1]), depth(tree[2]))


def show(tree, x, indent=""):
    """Print the tree sideways (root on the left) with the value each node
    computes for input x. This is exactly what Demo 2 draws in the browser."""
    label = tree if isinstance(tree, str) else (f"{tree:g}" if isinstance(tree, float) else tree[0])
    print(f"{indent}{label}   = {evaluate(tree, x):g}")
    if isinstance(tree, tuple):
        show(tree[1], x, indent + "    ")
        show(tree[2], x, indent + "    ")


if __name__ == "__main__":
    x = 1.0
    for method in ["grow", "full"]:
        tree = random_tree(3, method)
        print(f"=== A random tree made with the '{method}' method (max depth 3) ===")
        print("Program :", to_string(tree))
        print(f"Size    : {size(tree)} nodes, depth {depth(tree)}")
        print(f"Output  : {evaluate(tree, x):g} when x = {x:g}")
        print("Each node and the value it computes (children are indented):")
        show(tree, x)
        print()

    # Evaluate one program for several inputs, like moving the x slider
    tree = ("+", ("*", "x", "x"), "x")          # the program x * x + x
    print("The program", to_string(tree), "for several inputs:")
    for x in [-2, -1, 0, 1, 2]:
        print(f"  x = {x:2d}  ->  {evaluate(tree, x):g}")
