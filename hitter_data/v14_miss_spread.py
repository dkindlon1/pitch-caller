"""V1.4 B7 (2): the miss spread, INFERRED. No public data has where the catcher set up (aim); PitchIQ logs are not used
(Drew, Dec 2). So the aim-vs-landing spread is inferred from where pitches land: a mixture over likely aim points.

Model, per level (MLB, AAA, Single-A; 2023-2025) x pitch kind (FB, CB, SL, CH) x command tier (the pitcher-season's
zone rate, terciles within level, pitchers with >= 300 pitches):
    landing (x, z) ~ sum_a pi_{g,a} N(aim_a, diag(sx^2, sz^2))
  x = plate_x toward the batter's far side (feet; positive = away), z = height scaled to a 1.9 ft zone (feet above the
  zone's bottom); aims = a 5 x 5 grid over the zone and its edges plus 5 chase points (3 below, 2 off the far edge);
  pi per count group g (pitcher ahead / even / behind); sx, sz shared within the cell. EM, fixed seed, up to 60k pitches.
Uncertainty: a pitcher-cluster bootstrap (B = 20 refits, 100 EM iterations each). Sensitivity: a finer 7 x 7 aim grid (+ the same chase points).
Every number here is labelled "inferred": it is the spread that makes the landings consistent with aims at those points,
not a measurement.

    python -m hitter_data.v14_miss_spread      # -> fits/v14/miss_spread_inferred_v14.json / .md
"""
import os

import numpy as np
import pandas as pd

from . import v14_common as C
from .guard_2026 import check_rows

LEVELS = {"MLB": (2023, 2024, 2025), "AAA": (2023, 2024, 2025), "A": (2023, 2024, 2025)}
SC_KIND = {"FF": 0, "SI": 0, "FT": 0, "FC": 0, "FA": 0, "CU": 1, "KC": 1, "CS": 1, "SV": 1, "SL": 2, "ST": 2,
           "CH": 3, "FS": 3, "FO": 3, "SC": 3}
KINDS = ("FB", "CB", "SL", "CH")
TIERS = ("low command", "mid command", "high command")
ZH = 1.9
MAX_N = 60_000
B_BOOT = 20


def grid(n):
    xs = np.linspace(-0.7, 0.7, n)
    zs = np.linspace(0.15, ZH - 0.15, n)
    g = [(x, z) for x in xs for z in zs]
    g += [(-0.35, -0.35), (0.0, -0.35), (0.35, -0.35), (1.05, 0.35), (1.05, 0.95)]
    return np.array(g)


def load_level(level):
    from .v14_cache import load
    d = load(f"sc_{level}", LEVELS[level], columns=["season", "game_date", "pitch_type", "plate_x", "plate_z", "sz_top",
                                                   "sz_bot", "stand", "pitcher", "balls", "strikes", "zone"])
    check_rows(d["game_date"], f"B7 miss {level}", kind="date")
    d = d.dropna(subset=["plate_x", "plate_z", "sz_top", "sz_bot", "pitcher"])
    d["kind"] = d["pitch_type"].map(SC_KIND).fillna(-1).astype(int)
    d = d[d["kind"] >= 0].copy()
    d["x"] = np.where(d["stand"] == "R", d["plate_x"], -d["plate_x"])
    d["z"] = (d["plate_z"] - d["sz_bot"]) / (d["sz_top"] - d["sz_bot"]) * ZH
    d = d[(d["x"].abs() < 3) & (d["z"] > -2.5) & (d["z"] < ZH + 2.5)]
    d["g"] = np.select([d["strikes"] > d["balls"], d["strikes"] == d["balls"]], [0, 1], 2)
    z = pd.to_numeric(d["zone"], errors="coerce")
    d["inz"] = (z <= 9).astype(float)
    ps = d.groupby(["season", "pitcher"])["inz"].agg(["mean", "size"])
    ps = ps[ps["size"] >= 300]
    ps["tier"] = ps.groupby(level="season")["mean"].transform(lambda s: pd.qcut(s.rank(method="first"), 3, labels=False))
    d = d.join(ps["tier"], on=["season", "pitcher"], how="inner")
    return d


def em(X, g, aims, iters=300, tol=1e-7):
    """X [n,2], g [n] count group -> (sx, sz, pi [3, A], loglik)"""
    n, A = len(X), len(aims)
    pi = np.full((3, A), 1.0 / A)
    sx, sz = 0.6, 0.6
    prev = -np.inf
    dx = X[:, None, 0] - aims[None, :, 0]
    dz = X[:, None, 1] - aims[None, :, 1]
    for it in range(iters):
        logp = (-0.5 * (dx / sx) ** 2 - 0.5 * (dz / sz) ** 2 - np.log(2 * np.pi * sx * sz)) + np.log(pi[g] + 1e-300)
        mx = logp.max(1, keepdims=True)
        p = np.exp(logp - mx)
        s = p.sum(1, keepdims=True)
        ll = float((np.log(s) + mx).sum())
        R = p / s
        for k in range(3):
            m = g == k
            if m.any():
                pi[k] = R[m].mean(0)
        sx = float(np.sqrt((R * dx ** 2).sum() / n))
        sz = float(np.sqrt((R * dz ** 2).sum() / n))
        if ll - prev < tol * abs(ll):
            break
        prev = ll
    return sx, sz, pi, ll


def cell_job(spec):
    level, kind, tier = spec
    d = load_level(level)
    x = d[(d["kind"] == kind) & (d["tier"] == tier)]
    rng = np.random.default_rng(C.SEED + kind * 10 + tier)
    if len(x) > MAX_N:
        x = x.iloc[np.sort(rng.choice(len(x), MAX_N, replace=False))]
    X = x[["x", "z"]].to_numpy(float)
    g = x["g"].to_numpy(np.int64)
    aims5, aims7 = grid(5), grid(7)
    sx, sz, pi, ll = em(X, g, aims5)
    sx7, sz7, _pi7, _ll7 = em(X, g, aims7)
    # pitcher-cluster bootstrap
    pid = x["pitcher"].to_numpy()
    u, inv = np.unique(pid, return_inverse=True)
    idx_by = [np.nonzero(inv == i)[0] for i in range(len(u))]
    bx, bz = [], []
    for b in range(B_BOOT):
        pick = rng.integers(0, len(u), len(u))
        ix = np.concatenate([idx_by[i] for i in pick])
        if len(ix) > MAX_N:
            ix = rng.choice(ix, MAX_N, replace=False)
        s1, s2, _p, _l = em(X[ix], g[ix], aims5, iters=100)
        bx.append(s1)
        bz.append(s2)
    top = np.argsort(-pi.mean(0))[:5]
    return dict(level=level, kind=KINDS[kind], tier=TIERS[tier], n=int(len(x)), pitchers=int(len(u)),
                sx_in=sx * 12, sz_in=sz * 12, sx_se_in=float(np.std(bx, ddof=1) * 12), sz_se_in=float(np.std(bz, ddof=1) * 12),
                sx_in_grid7=sx7 * 12, sz_in_grid7=sz7 * 12,
                top_aims=[dict(x_ft=float(aims5[a, 0]), z_ft=float(aims5[a, 1]), weight=float(pi.mean(0)[a])) for a in top],
                aim_weights_by_count_group={grp: pi[i].round(4).tolist() for i, grp in enumerate(("ahead", "even", "behind"))})


def main():
    C.ensure_dirs()
    jobs = [(lv, k, t) for lv in LEVELS for k in range(4) for t in range(3)]
    res = C.pool_map(cell_job, jobs, workers=int(os.environ.get("V14_WORKERS", "8")))
    out = dict(about="V1.4 B7 miss spread, INFERRED (hitter_data.v14_miss_spread). No aim data exists; these spreads are "
                     "what makes landings consistent with aims on a fixed grid. PitchIQ logs not used. PROPOSED.",
               label="inferred", aims_grid5=grid(5).tolist(), cells=res)
    C.dump_json(out, os.path.join(C.OUT, "miss_spread_inferred_v14.json"))
    L = ["# V1.4 B7: miss spread (INFERRED, generated)", "", "1 SD of the miss, inches (pitcher-bootstrap SE); 7x7-grid sensitivity in brackets", "",
         "| level | kind | command | n | horizontal | vertical |", "|---|---|---|---|---|---|"]
    for r in res:
        L.append(f"| {r['level']} | {r['kind']} | {r['tier']} | {r['n']:,} | {r['sx_in']:.1f} ({r['sx_se_in']:.1f}) [{r['sx_in_grid7']:.1f}] | "
                 f"{r['sz_in']:.1f} ({r['sz_se_in']:.1f}) [{r['sz_in_grid7']:.1f}] |")
    with open(os.path.join(C.OUT, "miss_spread_inferred_v14.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(L) + "\n")
    C.write_manifest("b7_miss_spread", [os.path.join(C.CACHE, f"sc_{lv}_{s}.parquet") for lv, ss in LEVELS.items() for s in ss],
                     seasons={k: list(v) for k, v in LEVELS.items()}, row_counts={f"{r['level']}|{r['kind']}|{r['tier']}": r["n"] for r in res},
                     seeds={"subsample_and_bootstrap": C.SEED, "B": B_BOOT},
                     outputs=[os.path.join(C.OUT, "miss_spread_inferred_v14.json")])


if __name__ == "__main__":
    main()
