"""V1.4 job 10e (measuring only): real game shells for World R. HS 2022 + 2023 only, through the bundle's loader
(v14/bundle/common.py sql: season filter, season assertion, guard). Reads where each real plate appearance started
(inning, outs, runners, score, the hitter's side and lineup spot). Reads no pitch and no result. Writes no game id and
no player id.

    python -m v14.job10e.shells          # -> $PITCHIQ_DATA/fits/v14/job10e/shells.json + console
"""
import hashlib
import json
import os

import pandas as pd

from hitter_data.v14_common import DATA
from v14.bundle.common import sql

OUT = os.path.join(DATA, "fits", "v14", "job10e")
BASES = {"000", "001", "010", "011", "100", "101", "110", "111"}
N_PA, N_WRITE = 27, 300


def whole(x):
    """a decimal number from the loader -> a whole number, or None when it is missing"""
    return None if pd.isna(x) else int(x)


def is_shell(rows):
    """the side's first 27 plate appearances are a clean nine-man lineup three times through"""
    if len(rows) < N_PA:
        return False
    f = rows[:N_PA]
    ids = [r["batter_id"] for r in f]
    if any(i is None or pd.isna(i) or str(i) == "" for i in ids):
        return False
    if len(set(ids)) != 9:
        return False
    if any(not (ids[i] == ids[i + 9] == ids[i + 18]) for i in range(9)):
        return False
    for r in f:
        if pd.isna(r["inning"]) or pd.isna(r["bat_score_before"]) or pd.isna(r["fld_score_before"]):
            return False
        if pd.isna(r["outs_before"]) or int(r["outs_before"]) not in (0, 1, 2) or float(r["outs_before"]) != int(r["outs_before"]):
            return False
        if r["bases_before"] not in BASES or r["bats"] not in ("R", "L", "S"):
            return False
    return True


def main():
    d = sql("p.game_id, p.idx, p.inning, p.half, p.batter_id, p.slot, p.bats, p.outs_before, p.bases_before, "
            "p.bat_score_before, p.fld_score_before", "hs_pa", "p", what="job10e shells")
    print(f"rows by season: {d['season'].value_counts().sort_index().to_dict()}")
    d = d[d["half"].isin(["top", "bottom"])].sort_values(["game_id", "half", "idx"], kind="mergesort")
    sides, shells = 0, []
    for (gid, half), g in d.groupby(["game_id", "half"], sort=True):
        sides += 1
        rows = g.to_dict("records")
        if not is_shell(rows):
            continue
        order = []
        for r in rows[:9]:
            order.append(r["batter_id"])
        pa = []
        for i in range(N_PA):
            r = rows[i]
            pa.append(dict(inning=int(r["inning"]), home=(half == "top"), outs=int(r["outs_before"]), bases=r["bases_before"],
                           diff=int(r["fld_score_before"]) - int(r["bat_score_before"]), hitter=order.index(r["batter_id"]),
                           hand=r["bats"], slot=whole(r["slot"]),
                           next_slot=whole(rows[i + 1]["slot"]) if i + 1 < len(rows) else None))
        h = hashlib.sha256(f"{gid}|{half}|job10e".encode("utf8")).hexdigest()
        shells.append(dict(hash=h, pa=pa))
    shells.sort(key=lambda s: s["hash"])
    print(f"sides: {sides}; sides that qualify as a shell: {len(shells)}; written: {min(N_WRITE, len(shells))}")
    if len(shells) < 200:
        raise SystemExit("PARK: fewer than 200 real game shells qualify")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "shells.json"), "w", newline="\n") as f:
        json.dump(dict(shells=shells[:N_WRITE]), f, separators=(",", ":"))
    print("wrote", os.path.join(OUT, "shells.json"))


if __name__ == "__main__":
    main()
