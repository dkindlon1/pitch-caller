"""V1.4 job 10n (round 7, job S30), prompt section 3a: add base_pooled to the bundle (contract revision 24).

    python -m v14.job10n.pooled          # writes app/engine_v14_bundle.json (one field added, hash recomputed) and
                                         # v14/job10n/pooled.json (the 12 rows, the checks); nothing else

base_pooled["<b>-<s>"] = the count's outcome mix across every pitch kind (the unknown kind included), one pseudo-pitch
per outcome: q = (cnt + 1) / (cnt.sum + 6), the prior job 1's fit_A already uses, computed by the same function
(v14/job1/run.py count_mix, factored out of fit_A) from the same rows (J.features(J.load_seasons()): HS 2022 + 2023 only,
the season assertion and guard_2026.check_rows inside load_seasons, and check_rows again here).

Checks (it stops on any): the refactored fit_A equals START's formula bitwise on these rows; the bundle's Fastball and
other base cells (which are fit_A's, contract 5 / SOURCES.md) equal this fit_A exactly, so the rows are the bundle's rows;
the input bundle is START's (own hash 74ae6669...) with no base_pooled; every other field is left byte for byte as it is
(the file is written as v14/bundle/build.py and setups.py write it: sorted keys, indent 1, a final newline; the script
checks the old text with the new field taken out is START's text exactly); the hash is v14/bundle/build.py bundle_hash.
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import hashlib
import json

import numpy as np

from hitter_data.guard_2026 import check_rows
from v14.job1 import run as J
from v14.bundle.build import APP_COPY, COUNTS, KINDS, bundle_hash

START_HASH = "74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266"
START_FILE_SHA = "7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3"
REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pooled.json")


def fit_A_start(d):
    """START's fit_A, word for word (v14/job1/run.py at 8c79297a)"""
    ci, t, y = d["ci"].to_numpy(), d["t6"].to_numpy(), d["y"].to_numpy()
    cell = np.zeros((12, 6, 6))
    np.add.at(cell, (ci, t, y), 1.0)
    cnt = cell.sum(1)                                   # 12 x 6 outcomes
    q = (cnt + 1.0) / (cnt.sum(1, keepdims=True) + 6.0)
    return (cell + J.A_PSEUDO * q[:, None, :]) / (cell.sum(2, keepdims=True) + J.A_PSEUDO)


def dump(b):
    return json.dumps(b, sort_keys=True, indent=1, allow_nan=False) + "\n"


def main():
    raw = open(APP_COPY, "rb").read()
    assert hashlib.sha256(raw).hexdigest() == START_FILE_SHA, "the bundle file is not START's (already changed?)"
    text = raw.decode("utf-8")
    b = json.loads(text)
    assert b["hash"] == START_HASH == bundle_hash(b) and "base_pooled" not in b, "not START's bundle"
    assert dump(b) == text, "START's bundle does not round-trip byte for byte"
    d = J.features(J.load_seasons())
    n = check_rows(d["season"], "job10n pooled table")
    seasons = sorted(int(s) for s in d["season"].unique())
    assert seasons == [2022, 2023], seasons
    A_new, A_old = J.fit_A(d), fit_A_start(d)
    same_fit = bool(np.array_equal(A_new, A_old)) and A_new.tobytes() == A_old.tobytes()
    assert same_fit, "fit_A changed"
    a_sha = hashlib.sha256(np.ascontiguousarray(A_new).tobytes()).hexdigest()
    for ci, (bb, ss) in enumerate(COUNTS):
        for t in (1, 5):                                 # Fastball and other: the bundle's base is fit_A there
            assert b["base"][f"{bb}-{ss}"][KINDS[t - 1]] == [float(x) for x in A_new[ci, t]], (bb, ss, KINDS[t - 1])
    cells = J.count_cells(d)
    q = J.count_mix(cells)
    assert q.shape == (12, 6)
    pooled = {f"{bb}-{ss}": [float(x) for x in q[ci]] for ci, (bb, ss) in enumerate(COUNTS)}
    nb = dict(b)
    nb.pop("hash")
    nb["base_pooled"] = pooled
    nb["hash"] = bundle_hash(nb)
    out = dump(nb)
    # every other field byte for byte: the new text with base_pooled taken out (and START's hash put back) is START's text
    chk = dict(nb)
    chk.pop("base_pooled")
    chk["hash"] = START_HASH
    assert dump(chk) == text, "another field changed"
    with open(APP_COPY, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    sums = {k: sum(v) for k, v in pooled.items()}
    rep = dict(start_hash=START_HASH, start_file_sha256=START_FILE_SHA, hash=nb["hash"],
               file_sha256=hashlib.sha256(out.encode("utf-8")).hexdigest(), rows=int(len(d)),
               rows_by_season={int(s): int(c) for s, c in d["season"].value_counts().sort_index().items()},
               guard_rows_checked=int(n), fit_A_unchanged=same_fit, fit_A_sha256=a_sha,
               base_fastball_and_other_equal_fit_A=True, other_fields_byte_for_byte=True,
               outcomes=list(J.OUTC), base_pooled=pooled, row_sums=sums,
               pitches_by_count={f"{bb}-{ss}": int(cells[ci].sum()) for ci, (bb, ss) in enumerate(COUNTS)})
    with open(REPORT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(rep, f, indent=1)
        f.write("\n")
    print(f"rows {len(d):,} (guard checked {n:,}); fit_A unchanged: {same_fit} (sha256 {a_sha})")
    for k in pooled:
        print(f"  {k}: " + " ".join(f"{x:.6f}" for x in pooled[k]) + f"   sum {sums[k]!r}")
    print(f"bundle hash {START_HASH} -> {nb['hash']}; file sha256 {rep['file_sha256']}")
    print(f"-> {APP_COPY}, {REPORT}")


if __name__ == "__main__":
    main()
