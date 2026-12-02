"""V1.4 B7 (1): one cross-level model for the shared count terms, MLB -> AAA -> Single-A -> D1 -> D2 -> D3 -> HS, with
level-specific deviations; and the fallback (separate per-level fits) reported the same way. Seasons through 2025
(2026 never opened).

Step 1, per level and per node of the engine's stack (swing; whiff | swing; foul | contact; called strike | take;
HBP | ball-or-HBP): a logistic GLMM with fixed count (12), outs x bases, platoon side and late, and a pitcher random
intercept. The 12 count logits are centred on their pitch-weighted mean (the level's own intercept stays the level's), so
what is shared is the count SHAPE.
Step 2, per node: the centred count logits follow a Gaussian chain down the levels (each level = its parent + a
deviation with variance tau2_node); tau2_node by maximum marginal likelihood over a grid; the posterior (Kalman filter +
smoother) gives each level's shrunk count terms. "Borrow" = 1 - (posterior variance / the level's own sampling variance):
the share of the level's estimate that comes from the other levels.

    python -m hitter_data.v14_cross_level      # -> fits/v14/cross_level_v14.json / .md
"""
import os
import sys

import numpy as np
import pandas as pd

from . import v14_common as C
from .guard_2026 import check_rows
from .v14_hs_outcome import NODES, node_rows

CHAIN = ("MLB", "AAA", "A", "D1", "D2", "D3", "HS")
CKS = [f"{b}-{k}" for b in range(4) for k in range(3)]       # ci = b * 3 + k


def sc_level(level):
    from .v14_prereg import sc_frame
    d = sc_frame(level)
    desc = d["description"].fillna("")
    two = d["strikes"] == 2
    y = np.full(len(d), -1)
    y[desc.isin(["ball", "blocked_ball", "pitchout", "automatic_ball"]).to_numpy()] = 0
    y[(desc == "hit_by_pitch").to_numpy()] = 1
    y[desc.isin(["called_strike", "automatic_strike"]).to_numpy()] = 2
    y[(desc.isin(["swinging_strike", "swinging_strike_blocked"]) | ((desc == "foul_tip") & two)).to_numpy()] = 3
    y[(desc.isin(["foul"]) | ((desc == "foul_tip") & ~two)).to_numpy()] = 4
    y[(desc == "hit_into_play").to_numpy()] = 5
    d["y"] = y
    d = d[d["y"] >= 0].copy()
    d["o"] = d["outs_when_up"].clip(0, 2).astype(int)
    d["bi"] = d["on_1b"].notna().astype(int) + 2 * d["on_2b"].notna().astype(int) + 4 * d["on_3b"].notna().astype(int)
    margin = (d["bat_score"] - d["fld_score"]).abs()
    d["lt"] = ((d["inning"] >= 7) & (margin <= 2)).astype(int)
    return d[["season", "game", "pid", "ci", "o", "bi", "sd", "lt", "y"]]


def other_level(level):
    if level == "HS":
        from .v14_hs_outcome import load
        h = load()
    else:
        from .v14_college import load
        h = load(level)
    return pd.DataFrame({k: h[k] for k in ("season", "game", "pid", "ci", "o", "bi", "sd", "lt", "y")})


def fit_level(level):
    d = sc_level(level) if level in ("MLB", "AAA", "A") else other_level(level)
    check_rows(d["season"], f"B7 {level}")
    out = dict(level=level, pitches=int(len(d)), seasons=sorted(int(s) for s in d["season"].unique()), nodes={})
    y_all = d["y"].to_numpy()
    for node in NODES:
        m, yv = node_rows(y_all, node)
        x = d[m]
        yy = yv[m].astype(float)
        bo = (x["o"] * 8 + x["bi"]).to_numpy(np.int64)
        u, inv = np.unique(x["pid"].to_numpy(np.int64), return_inverse=True)
        D = C.Design([("count", C.onehot(x["ci"].to_numpy(np.int64), 12), "fixed"),
                      ("bo", C.onehot(np.where(bo > 0, bo, -1), 24), "fixed"),
                      ("sd", C.onehot(np.where(x["sd"].to_numpy() > 0, x["sd"].to_numpy(), -1), 3), "fixed"),
                      ("lt", C.dense_cols(x["lt"].to_numpy(float)), "fixed"),
                      ("pitcher", C.onehot(inv.ravel(), len(u)), "random")])
        r = C.fit_logit(D, yy, em_iter=3)
        s = D.sl("count")
        se, V = C.cluster_sandwich_se(D, r["beta"], yy, x["game"].to_numpy(np.int64), list(range(s.start, s.stop)))
        n_c = np.bincount(x["ci"].to_numpy(np.int64), minlength=12).astype(float)
        out["nodes"][node] = dict(count_logit=r["beta"][s].tolist(), se=se.tolist(), V=V.tolist(), n_by_count=n_c.tolist(),
                                  pitcher_sd=float(np.sqrt(r["tau2"]["pitcher"])))
        C.log(f"B7 {level} {node} done")
    return out


def centre(b, V, w):
    """centred logits c = A b with A = I - 1 w' (w = pitch weights, sum 1); cov A V A'"""
    A = np.eye(12) - np.outer(np.ones(12), w)
    return A @ b, A @ V @ A.T


def chain_smooth(obs, tau2):
    """obs: list over CHAIN of (c [12], var [12]) (independent counts, diagonal). Random walk down the chain.
    Returns (mean [L,12], var [L,12], log marginal likelihood)."""
    L = len(obs)
    mf, vf, mp, vp = np.zeros((L, 12)), np.zeros((L, 12)), np.zeros((L, 12)), np.zeros((L, 12))
    ll = 0.0
    for i, (c, v) in enumerate(obs):
        if i == 0:
            mp[i], vp[i] = c, np.full(12, 1e6)
        else:
            mp[i], vp[i] = mf[i - 1], vf[i - 1] + tau2
        if i > 0:
            S = vp[i] + v
            ll += float(-0.5 * (np.log(2 * np.pi * S) + (c - mp[i]) ** 2 / S).sum())
        K = vp[i] / (vp[i] + v)
        mf[i] = mp[i] + K * (c - mp[i])
        vf[i] = (1 - K) * vp[i]
    ms, vs = mf.copy(), vf.copy()
    for i in range(L - 2, -1, -1):
        J = vf[i] / (vf[i] + tau2)
        ms[i] = mf[i] + J * (ms[i + 1] - mf[i] - 0)
        vs[i] = vf[i] + J ** 2 * (vs[i + 1] - (vf[i] + tau2))
    return ms, vs, ll


def main():
    C.ensure_dirs()
    res = C.pool_map(fit_level, list(CHAIN), workers=int(os.environ.get("V14_WORKERS", "7")))
    by = {r["level"]: r for r in res}
    out = dict(about="V1.4 B7 cross-level count model (hitter_data.v14_cross_level). PROPOSED.", chain=list(CHAIN),
               levels={lv: dict(pitches=by[lv]["pitches"], seasons=by[lv]["seasons"]) for lv in CHAIN}, nodes={})
    grid = np.exp(np.linspace(np.log(1e-5), np.log(1.0), 61))
    for node in NODES:
        obs, raw = [], {}
        for lv in CHAIN:
            nd = by[lv]["nodes"][node]
            b, V = np.asarray(nd["count_logit"]), np.asarray(nd["V"])
            w = np.asarray(nd["n_by_count"]) / np.sum(nd["n_by_count"])
            c, Vc = centre(b, V, w)
            obs.append((c, np.maximum(np.diag(Vc), 1e-8)))
            raw[lv] = dict(intercept=float(w @ b), centred=c.tolist(), se=np.sqrt(np.diag(Vc)).tolist())
        lls = [chain_smooth(obs, t)[2] for t in grid]
        t_best = float(grid[int(np.argmax(lls))])
        ms, vs, _ = chain_smooth(obs, t_best)
        node_out = dict(tau2_deviation=t_best, tau_deviation=float(np.sqrt(t_best)), levels={})
        for i, lv in enumerate(CHAIN):
            own_var = obs[i][1]
            borrow = 1 - vs[i] / own_var
            node_out["levels"][lv] = dict(
                separate=dict(centred=raw[lv]["centred"], se=raw[lv]["se"], intercept=raw[lv]["intercept"]),
                hierarchical=dict(centred=ms[i].tolist(), se=np.sqrt(vs[i]).tolist(),
                                  count_logit=(ms[i] + raw[lv]["intercept"]).tolist()),
                borrow_by_count=dict(zip(CKS, np.clip(borrow, 0, 1).round(4).tolist())),
                borrow_mean=float(np.clip(borrow, 0, 1).mean()),
                pitcher_sd=by[lv]["nodes"][node]["pitcher_sd"])
        out["nodes"][node] = node_out
    out["borrow_summary"] = {lv: {n: out["nodes"][n]["levels"][lv]["borrow_mean"] for n in NODES} for lv in CHAIN}
    out["method_note"] = ("hierarchical = Gaussian chain on the centred count logits, tau2 per node by max marginal "
                          "likelihood; fallback (separate per-level fits) = 'separate'. Borrow = 1 - posterior var / own var.")
    C.dump_json(out, os.path.join(C.OUT, "cross_level_v14.json"))
    L = ["# V1.4 B7: cross-level count model (generated)", "", "Mean share of each level's count terms borrowed from the other levels:", "",
         "| level | " + " | ".join(NODES) + " |", "|---|" + "---|" * len(NODES)]
    for lv in CHAIN:
        L.append(f"| {lv} | " + " | ".join(f"{out['borrow_summary'][lv][n]:.2f}" for n in NODES) + " |")
    L += ["", "Deviation SD between neighbouring levels (logit): " + ", ".join(f"{n} {out['nodes'][n]['tau_deviation']:.3f}" for n in NODES)]
    with open(os.path.join(C.OUT, "cross_level_v14.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(L) + "\n")
    C.write_manifest("b7_cross_level", [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE)) if f.endswith(".parquet")],
                     seasons={lv: by[lv]["seasons"] for lv in CHAIN}, row_counts={lv: by[lv]["pitches"] for lv in CHAIN},
                     seeds={}, outputs=[os.path.join(C.OUT, "cross_level_v14.json")])


if __name__ == "__main__":
    main()
