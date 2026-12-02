"""V1.4 B6: the hitter's guessing sharpness. Do hitters' swing and take decisions, and how their swings end, shift with the
pitcher's tendencies? MLB, AAA, Single-A (Statcast) and HS (by pitch type). College has no pitch types: borrowed.
Seasons through 2025 (2026 never opened).

Identification. For each pitch: the pitcher's fastball share at this count this season, from his OTHER games
(leave-game-out, shrunk toward the level's count share with k pseudo-pitches), minus the level's share at the count = his
predictability P (positive = more fastball-heavy than usual at this count). With count x kind cells (the level's own count
patterns), a pitcher random intercept and a pitcher x off-speed random slope (his own stuff), the identifying variation is
how a pitcher's count tendencies depart from the level's. A hitter who reads tendencies sits fastball when P is high:
his off-speed whiffs go up and his fastball whiffs go down, so the P x off-speed interaction on whiff | swing is positive.
That interaction (log-odds per +1.0 of P, i.e. from the level's mix to always-fastball) is the sharpness number.
Also reported: the swing-decision version (P x off-speed on swing), and the within-at-bat version (the fastball share of
his earlier pitches in this PA).

Sensitivity range: (a) main spec; (b) shrinkage k = 50 instead of 20; (c) no pitcher random effects; (d) previous-season
mix instead of leave-game-out; the range is the min-max of the four point estimates (with each one's 95% CI reported).

    python -m hitter_data.v14_sharpness     # -> fits/v14/hitter_sharpness_v14.json / .md
"""
import os
import sys

import numpy as np
import pandas as pd

from . import v14_common as C

LEVELS = ("MLB", "AAA", "A", "HS")


def frame(level):
    if level == "HS":
        from .v14_prereg import hs_frame
        d = hs_frame()
    else:
        from .v14_prereg import sc_frame
        d = sc_frame(level)
    d = d[d["kind"] >= 0].copy()
    d["fb"] = (d["kind"] == 0).astype(int)
    d["os"] = 1 - d["fb"]
    return d


def add_mix(d, k=20.0, prev_season=False):
    lvl = d.groupby("ci")["fb"].mean()
    d["lvl"] = d["ci"].map(lvl)
    if prev_season:
        t = d.groupby(["season", "pid", "ci"])["fb"].agg(["sum", "size"]).reset_index()
        t["season"] = t["season"] + 1
        d = d.merge(t.rename(columns={"sum": "fb_o", "size": "n_o"}), on=["season", "pid", "ci"], how="left")
        d[["fb_o", "n_o"]] = d[["fb_o", "n_o"]].fillna(0)
    else:
        s = d.groupby(["season", "pid", "ci"])["fb"].transform("sum")
        n = d.groupby(["season", "pid", "ci"])["fb"].transform("size")
        sg = d.groupby(["season", "pid", "ci", "game"])["fb"].transform("sum")
        ng = d.groupby(["season", "pid", "ci", "game"])["fb"].transform("size")
        d["fb_o"], d["n_o"] = s - sg, n - ng
    d["mix"] = (d["fb_o"] + k * d["lvl"]) / (d["n_o"] + k)
    d["P"] = d["mix"] - d["lvl"]
    d = d[d["n_o"] >= 15].copy()
    return d


def add_within_pa(d, level):
    key = ["game_pk", "at_bat_number"] if level != "HS" else ["game", "pa"]
    g = d.groupby(key, sort=False)
    cum = g["fb"].cumsum() - d["fb"]
    cnt = g.cumcount()
    d["W"] = np.where(cnt > 0, cum / np.maximum(cnt, 1), np.nan) - d["mix"]
    return d


def fit(d, outcome, ind, re=True):
    y = d[outcome].to_numpy(float)
    cells = (d["ci"] * 5 + d["kind"].clip(0, 4)).to_numpy(np.int64)
    blocks = [("cell", C.onehot(cells, 60), "fixed"), ("ind", C.dense_cols(d[ind].to_numpy(float)), "fixed")]
    if re:
        u, inv = np.unique(d["pid"].to_numpy(np.int64), return_inverse=True)
        inv = inv.ravel()
        blocks += [("pitcher", C.onehot(inv, len(u)), "random"),
                   ("pitcher_os", C.onehot(inv, len(u), valid=d["os"].to_numpy() == 1), "random")]
    D = C.Design(blocks)
    r = C.fit_logit(D, y, em_iter=3 if re else 1)
    s = D.sl("ind")
    se, _ = C.cluster_sandwich_se(D, r["beta"], y, d["game"].to_numpy(np.int64), [s.start])
    b = float(r["beta"][s.start])
    return dict(coef=b, se=float(se[0]), lo=b - 1.96 * float(se[0]), hi=b + 1.96 * float(se[0]), n=int(len(y)))


def level_result(level):
    base = frame(level)
    out = dict(level=level)
    specs = {"a_main": dict(k=20.0, prev=False, re=True), "b_k50": dict(k=50.0, prev=False, re=True),
             "c_no_pitcher_re": dict(k=20.0, prev=False, re=False), "d_prev_season_mix": dict(k=20.0, prev=True, re=True)}
    for name, sp in specs.items():
        d = add_mix(base.copy(), k=sp["k"], prev_season=sp["prev"])
        d["PxOS"] = d["P"] * d["os"]
        sw = d[d["swing"] == 1]
        out[name] = dict(whiff=fit(sw, "whiff", ["PxOS", "P"], re=sp["re"]),
                         pitches=int(len(d)), pitchers=int(d["pid"].nunique()))
        if name == "a_main":
            out[name]["swing"] = fit(d, "swing", ["PxOS", "P"], re=sp["re"])
            d = add_within_pa(d, level)
            w = d[d["W"].notna() & (d["swing"] == 1)].copy()
            w["WxOS"] = w["W"] * w["os"]
            out["within_pa"] = dict(whiff=fit(w, "whiff", ["WxOS", "W"]))
        C.log(f"B6 {level} {name}: {out[name]['whiff']}")
    pts = [out[s]["whiff"]["coef"] for s in specs]
    out["sharpness"] = dict(estimate=out["a_main"]["whiff"]["coef"], se=out["a_main"]["whiff"]["se"],
                            range=[min(pts), max(pts)],
                            per_10_points=out["a_main"]["whiff"]["coef"] * 0.10,
                            meaning="log-odds change in off-speed-vs-fastball whiff | swing per +1.0 of the pitcher's "
                                    "fastball tendency above the level's at that count")
    return out


def main():
    C.ensure_dirs()
    res = C.pool_map(level_result, list(LEVELS), workers=4)
    out = dict(about="V1.4 B6 hitter guessing sharpness (hitter_data.v14_sharpness). PROPOSED.",
               identification=__doc__.split("Identification.")[1].split("Sensitivity")[0].strip(),
               levels={r["level"]: r for r in res},
               college="BORROWED: no pitch types in college play-by-play; use HS (closest data) and MiLB, shrunk per B7")
    C.dump_json(out, os.path.join(C.OUT, "hitter_sharpness_v14.json"))
    L = ["# V1.4 B6: hitter guessing sharpness (generated)", "", "| level | sharpness (whiff, PxOS) [95% CI] | range over specs | swing PxOS | within-PA WxOS |", "|---|---|---|---|---|"]
    for lv, r in out["levels"].items():
        a = r["a_main"]
        L.append(f"| {lv} | {a['whiff']['coef']:+.3f} [{a['whiff']['lo']:+.3f}, {a['whiff']['hi']:+.3f}] | "
                 f"{r['sharpness']['range'][0]:+.3f} to {r['sharpness']['range'][1]:+.3f} | {a['swing']['coef']:+.3f} ({a['swing']['se']:.3f}) | "
                 f"{r['within_pa']['whiff']['coef']:+.3f} ({r['within_pa']['whiff']['se']:.3f}) |")
    with open(os.path.join(C.OUT, "hitter_sharpness_v14.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(L) + "\n")
    C.write_manifest("b6_sharpness", [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE)) if f.startswith(("sc_", "hs_2"))],
                     seasons={"MLB": [2021, 2025], "AAA": [2023, 2025], "A": [2021, 2025], "HS": [2022, 2025]},
                     row_counts={lv: r["a_main"]["pitches"] for lv, r in out["levels"].items()}, seeds={},
                     outputs=[os.path.join(C.OUT, "hitter_sharpness_v14.json")])


if __name__ == "__main__":
    main()
