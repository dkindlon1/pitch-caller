"""V1.4 job 10c part 2, step 4: the forecast check (Drew, Dec 7: A2 and A3; RULINGS.md "Forecast check for a refit").
Job 1's two splits (fit 2022 score 2023; fit 2023 score 2022), HS 2022-23 only, the table alone (job 1's pred_A), job 1's
log loss (nll), job 10a's mean_se (game-clustered). The prediction is computed from fit-season rows only and is put on
record before any scored-season outcome is scored.

    python -m v14.job10c2.forecast predict          # -> $PITCHIQ_DATA/fits/v14/job10c2/forecast_predicted.json
    python -m v14.job10c2.forecast score            # the two splits through pool_map -> forecast.json
    python -m v14.job10c2.forecast score --serial   # the same in one process -> forecast_serial.json
"""
import json
import os
import sys

import numpy as np

from hitter_data.v14_common import WORKERS, pool_map
from v14.job1 import run as J
from v14.job10a.run import ci_of, mean_se
from v14.job10c1.run import COUNTS, KIND
from v14.job10c2.refit import OS, OUT, refit_table

PREDICTED = os.path.join(OUT, "forecast_predicted.json")
KIND_T = {v: k for k, v in KIND.items()}


def load():
    return J.features(J.load_seasons())


def season(d, s):
    return d[d["season"].to_numpy() == s].reset_index(drop=True)


def zmask(d, Z):
    """rows of d in a zero cell"""
    m = np.zeros(len(d), bool)
    ci, t6 = d["ci"].to_numpy(), d["t6"].to_numpy()
    for z in Z:
        m |= (ci == ci_of(z["count"])) & (t6 == KIND_T[z["kind"]])
    return m


def predict_split(d, split):
    F, S = J.SPLITS[split]
    dF = season(d, F)
    A_F = J.fit_A(dF)
    Ar_F, info = refit_table(A_F, dF, strict=False)
    Z = info["bad_cells"]
    zs = {(z["count"], z["kind"]) for z in Z}
    ci, t6 = dF["ci"].to_numpy(), dF["t6"].to_numpy()
    num = 0.0
    for c in COUNTS:
        for k in OS:
            if (c, KIND[k]) in zs:
                continue
            n = int(((ci == ci_of(c)) & (t6 == k)).sum())
            p, q = A_F[ci_of(c), k], Ar_F[ci_of(c), k]
            num += n * float(np.sum(p * np.log(p / q)))
    inZ = zmask(dF, Z)
    N = int((~inZ).sum())
    for z in Z:
        z["fit_season_pitches"] = int(zmask(dF, [z]).sum())
    return dict(split=split, fit=F, scored=S, predicted=num / N, N=N, Z=Z, fit_rows=int(len(dF)))


def predict_all(d):
    return {str(s): predict_split(d, s) for s in J.SPLITS}


def score_split(split, d=None):
    d = load() if d is None else d
    F, S = J.SPLITS[split]
    dF, dS = season(d, F), season(d, S)
    A_F = J.fit_A(dF)
    Ar_F, info = refit_table(A_F, dF, strict=False)
    Z = info["bad_cells"]
    keep = ~zmask(dS, Z)
    y = dS["y"].to_numpy()
    g = J.nll(J.pred_A(Ar_F, dS), y) - J.nll(J.pred_A(A_F, dS), y)
    r = mean_se(g[keep], dS["game"].to_numpy()[keep])
    zs = [dict(count=z["count"], kind=z["kind"], scored_season_pitches=int(zmask(dS, [z]).sum())) for z in Z]
    os_rows = keep & np.isin(dS["t6"].to_numpy(), OS)
    return dict(split=split, fit=F, scored=S, gap=r["rate"], se=r["se"], n=r["n"], games=r["games"],
                offspeed_rows=int(os_rows.sum()), offspeed_gap_per_offspeed_pitch=float(g[os_rows].mean()),
                nonzero_outside_offspeed=int(np.count_nonzero(g[keep & ~np.isin(dS["t6"].to_numpy(), OS)])),
                Z_scored=zs)


def _score_task(split):
    return score_split(split)


def predict():
    os.makedirs(OUT, exist_ok=True)
    P = predict_all(load())
    with open(PREDICTED, "w", encoding="utf-8") as f:
        json.dump(P, f, indent=1)
    for s, p in P.items():
        print(f"split {s} (fit {p['fit']}, score {p['scored']}): predicted {p['predicted']!r} "
              f"({p['predicted']:.6e} per pitch); N {p['N']:,}; zero cells: "
              + ("; ".join(f"{z['count']} {z['kind']} ({z['fit_season_pitches']} fit-season pitches)" for z in p["Z"]) or "none"))
        for z in p["Z"]:
            print("   ", json.dumps(z))
    print(f"-> {PREDICTED}")


def score(serial):
    if not os.path.exists(PREDICTED):
        raise SystemExit(f"refusing to score: {PREDICTED} is missing (run predict first)")
    P = json.load(open(PREDICTED, encoding="utf-8"))
    d = load()
    if json.dumps(predict_all(d), sort_keys=True) != json.dumps(P, sort_keys=True):
        raise SystemExit("refusing to score: the recomputed prediction differs from forecast_predicted.json")
    print("prediction recomputed: same as forecast_predicted.json")
    splits = list(J.SPLITS)
    if serial:
        R = [score_split(s, d) for s in splits]
    else:
        del d
        R = pool_map(_score_task, splits, workers=min(WORKERS, len(splits)))
    out = {}
    for r in R:
        p = P[str(r["split"])]
        r["predicted"] = p["predicted"]
        r["Z"] = p["Z"]
        r["excess_in_se"] = (r["gap"] - r["predicted"]) / r["se"]
        r["fails"] = bool(r["gap"] > r["predicted"] + 2 * r["se"])
        r["verdict"] = "FAIL" if r["fails"] else "pass"
        out[str(r["split"])] = r
        print(f"split {r['split']} (fit {r['fit']}, score {r['scored']}): predicted {r['predicted']:.6e}, gap {r['gap']:.6e}, "
              f"se {r['se']:.6e}, (gap - predicted) / se {r['excess_in_se']:+.2f}; rows {r['n']:,}; "
              f"zero cells {len(r['Z'])}: {r['verdict']}")
    path = os.path.join(OUT, "forecast_serial.json" if serial else "forecast.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=1)
    print(f"-> {path}")
    print("forecast check:", "FAIL" if any(r["fails"] for r in out.values()) else "pass (both splits)")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["predict"]:
        predict()
    elif a[:1] == ["score"]:
        score("--serial" in a)
    else:
        raise SystemExit(__doc__)
