"""
Demo 3: Crossover and mutation on program trees
================================================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

Genetic programming (GP) creates new programs from old ones with two operators:

  * Subtree crossover: pick a random node in each of two parents and swap the
    subtrees below them. Children combine building blocks of both parents.
  * Subtree mutation: pick a random node and replace its subtree with a new
    random subtree. This brings brand-new material into the population.

Run it with Python 3.8 or newer (no extra packages needed):

    python demo3_crossover_mutation.py
"""

import random

# ------------------------------------------------------- the building blocks
# A tree is "x", a constant (float), or a tuple (op, left, right).
FUNCTIONS = ["+", "-", "*", "/"]
CONSTANTS = [1.0, 2.0, 3.0, 0.5]
MAX_DEPTH = 7          # children deeper than this are rejected, to limit growth


def random_tree(max_depth, method="grow"):
    """Create a random tree ('grow' allows early leaves, 'full' does not)."""
    if max_depth == 0 or (method == "grow" and random.random() < 0.35):
        return "x" if random.random() < 0.6 else random.choice(CONSTANTS)
    op = random.choice(FUNCTIONS)
    return (op, random_tree(max_depth - 1, method), random_tree(max_depth - 1, method))


def to_string(tree):
    if not isinstance(tree, tuple):
        return "x" if tree == "x" else f"{tree:g}"
    op, left, right = tree
    return f"({to_string(left)} {op} {to_string(right)})"


def depth(tree):
    return 0 if not isinstance(tree, tuple) else 1 + max(depth(tree[1]), depth(tree[2]))


# ------------------------------------------- addressing nodes inside a tree
# A node is identified by its path from the root: () is the root, (1,) is the
# left child of the root, (2, 1) is the left child of the root's right child.
def all_paths(tree, path=()):
    """List the paths of all nodes, in pre-order (root first)."""
    paths = [path]
    if isinstance(tree, tuple):
        paths += all_paths(tree[1], path + (1,))
        paths += all_paths(tree[2], path + (2,))
    return paths


def get_subtree(tree, path):
    for step in path:
        tree = tree[step]
    return tree


def replace_subtree(tree, path, new_subtree):
    """Return a copy of tree in which the node at path is replaced."""
    if not path:
        return new_subtree
    node = list(tree)
    node[path[0]] = replace_subtree(tree[path[0]], path[1:], new_subtree)
    return tuple(node)


def random_node(tree):
    """Pick a node to modify. As in Koza's GP, function (inner) nodes are chosen
    90% of the time, so that crossover usually swaps meaningful pieces."""
    paths = all_paths(tree)
    inner = [p for p in paths if isinstance(get_subtree(tree, p), tuple)]
    leaves = [p for p in paths if not isinstance(get_subtree(tree, p), tuple)]
    if inner and random.random() < 0.9:
        return random.choice(inner)
    return random.choice(leaves)


# --------------------------------------------------------------- operators
def subtree_crossover(parent1, parent2):
    """Swap a random subtree of parent1 with a random subtree of parent2.
    Returns two children plus the two swapped subtrees (for display)."""
    for _ in range(10):  # retry if a child would be too deep
        p1, p2 = random_node(parent1), random_node(parent2)
        s1, s2 = get_subtree(parent1, p1), get_subtree(parent2, p2)
        child1 = replace_subtree(parent1, p1, s2)
        child2 = replace_subtree(parent2, p2, s1)
        if depth(child1) <= MAX_DEPTH and depth(child2) <= MAX_DEPTH:
            return child1, child2, s1, s2
    return parent1, parent2, None, None


def subtree_mutation(parent):
    """Replace a random subtree of parent with a new random subtree."""
    for _ in range(10):
        p = random_node(parent)
        new_subtree = random_tree(random.randint(1, 3), "grow")
        child = replace_subtree(parent, p, new_subtree)
        if depth(child) <= MAX_DEPTH:
            return child, get_subtree(parent, p), new_subtree
    return parent, None, None


if __name__ == "__main__":
    # Two random parents; regenerate until each has at least two levels,
    # so the example is interesting (the browser demo does the same).
    parent1, parent2 = random_tree(3), random_tree(3)
    while depth(parent1) < 2:
        parent1 = random_tree(3)
    while depth(parent2) < 2:
        parent2 = random_tree(3)
    print("Parent 1:", to_string(parent1))
    print("Parent 2:", to_string(parent2))

    child1, child2, s1, s2 = subtree_crossover(parent1, parent2)
    print("\n--- Subtree crossover ---")
    print("Subtree taken from parent 1:", to_string(s1))
    print("Subtree taken from parent 2:", to_string(s2))
    print("Child 1 (parent 1 with parent 2's subtree):", to_string(child1))
    print("Child 2 (parent 2 with parent 1's subtree):", to_string(child2))

    child, removed, added = subtree_mutation(parent1)
    print("\n--- Subtree mutation of parent 1 ---")
    print("Removed subtree:", to_string(removed))
    print("New random subtree:", to_string(added))
    print("Child:", to_string(child))
