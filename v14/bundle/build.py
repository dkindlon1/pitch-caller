"""V1.4 job 2, Part B: build the engine's data file (contract section 5, revision 7; job 5: revision 10, aimed chase and spots).
Choices: v14/REPORT_job2.md sections 0 and 0b (committed before any Part B result was looked at).
HS 2022 and 2023 only (cache files for those two seasons; hs.sqlite3 read-only, every query joined to hs_games with
season IN (2022, 2023)). Single-A Statcast 2021-2025. MLB wild-pitch rates: the MLB section of wp_by_height_v14.json.

    python -m v14.bundle.build             # parallel (pool_map) -> $PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json + app copy
    python -m v14.bundle.build --serial    # every task in this process, one at a time -> bundle_v14_serial.json (no copy)
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import hashlib
import json

import shutil
import subprocess
import sys
import time

import numpy as np
import pandas as pd

from hitter_data.guard_2026 import check_rows
from hitter_data.v14_common import CACHE, DATA, ROOT, WORKERS, pool_map
from v14.bundle.common import OUT, OUTC, PARTS, group_of, log, sql
from v14.job1 import run as J
from v14.job10c2.refit import info_plain, refit_table

BUNDLE = os.path.join(OUT, "bundle_v14.json")
BUNDLE_SERIAL = os.path.join(OUT, "bundle_v14_serial.json")
APP_COPY = os.path.join(ROOT, "app", "engine_v14_bundle.json")
WP_FILE = os.path.join(DATA, "fits", "v14", "wp_by_height_v14.json")

KINDS = ("Fastball", "Curveball", "Slider", "Change-Up", "other")          # job 1's type index 1..5
COUNTS = [(b, s) for b in range(4) for s in range(3)]                       # job 1's ci order (harness_adapters.CI)
COUNT_GROUPS = {"0-0": "first", "0-2": "two_strikes", "1-2": "two_strikes", "2-2": "two_strikes", "3-2": "two_strikes",
                "0-1": "ahead", "1-1": "even", "1-0": "behind", "2-0": "behind", "2-1": "behind", "3-0": "behind",
                "3-1": "behind"}
CGROUPS = ("first", "ahead", "even", "behind", "two_strikes")
GROUPS = ("top", "heart", "bottom", "any")
INTENTS = ("chase_up", "chase_down", "chase_away")
BASES = ("000", "100", "010", "001", "110", "101", "011", "111")
RBINS = 11                       # 0..9, 10 or more
RUN_PSEUDO_PA = 50
PRO_PSEUDO = 300
PRO_SEASONS = (2021, 2022, 2023, 2024, 2025)
SETTINGS = dict(close_runs=0.010, spot_margin_runs=0.010, spot_min_se=2, shake_off_pitches=10, today_pseudo=4,
                decided_run_worth=0.01, slot_groups=dict(top=[1, 2], heart=[3, 4, 5], bottom="6+"),
                today_scale=2)              # job 10p (contract rev 26, Drew, Dec 11, step B, ruling 1): piece 2 at 2x p2_ball
GRADE_CENTER = 5.5
JOB1 = dict(k={"ball": 200.0, "hbp": 500.0, "called": 200.0, "whiff": 100.0, "foul": 200.0, "inplay": 100.0},
            beta={1: (-0.379, 0.272), 2: (-0.381, 0.266)},                 # REPORT_job1.md, C-all joint fit
            beta6={1: -0.130, 2: -0.125})                                    # REPORT_job1.md, piece 6 alone
N_INN, LAST_INN, MCAP = 7, 13, 15

# Statcast -> HS kind (B5) and app kind (B7)
SC_HS = {"FF": "Fastball", "SI": "Fastball", "FC": "Fastball", "SL": "Slider", "ST": "Slider", "SV": "Slider",
         "CU": "Curveball", "KC": "Curveball", "CS": "Curveball", "CH": "Change-Up", "FS": "Change-Up", "FO": "Change-Up"}
SC_APP = {"FF": "FB", "SI": "SI", "FC": "FC", "SL": "SL", "ST": "SL", "SV": "SL", "CU": "CB", "KC": "CB", "CS": "CB",
          "CH": "CH", "FS": "CH", "FO": "CH"}
APP_KINDS = ("FB", "SI", "FC", "SL", "CB", "CH")
SC_OUT = {"ball": 0, "blocked_ball": 0, "pitchout": 0, "hit_by_pitch": 1, "called_strike": 2, "swinging_strike": 3,
          "swinging_strike_blocked": 3, "foul_tip": 3, "foul": 4, "hit_into_play": 5}
BALL_R = 0.121                    # ball radius, ft
HALF_W = 17.0 / 24.0 + BALL_R     # rulebook zone half width with the ball touching the plate
# Job 4, Part 1: "the zone" for the chase bands and the spot table is the zone as called in the same Single-A data,
# measured per season and batter side: each edge is where half of the taken pitches (ball or called strike) are called
# strikes. The rulebook edges above only pick which pitches each edge is measured on. Was the rulebook zone, whose side
# edges sit 0.07-0.15 ft inside the called zone in Single-A, so the first strip of "chase_away" was mostly called strikes.
EDGE_FIT = dict(side=(0.5, 1.5), vert=(-0.5, 0.5), centre=0.5)
WP_KIND = {"Fastball": "FB", "Curveball": "CB", "Slider": "SL", "Change-Up": "CH"}


def _f(x):
    return float(x)


def bins11(r):
    r = np.asarray(r, dtype=np.int64)
    return np.minimum(np.maximum(r, 0), RBINS - 1)


def dist_mean(p):
    return float(np.dot(np.asarray(p, float), np.arange(RBINS)))


# ============================================================================================ B1 + B2 (job 1's code)
def task_b12(_=None):
    d = J.features(J.load_seasons())
    A = J.fit_A(d)
    Ar, refit = refit_table(A, d)                      # job 10c part 2: the bundle's base only; everything else uses A
    k, Bcf, kloss, fo = J.fit_k_and_crossfit(d)
    info = J.piece_x(d, d)
    y = d["y"].to_numpy()
    X = d[["x2", "x4"]].to_numpy(float)
    beta = J.fit_beta(Bcf, X, [J.BALL, J.WHIFF], y)
    beta6 = J.fit_beta(Bcf, d[["x6"]].to_numpy(float), [J.WHIFF], y)                       # job 10g: piece 6 alone
    pp6 = float(J.typical_pp(beta6[0], 1.0, float((y == J.WHIFF).mean())))
    dx2 = float(d["x2"].to_numpy()[d["n2"].to_numpy() > 0].std())
    pp2 = float(J.typical_pp(beta[0], dx2, float((y == J.BALL).mean())))
    pp4 = float(J.typical_pp(beta[1], 1.0, float((y == J.WHIFF).mean())))
    q = J.count_mix(J.count_cells(d))                  # job 10n (contract rev 24): fit_A's count mix -> base_pooled
    m_shared = strike_rate_shared(d)                   # job 10q (contract rev 27): -> strike_rate_shared
    return dict(A=A.tolist(), A_refit=Ar.tolist(), q=q.tolist(), refit=clean(info_plain(refit)), k=k.tolist(), k_loss={OUTC[o]: dict(zip(map(str, J.K_GRID), kloss[:, o].tolist()))
                                                     for o in range(6)},
                beta=[float(b) for b in beta], beta6=float(beta6[0]), m_t=info["m_t"], m_shared=m_shared, rows=int(len(d)),
                rows_by_season={int(s): int(n) for s, n in d["season"].value_counts().sort_index().items()},
                rows_by_type={J.TYPES[t]: int((d["t6"].to_numpy() == t).sum()) for t in range(6)},
                bcf_sha256=hashlib.sha256(np.ascontiguousarray(Bcf).tobytes()).hexdigest(),
                A_sha256=hashlib.sha256(np.ascontiguousarray(A).tobytes()).hexdigest(),
                fold_sizes=[int((fo == 0).sum()), int((fo == 1).sum())], typical_pp=dict(p2_ball=pp2, p4_whiff=pp4,
                                                                                          dx2=dx2, p6_whiff=pp6),
                x6_rows=dict(all=int((d["x6"].to_numpy() == 1).sum()),
                             by_season={int(s): int(((d["x6"].to_numpy() == 1) & (d["season"].to_numpy() == s)).sum())
                                        for s in sorted(d["season"].unique())}),
                pid_ids=sorted(set(int(x) for x in d["pid"].unique() if x != 0) | set(int(x) for x in d["bid"].unique()
                                                                                       if x != 0)))


# ============================================================================================ B3 grade slopes
# Drew, Dec 5 (night): no cutoff. Every pitcher-season with at least one pitch of the kind. Ratio O/E (not its log).
# spread = E-weighted variance of O/E around its E-weighted mean, minus the E-weighted mean of (1 - p)/E; floor 0.
# g = half the square root of the spread. REPORT_job2.md section 0c.
# Job 3, Part 0 (prompt v4): the noise of O/E for a count limited by the pitches thrown is (1 - p)/E, p = the base
# table's chance of that outcome for his pitches, E-weighted (sum p^2 / sum p). Was 1/E. Nothing else changed.
def _spread(O, E, P2):
    O = np.asarray(O, float)
    E = np.asarray(E, float)
    P2 = np.asarray(P2, float)
    assert (E > 0).all()
    r = O / E
    W = E.sum()
    m = float((E * r).sum() / W)
    wvar = float((E * (r - m) ** 2).sum() / W)
    pbar = P2 / E                                   # his E-weighted average p
    noise = float((E * ((1.0 - pbar) / E)).sum() / W)
    real = wvar - noise
    return dict(pitcher_seasons=int(len(O)), O=float(O.sum()), E=float(W), weighted_mean_OE=m, weighted_var_OE=wvar,
                mean_noise=noise, spread=max(real, 0.0), spread_unfloored=real, floor_hit=bool(real < 0),
                sd=float(np.sqrt(max(real, 0.0))), g=float(0.5 * np.sqrt(max(real, 0.0))))


# Job 10q (contract rev 27): the B3 frame and the unit run are factored out of task_b3 (no change to what it computes), so
# the shared step can run the same method once over every kind's units together.
def _b3_frame():
    """-> (d, A, P, known): job 1's rows (HS 2022 + 2023, guard inside load_seasons), fit_A, each row's base chances, and the
    O / E / P2 columns of the rows with a known pitcher"""
    d = J.load_seasons()
    d["t6"] = (d["kind"].astype(np.int64) + 1).clip(0, 5)
    A = J.fit_A(d)
    P = A[d["ci"].to_numpy(), d["t6"].to_numpy()]
    y = d["y"].to_numpy()
    base = pd.DataFrame({"season": d["season"].to_numpy(), "pid": d["pid"].to_numpy(), "t6": d["t6"].to_numpy()})
    for o, oname in ((J.BALL, "ball"), (J.WHIFF, "whiff")):
        base[f"O_{oname}"] = (y == o).astype(float)
        base[f"E_{oname}"] = P[:, o]
        base[f"P2_{oname}"] = P[:, o] ** 2
    known = base[base["pid"] != 0]
    return d, A, P, known


def _b3_units(rows, keys=("season", "pid")):
    """the B3 method over the units of `rows` grouped by `keys` (a unit = one pitcher-season, or one pitcher-season-kind)"""
    g = rows.groupby(list(keys))
    agg = g.sum(numeric_only=True)
    n = g.size()
    res = dict(pitcher_seasons=int(len(agg)), pitches=int(n.sum()),
               pitches_per_pitcher_season=dict(median=float(n.median()), mean=float(n.mean()),
                                               share_under_10=float((n < 10).mean())))
    for oname in ("ball", "whiff"):
        res[oname] = _spread(agg[f"O_{oname}"].to_numpy(), agg[f"E_{oname}"].to_numpy(), agg[f"P2_{oname}"].to_numpy())
    return res


def b3_shared(known):
    """job 10q (contract rev 27, Drew, Dec 11, step B, ruling 2): one shared step per grade point: the B3 method run once over
    the units of every kind together, each unit the pitcher-season-kind unit of the per-kind runs (kinds 1-4, as now), not
    split by kind. -> the unit run; its ["ball"]["g"] is grades.g_ball_shared (its ["whiff"]["g"] is reported only)"""
    return _b3_units(known[known["t6"].isin((1, 2, 3, 4))], keys=("season", "pid", "t6"))


def strike_rate_shared(d):
    """job 10q (contract rev 27): the shared strike rate: job 1's piece_x m_t (the mean strike of the rows of kind t, t = 0-5)
    taken over all those rows together (every kind, the unknown kind included), same frame (J.features rows)"""
    return float(d["strike"].to_numpy().mean())


def task_b3(_=None):
    d, A, P, known = _b3_frame()
    out = dict(kinds={}, effects={}, A_sha256=hashlib.sha256(np.ascontiguousarray(A).tobytes()).hexdigest())
    for label, sel in [(KINDS[t - 1], known["t6"] == t) for t in (1, 2, 3, 4)] + [("all kinds", known["t6"] >= 0)]:
        out["kinds"][label] = _b3_units(known[sel])
    g_ball = {KINDS[t - 1]: out["kinds"][KINDS[t - 1]]["ball"]["g"] for t in (1, 2, 3, 4)}
    g_miss = {KINDS[t - 1]: out["kinds"][KINDS[t - 1]]["whiff"]["g"] for t in (1, 2, 3, 4)}
    g_ball["other"] = out["kinds"]["all kinds"]["ball"]["g"]
    g_miss["other"] = out["kinds"]["all kinds"]["whiff"]["g"]
    # Job 3, Part 0: a kind whose spread is still 0 after the fix uses the all-kinds value for that measure (as "other")
    out["uses_all_kinds"] = []
    for gd, oname in ((g_ball, "ball"), (g_miss, "whiff")):
        for t in (1, 2, 3, 4):
            kn = KINDS[t - 1]
            if out["kinds"][kn][oname]["spread"] == 0.0:
                gd[kn] = out["kinds"]["all kinds"][oname]["g"]
                out["uses_all_kinds"].append(f"{oname}:{kn}")
    out["g_ball"], out["g_miss"] = g_ball, g_miss
    out["shared"] = b3_shared(known)                                                      # job 10q, rev 27
    out["g_ball_shared"], out["g_miss_shared"] = out["shared"]["ball"]["g"], out["shared"]["whiff"]["g"]
    t6 = d["t6"].to_numpy()
    for t in (1, 2, 3, 4, 5):
        kn = KINDS[t - 1]
        mix = P[t6 == t].mean(0)
        eff = {}
        for grade in (1, 3, 5.5, 8, 10):
            rb = np.ones(6); rb[J.BALL] = np.exp(-g_ball[kn] * (grade - GRADE_CENTER))
            rw = np.ones(6); rw[J.WHIFF] = np.exp(g_miss[kn] * (grade - GRADE_CENTER))
            pb = mix * rb; pb /= pb.sum()
            pw = mix * rw; pw /= pw.sum()
            eff[str(grade)] = dict(ball_with_strike_grade=float(pb[J.BALL]), whiff_with_confidence_grade=float(pw[J.WHIFF]))
        out["effects"][kn] = dict(mix=mix.tolist(), base_ball=float(mix[J.BALL]), base_whiff=float(mix[J.WHIFF]), by_grade=eff)
    return out


# ============================================================================================ B4 runs and win table
PITCH_LETTERS = ("B", "K", "S", "F", "X", "H")


def counted_halves(pa):
    """pa: hs_pa rows (with game finals). -> DataFrame per (game_id, hk) with flags three / walkoff / counted"""
    pa = pa.sort_values(["game_id", "idx"], kind="stable")
    ok = pa["inning"].notna() & pa["half"].isin(["top", "bottom"])
    p = pa[ok].copy()
    p["hk"] = p["inning"].astype(int) * 2 + (p["half"] == "bottom").astype(int)
    p["oend"] = p["outs_before"].fillna(0) + p["outs_on_play"].fillna(0)
    g = p.groupby(["game_id", "hk"], sort=True)
    h = pd.DataFrame({"max_outs": g["oend"].max()})
    last = g.tail(1).set_index(["game_id", "hk"])
    first = g.head(1).set_index(["game_id", "hk"])
    h["last_nores_2out"] = (last["result"].isna() & (last["outs_before"] == 2)).reindex(h.index).to_numpy()
    h["half"] = first["half"].reindex(h.index).to_numpy()
    h["inning"] = first["inning"].reindex(h.index).astype(int).to_numpy()
    h["first_bat"] = first["bat_score_before"].reindex(h.index).to_numpy()
    h["first_fld"] = first["fld_score_before"].reindex(h.index).to_numpy()
    fin = p.drop_duplicates("game_id").set_index("game_id")[["home_runs", "away_runs"]]
    gid = h.index.get_level_values(0)
    hk = h.index.get_level_values(1)
    game_last = pd.Series(hk, index=gid).groupby(level=0).max()
    h["is_last"] = hk == game_last.reindex(gid).to_numpy()
    h["three"] = (h["max_outs"] >= 3) | (h["last_nores_2out"] & ~h["is_last"])
    hr = fin["home_runs"].reindex(gid).to_numpy()
    ar = fin["away_runs"].reindex(gid).to_numpy()
    home_not_ahead = ~(h["first_bat"].to_numpy() > h["first_fld"].to_numpy())
    h["walkoff"] = (~h["three"] & h["is_last"] & (h["half"] == "bottom") & (hr > ar) & home_not_ahead)
    h["counted"] = h["three"] | h["walkoff"]
    return h, int((~ok).sum())


def _raw_cells(keys, runs, unit_pa, unit_half):
    """keys: list of tuples per row -> {key: (raw dist[11], n_rows, n_pa, n_half)}"""
    df = pd.DataFrame({"key": keys, "r": bins11(runs), "pa": unit_pa, "hf": unit_half})
    out = {}
    for k, x in df.groupby("key", sort=True):
        cnt = np.bincount(x["r"].to_numpy(), minlength=RBINS).astype(float)
        out[k] = (cnt / cnt.sum(), int(len(x)), int(x["pa"].nunique()), int(x["hf"].nunique()))
    return out


def _mix(raw, n, target):
    return (n * np.asarray(raw) + RUN_PSEUDO_PA * np.asarray(target)) / (n + RUN_PSEUDO_PA)


def win_table(Drun):
    """we_tables.py: build, with every half's run chances = Drun (11 bins, 10+ = 10). Returns home E, S and fielding E"""
    q = np.asarray(Drun, float)
    M = range(-MCAP, MCAP + 1)
    cl = lambda m: max(-MCAP, min(MCAP, m))
    halves = [(i, h) for i in range(1, LAST_INN + 1) for h in (0, 1)]
    S, E = {}, {}

    def after(i, h, m):
        if h == 0:
            if i >= N_INN and m > 0:
                return 1.0
            return S[(i, 1)][m]
        if i >= N_INN:
            if m > 0:
                return 1.0
            if m < 0:
                return 0.0
            return S[(i + 1, 0)][0] if i + 1 <= LAST_INN else 0.5
        return S[(i + 1, 0)][m]

    for (i, h) in reversed(halves):
        E[(i, h)] = {m: after(i, h, m) for m in M}
        Si = {}
        for m in M:
            if h == 1 and i >= N_INN and m > 0:
                Si[m] = 1.0
                continue
            v = 0.0
            for kr, pr in enumerate(q):
                if not pr:
                    continue
                if h == 0:
                    v += pr * E[(i, h)][cl(m - kr)]
                else:
                    mm = cl(m + kr)
                    v += pr * (1.0 if (i >= N_INN and mm > 0) else E[(i, h)][mm])
            Si[m] = v
        S[(i, h)] = Si
    Ef = {}
    for (i, h) in halves:
        for L in M:
            if h == 0:                                   # top: home fields; lead = home - away
                Ef[f"{i}|top|{L}"] = float(E[(i, 0)][L])
            else:                                        # bottom: away fields; lead = away - home
                Ef[f"{i}|bottom|{L}"] = float(1.0 - E[(i, 1)][-L])
    return E, S, Ef


def task_b4(_=None):
    from run_tables import CV_BY_LEVEL, RE_BY_LEVEL
    pa = sql("p.game_id, p.idx, p.inning, p.half, p.slot, p.outs_before, p.bases_before, p.bat_score_before, "
             "p.fld_score_before, p.result, p.in_play, p.bip_type, p.outs_on_play, p.runs_rest_inning, p.pitcher_id, "
             "p.batter_id, g.home_runs, g.away_runs", "hs_pa", "p", what="B4 hs_pa")
    pt = sql("p.game_id, p.pa_idx, p.pitch_no, p.inning, p.half, p.letter, p.balls, p.strikes, p.outs_before, "
             "p.bases_before, p.runs_rest_inning", "hs_pitch", "p", what="B4 hs_pitch")
    ids = set(str(x) for x in pa["pitcher_id"].dropna().unique()) | set(str(x) for x in pa["batter_id"].dropna().unique())
    ids.discard("")
    H, rows_no_half = counted_halves(pa)
    res = dict(halves=dict(total=int(len(H)), three_outs=int(H["three"].sum()), walkoff=int(H["walkoff"].sum()),
                           walkoff_before_7th=int((H["walkoff"] & (H["inning"] < 7)).sum()),
                           left_out=int((~H["counted"]).sum()), left_out_share=float((~H["counted"]).mean()),
                           walkoff_share=float(H["walkoff"].mean()), pa_rows_without_inning_or_half=rows_no_half,
                           by_season={}))
    cset = set(H.index[H["counted"].to_numpy()])
    seas = pa.drop_duplicates("game_id").set_index("game_id")["season"]
    hs_season = seas.reindex(H.index.get_level_values(0)).to_numpy()
    for s in (2022, 2023):
        m = hs_season == s
        res["halves"]["by_season"][s] = dict(total=int(m.sum()), left_out_share=float((~H["counted"].to_numpy()[m]).mean()),
                                            walkoff_share=float(H["walkoff"].to_numpy()[m].mean()))

    def in_counted(df):
        ok = df["inning"].notna() & df["half"].isin(["top", "bottom"])
        hk = np.where(ok, df["inning"].fillna(0).astype(int) * 2 + (df["half"] == "bottom").astype(int), -1)
        keys = list(zip(df["game_id"].to_numpy(), hk))
        return np.array([k in cset for k in keys]), hk

    # ---------------------------------------------------------------- Dpa
    mpa, pa_hk = in_counted(pa)
    pa["hk"] = pa_hk
    pa["grp"] = group_of(pa["slot"])
    okpa = mpa & pa["outs_before"].isin([0, 1, 2]) & pa["bases_before"].isin(BASES) & pa["runs_rest_inning"].notna()
    P = pa[okpa].copy()
    P["hf"] = P["game_id"].astype(str) + ":" + P["hk"].astype(str)
    P["pak"] = P["game_id"].astype(str) + ":" + P["idx"].astype(str)
    raw_any = _raw_cells(list(zip(P["outs_before"].astype(int), P["bases_before"])), P["runs_rest_inning"], P["pak"], P["hf"])
    gm = P["grp"] != "any"
    raw_grp = _raw_cells(list(zip(P["outs_before"][gm].astype(int), P["bases_before"][gm], P["grp"][gm])),
                         P["runs_rest_inning"][gm], P["pak"][gm], P["hf"][gm])
    Dpa, sizes_pa = {}, {}
    for o in range(3):
        for b in BASES:
            ra, n_rows, n_pa, n_h = raw_any[(o, b)]
            Dpa[f"{o}|{b}|any"] = np.asarray(ra)
            sizes_pa[f"{o}|{b}|any"] = dict(pa=n_pa, halves=n_h)
            for g in ("top", "heart", "bottom"):
                if (o, b, g) in raw_grp:
                    rg, _n, npa, nh = raw_grp[(o, b, g)]
                    Dpa[f"{o}|{b}|{g}"] = _mix(rg, npa, ra)
                else:
                    npa, nh = 0, 0
                    Dpa[f"{o}|{b}|{g}"] = np.asarray(ra)
                sizes_pa[f"{o}|{b}|{g}"] = dict(pa=npa, halves=nh)

    # ---------------------------------------------------------------- D (per pitch)
    mpt, pt_hk = in_counted(pt)
    pt["hk"] = pt_hk
    okpt = (mpt & pt["letter"].isin(PITCH_LETTERS) & pt["balls"].isin([0, 1, 2, 3]) & pt["strikes"].isin([0, 1, 2])
            & pt["outs_before"].isin([0, 1, 2]) & pt["bases_before"].isin(BASES) & pt["runs_rest_inning"].notna())
    T = pt[okpt].copy()
    T["hf"] = T["game_id"].astype(str) + ":" + T["hk"].astype(str)
    T["pak"] = T["game_id"].astype(str) + ":" + T["pa_idx"].astype(str)
    raw_d = _raw_cells(list(zip(T["balls"].astype(int), T["strikes"].astype(int), T["outs_before"].astype(int),
                                T["bases_before"])), T["runs_rest_inning"], T["pak"], T["hf"])
    # Job 4, Part 2 (contract 3.4 rev 9): D also by the lineup group of the hitter at the plate. Each group cell is
    # mixed toward D[count|outs|bases|any] with 50 PAs, as Dpa's groups are mixed toward Dpa's any.
    slot_grp = pa.set_index(["game_id", "idx"])["grp"]
    T["grp"] = slot_grp.reindex(pd.MultiIndex.from_arrays([T["game_id"], T["pa_idx"]])).fillna("any").to_numpy()
    gmt = (T["grp"] != "any").to_numpy()
    raw_dg = _raw_cells(list(zip(T["balls"][gmt].astype(int), T["strikes"][gmt].astype(int),
                                 T["outs_before"][gmt].astype(int), T["bases_before"][gmt], T["grp"][gmt])),
                        T["runs_rest_inning"][gmt], T["pak"][gmt], T["hf"][gmt])
    D, sizes_d = {}, {}
    for (b, s) in COUNTS:
        for o in range(3):
            for bb in BASES:
                tgt = Dpa[f"{o}|{bb}|any"]
                key = f"{b}-{s}|{o}|{bb}|any"
                if (b, s, o, bb) in raw_d:
                    rd, n_rows, npa, nh = raw_d[(b, s, o, bb)]
                    D[key] = _mix(rd, npa, tgt)
                    sizes_d[key] = dict(pitches=n_rows, pa=npa, halves=nh)
                else:
                    D[key] = np.asarray(tgt)
                    sizes_d[key] = dict(pitches=0, pa=0, halves=0)
                for g in ("top", "heart", "bottom"):
                    gk = f"{b}-{s}|{o}|{bb}|{g}"
                    if (b, s, o, bb, g) in raw_dg:
                        rg, n_rows, npa, nh = raw_dg[(b, s, o, bb, g)]
                        D[gk] = _mix(rg, npa, D[key])
                        sizes_d[gk] = dict(pitches=n_rows, pa=npa, halves=nh)
                    else:
                        D[gk] = np.asarray(D[key])
                        sizes_d[gk] = dict(pitches=0, pa=0, halves=0)
    res["D_group_rows"] = {g: int((T["grp"] == g).sum()) for g in GROUPS}

    # ---------------------------------------------------------------- Dinplay
    lastp = T.sort_values(["game_id", "pa_idx", "pitch_no"], kind="stable").groupby(["game_id", "pa_idx"]).tail(1)
    lastp = lastp.set_index(["game_id", "pa_idx"])
    bunt = (pa["bip_type"] == "bunt") | (pa["result"] == "SH")
    ip = pa[mpa & (pa["in_play"] == 1) & pa["result"].notna() & ~bunt].copy()
    key_ip = pd.MultiIndex.from_arrays([ip["game_id"], ip["idx"]])
    have = key_ip.isin(lastp.index)
    res["dinplay_rows"] = dict(in_play_pas=int(len(ip)), with_last_pitch=int(have.sum()), bunts_left_out=int((mpa & (pa["in_play"] == 1) & pa["result"].notna() & bunt).sum()))
    ip = ip[have]
    lp = lastp.loc[pd.MultiIndex.from_arrays([ip["game_id"], ip["idx"]])]
    I = pd.DataFrame({"o": lp["outs_before"].astype(int).to_numpy(), "b": lp["bases_before"].to_numpy(),
                      "r": lp["runs_rest_inning"].to_numpy(), "grp": ip["grp"].to_numpy(),
                      "pak": (ip["game_id"].astype(str) + ":" + ip["idx"].astype(str)).to_numpy(),
                      "hf": (ip["game_id"].astype(str) + ":" + ip["hk"].astype(str)).to_numpy(),
                      "result": ip["result"].to_numpy()})
    raw_ia = _raw_cells(list(zip(I["o"], I["b"])), I["r"], I["pak"], I["hf"])
    gm = I["grp"] != "any"
    raw_ig = _raw_cells(list(zip(I["o"][gm], I["b"][gm], I["grp"][gm])), I["r"][gm], I["pak"][gm], I["hf"][gm])
    Dinplay, sizes_ip, ip_state_n = {}, {}, {}
    for o in range(3):
        for b in BASES:
            ra, n_rows, npa_a, nh_a = raw_ia.get((o, b), (Dpa[f"{o}|{b}|any"], 0, 0, 0))
            Dinplay[f"{o}|{b}|any"] = np.asarray(ra)
            sizes_ip[f"{o}|{b}|any"] = dict(pa=npa_a, halves=nh_a)
            ip_state_n[f"{o}|{b}"] = npa_a
            for g in ("top", "heart", "bottom"):
                if (o, b, g) in raw_ig:
                    rg, _n, npa, nh = raw_ig[(o, b, g)]
                    Dinplay[f"{o}|{b}|{g}"] = _mix(rg, npa, ra)
                else:
                    npa, nh = 0, 0
                    Dinplay[f"{o}|{b}|{g}"] = np.asarray(ra)
                sizes_ip[f"{o}|{b}|{g}"] = dict(pa=npa, halves=nh)
    # Job 3, Part 0 (contract 2.1a rev 8): share of balls in play that went for extra bases, by batting group (same
    # in-play set as Dinplay: hs_pa in_play = 1, bunts left out, 2022-2023)
    xbh = I["result"].isin(["2B", "3B", "HR"])
    res["xbh_share"] = {g: dict(share=float(xbh[I["grp"] == g].mean()), bip=int((I["grp"] == g).sum()),
                                xbh=int(xbh[I["grp"] == g].sum())) for g in ("top", "heart", "bottom")}
    hr = I["result"] == "HR"
    res["check_hr_last_pitch_runs_ge_1"] = float((I["r"][hr] >= 1).mean()) if hr.any() else None

    # ---------------------------------------------------------------- win table
    E, S, Ef = win_table(Dpa["0|000|any"])
    mono = all(Ef[f"{i}|{h}|{L}"] <= Ef[f"{i}|{h}|{L + 1}"] + 1e-15
               for i in range(1, LAST_INN + 1) for h in ("top", "bottom") for L in range(-MCAP, MCAP))
    res["win_checks"] = dict(home_start_tied=float(S[(1, 0)][0]), home_up10_after_5th=float(E[(5, 1)][10]),
                             away_up10_after_5th_home_chance=float(E[(5, 1)][-10]),
                             never_falls_as_lead_grows=bool(mono),
                             mean_runs_per_half_used=dist_mean(Dpa["0|000|any"]))

    # ---------------------------------------------------------------- reports
    rmap = {"000": "000", "100": "100", "010": "020", "001": "003", "110": "120", "101": "103", "011": "023", "111": "123"}
    re_cmp = {}
    for o in range(3):
        for b in BASES:
            ours = dist_mean(Dpa[f"{o}|{b}|any"])
            old = RE_BY_LEVEL["hs"][(o, rmap[b])]
            re_cmp[f"{o}|{b}"] = dict(ours=ours, re_by_level_hs=old, diff=ours - old, flag=bool(abs(ours - old) > 0.10))
    cv_cmp = {}
    d00 = dist_mean(D["0-0|0|000|any"])
    for (b, s) in COUNTS:
        ours = dist_mean(D[f"{b}-{s}|0|000|any"]) - d00
        old = CV_BY_LEVEL["hs"][(b, s)]
        cv_cmp[f"{b}-{s}"] = dict(ours=ours, cv_by_level_hs=old, diff=ours - old)
    grp_eff = {}
    for o in range(3):
        for b in BASES:
            m = {g: dist_mean(Dpa[f"{o}|{b}|{g}"]) for g in GROUPS}
            grp_eff[f"{o}|{b}"] = dict(m, heart_minus_bottom=m["heart"] - m["bottom"], top_minus_bottom=m["top"] - m["bottom"])
    # runner moving during the PA (pitch rows of the PA whose bases / outs differ from the PA's start)
    Pk = P.set_index(["game_id", "idx"])[["outs_before", "bases_before"]]
    Tm = T.join(Pk, on=["game_id", "pa_idx"], rsuffix="_pa", how="inner")
    Tm["moved"] = (Tm["bases_before"] != Tm["bases_before_pa"]) | (Tm["outs_before"] != Tm["outs_before_pa"])
    mv = Tm.groupby(["game_id", "pa_idx"]).agg(moved=("moved", "any"), b=("bases_before_pa", "first"))
    runner = {b: dict(pas=int((mv["b"] == b).sum()), share_moving=float(mv["moved"][mv["b"] == b].mean()))
              for b in BASES}
    small = {"D": sorted([k for k, v in sizes_d.items() if v["pa"] < 100]),
             "Dpa": sorted([k for k, v in sizes_pa.items() if v["pa"] < 100 and not k.endswith("|any")]
                           + [k for k, v in sizes_pa.items() if v["pa"] < 100 and k.endswith("|any")]),
             "Dinplay": sorted([k for k, v in sizes_ip.items() if v["pa"] < 100])}
    res.update(rows=dict(D_pitches=int(len(T)), D_pas=int(T["pak"].nunique()), Dpa_pas=int(len(P)), Dinplay_pas=int(len(I)),
                         D_by_season={int(s): int(n) for s, n in T["season"].value_counts().sort_index().items()},
                         Dpa_by_season={int(s): int(n) for s, n in P["season"].value_counts().sort_index().items()}),
               sizes=dict(D=sizes_d, Dpa=sizes_pa, Dinplay=sizes_ip), small_cells=small, re_compare=re_cmp,
               cv_compare=cv_cmp, group_effect=grp_eff, runner_moving=runner, ip_state_pas=ip_state_n)
    tolist = lambda T_: {k: [float(x) for x in v] for k, v in T_.items()}
    res["tables"] = dict(D=tolist(D), Dpa=tolist(Dpa), Dinplay=tolist(Dinplay))
    res["win_E"] = Ef
    res["ids"] = sorted(ids)
    return res


# ============================================================================================ B4b batting groups
def task_b4b(arg):
    A, Dinplay, ip_state_n, xbh_share = arg
    A = np.asarray(A)
    parts = [pd.read_parquet(os.path.join(CACHE, f"hs_{s}.parquet"), columns=["season", "game_id", "pa", "ci", "kind", "y"])
             for s in (2022, 2023)]
    c = pd.concat(parts, ignore_index=True)
    got = sorted(int(s) for s in c["season"].unique())
    assert got == [2022, 2023], got
    n = check_rows(c["season"], "B4b cache")
    print(f"SEASON ASSERTION (B4b cache pitches): seasons = {got}; rows by season = "
          f"{c['season'].value_counts().sort_index().to_dict()}; guard_2026.check_rows: {n} rows, none 2026+: OK", flush=True)
    pa = sql("p.game_id, p.idx, p.slot", "hs_pa", "p", what="B4b hs_pa slots")
    sl = pa.set_index(["game_id", "idx"])["slot"]
    slot = sl.reindex(pd.MultiIndex.from_arrays([c["game_id"], c["pa"]])).to_numpy()
    grp = group_of(slot)
    t6 = (c["kind"].astype(np.int64) + 1).clip(0, 5).to_numpy()
    E = A[c["ci"].to_numpy(), t6]
    y = c["y"].to_numpy()
    O = np.zeros((len(c), 6)); O[np.arange(len(c)), y] = 1.0
    ratio, sizes = {}, {}
    for g in ("top", "heart", "bottom"):
        m = grp == g
        ratio[g] = (O[m].sum(0) / E[m].sum(0)).tolist()
        sizes[g] = dict(pitches=int(m.sum()), O=O[m].sum(0).tolist(), E=E[m].sum(0).tolist())
    ratio["any"] = [1.0] * 6
    sizes["no spot (in no group)"] = dict(pitches=int((grp == "any").sum()))
    three = ("top", "heart", "bottom")
    wh = {g: ratio[g][J.WHIFF] for g in three}
    bl = {g: ratio[g][J.BALL] for g in three}
    tot = sum(ip_state_n.values())
    power = {g: sum(ip_state_n[f"{o}|{b}"] / tot * dist_mean(Dinplay[f"{o}|{b}|{g}"]) for o in range(3) for b in BASES)
             for g in three}
    power["any"] = sum(ip_state_n[f"{o}|{b}"] / tot * dist_mean(Dinplay[f"{o}|{b}|any"]) for o in range(3) for b in BASES)
    names = dict(contact_high=min(three, key=lambda g: wh[g]), contact_low=max(three, key=lambda g: wh[g]),
                 eye_high=max(three, key=lambda g: bl[g]), eye_low=min(three, key=lambda g: bl[g]),
                 power_high=max(three, key=lambda g: xbh_share[g]["share"]),       # contract 2.1a rev 8: extra bases
                 power_low=min(three, key=lambda g: xbh_share[g]["share"]))
    return dict(ratio=ratio, names=names, sizes=sizes, power_runs=power, xbh_share=xbh_share, rows=int(len(c)))


# ============================================================================================ Single-A loader
def load_single_a():
    cols = ["season", "game_date", "game_pk", "pitch_type", "description", "events", "des", "stand", "p_throws", "balls",
            "strikes", "plate_x", "plate_z", "sz_top", "sz_bot", "delta_run_exp", "batter", "pitcher", "fielder_2"]
    d = pd.concat([pd.read_parquet(os.path.join(CACHE, f"sc_A_{s}.parquet"), columns=cols) for s in PRO_SEASONS],
                  ignore_index=True)
    got = sorted(int(s) for s in d["season"].unique())
    assert got == list(PRO_SEASONS), got
    n = check_rows(d["game_date"], "B5-B7 Single-A", kind="date")
    print(f"SEASON ASSERTION (Single-A Statcast): seasons = {got}; rows by season = "
          f"{d['season'].value_counts().sort_index().to_dict()}; guard_2026.check_rows(game_date): {n} rows, none 2026+: OK",
          flush=True)
    ids = set()
    for c in ("batter", "pitcher", "fielder_2"):
        ids |= set(str(int(x)) for x in d[c].dropna().unique())
    desc = d["description"].astype(str)
    evs = d["events"].fillna("").astype(str).str.lower()
    dess = d["des"].fillna("").astype(str).str.lower()
    is_bunt = desc.str.contains("bunt") | ((desc == "hit_into_play") & (evs.str.contains("bunt") | dess.str.contains("bunt")))
    d["y"] = desc.map(SC_OUT)
    d = d[d["y"].notna() & ~is_bunt].copy()
    d["y"] = d["y"].astype(int)
    d = d[d["balls"].isin([0, 1, 2, 3]) & d["strikes"].isin([0, 1, 2]) & d["pitch_type"].notna()].copy()
    d["cg"] = (d["balls"].astype(int).astype(str) + "-" + d["strikes"].astype(int).astype(str)).map(COUNT_GROUPS)
    d["hs_kind"] = d["pitch_type"].map(SC_HS).fillna("other")
    d["app_kind"] = d["pitch_type"].map(SC_APP)
    loc = d["plate_x"].notna() & d["plate_z"].notna() & d["sz_top"].notna() & d["sz_bot"].notna() & d["stand"].isin(["L", "R"])
    d = d[loc].copy()
    x, z = d["plate_x"].to_numpy(float), d["plate_z"].to_numpy(float)
    top, bot = d["sz_top"].to_numpy(float), d["sz_bot"].to_numpy(float)
    xa = np.where(d["stand"].to_numpy() == "R", x, -x)
    d["xa"] = xa
    edges = called_edges(d)
    key = d["season"].astype(int).astype(str) + "|" + d["stand"].astype(str)
    e_in, e_away, e_top, e_bot = (key.map({k: v[n] for k, v in edges.items()}).to_numpy(float)
                                  for n in ("in", "away", "top", "bottom"))
    lo, hi = bot - e_bot, top + e_top
    inx = (xa >= -e_in) & (xa <= e_away)
    inz = (z >= lo) & (z <= hi)
    d["zone"] = inx & inz
    d["band"] = np.select([inx & (z < lo), inx & (z > hi) & (z <= hi + 1.0), inz & (xa > e_away) & (xa <= e_away + 1.0)],
                          ["chase_down", "chase_up", "chase_away"], "")
    d["dz_bot"] = z - bot
    d["zh0"], d["zh1"] = lo, hi
    d["e_in"], d["e_away"] = e_in, e_away
    d.attrs["called_edges"] = edges
    return d, ids


def _half_point(u, called):
    """logistic fit of P(called strike) on u (fixed start, BFGS); the u where it is 0.5"""
    from scipy.optimize import minimize
    yy = called.astype(float)

    def nll(p):
        eta = p[0] + p[1] * (u - 1.0)
        return float(np.sum(np.logaddexp(0.0, eta) - yy * eta))

    def grad(p):
        r = 1.0 / (1.0 + np.exp(-(p[0] + p[1] * (u - 1.0)))) - yy
        return np.array([r.sum(), (r * (u - 1.0)).sum()])
    p = minimize(nll, np.array([0.0, -10.0]), jac=grad, method="BFGS", options=dict(gtol=1e-10, maxiter=500)).x
    return float(1.0 - p[0] / p[1])


def called_edges(d):
    """per 'season|stand': the four edges of the zone as called (ft). Side edges: |x_away| from the plate's centre, on
    taken pitches at rulebook height, over 0.5..1.5 ft. Top / bottom: how far beyond sz_top / sz_bot, on taken pitches
    within 0.5 ft of the plate's centre line, over -0.5..+0.5 ft. Each = where half the takes are called strikes."""
    t = d[d["description"].isin(["ball", "blocked_ball", "called_strike"])]
    out = {}
    for (s, st), g in t.groupby([t["season"].astype(int), t["stand"]], sort=True):
        xa, z = g["xa"].to_numpy(float), g["plate_z"].to_numpy(float)
        top, bot = g["sz_top"].to_numpy(float), g["sz_bot"].to_numpy(float)
        cs = (g["description"] == "called_strike").to_numpy()
        at_h = (z >= bot - BALL_R) & (z <= top + BALL_R)
        mid = np.abs(xa) <= EDGE_FIT["centre"]
        res = {}
        for name, u, m in (("away", xa, at_h), ("in", -xa, at_h)):
            m = m & (u >= EDGE_FIT["side"][0]) & (u <= EDGE_FIT["side"][1])
            res[name] = _half_point(u[m], cs[m])
            res[name + "_takes"] = int(m.sum())
        for name, u in (("top", z - top), ("bottom", bot - z)):
            m = mid & (u >= EDGE_FIT["vert"][0]) & (u <= EDGE_FIT["vert"][1])
            res[name] = _half_point(u[m] + 1.0, cs[m]) - 1.0       # the fit centres at 1; shift so 0 = the sz edge
            res[name + "_takes"] = int(m.sum())
        out[f"{int(s)}|{st}"] = res
    return out


# ============================================================================================ B5 + B6 + B7 (job 5)
# Job 5 (spec rev 12, contract rev 10, Drew Dec 5): chase calls and spots are judged as pitches AIMED at a point, with a
# pitcher's normal misses around it. Part 1: every Single-A pitch on a grid by where it landed. x = feet toward the
# batter's far side (away positive) from the plate's centre; z = height relative to the called zone (job 4), scaled to a
# 1.9 ft zone (as hitter_data/v14_miss_spread.py scales), 0 = the called bottom, 1.9 = the called top. Cells 2 inches.
# The outer rows and columns are open-ended (they hold every pitch beyond the grid; the normal's mass beyond the grid is
# put in them too). Part 2: an aimed pitch = the grid averaged over a 2-D normal centred on the aim, with the Single-A
# low-command (sx, sz) of that kind from fits/v14/miss_spread_inferred_v14.json.
GRID_H = 1.0 / 6.0
GRID_X0, GRID_NX = -2.5, 30                      # -2.5 .. +2.5 ft
GRID_Z0, GRID_NZ = -2.5, 39                      # -2.5 .. +4.0 (the prompt's +2.0 above the top, 3.9, lies in the last row)
NCELL = GRID_NX * GRID_NZ
ZH = 1.9
MISS_FILE = os.path.join(DATA, "fits", "v14", "miss_spread_inferred_v14.json")
MISS_LEVEL, MISS_TIER, MISS_FALLBACK = "A", "low command", "mid command"
MISS_KIND = {"Fastball": "FB", "Curveball": "CB", "Slider": "SL", "Change-Up": "CH"}
APP_MISS = {"FB": "FB", "SI": "FB", "FC": "FB", "SL": "SL", "CB": "CB", "CH": "CH"}
SPOTS = ("up", "down", "in", "away")
BOOT_B = 1000                                    # game bootstrap replicates for the spot table's standard errors
ADJ_BOOT_B = 200                                 # game bootstrap replicates for inplay_adj's standard error (report only)
BOOT_SEED = 20261205
WP_HEIGHTS = ("dirt (<= -1.0 ft below zone)", "very low (-1.0 to -0.5)", "low (-0.5 to bottom)", "zone lower half",
              "zone upper half", "above zone")   # hitter_data/v14_wp.py: height_band, on raw feet from sz_bot


def grid_cells(d):
    """cell index ix * GRID_NZ + iz for every row (outer cells open-ended)"""
    zr = (d["plate_z"].to_numpy(float) - d["zh0"].to_numpy(float)) / (d["zh1"].to_numpy(float) - d["zh0"].to_numpy(float)) * ZH
    ix = np.clip(np.floor((d["xa"].to_numpy(float) - GRID_X0) / GRID_H), 0, GRID_NX - 1).astype(np.int64)
    iz = np.clip(np.floor((zr - GRID_Z0) / GRID_H), 0, GRID_NZ - 1).astype(np.int64)
    return ix * GRID_NZ + iz


def cell_probs(aim, sx, sz):
    """chance that a pitch aimed at aim = (x, z) lands in each cell, misses ~ N(0, diag(sx^2, sz^2)); sums to 1"""
    from scipy.special import ndtr
    ex = np.concatenate([[-np.inf], GRID_X0 + GRID_H * np.arange(1, GRID_NX), [np.inf]])
    ez = np.concatenate([[-np.inf], GRID_Z0 + GRID_H * np.arange(1, GRID_NZ), [np.inf]])
    px = np.diff(ndtr((ex - aim[0]) / sx))
    pz = np.diff(ndtr((ez - aim[1]) / sz))
    return np.outer(px, pz).ravel()


def zone_geometry(d):
    """the called zone's side edges, pitch-weighted over the seasons and batter sides in the grid; the aim points"""
    e_in, e_away = float(d["e_in"].mean()), float(d["e_away"].mean())
    W = e_in + e_away
    xc = (e_away - e_in) / 2.0
    zone = [[-e_in + (i + 0.5) * W / 5.0, (j + 0.5) * ZH / 5.0] for i in range(5) for j in range(5)]
    aims = dict(chase_down=[0.0, -0.5], chase_up=[0.0, ZH + 0.4], chase_away=[e_away + 0.5, ZH / 2.0])
    thirds = dict(up=[xc, ZH * 5.0 / 6.0], down=[xc, ZH / 6.0], **{"in": [-e_in + W / 6.0, ZH / 2.0]},
                  away=[e_away - W / 6.0, ZH / 2.0])
    return dict(e_in=e_in, e_away=e_away, width=W, zone_aims=zone, chase_aims=aims, third_aims=thirds)


def load_miss():
    if not os.path.exists(MISS_FILE):
        raise SystemExit(f"STOP: {MISS_FILE} is missing. The job says not to run v14_miss_spread.py; report it.")
    M = json.load(open(MISS_FILE, encoding="utf-8"))
    cells = {(c["level"], c["kind"], c["tier"]): c for c in M["cells"]}
    miss, notes = {}, []
    for k in ("FB", "CB", "SL", "CH"):
        c = cells.get((MISS_LEVEL, k, MISS_TIER))
        if c is None:
            c = cells[(MISS_LEVEL, k, MISS_FALLBACK)]
            notes.append(f"{k}: Single-A {MISS_TIER} missing, used {MISS_FALLBACK}")
        miss[k] = (c["sx_in"] / 12.0, c["sz_in"] / 12.0, int(c["n"]))
    return miss, notes


def pulled_rates(C):
    """C [K, G, NCELL, m] counts -> rates [K, G, NCELL, m]: each kind x count-group cell pulled toward the kind's cell over
    all count groups with PRO_PSEUDO pseudo-pitches, and that toward the all-kinds cell (all count groups, raw)"""
    C0 = C.sum((0, 1))
    n0 = C0.sum(-1, keepdims=True)
    assert (n0 > 0).all(), "an all-kinds cell is empty"
    R0 = C0 / n0
    C1 = C.sum(1)
    R1 = (C1 + PRO_PSEUDO * R0[None]) / (C1.sum(-1, keepdims=True) + PRO_PSEUDO)
    R2 = (C + PRO_PSEUDO * R1[:, None]) / (C.sum(-1, keepdims=True) + PRO_PSEUDO)
    return R2


def pulled_means(S, N, fallback):
    """S, N [K, G, NCELL]: means pulled the same way (kind x group -> kind -> all kinds). An all-kinds cell with no rows
    takes `fallback` (the mean over every row)."""
    S0, N0 = S.sum((0, 1)), N.sum((0, 1))
    V0 = np.where(N0 > 0, S0 / np.maximum(N0, 1e-300), fallback)
    S1, N1 = S.sum(1), N.sum(1)
    V1 = (S1 + PRO_PSEUDO * V0[None]) / (N1 + PRO_PSEUDO)
    V2 = (S + PRO_PSEUDO * V1[:, None]) / (N + PRO_PSEUDO)
    return V2, int((N0 == 0).sum())


def task_b5b6(_=None):
    d, ids = load_single_a()
    dre_ok = d["delta_run_exp"].notna()
    hr_mean = float(d.loc[(d["events"] == "home_run") & dre_ok, "delta_run_exp"].mean())
    assert hr_mean > 0, f"delta_run_exp sign: home runs average {hr_mean}"
    geo = zone_geometry(d)
    miss, miss_notes = load_miss()
    tot = {k: int((d["hs_kind"] == k).sum()) for k in MISS_KIND}
    o_sx = sum(miss[MISS_KIND[k]][0] * tot[k] for k in MISS_KIND) / sum(tot.values())
    o_sz = sum(miss[MISS_KIND[k]][1] * tot[k] for k in MISS_KIND) / sum(tot.values())
    kmiss = {kn: (miss[MISS_KIND[kn]][0], miss[MISS_KIND[kn]][1]) for kn in MISS_KIND}
    kmiss["other"] = (o_sx, o_sz)                    # no spread for "other": the four kinds' spread, pitch-weighted
    cell = grid_cells(d)
    ki = d["hs_kind"].map({k: i for i, k in enumerate(KINDS)}).to_numpy(np.int64)
    gi = d["cg"].map({g: i for i, g in enumerate(CGROUPS)}).to_numpy(np.int64)
    y = d["y"].to_numpy(np.int64)
    K, G = len(KINDS), len(CGROUPS)
    flat = (ki * G + gi) * NCELL + cell
    ip = (y == 5) & dre_ok.to_numpy()
    dre = d["delta_run_exp"].fillna(0.0).to_numpy(float)
    bip_mean = float(dre[ip].mean())
    Pz = {kn: np.mean([cell_probs(a, *kmiss[kn]) for a in geo["zone_aims"]], axis=0) for kn in KINDS}
    Pc = {(kn, it): cell_probs(geo["chase_aims"][it], *kmiss[kn]) for kn in KINDS for it in INTENTS}

    def chase_numbers(w):
        """row weights w (1 = the data; a game bootstrap draw otherwise) -> chase ratios, inplay_adj, details"""
        C = np.bincount(flat * 6 + y, weights=w, minlength=K * G * NCELL * 6).reshape(K, G, NCELL, 6)
        R = pulled_rates(C)
        S = np.bincount(flat[ip], weights=dre[ip] * w[ip], minlength=K * G * NCELL).reshape(K, G, NCELL)
        N = np.bincount(flat[ip], weights=w[ip], minlength=K * G * NCELL).reshape(K, G, NCELL)
        V, v_empty = pulled_means(S, N, bip_mean)
        nk = np.bincount(ki * G + gi, weights=w, minlength=K * G).reshape(K, G)
        chase, adj, rates, cells = {}, {}, {}, {}
        for k, kn in enumerate(KINDS):
            chase[kn], adj[kn], cells[kn] = {}, {}, {}
            for it in INTENTS:
                chase[kn][it], cells[kn][it] = {}, {}
                num = den = 0.0
                for g, cg in enumerate(CGROUPS):
                    pc, pz = Pc[(kn, it)], Pz[kn]
                    rc, rz = pc @ R[k, g], pz @ R[k, g]
                    chase[kn][it][cg] = (rc / rz).tolist()
                    vc = float((pc * R[k, g, :, 5] * V[k, g]).sum() / (pc * R[k, g, :, 5]).sum())
                    vz = float((pz * R[k, g, :, 5] * V[k, g]).sum() / (pz * R[k, g, :, 5]).sum())
                    wt = float(nk[k, g] * rc[5])           # expected balls in play of the chase aim in this count group
                    num += wt * (vc - vz)
                    den += wt
                    rates[f"{kn}|{it}|{cg}"] = dict(chase_aim=rc.tolist(), zone_aim=rz.tolist(), pitches=int(round(nk[k, g])))
                    cells[kn][it][cg] = dict(chase_bip_value=vc, zone_bip_value=vz, diff=vc - vz, weight=wt)
                adj[kn][it] = float(num / den)
        return dict(chase=chase, inplay_adj=adj, rates=rates, inplay_cells=cells, C=C, v_empty=v_empty)
    main = chase_numbers(np.ones(len(d)))
    C = main["C"]
    games, gix = np.unique(d["game_pk"].to_numpy(), return_inverse=True)
    adj_reps = []
    for b in range(ADJ_BOOT_B):
        rng = np.random.default_rng([BOOT_SEED, 1, b])
        wg = np.bincount(rng.integers(0, len(games), len(games)), minlength=len(games)).astype(float)
        r = chase_numbers(wg[gix])["inplay_adj"]
        adj_reps.append([[r[kn][it] for it in INTENTS] for kn in KINDS])
    adj_se = np.std(np.array(adj_reps), axis=0, ddof=1)
    out = dict(rows_located=int(len(d)), rows_by_season={int(s): int(n) for s, n in d["season"].value_counts().sort_index().items()},
               dre_filled_share=float(dre_ok.mean()), dre_home_run_mean=hr_mean, called_edges=d.attrs["called_edges"],
               kind_rows={k: int((d["hs_kind"] == k).sum()) for k in KINDS}, geometry=geo,
               miss={k: [float(v[0]), float(v[1])] for k, v in kmiss.items()}, miss_notes=miss_notes,
               grid=dict(x0=GRID_X0, nx=GRID_NX, z0=GRID_Z0, nz=GRID_NZ, cell_ft=GRID_H, zone_height=ZH, open_edges=True,
                         all_kinds_cell_min=int(C.sum((0, 1, 3)).min()),
                         kind_group_cells_under_30={f"{KINDS[k]}|{CGROUPS[g]}": int((C[k, g].sum(-1) < 30).sum())
                                                    for k in range(K) for g in range(G)},
                         bip_all_kinds_cells_empty=main["v_empty"]),
               chase=main["chase"], inplay_adj=main["inplay_adj"], rates=main["rates"], inplay_cells=main["inplay_cells"],
               inplay_adj_se={kn: {it: float(adj_se[k, i]) for i, it in enumerate(INTENTS)} for k, kn in enumerate(KINDS)},
               inplay_adj_boot=dict(B=ADJ_BOOT_B, seed=[BOOT_SEED, 1], games=int(len(games))))
    # ---------------------------------------------------------------- B6 wild pitch for chase_down
    W = json.load(open(WP_FILE, encoding="utf-8"))
    wp_seasons = list(W["seasons"])
    mlb = W["MLB"]["rates_by_height_kind"]
    del W                                                      # only the MLB section and its seasons are used
    dz = (d["plate_z"] - d["sz_bot"]).to_numpy(float)
    h = (d["sz_top"] - d["sz_bot"]).to_numpy(float)
    hb = np.select([dz <= -1.0, dz <= -0.5, dz <= 0, dz <= h / 2, dz <= h], [0, 1, 2, 3, 4], 5)
    Hc = np.bincount(cell * 6 + hb, minlength=NCELL * 6).astype(float).reshape(NCELL, 6)
    Hs = Hc / Hc.sum(-1, keepdims=True)                        # where in MLB's height bands each cell's pitches are
    wp, wp_detail = {}, {}
    for kn in KINDS:
        sx, sz = kmiss[kn]
        share = cell_probs(geo["chase_aims"]["chase_down"], sx, sz) @ Hs
        if kn == "other":
            rates = [sum(mlb[b][k]["any"]["events"] for k in ("FB", "CB", "SL", "CH")) /
                     sum(mlb[b][k]["n"] for k in ("FB", "CB", "SL", "CH")) for b in WP_HEIGHTS]
        else:
            rates = [mlb[b][WP_KIND[kn]]["any"]["rate"] for b in WP_HEIGHTS]
        wp[kn] = float(np.dot(share, rates))
        wp_detail[kn] = dict(height_share=share.tolist(), mlb_rates=rates, bands=list(WP_HEIGHTS))
    out["wp"], out["wp_detail"], out["wp_seasons"] = wp, wp_detail, wp_seasons
    out["chase_model"] = dict(aims={k: [float(v[0]), float(v[1])] for k, v in geo["chase_aims"].items()},
                              miss={k: [float(v[0]), float(v[1])] for k, v in kmiss.items()},
                              zone="called zone, job 4", source="Single-A low command (inferred)")
    out["ids"] = sorted(ids)
    return out


# ============================================================================================ B7 spot table (job 5)
def _spot_gains(S, N, fallback, Pz, Pt):
    """S, N [A*2 (app kind x side), G, NCELL] -> gains [A*2, G, 4]: E[run value] aimed anywhere in the zone minus aimed at
    the third. Pull: kind x side x count group -> kind x side (all count groups) -> all kinds and sides."""
    V, _ = pulled_means(S, N, fallback)
    vz = np.einsum("ac,agc->ag", Pz, V)
    vt = np.einsum("alc,agc->agl", Pt, V)
    return vz[:, :, None] - vt


def task_b7(_=None):
    d, _ids = load_single_a()
    geo = zone_geometry(d)                                    # the same zone and aims as B5 (all located pitches)
    d = d[d["app_kind"].notna() & d["delta_run_exp"].notna()].copy()
    miss, _notes = load_miss()
    cell = grid_cells(d)
    A, G = len(APP_KINDS), len(CGROUPS)
    ai = d["app_kind"].map({k: i for i, k in enumerate(APP_KINDS)}).to_numpy(np.int64)
    gi = d["cg"].map({g: i for i, g in enumerate(CGROUPS)}).to_numpy(np.int64)
    si = (d["stand"].to_numpy() != d["p_throws"].to_numpy()).astype(np.int64)      # 0 same, 1 opp
    flat = ((ai * 2 + si) * G + gi) * NCELL + cell
    v = d["delta_run_exp"].to_numpy(float)
    fallback = float(v.mean())
    Pz = np.stack([np.mean([cell_probs(a, miss[APP_MISS[k]][0], miss[APP_MISS[k]][1]) for a in geo["zone_aims"]], axis=0)
                   for k in APP_KINDS for _side in (0, 1)])
    Pt = np.stack([np.stack([cell_probs(geo["third_aims"][s], miss[APP_MISS[k]][0], miss[APP_MISS[k]][1]) for s in SPOTS])
                   for k in APP_KINDS for _side in (0, 1)])
    M = A * G * 2 * NCELL

    def gains(w):
        S = np.bincount(flat, weights=v * w, minlength=M).reshape(A * 2, G, NCELL)
        N = np.bincount(flat, weights=w, minlength=M).reshape(A * 2, G, NCELL)
        return _spot_gains(S, N, fallback, Pz, Pt)
    g0 = gains(np.ones(len(d)))
    games, gix = np.unique(d["game_pk"].to_numpy(), return_inverse=True)
    reps = []
    for b in range(BOOT_B):
        rng = np.random.default_rng([BOOT_SEED, b])
        wg = np.bincount(rng.integers(0, len(games), len(games)), minlength=len(games)).astype(float)
        reps.append(gains(wg[gix]))
    se = np.std(np.stack(reps), axis=0, ddof=1)
    spots, cells = {}, {}
    n_cell = np.bincount(flat // NCELL, minlength=A * 2 * G).reshape(A, 2, G)
    for a, ak in enumerate(APP_KINDS):
        for g, cg in enumerate(CGROUPS):
            for s, side in enumerate(("same", "opp")):
                key = f"{ak}|{cg}|{side}"
                spots[key] = {loc: [float(g0[a * 2 + s, g, l]), float(se[a * 2 + s, g, l])] for l, loc in enumerate(SPOTS)}
                cells[key] = dict(pitches=int(n_cell[a, s, g]))
    return dict(spots=spots, cells=cells, rows=int(len(d)), boot=dict(B=BOOT_B, seed=BOOT_SEED, games=int(len(games))),
                third_aims=geo["third_aims"], miss={k: [miss[APP_MISS[k]][0], miss[APP_MISS[k]][1]] for k in APP_KINDS},
                rows_by_season={int(s): int(n) for s, n in d["season"].value_counts().sort_index().items()})


# ============================================================================================ assembly
def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), allow_nan=False)


def bundle_hash(b):
    return hashlib.sha256(canonical({k: v for k, v in b.items() if k != "hash"}).encode("utf-8")).hexdigest()


def clean(o):
    if isinstance(o, dict):
        return {str(k): clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [clean(v) for v in o]
    if isinstance(o, (np.floating,)):
        return float(o)
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, np.ndarray):
        return [clean(v) for v in o.tolist()]
    return o


def code_commit():
    c = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    dirty = subprocess.run(["git", "status", "--porcelain", "--", "v14/bundle", "v14/job1", "hitter_data", "run_tables.py",
                            "v14/job10a/run.py", "v14/job10c1/run.py", "v14/job10c2/refit.py"],
                           cwd=ROOT, capture_output=True, text=True).stdout.strip()
    if dirty:
        raise SystemExit(f"refusing to build from uncommitted code:\n{dirty}")
    return c


def assemble(r12, r3, r4, r4b, r56, r7, commit):
    A = np.asarray(r12["A_refit"])                     # job 10c part 2: off-speed cells refit; Fastball and other = fit_A
    base = {f"{b}-{s}": {KINDS[t - 1]: [float(x) for x in A[ci, t]] for t in (1, 2, 3, 4, 5)}
            for ci, (b, s) in enumerate(COUNTS)}
    b = dict(
        version="v14-bundle-1", code_commit=commit, outcomes=list(OUTC),
        fit_seasons=dict(hs=[2022, 2023], pro=dict(level="A", seasons=list(PRO_SEASONS)),
                         wp=dict(level="MLB", seasons=[int(s) for s in r56["wp_seasons"]])),
        kinds=list(KINDS), count_groups=dict(COUNT_GROUPS), base=base,
        base_pooled={f"{b}-{s}": [float(x) for x in r12["q"][ci]] for ci, (b, s) in enumerate(COUNTS)},   # job 10n, rev 24
        k=[float(x) for x in r12["k"]],
        strike_rate={KINDS[t - 1]: float(r12["m_t"][t]) for t in (1, 2, 3, 4, 5)},
        strike_rate_shared=float(r12["m_shared"]),                                        # job 10q, rev 27
        pieces=dict(p2_ball=float(r12["beta"][0]), p4_whiff=float(r12["beta"][1]), p6_whiff=float(r12["beta6"])),
        grades=dict(g_ball={k: float(r3["g_ball"][k]) for k in KINDS}, g_miss={k: float(r3["g_miss"][k]) for k in KINDS},
                    center=GRADE_CENTER, g_ball_shared=float(r3["g_ball_shared"])),          # g_ball_shared: job 10q, rev 27
        chase=r56["chase"], inplay_adj=r56["inplay_adj"], wp=r56["wp"], chase_model=r56["chase_model"],
        runs=r4["tables"],
        win=dict(innings=N_INN, extras_runner=False, E=r4["win_E"]),
        groups=dict(ratio=r4b["ratio"], **r4b["names"]),
        spots=r7["spots"], settings=SETTINGS)
    b = clean(b)
    assert b["outcomes"] == ["ball", "hbp", "called", "whiff", "foul", "inplay"] == list(J.OUTC)
    b["hash"] = bundle_hash(b)
    return b


def tokens(o, out=None):
    """every key, string value and integer value in the bundle, as text; plus every '|'-separated part of keys"""
    out = set() if out is None else out
    if isinstance(o, dict):
        for k, v in o.items():
            out.add(str(k))
            out.update(str(k).split("|"))
            tokens(v, out)
    elif isinstance(o, list):
        for v in o:
            tokens(v, out)
    elif isinstance(o, str):
        out.add(o)
    elif isinstance(o, bool):
        pass
    elif isinstance(o, int):
        out.add(str(o))
    elif isinstance(o, float) and o.is_integer():
        out.add(str(int(o)))
    return out


def assert_no_ids(b, ids):
    hit = tokens(b) & ids
    assert not hit, f"player ids in the bundle: {sorted(hit)[:5]}"
    return len(ids)


def stop_rule_b2(beta, beta6):
    why = []
    for split, ref in JOB1["beta"].items():
        for name, new, old in (("p2_ball", beta[0], ref[0]), ("p4_whiff", beta[1], ref[1]),
                               ("p6_whiff", beta6, JOB1["beta6"][split])):      # job 10g: the same two tests on piece 6
            if np.sign(new) != np.sign(old):
                why.append(f"{name}: sign differs from job 1 split {split} ({new:+.4f} vs {old:+.4f})")
            if abs(new - old) > 0.5 * abs(old):
                why.append(f"{name}: differs from job 1 split {split} by more than half ({new:+.4f} vs {old:+.4f})")
    return why


TASKS = {"B1B2": task_b12, "B3": task_b3, "B4": task_b4, "B5B6": task_b5b6, "B7": task_b7}


def _run(name):
    t0 = time.time()
    r = TASKS[name]()
    return name, r, time.time() - t0


def main(serial=False):
    os.makedirs(PARTS, exist_ok=True)
    commit = code_commit()
    t0 = time.time()
    names = list(TASKS)
    log(f"Part B start ({'serial, this process' if serial else f'pool_map, up to {WORKERS} workers'}); code {commit}")
    if serial:
        res = [_run(n) for n in names]
    else:
        res = pool_map(_run, names, workers=min(WORKERS, len(names)))
    R = {n: r for n, r, _ in res}
    secs = {n: s for n, _, s in res}
    for n in names:
        log(f"  {n} done in {secs[n]:.0f} s")
    assert R["B3"]["A_sha256"] == R["B1B2"]["A_sha256"], "B3's base table differs from B1's"
    why = stop_rule_b2(R["B1B2"]["beta"], R["B1B2"]["beta6"])
    if why:
        json.dump(dict(B1B2={k: v for k, v in R["B1B2"].items() if k != "pid_ids"}), open(os.path.join(PARTS, "B_stopped.json"), "w"),
                  indent=1)
        raise SystemExit("B2 STOP RULE: " + "; ".join(why))
    arg = (R["B1B2"]["A"], R["B4"]["tables"]["Dinplay"], R["B4"]["ip_state_pas"], R["B4"]["xbh_share"])
    R["B4b"] = task_b4b(arg) if serial else pool_map(task_b4b, [arg], workers=1)[0]
    b = assemble(R["B1B2"], R["B3"], R["B4"], R["B4b"], R["B5B6"], R["B7"], commit)
    ids = set(str(x) for x in R["B1B2"]["pid_ids"]) | set(R["B4"]["ids"]) | set(R["B5B6"]["ids"])
    n_ids = assert_no_ids(b, ids)
    log(f"no player id in the bundle: checked against {n_ids} HS and Single-A ids: OK")
    path = BUNDLE_SERIAL if serial else BUNDLE
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(b, f, sort_keys=True, indent=1, allow_nan=False)
        f.write("\n")
    parts = {n: {k: v for k, v in r.items() if k not in ("ids", "pid_ids", "tables", "win_E")} for n, r in R.items()}
    parts["seconds"] = secs
    parts["hash"] = b["hash"]
    with open(os.path.join(PARTS, "B_serial.json" if serial else "B.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(clean(parts), f, indent=1, default=str)
    if not serial:
        os.makedirs(os.path.dirname(APP_COPY), exist_ok=True)
        shutil.copyfile(path, APP_COPY)
        log(f"copy -> {APP_COPY}")
    log(f"bundle -> {path} ({os.path.getsize(path):,} bytes); hash {b['hash']}; {time.time() - t0:.0f} s")
    print(f"B1 k = {dict(zip(OUTC, R['B1B2']['k']))} (job 1: {JOB1['k']})")
    print(f"B1 A sha256 {R['B1B2']['A_sha256']}; Bcf sha256 {R['B1B2']['bcf_sha256']}")
    print(f"B2 beta p2_ball {R['B1B2']['beta'][0]!r}, p4_whiff {R['B1B2']['beta'][1]!r}, p6_whiff {R['B1B2']['beta6']!r}")
    return b


if __name__ == "__main__":
    main(serial="--serial" in sys.argv)
