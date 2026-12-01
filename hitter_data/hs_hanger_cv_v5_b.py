"""Plan v5 B: the hanger from MiLB Statcast (Single-A; Triple-A as the check). 2026 is never read.
Run with $HS_HANGER_CV_OUT/env.sh sourced:
  python -m hitter_data.hs_hanger_cv_v5_b data     # B1: fresh cache (sorted, deduped), season coverage, truncated days
  python -m hitter_data.hs_hanger_cv_v5_b power    # B5: MDE of the difference term from the regressor's distribution
  python -m hitter_data.hs_hanger_cv_v5_b fit [--boot 1000]   # B4 / B6: fit 2023-24, score 2025, LOSO, Triple-A trend

Definitions (B2-B4; choices the plan leaves open are stated here and in the report):
- heart = zone_defs.bands_from_location == "heart"; class FB = four-seam / sinker / cutter, OS = the rest of
  zone_defs.PITCH_PROFILE; unmapped pitch types are dropped. hard = launch_speed >= 95 (zone_defs.HARD_EV).
- wild_today: the engine's definition (LAND_K, LAND_GAIN, LAND_MAX, LAND_SHARP_MAX) on the data, from his earlier
  pitches of that kind group (FB / CB / SL / CH) in this game, vs his expectation from a PRIOR-games-only normal (all
  earlier games at this level in the pull, 2021 on for Single-A; shrunk with 50 pseudo-pitches) times the level's
  strike rate at that count and kind group. A strike = anything but a ball / blocked ball / HBP / pitchout.
- The one deciding regressor: x = 1[wt > 0] min(1, wt / HANGER_GATE_FULL).
- Model: logit P(hard | ball in play) = FE[count group x kind group x heart] + FE[times through the order 1/2/3/4+]
  + b_FBh x.FB.heart + b_OSh x.OS.heart + b_FBo x.FB.offheart + b_OSo x.OS.offheart + u_pitcher-season + v_batter-season,
  u, v Gaussian random effects (variances by Laplace / EM on the penalised IRLS fit). The difference term
  delta = b_OSh - b_FBh ("off-speed x heart x reg beyond fastball x heart x reg"). The engine's gate needs delta > 0.
- Power (B5): SE of delta from the expected information at the null (p0 = 0.35 a priori, fixed effects only), on the
  2023-24 Single-A design. MDE = 2.8 SE; > 0.5 logit -> NOT IDENTIFIABLE.
- Held-out gain (B6): 2025 mean log-likelihood per ball in play, model with the four x terms minus the same model without
  them (both fit 2023-24; new pitcher / batter seasons at RE 0), game-cluster bootstrap SE (B = 1000).
"""
import glob
import gzip
import json
import os
import sys
import time

import numpy as np

from . import DATA, assert_not_heldout
from . import zone_defs as Z

OUT = os.path.join(os.environ["HS_HANGER_CV_OUT"], "b")
SAV = os.path.join(DATA, "statcast")
API = os.path.join(DATA, "statsapi")
LEVEL_SEASONS = {"A": (2021, 2022, 2023, 2024, 2025), "AAA": (2023, 2024, 2025)}
COLS = ["game_pk", "game_date", "at_bat_number", "pitch_number", "pitch_type", "pitcher", "batter", "balls", "strikes",
        "plate_x", "plate_z", "sz_top", "sz_bot", "description", "events", "launch_speed", "bb_type", "n_thruorder_pitcher",
        "game_type", "game_year"]
ROW_CAPS = (25000, 40000)
BALLS = {"ball", "blocked_ball", "hit_by_pitch", "pitchout", "intent_ball", "automatic_ball"}
KGROUP = {"FB": 0, "SI": 0, "FC": 0, "CB": 1, "SL": 2, "SW": 2, "CH": 3, "SP": 3}
P0 = 0.35
B_SEED = 20261130


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, indent=1, default=lambda o: o.item() if isinstance(o, np.generic) else (o.tolist() if isinstance(o, np.ndarray) else str(o)))
    os.replace(tmp, path)


# --------------------------------------------------------------------------- B1 data
def read_season(lv, y):
    import pandas as pd
    assert_not_heldout(y)
    files = sorted(glob.glob(os.path.join(SAV, lv, str(y), "*.csv.gz")))
    parts, days = [], []
    for f in files:
        d = pd.read_csv(f, usecols=lambda c: c.lstrip("﻿") in COLS, low_memory=False)
        d.columns = [c.lstrip("﻿") for c in d.columns]
        days.append((os.path.basename(f)[:10], len(d)))
        parts.append(d)
    df = pd.concat(parts, ignore_index=True)
    return df, days


def schedule_games(lv, y):
    import pandas as pd
    files = sorted(glob.glob(os.path.join(API, lv, f"pitches_{y}_*.csv.gz")))
    s = set()
    for f in files:
        s.update(pd.read_csv(f, usecols=["game_pk"])["game_pk"].unique().tolist())
    return s


def cmd_data():
    import pandas as pd
    os.makedirs(os.path.join(OUT, "cache"), exist_ok=True)
    rep = {}
    for lv, ys in LEVEL_SEASONS.items():
        for y in ys:
            df, days = read_season(lv, y)
            n_raw = len(df)
            df = df[df["game_type"].fillna("R") == "R"]
            df = df.sort_values(["game_pk", "at_bat_number", "pitch_number"], kind="stable")
            dup = df.duplicated(["game_pk", "at_bat_number", "pitch_number"], keep="first")
            df = df[~dup]
            trunc = [d for d, n in days if any(n >= c - 1 for c in ROW_CAPS)]
            if trunc:
                df = df[~df["game_date"].isin(trunc)]
            sched = schedule_games(lv, y)
            games = set(df["game_pk"].unique().tolist())
            loc = df["plate_x"].notna() & df["plate_z"].notna()
            szok = df["sz_top"].notna() & df["sz_bot"].notna()
            bip = df["description"].isin(Z.IN_PLAY)
            ev = df["launch_speed"].notna()
            r = dict(level=lv, season=y, rows_raw=n_raw, rows=int(len(df)), dup_dropped=int(dup.sum()), truncated_days=trunc,
                     max_rows_day=max(n for _, n in days) if days else 0, days=len(days), games=len(games),
                     schedule_games=len(sched), game_coverage=len(games & sched) / max(len(sched), 1),
                     location_coverage=float(loc.mean()), sz_coverage=float(szok.mean()), bip=int(bip.sum()),
                     launch_speed_coverage_bip=float(ev[bip].mean()) if bip.any() else 0.0)
            r["qualifies"] = bool(r["game_coverage"] >= 0.90 and r["location_coverage"] >= 0.80)
            df = df[szok]
            df.to_parquet(os.path.join(OUT, "cache", f"{lv}_{y}.parquet"), index=False)
            rep[f"{lv}_{y}"] = r
            print(f"  {lv} {y}: {json.dumps(r)}", flush=True)
    write_json(os.path.join(OUT, "data_report.json"), rep)
    if not any(v["qualifies"] for k, v in rep.items() if k.startswith("A_") and int(k[2:]) in (2023, 2024, 2025)):
        raise SystemExit("B1: no Single-A season 2023-25 qualifies; stopping")


# --------------------------------------------------------------------------- per-pitch prep
def prep(lv):
    """all seasons of a level, chronological: per pitch arrays incl. wild_today and the regressor; then BIP rows"""
    import pandas as pd
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    import engine as e
    dfs = []
    for y in LEVEL_SEASONS[lv]:
        p = os.path.join(OUT, "cache", f"{lv}_{y}.parquet")
        dfs.append(pd.read_parquet(p))
    df = pd.concat(dfs, ignore_index=True)
    df = df[df["pitch_type"].isin(list(Z.PITCH_PROFILE)) & ~df["description"].isin(Z.DROP)]
    df["date"] = pd.to_datetime(df["game_date"])
    df = df.sort_values(["date", "game_pk", "at_bat_number", "pitch_number"], kind="stable").reset_index(drop=True)
    n = len(df)
    prof = df["pitch_type"].map(Z.PITCH_PROFILE).to_numpy()
    kg = np.array([KGROUP[x] for x in prof])
    os_ = np.array([Z.pclass(x) == "OS" for x in prof])
    b = df["balls"].to_numpy().astype(int).clip(0, 3)
    s = df["strikes"].to_numpy().astype(int).clip(0, 2)
    ci = s * 4 + b
    strike = (~df["description"].isin(BALLS)).to_numpy().astype(float)
    pid = df["pitcher"].to_numpy().astype(np.int64)
    gpk = df["game_pk"].to_numpy().astype(np.int64)
    season = df["date"].dt.year.to_numpy()
    # expected strike chance: the level's rate at count x kind group, shifted by his prior-games rate
    base = np.zeros((12, 4))
    for k in range(4):
        for c in range(12):
            m = (kg == k) & (ci == c)
            base[c, k] = (strike[m].sum() + 1) / (m.sum() + 2)
    lev = np.array([strike[kg == k].mean() for k in range(4)])
    lg = lambda x: np.log(x / (1 - x))
    wt = np.zeros(n)
    prior, run, cur = {}, {}, None
    def commit():
        for key, (st_, ex_, m_) in run.items():
            a = prior.setdefault(key, [0.0, 0.0])
            a[0] += st_
            a[1] += m_
    for i in range(n):
        if gpk[i] != cur:
            commit()
            run, cur = {}, gpk[i]
        key = (pid[i], kg[i])
        pr = prior.get(key, (0.0, 0.0))
        r_p = (pr[0] + 50.0 * lev[kg[i]]) / (pr[1] + 50.0)
        ex = 1 / (1 + np.exp(-(lg(base[ci[i], kg[i]]) + lg(r_p) - lg(lev[kg[i]]))))
        st, e_, m = run.get(key, (0.0, 0.0, 0))
        if m:
            est = (st - e_) / (e.LAND_K + m)
            wt[i] = max(-e.LAND_SHARP_MAX, min(e.LAND_MAX, -e.LAND_GAIN * est))
        run[key] = (st + strike[i], e_ + ex, m + 1)
    x = np.where(wt > 0, np.minimum(1.0, wt / e.HANGER_GATE_FULL), 0.0)
    band, _ = Z.bands_from_location(df["plate_x"].to_numpy(), df["plate_z"].to_numpy(), df["sz_top"].to_numpy(),
                                    df["sz_bot"].to_numpy())
    heart = band == "heart"
    inzone_x = np.where(np.isin(band, ("heart", "edge")), x, 0.0)
    bip = df["description"].isin(Z.IN_PLAY).to_numpy()
    ls = df["launch_speed"].to_numpy()
    hard = np.where(np.isnan(ls), np.nan, (ls >= Z.HARD_EV).astype(float))
    ev_hard = df["events"].isin(["double", "triple", "home_run"]).to_numpy().astype(float)
    tto = np.clip(df["n_thruorder_pitcher"].fillna(1).to_numpy().astype(int), 1, 4) - 1
    cg = np.array([Z.COUNT_GROUPS.index(Z.count_group(bb, ss)) for bb, ss in zip(b, s)])
    bat = df["batter"].to_numpy().astype(np.int64)
    R = dict(season=season, gpk=gpk, pid=pid, bat=bat, kg=kg, os=os_, heart=heart, x=x, xz=inzone_x, wt=wt, cg=cg,
             tto=tto, hard=hard, ev_hard=ev_hard)
    m = bip
    return {k: v[m] for k, v in R.items()}, dict(n_pitches=n, n_bip=int(m.sum()), x_pos_share=float((x > 0).mean()))


# --------------------------------------------------------------------------- design and GLMM
def design(R, hanger=True, xkey="x"):
    """fixed-effect design (dense) and the random-effect index arrays"""
    n = len(R["cg"])
    fe = R["cg"] * 8 + R["kg"] * 2 + R["heart"].astype(int)            # 5 x 4 x 2 = 40 cells
    cols = [np.eye(40)[fe]]
    tto = np.zeros((n, 3))
    for j in range(1, 4):
        tto[:, j - 1] = R["tto"] == j
    cols.append(tto)
    names = [f"fe{j}" for j in range(40)] + ["tto2", "tto3", "tto4"]
    if hanger:
        x, os_, h = R[xkey], R["os"], R["heart"]
        cols.append(np.stack([x * (~os_) * h, x * os_ * h, x * (~os_) * (~h), x * os_ * (~h)], axis=1))
        names += ["x_FB_heart", "x_OS_heart", "x_FB_off", "x_OS_off"]
    X = np.concatenate(cols, axis=1)
    keep = X.std(axis=0) > 0
    keep[:40] = X[:, :40].sum(axis=0) > 0
    return X[:, keep], [nm for nm, k in zip(names, keep) if k]


def re_index(R):
    ps = R["pid"] * 10000 + R["season"]
    bs = R["bat"] * 10000 + R["season"]
    up, pinv = np.unique(ps, return_inverse=True)
    ub, binv = np.unique(bs, return_inverse=True)
    return pinv, binv, len(up), len(ub)


def glmm(X, y, pinv, binv, npi, nbi, iters=60, outer=12):
    """logit GLMM with two crossed Gaussian random effects by penalised IRLS (Laplace); variances by EM updates.
    Returns beta, cov(beta) (from the joint penalised information), variances, u, v."""
    import scipy.sparse as sp
    import scipy.sparse.linalg as spl
    n, p = X.shape
    Zp = sp.csr_matrix((np.ones(n), (np.arange(n), pinv)), shape=(n, npi))
    Zb = sp.csr_matrix((np.ones(n), (np.arange(n), binv)), shape=(n, nbi))
    M = sp.hstack([sp.csr_matrix(X), Zp, Zb]).tocsr()
    q = npi + nbi
    th = np.zeros(p + q)
    s2p, s2b = 0.05, 0.05
    for o in range(outer):
        for it in range(iters):
            eta = M @ th
            mu = 1 / (1 + np.exp(-eta))
            w = np.maximum(mu * (1 - mu), 1e-9)
            pen = np.r_[np.full(p, 1e-8), np.full(npi, 1 / s2p), np.full(nbi, 1 / s2b)]
            A = (M.T @ sp.diags(w) @ M + sp.diags(pen)).tocsc()
            g = M.T @ (y - mu) - pen * th
            step = spl.spsolve(A, g)
            th = th + step
            if np.max(np.abs(step)) < 1e-8:
                break
        # EM variance updates with the posterior variances (diagonal of A^-1 for the RE blocks, by sparse solves in chunks)
        Ainv_diag = _diag_inv(A, p, q)
        u, v = th[p:p + npi], th[p + npi:]
        s2p_new = (u @ u + Ainv_diag[:npi].sum()) / npi
        s2b_new = (v @ v + Ainv_diag[npi:].sum()) / nbi
        conv = abs(s2p_new - s2p) < 1e-4 and abs(s2b_new - s2b) < 1e-4
        s2p, s2b = max(s2p_new, 1e-6), max(s2b_new, 1e-6)
        if conv:
            break
    # final information and the fixed-effect covariance (Schur complement through the full penalised inverse)
    eta = M @ th
    mu = 1 / (1 + np.exp(-eta))
    w = np.maximum(mu * (1 - mu), 1e-9)
    pen = np.r_[np.full(p, 1e-8), np.full(npi, 1 / s2p), np.full(nbi, 1 / s2b)]
    A = (M.T @ sp.diags(w) @ M + sp.diags(pen)).tocsc()
    lu = spl.splu(A)
    E = np.zeros((p + q, p))
    E[:p, :p] = np.eye(p)
    cov = lu.solve(E)[:p, :]
    return dict(beta=th[:p], cov=cov, s2p=s2p, s2b=s2b, u=th[p:p + npi], v=th[p + npi:])


def _diag_inv(A, p, q, chunk=400):
    import scipy.sparse.linalg as spl
    lu = spl.splu(A)
    out = np.zeros(q)
    N = A.shape[0]
    for s in range(0, q, chunk):
        idx = np.arange(p + s, min(p + q, p + s + chunk))
        E = np.zeros((N, len(idx)))
        E[idx, np.arange(len(idx))] = 1.0
        out[s:s + len(idx)] = lu.solve(E)[idx, np.arange(len(idx))]
    return out


def delta_of(fit, names):
    i, j = names.index("x_OS_heart"), names.index("x_FB_heart")
    c = np.zeros(len(names))
    c[i], c[j] = 1.0, -1.0
    return float(c @ fit["beta"]), float(np.sqrt(c @ fit["cov"] @ c))


# --------------------------------------------------------------------------- commands
def cmd_power():
    """B5: from the regressor's distribution only (no outcome): expected information at p0 = 0.35"""
    rep = {}
    for lv, seasons in (("A", (2023, 2024)), ("AAA", (2023, 2024))):
        R, info = prep(lv)
        m = np.isin(R["season"], seasons)
        Rm = {k: v[m] for k, v in R.items()}
        X, names = design(Rm)
        I = X.T @ (X * (P0 * (1 - P0)))
        cov = np.linalg.pinv(I)
        i, j = names.index("x_OS_heart"), names.index("x_FB_heart")
        c = np.zeros(len(names))
        c[i], c[j] = 1, -1
        se = float(np.sqrt(c @ cov @ c))
        rep[lv] = dict(seasons=seasons, n_bip=int(m.sum()), se_delta=se, mde=2.8 * se, identifiable=bool(2.8 * se <= 0.5),
                       x_pos_share_bip=float((Rm["x"] > 0).mean()),
                       os_heart_xpos=int(((Rm["x"] > 0) & Rm["os"] & Rm["heart"]).sum()),
                       fb_heart_xpos=int(((Rm["x"] > 0) & ~Rm["os"] & Rm["heart"]).sum()), prep=info)
        print(f"  power {lv}: {json.dumps(rep[lv])}", flush=True)
    rep["A_minus_AAA"] = dict(se=float(np.hypot(rep["A"]["se_delta"], rep["AAA"]["se_delta"])))
    rep["A_minus_AAA"]["mde"] = 2.8 * rep["A_minus_AAA"]["se"]
    rep["A_minus_AAA"]["identifiable"] = bool(rep["A_minus_AAA"]["mde"] <= 0.5)
    write_json(os.path.join(OUT, "power.json"), rep)
    print(f"B5: Single-A MDE {rep['A']['mde']:.3f} -> {'identifiable' if rep['A']['identifiable'] else 'NOT IDENTIFIABLE'}; "
          f"Triple-A - Single-A MDE {rep['A_minus_AAA']['mde']:.3f}", flush=True)
    return rep


def loglik(X, beta, y):
    eta = X @ beta
    return y * eta - np.logaddexp(0, eta)


def fit_score(R, fit_seasons, score_season, hard_key="hard", xkey="x", B=1000):
    m_fit = np.isin(R["season"], fit_seasons) & ~np.isnan(R[hard_key])
    m_sc = (R["season"] == score_season) & ~np.isnan(R[hard_key])
    Rf = {k: v[m_fit] for k, v in R.items()}
    Rs = {k: v[m_sc] for k, v in R.items()}
    out = {}
    fits = {}
    for hanger in (True, False):
        X, names = design(Rf, hanger, xkey)
        pinv, binv, npi, nbi = re_index(Rf)
        f = glmm(X, Rf[hard_key], pinv, binv, npi, nbi)
        fits[hanger] = (f, names)
    f1, n1 = fits[True]
    d, se = delta_of(f1, n1)
    out["delta"], out["delta_se"] = d, se
    out["coef"] = {nm: [float(b), float(np.sqrt(f1["cov"][i, i]))] for i, (nm, b) in enumerate(zip(n1, f1["beta"]))
                   if nm.startswith("x_") or nm.startswith("tto")}
    out["re_var"] = dict(pitcher_season=f1["s2p"], batter_season=f1["s2b"])
    # held-out: both models with the score season's design (columns matched by name)
    lls = {}
    for hanger in (True, False):
        f, names = fits[hanger]
        Xs, ns = design(Rs, hanger, xkey)
        beta = np.array([f["beta"][names.index(nm)] if nm in names else 0.0 for nm in ns])
        lls[hanger] = loglik(Xs, beta, Rs[hard_key])
    gain = lls[True] - lls[False]
    gpk = Rs["gpk"]
    ug, ginv = np.unique(gpk, return_inverse=True)
    a = np.bincount(ginv, weights=gain)
    nn = np.bincount(ginv).astype(float)
    rng = np.random.default_rng(B_SEED + score_season)
    W = rng.multinomial(len(ug), np.full(len(ug), 1 / len(ug)), size=B).astype(float)
    reps = (W @ a) / (W @ nn)
    out.update(gain=float(gain.mean()), gain_se=float(reps.std(ddof=1)), n_fit=int(m_fit.sum()), n_score=int(m_sc.sum()),
               fit_seasons=list(fit_seasons), score_season=score_season)
    return out


def cmd_fit(B=1000):
    t0 = time.time()
    power = json.load(open(os.path.join(OUT, "power.json"), encoding="utf-8"))
    RA, _ = prep("A")
    res = {"power": power}
    res["main"] = fit_score(RA, (2023, 2024), 2025, B=B)
    print(f"  main (A, fit 2023-24, score 2025): delta {res['main']['delta']:+.3f} (SE {res['main']['delta_se']:.3f}); "
          f"held-out gain {res['main']['gain']:+.6f} (SE {res['main']['gain_se']:.6f})", flush=True)
    res["loso"] = {}
    for ho in (2023, 2024, 2025):
        fs = tuple(s for s in (2023, 2024, 2025) if s != ho)
        r = fit_score(RA, fs, ho, B=B)
        res["loso"][str(ho)] = {k: r[k] for k in ("delta", "delta_se", "gain", "gain_se")}
        print(f"  LOSO ho{ho}: delta {r['delta']:+.3f} ({r['delta_se']:.3f}); gain {r['gain']:+.6f} ({r['gain_se']:.6f})", flush=True)
    # report-only robustness: hard from events where exit velocity is missing; the in-zone regressor
    RA2 = dict(RA)
    RA2["hard_ev"] = np.where(np.isnan(RA["hard"]), RA["ev_hard"], RA["hard"])
    res["robust_events"] = {k: v for k, v in fit_score(RA2, (2023, 2024), 2025, hard_key="hard_ev", B=200).items()
                            if k in ("delta", "delta_se", "gain", "gain_se", "n_fit")}
    res["robust_inzone"] = {k: v for k, v in fit_score(RA, (2023, 2024), 2025, xkey="xz", B=200).items()
                            if k in ("delta", "delta_se", "gain", "gain_se")}
    # Triple-A: the same model, fit 2023-24 (the level-trend check)
    RT, _ = prep("AAA")
    res["aaa"] = fit_score(RT, (2023, 2024), 2025, B=B)
    dA, sA = res["main"]["delta"], res["main"]["delta_se"]
    dT, sT = res["aaa"]["delta"], res["aaa"]["delta_se"]
    se_d = float(np.hypot(sA, sT))
    res["trend"] = dict(diff=dT - dA, se=se_d, mde_power=power["A_minus_AAA"]["mde"], mde_fit=2.8 * se_d)
    # B6 / B7 decision
    ident = power["A"]["identifiable"]
    trend_powered = power["A_minus_AAA"]["identifiable"]
    trend_ok = trend_powered and abs(dT - dA) <= 2 * se_d
    gain_ok = res["main"]["gain"] > 2 * res["main"]["gain_se"]
    delta_ok = dA > 2 * sA
    if not ident:
        outcome = "NOT IDENTIFIABLE"
    elif gain_ok and delta_ok and trend_ok:
        outcome = "SHIP CANDIDATE (A4 gates at every level still to run)"
    elif delta_ok and gain_ok and not trend_powered:
        outcome = "LEVEL TREND UNVERIFIED"
    elif dA + 1.96 * sA < 0.25:
        outcome = "NO HANGER BEYOND THE FASTBALL EFFECT"
    else:
        outcome = "NOT SIGNIFICANT"
    res["decision"] = dict(identifiable=ident, gain_ok=gain_ok, delta_ok=delta_ok, trend_powered=trend_powered,
                           trend_ok=trend_ok, outcome=outcome, delta_ci=[dA - 1.96 * sA, dA + 1.96 * sA])
    res["seconds"] = round(time.time() - t0, 1)
    write_json(os.path.join(OUT, "b_result.json"), res)
    print(f"B decision: {outcome} ({json.dumps(res['decision'])})", flush=True)
    return res


def main():
    cmd = sys.argv[1]
    if cmd == "data":
        cmd_data()
    elif cmd == "power":
        cmd_power()
    elif cmd == "fit":
        B = int(sys.argv[sys.argv.index("--boot") + 1]) if "--boot" in sys.argv else 1000
        cmd_fit(B)
    from .hs_hanger_cv_v5 import guard
    guard()


if __name__ == "__main__":
    main()
