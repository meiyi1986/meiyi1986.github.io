"""
Demo 2: Sampling a random program tree, step by step
====================================================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

Genetic programming (GP) represents a program as a tree built from two sets:

  * Function set F = {+, -, *, /}: inner nodes, each takes two inputs
  * Terminal set T = {x, 1, 2, 3, 0.5}: leaves, which take no inputs

A random tree is sampled top-down. Starting from an empty root slot, GP fills
the slots one at a time, depth first and left to right. For each slot it
decides "function or terminal?", then picks a symbol from that set. Choosing a
function opens two new empty slots below it; choosing a terminal ends the
branch. Two classic methods differ only in the "function or terminal?" rule:

  * full: every slot above the maximum depth is a function
  * grow: below the root, a random number decides (terminal with
          probability 0.35, otherwise function)

In both methods a slot at the maximum depth must be a terminal, and in this
demo the root is always a function, so the program is more than one leaf.

This script prints every decision, like the "Next step" button in the
browser, then evaluates the finished tree.

Run it with Python 3.8 or newer (no extra packages needed):

    python demo2_program_trees.py
"""

import random

# ------------------------------------------------------- the building blocks
# A tree is either
#   "x"                       the input variable (a terminal)
#   a number, e.g. 2.0        a constant (a terminal)
#   (op, left, right)         a function node with two subtrees
FUNCTIONS = ["+", "-", "*", "/"]          # the function set F
CONSTANTS = [1.0, 2.0, 3.0, 0.5]          # the terminal set T is {x} plus these
P_TERMINAL_GROW = 0.35                    # grow: chance a slot becomes a terminal
P_X = 0.6                                 # chance a terminal is x (not a constant)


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


def label(tree):
    """The symbol shown in a node."""
    if tree == "x":
        return "x"
    if isinstance(tree, float):
        return f"{tree:g}"
    return tree[0]


# --------------------------------------------------- sampling, step by step
def sample_tree(max_depth, method, verbose=True):
    """Sample a random tree with the 'grow' or 'full' method.

    The recursion fills slots depth first, left to right, so the printed
    steps come out in exactly the order the browser demo shows them.
    """
    step = [0]  # a counter shared by the nested function

    def fill(depth, where):
        step[0] += 1
        say = print if verbose else (lambda *a, **k: None)
        say(f"Step {step[0]}: fill the slot at depth {depth}, {where}.")

        # 1. Function or terminal?
        if depth == max_depth:
            choose_function = False
            say(f"   This slot is at the maximum depth ({max_depth}), so it must be a terminal.")
        elif method == "full":
            choose_function = True
            say("   Full method: every slot above the maximum depth is a function.")
        elif depth == 0:
            choose_function = True
            say("   The root is always a function, so the program is more than a single leaf.")
        else:
            r = random.random()
            choose_function = r >= P_TERMINAL_GROW
            say(f"   Grow method: random number r = {r:.2f}; r < {P_TERMINAL_GROW} means terminal, "
                f"otherwise function -> {'function' if choose_function else 'terminal'}.")

        # 2. Pick a symbol from the chosen set
        if choose_function:
            op = random.choice(FUNCTIONS)
            say(f"   Pick a function from F = {{{', '.join(FUNCTIONS)}}}: '{op}'. "
                f"It takes two inputs, so two new empty slots appear below it.")
            left = fill(depth + 1, f"the left input of '{op}'")
            right = fill(depth + 1, f"the right input of '{op}'")
            return (op, left, right)

        r = random.random()
        terminal = "x" if r < P_X else random.choice(CONSTANTS)
        say(f"   Pick a terminal: x with probability {P_X}, otherwise a random constant "
            f"(r = {r:.2f}) -> '{label(terminal)}'. A terminal is a leaf, so this branch is finished.")
        return terminal

    return fill(0, "the root")


# ------------------------------------------------------- using the tree
def evaluate(tree, x):
    """Run the program: evaluate the tree for input x, from the leaves up."""
    if tree == "x":
        return x
    if isinstance(tree, float):
        return tree
    op, left, right = tree
    return OPERATIONS[op](evaluate(left, x), evaluate(right, x))


def to_string(tree):
    """Write the tree as a familiar formula, e.g. ((x * x) + x)."""
    if not isinstance(tree, tuple):
        return label(tree)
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
    computes for input x: the grey numbers in the browser demo."""
    print(f"{indent}{label(tree)}   = {evaluate(tree, x):g}")
    if isinstance(tree, tuple):
        show(tree[1], x, indent + "    ")
        show(tree[2], x, indent + "    ")


if __name__ == "__main__":
    print("Function set F = {+, -, *, /}   (/ is protected: x / 0 returns 1)")
    print("Terminal set T = {x, 1, 2, 3, 0.5}\n")

    x = 1.0
    for method in ["grow", "full"]:
        print(f"=== Sampling a tree with the '{method}' method (maximum depth 3) ===")
        tree = sample_tree(3, method)
        print("\nDone: every slot is filled.")
        print("Program :", to_string(tree))
        print(f"Size    : {size(tree)} nodes, depth {depth(tree)}")
        print(f"Output  : {evaluate(tree, x):g} when x = {x:g}")
        print("Each node and the value it computes (children are indented):")
        show(tree, x)
        print()
