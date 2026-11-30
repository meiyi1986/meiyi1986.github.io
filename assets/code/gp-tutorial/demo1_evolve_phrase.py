"""
Demo 1: Evolve a phrase with a genetic algorithm
=================================================

From the interactive tutorial "Genetic Programming: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-tutorial/

NOTE: this demo is a GENETIC ALGORITHM (GA), not genetic programming (GP).
Each candidate is a fixed-length string of letters, not a program. GP (Demos
2-5) runs the same evolutionary loop on programs represented as trees.

A population of random strings evolves towards a target phrase, showing the
evolutionary loop that GP is built on:

    1. Evaluate  - score each candidate with a fitness function
    2. Select    - fitter candidates are more likely to become parents
    3. Vary      - crossover mixes two parents; mutation makes random changes
    4. Replace   - the children form the next generation; repeat

Run it with Python 3.8 or newer (no extra packages needed):

    python demo1_evolve_phrase.py

Try changing the settings below, for example MUTATION_RATE = 0 or
TOURNAMENT_SIZE = 1, and see what happens.
"""

import random

# ----------------------------------------------------------------- settings
TARGET = "GENETIC PROGRAMMING"   # the phrase we want to evolve (A-Z and space)
POPULATION_SIZE = 200            # number of candidate strings per generation
MUTATION_RATE = 0.02             # probability that each letter is mutated
TOURNAMENT_SIZE = 3              # candidates compared when choosing a parent
MAX_GENERATIONS = 2000           # stop after this many generations
SEED = None                      # set to an integer for repeatable runs

ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ "


def fitness(candidate):
    """Number of letters that already match the target (higher is better)."""
    return sum(1 for c, t in zip(candidate, TARGET) if c == t)


def random_candidate():
    """A random string with the same length as the target."""
    return "".join(random.choice(ALPHABET) for _ in TARGET)


def tournament_select(population, scores):
    """Tournament selection: pick a few candidates at random, return the best.

    A larger tournament means stronger selection pressure. With a tournament
    of size 1 the parent is chosen completely at random (no selection).
    """
    contestants = random.sample(range(len(population)), TOURNAMENT_SIZE)
    best = max(contestants, key=lambda i: scores[i])
    return population[best]


def crossover(parent1, parent2):
    """One-point crossover: the child takes the start of parent 1 and the end
    of parent 2, cut at a random position."""
    cut = random.randrange(len(TARGET))
    return parent1[:cut] + parent2[cut:]


def mutate(candidate):
    """Replace each letter by a random one with probability MUTATION_RATE."""
    return "".join(random.choice(ALPHABET) if random.random() < MUTATION_RATE else c
                   for c in candidate)


def evolve():
    population = [random_candidate() for _ in range(POPULATION_SIZE)]

    for generation in range(MAX_GENERATIONS + 1):
        # 1. Evaluate every candidate
        scores = [fitness(c) for c in population]
        best_index = max(range(POPULATION_SIZE), key=lambda i: scores[i])
        best, best_score = population[best_index], scores[best_index]
        print(f"generation {generation:4d}   {best}   {best_score}/{len(TARGET)} letters correct")

        if best_score == len(TARGET):
            print(f"\nSolved in {generation} generations!")
            print(f"A random guess would succeed with probability 1 in 27^{len(TARGET)}.")
            return

        # 2-4. Select parents, create children, and replace the population.
        # Elitism: the best candidate is copied into the next generation unchanged,
        # so the best solution found so far is never lost.
        next_population = [best]
        while len(next_population) < POPULATION_SIZE:
            parent1 = tournament_select(population, scores)
            parent2 = tournament_select(population, scores)
            child = mutate(crossover(parent1, parent2))
            next_population.append(child)
        population = next_population

    print("\nStopped: the maximum number of generations was reached.")


if __name__ == "__main__":
    if SEED is not None:
        random.seed(SEED)
    evolve()
