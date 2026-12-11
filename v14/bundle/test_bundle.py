"""V1.4 job 2, B8: loader test for the bundle (contract section 5, revision 7).

    python -m v14.bundle.test_bundle [path]      # default: app/engine_v14_bundle.json

Reloads the file, recomputes the hash (SHA-256 of the canonical JSON of everything except "hash": sorted keys, no
spaces, floats as Python repr), checks the outcome order, every field and shape in contract section 5, and that no
player id (HS 2022 / 2023 or Single-A 2021-2025) appears in it.
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import hashlib
import json
import math
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEFAULT = os.path.join(ROOT, "app", "engine_v14_bundle.json")

OUTCOMES = ["ball", "hbp", "called", "whiff", "foul", "inplay"]
KINDS = ["Fastball", "Curveball", "Slider", "Change-Up", "other"]
COUNT_GROUPS = {"0-0": "first", "0-2": "two_strikes", "1-2": "two_strikes", "2-2": "two_strikes", "3-2": "two_strikes",
                "0-1": "ahead", "1-1": "even", "1-0": "behind", "2-0": "behind", "2-1": "behind", "3-0": "behind",
                "3-1": "behind"}
CGROUPS = ["first", "ahead", "even", "behind", "two_strikes"]
INTENTS = ["chase_up", "chase_down", "chase_away"]
GROUPS = ["top", "heart", "bottom", "any"]
APP_KINDS = ["FB", "SI", "FC", "SL", "CB", "CH"]
BASES = [f"{a}{b}{c}" for a in "01" for b in "01" for c in "01"]
COUNTS = [f"{b}-{s}" for b in range(4) for s in range(3)]
SETTINGS = {"close_runs": 0.010, "spot_margin_runs": 0.010, "spot_min_se": 2, "shake_off_pitches": 10, "today_pseudo": 4,
            "decided_run_worth": 0.01, "slot_groups": {"top": [1, 2], "heart": [3, 4, 5], "bottom": "6+"},
            "setup_start_runs": 0.0017,                                                    # contract rev 14 (job 9)
            "today_scale": 2}                                                              # contract rev 26 (job 10p)
TOP = {"version", "code_commit", "hash", "outcomes", "fit_seasons", "kinds", "count_groups", "base", "k", "strike_rate",
       "pieces", "grades", "chase", "inplay_adj", "wp", "runs", "win", "groups", "spots", "settings",
       "chase_model", "setups", "profiles", "doors", "base_pooled",                         # rev 10 (job 5); rev 14 (job 9); rev 24 (job 10n)
       "strike_rate_shared"}                                                                # rev 27 (job 10q)

FAIL = []


def check(cond, msg):
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        FAIL.append(msg)


def num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def vec(v, n, lo=None, hi=None, total=None):
    if not (isinstance(v, list) and len(v) == n and all(num(x) for x in v)):
        return False
    if lo is not None and any(x < lo for x in v):
        return False
    if hi is not None and any(x > hi for x in v):
        return False
    if total is not None and abs(sum(v) - total) > 1e-9:
        return False
    return True


def canonical_hash(b):
    body = {k: v for k, v in b.items() if k != "hash"}
    s = json.dumps(body, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def player_ids():
    """HS ids from the 2022 / 2023 cache files and hs_pa (2022, 2023 only); Single-A ids from its 2021-2025 cache"""
    import pandas as pd
    from hitter_data.guard_2026 import check_rows
    from hitter_data.v14_common import CACHE
    from v14.bundle.common import sql
    ids = set()
    hs = pd.concat([pd.read_parquet(os.path.join(CACHE, f"hs_{s}.parquet"), columns=["season", "pid", "bid"])
                    for s in (2022, 2023)], ignore_index=True)
    assert sorted(int(s) for s in hs["season"].unique()) == [2022, 2023]
    check_rows(hs["season"], "bundle test hs cache")
    for c in ("pid", "bid"):
        ids |= set(str(int(x)) for x in hs[c].unique() if x != 0)
    pa = sql("p.pitcher_id, p.batter_id", "hs_pa", "p", what="bundle test hs_pa ids")
    for c in ("pitcher_id", "batter_id"):
        ids |= set(str(x) for x in pa[c].dropna().unique() if str(x) != "")
    sc = pd.concat([pd.read_parquet(os.path.join(CACHE, f"sc_A_{s}.parquet"),
                                    columns=["season", "game_date", "batter", "pitcher", "fielder_2"])
                    for s in (2021, 2022, 2023, 2024, 2025)], ignore_index=True)
    assert sorted(int(s) for s in sc["season"].unique()) == [2021, 2022, 2023, 2024, 2025]
    check_rows(sc["game_date"], "bundle test Single-A", kind="date")
    for c in ("batter", "pitcher", "fielder_2"):
        ids |= set(str(int(x)) for x in sc[c].dropna().unique())
    return ids


def main(path):
    print(f"bundle: {path} ({os.path.getsize(path):,} bytes)")
    b = json.load(open(path, encoding="utf-8"))
    h = canonical_hash(b)
    check(h == b.get("hash"), f"hash recomputed {h} == stored {b.get('hash')}")
    check(b.get("outcomes") == OUTCOMES, f"outcome order {b.get('outcomes')}")
    check(set(b) == TOP, f"top-level fields exactly contract section 5 (extra {sorted(set(b) - TOP)}, missing {sorted(TOP - set(b))})")
    check(b["version"] == "v14-bundle-1", "version v14-bundle-1")
    check(isinstance(b["code_commit"], str) and re.fullmatch(r"[0-9a-f]{40}", b["code_commit"]) is not None,
          f"code_commit is a commit id ({b['code_commit']})")
    fs = b["fit_seasons"]
    check(fs.get("hs") == [2022, 2023] and fs["pro"]["level"] == "A" and fs["wp"]["level"] == "MLB"
          and all(isinstance(s, int) and 2021 <= s <= 2025 for s in fs["pro"]["seasons"] + fs["wp"]["seasons"])
          and set(fs) == {"hs", "pro", "wp"},
          f"fit_seasons {fs}")
    check(b["kinds"] == KINDS, "kinds in contract order")
    check(b["count_groups"] == COUNT_GROUPS, "count_groups as in the contract")
    check(set(b["base"]) == set(COUNTS) and all(set(b["base"][c]) == set(KINDS) for c in COUNTS)
          and all(vec(b["base"][c][k], 6, 0, 1, 1.0) for c in COUNTS for k in KINDS),
          "base: 12 counts x 5 kinds x 6 chances, each summing to 1")
    check(set(b["base_pooled"]) == set(COUNTS) and all(vec(b["base_pooled"][c], 6, 0, 1, 1.0) for c in COUNTS),
          "base_pooled: 12 counts x 6 chances (the count's mix across every pitch kind), each summing to 1 (contract rev 24)")
    check(vec(b["k"], 6, 0) and all(x > 0 for x in b["k"]), f"k: 6 positive numbers {b['k']}")
    check(set(b["strike_rate"]) == set(KINDS) and all(num(v) and 0 < v < 1 for v in b["strike_rate"].values()),
          "strike_rate: 5 kinds in (0, 1)")
    check(num(b["strike_rate_shared"]) and min(b["strike_rate"].values()) < b["strike_rate_shared"] < max(b["strike_rate"].values()),
          f"strike_rate_shared {b['strike_rate_shared']}: between the kinds' strike rates (contract rev 27)")
    check(set(b["pieces"]) == {"p2_ball", "p4_whiff", "p6_whiff"} and all(num(v) for v in b["pieces"].values()),
          f"pieces {b['pieces']}")
    g = b["grades"]
    check(set(g) == {"g_ball", "g_miss", "center", "g_ball_shared"} and g["center"] == 5.5
          and all(set(g[x]) == set(KINDS) and all(num(v) and v >= 0 for v in g[x].values()) for x in ("g_ball", "g_miss"))
          and num(g["g_ball_shared"]) and g["g_ball_shared"] >= 0,
          "grades: g_ball, g_miss for 5 kinds (>= 0), center 5.5, g_ball_shared >= 0 (contract rev 27)")
    ch = b["chase"]
    check(set(ch) == set(KINDS) and all(set(ch[k]) == set(INTENTS) for k in KINDS)
          and all(set(ch[k][i]) == set(CGROUPS) for k in KINDS for i in INTENTS)
          and all(vec(ch[k][i][c], 6, 0) and all(x >= 0 for x in ch[k][i][c]) for k in KINDS for i in INTENTS for c in CGROUPS),
          "chase: 5 kinds x 3 intents x 5 count groups x 6 ratios >= 0 (hbp is 0 where a band cannot hit the batter)")
    ia = b["inplay_adj"]
    check(set(ia) == set(KINDS) and all(set(ia[k]) == set(INTENTS) and all(num(v) for v in ia[k].values()) for k in KINDS),
          "inplay_adj: 5 kinds x 3 intents")
    check(set(b["wp"]) == set(KINDS) and all(num(v) and 0 <= v <= 1 for v in b["wp"].values()), "wp: 5 kinds in [0, 1]")
    cm = b["chase_model"]
    check(set(cm) == {"aims", "miss", "zone", "source"} and set(cm["aims"]) == set(INTENTS)
          and all(vec(cm["aims"][i], 2) for i in INTENTS) and set(cm["miss"]) == set(KINDS)
          and all(vec(cm["miss"][k], 2) and min(cm["miss"][k]) > 0 for k in KINDS)
          and cm["zone"] == "called zone, job 4" and cm["source"] == "Single-A low command (inferred)",
          "chase_model: aims for 3 chase intents [x, z], miss [sx, sz > 0] for 5 kinds, zone and source labels (contract rev 10)")
    r = b["runs"]
    dk = {f"{c}|{o}|{bb}|{gr}" for c in COUNTS for o in range(3) for bb in BASES for gr in GROUPS}   # contract 3.4 rev 9
    gk = {f"{o}|{bb}|{gr}" for o in range(3) for bb in BASES for gr in GROUPS}
    check(set(r) == {"D", "Dpa", "Dinplay"}, "runs: D, Dpa, Dinplay")
    check(set(r["D"]) == dk and all(vec(v, 11, 0, 1, 1.0) for v in r["D"].values()),
          "runs.D: 1,152 cells (count|outs|bases|lineup group) x 11 chances summing to 1")
    for t in ("Dpa", "Dinplay"):
        check(set(r[t]) == gk and all(vec(v, 11, 0, 1, 1.0) for v in r[t].values()),
              f"runs.{t}: 96 cells (outs|bases|group) x 11 chances summing to 1")
    w = b["win"]
    ek = {f"{i}|{hh}|{L}" for i in range(1, 14) for hh in ("top", "bottom") for L in range(-15, 16)}
    check(set(w) == {"innings", "extras_runner", "E"} and w["innings"] == 7 and w["extras_runner"] is False
          and set(w["E"]) == ek and all(num(v) and 0 <= v <= 1 for v in w["E"].values()),
          "win: innings 7, extras_runner false, E for innings 1-13 x top/bottom x leads -15..15 in [0, 1]")
    gr = b["groups"]
    names = ("contact_high", "contact_low", "eye_high", "eye_low", "power_high", "power_low")
    check(set(gr) == {"ratio", *names} and set(gr["ratio"]) == set(GROUPS)
          and all(vec(gr["ratio"][x], 6, 0) for x in GROUPS) and gr["ratio"]["any"] == [1.0] * 6
          and all(gr[n] in ("top", "heart", "bottom") for n in names),
          f"groups: ratio for 4 groups (any = all 1) and six group names {[gr.get(n) for n in names]}")
    sk = {f"{a}|{c}|{s}" for a in APP_KINDS for c in CGROUPS for s in ("same", "opp")}
    sp = b["spots"]
    check(set(sp) == sk and all(set(sp[x]) == {"up", "down", "in", "away"} for x in sk)
          and all(vec(sp[x][l], 2) and sp[x][l][1] >= 0 for x in sk for l in ("up", "down", "in", "away")),
          "spots: 6 app kinds x 5 count groups x same/opp, each up/down/in/away = [gain, se >= 0]")
    check(b["settings"] == SETTINGS, "settings as in the contract")
    su, pr, dr = b["setups"], b["profiles"], b["doors"]
    check(len(su) == 436 and len({x["id"] for x in su}) == 436
          and {x["number"] for x in su} == {1, 2, 3, 4, 5, 6, 7, 9}
          and all(vec(x["ratio"], 6) and all(r > 0 for r in x["ratio"]) and num(x["inplay_runs"]) and num(x["value_pulled"])
                  and x["value_pulled_lo"] <= x["value_pulled_hi"] and x["kind"] in ("base", "bonus")
                  and (("start_share" in x) == (x["number"] in (1, 2, 3, 4, 7, 9))) for x in su),
          "setups: 436 terms of setups 1-7 and 9 (job 8 Part A), ratios > 0, values, start_share for 1, 2, 3, 4, 7, 9")
    check(len(pr) == 198 and {x["applies"] for x in pr} == {"platoon", "location", "chase"}
          and all(vec(x["ratio"], 6) and all(r > 0 for r in x["ratio"]) for x in pr),
          "profiles: 198 terms (44 platoon, 88 location, 66 chase), ratios > 0")
    check([d["id"] for d in dr] == ["front", "back"] and all(d["side"] == "opp" and d["counts"] == ["0-1", "0-2", "1-1", "1-2", "2-2"]
                                                             for d in dr), "doors: front and back, opposite side, five counts")
    ids = player_ids()
    from v14.bundle.build import tokens
    hit = tokens(b) & ids
    check(not hit, f"no player id in the bundle (checked {len(ids):,} HS and Single-A ids against every key, string and integer)")
    print(f"{len(FAIL)} failures")
    return len(FAIL)


if __name__ == "__main__":
    sys.exit(1 if main(sys.argv[1] if len(sys.argv) > 1 else DEFAULT) else 0)
