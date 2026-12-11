"""V1.4 blind set: no grade uses a pitch from the situation's own game or later (Drew, Dec 10, answer 2).

Independent of extract.py's running sums: for every pool item (pools_audit.json: side key, pitch index) it finds the
game, half and the situation's pitcher from the raw HS rows (HS 2022-2023 through the bundle's loader), then rebuilds his
record per kind by a plain filter: his pitches in games dated strictly before the situation's game. It checks
  - the record equals the one the page's grade was built from (sides.json "prior": pitches, balls, expected balls);
  - the latest date used is before the situation's date, and no pitch from the situation's game is used;
  - the pitches dropped by the filter (his pitches on that date or later) are counted, to show the filter did work.

    python -m v14.blind.grade_check
"""
import hashlib
import json
import os

import numpy as np

from hitter_data.v14_common import DATA
from v14.bundle.common import sql

OUT = os.path.join(DATA, "fits", "v14", "blind")
KIND = {"Fastball": "FB", "Curveball": "CB", "Slider": "SL", "Change-Up": "CH"}
LETTERS = ("B", "K", "S", "F", "X", "H")


def main():
    audit = json.load(open(os.path.join(OUT, "pools_audit.json"), encoding="utf8"))
    sides = {s["key"]: s for s in json.load(open(os.path.join(OUT, "sides.json"), encoding="utf8"))["sides"]}
    base = json.load(open(os.path.join(os.path.dirname(__file__), "..", "..", "app", "engine_v14_bundle.json"), encoding="utf8"))["base"]
    p = sql("g.game_date, p.game_id, p.half, p.seq, p.pitcher_id, p.pitch_type, p.letter, p.balls, p.strikes",
            "hs_pitch", "p", what="blind grade check")
    p["date"] = p["game_date"].astype(str).str[:10]
    p = p[p["half"].isin(["top", "bottom"])]
    keys = {}
    for gid, half in p[["game_id", "half"]].drop_duplicates().itertuples(index=False):
        keys[hashlib.sha256(f"{gid}|{half}|v14blind".encode("utf8")).hexdigest()[:16]] = (gid, half)
    usable = p[p["pitch_type"].isin(KIND.keys()) & p["letter"].isin(LETTERS) & p["pitcher_id"].notna()
               & (p["pitcher_id"].astype(str) != "") & p["balls"].isin([0, 1, 2, 3]) & p["strikes"].isin([0, 1, 2])
               & p["game_date"].notna()]
    by_pitcher = {pid: g for pid, g in usable.groupby("pitcher_id")}
    items = bad = 0
    dropped = 0
    margin_days = []
    for lst in ("1", "2"):
        for a in audit["audit"][lst]:
            items += 1
            gid, half = keys[a["side"]]
            rows = p[(p["game_id"] == gid) & (p["half"] == half)].sort_values("seq", kind="mergesort")
            order = []
            for pid in rows["pitcher_id"]:
                if pid not in order:
                    order.append(pid)
            pid = rows["pitcher_id"].iloc[a["j"]]
            pi = order.index(pid)
            date = rows["date"].iloc[0]
            mine = by_pitcher[pid]
            before = mine[mine["date"] < date]
            dropped += int((mine["date"] >= date).sum())
            if len(before) and (before["game_id"] == gid).any():
                bad += 1
                print("  FAIL", a["id"], "uses a pitch from its own game")
            if len(before):
                gap = (np.datetime64(date) - np.datetime64(before["date"].max())).astype(int)
                margin_days.append(int(gap))
                if gap <= 0:
                    bad += 1
                    print("  FAIL", a["id"], "uses a pitch dated", before["date"].max(), "for a game on", date)
            want = sides[a["side"]]["pitchers"][pi]["prior"]
            for pt, k in KIND.items():
                x = before[before["pitch_type"] == pt]
                if not len(x):
                    if k in want:
                        bad += 1
                        print("  FAIL", a["id"], k, "record in sides.json but none before the game")
                    continue
                n = len(x)
                O = int((x["letter"] == "B").sum())
                E = float(sum(base[f"{int(b)}-{int(s)}"][pt][0] for b, s in zip(x["balls"], x["strikes"])))
                w = want.get(k)
                if not w or w[0] != n or w[1] != O or abs(w[2] - E) > 1e-4:
                    bad += 1
                    print("  FAIL", a["id"], k, "record", w, "recomputed", [n, O, round(E, 6)])
    print(f"pool items checked: {items}; days from the latest pitch used to the situation's game: min {min(margin_days)}, "
          f"median {int(np.median(margin_days))}; pitches of these pitchers left out because they were on the game's date or "
          f"later: {dropped}")
    print("GRADE CHECK: NO GRADE USES THE SITUATION'S GAME OR LATER" if not bad else f"GRADE CHECK: {bad} FAILED")
    raise SystemExit(1 if bad else 0)


if __name__ == "__main__":
    main()
