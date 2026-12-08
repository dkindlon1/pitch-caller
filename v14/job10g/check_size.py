"""V1.4 job 10g, step 5: a fresh run of job 1's fit of piece 6 alone on HS 2022 + 2023, in its own process, against the
bundle's `p6_whiff` (pass rule 4).

    python -m v14.job10g.check_size      # -> v14/job10g/check_size.txt (via tee)

The thread variables are set to 1 before numpy is imported, as v14/bundle/build.py does, so the fit runs the same way.
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json

import numpy as np

from hitter_data.v14_common import DATA, ROOT
from v14.job1 import run as J


def main():
    d = J.features(J.load_seasons())                       # 2022 + 2023 only; job 1's loader asserts and guards
    seasons = sorted(int(s) for s in d["season"].unique())
    print(f"HS seasons read: {seasons}; rows {len(d):,}")
    assert seasons == [2022, 2023]
    x6 = d["x6"].to_numpy()
    sea = d["season"].to_numpy()
    print(f"rows with x6 == 1: all {int((x6 == 1).sum()):,}; "
          + "; ".join(f"{s}: {int(((x6 == 1) & (sea == s)).sum()):,}" for s in seasons))
    k, Bcf, _, _ = J.fit_k_and_crossfit(d)
    y = d["y"].to_numpy()
    beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF], y)
    b = json.load(open(os.path.join(ROOT, "app", "engine_v14_bundle.json"), encoding="utf-8"))
    bundle = b["pieces"]["p6_whiff"]
    print(f"fresh fit beta6 {float(beta6[0])!r}")
    print(f"bundle p6_whiff {bundle!r} (bundle hash {b['hash']})")
    print("ok" if float(beta6[0]) == bundle else "FAIL")
    rate = float((y == J.WHIFF).mean())
    pp = float(J.typical_pp(beta6[0], 1.0, rate))
    r = json.load(open(os.path.join(DATA, "fits", "v14", "job1", "results.json"), encoding="utf-8"))
    one = {sp: (r["pieces"][sp]["p6"]["beta"][0], r["pieces"][sp]["p6"]["typical"][0]["pp"]) for sp in r["pieces"]}
    print(f"points at the typical whiff rate ({rate!r}): {pp!r}")
    print("job 1, one season each (results.json pieces -> split -> p6): "
          + "; ".join(f"split {sp}: beta {v[0]!r}, points {v[1]!r}" for sp, v in one.items()))


if __name__ == "__main__":
    main()
