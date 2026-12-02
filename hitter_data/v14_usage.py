"""V1.4 B4: real pitch usage by count and level, through 2025 (2026 never opened).

  MLB / AAA / Single-A (Statcast): pitch-kind share, and zone / chase share (Statcast zone 1-9 = in the zone), by count,
      level and platoon side (same / opposite hand);
  HS / travel: pitch-kind share by count and side (no location: the ball share stands in);
  college D1 / D2 / D3: balls / strikes only (no kinds): ball, called strike, swing shares by count and side;
  HS "ranked list" check (Drew): in hitter's counts, how often the pitch is a non-fastball when a non-fastball has landed
      better than the fastball so far today (shrunk strike rates, this pitcher, this game, both kinds seen >= 3 times),
      vs when it hasn't; raw and within the same pitcher.

    python -m hitter_data.v14_usage     # -> fits/v14/usage_by_count_v14.json / .md
"""
import os
import sys

import numpy as np
import pandas as pd

from . import v14_common as C
from .guard_2026 import check_rows
from .harness_adapters import CI

CK = {v: f"{b}-{k}" for (b, k), v in CI.items()}
SC_KIND = {"FF": 0, "SI": 0, "FT": 0, "FC": 0, "FA": 0, "CU": 1, "KC": 1, "CS": 1, "SV": 1, "EP": 4, "SL": 2, "ST": 2,
           "CH": 3, "FS": 3, "FO": 3, "SC": 3, "KN": 4}
KINDS = ("Fastball", "Curveball", "Slider", "Change-Up", "other")
SIDES = ("same", "opp")
HC = ("2-0", "3-0", "3-1", "2-1")


def sc_usage(level, seasons):
    from .v14_cache import load
    d = load(f"sc_{level}", seasons, columns=["season", "game_date", "pitch_type", "balls", "strikes", "stand", "p_throws",
                                               "zone", "description"])
    check_rows(d["game_date"], f"B4 statcast {level}", kind="date")
    d = d[d["balls"].between(0, 3) & d["strikes"].between(0, 2)]
    kind = d["pitch_type"].map(SC_KIND).fillna(-1).astype(int).to_numpy()
    side = np.where(d["stand"] == d["p_throws"], 0, 1)
    ci = (d["balls"] * 3 + d["strikes"]).astype(int).to_numpy()
    zone = pd.to_numeric(d["zone"], errors="coerce").to_numpy()
    inz = np.where(np.isnan(zone), -1, (zone <= 9).astype(int))
    out = {}
    for sd_name, sm in (("all", np.ones(len(d), bool)), ("same", side == 0), ("opp", side == 1)):
        out[sd_name] = {}
        for c in range(12):
            m = sm & (ci == c)
            mk = m & (kind >= 0)
            n = int(mk.sum())
            share = {KINDS[k]: float((kind[mk] == k).mean()) if n else None for k in range(5)}
            zl = m & (inz >= 0)
            zr = {KINDS[k]: float(inz[zl & (kind == k)].mean()) if (zl & (kind == k)).sum() >= 30 else None for k in range(5)}
            out[sd_name][CK[c]] = dict(n=int(m.sum()), kind_share=share, zone_share=float(inz[zl].mean()) if zl.any() else None,
                                       chase_share=float(1 - inz[zl].mean()) if zl.any() else None, zone_share_by_kind=zr)
    return out, int(len(d))


def hs_usage():
    from .v14_hs_outcome import load
    d = load()
    side = d["sd"]
    out = {}
    for sd_name, sm in (("all", np.ones(len(d["y"]), bool)), ("same", side == 0), ("opp", side == 1)):
        out[sd_name] = {}
        for c in range(12):
            m = sm & (d["ci"] == c)
            mk = m & (d["kind"] >= 0)
            n = int(mk.sum())
            out[sd_name][CK[c]] = dict(n=int(m.sum()),
                                       kind_share={KINDS[k]: float((d["kind"][mk] == k).mean()) if n else None for k in range(5)},
                                       ball_share=float((d["y"][m] == 0).mean()) if m.any() else None,
                                       ball_share_by_kind={KINDS[k]: float((d["y"][mk & (d["kind"] == k)] == 0).mean())
                                                           if (mk & (d["kind"] == k)).sum() >= 30 else None for k in range(5)})
    return out, d


def ranked_list(d, min_seen=3, margin=0.10, k=4.0):
    """hitter's counts: non-fastball share of the pitch when the best non-fastball has landed better than the fastball
    so far today (shrunk rates, k pseudo-pitches at the level's kind rate; both seen >= min_seen; better by > margin)"""
    STRIKE = (2, 3, 4, 5)
    rates = np.array([np.isin(d["y"][d["kind"] == j], STRIKE).mean() for j in range(5)])
    cs, cn = d["cum_s"].astype(float), d["cum_n"].astype(float)
    shr = (cs + k * rates[None, :]) / (cn + k)
    fb = shr[:, 0]
    nf = np.where(cn[:, 1:4] >= min_seen, shr[:, 1:4], -1).max(1)
    seen = (cn[:, 0] >= min_seen) & (nf >= 0)
    better = seen & (nf > fb + margin)
    worse = seen & (nf <= fb + margin)
    known = d["kind"] >= 0
    nonfb = (d["kind"] >= 1) & (d["kind"] <= 4)
    out = {}
    for ck in HC:
        c = [v for v, s in CK.items() if s == ck][0]
        m = (d["ci"] == c) & known
        a, b = m & better, m & worse
        res = dict(n_better=int(a.sum()), n_not=int(b.sum()),
                   nonfb_share_when_offspeed_landed_better=float(nonfb[a].mean()) if a.any() else None,
                   nonfb_share_otherwise=float(nonfb[b].mean()) if b.any() else None)
        # within pitcher: pitchers with pitches in both states; weight = harmonic mean of the two counts
        pid = d["pid"]
        dfp = pd.DataFrame({"pid": pid[m & seen], "better": better[m & seen], "nonfb": nonfb[m & seen]})
        g = dfp.groupby(["pid", "better"])["nonfb"].agg(["mean", "size"]).unstack()
        g = g.dropna()
        if len(g):
            w = 2 / (1 / g[("size", True)] + 1 / g[("size", False)])
            diff = g[("mean", True)] - g[("mean", False)]
            est = float((w * diff).sum() / w.sum())
            # pitcher bootstrap
            rng = np.random.default_rng(C.SEED)
            reps = []
            arr_d, arr_w = diff.to_numpy(), w.to_numpy()
            for _ in range(1000):
                ix = rng.integers(0, len(arr_d), len(arr_d))
                reps.append((arr_w[ix] * arr_d[ix]).sum() / arr_w[ix].sum())
            res.update(within_pitcher_diff=est, within_pitcher_se=float(np.std(reps, ddof=1)), pitchers_both_states=int(len(g)))
        # raw difference with a game-clustered SE
        mm = a | b
        if a.any() and b.any():
            # difference in means via cluster bootstrap on (nonfb*better) style: compute per game sums
            game = d["game"][mm]
            x = nonfb[mm].astype(float)
            t = better[mm]
            _u, inv = np.unique(game, return_inverse=True)
            s1 = np.bincount(inv, weights=x * t); n1 = np.bincount(inv, weights=t.astype(float))
            s0 = np.bincount(inv, weights=x * (~t)); n0 = np.bincount(inv, weights=(~t).astype(float))
            rng = np.random.default_rng(C.SEED + 1)
            W = rng.multinomial(len(_u), np.full(len(_u), 1 / len(_u)), size=1000).astype(float)
            reps = (W @ s1) / (W @ n1) - (W @ s0) / (W @ n0)
            res.update(raw_diff=float(x[t].mean() - x[~t].mean()), raw_diff_se=float(reps.std(ddof=1)))
        out[ck] = res
    return dict(definition=f"shrunk strike rate today = (strikes + {k:g} m) / (pitches + {k:g}), m = the level's kind "
                           f"rate; both the fastball and the best non-fastball seen >= {min_seen} times earlier today; "
                           f"'landed better' = best non-fastball > fastball + {margin}", by_count=out)


def college_usage(level):
    from .v14_college import load
    d = load(level)
    out = {}
    for sd_name, sm in (("all", np.ones(len(d["y"]), bool)), ("same", d["sd"] == 0), ("opp", d["sd"] == 1)):
        out[sd_name] = {}
        for c in range(12):
            m = sm & (d["ci"] == c)
            y = d["y"][m]
            out[sd_name][CK[c]] = dict(n=int(m.sum()), ball=float((y == 0).mean()) if len(y) else None,
                                       called_strike=float((y == 2).mean()) if len(y) else None,
                                       swing=float(np.isin(y, (3, 4, 5)).mean()) if len(y) else None,
                                       hbp=float((y == 1).mean()) if len(y) else None)
    return out, int(len(d["y"]))


def main():
    C.ensure_dirs()
    out = dict(about="V1.4 B4 real usage by count and level (hitter_data.v14_usage), seasons through 2025.", levels={})
    rows = {}
    for lv, ss in (("MLB", (2021, 2022, 2023, 2024, 2025)), ("AAA", (2023, 2024, 2025)), ("A", (2021, 2022, 2023, 2024, 2025))):
        out["levels"][lv], rows[lv] = sc_usage(lv, ss)
        out["levels"][lv + "_seasons"] = list(ss)
        C.log(f"B4 {lv} done")
    for lv in ("D1", "D2", "D3"):
        out["levels"][lv], rows[lv] = college_usage(lv)
        C.log(f"B4 {lv} done")
    out["levels"]["HS"], d = hs_usage()
    rows["HS"] = int(len(d["y"]))
    out["hs_ranked_list"] = ranked_list(d)
    C.dump_json(out, os.path.join(C.OUT, "usage_by_count_v14.json"))
    write_md(out, os.path.join(C.OUT, "usage_by_count_v14.md"))
    from .v14_cache import SC_SEASONS
    C.write_manifest("b4_usage", [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE)) if f.endswith(".parquet")],
                     seasons={"statcast": {k: list(v) for k, v in SC_SEASONS.items()}, "college": [2021, 2025], "hs": [2022, 2025]},
                     row_counts=rows, seeds={"bootstrap": C.SEED, "B": 1000},
                     outputs=[os.path.join(C.OUT, "usage_by_count_v14.json")])
    C.log("B4 done")


def write_md(o, path):
    L = ["# V1.4 B4: real usage by count (generated)", "", "## Fastball share by count (all sides)", "",
         "| level | " + " | ".join(CK[c] for c in range(12)) + " |", "|---|" + "---|" * 12]
    for lv in ("MLB", "AAA", "A", "HS"):
        v = o["levels"][lv]["all"]
        L.append(f"| {lv} | " + " | ".join(f"{v[CK[c]]['kind_share']['Fastball']:.3f}" if v[CK[c]]["kind_share"]["Fastball"] is not None else "" for c in range(12)) + " |")
    L += ["", "## Zone share by count (Statcast)", "", "| level | " + " | ".join(CK[c] for c in range(12)) + " |", "|---|" + "---|" * 12]
    for lv in ("MLB", "AAA", "A"):
        v = o["levels"][lv]["all"]
        L.append(f"| {lv} | " + " | ".join(f"{v[CK[c]]['zone_share']:.3f}" for c in range(12)) + " |")
    L += ["", "## Ball share by count (HS, college)", "", "| level | " + " | ".join(CK[c] for c in range(12)) + " |", "|---|" + "---|" * 12]
    v = o["levels"]["HS"]["all"]
    L.append("| HS | " + " | ".join(f"{v[CK[c]]['ball_share']:.3f}" for c in range(12)) + " |")
    for lv in ("D1", "D2", "D3"):
        v = o["levels"][lv]["all"]
        L.append(f"| {lv} | " + " | ".join(f"{v[CK[c]]['ball']:.3f}" for c in range(12)) + " |")
    L += ["", "## HS ranked-list check", "", o["hs_ranked_list"]["definition"], "",
          "| count | n (off-speed landed better) | non-FB share then | n (otherwise) | non-FB share otherwise | raw diff (SE) | within-pitcher diff (SE) |",
          "|---|---|---|---|---|---|---|"]
    for ck, r in o["hs_ranked_list"]["by_count"].items():
        f = lambda x: "" if x is None else f"{x:.3f}"
        L.append(f"| {ck} | {r['n_better']:,} | {f(r['nonfb_share_when_offspeed_landed_better'])} | {r['n_not']:,} | "
                 f"{f(r['nonfb_share_otherwise'])} | {r.get('raw_diff', 0):+.3f} ({r.get('raw_diff_se', 0):.3f}) | "
                 f"{r.get('within_pitcher_diff', 0):+.3f} ({r.get('within_pitcher_se', 0):.3f}) |")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(L) + "\n")


if __name__ == "__main__":
    main()
