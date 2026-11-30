"""
Demo 4: Dispatching rules, decision by decision
===============================================

From the interactive tutorial "Job Shop Scheduling: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/jss-tutorial/

A dispatching rule builds a schedule one small decision at a time, using a
CANDIDATE POOL: every operation waiting at an IDLE machine (across all idle
machines). At each decision:
  1. the rule gives every candidate in the pool a priority value,
  2. the candidate with the SMALLEST value starts on its machine,
  3. that machine is now busy, so its other waiting operations leave the pool.
When the pool is empty, the clock jumps to the next time an operation
finishes: that machine is idle again, so its queue joins the pool.

Rules in this script (PT = processing time of the waiting operation):
  FIFO     time the job joined the queue       first come, first served
  SPT      PT                                  shortest job first
  LPT      -PT                                 longest job first
  EDD      due date                            most urgent first
  MWKR     -(work remaining)                   most work left first
  PT+WINQ  PT + work in the next machine's queue   look one step ahead

Run it with Python 3.8 or newer (no extra packages needed):

    python jss2_dispatching_rules.py                 # SPT, every decision explained
    python jss2_dispatching_rules.py --rule EDD
"""

import argparse
import heapq

# ----------------------------------------------------------- the instance
# 5 jobs, 4 machines (M1-M4 are 0-3). Each route lists (machine, processing time).
ROUTES = [
    [(2, 4), (3, 7), (1, 2), (0, 3)],   # J1: M3 for 4, M4 for 7, M2 for 2, M1 for 3
    [(3, 9), (1, 7), (2, 2), (0, 6)],   # J2
    [(2, 6), (0, 5), (3, 8), (1, 9)],   # J3
    [(3, 6), (0, 3), (2, 1), (1, 3)],   # J4
    [(2, 1), (0, 5), (1, 7), (3, 3)],   # J5
]
DUE_DATES = [27, 41, 47, 25, 27]
NUM_MACHINES = 4

# ---------------------------------------------------------------- the rules
# Each rule maps the features of a waiting operation to a priority (smaller first).
RULES = {
    "FIFO":    lambda f: f["queue_time"],
    "SPT":     lambda f: f["pt"],
    "LPT":     lambda f: -f["pt"],
    "EDD":     lambda f: f["due"],
    "MWKR":    lambda f: -f["work_left"],
    "PT+WINQ": lambda f: f["pt"] + f["winq"],
}


def simulate(rule_name, verbose=False):
    """Run the shop with one dispatching rule. All jobs are ready at time 0.

    Returns each job's completion time and the list of operations
    (job, machine, start, end).
    """
    rule = RULES[rule_name]
    next_op = [0] * len(ROUTES)
    queues = [[] for _ in range(NUM_MACHINES)]    # waiting (job, time joined)
    busy = [None] * NUM_MACHINES                  # job on each machine, or None
    events = []                                   # heap of (finish time, machine)
    completion = [None] * len(ROUTES)
    operations = []
    for job, route in enumerate(ROUTES):
        queues[route[0][0]].append((job, 0))

    def features(job, queue_time):
        """What a rule can see about a waiting job."""
        k = next_op[job]
        route = ROUTES[job]
        if k + 1 < len(route):   # WINQ: work already waiting at the job's next machine
            nxt = route[k + 1][0]
            winq = sum(ROUTES[j][next_op[j]][1] for j, _ in queues[nxt])
        else:
            winq = 0
        return {"pt": route[k][1], "due": DUE_DATES[job], "queue_time": queue_time,
                "work_left": sum(p for _, p in route[k:]), "winq": winq}

    t, done = 0, 0
    while done < len(ROUTES):
        # 1. decisions: pick from the candidate pool until it is empty
        first = True
        while True:
            idle = [m for m in range(NUM_MACHINES) if busy[m] is None]
            pool = [(job, qt, m) for m in idle for job, qt in queues[m]]
            if not pool:
                break
            scored = []
            for job, qt, m in pool:
                f = features(job, qt)
                scored.append((rule(f), job, m, f))
            priority, job, m, f = min(scored, key=lambda s: (s[0], s[1]))   # ties: lower job number
            queues[m].remove(next(e for e in queues[m] if e[0] == job))
            busy[m] = job
            heapq.heappush(events, (t + f["pt"], m))
            operations.append((job, m, t, t + f["pt"]))
            if verbose:
                if first:
                    print(f"\nt = {t}: idle machines " + ", ".join(f"M{i + 1}" for i in idle))
                    first = False
                cands = ", ".join(f"J{j + 1}@M{mm + 1} ({p:g})" for p, j, mm, _ in scored)
                leaving = [f"J{j + 1}" for p, j, mm, _ in scored if mm == m and j != job]
                print(f"  pool (priority): {cands}")
                print(f"  -> {rule_name} picks J{job + 1} on M{m + 1}, runs until t = {t + f['pt']}"
                      + (f"; {', '.join(leaving)} {'leave' if len(leaving) > 1 else 'leaves'} the pool (M{m + 1} busy)" if leaving else ""))
        # 2. the pool is empty: jump to the next time an operation finishes
        t, m = heapq.heappop(events)
        finished = [m]
        while events and events[0][0] == t:
            finished.append(heapq.heappop(events)[1])
        for m in sorted(finished):
            job = busy[m]
            busy[m] = None                            # idle again: its queue rejoins the pool
            next_op[job] += 1
            if next_op[job] == len(ROUTES[job]):
                completion[job] = t
                done += 1
            else:                                     # join the queue of the next machine
                queues[ROUTES[job][next_op[job]][0]].append((job, t))
    return completion, operations


def objectives(completion):
    return (max(completion), sum(completion),
            sum(max(0, c - d) for c, d in zip(completion, DUE_DATES)))


def gantt(operations):
    end = max(e for _, _, _, e in operations)
    print("      " + "".join(str(t // 10) if t % 10 == 0 else " " for t in range(end)))
    for m in range(NUM_MACHINES):
        line = ["."] * end
        for job, machine, s, e in operations:
            if machine == m:
                for t in range(s, e):
                    line[t] = str(job + 1)
        print(f"  M{m + 1}  " + "".join(line))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Dispatching rules for a small job shop")
    parser.add_argument("--rule", choices=RULES, default="SPT", help="rule to explain step by step (default: SPT)")
    args = parser.parse_args()

    print(f"=== {args.rule}, decision by decision (pool = operations waiting at idle machines) ===")
    completion, operations = simulate(args.rule, verbose=True)
    print("\nGantt chart (digits are job numbers, the top line marks every 10 time units):")
    gantt(operations)
    print("Makespan {}, total flowtime {}, total tardiness {}".format(*objectives(completion)))

    print("\n=== All rules on this problem (lower is better) ===")
    print(f"{'rule':<8} {'makespan':>9} {'flowtime':>9} {'tardiness':>10}")
    results = {name: objectives(simulate(name)[0]) for name in RULES}
    best = [min(r[i] for r in results.values()) for i in range(3)]
    for name, r in results.items():
        cells = [f"{v}{'*' if v == best[i] else ' '}" for i, v in enumerate(r)]
        print(f"{name:<8} {cells[0]:>9} {cells[1]:>9} {cells[2]:>10}")
    print("* = best in that column. No rule is best for every objective.")
