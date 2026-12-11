"""V1.4 job 10q (round 7, job SCALE), prompt section 2: add strike_rate_shared and grades.g_ball_shared to the bundle
(contract revision 27).

    python -m v14.job10q.shared          # writes app/engine_v14_bundle.json (two fields added, hash recomputed) and
                                         # v14/job10q/shared.json (the numbers, the checks); nothing else

Drew, Dec 11, step B, ruling 2: in the "best strike pitch" measure a grade's effect is measured from one shared average strike
rate (all pitch kinds pooled), with one shared step per grade point. The two shared numbers:
- strike_rate_shared: job 1's piece_x computes m_t as the mean strike of the rows of kind t (t = 0-5, v14/job1/run.py
  piece_x); the shared rate is the same mean over all those rows together (every kind, the unknown kind included), same frame
  (J.features(J.load_seasons()): HS 2022 + 2023 only, the season assertion and guard_2026.check_rows inside load_seasons, and
  check_rows again here). v14/bundle/build.py strike_rate_shared.
- grades.g_ball_shared: the bundle's B3 method (v14/bundle/build.py _spread: pitcher-season units, O/E of balls against the
  base table, spread, g = half the square root of the spread) run once over the units of every kind together: each
  pitcher-season-kind unit of the per-kind runs (kinds 1-4, as now), not split by kind. v14/bundle/build.py b3_shared.
  The same run's whiff step (g_miss pooled) is written to shared.json only (report: "grades everywhere"), not to the bundle.

Checks (it stops on any): the refactored task_b3 gives exactly the per-kind results of START's code (copied below word for
word) on the same rows, and its g_ball / g_miss equal the bundle's exactly (so the per-kind g_ball is unchanged); piece_x's
m_t on these rows equals the bundle's strike_rate for every kind exactly (the same frame); the input bundle is START's (file
sha256 dca86f5b..., own hash 7820f9ff...) with neither field; START's text round-trips byte for byte through the dump below;
every other field is left byte for byte (the new text with the two fields taken out and START's hash put back is START's
text exactly); the hash is v14/bundle/build.py bundle_hash.
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import hashlib
import json

import numpy as np

from hitter_data.guard_2026 import check_rows
from v14.job1 import run as J
from v14.bundle import build as BLD
from v14.bundle.build import APP_COPY, KINDS, bundle_hash

START_HASH = "7820f9fffbbd2e66618c5a596fb6faf11f5a45b00c0eb1168f10b5e08a848c1f"
START_FILE_SHA = "dca86f5bc47ca9144b3cf6c60662dea824be950b513518c5d1e4528efe624dc9"
REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shared.json")


def kinds_start(known):
    """START's task_b3 per-kind loop, word for word (v14/bundle/build.py at a9685694)"""
    out = dict(kinds={})
    for label, sel in [(KINDS[t - 1], known["t6"] == t) for t in (1, 2, 3, 4)] + [("all kinds", known["t6"] >= 0)]:
        g = known[sel].groupby(["season", "pid"])
        agg = g.sum(numeric_only=True)
        n = g.size()
        res = dict(pitcher_seasons=int(len(agg)), pitches=int(n.sum()),
                   pitches_per_pitcher_season=dict(median=float(n.median()), mean=float(n.mean()),
                                                   share_under_10=float((n < 10).mean())))
        for oname in ("ball", "whiff"):
            res[oname] = BLD._spread(agg[f"O_{oname}"].to_numpy(), agg[f"E_{oname}"].to_numpy(), agg[f"P2_{oname}"].to_numpy())
        out["kinds"][label] = res
    return out["kinds"]


def dump(b):
    return json.dumps(b, sort_keys=True, indent=1, allow_nan=False) + "\n"


def main():
    raw = open(APP_COPY, "rb").read()
    assert hashlib.sha256(raw).hexdigest() == START_FILE_SHA, "the bundle file is not START's (already changed?)"
    text = raw.decode("utf-8")
    b = json.loads(text)
    assert b["hash"] == START_HASH == bundle_hash(b), "not START's bundle"
    assert "strike_rate_shared" not in b and "g_ball_shared" not in b["grades"], "a shared field is already there"
    assert dump(b) == text, "START's bundle does not round-trip byte for byte"

    # the shared step (B3 frame: job 1's rows, guard inside load_seasons)
    r3 = BLD.task_b3()
    d3, _A, _P, known = BLD._b3_frame()
    n3 = check_rows(d3["season"], "job10q B3 rows")
    assert sorted(int(s) for s in d3["season"].unique()) == [2022, 2023]
    ks = kinds_start(known)
    assert json.dumps(ks, sort_keys=True) == json.dumps(r3["kinds"], sort_keys=True), "the refactored per-kind runs differ from START's"
    assert r3["g_ball"] == b["grades"]["g_ball"], ("per-kind g_ball changed", r3["g_ball"], b["grades"]["g_ball"])
    assert r3["g_miss"] == b["grades"]["g_miss"], ("per-kind g_miss changed", r3["g_miss"], b["grades"]["g_miss"])
    g_ball_shared, g_miss_shared = float(r3["g_ball_shared"]), float(r3["g_miss_shared"])
    assert r3["shared"] == BLD.b3_shared(known)

    # the shared rate (piece_x frame)
    d = J.features(J.load_seasons())
    n1 = check_rows(d["season"], "job10q strike rate rows")
    assert sorted(int(s) for s in d["season"].unique()) == [2022, 2023]
    m_t = J.piece_x(d.copy(), d.copy())["m_t"]
    for t in (1, 2, 3, 4, 5):
        assert float(m_t[t]) == b["strike_rate"][KINDS[t - 1]], ("strike_rate differs from piece_x", t)
    m_shared = BLD.strike_rate_shared(d)
    t6 = d["t6"].to_numpy()
    rows_by_kind = {J.TYPES[t]: int((t6 == t).sum()) for t in range(6)}
    assert sum(rows_by_kind.values()) == len(d)

    # shown only (Decided by the loop): the two nearest other readings
    s_ = d["strike"].to_numpy()
    alt = dict(strike_rate_kinds_1_5=float(s_[t6 >= 1].mean()),
               g_ball_shared_units_all_t6=BLD._b3_units(known, keys=("season", "pid", "t6"))["ball"]["g"],
               g_ball_shared_units_kinds_1_5=BLD._b3_units(known[known["t6"].isin((1, 2, 3, 4, 5))], keys=("season", "pid", "t6"))["ball"]["g"])

    nb = json.loads(text)
    nb.pop("hash")
    nb["strike_rate_shared"] = m_shared
    nb["grades"]["g_ball_shared"] = g_ball_shared
    nb["hash"] = bundle_hash(nb)
    out = dump(nb)
    chk = json.loads(out)
    chk.pop("strike_rate_shared")
    chk["grades"].pop("g_ball_shared")
    chk["hash"] = START_HASH
    assert dump(chk) == text, "another field changed"
    with open(APP_COPY, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    rep = dict(start_hash=START_HASH, start_file_sha256=START_FILE_SHA, hash=nb["hash"],
               file_sha256=hashlib.sha256(out.encode("utf-8")).hexdigest(),
               strike_rate_shared=m_shared, strike_rate_rows=int(len(d)), strike_rate_rows_by_kind=rows_by_kind,
               strike_rate_per_kind=b["strike_rate"], piece_x_m_t_equal_bundle=True, guard_rows_checked=int(n1),
               g_ball_shared=g_ball_shared, g_miss_shared=g_miss_shared, g_ball_per_kind=r3["g_ball"], g_miss_per_kind=r3["g_miss"],
               per_kind_unchanged=True, refactor_equals_start_code=True, b3_guard_rows_checked=int(n3),
               shared_run=r3["shared"], other_readings_shown_only=alt, other_fields_byte_for_byte=True)
    with open(REPORT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(BLD.clean(rep), f, indent=1)
        f.write("\n")
    print(f"strike_rate_shared = {m_shared!r} ({len(d):,} rows, guard checked {n1:,}); per kind {b['strike_rate']}")
    print(f"grades.g_ball_shared = {g_ball_shared!r} ({r3['shared']['pitcher_seasons']:,} pitcher-season-kind units); per kind {r3['g_ball']} (unchanged)")
    print(f"g_miss pooled (report only, not in the bundle) = {g_miss_shared!r}; per kind {r3['g_miss']}")
    print(f"other readings (shown only): {alt}")
    print(f"bundle hash {START_HASH} -> {nb['hash']}; file sha256 {rep['file_sha256']}")
    print(f"-> {APP_COPY}, {REPORT}")


if __name__ == "__main__":
    main()
