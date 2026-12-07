"""V1.4 job 8: measure the setups (Part A) and pitch profiles (Part B) Drew approved, Dec 5-6. Measurement only: no
engine code, no bundle change. Pro Statcast caches (fit 2021-2023, confirm 2024-2025); HS 2022-2023 for the HS check.

Drew's rulings in this session (Dec 6), on gaps the prompt asked to be raised:
  * called zone: build.py's `called_edges` method run on each level's own data, per level x season x batter side;
  * misses: Single-A low command (FB, SI, FC use FB), as jobs 2 and 5;
  * AAA Statcast exists only from 2023: fit = MLB and Single-A 2021-2023 + AAA 2023; confirm = all three 2024-2025;
  * doors (setup 8) are not terms (they are unions of base cells): read straight from the step 3 base cells as a
    comparison, named third vs middle third, opposite and same side, 1,000 game re-draws, aimed = x P(lands in third);
  * aimed sizes use the Single-A zone, pitch-weighted (the bundle's zone_geometry);
  * location terms: region = that third, in zone, aimed at its middle (one factor);
  * pitches dropped in step 1 keep their place in the order like `other`, match nothing, are never payoff rows.

    python -m v14.job8.run prep      # step 1-2 + zones + sequence features      -> $PITCHIQ_DATA/fits/v14/job8/rows_*.parquet
    python -m v14.job8.run base      # step 3 (cross-fit base P), fit and confirm  -> base_*.npz
    python -m v14.job8.run design    # step 4 + term flags                         -> X_*.npz, terms.json
    python -m v14.job8.run fit       # steps 5, 6, 8, 9, 10, 11, doors, in-play    -> main.json
    python -m v14.job8.run boot      # step 7: 1,000 game re-draws (parallel)      -> boot/*.npz
    python -m v14.job8.run report    # setups_measured.json + REPORT_job8.md
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json
import sys
import time

import numpy as np
import pandas as pd
import scipy.sparse as sp
from scipy.optimize import minimize
from scipy.special import ndtr

from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, ROOT, WORKERS, pool_map

OUT = os.path.join(DATA, "fits", "v14", "job8")
BOOT_DIR = os.path.join(OUT, "boot")
REPO_OUT = os.path.join(ROOT, "v14", "job8")
LEVELS = ("MLB", "AAA", "A")
PERIODS = {"fit": {"MLB": (2021, 2022, 2023), "AAA": (2023,), "A": (2021, 2022, 2023)},
           "conf": {"MLB": (2024, 2025), "AAA": (2024, 2025), "A": (2024, 2025)}}
PROMPT_COLS = ["game_pk", "at_bat_number", "pitch_number", "pitch_type", "balls", "strikes", "stand", "p_throws",
               "plate_x", "plate_z", "description", "pfx_x", "pfx_z", "release_speed", "pitcher", "batter",
               "game_year", "delta_run_exp"]
EXTRA_COLS = ["game_date", "season", "sz_top", "sz_bot", "events"]     # date guard, zone method, HR sign check
OUTC = ("ball", "hbp", "called", "whiff", "foul", "inplay")
BALL, HBP, CALLED, WHIFF, FOUL, INPLAY = range(6)
SHIFT_OUTS = (BALL, CALLED, WHIFF, FOUL, INPLAY)                       # five shifts per term (none on hbp)
DESC = {"ball": BALL, "blocked_ball": BALL, "hit_by_pitch": HBP, "called_strike": CALLED,
        "swinging_strike": WHIFF, "swinging_strike_blocked": WHIFF, "foul_tip": WHIFF, "missed_bunt": WHIFF,
        "foul": FOUL, "foul_bunt": FOUL}                                 # + hit_into_play* -> INPLAY
KINDS = ("FB", "SI", "FC", "SL", "CB", "CH")
KIND = {"FF": 0, "SI": 1, "FC": 2, "SL": 3, "ST": 3, "SV": 3, "CU": 4, "KC": 4, "CS": 4, "CH": 5, "FS": 5, "FO": 5}
OTHER, DROPPED = 6, 7
FASTB, OFFS, BRK = (0, 1, 2), (3, 4, 5), (3, 4)
TAGS = {"FB": ("rides", "runs", "cuts", "straight"), "SI": ("run", "drop", "two-seam"), "FC": ("hard", "big", "ride"),
        "SL": ("gyro", "tight", "sweeper", "slurve"), "CB": ("12-6", "sweeping", "power", "slow"),
        "CH": ("fade", "drop", "split", "firm")}                       # app/engine.js SHAPE_TAGS, "" = typical
TOFF = np.cumsum([0] + [len(TAGS[k]) for k in KINDS])[:-1]
NTAG = sum(len(v) for v in TAGS.values())                             # 22
TAG_NAMES = [(k, t) for k in KINDS for t in TAGS[k]]
TAG_KIND = np.array([KINDS.index(k) for k, _ in TAG_NAMES])
HS_OF = np.array([0, 0, 0, 1, 2, 3, 4, 4])                            # app kind -> HS kind (Fastball, Slider, Curve, CH, -)
HS_KINDS = ("Fastball", "Slider", "Curveball", "Change-Up")
INTENTS = ("strike", "chase_up", "chase_down", "chase_away", "chase_in")
STRIKE, CUP, CDOWN, CAWAY, CIN = range(5)
UP, DOWN, IN_, AWAY = 1, 2, 4, 8
AREAS = (("up", UP), ("down", DOWN), ("in", IN_), ("away", AWAY))
ZH = 1.9                                                              # zone height after scaling (build.py)
CI = lambda b, s: b * 3 + s                                           # the harness's count index (b, k) order
COUNT_NAMES = [f"{b}-{s}" for b in range(4) for s in range(3)]
DOOR_COUNTS = (CI(0, 1), CI(0, 2), CI(1, 2), CI(1, 1), CI(2, 2))
NCELL = 12 * 6 * 5 * 2 * 3 * 16
A_PSEUDO = 5.0
K_GRID = (10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000)  # job 1
FOLD_SEED = 20261204                                                  # job 1
LSF_K = 4.0
EPS = 1e-12
BOOT = 1000
BOOT_SEED = 14
MISS_LEVEL, MISS_TIER = "A", "low command"
MISS_KIND = ("FB", "FB", "FB", "SL", "CB", "CH")


def log(m):
    print(f"[{time.strftime('%H:%M:%S')}] {m}", flush=True)


def tg(kind, tag):
    return int(TOFF[KINDS.index(kind)] + TAGS[kind].index(tag))


# ============================================================================================ step 1-2: load and tag
def load_period(period):
    parts, drops = [], {}
    for lv_i, lv in enumerate(LEVELS):
        for s in PERIODS[period][lv]:
            f = os.path.join(CACHE, f"sc_{lv}_{s}.parquet")
            import pyarrow.parquet as pq
            have = set(pq.read_schema(f).names)
            miss = [c for c in PROMPT_COLS + EXTRA_COLS if c not in have]
            if miss:
                raise SystemExit(f"STOP: {f} lacks {miss}; the prompt allows rebuilding only from raw Statcast files")
            d = pd.read_parquet(f, columns=PROMPT_COLS + EXTRA_COLS)
            got = sorted(int(x) for x in d["season"].unique())
            assert got == [s], (f, got)
            check_rows(d["game_date"], f"job8 {lv} {s}", kind="date")
            check_rows(d["season"], f"job8 {lv} {s} season")
            d["lv"] = lv_i
            parts.append(d)
    d = pd.concat(parts, ignore_index=True)
    log(f"{period}: loaded {len(d)} rows; by level x season: "
        f"{d.groupby(['lv', 'season']).size().to_dict()}")
    d = d.sort_values(["game_pk", "at_bat_number", "pitch_number"], kind="stable").reset_index(drop=True)
    dup = int(d.duplicated(["game_pk", "at_bat_number", "pitch_number"]).sum())
    desc = d["description"].astype(str)
    y = desc.map(DESC)
    y = y.where(~desc.str.startswith("hit_into_play"), INPLAY)
    unm = y.isna()
    drops["description"] = desc[unm].value_counts().to_dict()
    nloc = ~unm & (d["plate_x"].isna() | d["plate_z"].isna())
    drops["missing plate_x or plate_z"] = int(nloc.sum())
    nsz = ~unm & ~nloc & (d["sz_top"].isna() | d["sz_bot"].isna())
    drops["missing sz_top or sz_bot (zone method needs them)"] = int(nsz.sum())
    nside = ~unm & ~nloc & ~nsz & (~d["stand"].isin(["L", "R"]) | ~d["p_throws"].isin(["L", "R"]))
    drops["stand or p_throws not L/R"] = int(nside.sum())
    ncnt = ~unm & ~nloc & ~nsz & ~nside & (~d["balls"].isin([0, 1, 2, 3]) | ~d["strikes"].isin([0, 1, 2]))
    drops["count outside 0-3 balls, 0-2 strikes"] = int(ncnt.sum())
    drops["duplicate (game_pk, at_bat_number, pitch_number)"] = dup
    keep = ~(unm | nloc | nsz | nside | ncnt)
    d["keep"] = keep.to_numpy()
    d["y"] = y.fillna(-1).astype(np.int64)
    kc = d["pitch_type"].map(KIND).fillna(OTHER).astype(np.int64)
    d["kc"] = np.where(d["keep"], kc, DROPPED)
    hr = d.loc[(d["events"] == "home_run") & d["delta_run_exp"].notna(), "delta_run_exp"].mean()
    assert hr > 0, f"delta_run_exp sign: home runs average {hr}"
    return d, drops, float(hr)


def zones(d):
    """build.py's called_edges on each level's own rows, per season x batter side; scaled height and intent"""
    from v14.bundle.build import called_edges
    k = d["keep"].to_numpy()
    xa = np.where(d["stand"].to_numpy() == "R", d["plate_x"].to_numpy(float), -d["plate_x"].to_numpy(float))
    d["xa"] = xa
    E = {}
    e = np.full((len(d), 4), np.nan)
    for lv_i, lv in enumerate(LEVELS):
        m = k & (d["lv"].to_numpy() == lv_i)
        if not m.any():
            continue
        sub = d.loc[m, ["season", "stand", "description", "xa", "plate_z", "sz_top", "sz_bot"]]
        edges = called_edges(sub)
        E[lv] = edges
        key = sub["season"].astype(int).astype(str) + "|" + sub["stand"].astype(str)
        for j, n in enumerate(("in", "away", "top", "bottom")):
            e[m, j] = key.map({kk: v[n] for kk, v in edges.items()}).to_numpy(float)
    e_in, e_away, e_top, e_bot = e.T
    z, top, bot = d["plate_z"].to_numpy(float), d["sz_top"].to_numpy(float), d["sz_bot"].to_numpy(float)
    lo, hi = bot - e_bot, top + e_top
    zr = (z - lo) / (hi - lo) * ZH
    W = e_in + e_away
    inx = (xa >= -e_in) & (xa <= e_away)
    inzv = (zr >= 0) & (zr <= ZH)
    inzone = inx & inzv
    it = np.select([inzone, zr > ZH, zr < 0, xa > e_away], [STRIKE, CUP, CDOWN, CAWAY], CIN)
    ab = ((inx & (zr >= ZH * 2 / 3)) * UP + (inx & (zr <= ZH / 3)) * DOWN
          + (inzv & (xa <= -e_in + W / 3)) * IN_ + (inzv & (xa >= e_away - W / 3)) * AWAY)
    d["it"] = np.where(k, it, -1).astype(np.int64)
    d["ab"] = np.where(k, ab, 0).astype(np.int64)
    d["u3"] = k & inx & (zr >= ZH * 2 / 3) & (zr <= ZH)                  # upper third of the called zone
    return E


def tags(d):
    """step 2: one tag per pitcher x season x level x kind, from his averages, against his main fastball"""
    import engine
    m = d["keep"].to_numpy() & (d["kc"].to_numpy() < OTHER)
    t = d.loc[m, ["pitcher", "season", "lv", "kc", "p_throws", "pfx_x", "pfx_z", "release_speed"]].copy()
    t["ivb"] = t["pfx_z"] * 12.0
    t["hb"] = np.where(t["p_throws"] == "R", -1.0, 1.0) * t["pfx_x"] * 12.0
    ok = t[["pfx_x", "pfx_z", "release_speed"]].notna().all(1)
    keys = ["pitcher", "season", "lv"]
    avg = t[ok].groupby(keys + ["kc"]).agg(ivb=("ivb", "mean"), hb=("hb", "mean"), mph=("release_speed", "mean"))
    cnt = t.groupby(keys + ["kc"]).size().rename("n").reset_index()
    piv = cnt.pivot_table(index=keys, columns="kc", values="n", fill_value=0)
    for c in range(6):
        if c not in piv.columns:
            piv[c] = 0
    fb, si, fc = piv[0].to_numpy(), piv[1].to_numpy(), piv[2].to_numpy()
    main = np.where((fb > 0) | (si > 0), np.where(fb >= si, 0, 1), np.where(fc > 0, 2, -1))
    avgd = avg.to_dict("index")
    out, stats = {}, dict(no_main_fastball=0, main_fb_no_valid_rows=0, kinds_no_valid_rows=0)
    pn = piv[list(range(6))].to_numpy()
    for (p, s, lv), mk, row in zip(piv.index, main, pn):
        for kc in range(6):
            if row[kc] == 0:
                continue
            if mk < 0:
                out[(p, s, lv, kc)] = -1
                stats["no_main_fastball"] += 1
                continue
            a = avgd.get((p, s, lv, kc))
            if a is None:
                out[(p, s, lv, kc)] = -1
                stats["kinds_no_valid_rows"] += 1
                continue
            f = avgd.get((p, s, lv, mk))
            if f is None:
                stats["main_fb_no_valid_rows"] += 1
                f = dict(mph=np.nan, ivb=np.nan, hb=np.nan)
            name = engine.tag_for(KINDS[kc], a["ivb"], a["hb"], a["mph"], f["mph"], f["ivb"], f["hb"], "mlb", None)
            out[(p, s, lv, kc)] = -1 if name == "" else tg(KINDS[kc], name)
    tt = pd.DataFrame([(*kk, v) for kk, v in out.items()], columns=["pitcher", "season", "lv", "kc", "tg"])
    lk = d[["pitcher", "season", "lv", "kc"]].merge(tt, how="left", on=["pitcher", "season", "lv", "kc"])
    d["tg"] = np.where(m, lk["tg"].fillna(-1).to_numpy(), -1).astype(np.int64)
    stats["pitcher_kind_cells"] = len(out)
    shares = {}
    for kc in range(6):
        sel = m & (d["kc"].to_numpy() == kc)
        v = d.loc[sel, "tg"].value_counts(normalize=True).to_dict()
        shares[KINDS[kc]] = {("" if g < 0 else TAG_NAMES[g][1]): round(float(x), 4) for g, x in v.items()}
    stats["tag_shares"] = shares
    return stats


def sequence(d):
    """the pitch before = the previous row in the same at-bat by the same pitcher (all rows keep their place);
    pieces 2 and 4 from kept rows earlier in the game"""
    g, ab, p = d["game_pk"].to_numpy(), d["at_bat_number"].to_numpy(), d["pitcher"].to_numpy()
    pv = np.r_[False, (g[1:] == g[:-1]) & (ab[1:] == ab[:-1]) & (p[1:] == p[:-1])]
    sh = lambda a, fill: np.r_[fill, a[:-1]]
    kc = d["kc"].to_numpy()
    d["pv"] = pv
    d["pk"] = np.where(pv, sh(kc, DROPPED), DROPPED)
    d["ptg"] = np.where(pv, sh(d["tg"].to_numpy(), -1), -1)
    d["pab"] = np.where(pv, sh(d["ab"].to_numpy(), 0), 0)
    d["ps"] = np.where(pv, sh(d["strikes"].to_numpy(np.int64), -1), -1)
    d["pb"] = np.where(pv, sh(d["balls"].to_numpy(np.int64), -1), -1)
    d["py"] = np.where(pv, sh(d["y"].to_numpy(), -1), -1)
    d["pu3"] = np.where(pv, sh(d["u3"].to_numpy(), False), False)
    pv2 = pv & sh(pv, False)
    d["p2k"] = np.where(pv2, sh(sh(kc, DROPPED), DROPPED), DROPPED)
    # pieces 2 and 4 (kept rows only; HS kinds)
    k = d["keep"].to_numpy()
    kd = d.loc[k, ["game_pk", "pitcher", "batter", "kc", "y"]].copy()
    kd["hk"] = HS_OF[kd["kc"].to_numpy()]
    kd["strike"] = kd["y"].isin([CALLED, WHIFF, FOUL, INPLAY]).astype(np.int64)
    kd["whf"] = (kd["y"] == WHIFF).astype(np.int64)
    gp = kd.groupby(["game_pk", "pitcher", "hk"], sort=False)
    n2 = gp.cumcount().to_numpy()
    s2 = (gp["strike"].cumsum() - kd["strike"]).to_numpy()
    gh = kd.groupby(["game_pk", "batter", "hk"], sort=False)
    w4 = (gh["whf"].cumsum() - kd["whf"]).to_numpy()
    for c, v in (("n2", n2), ("s2", s2), ("x4", (w4 > 0).astype(float))):
        a = np.zeros(len(d))
        a[k] = v
        d[c] = a
    d["hk"] = HS_OF[np.minimum(kc, 7)]
    d["strike"] = np.isin(d["y"].to_numpy(), (CALLED, WHIFF, FOUL, INPLAY)).astype(np.int64)


def task_prep(period):
    os.makedirs(OUT, exist_ok=True)
    d, drops, hr = load_period(period)
    E = zones(d)
    st = tags(d)
    sequence(d)
    # HS-kind strike rates over the period's kept rows (piece 2's m)
    k = d["keep"].to_numpy()
    m_hs = [float(d.loc[k & (d["hk"] == h), "strike"].mean()) for h in range(4)]
    fit = k & (d["kc"].to_numpy() < OTHER)
    cols = ["game_pk", "season", "lv", "pitcher", "batter", "balls", "strikes", "kc", "tg", "it", "ab", "y",
            "delta_run_exp", "pv", "pk", "ptg", "pab", "ps", "pb", "py", "pu3", "p2k", "n2", "s2", "x4", "hk", "stand",
            "p_throws"]
    f = d.loc[fit, cols].reset_index(drop=True)
    f["ci"] = (f["balls"].astype(np.int64) * 3 + f["strikes"].astype(np.int64))
    f["sd"] = (f["stand"] != f["p_throws"]).astype(np.int64)            # 0 same side, 1 opposite side
    f = f.drop(columns=["stand", "p_throws"])
    f.to_parquet(os.path.join(OUT, f"rows_{period}.parquet"))
    meta = dict(period=period, rows_loaded=int(len(d)), rows_kept=int(k.sum()), fit_rows=int(fit.sum()),
                other_kept=int((k & (d["kc"].to_numpy() == OTHER)).sum()), drops=drops, hr_mean_dre=hr,
                zones=E, tags=st, m_hs=dict(zip(HS_KINDS, m_hs)),
                intent_shares={INTENTS[i]: float((f["it"] == i).mean()) for i in range(5)})
    json.dump(meta, open(os.path.join(OUT, f"prep_{period}.json"), "w"), indent=1, default=float)
    log(f"prep {period}: fit rows {fit.sum()}, drops {drops}")
    return meta


# ============================================================================================ step 3: base chances
def cell_index(f):
    flags = np.where(f["it"].to_numpy() == STRIKE, f["ab"].to_numpy(), 0)
    return (((((f["ci"].to_numpy() * 6 + f["kc"].to_numpy()) * 5 + f["it"].to_numpy()) * 2 + f["sd"].to_numpy()) * 3
             + f["lv"].to_numpy()) * 16 + flags).astype(np.int64)


def fit_A(cell, ci_of_cell, y, w=None):
    """job 1's fit_A with the pro cell: each cell pulled toward its count's outcome mix with A_PSEUDO pitches"""
    C = np.bincount(cell * 6 + y, weights=w, minlength=NCELL * 6).reshape(NCELL, 6)
    cnt = np.zeros((12, 6))
    np.add.at(cnt, ci_of_cell, C)
    q = (cnt + 1.0) / (cnt.sum(1, keepdims=True) + 6.0)
    return (C + A_PSEUDO * q[ci_of_cell]) / (C.sum(1, keepdims=True) + A_PSEUDO), C


CI_OF_CELL = np.arange(NCELL) // (6 * 5 * 2 * 3 * 16)


def person_stats(A, cell, kp, kh, y):
    pa = A[cell]
    oh = np.zeros((len(y), 6))
    oh[np.arange(len(y)), y] = 1.0
    out = {}
    for who, key in (("p", kp), ("h", kh)):
        u, inv = np.unique(key, return_inverse=True)
        O = np.zeros((len(u), 6)); E = np.zeros((len(u), 6))
        np.add.at(O, inv, oh); np.add.at(E, inv, pa)
        out[who] = (u, O, E, np.bincount(inv, minlength=len(u)).astype(float))
    return out


def lookup(stats, key):
    u, O, E, n = stats
    i = np.searchsorted(u, key).clip(0, max(len(u) - 1, 0))
    hit = u[i] == key
    return np.where(hit[:, None], O[i], 0.0), np.where(hit[:, None], E[i], 1.0), np.where(hit, n[i], 0.0)


def ratios(st, kp, kh, k):
    Op, Ep, np_ = lookup(st["p"], kp)
    Oh, Eh, nh = lookup(st["h"], kh)
    wp = np_[:, None] / (np_[:, None] + k[None, :])
    wh = nh[:, None] / (nh[:, None] + k[None, :])
    return 1.0 + wp * (Op / Ep - 1.0), 1.0 + wh * (Oh / Eh - 1.0)


def task_base(period):
    f = pd.read_parquet(os.path.join(OUT, f"rows_{period}.parquet"))
    check_rows(f["season"], f"job8 base {period}")
    cell = cell_index(f)
    y = f["y"].to_numpy()
    kp = f["pitcher"].to_numpy(np.int64) * 8 + f["kc"].to_numpy()
    kh = f["batter"].to_numpy(np.int64)
    games = f["game_pk"].to_numpy()
    ug = np.unique(games)
    rng = np.random.default_rng(FOLD_SEED + int(f["season"].min()))
    perm = rng.permutation(len(ug))
    gf = np.zeros(len(ug), np.int64); gf[perm[len(ug) // 2:]] = 1
    fo = gf[np.searchsorted(ug, games)]
    loss = np.zeros((len(K_GRID), 6))
    parts = []
    for fd in (0, 1):
        est, ev = fo != fd, fo == fd
        A, _ = fit_A(cell[est], CI_OF_CELL, y[est])
        st = person_stats(A, cell[est], kp[est], kh[est], y[est])
        parts.append((np.flatnonzero(ev), A, st))
        pa = A[cell[ev]]
        ye = y[ev]
        for gi, kk in enumerate(K_GRID):
            rp, rh = ratios(st, kp[ev], kh[ev], np.full(6, float(kk)))
            raw = np.clip(pa * rp * rh, 1e-6, 0.999)
            for o in range(6):
                hit = ye == o
                loss[gi, o] += -(np.log(raw[hit, o]).sum() + np.log(1 - raw[~hit, o]).sum())
        log(f"base {period}: fold {fd} done")
    k = np.array([K_GRID[i] for i in loss.argmin(0)], dtype=float)
    P = np.zeros((len(f), 6))
    for idx, A, st in parts:
        rp, rh = ratios(st, kp[idx], kh[idx], k)
        raw = A[cell[idx]] * rp * rh
        P[idx] = raw / raw.sum(1, keepdims=True)
    Afull, Cfull = fit_A(cell, CI_OF_CELL, y)
    np.savez(os.path.join(OUT, f"base_{period}.npz"), P=P, cell=cell, Afull=Afull, fold=fo)
    meta = dict(k=dict(zip(OUTC, k.tolist())), n=int(len(f)), cells_used=int((Cfull.sum(1) > 0).sum()),
                logloss_base=float(-np.log(P[np.arange(len(y)), y]).mean()))
    json.dump(meta, open(os.path.join(OUT, f"base_{period}.json"), "w"), indent=1)
    log(f"base {period}: k {meta['k']}, log loss {meta['logloss_base']:.5f}")
    return meta


# ============================================================================================ terms
def term_list():
    """every Part A and Part B term, in a fixed order; 'rule' is evaluated by design() on the fit rows"""
    T = []

    def add(**kw):
        T.append(kw)
    FB_RIDES, FB_RUNS, SI_RUN, FC_HARD = tg("FB", "rides"), tg("FB", "runs"), tg("SI", "run"), tg("FC", "hard")
    CB_126, CH_DROP, CH_SPLIT, CH_FADE, SL_SWEEP = (tg("CB", "12-6"), tg("CH", "drop"), tg("CH", "split"),
                                                    tg("CH", "fade"), tg("SL", "sweeper"))
    for it, nm in ((CDOWN, "chase_down"), (STRIKE, "strike")):
        add(name=f"S1 base: FB up -> off-speed {nm}", setup=1, part="A", role="base", rule=("s1", it, False),
            setup_pitch="a fastball (FB, SI, FC), aim area up", payoff=f"an off-speed pitch (SL, CB, CH), intent {nm}",
            tags="any", side="any", count="any", setup_region="area_up", payoff_region=nm)
    for it, nm in ((CDOWN, "chase_down"), (STRIKE, "strike")):
        add(name=f"S1 bonus: FB rides up -> 12-6 CB / drop or split CH {nm}", setup=1, part="A", role="bonus",
            rule=("s1", it, True), setup_pitch="FB rides, aim area up",
            payoff=f"CB 12-6, CH drop or CH split, intent {nm}", tags="setup FB rides; payoff CB 12-6 / CH drop / CH split",
            side="any", count="any", setup_region="area_up", payoff_region=nm)
    for it, nm in ((CAWAY, "chase_away"), (STRIKE, "strike")):
        add(name=f"S2 base: FB in -> off-speed {nm}", setup=2, part="A", role="base", rule=("s2", it, False),
            setup_pitch="a fastball (FB, SI, FC), aim area in", payoff=f"an off-speed pitch (SL, CB, CH), intent {nm}",
            tags="any", side="any", count="any", setup_region="area_in", payoff_region=nm)
    for it, nm in ((CAWAY, "chase_away"), (STRIKE, "strike")):
        add(name=f"S2 bonus: run/cut in -> sweeper/fade {nm}", setup=2, part="A", role="bonus", rule=("s2", it, True),
            setup_pitch="FB runs or SI run (same side), or FC hard (opposite side), aim area in",
            payoff=f"SL sweeper (same side) or CH fade (opposite side), intent {nm}",
            tags="setup FB runs / SI run / FC hard; payoff SL sweeper / CH fade", side="as tagged", count="any",
            setup_region="area_in", payoff_region=nm)
    add(name="S3 base: fastball -> changeup", setup=3, part="A", role="base", rule=("s3", False),
        setup_pitch="a fastball (FB, SI, FC)", payoff="a CH, any intent", tags="any", side="any", count="any",
        setup_region=None, payoff_region=None)
    add(name="S3 bonus: run -> fade CH, rides -> drop CH", setup=3, part="A", role="bonus", rule=("s3", True),
        setup_pitch="FB runs or SI run (then CH fade); FB rides (then CH drop)", payoff="CH fade / CH drop, any intent",
        tags="as listed", side="any", count="any", setup_region=None, payoff_region=None)
    add(name="S4 base: two off-speed -> fastball", setup=4, part="A", role="base", rule=("s4", False),
        setup_pitch="the two pitches before both off-speed", payoff="a fastball (FB, SI, FC), any intent", tags="any",
        side="any", count="any", setup_region=None, payoff_region=None)
    add(name="S4 bonus: two off-speed -> riding FB", setup=4, part="A", role="bonus", rule=("s4", True),
        setup_pitch="the two pitches before both off-speed", payoff="FB rides, any intent", tags="payoff FB rides",
        side="any", count="any", setup_region=None, payoff_region=None)
    add(name="S5 base: fastball -> fastball", setup=5, part="A", role="base", rule=("s5",),
        setup_pitch="a fastball (FB, SI, FC)", payoff="a fastball (FB, SI, FC), any intent", tags="any", side="any",
        count="any", setup_region=None, payoff_region=None)
    for a in range(6):
        for b in range(6):
            if a == b or (a in FASTB and b in FASTB) or (a in FASTB and b == 5):
                continue
            add(name=f"S6 kinds: {KINDS[a]} -> {KINDS[b]}", setup=6, part="A", role="base", rule=("s6k", a, b),
                setup_pitch=KINDS[a], payoff=f"{KINDS[b]}, any intent", tags="any", side="any", count="any",
                setup_region=None, payoff_region=None)
    excl = {(FB_RUNS, CH_FADE), (SI_RUN, CH_FADE), (FB_RIDES, CH_DROP)}
    for ga in range(NTAG):
        for gb in range(NTAG):
            if TAG_KIND[ga] == TAG_KIND[gb] or (ga, gb) in excl:
                continue
            ka, ta = TAG_NAMES[ga]; kb, tb = TAG_NAMES[gb]
            add(name=f"S6 tags: {ka} {ta} -> {kb} {tb}", setup=6, part="A", role="bonus", rule=("s6t", ga, gb),
                setup_pitch=f"{ka} {ta}", payoff=f"{kb} {tb}, any intent", tags=f"{ka} {ta} -> {kb} {tb}",
                side="any", count="any", setup_region=None, payoff_region=None)
    add(name="S7 base: FB high in zone, 2 strikes -> FB chase up", setup=7, part="A", role="base", rule=("s7", False),
        setup_pitch="a fastball with 2 strikes, landing in the upper third of the called zone",
        payoff="a fastball, intent chase_up", tags="any", side="any", count="setup pitch at 2 strikes",
        setup_region="third_up", payoff_region="chase_up")
    add(name="S7 bonus: riding FB high -> riding FB chase up", setup=7, part="A", role="bonus", rule=("s7", True),
        setup_pitch="FB rides with 2 strikes, upper third of the called zone", payoff="FB rides, intent chase_up",
        tags="both FB rides", side="any", count="setup pitch at 2 strikes", setup_region="third_up",
        payoff_region="chase_up")
    add(name="S9 base: 0-0 breaking ball called strike -> 0-1 pitch", setup=9, part="A", role="base", rule=("s9",),
        setup_pitch="an SL or CB at 0-0 taken for a called strike", payoff="the 0-1 pitch, any kind, any intent",
        tags="any", side="any", count="0-0 then 0-1", setup_region=None, payoff_region=None)
    for g in range(NTAG):
        k, t = TAG_NAMES[g]
        for sd, sn in ((0, "same side"), (1, "opposite side")):
            add(name=f"Platoon: {k} {t}, {sn}", setup=None, part="B", role="platoon", rule=("pl", g, sd),
                setup_pitch=None, payoff=f"{k} {t} vs typical {k}", tags=f"{k} {t}", side=sn, count="any",
                setup_region=None, payoff_region=None)
    for g in range(NTAG):
        k, t = TAG_NAMES[g]
        for an, bit in AREAS:
            add(name=f"Location: {k} {t}, strike {an}", setup=None, part="B", role="location", rule=("loc", g, bit),
                setup_pitch=None, payoff=f"{k} {t} vs typical {k}, intent strike, landing {an} third", tags=f"{k} {t}",
                side="any", count="any", setup_region=None, payoff_region=f"third_{an}", landing=an)
    for g in range(NTAG):
        k, t = TAG_NAMES[g]
        for it in (CUP, CDOWN, CAWAY):
            add(name=f"Chase: {k} {t}, {INTENTS[it]}", setup=None, part="B", role="chase", rule=("ch", g, it),
                setup_pitch=None, payoff=f"{k} {t} vs typical {k}, intent {INTENTS[it]}", tags=f"{k} {t}", side="any",
                count="any", setup_region=None, payoff_region=INTENTS[it])
    return T


def term_rows(r, f):
    """row mask of one term on the fit-row frame (numpy arrays in f)"""
    FB_RIDES, FB_RUNS, SI_RUN, FC_HARD = tg("FB", "rides"), tg("FB", "runs"), tg("SI", "run"), tg("FC", "hard")
    k, g, it, ab, sd = f["kc"], f["tg"], f["it"], f["ab"], f["sd"]
    pk, ptg, pab = f["pk"], f["ptg"], f["pab"]
    pfb, coff = np.isin(pk, FASTB), np.isin(k, OFFS)
    kind = r[0]
    if kind == "s1":
        m = pfb & ((pab & UP) > 0) & coff & (it == r[1])
        if r[2]:
            m &= (ptg == FB_RIDES) & np.isin(g, (tg("CB", "12-6"), tg("CH", "drop"), tg("CH", "split")))
        return m
    if kind == "s2":
        m = pfb & ((pab & IN_) > 0) & coff & (it == r[1])
        if r[2]:
            m &= ((np.isin(ptg, (FB_RUNS, SI_RUN)) & (sd == 0)) | ((ptg == FC_HARD) & (sd == 1)))
            m &= (((g == tg("SL", "sweeper")) & (sd == 0)) | ((g == tg("CH", "fade")) & (sd == 1)))
        return m
    if kind == "s3":
        m = pfb & (k == 5)
        if r[1]:
            m &= ((g == tg("CH", "fade")) & np.isin(ptg, (FB_RUNS, SI_RUN))) | ((g == tg("CH", "drop")) & (ptg == FB_RIDES))
        return m
    if kind == "s4":
        m = np.isin(pk, OFFS) & np.isin(f["p2k"], OFFS) & np.isin(k, FASTB)
        if r[1]:
            m &= g == FB_RIDES
        return m
    if kind == "s5":
        return pfb & np.isin(k, FASTB)
    if kind == "s6k":
        return (pk == r[1]) & (k == r[2])
    if kind == "s6t":
        return (ptg == r[1]) & (g == r[2])
    if kind == "s7":
        m = pfb & (f["ps"] == 2) & f["pu3"] & np.isin(k, FASTB) & (it == CUP)
        if r[1]:
            m &= (ptg == FB_RIDES) & (g == FB_RIDES)
        return m
    if kind == "s9":
        return (f["pb"] == 0) & (f["ps"] == 0) & np.isin(pk, BRK) & (f["py"] == CALLED)
    if kind == "pl":
        return (g == r[1]) & (sd == r[2])
    if kind == "loc":
        return (g == r[1]) & (it == STRIKE) & ((ab & r[2]) > 0)
    if kind == "ch":
        return (g == r[1]) & (it == r[2])
    raise ValueError(r)


def load_rows(period):
    f = pd.read_parquet(os.path.join(OUT, f"rows_{period}.parquet"))
    check_rows(f["season"], f"job8 rows {period}")
    return f


def task_design(period):
    f = load_rows(period)
    meta = json.load(open(os.path.join(OUT, f"prep_{period}.json")))
    m = np.array([meta["m_hs"][h] for h in HS_KINDS])
    hk = f["hk"].to_numpy()
    mt = m[hk]
    lg = lambda r: np.log(r / (1 - r))
    n2, s2 = f["n2"].to_numpy(), f["s2"].to_numpy()
    x2 = np.where(n2 > 0, lg((s2 + LSF_K * mt) / (n2 + LSF_K)) - lg(mt), 0.0)
    x4 = f["x4"].to_numpy()
    a = {c: f[c].to_numpy() for c in ("kc", "tg", "it", "ab", "sd", "pk", "ptg", "pab", "p2k", "ps", "pb", "py", "pu3")}
    a["pu3"] = a["pu3"].astype(bool)
    T = term_list()
    rows, cols = [], []
    for j, t in enumerate(T):
        idx = np.flatnonzero(term_rows(t["rule"], a))
        rows.append(idx); cols.append(np.full(len(idx), j))
    J = len(T)
    r = np.concatenate(rows + [np.arange(len(f)), np.arange(len(f))])
    c = np.concatenate(cols + [np.full(len(f), J), np.full(len(f), J + 1)])
    v = np.concatenate([np.ones(sum(len(x) for x in rows)), x2, x4])
    X = sp.csr_matrix((v, (r, c)), shape=(len(f), J + 2))
    X.eliminate_zeros()
    sp.save_npz(os.path.join(OUT, f"X_{period}.npz"), X)
    cnt = np.diff(X.tocsc().indptr)
    if period == "fit":
        json.dump([{k: v for k, v in t.items() if k != "rule"} | {"rule": list(t["rule"])} for t in T],
                  open(os.path.join(OUT, "terms.json"), "w"), indent=0, default=int)
    log(f"design {period}: {J} terms + 2 pieces, nnz {X.nnz}, zero-count terms {(cnt[:J] == 0).sum()}")
    return dict(J=J, nnz=int(X.nnz), counts=cnt.tolist())


# ============================================================================================ step 5 fitter
def out_mask(J):
    """J terms x 6 outcomes: which shifts exist (5 per term; x2 on ball, x4 on whiff)"""
    M = np.zeros((J + 2, 6), bool)
    M[:J, list(SHIFT_OUTS)] = True
    M[J, BALL] = True
    M[J + 1, WHIFF] = True
    return M


class Fitter:
    """job 1's `shifted` (log-odds shift per outcome, one rescale) and `fit_beta` (L-BFGS-B, bounds +-5), with an exact
    hand-written gradient. Rows with no active feature do not move the likelihood's gradient and are left out of the
    sums (the objective differs by a constant)."""

    def __init__(self, X, P, y, mask):
        act = X.getnnz(axis=1) > 0
        self.act = act
        self.N = len(y)
        self.X = X[act].tocsr()
        self.XT = self.X.T.tocsr()
        p = np.clip(P[act], EPS, 1 - 1e-9)
        self.LP = np.log(p / (1 - p))
        self.ph = P[act, HBP].copy()
        self.y = y[act]
        self.r = np.arange(len(self.y))
        self.mask = mask
        self.nb = int(mask.sum())

    def fg(self, theta, w, wtot):
        B = np.zeros(self.mask.shape)
        B[self.mask] = theta
        Z = self.LP + self.X @ B
        S = 1.0 / (1.0 + np.exp(-Z))
        S[:, HBP] = self.ph
        Ss = S.sum(1)
        sy = S[self.r, self.y]
        nl = -np.log(np.maximum(sy, EPS)) + np.log(Ss)
        G = S * (1.0 - S) / Ss[:, None]
        G[self.r, self.y] -= (1.0 - sy)
        G[:, HBP] = 0.0
        if w is None:
            f = nl.sum() / wtot
            gB = self.XT @ G / wtot
        else:
            f = (w * nl).sum() / wtot
            gB = self.XT @ (G * w[:, None]) / wtot
        return f, gB[self.mask]

    def fit(self, w=None, x0=None, wtot=None):
        wa = None if w is None else w[self.act]
        wt = float(self.N if w is None else w.sum()) if wtot is None else wtot
        x0 = np.zeros(self.nb) if x0 is None else x0
        r = minimize(self.fg, x0, args=(wa, wt), jac=True, method="L-BFGS-B", bounds=[(-5, 5)] * self.nb,
                     options=dict(ftol=1e-13, gtol=1e-9, maxiter=20000, maxfun=40000))
        B = np.zeros(self.mask.shape)
        B[self.mask] = r.x
        return B, dict(nit=int(r.nit), success=bool(r.success), msg=str(r.message), f=float(r.fun))


def subfit(X, P, y, cols):
    """fit only the given columns (terms + the two pieces)"""
    J = X.shape[1] - 2
    M = out_mask(J)[cols]
    F = Fitter(X[:, cols], P, y, M)
    B, info = F.fit()
    return B, info


# ============================================================================================ step 6: aimed chances
def aim_tables():
    """P(aimed at the region's aim point -> lands in it), per app kind, Single-A zone (bundle zone_geometry) and the
    Single-A low-command misses"""
    from v14.bundle import build as BB
    dA, _ = BB.load_single_a()
    geo = BB.zone_geometry(dA)
    ei, ea = geo["e_in"], geo["e_away"]
    W = ei + ea
    xc = (ea - ei) / 2.0
    M = json.load(open(os.path.join(DATA, "fits", "v14", "miss_spread_inferred_v14.json"), encoding="utf-8"))
    cells = {(c["level"], c["kind"], c["tier"]): c for c in M["cells"]}
    miss = {}
    for i, k in enumerate(KINDS):
        c = cells[(MISS_LEVEL, MISS_KIND[i], MISS_TIER)]
        miss[k] = (c["sx_in"] / 12.0, c["sz_in"] / 12.0)
    inf = np.inf
    # region: (x range, z range, aim point)
    R = {"area_up": ((-ei, ea), (ZH * 2 / 3, inf), (xc, ZH * 5 / 6)),
         "area_down": ((-ei, ea), (-inf, ZH / 3), (xc, ZH / 6)),
         "area_in": ((-inf, -ei + W / 3), (0, ZH), (-ei + W / 6, ZH / 2)),
         "area_away": ((ea - W / 3, inf), (0, ZH), (ea - W / 6, ZH / 2)),
         "third_up": ((-ei, ea), (ZH * 2 / 3, ZH), (xc, ZH * 5 / 6)),
         "third_down": ((-ei, ea), (0, ZH / 3), (xc, ZH / 6)),
         "third_in": ((-ei, -ei + W / 3), (0, ZH), (-ei + W / 6, ZH / 2)),
         "third_away": ((ea - W / 3, ea), (0, ZH), (ea - W / 6, ZH / 2)),
         "chase_down": ((-inf, inf), (-inf, 0), (0.0, -0.5)),
         "chase_up": ((-inf, inf), (ZH, inf), (0.0, ZH + 0.4)),
         "chase_away": ((ea, inf), (0, ZH), (ea + 0.5, ZH / 2))}

    def pbox(xr, zr, aim, sx, sz):
        px = ndtr((xr[1] - aim[0]) / sx) - ndtr((xr[0] - aim[0]) / sx)
        pz = ndtr((zr[1] - aim[1]) / sz) - ndtr((zr[0] - aim[1]) / sz)
        return float(px * pz)
    tab = {}
    for k in KINDS:
        sx, sz = miss[k]
        tab[k] = {n: pbox(xr, zr, aim, sx, sz) for n, (xr, zr, aim) in R.items()}
        grid = [(-ei + (i + 0.5) * W / 9, (j + 0.5) * ZH / 9) for i in range(9) for j in range(9)]
        tab[k]["strike"] = float(np.mean([pbox((-ei, ea), (0, ZH), a, sx, sz) for a in grid]))
    return dict(tables=tab, geo=dict(e_in=ei, e_away=ea, width=W, zone_height=ZH), miss=miss)


def aimed_factor(t, f_k, f_pk, rows, tab):
    """pitch-weighted over the term's rows: P(setup lands in its area) x P(payoff lands in its region)"""
    if not len(rows) or (t["setup_region"] is None and t["payoff_region"] is None):
        return 1.0
    v = np.ones(len(rows))
    if t["setup_region"]:
        v *= np.array([tab[KINDS[i]][t["setup_region"]] for i in range(6)])[f_pk[rows]]
    if t["payoff_region"]:
        v *= np.array([tab[KINDS[i]][t["payoff_region"]] for i in range(6)])[f_k[rows]]
    return float(v.mean())


# ============================================================================================ in-play value (linear)
class InplayLM:
    """delta_run_exp ~ step-3 cell dummies + every Part A and Part B term, on balls in play (Frisch-Waugh: the terms
    on the within-cell residuals; weighted for the re-draws)"""

    def __init__(self, X, cell, y, dre, J):
        m = (y == INPLAY) & ~np.isnan(dre)
        self.n_missing_dre = int(((y == INPLAY) & np.isnan(dre)).sum())
        self.Xb = X[m][:, :J].tocsr()
        self.XbT = self.Xb.T.tocsr()
        uc, cb = np.unique(cell[m], return_inverse=True)
        self.C = sp.csr_matrix((np.ones(len(cb)), (cb, np.arange(len(cb)))), shape=(len(uc), len(cb)))
        self.dre = dre[m]
        self.m = m
        self.J = J

    def solve(self, w=None):
        w = np.ones(self.Xb.shape[0]) if w is None else w[self.m]
        Xw = self.Xb.multiply(w[:, None]).tocsr()
        XtX = (self.XbT @ Xw).toarray()
        Mc = (self.C @ Xw).toarray()
        wc = self.C @ w
        ok_c = wc > 0
        inv = np.where(ok_c, 1.0 / np.maximum(wc, 1e-300), 0.0)
        A = XtX - Mc.T @ (Mc * inv[:, None])
        wy = w * self.dre
        b = self.XbT @ wy - Mc.T @ ((self.C @ wy) * inv)
        diag = np.diag(A)
        scale = np.maximum(np.diag(XtX), 1e-300)
        ok = diag > 1e-9 * scale
        coef = np.full(self.J, np.nan)
        if ok.any():
            Ao = A[np.ix_(ok, ok)]
            try:
                coef[ok] = np.linalg.solve(Ao, b[ok])
            except np.linalg.LinAlgError:
                coef[ok] = np.linalg.lstsq(Ao, b[ok], rcond=None)[0]
        return coef


# ============================================================================================ doors (Drew, Dec 6)
DOORS = [("front door", (1,), IN_, "inner"), ("back door", (3, 2), AWAY, "outer"),
         ("back door SL", (3,), AWAY, "outer"), ("back door FC", (2,), AWAY, "outer")]


def door_groups(f):
    """per door x side (opp, same): target-third rows vs middle-third rows (no in flag, no away flag)"""
    k, sd, it, ab, ci = (f[c].to_numpy() for c in ("kc", "sd", "it", "ab", "ci"))
    base = (it == STRIKE) & np.isin(ci, DOOR_COUNTS)
    G = {}
    for name, kinds, bit, _ in DOORS:
        for sdv, sn in ((1, "opposite"), (0, "same")):
            m0 = base & np.isin(k, kinds) & (sd == sdv)
            G[(name, sn)] = (m0 & ((ab & bit) > 0), m0 & ((ab & (IN_ | AWAY)) == 0))
    return G


def door_stats(G, cell, y, dre, w=None):
    """rates read from the step-3 base cells (cell rates pitch-weighted over each group's cells), in-play value from
    the cells' means on balls in play"""
    A, C = fit_A(cell, CI_OF_CELL, y, w)
    ww = np.ones(len(y)) if w is None else w
    bip = (y == INPLAY) & ~np.isnan(dre)
    dz = np.where(bip, dre, 0.0)
    out = {}
    for key, (mt, mm) in G.items():
        r = []
        for mm_ in (mt, mm):
            wm = ww[mm_]
            rate = (A[cell[mm_]] * wm[:, None]).sum(0) / max(wm.sum(), 1e-300)
            wb = (ww * bip)[mm_]
            iv = (dz[mm_] * wb).sum() / max(wb.sum(), 1e-300)
            r.append((rate, iv, float(wm.sum())))
        (rt, it_, nt), (rm, im, nm) = r
        lg = lambda p: np.log(p / (1 - p))
        out[key] = dict(rate_t=rt, rate_m=rm, dlogit=lg(rt) - lg(rm), dpp=100 * (rt - rm), dinplay=it_ - im,
                        n_t=nt, n_m=nm)
    return out


# ============================================================================================ HS check (step 11)
def hs_design(split, season):
    """job 1's HS rows for one split, the four HS-checkable setups (3, 4, 5, 9) and the two pieces"""
    from v14.job1 import run as J1
    d = J1.load_feat(season)
    J1.piece_x(d, d)
    z = np.load(J1.split_paths(split)[0])
    P = z["Bcf"]
    t6 = d["t6"].to_numpy()
    same = np.r_[False, (d["season"].to_numpy()[1:] == d["season"].to_numpy()[:-1])
                 & (d["g"].to_numpy()[1:] == d["g"].to_numpy()[:-1])
                 & (d["pa"].to_numpy()[1:] == d["pa"].to_numpy()[:-1])
                 & (d["pid"].to_numpy()[1:] == d["pid"].to_numpy()[:-1])]
    sh = lambda a, fill: np.r_[fill, a[:-1]]
    brk = np.isin(t6, (0, 5))                                   # missing / other break a sequence
    ok = ~brk
    pk = np.where(same, sh(t6, 0), 0)
    pv2 = same & sh(same, False)
    p2k = np.where(pv2, sh(sh(t6, 0), 0), 0)
    pci = np.where(same, sh(d["ci"].to_numpy(), -1), -1)
    py = np.where(same, sh(d["y"].to_numpy(), -1), -1)
    FBh, CBh, SLh, CHh = 1, 2, 3, 4
    terms = {3: (pk == FBh) & (t6 == CHh),
             4: np.isin(pk, (CBh, SLh, CHh)) & np.isin(p2k, (CBh, SLh, CHh)) & (t6 == FBh),
             5: (pk == FBh) & (t6 == FBh),
             9: (pci == 0) & np.isin(pk, (CBh, SLh)) & (py == CALLED) & ok}
    cols = [terms[s].astype(float) for s in (3, 4, 5, 9)] + [d["x2"].to_numpy(float), d["x4"].to_numpy(float)]
    X = sp.csr_matrix(np.column_stack(cols))
    X.eliminate_zeros()
    return d, terms, X, P, d["y"].to_numpy()


def hs_check():
    res = {}
    for split, season in ((1, 2022), (2, 2023)):
        d, terms, X, P, y = hs_design(split, season)
        F = Fitter(X, P, y, out_mask(4))
        B, info = F.fit()
        res[split] = dict(season=season, beta={s: B[i].tolist() for i, s in enumerate((3, 4, 5, 9))},
                          n={s: int(terms[s].sum()) for s in (3, 4, 5, 9)}, info=info,
                          rate={s: P[terms[s]].mean(0).tolist() for s in (3, 4, 5, 9)},
                          pid_unknown_share=float((d["pid"].to_numpy() == 0).mean()))
        log(f"HS split {split}: n {res[split]['n']} {info['msg']}")
    return res


# ============================================================================================ fit task
def load_fit_inputs(period):
    X = sp.load_npz(os.path.join(OUT, f"X_{period}.npz")).tocsr()
    z = np.load(os.path.join(OUT, f"base_{period}.npz"))
    f = load_rows(period)
    return X, z["P"], f["y"].to_numpy(), z["cell"], f


def task_fit():
    T = term_list()
    J = len(T)
    X, P, y, cell, f = load_fit_inputs("fit")
    res = {}
    t0 = time.time()
    F = Fitter(X, P, y, out_mask(J))
    B, info = F.fit()
    log(f"joint fit: {info} in {time.time() - t0:.0f}s")
    res["joint"] = dict(B=B.tolist(), info=info, sec=time.time() - t0)
    np.save(os.path.join(OUT, "B_joint.npy"), B)
    cnt = np.diff(X.tocsc().indptr)
    res["count"] = cnt.tolist()
    Xc = X.tocsc()
    rate = np.zeros((J + 2, 6))
    for j in range(J + 2):
        rows = Xc.indices[Xc.indptr[j]:Xc.indptr[j + 1]]
        if len(rows):
            rate[j] = P[rows].mean(0)
    res["rate"] = rate.tolist()
    # in-play value
    dre = f["delta_run_exp"].to_numpy(float)
    LM = InplayLM(X, cell, y, dre, J)
    res["inplay"] = LM.solve().tolist()
    res["inplay_missing_dre"] = LM.n_missing_dre
    log("in-play model done")
    # aimed factors
    AT = aim_tables()
    res["aim"] = AT
    fk, fpk = f["kc"].to_numpy(), f["pk"].to_numpy()
    res["factor"] = [aimed_factor(T[j], fk, np.minimum(fpk, 5), Xc.indices[Xc.indptr[j]:Xc.indptr[j + 1]], AT["tables"])
                     for j in range(J)]
    # alone fits (step 9)
    alone = {}
    for s in (1, 2, 3, 4, 5, 6, 7, 9):
        cols = [j for j, t in enumerate(T) if t["setup"] == s] + [J, J + 1]
        Bs, inf_s = subfit(X, P, y, cols)
        alone[s] = dict(cols=cols, B=Bs.tolist(), info=inf_s)
        log(f"alone setup {s}: {inf_s['msg']}")
    res["alone"] = alone
    # correlations between Part A terms
    A_cols = [j for j, t in enumerate(T) if t["part"] == "A"]
    XA = Xc[:, A_cols]
    n = XA.shape[0]
    XtX = (XA.T @ XA).toarray()
    p = np.diag(XtX) / n
    cov = XtX / n - np.outer(p, p)
    sdv = np.sqrt(p * (1 - p))
    with np.errstate(invalid="ignore", divide="ignore"):
        corr = cov / np.outer(sdv, sdv)
    np.save(os.path.join(OUT, "corr_partA.npy"), corr)
    res["corr_cols"] = A_cols
    # doors
    G = door_groups(f)
    ds = door_stats(G, cell, y, dre)
    res["doors"] = {f"{a}|{b}": {k: (v.tolist() if isinstance(v, np.ndarray) else v) for k, v in s.items()}
                    for (a, b), s in ds.items()}
    door_f = {}
    for name, kinds, bit, third in DOORS:
        for sn in ("opposite", "same"):
            mt = G[(name, sn)][0]
            door_f[f"{name}|{sn}"] = float(np.mean([AT["tables"][KINDS[k]][f"third_{'in' if bit == IN_ else 'away'}"]
                                                    for k in f["kc"].to_numpy()[mt]])) if mt.any() else 1.0
    res["door_factor"] = door_f
    del F, Xc, XA
    # held up: 2024-2025
    Xq, Pq, yq, cellq, fq = load_fit_inputs("conf")
    t0 = time.time()
    Fq = Fitter(Xq, Pq, yq, out_mask(J))
    Bq, infq = Fq.fit(x0=B[out_mask(J)])
    log(f"confirm fit: {infq} in {time.time() - t0:.0f}s")
    res["conf"] = dict(B=Bq.tolist(), info=infq, count=np.diff(Xq.tocsc().indptr).tolist())
    Gq = door_groups(fq)
    dq = door_stats(Gq, cellq, yq, fq["delta_run_exp"].to_numpy(float))
    res["doors_conf"] = {f"{a}|{b}": {k: (v.tolist() if isinstance(v, np.ndarray) else v) for k, v in s.items()}
                         for (a, b), s in dq.items()}
    del Fq, Xq, Pq
    # HS check
    res["hs"] = hs_check()
    json.dump(res, open(os.path.join(OUT, "main.json"), "w"), default=float)
    log("fit done -> main.json")


# ============================================================================================ step 7 (Dec 6 ruling): sandwich
Z90 = 1.645
BOOT_CHECK = 50                                                     # real re-draws run as a check on the sandwich


def _game_matrix(g, ng):
    return sp.csr_matrix((np.ones(len(g)), (g, np.arange(len(g)))), shape=(ng, len(g)))


def term_sandwich(F, B, gidx, ng, want_if=False):
    """game-clustered sandwich H^-1 (sum_g s_g s_g^T) H^-1 at the joint answer. H = exact Hessian of the summed NLL,
    s_g = each game's summed gradient. Parameters with no rows (zero diagonal) are left out (SE = nan)."""
    mask = F.mask
    K = mask.shape[0]
    Z = F.LP + F.X @ B
    S = 1.0 / (1.0 + np.exp(-Z))
    S[:, HBP] = F.ph
    Ss = S.sum(1)
    sy = S[F.r, F.y]
    a = S * (1.0 - S)
    a[:, HBP] = 0.0
    G = a / Ss[:, None]
    G[F.r, F.y] -= (1.0 - sy)
    G[:, HBP] = 0.0
    # Hessian in Z per row: d2/dZk dZj = delta_kj [a_k (1 - 2 S_k) / Ss + 1(k = y) a_k] - a_k a_j / Ss^2
    pos = -np.ones(mask.shape, np.int64)
    pos[mask] = np.arange(F.nb)
    H = np.zeros((F.nb, F.nb))
    oy = np.zeros(S.shape, bool)
    oy[F.r, F.y] = True
    for k in SHIFT_OUTS:
        ck = np.flatnonzero(mask[:, k])
        for j in SHIFT_OUTS:
            if j < k:
                continue
            cj = np.flatnonzero(mask[:, j])
            h = -a[:, k] * a[:, j] / Ss ** 2
            if j == k:
                h = h + a[:, k] * (1.0 - 2.0 * S[:, k]) / Ss + oy[:, k] * a[:, k]
            M = (F.XT @ F.X.multiply(h[:, None]).tocsr()).toarray()
            H[np.ix_(pos[ck, k], pos[cj, j])] = M[np.ix_(ck, cj)]
            if j != k:
                H[np.ix_(pos[cj, j], pos[ck, k])] = M[np.ix_(ck, cj)].T
    # scores per game
    g = gidx[F.act]
    Gm = _game_matrix(g, ng)
    Sc = np.zeros((ng, F.nb))
    for k in SHIFT_OUTS:
        ck = np.flatnonzero(mask[:, k])
        Sk = (Gm @ F.X.multiply(G[:, k][:, None]).tocsr()).toarray()
        Sc[:, pos[ck, k]] = Sk[:, ck]
    meat = Sc.T @ Sc
    keep = np.diag(H) > 0
    Hk = H[np.ix_(keep, keep)]
    X1 = np.linalg.solve(Hk, meat[np.ix_(keep, keep)])
    Vk = np.linalg.solve(Hk, X1.T).T
    V = np.full((F.nb, F.nb), np.nan)
    V[np.ix_(keep, keep)] = Vk
    chk = dict(n_games=int(ng), n_params=int(F.nb), n_left_out=int((~keep).sum()),
               cond_H=float(np.linalg.cond(Hk)), score_sum_max_abs=float(np.abs(Sc.sum(0)).max()),
               at_bound=int((np.abs(B[mask]) >= 5 - 1e-6).sum()))
    # check H against finite differences of the exact gradient (sums), along two random directions
    rng = np.random.default_rng(0)
    th = B[mask]
    rel = []
    for _ in range(2):
        v = rng.standard_normal(F.nb) * keep
        e = 1e-5
        gp = F.fg(th + e * v, None, 1.0)[1]
        gm = F.fg(th - e * v, None, 1.0)[1]
        fd = (gp - gm) / (2 * e)
        rel.append(float(np.abs(fd - H @ v).max() / np.abs(H @ v).max()))
    chk["hessian_fd_rel_err"] = rel
    chk["score_sum_vs_gradient_max_abs"] = float(np.abs(Sc.sum(0) - F.fg(th, None, 1.0)[1]).max())
    if want_if:                                                     # per-game influence H^-1 s_g (sum_g IF IF^T = V)
        IF = np.zeros((ng, F.nb))
        IF[:, keep] = np.linalg.solve(Hk, Sc[:, keep].T).T
        return V, chk, IF
    return V, chk


def inplay_sandwich(LM, coef, gidx, ng, want_if=False):
    """game-clustered sandwich for the in-play linear model: A^-1 (sum_g u_g u_g^T) A^-1, A = within-cell X'X,
    u_g = game g's sum of within-cell x times the residual"""
    ok = ~np.isnan(coef)
    Xo = LM.Xb[:, ok].tocsr()
    n = Xo.shape[0]
    cb = LM.C.tocsc().indices
    wc = np.asarray(LM.C.sum(1)).ravel()
    r = LM.dre - Xo @ coef[ok]
    e = r - ((LM.C @ r) / wc)[cb]
    Mc = (LM.C @ Xo).toarray()
    Xbar = Mc / wc[:, None]
    A = (Xo.T @ Xo).toarray() - Mc.T @ Xbar
    Gm = _game_matrix(gidx[LM.m], ng)
    Egc = Gm @ sp.csr_matrix((e, (np.arange(n), cb)), shape=(n, len(wc)))
    U = (Gm @ Xo.multiply(e[:, None]).tocsr()).toarray() - Egc @ Xbar
    meat = U.T @ U
    X1 = np.linalg.solve(A, meat)
    V = np.linalg.solve(A, X1.T).T
    se = np.full(len(coef), np.nan)
    se[ok] = np.sqrt(np.diag(V))
    chk = dict(score_sum_max_abs=float(np.abs(U.sum(0)).max()), cond_A=float(np.linalg.cond(A)))
    if want_if:                                                     # per-game influence A^-1 u_g
        IF = np.zeros((ng, len(coef)))
        IF[:, ok] = np.linalg.solve(A, U.T).T
        return se, chk, IF
    return se, chk


def door_if(G, cell, y, dre, gidx, ng):
    """game-clustered sandwich for the door comparisons, in influence-function form: SE^2 = sum_g IF_g^2, IF_g = the
    derivative of the door number in game g's weight (through the group's cell mix, the fit_A cell rates and their
    count-margin pull, and the in-play means)"""
    A, C = fit_A(cell, CI_OF_CELL, y)
    N = C.sum(1)
    cnt = np.zeros((12, 6))
    np.add.at(cnt, CI_OF_CELL, C)
    tot = cnt.sum(1)
    q = (cnt + 1.0) / (tot[:, None] + 6.0)
    Y1 = np.zeros((len(y), 6))
    Y1[np.arange(len(y)), y] = 1.0
    cir = CI_OF_CELL[cell]
    RA = Y1 - A[cell]
    RQ = Y1 - q[cir]
    bip = (y == INPLAY) & ~np.isnan(dre)
    out = {}
    for key, (mt, mm) in G.items():
        parts = []
        for msk in (mt, mm):
            n = msk.sum()
            rate = A[cell[msk]].mean(0)
            pi = np.bincount(cell[msk], minlength=NCELL) / n
            v = pi[cell] / (N[cell] + A_PSEUDO)
            kap = np.zeros(12)
            np.add.at(kap, CI_OF_CELL, pi * A_PSEUDO / (N + A_PSEUDO))
            v2 = kap[cir] / (tot[cir] + 6.0)
            IF = np.zeros((ng, 6))
            for o in range(6):
                IF[:, o] = (np.bincount(gidx[msk], weights=A[cell[msk], o] - rate[o], minlength=ng) / n
                            + np.bincount(gidx, weights=RA[:, o] * v + RQ[:, o] * v2, minlength=ng))
            mb = msk & bip
            iv = dre[mb].mean()
            IFi = np.bincount(gidx[mb], weights=dre[mb] - iv, minlength=ng) / mb.sum()
            parts.append((rate, IF, iv, IFi))
        (rt, It, _, Iit), (rm, Im, _, Iim) = parts
        IFl = It / (rt * (1 - rt)) - Im / (rm * (1 - rm))
        IFp = 100 * (It - Im)
        IFv = Iit - Iim
        out[key] = dict(se_dlogit=np.sqrt((IFl ** 2).sum(0)), se_dpp=np.sqrt((IFp ** 2).sum(0)),
                        se_dinplay=float(np.sqrt((IFv ** 2).sum())), _IFp=IFp, _IFv=IFv, _IFrm=Im)
    return out


def task_sandwich():
    T = term_list()
    J = len(T)
    X, P, y, cell, f = load_fit_inputs("fit")
    gidx = np.unique(f["game_pk"].to_numpy(), return_inverse=True)[1]
    ng = int(gidx.max()) + 1
    B = np.load(os.path.join(OUT, "B_joint.npy"))
    mask = out_mask(J)
    t0 = time.time()
    F = Fitter(X, P, y, mask)
    V, chk = term_sandwich(F, B, gidx, ng)
    log(f"term sandwich in {time.time() - t0:.0f}s: {chk}")
    del F
    dre = f["delta_run_exp"].to_numpy(float)
    LM = InplayLM(X, cell, y, dre, J)
    coef = LM.solve()
    se_ip, chk_ip = inplay_sandwich(LM, coef, gidx, ng)
    log(f"in-play sandwich: {chk_ip}")
    Gd = door_groups(f)
    dI = door_if(Gd, cell, y, dre, gidx, ng)
    # check one game's influence against a finite difference of door_stats in that game's weight
    key0 = next(iter(Gd))
    g0 = int(np.bincount(gidx[Gd[key0][0]], minlength=ng).argmax())
    eps = 1e-4
    w = np.ones(len(y))
    w[gidx == g0] += eps
    d1, d0 = door_stats(Gd, cell, y, dre, w)[key0], door_stats(Gd, cell, y, dre)[key0]
    fd_pp, fd_iv = (d1["dpp"] - d0["dpp"]) / eps, (d1["dinplay"] - d0["dinplay"]) / eps
    door_chk = dict(key="|".join(key0), game=g0, fd_dpp=fd_pp.tolist(), if_dpp=dI[key0]["_IFp"][g0].tolist(),
                    fd_dinplay=float(fd_iv), if_dinplay=float(dI[key0]["_IFv"][g0]))
    log(f"door influence check: {door_chk}")
    se_B = np.full(mask.shape, np.nan)
    se_B[mask] = np.sqrt(np.diag(V))
    np.save(os.path.join(OUT, "sandwich_V.npy"), V)
    res = dict(se_B=se_B.tolist(), check=chk, se_inplay=se_ip.tolist(), check_inplay=chk_ip,
               doors={"|".join(k): dict(se_dlogit=v["se_dlogit"].tolist(), se_dpp=v["se_dpp"].tolist(),
                                        se_dinplay=v["se_dinplay"]) for k, v in dI.items()},
               check_doors=door_chk, z=Z90)
    json.dump(res, open(os.path.join(OUT, "sandwich.json"), "w"), default=float)
    log("sandwich done -> sandwich.json")



# ============================================================================================ run value (Dec 7 ruling)
BUNDLE_FILE = os.path.join(DATA, "fits", "v14", "bundle", "bundle_v14.json")
BUNDLE_PARTS = os.path.join(DATA, "fits", "v14", "bundle", "parts", "B.json")
BASE_STATES = ("000", "100", "010", "001", "110", "101", "011", "111")     # first, second, third


def _emean(dist):
    return float(np.dot(np.arange(len(dist)), dist))                       # bins 0..10 (10 = 10+)


def walk_state(bb):
    """bases after a walk or HBP (forced runners only) and the runs forced in"""
    b1, b2, b3 = (c == "1" for c in bb)
    runs = 0
    if not b1:
        b1 = True
    elif not b2:
        b2 = True
    elif not b3:
        b3 = True
    else:
        runs = 1
    return "".join("1" if x else "0" for x in (b1, b2, b3)), runs


def value_table():
    """v(o, c) = E[runs in the rest of the half-inning | after outcome o from count c] - E[... | before it], from the
    bundle's runs.D (lineup group any), averaged over outs x bases weighted by HS 2022-23 pitches at that count (the
    bundle's B4 sizes.D). After: ball/strike -> next count; ball four, HBP -> forced runners (+1 run with the bases
    loaded) and the next PA at 0-0; strike three -> one more out at 0-0 (0 with the third out); a two-strike foul ->
    same count; in play -> the same table's Dinplay (runs.D has no in-play end state)."""
    b = json.load(open(BUNDLE_FILE, encoding="utf-8"))
    D, Di = b["runs"]["D"], b["runs"]["Dinplay"]
    sz = json.load(open(BUNDLE_PARTS, encoding="utf-8"))["B4"]["sizes"]["D"]

    def E(bc, sc, o, bb):
        return 0.0 if o >= 3 else _emean(D[f"{bc}-{sc}|{o}|{bb}|any"])
    v = np.zeros((12, 6))
    wts = np.zeros(12)
    for bc in range(4):
        for sc in range(3):
            num, W = np.zeros(6), 0.0
            for o in range(3):
                for bb in BASE_STATES:
                    w = sz[f"{bc}-{sc}|{o}|{bb}|any"]["pitches"]
                    if not w:
                        continue
                    e0 = E(bc, sc, o, bb)
                    nb, r = walk_state(bb)
                    ewalk = r + E(0, 0, o, nb)
                    after = np.zeros(6)
                    after[BALL] = E(bc + 1, sc, o, bb) if bc < 3 else ewalk
                    after[HBP] = ewalk
                    after[CALLED] = after[WHIFF] = E(bc, sc + 1, o, bb) if sc < 2 else E(0, 0, o + 1, bb)
                    after[FOUL] = E(bc, sc + 1, o, bb) if sc < 2 else e0
                    after[INPLAY] = _emean(Di[f"{o}|{bb}|any"])
                    num += w * (after - e0)
                    W += w
            v[bc * 3 + sc] = num / W
            wts[bc * 3 + sc] = W
    return v, dict(bundle_hash=b["hash"], bundle_code_commit=b["code_commit"], hs_pitches_by_count=wts.tolist())


def _shift_vec(p, bvec):
    q = np.array(p, float)
    for o in SHIFT_OUTS:
        pc = min(max(p[o], EPS), 1 - 1e-9)
        q[o] = 1.0 / (1.0 + np.exp(-(np.log(pc / (1 - pc)) + bvec[o])))
    return q / q.sum()


def _dval(p, bvec, vbar):
    """change in expected runs per pitch from the joint shift (all six outcomes, job 1's shifted) and its gradient"""
    base = (_shift_vec(p, bvec) - p) @ vbar
    g = np.zeros(6)
    for o in SHIFT_OUTS:
        e = np.zeros(6)
        e[o] = 1e-6
        g[o] = ((_shift_vec(p, bvec + e) - p) @ vbar - (_shift_vec(p, bvec - e) - p) @ vbar) / 2e-6
    return float(base), g


def count_mix(ci_rows):
    m = np.bincount(ci_rows, minlength=12).astype(float)
    return m / max(m.sum(), 1.0)


def task_value():
    """per 100 payoff pitches (aimed), runs allowed: 100 f [sum_o dp_o vbar_o + p_inplay dL], vbar = v over the
    term's own count mix; SE from the per-game influence values of the same game-clustered sandwich"""
    T = term_list()
    J = len(T)
    v, vmeta = value_table()
    log(f"value table: {vmeta['bundle_hash'][:12]}")
    X, P, y, cell, f = load_fit_inputs("fit")
    M = json.load(open(os.path.join(OUT, "main.json")))
    fac = np.array(M["factor"])
    rate = np.array(M["rate"])
    gidx = np.unique(f["game_pk"].to_numpy(), return_inverse=True)[1]
    ng = int(gidx.max()) + 1
    B = np.load(os.path.join(OUT, "B_joint.npy"))
    mask = out_mask(J)
    pos = -np.ones(mask.shape, np.int64)
    pos[mask] = np.arange(int(mask.sum()))
    F = Fitter(X, P, y, mask)
    _, _, IFt = term_sandwich(F, B, gidx, ng, want_if=True)
    del F
    dre = f["delta_run_exp"].to_numpy(float)
    LM = InplayLM(X, cell, y, dre, J)
    coef = LM.solve()
    _, _, IFl = inplay_sandwich(LM, coef, gidx, ng, want_if=True)
    ci = f["ci"].to_numpy()
    Xc = X.tocsc()
    out = {}
    hs_need = [j for j, t in enumerate(T) if t["setup"] in (3, 4, 5) and t["role"] == "base"]
    for j in range(J):
        rows = Xc.indices[Xc.indptr[j]:Xc.indptr[j + 1]]
        if not len(rows):
            out[j] = dict(value_pro=None, se_pro=None)
            continue
        vbar = count_mix(ci[rows]) @ v
        p = rate[j]
        L = 0.0 if np.isnan(coef[j]) else coef[j]
        dv, g = _dval(p, B[j], vbar)
        val = 100 * fac[j] * (dv + p[INPLAY] * L)
        IFg = sum(g[o] * IFt[:, pos[j, o]] for o in SHIFT_OUTS) + p[INPLAY] * IFl[:, j]
        out[j] = dict(value_pro=val, se_pro=float(100 * fac[j] * np.sqrt((IFg ** 2).sum())),
                      vbar=vbar.tolist(), inplay_part_pro=float(100 * fac[j] * p[INPLAY] * L))
    # HS-size versions of setups 3, 4, 5: HS shifts (mean of the two splits), HS typical rates and count mix, the
    # pro in-play value change; SE from the HS splits' game-clustered sandwiches (games are separate across splits
    # and from pro) plus the pro in-play model's
    hsr = {}
    for split, season in ((1, 2022), (2, 2023)):
        d, terms, Xh, Ph, yh = hs_design(split, season)
        Fh = Fitter(Xh, Ph, yh, out_mask(4))
        Bh, info = Fh.fit()
        gh = np.unique(d["g"].to_numpy(), return_inverse=True)[1]
        _, chk, IFh = term_sandwich(Fh, Bh, gh, int(gh.max()) + 1, want_if=True)
        posh = -np.ones(out_mask(4).shape, np.int64)
        posh[out_mask(4)] = np.arange(int(out_mask(4).sum()))
        hsr[split] = dict(B=Bh, IF=IFh, pos=posh, terms=terms, ci=d["ci"].to_numpy(), P=Ph, chk=chk,
                          same_as_main=float(np.abs(Bh[:4] - np.array([M["hs"][str(split)]["beta"][str(s_)]
                                                                       for s_ in (3, 4, 5, 9)])).max()))
        log(f"HS split {split} refit vs main.json max diff {hsr[split]['same_as_main']:.2e}; sandwich {chk}")
    for j in hs_need:
        s_ = T[j]["setup"]
        i = (3, 4, 5, 9).index(s_)
        bh = (hsr[1]["B"][i] + hsr[2]["B"][i]) / 2
        ph = (hsr[1]["P"][hsr[1]["terms"][s_]].mean(0) + hsr[2]["P"][hsr[2]["terms"][s_]].mean(0)) / 2
        cmix = count_mix(np.r_[hsr[1]["ci"][hsr[1]["terms"][s_]], hsr[2]["ci"][hsr[2]["terms"][s_]]])
        vbar = cmix @ v
        L = 0.0 if np.isnan(coef[j]) else coef[j]
        dv, g = _dval(ph, bh, vbar)
        val = 100 * fac[j] * (dv + ph[INPLAY] * L)
        var = 0.0
        for sp_ in (1, 2):
            IFs = sum(0.5 * g[o] * hsr[sp_]["IF"][:, hsr[sp_]["pos"][i, o]] for o in SHIFT_OUTS)
            var += (IFs ** 2).sum()
        var += ((ph[INPLAY] * IFl[:, j]) ** 2).sum()
        out[j].update(value_hs=val, se_hs=float(100 * fac[j] * np.sqrt(var)), vbar_hs=vbar.tolist(),
                      inplay_part_hs=float(100 * fac[j] * ph[INPLAY] * L))
    # doors: dp = target-third rates - middle-third rates (all six), p_inplay = middle third's, count mix = target rows
    Gd = door_groups(f)
    dI = door_if(Gd, cell, y, dre, gidx, ng)
    ds = door_stats(Gd, cell, y, dre)
    doors = {}
    for key, (mt, mm) in Gd.items():
        k = "|".join(key)
        fd = M["door_factor"][k]
        st = ds[key]
        vbar = count_mix(ci[mt]) @ v
        dp = st["rate_t"] - st["rate_m"]
        pin = st["rate_m"][INPLAY]
        val = 100 * fd * (dp @ vbar + pin * st["dinplay"])
        IFg = dI[key]["_IFp"] @ vbar / 100 + dI[key]["_IFrm"][:, INPLAY] * st["dinplay"] + pin * dI[key]["_IFv"]
        doors[k] = dict(value=float(val), se=float(100 * fd * np.sqrt((IFg ** 2).sum())), vbar=vbar.tolist())
    res = dict(v=v.tolist(), meta=vmeta, terms={str(j): o for j, o in out.items()}, doors=doors, z=Z90,
               hs_checks={sp_: dict(refit_vs_main=hsr[sp_]["same_as_main"], sandwich=hsr[sp_]["chk"]) for sp_ in (1, 2)})
    json.dump(res, open(os.path.join(OUT, "value.json"), "w"), default=float)
    log("value done -> value.json")



# ============================================================================================ step 7: re-draws
def boot_weights_all(n_games):
    """job 1's boot_weights method (multinomial game weights), numpy.random.default_rng(14)"""
    rng = np.random.default_rng(BOOT_SEED)
    return rng.multinomial(n_games, np.full(n_games, 1.0 / n_games), size=BOOT).astype(np.int32)


_W = {}


def _worker_state():
    if "F" not in _W:
        T = term_list()
        J = len(T)
        X, P, y, cell, f = load_fit_inputs("fit")
        _W["F"] = Fitter(X, P, y, out_mask(J))
        _W["LM"] = InplayLM(X, cell, y, f["delta_run_exp"].to_numpy(float), J)
        _W["G"] = door_groups(f)
        _W["cell"], _W["y"], _W["dre"] = cell, y, f["delta_run_exp"].to_numpy(float)
        _W["gidx"] = np.unique(f["game_pk"].to_numpy(), return_inverse=True)[1]
        _W["B0"] = np.load(os.path.join(OUT, "B_joint.npy"))
        _W["Wt"] = np.load(os.path.join(BOOT_DIR, "weights.npy"), mmap_mode="r")
        _W["mask"] = out_mask(J)
    return _W


def task_boot_chunk(draws):
    path = os.path.join(BOOT_DIR, f"chunk_{draws[0]:04d}_{draws[-1]:04d}.npz")
    if os.path.exists(path):
        return path
    S = _worker_state()
    Bs, Ls, Ds, info = [], [], [], []
    for b in draws:
        w = np.asarray(S["Wt"][b], dtype=float)[S["gidx"]]
        B, inf = S["F"].fit(w=w, x0=S["B0"][S["mask"]])
        Bs.append(B[S["mask"]])
        Ls.append(S["LM"].solve(w))
        ds = door_stats(S["G"], S["cell"], S["y"], S["dre"], w)
        Ds.append(np.concatenate([np.r_[v["dlogit"], v["dpp"], v["dinplay"]] for v in ds.values()]))
        info.append([inf["nit"], int(inf["success"])])
    np.savez(path, draws=np.array(draws), B=np.array(Bs), L=np.array(Ls), D=np.array(Ds), info=np.array(info))
    return path


def task_boot(workers=None, chunk=1, n_draws=None):
    os.makedirs(BOOT_DIR, exist_ok=True)
    wp = os.path.join(BOOT_DIR, "weights.npy")
    if not os.path.exists(wp):
        f = load_rows("fit")
        ng = len(np.unique(f["game_pk"].to_numpy()))
        np.save(wp, boot_weights_all(ng))
        log(f"re-draw weights: {BOOT} x {ng} games")
    nd = BOOT_CHECK if n_draws is None else n_draws                  # Dec 6: 50 real re-draws (draws 0-49)
    items = [list(range(i, min(i + chunk, nd))) for i in range(0, nd, chunk)]
    t0 = time.time()
    pool_map(task_boot_chunk, items, workers=workers)
    log(f"re-draws done in {time.time() - t0:.0f}s")


# ============================================================================================ main
def _prep_all():
    for p in ("fit", "conf"):
        task_prep(p)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "prep":
        if len(sys.argv) > 2:
            task_prep(sys.argv[2])
        else:
            pool_map(task_prep, ["fit", "conf"], workers=2)
    elif cmd == "base":
        if len(sys.argv) > 2:
            task_base(sys.argv[2])
        else:
            pool_map(task_base, ["fit", "conf"], workers=2)
    elif cmd == "design":
        pool_map(task_design, ["fit", "conf"], workers=2)
    elif cmd == "fit":
        task_fit()
    elif cmd == "boot":
        task_boot(workers=int(sys.argv[2]) if len(sys.argv) > 2 else None)
    elif cmd == "value":
        task_value()
    elif cmd == "sandwich":
        task_sandwich()
    elif cmd == "report":
        from v14.job8.report import main as rmain
        rmain()
    else:
        raise SystemExit(cmd)
