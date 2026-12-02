"""V1.4 baseline: the V1.3 ruling-17 paired sims rerun on f799d0a (fits/v14/baseline_f799d0a, same jobs, sizes and seeds as
C:/dev/pitchiq-data-final/edge, the run behind docs/EDGE_v13_SIMS_final.md). Writes the edge_summary table for the new
run (hitter_data.edge_summary with EDGE16 = the new run) and, paired by seed, the new engine-called games vs the final
archive run's.

    python -m hitter_data.v14_baseline_compare      # -> docs/EDGE_v13_SIMS_f799d0a.md (+ the paired section)
"""
import os
import subprocess
import sys

from .kgapfix_summary import load, pdiff, ratio

NEW = "C:/dev/pitchiq-data-final/fits/v14/baseline_f799d0a"
OLD = "C:/dev/pitchiq-data-final/edge"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = ("mlb", "college_d1", "college_d2", "college_d3", "hs")
NAME = {"mlb": "MLB", "college_d1": "D1", "college_d2": "D2", "college_d3": "D3", "hs": "HS"}


def runs_pair(A, B):
    """B - A paired by seed: mean, SE"""
    ks = sorted(set(A) & set(B))
    d = [B[k]["runs"] - A[k]["runs"] for k in ks]
    n = len(d)
    m = sum(d) / n
    se = (sum((x - m) ** 2 for x in d) / (n - 1) / n) ** 0.5
    return m, se, n


def main():
    env = dict(os.environ, EDGE16=NEW, KGAP_MP=OLD, PYTHONUTF8="1")
    eng = os.path.join(NEW, "engine")
    subprocess.run([sys.executable, "-m", "hitter_data.edge_summary"], cwd=eng, env=env, check=True)
    md = open(os.path.join(NEW, "edge_summary.md"), encoding="utf-8").read()
    md = md.replace("HS vs Part 2 (ruling 14 build), paired", "HS engine games, f799d0a vs the final-archive run (598c96a), paired")
    L = ["# V1.3 ruling-17 sims rerun on f799d0a (engine 1.3.5)", "",
         "Same jobs, sizes and seeds as `EDGE_v13_SIMS_final.md` (Part 4, snapshot 598c96a); snapshot = git archive f799d0a; "
         "run with `fits/v14/baseline_f799d0a/queue.sh` (kgap_diag, KGAP_WEIGHTED=1, 14 workers). Same table form.", "", md, "",
         "## f799d0a vs the final-archive run (598c96a), engine-called games paired by seed", "",
         "| level | runs / game (598c96a) | runs / game (f799d0a) | f799d0a - 598c96a (paired) | K diff | BB diff |", "|---|---|---|---|---|---|"]
    for lv in LEVELS:
        A, B = load(OLD, lv, "base"), load(NEW, lv, "base")
        if not A or not B:
            continue
        m, se, n = runs_pair(A, B)
        ra = sum(g["runs"] for g in A.values()) / len(A)
        rb = sum(g["runs"] for g in B.values()) / len(B)
        k, kse, _n = pdiff(A, B, "K")
        bb, bbse, _n = pdiff(A, B, "BB")
        L.append(f"| {NAME[lv]} | {ra:.2f} | {rb:.2f} | {m:+.2f} ± {se:.2f} (n={n}) | {100 * k:+.1f} ± {100 * kse:.1f} | {100 * bb:+.1f} ± {100 * bbse:.1f} |")
    out = os.path.join(ROOT, "docs", "EDGE_v13_SIMS_f799d0a.md")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(L) + "\n")
    print(out)


if __name__ == "__main__":
    main()
