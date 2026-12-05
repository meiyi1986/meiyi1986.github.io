"""
Demo 5: An LLM as the variation operator
========================================

From the interactive tutorial "Evolutionary Computation Meets Machine Learning
for Combinatorial Optimisation" by Yi Mei:
https://meiyi1986.github.io/tutorials/emlco-tutorial/

An evolutionary loop in the style of Evolution of Heuristics (EoH): every
individual is a piece of Python CODE (a priority function for building TSP
tours) together with a one-sentence IDEA and a SCORE. In each step we

  1. pick an operator (explore, combine, modify or tune) and parents by rank,
  2. build a text prompt from the task and the parents' ideas, code and scores,
  3. ask an LLM for a new idea and its code,
  4. run the code on training instances (code that crashes is discarded),
  5. keep the best heuristics (survivor selection).

By default the LLM is SIMULATED: it reads the parents' code and edits it using
a fixed set of ideas an LLM might suggest, and sometimes writes buggy code.
It needs no packages and no API key:

    python emlco5_llm_operators.py
    python emlco5_llm_operators.py --calls 60 --population 8 --bug-rate 0.3

To use a real LLM (Claude), install the SDK, set your API key and run:

    pip install anthropic
    export ANTHROPIC_API_KEY=...
    python emlco5_llm_operators.py --llm claude --calls 20

Each real call costs money and takes seconds. WARNING: the script runs the code
the LLM writes with exec(). The restricted namespace below is NOT a security
sandbox; run untrusted LLM code only inside a container or virtual machine.

Caveat: the simulator's results say nothing about how well a real LLM would
do; the real-LLM path is a minimal sketch, not a tuned EoH implementation.
"""

import argparse
import math
import random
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


def make_instance(n, seed=1, kind="uniform"):
    """n cities in the unit square: uniformly random, or in a few clusters. It uses the
    browser demos' generator, so a seed gives the same cities here as in the browser."""
    rand = mulberry32((seed * 2654435761) % 2**32 or 1)
    if kind == "clustered":
        k = 3 + int(rand() * 3)
        centres = [(0.15 + 0.7 * rand(), 0.15 + 0.7 * rand()) for _ in range(k)]
        pts = []
        for i in range(n):
            cx, cy = centres[i % k]
            u, v = 1 - rand(), rand()                          # Box-Muller: two normal numbers
            g = math.sqrt(-2 * math.log(u))
            pts.append((min(0.99, max(0.01, cx + 0.07 * g * math.cos(2 * math.pi * v))),
                        min(0.99, max(0.01, cy + 0.07 * g * math.sin(2 * math.pi * v)))))
    else:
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


def construct(dist, priority):
    """Framework: start at city 0, repeatedly go to the unvisited city with the SMALLEST priority."""
    n, tour, unvisited = len(dist), [0], set(range(1, len(dist)))
    while unvisited:
        cur = tour[-1]

        def score(c):
            others = [dist[c][u] for u in unvisited if u != c]
            value = priority(dist[cur][c],                                   # dist
                             min(others) if others else 0.0,                  # nn_dist
                             sum(others) / len(others) if others else 0.0,    # avg_dist
                             dist[c][0],                                      # dist_to_start
                             len(unvisited) / n)                              # frac_left
            if not isinstance(value, (int, float)):
                raise TypeError(f"priority() returned {type(value).__name__}, not a number")
            return value

        best = min(unvisited, key=score)
        tour.append(best)
        unvisited.remove(best)
    return tour


# ------------------------------------------------------------- the evaluator
SAFE_BUILTINS = {"abs": abs, "min": min, "max": max, "pow": pow, "float": float, "int": int, "len": len, "sum": sum}


def evaluate(code, instances, nn_lengths):
    """Run the code on the training instances. Returns (score, None) or (None, error message).
    Score = average tour length relative to nearest neighbour; lower is better."""
    namespace = {"__builtins__": SAFE_BUILTINS, "math": math}
    try:
        exec(code, namespace)                       # NOT a sandbox: see the warning at the top
        priority = namespace["priority"]
        total = sum(tour_length(d, construct(d, priority)) / nn for d, nn in zip(instances, nn_lengths))
        return total / len(instances), None
    except Exception as e:                          # crashing code gets no score
        return None, f"{type(e).__name__}: {e}"


# ------------------------------------------------------------------- prompts
TASK = ("Task: write a Python function priority(dist, nn_dist, avg_dist, dist_to_start, frac_left) "
        "for building a travelling salesman tour. At each step the tour moves to the unvisited city "
        "with the SMALLEST priority. dist = distance from the current city; nn_dist = distance from "
        "the candidate to its nearest unvisited city; avg_dist = its average distance to the unvisited "
        "cities; dist_to_start = its distance to the start city; frac_left = fraction of cities still unvisited.")
OPERATORS = {
    "I1": (0, "Describe a new heuristic in one sentence, then implement it."),
    "E1": (2, "Create a new heuristic whose idea is totally different from these. Describe the idea in one sentence, then implement it."),
    "E2": (2, "Identify what these heuristics have in common, then create a new heuristic that combines their strengths. Describe the idea, then implement it."),
    "M1": (1, "Create a modified version of this heuristic that may perform better. Describe the change, then implement it."),
    "M2": (1, "Keep the idea of this heuristic but change its parameter values. Describe the change, then implement it."),
}
ANSWER_FORMAT = ("Answer with one line starting with 'Idea:', then the complete function in a single "
                 "```python code block. Use only the five arguments and the math module.")


def build_prompt(op, parents):
    text = TASK + "\n\n"
    if parents:
        text += (f"I have {len(parents)} existing heuristics" if len(parents) > 1 else "Here is an existing heuristic") + " (lower score is better):\n\n"
        for i, p in enumerate(parents, 1):
            text += f"No. {i} (score {p['score']:.3f})\nIdea: {p['idea']}\n{p['code']}\n\n"
    return text + OPERATORS[op][1] + "\n" + ANSWER_FORMAT


def parse_response(text):
    """Extract the idea and the code from an LLM answer."""
    idea = re.search(r"Idea:\s*(.+)", text)
    code = re.search(r"```(?:python)?\s*\n(.*?)```", text, re.S)
    return (idea.group(1).strip() if idea else ""), (code.group(1).strip() if code else text.strip())


# -------------------------------------------------------- the simulated LLM
# Ideas a language model might suggest. The simulator recognises them in the
# parents' code by their comments, and writes new code from them.
IDEAS = {
    "visit remote cities first": (0.26, "-", "avg_dist", "visit remote cities before they become long detours"),
    "pick up isolated cities": (0.20, "-", "nn_dist", "pick up isolated cities now, while we are near them"),
    "head home near the end": (0.20, "+", "dist_to_start * (1 - frac_left)", "near the end of the tour, stay close to the start so the closing edge is short"),
    "go far first": (0.14, "-", "dist_to_start * frac_left", "early on, go far from the start and leave nearby cities for the way back"),
    "stay in dense areas": (0.10, "+", "nn_dist", "stay in dense areas so that the next moves are short"),
    "prefer central cities": (0.10, "+", "avg_dist", "prefer central cities, which are close to everything"),
}
WEIGHTS = [0.25, 0.5, 1, 2]


def write_code(genes, bug=None):
    lines = ["def priority(dist, nn_dist, avg_dist, dist_to_start, frac_left):", "    score = dist"]
    for note in (k for k in IDEAS if k in genes):
        w = genes[note]
        _, sign, term, _ = IDEAS[note]
        if bug == "name" and note == next(k for k in IDEAS if k in genes):
            term = term.replace("avg_dist", "avg_distance").replace("nn_dist", "nearest_dist").replace("dist_to_start", "start_dist")
        lines.append(f"    score {sign}= {w} * {term}   # {note}")
    if bug == "zero":
        lines.append("    score /= nn_dist - nn_dist          # normalise")
    if bug != "noreturn":
        lines.append("    return score")
    return "\n".join(lines)


def write_idea(genes):
    if not genes:
        return "Go to the nearest unvisited city."
    return "Start from the distance, but " + "; and ".join(IDEAS[k][3] for k in IDEAS if k in genes) + "."


def read_genes(code):
    """What the simulator 'understands' from a parent's code: its ideas and their weights."""
    genes = {}
    for w, note in re.findall(r"score [+-]= ([\d.]+) \* .*?#\s*(.+)", code):
        if note.strip() in IDEAS:
            genes[note.strip()] = float(w) if "." in w else int(w)
    return genes


class SimulatedLLM:
    def __init__(self, rng, bug_rate):
        self.rng, self.bug_rate = rng, bug_rate

    def pick_idea(self, avoid):
        options = [k for k in IDEAS if k not in avoid] or list(IDEAS)
        return self.rng.choices(options, weights=[IDEAS[k][0] for k in options])[0]

    def ask(self, prompt, op, parents):
        rng, genes, change = self.rng, {}, ""
        parent_genes = [read_genes(p["code"]) for p in parents]
        if op in ("I1", "E1"):                           # a fresh idea, different from the parents'
            avoid = set().union(*parent_genes) if parent_genes else set()
            for _ in range(1 + (rng.random() < 0.4)):
                k = self.pick_idea(avoid | set(genes))
                genes[k] = rng.choice(WEIGHTS)
        elif op == "E2":                                 # combine both parents' ideas
            for g in parent_genes:
                for k, w in g.items():
                    genes[k] = WEIGHTS[(WEIGHTS.index(genes[k]) + WEIGHTS.index(w) + 1) // 2] if k in genes else w
            if len(genes) > 2 and rng.random() < 0.5:
                del genes[rng.choice(list(genes))]
        elif op == "M1":                                 # add or drop one idea
            genes = dict(parent_genes[0])
            if not genes or rng.random() < 0.65:
                k = self.pick_idea(set(genes))
                genes[k] = rng.choice(WEIGHTS)
                change = f"add the idea: {IDEAS[k][3]}"
            else:
                k = rng.choice(list(genes))
                del genes[k]
                change = f"drop the idea: {IDEAS[k][3]}"
        else:                                            # M2: change one weight
            genes = dict(parent_genes[0])
            if not genes:
                k = self.pick_idea(set())
                genes[k] = 0.5
                change = f"give some weight to the idea: {IDEAS[k][3]}"
            else:
                k = rng.choice(list(genes))
                j = min(3, max(0, WEIGHTS.index(genes[k]) + rng.choice([-1, 1])))
                if WEIGHTS[j] == genes[k]:
                    j = 1 if j == 0 else j - 1
                change = f"change the weight of '{k}' from {genes[k]} to {WEIGHTS[j]}"
                genes[k] = WEIGHTS[j]
        bug = rng.choice(["name", "zero", "noreturn"] if genes else ["zero", "noreturn"]) if rng.random() < self.bug_rate else None
        return (f"Change: {change}.\n" if change else "") + f"Idea: {write_idea(genes)}\n```python\n{write_code(genes, bug)}\n```"


class ClaudeLLM:
    """A real LLM. Needs `pip install anthropic` and an API key (ANTHROPIC_API_KEY)."""

    def __init__(self):
        import anthropic
        self.client = anthropic.Anthropic()

    def ask(self, prompt, op, parents):
        response = self.client.beta.messages.create(
            model="claude-opus-5-5",
            max_tokens=16000,
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",                  # if a request is declined, the API retries it on a fallback model
            messages=[{"role": "user", "content": prompt}],
        )
        if response.stop_reason == "refusal":
            return ""                             # treated as an unusable answer
        return "".join(block.text for block in response.content if block.type == "text")


# ------------------------------------------------------------ the main loop
def evolve(llm, train, train_nn, calls=40, pop_size=6, seed=1, verbose=True):
    rng = random.Random(seed)
    seed_code = write_code({})
    population = [{"idea": write_idea({}), "code": seed_code, "score": evaluate(seed_code, train, train_nn)[0]}]
    cycle, step, failed = ["E1", "E2", "M1", "M2"], 0, 0
    for call in range(1, calls + 1):
        if len(population) < 4:
            op = "I1"
        else:
            op, step = cycle[step % 4], step + 1
        # rank-based parent selection: the k-th best is chosen with probability proportional to 1 / (k + pop_size)
        n_parents = min(OPERATORS[op][0], len(population))
        weights = [1 / (k + 1 + pop_size) for k in range(len(population))]
        idx = []
        while len(idx) < n_parents:
            k = rng.choices(range(len(population)), weights=weights)[0]
            if k not in idx:
                idx.append(k)
        parents = [population[k] for k in idx]

        answer = llm.ask(build_prompt(op, parents), op, parents)
        idea, code = parse_response(answer)
        score, error = evaluate(code, train, train_nn)
        if error:
            failed += 1
            outcome = f"crashed ({error})"
        elif any(p["code"] == code for p in population):
            outcome = "duplicate, discarded"
        else:
            population.append({"idea": idea, "code": code, "score": score})
            population.sort(key=lambda p: p["score"])
            kept = any(p["code"] == code for p in population[:pop_size])
            population = population[:pop_size]
            outcome = f"score {score:.3f}, " + ("kept" if kept else "not kept")
        if verbose:
            print(f"call {call:3d}  {op}  {outcome:48.48s}  best {population[0]['score']:.3f}")
    return population, failed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evolve TSP heuristics with an LLM as the variation operator")
    parser.add_argument("--llm", choices=["simulated", "claude"], default="simulated")
    parser.add_argument("--calls", type=int, default=40, help="number of LLM calls")
    parser.add_argument("--population", type=int, default=6)
    parser.add_argument("--bug-rate", type=float, default=0.15, help="simulated LLM only: chance of buggy code")
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()

    train = [make_instance(30, 100 + i)[1] for i in range(10)]
    test = [make_instance(30, 500 + i)[1] for i in range(20)]
    nn = lambda insts: [tour_length(d, nearest_neighbour(d)) for d in insts]
    llm = ClaudeLLM() if args.llm == "claude" else SimulatedLLM(random.Random(args.seed + 1000), args.bug_rate)

    population, failed = evolve(llm, train, nn(train), args.calls, args.population, args.seed)
    best = population[0]
    print(f"\n{failed} of {args.calls} LLM answers crashed.")
    print(f"Best heuristic (training score {best['score']:.3f}):\nIdea: {best['idea']}\n{best['code']}")
    test_score, _ = evaluate(best["code"], test, nn(test))
    print(f"Unseen 30-city instances: score {test_score:.3f} (1 = nearest neighbour; lower is better)")
