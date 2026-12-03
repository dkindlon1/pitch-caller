"""V1.4 B2: the college check, same method as B1, at the level college play-by-play supports (no pitch type, location or
velocity). Per level (D1, D2, D3), seasons 2021-2025 (cache: hitter_data.v14_cache, rows = harness.build_season's pitch
events on lettered PAs). 2026 is never opened.

Model per node of the engine's sequential stack (swing; whiff | swing; foul | contact; called strike | take;
HBP | ball-or-HBP): fixed count (12), outs x bases (24), platoon side (3), late (1); random pitcher and batter intercepts
(Gaussian, variances by moments). Model A = fixed only; B = A + pitcher / batter.

Reports, per level:
  - the count table at the average pitcher (B, fit 2021-2025) vs V1.3's shipped college count tables (p13 core engine
    tables, as scored), on the same panel of real pitches per count; flags |difference| > 2 SE (SE: game-clustered
    sandwich on the count coefficient, delta method);
  - 2025 held out (fit 2021-2024): log loss vs shipped, game-clustered bootstrap SE (B = 1000).

    python -m hitter_data.v14_college run      # -> fits/v14/college_outcome_v14.json / .md
"""
import os
import pickle
import sys
import time

import numpy as np

from . import v14_common as C
from .guard_2026 import check_rows
from .v14_hs_outcome import NODES, CK, loss5, loss6, node_rows, p6_from_nodes

LEVELS = ("D1", "D2", "D3")
SEASONS = (2021, 2022, 2023, 2024, 2025)
FIT = (2021, 2022, 2023, 2024)
OUTDIR = os.path.join(C.OUT, "b2")
PANEL_N = 20000
TABLE_LEVEL = {"D1": "D1", "D2": "D2", "D3": "D3"}


def load(level, seasons=SEASONS):
    from .v14_cache import load as L
    cols = ["season", "g", "pa", "pn", "ci", "o", "bi", "sd", "lt", "y", "pid", "bid", "inning", "top", "cid", "fld", "bat"]
    df = L(f"college_{level}", seasons, columns=cols)
    check_rows(df["season"], f"B2 college {level}")
    d = {c: df[c].to_numpy() for c in cols}
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    return d


def design(d, rows, model, vocab):
    ci = d["ci"][rows].astype(np.int64)
    bo = (d["o"][rows] * 8 + d["bi"][rows]).astype(np.int64)
    blocks = [("count", C.onehot(ci, 12), "fixed"),
              ("ctx_bo", C.onehot(np.where(bo > 0, bo, -1), 24), "fixed"),
              ("ctx_sd", C.onehot(np.where(d["sd"][rows] > 0, d["sd"][rows], -1), 3), "fixed"),
              ("ctx_lt", C.dense_cols(d["lt"][rows].astype(float)), "fixed")]
    if model in ("B", "B3"):
        pi = vocab["pid"].get_indexer(d["pid"][rows])
        bi = vocab["bid"].get_indexer(d["bid"][rows])
        blocks += [("pitcher", C.onehot(pi, len(vocab["pid"])), "random"),
                   ("batter", C.onehot(bi, len(vocab["bid"])), "random")]
    if model == "B3":                   # job 6: the game's own variance component
        gi = vocab["game"].get_indexer(d["game"][rows])
        blocks.append(("game", C.onehot(gi, len(vocab["game"])), "random"))
    return C.Design(blocks)


def vocab_of(d, m):
    import pandas as pd
    return {"pid": pd.Index(np.unique(d["pid"][m & (d["pid"] != 0)])),
            "bid": pd.Index(np.unique(d["bid"][m & (d["bid"] != 0)])),
            "game": pd.Index(np.unique(d["game"][m]))}


def panel(d, m):
    rng = np.random.default_rng(C.SEED)
    out = {}
    for ci in range(12):
        idx = np.nonzero(m & (d["ci"] == ci))[0]
        out[ci] = np.sort(rng.choice(idx, size=min(PANEL_N, len(idx)), replace=False))
    return out


def task(spec):
    level, model, fit_s, node, test_s = spec
    t0 = time.time()
    d = load(level) if model != "B3" else load(level, tuple(fit_s) + tuple(test_s))
    fm = np.isin(d["season"], fit_s)
    vocab = vocab_of(d, fm) if model in ("B", "B3") else None
    nm, yv = node_rows(d["y"], node)
    rows = np.nonzero(fm & nm)[0]
    D = design(d, rows, model, vocab)
    res = C.fit_logit(D, yv[rows].astype(float), em_iter=4 if model in ("B", "B3") else 1)
    beta = res["beta"]
    s = D.sl("count")
    se, _V = C.cluster_sandwich_se(D, beta, yv[rows].astype(float), d["game"][rows], list(range(s.start, s.stop)))
    out = dict(spec=spec, n_fit=len(rows), tau2=res["tau2"], converged=res["converged"], count_se=se.tolist(),
               coef={n: beta[D.sl(n)].tolist() for n in D.names if n not in ("pitcher", "batter", "game")})
    if test_s:
        tr = np.nonzero(np.isin(d["season"], test_s))[0]
        out["test_p"] = C.predict_logit(design(d, tr, model, vocab), beta).astype(np.float32)
    pan = panel(d, fm)
    out["panel"] = {}
    for ci, pr in pan.items():
        Dp = design(d, pr, model, vocab)
        p_avg = C.predict_logit(Dp, beta, zero=("pitcher", "batter", "game"))
        p_pop = C.predict_logit(Dp, beta)
        out["panel"][ci] = dict(avg=p_avg.astype(np.float32), pop=p_pop.astype(np.float32))
    out["seconds"] = round(time.time() - t0, 1)
    return out


def _path(s):
    level, model, fit, node, test = s
    return os.path.join(OUTDIR, "tasks", f"{level}_{model}_{fit[0]}-{fit[-1]}_{node}_{'-'.join(map(str, test)) or 'none'}.pkl")


def _saved(s):
    p = _path(s)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    r = task(s)
    pickle.dump(r, open(p + ".tmp", "wb"))
    os.replace(p + ".tmp", p)
    return s, r["seconds"]


def specs():
    S = []
    for lv in LEVELS:
        for model in ("A", "B"):
            S += [(lv, model, SEASONS, n, ()) for n in NODES]
            S += [(lv, model, FIT, n, (2025,)) for n in NODES]
    return S


def get(level, model, fit, test):
    return {n: pickle.load(open(_path((level, model, fit, n, test)), "rb")) for n in NODES}


def rates_from_p6(P):
    """ratio-of-means node rates from per-pitch P6 [n, 6]"""
    s = P[:, 3:].sum()
    take = P[:, :3].sum()
    return dict(swing=s / len(P), whiff_sw=P[:, 3].sum() / s, foul_ct=P[:, 4].sum() / P[:, 4:].sum(),
                cs_take=P[:, 2].sum() / take, ball=P[:, 0].sum() / len(P), hbp=P[:, 1].sum() / len(P))


NODE_RATE = {"swing": "swing", "whiff": "whiff_sw", "foul": "foul_ct", "cstrike": "cs_take"}


def report():
    z = np.load(os.path.join(C.DATA, "p13", "score_tip", "tables_core.npz"))
    out = dict(about="V1.4 B2 college count-level outcome model (hitter_data.v14_college). PROPOSED; nothing shipped "
                     "reads it. College play-by-play has no pitch type, location or velocity.", levels={})
    for lv in LEVELS:
        d = load(lv)
        T = z[f"core|{TABLE_LEVEL[lv]}|P6"]
        fm_all = np.ones(len(d["y"]), bool)
        R = {m: get(lv, m, SEASONS, ()) for m in ("A", "B")}
        pan = panel(d, fm_all)
        table, flags = {}, []
        for ci in range(12):
            pr = pan[ci]
            Pship = T[d["ci"][pr], d["o"][pr], d["bi"][pr], d["sd"][pr], d["lt"][pr]].astype(float)
            rs = rates_from_p6(Pship)
            row = dict(n_panel=len(pr), shipped=rs)
            for m in ("A", "B"):
                for kind in ("avg", "pop"):
                    if m == "A" and kind == "pop":
                        continue
                    P = p6_from_nodes(*[R[m][n]["panel"][ci][kind].astype(float) for n in NODES])
                    row[f"{m}_{kind}"] = rates_from_p6(P)
            # SE of the average-pitcher node rate (B): delta on the count coefficient
            ses = {}
            for n, rk in NODE_RATE.items():
                p = R["B"][n]["panel"][ci]["avg"].astype(float)
                ses[rk] = float(np.mean(p * (1 - p)) * R["B"][n]["count_se"][ci])
            row["se_B_avg"] = ses
            for rk, se in ses.items():
                diff = row["shipped"][rk] - row["B_avg"][rk]
                if abs(diff) > 2 * se:
                    flags.append(dict(count=CK[ci], rate=rk, shipped=row["shipped"][rk], v14=row["B_avg"][rk],
                                      diff=diff, se=se, z=diff / se))
            table[CK[ci]] = row
        # 2025 held out
        tm = d["season"] == 2025
        yt, gt = d["y"][tm], d["game"][tm]
        Pship = T[d["ci"][tm], d["o"][tm], d["bi"][tm], d["sd"][tm], d["lt"][tm]].astype(float)
        L5 = {"shipped_v13": loss5(Pship, yt)}
        L6 = {"shipped_v13": loss6(Pship, yt)}
        for m in ("A", "B"):
            r = get(lv, m, FIT, (2025,))
            P = p6_from_nodes(*[r[n]["test_p"].astype(float) for n in NODES])
            L5[m], L6[m] = loss5(P, yt), loss6(P, yt)
        hold = dict(n=int(tm.sum()), games=int(len(np.unique(gt))), loss5={k: float(v.mean()) for k, v in L5.items()},
                    loss6={k: float(v.mean()) for k, v in L6.items()}, diffs={})
        for a, b in (("B", "shipped_v13"), ("A", "shipped_v13"), ("B", "A")):
            m5, s5 = C.cluster_boot_mean(L5[a] - L5[b], gt, B=1000, seed=C.SEED)
            m6, s6 = C.cluster_boot_mean(L6[a] - L6[b], gt, B=1000, seed=C.SEED + 1)
            hold["diffs"][f"{a} - {b}"] = dict(loss5=m5, se5=s5, loss6=m6, se6=s6)
        out["levels"][lv] = dict(pitches={int(s): int((d["season"] == s).sum()) for s in SEASONS},
                                 pitchers=int(len(np.unique(d["pid"]))), batters=int(len(np.unique(d["bid"]))),
                                 random_effect_sd={n: {k: float(np.sqrt(v)) for k, v in R["B"][n]["tau2"].items()} for n in NODES},
                                 count_table=table, differ_over_2se=flags, holdout_2025=hold,
                                 coefficients_B={n: R["B"][n]["coef"] for n in NODES})
        C.log(f"B2 {lv}: {len(flags)} cells differ > 2 SE; 2025 B - shipped {hold['diffs']['B - shipped_v13']}")
    C.dump_json(out, os.path.join(C.OUT, "college_outcome_v14.json"))
    write_md(out, os.path.join(C.OUT, "college_outcome_v14.md"))
    C.write_manifest("b2_college_outcome", [C.COLLEGE_DB, os.path.join(C.DATA, "p13", "score_tip", "tables_core.npz")] +
                     [os.path.join(C.CACHE, f"college_{lv}_{s}.parquet") for lv in LEVELS for s in SEASONS],
                     seasons={"fit_final": list(SEASONS), "fit_holdout": list(FIT), "holdout": [2025]},
                     row_counts={lv: out["levels"][lv]["pitches"] for lv in LEVELS},
                     seeds={"panel": C.SEED, "bootstrap": C.SEED, "B": 1000},
                     outputs=[os.path.join(C.OUT, "college_outcome_v14.json")])
    return out


def write_md(o, path):
    L = ["# V1.4 B2: college count-level outcome model (generated)", ""]
    for lv, v in o["levels"].items():
        h = v["holdout_2025"]
        L += [f"## {lv}", "", f"2025 held out ({h['n']:,} pitches, {h['games']:,} games): loss5 " +
              ", ".join(f"{k} {x:.5f}" for k, x in h["loss5"].items()), ""]
        for k, x in h["diffs"].items():
            L.append(f"- {k}: {x['loss5']:+.5f} (SE {x['se5']:.5f}); 6-way {x['loss6']:+.5f} ({x['se6']:.5f})")
        L += ["", f"Cells where shipped differs from the pitcher-controlled table by > 2 SE: {len(v['differ_over_2se'])}", "",
              "| count | rate | shipped | V1.4 (avg pitcher) | diff | SE | z |", "|---|---|---|---|---|---|---|"]
        for f in sorted(v["differ_over_2se"], key=lambda x: -abs(x["z"])):
            L.append(f"| {f['count']} | {f['rate']} | {f['shipped']:.3f} | {f['v14']:.3f} | {f['diff']:+.3f} | {f['se']:.3f} | {f['z']:+.1f} |")
        L.append("")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(L) + "\n")


def run():
    os.makedirs(OUTDIR, exist_ok=True)
    S = [s for s in specs() if not os.path.exists(_path(s))]
    C.log(f"B2: {len(S)} tasks")
    if S:
        C.pool_map(_saved, S, workers=int(os.environ.get("V14_WORKERS", "6")))
    report()


if __name__ == "__main__":
    run() if (sys.argv[1:] or ["run"])[0] == "run" else report()
