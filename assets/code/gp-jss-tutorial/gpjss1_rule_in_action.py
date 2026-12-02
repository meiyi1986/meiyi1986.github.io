"""
Demo 1: A dispatching rule makes one decision
=============================================

From the interactive tutorial "Genetic Programming for Job Shop Scheduling"
by Yi Mei: https://meiyi1986.github.io/tutorials/gp-jss-tutorial/

Machine M3 has just become idle and four operations are waiting. A dispatching
rule is a PRIORITY FUNCTION: it turns what it can see about each waiting
operation (the terminals) into a number. The SMALLEST priority starts first.

Terminals:
  PT    processing time of the operation      NPT   processing time of the next operation
  OWT   time the operation has waited         WKR   work remaining for the job
  NOR   number of operations remaining        W     weight (importance) of the job
  TIS   time since the job arrived            rDD   due date minus the current time
  WINQ  work waiting at the job's next machine
  NINQ  number of operations waiting at the job's next machine

Run it with Python 3.8 or newer (no extra packages needed):

    python gpjss1_rule_in_action.py
    python gpjss1_rule_in_action.py --rule "PT / W + NOR"
"""

import argparse

QUEUE = {   # the four operations waiting at M3
    "J4":  dict(PT=12, NPT=30, OWT=25, WKR=60, NOR=3, W=2, TIS=80, rDD=150, WINQ=45, NINQ=2),
    "J7":  dict(PT=35, NPT=0, OWT=10, WKR=35, NOR=1, W=4, TIS=140, rDD=20, WINQ=0, NINQ=0),
    "J9":  dict(PT=8, NPT=40, OWT=5, WKR=90, NOR=4, W=1, TIS=30, rDD=330, WINQ=70, NINQ=4),
    "J12": dict(PT=20, NPT=15, OWT=40, WKR=50, NOR=2, W=2, TIS=40, rDD=160, WINQ=10, NINQ=1),
}

# Classic rules as priority functions (smaller = first).
RULES = {
    "FIFO":         "-OWT",                 # longest-waiting first
    "SPT":          "PT",                   # shortest processing time
    "LWKR":         "WKR",                  # least work remaining
    "WSPT":         "PT / W",               # weighted shortest processing time
    "EDD":          "rDD",                  # earliest due date
    "PT+WINQ":      "PT + WINQ",            # look one step ahead
    "2PT+WINQ+NPT": "2*PT + WINQ + NPT",
    "evolved":      "PT * (PT * max(WKR * NINQ - WINQ, NOR + PT))",   # a rule evolved by GP
}


def pdiv(a, b):
    """Protected division: returns 1 when dividing by (almost) zero."""
    return 1.0 if abs(b) < 1e-9 else a / b


def priority(expr, features):
    """Evaluate a priority expression. '/' is replaced by protected division."""
    import ast

    class Protect(ast.NodeTransformer):
        def visit_BinOp(self, node):
            self.generic_visit(node)
            if isinstance(node.op, ast.Div):
                return ast.Call(func=ast.Name("pdiv", ast.Load()), args=[node.left, node.right], keywords=[])
            return node

    tree = ast.fix_missing_locations(Protect().visit(ast.parse(expr, mode="eval")))
    allowed = dict(features, pdiv=pdiv, max=max, min=min)
    return eval(compile(tree, "<rule>", "eval"), {"__builtins__": {}}, allowed)


def decide(expr):
    print(f"Rule: priority = {expr}")
    print(f"  {'job':<4}" + "".join(f"{k:>6}" for k in QUEUE["J4"]) + f"{'priority':>12}")
    values = {job: priority(expr, f) for job, f in QUEUE.items()}
    winner = min(values, key=values.get)
    for job, f in QUEUE.items():
        print(f"  {job:<4}" + "".join(f"{v:>6}" for v in f.values()) + f"{values[job]:>12.2f}" + ("  <- starts next" if job == winner else ""))
    return winner


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Apply a dispatching rule to one decision")
    parser.add_argument("--rule", help="your own priority function, e.g. \"PT / W + NOR\"")
    args = parser.parse_args()
    if args.rule:
        decide(args.rule)
    else:
        for name, expr in RULES.items():
            print(f"\n{name}:")
            decide(expr)
