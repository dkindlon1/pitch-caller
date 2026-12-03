"""V1.4 job 6 (core 3), item 1: the outcome model refit on a season split, so its "how sure" can be checked on a season it
never saw. Run once per fit set, with the season cap and the fit set in the environment (they must be set before
hitter_data.v14_common is imported):

    V14_FIT_OUT=le2023 V14_MAX_SEASON=2023 python -m hitter_data.v14_core3_fit run    # calibration fit (check on 2024)
    V14_FIT_OUT=le2024 V14_MAX_SEASON=2024 python -m hitter_data.v14_core3_fit run    # the engine's fit

V14_MAX_SEASON caps hitter_data.v14_cache.load, the one loader every fit reads through, so a fit set cannot read a later
season. Outputs go to $PITCHIQ_DATA/fits/v14/core3/<set>/ under the engine's file names (v14.core.world reads them when
V14_FITSET is set; the engine's default is le2024). 2025 and 2026 are never read here.

What changed in the model (job 6, item 1.2, "fix the model first"):
  HS       model C3 = model C (count x kind, context, velocity, landed so far, pitcher / pitcher x off-speed / batter random
           effects) + a game random intercept (the game's own variance component: umpire, weather, field; the
           overdispersion within a game). The two-strike landed-so-far slopes are fit with a sign constraint (Drew's
           no-dip rule inside the fit, not clipped after it).
  college  model B3 = model B (count, context, pitcher / batter random effects) + a game random intercept.
  both     the engine's rates are the PREDICTIVE (population-averaged) rates: each node's average-pitcher logit integrated
           over the random effects the engine cannot know for the next pitch (pitcher beyond his entered grade, batter,
           game): p = E[sigmoid(z + u)], u ~ N(0, sum of those variances), 32-point Gauss-Hermite. A rate at u = 0 is the
           rate of a median pitcher-batter-game, not the average one; the gap is what made "how sure" overconfident in a
           curved (logit) model.
  cell SE  the fit's own uncertainty per cell: the game-clustered SE of each count x kind x node rate on the fit seasons
           (logit scale). Wide where the pitch is rare in that count (HS curveballs at 3-0). MLB and Single-A cells are
           computed here too (the engine's MLB tables are V1.3's; their uncertainty is still measured on the fit seasons).
Cross-level borrowing and real usage by count are refit on the same seasons (their own scripts, capped).
"""
import os
import sys
import time

import numpy as np

from . import v14_common as C

NODES = ("swing", "whiff", "foul", "cstrike", "hbp")
KINDS4 = ("Fastball", "Curveball", "Slider", "Change-Up")
GH_X, GH_W = np.polynomial.hermite.hermgauss(32)


def fit_seasons(level):
    mx = int(os.environ["V14_MAX_SEASON"])
    first = {"HS": 2022, "college": 2021, "MLB": 2021, "A": 2021}[level]
    return tuple(range(first, mx + 1))


def marginal(p, s2):
    """E[sigmoid(logit(p) + u)], u ~ N(0, s2), elementwise"""
    z = np.log(np.clip(p, 1e-12, 1 - 1e-12) / np.clip(1 - p, 1e-12, 1))
    s = np.sqrt(max(s2, 0.0))
    acc = np.zeros_like(z)
    for x, w in zip(GH_X, GH_W):
        acc += w / np.sqrt(np.pi) / (1 + np.exp(-(z + np.sqrt(2) * s * x)))
    return acc


def cluster_se_logit(y, game):
    """game-clustered SE of mean(y), on the logit scale (delta method)"""
    n = len(y)
    if n < 2:
        return None
    p = float(y.mean())
    if p <= 0 or p >= 1:
        p = min(max(p, 0.5 / n), 1 - 0.5 / n)
    _u, inv = np.unique(game, return_inverse=True)
    sg = np.bincount(inv, weights=y)
    ng = np.bincount(inv).astype(float)
    se_p = float(np.sqrt(((sg - p * ng) ** 2).sum()) / n)
    se_p = max(se_p, float(np.sqrt(p * (1 - p) / n)))
    return se_p / (p * (1 - p))


def node_masks(y):
    from .v14_hs_outcome import node_rows
    return {n: node_rows(y, n) for n in NODES}


def cell_se_table(ci, kind, y, game, nk=4):
    """{ck: {kind: {node: se_logit}}} (kind -1: pooled)"""
    nm = node_masks(y)
    out = {}
    for c in range(12):
        ck = f"{c // 3}-{c % 3}"
        out[ck] = {}
        ks = range(nk) if kind is not None else (-1,)
        for k in ks:
            m0 = (ci == c) & ((kind == k) if kind is not None else True)
            row = {}
            for n in NODES:
                m, yv = nm[n]
                mm = m0 & m
                row[n] = cluster_se_logit(yv[mm].astype(float), game[mm]) if mm.sum() >= 2 else None
                row[n + "_n"] = int(mm.sum())
            out[ck][KINDS4[k] if k >= 0 else "all"] = row
    return out


# ================================================================================================ HS
def hs_report(fit_s):
    from . import v14_hs_outcome as H
    d = H.load(fit_s)
    fit_m = np.isin(d["season"], fit_s)
    rC = {n: H.pickle.load(open(H._task_path(("C3", fit_s, n, ())), "rb")) for n in NODES}
    tau = {n: rC[n]["tau2"] for n in NODES}
    avg = H.standardised(rC)
    marg = {}
    for ci in range(12):
        ps = []
        for n in NODES:
            pn = rC[n]["panel"][ci].astype(float)                   # [rows, 5 kinds], random effects at 0
            out = np.zeros_like(pn)
            for k in range(5):
                s2 = tau[n].get("pitcher", 0) + tau[n].get("batter", 0) + tau[n].get("game", 0) + \
                    (tau[n].get("pitcher_os", 0) if k >= 1 else 0.0)
                out[:, k] = marginal(pn[:, k], s2)
            ps.append(out)
        P = H.p6_from_nodes(*ps).mean(0)                              # [5, 6]
        marg[H.CK[ci]] = {H.KINDS[k]: dict(ball=P[k, 0], hbp=P[k, 1], called=P[k, 2], whiff=P[k, 3], foul=P[k, 4],
                                           inplay=P[k, 5], swing=P[k, 3:].sum()) for k in range(5)}
    mix = H.kind_mix(d, fit_m)
    ev6 = ("ball", "hbp", "called", "whiff", "foul", "inplay")
    km = {ck: {k: [marg[ck][k][e] / max(sum(mix[H.CI_INV[ck], j] * marg[ck][H.KINDS[j]][e] for j in range(5)), 1e-9)
                   for e in ev6] for k in H.KINDS} for ck in marg}
    lsf, lsf_slopes, lsf_cov = H.lsf_effect(rC)
    out = dict(about=f"V1.4 job 6 HS outcome model C3 (hitter_data.v14_core3_fit), fit seasons {list(fit_s)}. Engine "
                     "rates are predictive (population-averaged over pitcher / batter / game random effects).",
               data=dict(seasons=list(fit_s), pitches=int(fit_m.sum())),
               random_effect_var={n: {k: float(v) for k, v in tau[n].items()} for n in NODES},
               convergence={n: dict(converged=rC[n]["converged"], n_fit=rC[n]["n_fit"]) for n in NODES})
    out["table"] = dict(form="model C3: model C + game random intercept; predictive rates",
                        p6_average_pitcher=avg, p6_marginal=marg, kind_multipliers=km,
                        coefficients={n: rC[n]["coef"] for n in NODES}, rates_for_landed=rC["swing"]["rates"])
    out["landed_so_far_engine"] = dict(
        about="as hs_outcome_v14.json; job 6: the two-strike slopes are fit with Drew's no-dip sign constraint "
              "(whiff, called strike >= 0; swing, HBP <= 0), so the engine applies them as fit",
        k=H.LSF_K, m_kind={H.KINDS[j]: float(v) for j, v in enumerate(rC["swing"]["rates"])},
        nodes=list(NODES), kinds=list(H.KINDS), groups=list(H.LSF_GROUPS),
        group_of_count={H.CK[ci]: H.LSF_GROUPS[H.LSF_GROUP_OF[ci]] for ci in range(12)},
        slope=lsf_slopes, slope_cov=lsf_cov, slope_cov_index="row / col = kind index * 4 + group index",
        effect_by_count_kind=lsf, monotone_two_strike=dict(H.LSF_MONO))
    k4 = d["kind"].astype(np.int64)
    m = fit_m & (k4 >= 0) & (k4 <= 3)
    out["cell_se_logit"] = cell_se_table(d["ci"][m].astype(np.int64), k4[m], d["y"][m].astype(np.int64), d["game"][m])
    C.dump_json(out, os.path.join(C.OUT, "hs_outcome_v14.json"))
    return out


# ================================================================================================ college
def college_report(fit_s):
    from . import v14_college as CO
    z = np.load(os.path.join(C.DATA, "p13", "score_tip", "tables_core.npz"))
    out = dict(about=f"V1.4 job 6 college outcome model B3 (hitter_data.v14_core3_fit), fit seasons {list(fit_s)}; "
                     "B_marg = predictive rates (population-averaged over pitcher / batter / game)", levels={})
    for lv in CO.LEVELS:
        d = CO.load(lv, fit_s)
        fm = np.isin(d["season"], fit_s)
        R = {n: CO.pickle.load(open(CO._path((lv, "B3", fit_s, n, ())), "rb")) for n in NODES}
        T = z[f"core|{CO.TABLE_LEVEL[lv]}|P6"]
        pan = CO.panel(d, fm)
        table = {}
        for ci in range(12):
            pr = pan[ci]
            Pship = T[d["ci"][pr], d["o"][pr], d["bi"][pr], d["sd"][pr], d["lt"][pr]].astype(float)
            row = dict(n_panel=len(pr), shipped=CO.rates_from_p6(Pship))
            pa = [R[n]["panel"][ci]["avg"].astype(float) for n in NODES]
            pm = [marginal(p, sum(R[n]["tau2"].values())) for p, n in zip(pa, NODES)]
            row["B_avg"] = CO.rates_from_p6(CO.p6_from_nodes(*pa))
            row["B_marg"] = CO.rates_from_p6(CO.p6_from_nodes(*pm))
            table[CO.CK[ci]] = row
        y = d["y"][fm].astype(np.int64)
        out["levels"][lv] = dict(pitches=int(fm.sum()), count_table=table,
                                 random_effect_var={n: {k: float(v) for k, v in R[n]["tau2"].items()} for n in NODES},
                                 cell_se_logit=cell_se_table(d["ci"][fm].astype(np.int64), None, y, d["game"][fm]))
    C.dump_json(out, os.path.join(C.OUT, "college_outcome_v14.json"))


# ================================================================================================ MLB / Single-A cell SEs
def sc_cells(level):
    from .v14_cache import load
    from .v14_usage import SC_KIND
    ss = fit_seasons("MLB" if level == "MLB" else "A")
    d = load(f"sc_{level}", ss, columns=["season", "game_pk", "pitch_type", "balls", "strikes", "description"])
    d = d[d["balls"].between(0, 3) & d["strikes"].between(0, 2)]
    desc = d["description"].fillna("").astype(str).to_numpy()
    two = d["strikes"].to_numpy() == 2
    y = np.full(len(d), -1)
    y[np.isin(desc, ("ball", "blocked_ball", "pitchout", "automatic_ball"))] = 0
    y[desc == "hit_by_pitch"] = 1
    y[desc == "called_strike"] = 2
    y[np.isin(desc, ("swinging_strike", "swinging_strike_blocked")) | ((desc == "foul_tip") & two)] = 3
    y[(desc == "foul") | ((desc == "foul_tip") & ~two)] = 4
    y[desc == "hit_into_play"] = 5
    k = d["pitch_type"].map(SC_KIND).fillna(-1).astype(int).to_numpy()
    ok = (y >= 0) & (k >= 0) & (k <= 3)
    ci = (d["balls"] * 3 + d["strikes"]).to_numpy(np.int64)
    return dict(seasons=list(ss), cell_se_logit=cell_se_table(ci[ok], k[ok], y[ok], d["game_pk"].to_numpy()[ok]))


# ================================================================================================ run
def _sc_job(level):
    return level, sc_cells(level)


def run():
    C.ensure_dirs()
    t0 = time.time()
    from . import v14_hs_outcome as H
    from . import v14_college as CO
    hs_s, co_s = fit_seasons("HS"), fit_seasons("college")
    C.log(f"core3 fit set {C.FITSET}: HS {hs_s}, college {co_s}; out {C.OUT}")
    hs_specs = [("C3", hs_s, n, ()) for n in NODES]
    co_specs = [(lv, "B3", co_s, n, ()) for lv in CO.LEVELS for n in NODES]
    todo_h = [s for s in hs_specs if not os.path.exists(H._task_path(s))]
    todo_c = [s for s in co_specs if not os.path.exists(CO._path(s))]
    w = int(os.environ.get("V14_WORKERS", str(C.WORKERS)))
    if todo_h or todo_c:
        C.pool_map(_any_task, [("H", s) for s in todo_h] + [("C", s) for s in todo_c], workers=w)
    C.log(f"fits done in {time.time() - t0:.0f} s")
    hs_report(hs_s)
    college_report(co_s)
    sc = dict(C.pool_map(_sc_job, ["MLB", "A"], workers=2))
    C.dump_json(dict(about="job 6 cell SEs at the Statcast levels (fit seasons)", levels=sc),
                os.path.join(C.OUT, "sc_cells_v14.json"))
    C.log("reports written; cross-level and usage next")
    from . import v14_cross_level, v14_usage
    v14_cross_level.main()
    v14_usage.main()
    C.write_manifest("core3_outcome", [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE))
                                       if f.endswith(".parquet") and not any(str(y) in f for y in range(int(os.environ["V14_MAX_SEASON"]) + 1, 2027))],
                     seasons=dict(HS=list(hs_s), college=list(co_s), max=int(os.environ["V14_MAX_SEASON"])),
                     row_counts={}, seeds={"panel": C.SEED},
                     outputs=[os.path.join(C.OUT, f) for f in ("hs_outcome_v14.json", "college_outcome_v14.json",
                                                               "cross_level_v14.json", "usage_by_count_v14.json",
                                                               "sc_cells_v14.json")])
    C.log(f"core3 fit set {C.FITSET} done in {time.time() - t0:.0f} s")


def _any_task(x):
    kind, s = x
    if kind == "H":
        from .v14_hs_outcome import _task_saved
        return _task_saved(s)
    from .v14_college import _saved
    return _saved(s)


if __name__ == "__main__":
    if not os.environ.get("V14_FIT_OUT") or not os.environ.get("V14_MAX_SEASON"):
        sys.exit("set V14_FIT_OUT and V14_MAX_SEASON")
    if int(os.environ["V14_MAX_SEASON"]) >= 2025:
        sys.exit("job 6: no fit reads 2025 or later")
    run()
