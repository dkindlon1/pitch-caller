"""V1.4 job 6 (core 3), item 1: does the outcome model's "how sure" match reality? Calibration of the season-split model.

Written before any number below was seen (decided on the job 5 2024 diagnostic only, which showed that job 5's G3 form
graded V1.4's own target choice, not the outcome model: e.g. HS 0-2 fastballs were "predicted" at V1.4's aim, 65% at chase
spots, against real fastballs thrown where real pitchers throw them).

  Model     the le2023 fit set (hitter_data.v14_core3_fit: every fit on seasons <= 2023), no calibration layer
            (V14_NO_CAL=1). The engine's outcome arrays P for each replay situation (arsenal, side, outs, bases) at all 12
            counts, average pitcher, stated priors (humility 0.010, sharpness x = 0.1).
  Check     2024 (never seen by the le2023 fit). For each real pitch, the engine's predicted outcome chances for its
            count, kind and situation, at the REAL location mix: each kind's split over V1.4's targets is the mix whose
            landing regions (V1.4's inferred miss) best match where real pitchers' pitches of that kind landed in that
            count and side on <= 2023 (non-negative least squares on the 9 landing regions, lightly ridged toward the
            broad areas). MLB from MLB Statcast; HS and college borrow Single-A's (no locations there; HS's miss source is
            already Single-A). The hitter sits as in the G7 replay (against real usage, fit <= 2023). College has no kinds:
            kinds are pooled with Single-A's usage by count.
  Cells     HS, MLB: count x kind (48); college D1 / D2 / D3: count (12). Per engine node (swing; whiff | swing; foul |
            contact; called strike | take; HBP | ball-or-HBP): predicted = ratio of predicted sums over the cell's
            pitches, real = ratio of real sums, SE = game-clustered bootstrap (B = 200, seed 20261202 + 7).
  Kind term TRIED and DROPPED (after the first 2024 look the residuals pointed to it): one logit shift per level x
            kind x node (HS, MLB), fit on the fit set's own seasons. It is not a same-pitcher quantity (pitcher selection:
            a pitcher throws his good pitch more), and with it the call contradicted Part A's same-pitcher 'what works'
            (MLB: off-speed better at every count; hitter's-count fastball share 0.78 -> 0.53 vs real 0.78). Kept as a
            diagnostic (kterm; the engine reads it only with V14_KTERM=1).
  Map       at most ONE per level x node: logit -> a + b logit (monotone, b > 0), fit on the 2024 cells (binomial,
            aggregated). Used only if the model is still miscalibrated: the bootstrap 95% CI of a excludes 0 or of b
            excludes 1, AND it is material: it moves the cells' OUTCOME rates (unconditional: a node's move times its
            branch share) by >= 0.5 point on average, pitch-weighted. (Deviation after the first look: the first rule
            measured the move on the conditional node, which let poorly identified HBP maps through, e.g. college HBP
            with slope 2.2 moving HBP by 0.2 point.)
  Model error   tau2 per level x node (logit) = max(0, pitch-weighted mean over cells of (residual^2 - SE_real^2 -
            SE_fit^2)) after the map: the extra spread of the 2024 residuals beyond the fit's own SE.
  Coverage  the G3 standard: a cell is within its bars when |predicted - real| <= max(3 points, 2 x SE), and a level
            passes an outcome (swing, whiff, ball, called strike, in play) when >= 90% of its pitches are in cells within.
            Before = the le2023 model, bars from the real rate's SE only (job 5's G3 bars). After = with the map, bars
            from sqrt(SE_real^2 + SE_pred^2), SE_pred = the cell's fit SE and tau2 carried to the outcome (delta method).
            job 5's own form (V1.4's target split) is reported alongside for continuity.

    python v14/calib.py aims --upto 2023            # real location mixes from Statcast <= 2023 (and --upto 2024)
    python v14/calib.py cache --label X             # engine outcome arrays for every situation on V14_FITSET (pool)
    python v14/calib.py kterm --label X --upto 2023 # the kind term of fit set le2023 from its own seasons
    python v14/calib.py fit --label X               # 2024 check, maps, tau2 -> v14/core/results/calibration_v14.json
    python v14/calib.py cache --label X --with-cal  # the engine with its calibration layer (for confirm)
    python v14/calib.py confirm --label X --out L   # the final G3 on 2025, no fitting -> v14/results/g3_L.json
"""
import json
import os
import pickle
import sys
import time

for _k in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ.setdefault(_k, "1")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path[:0] = [os.path.join(ROOT, "readthrough"), ROOT]

import numpy as np
import pandas as pd

from v14 import replay as R

SEED = 20261202 + 7
EVAL = 2024
NODES = ("swing", "whiff", "foul", "cstrike", "hbp")
OUTC = ("swing", "whiff", "ball", "called", "inplay")
KINDS = ("FB", "CB", "SL", "CH")
RES = os.path.join(HERE, "core", "results")
LEVELS = ("HS", "MLB", "D1", "D2", "D3")


def log(m):
    print(f"[{time.strftime('%H:%M:%S')}] {m}", flush=True)


def out_dir():
    d = os.path.join(R.data_out().replace(os.path.join("job5", "replay"), os.path.join("core3", "calib")))
    os.makedirs(d, exist_ok=True)
    return d


# ====================================================================================================== engine cache
def eng_job(spec):
    """one situation on the active fit set: P, M, Vt, pi at every count (stated priors, no caution: P does not depend on
    it)"""
    level, st = spec
    from dataclasses import replace
    import engine as e
    from v14.core import call as Cc
    mask, side, outs, bc = st
    ars = R.make_arsenal(mask, e)
    s0 = R.make_sit(e, level, side, outs, bc)
    ctx = Cc.Ctx(list(ars), s0, {"humility": R.PRIOR[0], "sharp": 1.0 / R.PRIOR[1], "k_se": 0.0})
    tab = Cc.solve_table(ctx)
    res = {}
    for ci in range(12):
        b, k = divmod(ci, 3)
        ctx.s = replace(s0, balls=b, strikes=k)
        root = Cc.Root(ctx, tab)
        r = root.solve()
        M = r["M0"] + (r["F"] * r["V"] if r["F"] is not None else 0.0)
        res[ci] = dict(pi=r["pi"].astype(np.float32), M=M.astype(np.float32), P=r["P"].astype(np.float32),
                       Vt=root.Vt.astype(np.float32))
    return (level, st), dict(res=res, names=[p.name for p in ars], kinds=[p.kind for p in ars], lam=ctx.lam, T=ctx.T)


def cache(label):
    items = [(lv, st) for lv in ("HS", "MLB", "D1", "D2", "D3") for st in R.state_list(lv)]
    t0 = time.time()
    res = R.pool(eng_job, items)
    log(f"engine: {len(items)} situations x 12 counts in {time.time() - t0:.0f} s (fit set {os.environ.get('V14_FITSET')})")
    pickle.dump(dict(res), open(os.path.join(out_dir(), f"eng_{label}.pkl"), "wb"))


# ====================================================================================================== real aim mixes
def sc_regions(level, seasons):
    from hitter_data.v14_cache import load
    from hitter_data.v14_outcomes import SC_KIND
    d = load(f"sc_{level}", seasons, columns=["season", "pitch_type", "balls", "strikes", "stand", "p_throws", "plate_x",
                                               "plate_z", "sz_top", "sz_bot"])
    d = d[d["balls"].between(0, 3) & d["strikes"].between(0, 2)]
    stand, thr = d["stand"].astype(str).to_numpy(), d["p_throws"].astype(str).to_numpy()
    ok = np.isin(stand, ("R", "L")) & np.isin(thr, ("R", "L"))
    same = stand == thr
    reg = R.region_of(pd.to_numeric(d["plate_x"], errors="coerce").to_numpy(float),
                      pd.to_numeric(d["plate_z"], errors="coerce").to_numpy(float),
                      pd.to_numeric(d["sz_top"], errors="coerce").to_numpy(float),
                      pd.to_numeric(d["sz_bot"], errors="coerce").to_numpy(float), stand, same)
    k = d["pitch_type"].map(SC_KIND).fillna(-1).astype(int).to_numpy()
    ci = (d["balls"] * 3 + d["strikes"]).to_numpy(int)
    m = ok & (reg >= 0) & (k >= 0) & (k <= 3)
    cnt = np.zeros((12, 4, 2, 9))
    np.add.at(cnt, (ci[m], k[m], np.where(same[m], 0, 1), reg[m]), 1)
    return cnt


def deconv(Rt, r, ridge=0.05):
    """w >= 0, sum 1: min ||Rt' w - r||^2 + ridge ||w - u||^2 (u uniform over the broad areas)"""
    from scipy.optimize import nnls
    from v14.core import calls as CL
    nT = Rt.shape[0]
    u = np.zeros(nT)
    u[list(CL.BROAD)] = 1.0 / len(CL.BROAD)
    big = 100.0
    A = np.vstack([Rt.T, np.sqrt(ridge) * np.eye(nT), big * np.ones((1, nT))])
    y = np.concatenate([r, np.sqrt(ridge) * u, [big]])
    w, _ = nnls(A, y)
    return w / w.sum()


def miss_sd(src, kind):
    from v14.core import world as W
    ms = W.miss_sd()
    return ms.get(f"{src}|{kind}|mid command", (8.0, 10.0))


def aims(upto):
    from v14.core import calls as CL
    out = {"about": f"real location mixes over V1.4's targets, per count x kind x side, deconvolved from Statcast <= {upto} "
                    "landing regions through V1.4's inferred miss (v14/calib.py)", "src": {}}
    for src, ss in (("MLB", tuple(range(2021, upto + 1))), ("A", tuple(range(2021, upto + 1)))):
        cnt = sc_regions(src, ss)
        W_ = np.zeros((12, 4, 2, CL.NT))
        for k, kd in enumerate(KINDS):
            sx, sz = miss_sd(src, kd)
            for side in (0, 1):
                same = side == 0
                Rt = np.array([R.region_probs(*CL.center_in(t, same), sx, sz, same) for t in CL.TGT])
                for ci in range(12):
                    c = cnt[ci, k, side]
                    if c.sum() < 50:
                        c = cnt[:, k, side].sum(0)
                    W_[ci, k, side] = deconv(Rt, c / c.sum())
        out["src"][src] = dict(weights=W_.tolist(), n=cnt.sum(axis=3).tolist(), seasons=list(ss))
        log(f"aims {src}: done")
    json.dump(out, open(os.path.join(out_dir(), f"aims_le{upto}.json"), "w"))


# ====================================================================================================== 2024 pitches
def frame_eval(level, season=EVAL):
    """one season's pitches only (the parquet is read with a season filter: no other season enters memory)"""
    if level in ("HS", "MLB"):
        df = pd.read_parquet(os.path.join(R.data_out(), f"frame_{level}.parquet"), filters=[("season", "==", season)])
        assert set(df["season"].unique()) == {season}
        return df.reset_index(drop=True)
    from hitter_data.v14_cache import load
    d = load(f"college_{level}", (season,), columns=["season", "g", "ci", "o", "bi", "sd", "y"])
    bi = d["bi"].to_numpy()
    df = pd.DataFrame({"season": d["season"].astype(int), "game": d["season"].astype(np.int64) * 1_000_000 + d["g"],
                       "ci": d["ci"].astype(int), "side": d["sd"].astype(int), "outs": d["o"].astype(int),
                       "bclass": np.where(bi == 0, 0, np.where(bi == 1, 1, 2)), "event": d["y"].astype(int)})
    return df[(df["side"] < 2) & df["outs"].between(0, 2) & (df["event"] >= 0)].reset_index(drop=True)


def train_mu(level, before=EVAL):
    df = pd.read_parquet(os.path.join(R.data_out(), f"frame_{level}.parquet"), filters=[("season", "<", before)])
    assert df["season"].max() < before
    return R.fit_mu(df, level)


def kterm(label, upto):
    """the kind term of the fit set whose seasons end at `upto`, from those seasons' pitches only"""
    eng = pickle.load(open(os.path.join(out_dir(), f"eng_{label}.pkl"), "rb"))
    aimsd = json.load(open(os.path.join(out_dir(), f"aims_le{upto}.json")))
    fs = os.environ["V14_FITSET"]
    out = {"about": f"job 6 kind term (v14/calib.py kterm), fit set {fs}, seasons <= {upto}: logit(real) - logit(engine) "
                    "per kind x node, pooled over counts, engine at the real location mix (MLB own, HS Single-A's)",
           "seasons_upto": upto, "nodes": list(NODES), "kinds": list(KINDS), "levels": {}}
    for level in ("HS", "MLB"):
        ev = pd.read_parquet(os.path.join(R.data_out(), f"frame_{level}.parquet"), filters=[("season", "<=", upto)])
        assert ev["season"].max() <= upto
        ev = ev.reset_index(drop=True)
        mu = R.fit_mu(ev, level)
        P9 = predict(level, eng, aimsd, mu, ev, "real")
        good = ~np.isnan(P9).any(1)
        ev, P9 = ev[good].reset_index(drop=True), P9[good]
        pn, pdn, rn, rd = node_sums(P9, ev)
        k = ev["kind"].to_numpy()
        sh = np.zeros((4, 5))
        for kk in range(4):
            m = k == kk
            for j in range(5):
                sh[kk, j] = lg(rn[m, j].sum() / rd[m, j].sum()) - lg(pn[m, j].sum() / pdn[m, j].sum())
        out["levels"][level] = dict(shift=sh.tolist(), n=[int((k == kk).sum()) for kk in range(4)])
        log(f"kind term {level} (<= {upto}): " + "; ".join(f"{KINDS[kk]} " + " ".join(f"{NODES[j]} {sh[kk, j]:+.3f}"
                                                                                  for j in range(5)) for kk in range(4)))
    p = os.path.join(R.data_out().replace(os.path.join("job5", "replay"), os.path.join("core3", fs)), "kind_term_v14.json")
    json.dump(out, open(p, "w"), indent=1)


# ====================================================================================================== predictions
def predict(level, eng, aimsd, mu, ev, form):
    """[N, 9] predicted outcome chances per 2024 pitch (form 'real': real location mix; 'v14': V1.4's own split)"""
    from v14.core import calls as CL
    from v14.core import world as W
    nT = CL.NT
    src = "MLB" if level == "MLB" else "A"
    AW = np.asarray(aimsd["src"][src]["weights"])                  # [12, 4, 2, nT]
    N = len(ev)
    out = np.full((N, 9), np.nan)
    if level in ("HS", "MLB"):
        keys = list(zip(ev["mask"], ev["side"], ev["outs"], ev["bclass"], ev["ci"]))
        kind = ev["kind"].to_numpy()
    else:
        keys = list(zip([7] * N, ev["side"], ev["outs"], ev["bclass"], ev["ci"]))
        kind = np.full(N, -1)
    use = W.usage_prior()
    keys_arr = pd.Series(keys)
    for key, idx in keys_arr.groupby(keys_arr).groups.items():
        idx = np.asarray(list(idx))
        mask, side, outs, bc, ci = key
        e = eng[(level, (mask, side, outs, bc))]
        r = e["res"][ci]
        P, M = r["P"].astype(float), r["M"].astype(float)
        pi = r["pi"].astype(float)
        kinds = e["kinds"]
        kidx = [KINDS.index(k) for k in kinds]
        # within-kind split
        split = {}
        for i, kj in enumerate(kidx):
            sl = slice(i * nT, (i + 1) * nT)
            live = P[sl].sum(axis=(1, 2)) > 0
            w = (AW[ci, kj, side].copy() if form == "real" else pi[sl].copy()) * live
            if w.sum() <= 1e-12:
                w = np.zeros(nT)
                w[list(CL.BROAD)] = 1.0
                w = w * live
            split[i] = w / w.sum()
        # the hitter sits against real usage (as the G7 replay)
        if level in ("HS", "MLB"):
            nreg = 1 if level == "HS" else 9
            mu_k = mu[key].reshape(4, nreg).sum(1)
        else:
            u3 = use[f"A|{ci // 3}-{ci % 3}"]                       # (FB, breaking, CH)
            mu_k = np.array([u3[0], u3[1] / 2, u3[1] / 2, u3[2]])
        q = np.zeros(len(pi))
        for i, kj in enumerate(kidx):
            q[i * nT:(i + 1) * nT] = mu_k[kj] * split[i]
        q /= q.sum()
        u = q @ M
        sg = np.exp(e["lam"] * (u - u.max()))
        sg /= sg.sum()
        Pc = np.einsum("ase,s->ae", P, sg)                         # [A, 9]
        Pk = np.zeros((4, 9))
        for i, kj in enumerate(kidx):
            Pk[kj] = split[i] @ Pc[i * nT:(i + 1) * nT]
        if level in ("HS", "MLB"):
            out[idx] = Pk[kind[idx]]
        else:
            wk = np.array([mu_k[kj] for kj in kidx])
            out[idx] = (wk / wk.sum()) @ np.stack([Pk[kj] for kj in kidx])
    return out


def node_sums(P9, ev):
    """predicted and real numerators / denominators per node: [N, 5] each (num, den)"""
    e = ev["event"].to_numpy()
    sw = P9[:, 4:9].sum(1)
    tk = P9[:, 0:4].sum(1)
    ct = P9[:, 5:9].sum(1)
    bh = P9[:, 0:3].sum(1)
    pn = np.stack([sw, P9[:, 4], P9[:, 5], P9[:, 3], P9[:, 2]], 1)
    pd_ = np.stack([np.ones(len(e)), sw, ct, tk, bh], 1)
    rsw = np.isin(e, (3, 4, 5)).astype(float)
    rn = np.stack([rsw, (e == 3), (e == 4), (e == 2), (e == 1)], 1).astype(float)
    rd = np.stack([np.ones(len(e)), rsw, np.isin(e, (4, 5)), np.isin(e, (0, 1, 2)), np.isin(e, (0, 1))], 1).astype(float)
    return pn, pd_, rn, rd


def outc_from_nodes(s, w, f, c, h):
    return np.stack([s, s * w, (1 - s) * (1 - c), (1 - s) * c, s * (1 - w) * (1 - f)], -1)


def lg(p):
    p = np.clip(p, 1e-9, 1 - 1e-9)
    return np.log(p / (1 - p))


def sg_(z):
    return 1 / (1 + np.exp(-z))


def fit_map(z, y, n, Wb=None):
    """aggregated binomial logistic: y successes of n at predictor z (logit pred) -> (a, b) by IRLS"""
    a, b = 0.0, 1.0
    for _ in range(50):
        p = sg_(a + b * z)
        wv = n * p * (1 - p)
        g = np.array([(y - n * p).sum(), ((y - n * p) * z).sum()])
        H = np.array([[wv.sum(), (wv * z).sum()], [(wv * z).sum(), (wv * z * z).sum()]]) + 1e-9 * np.eye(2)
        st = np.linalg.solve(H, g)
        a, b = a + st[0], b + st[1]
        if np.abs(st).max() < 1e-10:
            break
    return a, b


def se_fit_table(level):
    """[12 counts, 4 kinds, 5 nodes] logit SE of the le2023 fit's cells"""
    from v14.core import world as W
    lv = {"HS": "hs", "MLB": "mlb", "D1": "college_d1", "D2": "college_d2", "D3": "college_d3"}[level]
    v = W.cell_var(lv)                                             # V14_NO_CAL: no tau2, so this is SE^2 only
    return np.sqrt(v)


def level_check(level, P9, ev, se_fit):
    """cells, residuals, map decision, tau2, coverage before / after"""
    e = ev["event"].to_numpy()
    ci = ev["ci"].to_numpy()
    kind = ev["kind"].to_numpy() if level in ("HS", "MLB") else np.zeros(len(ev), int)
    cell = ci * 4 + kind
    cu, cinv = np.unique(cell, return_inverse=True)
    games, ginv = np.unique(ev["game"].to_numpy(), return_inverse=True)
    G = len(games)
    rng = np.random.default_rng(SEED)
    Wb = rng.multinomial(G, np.full(G, 1.0 / G), size=R.B).astype(float)
    pn, pdn, rn, rd = node_sums(P9, ev)
    nC = len(cu)
    ncell = np.bincount(cinv, minlength=nC).astype(float)

    def cellsum(x):
        """[nC, 5] point sums and [B, nC, 5] bootstrap sums"""
        out = np.zeros((nC, 5))
        bs = np.zeros((R.B, nC, 5))
        for j in range(5):
            out[:, j] = np.bincount(cinv, weights=x[:, j], minlength=nC)
            gc = np.zeros((G, nC))
            np.add.at(gc, (ginv, cinv), x[:, j])
            bs[:, :, j] = Wb @ gc
        return out, bs
    PN, _ = cellsum(pn)
    PD, _ = cellsum(pdn)
    RN, RNb = cellsum(rn)
    RD, RDb = cellsum(rd)
    pred = PN / np.maximum(PD, 1e-12)
    real = RN / np.maximum(RD, 1e-12)
    realb = RNb / np.maximum(RDb, 1e-12)
    se_real = realb.std(axis=0, ddof=1)
    ntr = RD
    ci_c, k_c = cu // 4, cu % 4
    sef = se_fit[ci_c, k_c]                                          # [nC, 5] logit
    res = {"cells": {}, "nodes": {}}
    maps, tau2 = {}, {}
    pred_after = pred.copy()
    for j, nd in enumerate(NODES):
        ok = (ntr[:, j] >= 30) & (real[:, j] > 0) & (real[:, j] < 1)
        z = lg(pred[ok, j])
        a, b = fit_map(z, RN[ok, j], ntr[ok, j])
        ab = np.array([fit_map(z, RNb[r_, ok, j], RDb[r_, ok, j]) for r_ in range(R.B)])
        alo, ahi = np.quantile(ab[:, 0], [0.025, 0.975])
        blo, bhi = np.quantile(ab[:, 1], [0.025, 0.975])
        mapped = sg_(a + b * lg(pred[:, j]))
        move = float((ntr[ok, j] * np.abs(mapped[ok] - pred[ok, j])).sum() / ncell[ok].sum())   # outcome scale
        signif = not (alo <= 0.0 <= ahi) or not (blo <= 1.0 <= bhi)
        use = bool(signif and move >= 0.005 and b > 0)
        if use:
            maps[nd] = [float(a), float(b)]
            pred_after[:, j] = mapped
        # model error after the map
        se_r_l = se_real[ok, j] / np.maximum(real[ok, j] * (1 - real[ok, j]), 1e-9)
        rr = lg(real[ok, j]) - lg(pred_after[ok, j])
        v = rr ** 2 - se_r_l ** 2 - sef[ok, j] ** 2
        t2 = max(0.0, float((ntr[ok, j] * v).sum() / ntr[ok, j].sum()))
        tau2[nd] = t2
        res["nodes"][nd] = dict(map_fit=[float(a), float(b)], a_ci=[float(alo), float(ahi)], b_ci=[float(blo), float(bhi)],
                                significant=bool(signif), mean_move=move, used=use, tau2=t2, tau=float(np.sqrt(t2)),
                                cells=int(ok.sum()),
                                resid_logit_rms_before=float(np.sqrt((ntr[ok, j] * (lg(real[ok, j]) - lg(pred[ok, j])) ** 2).sum() / ntr[ok, j].sum())),
                                resid_logit_rms_after=float(np.sqrt((ntr[ok, j] * rr ** 2).sum() / ntr[ok, j].sum())),
                                fit_se_logit_mean=float((ntr[ok, j] * sef[ok, j]).sum() / ntr[ok, j].sum()))
    # outcome coverage (the G3 standard), before and after
    o_real = np.zeros((nC, 5))
    o_realb = np.zeros((R.B, nC, 5))
    oe = {"swing": np.isin(e, (3, 4, 5)), "whiff": e == 3, "ball": np.isin(e, (0, 1)), "called": e == 2,
          "inplay": e == 5}
    gcn = np.zeros((G, nC))
    np.add.at(gcn, (ginv, cinv), 1.0)
    nb = Wb @ gcn
    for j, o in enumerate(OUTC):
        s_ = np.bincount(cinv, weights=oe[o].astype(float), minlength=nC)
        o_real[:, j] = s_ / np.maximum(ncell, 1)
        gc = np.zeros((G, nC))
        np.add.at(gc, (ginv, cinv), oe[o].astype(float))
        o_realb[:, :, j] = (Wb @ gc) / np.maximum(nb, 1e-9)
    o_se = o_realb.std(axis=0, ddof=1)

    def outc(predn):
        return outc_from_nodes(*[predn[:, j] for j in range(5)])
    ob, oa = outc(pred), outc(pred_after)
    # SE_pred for outcomes: delta method over the node logits (fit SE^2 + tau2)
    var_n = sef ** 2 + np.array([tau2[n] for n in NODES])[None]
    seo = np.zeros((nC, 5))
    for j in range(5):
        d = np.zeros(5)
        d[j] = 1e-5
        zp = lg(pred_after) + d[None]
        dz = (outc(sg_(zp)) - oa) / 1e-5
        seo += dz ** 2 * var_n[:, j:j + 1]
    seo = np.sqrt(seo)
    cov = {}
    big = ncell >= 30
    for j, o in enumerate(OUTC):
        wb_ = np.abs(ob[:, j] - o_real[:, j]) <= np.maximum(0.03, 2 * o_se[:, j])
        wa_old = np.abs(oa[:, j] - o_real[:, j]) <= np.maximum(0.03, 2 * o_se[:, j])
        wa = np.abs(oa[:, j] - o_real[:, j]) <= np.maximum(0.03, 2 * np.sqrt(o_se[:, j] ** 2 + seo[:, j] ** 2))
        tot = ncell[big].sum()
        cov[o] = dict(before=float(ncell[big & wb_].sum() / tot), after_old_bars=float(ncell[big & wa_old].sum() / tot),
                      after=float(ncell[big & wa].sum() / tot),
                      mae_before=float((ncell[big] * np.abs(ob[big, j] - o_real[big, j])).sum() / tot),
                      mae_after=float((ncell[big] * np.abs(oa[big, j] - o_real[big, j])).sum() / tot))
    for c in range(nC):
        res["cells"][str(int(cu[c]))] = dict(n=int(ncell[c]), pred=ob[c].round(4).tolist(), pred_after=oa[c].round(4).tolist(),
                                             real=o_real[c].round(4).tolist(), se_real=o_se[c].round(4).tolist(),
                                             se_pred=seo[c].round(4).tolist())
    res["coverage"] = cov
    res["pass_before"] = bool(min(v["before"] for v in cov.values()) >= 0.90)
    res["pass_after"] = bool(min(v["after"] for v in cov.values()) >= 0.90)
    res["N"] = int(len(ev))
    return res, maps, tau2


def fit(label):
    from v14.core import calls as CL  # noqa: F401
    eng = pickle.load(open(os.path.join(out_dir(), f"eng_{label}.pkl"), "rb"))
    aimsd = json.load(open(os.path.join(out_dir(), f"aims_le{EVAL - 1}.json")))
    cal = {"about": "job 6 calibration layer (v14/calib.py): estimated on 2024 with the le2023 fit set; applied to the "
                    "engine's le2024 fit. tau2 = model-error variance per node (logit); map = logit -> a + b logit or "
                    "null (identity). College kinds borrow HS's tau2 for the kind part (world.cell_var).",
           "fit_set": os.environ.get("V14_FITSET"), "eval_season": EVAL, "levels": {}}
    rep = {"about": "job 6 item 1.4: 2024 calibration coverage of the le2023 model, before vs after (v14/calib.py)",
           "levels": {}}
    for level in LEVELS:
        ev = frame_eval(level)
        mu = train_mu(level) if level in ("HS", "MLB") else None
        se_fit = se_fit_table(level)
        P9 = predict(level, eng, aimsd, mu, ev, "real")
        good = ~np.isnan(P9).any(1)
        ev, P9 = ev[good].reset_index(drop=True), P9[good]
        res, maps, tau2 = level_check(level, P9, ev, se_fit)
        if level in ("HS", "MLB"):
            P9v = predict(level, eng, aimsd, mu, ev, "v14")
            r5, _, _ = level_check(level, P9v, ev, se_fit)
            res["job5_form_coverage_before"] = {o: v["before"] for o, v in r5["coverage"].items()}
        cal["levels"][level] = dict(tau2=tau2, map={n: maps.get(n) for n in NODES})
        rep["levels"][level] = res
        log(f"{level}: maps {maps}; tau {({n: round(np.sqrt(t), 3) for n, t in tau2.items()})}; coverage "
            + ", ".join(f"{o} {v['before']:.2f}->{v['after']:.2f}" for o, v in res["coverage"].items()))
    json.dump(cal, open(os.path.join(RES, "calibration_v14.json"), "w"), indent=1)
    json.dump(rep, open(os.path.join(HERE, "results", f"g3cal_2024_{label}.json"), "w"), indent=1, default=float)


def coverage_only(level, P9, ev, var_node):
    """the G3 check with no fitting: predicted (already through the engine's kind term and map) vs real per cell, bars
    max(3 points, 2 sqrt(SE_real^2 + SE_pred^2)) with SE_pred from var_node [12, 4, 5] (fit SE^2 + tau2); also job 5's
    bars (real SE only)"""
    e = ev["event"].to_numpy()
    ci = ev["ci"].to_numpy()
    kind = ev["kind"].to_numpy() if level in ("HS", "MLB") else np.zeros(len(ev), int)
    cell = ci * 4 + kind
    cu, cinv = np.unique(cell, return_inverse=True)
    nC = len(cu)
    games, ginv = np.unique(ev["game"].to_numpy(), return_inverse=True)
    G = len(games)
    rng = np.random.default_rng(SEED + 1)
    Wb = rng.multinomial(G, np.full(G, 1.0 / G), size=R.B).astype(float)
    ncell = np.bincount(cinv, minlength=nC).astype(float)
    pn, pdn, _, _ = node_sums(P9, ev)
    pred = np.stack([np.bincount(cinv, weights=pn[:, j], minlength=nC) / np.maximum(
        np.bincount(cinv, weights=pdn[:, j], minlength=nC), 1e-12) for j in range(5)], 1)
    oa = outc_from_nodes(*[pred[:, j] for j in range(5)])
    vn = var_node[cu // 4, cu % 4]
    seo = np.zeros((nC, 5))
    for j in range(5):
        d = np.zeros(5)
        d[j] = 1e-5
        dz = (outc_from_nodes(*[sg_(lg(pred) + d[None])[:, i] for i in range(5)]) - oa) / 1e-5
        seo += dz ** 2 * vn[:, j:j + 1]
    seo = np.sqrt(seo)
    oe = {"swing": np.isin(e, (3, 4, 5)), "whiff": e == 3, "ball": np.isin(e, (0, 1)), "called": e == 2, "inplay": e == 5}
    gcn = np.zeros((G, nC))
    np.add.at(gcn, (ginv, cinv), 1.0)
    nb = Wb @ gcn
    big = ncell >= 30
    tot = ncell[big].sum()
    out = {"coverage": {}, "cells": {}}
    for j, o in enumerate(OUTC):
        s_ = np.bincount(cinv, weights=oe[o].astype(float), minlength=nC)
        real = s_ / np.maximum(ncell, 1)
        gc = np.zeros((G, nC))
        np.add.at(gc, (ginv, cinv), oe[o].astype(float))
        se_r = ((Wb @ gc) / np.maximum(nb, 1e-9)).std(axis=0, ddof=1)
        within = np.abs(oa[:, j] - real) <= np.maximum(0.03, 2 * np.sqrt(se_r ** 2 + seo[:, j] ** 2))
        within5 = np.abs(oa[:, j] - real) <= np.maximum(0.03, 2 * se_r)
        out["coverage"][o] = dict(within_model_bars=float(ncell[big & within].sum() / tot),
                                  within_job5_bars=float(ncell[big & within5].sum() / tot),
                                  mae=float((ncell[big] * np.abs(oa[big, j] - real[big])).sum() / tot))
        for c in range(nC):
            out["cells"].setdefault(str(int(cu[c])), {"n": int(ncell[c])})[o] = dict(
                pred=round(float(oa[c, j]), 4), real=round(float(real[c]), 4), se_real=round(float(se_r[c]), 4),
                se_pred=round(float(seo[c, j]), 4), within=bool(within[c]))
    # the pass rule is job 5's, unchanged (bars max(3 points, 2 SE of the real rate), every outcome >= 90%); the
    # model's own bars (its fit SE + tau2 added) are reported alongside, not used to pass
    out["pass"] = bool(min(v["within_job5_bars"] for v in out["coverage"].values()) >= 0.90)
    out["pass_model_bars"] = bool(min(v["within_model_bars"] for v in out["coverage"].values()) >= 0.90)
    out["N"] = int(len(ev))
    return out


def confirm(label, out_label, season=2025):
    """the final G3 on 2025 (seen once before, in job 5): the le2024 engine (its kind term and the calibration layer
    applied), real location mix from Statcast <= 2024, bars from the le2024 fit's SE and the calibration's tau2.
    Nothing is fit here"""
    from v14.core import world as W
    eng = pickle.load(open(os.path.join(out_dir(), f"eng_{label}.pkl"), "rb"))
    aimsd = json.load(open(os.path.join(out_dir(), f"aims_le{season - 1}.json")))
    g3 = {"about": f"job 6 G3 on {season} (seen once before: job 5 opened 2025 once). le2024 engine, method committed "
                   "before this run (v14/calib.py, docs/PREREG_v14_core3.md). Pass: >= 90% of pitches in cells within "
                   "the model's bars, every outcome; job 5's bars (real SE only) reported alongside.",
          "pass_rule": "job 5's, unchanged: a level passes when, for every outcome, >= 90% of its pitches are in "
                       "count x kind cells whose prediction is within max(3 points, 2 SE of the real rate); form: the "
                       "engine at the real location mix (Statcast <= 2024; HS borrows Single-A's)",
          "fit_set": os.environ.get("V14_FITSET"), "levels": {}}
    for level in LEVELS:
        ev = frame_eval(level, season)
        mu = train_mu(level, before=season) if level in ("HS", "MLB") else None
        P9 = predict(level, eng, aimsd, mu, ev, "real")
        good = ~np.isnan(P9).any(1)
        lv = {"HS": "hs", "MLB": "mlb", "D1": "college_d1", "D2": "college_d2", "D3": "college_d3"}[level]
        if level in ("HS", "MLB"):                   # job 5's form (V1.4's own target split), reported alongside
            P9v = predict(level, eng, aimsd, mu, ev, "v14")
            gv = good & ~np.isnan(P9v).any(1)
            c5 = coverage_only(level, P9v[gv], ev[gv].reset_index(drop=True), W.cell_var(lv))
        ev, P9 = ev[good].reset_index(drop=True), P9[good]
        g3["levels"][level] = coverage_only(level, P9, ev, W.cell_var(lv))
        if level in ("HS", "MLB"):
            g3["levels"][level]["job5_form"] = dict(coverage=c5["coverage"], pass_=c5["pass"])
        c = g3["levels"][level]["coverage"]
        log(f"G3 {season} {level}: " + ", ".join(f"{o} {v['within_model_bars']:.2f} ({v['within_job5_bars']:.2f})"
                                               for o, v in c.items()))
    g3["ok"] = all(g3["levels"][lv]["pass"] for lv in g3["levels"])
    g3["status"] = "PASS" if g3["ok"] else "FAIL"
    json.dump(g3, open(os.path.join(HERE, "results", f"g3_{out_label}.json"), "w"), indent=1, default=float)
    log(f"G3 {g3['status']}")


def main():
    a = sys.argv[1:]
    os.environ.setdefault("PITCHIQ_DATA", r"C:\dev\pitchiq-data-final")
    label = a[a.index("--label") + 1] if "--label" in a else "cal23"
    if a[0] == "cache":
        if "--with-cal" not in a:                 # the engine as checked on 2024 (no map yet); --with-cal: the 2025 engine
            os.environ["V14_NO_CAL"] = "1"
        cache(label)
    elif a[0] == "aims":
        aims(int(a[a.index("--upto") + 1]))
    elif a[0] == "kterm":
        os.environ["V14_NO_CAL"] = "1"
        os.environ["V14_NO_KTERM"] = "1"
        kterm(label, int(a[a.index("--upto") + 1]))
    elif a[0] == "fit":
        os.environ["V14_NO_CAL"] = "1"
        fit(label)
    elif a[0] == "confirm":
        confirm(label, a[a.index("--out") + 1])


if __name__ == "__main__":
    main()
