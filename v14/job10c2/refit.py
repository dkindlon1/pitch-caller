"""V1.4 job 10c part 2: the base refit (season-long, within-pitcher method; Drew, Dec 7).
Fastball, other and missing cells stay job 1's fit_A (pooled). Each off-speed cell (Curveball, Slider, Change-Up at
each of the 12 counts) = the Fastball cell + that kind's within-pitcher difference per outcome, from job 10c1's `six`
(reused, not rewritten). No pseudo-pitches, shrinkage or clipping. HS 2022 + 2023 only (job 1's load_seasons).

    python -m v14.job10c2.refit     # prints the 36 cells before / after; -> $PITCHIQ_DATA/fits/v14/job10c2/refit.json
                                    #    and v14/job10c2/cells.md (pitch counts and standard errors, old and new)
"""
import json
import os

import numpy as np

from hitter_data.v14_common import DATA, ROOT
from v14.job1 import run as J
from v14.job10a.run import ci_of, mean_se
from v14.job10c1.run import COUNTS, KIND, six

OUT = os.path.join(DATA, "fits", "v14", "job10c2")
CELLS_MD = os.path.join(ROOT, "v14", "job10c2", "cells.md")
OS = (2, 3, 4)                                     # t6: Curveball, Slider, Change-Up (job 10a, job 10c1)
FB = 1
KEEP = (0, 1, 5)                                   # missing, Fastball, other: never touched


def within_table(d):
    """steps 2-3: unknown pitchers dropped (row order kept); six() per count and off-speed kind.
    Returns W (12 x 6 x 6, NaN where not off-speed or no fit) and info[(count, kind)]."""
    dk = d[d["pid"].to_numpy() != 0].reset_index(drop=True)
    W = np.full((12, 6, 6), np.nan)
    info = {}
    for c in COUNTS:
        ci = ci_of(c)
        for k in OS:
            r = six(dk, c, (k,), KIND[k])
            outs = r["outcomes"]
            no_fit = any(o.get("pooled") is None for o in outs)
            w = [np.nan if no_fit else float(o["within"]) for o in outs]
            W[ci, k, :] = w
            info[(c, k)] = dict(count=c, kind=KIND[k], no_fit=bool(no_fit), within=w,
                                se_within=[None if no_fit else o.get("se_within") for o in outs],
                                within_pitchers=r["within_pitchers"], within_pitches=r["within_pitches"],
                                within_kind=r["within_kind"], within_fb=r["within_fb"], n_pitches=r["n_pitches"],
                                n_fb=r["n_fb"], n_kind=r["n_kind"])
    return W, info


def refit_table(A, d, strict=True):
    """steps 4-7: Ar = A with Ar[ci, k] = A[ci, Fastball] + W[ci, k] for the off-speed kinds. A bad cell (no fit, a
    within that is not finite, or a chance <= 0, >= 1 or not finite) raises with strict=True; with strict=False it is
    listed in info["bad_cells"] and its row is left as computed."""
    A = np.asarray(A, float)
    W, cells = within_table(d)
    Ar = A.copy()
    bad = []
    for c in COUNTS:
        ci = ci_of(c)
        for k in OS:
            Ar[ci, k, :] = A[ci, FB, :] + W[ci, k, :]
            x = cells[(c, k)]
            row = Ar[ci, k, :]
            why = []
            if x["no_fit"]:
                why.append("no fit (no pitches of the kind or no fastballs at the count)")
            elif not np.all(np.isfinite(W[ci, k, :])):
                why.append("within not finite (no pitcher threw both)")
            if np.all(np.isfinite(row)) and (np.any(row <= 0) or np.any(row >= 1)):
                why.append("a chance <= 0 or >= 1")
            elif not np.all(np.isfinite(row)) and not why:
                why.append("a chance not finite")
            if why:
                b = dict(count=c, kind=KIND[k], why=why, chances=[float(v) for v in row],
                         fastball=[float(v) for v in A[ci, FB, :]], within=x["within"],
                         within_pitchers=x["within_pitchers"], within_pitches=x["within_pitches"],
                         within_kind=x["within_kind"])
                if strict:
                    raise ValueError(f"bad refit cell {c} {KIND[k]}: {'; '.join(why)}; {json.dumps(b)}")
                bad.append(b)
    assert np.array_equal(Ar[:, KEEP, :], A[:, KEEP, :])
    info = dict(cells=cells, bad_cells=bad)
    return Ar, info


def info_plain(info):
    return dict(cells=[dict(v) for v in info["cells"].values()], bad_cells=info["bad_cells"])


def f4(x):
    return "-" if x is None else f"{x:.4f}"


def cells_md(d, A, Ar, info):
    ci_arr, t6, y, game = d["ci"].to_numpy(), d["t6"].to_numpy(), d["y"].to_numpy(), d["game"].to_numpy()
    L = ["# Job 10c part 2: the 36 off-speed cells, old (pooled) and new (refit)", "",
         "HS 2022 + 2023 (job 1's `load_seasons`, `features`). Outcomes in order: ball, hbp, called, whiff, foul, inplay.",
         "", "## The six chances, old / new", "",
         "| Count | Kind | ball | hbp | called | whiff | foul | inplay |", "|---|---|---|---|---|---|---|---|"]
    for c in COUNTS:
        ci = ci_of(c)
        for k in OS:
            L.append(f"| {c} | {KIND[k]} | " + " | ".join(f"{A[ci, k, o]:.4f} / {Ar[ci, k, o]:.4f}" for o in range(6)) + " |")
    L += ["", "## Pitch counts and standard errors, old / new", "",
          "Old: the 2022-23 pitches of that kind at that count, all rows (unknown pitchers included), the pitches `fit_A`",
          "counts before its 5 pseudo-pitches; standard error = job 10a's `mean_se` of the outcome's rate on those rows",
          "(clustered by game, G/(G-1)). The 5 pseudo-pitches are ignored in the old standard error.",
          "New: `six`'s within-pitcher fit: pitchers who threw both that kind and a fastball at the count (unknown pitchers",
          "left out), their pitches, and how many of those are the kind; standard error = `six`'s `se_within`, the",
          "game-clustered standard error of the within-pitcher difference.", "",
          "| Count | Kind | Old pitches | New pitchers / pitches / of the kind | ball | hbp | called | whiff | foul | inplay |",
          "|---|---|---|---|---|---|---|---|---|---|"]
    rows = []
    for c in COUNTS:
        ci = ci_of(c)
        for k in OS:
            m = (ci_arr == ci) & (t6 == k)
            x = info["cells"][(c, k)]
            old_se = [mean_se((y[m] == o).astype(float), game[m])["se"] for o in range(6)]
            L.append(f"| {c} | {KIND[k]} | {int(m.sum()):,} | {x['within_pitchers']:,} / {x['within_pitches']:,} / "
                     f"{x['within_kind']:,} | " + " | ".join(f"{f4(old_se[o])} / {f4(x['se_within'][o])}" for o in range(6)) + " |")
            rows.append((x["within_pitches"], c, KIND[k], x["within_kind"], x["within_pitchers"]))
    L += ["", "The fastball cell each new figure is added to is held fixed: the new standard error leaves the fastball "
          "cell's own standard error out. The fastball cells, for scale:", "",
          "| Count | Fastball pitches | ball | hbp | called | whiff | foul | inplay |", "|---|---|---|---|---|---|---|---|"]
    for c in COUNTS:
        m = (ci_arr == ci_of(c)) & (t6 == FB)
        se = [mean_se((y[m] == o).astype(float), game[m])["se"] for o in range(6)]
        L.append(f"| {c} | {int(m.sum()):,} | " + " | ".join(f4(s) for s in se) + " |")
    thin = sorted(rows)[:3]
    L += ["", "The three cells with the fewest within-pitcher pitches: " +
          "; ".join(f"{c} {k} ({n:,} pitches, {nk:,} of the kind, {npit:,} pitchers)" for n, c, k, nk, npit in thin) + ".", ""]
    return "\n".join(L)


def main():
    os.makedirs(OUT, exist_ok=True)
    d = J.features(J.load_seasons())
    A = J.fit_A(d)
    Ar, info = refit_table(A, d)
    print(f"rows {len(d)}; known-pitcher rows {int((d['pid'] != 0).sum())}")
    print("cell              | old (pooled) ball hbp called whiff foul inplay | new (refit)")
    for c in COUNTS:
        ci = ci_of(c)
        for k in OS:
            print(f"{c} {KIND[k]:10s} | " + " ".join(f"{v:.4f}" for v in A[ci, k]) + " | " + " ".join(f"{v:.4f}" for v in Ar[ci, k]))
    print("bad cells:", info["bad_cells"] or "none")
    res = dict(rows=int(len(d)), A=A.tolist(), Ar=Ar.tolist(), **info_plain(info))
    with open(os.path.join(OUT, "refit.json"), "w", encoding="utf-8") as f:
        json.dump(res, f, indent=1)
    with open(CELLS_MD, "w", encoding="utf-8", newline="\n") as f:
        f.write(cells_md(d, A, Ar, info))
    print(f"-> {os.path.join(OUT, 'refit.json')}; {CELLS_MD}")


if __name__ == "__main__":
    main()
