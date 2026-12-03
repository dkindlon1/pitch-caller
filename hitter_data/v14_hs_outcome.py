"""V1.4 B1: the HS outcome model, ground up, with the pitcher controlled (docs/PROMPT_v14_desktop_data_v2_2026-12-02.md).

Data: the HS / travel pitch log through 2025 (the same games, filters and 6-way pitch events as
hitter_data.fit_count_hs.build_hs_season; cache built by hitter_data.v14_cache, checked equal to the hs5x season pickles).
2026 is never opened (guard_2026 on every load).

Model: the engine's sequential stack, one penalised logistic GLMM per node
    swing | pitch;  whiff | swing;  foul | contact;  called strike | take;  HBP | (ball or HBP)
  so  P(whiff) = s w,  P(foul) = s (1-w) f,  P(in play) = s (1-w)(1-f),  P(called) = (1-s) c,  P(HBP) = (1-s)(1-c) h,
      P(ball) = (1-s)(1-c)(1-h).
Terms per node:
  fixed   count (12), pitch kind (5), outs x bases (24), platoon side (3), late (1), velocity relative to his own class
          mean (3 classes x 5 bins) and absolute (3 x 5), missing-velocity flags;
  shrunk  count x kind deviations (60, Gaussian, variance fit by EM): sparse cells shrink to the count + kind margins;
  random  pitcher intercept, pitcher x off-speed slope, batter intercept (Gaussian, variances fit by Laplace EM);
  model C also: "landed so far today" (amendment 4) = logit of this pitcher's shrunk strike rate with THIS kind earlier
          in the game (4 pseudo-pitches at the level's kind rate) minus the level's logit, with one slope per pitch kind
          x count group (early / hitter's / 3-0 / two strikes). Velocity today is OUT (Drew's ruling, Dec 2): the
          first run had it and its sign was the reverse of the raw split once each pitch's own speed was in; open question.
Models: A = no pitcher control (fixed terms only), B = A + random effects, C = B + landed-so-far by kind x count group.
Blank pitch kinds (2.5%, mostly the in-play pitch) are left out of the fits and predicted as the count's kind mixture.

    python -m hitter_data.v14_hs_outcome run       # every fit (pool), the report, fits/v14/hs_outcome_v14.json
"""
import json
import os
import pickle
import sys
import time

import numpy as np

from . import v14_common as C
from .guard_2026 import check_rows
from .harness_adapters import CI

SEASONS = (2022, 2023, 2024, 2025)
KINDS = ("Fastball", "Curveball", "Slider", "Change-Up", "other")
NODES = ("swing", "whiff", "foul", "cstrike", "hbp")
VREL_EDGES = (-3.0, -1.0, 1.0, 3.0)
VABS_EDGES = {0: (70.0, 75.0, 80.0, 85.0), 1: (60.0, 65.0, 70.0, 75.0), 2: (65.0, 70.0, 75.0, 80.0)}
LSF_K = 4.0
# landed-so-far slope groups (Drew's Dec 2 ruling needs 3-0 on its own): early, hitter's (not 3-0), 3-0, two strikes
LSF_GROUPS = ("early (0-0, 1-0, 0-1, 1-1)", "hitter's (2-0, 2-1, 3-1)", "3-0", "two strikes (x-2)")
LSF_GROUP_OF = np.array([0, 0, 3, 0, 0, 3, 1, 1, 3, 2, 1, 3])     # by ci = balls * 3 + strikes
CK = {v: f"{b}-{k}" for (b, k), v in CI.items()}
OUTDIR = os.path.join(C.OUT, "b1")
PANEL_N = 20000
STRIKE = (2, 3, 4, 5)
# job 6: sign of the two-strike landed-so-far slope that favours the pitcher (whiff, called strike up; HBP, swing down:
# with two strikes a take is a called third strike or a ball). Model C3 constrains it; foul stays free
LSF_MONO = {"whiff": +1, "cstrike": +1, "hbp": -1, "swing": -1}


# --------------------------------------------------------------------------------------------------------- data
def load(seasons=SEASONS):
    from .v14_cache import load as L
    cols = ["season", "g", "pa", "pn", "ci", "o", "bi", "sd", "lt", "y", "cls", "kind", "velo", "vrel", "vday", "pid", "bid"]
    df = L("hs", seasons, columns=cols)
    check_rows(df["season"], "B1 hs pitches")
    d = {c: df[c].to_numpy() for c in cols}
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    add_landed(d)
    return d


def add_landed(d):
    """per pitch and per kind j: strikes / pitches of kind j by this pitcher earlier in this game (pitches are in game
    order in the cache: season, g, pa, pn)"""
    n = len(d["y"])
    strike = np.isin(d["y"], STRIKE).astype(np.int64)
    # stable composite key (game, pitcher) -> group id
    _u, grp = np.unique(np.stack([d["game"], d["pid"]], 1), axis=0, return_inverse=True)
    grp = grp.ravel()
    order = np.lexsort((np.arange(n), grp))
    cum_s = np.zeros((n, 5), np.int32)
    cum_n = np.zeros((n, 5), np.int32)
    kind = d["kind"]
    for j in range(5):
        isj = (kind == j).astype(np.int64)
        sj = isj * strike
        # cumulative within group, excluding the current pitch
        a = isj[order]
        b = sj[order]
        g = grp[order]
        ca = np.cumsum(a) - a
        cb = np.cumsum(b) - b
        start = np.r_[True, g[1:] != g[:-1]]
        base_a = np.maximum.accumulate(np.where(start, ca, 0))
        base_b = np.maximum.accumulate(np.where(start, cb, 0))
        # cumsum is monotone so the group-start value is the max so far at the start; subtract it
        cum_n[order, j] = ca - base_a
        cum_s[order, j] = cb - base_b
    d["cum_n"], d["cum_s"] = cum_n, cum_s


def kind_rates(d, m):
    """level strike rate by kind on rows m (centering constant for landed-so-far)"""
    out = np.zeros(5)
    for j in range(5):
        mm = m & (d["kind"] == j)
        out[j] = np.isin(d["y"][mm], STRIKE).mean() if mm.any() else 0.6
    return out


def lsf_x(d, rows, kind_vec, rates):
    """landed-so-far covariate for rows, if the pitch were of kind kind_vec (array per row)"""
    k = np.clip(kind_vec, 0, 4)
    s = d["cum_s"][rows, k].astype(float)
    n = d["cum_n"][rows, k].astype(float)
    m = rates[k]
    r = (s + LSF_K * m) / (n + LSF_K)
    return C.logit(r) - C.logit(m)


# --------------------------------------------------------------------------------------------------------- design
def node_rows(y, node):
    if node == "swing":
        return np.ones(len(y), bool), np.isin(y, (3, 4, 5))
    if node == "whiff":
        m = np.isin(y, (3, 4, 5))
        return m, y == 3
    if node == "foul":
        m = np.isin(y, (4, 5))
        return m, y == 4
    if node == "cstrike":
        m = np.isin(y, (0, 1, 2))
        return m, y == 2
    if node == "hbp":
        m = np.isin(y, (0, 1))
        return m, y == 1
    raise ValueError(node)


def vbins(d, rows, neutral=False):
    n = len(rows)
    cls = d["cls"][rows].astype(np.int64)
    velo = d["velo"][rows].astype(float)
    vrel = d["vrel"][rows].astype(float)
    ok = (cls <= 2) & ~np.isnan(velo)
    rb = np.digitize(np.nan_to_num(vrel, nan=0.0), VREL_EDGES)
    vrel_idx = np.where(ok & ~np.isnan(vrel) & (rb != 2), cls * 5 + rb, -1)
    ab = np.full(n, 2)
    for c, e in VABS_EDGES.items():
        mm = (cls == c) & ~np.isnan(velo)
        ab[mm] = np.digitize(velo[mm], e)
    vabs_idx = np.where(ok & (ab != 2), cls * 5 + ab, -1)
    vnan = np.where((cls <= 2) & np.isnan(velo), cls, -1)
    rnan = np.where(ok & np.isnan(vrel), cls, -1)
    if neutral:
        vrel_idx[:] = -1
        vabs_idx[:] = -1
        vnan[:] = -1
        rnan[:] = -1
    return vrel_idx, vabs_idx, vnan, rnan


def design(d, rows, model, vocab, rates, kind_override=None, neutral=False):
    """sparse Design for rows. kind_override: array of kinds to use instead of the pitch's (and its landed-so-far);
    neutral=True: velocity / velocity-today / landed-so-far at their neutral values (the standardisation panel)."""
    kind = d["kind"][rows].astype(np.int64) if kind_override is None else np.asarray(kind_override, np.int64)
    ci = d["ci"][rows].astype(np.int64)
    blocks = [("count", C.onehot(ci, 12), "fixed"),
              ("kind", C.onehot(np.where(kind > 0, kind, -1), 5), "fixed"),
              ("ctx_bo", C.onehot(np.where(d["o"][rows] * 8 + d["bi"][rows] > 0, d["o"][rows] * 8 + d["bi"][rows], -1), 24), "fixed"),
              ("ctx_sd", C.onehot(np.where(d["sd"][rows] > 0, d["sd"][rows], -1), 3), "fixed"),
              ("ctx_lt", C.dense_cols(d["lt"][rows].astype(float)), "fixed")]
    vr, va, vn, rn = vbins(d, rows, neutral)
    blocks += [("vrel", C.onehot(vr, 15), "fixed"), ("vabs", C.onehot(va, 15), "fixed"),
               ("vnan", C.onehot(vn, 3), "fixed"), ("rnan", C.onehot(rn, 3), "fixed"),
               ("count_kind", C.onehot(np.where(kind >= 0, ci * 5 + kind, -1), 60), "random")]
    if model in ("C", "C3"):
        # landed so far today: one slope per pitch kind x count group (Drew's ruling, Dec 2); velocity today is out
        # of the HS model (same ruling)
        x = np.zeros(len(rows)) if neutral else lsf_x(d, rows, kind, rates)
        cell = np.clip(kind, 0, 4) * 4 + LSF_GROUP_OF[ci]
        blocks.append(("lsf", C.onehot(cell, 20, values=x), "fixed"))
    if model in ("B", "C", "C3"):
        pi = vocab["pid"].get_indexer(d["pid"][rows])
        bi = vocab["bid"].get_indexer(d["bid"][rows])
        npid, nbid = len(vocab["pid"]), len(vocab["bid"])
        blocks += [("pitcher", C.onehot(pi, npid), "random"),
                   ("pitcher_os", C.onehot(pi, npid, valid=kind >= 1), "random"),
                   ("batter", C.onehot(bi, nbid), "random")]
    if model == "C3":
        # job 6: the game's own variance component (umpire, weather, field: overdispersion within a game)
        gi = vocab["game"].get_indexer(d["game"][rows])
        blocks.append(("game", C.onehot(gi, len(vocab["game"])), "random"))
    return C.Design(blocks)


def make_vocab(d, m):
    import pandas as pd
    return {"pid": pd.Index(np.unique(d["pid"][m & (d["pid"] != 0)])),
            "bid": pd.Index(np.unique(d["bid"][m & (d["bid"] != 0)])),
            "game": pd.Index(np.unique(d["game"][m]))}


def panel_rows(d, fit_m):
    """per count, up to PANEL_N fit pitches (fixed seed): the standardisation panel"""
    rng = np.random.default_rng(C.SEED)
    out = {}
    for ci in range(12):
        idx = np.nonzero(fit_m & (d["ci"] == ci))[0]
        out[ci] = np.sort(rng.choice(idx, size=min(PANEL_N, len(idx)), replace=False))
    return out


# --------------------------------------------------------------------------------------------------------- one task
def task(spec):
    """spec = (model, fit seasons, node, test seasons) -> dict with coefficients, SEs, test predictions (own kind, and
    per kind for blank-kind rows), panel predictions per kind"""
    model, fit_s, node, test_s = spec
    t0 = time.time()
    d = load(SEASONS if model != "C3" else tuple(fit_s) + tuple(test_s))
    fit_m = np.isin(d["season"], fit_s)
    test_m = np.isin(d["season"], test_s) if test_s else np.zeros(len(d["y"]), bool)
    rates = kind_rates(d, fit_m)
    vocab = make_vocab(d, fit_m) if model in ("B", "C", "C3") else None
    nm, yv = node_rows(d["y"], node)
    rows = np.nonzero(fit_m & nm & (d["kind"] >= 0))[0]
    D = design(d, rows, model, vocab, rates)
    bounds = None
    if model == "C3" and node in LSF_MONO:
        # job 6 (Drew, stage 1 ruling 3, moved into the fit): with two strikes a pitch landing more for strikes never
        # gets worse for the pitcher. The two-strike landed-so-far slope is fit with a sign constraint (>= 0 in the
        # pitcher's favour) instead of being clipped after the fit
        bounds = [(None, None)] * D.X.shape[1]
        s0 = D.sl("lsf").start
        for kk in range(5):
            j = s0 + kk * 4 + 3
            bounds[j] = (0.0, None) if LSF_MONO[node] > 0 else (None, 0.0)
    res = C.fit_logit(D, yv[rows].astype(float), em_iter=4 if model != "A" else 1, bounds=bounds)
    out = dict(spec=spec, n_fit=len(rows), tau2=res["tau2"], ll=res["ll"], converged=res["converged"], msg=res["msg"],
               hist=res["hist"], rates=rates.tolist(), seconds=None)
    beta = res["beta"]
    fixed_names = [n for n, k in zip(D.names, D.kinds) if n not in ("pitcher", "pitcher_os", "batter")]
    out["coef"] = {n: beta[D.sl(n)].tolist() for n in fixed_names}
    # cluster (game) sandwich SEs for the small fixed blocks of interest
    cols = []
    for n in ("lsf", "kind"):
        if n in D.names:
            s = D.sl(n)
            cols += list(range(s.start, s.stop))
    if cols:
        se, V = C.cluster_sandwich_se(D, beta, yv[rows].astype(float), d["game"][rows], cols)
        out["se_cols"] = cols
        out["se"] = se.tolist()
        out["V"] = V.tolist()
        out["se_names"] = {n: [D.sl(n).start, D.sl(n).stop] for n in ("lsf", "kind") if n in D.names}
    # test predictions (all test rows; unseen pitchers / batters get 0)
    if test_m.any():
        tr = np.nonzero(test_m)[0]
        Dt = design(d, tr, model, vocab, rates)
        p = C.predict_logit(Dt, beta)
        blank = d["kind"][tr] < 0
        per_kind = np.zeros((int(blank.sum()), 5))
        for k in range(5):
            Dk = design(d, tr[blank], model, vocab, rates, kind_override=np.full(int(blank.sum()), k))
            per_kind[:, k] = C.predict_logit(Dk, beta)
        out["test_p"] = p.astype(np.float32)
        out["test_pk_blank"] = per_kind.astype(np.float32)
    # panel (average pitcher: random effects zeroed; neutral velocity and landing)
    pan = panel_rows(d, fit_m)
    out["panel"] = {}
    for ci, pr in pan.items():
        arr = np.zeros((len(pr), 5), np.float32)
        for k in range(5):
            Dk = design(d, pr, model, vocab, rates, kind_override=np.full(len(pr), k), neutral=True)
            arr[:, k] = C.predict_logit(Dk, beta, zero=("pitcher", "pitcher_os", "batter", "game"))
        out["panel"][ci] = arr
    if model in ("C", "C3"):              # landed-so-far contrast on the panel, every count x kind
        out["panel_lsf"] = {}
        for ci in range(12):
            pr = pan[ci]
            res_k = {}
            for k in range(5):
                Dk = design(d, pr, model, vocab, rates, kind_override=np.full(len(pr), k), neutral=True)
                b0 = beta.copy()
                for nm_ in ("pitcher", "pitcher_os", "batter", "game"):
                    if nm_ in Dk.names:
                        b0[Dk.sl(nm_)] = 0
                base_z = Dk.X @ b0          # neutral design: landed-so-far = 0, so base_z excludes it
                res_k[k] = dict(base_z=base_z.astype(np.float32), m=float(rates[k]), cell=int(k * 4 + LSF_GROUP_OF[ci]))
            out["panel_lsf"][ci] = res_k
    if spec[1] == SEASONS and model == "C":
        b = beta
        out["re"] = {n: dict(ids=(vocab["pid"] if n != "batter" else vocab["bid"]).to_numpy().tolist(),
                             values=b[D.sl(n)].astype(np.float32).tolist()) for n in ("pitcher", "pitcher_os", "batter")}
    out["seconds"] = round(time.time() - t0, 1)
    return out


# --------------------------------------------------------------------------------------------------------- assembly
def p6_from_nodes(s, w, f, c, h):
    P = np.zeros(s.shape + (6,))
    P[..., 3] = s * w
    P[..., 4] = s * (1 - w) * f
    P[..., 5] = s * (1 - w) * (1 - f)
    P[..., 2] = (1 - s) * c
    P[..., 1] = (1 - s) * (1 - c) * h
    P[..., 0] = (1 - s) * (1 - c) * (1 - h)
    return P


def kind_mix(d, fit_m):
    """count x kind share among known kinds in the fit rows"""
    M = np.zeros((12, 5))
    m = fit_m & (d["kind"] >= 0)
    np.add.at(M, (d["ci"][m], d["kind"][m]), 1)
    return M / M.sum(1, keepdims=True)


def test_p6(d, res_by_node, test_m, mix):
    tr = np.nonzero(test_m)[0]
    P = p6_from_nodes(*[res_by_node[n]["test_p"].astype(float) for n in NODES])
    blank = d["kind"][tr] < 0
    if blank.any():
        Pk = p6_from_nodes(*[res_by_node[n]["test_pk_blank"].astype(float) for n in NODES])   # [nb, 5, 6]
        wts = mix[d["ci"][tr][blank]]
        P[blank] = np.einsum("nk,nkj->nj", wts, Pk)
    return P


def loss5(P, y):
    y5 = np.where(y <= 1, 0, y - 1).astype(np.int64)
    E = np.concatenate([P[:, :1] + P[:, 1:2], P[:, 2:]], axis=1)
    return -np.log(np.clip(E[np.arange(len(y5)), y5], 1e-12, 1))


def loss6(P, y):
    return -np.log(np.clip(P[np.arange(len(y)), y.astype(np.int64)], 1e-12, 1))


def shipped_p6(d, test_m):
    """V1.3's shipped HS table on the test pitches: the p13 core engine table without pitch_velo (as scored, fit <= 2024)
    times plan v5 variant (b)'s kind x velocity stack (as-scored copy, fit 2022-24): the 1.3.4 / 1.3.5 HS table."""
    from . import fit_count_hs as HS
    z = np.load(os.path.join(C.DATA, "p13", "score_tip", "tables_core_nopv.npz"))
    T = z["core_nopv|HS|P6"]
    tr = np.nonzero(test_m)[0]
    base = T[d["ci"][tr], d["o"][tr], d["bi"][tr], d["sd"][tr], d["lt"][tr]].astype(float)
    tab = json.load(open(os.path.join(C.DATA, "fits", "hs_hanger_cv_v3", "a2", "count_v13core_s2024_v5b.json"),
                         encoding="utf-8"))["levels"]["hs"]["pitch_velo"]
    r = {"kind": np.ones((12, 5, 6)), "velo_rel": np.ones((12, 24, 6)), "velo_abs": np.ones((12, 24, 6))}
    for (b, k), ci in CI.items():
        c = f"{b}-{k}"
        for i, kn in enumerate(HS.KINDS):
            r["kind"][ci, i] = tab["kind"][c][kn]
        for term in ("velo_rel", "velo_abs"):
            for cl, cls in enumerate(HS.CLASSES[:4]):
                for j in range(6):
                    r[term][ci, cl * 6 + j] = tab[term][c][cls][j]

    class _S:
        pass
    S = _S()
    S.pit = {k: d[k][tr] for k in ("ci", "y", "g", "cls", "kind", "velo", "vrel", "vday")}
    P = base
    for term in HS.PV_TERMS:
        P = HS.apply_term(P, S, term, r[term])
    return P, base / base.sum(1, keepdims=True), z


def panel_p6(res_by_node, ci):
    """[n, 5 kinds, 6] at the average pitcher"""
    return p6_from_nodes(*[res_by_node[n]["panel"][ci].astype(float) for n in NODES])


def standardised(res_by_node):
    out = {}
    for ci in range(12):
        P = panel_p6(res_by_node, ci).mean(0)          # [5, 6]
        out[CK[ci]] = {KINDS[k]: dict(ball=P[k, 0], hbp=P[k, 1], called=P[k, 2], whiff=P[k, 3], foul=P[k, 4],
                                      inplay=P[k, 5], swing=P[k, 3:].sum()) for k in range(5)}
    return out


def raw_rates(d, m):
    out = {}
    for ci in range(12):
        out[CK[ci]] = {}
        for k in range(5):
            mm = m & (d["ci"] == ci) & (d["kind"] == k)
            y = d["y"][mm]
            n = len(y)
            out[CK[ci]][KINDS[k]] = dict(n=int(n), ball=float((y == 0).mean()) if n else None,
                                         swing=float(np.isin(y, (3, 4, 5)).mean()) if n else None,
                                         whiff=float((y == 3).mean()) if n else None)
    return out


def _lsf_x(m, s_, n_):
    return float(C.logit((s_ + LSF_K * m) / (n_ + LSF_K)) - C.logit(m))


def lsf_effect(res_by_node, draws=300):
    """Landed so far today, per count x kind, at the average pitcher (panel mean): P(ball) and P(strike = not ball / HBP)
    after 3 of 3 vs 0 of 3 earlier today with this kind, plus per-node slopes with game-clustered SEs and covariance.
    SEs of the probability contrasts: draws of the 20 slopes per node from their sandwich covariance."""
    rng = np.random.default_rng(C.SEED)
    sl = {}
    for n in NODES:
        r = res_by_node[n]
        a, b = r["se_names"]["lsf"]
        pos = [r["se_cols"].index(c) for c in range(a, b)]
        sl[n] = (np.asarray(r["coef"]["lsf"]), np.asarray(r["V"])[np.ix_(pos, pos)])
    DR = {n: rng.multivariate_normal(sl[n][0], sl[n][1], size=draws) for n in NODES}

    def rates_at(betas, ci, k, s_, n_):
        ps = []
        for n in NODES:
            pk = res_by_node[n]["panel_lsf"][ci][k]
            x = _lsf_x(pk["m"], s_, n_)
            ps.append(1 / (1 + np.exp(-(pk["base_z"].astype(float) + betas[n][pk["cell"]] * x))))
        P = p6_from_nodes(*ps)
        return P[:, 0].mean(), (1 - P[:, 0] - P[:, 1]).mean()
    out = {}
    for ci in range(12):
        out[CK[ci]] = {}
        for k in range(5):
            b0 = {n: sl[n][0] for n in NODES}
            hi, lo, base = rates_at(b0, ci, k, 3, 3), rates_at(b0, ci, k, 0, 3), rates_at(b0, ci, k, 0, 0)
            sims_b, sims_s = [], []
            for j in range(draws):
                bd = {n: DR[n][j] for n in NODES}
                h_, l_ = rates_at(bd, ci, k, 3, 3), rates_at(bd, ci, k, 0, 3)
                sims_b.append(h_[0] - l_[0])
                sims_s.append(h_[1] - l_[1])
            out[CK[ci]][KINDS[k]] = dict(ball_none_today=base[0], strike_none_today=base[1],
                                         ball_3of3=hi[0], ball_0of3=lo[0], diff_ball=hi[0] - lo[0],
                                         se_diff_ball=float(np.std(sims_b, ddof=1)),
                                         strike_3of3=hi[1], strike_0of3=lo[1], diff_strike=hi[1] - lo[1],
                                         se_diff_strike=float(np.std(sims_s, ddof=1)))
    slopes = {n: {KINDS[k]: {LSF_GROUPS[g]: dict(coef=float(sl[n][0][k * 4 + g]),
                                                 se=float(np.sqrt(sl[n][1][k * 4 + g, k * 4 + g])))
                             for g in range(4)} for k in range(5)} for n in NODES}
    cov = {n: sl[n][1].tolist() for n in NODES}
    return out, slopes, cov


# --------------------------------------------------------------------------------------------------------- run
def specs():
    S = []
    for model in ("A", "B", "C"):
        S += [(model, SEASONS, n, ()) for n in NODES]                      # final: fit 2022-2025
        S += [(model, (2022, 2023, 2024), n, (2025,)) for n in NODES]     # 2025 held out
    for hold in (2022, 2023, 2024):
        fit = tuple(s for s in SEASONS if s != hold)
        for model in ("A", "C"):
            S += [(model, fit, n, (hold,)) for n in NODES]
    return S


def run():
    C.ensure_dirs()
    os.makedirs(OUTDIR, exist_ok=True)
    lg = open(os.path.join(OUTDIR, "b1.log"), "a", encoding="utf-8")
    C.log("B1 start", lg)
    S = specs()
    todo = [s for s in S if not os.path.exists(_task_path(s))]
    C.log(f"{len(S)} tasks, {len(todo)} to run", lg)
    if todo:
        C.pool_map(_task_saved, todo, workers=int(os.environ.get("V14_WORKERS", "8")))
    C.log("tasks done; assembling", lg)
    report(lg)


def _task_path(s):
    model, fit, node, test = s
    return os.path.join(OUTDIR, "tasks", f"{model}_{'-'.join(map(str, fit))}_{node}_{'-'.join(map(str, test)) or 'none'}.pkl")


def _task_saved(s):
    p = _task_path(s)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    r = task(s)
    with open(p + ".tmp", "wb") as f:
        pickle.dump(r, f)
    os.replace(p + ".tmp", p)
    return s, r["seconds"]


def get(model, fit, test):
    return {n: pickle.load(open(_task_path((model, fit, n, test)), "rb")) for n in NODES}


def report(lg=None):
    d = load(SEASONS)
    all_m = np.ones(len(d["y"]), bool)
    out = dict(about="V1.4 B1 HS outcome model (hitter_data.v14_hs_outcome). PROPOSED; nothing shipped reads it.",
               data=dict(seasons=list(SEASONS), pitches=int(len(d["y"])),
                         per_season={int(s): int((d["season"] == s).sum()) for s in SEASONS},
                         pitchers=int(len(np.unique(d["pid"][d["pid"] != 0]))),
                         batters=int(len(np.unique(d["bid"][d["bid"] != 0]))),
                         blank_kind_share=float((d["kind"] < 0).mean())))
    # ---- before / after pitcher control (fit 2022-2025, average pitcher, neutral velocity)
    std = {m: standardised(get(m, SEASONS, ())) for m in ("A", "B", "C")}
    raw = raw_rates(d, all_m)
    ba = {}
    for ck in ("2-0", "3-0", "3-1"):
        ba[ck] = {k: dict(raw=raw[ck][k]["ball"], n=raw[ck][k]["n"], A_no_control=std["A"][ck][k]["ball"],
                          B_pitcher_re=std["B"][ck][k]["ball"], C_pitcher_re_landed=std["C"][ck][k]["ball"])
                  for k in KINDS[:4]}
    sw30 = {k: dict(raw=raw["3-0"][k]["swing"], A=std["A"]["3-0"][k]["swing"], B=std["B"]["3-0"][k]["swing"],
                    C=std["C"]["3-0"][k]["swing"]) for k in KINDS[:4]}

    def ratio(src, num, den):
        return src["0-2"][num]["whiff"] / src["0-2"][den]["whiff"]
    r02 = dict(raw=raw["0-2"]["Slider"]["whiff"] / raw["0-2"]["Fastball"]["whiff"],
               A=ratio(std["A"], "Slider", "Fastball"), B=ratio(std["B"], "Slider", "Fastball"),
               C=ratio(std["C"], "Slider", "Fastball"))
    out["before_after"] = dict(ball_rate_by_kind=ba, swing_rate_3_0=sw30, sl_fb_whiff_ratio_0_2=r02,
                               note="A = no pitcher control; B = pitcher (intercept + off-speed slope) and batter random "
                                    "effects; C = B + landed-so-far today (by kind x count group). Model rates are at the "
                                    "average pitcher and batter, neutral velocity / landing, averaged over a fixed panel "
                                    "of real pitches in that count (fit 2022-2025).")
    rC = get("C", SEASONS, ())
    lsf, lsf_slopes, lsf_cov = lsf_effect(rC)
    out["landed_so_far"] = dict(effect=lsf, node_coefficients=lsf_slopes,
                                definition=f"logit((strikes + {LSF_K:g} m) / (pitches + {LSF_K:g})) - logit(m), this "
                                           "pitcher, this kind, earlier in this game; m = the level's strike rate for "
                                           "the kind; strike = not a ball or HBP")
    out["landed_so_far_engine"] = dict(
        about="Engine-readable landed-so-far effect (Drew's ruling, Dec 2). Per node: logit += slope[kind][group] * x, "
              "x = logit((s + k m_kind) / (n + k)) - logit(m_kind), s / n = this pitcher's strikes / pitches with this "
              "kind earlier in this game (strike = not a ball or HBP). The engine's 3-0 limit (off-speed lean scaled by "
              "P(today's strike rate beats the fastball's): none at 50%, full at 80%+, smooth between) reads these; "
              "the fit itself is not forced toward the fastball.",
        k=LSF_K, m_kind={KINDS[j]: float(v) for j, v in enumerate(rC["swing"]["rates"])},
        nodes=list(NODES), kinds=list(KINDS), groups=list(LSF_GROUPS),
        group_of_count={CK[ci]: LSF_GROUPS[LSF_GROUP_OF[ci]] for ci in range(12)},
        slope=lsf_slopes, slope_cov=lsf_cov, slope_cov_index="row / col = kind index * 4 + group index",
        effect_by_count_kind=lsf)
    out["velocity_today"] = "OUT of the HS model (Drew's ruling, Dec 2); open question, see the report"
    out["random_effect_sd"] = {m: {n: {k: float(np.sqrt(v)) for k, v in get(m, SEASONS, ())[n]["tau2"].items()}
                                   for n in NODES} for m in ("B", "C")}
    # ---- 2025 held out vs V1.3 shipped
    test_m = d["season"] == 2025
    fit_m = np.isin(d["season"], (2022, 2023, 2024))
    mix = kind_mix(d, fit_m)
    yt = d["y"][test_m]
    gt = d["game"][test_m]
    Pship, Pcore_nopv, _z = shipped_p6(d, test_m)
    L = {"shipped_v13": loss5(Pship, yt), "v13_core_without_kind_stack": loss5(Pcore_nopv, yt)}
    L6 = {"shipped_v13": loss6(Pship, yt)}
    for m in ("A", "B", "C"):
        P = test_p6(d, get(m, (2022, 2023, 2024), (2025,)), test_m, mix)
        L[m], L6[m] = loss5(P, yt), loss6(P, yt)
    hold = dict(n=int(test_m.sum()), games=int(len(np.unique(gt))), mean_loss5={k: float(v.mean()) for k, v in L.items()},
                mean_loss6={k: float(v.mean()) for k, v in L6.items()}, diffs={})
    for a, b in (("C", "shipped_v13"), ("B", "shipped_v13"), ("A", "shipped_v13"), ("C", "A"), ("C", "B"), ("B", "A")):
        m_, se = C.cluster_boot_mean(L[a] - L[b], gt, B=1000, seed=C.SEED)
        m6, se6 = C.cluster_boot_mean(L6[a] - L6[b], gt, B=1000, seed=C.SEED + 1)
        hold["diffs"][f"{a} - {b}"] = dict(loss5=m_, se5=se, loss6=m6, se6=se6)
    out["holdout_2025"] = hold
    # ---- leave one season out (A vs C; each fold refit on the other three seasons)
    loso = {}
    pooled_d, pooled_g, pooled_s = [], [], []
    for hs in SEASONS:
        fit = tuple(s for s in SEASONS if s != hs)
        tm = d["season"] == hs
        mixf = kind_mix(d, np.isin(d["season"], fit))
        PA_ = test_p6(d, get("A", fit, (hs,)), tm, mixf)
        PC_ = test_p6(d, get("C", fit, (hs,)), tm, mixf)
        la, lc = loss5(PA_, d["y"][tm]), loss5(PC_, d["y"][tm])
        m_, se = C.cluster_boot_mean(lc - la, d["game"][tm], B=1000, seed=C.SEED + hs)
        loso[str(hs)] = dict(n=int(tm.sum()), A=float(la.mean()), C=float(lc.mean()), C_minus_A=m_, se=se)
        pooled_d.append(lc - la)
        pooled_g.append(d["game"][tm])
        pooled_s.append(d["season"][tm])
    m_, se = C.cluster_boot_mean(np.concatenate(pooled_d), np.concatenate(pooled_g), B=1000, seed=C.SEED,
                                 strata=np.concatenate(pooled_s))
    loso["pooled_C_minus_A"] = dict(mean=m_, se_season_and_game=se)
    out["leave_one_season_out"] = loso
    # ---- the stop check
    b30 = ba["3-0"]
    fbC = b30["Fastball"]["C_pitcher_re_landed"]
    inverted = {k: b30[k]["C_pitcher_re_landed"] < fbC for k in ("Curveball", "Slider", "Change-Up")}
    out["stop_check"] = dict(rule="stop if, with pitcher control and the landed-so-far term, off-speed is still less "
                                  "ball-prone than the fastball at 3-0",
                             fastball_ball_3_0=fbC, offspeed_ball_3_0={k: b30[k]["C_pitcher_re_landed"] for k in inverted},
                             inverted=inverted, stop=bool(any(inverted.values())))
    # ---- the proposed table (model C, fit 2022-2025): per count x kind P6 at the average pitcher, plus the terms
    out["table"] = dict(form="sequential stack: swing | whiff given swing | foul given contact | called strike given take "
                             "| HBP given ball-or-HBP; logit = count + kind + count x kind (shrunk) + context + velocity "
                             "+ landed-so-far by kind x count group (+ pitcher / batter random effects, mean 0); no velocity today",
                        p6_average_pitcher=std["C"],
                        kind_multipliers={ck: {k: [std["C"][ck][k][e] / max(sum(mix[CI_INV[ck], j] * std["C"][ck][KINDS[j]][e]
                                                                                for j in range(5)), 1e-9)
                                                   for e in ("ball", "hbp", "called", "whiff", "foul", "inplay")]
                                               for k in KINDS} for ck in std["C"]},
                        coefficients={n: rC[n]["coef"] for n in NODES},
                        coefficient_names=dict(count=[CK[i] for i in range(12)], kind=list(KINDS),
                                               ctx_bo="outs * 8 + bases index (0|000 reference)", ctx_sd="same/opp/unknown (same reference)",
                                               vrel="class (FB, breaking, offspeed) * 5 + bin over edges -3,-1,1,3 (middle reference)",
                                               vabs="class * 5 + bin over the class's edges (middle reference)",
                                               lsf="kind index * 4 + count group (see landed_so_far_engine)"),
                        rates_for_landed=rC["swing"]["rates"])
    for m in ("A", "B", "C"):
        out.setdefault("convergence", {})[m] = {n: dict(converged=get(m, SEASONS, ())[n]["converged"],
                                                        n_fit=get(m, SEASONS, ())[n]["n_fit"]) for n in NODES}
    C.dump_json(out, os.path.join(C.OUT, "hs_outcome_v14.json"))
    # pitcher / batter random effects of the final fit (data, not in git)
    with open(os.path.join(OUTDIR, "hs_random_effects_v14.pkl"), "wb") as f:
        pickle.dump({n: rC[n].get("re") for n in NODES}, f)
    write_md(out, os.path.join(C.OUT, "hs_outcome_v14.md"))
    C.write_manifest("b1_hs_outcome", [C.HS_DB] + [os.path.join(C.CACHE, f"hs_{s}.parquet") for s in SEASONS] +
                     [os.path.join(C.DATA, "p13", "score_tip", "tables_core_nopv.npz"),
                      os.path.join(C.DATA, "fits", "hs_hanger_cv_v3", "a2", "count_v13core_s2024_v5b.json")],
                     seasons={"fit_final": list(SEASONS), "holdout": [2025], "loso": list(SEASONS)},
                     row_counts=out["data"]["per_season"], seeds={"panel": C.SEED, "bootstrap": C.SEED, "B": 1000},
                     outputs=[os.path.join(C.OUT, "hs_outcome_v14.json")])
    C.log("B1 report written", lg)
    return out


CI_INV = {f"{b}-{k}": v for (b, k), v in CI.items()}


def write_md(o, path):
    f3 = lambda x: "" if x is None else f"{x:.3f}"
    L = ["# V1.4 B1: HS outcome model with pitcher control (generated)", ""]
    L += ["## Ball rate by kind in hitter's counts (before vs after pitcher control)", "",
          "| count | kind | n | raw | A: no control | B: + pitcher/batter | C: + landed today |", "|---|---|---|---|---|---|---|"]
    for ck, kk in o["before_after"]["ball_rate_by_kind"].items():
        for k, v in kk.items():
            L.append(f"| {ck} | {k} | {v['n']:,} | {f3(v['raw'])} | {f3(v['A_no_control'])} | {f3(v['B_pitcher_re'])} | {f3(v['C_pitcher_re_landed'])} |")
    L += ["", "## Swing rate at 3-0", "", "| kind | raw | A | B | C |", "|---|---|---|---|---|"]
    for k, v in o["before_after"]["swing_rate_3_0"].items():
        L.append(f"| {k} | {f3(v['raw'])} | {f3(v['A'])} | {f3(v['B'])} | {f3(v['C'])} |")
    r = o["before_after"]["sl_fb_whiff_ratio_0_2"]
    L += ["", f"0-2 slider / fastball whiff ratio (per pitch): raw {r['raw']:.2f}, A {r['A']:.2f}, B {r['B']:.2f}, C {r['C']:.2f}", ""]
    L += ["## Landed so far today (3 of 3 vs 0 of 3 earlier with this kind; average pitcher; every count x kind)", "",
          "| count | kind | P(ball) 3/3 | P(ball) 0/3 | difference | SE |", "|---|---|---|---|---|---|"]
    for ck, kk in o["landed_so_far"]["effect"].items():
        for k, v in kk.items():
            L.append(f"| {ck} | {k} | {v['ball_3of3']:.3f} | {v['ball_0of3']:.3f} | {v['diff_ball']:+.3f} | {v['se_diff_ball']:.3f} |")
    L += ["", "Node slopes (logit per unit of the landed covariate, game-clustered SE), by kind x count group:", ""]
    for n, kk in o["landed_so_far"]["node_coefficients"].items():
        for k, gg in kk.items():
            L.append(f"- {n} / {k}: " + "; ".join(f"{g} {v['coef']:+.3f} ({v['se']:.3f})" for g, v in gg.items()))
    h = o["holdout_2025"]
    L += ["", f"## 2025 held out (fit 2022-2024): {h['n']:,} pitches, {h['games']:,} games", "",
          "| model | loss (5-way) | loss (6-way) |", "|---|---|---|"]
    for k, v in h["mean_loss5"].items():
        L.append(f"| {k} | {v:.5f} | {f3(h['mean_loss6'].get(k)) if k in h['mean_loss6'] else ''} |")
    L += ["", "| difference | 5-way (SE) | 6-way (SE) |", "|---|---|---|"]
    for k, v in h["diffs"].items():
        L.append(f"| {k} | {v['loss5']:+.5f} ({v['se5']:.5f}) | {v['loss6']:+.5f} ({v['se6']:.5f}) |")
    L += ["", "## Leave one season out (C - A, 5-way)", ""]
    for k, v in o["leave_one_season_out"].items():
        L.append(f"- {k}: {json.dumps(v, default=lambda x: round(x, 5))}")
    sc = o["stop_check"]
    L += ["", f"## Stop check: {'STOP' if sc['stop'] else 'no stop'}", "", json.dumps(sc, indent=1, default=float)]
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(L) + "\n")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "run"
    if cmd == "run":
        run()
    elif cmd == "report":
        report()
    elif cmd == "task":            # debug: python -m hitter_data.v14_hs_outcome task C swing
        r = task((sys.argv[2], (2022, 2023, 2024), sys.argv[3], (2025,)))
        print({k: v for k, v in r.items() if k in ("n_fit", "tau2", "converged", "msg", "seconds")})
