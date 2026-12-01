"""Plan v5 A0.4 (sample rules) and A1 (selection test), HS 2022-2024 only (2025 is not read here; 2026 never).
Run with $HS_HANGER_CV_OUT/env.sh sourced:
  python -m hitter_data.hs_hanger_cv_v5_a1 extra      # once: hs5 seasons with pitcher ids / in-play results (read-only
                                                      # snapshot cache_hs5x; common arrays checked equal to hs5)
  python -m hitter_data.hs_hanger_cv_v5_a1 a1 [--boot 1000]

Definitions (pre-registered by the plan; the choices the plan leaves open are stated here and in the report):
- Hitter's counts (usage share): 2-0, 2-1, 3-0, 3-1. Typed = kind in {FB, CB, SL, CH, other}.
- Pitcher = stable_pid (40-bit sha1 of the archive's pitcher_id); pitchers are pooled over 2022-2024.
- Qualifying pitch: its pitcher has >= 30 typed pitches and >= 10 typed hitter's-count pitches in his OTHER games
  (2022-2024, the pitch's own game left out). Others (and pitcher unknown) = the "unknown" group, reported only.
- Usage share: other-game curves / other-game typed pitches in hitter's counts, shrunk with k = 20 toward the level share.
  Tertile cut points: terciles of the pitchers' all-game shrunk shares (one value per qualifying pitcher). Each pitch is
  placed by its own leave-game-out share.
- Split-half reliability: each pitcher's games split odd / even by date order, shrunk share in each half, Pearson r over
  pitchers with >= 10 hitter's-count typed pitches in each half, Spearman-Brown corrected. < 0.5 -> A1 UNRESOLVED.
- Effect (deterministic, engine scale): with the kind term r[count, kind, 6] in levels.hs.pitch_velo (velocity terms 1;
  the neutral pitcher has no speeds), gap(b-k) = cost(Curveball, down-away) - cost(Fastball, middle) from
  engine.root_costs on the as-scored engine copy (s2024 tables, pitch_velo replaced), HS, 0 out, bases empty, neutral
  pitcher FB 3/3 conf 0.8 ride + CB 3/3 conf 0.7 12-6, no speeds. effect = sum_c w_c [gap_c(r) - gap_c(1)] over
  c in {3-1, 2-0}, w = real 2022-24 curve counts there. So the effect is what the table adds to the gap (0 = no effect).
- Fit: sequential-free backfit (5 passes) on the engine base (as-scored copy, before pitch_velo) of the count x kind term
  (TERM_ALPHA shrinkage, as the shipped stack) and, when on, a form term [kind x wild_today bin x usage-so-far bin]
  (count-free; wt bins normalised so wt = 0 (bin 2) is 1, usage bins normalised to the pitch-weighted mean, so the kind
  term is at neutral form), a pitcher x kind term (shrunk with 100 pseudo-pitches, normalised to the pitch-weighted mean 1
  per kind), and the proxy term [kind x grade bin x command bin] (A1.4, normalised to the 3/3 bin).
- wild_today (form): the engine's definition on the data (hs_hanger_cv_b.wild_today) but with his normal from his PRIOR
  games only (2022-24 date order), from earlier pitches in the game only.
- DiD: within-pitcher fit (pitcher x kind term on); effect_HC - effect_early, effect_early = the same sum over 0-0 / 1-1
  weighted by real curve counts there.
- Bootstrap: pitchers resampled with replacement (pitcher-clustered), B = 1000, seed from the job name; tertiles fixed.
- Signs: "x >= 50% of pooled" is read in the pooled effect's direction (x / pooled >= 0.5).
"""
import hashlib
import json
import os
import pickle
import sqlite3
import sys
import time
from multiprocessing import get_context

import numpy as np

from . import assert_not_heldout
from . import fit_count_hs as HS
from .harness_adapters import CI
from .hs_hanger_cv import GROUPS, load_tables
from .hs_hanger_cv_a import engine_base

OUT = os.environ.get("HS_HANGER_CV_OUT")
A1_SEASONS = (2022, 2023, 2024)
HC_COUNTS = ((2, 0), (2, 1), (3, 0), (3, 1))
EFFECT_COUNTS = ((3, 1), (2, 0))
EARLY_COUNTS = ((0, 0), (1, 1))
K_SHRINK = 20.0
RE_ALPHA = 100.0
FB, CB = 0, 1
WT_EDGES = (-0.10, -0.02, 0.02, 0.10)      # 5 bins; bin 2 = |wt| <= 0.02 (neutral)
USE_EDGES = (0.10, 0.25, 0.50)            # 4 bins of the kind's share of his pitches so far this game
NPASS = 5


def seed_of(name):
    return int(hashlib.sha1(name.encode()).hexdigest()[:8], 16)


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, indent=1, default=lambda o: o.item() if isinstance(o, np.generic) else (o.tolist() if isinstance(o, np.ndarray) else str(o)))
    os.replace(tmp, path)


# --------------------------------------------------------------------------- extended seasons (pid, br) snapshot
XDIR = os.path.join(OUT or ".", "cache_hs5x")


def extra_path(con, s):
    return os.path.join(XDIR, f"hs_season_x_{s}_{HS.season_key(con, s)}.pkl")


def build_extra():
    con = HS.connect()
    os.makedirs(XDIR, exist_ok=True)
    rep = {}
    for s in (2022, 2023, 2024, 2025):
        assert_not_heldout(s)
        p = extra_path(con, s)
        if os.path.exists(p):
            raise SystemExit(f"{p} exists: the snapshot is built once")
        X = HS.build_hs_season(con, s, keep_extra=True)
        S = HS.load_season(con, s)          # the frozen hs5 cache
        same = all(np.array_equal(S.pit[k], X.pit[k], equal_nan=True) for k in S.pit) and S.n_games == X.n_games
        if not same:
            raise SystemExit(f"season {s}: keep_extra build differs from the hs5 cache")
        with open(p, "wb") as f:
            pickle.dump(X, f)
        os.chmod(p, 0o444)
        rep[s] = dict(path=p, n_pitches=int(len(X.pit["y"])), pid_known=float((X.pit["pid"] != 0).mean()))
        print(f"  {s}: {rep[s]}", flush=True)
    write_json(os.path.join(OUT, "a0", "extra_snapshot.json"), rep)


def load_extra(con, s):
    assert_not_heldout(s)
    with open(extra_path(con, s), "rb") as f:
        return pickle.load(f)


def game_order(con, S):
    """per game index: a sortable date key (game_date, scheduled_time, game_id)"""
    ids = list(S.games)
    q = {r[0]: (r[1] or "", r[2] or "", r[0]) for r in con.execute(
        f"SELECT game_id, game_date, scheduled_time FROM hs_games WHERE game_id IN ({','.join('?' * len(ids))})", ids)}
    return [q[i] for i in ids]


# --------------------------------------------------------------------------- the per-pitch frame
def frame(seasons=A1_SEASONS):
    con = HS.connect()
    T24 = load_tables("s2024")
    parts, goff, okeys = [], 0, []
    for s in seasons:
        X = load_extra(con, s)
        p = X.pit
        n = len(p["y"])
        parts.append(dict(season=np.full(n, s, np.int16), g=p["g"].astype(np.int64) + goff, ci=p["ci"].astype(np.int64),
                          kind=p["kind"].astype(np.int64), y=p["y"].astype(np.int64), pid=p["pid"].astype(np.int64),
                          base=engine_base(T24, X)))
        okeys += game_order(con, X)
        goff += X.n_games
    F = {k: np.concatenate([d[k] for d in parts]) for k in parts[0]}
    F["n_games"] = goff
    rank = np.empty(goff, np.int64)
    rank[sorted(range(goff), key=lambda i: okeys[i])] = np.arange(goff)
    F["grank"] = rank                       # chronological rank of each game
    return F


def ci_of(b, k):
    return CI[(b, k)]


def derive(F):
    """sample rules, usage shares, tertiles, form covariates, proxies (A0.4, A1.1, A1.2, A1.4)"""
    n = len(F["y"])
    kind, pid, g, ci, y = F["kind"], F["pid"], F["g"], F["ci"], F["y"]
    typed = kind >= 0
    hc = np.isin(ci, [ci_of(*c) for c in HC_COUNTS])
    known = pid != 0
    # per pitcher and per (pitcher, game) totals
    up, pinv = np.unique(pid, return_inverse=True)
    gk = pinv.astype(np.int64) * (F["n_games"] + 1) + g
    ug, ginv = np.unique(gk, return_inverse=True)
    def tot(mask):
        a = np.bincount(pinv, weights=mask.astype(float), minlength=len(up))
        b = np.bincount(ginv, weights=mask.astype(float), minlength=len(ug))
        return a[pinv] - b[ginv], a
    ty_o, ty_all = tot(typed)
    hct_o, hct_all = tot(typed & hc)
    hcc_o, hcc_all = tot((kind == CB) & hc)
    qual = known & (ty_o >= 30) & (hct_o >= 10)
    lev_share = float(((kind == CB) & hc).sum() / (typed & hc).sum())
    share = (hcc_o + K_SHRINK * lev_share) / (hct_o + K_SHRINK)
    # tertile cut points from the qualifying pitchers' all-game shrunk shares
    pq = np.zeros(len(up), bool)
    pq[pinv[qual]] = True
    pshare = (hcc_all + K_SHRINK * lev_share) / (hct_all + K_SHRINK)
    cuts = np.quantile(pshare[pq & (up != 0)], [1 / 3, 2 / 3])
    tert = np.where(qual, np.digitize(share, cuts), -1)             # 0 low, 1 mid, 2 high, -1 unknown
    # split-half reliability: games split odd / even by date order within the pitcher
    order = np.lexsort((F["grank"][g], pinv))
    half = np.zeros(n, np.int64)
    gi_sorted = ginv[order]
    first = np.r_[True, pinv[order][1:] != pinv[order][:-1]]
    newg = np.r_[True, gi_sorted[1:] != gi_sorted[:-1]]
    gnum = np.zeros(n, np.int64)
    cnt = 0
    for j in range(n):
        if first[j]:
            cnt = 0
        elif newg[j]:
            cnt += 1
        gnum[j] = cnt
    half[order] = gnum % 2
    hs_ = {}
    for h in (0, 1):
        m = half == h
        a = np.bincount(pinv, weights=((kind == CB) & hc & m).astype(float), minlength=len(up))
        b = np.bincount(pinv, weights=(typed & hc & m).astype(float), minlength=len(up))
        hs_[h] = (a, b)
    okp = (hs_[0][1] >= 10) & (hs_[1][1] >= 10) & (up != 0)
    s0 = (hs_[0][0] + K_SHRINK * lev_share) / (hs_[0][1] + K_SHRINK)
    s1 = (hs_[1][0] + K_SHRINK * lev_share) / (hs_[1][1] + K_SHRINK)
    r_half = float(np.corrcoef(s0[okp], s1[okp])[0, 1])
    rel = 2 * r_half / (1 + r_half)
    # form: wild_today with a prior-games-only normal, from earlier pitches in the game only
    wt = wild_today_prior(F, pinv)
    # usage so far this game: the kind's share of his pitches before this one in this game (first pitch: bin 0)
    use = np.zeros(n)
    seen = {}
    for i in np.argsort(F["grank"][g] * 10_000_000 + np.arange(n), kind="stable"):
        if not (known[i] and typed[i]):
            continue
        key = (g[i], pid[i])
        c = seen.get(key)
        if c is None:
            c = seen[key] = np.zeros(6)
        tot_ = c.sum()
        use[i] = c[min(kind[i], 5)] / tot_ if tot_ else 0.0
        c[min(kind[i], 5)] += 1
    wtb = np.digitize(wt, WT_EDGES)
    useb = np.digitize(use, USE_EDGES)
    # A1.4 proxies: grade = 3 + leave-game-out z of other-game whiff rate for the kind (EB posterior mean, >= 30 pitches);
    # command = the same from strike rate. Binned into 5 levels (<= 2, 2-2.67, 2.67-3.33, 3.33-4, > 4); bin 2 = 3/3.
    grade = proxy(F, pinv, ginv, up, ug, (y == 3).astype(float))
    cmd = proxy(F, pinv, ginv, up, ug, (y >= 2).astype(float))
    gb = np.digitize(grade, (2.0, 2.667, 3.333, 4.0))
    cb_ = np.digitize(cmd, (2.0, 2.667, 3.333, 4.0))
    typed95 = game_typed_share(F) >= 0.95
    return dict(typed=typed, hc=hc, known=known, qual=qual, share=share, cuts=cuts, tert=tert, lev_share=lev_share,
                rel=rel, r_half=r_half, n_rel_pitchers=int(okp.sum()), wt=wt, wtb=wtb, use=use, useb=useb, grade=grade,
                cmd=cmd, gb=gb, cb=cb_, typed95=typed95, pinv=pinv, n_pitchers=len(up))


def game_typed_share(F):
    g = F["g"]
    a = np.bincount(g, weights=(F["kind"] >= 0).astype(float), minlength=F["n_games"])
    b = np.bincount(g, minlength=F["n_games"]).astype(float)
    return (a / np.maximum(b, 1))[g]


def proxy(F, pinv, ginv, up, ug, event):
    """3 + z of the pitcher's other-game rate of `event` for the pitch's kind, EB posterior mean, >= 30 other-game
    pitches of that kind (else 3)"""
    kind = F["kind"]
    out = np.full(len(kind), 3.0)
    for k in range(4):
        m = kind == k
        a = np.bincount(pinv[m], weights=event[m], minlength=len(up))
        b = np.bincount(pinv[m], minlength=len(up)).astype(float)
        ga = np.bincount(ginv[m], weights=event[m], minlength=len(ug))
        gb = np.bincount(ginv[m], minlength=len(ug)).astype(float)
        o_a = a[pinv[m]] - ga[ginv[m]]
        o_n = b[pinv[m]] - gb[ginv[m]]
        rate_lev = event[m].mean()
        # EB: between-pitcher variance of true rates (method of moments over pitchers with >= 30 pitches)
        pm = b >= 30
        rp = a[pm] / b[pm]
        var_tot = rp.var()
        var_noise = np.mean(rate_lev * (1 - rate_lev) / b[pm])
        tau2 = max(var_tot - var_noise, 1e-6)
        sd_true = np.sqrt(tau2)
        shrink = tau2 / (tau2 + rate_lev * (1 - rate_lev) / np.maximum(o_n, 1))
        post = rate_lev + shrink * (o_a / np.maximum(o_n, 1) - rate_lev)
        z = (post - rate_lev) / sd_true
        out[m] = np.where(o_n >= 30, 3.0 + z, 3.0)
    return out


def wild_today_prior(F, pinv):
    """hs_hanger_cv_b.wild_today on the frame, with his normal from his prior games only (date order)"""
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    import engine as e
    kind, g, ci, y, pid = F["kind"], F["g"], F["ci"], F["y"], F["pid"]
    n = len(y)
    strike = (y >= 2).astype(float)
    ok = (kind >= 0) & (kind < 4) & (pid != 0)
    base = np.zeros((12, 4))
    for k in range(4):
        for c in range(12):
            m = ok & (kind == k) & (ci == c)
            base[c, k] = (strike[m].sum() + 1) / (m.sum() + 2)
    lev = np.array([strike[ok & (kind == k)].mean() for k in range(4)])
    lg = lambda x: np.log(x / (1 - x))
    NORMAL_K = 50.0
    order = np.lexsort((np.arange(n), F["grank"][g]))      # chronological, pitch order within game (games contiguous)
    wt = np.zeros(n)
    prior = {}        # (pid, kind) -> [strikes, pitches] in his earlier games
    run = {}          # (pid, kind) -> [st, ex, m] in the current game
    cur_game = None
    def commit():
        for key, (st_, ex_, m_, sn_) in run.items():
            a = prior.setdefault(key, [0.0, 0.0])
            a[0] += sn_
            a[1] += m_
    for i in order:
        if g[i] != cur_game:
            commit()
            run, cur_game = {}, g[i]
        if not ok[i]:
            continue
        kk = kind[i]
        key = (pid[i], kk)
        pr = prior.get(key, (0.0, 0.0))
        r_p = (pr[0] + NORMAL_K * lev[kk]) / (pr[1] + NORMAL_K)
        ex = 1 / (1 + np.exp(-(lg(base[ci[i], kk]) + lg(r_p) - lg(lev[kk]))))
        st, e_, m, sn = run.get(key, (0.0, 0.0, 0, 0.0))
        if m:
            est = (st - e_) / (e.LAND_K + m)
            wt[i] = max(-e.LAND_SHARP_MAX, min(e.LAND_MAX, -e.LAND_GAIN * est))
        run[key] = (st + strike[i], e_ + ex, m + 1, sn + strike[i])
    commit()
    return wt


# --------------------------------------------------------------------------- fits
def _term_fit(P, idx, y, w, nlev, alpha):
    """one multiplicative term: r[lev, 6] = (O + alpha q) / (E + alpha q), q = E / n (fit_count_hs.fit_term's form)"""
    O = np.zeros((nlev, 6))
    E = np.zeros((nlev, 6))
    ok = idx >= 0
    np.add.at(O, (idx[ok], y[ok]), w[ok])
    for j in range(6):
        E[:, j] = np.bincount(idx[ok], weights=(P[ok, j] * w[ok]), minlength=nlev)
    n = E.sum(axis=1, keepdims=True)
    q = E / np.maximum(n, 1e-12)
    r = (O + alpha * q) / np.maximum(E + alpha * q, 1e-12)
    return np.where(n > 0, r, 1.0)


def _apply(P, idx, r):
    f = np.where((idx >= 0)[:, None], r[np.maximum(idx, 0)], 1.0)
    out = P * f
    return out / out.sum(axis=1, keepdims=True)


def fit(F, D, mask, w, form=True, re=False, prox=False, alpha=HS.TERM_ALPHA):
    """-> r_kind [12, 5, 6] at neutral form / mean pitcher / 3-3 proxies"""
    m = mask & (F["kind"] >= 0)
    y = F["y"][m]
    ww = w[m].astype(float)
    base = F["base"][m]
    kidx = F["ci"][m] * 5 + F["kind"][m]
    terms = {"kind": [kidx, 60, alpha, None]}
    k4 = np.minimum(F["kind"][m], 3)
    if form:
        terms["form"] = [k4 * 20 + D["wtb"][m] * 4 + D["useb"][m], 80, alpha, "form"]
    if re:
        terms["re"] = [D["pinv"][m] * 4 + k4, D["n_pitchers"] * 4, RE_ALPHA, "re"]
    if prox:
        terms["prox"] = [k4 * 25 + D["gb"][m] * 5 + D["cb"][m], 100, alpha, "prox"]
    R = {t: np.ones((v[1], 6)) for t, v in terms.items()}
    for _ in range(NPASS if len(terms) > 1 else 1):
        for t, (idx, nlev, al, norm) in terms.items():
            P = base
            for t2, (idx2, *_r) in terms.items():
                if t2 != t:
                    P = _apply(P, idx2, R[t2])
            r = _term_fit(P, idx, y, ww, nlev, al)
            R[t] = normalise(r, norm, idx, ww)
    return R["kind"].reshape(12, 5, 6)


def normalise(r, norm, idx, w):
    """put the nuisance terms at neutral so the kind term is the shipped one (see the module docstring)"""
    if norm is None:
        return r
    if norm == "form":
        r = r.reshape(4, 5, 4, 6).copy()
        r = r / r[:, 2:3, :, :]                                        # wt neutral bin = 1
        cnt = np.bincount(idx, weights=w, minlength=80).reshape(4, 5, 4)
        cu = cnt.sum(axis=1)                                           # usage weights per kind
        mu = np.einsum("kuj,ku->kj", r[:, 2, :, :], cu) / np.maximum(cu.sum(axis=1)[:, None], 1e-12)
        r = r / mu[:, None, None, :]
        return r.reshape(80, 6)
    if norm == "re":
        nlev = len(r)
        cnt = np.bincount(idx, weights=w, minlength=nlev).reshape(-1, 4)
        rr = r.reshape(-1, 4, 6)
        mu = np.einsum("pkj,pk->kj", rr, cnt) / np.maximum(cnt.sum(axis=0)[:, None], 1e-12)
        return (rr / mu[None]).reshape(nlev, 6)
    if norm == "prox":
        r = r.reshape(4, 5, 5, 6)
        return (r / r[:, 2:3, 2:3, :]).reshape(100, 6)
    raise ValueError(norm)


# --------------------------------------------------------------------------- engine effect
_E = {}


def _engine():
    if "e" not in _E:
        root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        sys.path.insert(0, root)
        import engine as e
        _E["e"] = e
        tmpl = json.load(open(os.path.join(root, "data_tables", "count_v13core.json"), encoding="utf-8"))["levels"]["hs"]["pitch_velo"]
        _E["tmpl"] = tmpl
        if e._CT["hs"].get("pitch_velo"):
            raise RuntimeError("the effect engine must run on the nopv copy (PITCH_COUNT_TABLE)")
    return _E["e"], _E["tmpl"]


def pv_dict(r_kind):
    e, tmpl = _engine()
    T = {k: v for k, v in tmpl.items() if k not in ("kind", "velo_rel", "velo_abs")}
    T["kind"] = {}
    T["velo_rel"] = {c: {cl: [[1.0] * 6 for _ in range(6)] for cl in tmpl["classes"]} for c in tmpl["velo_rel"]}
    T["velo_abs"] = {c: {cl: [[1.0] * 6 for _ in range(6)] for cl in tmpl["classes"]} for c in tmpl["velo_abs"]}
    for (b, k), ci in CI.items():
        T["kind"][f"{b}-{k}"] = {kn: [float(x) for x in r_kind[ci, i]] for i, kn in enumerate(HS.KINDS)}
    return T


def gaps(r_kind):
    """{count: cost(CB, down-away) - cost(FB, middle)} at 3-1, 2-0, 0-0, 1-1 with the kind term r_kind (None = no table)"""
    e, _ = _engine()
    ars = [e.Pitch("Fastball", "FB", grade=3, command=3, conf=0.8, shape="ride"),
           e.Pitch("Curveball", "CB", grade=3, command=3, conf=0.7, shape="12-6")]
    L = e._CT["hs"]
    old = L.get("pitch_velo")
    try:
        if r_kind is None:
            L.pop("pitch_velo", None)
        else:
            L["pitch_velo"] = pv_dict(r_kind)
        s0 = e.Situation(0, 0, 0, (False,) * 3, level="hs", inning=1, pitch_count=0, batters_faced=0)
        tab = e.solve_table(ars, s0)
        out = {}
        for (b, k) in EFFECT_COUNTS + EARLY_COUNTS:
            s = e.Situation(b, k, 0, (False,) * 3, level="hs", inning=1, pitch_count=0, batters_faced=0)
            C = e.root_costs(ars, s, tab)
            out[f"{b}-{k}"] = float(C[("Curveball", "down-away")] - C[("Fastball", "middle")])
        return out
    finally:
        if old is None:
            L.pop("pitch_velo", None)
        else:
            L["pitch_velo"] = old


def effects(g, g0, wts):
    hc = sum(wts[c] * (g[c] - g0[c]) for c in ("3-1", "2-0")) / sum(wts[c] for c in ("3-1", "2-0"))
    early = sum(wts[c] * (g[c] - g0[c]) for c in ("0-0", "1-1")) / sum(wts[c] for c in ("0-0", "1-1"))
    return hc, early


# --------------------------------------------------------------------------- bootstrap jobs
_W = {}


def _init_worker(path):
    with open(path, "rb") as f:
        _W.update(pickle.load(f))
    _engine()


ESTIMANDS = ("pooled", "pooled_noform", "low", "mid", "high", "within", "low_prox", "high_prox", "pooled_prox", "typed95")


def estimand_fit(name, w):
    F, D = _W["F"], _W["D"]
    q = D["qual"]
    if name == "pooled":
        return fit(F, D, q, w)
    if name == "pooled_noform":
        return fit(F, D, q, w, form=False)
    if name in ("low", "mid", "high"):
        return fit(F, D, q & (D["tert"] == ("low", "mid", "high").index(name)), w)
    if name == "within":
        return fit(F, D, q, w, re=True)
    if name == "low_prox":
        return fit(F, D, q & (D["tert"] == 0), w, prox=True)
    if name == "high_prox":
        return fit(F, D, q & (D["tert"] == 2), w, prox=True)
    if name == "pooled_prox":
        return fit(F, D, q, w, prox=True)
    if name == "typed95":
        return fit(F, D, q & D["typed95"], w)
    raise ValueError(name)


def boot_job(b):
    """replicate b (-1 = the point estimate): every estimand's effect"""
    F, D = _W["F"], _W["D"]
    if b < 0:
        wp = np.ones(D["n_pitchers"])
    else:
        rng = np.random.default_rng(seed_of(f"a1-boot-{b}"))
        # pitcher-clustered: resample the known pitchers; unknown-pitcher pitches (pid 0) keep weight 1 (never qualify)
        wp = rng.multinomial(D["n_pitchers"], np.full(D["n_pitchers"], 1.0 / D["n_pitchers"])).astype(float)
    w = wp[D["pinv"]]
    g0 = _W["g0"]
    out = {}
    for nm in ESTIMANDS:
        r = estimand_fit(nm, w)
        g = gaps(r)
        out[nm] = dict(zip(("hc", "early"), effects(g, g0, _W["wts"])), gaps=g)
    return b, out


def run_a1(B=1000, workers=None):
    t0 = time.time()
    for s in A1_SEASONS:
        assert_not_heldout(s)
    F = frame()
    D = derive(F)
    kind, ci, typed, hc = F["kind"], F["ci"], D["typed"], D["hc"]
    # A0.4 sample rules
    q = D["qual"]
    a04 = dict(n_pitches=int(len(kind)), n_typed=int(typed.sum()), qual_share_typed=float(q[typed].mean()),
               qual_share_hc=float(q[typed & hc].mean()), pid_known=float(D["known"].mean()),
               lev_share=D["lev_share"], cuts=D["cuts"], reliability=D["rel"], r_half=D["r_half"],
               n_rel_pitchers=D["n_rel_pitchers"], typed95_share=float(D["typed95"].mean()),
               tertile_hc_curves={t: int(((D["tert"] == i) & (kind == CB) & hc).sum()) for i, t in enumerate(("low", "mid", "high"))},
               tertile_pitchers={t: int(len(np.unique(D["pinv"][D["tert"] == i]))) for i, t in enumerate(("low", "mid", "high"))},
               unknown_group=dict(pitches=int((typed & ~q).sum()), hc_curves=int(((kind == CB) & hc & ~q).sum())))
    stop = None
    if a04["qual_share_typed"] < 0.40:
        stop = f"A0.4: only {a04['qual_share_typed']:.1%} of typed pitches qualify (< 40%)"
    write_json(os.path.join(OUT, "a1", "a04_sample.json"), a04)
    print("A0.4:", json.dumps(a04, default=str), flush=True)
    if stop:
        raise SystemExit(stop)
    wts = {f"{b}-{k}": int(((kind == CB) & (ci == ci_of(b, k))).sum()) for (b, k) in EFFECT_COUNTS + EARLY_COUNTS}
    # the worker state. The effect engine runs only in the spawned workers, on the as-scored copy without pitch_velo
    # (hs_hanger_cv.envs()["s2024"]), set in their environment before engine.py is imported.
    from .hs_hanger_cv import envs
    os.environ.update(envs()["s2024"])
    state = os.path.join(OUT, "a1", "state.pkl")
    with open(state, "wb") as f:
        pickle.dump(dict(F=F, D=D, wts=wts, g0=None), f)
    workers = workers or int(os.environ.get("CV_WORKERS", "22"))
    jobs = [-1] + list(range(B))
    res = {}
    from .kgap_diag import mem_used_gb
    ctx = get_context("spawn")
    with ctx.Pool(workers, initializer=_init_worker, initargs=(state,)) as pool:
        g0 = pool.apply(gaps, (None,))
        with open(state, "wb") as f:
            pickle.dump(dict(F=F, D=D, wts=wts, g0=g0), f)
    with ctx.Pool(workers, initializer=_init_worker, initargs=(state,)) as pool:
        for b, out in pool.imap_unordered(boot_job, jobs, chunksize=1):
            res[b] = out
            if len(res) % 50 == 0:
                print(f"  a1 boot {len(res)}/{len(jobs)} ({time.time() - t0:.0f} s, mem {mem_used_gb():.1f} GB)", flush=True)
            mg = mem_used_gb() or 0
            if mg > float(os.environ.get("CV_MEM_GUARD_GB", "48")):
                print(f"  memory {mg:.1f} GB over the guard: pausing new work is not possible inside Pool; noted", flush=True)
    os.remove(state)
    pt = res[-1]
    boots = [res[b] for b in range(B)]
    def ci95(f):
        v = np.array([f(x) for x in boots])
        return float(np.quantile(v, 0.025)), float(np.quantile(v, 0.975))
    summ = {nm: dict(point=pt[nm]["hc"], ci=ci95(lambda x, nm=nm: x[nm]["hc"]), early=pt[nm]["early"], gaps=pt[nm]["gaps"])
            for nm in ESTIMANDS}
    did = lambda x: x["within"]["hc"] - x["within"]["early"]
    summ["did"] = dict(point=did(pt), ci=ci95(did))
    tg = lambda x: x["low"]["hc"] - x["high"]["hc"]
    tgp = lambda x: x["low_prox"]["hc"] - x["high_prox"]["hc"]
    summ["tertile_gap"] = dict(point=tg(pt), ci=ci95(tg))
    summ["tertile_gap_prox"] = dict(point=tgp(pt), ci=ci95(tgp))
    expl = lambda x: 1.0 - (tgp(x) / tg(x)) if tg(x) != 0 else 0.0
    summ["proxy_explained"] = dict(point=expl(pt), ci=ci95(expl))
    pooled = pt["pooled"]["hc"]
    sgn = 1.0 if pooled >= 0 else -1.0
    ratio = lambda v: sgn * v / abs(pooled) if pooled else float("nan")
    # A1.4: proxies fire if they explain >= 50% of the tertile gap (point and CI lower bound), and the gap exists
    tg_ci = summ["tertile_gap"]["ci"]
    gap_exists = tg_ci[0] > 0 or tg_ci[1] < 0
    proxies_fire = gap_exists and summ["proxy_explained"]["point"] >= 0.5 and summ["proxy_explained"]["ci"][0] >= 0.5
    low_key, did_key = ("low_prox", "did") if proxies_fire else ("low", "did")
    low_ci = summ[low_key]["ci"]
    did_ci = summ["did"]["ci"]
    pooled_ci = summ["pooled_prox" if proxies_fire else "pooled"]["ci"]
    # A1.5
    mins_ok = a04["tertile_hc_curves"]["low"] >= 2000 and a04["tertile_pitchers"]["low"] >= 50
    lo_lb, lo_ub = sorted(ratio(x) for x in low_ci)
    dd_lb, dd_ub = sorted(ratio(x) for x in did_ci)
    if D["rel"] < 0.5:
        verdict, why = "UNRESOLVED", f"split-half reliability {D['rel']:.2f} < 0.5 (pre-registered)"
    elif pooled_ci[0] <= 0 <= pooled_ci[1]:
        verdict, why = "NO EFFECT", f"pooled CI {pooled_ci} contains 0"
    elif not mins_ok:
        verdict, why = "UNRESOLVED", "low-tertile minimums not met"
    elif lo_lb >= 0.5 and dd_lb >= 0.5:
        verdict, why = "NOT", f"low-tertile LB {lo_lb:.2f} and DiD LB {dd_lb:.2f} of pooled >= 0.5"
    elif lo_ub < 0.5 and dd_ub < 0.5:
        verdict, why = "SELECTION-DOMINATED", f"low-tertile UB {lo_ub:.2f} and DiD UB {dd_ub:.2f} of pooled < 0.5"
    else:
        verdict, why = "UNRESOLVED", f"low-tertile ratio CI [{lo_lb:.2f}, {lo_ub:.2f}], DiD ratio CI [{dd_lb:.2f}, {dd_ub:.2f}]"
    res_out = dict(a04=a04, weights=wts, base_gaps=g0, summary=summ, proxies_fire=proxies_fire, verdict=verdict, why=why,
                   ratios=dict(low=[lo_lb, lo_ub], did=[dd_lb, dd_ub]), B=B, seconds=round(time.time() - t0, 1),
                   heldout_touched=False, seasons=list(A1_SEASONS))
    write_json(os.path.join(OUT, "a1", "a1_result.json"), res_out)
    write_json(os.path.join(OUT, "a1", "a1_boot.json"), {str(b): res[b] for b in res})
    print(f"A1 verdict: {verdict} ({why}); pooled {pooled:+.5f} CI {pooled_ci}; proxies fire {proxies_fire}", flush=True)
    return res_out


def main():
    cmd = sys.argv[1]
    if cmd == "extra":
        build_extra()
    elif cmd == "a1":
        B = int(sys.argv[sys.argv.index("--boot") + 1]) if "--boot" in sys.argv else 1000
        run_a1(B)
    from .hs_hanger_cv_v5 import guard
    guard()


if __name__ == "__main__":
    main()
