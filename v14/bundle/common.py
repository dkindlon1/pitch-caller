"""V1.4 job 2 shared pieces: paths and the one HS SQL loader. HS seasons 2022 and 2023 only: every query joins hs_games
and filters season IN (2022, 2023) (plus the cache's game set: parsed, full_log = 1); every load asserts the seasons and
runs guard_2026.check_rows. The snapshot / archive files are never opened."""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import sqlite3
import time

import pandas as pd

from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, HS_DB

OUT = os.path.join(DATA, "fits", "v14", "bundle")
PARTS = os.path.join(OUT, "parts")
SEASONS = (2022, 2023)
OUTC = ("ball", "hbp", "called", "whiff", "foul", "inplay")
GAMESET = ("JOIN hs_games g ON g.game_id = {a}.game_id JOIN hs_game_qc q ON q.game_id = {a}.game_id "
           "WHERE g.season IN (2022, 2023) AND g.parsed IS NOT NULL AND q.full_log = 1")


def log(m):
    print(f"[{time.strftime('%H:%M:%S')}] {m}", flush=True)


def connect():
    assert "snapshot" not in HS_DB.lower()
    return sqlite3.connect(f"file:{HS_DB}?mode=ro", uri=True)


def sql(cols, table, alias, extra="", what=None):
    """SELECT cols FROM table alias JOIN hs_games / hs_game_qc (2022, 2023, cache game set) [extra]; asserts seasons"""
    q = f"SELECT g.season AS season, {cols} FROM {table} {alias} " + GAMESET.format(a=alias) + (" " + extra if extra else "")
    with connect() as c:
        d = pd.read_sql_query(q, c)
    got = sorted(int(s) for s in d["season"].unique())
    assert got == [2022, 2023], got
    n = check_rows(d["season"], what or table)
    print(f"SEASON ASSERTION ({what or table}): seasons = {got}; rows by season = "
          f"{d['season'].value_counts().sort_index().to_dict()}; guard_2026.check_rows: {n} rows, none 2026+: OK", flush=True)
    return d


def group_of(slot):
    """lineup slot -> batting group (contract 2.1a); NaN / None -> 'any'"""
    import numpy as np
    s = pd.to_numeric(pd.Series(slot), errors="coerce").to_numpy()
    out = np.full(len(s), "any", dtype=object)
    out[(s >= 1) & (s <= 2)] = "top"
    out[(s >= 3) & (s <= 5)] = "heart"
    out[s >= 6] = "bottom"
    return out
