"""V1.4 amendment 9: hitter_data.guard_2026 raises on any 2026 row. usage: python tests_guard_2026.py"""
import sys

import numpy as np

from hitter_data.guard_2026 import Season2026Error, check_rows, check_season

FAILS = []


def check(name, cond):
    print(("  ok   " if cond else "  FAIL ") + name)
    if not cond:
        FAILS.append(name)


def raises(fn, *a, **k):
    try:
        fn(*a, **k)
    except Season2026Error:
        return True
    return False


check("clean int seasons pass", check_rows(np.array([2022, 2023, 2024, 2025]), "t") == 4)
check("one 2026 int season raises", raises(check_rows, np.array([2024, 2026, 2025]), "t"))
check("2027 raises", raises(check_rows, [2027], "t"))
check("string seasons: '2026' raises", raises(check_rows, ["2025", "2026"], "t"))
check("float seasons with NaN: 2026.0 raises", raises(check_rows, np.array([2025.0, np.nan, 2026.0]), "t"))
check("dates: a 2026 date raises", raises(check_rows, ["2025-09-30", "2026-03-01"], "t", kind="date"))
check("dates: 2025 dates pass", check_rows(["2025-09-30", "2024-03-01"], "t", kind="date") == 2)
check("unreadable season raises", raises(check_rows, ["20x5"], "t"))
check("empty passes", check_rows([], "t") == 0)
check("check_season 2026 raises", raises(check_season, 2026))
check("check_season 2025 passes", check_season(2025) == 2025)
try:
    import pandas as pd
    df = pd.DataFrame({"season": [2024, 2025, 2026]})
    check("pandas column with 2026 raises", raises(check_rows, df["season"], "df"))
except ImportError:
    pass

print(f"{len(FAILS)} failures")
sys.exit(1 if FAILS else 0)
