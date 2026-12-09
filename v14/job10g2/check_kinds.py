"""V1.4 job 10g2 (E2) step 0: can the HS data tell four-seam, cutter, sinker or two-seam apart? Reads HS 2022 and 2023
only. The season is checked before anything is counted: each cache file's season column is asserted, and the source
database is read only for the games hitter_data.fit_count_hs.hs_games gives for that season (read-only connection).
    python -m v14.job10g2.check_kinds   (run python tests_guard_2026.py first)
"""
import pandas as pd
from hitter_data import fit_count_hs as HS
from hitter_data.guard_2026 import check_season
from hitter_data.v14_common import CACHE
import os

KINDS = ("Fastball", "Curveball", "Slider", "Change-Up", "other")      # hitter_data/fit_count_hs.py:61; -1 = unknown
for season in (2022, 2023):
    check_season(season)
    p = os.path.join(CACHE, f"hs_{season}.parquet")
    d = pd.read_parquet(p)
    assert set(d["season"].unique()) == {season}, d["season"].unique()
    print(f"cache {os.path.basename(p)}: season asserted {season}; columns: {', '.join(d.columns)}")
    vc = d["kind"].value_counts().sort_index()
    print("  kind counts: " + "; ".join(f"{k} {KINDS[k] if k >= 0 else 'unknown'} {n}" for k, n in vc.items()))
    con = HS.connect()
    games = list(HS.hs_games(con, season))
    cols = [r[1] for r in con.execute("PRAGMA table_info(hs_pitch)")]
    print(f"  source hs_pitch columns: {', '.join(cols)}")
    ids = [g["id"] for g in games]
    ph = ",".join("?" * len(ids))
    rows = con.execute(f"SELECT COALESCE(pitch_type, '(blank)'), COUNT(*) FROM hs_pitch WHERE game_id IN ({ph}) "
                       f"GROUP BY 1 ORDER BY 2 DESC", ids).fetchall()
    print(f"  source pitch_type over the {len(ids)} games of {season}: " + "; ".join(f"{t} {n}" for t, n in rows))
    con.close()
