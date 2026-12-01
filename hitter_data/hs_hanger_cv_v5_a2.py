"""Plan v5 A2 (variants) and A3 (choice rule, leave-one-season-out on 2022-24, the 2025 score once), HS.
2026 is never loaded. Run with $HS_HANGER_CV_OUT/env.sh sourced:
  python -m hitter_data.hs_hanger_cv_v5_a2 fit-s2024      # the variants fit on 2022-24 -> as-scored count copies
  python -m hitter_data.hs_hanger_cv_v5_a2 mp-s2024 <v>   # (per job) MP_AS_SCORED=2024 mean_preserve solve hs for variant v
  python -m hitter_data.hs_hanger_cv_v5_a2 tables <v>     # per-kind engine tables on the variant's as-scored mp
  python -m hitter_data.hs_hanger_cv_v5_a2 score [--boot 1000]   # LOSO, 2025 once, gaps with CI, the A3 decision
  python -m hitter_data.hs_hanger_cv_v5_a2 fit-ship       # A3.3: the chosen variant refit on 2022-2025 on the shipped
                                                          # engine base -> $HS_HANGER_CV_OUT/proposed/count_v13core.json

Variants (A2; existing per-count pitch_velo schema, no engine change; all fit with the same-day form term from A1 and
shipped at neutral form; proxies only if A1.4 fired):
  (a) per-count kind x velocity on the engine base (count x kind term, then velo_rel, velo_abs per count);
  (b) kind pooled over count groups early (0-0, 1-0, 0-1, 1-1) / hitter's (2-0, 2-1, 3-0, 3-1) / two-strike (x-2),
      written into every count of its group; velocity as (a);
  (c) (a) + a usage term [kind x usage tertile (low / mid / high / unknown)], normalised so its pitch-weighted mean over
      the level's usage distribution is 1 per kind (the shipped table averages over usage).
Velocity stages are fit on base x kind x form (form kept, then dropped from what ships), sequentially, alpha = TERM_ALPHA.
"Shipped" in every comparison = the as-scored literal table (fits/candidates/count_v13core_s2024.json levels.hs.pitch_velo,
which reproduces from hs5 exactly: a0/repro_thru2024_diff.json) on the same engine base.
"""
import json
import os
import pickle
import subprocess
import sys
import time
from multiprocessing import get_context

import numpy as np

from . import assert_not_heldout
from . import fit_count_data as FD
from . import fit_count_hs as HS
from . import harness as H
from .harness_adapters import CI, EngineV12Adapter
from .hs_hanger_cv import CAND, GROUPS, KindAssumption, envs, load_tables, nopv_copy
from .hs_hanger_cv_a import engine_base, stack_from_table
from . import hs_hanger_cv_v5_a1 as A1

OUT = os.environ["HS_HANGER_CV_OUT"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VARIANTS = ("a", "b", "c")
GROUP_OF = {}
for (b, k), ci in CI.items():
    GROUP_OF[ci] = 2 if k == 2 else (1 if (b, k) in ((2, 0), (2, 1), (3, 0), (3, 1)) else 0)
HC_CI = [CI[c] for c in ((2, 0), (2, 1), (3, 0), (3, 1))]


# --------------------------------------------------------------------------- frame with velocity indices
def frame_v(seasons, tables="s2024"):
    con = HS.connect()
    T = load_tables(tables)
    parts, goff, okeys = [], 0, []
    for s in seasons:
        X = A1.load_extra(con, s)
        p = X.pit
        n = len(p["y"])
        vr, _ = HS.term_index(X, "velo_rel")
        va, _ = HS.term_index(X, "velo_abs")
        parts.append(dict(season=np.full(n, s, np.int16), g=p["g"].astype(np.int64) + goff, g_local=p["g"].astype(np.int64),
                          ci=p["ci"].astype(np.int64), kind=p["kind"].astype(np.int64), y=p["y"].astype(np.int64),
                          pid=p["pid"].astype(np.int64), vr=vr.astype(np.int64), va=va.astype(np.int64),
                          base=engine_base(T, X)))
        okeys += A1.game_order(con, X)
        goff += X.n_games
    F = {k: np.concatenate([d[k] for d in parts]) for k in parts[0]}
    F["n_games"] = goff
    rank = np.empty(goff, np.int64)
    rank[sorted(range(goff), key=lambda i: okeys[i])] = np.arange(goff)
    F["grank"] = rank
    return F


def sub(F, m):
    out = {k: (v[m] if isinstance(v, np.ndarray) and len(v) == len(F["y"]) else v) for k, v in F.items()}
    return out


# --------------------------------------------------------------------------- fits
def fit_variant(F, D, m, w, v, form=True, prox=False, alpha=HS.TERM_ALPHA):
    """-> stack {"kind": [12, 5, 6], "velo_rel": [12, 24, 6], "velo_abs": [12, 24, 6]} at neutral form / usage-averaged"""
    m = m & (F["kind"] >= 0)
    y, ww, base = F["y"][m], w[m].astype(float), F["base"][m]
    ci, kind = F["ci"][m], F["kind"][m]
    k4 = np.minimum(kind, 3)
    if v == "b":
        grp = np.array([GROUP_OF[c] for c in range(12)])[ci]
        kidx, nk = grp * 5 + kind, 15
    else:
        kidx, nk = ci * 5 + kind, 60
    terms = {"kind": [kidx, nk, alpha, None]}
    if form:
        terms["form"] = [k4 * 20 + D["wtb"][m] * 4 + D["useb"][m], 80, alpha, "form"]
    if v == "c":
        tt = np.where(D["tert"][m] >= 0, D["tert"][m], 3)
        terms["usage"] = [k4 * 4 + tt, 16, alpha, "usage"]
    if prox:
        terms["prox"] = [k4 * 25 + D["gb"][m] * 5 + D["cb"][m], 100, alpha, "prox"]
    R = {t: np.ones((x[1], 6)) for t, x in terms.items()}
    for _ in range(A1.NPASS if len(terms) > 1 else 1):
        for t, (idx, nlev, al, norm) in terms.items():
            P = base
            for t2, (idx2, *_r) in terms.items():
                if t2 != t:
                    P = A1._apply(P, idx2, R[t2])
            r = A1._term_fit(P, idx, y, ww, nlev, al)
            R[t] = normalise_v(r, norm, idx, ww)
    rk = R["kind"]
    if v == "b":
        r_kind = np.stack([rk.reshape(3, 5, 6)[GROUP_OF[c]] for c in range(12)])
    else:
        r_kind = rk.reshape(12, 5, 6)
    # velocity stages on base x kind x nuisance terms
    P = base
    for t, (idx, *_r) in terms.items():
        P = A1._apply(P, idx, R[t])
    out = {"kind": r_kind}
    for term, key in (("velo_rel", "vr"), ("velo_abs", "va")):
        vi = F[key][m]
        idx = np.where(vi >= 0, ci * 24 + vi, -1)
        r = A1._term_fit(P, idx, y, ww, 12 * 24, alpha)
        out[term] = r.reshape(12, 24, 6)
        P = A1._apply(P, idx, r)
    return out


def normalise_v(r, norm, idx, w):
    if norm == "usage":
        cnt = np.bincount(idx, weights=w, minlength=16).reshape(4, 4)
        rr = r.reshape(4, 4, 6)
        mu = np.einsum("ktj,kt->kj", rr, cnt) / np.maximum(cnt.sum(axis=1)[:, None], 1e-12)
        return (rr / mu[:, None, :]).reshape(16, 6)
    return A1.normalise(r, norm, idx, w)


def apply_stack_idx(F, m, r):
    """per pitch P6 on pitches m: base x kind x velo_rel x velo_abs (the engine's pitch_velo, as the fit defines it)"""
    P = F["base"][m]
    ci, kind = F["ci"][m], F["kind"][m]
    P = A1._apply(P, np.where(kind >= 0, ci * 5 + kind, -1), r["kind"].reshape(60, 6))
    for term, key in (("velo_rel", "vr"), ("velo_abs", "va")):
        vi = F[key][m]
        P = A1._apply(P, np.where(vi >= 0, ci * 24 + vi, -1), r[term].reshape(288, 6))
    return P


def to_table(r, seasons, about):
    """the engine's levels.hs.pitch_velo dict from a stack (fit_count_hs._pv_dict's format)"""
    rr = {"kind": r["kind"], "velo_rel": r["velo_rel"], "velo_abs": r["velo_abs"]}
    return HS._pv_dict(rr, list(seasons), HS.TERM_ALPHA, about)


def shipped_stack():
    with open(os.path.join(CAND, "count_v13core_s2024.json"), encoding="utf-8") as fh:
        return stack_from_table(json.load(fh)["levels"]["hs"]["pitch_velo"])


# --------------------------------------------------------------------------- SEs
def pitcher_weights(pid, B, seed):
    up, inv = np.unique(pid, return_inverse=True)
    rng = np.random.default_rng(seed)
    W = rng.multinomial(len(up), np.full(len(up), 1.0 / len(up)), size=B).astype(float)
    return W, inv


def diff_se(S, F25, d, m, B, name):
    """mean of the per-pitch difference d over pitches m (2025), SE = max of game / home / two-team / pitcher bootstraps"""
    g = F25["g_local"][m]
    Ws = H.boot_weights(S, B, A1.seed_of(name + "-games"))
    a, n = H.per_game(d[m], g, S.n_games)
    mean, ses = H.boot_all(a, n, Ws)
    W, inv = pitcher_weights(F25["pid"][m], B, A1.seed_of(name + "-pitchers"))
    pa = np.bincount(inv, weights=d[m])
    pn = np.bincount(inv).astype(float)
    reps = (W @ pa) / (W @ pn)
    ses = dict(ses)
    ses["pitcher"] = float(reps.std(ddof=1))
    return float(d[m].mean()), ses, max(ses.values())


# --------------------------------------------------------------------------- commands
def cmd_fit_s2024():
    """the three variants on 2022-24 (and their no-form versions for the A2 report); as-scored count copies"""
    F = frame_v((2022, 2023, 2024))
    D = A1.derive(F)
    res = json.load(open(os.path.join(OUT, "a1", "a1_result.json"), encoding="utf-8"))
    prox = bool(res["proxies_fire"])
    w = np.ones(len(F["y"]))
    allm = np.ones(len(F["y"]), bool)
    stacks = {}
    for v in VARIANTS:
        stacks[v] = fit_variant(F, D, allm, w, v, prox=prox)
        stacks[v + "_noform"] = fit_variant(F, D, allm, w, v, form=False, prox=prox)
    with open(os.path.join(OUT, "a2", "stacks_s2024.pkl"), "wb") as f:
        pickle.dump(stacks, f)
    base_ct = json.load(open(os.path.join(CAND, "count_v13core_s2024.json"), encoding="utf-8"))
    for v in VARIANTS:
        C = json.loads(json.dumps(base_ct))
        C["levels"]["hs"]["pitch_velo"] = to_table(stacks[v], (2022, 2023, 2024),
                                                   f"plan v5 variant ({v}), fit 2022-2024 on the as-scored engine base, neutral form. ")
        C["version"] = f"v13core_s2024_v5{v}"
        C["about"] = f"plan v5 A3.2 as-scored copy with variant ({v}). " + C["about"]
        p = os.path.join(OUT, "a2", f"count_v13core_s2024_v5{v}.json")
        A1.write_json(p, C)
        nopv_copy(p, os.path.join(OUT, "a2", f"count_v13core_s2024_v5{v}_nopv.json"))
    print("fit-s2024: wrote stacks and as-scored copies for", VARIANTS, "(proxies", prox, ")", flush=True)


def mp_env(v):
    d = os.path.join(OUT, "mp", v, "s2024")
    return {"MP_AS_SCORED": "2024", "MP_OUT_DIR": d, "MP_PATH": os.path.join(d, "mp_v13_s2024.json"),
            "PITCH_COUNT_TABLE": os.path.join(OUT, "a2", f"count_v13core_s2024_v5{v}.json"),
            "PITCH_RUN_TABLE": os.path.join(CAND, "run_v13core_s2024.json"), "PITCH_ZONE_TABLE": "v13", "PYTHONUTF8": "1"}


def cmd_mp(v):
    """MP_AS_SCORED set for this job only (never session-wide)"""
    env = dict(os.environ, **mp_env(v))
    os.makedirs(env["MP_OUT_DIR"], exist_ok=True)
    r = subprocess.run([sys.executable, "-m", "hitter_data.mean_preserve", "solve", "hs"], cwd=ROOT, env=env)
    if r.returncode:
        raise SystemExit(f"mp solve for ({v}) failed")


def table_env(v):
    return {"PITCH_ZONE_TABLE": "v13", "PITCH_COUNT_TABLE": os.path.join(OUT, "a2", f"count_v13core_s2024_v5{v}_nopv.json"),
            "PITCH_RUN_TABLE": os.path.join(CAND, "run_v13core_s2024.json"),
            "PITCH_MP_TABLE": os.path.join(OUT, "mp", v, "s2024", "mp_v13_s2024.json")}


def _table_one(args):
    v, group = args
    import numpy as np_
    ad = EngineV12Adapter("college_d1", assumption=KindAssumption(group))
    want = table_env(v)
    for k, x in want.items():
        if os.environ.get(k) != x:
            raise RuntimeError(f"{k} is {os.environ.get(k)!r}, want {x!r}")
    t = ad.tables(HS.DL)
    path = os.path.join(OUT, "a2", "tables", f"s2024v5{v}_{group or 'all'}_0.npz")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np_.savez_compressed(path, P6=t.P6, BIP=t.BIP)
    return path


def cmd_tables(v):
    os.environ.update(table_env(v))
    with get_context("spawn").Pool(5) as pool:
        for p in pool.map(_table_one, [(v, g) for g in (None,) + GROUPS]):
            print("  wrote", p, flush=True)


def load_vtables(v):
    out = {}
    for g in (None,) + GROUPS:
        z = np.load(os.path.join(OUT, "a2", "tables", f"s2024v5{v}_{g or 'all'}_0.npz"))
        out[g] = (z["P6"], z["BIP"])
    return out


def cmd_score(B=1000):
    t0 = time.time()
    res = json.load(open(os.path.join(OUT, "a1", "a1_result.json"), encoding="utf-8"))
    verdict, prox = res["verdict"], bool(res["proxies_fire"])
    with open(os.path.join(OUT, "a2", "stacks_s2024.pkl"), "rb") as f:
        stacks = pickle.load(f)
    shp = shipped_stack()
    out = {"a1_verdict": verdict, "proxies": prox, "B": B}
    # ---- A3.1 leave-one-season-out on 2022-24 (shared thru-2024 base and mp: ranks only)
    F = frame_v((2022, 2023, 2024))
    D = A1.derive(F)
    w = np.ones(len(F["y"]))
    loso = {}
    for ho in (2022, 2023, 2024):
        tr = F["season"] != ho
        te = (F["season"] == ho) & (F["kind"] >= -1)
        Lsh = HS.loss5(apply_stack_idx(F, te, shp), F["y"][te])
        row = {}
        for v in VARIANTS:
            r = fit_variant(F, D, tr, w, v, prox=prox)
            Lv = HS.loss5(apply_stack_idx(F, te, r), F["y"][te])
            row[v] = float((Lv - Lsh).mean())
            A1.write_json(os.path.join(OUT, "mp", v, f"ho{ho}", "loso_score.json"),
                          dict(fold=f"ho{ho}", variant=v, minus_shipped=row[v], n=int(te.sum())))
        loso[f"ho{ho}"] = row
        print(f"  LOSO ho{ho}: " + ", ".join(f"({v}) {row[v]:+.5f}" for v in VARIANTS), flush=True)
    loso["mean"] = {v: float(np.mean([loso[f"ho{s}"][v] for s in (2022, 2023, 2024)])) for v in VARIANTS}
    out["loso"] = loso
    # ---- A3.1 choice
    if verdict in ("NO EFFECT", "NOT"):
        chosen = "a"
    elif verdict == "SELECTION-DOMINATED":
        chosen = "c" if loso["mean"]["c"] - loso["mean"]["a"] <= 0.003 else "b"
    else:
        chosen = "b"
    out["chosen"] = chosen
    # ---- A3.2: 2025 scored once on the thru-2024 base
    con = HS.connect()
    assert_not_heldout(2025)
    S25 = A1.load_extra(con, 2025)
    F25 = frame_v((2025,))
    all25 = np.ones(len(F25["y"]), bool)
    y25 = F25["y"]
    L = {"shipped": HS.loss5(apply_stack_idx(F25, all25, shp), y25)}
    for v in VARIANTS:
        L[v] = HS.loss5(apply_stack_idx(F25, all25, stacks[v]), y25)
    # the chosen variant with its own as-scored mp (A3.2: "the variant's own as-scored mp")
    Tv = load_vtables(chosen)
    F25v = dict(F25)
    F25v["base"] = np.concatenate([engine_base(Tv, S25)])
    L[chosen + "_mp"] = HS.loss5(apply_stack_idx(F25v, all25, stacks[chosen]), y25)
    hc = np.isin(F25["ci"], HC_CI)
    sc = {}
    for k_ in L:
        if k_ == "shipped":
            continue
        d = L[k_] - L["shipped"]
        m_, ses, se = diff_se(S25, F25, d, all25, B, f"a3-{k_}")
        mh, sesh, seh = diff_se(S25, F25, d, hc, B, f"a3-{k_}-hc")
        sc[k_] = dict(diff=m_, ses=ses, se=se, z=m_ / se if se else None, hc_diff=mh, hc_ses=sesh, hc_se=seh)
        print(f"  2025 {k_:6s} - shipped {m_:+.5f} (SE {se:.5f}: {ses}); hitter's counts {mh:+.5f} (SE {seh:.5f})", flush=True)
    out["score2025"] = dict(n_pitches=int(len(y25)), n_games=S25.n_games, means={k: float(v.mean()) for k, v in L.items()},
                            diffs=sc)
    key = chosen + "_mp"
    s_ = sc[key]
    beats = -s_["diff"] > 2 * s_["se"]
    hc_ok = s_["hc_diff"] <= s_["hc_se"]
    loso_ok = loso["mean"][chosen] <= 0
    out["ship_rule"] = dict(variant=chosen, scored=key, beats_2se=beats, hc_not_worse_1se=hc_ok, loso_not_losing=loso_ok,
                            ship=bool(beats and hc_ok and loso_ok))
    print(f"A3: verdict {verdict} -> ({chosen}); ship rule {out['ship_rule']}", flush=True)
    # ---- A2 / A5: each variant's 3-1 / 2-0 effect with and without form, with a pitcher-clustered CI
    out["gaps"] = variant_gaps(F, D, stacks, prox, B)
    out["seconds"] = round(time.time() - t0, 1)
    A1.write_json(os.path.join(OUT, "a2", "a3_result.json"), out)
    return out


def _gap_job(args):
    b, = args
    W = A1._W
    F, D, prox = W["F"], W["D"], W["prox"]
    if b < 0:
        wp = np.ones(D["n_pitchers"])
    else:
        rng = np.random.default_rng(A1.seed_of(f"a2-gap-boot-{b}"))
        wp = rng.multinomial(D["n_pitchers"], np.full(D["n_pitchers"], 1.0 / D["n_pitchers"])).astype(float)
    w = wp[D["pinv"]]
    allm = np.ones(len(F["y"]), bool)
    out = {}
    for v in VARIANTS:
        r = fit_variant(F, D, allm, w, v, prox=prox)
        g = A1.gaps(r["kind"])
        out[v] = dict(zip(("hc", "early"), A1.effects(g, W["g0"], W["wts"])), g31=g["3-1"], g20=g["2-0"])
        if b < 0:
            rn = fit_variant(F, D, allm, w, v, form=False, prox=prox)
            gn = A1.gaps(rn["kind"])
            out[v + "_noform"] = dict(zip(("hc", "early"), A1.effects(gn, W["g0"], W["wts"])), g31=gn["3-1"], g20=gn["2-0"])
    return b, out


def variant_gaps(F, D, stacks, prox, B):
    a1 = json.load(open(os.path.join(OUT, "a1", "a1_result.json"), encoding="utf-8"))
    os.environ.update(envs()["s2024"])
    state = os.path.join(OUT, "a2", "gap_state.pkl")
    with open(state, "wb") as f:
        pickle.dump(dict(F=F, D=D, prox=prox, wts=a1["weights"], g0=a1["base_gaps"]), f)
    res = {}
    with get_context("spawn").Pool(int(os.environ.get("CV_WORKERS", "22")), initializer=A1._init_worker, initargs=(state,)) as pool:
        for b, o in pool.imap_unordered(_gap_job, [(b,) for b in [-1] + list(range(B))]):
            res[b] = o
    os.remove(state)
    pt = res[-1]
    summ = {}
    for v in VARIANTS:
        vals = np.array([res[b][v]["g31"] for b in range(B)])
        eff = np.array([res[b][v]["hc"] for b in range(B)])
        summ[v] = dict(gap_31=pt[v]["g31"], gap_31_ci=[float(np.quantile(vals, .025)), float(np.quantile(vals, .975))],
                       gap_20=pt[v]["g20"], effect=pt[v]["hc"], effect_ci=[float(np.quantile(eff, .025)), float(np.quantile(eff, .975))],
                       effect_noform=pt[v + "_noform"]["hc"], gap_31_noform=pt[v + "_noform"]["g31"])
        print(f"  ({v}) 3-1 gap {summ[v]['gap_31']:+.4f} CI {summ[v]['gap_31_ci']}; effect {summ[v]['effect']:+.5f} "
              f"(no form {summ[v]['effect_noform']:+.5f})", flush=True)
    summ["no_table_gap_31"] = a1["base_gaps"]["3-1"]
    return summ


def cmd_fit_ship():
    a3 = json.load(open(os.path.join(OUT, "a2", "a3_result.json"), encoding="utf-8"))
    if not a3["ship_rule"]["ship"]:
        raise SystemExit(f"A3.2 not met ({a3['ship_rule']}): stop for Drew, nothing refit")
    v, prox = a3["chosen"], bool(a3["proxies"])
    F = frame_v((2022, 2023, 2024, 2025), tables="ship")
    D = A1.derive(F)
    r = fit_variant(F, D, np.ones(len(F["y"]), bool), np.ones(len(F["y"])), v, prox=prox)
    about = (f"HS / travel pitch kind x velocity (Drew's ruling 4), plan v5 variant ({v}) "
             + {"a": "per-count kind", "b": "kind pooled over count groups (early / hitter's / two-strike)",
                "c": "per-count kind averaged over the level's usage"}[v]
             + ", velocity per count, refit on 2022-2025 as residuals on the shipped engine before pitch_velo (zone_v13, "
               "count_v13core's HS row without pitch_velo, mp_v13; per pitch kind in the HS calibration world), with the "
               "same-day form term (wild_today, usage so far) shipped at neutral form (hitter_data.hs_hanger_cv_v5_a2 "
               "fit-ship; docs/REPORT_hs_hanger_cv_v5_2026-11-30.md). ")
    tab = to_table(r, (2022, 2023, 2024, 2025), about)
    C = json.load(open(os.path.join(ROOT, "data_tables", "count_v13core.json"), encoding="utf-8"))
    C["levels"]["hs"]["pitch_velo"] = tab
    sys.path.insert(0, os.path.join(ROOT, "data_tables"))
    import build_v12
    path = os.path.join(OUT, "proposed", "count_v13core.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8", newline=chr(10)) as f:
        f.write(build_v12.dumps(C) + chr(10))
    os.replace(path + ".tmp", path)
    with open(os.path.join(OUT, "a2", "stack_ship.pkl"), "wb") as f:
        pickle.dump(r, f)
    print(f"fit-ship: ({v}) refit on 2022-2025 -> {path}; 0-2 kind multipliers (whiff): "
          + ", ".join(f"{k} {tab['kind']['0-2'][k][3]:.3f}" for k in HS.KINDS[:4]), flush=True)


def cmd_a5():
    """A5 report (decisions never use it): 2025 whiff / HBP stats and calibration by count x kind, shipped vs (b) as scored"""
    from .hs_hanger_cv_a import whiff_stats
    a3 = json.load(open(os.path.join(OUT, "a2", "a3_result.json"), encoding="utf-8"))
    v = a3["chosen"]
    with open(os.path.join(OUT, "a2", "stacks_s2024.pkl"), "rb") as f:
        stacks = pickle.load(f)
    con = HS.connect()
    S25 = A1.load_extra(con, 2025)
    F = frame_v((2022, 2023, 2024, 2025))
    D = A1.derive(F)
    m = F["season"] == 2025
    F25 = sub(F, m)
    all25 = np.ones(m.sum(), bool)
    P = {"shipped": apply_stack_idx(F25, all25, shipped_stack())}
    Fv = dict(F25)
    Fv["base"] = engine_base(load_vtables(v), S25)
    P[v] = apply_stack_idx(Fv, all25, stacks[v])
    out = {"whiff": {"data": whiff_stats(None, S25), **{k: whiff_stats(x, S25) for k, x in P.items()}}}
    y = F25["y"]
    out["hbp_per_pitch"] = {"data": float((y == 1).mean()), **{k: float(x[:, 1].mean()) for k, x in P.items()}}
    low = D["tert"][m] == 0
    cal = {}
    for grp, mm in (("all", np.ones(len(y), bool)), ("low_usage", low)):
        rows = {}
        for (b, k), ci in CI.items():
            for ki, kn in enumerate(GROUPS):
                sel = mm & (F25["ci"] == ci) & (F25["kind"] == ki)
                if sel.sum() < 50:
                    continue
                obs = np.bincount(y[sel], minlength=6) / sel.sum()
                rows[f"{b}-{k}|{kn}"] = dict(n=int(sel.sum()), obs=obs.round(4).tolist(),
                                             **{key: P[key][sel].mean(axis=0).round(4).tolist() for key in P})
        err = {key: float(np.mean([np.abs(np.array(r[key]) - np.array(r["obs"])).sum() for r in rows.values()])) for key in P}
        cal[grp] = dict(cells=rows, mean_abs_err=err)
    out["calibration"] = cal
    A1.write_json(os.path.join(OUT, "a2", "a5_report.json"), out)
    print("A5 whiff:", json.dumps(out["whiff"]), "| HBP:", out["hbp_per_pitch"],
          "| calibration mean |err| per count x kind cell:", {g: c["mean_abs_err"] for g, c in cal.items()}, flush=True)


def main():
    cmd = sys.argv[1]
    if cmd == "a5":
        cmd_a5()
    elif cmd == "fit-ship":
        cmd_fit_ship()
    elif cmd == "fit-s2024":
        cmd_fit_s2024()
    elif cmd == "mp-s2024":
        cmd_mp(sys.argv[2])
    elif cmd == "tables":
        cmd_tables(sys.argv[2])
    elif cmd == "score":
        B = int(sys.argv[sys.argv.index("--boot") + 1]) if "--boot" in sys.argv else 1000
        cmd_score(B)
    from .hs_hanger_cv_v5 import guard
    guard()


if __name__ == "__main__":
    main()
