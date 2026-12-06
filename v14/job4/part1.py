"""V1.4 job 4, Part 1: why are some chase ratios near or below 1 for balls (and above 1 for balls in play)?

Uses the build's own constants (v14/bundle/build.py) so the 'as built' numbers equal the bundle's. Pro caches only
(Single-A and MLB Statcast 2021-2025); no HS data is read here.

    python -m v14.job4.part1     -> $PITCHIQ_DATA/fits/v14/job4/part1.json and v14/job4/part1_tables.md
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json

import numpy as np
import pandas as pd

from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, ROOT, pool_map
from v14.bundle import build as B

OUT = os.path.join(DATA, "fits", "v14", "job4")
MD = os.path.join(ROOT, "v14", "job4", "part1_tables.md")
OUTC = ("ball", "hbp", "called", "whiff", "foul", "inplay")


def load(level):
    cols = ["season", "game_date", "pitch_type", "description", "events", "des", "stand", "p_throws", "balls", "strikes",
            "plate_x", "plate_z", "sz_top", "sz_bot"]
    d = pd.concat([pd.read_parquet(os.path.join(CACHE, f"sc_{level}_{s}.parquet"), columns=cols) for s in B.PRO_SEASONS],
                  ignore_index=True)
    check_rows(d["game_date"], f"part1 {level}", kind="date")
    desc = d["description"].astype(str)
    evs = d["events"].fillna("").astype(str).str.lower()
    dess = d["des"].fillna("").astype(str).str.lower()
    is_bunt = desc.str.contains("bunt") | ((desc == "hit_into_play") & (evs.str.contains("bunt") | dess.str.contains("bunt")))
    raw_desc = desc.value_counts().to_dict()
    d["y"] = desc.map(B.SC_OUT)
    d = d[d["y"].notna() & ~is_bunt].copy()
    d["y"] = d["y"].astype(int)
    d = d[d["balls"].isin([0, 1, 2, 3]) & d["strikes"].isin([0, 1, 2]) & d["pitch_type"].notna()].copy()
    d["cg"] = (d["balls"].astype(int).astype(str) + "-" + d["strikes"].astype(int).astype(str)).map(B.COUNT_GROUPS)
    d["hs_kind"] = d["pitch_type"].map(B.SC_HS).fillna("other")
    loc = d["plate_x"].notna() & d["plate_z"].notna() & d["sz_top"].notna() & d["sz_bot"].notna() & d["stand"].isin(["L", "R"])
    d = d[loc].copy()
    x, z = d["plate_x"].to_numpy(float), d["plate_z"].to_numpy(float)
    d["xa"] = np.where(d["stand"].to_numpy() == "R", x, -x)
    d["lo"] = d["sz_bot"].to_numpy(float) - B.BALL_R
    d["hi"] = d["sz_top"].to_numpy(float) + B.BALL_R
    return d, raw_desc


def bands(d, half_in, half_away):
    """regions with given horizontal half widths for the inside and away edges (ft); vertical edges as built"""
    x, z, xa = d["plate_x"].to_numpy(float), d["plate_z"].to_numpy(float), d["xa"].to_numpy(float)
    lo, hi = d["lo"].to_numpy(), d["hi"].to_numpy()
    inx = (xa >= -half_in) & (xa <= half_away)
    inz = (z >= lo) & (z <= hi)
    band = np.select([inx & (z < lo), inx & (z > hi) & (z <= hi + 1.0), inz & (xa > half_away) & (xa <= half_away + 1.0)],
                     ["chase_down", "chase_up", "chase_away"], "")
    region = np.where(inx & inz, "zone", np.where(band != "", band, "elsewhere"))
    return band, region


def called_edges(d):
    """per (season, stand): the away and inside half width where half of taken pitches at zone height are called
    strikes. Logistic fit of called-vs-ball on x_away over 0.5..1.5 ft on each side."""
    from scipy.optimize import minimize
    t = d[d["y"].isin([0, 2])]
    z = t["plate_z"].to_numpy(float)
    t = t[(z >= t["lo"]) & (z <= t["hi"])]
    out = {}
    for (s, st), g in t.groupby(["season", "stand"]):
        res = {}
        for side, sign in (("away", 1.0), ("in", -1.0)):
            u = sign * g["xa"].to_numpy(float)
            m = (u >= 0.5) & (u <= 1.5)
            u, yy = u[m], (g["y"].to_numpy()[m] == 2).astype(float)

            def nll(p):
                eta = p[0] + p[1] * (u - 1.0)
                return float(np.sum(np.logaddexp(0, eta) - yy * eta))
            p = minimize(nll, [0.0, -10.0], method="BFGS").x
            res[side] = float(1.0 - p[0] / p[1])
            res[side + "_takes"] = int(m.sum())
        out[f"{int(s)}|{st}"] = res
    return out


def table(d, band):
    """rates as in build.task_b5b6 (pull toward the kind's band rate over all counts, 300 pseudo pitches)"""
    rows = {}
    for kn in B.KINDS:
        mk = (d["hs_kind"] == kn).to_numpy()
        yk, cgk, bk = d["y"].to_numpy()[mk], d["cg"].to_numpy()[mk], band[mk]
        for it in B.INTENTS:
            mb = bk == it
            cb = np.bincount(yk[mb], minlength=6).astype(float)
            R = cb / max(cb.sum(), 1)
            for cg in B.CGROUPS:
                ca = np.bincount(yk[cgk == cg], minlength=6).astype(float)
                c = np.bincount(yk[mb & (cgk == cg)], minlength=6).astype(float)
                rate_all = ca / ca.sum()
                if (ca == 0).any():
                    rate_all = (ca + B.PRO_PSEUDO * np.bincount(yk, minlength=6) / len(yk)) / (ca.sum() + B.PRO_PSEUDO)
                raw = c / max(c.sum(), 1)
                pulled = (c + B.PRO_PSEUDO * R) / (c.sum() + B.PRO_PSEUDO)
                ratio = pulled / rate_all
                rows[f"{kn}|{it}|{cg}"] = dict(n=int(c.sum()), n_all=int(ca.sum()), raw=raw.tolist(), pulled=pulled.tolist(),
                                               all=rate_all.tolist(), ratio=ratio.tolist(),
                                               fail_ball=bool(ratio[0] <= 1.0), fail_inplay=bool(ratio[5] >= 1.0),
                                               raw_fail_ball=bool(raw[0] <= rate_all[0]),
                                               raw_fail_inplay=bool(raw[5] >= rate_all[5]))
    return rows


def regions(d, region):
    """share of each kind x count group's pitches by region, and each region's ball / in-play rate"""
    out = {}
    y = d["y"].to_numpy()
    for kn in B.KINDS[:4]:
        for cg in B.CGROUPS:
            m = ((d["hs_kind"] == kn) & (d["cg"] == cg)).to_numpy()
            r = {}
            for reg in ("zone", "chase_up", "chase_down", "chase_away", "elsewhere"):
                mm = m & (region == reg)
                r[reg] = dict(share=float(mm.sum() / m.sum()), ball=float((y[mm] == 0).mean()) if mm.any() else None,
                              inplay=float((y[mm] == 5).mean()) if mm.any() else None,
                              swing=float(np.isin(y[mm], [3, 4, 5]).mean()) if mm.any() else None,
                              called=float((y[mm] == 2).mean()) if mm.any() else None)
            out[f"{kn}|{cg}"] = r
    return out


def task(level):
    d, raw_desc = load(level)
    out = dict(level=level, rows=int(len(d)), raw_descriptions=raw_desc)
    band, region = bands(d, B.HALF_W, B.HALF_W)
    out["as_built"] = table(d, band)
    out["regions_as_built"] = regions(d, region)
    out["called_edges"] = called_edges(d)
    # away band by distance from the plate's edge, two strikes, per kind: ball / called / in-play
    xa, z = d["xa"].to_numpy(float), d["plate_z"].to_numpy(float)
    inz = (z >= d["lo"].to_numpy()) & (z <= d["hi"].to_numpy())
    y = d["y"].to_numpy()
    strip = {}
    for kn in B.KINDS[:4]:
        for cg in ("two_strikes", "first"):
            m0 = ((d["hs_kind"] == kn) & (d["cg"] == cg)).to_numpy() & inz
            allm = ((d["hs_kind"] == kn) & (d["cg"] == cg)).to_numpy()
            r = dict(all_ball=float((y[allm] == 0).mean()), all_inplay=float((y[allm] == 5).mean()), strips={})
            for lo in np.arange(0.83, 1.83, 0.1):
                mm = m0 & (xa > lo) & (xa <= lo + 0.1)
                r["strips"][f"{lo:.2f}"] = dict(n=int(mm.sum()), ball=float((y[mm] == 0).mean()),
                                                called=float((y[mm] == 2).mean()), inplay=float((y[mm] == 5).mean()))
            strip[f"{kn}|{cg}"] = r
    out["away_strips"] = strip
    # where the hbp / whiff etc. inside the bands come from: descriptions of the band rows, two strikes
    dd = d.assign(band=band)
    out["band_desc_two_strikes"] = {f"{kn}|{it}": dd[(dd["hs_kind"] == kn) & (dd["band"] == it) & (dd["cg"] == "two_strikes")]
                                    ["description"].value_counts().to_dict() for kn in B.KINDS[:4] for it in B.INTENTS}
    # count check: the count in Statcast is before the pitch. A ball at 3-x ends the PA with a walk; a strike at x-2
    # (not a foul) ends it with a strikeout. If the count were after the pitch these would not hold.
    ev = d["events"].fillna("").astype(str)
    w, k = ev == "walk", ev == "strikeout"
    out["count_check"] = dict(walk_rows=int(w.sum()), walk_rows_at_3_balls=float((d["balls"][w] == 3).mean()),
                              strikeout_rows=int(k.sum()), strikeout_rows_at_2_strikes=float((d["strikes"][k] == 2).mean()),
                              rows_0_0_share_of_pitches=float(((d["balls"] == 0) & (d["strikes"] == 0)).mean()))
    # side check: hbp share by region (inside the zone's width vs the away band)
    out["hbp_by_side"] = dict(away_half=float((y[xa > 0] == 1).mean()), inside_half=float((y[xa < 0] == 1).mean()))
    return out, None


def run():
    os.makedirs(OUT, exist_ok=True)
    res = pool_map(task, ["A", "MLB"], workers=2)
    R = {r[0]["level"]: r[0] for r in res}
    with open(os.path.join(OUT, "part1.json"), "w", encoding="utf-8") as f:
        json.dump(R, f, indent=1)
    return R


if __name__ == "__main__":
    run()
    print("written", os.path.join(OUT, "part1.json"))
