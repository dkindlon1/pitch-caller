"""V1.4 job 10a: is the base table's 3-0 / 3-1 off-speed a selection effect? Check only (no refit, no bundle change).
HS 2022 + 2023 only, the rows job 1's fit_A used for `bundle.base` (job 1's load_seasons; game and t6 as job 1's
features). Pass rule: prompt v1 (Dec 7), written before any number was read.

    python -m v14.job10a.run          # -> $PITCHIQ_DATA/fits/v14/job10a/results.json + console
"""
import json
import os

import numpy as np
import pandas as pd

from hitter_data.v14_common import DATA
from v14.job1.run import BALL, load_seasons

OUT = os.path.join(DATA, "fits", "v14", "job10a")
CHECK = ["2-0", "2-1", "3-0", "3-1", "3-2"]
COMPARE = ["0-0", "1-1"]
EARLY = ["0-0", "0-1", "1-0", "1-1"]
FB, OS = (1,), (2, 3, 4)                     # t6: 1 Fastball; 2 Curveball, 3 Slider, 4 Change-Up


def ci_of(c):
    b, s = map(int, c.split("-"))
    return b * 3 + s                          # job 1's ci order (harness_adapters.CI)


def cluster_cov(IF, game):
    """game-clustered covariance of estimators with per-row influence functions IF (n x m), with G/(G-1)"""
    gi, G = pd.factorize(game)[0], None
    S = np.zeros((gi.max() + 1, IF.shape[1]))
    np.add.at(S, gi, IF)
    G = S.shape[0]
    return S.T @ S * G / (G - 1)


def one_count(d, c):
    m = (d["ci"].to_numpy() == ci_of(c)) & np.isin(d["t6"].to_numpy(), FB + OS)
    x = np.isin(d["t6"].to_numpy()[m], OS).astype(float)
    y = (d["y"].to_numpy()[m] == BALL).astype(float)
    pid = d["pid"].to_numpy()[m]
    game = d["game"].to_numpy()[m]
    n = len(y)
    # pooled: OLS of ball on off-speed over all rows = difference of means
    n1, n0 = x.sum(), (1 - x).sum()
    m1, m0 = y[x == 1].mean(), y[x == 0].mean()
    if_p = np.where(x == 1, (y - m1) / n1, -(y - m0) / n0)
    # within: one intercept per pitcher; only pitchers (pid != 0) with both a fastball and an off-speed pitch here
    df = pd.DataFrame({"pid": pid, "x": x, "y": y})
    g = df.groupby("pid")["x"]
    both = (pid != 0) & (g.transform("min").to_numpy() == 0) & (g.transform("max").to_numpy() == 1)
    xb, yb = x[both], y[both]
    pb = pid[both]
    xm = pd.Series(xb).groupby(pb).transform("mean").to_numpy()
    ym = pd.Series(yb).groupby(pb).transform("mean").to_numpy()
    xt, yt = xb - xm, yb - ym
    sxx = (xt * xt).sum()
    beta = (xt * yt).sum() / sxx
    e = yt - beta * xt
    if_w = np.zeros(n)
    if_w[both] = xt * e / sxx
    V = cluster_cov(np.c_[if_p, if_w], game)
    pooled, within = m1 - m0, beta
    se_p, se_w = np.sqrt(V[0, 0]), np.sqrt(V[1, 1])
    se_d = np.sqrt(V[0, 0] + V[1, 1] - 2 * V[0, 1])
    return dict(count=c, pooled=pooled, se_pooled=se_p, within=within, se_within=se_w,
                diff=within - pooled, se_diff=se_d, z=(within - pooled) / se_d,
                fb_ball=m0, os_ball=m1, n_pitches=int(n), n_fb=int(n0), n_os=int(n1),
                n_pitchers=int(len(np.unique(pid[pid != 0]))), n_unknown_pitcher=int((pid == 0).sum()),
                within_pitchers=int(len(np.unique(pb))), within_pitches=int(both.sum()),
                within_fb=int((xb == 0).sum()), within_os=int(xb.sum()), games=int(len(np.unique(game))))


def mean_se(y, game):
    if len(y) == 0:
        return dict(rate=None, se=None, n=0)
    mu = y.mean()
    V = cluster_cov(((y - mu) / len(y))[:, None], game)
    return dict(rate=float(mu), se=float(np.sqrt(V[0, 0])), n=int(len(y)), games=int(len(np.unique(game))))


def descriptive(d):
    t6, ci, pid = d["t6"].to_numpy(), d["ci"].to_numpy(), d["pid"].to_numpy()
    late = np.isin(ci, [ci_of("3-0"), ci_of("3-1")]) & (pid != 0)
    reached = set(np.unique(pid[late]))
    threw = set(np.unique(pid[late & np.isin(t6, OS)]))
    never = reached - threw
    out = dict(pitchers_threw=len(threw), pitchers_never=len(never), rows={})
    for c in EARLY:
        mc = (ci == ci_of(c)) & np.isin(t6, OS)
        row = {}
        for name, grp in (("threw", threw), ("never", never)):
            mm = mc & np.isin(pid, list(grp))
            r = mean_se((d["y"].to_numpy()[mm] == BALL).astype(float), d["game"].to_numpy()[mm])
            r["pitchers"] = int(len(np.unique(pid[mm])))
            row[name] = r
        out["rows"][c] = row
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    d = load_seasons()
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    d["t6"] = (d["kind"].astype(np.int64) + 1).clip(0, 5)
    print(f"rows {len(d)}")
    res = dict(counts=[one_count(d, c) for c in CHECK + COMPARE])
    for r in res["counts"]:
        r["selection"] = bool(r["count"] in CHECK and r["diff"] > 2 * r["se_diff"])
        print(f"{r['count']}: FB {r['fb_ball']:.4f} OS {r['os_ball']:.4f} pooled {r['pooled']:+.4f} ({r['se_pooled']:.4f}) "
              f"within {r['within']:+.4f} ({r['se_within']:.4f}) w-p {r['diff']:+.4f} ({r['se_diff']:.4f}) z {r['z']:+.2f} "
              f"n {r['n_pitches']} pitchers {r['within_pitchers']}/{r['n_pitchers']} within rows {r['within_pitches']}")
    res["verdict"] = "selection confirmed" if any(r["selection"] for r in res["counts"]) else "not confirmed"
    res["confirmed_at"] = [r["count"] for r in res["counts"] if r["selection"]]
    res["descriptive"] = descriptive(d)
    print(res["verdict"], res["confirmed_at"])
    print(json.dumps(res["descriptive"], indent=1))
    with open(os.path.join(OUT, "results.json"), "w") as f:
        json.dump(res, f, indent=1)


if __name__ == "__main__":
    main()
