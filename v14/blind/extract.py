"""V1.4 blind set (plan step 6), step 1: real HS game halves for the blind set. HS 2022 + 2023 only, through the bundle's
loader (v14/bundle/common.py sql: season filter, season assertion, guard_2026.check_rows). Nothing from 2024, 2025 or 2026
is read. Writes no name, game id, team, date or player id: games, pitchers and hitters become per-file numbers.

One "side" = one team in the field for one game (the home team pitches the tops, the away team the bottoms). A side is kept
only if every pitch it threw is clean: a known kind (Fastball, Curveball, Slider, Change-Up), a known result letter
(B K S F X H), a pitcher id and hand, a hitter hand, outs 0-2, known bases, inning and score, and no count error.

For each pitcher this writes every kind he threw that season with its share of his pitches and his season average speed
(speeds 50-100 mph). The Node step (lib.js arsenal) makes his arsenal for a game: the kinds that are at least 3% of his
pitches that season (as v14/replay.py's pre-registered rule) plus any kind he throws in that game.

Grades (Drew, Dec 10, answer 2): for each pitcher of a side this also writes his record with each kind from EARLIER games
only: games dated strictly before this side's game (so never this game, a later game, or another game the same day), HS
2022-2023 full-log games, every pitch with a known kind and result. Per kind: [pitches n, balls O, expected balls E], where
E sums the bundle's base ball chance A(count, kind) (app/engine_v14_bundle.json "base") over those pitches. lib.js turns this
into a strike grade.

    python -m v14.blind.extract        # -> $PITCHIQ_DATA/fits/v14/blind/sides.json + console
"""
import hashlib
import json
import os

import numpy as np
import pandas as pd

from hitter_data.v14_common import DATA
from v14.bundle.common import sql

OUT = os.path.join(DATA, "fits", "v14", "blind")
KIND = {"Fastball": "FB", "Curveball": "CB", "Slider": "SL", "Change-Up": "CH"}
LETTER = {"B": "ball", "K": "called", "S": "whiff", "F": "foul", "X": "inplay", "H": "hbp"}
BASES = {"000", "001", "010", "011", "100", "101", "110", "111"}


def play_out(res):
    """the hs result of a ball in play -> the app's play result (1B 2B 3B HR E, else OUT)"""
    if res in ("1B", "2B", "3B", "HR", "E"):
        return res
    return "OUT"


def main():
    p = sql("g.game_date, p.game_id, p.seq, p.pa_idx, p.pitch_no, p.inning, p.half, p.batter_id, p.pitcher_id, p.slot, p.bats, p.throws, "
            "p.outs_before, p.bases_before, p.bat_score_before, p.fld_score_before, p.balls, p.strikes, p.letter, p.result, "
            "p.pitch_type, p.velo, p.count_ok", "hs_pitch", "p", what="blind sides: pitches")
    a = sql("a.game_id, a.idx, a.half, a.slot, a.result", "hs_pa", "a", what="blind sides: plate appearances")
    print(f"pitch rows by season: {p['season'].value_counts().sort_index().to_dict()}")

    # ---- arsenals: kinds >= 3% of the pitcher's pitches that season (any kind label counts in the total)
    known = p[p["pitcher_id"].notna() & (p["pitcher_id"].astype(str) != "")]
    tot = known.groupby(["season", "pitcher_id"]).size()
    kn = known[known["pitch_type"].isin(KIND.keys())]
    by = kn.groupby(["season", "pitcher_id", "pitch_type"]).size()
    velo = kn[(kn["velo"] >= 50) & (kn["velo"] <= 100)].groupby(["season", "pitcher_id", "pitch_type"])["velo"].mean()
    ars = {}
    for (season, pid, pt), n in by.items():
        v = velo.get((season, pid, pt))
        ars.setdefault((season, pid), []).append((KIND[pt], None if v is None or np.isnan(v) else round(float(v), 1),
                                                  round(float(n / tot[(season, pid)]), 4)))
    order = {"FB": 0, "SL": 1, "CB": 2, "CH": 3}
    for k in ars:
        ars[k].sort(key=lambda x: order[x[0]])

    # ---- earlier-game records for grades: per pitcher, date and kind: pitches, balls, expected balls (bundle base)
    with open(os.path.join(os.path.dirname(__file__), "..", "..", "app", "engine_v14_bundle.json"), encoding="utf8") as f:
        base = json.load(f)["base"]
    gk = p[p["pitch_type"].isin(KIND.keys()) & p["letter"].isin(LETTER.keys()) & p["pitcher_id"].notna()
           & (p["pitcher_id"].astype(str) != "") & p["balls"].isin([0, 1, 2, 3]) & p["strikes"].isin([0, 1, 2])
           & p["game_date"].notna()].copy()
    gk["E"] = [base[f"{int(b)}-{int(k)}"][pt][0] for b, k, pt in zip(gk["balls"], gk["strikes"], gk["pitch_type"])]
    gk["O"] = (gk["letter"] == "B").astype(float)
    gk["date"] = gk["game_date"].astype(str).str[:10]
    agg = gk.groupby(["pitcher_id", "pitch_type", "date"]).agg(n=("O", "size"), O=("O", "sum"), E=("E", "sum")).reset_index()
    agg = agg.sort_values(["pitcher_id", "pitch_type", "date"], kind="mergesort")
    for c in ("n", "O", "E"):
        agg["c" + c] = agg.groupby(["pitcher_id", "pitch_type"])[c].cumsum()
    hist = {}
    for (pid, pt), g in agg.groupby(["pitcher_id", "pitch_type"], sort=False):
        hist[(pid, pt)] = (g["date"].to_numpy(), g["cn"].to_numpy(), g["cO"].to_numpy(), g["cE"].to_numpy())

    def prior(pid, date):
        """his record per kind from games dated strictly before date"""
        out = {}
        for pt, k in KIND.items():
            h = hist.get((pid, pt))
            if h is None:
                continue
            i = int(np.searchsorted(h[0], date, side="left")) - 1          # last date strictly before
            if i >= 0:
                out[k] = [int(h[1][i]), int(h[2][i]), round(float(h[3][i]), 6)]
        return out

    # ---- plate appearances: result and the next hitter's lineup spot (the on-deck hitter), per game half
    a = a[a["half"].isin(["top", "bottom"])].sort_values(["game_id", "half", "idx"], kind="mergesort")
    a["next_slot"] = a.groupby(["game_id", "half"])["slot"].shift(-1)
    pa_res = {(r.game_id, int(r.idx)): r.result for r in a.itertuples()}
    pa_next = {(r.game_id, int(r.idx)): (None if pd.isna(r.next_slot) else int(r.next_slot)) for r in a.itertuples()}

    p = p[p["half"].isin(["top", "bottom"])].sort_values(["game_id", "half", "seq"], kind="mergesort")
    sides, n_sides, why = [], 0, {}
    for (gid, half), g in p.groupby(["game_id", "half"], sort=True):
        n_sides += 1
        rows = g.to_dict("records")
        bad = None
        for r in rows:
            if r["pitch_type"] not in KIND:
                bad = "kind"
            elif r["letter"] not in LETTER:
                bad = "letter"
            elif r["pitcher_id"] is None or pd.isna(r["pitcher_id"]) or str(r["pitcher_id"]) == "" or r["throws"] not in ("L", "R"):
                bad = "pitcher"
            elif r["batter_id"] is None or pd.isna(r["batter_id"]) or str(r["batter_id"]) == "" or r["bats"] not in ("L", "R", "S"):
                bad = "hitter"
            elif pd.isna(r["outs_before"]) or int(r["outs_before"]) not in (0, 1, 2) or r["bases_before"] not in BASES:
                bad = "outs/bases"
            elif pd.isna(r["inning"]) or int(r["inning"]) < 1 or pd.isna(r["bat_score_before"]) or pd.isna(r["fld_score_before"]):
                bad = "inning/score"
            elif pd.isna(r["balls"]) or pd.isna(r["strikes"]) or int(r["balls"]) > 3 or int(r["strikes"]) > 2 or r["count_ok"] == 0:
                bad = "count"
            elif pd.isna(r["pa_idx"]):
                bad = "pa"
            if bad:
                break
        if bad:
            why[bad] = why.get(bad, 0) + 1
            continue
        season = int(rows[0]["season"])
        pmap, hmap, pitchers = {}, {}, []
        out = []
        for r in rows:
            pid = r["pitcher_id"]
            if pid not in pmap:
                pmap[pid] = len(pmap)
                ar = ars.get((season, pid), [])
                pitchers.append(dict(hand=r["throws"], season_kinds=[[k, v, sh] for k, v, sh in ar],
                                     prior=prior(pid, str(rows[0]["game_date"])[:10])))
            bid = r["batter_id"]
            if bid not in hmap:
                hmap[bid] = len(hmap)
            pa = int(r["pa_idx"])
            res = r["result"] if isinstance(r["result"], str) and r["result"] else None
            out.append([pmap[pid], hmap[bid], pa, int(r["inning"]), int(r["outs_before"]), r["bases_before"],
                        int(r["fld_score_before"]) - int(r["bat_score_before"]), int(r["balls"]), int(r["strikes"]),
                        KIND[r["pitch_type"]], LETTER[r["letter"]], res,
                        None if pd.isna(r["slot"]) else int(r["slot"]), r["bats"], pa_next.get((gid, pa)),
                        play_out(pa_res.get((gid, pa))) if LETTER[r["letter"]] == "inplay" else None])
        h = hashlib.sha256(f"{gid}|{half}|v14blind".encode("utf8")).hexdigest()
        sides.append(dict(key=h[:16], season=season, home=(half == "top"), pitchers=pitchers, pitches=out))
    sides.sort(key=lambda s: s["key"])
    print(f"sides: {n_sides}; clean: {len(sides)}; dropped by first problem: {why}")
    print(f"clean sides by season: {pd.Series([s['season'] for s in sides]).value_counts().sort_index().to_dict()}")
    print(f"pitches in clean sides: {sum(len(s['pitches']) for s in sides)}")
    os.makedirs(OUT, exist_ok=True)
    cols = ["pitcher", "hitter", "pa", "inning", "outs", "bases", "diff", "balls", "strikes", "kind", "result", "pa_result",
            "slot", "bats", "next_slot", "play"]
    with open(os.path.join(OUT, "sides.json"), "w", newline="\n") as f:
        json.dump(dict(cols=cols, sides=sides), f, separators=(",", ":"))
    print("wrote", os.path.join(OUT, "sides.json"))


if __name__ == "__main__":
    main()
