"""V1.4 amendment 9: 2026 is spent. Every V1.4 fit script calls `check_rows` on the rows it loads (after loading, before
fitting), and it raises if any row is from 2026 or later. This is in addition to hitter_data.assert_not_heldout, which
guards the season a loader is *asked* for; this guard checks what actually came back.

    from hitter_data.guard_2026 import check_rows
    check_rows(df["season"], "hs pitches")                       # array-like of seasons (ints or year strings)
    check_rows(df["game_date"], "statcast", kind="date")         # ISO dates 'YYYY-MM-DD...'

Nothing here can be unlocked: there is no flag, environment variable or argument that lets a 2026 row through.
"""
import numpy as np

SPENT_FROM = 2026


class Season2026Error(RuntimeError):
    pass


def _years(values, kind):
    a = np.asarray(values)
    if a.size == 0:
        return np.zeros(0, dtype=np.int64)
    if kind == "date":
        s = a.astype(str)
        yrs = np.array([int(x[:4]) if len(x) >= 4 and x[:4].isdigit() else -1 for x in s], dtype=np.int64)
        return yrs
    if a.dtype.kind in "iu":
        return a.astype(np.int64)
    if a.dtype.kind == "f":
        a = a[~np.isnan(a)]
        return a.astype(np.int64)
    out = []
    for x in a.astype(str):
        x = x.strip()
        out.append(int(x[:4]) if x[:4].isdigit() else -1)
    return np.array(out, dtype=np.int64)


def check_rows(values, what="rows", kind="season"):
    """Raises Season2026Error if any value is a season (kind='season') or date (kind='date') in 2026 or later, or if a
    value can't be read as a year (an unreadable season could be 2026). Returns the number of rows checked."""
    y = _years(values, kind)
    if (y < 0).any():
        raise Season2026Error(f"{what}: {int((y < 0).sum())} rows with an unreadable season/date; refusing (could be 2026)")
    bad = int((y >= SPENT_FROM).sum())
    if bad:
        raise Season2026Error(f"{what}: {bad} rows from {SPENT_FROM} or later. 2026 is spent: no V1.4 fit may read it")
    return int(y.size)


def check_season(season, what="season"):
    """For a season a loader is about to open."""
    s = int(season)
    if s >= SPENT_FROM:
        raise Season2026Error(f"{what} {s}: 2026 is spent; refusing to open it")
    return s
