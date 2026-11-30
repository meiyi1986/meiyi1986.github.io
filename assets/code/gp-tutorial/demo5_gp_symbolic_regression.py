"""
Demo 5: Genetic programming for symbolic regression
====================================================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

A complete, self-contained genetic programming (GP) system. It evolves a
formula that fits 21 data points sampled from a hidden target function, using
the same algorithm as Demo 5 in the browser:

  1. Create a random population with ramped half-and-half initialisation.
  2. Measure every program's error (RMSE) on the data.
  3. Choose parents by tournament selection.
  4. Make each child with one operator: subtree crossover (80% of children),
     subtree mutation (the mutation rate) or reproduction (copy, the rest).
     The best program always survives (elitism).
  5. Repeat until a perfect fit is found or the generations run out.

Run it with Python 3.8 or newer (no extra packages needed):

    python demo5_gp_symbolic_regression.py
    python demo5_gp_symbolic_regression.py --target sine --generations 200 --parsimony
    python demo5_gp_symbolic_regression.py --tournament 1      # no selection pressure
    python demo5_gp_symbolic_regression.py --plot              # needs matplotlib

Use --help to see all options.
"""

import argparse
import math
import random

# ======================================================= building blocks
# A program is a tree: "x", a constant (float), or a tuple (op, left, right).
FUNCTIONS = ["+", "-", "*", "/"]
CONSTANTS = [1.0, 2.0, 3.0, 0.5]


def protected_div(a, b):
    """Dividing by (almost) zero returns 1, so every program can run."""
    return 1.0 if abs(b) < 1e-6 else a / b


OPERATIONS = {
    "+": lambda a, b: a + b,
    "-": lambda a, b: a - b,
    "*": lambda a, b: a * b,
    "/": protected_div,
}

# The target functions offered in the browser demo, with their input ranges.
TARGETS = {
    "koza":  ("x^4 + x^3 + x^2 + x", lambda x: x**4 + x**3 + x**2 + x, -1.0, 1.0),
    "quad":  ("x^2 + x",             lambda x: x**2 + x,               -1.0, 1.0),
    "cubic": ("x^3 - x",             lambda x: x**3 - x,               -1.5, 1.5),
    "shift": ("2x^2 - 3",            lambda x: 2 * x**2 - 3,           -2.0, 2.0),
    "sine":  ("sin(x)",              math.sin,                         -3.0, 3.0),
}


# ====================================================== tree utilities
def random_tree(max_depth, method):
    """'full' fills every branch to max_depth; 'grow' may stop branches early."""
    if max_depth == 0 or (method == "grow" and random.random() < 0.35):
        return "x" if random.random() < 0.6 else random.choice(CONSTANTS)
    op = random.choice(FUNCTIONS)
    return (op, random_tree(max_depth - 1, method), random_tree(max_depth - 1, method))


def evaluate(tree, x):
    if tree == "x":
        return x
    if isinstance(tree, float):
        return tree
    op, left, right = tree
    return OPERATIONS[op](evaluate(left, x), evaluate(right, x))


def size(tree):
    return 1 if not isinstance(tree, tuple) else 1 + size(tree[1]) + size(tree[2])


def depth(tree):
    return 0 if not isinstance(tree, tuple) else 1 + max(depth(tree[1]), depth(tree[2]))


def to_string(tree):
    if not isinstance(tree, tuple):
        return "x" if tree == "x" else f"{tree:g}"
    op, left, right = tree
    return f"({to_string(left)} {op} {to_string(right)})"


# Nodes are addressed by their path from the root: () is the root,
# (1,) its left child, (2, 1) the left child of its right child, and so on.
def all_paths(tree, path=()):
    paths = [path]
    if isinstance(tree, tuple):
        paths += all_paths(tree[1], path + (1,)) + all_paths(tree[2], path + (2,))
    return paths


def get_subtree(tree, path):
    for step in path:
        tree = tree[step]
    return tree


def replace_subtree(tree, path, new_subtree):
    if not path:
        return new_subtree
    node = list(tree)
    node[path[0]] = replace_subtree(tree[path[0]], path[1:], new_subtree)
    return tuple(node)


def random_node(tree):
    """Choose a function node 90% of the time, a leaf otherwise (as in Koza's GP)."""
    paths = all_paths(tree)
    inner = [p for p in paths if isinstance(get_subtree(tree, p), tuple)]
    leaves = [p for p in paths if not isinstance(get_subtree(tree, p), tuple)]
    return random.choice(inner) if inner and random.random() < 0.9 else random.choice(leaves)


# ===================================================== genetic operators
def crossover(parent1, parent2, max_depth):
    """One-offspring subtree crossover: insert a random subtree of parent2 at a
    random point of parent1. Retries if the child would exceed max_depth."""
    for _ in range(10):
        child = replace_subtree(parent1, random_node(parent1),
                                get_subtree(parent2, random_node(parent2)))
        if depth(child) <= max_depth:
            return child
    return parent1


def mutation(parent, max_depth):
    """Subtree mutation: replace a random subtree with a new random one."""
    for _ in range(10):
        child = replace_subtree(parent, random_node(parent),
                                random_tree(random.randint(1, 3), "grow"))
        if depth(child) <= max_depth:
            return child
    return parent


# ============================================================ fitness
def rmse(tree, data):
    """Root mean squared error on the data: the program's fitness (lower is better)."""
    total = 0.0
    for x, y in data:
        error = evaluate(tree, x) - y
        total += error * error
    result = math.sqrt(total / len(data))
    return result if math.isfinite(result) else 1e9


# ======================================================== the GP loop
def run_gp(args):
    name, target, lo, hi = TARGETS[args.target]
    data = [(lo + (hi - lo) * i / 20, target(lo + (hi - lo) * i / 20)) for i in range(21)]

    def score(ind):
        """Selection score: error, plus a small size penalty if parsimony is on."""
        error, tree = ind
        return error + (0.002 * size(tree) if args.parsimony else 0.0)

    def tournament(population):
        """Pick `tournament` programs at random (with replacement), return the best."""
        return min((random.choice(population) for _ in range(args.tournament)), key=score)

    # Ramped half-and-half: depths 2-4, alternating between 'full' and 'grow'
    population = []
    for i in range(args.population):
        tree = random_tree(2 + i % 3, "full" if i % 2 == 0 else "grow")
        population.append((rmse(tree, data), tree))

    print(f"Target: {name} on [{lo}, {hi}]   population {args.population}, "
          f"tournament {args.tournament}, mutation {args.mutation:.0%}, "
          f"parsimony {'on' if args.parsimony else 'off'}\n")
    print(f"{'gen':>4} {'best error':>12} {'best size':>10} {'avg size':>9}")

    history = []
    for generation in range(args.generations + 1):
        best_error, best_tree = min(population, key=lambda ind: ind[0])
        avg_size = sum(size(t) for _, t in population) / len(population)
        history.append((generation, best_error, avg_size))
        print(f"{generation:4d} {best_error:12.6f} {size(best_tree):10d} {avg_size:9.1f}")

        if best_error < 1e-6:
            print(f"\nPerfect fit found in generation {generation}!")
            break
        if generation == args.generations:
            break

        # Breed the next generation
        next_population = [min(population, key=score)]   # elitism
        while len(next_population) < args.population:
            r = random.random()
            if r < args.mutation:
                child = mutation(tournament(population)[1], args.max_depth)
            elif r < args.mutation + 0.8:
                child = crossover(tournament(population)[1], tournament(population)[1], args.max_depth)
            else:
                next_population.append(tournament(population))   # reproduction
                continue
            next_population.append((rmse(child, data), child))
        population = next_population

    best_error, best_tree = min(population, key=lambda ind: ind[0])
    print("\nBest program:", to_string(best_tree))
    print(f"Error (RMSE): {best_error:.6f}   size: {size(best_tree)} nodes")

    if args.plot:
        plot(data, best_tree, history, lo, hi, name)


def plot(data, tree, history, lo, hi, name):
    """Optional charts like the browser demo (requires: pip install matplotlib)."""
    import matplotlib.pyplot as plt
    xs = [lo + (hi - lo) * i / 200 for i in range(201)]
    fig, axes = plt.subplots(1, 3, figsize=(14, 4))
    axes[0].scatter(*zip(*data), label=f"target data: {name}")
    axes[0].plot(xs, [evaluate(tree, x) for x in xs], label="best program")
    axes[0].set_title("Best program vs data"); axes[0].legend()
    gens = [h[0] for h in history]
    axes[1].semilogy(gens, [max(h[1], 1e-6) for h in history])
    axes[1].set_title("Best error (log scale)"); axes[1].set_xlabel("generation")
    axes[2].plot(gens, [h[2] for h in history], color="orange")
    axes[2].set_title("Average program size"); axes[2].set_xlabel("generation")
    plt.tight_layout(); plt.show()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Genetic programming for symbolic regression")
    parser.add_argument("--target", choices=TARGETS, default="koza", help="target function (default: koza)")
    parser.add_argument("--population", type=int, default=300, help="population size (default: 300)")
    parser.add_argument("--generations", type=int, default=60, help="maximum generations (default: 60)")
    parser.add_argument("--tournament", type=int, default=4, help="tournament size (default: 4)")
    parser.add_argument("--mutation", type=float, default=0.1, help="mutation rate, 0 to 0.2 (default: 0.1)")
    parser.add_argument("--max-depth", type=int, default=8, help="maximum tree depth (default: 8)")
    parser.add_argument("--parsimony", action="store_true", help="penalise large programs")
    parser.add_argument("--seed", type=int, help="random seed for a repeatable run")
    parser.add_argument("--plot", action="store_true", help="show charts (needs matplotlib)")
    args = parser.parse_args()
    if args.seed is not None:
        random.seed(args.seed)
    run_gp(args)
