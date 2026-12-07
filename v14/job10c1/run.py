"""V1.4 job 10c part 1: the good-day check and the six-outcome table. Read-only (no refit, no bundle change).
HS 2022 + 2023 only: exactly job 10a's rows (job 1's load_seasons), game and t6 as job 10a; unknown pitchers (pid 0)
left out of every part. Pass rule: prompt v1 (Dec 7), written before any number was read.

    python -m v14.job10c1.run          # -> $PITCHIQ_DATA/fits/v14/job10c1/results.json + console
"""
import json
import os

import numpy as np
import pandas as pd

from hitter_data.v14_common import DATA
from v14.job1.run import BALL, HBP, OUTC, load_seasons
from v14.job10a.run import ci_of, cluster_cov

OUT = os.path.join(DATA, "fits", "v14", "job10c1")
BUNDLE_FILE = os.path.join(DATA, "fits", "v14", "bundle", "bundle_v14_job9.json")
COUNTS = [f"{b}-{s}" for b in range(4) for s in range(3)]
GOODDAY = ["3-0", "3-1"]
FB = 1
KIND = {2: "Curveball", 3: "Slider", 4: "Change-Up"}         # t6 codes (job 1)
OS = tuple(KIND)


def load():
    d = load_seasons()
    d = d.sort_values(["season", "g", "pa", "pn"], kind="stable").reset_index(drop=True)   # pitch order (job 1 features)
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    d["t6"] = (d["kind"].astype(np.int64) + 1).clip(0, 5)
    n_all = len(d)
    d = d[d["pid"] != 0].reset_index(drop=True)
    d["seq"] = np.arange(len(d))
    yv = d["y"].to_numpy()
    d["landed"] = (~np.isin(yv, (BALL, HBP))).astype(float)
    return d, n_all


# ---------------- Part 1: the good-day check ----------------

def weighted_mean_if(g, w):
    W = w.sum()
    m = (w * g).sum() / W
    return m, w * (g - m) / W


def good_day(d, c):
    cc = ci_of(c)
    osd = d[d["t6"].isin(OS)]
    # his usual: landed rate with kind k in all his other games
    tot = osd.groupby(["pid", "t6"])["landed"].agg(["sum", "count"]).rename(columns={"sum": "L", "count": "N"})
    pgk = osd.groupby(["pid", "game", "t6"])["landed"].agg(["sum", "count"]).rename(columns={"sum": "Lg", "count": "Ng"})
    pgk = pgk.join(tot, on=["pid", "t6"])
    pgk["n_other"] = pgk["N"] - pgk["Ng"]
    pgk["usual"] = (pgk["L"] - pgk["Lg"]) / pgk["n_other"].where(pgk["n_other"] > 0)
    atc = d[d["ci"] == cc]
    first_c = atc.groupby(["pid", "game"])["seq"].min().rename("first_c")              # first pitch at c, any kind
    first_kc = atc[atc["t6"].isin(OS)].groupby(["pid", "game", "t6"])["seq"].min().rename("first_kc")
    o = osd[["pid", "game", "t6", "seq", "landed"]].join(first_c, on=["pid", "game"]).join(first_kc, on=["pid", "game", "t6"])
    o = o[o["first_c"].notna()]                                                         # he threw at count c in that game
    thr = o[o["first_kc"].notna()]
    thr = thr[thr["seq"] < thr["first_kc"]]
    ctl = o[o["first_kc"].isna()]
    ctl = ctl[ctl["seq"] < ctl["first_c"]]
    groups = {}
    for name, x in (("throwers", thr), ("control", ctl)):
        e = x.groupby(["pid", "game", "t6"])["landed"].agg(["sum", "count"]).rename(columns={"sum": "Le", "count": "w"})
        e = e.join(pgk[["usual", "n_other"]])
        e = e[e["n_other"] > 0].reset_index()          # at least one pitch earlier today (by construction) and one elsewhere
        e["today"] = e["Le"] / e["w"]
        e["gap"] = e["today"] - e["usual"]
        groups[name] = e
    t, k = groups["throwers"], groups["control"]
    mt, if_t = weighted_mean_if(t["gap"].to_numpy(), t["w"].to_numpy().astype(float))
    mk, if_k = weighted_mean_if(k["gap"].to_numpy(), k["w"].to_numpy().astype(float))
    IF = np.r_[np.c_[if_t, np.zeros(len(if_t))], np.c_[np.zeros(len(if_k)), if_k]]
    game = np.r_[t["game"].to_numpy(), k["game"].to_numpy()]
    V = cluster_cov(IF, game)
    se_t, se_k = np.sqrt(V[0, 0]), np.sqrt(V[1, 1])
    se_d = np.sqrt(V[0, 0] + V[1, 1] - 2 * V[0, 1])
    diff = mt - mk

    def desc(e):
        return dict(cases=int(len(e)), pitchers=int(e["pid"].nunique()), games=int(e["game"].nunique()),
                    pitches_earlier=int(e["w"].sum()), pitches_usual=int(e["n_other"].sum()),
                    w_today=float((e["w"] * e["today"]).sum() / e["w"].sum()),
                    w_usual=float((e["w"] * e["usual"]).sum() / e["w"].sum()),
                    by_kind={KIND[kk]: int(n) for kk, n in e.groupby("t6").size().items()})
    return dict(count=c, mean_throwers=float(mt), se_throwers=float(se_t), mean_control=float(mk),
                se_control=float(se_k), diff=float(diff), se_diff=float(se_d), z=float(diff / se_d),
                confirmed=bool(diff > 2 * se_d), throwers=desc(t), control=desc(k))


# ---------------- Part 2: the six-outcome table ----------------

def demean(v, grp):
    return v - pd.Series(v).groupby(grp).transform("mean").to_numpy()


def six(d, c, kinds, label):
    """pooled and within-pitcher (kind - fastball) for all six outcomes at count c; joint game-clustered IFs"""
    m = (d["ci"].to_numpy() == ci_of(c)) & np.isin(d["t6"].to_numpy(), (FB,) + kinds)
    x = np.isin(d["t6"].to_numpy()[m], kinds).astype(float)
    yv = d["y"].to_numpy()[m]
    pid, game = d["pid"].to_numpy()[m], d["game"].to_numpy()[m]
    n = len(x)
    n1, n0 = x.sum(), (1 - x).sum()
    g = pd.Series(x).groupby(pid)
    both = (g.transform("min").to_numpy() == 0) & (g.transform("max").to_numpy() == 1)
    pb = pid[both]
    xt = demean(x[both], pb)
    sxx = (xt * xt).sum()
    rows, IFs = [], []
    for o, oname in enumerate(OUTC):
        y = (yv == o).astype(float)
        if n1 == 0 or n0 == 0:
            rows.append(dict(outcome=oname, pooled=None)); IFs += [np.zeros(n), np.zeros(n)]; continue
        m1, m0 = y[x == 1].mean(), y[x == 0].mean()
        if_p = np.where(x == 1, (y - m1) / n1, -(y - m0) / n0)
        if sxx > 0:
            yt = demean(y[both], pb)
            beta = (xt * yt).sum() / sxx
            if_w = np.zeros(n)
            if_w[both] = xt * (yt - beta * xt) / sxx
        else:
            beta, if_w = np.nan, np.zeros(n)
        rows.append(dict(outcome=oname, fb_rate=float(m0), kind_rate=float(m1), pooled=float(m1 - m0), within=float(beta)))
        IFs += [if_p, if_w]
    V = cluster_cov(np.column_stack(IFs), game)
    for i, r in enumerate(rows):
        if r["pooled"] is None:
            continue
        a, b = 2 * i, 2 * i + 1
        r["se_pooled"] = float(np.sqrt(V[a, a]))
        r["se_within"] = float(np.sqrt(V[b, b]))
        r["diff"] = r["within"] - r["pooled"]
        r["se_diff"] = float(np.sqrt(V[a, a] + V[b, b] - 2 * V[a, b]))
        r["z_diff"] = r["diff"] / r["se_diff"] if r["se_diff"] > 0 else None
    return dict(count=c, kind=label, outcomes=rows, n_pitches=int(n), n_fb=int(n0), n_kind=int(n1),
                n_pitchers=int(len(np.unique(pid))), n_games=int(len(np.unique(game))),
                within_pitchers=int(len(np.unique(pb))), within_pitches=int(both.sum()),
                within_fb=int((x[both] == 0).sum()), within_kind=int(x[both].sum()))


# ---------------- Part 1 step 6: same-game, same-pitch-type precision (only if confirmed) ----------------

def fe_ols(X, y, grp):
    """OLS of y on X with one intercept per grp (within transform); returns beta and per-row influence (n x p)"""
    Xt = np.column_stack([demean(X[:, j], grp) for j in range(X.shape[1])])
    yt = demean(y, grp)
    A = Xt.T @ Xt
    keep = np.diag(A) > 0
    beta = np.full(X.shape[1], np.nan)
    IF = np.zeros_like(Xt)
    Ai = np.linalg.inv(A[np.ix_(keep, keep)])
    beta[keep] = Ai @ (Xt[:, keep].T @ yt)
    e = yt - Xt[:, keep] @ beta[keep]
    IF[:, keep] = (Xt[:, keep] * e[:, None]) @ Ai
    return beta, IF


def same_game(d):
    N = len(d)
    t6, ci, yv = d["t6"].to_numpy(), d["ci"].to_numpy(), d["y"].to_numpy()
    pid, game = d["pid"].to_numpy(), d["game"].to_numpy()
    ball = (yv == BALL).astype(float)
    # job 10a's within-pitcher gap at 0-0 (pitcher intercepts; pitchers with both a fastball and an off-speed pitch at 0-0)
    m = (ci == ci_of("0-0")) & np.isin(t6, (FB,) + OS)
    idx = np.flatnonzero(m)
    x = np.isin(t6[idx], OS).astype(float)
    g = pd.Series(x).groupby(pid[idx])
    both = (g.transform("min").to_numpy() == 0) & (g.transform("max").to_numpy() == 1)
    idx = idx[both]
    b00, if00 = fe_ols(np.isin(t6[idx], OS).astype(float)[:, None], ball[idx], pid[idx])
    W00 = np.zeros(N); W00[idx] = if00[:, 0]
    # per kind: ball on count indicators (0-0 reference), one intercept per (pitcher, game)
    pg = pd.factorize(pd.MultiIndex.from_arrays([pid, game]))[0]
    others = [c for c in COUNTS if c != "0-0"]
    beta, IFk = {}, {}
    for kk, kname in [(FB, "Fastball")] + [(k, KIND[k]) for k in (3, 2, 4)]:
        idx = np.flatnonzero(t6 == kk)
        X = np.column_stack([(ci[idx] == ci_of(c)).astype(float) for c in others])
        bk, ifk = fe_ols(X, ball[idx], pg[idx])
        beta[kname] = dict(zip(others, bk))
        full = np.zeros((N, len(others))); full[idx] = ifk
        IFk[kname] = full
    out = dict(within_00=float(b00[0]), rows=[])
    cols, names = [W00], ["w00"]
    for kname in IFk:
        for j, c in enumerate(others):
            cols.append(IFk[kname][:, j]); names.append((kname, c))
    V = cluster_cov(np.column_stack(cols), game)
    ix = {nm: i for i, nm in enumerate(names)}
    for c in COUNTS:
        for k in (3, 2, 4):
            kname = KIND[k]
            if c == "0-0":
                est, var = b00[0], V[0, 0]
            else:
                a, f = ix[(kname, c)], ix[("Fastball", c)]
                est = b00[0] + beta[kname][c] - beta["Fastball"][c]
                L = np.zeros(len(names)); L[0] = 1; L[a] += 1; L[f] -= 1
                var = L @ V @ L
            out["rows"].append(dict(count=c, kind=kname, same_game=float(est), se_same_game=float(np.sqrt(var)),
                                    beta_kind=None if c == "0-0" else float(beta[kname][c]),
                                    beta_fb=None if c == "0-0" else float(beta["Fastball"][c])))
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    d, n_all = load()
    print(f"rows {n_all}; known-pitcher rows {len(d)} (unknown left out: {n_all - len(d)})")
    res = dict(rows_all=n_all, rows_known=len(d), part1=[good_day(d, c) for c in GOODDAY])
    for r in res["part1"]:
        print(f"{r['count']}: throwers {r['mean_throwers']:+.4f} ({r['se_throwers']:.4f}) control {r['mean_control']:+.4f} "
              f"({r['se_control']:.4f}) diff {r['diff']:+.4f} ({r['se_diff']:.4f}) z {r['z']:+.2f} confirmed {r['confirmed']}")
        print("   ", json.dumps(r["throwers"]), "\n   ", json.dumps(r["control"]))
    res["part1_confirmed_at"] = [r["count"] for r in res["part1"] if r["confirmed"]]
    if res["part1_confirmed_at"]:
        sg = same_game(d)
        res["same_game"] = sg
    res["part2"] = []
    for c in COUNTS:
        for kinds, label in [((k,), KIND[k]) for k in (3, 2, 4)] + [(OS, "off-speed")]:
            res["part2"].append(six(d, c, kinds, label))
    b = json.load(open(BUNDLE_FILE))
    res["bundle_file"] = os.path.basename(BUNDLE_FILE)
    res["bundle_hash"] = b["hash"]
    base = b["base"]["3-2"]
    fb = np.array(base["Fastball"])
    tab = {"Fastball": dict(current=list(base["Fastball"]), job10a_method=list(fb))}
    for r in res["part2"]:
        if r["count"] == "3-2" and r["kind"] in ("Slider", "Curveball", "Change-Up"):
            w = np.array([o["within"] for o in r["outcomes"]])
            tab[r["kind"]] = dict(current=list(base[r["kind"]]), job10a_method=list(fb + w))
    res["base_3_2"] = tab
    for r in res["part2"]:
        if r["count"] == "3-2":
            print(r["kind"], [(o["outcome"], round(o["pooled"], 4), round(o["within"], 4), round(o["se_within"], 4))
                              for o in r["outcomes"]])
    if "same_game" in res:
        w10 = {r["count"]: r for r in res["part2"] if r["kind"] == "off-speed"}
        for r in res["same_game"]["rows"]:
            o = w10[r["count"]]["outcomes"][BALL]
            r["within_10a"], r["se_within_10a"] = o["within"], o["se_within"]
            r["se_ratio"] = r["se_same_game"] / o["se_within"]
            print(f"{r['count']} {r['kind']:10s} same-game {r['same_game']:+.4f} ({r['se_same_game']:.4f})  "
                  f"10a within {r['within_10a']:+.4f} ({r['se_within_10a']:.4f})  x{r['se_ratio']:.2f}")
    with open(os.path.join(OUT, "results.json"), "w") as f:
        json.dump(res, f, indent=1)


if __name__ == "__main__":
    main()
