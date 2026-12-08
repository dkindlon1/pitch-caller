"""V1.4 job 10c part 2: tests of the base refit.

    python -m v14.job10c2.test_refit --table    # checks 1-6 (no bundle needed)
    python -m v14.job10c2.test_refit            # checks 1-9

Prints ok / FAIL per check and "N failures".
"""
import json
import os
import sys

import numpy as np
import pandas as pd

from hitter_data.v14_common import DATA, ROOT
from v14.job1 import run as J
from v14.job10a.run import ci_of
from v14.job10c1.run import COUNTS, KIND, six
from v14.job10c2.refit import FB, KEEP, OS, OUT, refit_table

KINDS = ("Fastball", "Curveball", "Slider", "Change-Up", "other")       # bundle kinds = job 1's t6 1..5
BACKUP = os.path.join(DATA, "fits", "v14", "bundle_backup_pre_refit_job10c2")
NEW = os.path.join(DATA, "fits", "v14", "bundle")
APP_BUNDLE = os.path.join(ROOT, "app", "engine_v14_bundle.json")
JOB10C1_32 = {                                                           # v14/REPORT_job10c1.md lines 128-137
    "Curveball": [0.3958, 0.0161, 0.1419, 0.1517, 0.1216, 0.1729],
    "Slider": [0.3977, 0.0129, 0.1204, 0.1734, 0.1184, 0.1772],
    "Change-Up": [0.3685, 0.0105, 0.0812, 0.2010, 0.1618, 0.1769],
    "Fastball": [0.3329, 0.0088, 0.0790, 0.1272, 0.2110, 0.2411],
}
FAIL = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        FAIL.append(msg)


def made_up(bad=False, seed=20261208):
    """a small data set: 20 pitchers throw kinds 1-4 at every count; with bad=True, Curveballs at 3-0 come only from two
    pitchers who throw no fastball at 3-0 (so no pitcher threw both)"""
    rng = np.random.default_rng(seed)
    rows = []
    g = 0
    for pid in range(1, 21):
        for ci in range(12):
            g += 1
            for t in (1, 2, 3, 4):
                if bad and ci == ci_of("3-0") and t == 2:
                    continue
                for _ in range(40):
                    rows.append((ci, t, int(rng.integers(0, 6)), pid, g))
    if bad:
        for pid in (21, 22):
            g += 1
            for _ in range(40):
                rows.append((ci_of("3-0"), 2, int(rng.integers(0, 6)), pid, g))
    return pd.DataFrame(rows, columns=["ci", "t6", "y", "pid", "game"])


def main(table_only):
    d = J.features(J.load_seasons())
    A = J.fit_A(d)
    Ar, info = refit_table(A, d)
    # 1
    check(np.array_equal(Ar[:, KEEP, :], A[:, KEEP, :]) and Ar[:, KEEP, :].tobytes() == A[:, KEEP, :].tobytes(),
          "1 Fastball, other and missing cells of Ar equal A bit for bit, all 12 counts")
    # 2
    dk = d[d["pid"].to_numpy() != 0].reset_index(drop=True)
    worst = 0.0
    for c in COUNTS:
        for k in OS:
            r = six(dk, c, (k,), KIND[k])
            w = np.array([o["within"] for o in r["outcomes"]])
            worst = max(worst, float(np.max(np.abs(Ar[ci_of(c), k] - (A[ci_of(c), FB] + w)))))
    check(worst == 0.0, f"2 each off-speed cell = Fastball cell + six's within difference (recomputed; max difference {worst:.1e})")
    # 3
    sw = max(abs(sum(x["within"])) for x in info["cells"].values())
    rs = float(np.max(np.abs(Ar[:, 1:6, :].sum(2) - 1)))
    check(sw <= 1e-12 and rs <= 1e-9, f"3 the six differences sum to 0 (max {sw:.1e} <= 1e-12) and each Ar row sums to 1 (max {rs:.1e} <= 1e-9)")
    # 4
    lo, hi = float(Ar[:, 1:6, :].min()), float(Ar[:, 1:6, :].max())
    check(lo > 0 and hi < 1, f"4 every Ar cell for kinds 1-5 is above 0 and below 1 (min {lo:.4f}, max {hi:.4f})")
    # 5
    ci = ci_of("3-2")
    got = {nm: [round(float(v), 4) for v in Ar[ci, t]] for t, nm in ((2, "Curveball"), (3, "Slider"), (4, "Change-Up"), (1, "Fastball"))}
    ok5 = all(abs(got[nm][o] - JOB10C1_32[nm][o]) < 0.5e-4 + 1e-12 for nm in got for o in range(6))
    check(ok5, "5 the 3-2 cells match v14/REPORT_job10c1.md to 4 decimals: " + "; ".join(f"{nm} {' '.join(f'{v:.4f}' for v in got[nm])}" for nm in got))
    # 6
    m = made_up()
    Am = J.fit_A(m)
    a1, _ = refit_table(Am, m)
    a2, _ = refit_table(Am, m)
    mb = made_up(bad=True)
    Ab = J.fit_A(mb)
    raised = None
    try:
        refit_table(Ab, mb, strict=True)
    except ValueError as e:
        raised = str(e)
    _, ib = refit_table(Ab, mb, strict=False)
    listed = [(x["count"], x["kind"]) for x in ib["bad_cells"]]
    check(a1.tobytes() == a2.tobytes() and raised is not None and "3-0 Curveball" in raised and listed == [("3-0", "Curveball")],
          f"6 made-up data: two calls give the same bytes; no-pitcher-threw-both cell raises with strict=True "
          f"({'raised' if raised else 'did not raise'}) and is listed with strict=False ({listed})")
    if not table_only:
        b = json.load(open(APP_BUNDLE, encoding="utf-8"))
        # 7
        ok7 = all(np.array_equal(np.array(b["base"][f"{bb}-{ss}"][KINDS[t - 1]], float), Ar[ci, t])
                  for ci, (bb, ss) in enumerate((b_, s_) for b_ in range(4) for s_ in range(3)) for t in (1, 2, 3, 4, 5))
        check(ok7, f"7 app/engine_v14_bundle.json base equals Ar in every cell (kinds 1-5, 12 counts); hash {b['hash'][:8]}")
        # 8
        for name in ("bundle_v14_job9.json", "bundle_v14.json"):
            old = json.load(open(os.path.join(BACKUP, name), encoding="utf-8"))
            new = json.load(open(os.path.join(NEW, name), encoding="utf-8"))
            top = sorted(set(old) | set(new))
            diff = [k for k in top if k not in ("base", "code_commit", "hash") and old.get(k) != new.get(k)]
            base_diff = [(c, kk) for c in old["base"] for kk in ("Fastball", "other") if old["base"][c][kk] != new["base"][c][kk]]
            check(not diff and not base_diff and set(old["base"]) == set(new["base"]),
                  f"8 {name}: against the step 0 backup, every top-level field but base, code_commit, hash is equal "
                  f"(differ: {diff or 'none'}); Fastball and other base cells equal (differ: {base_diff or 'none'})")
        # 9
        h1 = json.load(open(os.path.join(NEW, "bundle_v14.json"), encoding="utf-8"))["hash"]
        h2 = json.load(open(os.path.join(NEW, "bundle_v14_serial.json"), encoding="utf-8"))["hash"]
        f1 = json.load(open(os.path.join(OUT, "forecast.json"), encoding="utf-8"))
        f2 = json.load(open(os.path.join(OUT, "forecast_serial.json"), encoding="utf-8"))
        check(h1 == h2 and f1 == f2, f"9 serial equals parallel: bundle_v14.json {h1[:8]} / bundle_v14_serial.json {h2[:8]}; "
              f"forecast.json and forecast_serial.json {'hold the same numbers' if f1 == f2 else 'DIFFER'}")
    print(f"{len(FAIL)} failures")
    return len(FAIL)


if __name__ == "__main__":
    sys.exit(1 if main("--table" in sys.argv) else 0)
