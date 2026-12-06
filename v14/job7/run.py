"""V1.4 job 7: the one check on 2024 (plan step 5). The bar is in v14/REPORT_job7.md, committed before this ran.

    python -m v14.job7.run          # one run -> $PITCHIQ_DATA/fits/v14/job7/ and v14/job7/results.json

HS 2024 is read once, read-only: the cache file hs_2024 and hs_pa.slot for season 2024 games. 2022-2023 come through
job 1's loader. Nothing from 2025 or 2026 is opened. Job 1's functions (fit_A, person_stats, pred_A, features, piece_x,
shifted, nll, calibration) and the test-8 wrapper (fixtures_job3.wrapped_pred_B) are imported, not rewritten.
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json
import sqlite3
import subprocess
import time

import numpy as np
import pandas as pd

from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, HS_DB, WORKERS, mem_used_gb
from v14.bundle.build import COUNTS, KINDS, bundle_hash
from v14.bundle.common import group_of
from v14.bundle.fixtures_job3 import APP_OF, summ, wrapped_pred_B
from v14.job1 import run as J

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BUNDLE = os.path.join(ROOT, "app", "engine_v14_bundle.json")
SEASON = int(os.environ.get("JOB7_DRYRUN_SEASON", "2024"))   # dry run of the code only (never 2025+)
assert SEASON in (2023, 2024)
OUT = os.path.join(DATA, "fits", "v14", "job7" if SEASON == 2024 else "job7_dryrun_2023")
REPO_OUT = os.path.join(ROOT, "v14", "job7")
JS = os.path.join(REPO_OUT, "check_js.js")
BOOT, BOOT_SEED = 1000, 7007
JS_N, JS_SEED = 1000, 7008
SCORED_KINDS = (1, 2, 3, 4)                        # Fastball, Curveball, Slider, Change-Up (t6 codes)


def log(m):
    print(f"[{time.strftime('%H:%M:%S')}] {m}", flush=True)


def load_2024():
    cols = ["season", "game_id", "g", "pa", "pn", "ci", "o", "bi", "sd", "lt", "y", "kind", "velo", "pid", "bid"]
    path = os.path.join(CACHE, f"hs_{SEASON}.parquet")
    d = pd.read_parquet(path, columns=cols)
    got = sorted(int(s) for s in d["season"].unique())
    assert got == [SEASON], got
    n = check_rows(d["season"], f"job7 hs {SEASON}")
    print(f"SEASON ASSERTION: HS season loaded = {got} ({len(d)} pitch rows from {os.path.basename(path)}); "
          f"assert set(season) == {{{SEASON}}}: OK; guard_2026.check_rows: {n} rows, none 2026+", flush=True)
    return d


def load_slots_2024():
    assert "snapshot" not in HS_DB.lower() and "archive" not in HS_DB.lower()
    q = ("SELECT g.season AS season, p.game_id AS game_id, p.idx AS idx, p.slot AS slot "
         f"FROM hs_pa p JOIN hs_games g ON g.game_id = p.game_id WHERE g.season = {SEASON}")
    with sqlite3.connect(f"file:{HS_DB}?mode=ro", uri=True) as c:
        s = pd.read_sql_query(q, c)
    got = sorted(int(x) for x in s["season"].unique())
    assert got == [SEASON], got
    n = check_rows(s["season"], "job7 hs_pa 2024")
    print(f"SEASON ASSERTION (hs_pa slots): seasons = {got}; {n} at-bats; guard_2026.check_rows: OK", flush=True)
    return s


def boot(gi, n_games, diff, masks):
    rng = np.random.default_rng(BOOT_SEED)
    W = rng.multinomial(n_games, np.full(n_games, 1.0 / n_games), size=BOOT).astype(np.float64)
    out = {}
    for name, m in masks.items():
        tot = np.bincount(gi[m], weights=diff[m], minlength=n_games)
        cnt = np.bincount(gi[m], minlength=n_games).astype(float)
        draws = (W @ tot) / (W @ cnt)
        out[name] = dict(n=int(m.sum()), games=int((cnt > 0).sum()), mean=float(diff[m].mean()),
                         lo90=float(np.percentile(draws, 5)), hi90=float(np.percentile(draws, 95)),
                         se=float(draws.std(ddof=1)))
    return out


def main():
    t0 = time.time()
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(REPO_OUT, exist_ok=True)
    log(f"workers available {WORKERS}; memory used {mem_used_gb() or 0:.1f} GB (single process: the work is vectorised)")
    b = json.load(open(BUNDLE, encoding="utf-8"))
    assert bundle_hash(b) == b["hash"] and b["outcomes"] == list(J.OUTC)
    assert b["settings"]["today_pseudo"] == J.LSF_K
    k = np.array(b["k"], float)
    beta = [b["pieces"]["p2_ball"], b["pieces"]["p4_whiff"]]

    # ---- 2022-2023: the plain table and the history summaries (job 1's loader asserts the seasons)
    dH = J.features(J.load_seasons())
    assert sorted(dH["season"].unique().tolist()) == [2022, 2023]
    A = J.fit_A(dH)
    for ci, (bb, ss) in enumerate(COUNTS):
        for t in (1, 2, 3, 4, 5):
            assert np.array_equal(A[ci, t], np.array(b["base"][f"{bb}-{ss}"][KINDS[t - 1]])), (ci, t)
    print("plain table: job 1's fit_A on 2022 + 2023 equals the bundle's base in every cell: OK", flush=True)
    st = J.person_stats(A, dH)

    # ---- 2024 (read-only, once)
    d24 = load_2024()
    slots = load_slots_2024()
    d24 = J.features(d24)
    info = J.piece_x(dH, d24)                       # piece 2's x for 2024 with 2022-2023 strike rates
    for t in (1, 2, 3, 4, 5):
        assert info["m_t"][t] == b["strike_rate"][KINDS[t - 1]], t
    sl = slots.set_index(["game_id", "idx"])["slot"]
    d24["slot"] = sl.reindex(pd.MultiIndex.from_arrays([d24["game_id"], d24["pa"]])).to_numpy()
    d24["grp"] = group_of(d24["slot"])

    n_all = len(d24)
    kind_counts = d24["t6"].map(dict(enumerate(J.TYPES))).value_counts().to_dict()
    S = d24[d24["t6"].isin(SCORED_KINDS)].reset_index(drop=True)
    y = S["y"].to_numpy()
    n = len(S)
    print(f"rows: {n_all} {SEASON} pitches; scored (both can score) {n}; left out {n_all - n} "
          f"(kinds: {kind_counts})", flush=True)
    grp_counts = pd.Series(S["grp"]).value_counts().to_dict()
    print(f"batting groups of scored pitches: {grp_counts}", flush=True)

    # ---- the two forecasts
    PA = J.pred_A(A, S)
    G = b["groups"]["ratio"]
    q_h = np.array([G[g] for g in S["grp"]], float)                 # no grades: ball/hbp and the rest from the lineup group
    r_p = np.ones((n, 6))
    PW = wrapped_pred_B(A, st, S, k, r_p, q_h)
    X = S[["x2", "x4"]].to_numpy(float)
    P = J.shifted(PW, X, [J.BALL, J.WHIFF], beta)
    lA, lV = J.nll(PA, y), J.nll(P, y)

    pid = S["pid"].to_numpy()
    p_seen = (pid != 0) & np.isin(pid, st["pids"])
    bid = S["bid"].to_numpy()
    h_seen = (bid != 0) & np.isin(bid, st["bids"])
    games = np.unique(S["game"].to_numpy())
    gi = np.searchsorted(games, S["game"].to_numpy())
    masks = {"all": np.ones(n, bool), "pitcher seen in 2022-2023": p_seen, "pitcher not seen": ~p_seen,
             "pitcher and hitter both seen": p_seen & h_seen}
    diff = boot(gi, len(games), lV - lA, masks)
    ll = {name: dict(n=int(m.sum()), ll_A=float(lA[m].mean()), ll_V14=float(lV[m].mean())) for name, m in masks.items()}
    d_all = diff["all"]
    passed = bool(d_all["mean"] < 0 and d_all["hi90"] < 0)
    print(f"RESULT: log loss plain table {ll['all']['ll_A']:.6f}, V1.4 {ll['all']['ll_V14']:.6f}; "
          f"V1.4 minus plain {d_all['mean']:+.6f} (90% {d_all['lo90']:+.6f} to {d_all['hi90']:+.6f}); "
          f"PASS = {passed}", flush=True)
    for name in masks:
        print(f"  {name}: n {diff[name]['n']}, A {ll[name]['ll_A']:.6f}, V1.4 {ll[name]['ll_V14']:.6f}, "
              f"diff {diff[name]['mean']:+.6f} [{diff[name]['lo90']:+.6f}, {diff[name]['hi90']:+.6f}]", flush=True)

    # ---- pieces active, for the report
    active = dict(piece2=int((S["n2"].to_numpy() > 0).sum()), piece4=int((S["x4"].to_numpy() > 0).sum()),
                  pitcher_seen=int(p_seen.sum()), hitter_seen=int(h_seen.sum()))

    # ---- calibration
    cal = dict(V14=J.calibration(P, y), A=J.calibration(PA, y))

    # ---- 1,000 random rows against the JavaScript engine's explain()
    rng = np.random.default_rng(JS_SEED)
    pick = rng.choice(n, JS_N, replace=False)
    cases = []
    for i in pick:
        t = int(S["t6"].iloc[i])
        bb, ss = COUNTS[int(S["ci"].iloc[i])]
        slot = S["slot"].iloc[i]
        slot = None if pd.isna(slot) or int(slot) < 1 else int(slot)
        pk = int(pid[i]) * 8 + t
        hk = int(bid[i])
        cases.append(dict(count=[bb, ss], kind=KINDS[t - 1], app_kind=APP_OF[t],
                          pitcher_summary=(summ(st["p"], pk) if pid[i] != 0 else None),
                          hitter_summary=(summ(st["h"], hk) if hk != 0 else None),
                          lineup_slot=slot, group=str(S["grp"].iloc[i]),
                          today_strikes=int(S["s2"].iloc[i]), today_pitches=int(S["n2"].iloc[i]),
                          missed_before=bool(S["x4"].iloc[i] > 0), expect=[float(x) for x in P[i]]))
    jpath = os.path.join(OUT, "js_check_cases.json")                   # data: kept out of git
    json.dump(dict(bundle_hash=b["hash"], cases=cases), open(jpath, "w", encoding="utf-8"))
    r = subprocess.run(["node", JS, jpath], capture_output=True, text=True)
    print(r.stdout.strip(), flush=True)
    if r.returncode != 0:
        print(r.stderr, flush=True)
    js = json.loads(r.stdout.strip().splitlines()[-1])

    res = dict(season=SEASON, bundle_hash=b["hash"], rows_2024=n_all, rows_scored=n, left_out_kinds=kind_counts,
               games=int(len(games)), groups_of_scored=grp_counts, slot_coverage=float(pd.notna(S["slot"]).mean()),
               log_loss=ll, diff_V14_minus_A=diff, passed=passed, active=active, k=b["k"], beta=beta,
               calibration=cal, js_check=js, boot=dict(n=BOOT, seed=BOOT_SEED), seconds=time.time() - t0)
    for p in (os.path.join(OUT, "results.json"),) + ((os.path.join(REPO_OUT, "results.json"),) if SEASON == 2024 else ()):
        with open(p, "w", encoding="utf-8", newline="\n") as f:
            json.dump(res, f, indent=1, default=float)
            f.write("\n")
    log(f"results -> {OUT}/results.json and v14/job7/results.json ({time.time() - t0:.0f} s)")


if __name__ == "__main__":
    main()
