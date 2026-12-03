"""V1.4 job 5, Part C: G3 (calibration) and G7 (the real-data replay, off-policy evaluation), and the choice of the two
unmeasured settings (humility, hitter sharpness) from real at-bats. 2026 is never read (guard_2026 on every load). The
graded rows are never read.

PRE-REGISTERED (written and committed before any replay number was seen; see the commit that adds this file):

  Data. MLB 2021-25 (Statcast, regular season) and HS 2022-25 (the V1.4 caches). College has no pitch types: the replay
  is not possible there beyond balls and strikes (said plainly in the report); college gets G3 at count level only.
  Pitches kept: a known kind (fastball / curveball / slider / change-up), a known batter side, the pitcher's kind inside
  his season arsenal (kinds that are >= 3% of his pitches that season, fastball required); bunts out (as Part A).
  Situation x = level, count, batter side (same / opposite hand), outs, bases (empty / runner on 1st only / runner in
  scoring position), and the pitcher's arsenal (fastball + any of curveball, slider, change-up). The engine's call at x
  is made for an average pitcher (grade 3, command 3, confidence 0.8), no record today, no reads, bases / outs as x.

  Actions. HS: the pitch kind (no location in the data). MLB: kind x landing region, 9 regions in the batter frame
  (inches; zone 10 in half-width x 12 in half-height, the engine's own geometry): heart, up row, down row, glove-side
  middle, arm-side middle, chase up (> 12 in), chase down (< -12 in), off the plate glove side, off the plate arm side.
  An engine mix over targets (aim points) becomes a mix over regions through V1.4's inferred miss (MLB, by kind, mid
  command): Pr(region | aim) under a normal miss. The same is done for V1.3's mix (its aim points).

  Reward r = runs for the batting side on that pitch: MLB delta_run_exp; HS the same quantity from the HS log
  (hitter_data.v14_outcomes.hs_runs). Lower is better for the pitcher. Runs saved = behaviour minus policy.

  Behaviour model mu(a | x): real pitchers' choices, fit on the training seasons by level: action counts in the full cell
  x, shrunk (20 pseudo-pitches) to (count, arsenal, side), shrunk (20) to (count, arsenal), shrunk (20) to count.

  Direct model Q(x, a) (the V1.4 outcome model): the engine's outcome chances for the call (P, after every V1.4 fix), with
  the hitter sitting as he would against REAL usage (a one-pitch change: the hitter has not seen the new policy), i.e.
  sigma = softmax(sharpness x u), u = q @ M, q = real usage (mu at x) spread over targets as V1.4 splits each kind;
  times each event's run value at x (training seasons: mean r by level x count x bases-outs class x event; in play
  moved by the engine's own contact-value difference of the call). HS: Q of a kind = V1.4's target split within the
  kind. MLB: Q of (kind, region) = the engine call aimed at that region (heart -> zone, up -> up, down -> down,
  glove / arm middle -> glove / arm, chase -> chase, off the plate -> that side's exact spots); where the engine has no
  chase call (3-0 / 3-1) the region's nearest allowed aim.

  Estimator (one pitch, then real play resumes; doubly robust):
      DR_i(pi) = sum_a pi(a|x_i) Q(x_i, a)  +  pi(a_i|x_i) / mu(a_i|x_i) * (r_i - Q(x_i, a_i))
  reported as the direct part (first term), the importance-weighted correction (second term) and their sum. Runs per 100
  pitches; game-clustered bootstrap, B = 200, seed 20261202. Effective sample size ESS = (sum w)^2 / sum w^2 of the
  weights w_i = pi(a_i|x_i) / mu(a_i|x_i). Overlap = the share of V1.4's mass on choices pitchers made at least
  X_OVERLAP = 2% of the time at x (mu >= 0.02).

  The settings. Grid: humility in {0.0025, 0.005, 0.010, 0.020, 0.040} x run scale (V1.3 / stage 2 prior 0.010) x
  hitter sharpness 1 / x, x in {0.1, 0.03, 0.01, 0.003} (stage 2 prior x = 0.1). Picked per level on the 2024 replay
  only (behaviour model and run values fit on <= 2023):
      eligible = overlap >= OVERLAP_FLOOR (0.85) and ESS >= ESS_FLOOR (0.10) x N;
      rank by the LOWER 95% bound of DR runs saved vs actual pitchers, not the point estimate;
      flat = the paired bootstrap 95% CI of (top-ranked minus the most conservative eligible point) includes 0; then the
      most conservative eligible point is used: the one whose kind mix spread (mean entropy over pitches) is closest to
      real pitchers'.
  2025 is looked at once, at the chosen values, with the behaviour model and run values fit on <= 2024: the final G7.
  G7 passes at a level when the lower 95% bound of runs saved is > 0 both vs actual pitchers and vs V1.3's mix.
  College: not possible (no pitch types); it keeps the stated priors unless HS and MLB choose the same values, which it
  then borrows (labelled borrowed).

  G3 (does not depend on the settings; the stated priors are used): held-out 2025, the engine's predicted swing, whiff,
  ball (incl. HBP), called strike and in-play chances for each real pitch's x and action vs what happened. HS by count x
  kind; MLB by count x kind x region; college by count (kinds pooled by the engine's own mix). Reported: per-cell
  predicted vs real (game-clustered SE of the real rate), pitch-weighted mean absolute error per level x outcome, and
  calibration curves (pitches binned by predicted chance in 10 equal-count bins). A cell is within error when
  |predicted - real| <= max(3 points, 2 SE). G3 passes at a level when >= 90% of its pitches sit in cells within error.

  DEVIATION from the pre-registration (decided after the first 2024 run, before 2025 was opened): the behaviour model's
  shrinkage left near-zero chances for real pitches in sparse cells (a change-up at 3-0 in one region at 1e-7), so a
  handful of importance weights reached 100,000+ and the MLB effective sample size was ~0. The model is now blended with
  1% uniform over the pitcher's allowed actions (MU_EPS), a standard propensity floor. Nothing else changed: the grid,
  the floors (x = 2%, overlap 0.85, ESS 0.10), the ranking and the flatness rule are as written above.

JOB 6 (core 3) changes, written before any job 6 replay number was seen:
  - no settings are picked from the replay any more (HS humility is Drew's 0.010; the grid and the pick are retired);
  - the engine's caution k (value = expected runs + k x SE, k = 1 Drew's stated rule) is the replay's only axis:
    k = 1 is the result; k = 0.5 and 2 are sensitivity only (2024), k = 0 is the reference (the mean game);
  - the 2024 development replay uses the le2023 fit set (with its own kind term and the calibration layer), so the
    engine has not seen 2024's outcomes; the 2025 confirmation uses the le2024 fit set at k = 1 only;
  - everything else (data, actions, behaviour model with its 1% floor, run values, DR estimator, bootstrap, overlap and
    ESS floors 0.85 / 0.10, the pass rule) is unchanged from job 5.
  DEVIATION (after the 2024 development replay, before 2025): HS's direct model Q(x, kind) is the engine's outcome at
  the REAL location mix of that kind (Single-A's, deconvolved from Statcast <= the season before; v14/calib.py aims), not
  at V1.4's own target split. HS actions are kinds; the real rewards come from real locations; with V1.4's split the
  direct part valued V1.4's aim points, which the HS replay cannot see (even real pitchers' own kind mix showed a direct
  part of -1.05 vs a correction of +1.33 on 2024). The DR estimate stays unbiased for either Q (Q only splits it into
  direct + correction and changes its variance); the job 5 form is reported alongside (q_v14split).

    python v14/replay.py frames                     # build the replay frames (pool)
    python v14/replay.py cache --label L            # engine calls (V14_FITSET) for every situation x k; V1.3 (pool)
    python v14/replay.py dev --label L              # 2024 development replay at every k -> v14/results/g7dev_2024_L.json
    python v14/replay.py confirm --label L          # 2025, k = 1: G7 -> v14/results/g7_<label>.json (and G3: calib.py)
"""
import json
import math
import os
import pickle
import sys
import time

for _k in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ.setdefault(_k, "1")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path[:0] = [os.path.join(ROOT, "readthrough"), ROOT]

import numpy as np
import pandas as pd

SEED = 20261202
MU_EPS = 0.01       # DEVIATION (after seeing the 2024 ESS, before 2025): see the docstring
B = 200
X_OVERLAP = 0.02
OVERLAP_FLOOR = 0.85
ESS_FLOOR = 0.10
PRIOR = (0.010, 0.1)        # humility (HS: Drew's ruling) and sharpness x, every level (stated priors)
K_GRID = (1.0, 0.5, 2.0, 0.0)   # job 6: k = 1 is the result, 0.5 / 2 sensitivity, 0 the mean-game reference
KINDS = ("FB", "CB", "SL", "CH")
KIND_NAME = {"FB": "Fastball", "CB": "Curveball", "SL": "Slider", "CH": "Changeup"}
REGIONS = ("heart", "up", "down", "glove", "arm", "chase_up", "chase_down", "off_glove", "off_arm")
EVENTS = ("ball", "hbp", "called", "whiff", "foul", "inplay")
BCLASS = ("empty", "r1", "risp")
ARS_MASKS = list(range(8))             # bit 0 CB, bit 1 SL, bit 2 CH; fastball always
LEVEL_ENGINE = {"HS": "hs", "MLB": "mlb", "D1": "college_d1", "D2": "college_d2", "D3": "college_d3"}
SEASONS = {"HS": (2022, 2023, 2024, 2025), "MLB": (2021, 2022, 2023, 2024, 2025)}
COLLEGE_SEASON = 2025


def data_out():
    from hitter_data.v14_common import OUT
    d = os.path.join(OUT, "job5", "replay")
    os.makedirs(d, exist_ok=True)
    return d


RES = os.path.join(HERE, "core", "results")


def log(m):
    print(f"[{time.strftime('%H:%M:%S')}] {m}", flush=True)


def pool(fn, items, workers=None):
    from hitter_data.v14_common import pool_map
    return pool_map(fn, items, workers=workers or max(1, (os.cpu_count() or 4) - 2))


# ====================================================================================================== frames
def arsenal_masks(df):
    """per pitcher-season: kinds >= 3% of his pitches; mask bits CB/SL/CH; has_fb"""
    g = df.groupby(["season", "pid", "kind"]).size().unstack(fill_value=0)
    for k in range(4):
        if k not in g.columns:
            g[k] = 0
    tot = g.sum(axis=1)
    share = g.div(tot, axis=0)
    has = share >= 0.03
    mask = has[1].astype(int) + 2 * has[2].astype(int) + 4 * has[3].astype(int)
    out = pd.DataFrame({"mask": mask, "has_fb": has[0]}).reset_index()
    return out


def region_of(px, pz, top, bot, stand, same):
    x = px * 12.0 * np.where(stand == "R", -1.0, 1.0)             # + = inside to the batter
    mid, half = (top + bot) / 2.0, (top - bot) / 2.0
    z = (pz - mid) / np.where(half > 0.1, half, np.nan) * 12.0
    reg = np.full(len(px), -1)
    inz = (np.abs(x) <= 10) & (np.abs(z) <= 12)
    glove_in = ~same                                              # glove side = away for a same-side hitter
    in_side = x > 0
    glove_side = np.where(glove_in, in_side, ~in_side)
    reg[inz & (np.abs(z) <= 4) & (np.abs(x) <= 10 / 3)] = 0
    reg[inz & (z > 4)] = 1
    reg[inz & (z < -4)] = 2
    mside = inz & (np.abs(z) <= 4) & (np.abs(x) > 10 / 3)
    reg[mside & glove_side] = 3
    reg[mside & ~glove_side] = 4
    reg[(z > 12)] = 5
    reg[(z < -12)] = 6
    off = (np.abs(z) <= 12) & (np.abs(x) > 10)
    reg[off & glove_side] = 7
    reg[off & ~glove_side] = 8
    reg[np.isnan(x) | np.isnan(z)] = -1
    return reg


def frame_hs():
    from hitter_data.v14_cache import load
    from hitter_data.v14_outcomes import hs_runs
    from hitter_data.guard_2026 import check_rows
    cols = ["season", "g", "pa", "pn", "inning", "top", "ci", "o", "bi", "sd", "y", "kind", "pid", "br", "rr", "run_ok"]
    d = load("hs", SEASONS["HS"], columns=cols)
    check_rows(d["season"], "job5 replay hs")
    d = d.sort_values(["season", "g", "pa", "pn"], kind="stable").reset_index(drop=True)
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    d["runs"] = hs_runs(d)
    bi = d["bi"].to_numpy()
    out = pd.DataFrame({"season": d["season"].astype(int), "game": d["game"], "pid": d["pid"].astype(np.int64),
                        "ci": d["ci"].astype(int), "kind": d["kind"].astype(int), "side": d["sd"].astype(int),
                        "outs": d["o"].astype(int),
                        "bclass": np.where(bi == 0, 0, np.where(bi == 1, 1, 2)), "event": d["y"].astype(int),
                        "runs": d["runs"], "region": -1})
    return out


def frame_mlb():
    from hitter_data.v14_cache import load
    from hitter_data.guard_2026 import check_rows
    from hitter_data.v14_outcomes import SC_KIND
    cols = ["season", "game_date", "game_pk", "pitcher", "pitch_type", "balls", "strikes", "description", "events",
            "delta_run_exp", "at_bat_number", "pitch_number", "des", "stand", "p_throws", "outs_when_up", "on_1b",
            "on_2b", "on_3b", "plate_x", "plate_z", "sz_top", "sz_bot"]
    d = load("sc_MLB", SEASONS["MLB"], columns=cols)
    check_rows(d["game_date"], "job5 replay mlb", kind="date")
    d = d[d["balls"].between(0, 3) & d["strikes"].between(0, 2)]
    desc = d["description"].fillna("").astype(str)
    ev = d["events"].fillna("").astype(str)
    bunt = desc.isin(["foul_bunt", "missed_bunt", "bunt_foul_tip"]) | ev.isin(["sac_bunt", "sac_bunt_double_play"]) | \
        d["des"].fillna("").astype(str).str.contains(" bunt", regex=False)
    d = d[~bunt].sort_values(["game_pk", "at_bat_number", "pitch_number"], kind="stable").reset_index(drop=True)
    desc = d["description"].fillna("").astype(str).to_numpy()
    two = d["strikes"].to_numpy() == 2
    e = np.full(len(d), -1)
    e[np.isin(desc, ("ball", "blocked_ball", "pitchout", "automatic_ball"))] = 0
    e[desc == "hit_by_pitch"] = 1
    e[desc == "called_strike"] = 2
    e[np.isin(desc, ("swinging_strike", "swinging_strike_blocked")) | ((desc == "foul_tip") & two)] = 3
    e[(desc == "foul") | ((desc == "foul_tip") & ~two)] = 4
    e[desc == "hit_into_play"] = 5
    b1, b2, b3 = (d[c].notna().to_numpy() for c in ("on_1b", "on_2b", "on_3b"))
    stand, thr = d["stand"].astype(str).to_numpy(), d["p_throws"].astype(str).to_numpy()
    same = stand == thr
    out = pd.DataFrame({"season": d["season"].astype(int), "game": d["game_pk"].astype(np.int64),
                        "pid": d["pitcher"].fillna(0).astype(np.int64), "ci": (d["balls"] * 3 + d["strikes"]).astype(int),
                        "kind": d["pitch_type"].map(SC_KIND).fillna(-1).astype(int),
                        "side": np.where(np.isin(stand, ("R", "L")) & np.isin(thr, ("R", "L")), np.where(same, 0, 1), 2),
                        "outs": pd.to_numeric(d["outs_when_up"], errors="coerce").fillna(-1).astype(int),
                        "bclass": np.where(b2 | b3, 2, np.where(b1, 1, 0)), "event": e,
                        "runs": pd.to_numeric(d["delta_run_exp"], errors="coerce").to_numpy(float)})
    out["region"] = region_of(pd.to_numeric(d["plate_x"], errors="coerce").to_numpy(float),
                              pd.to_numeric(d["plate_z"], errors="coerce").to_numpy(float),
                              pd.to_numeric(d["sz_top"], errors="coerce").to_numpy(float),
                              pd.to_numeric(d["sz_bot"], errors="coerce").to_numpy(float), stand, same)
    return out


def frame_college(level):
    from hitter_data.v14_cache import load
    from hitter_data.guard_2026 import check_rows
    d = load(f"college_{level}", (COLLEGE_SEASON,), columns=["season", "g", "ci", "o", "bi", "sd", "y"])
    check_rows(d["season"], f"job5 g3 college {level}")
    bi = d["bi"].to_numpy()
    return pd.DataFrame({"season": d["season"].astype(int), "game": d["season"].astype(np.int64) * 1_000_000 + d["g"],
                         "ci": d["ci"].astype(int), "side": d["sd"].astype(int), "outs": d["o"].astype(int),
                         "bclass": np.where(bi == 0, 0, np.where(bi == 1, 1, 2)), "event": d["y"].astype(int)})


def frame_job(level):
    p = os.path.join(data_out(), f"frame_{level}.parquet")
    if os.path.exists(p):
        return level, "cached"
    if level in ("D1", "D2", "D3"):
        df = frame_college(level)
    else:
        df = frame_hs() if level == "HS" else frame_mlb()
        am = arsenal_masks(df[df["kind"].between(0, 3)])
        df = df.merge(am, on=["season", "pid"], how="left")
        df["mask"] = df["mask"].fillna(-1).astype(int)
        df["has_fb"] = df["has_fb"].fillna(False).astype(bool)
        k = df["kind"].to_numpy()
        m = df["mask"].to_numpy()
        in_ars = (k == 0) | ((k >= 1) & (k <= 3) & ((m >> np.clip(k - 1, 0, 2)) & 1).astype(bool))
        keep = (df["kind"].between(0, 3) & df["has_fb"] & in_ars & (df["side"] < 2) & df["outs"].between(0, 2)
                & (df["event"] >= 0)).to_numpy().copy()
        if level == "MLB":
            keep &= df["runs"].notna().to_numpy() & (df["region"] >= 0).to_numpy()
        else:
            keep &= df["runs"].notna().to_numpy()
        stats = dict(rows=int(len(df)), kept=int(keep.sum()))
        df = df[keep].reset_index(drop=True)
        json.dump(stats, open(p.replace(".parquet", "_stats.json"), "w"))
    df.to_parquet(p + ".tmp")
    os.replace(p + ".tmp", p)
    return level, len(df)


# ====================================================================================================== engine cache
def state_list(level):
    if level in ("D1", "D2", "D3"):
        return [(7, side, outs, bc) for side in (0, 1) for outs in range(3) for bc in range(3)]
    return [(mask, side, outs, bc) for mask in ARS_MASKS for side in (0, 1) for outs in range(3) for bc in range(3)]


def make_arsenal(mask, e):
    ks = ["FB"] + [k for j, k in enumerate(("CB", "SL", "CH")) if (mask >> j) & 1]
    return [e.Pitch(name=KIND_NAME[k], kind=k, grade=3, command=3, conf=0.8) for k in ks]


def make_sit(e, level, side, outs, bc, b=0, k=0):
    bases = (False, False, False) if bc == 0 else ((True, False, False) if bc == 1 else (False, True, False))
    return e.Situation(balls=b, strikes=k, outs=outs, bases=bases, level=LEVEL_ENGINE[level], same_side=(side == 0),
                       inning=4, batters_faced=8, pitch_count=45)


def v14_job(spec):
    """one situation (arsenal, side, outs, bases) at one caution k: the table once, then the root at all 12 counts"""
    level, st, k_se = spec
    hum, x = PRIOR
    from dataclasses import replace
    import engine as e
    from v14.core import call as Cc
    mask, side, outs, bc = st
    ars = make_arsenal(mask, e)
    s0 = make_sit(e, level, side, outs, bc)
    opts = {"humility": hum, "sharp": 1.0 / x, "k_se": k_se}
    ctx = Cc.Ctx(list(ars), s0, opts)
    tab = Cc.solve_table(ctx)
    res = {}
    for ci in range(12):
        b, k = divmod(ci, 3)
        ctx.s = replace(s0, balls=b, strikes=k)
        root = Cc.Root(ctx, tab)
        r = root.solve()
        M = r["M0"] + (r["F"] * r["V"] if r["F"] is not None else 0.0)
        res[ci] = dict(pi=r["pi"].astype(np.float32), M=M.astype(np.float32),
                       P=r["P"].astype(np.float32) if k_se == 1.0 else None,
                       Vt=root.Vt.astype(np.float32) if k_se == 1.0 else None,
                       sits=[(nm, j) for nm, j in ctx.sits], conv=bool(r["conv"]))
    names = [p.name for p in ars]
    kinds = [p.kind for p in ars]
    return (level, st, k_se), dict(res=res, names=names, kinds=kinds, lam=ctx.lam, T=ctx.T)


def v13_job(spec):
    level, st = spec
    from dataclasses import replace
    import engine as e
    mask, side, outs, bc = st
    ars = make_arsenal(mask, e)
    tab = None
    out = {}
    for ci in range(12):
        b, k = divmod(ci, 3)
        s = make_sit(e, level, side, outs, bc, b, k)
        _, dist, tab, _ = e.call_v08(ars, s, rng=None, exclude=None, tab=tab)
        out[ci] = [(float(v), p.kind, q) for v, _f, p, q in dist]
    return (level, st), out


def cache(label, ks=K_GRID):
    items = [(level, st, k) for level in ("HS", "MLB") for st in state_list(level) for k in ks]
    t0 = time.time()
    res = pool(v14_job, items)
    t1 = time.time()
    log(f"v14 engine calls ({os.environ.get('V14_FITSET')}): {len(items)} situations x 12 counts in {t1 - t0:.0f} s")
    pickle.dump(dict(res), open(os.path.join(data_out(), f"v14_cache_{label}.pkl"), "wb"))
    p13 = os.path.join(data_out(), "v13_cache.pkl")
    if not os.path.exists(p13):                              # V1.3 is unchanged: its calls are cached once
        items13 = [(lv, st) for lv in ("HS", "MLB") for st in state_list(lv)]
        r13 = pool(v13_job, items13)
        pickle.dump(dict(r13), open(p13, "wb"))
    json.dump(dict(v14_situations=len(items), v14_secs=round(t1 - t0, 1), fit_set=os.environ.get("V14_FITSET")),
              open(os.path.join(data_out(), f"cache_timing_{label}.json"), "w"))


# ====================================================================================================== miss -> regions
def ncdf(x):
    from scipy.special import ndtr
    return ndtr(x)


def region_probs(mx, mz, sx, sz, same):
    """Pr(region) for a normal miss around aim (mx, mz) (+x = inside), REGIONS order"""
    xe = np.array([-np.inf, -10.0, -10 / 3, 10 / 3, 10.0, np.inf])
    ze = np.array([-np.inf, -12.0, -4.0, 4.0, 12.0, np.inf])
    px = np.diff(ncdf((xe - mx) / sx))
    pz = np.diff(ncdf((ze - mz) / sz))
    G = np.outer(pz, px)                                    # rows z bins (low..high), cols x bins (away..in)
    out = np.zeros(9)
    out[0] = G[2, 2]
    out[1] = G[3, 1:4].sum()
    out[2] = G[1, 1:4].sum()
    in_mid, away_mid = G[2, 3], G[2, 1]
    in_off, away_off = G[1:4, 4].sum(), G[1:4, 0].sum()
    if same:          # glove side = away
        out[3], out[4], out[7], out[8] = away_mid, in_mid, away_off, in_off
    else:
        out[3], out[4], out[7], out[8] = in_mid, away_mid, in_off, away_off
    out[5] = G[4, :].sum()
    out[6] = G[0, :].sum()
    return out


_MISS = {}


def miss_sd(kind):
    if not _MISS:
        from v14.core import world as W
        _MISS.update(W.miss_sd())
    k = {"FB": "FB", "SI": "FB", "FC": "FB", "SL": "SL", "CB": "CB", "CH": "CH"}[kind]
    return _MISS.get(f"MLB|{k}|mid command", (8.0, 10.0))


def v14_target_regions(kinds, same):
    """R[a, region] for every V1.4 call (pitch x target)"""
    from v14.core import calls as CL
    out = []
    for kd in kinds:
        sx, sz = miss_sd(kd)
        for t in CL.TGT:
            mx, mz = CL.center_in(t, same)
            out.append(region_probs(mx, mz, sx, sz, same))
    return np.array(out)


def v13_region(kind, q, same):
    import engine as e
    if q == "chase":
        mx, mz = (0.0, -18.0) if kind in ("SL", "CB", "CH") else (0.0, 18.0)
    else:
        mx, mz = e.GEO_Q[q]
    sx, sz = miss_sd(kind)
    return region_probs(mx, mz, sx, sz, same)


# ====================================================================================================== tables per grid
REGION_TGT = {0: ("zone",), 1: ("up",), 2: ("down",), 3: ("glove",), 4: ("arm",), 5: ("chase_up",), 6: ("chase_down",)}


def off_targets(same, glove):
    side = ("away" if same else "in") if glove else ("in" if same else "away")
    return (f"up_{side}", f"down_{side}")


def state_tables(level, cache14, cache13, mu_state, vbar, k, aimw=None):
    """per situation key (mask, side, outs, bc, ci): pi14 [actions], pi13 [actions], Q [actions], act_ok mask, also the
    predicted event chances per action (for G3). Actions: HS kind (4); MLB kind x region (36)."""
    from v14.core import calls as CL
    TG = {t: i for i, t in enumerate(CL.TGT)}
    nreg = 1 if level == "HS" else 9
    out = {}
    for st in state_list(level):
        mask, side, outs, bc = st
        same = side == 0
        e14 = cache14[(level, st, k)]
        base = cache14[(level, st, 1.0)]
        kinds = e14["kinds"]
        kidx = [KINDS.index(k) for k in kinds]
        nT = len(CL.TGT)
        lam = e14["lam"]
        Rg = v14_target_regions(kinds, same) if level == "MLB" else None
        for ci in range(12):
            r = e14["res"][ci]
            pi, M = r["pi"].astype(float), r["M"].astype(float)
            P = base["res"][ci]["P"].astype(float)
            Vt = base["res"][ci]["Vt"].astype(float)
            key = st + (ci,)
            mu = mu_state.get(key)
            if mu is None:
                continue
            mu = mu.reshape(4, nreg)
            # real usage over calls: mu's kind shares, split over targets as V1.4 splits each kind (broad uniform if 0)
            q = np.zeros(len(pi))
            pk = pi.reshape(len(kinds), nT)
            for i, kj in enumerate(kidx):
                w = pk[i].copy()
                if w.sum() <= 1e-12:
                    w = np.zeros(nT)
                    w[list(CL.BROAD)] = 1.0
                q[i * nT:(i + 1) * nT] = mu[kj].sum() * w / w.sum()
            u = q @ M
            z = lam * (u - u.max())
            sg = np.exp(z)
            sg /= sg.sum()
            Pc = np.einsum("ase,s->ae", P, sg)                # [A, 9]
            ev = np.stack([Pc[:, 0] + Pc[:, 1], Pc[:, 2], Pc[:, 3], Pc[:, 4], Pc[:, 5], Pc[:, 6:9].sum(1)], 1)
            live = Pc.sum(1) > 1e-9
            pip = Pc[:, 6:9].sum(1)
            cv = np.where(pip > 1e-12, (np.einsum("ase,s->ae", P[:, :, 6:9] * Vt, sg)).sum(1) / np.maximum(pip, 1e-12), 0.0)
            wq = q * pip * live
            cvbar = (wq * cv).sum() / max(wq.sum(), 1e-12)
            vb = vbar[(ci, outs * 3 + bc)]                      # [6] event run values
            Qc = ev[:, :5] @ vb[:5] + ev[:, 5] * (vb[5] + (cv - cvbar))
            Qc = np.where(live, Qc, np.nan)
            evc = np.where(live[:, None], ev, np.nan)
            nA = 4 * nreg
            pi14 = np.zeros(nA)
            Q = np.full(nA, np.nan)
            Qv = np.full(nA, np.nan)
            EV = np.full((nA, 6), np.nan)
            EVk = np.full((4, 6), np.nan)
            for i, kj in enumerate(kidx):
                sl = slice(i * nT, (i + 1) * nT)
                wk = pk[i].copy()
                if wk.sum() <= 1e-12:
                    wk = np.zeros(nT)
                    wk[list(CL.BROAD)] = 1.0
                wk = wk * live[sl]
                EVk[kj] = np.nansum(wk[:, None] * evc[sl], 0) / wk.sum()
                if level == "HS":
                    pi14[kj] = pk[i].sum()
                    w = pk[i].copy()
                    if w.sum() <= 1e-12:
                        w = np.zeros(nT)
                        w[list(CL.BROAD)] = 1.0
                    ok = live[sl]
                    ww = w * ok
                    Qv[kj] = np.nansum(ww * Qc[sl]) / ww.sum()
                    if aimw is not None:                       # job 6: Q at the real location mix (the deviation)
                        ww = aimw[ci, kj, side] * ok
                    Q[kj] = np.nansum(ww * Qc[sl]) / ww.sum()
                    EV[kj] = np.nansum(ww[:, None] * evc[sl], 0) / ww.sum()
                else:
                    pi14[kj * 9:(kj + 1) * 9] = pk[i] @ Rg[sl]
                    for rg in range(9):
                        if rg in REGION_TGT:
                            ts = REGION_TGT[rg]
                        else:
                            ts = off_targets(same, rg == 7)
                        ids = [i * nT + TG[t] for t in ts]
                        if not any(live[a] for a in ids):
                            ids = [i * nT + TG[t] for t in (off_targets(same, True) + off_targets(same, False)
                                                             if rg in (5, 6) else ("zone",))]
                            if rg == 5:
                                ids = [i * nT + TG[t] for t in ("up_in", "up_away")]
                            if rg == 6:
                                ids = [i * nT + TG[t] for t in ("down_in", "down_away")]
                        ids = [a for a in ids if live[a]]
                        Q[kj * 9 + rg] = float(np.mean(Qc[ids]))
                        EV[kj * 9 + rg] = evc[ids].mean(0)
            # V1.3
            pi13 = np.zeros(nA)
            for v, kd, qq in cache13[(level, st)][ci]:
                kj = KINDS.index(kd)
                if level == "HS":
                    pi13[kj] += v
                else:
                    pi13[kj * 9:(kj + 1) * 9] += v * v13_region(kd, qq, same)
            pi13 /= max(pi13.sum(), 1e-12)
            if level != "HS":
                Qv = Q
            out[key] = dict(pi14=pi14 / pi14.sum(), pi13=pi13, Q=Q, Qv=Qv, EV=EV, EVk=EVk)
    return out


# ====================================================================================================== behaviour model, run values
def fit_mu(df, level, alpha=20.0):
    nreg = 1 if level == "HS" else 9
    nA = 4 * nreg
    a = df["kind"].to_numpy() * nreg + (df["region"].to_numpy() if level == "MLB" else 0)
    keys = {}
    cols = {"full": ["mask", "side", "outs", "bclass", "ci"], "cas": ["mask", "side", "ci"], "ca": ["mask", "ci"],
            "c": ["ci"]}
    for nm, cs in cols.items():
        g = pd.DataFrame({c: df[c].to_numpy() for c in cs})
        g["a"] = a
        t = g.groupby(cs + ["a"]).size().unstack(fill_value=0)
        for c in range(nA):
            if c not in t.columns:
                t[c] = 0
        t = t[list(range(nA))]
        keys[nm] = {(k if isinstance(k, tuple) else (k,)): v.astype(float) for k, v in zip(t.index, t.to_numpy())}
    out = {}
    for st in state_list(level):
        mask, side, outs, bc = st
        allowed = np.zeros(nA)
        for j in range(4):
            if j == 0 or (mask >> (j - 1)) & 1:
                allowed[j * nreg:(j + 1) * nreg] = 1.0
        for ci in range(12):
            c0 = keys["c"].get((ci,), np.ones(nA)) * allowed
            m = (c0 + 1e-3 * allowed) / (c0 + 1e-3 * allowed).sum()
            for nm, kk in (("ca", (mask, ci)), ("cas", (mask, side, ci)), ("full", (mask, side, outs, bc, ci))):
                n = keys[nm].get(kk, np.zeros(nA)) * allowed
                m = (n + alpha * m) / (n.sum() + alpha)
            out[st + (ci,)] = (1.0 - MU_EPS) * m + MU_EPS * allowed / allowed.sum()
    return out


def fit_vbar(df):
    """mean run value by count x (outs, bases class) x event; sparse cells shrink to the count x event mean (20)"""
    g = df.groupby(["ci", "event"])["runs"].agg(["sum", "size"])
    full = df.assign(bo=df["outs"] * 3 + df["bclass"]).groupby(["ci", "bo", "event"])["runs"].agg(["sum", "size"])
    out = {}
    for ci in range(12):
        for bo in range(9):
            v = np.zeros(6)
            for e_ in range(6):
                s0, n0 = (g.loc[(ci, e_)] if (ci, e_) in g.index else (0.0, 0))
                m0 = s0 / n0 if n0 else 0.0
                s1, n1 = (full.loc[(ci, bo, e_)] if (ci, bo, e_) in full.index else (0.0, 0))
                v[e_] = (s1 + 20.0 * m0) / (n1 + 20.0)
            out[(ci, bo)] = v
    return out


# ====================================================================================================== the replay
def replay(level, eval_season, label, ks=K_GRID, keep_detail=False):
    df = pd.read_parquet(os.path.join(data_out(), f"frame_{level}.parquet"), filters=[("season", "<=", eval_season)])
    assert df["season"].max() <= eval_season
    train = df[df["season"] < eval_season]
    ev = df[df["season"] == eval_season].reset_index(drop=True)
    cache14 = pickle.load(open(os.path.join(data_out(), f"v14_cache_{label}.pkl"), "rb"))
    cache13 = pickle.load(open(os.path.join(data_out(), "v13_cache.pkl"), "rb"))
    aimw = None
    if level == "HS":
        ap = os.path.join(data_out().replace(os.path.join("job5", "replay"), os.path.join("core3", "calib")),
                          f"aims_le{eval_season - 1}.json")
        aimw = np.asarray(json.load(open(ap))["src"]["A"]["weights"])
    mu_state = fit_mu(train, level)
    vbar = fit_vbar(train)
    nreg = 1 if level == "HS" else 9
    keys = list(zip(ev["mask"], ev["side"], ev["outs"], ev["bclass"], ev["ci"]))
    kid = {k: i for i, k in enumerate(sorted(set(keys)))}
    ki = np.array([kid[k] for k in keys])
    a_obs = ev["kind"].to_numpy() * nreg + (ev["region"].to_numpy() if level == "MLB" else 0)
    r = ev["runs"].to_numpy(float)
    games, ginv = np.unique(ev["game"].to_numpy(), return_inverse=True)
    G = len(games)
    MU = np.stack([mu_state[k] for k in sorted(kid, key=kid.get)])          # [K, nA]
    rng = np.random.default_rng(SEED)
    Wb = rng.multinomial(G, np.full(G, 1.0 / G), size=B).astype(float)     # [B, G]
    n_g = np.bincount(ginv, minlength=G).astype(float)
    tot_n = Wb @ n_g
    mu_i = MU[ki, a_obs]

    def agg(x):
        """point and bootstrap means of a per-pitch quantity"""
        s = np.bincount(ginv, weights=x, minlength=G)
        return s.sum() / len(x), (Wb @ s) / tot_n
    res = {"N": int(len(ev)), "games": int(G), "behaviour": {}}
    pr, pb = agg(r)
    res["behaviour"] = dict(runs_per_100=100 * pr)
    H_mu = float(np.mean([-(m * np.log(np.maximum(m, 1e-12))).sum() for m in
                          (MU.reshape(len(MU), 4, nreg).sum(2))[ki[::max(1, len(ki) // 20000)]]]))
    grid = []
    detail = {}
    for k_se in ks:
        if True:
            T = state_tables(level, cache14, cache13, mu_state, vbar, k_se, aimw)
            order = sorted(kid, key=kid.get)
            P14 = np.stack([T[k]["pi14"] for k in order])
            P13 = np.stack([T[k]["pi13"] for k in order])
            Q = np.stack([T[k]["Q"] for k in order])
            Qn = np.nan_to_num(Q, nan=0.0)
            Qi = Qn[ki, a_obs]
            row = dict(k=k_se, humility=PRIOR[0], x=PRIOR[1], sharpness=1.0 / PRIOR[1])
            if level == "HS":                                  # the job 5 form of Q (V1.4's own split), for continuity
                Qv = np.nan_to_num(np.stack([T[k]["Qv"] for k in order]), nan=0.0)
                dmv = (P14 * Qv).sum(1)[ki]
                cv = (P14[ki, a_obs] / mu_i) * (r - Qv[ki, a_obs])
                row["q_v14split"] = dict(direct_runs_per_100=100 * agg(dmv)[0], correction_runs_per_100=100 * agg(cv)[0],
                                         dr_runs_per_100=100 * agg(dmv + cv)[0])
            for nm, PI in (("v14", P14), ("v13", P13), ("behaviour_model", MU)):
                dm = (PI * Qn).sum(1)[ki]
                w = PI[ki, a_obs] / mu_i
                corr = w * (r - Qi)
                dr = dm + corr
                p_dm, b_dm = agg(dm)
                p_c, b_c = agg(corr)
                p_dr, b_dr = agg(dr)
                sv, sb = pr - p_dr, pb - b_dr
                ess = w.sum() ** 2 / (w ** 2).sum()
                ovl = (PI * (MU >= X_OVERLAP)).sum(1)[ki].mean()
                row[nm] = dict(dr_runs_per_100=100 * p_dr, direct_runs_per_100=100 * p_dm,
                               correction_runs_per_100=100 * p_c, saved_vs_actual_per_100=100 * sv,
                               saved_se=100 * float(sb.std(ddof=1)), saved_lo=100 * float(np.quantile(sb, 0.025)),
                               saved_hi=100 * float(np.quantile(sb, 0.975)), ess=float(ess), ess_frac=float(ess / len(r)),
                               overlap=float(ovl), max_weight=float(w.max()))
                row["_b_" + nm] = b_dr
            d13 = row["_b_v13"] - row["_b_v14"]
            row["v14_vs_v13"] = dict(saved_per_100=100 * (row["v13"]["dr_runs_per_100"] - row["v14"]["dr_runs_per_100"]) / 100,
                                     lo=100 * float(np.quantile(d13, 0.025)), hi=100 * float(np.quantile(d13, 0.975)),
                                     se=100 * float(d13.std(ddof=1)))
            Hk = P14.reshape(len(P14), 4, nreg).sum(2)
            row["entropy_v14"] = float(np.mean((-(Hk * np.log(np.maximum(Hk, 1e-12))).sum(1))[ki]))
            row["entropy_real"] = H_mu
            row["fb_share_v14"] = float(Hk[ki, 0].mean())
            row["fb_share_real"] = float((ev["kind"] == 0).mean())
            row["eligible"] = bool(row["v14"]["overlap"] >= OVERLAP_FLOOR and row["v14"]["ess_frac"] >= ESS_FLOOR)
            grid.append(row)
            if keep_detail:
                detail[k_se] = dict(T=T, order=order, ki=ki, a_obs=a_obs, ev=ev)
            log(f"{level} {eval_season} k {k_se}: v14 saved {row['v14']['saved_vs_actual_per_100']:+.3f} "
                f"[{row['v14']['saved_lo']:+.3f}, {row['v14']['saved_hi']:+.3f}] ovl {row['v14']['overlap']:.3f} "
                f"ess {row['v14']['ess_frac']:.3f}; vs v13 {row['v14_vs_v13']['saved_per_100']:+.3f}")
    res["grid"] = grid
    return res, detail


def g7_row(g):
    return {k: v for k, v in g.items() if not k.startswith("_b_")}


def dev(label):
    """2024 development replay (le2023 engine): every k; nothing is picked from it"""
    out = {"about": "job 6: the 2024 development replay at k = 1 (the result), 0.5 / 2 (sensitivity) and 0 (the mean "
                    "game); engine fit set " + str(os.environ.get("V14_FITSET")) + "; behaviour model and run values "
                    "fit on <= 2023. Floors: overlap 0.85, ESS 0.10 (not lowered).", "levels": {}}
    for level in ("HS", "MLB"):
        res, _ = replay(level, 2024, label)
        out["levels"][level] = dict(N=res["N"], games=res["games"], behaviour_runs_per_100=res["behaviour"]["runs_per_100"],
                                    by_k={str(g["k"]): g7_row(g) for g in res["grid"]})
    json.dump(out, open(os.path.join(HERE, "results", f"g7dev_2024_{label}.json"), "w"), indent=1, default=float)


# ====================================================================================================== confirm (G7; G3 is v14/calib.py)
def confirm(label, out_label):
    """2025, looked at once (seen once before in job 5): the le2024 engine at k = 1; pass rule unchanged"""
    g7 = {"about": "job 6 G7: 2025 replay (seen once before: job 5 opened 2025 once), the le2024 engine at k = 1, "
                   "method committed before this run (v14/replay.py, docs/PREREG_v14_core3.md)", "levels": {}}
    for level in ("HS", "MLB"):
        res, _ = replay(level, 2025, label, ks=(1.0,))
        g = res["grid"][0]
        v = g["v14"]
        ok = v["saved_lo"] > 0 and g["v14_vs_v13"]["lo"] > 0
        g7["levels"][level] = dict(k=1.0, N=res["N"], games=res["games"], behaviour_runs_per_100=res["behaviour"]["runs_per_100"],
                                   v14=v, v13=g["v13"], behaviour_model=g["behaviour_model"], v14_vs_v13=g["v14_vs_v13"],
                                   fb_share_v14=g["fb_share_v14"], fb_share_real=g["fb_share_real"],
                                   entropy_v14=g["entropy_v14"], entropy_real=g["entropy_real"],
                                   floors=dict(overlap=OVERLAP_FLOOR, ess=ESS_FLOOR,
                                               overlap_ok=bool(v["overlap"] >= OVERLAP_FLOOR),
                                               ess_ok=bool(v["ess_frac"] >= ESS_FLOOR)),
                                   pass_rule="lower 95% bound of runs saved > 0 vs actual AND vs V1.3", passed=bool(ok))
    g7["levels"]["college"] = dict(status="not possible", why="college data has no pitch types or locations")
    g7["ok"] = all(g7["levels"][lv]["passed"] for lv in ("HS", "MLB"))
    g7["status"] = "PASS" if g7["ok"] else "FAIL"
    json.dump(g7, open(os.path.join(HERE, "results", f"g7_{out_label}.json"), "w"), indent=1, default=float)
    log(f"G7 {g7['status']}")


def main():
    a = sys.argv[1:]
    os.environ.setdefault("PITCHIQ_DATA", r"C:\dev\pitchiq-data-final")
    label = a[a.index("--label") + 1] if "--label" in a else None
    if a[0] == "frames":
        log(pool(frame_job, ["HS", "MLB", "D1", "D2", "D3"], workers=5))
    elif a[0] == "cache":
        cache(label, ks=(1.0,) if "--k1" in a else K_GRID)
    elif a[0] == "dev":
        dev(label)
    elif a[0] == "confirm":
        confirm(label, a[a.index("--out") + 1])


if __name__ == "__main__":
    main()
