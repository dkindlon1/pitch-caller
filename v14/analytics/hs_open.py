"""A0: the one way A0 scripts read the HS archive. Loop hard limit 2 and RULINGS: HS data 2022-2023 only; 2024, 2025
and 2026 stay closed. Read-only, PITCHIQ_DATA (default C:/dev/pitchiq-data-final). Every query must join hs_games and
filter with OPEN_SQL; every loaded season list goes through check() (open seasons only, then the repo's 2026 guard).
"""
import os, sys
import sqlite3
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from hitter_data.guard_2026 import check_rows   # noqa: E402

OPEN = (2022, 2023)
OPEN_SQL = 'g.season in (2022, 2023)'


def connect():
    root = os.environ.get('PITCHIQ_DATA', 'C:/dev/pitchiq-data-final').replace('\\', '/')
    return sqlite3.connect(f'file:{root}/hs/hs.sqlite3?mode=ro', uri=True)


def check(seasons, what):
    s = np.asarray(seasons)
    bad = sorted(set(int(x) for x in np.unique(s)) - set(OPEN))
    if bad:
        raise RuntimeError(f'{what}: closed seasons loaded {bad}; A0 may read HS 2022-2023 only')
    check_rows(s, what)
    return s
