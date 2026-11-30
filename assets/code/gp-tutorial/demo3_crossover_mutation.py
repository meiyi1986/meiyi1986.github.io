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

The script walks through each operator step by step, exactly like the
"Next step" button in the browser demo:

  Crossover: 1. select two parents  2. choose a point in parent 1
             3. choose a point in parent 2  4. swap the subtrees
             5. check the depth limit
  Mutation:  1. select a parent  2. choose a mutation point
             3. grow a new random subtree  4. replace the old subtree
             5. check the depth limit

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


def size(tree):
    return 1 if not isinstance(tree, tuple) else 1 + size(tree[1]) + size(tree[2])


def describe(tree, path):
    """Explain a chosen node, e.g. "the '*' node (a function, at depth 1)"."""
    node = get_subtree(tree, path)
    kind = "a function" if isinstance(node, tuple) else "a leaf"
    symbol = node[0] if isinstance(node, tuple) else to_string(node)
    return f"the '{symbol}' node ({kind}, at depth {len(path)}); its subtree is {to_string(node)}"


def crossover_step_by_step(parent1, parent2):
    print("=== Subtree crossover, step by step ===")
    print("Step 1: select two parents. (In a real GP run they come from tournament")
    print("        selection; here they are two random programs.)")
    print("   Parent 1:", to_string(parent1))
    print("   Parent 2:", to_string(parent2))
    for attempt in range(1, 11):
        p1, p2 = random_node(parent1), random_node(parent2)
        print("Step 2: choose a crossover point in parent 1. GP picks a function node 90% of")
        print("        the time and a leaf 10% of the time.")
        print("   Picked", describe(parent1, p1))
        print("Step 3: choose a crossover point in parent 2, the same way.")
        print("   Picked", describe(parent2, p2))
        s1, s2 = get_subtree(parent1, p1), get_subtree(parent2, p2)
        child1 = replace_subtree(parent1, p1, s2)
        child2 = replace_subtree(parent2, p2, s1)
        print("Step 4: swap the two subtrees.")
        print("   Child 1 (parent 1 with parent 2's subtree):", to_string(child1))
        print("   Child 2 (parent 2 with parent 1's subtree):", to_string(child2))
        print(f"Step 5: check the depth limit ({MAX_DEPTH}). Children have depth "
              f"{depth(child1)} and {depth(child2)}.")
        if depth(child1) <= MAX_DEPTH and depth(child2) <= MAX_DEPTH:
            print("   Both are within the limit, so both are accepted.")
            print(f"   Sizes: parents {size(parent1)} and {size(parent2)} nodes, "
                  f"children {size(child1)} and {size(child2)} nodes.")
            return child1, child2
        print(f"   Too deep: attempt {attempt} rejected, choose new points.\n")
    return parent1, parent2


def mutation_step_by_step(parent):
    print("\n=== Subtree mutation, step by step ===")
    print("Step 1: select a parent. (In a real GP run it comes from tournament selection.)")
    print("   Parent:", to_string(parent))
    for attempt in range(1, 11):
        p = random_node(parent)
        print("Step 2: choose a mutation point (function node 90%, leaf 10%).")
        print("   Picked", describe(parent, p), "- this subtree will be thrown away.")
        max_d = random.randint(1, 3)
        new_subtree = random_tree(max_d, "grow")
        print(f"Step 3: grow a brand-new random subtree (grow method, maximum depth {max_d}),")
        print("        from the same function and terminal sets.")
        print("   New subtree:", to_string(new_subtree))
        child = replace_subtree(parent, p, new_subtree)
        print("Step 4: replace the old subtree with the new one.")
        print("   Child:", to_string(child))
        print(f"Step 5: check the depth limit ({MAX_DEPTH}). The child has depth {depth(child)}.")
        if depth(child) <= MAX_DEPTH:
            print(f"   Within the limit, so it is accepted. Size: parent {size(parent)} nodes, "
                  f"child {size(child)} nodes.")
            return child
        print(f"   Too deep: attempt {attempt} rejected, try again.\n")
    return parent


if __name__ == "__main__":
    # Two random parents; regenerate until each has at least two levels,
    # so the example is interesting (the browser demo does the same).
    parent1, parent2 = random_tree(3), random_tree(3)
    while depth(parent1) < 2:
        parent1 = random_tree(3)
    while depth(parent2) < 2:
        parent2 = random_tree(3)

    crossover_step_by_step(parent1, parent2)
    mutation_step_by_step(parent1)
