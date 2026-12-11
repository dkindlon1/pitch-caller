"""V1.4 job 3, Part A test 8: fixtures for "the engine's chances match job 1's own code".

    python -m v14.bundle.fixtures_job3      # -> app/fixtures/engine_v14_chances.json (no player ids)

HS 2022 and 2023 only (job 1's loader, which opens only those two seasons and runs the 2026 guard). History summaries
come from the fit season (2022); situations from the other season (2023). The expected chances come from job 1's own
functions, IMPORTED, not rewritten: `pred_B` (with the bundle's base and k), `piece_x` (piece 2's x with the bundle's
strike rates) and `shifted` (with the bundle's three betas). The only addition is `wrapped_pred_B` below, a thin wrapper
that puts the group / grade starting point into job 1's ratio (contract 3.2 step 2, 3.3); with every starting point at
1 it is pred_B exactly (checked below on every plain case). The "missing" kind is dropped (the app always has a kind),
and so is "other" (no app kind maps to it, contract 3.1).
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json

import numpy as np

from v14.bundle.build import COUNTS, KINDS, assert_no_ids, bundle_hash
from v14.job1 import run as J
from v14.job10c2.refit import refit_table

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BUNDLE = os.path.join(ROOT, "app", "engine_v14_bundle.json")
OUT = os.path.join(ROOT, "app", "fixtures", "engine_v14_chances.json")
SEED = 20261205
N_PLAIN, N_GROUP, N_GRADE = 5000, 200, 200
APP_OF = {1: "FB", 2: "CB", 3: "SL", 4: "CH"}            # an app kind for each HS kind 1..4 (contract 3.1)


# ------------------------------------------------------------------ the thin wrapper (shown in REPORT_job3.md)
def wrapped_pred_B(A, st, d, k, r_p, q_h):
    """job 1's pred_B with starting points: rho = r + w (O/E - r) instead of 1 + w (O/E - 1).
    r_p, q_h: rows x 6 starting points (all 1 = job 1's pred_B)."""
    kp = d["pid"].to_numpy(np.int64) * 8 + d["t6"].to_numpy()
    kh = d["bid"].to_numpy(np.int64)
    Op, Ep, np_ = J.lookup(st["p"], kp)
    Oh, Eh, nh = J.lookup(st["h"], kh)
    np_ = np.where(d["pid"].to_numpy() == 0, 0.0, np_)
    nh = np.where(d["bid"].to_numpy() == 0, 0.0, nh)
    wp = np_[:, None] / (np_[:, None] + k[None, :])
    wh = nh[:, None] / (nh[:, None] + k[None, :])
    rp = r_p + wp * (Op / Ep - r_p)
    rh = q_h + wh * (Oh / Eh - q_h)
    raw = J.pred_A(A, d) * rp * rh
    return raw / raw.sum(1, keepdims=True)


def group_of_slot(s):
    if s is None:
        return "any"
    return "top" if s <= 2 else ("heart" if s <= 5 else "bottom")


def q_for(b, slot, contact, eye):
    """contract 2.1a / 3.2 step 2: ball and hbp from the eye group, the other four from the contact group"""
    lg = group_of_slot(slot)
    G = b["groups"]
    cg = G["contact_high"] if contact in (4, 5) else (G["contact_low"] if contact in (1, 2) else lg)
    eg = G["eye_high"] if eye in (4, 5) else (G["eye_low"] if eye in (1, 2) else lg)
    qc, qe = np.array(G["ratio"][cg]), np.array(G["ratio"][eg])
    return np.array([qe[0], qe[1], qc[2], qc[3], qc[4], qc[5]]), cg, eg


def r_for(b, kind, sg, cgd):
    r = np.ones(6)
    if sg is not None:
        r[J.BALL] = np.exp(-b["grades"]["g_ball"][kind] * (sg - b["grades"]["center"]))
    if cgd is not None:
        r[J.WHIFF] = np.exp(b["grades"]["g_miss"][kind] * (cgd - b["grades"]["center"]))
    return r


def summ(stats, key):
    O, E, n = J.lookup(stats, np.array([key], np.int64))
    return dict(n=float(n[0]), O=[float(x) for x in O[0]], E=[float(x) for x in E[0]])


def main():
    b = json.load(open(BUNDLE, encoding="utf-8"))
    assert bundle_hash(b) == b["hash"]
    assert b["outcomes"] == list(J.OUTC)
    d = J.features(J.load_seasons())                       # 2022 + 2023 only; asserts and guards inside
    assert sorted(d["season"].unique().tolist()) == [2022, 2023]
    # the bundle's base: job 1's fit_A on these rows with the off-speed cells refit (job 10c part 2: Fastball cell plus
    # the within-pitcher difference; Fastball, other and "missing" stay fit_A) is the bundle's table (asserted), and it
    # gives the "missing" column job 1's person_stats needs for the hitter's E
    A, _ = refit_table(J.fit_A(d), d)
    for ci, (bb, ss) in enumerate(COUNTS):
        for t in (1, 2, 3, 4, 5):
            assert np.array_equal(A[ci, t], np.array(b["base"][f"{bb}-{ss}"][KINDS[t - 1]])), (ci, t)
    k = np.array(b["k"], float)
    # job 10p (contract rev 26, Drew, Dec 11, step B, ruling 1): piece 2's size is settings.today_scale x p2_ball
    beta = [b["settings"]["today_scale"] * b["pieces"]["p2_ball"], b["pieces"]["p4_whiff"], b["pieces"]["p6_whiff"]]
    info = J.piece_x(d, d)                                 # piece 2's x; m_t over both seasons = bundle strike_rate
    for t in (1, 2, 3, 4, 5):
        assert info["m_t"][t] == b["strike_rate"][KINDS[t - 1]], t
    dF = d[d["season"] == 2022].reset_index(drop=True)
    dS = d[(d["season"] == 2023) & d["t6"].isin([1, 2, 3, 4])].reset_index(drop=True)
    st = J.person_stats(A, dF)
    rng = np.random.default_rng(SEED)
    known_p = np.isin(dS["pid"].to_numpy(), st["pids"])
    known_h = np.isin(dS["bid"].to_numpy(), st["bids"])
    both = np.flatnonzero(known_p & known_h)
    anyr = np.arange(len(dS))
    pick = np.r_[rng.choice(both, N_PLAIN // 2, replace=False), rng.choice(anyr, N_PLAIN - N_PLAIN // 2, replace=False),
                 rng.choice(both, N_GROUP, replace=False), rng.choice(both, N_GRADE, replace=False)]
    S = dS.iloc[pick].reset_index(drop=True)
    n = len(S)
    kinds = [KINDS[t - 1] for t in S["t6"].to_numpy()]
    # starting points
    r_p, q_h = np.ones((n, 6)), np.ones((n, 6))
    extra = [dict() for _ in range(n)]
    for i in range(N_PLAIN, N_PLAIN + N_GROUP):           # lineup spot and / or contact (and eye) grade
        j = i - N_PLAIN
        slot = [None, int(rng.integers(1, 13))][j % 2] if j % 4 else int(rng.integers(1, 13))
        contact = [None, 3, 1, 2, 4, 5][int(rng.integers(0, 6))]
        eye = [None, 3, 1, 2, 4, 5][int(rng.integers(0, 6))]
        if slot is None and contact in (None, 3):
            contact = 5
        q, cg, eg = q_for(b, slot, contact, eye)
        q_h[i] = q
        extra[i] = dict(lineup_slot=slot, contact=contact, eye=eye, contact_group=cg, eye_group=eg)
    for i in range(N_PLAIN + N_GROUP, n):                  # strike and confidence grades
        sg = [None, int(rng.integers(1, 11))][int(rng.integers(0, 4)) > 0]
        cgd = [None, int(rng.integers(1, 11))][int(rng.integers(0, 4)) > 0]
        if sg is None and cgd is None:
            sg = 9
        r_p[i] = r_for(b, kinds[i], sg, cgd)
        extra[i] = dict(strike_grade=sg, confidence_grade=cgd)
    PB = J.pred_B(A, st, S, k)                             # job 1, unchanged
    PW = wrapped_pred_B(A, st, S, k, r_p, q_h)
    plain = slice(0, N_PLAIN)
    assert np.max(np.abs(PW[plain] - PB[plain])) == 0.0, "wrapper differs from pred_B with starting points 1"
    X = S[["x2", "x4", "x6"]].to_numpy(float)
    P = J.shifted(PW, X, [J.BALL, J.WHIFF, J.WHIFF], beta)          # job 1, unchanged
    cases = []
    for i in range(n):
        bb, ss = COUNTS[int(S["ci"].iloc[i])]
        t = int(S["t6"].iloc[i])
        pk = int(S["pid"].iloc[i]) * 8 + t
        hk = int(S["bid"].iloc[i])
        c = dict(set=("plain" if i < N_PLAIN else ("group" if i < N_PLAIN + N_GROUP else "grade")),
                 count=[bb, ss], kind=kinds[i], app_kind=APP_OF[t],
                 pitcher_summary=(summ(st["p"], pk) if int(S["pid"].iloc[i]) != 0 else None),
                 hitter_summary=(summ(st["h"], hk) if hk != 0 else None),
                 today_strikes=int(S["s2"].iloc[i]), today_pitches=int(S["n2"].iloc[i]),
                 missed_before=bool(S["x4"].iloc[i] > 0), late_offspeed=bool(S["x6"].iloc[i] > 0), x2=float(X[i, 0]),
                 expect=[float(x) for x in P[i]])
        c.update(extra[i])
        cases.append(c)
    out = dict(bundle_hash=b["hash"], made_by="v14/bundle/fixtures_job3.py", seed=SEED,
               note="HS 2022 (summaries) and 2023 (situations) only; job 1's pred_B / piece_x / shifted imported",
               cases=cases)
    # no player id: the same check the bundle build uses, against every HS id in these rows
    ids = set(str(int(x)) for x in d["pid"].unique() if x != 0) | set(str(int(x)) for x in d["bid"].unique() if x != 0)
    kid = {kk: v for kk, v in out.items() if kk != "cases"}
    assert_no_ids(kid, ids)
    hits = 0
    for c in cases:                                       # keys and strings only (counts are numbers, not ids)
        for kk, v in c.items():
            if isinstance(v, str) and v in ids:
                hits += 1
    assert hits == 0
    n6 = sum(c["late_offspeed"] for c in cases)
    assert n6 > 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, separators=(",", ":"))
        f.write("\n")
    print(f"{len(cases)} cases -> {OUT} ({os.path.getsize(OUT):,} bytes); "
          f"plain {N_PLAIN}, group {N_GROUP}, grade {N_GRADE}; pitcher known in "
          f"{sum(c['pitcher_summary'] is not None and c['pitcher_summary']['n'] > 0 for c in cases)}, hitter known in "
          f"{sum(c['hitter_summary'] is not None and c['hitter_summary']['n'] > 0 for c in cases)}; "
          f"piece 2 active in {sum(c['today_pitches'] > 0 for c in cases)}, piece 4 in {sum(c['missed_before'] for c in cases)}, "
          f"piece 6 in {n6}")


if __name__ == "__main__":
    main()
