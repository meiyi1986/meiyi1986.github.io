"""
Demo 7: Dimensionally aware GP - check the units of candidate formulas
=====================================================================

From the interactive tutorial "Explainable AI by Genetic Programming"
by Yi Mei: https://meiyi1986.github.io/tutorials/xgp-tutorial/
Based on: Y. Mei et al., "Explainable Artificial Intelligence by Genetic
Programming: A Survey", IEEE Transactions on Evolutionary Computation, 2023.

Every node gets a unit TYPE: a vector of exponents over [kg, m, s].
For example speed (m/s) is [0, 1, -1] and a plain number is [0, 0, 0].
The type rules (Section III-D2 of the survey):

    a + b, a - b : a and b must have the SAME type, which the result keeps
    a * b        : exponents are ADDED
    a / b        : exponents are SUBTRACTED

A dimensionally aware GP penalises programs that break the + / - rule, and can
also require the output to have the target unit (here: energy, kg m^2 s^-2).

A program is a nested tuple: ("+", left, right), a variable name, or a number.

Run it with Python 3.8 or newer (no extra packages needed):

    python xgp7_dimension_aware.py
"""

VARIABLES = {               # name: (meaning, [kg, m, s])
    "m": ("mass", (1, 0, 0)),
    "v": ("speed", (0, 1, -1)),
    "h": ("height", (0, 1, 0)),
    "t": ("time", (0, 0, 1)),
    "g": ("gravity", (0, 1, -2)),
}
TARGET = (1, 2, -2)         # joules = kg m^2 s^-2

CANDIDATES = [
    ("/", ("*", "m", ("*", "v", "v")), 2),                        # kinetic energy
    ("*", "m", ("*", "g", "h")),                                  # potential energy
    ("+", "m", ("*", "v", "v")),                                  # kg + m^2/s^2: invalid
    ("*", "m", ("+", "v", "g")),                                  # speed + acceleration: invalid
    ("+", ("/", ("*", "m", ("*", "v", "v")), 2), ("*", "m", ("*", "g", "h"))),
    ("/", ("*", "h", "v"), "t"),                                  # valid, but not an energy
]


def unit_of(t, problems):
    """Return the unit vector of t (None if invalid); record each bad + or -."""
    if isinstance(t, (int, float)):
        return (0, 0, 0)
    if isinstance(t, str):
        return VARIABLES[t][1]
    op, a, b = t
    ua, ub = unit_of(a, problems), unit_of(b, problems)
    if ua is None or ub is None:
        return None
    if op in "+-":
        if ua != ub:
            problems.append(f"{show(a)} [{unit_str(ua)}] {op} {show(b)} [{unit_str(ub)}]")
            return None
        return ua
    if op == "*":
        return tuple(x + y for x, y in zip(ua, ub))
    return tuple(x - y for x, y in zip(ua, ub))


def unit_str(u):
    parts = []
    for name, e in zip(("kg", "m", "s"), u):
        if e:
            parts.append(name if e == 1 else f"{name}^{e}")
    return " ".join(parts) or "1"


def show(t):
    if not isinstance(t, tuple):
        return str(t)
    return f"({show(t[1])} {t[0]} {show(t[2])})"


def check(t):
    problems = []
    u = unit_of(t, problems)
    if problems:
        return "INVALID: adds different units: " + "; ".join(problems)
    if u != TARGET:
        return f"valid steps, but the result is in {unit_str(u)}, not joules"
    return "VALID energy formula (kg m^2 s^-2)"


if __name__ == "__main__":
    for t in CANDIDATES:
        print(f"E = {show(t):<42} {check(t)}")
    print("\nA dimensionally aware GP would penalise the invalid ones during evolution,")
    print("so the surviving formulas are ones a physicist can read.")
