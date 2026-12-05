"""
Demos 1 and 2: Building job shop schedules and comparing objectives
===================================================================

From the interactive tutorial "Job Shop Scheduling: An Interactive Tutorial"
by Yi Mei: https://meiyi1986.github.io/tutorials/jss-tutorial/

A job shop has jobs and machines. Each job is a sequence of operations (its
route), and each operation needs one machine for a given processing time.
A schedule is feasible if:
  1. each job does its operations in route order, one at a time,
  2. each machine processes one operation at a time, and
  3. an operation, once started, is never interrupted.

This script:
  * builds a schedule from a sequence of job choices, placing each job's next
    operation as early as possible: start = max(job free, machine free),
  * draws the schedule as a text Gantt chart,
  * computes makespan, total flowtime and total tardiness, and
  * checks all 1,680 possible sequences to find the best schedules.

Run it with Python 3.8 or newer (no extra packages needed):

    python jss1_static_schedules.py
    python jss1_static_schedules.py --sequence 2 1 2 3 2 1 3 1 3    # your own order
"""

import argparse
import itertools

# ----------------------------------------------------------- the instance
# Each job's route: a list of (machine, processing time). Machines are 0, 1, 2
# (printed as M1, M2, M3) and jobs are 0, 1, 2 (printed as J1, J2, J3).
ROUTES = [
    [(0, 3), (1, 2), (2, 2)],   # J1: M1 for 3, then M2 for 2, then M3 for 2
    [(0, 2), (2, 1), (1, 4)],   # J2: M1 for 2, then M3 for 1, then M2 for 4
    [(1, 4), (2, 3), (0, 1)],   # J3: M2 for 4, then M3 for 3, then M1 for 1
]
DUE_DATES = [12, 7, 9]
NUM_MACHINES = 3


# ------------------------------------------------- building a schedule
def build_schedule(sequence, explain=False):
    """Turn a sequence of jobs into a schedule.

    Each time a job appears in the sequence, its next operation is placed as
    early as possible: when both the job and the machine are free. A job
    appears in the sequence once per operation. Returns the list of scheduled
    operations (job, machine, start, end) and each job's completion time.
    """
    next_op = [0] * len(ROUTES)          # index of each job's next operation
    job_free = [0] * len(ROUTES)         # when each job finishes its last operation
    machine_free = [0] * NUM_MACHINES    # when each machine finishes its last operation
    operations = []
    for job in sequence:
        machine, p = ROUTES[job][next_op[job]]
        start = max(job_free[job], machine_free[machine])
        end = start + p
        if explain:
            print(f"J{job + 1} op {next_op[job] + 1} on M{machine + 1} (time {p}): job free at "
                  f"{job_free[job]}, machine free at {machine_free[machine]} -> runs {start} to {end}")
        operations.append((job, machine, start, end))
        job_free[job] = end
        machine_free[machine] = end
        next_op[job] += 1
    return operations, job_free


def objectives(completion):
    """The three objectives from Section 3 of the tutorial."""
    makespan = max(completion)
    total_flowtime = sum(completion)   # all jobs are available at time 0
    total_tardiness = sum(max(0, c - d) for c, d in zip(completion, DUE_DATES))
    return makespan, total_flowtime, total_tardiness


def gantt(operations, by="machine"):
    """Print a text Gantt chart: one row per machine (or job), one character
    per time unit, showing the job (or machine) number."""
    end = max(e for _, _, _, e in operations)
    rows = NUM_MACHINES if by == "machine" else len(ROUTES)
    print("      " + "".join(str(t % 10) for t in range(end)))
    for r in range(rows):
        line = ["."] * end
        for job, machine, s, e in operations:
            if (machine if by == "machine" else job) == r:
                for t in range(s, e):
                    line[t] = str((job if by == "machine" else machine) + 1)
        label = f"M{r + 1}" if by == "machine" else f"J{r + 1}"
        print(f"  {label}  " + "".join(line))


def report(title, sequence):
    operations, completion = build_schedule(sequence)
    makespan, flow, tard = objectives(completion)
    print(f"\n=== {title} ===")
    print("Sequence:", " ".join(f"J{j + 1}" for j in sequence))
    print("By machine (digits are job numbers):")
    gantt(operations, "machine")
    print("By job (digits are machine numbers):")
    gantt(operations, "job")
    for j, c in enumerate(completion):
        late = max(0, c - DUE_DATES[j])
        print(f"  J{j + 1} finishes at {c:2d}, due {DUE_DATES[j]:2d}" + (f"  ({late} late)" if late else ""))
    print(f"Makespan {makespan}, total flowtime {flow}, total tardiness {tard}")


# --------------------------------------------- trying every possible order
def all_sequences():
    """Every order of job choices: each job appears once per operation.
    For 3 jobs with 3 operations each there are 9!/(3!3!3!) = 1,680."""
    base = [j for j, route in enumerate(ROUTES) for _ in route]
    return sorted(set(itertools.permutations(base)))


def best_sequence(key):
    """The first sequence (in sorted order) that minimises key(objectives)."""
    return min(all_sequences(), key=lambda s: key(objectives(build_schedule(s)[1])))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build and compare job shop schedules")
    parser.add_argument("--sequence", type=int, nargs="+",
                        help="your own order of job numbers (1-3), each job 3 times")
    args = parser.parse_args()

    if args.sequence:
        seq = [j - 1 for j in args.sequence]
        if sorted(seq) != sorted(j for j, r in enumerate(ROUTES) for _ in r):
            parser.error("give each job number exactly 3 times, e.g. 1 2 3 1 2 3 1 2 3")
        print("Building your schedule step by step:")
        build_schedule(seq, explain=True)
        report("Your schedule", seq)
    else:
        report("One job at a time (J1, then J2, then J3)", [0, 0, 0, 1, 1, 1, 2, 2, 2])

    print(f"\nChecking all {len(all_sequences())} possible sequences...")
    # A: best makespan (ties broken by tardiness); B: least tardiness (ties by makespan)
    a = best_sequence(lambda o: (o[0], o[2]))
    b = best_sequence(lambda o: (o[2], o[0]))
    report("Schedule A: best makespan", a)
    report("Schedule B: least total tardiness", b)
    print("\nDifferent objectives prefer different schedules!")
