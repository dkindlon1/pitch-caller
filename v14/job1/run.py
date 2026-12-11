"""V1.4 job 1: do pieces of pitching logic forecast HS pitch outcomes better than a pitcher + hitter table?
Measurement only: no engine code is changed or imported (the V1.3 reference is built in its own exported tree by
v13ref.py). HS seasons 2022 and 2023 only; 2026 is never opened. Choices: v14/REPORT_job1.md section 0.

    python -m v14.job1.run prep        # load + season assertion + features -> $PITCHIQ_DATA/fits/v14/job1/feat.parquet
    python -m v14.job1.run all         # base models, pieces, pass rule, C-all, reference, calibration -> results.json
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json
import sys
import time

import numpy as np
import pandas as pd
from scipy.optimize import minimize

from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, WORKERS, pool_map

OUT = os.path.join(DATA, "fits", "v14", "job1")
SEASONS = (2022, 2023)
SPLITS = {1: (2022, 2023), 2: (2023, 2022)}          # split: (fit season, scored season)
OUTC = ("ball", "hbp", "called", "whiff", "foul", "inplay")
BALL, HBP, CALLED, WHIFF, FOUL, INPLAY = range(6)
TYPES = ("missing", "Fastball", "Curveball", "Slider", "Change-Up", "other")
A_PSEUDO = 5.0
K_GRID = (10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000)
FOLD_SEED = 20261204
BOOT = 1000
BOOT_SEED = {1: 1001, 2: 1002}
LSF_K = 4.0
EPS = 1e-12
V13_P6 = os.environ.get("V13_P6", os.path.join(OUT, "v13_hs_P6.npy"))

# piece -> list of (feature column, outcome); "applies" mask column for the typical-shift SD (None = yes/no feature)
PIECES = {
    "p2": dict(name="2 Working today", feats=[("x2", BALL)], sd_mask="n2"),
    "p2d": dict(name="2 dummy: other types today", feats=[("x2d", BALL)], sd_mask="n2d"),
    "p3": dict(name="3 Same pitch twice", feats=[("x3", WHIFF)], sd_mask=None),
    "p4": dict(name="4 Back to the missed pitch", feats=[("x4", WHIFF)], sd_mask=None),
    "p4d": dict(name="4 dummy: missed a different type", feats=[("x4d", WHIFF)], sd_mask=None),
    "p5": dict(name="5 Times seen today", feats=[("x5", WHIFF), ("x5", INPLAY)], sd_mask="x5"),
    "p6": dict(name="6 Late on the fastball", feats=[("x6", WHIFF)], sd_mask=None),
    "p9": dict(name="9 Change-up speed gap", feats=[("x9", WHIFF)], sd_mask="m9", rows="velo_ok"),
}
TESTED = ("p2", "p3", "p4", "p5", "p6", "p9")
DUMMY_OF = {"p2": "p2d", "p4": "p4d"}


def log(m):
    print(f"[{time.strftime('%H:%M:%S')}] {m}", flush=True)


# ================================================================================================== data
def load_seasons():
    """open only the 2022 and 2023 files (the season filter happens before anything is read), then assert"""
    parts = [pd.read_parquet(os.path.join(CACHE, f"hs_{s}.parquet"),
                             columns=["season", "g", "pa", "pn", "ci", "o", "bi", "sd", "lt", "y", "kind", "velo",
                                      "pid", "bid"]) for s in SEASONS]
    d = pd.concat(parts, ignore_index=True)
    got = sorted(int(s) for s in d["season"].unique())
    assert got == [2022, 2023], got
    print(f"SEASON ASSERTION: seasons loaded = {got}; rows by season = "
          f"{d['season'].value_counts().sort_index().to_dict()}; assert set(season) == {{2022, 2023}}: OK")
    n = check_rows(d["season"], "job1 hs 2022-2023")
    print(f"guard_2026.check_rows: {n} rows checked, none from 2026 or later")
    return d


def features(d):
    """every feature uses earlier pitches only (cumulative counts minus the current pitch), within a game"""
    d = d.sort_values(["season", "g", "pa", "pn"], kind="stable").reset_index(drop=True)
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    d["t6"] = (d["kind"].astype(np.int64) + 1).clip(0, 5)          # 0 missing, 1 FB, 2 CB, 3 SL, 4 CH, 5 other
    y = d["y"].to_numpy()
    d["strike"] = np.isin(y, (CALLED, WHIFF, FOUL, INPLAY)).astype(np.int64)
    d["whf"] = (y == WHIFF).astype(np.int64)
    # pitcher, this type, earlier today (piece 2)
    g_pt = d.groupby(["game", "pid", "t6"], sort=False)
    d["n2"] = g_pt.cumcount()
    d["s2"] = g_pt["strike"].cumsum() - d["strike"]
    g_p = d.groupby(["game", "pid"], sort=False)
    d["n2d"] = g_p.cumcount() - d["n2"]
    d["s2d"] = (g_p["strike"].cumsum() - d["strike"]) - d["s2"]
    # hitter, earlier today (pieces 4, 5)
    g_ht = d.groupby(["game", "bid", "t6"], sort=False)
    d["x5"] = g_ht.cumcount().astype(float)
    w_same = g_ht["whf"].cumsum() - d["whf"]
    w_all = d.groupby(["game", "bid"], sort=False)["whf"].cumsum() - d["whf"]
    d["x4"] = (w_same > 0).astype(float)
    d["x4d"] = ((w_all - w_same) > 0).astype(float)
    # previous pitch in the at-bat (pieces 3, 6)
    same_ab = np.r_[False, (d["game"].to_numpy()[1:] == d["game"].to_numpy()[:-1])
                    & (d["pa"].to_numpy()[1:] == d["pa"].to_numpy()[:-1])]
    t6 = d["t6"].to_numpy()
    prev_t = np.r_[-1, t6[:-1]]
    prev_y = np.r_[-1, y[:-1]]
    d["x3"] = (same_ab & (prev_t == t6)).astype(float)
    late = same_ab & (prev_t == 1) & np.isin(prev_y, (WHIFF, FOUL))
    d["x6"] = (late & np.isin(t6, (2, 3, 4))).astype(float)
    # piece 9: his earlier fastballs today with a velocity
    v = d["velo"].to_numpy(dtype=float)
    fbv = np.where((t6 == 1) & ~np.isnan(v), v, 0.0)
    fbn = ((t6 == 1) & ~np.isnan(v)).astype(float)
    tmp = pd.DataFrame({"game": d["game"], "pid": d["pid"], "fbv": fbv, "fbn": fbn})
    gg = tmp.groupby(["game", "pid"], sort=False)
    cs = gg["fbv"].cumsum().to_numpy() - fbv
    cn = gg["fbn"].cumsum().to_numpy() - fbn
    d["velo_ok"] = ~np.isnan(v)
    d["m9"] = (t6 == 4) & ~np.isnan(v) & (cn > 0) & (d["pid"].to_numpy() != 0)
    d["gap9"] = np.where(d["m9"], cs / np.maximum(cn, 1) - v, 0.0)
    # nobody known -> no feature
    nop = d["pid"].to_numpy() == 0
    noh = d["bid"].to_numpy() == 0
    for c in ("n2", "s2", "n2d", "s2d"):
        d.loc[nop, c] = 0
    for c in ("x4", "x4d", "x5"):
        d.loc[noh, c] = 0.0
    return d.drop(columns=["whf"])


def prep():
    os.makedirs(OUT, exist_ok=True)
    d = features(load_seasons())
    print("OUTCOME COUNTS (six-way y, from hitter_data.harness.pitch_events via the cache):")
    print(pd.crosstab(d["season"], d["y"].map(dict(enumerate(OUTC)))).to_string())
    print("PITCH TYPES:")
    print(pd.crosstab(d["season"], d["t6"].map(dict(enumerate(TYPES)))).to_string())
    d.to_parquet(os.path.join(OUT, "feat.parquet"))
    log(f"features -> {OUT}/feat.parquet ({len(d)} rows)")


def load_feat(season):
    d = pd.read_parquet(os.path.join(OUT, "feat.parquet"), filters=[("season", "==", season)])
    assert set(d["season"].unique()) == {season}
    check_rows(d["season"], f"job1 feat {season}")
    return d.reset_index(drop=True)


# ================================================================================================== models
def count_cells(d):
    """pitches by count x type x outcome (12 x 6 x 6)"""
    ci, t, y = d["ci"].to_numpy(), d["t6"].to_numpy(), d["y"].to_numpy()
    cell = np.zeros((12, 6, 6))
    np.add.at(cell, (ci, t, y), 1.0)
    return cell


def count_mix(cell):
    """each count's outcome mix across every pitch type (unknown included), one pseudo-pitch per outcome: 12 x 6.
    fit_A's prior; job 10n (contract revision 24) also writes it to the bundle as base_pooled."""
    cnt = cell.sum(1)                                   # 12 x 6 outcomes
    return (cnt + 1.0) / (cnt.sum(1, keepdims=True) + 6.0)


def fit_A(d):
    cell = count_cells(d)
    q = count_mix(cell)
    return (cell + A_PSEUDO * q[:, None, :]) / (cell.sum(2, keepdims=True) + A_PSEUDO)


def pred_A(A, d):
    return A[d["ci"].to_numpy(), d["t6"].to_numpy()]


def person_stats(A, d):
    """O, E, n per (pitcher, type) and per hitter on the rows d"""
    pa = pred_A(A, d)
    y = d["y"].to_numpy()
    oh = np.zeros((len(d), 6))
    oh[np.arange(len(d)), y] = 1.0
    out = {}
    for who, key in (("p", d["pid"].to_numpy(np.int64) * 8 + d["t6"].to_numpy()), ("h", d["bid"].to_numpy(np.int64))):
        ok = (d["pid"].to_numpy() != 0) if who == "p" else (d["bid"].to_numpy() != 0)
        u, inv = np.unique(key[ok], return_inverse=True)
        O = np.zeros((len(u), 6)); E = np.zeros((len(u), 6))
        np.add.at(O, inv, oh[ok]); np.add.at(E, inv, pa[ok])
        out[who] = (u, O, E, np.bincount(inv, minlength=len(u)).astype(float))
    out["pids"] = np.unique(d["pid"].to_numpy()[d["pid"].to_numpy() != 0])
    out["bids"] = np.unique(d["bid"].to_numpy()[d["bid"].to_numpy() != 0])
    return out


def lookup(stats, key):
    u, O, E, n = stats
    i = np.searchsorted(u, key).clip(0, max(len(u) - 1, 0))
    hit = (len(u) > 0) & (u[i] == key) if len(u) else np.zeros(len(key), bool)
    Ok = np.where(hit[:, None], O[i], 0.0); Ek = np.where(hit[:, None], E[i], 1.0); nk = np.where(hit, n[i], 0.0)
    return Ok, Ek, nk


def ratios(st, d, k):
    """rho_p, rho_h (rows x 6) for outcome-wise k (6,)"""
    kp = d["pid"].to_numpy(np.int64) * 8 + d["t6"].to_numpy()
    kh = d["bid"].to_numpy(np.int64)
    Op, Ep, np_ = lookup(st["p"], kp)
    Oh, Eh, nh = lookup(st["h"], kh)
    np_ = np.where(d["pid"].to_numpy() == 0, 0.0, np_)
    nh = np.where(d["bid"].to_numpy() == 0, 0.0, nh)
    wp = np_[:, None] / (np_[:, None] + k[None, :])
    wh = nh[:, None] / (nh[:, None] + k[None, :])
    rp = 1.0 + wp * (Op / Ep - 1.0)
    rh = 1.0 + wh * (Oh / Eh - 1.0)
    return rp, rh


def pred_B(A, st, d, k):
    rp, rh = ratios(st, d, k)
    raw = pred_A(A, d) * rp * rh
    return raw / raw.sum(1, keepdims=True)


def folds(d):
    g = np.unique(d["game"].to_numpy())
    rng = np.random.default_rng(FOLD_SEED + int(d["season"].iloc[0]))
    perm = rng.permutation(len(g))
    f = np.zeros(len(g), np.int64); f[perm[len(g) // 2:]] = 1
    return f[np.searchsorted(g, d["game"].to_numpy())]


def fit_k_and_crossfit(dF):
    """k per outcome by two-fold cross-fitting on the fit season; returns k and out-of-fold B chances"""
    fo = folds(dF)
    y = dF["y"].to_numpy()
    loss = np.zeros((len(K_GRID), 6))
    parts = []
    for f in (0, 1):
        est, ev = dF[fo != f], dF[fo == f]
        A = fit_A(est)
        st = person_stats(A, est)
        parts.append((ev.index.to_numpy(), A, st, ev))
        pa = pred_A(A, ev)
        ye = ev["y"].to_numpy()
        for gi, kk in enumerate(K_GRID):
            rp, rh = ratios(st, ev, np.full(6, float(kk)))
            raw = np.clip(pa * rp * rh, 1e-6, 0.999)
            for o in range(6):
                hit = ye == o
                loss[gi, o] += -(np.log(raw[hit, o]).sum() + np.log(1 - raw[~hit, o]).sum())
    k = np.array([K_GRID[i] for i in loss.argmin(0)], dtype=float)
    Bcf = np.zeros((len(dF), 6))
    for idx, A, st, ev in parts:
        Bcf[idx] = pred_B(A, st, ev, k)
    return k, Bcf, loss, fo


# ================================================================================================== pieces
def piece_x(dF, dS):
    """season-dependent features (piece 2 and its dummy use fit-season strike rates; piece 9 centring)"""
    m_t = np.array([dF["strike"].to_numpy()[dF["t6"].to_numpy() == t].mean() for t in range(6)])
    m_not = np.array([dF["strike"].to_numpy()[dF["t6"].to_numpy() != t].mean() for t in range(6)])
    c9 = dF["gap9"].to_numpy()[dF["m9"].to_numpy()].mean()
    lg = lambda r: np.log(r / (1 - r))
    for d in (dF, dS):
        t = d["t6"].to_numpy()
        mt, mn = m_t[t], m_not[t]
        d["x2"] = np.where(d["n2"] > 0, lg((d["s2"] + LSF_K * mt) / (d["n2"] + LSF_K)) - lg(mt), 0.0)
        d["x2d"] = np.where(d["n2d"] > 0, lg((d["s2d"] + LSF_K * mn) / (d["n2d"] + LSF_K)) - lg(mn), 0.0)
        d["x9"] = np.where(d["m9"], d["gap9"] - c9, 0.0)
    return dict(m_t=m_t.tolist(), m_not=m_not.tolist(), c9=float(c9))


def shifted(P, X, outs, beta):
    """add beta_j * x_j to logit of outcome outs[j]; rescale to sum 1"""
    Q = P.copy()
    delta = np.zeros_like(P)
    for j, o in enumerate(outs):
        delta[:, o] += beta[j] * X[:, j]
    for o in set(outs):
        p = np.clip(P[:, o], EPS, 1 - 1e-9)
        z = np.log(p / (1 - p)) + delta[:, o]
        Q[:, o] = 1 / (1 + np.exp(-z))
    return Q / Q.sum(1, keepdims=True)


def nll(P, y):
    return -np.log(np.maximum(P[np.arange(len(y)), y], EPS))


def fit_beta(P, X, outs, y):
    f = lambda b: nll(shifted(P, X, outs, b), y).mean()
    r = minimize(f, np.zeros(len(outs)), method="L-BFGS-B", bounds=[(-5, 5)] * len(outs),
                 options=dict(ftol=1e-13, gtol=1e-9))
    return r.x


def typical_pp(beta, dx, p):
    s = 1 / (1 + np.exp(-(np.log(p / (1 - p)) + beta * dx)))
    return 100 * (s / (s + 1 - p) - p)


# ================================================================================================== bootstrap
def boot_weights(split, n_games):
    rng = np.random.default_rng(BOOT_SEED[split])
    return rng.multinomial(n_games, np.full(n_games, 1.0 / n_games), size=BOOT).astype(np.float64)   # BOOT x G


def boot_diff(split, game_idx, n_games, diff, mask=None):
    W = boot_weights(split, n_games)
    m = np.ones(len(diff), bool) if mask is None else mask
    tot = np.bincount(game_idx[m], weights=diff[m], minlength=n_games)
    cnt = np.bincount(game_idx[m], minlength=n_games).astype(float)
    draws = (W @ tot) / (W @ cnt)
    return dict(mean=float(diff[m].mean()), lo90=float(np.percentile(draws, 5)), hi90=float(np.percentile(draws, 95)),
                se=float(draws.std(ddof=1)))


# ================================================================================================== tasks
def split_paths(split):
    return os.path.join(OUT, f"split{split}_base.npz"), os.path.join(OUT, f"split{split}_base.json")


def task_base(split):
    """A, k, B on the scored season; cross-fitted B on the fit season"""
    fs, ss = SPLITS[split]
    dF, dS = load_feat(fs), load_feat(ss)
    A = fit_A(dF)
    k, Bcf, kloss, fo = fit_k_and_crossfit(dF)
    st = person_stats(A, dF)
    PA_S, PB_S = pred_A(A, dS), pred_B(A, st, dS, k)
    pnew = ~np.isin(dS["pid"].to_numpy(), st["pids"])
    hnew = ~np.isin(dS["bid"].to_numpy(), st["bids"])
    np.savez(split_paths(split)[0], A=A, PA_S=PA_S, PB_S=PB_S, Bcf=Bcf, pnew=pnew, hnew=hnew)
    meta = dict(split=split, fit=fs, scored=ss, k=dict(zip(OUTC, k.tolist())),
                k_loss={OUTC[o]: dict(zip(map(str, K_GRID), kloss[:, o].tolist())) for o in range(6)},
                n_fit=len(dF), n_scored=len(dS))
    json.dump(meta, open(split_paths(split)[1], "w"), indent=1)
    return split, meta


def task_piece(spec):
    split, pc, outs_override = spec
    fs, ss = SPLITS[split]
    dF, dS = load_feat(fs), load_feat(ss)
    pinfo = piece_x(dF, dS)
    z = np.load(split_paths(split)[0])
    if pc == "call":
        feats = outs_override
        rows_col = None
    else:
        feats = PIECES[pc]["feats"]
        rows_col = PIECES[pc].get("rows")
    cols = [f for f, _ in feats]
    outs = [o for _, o in feats]
    mF = dF[rows_col].to_numpy(bool) if rows_col else np.ones(len(dF), bool)
    mS = dS[rows_col].to_numpy(bool) if rows_col else np.ones(len(dS), bool)
    XF = dF[cols].to_numpy(float)
    XS = dS[cols].to_numpy(float)
    yF, yS = dF["y"].to_numpy(), dS["y"].to_numpy()
    beta = fit_beta(z["Bcf"][mF], XF[mF], outs, yF[mF])
    PS = shifted(z["PB_S"], XS, outs, beta)
    loss = nll(PS, yS)
    lossB = nll(z["PB_S"], yS)
    games = np.unique(dS["game"].to_numpy())
    gi = np.searchsorted(games, dS["game"].to_numpy())
    res = dict(split=split, piece=pc, feats=[[c, OUTC[o]] for c, o in feats], beta=beta.tolist(), rows=int(mS.sum()),
               ll_piece=float(loss[mS].mean()), ll_B=float(lossB[mS].mean()),
               diff_vs_B=boot_diff(split, gi, len(games), loss - lossB, mS), info=pinfo)
    # typical shift (percentage points) at the fit season's overall rate of each targeted outcome
    pp = []
    for j, (c, o) in enumerate(feats):
        p = float((yF == o).mean())
        if pc == "call":
            msk = PIECES_SD.get(c)
        else:
            msk = PIECES[pc]["sd_mask"]
        if msk is None:
            dx = 1.0
        else:
            sel = dF[msk].to_numpy() > 0 if msk in ("n2", "n2d", "x5") else dF[msk].to_numpy(bool)
            dx = float(dF[c].to_numpy()[sel].std())
        pp.append(dict(outcome=OUTC[o], rate=p, dx=dx, pp=float(typical_pp(beta[j], dx, p))))
    res["typical"] = pp
    if pc == "call":
        res["calibration"] = calibration(PS, yS)
    np.save(os.path.join(OUT, f"loss_s{split}_{pc}.npy"), loss)
    return res


PIECES_SD = {"x2": "n2", "x2d": "n2d", "x3": None, "x4": None, "x4d": None, "x5": "x5", "x6": None, "x9": "m9"}


def calibration(P, y):
    edges = np.r_[0, np.arange(0.05, 1.0, 0.1), 1.0001]
    labels = ["0%"] + [f"{int(round(100 * (a + 0.05)))}%" for a in edges[1:-1]]
    out = {}
    for o in range(6):
        b = np.digitize(P[:, o], edges) - 1
        hit = (y == o).astype(float)
        rows = []
        for i, lab in enumerate(labels):
            m = b == i
            if m.sum():
                rows.append([lab, int(m.sum()), float(P[m, o].mean()), float(hit[m].mean())])
        out[OUTC[o]] = rows
    return out


def task_ref_and_base_scores(split):
    """A vs B (all rows and by absent group), V1.3 reference, calibration for A, B, V1.3"""
    fs, ss = SPLITS[split]
    dS = load_feat(ss)
    z = np.load(split_paths(split)[0])
    y = dS["y"].to_numpy()
    games = np.unique(dS["game"].to_numpy())
    gi = np.searchsorted(games, dS["game"].to_numpy())
    lA, lB = nll(z["PA_S"], y), nll(z["PB_S"], y)
    pnew, hnew = z["pnew"], z["hnew"]
    groups = {"all": np.ones(len(y), bool), "pitcher and hitter both in fit season": ~pnew & ~hnew,
              "pitcher new, hitter known": pnew & ~hnew, "pitcher known, hitter new": ~pnew & hnew,
              "both new": pnew & hnew}
    res = dict(split=split, n=len(y), n_games=len(games), groups={})
    for gname, m in groups.items():
        res["groups"][gname] = dict(n=int(m.sum()), ll_A=float(lA[m].mean()), ll_B=float(lB[m].mean()),
                                    B_minus_A=boot_diff(split, gi, len(games), lB - lA, m))
    # piece 9 rows for B
    mv = dS["velo_ok"].to_numpy(bool)
    res["velo_rows"] = dict(n=int(mv.sum()), ll_A=float(lA[mv].mean()), ll_B=float(lB[mv].mean()))
    cal = dict(A=calibration(z["PA_S"], y), B=calibration(z["PB_S"], y))
    if os.path.exists(V13_P6):
        P6 = np.load(V13_P6)
        P = P6[dS["ci"].to_numpy(), dS["o"].to_numpy(), dS["bi"].to_numpy(), dS["sd"].to_numpy(), dS["lt"].to_numpy()]
        P = P / P.sum(1, keepdims=True)
        lR = nll(P, y)
        res["v13"] = dict(ll=float(lR.mean()), minus_A=boot_diff(split, gi, len(games), lR - lA),
                          minus_B=boot_diff(split, gi, len(games), lR - lB))
        cal["V1.3 (may have seen these seasons)"] = calibration(P, y)
    res["calibration"] = cal
    np.save(os.path.join(OUT, f"loss_s{split}_A.npy"), lA)
    np.save(os.path.join(OUT, f"loss_s{split}_B.npy"), lB)
    return res


def dummy_compare(split, pc, dm):
    dS = load_feat(SPLITS[split][1])
    games = np.unique(dS["game"].to_numpy())
    gi = np.searchsorted(games, dS["game"].to_numpy())
    a = np.load(os.path.join(OUT, f"loss_s{split}_{pc}.npy"))
    b = np.load(os.path.join(OUT, f"loss_s{split}_{dm}.npy"))
    return boot_diff(split, gi, len(games), a - b)


def passes(pc, R):
    """the pre-written pass rule; R[split][piece] = task_piece result"""
    why = []
    r1, r2 = R[1][pc], R[2][pc]
    for s, r in ((1, r1), (2, r2)):
        d = r["diff_vs_B"]
        if not (d["mean"] < 0 and d["hi90"] < 0):
            why.append(f"rule 1 fails in split {s} (diff {d['mean']:+.6f}, 90% [{d['lo90']:+.6f}, {d['hi90']:+.6f}])")
    for j in range(len(r1["beta"])):
        b1, b2 = r1["beta"][j], r2["beta"][j]
        out = r1["feats"][j][1]
        if np.sign(b1) != np.sign(b2) or min(abs(b1), abs(b2)) < 0.5 * max(abs(b1), abs(b2)):
            why.append(f"rule 2 fails ({out}: beta {b1:+.4f} vs {b2:+.4f})")
        for s, r in ((1, r1), (2, r2)):
            if abs(r["typical"][j]["pp"]) < 1.0:
                why.append(f"rule 3 fails in split {s} ({out}: {r['typical'][j]['pp']:+.2f} pp)")
    if pc in DUMMY_OF:
        for s in (1, 2):
            dm = R[s][DUMMY_OF[pc]]
            if not R[s][pc]["ll_piece"] < dm["ll_piece"]:
                why.append(f"rule 4 fails in split {s} (piece {R[s][pc]['ll_piece']:.6f} vs dummy {dm['ll_piece']:.6f})")
    return (len(why) == 0), why


def run_all():
    t0 = time.time()
    log(f"workers {WORKERS}")
    base = dict(pool_map(task_base, [1, 2], workers=2))
    log(f"base done: k = {base[1]['k']} / {base[2]['k']}")
    specs = [(s, pc, None) for s in (1, 2) for pc in PIECES]
    jobs = [("ref", s) for s in (1, 2)] + [("piece", sp) for sp in specs]
    out = pool_map(_dispatch, jobs, workers=min(WORKERS, len(jobs)))
    ref = {r["split"]: r for kind, r in out if kind == "ref"}
    R = {1: {}, 2: {}}
    for kind, r in out:
        if kind == "piece":
            R[r["split"]][r["piece"]] = r
    log("pieces done")
    dummy = {pc: {s: dummy_compare(s, pc, dm) for s in (1, 2)} for pc, dm in DUMMY_OF.items()}
    verdict = {pc: passes(pc, R) for pc in TESTED}
    passed = [pc for pc in TESTED if verdict[pc][0]]
    log(f"passed: {passed}")
    call = {}
    if passed:
        feats = [f for pc in passed for f in PIECES[pc]["feats"]]
        cs = pool_map(task_piece, [(s, "call", feats) for s in (1, 2)], workers=2)
        call = {r["split"]: r for r in cs}
    res = dict(base=base, ref=ref, pieces=R, dummy_vs_piece=dummy,
               verdict={pc: dict(passed=v[0], why=v[1]) for pc, v in verdict.items()}, passed=passed, c_all=call,
               seconds=time.time() - t0)
    json.dump(res, open(os.path.join(OUT, "results.json"), "w"), indent=1, default=float)
    log(f"results -> {OUT}/results.json ({time.time() - t0:.0f} s)")
    return res


def _dispatch(job):
    kind, arg = job
    if kind == "ref":
        return kind, task_ref_and_base_scores(arg)
    return kind, task_piece(arg)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "all"
    if cmd == "prep":
        prep()
    elif cmd == "all":
        run_all()
    else:
        raise SystemExit(__doc__)
