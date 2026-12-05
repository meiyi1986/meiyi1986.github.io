"""
Demo 9: An LLM as the crossover operator
========================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

A steady-state evolutionary algorithm for the TSP: a population of 8 tours,
two parents chosen by tournament, and one offspring per step, which replaces
the worst tour if it is shorter and not already in the population. Two
versions differ only in the crossover:

  blind: order crossover (copy a random slice of parent A, fill in the rest in
         parent B's order), followed half of the time by a random reversal;
  LLM:   a prompt lists the cities and both parents with their lengths and asks
         for a shorter tour. The answer is parsed and checked; an answer that is
         not a valid tour is discarded, but the call has been paid for.

By default the LLM is SIMULATED: it keeps the hops that both parents share and
joins the pieces with short hops, sometimes choosing a longer hop, and
sometimes forgets or repeats a city. It needs no packages and no API key, and
gives the same results as the browser demo:

    python emlco9_llm_crossover.py
    python emlco9_llm_crossover.py --instance 3 --offspring 2000 --bug-rate 0.3
    python emlco9_llm_crossover.py --average 20     # the numbers in the tutorial's caveat

To use a real LLM (Claude), install the SDK, set your API key and run:

    pip install anthropic
    export ANTHROPIC_API_KEY=...
    python emlco9_llm_crossover.py --llm claude --offspring 20

Each real call costs money and takes seconds; start with a few offspring.

Caveat: the simulator's results say nothing about how well a real LLM would
do: how it joins the pieces, how often it slips and how often it writes an
invalid tour are our own choices.
"""

import argparse
import math
import re


# ---------------------------------------------------------------- TSP basics
def mulberry32(seed):
    """The browser demos' random-number generator (returns floats in [0, 1))."""
    a = seed & 0xFFFFFFFF

    def rand():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return rand


def ri(n, rand):
    """A random integer in 0..n-1."""
    return int(rand() * n)


def make_instance(n, seed=1):
    """n uniformly random cities in the unit square, the same as the browser demo's for this seed."""
    rand = mulberry32((seed * 2654435761) % 2**32 or 1)
    pts = [(rand(), rand()) for _ in range(n)]
    dist = [[math.hypot(p[0] - q[0], p[1] - q[1]) for q in pts] for p in pts]
    return pts, dist


def tour_length(dist, tour):
    """Adds the edges in the same order as the browser, so the totals agree to the last digit."""
    total, n = 0.0, len(tour)
    for i in range(n):
        total += dist[tour[i]][tour[(i + 1) % n]]
    return total


def nearest_neighbour(dist):
    n, tour, seen = len(dist), [0], {0}
    while len(tour) < n:
        cur = tour[-1]
        nxt = min((j for j in range(n) if j not in seen), key=lambda j: dist[cur][j])
        tour.append(nxt)
        seen.add(nxt)
    return tour


# ------------------------------------------------------------ the LLM operator
def build_prompt(pts, A, B):
    s = f"You are given {len(pts)} cities with (x, y) coordinates:\n"
    s += "\n".join(f"{i}: ({p[0]:.2f}, {p[1]:.2f})" for i, p in enumerate(pts))
    s += "\n\nHere are two tours that visit every city once and return to the start, with their lengths (lower is better):\n"
    s += f"Tour A (length {A['L']:.3f}): {','.join(map(str, A['t']))}\n"
    s += f"Tour B (length {B['L']:.3f}): {','.join(map(str, B['t']))}\n\n"
    s += ("Write a new tour that is shorter than both. Visit every city exactly once. "
          "Answer with one line, the tour as a comma-separated list of city numbers.")
    return s


def parse_tour(text, n):
    """The tour in the answer, or None if it is not a permutation of 0..n-1.
    Takes the line with the most numbers, in case the LLM adds some words."""
    lines = [list(map(int, re.findall(r"\d+", line))) for line in text.splitlines()] or [[]]
    nums = max(lines, key=len)
    return nums if sorted(nums) == list(range(n)) else None


def shared_hops(A, B):
    """Undirected edges that both tours use, in the order of A."""
    n = len(A)
    inB = {frozenset((B[i], B[(i + 1) % n])) for i in range(n)}
    return [(A[i], A[(i + 1) % n]) for i in range(n) if frozenset((A[i], A[(i + 1) % n])) in inB]


class SimulatedLLM:
    """Answers as an LLM might: keep the shared hops, join the pieces with short hops."""

    def __init__(self, dist, bug_rate=0.1, slip=0.3):
        self.dist, self.bug_rate, self.slip = dist, bug_rate, slip

    def ask(self, prompt, A, B, rand):
        D, n = self.dist, len(self.dist)
        adj = [[] for _ in range(n)]
        for a, b in shared_hops(A["t"], B["t"]):
            adj[a].append(b)
            adj[b].append(a)
        used, t = [False] * n, []

        def follow(c):                             # follow shared hops to the other end of the piece
            prev = -1
            while True:
                t.append(c)
                used[c] = True
                nxt = [x for x in adj[c] if x != prev and not used[x]]
                if not nxt:
                    return c
                prev, c = c, nxt[0]

        cur = follow(A["t"][0])
        while len(t) < n:
            cand = [j for j in range(n) if not used[j] and sum(not used[x] for x in adj[j]) <= 1]
            cand.sort(key=lambda j: D[cur][j])
            k = 0
            while k < len(cand) - 1 and rand() < self.slip:   # now and then a longer hop than the shortest
                k += 1
            cur = follow(cand[k])
        if rand() < self.bug_rate:                 # an invalid answer: a city missing, or one city twice
            at = 1 + ri(n - 1, rand)
            if rand() < 0.5:
                del t[at]
            else:
                t.insert(at, t[ri(n, rand)])
        return ",".join(map(str, t))


class ClaudeLLM:
    """A real LLM. Needs `pip install anthropic` and an API key (ANTHROPIC_API_KEY)."""

    def __init__(self):
        import anthropic
        self.client = anthropic.Anthropic()

    def ask(self, prompt, A, B, rand):
        response = self.client.beta.messages.create(
            model="claude-opus-5-5",
            max_tokens=16000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",                  # if a request is declined, the API retries it on a fallback model
            messages=[{"role": "user", "content": prompt}],
        )
        if response.stop_reason == "refusal":
            return ""                             # treated as an invalid answer
        return "".join(block.text for block in response.content if block.type == "text")


# ------------------------------------------------------------ the blind operator
def order_crossover(A, B, rand):
    """Copy a slice of A, fill in the rest in B's order."""
    n = len(A)
    i, j = ri(n, rand), ri(n, rand)
    lo, hi = min(i, j), max(i, j)
    child, in_child = [-1] * n, set(A[lo:hi + 1])
    child[lo:hi + 1] = A[lo:hi + 1]
    pos = (hi + 1) % n
    for k in range(n):
        c = B[(hi + 1 + k) % n]
        if c not in in_child:
            child[pos] = c
            in_child.add(c)
            pos = (pos + 1) % n
    return child


def reverse(t, rand):
    """A random reversal (a 2-opt move), without checking the length."""
    n = len(t)
    i, j = ri(n, rand), ri(n, rand)
    lo, hi = min(i, j), max(i, j)
    return t[:lo] + t[lo:hi + 1][::-1] + t[hi + 1:]


# ------------------------------------------------------------ the EA
def run_ea(pts, dist, op, llm=None, offspring=200, pop_size=8, tour_size=2, seed=1, init_seed=100, verbose=0):
    """op: "llm" or "blind". Returns (history [(offspring, best length)], stats)."""
    rand, init = mulberry32(seed), mulberry32(init_seed)
    n, pop = len(dist), []
    for _ in range(pop_size):
        t = list(range(n))
        for i in range(n - 1, 0, -1):             # Fisher-Yates shuffle, as in the browser
            j = ri(i + 1, init)
            t[i], t[j] = t[j], t[i]
        pop.append({"t": t, "L": tour_length(dist, t)})
    pop.sort(key=lambda p: p["L"])
    history, stats = [(0, pop[0]["L"])], {"invalid": 0, "better": 0, "accepted": 0}

    def tournament():
        best = None
        for _ in range(tour_size):
            c = pop[ri(len(pop), rand)]
            if best is None or c["L"] < best["L"]:
                best = c
        return best

    for call in range(1, offspring + 1):
        A, B = tournament(), tournament()
        if B is A:
            others = [p for p in pop if p is not A]
            B = others[ri(len(others), rand)]
        if op == "llm":
            prompt = build_prompt(pts, A, B)
            answer = llm.ask(prompt, A, B, rand)
            child = parse_tour(answer, n)
            if verbose and call <= verbose:
                print(f"--- offspring {call}: prompt ---\n{prompt}\n--- answer ---\n{answer}")
        else:
            use_reverse = rand() < 0.5
            child = order_crossover(A["t"], B["t"], rand)
            if use_reverse:
                child = reverse(child, rand)
        if child is None:
            stats["invalid"] += 1
            outcome = "invalid answer, discarded"
        else:
            L = tour_length(dist, child)
            if L < min(A["L"], B["L"]) - 1e-12:
                stats["better"] += 1
            if any(abs(p["L"] - L) < 1e-12 for p in pop):
                outcome = f"length {L:.3f}, already in the population"
            elif L < pop[-1]["L"]:
                pop[-1] = {"t": child, "L": L}
                pop.sort(key=lambda p: p["L"])
                stats["accepted"] += 1
                outcome = f"length {L:.3f}, replaces the worst tour"
            else:
                outcome = f"length {L:.3f}, not shorter than the worst tour"
        if verbose and call <= verbose:
            print(f"--- outcome: {outcome} (parents {A['L']:.3f} and {B['L']:.3f})\n")
        history.append((call, pop[0]["L"]))
    return history, stats, pop[0]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="An LLM as the crossover operator of an EA for the TSP")
    parser.add_argument("--llm", choices=["simulated", "claude"], default="simulated")
    parser.add_argument("--instance", type=int, default=1, help="unseen instance number, as in the browser (20 cities)")
    parser.add_argument("--offspring", type=int, default=200, help="number of offspring (LLM calls for the LLM version)")
    parser.add_argument("--population", type=int, default=8)
    parser.add_argument("--bug-rate", type=float, default=0.1, help="simulated LLM only: chance of an invalid tour")
    parser.add_argument("--slip", type=float, default=0.3, help="simulated LLM only: chance of a longer hop than the shortest")
    parser.add_argument("--average", type=int, default=0, help="simulated LLM only: average over this many instances")
    args = parser.parse_args()
    checkpoints = [k for k in (25, 50, 100, 200, 500, 1000, 2000, 5000) if k <= args.offspring]

    if args.average:
        print(f"Best tour / nearest-neighbour tour, averaged over {args.average} instances of 20 cities")
        print("offspring:      " + "".join(f"{k:>8d}" for k in checkpoints))
        for op in ("llm", "blind"):
            sums, tot = [0.0] * len(checkpoints), {"invalid": 0, "better": 0, "accepted": 0}
            for idx in range(args.average):
                pts, dist = make_instance(20, 7000 + idx)
                nn = tour_length(dist, nearest_neighbour(dist))
                llm = SimulatedLLM(dist, args.bug_rate, args.slip)
                hist, st, _ = run_ea(pts, dist, op, llm, args.offspring, args.population, seed=idx + 1, init_seed=idx + 100)
                for q, k in enumerate(checkpoints):
                    sums[q] += hist[k][1] / nn / args.average
                for key in tot:
                    tot[key] += st[key]
            calls = args.offspring * args.average
            print(f"{'LLM crossover' if op == 'llm' else 'blind':15s} " + "".join(f"{v:8.3f}" for v in sums) +
                  f"   shorter than both parents {100 * tot['better'] / calls:.1f}%, invalid {100 * tot['invalid'] / calls:.1f}%")
    else:
        idx = args.instance - 1
        pts, dist = make_instance(20, 7000 + idx)
        nn = tour_length(dist, nearest_neighbour(dist))
        llm = ClaudeLLM() if args.llm == "claude" else SimulatedLLM(dist, args.bug_rate, args.slip)
        print(f"Unseen instance {args.instance}: 20 cities, nearest-neighbour tour {nn:.3f}\n")
        results = {}
        for op in ("llm", "blind"):
            results[op] = run_ea(pts, dist, op, llm, args.offspring, args.population, seed=idx + 1, init_seed=idx + 100,
                                 verbose=2 if op == "llm" else 0)
        print("Best tour / nearest-neighbour tour")
        print("offspring:      " + "".join(f"{k:>8d}" for k in checkpoints))
        for op, (hist, st, best) in results.items():
            name = "LLM crossover" if op == "llm" else "blind"
            print(f"{name:15s} " + "".join(f"{hist[k][1] / nn:8.3f}" for k in checkpoints) +
                  f"   shorter than both parents {st['better']}, invalid {st['invalid']}, accepted {st['accepted']}")
        print(f"\nBest tour (LLM crossover): {','.join(map(str, results['llm'][2]['t']))}")
