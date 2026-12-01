"""
Demo 2: Be the model - a forward simulation test
================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

A human-grounded test of SIMULATABILITY: you are shown a model and an input,
and must work out the model's output yourself. The script times you.

Three models predict daily ice-cream sales from the temperature T (degrees C)
and rain R (1 = raining, 0 = dry):
  * a small GP model:     10*T - 50*R
  * a bloated GP model:   ((T*(5+5)) - (R*(60-10))) + ((T-T)*R)   (the same function!)
  * a tiny neural network with two tanh hidden units.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp2_simulatability.py            # interactive quiz
    python xgp2_simulatability.py --answers  # just print every model's answers
"""

import argparse
import math
import time


def small_gp(T, R):
    return 10 * T - 50 * R


def bloated_gp(T, R):
    return ((T * (5 + 5)) - (R * (60 - 10))) + ((T - T) * R)


def neural_net(T, R):
    h1 = math.tanh(0.09 * T - 1.2 * R - 1.5)
    h2 = math.tanh(0.05 * T + 0.8 * R - 0.6)
    return 150 + 160 * h1 + 70 * h2


MODELS = [
    ("Small GP model", "sales = 10 × T − 50 × R", small_gp),
    ("Bloated GP model", "sales = ((T × (5 + 5)) − (R × (60 − 10))) + ((T − T) × R)", bloated_gp),
    ("Neural network", "h1 = tanh(0.09·T − 1.2·R − 1.5)\n  h2 = tanh(0.05·T + 0.8·R − 0.6)\n  sales = 150 + 160·h1 + 70·h2", neural_net),
]
TASKS = [(25, 0), (18, 1), (31, 1), (12, 0)]


def quiz():
    results = []
    for (name, text, f), (T, R) in zip(MODELS, TASKS):
        print(f"\n{name}:\n  {text}")
        start = time.time()
        guess = input(f"What does it predict for T = {T}, R = {R}? ")
        secs = time.time() - start
        truth = f(T, R)
        try:
            ok = abs(float(guess) - truth) <= max(5, 0.05 * abs(truth))
        except ValueError:
            ok = False
        print(f"  The model says {truth:.1f}. {'Correct' if ok else 'Not quite'}, in {secs:.1f} s.")
        results.append((name, ok, secs))
    print("\nSummary (a forward simulation experiment with one participant: you):")
    for name, ok, secs in results:
        print(f"  {name:<18} {'correct' if ok else 'wrong':<8} {secs:5.1f} s")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="A forward simulation test of interpretability")
    parser.add_argument("--answers", action="store_true", help="print the answers instead of quizzing you")
    args = parser.parse_args()
    if args.answers:
        print("T   R   small GP   bloated GP   neural net")
        for T, R in TASKS:
            print(f"{T:<3} {R:<3} {small_gp(T, R):8.1f} {bloated_gp(T, R):12.1f} {neural_net(T, R):12.1f}")
    else:
        quiz()
