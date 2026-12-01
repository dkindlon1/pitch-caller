"""Plan v5 (docs/PLAN_hs_hanger_cv_v5_2026-11-28.md): HS pitch kind x velocity (A0-A5). Seasons through 2025 only;
2026 is never loaded (assert_not_heldout on every season), --drew-go stays locked, Step 6 is not run.
Run with $HS_HANGER_CV_OUT/env.sh sourced. Every subcommand writes under $HS_HANGER_CV_OUT and ends with the guard check.
  python -m hitter_data.hs_hanger_cv_v5 a0-rescore     # A0.3: v1's (iii) - (i) on 2025 = -0.01240 within 2e-5
  python -m hitter_data.hs_hanger_cv_v5 a0-repro       # A0.3: the thru-2025 table rebuilt through pitch_table() into
                                                       # repro/ (never fit_count_hs --pitch-table), diffed vs shipped
"""
import hashlib
import json
import os
import subprocess
import sys
import time

import numpy as np

from . import assert_not_heldout
from . import fit_count_hs as HS
from . import harness as H
from .hs_hanger_cv import OUT, SEED, load_tables

V1_DIFF = -0.01240
SEASONS = (2022, 2023, 2024, 2025)


def seed_of(name):
    """plan v5: seeds come from job names, so a pool run equals a serial run"""
    return int(hashlib.sha1(name.encode()).hexdigest()[:8], 16)


def guard():
    r = subprocess.run([sys.executable, "-m", "hitter_data.hs_hanger_cv_guard", "check"], capture_output=True, text=True)
    print(r.stdout.strip(), flush=True)
    if r.returncode:
        raise SystemExit("guard failed: a shipped file changed; stopping")


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, indent=1, default=lambda o: o.item() if isinstance(o, np.generic) else str(o))
    os.replace(tmp, path)


def seasons():
    con = HS.connect()
    out = {}
    for s in SEASONS:
        assert_not_heldout(s)
        out[s] = HS.load_season(con, s)
    return out


def a0_rescore():
    from .hs_hanger_cv_a import versions
    Ss = seasons()
    T24 = load_tables("s2024")
    P, _ = versions(T24, [Ss[s] for s in SEASONS if s < 2025], Ss[2025], 2024)
    y = Ss[2025].pit["y"]
    L = {v: HS.loss5(P[v], y) for v in P}
    d = float(L["refit"].mean() - L["shipped"].mean())
    ok = abs(d - V1_DIFF) <= 2e-5
    res = dict(diff_iii_minus_i=d, v1=V1_DIFF, tol=2e-5, ok=ok, means={v: float(L[v].mean()) for v in L},
               n_pitches=int(len(y)), cache=os.environ.get("HS_SEASON_CACHE"), frozen=os.environ.get("HS_CACHE_FROZEN"))
    write_json(os.path.join(OUT, "a0", "rescore_v1.json"), res)
    print(f"A0.3 v1 re-score: (iii) - (i) = {d:+.6f} vs v1 {V1_DIFF:+.5f} -> {'OK' if ok else 'MISMATCH'} "
          f"(means {res['means']})", flush=True)
    guard()
    if not ok:
        raise SystemExit("A0.3: v1 re-score off by more than 2e-5; stopping")


def _pv_diff(a, b):
    """max |a - b| over every multiplier of two pitch_velo dicts, and the cell where it is"""
    best = [0.0, None]
    def walk(x, y, path):
        if isinstance(x, dict):
            for k in x:
                walk(x[k], y[k], path + "." + k)
        elif isinstance(x, list):
            for i, (u, v) in enumerate(zip(x, y)):
                walk(u, v, f"{path}[{i}]")
        else:
            d = abs(float(x) - float(y))
            if d > best[0]:
                best[:] = [d, path]
    for term in ("kind", "velo_rel", "velo_abs"):
        walk(a[term], b[term], term)
    return best


def a0_repro():
    from . import fit_count_data as FD
    con = HS.connect()
    Ss = seasons()
    tab = HS.pitch_table(Ss, thru=2025)
    keys = {str(s): HS.season_key(con, s) for s in SEASONS}
    tab["about"] = ("plan v5 A0.3 repro (thru2025): " + tab["about"] + f" Rebuilt through pitch_table() from the hs5 season "
                    f"caches {keys} by hitter_data.hs_hanger_cv_v5 a0-repro; never shipped.")
    tab["hs5_season_keys"] = keys
    path = os.path.join(OUT, "repro", "pitch_velo_thru2025_repro.json")
    write_json(path, tab)
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    shipped = json.load(open(os.path.join(root, "data_tables", "count_v13core.json"), encoding="utf-8"))["levels"]["hs"]["pitch_velo"]
    old = json.load(open(os.path.join(FD.FITS, "hs", "pitch_velo_thru2025.json"), encoding="utf-8"))
    d_ship, d_old, d_oldship = _pv_diff(tab, shipped), _pv_diff(tab, old), _pv_diff(old, shipped)
    res = dict(path=path, keys=keys, seasons=tab["seasons"], vs_count_v13core=d_ship, vs_fits_hs_thru2025=d_old,
               fits_hs_thru2025_vs_count_v13core=d_oldship)
    write_json(os.path.join(OUT, "a0", "repro_diff.json"), res)
    print(f"A0.3 repro: max |repro - count_v13core| {d_ship[0]:.6f} at {d_ship[1]}; |repro - fits/hs/pitch_velo_thru2025| "
          f"{d_old[0]:.6f} at {d_old[1]}; |fits/hs - count_v13core| {d_oldship[0]:.6f}", flush=True)
    guard()


def main():
    cmd = sys.argv[1]
    {"a0-rescore": a0_rescore, "a0-repro": a0_repro}[cmd]()


if __name__ == "__main__":
    main()
