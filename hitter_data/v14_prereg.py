"""V1.4 B5: the pre-registered tests of docs/PREREG_v14_tests.md (committed 9189887 before this file existed).
Fit on seasons <= 2024, confirm on 2025, Benjamini-Hochberg q = 0.10 across the whole family. 2026 is never opened.

    python -m hitter_data.v14_prereg      # -> fits/v14/prereg_results_v14.json / .md

Deviations from the pre-registration are listed in DEVIATIONS and printed in the report.
"""
import gzip
import math
import os
import pickle
import sqlite3
import sys
import time

import numpy as np
import pandas as pd

from . import v14_common as C
from .guard_2026 import check_rows

SC_LEVELS = {"MLB": (2021, 2022, 2023, 2024, 2025), "AAA": (2023, 2024, 2025), "A": (2021, 2022, 2023, 2024, 2025)}
SC_KIND = {"FF": 0, "SI": 0, "FT": 0, "FC": 0, "FA": 0, "CU": 1, "KC": 1, "CS": 1, "SV": 1, "SL": 2, "ST": 2,
           "CH": 3, "FS": 3, "FO": 3, "SC": 3}
OUTDIR = os.path.join(C.OUT, "b5")
MIN_EVENTS = 200
DEVIATIONS = []


# ======================================================================================================== data
def sc_frame(level):
    from .v14_cache import load
    d = load(f"sc_{level}", SC_LEVELS[level])
    check_rows(d["game_date"], f"B5 statcast {level}", kind="date")
    d = d[d["balls"].between(0, 3) & d["strikes"].between(0, 2)].copy()
    desc = d["description"].fillna("")
    bunt = desc.isin(["foul_bunt", "missed_bunt", "bunt_foul_tip"])
    d = d[~bunt].copy()
    desc = d["description"].fillna("")
    two = d["strikes"] == 2
    d["whiff"] = (desc.isin(["swinging_strike", "swinging_strike_blocked"]) | ((desc == "foul_tip") & two)).astype(int)
    d["swing"] = (d["whiff"].astype(bool) | desc.isin(["foul", "foul_tip", "hit_into_play"])).astype(int)
    d["ball"] = desc.isin(["ball", "blocked_ball", "pitchout", "automatic_ball", "hit_by_pitch"]).astype(int)
    d["take"] = (1 - d["swing"]).astype(int)
    d["cstrike"] = desc.isin(["called_strike"]).astype(int)
    d["hbp"] = (desc == "hit_by_pitch").astype(int)
    d["inplay"] = (desc == "hit_into_play").astype(int)
    d["kind"] = d["pitch_type"].map(SC_KIND).fillna(-1).astype(int)
    d["ci"] = (d["balls"] * 3 + d["strikes"]).astype(int)
    d["game"] = d["game_pk"].astype(np.int64)
    d["pid"] = d["pitcher"].fillna(0).astype(np.int64)
    d["bid"] = d["batter"].fillna(0).astype(np.int64)
    d["sd"] = np.where(d["stand"] == d["p_throws"], 0, 1)
    z = pd.to_numeric(d["zone"], errors="coerce")
    d["inzone"] = np.where(z.isna(), -1, (z <= 9).astype(int))
    d["hard"] = (pd.to_numeric(d["launch_speed"], errors="coerce") >= 95).astype(int)
    d = d.sort_values(["game_pk", "at_bat_number", "pitch_number"]).reset_index(drop=True)
    g = d.groupby(["game_pk", "at_bat_number"], sort=False)
    for c in ("kind", "whiff", "swing", "plate_x", "plate_z", "sz_top", "sz_bot", "description", "ci", "pitch_number"):
        d["prev_" + c] = g[c].shift(1)
    d["has_prev"] = d["prev_pitch_number"].notna()
    return d


def hs_frame():
    from .v14_hs_outcome import load
    h = load()
    d = pd.DataFrame({k: h[k] for k in ("season", "g", "pa", "pn", "ci", "o", "bi", "sd", "lt", "y", "cls", "kind", "velo",
                                        "pid", "bid", "game")})
    d["whiff"] = (d["y"] == 3).astype(int)
    d["swing"] = d["y"].isin([3, 4, 5]).astype(int)
    d["ball"] = d["y"].isin([0, 1]).astype(int)
    d["hbp"] = (d["y"] == 1).astype(int)
    d = d.sort_values(["game", "pa", "pn"]).reset_index(drop=True)
    g = d.groupby(["game", "pa"], sort=False)
    for c in ("kind", "whiff", "swing", "y", "ci", "pn"):
        d["prev_" + c] = g[c].shift(1)
    d["has_prev"] = d["prev_pn"].notna()
    return d


def college_frame(level):
    from .v14_college import load
    h = load(level)
    d = pd.DataFrame({k: h[k] for k in ("season", "g", "pa", "pn", "ci", "o", "bi", "sd", "lt", "y", "pid", "bid", "game")})
    d["whiff"] = (d["y"] == 3).astype(int)
    d["swing"] = d["y"].isin([3, 4, 5]).astype(int)
    d["hbp"] = (d["y"] == 1).astype(int)
    d["kind"] = 0
    return d.sort_values(["game", "pa", "pn"]).reset_index(drop=True)


# ======================================================================================================== fitting
def fit_effect(df, outcome, ind_cols, cell, n_cells, controls=(), re=True, test_col=0):
    """logistic: outcome ~ cells + indicators + controls (+ pitcher random intercept). Returns (coef, se, n, events)
    for ind_cols[test_col]."""
    y = df[outcome].to_numpy(float)
    blocks = [("cell", C.onehot(df[cell].to_numpy(np.int64), n_cells), "fixed"),
              ("ind", C.dense_cols(df[list(ind_cols)].to_numpy(float)), "fixed")]
    for c in controls:
        v = df[c].to_numpy()
        if v.dtype.kind in "iu" and v.max() < 50 and v.min() >= 0 and len(np.unique(v)) > 2:
            blocks.append((c, C.onehot(np.where(v > 0, v, -1), int(v.max()) + 1), "fixed"))
        else:
            blocks.append((c, C.dense_cols(v.astype(float)), "fixed"))
    if re:
        u, inv = np.unique(df["pid"].to_numpy(np.int64), return_inverse=True)
        blocks.append(("pitcher", C.onehot(inv.ravel(), len(u)), "random"))
    D = C.Design(blocks)
    res = C.fit_logit(D, y, em_iter=3 if re else 1)
    s = D.sl("ind")
    col = s.start + test_col
    se, _ = C.cluster_sandwich_se(D, res["beta"], y, df["game"].to_numpy(np.int64), [col])
    return float(res["beta"][col]), float(se[0]), int(len(y)), int(y.sum())


def ols_effect(df, outcome, ind, controls, cluster="game"):
    """OLS with cluster-robust SE for `ind`"""
    y = df[outcome].to_numpy(float)
    X = [np.ones(len(df)), df[ind].to_numpy(float)]
    for c in controls:
        v = df[c].to_numpy()
        for lv in np.unique(v)[1:]:
            X.append((v == lv).astype(float))
    X = np.column_stack(X)
    XtX = X.T @ X
    b = np.linalg.solve(XtX, X.T @ y)
    r = y - X @ b
    _u, inv = np.unique(df[cluster].to_numpy(), return_inverse=True)
    S = np.zeros((len(_u), X.shape[1]))
    np.add.at(S, inv, X * r[:, None])
    Bi = np.linalg.inv(XtX)
    V = Bi @ (S.T @ S) @ Bi
    return float(b[1]), float(np.sqrt(V[1, 1])), int(len(y)), int(len(y))


def pval(b, se):
    if not se or not np.isfinite(se) or se <= 0:
        return 1.0
    return float(math.erfc(abs(b / se) / math.sqrt(2)))


# ======================================================================================================== tests
def cells_kind(df):
    return (df["ci"] * 5 + df["kind"].clip(0, 4)).astype(int), 60


def t_S1(df, level):
    m = df["has_prev"] & (df["swing"] == 1) & (df["kind"] >= 0) & (df["prev_kind"] >= 0)
    x = df[m].copy()
    x["same"] = (x["kind"] == x["prev_kind"]).astype(int)
    x["prevk"] = x["prev_kind"].astype(int)
    x["cell"], n = cells_kind(x)
    return x, dict(outcome="whiff", ind=["same"], cell="cell", n_cells=n, controls=["prevk"])


def t_S2(df, level):
    m = df["has_prev"] & (df["swing"] == 1) & (df["kind"] == 0) & (df["prev_kind"] >= 0)
    x = df[m].copy()
    x["ffprev"] = (x["prev_kind"] == 0).astype(int)
    return x, dict(outcome="whiff", ind=["ffprev"], cell="ci", n_cells=12, controls=[])


def _down_away(x):
    zone_h = x["prev_sz_top"] - x["prev_sz_bot"]
    down = x["prev_plate_z"] < x["prev_sz_bot"] + 0.33 * zone_h
    away = ((x["stand"] == "R") & (x["prev_plate_x"] > 0.28)) | ((x["stand"] == "L") & (x["prev_plate_x"] < -0.28))
    return down & away


def t_S3(df, level):
    m = (df["has_prev"] & (df["inplay"] == 1) & df["kind"].isin([1, 2, 3]) & (df["prev_kind"] == 0) &
         df["launch_speed"].notna() & df["plate_x"].notna() & df["prev_plate_x"].notna())
    x = df[m].copy()
    x = x[_down_away(x)].copy()
    mid = (x["sz_top"] + x["sz_bot"]) / 2
    upin = (x["plate_z"] > mid) & (((x["stand"] == "R") & (x["plate_x"] < 0)) | ((x["stand"] == "L") & (x["plate_x"] > 0)))
    x["upin"] = upin.astype(int)
    x["cell"], n = cells_kind(x)
    return x, dict(outcome="hard", ind=["upin"], cell="cell", n_cells=n, controls=[])


def t_S4(df, level):
    m = df["ci"].isin([0, 6, 7, 10]) & df["kind"].isin([0, 1, 2])
    x = df[m].copy()
    x["breaking"] = (x["kind"] > 0).astype(int)
    x["strike"] = (1 - x["ball"]).astype(int)
    x["sdc"] = x["sd"].astype(int)
    return x, dict(outcome="strike", ind=["breaking"], cell="ci", n_cells=12, controls=["sdc"])


def t_S5(df, level):
    if level == "HS":
        late = df["has_prev"] & (df["prev_kind"] == 0) & df["prev_y"].isin([3, 4])
        ref = df["has_prev"] & (df["prev_kind"] == 0) & df["prev_y"].isin([0, 2])
    else:
        pdsc = df["prev_description"].fillna("")
        late = df["has_prev"] & (df["prev_kind"] == 0) & (pdsc.isin(["swinging_strike", "swinging_strike_blocked", "foul", "foul_tip"]))
        ref = df["has_prev"] & (df["prev_kind"] == 0) & pdsc.isin(["ball", "blocked_ball", "called_strike"])
    m = (late | ref) & (df["swing"] == 1) & (df["kind"] >= 0)
    x = df[m].copy()
    x["late"] = late[m].astype(int)
    x["soft"] = (x["kind"] >= 1).astype(int)
    x["late_x_soft"] = x["late"] * x["soft"]
    x["cell"], n = cells_kind(x)
    return x, dict(outcome="whiff", ind=["late_x_soft", "late"], cell="cell", n_cells=n, controls=[])


def t_S6(df, level):
    fb = df[(df["kind"] == 0) & df["release_pos_x"].notna()]
    rel = fb.groupby(["game", "pid"])[["release_pos_x", "release_pos_z"]].mean().rename(
        columns={"release_pos_x": "fbx", "release_pos_z": "fbz"})
    m = df["kind"].isin([1, 2]) & (df["swing"] == 1) & df["release_pos_x"].notna()
    x = df[m].join(rel, on=["game", "pid"], how="inner").copy()
    dist = np.hypot(x["release_pos_x"] - x["fbx"], x["release_pos_z"] - x["fbz"]) * 12
    x["tight"] = -(dist - dist.mean()) / dist.std()
    x["prevfb"] = (x["prev_kind"] == 0).astype(int)
    x["kindc"] = x["kind"].astype(int)
    return x, dict(outcome="whiff", ind=["tight"], cell="ci", n_cells=12, controls=["prevfb", "kindc"])


def _tto(df, level):
    if level in ("MLB", "AAA", "A"):
        return (df["n_thruorder_pitcher"].fillna(1) >= 3).astype(int)
    pa_first = df.groupby(["game", "pa"], sort=False).head(1)[["game", "pa", "pid", "bid"]]
    pa_first = pa_first.assign(times=pa_first.groupby(["game", "pid", "bid"]).cumcount() + 1)
    t = df[["game", "pa"]].merge(pa_first[["game", "pa", "times"]], on=["game", "pa"], how="left")["times"].to_numpy()
    return (t >= 3).astype(int)


def t_S7(df, level):
    x = df.copy()
    x["tto3"] = _tto(x, level)
    x = x[x["swing"] == 1].copy()
    bs = x.groupby(["season", "bid"])["whiff"].agg(["mean", "size"])
    bs = bs[bs["size"] >= 50]
    q = bs.groupby(level="season")["mean"].transform(lambda s: s.rank(pct=True))
    top = (q <= 1 / 3).astype(int).rename("top")
    x = x.join(top, on=["season", "bid"], how="inner")
    x["tto_x_top"] = x["tto3"] * x["top"]
    if level in ("D1", "D2", "D3"):
        cell, n = x["ci"].astype(int), 12
    else:
        x = x[x["kind"] >= 0]
        cell, n = cells_kind(x)
    x["cell"] = cell
    return x, dict(outcome="whiff", ind=["tto_x_top", "tto3", "top"], cell="cell", n_cells=n, controls=[])


def _pa_key(df, level):
    return ["game_pk", "at_bat_number"] if level in ("MLB", "AAA", "A") else ["game", "pa"]


def t_S8(df, level):
    x = df.copy()
    key = _pa_key(df, level)
    f02 = (x["ci"] == 2).astype(int)
    f30 = (x["ci"] == 9).astype(int)
    x["r02"] = (f02.groupby([x[k] for k in key], sort=False).cumsum() - f02) > 0      # reached 0-2 before this pitch
    x["r30"] = (f30.groupby([x[k] for k in key], sort=False).cumsum() - f30) > 0
    m = (x["ci"] == 11) & (x["r02"] ^ x["r30"])
    x = x[m].copy()
    x["via02"] = x["r02"].astype(int)
    if level in ("D1", "D2", "D3"):
        x["cell"], n = 0, 1
    else:
        x["cell"], n = x["kind"].clip(0, 4).astype(int), 5
    return x, dict(outcome="swing", ind=["via02"], cell="cell", n_cells=n, controls=[])


def t_S9(df, level):
    m = (df["kind"].isin([1, 2]) & (df["swing"] == 0) & df["plate_x"].notna() & df["pfx_x"].notna() &
         df["plate_x"].abs().between(0.71, 1.0) & (df["hbp"] == 0))
    x = df[m].copy()
    x["door"] = ((x["plate_x"] * x["pfx_x"]) < 0).astype(int)
    zh = (x["sz_top"] - x["sz_bot"])
    x["zb"] = np.select([x["plate_z"] < x["sz_bot"] + zh / 3, x["plate_z"] > x["sz_top"] - zh / 3], [0, 2], 1).astype(int)
    x["sdc"] = x["sd"].astype(int)
    return x, dict(outcome="cstrike", ind=["door"], cell="ci", n_cells=12, controls=["sdc", "zb"])


def _spray(x):
    return np.degrees(np.arctan2(x["hc_x"] - 125.42, 198.27 - x["hc_y"]))


def t_L2(df, level):
    x = df.copy()
    ang = _spray(x)
    pull = ((x["stand"] == "R") & (ang < -15)) | ((x["stand"] == "L") & (ang > 15))
    x["hardpull"] = ((x["inplay"] == 1) & (x["hard"] == 1) & pull).astype(int)
    x = x.sort_values(["game_pk", "at_bat_number", "pitch_number"])
    pa = x.groupby(["game_pk", "at_bat_number"], sort=False).agg(bid=("bid", "first"), hp=("hardpull", "max")).reset_index()
    pa["earlier"] = ((pa.groupby(["game_pk", "bid"])["hp"].cumsum() - pa["hp"]) > 0).astype(int)
    x = x.merge(pa[["game_pk", "at_bat_number", "earlier"]], on=["game_pk", "at_bat_number"], how="left")
    m = (x["inplay"] == 1) & x["launch_speed"].notna() & x["plate_x"].notna() & (x["kind"] >= 0)
    x = x[m].copy()
    x["away"] = (((x["stand"] == "R") & (x["plate_x"] > 0)) | ((x["stand"] == "L") & (x["plate_x"] < 0))).astype(int)
    x["earlier"] = x["earlier"].astype(int)
    x["e_x_away"] = x["earlier"] * x["away"]
    x["cell"], n = cells_kind(x)
    return x, dict(outcome="hard", ind=["e_x_away", "earlier", "away"], cell="cell", n_cells=n, controls=[])


def t_L3(df, level):
    m = df["has_prev"] & (df["prev_whiff"] == 1) & (df["swing"] == 1) & (df["kind"] >= 0)
    x = df[m].copy()
    same = x["kind"] == x["prev_kind"]
    if level in ("MLB", "AAA", "A"):
        def third(z, b, t):
            h = (t - b) / 3
            return np.select([z < b + h, z > t - h], [0, 2], 1)
        same &= third(x["plate_z"], x["sz_bot"], x["sz_top"]) == third(x["prev_plate_z"], x["prev_sz_bot"], x["prev_sz_top"])
    x["goback"] = same.astype(int)
    x["cell"], n = cells_kind(x)
    return x, dict(outcome="whiff", ind=["goback"], cell="cell", n_cells=n, controls=[])


def t_L6(df, level):
    x = df.copy()
    x["is02"] = (x["ci"] == 2).astype(int)
    x["sdc"] = x["sd"].astype(int)
    x["cell"], n = (x["kind"].clip(0, 4).astype(int), 5) if level not in ("D1", "D2", "D3") else (0, 1)
    return x, dict(outcome="hbp", ind=["is02"], cell="cell", n_cells=n, controls=["sdc"])


TESTS = [  # (id, idea, function, levels, kind)
    ("S1", "Doubling up", t_S1, ("MLB", "AAA", "A", "HS"), "logit"),
    ("S2", "Speed-change direction (FB after FB vs after off-speed)", t_S2, ("MLB", "AAA", "A", "HS"), "logit"),
    ("S3", "Crossover penalty (hard contact)", t_S3, ("MLB", "AAA", "A"), "logit"),
    ("S4", "Pitching backward (breaking strike rate)", t_S4, ("MLB", "AAA", "A", "HS"), "logit"),
    ("S5", "Late on the fastball: soft vs hard (= L1)", t_S5, ("MLB", "AAA", "A", "HS"), "logit"),
    ("S6", "Arsenal tunneling (release vs his fastball)", t_S6, ("MLB", "AAA", "A"), "logit"),
    ("S7", "Times through order x top hitters", t_S7, ("MLB", "AAA", "A", "HS", "D1", "D2", "D3"), "logit"),
    ("S8", "Count path at 3-2 (via 0-2 vs via 3-0)", t_S8, ("MLB", "AAA", "A", "HS", "D1", "D2", "D3"), "logit"),
    ("S9", "Front door / back door (called strike)", t_S9, ("MLB", "AAA", "A"), "logit"),
    ("L2", "Hit hard to one side -> other side", t_L2, ("MLB", "AAA", "A"), "logit"),
    ("L3", "Went back after a whiff", t_L3, ("MLB", "AAA", "A", "HS"), "logit"),
    ("L6", "0-2 HBP risk", t_L6, ("MLB", "AAA", "A", "HS", "D1", "D2", "D3"), "logit"),
]


def frame(level):
    if level in SC_LEVELS:
        return sc_frame(level)
    if level == "HS":
        return hs_frame()
    return college_frame(level)


def run_level(level):
    t0 = time.time()
    df = frame(level)
    out = []
    for tid, idea, fn, levels, kind in TESTS:
        if level not in levels:
            continue
        try:
            x, spec = fn(df, level)
        except Exception as e:      # noqa: BLE001 - reported, never hidden
            out.append(dict(test=tid, idea=idea, level=level, error=repr(e)))
            continue
        row = dict(test=tid, idea=idea, level=level)
        for part, m in (("fit", x["season"] <= 2024), ("confirm", x["season"] == 2025)):
            xs = x[m]
            ev = int(xs[spec["outcome"]].sum())
            if ev < MIN_EVENTS or (len(xs) - ev) < MIN_EVENTS or xs[spec["ind"][0]].nunique() < 2:
                row[part] = dict(n=int(len(xs)), events=ev, thin=True)
                continue
            b, se, n, e = fit_effect(xs, spec["outcome"], spec["ind"], spec["cell"], spec["n_cells"], spec["controls"])
            row[part] = dict(effect=b, se=se, lo=b - 1.96 * se, hi=b + 1.96 * se, p=pval(b, se), n=n, events=e,
                             measure="log-odds")
        out.append(row)
        C.log(f"B5 {level} {tid}: fit {row['fit'].get('effect', 'thin')} confirm {row['confirm'].get('effect', 'thin')}")
    # L4, L9 at Statcast levels
    if level in SC_LEVELS:
        out.append(l4(df, level))
        out.append(l9(df, level))
    C.log(f"B5 {level} done in {time.time() - t0:.0f} s")
    return out


def l4(df, level):
    row = dict(test="L4", idea="Hitter chase zones: above vs below correlation", level=level)
    x = df[(df["inzone"] == 0) & df["plate_z"].notna()].copy()
    x["above"] = x["plate_z"] > x["sz_top"]
    x["below"] = x["plate_z"] < x["sz_bot"]
    for part, m in (("fit", x["season"] <= 2024), ("confirm", x["season"] == 2025)):
        xs = x[m]
        a = xs[xs["above"]].groupby(["season", "bid"])["swing"].agg(["mean", "size"])
        b = xs[xs["below"]].groupby(["season", "bid"])["swing"].agg(["mean", "size"])
        j = a.join(b, lsuffix="_a", rsuffix="_b", how="inner")
        j = j[(j["size_a"] >= 100) & (j["size_b"] >= 100)]
        n = len(j)
        if n < 30:
            row[part] = dict(n=n, thin=True)
            continue
        r = float(np.corrcoef(j["mean_a"], j["mean_b"])[0, 1])
        zf = np.arctanh(r)
        se = 1 / math.sqrt(n - 3)
        row[part] = dict(effect=r, se=se, lo=float(np.tanh(zf - 1.96 * se)), hi=float(np.tanh(zf + 1.96 * se)),
                         p=pval(zf, se), n=n, measure="Pearson r (batter-seasons)")
    return row


def l9(df, level):
    row = dict(test="L9", idea="2-2: out of zone vs in zone (run value)", level=level)
    x = df[(df["ci"] == 8) & (df["inzone"] >= 0) & df["delta_run_exp"].notna() & (df["kind"] >= 0)].copy()
    x["out"] = (x["inzone"] == 0).astype(int)
    x["dre"] = x["delta_run_exp"].astype(float)
    for part, m in (("fit", x["season"] <= 2024), ("confirm", x["season"] == 2025)):
        xs = x[m]
        if len(xs) < 2 * MIN_EVENTS:
            row[part] = dict(n=int(len(xs)), thin=True)
            continue
        b, se, n, _ = ols_effect(xs, "dre", "out", ["kind"])
        row[part] = dict(effect=b, se=se, lo=b - 1.96 * se, hi=b + 1.96 * se, p=pval(b, se), n=n,
                         measure="runs per pitch (batting side)")
    return row


# --------------------------------------------------------------------------------------------- L5 (HS steals), L7 (runs)
def l5():
    row = dict(test="L5", idea="Steal success: off-speed vs fastball", level="HS")
    con = sqlite3.connect(f"file:{C.HS_DB}?mode=ro", uri=True)
    q = """SELECT p.game_id, p.pa_idx, p.seq, p.outcome, p.pitch_type, g.season FROM hs_pitch p JOIN hs_games g
           ON g.game_id = p.game_id WHERE g.season <= 2025 ORDER BY p.game_id, p.pa_idx, p.seq"""
    rows = con.execute(q).fetchall()
    df = pd.DataFrame(rows, columns=["game_id", "pa", "seq", "outcome", "pt", "season"])
    check_rows(df["season"], "B5 L5 hs pitch rows")
    df["next_pt"] = df.groupby(["game_id", "pa"])["pt"].shift(-1)
    st = df[df["outcome"].isin(["Stolen Base", "Caught Stealing"])].copy()
    st["kind_pt"] = st["pt"].where(st["pt"].notna() & (st["pt"] != ""), st["next_pt"])
    st = st[st["kind_pt"].isin(["Fastball", "Curveball", "Slider", "Change-Up"])].copy()
    st["soft"] = (st["kind_pt"] != "Fastball").astype(int)
    st["success"] = (st["outcome"] == "Stolen Base").astype(int)
    st["game"] = pd.factorize(st["game_id"])[0]
    st["pid"] = 0
    st["cell"] = 0
    for part, m in (("fit", st["season"] <= 2024), ("confirm", st["season"] == 2025)):
        xs = st[m]
        ev = int(xs["success"].sum())
        if ev < MIN_EVENTS or len(xs) - ev < 30:
            row[part] = dict(n=int(len(xs)), events=ev, thin=True, note="fewer than 30 caught stealing" if len(xs) - ev < 30 else "")
            continue
        b, se, n, e = fit_effect(xs, "success", ["soft"], "cell", 1, (), re=False)
        row[part] = dict(effect=b, se=se, lo=b - 1.96 * se, hi=b + 1.96 * se, p=pval(b, se), n=n, events=e, measure="log-odds")
    return row


def _runs_diff(pa, B=1000, seed=C.SEED):
    """mean runs after K / popup minus after GB out, within base-out state, pooled by state weights; game bootstrap"""
    pa = pa.copy()
    pa["state"] = pa["o"].astype(int) * 8 + pa["bi"].astype(int)
    states = sorted(pa["state"].unique())

    def est(w_game=None):
        tot, wt = 0.0, 0.0
        for s in states:
            x = pa[pa["state"] == s]
            if w_game is not None:
                ww = w_game[x["gix"].to_numpy()]
            else:
                ww = np.ones(len(x))
            k = x["grp"].to_numpy() == 1
            g0 = x["grp"].to_numpy() == 0
            if ww[k].sum() <= 0 or ww[g0].sum() <= 0:
                continue
            d = (ww[k] * x["runs"].to_numpy()[k]).sum() / ww[k].sum() - (ww[g0] * x["runs"].to_numpy()[g0]).sum() / ww[g0].sum()
            w = ww.sum()
            tot += w * d
            wt += w
        return tot / wt if wt else np.nan
    _u, gix = np.unique(pa["game"].to_numpy(), return_inverse=True)
    pa["gix"] = gix
    b = est()
    rng = np.random.default_rng(seed)
    reps = [est(rng.multinomial(len(_u), np.full(len(_u), 1 / len(_u))).astype(float)) for _ in range(B)]
    se = float(np.nanstd(reps, ddof=1))
    return float(b), se, int(len(pa))


def l7_hs():
    from .v14_cache import load
    d = load("hs", (2022, 2023, 2024, 2025), columns=["season", "g", "pa", "pn", "o", "bi", "y", "br", "bt", "rr", "run_ok"])
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"]
    last = d.sort_values(["game", "pa", "pn"]).groupby(["game", "pa"]).tail(1)
    last = last[(last["run_ok"] == 1) & (last["o"] < 2) & ((last["bi"] & 4) > 0)]
    k = last["y"].isin([2, 3])          # a strike on the PA's last pitch with no ball in play = strikeout (pitch events)
    pop = (last["y"] == 5) & (last["bt"] == 3) & (last["br"] == 0)
    gb = (last["y"] == 5) & (last["bt"] == 0) & (last["br"] == 0)
    last = last[k | pop | gb].copy()
    last["grp"] = np.where(gb[k | pop | gb], 0, 1)
    last["runs"] = last["rr"].astype(float)
    return last[["season", "game", "o", "bi", "grp", "runs"]]


def l7_college(level):
    con = sqlite3.connect(f"file:{C.COLLEGE_DB}?mode=ro", uri=True)
    q = """SELECT g.season, p.game_id, p.outs_before, p.bases_before, p.result, p.bip_type, p.runs_rest_inning
           FROM pa p JOIN games g ON g.id = p.game_id
           WHERE g.canonical = 1 AND g.level = ? AND g.season BETWEEN 2021 AND 2025 AND p.outs_before < 2
                 AND SUBSTR(p.bases_before, 3, 1) = '1' AND p.runs_rest_inning IS NOT NULL"""
    df = pd.DataFrame(con.execute(q, (level,)).fetchall(), columns=["season", "game_id", "o", "bb", "result", "bt", "runs"])
    check_rows(df["season"], f"B5 L7 college {level}")
    df["bi"] = df["bb"].map(lambda s: int(s[0] == "1") + 2 * int(s[1] == "1") + 4 * int(s[2] == "1"))
    k = df["result"].fillna("").str.startswith("K") & ~df["result"].fillna("").str.contains("reached")
    pop = df["result"].isin(["PO", "IF"]) | ((df["bt"] == "pop") & df["result"].isin(["FO", "LO", "PO"]))
    gb = df["result"].isin(["GO", "GDP"]) | ((df["bt"] == "ground") & (df["result"] == "GO"))
    df = df[k | pop | gb].copy()
    df["grp"] = np.where(gb[k | pop | gb], 0, 1)
    df["game"] = pd.factorize(df["game_id"])[0]
    df["runs"] = df["runs"].astype(float)
    return df[["season", "game", "o", "bi", "grp", "runs"]]


def l7_mlb():
    rows = []
    for s in SC_LEVELS["MLB"]:
        dd = os.path.join(C.STATCAST, "MLB", str(s))
        for fn in sorted(os.listdir(dd)):
            if not fn.endswith(".csv.gz"):
                continue
            p = os.path.join(dd, fn)
            try:
                with gzip.open(p, "rt", encoding="utf-8-sig") as fh:
                    have = fh.readline()
            except (OSError, EOFError):
                continue
            x = pd.read_csv(p, usecols=["game_pk", "game_date", "game_type", "at_bat_number", "pitch_number", "inning",
                                        "inning_topbot", "outs_when_up", "on_1b", "on_2b", "on_3b", "events", "bb_type",
                                        "bat_score", "post_bat_score"], low_memory=False, encoding="utf-8-sig")
            rows.append(x[x["game_type"] == "R"])
    d = pd.concat(rows, ignore_index=True)
    check_rows(d["game_date"], "B5 L7 MLB", kind="date")
    d = d.drop_duplicates(["game_pk", "at_bat_number", "pitch_number"])
    d["season"] = d["game_date"].str[:4].astype(int)
    half_end = d.groupby(["game_pk", "inning", "inning_topbot"])["post_bat_score"].max().rename("end")
    pa = d.sort_values(["game_pk", "at_bat_number", "pitch_number"]).groupby(["game_pk", "at_bat_number"]).agg(
        season=("season", "first"), inning=("inning", "first"), tb=("inning_topbot", "first"), o=("outs_when_up", "first"),
        on3=("on_3b", "first"), on2=("on_2b", "first"), on1=("on_1b", "first"), ev=("events", "last"),
        bbt=("bb_type", "last"), start=("bat_score", "first")).reset_index()
    pa = pa.join(half_end, on=["game_pk", "inning", "tb"])
    pa = pa[(pa["o"] < 2) & pa["on3"].notna()]
    pa["bi"] = pa["on1"].notna().astype(int) + 2 * pa["on2"].notna().astype(int) + 4
    k = pa["ev"].isin(["strikeout"])
    pop = pa["ev"].isin(["field_out"]) & (pa["bbt"] == "popup")
    gb = pa["ev"].isin(["field_out", "grounded_into_double_play", "force_out"]) & (pa["bbt"] == "ground_ball")
    pa = pa[k | pop | gb].copy()
    pa["grp"] = np.where(gb[k | pop | gb], 0, 1)
    pa["runs"] = (pa["end"] - pa["start"]).astype(float)
    pa["game"] = pa["game_pk"]
    return pa[["season", "game", "o", "bi", "grp", "runs"]]


def l7(level):
    row = dict(test="L7", idea="Runner on 3rd, < 2 outs: K / popup vs ground-ball out (runs after)", level=level)
    pa = l7_mlb() if level == "MLB" else l7_hs() if level == "HS" else l7_college(level)
    for part, m in (("fit", pa["season"] <= 2024), ("confirm", pa["season"] == 2025)):
        b, se, n = _runs_diff(pa[m])
        row[part] = dict(effect=b, se=se, lo=b - 1.96 * se, hi=b + 1.96 * se, p=pval(b, se), n=n,
                         measure="runs (K/popup minus GB out)")
    return row


# ======================================================================================================== main
def _job(spec):
    kind, arg = spec
    if kind == "level":
        return run_level(arg)
    if kind == "l5":
        return [l5()]
    if kind == "l7":
        return [l7(arg)]


def main():
    C.ensure_dirs()
    os.makedirs(OUTDIR, exist_ok=True)
    jobs = [("level", lv) for lv in ("MLB", "AAA", "A", "HS", "D1", "D2", "D3")] + [("l5", None)] + \
           [("l7", lv) for lv in ("MLB", "HS", "D1", "D2", "D3")]
    res = C.pool_map(_job, jobs, workers=int(os.environ.get("V14_WORKERS", "6")))
    rows = [r for part in res for r in part]
    # BH across the family (thin / errored tests stay in it as p = 1)
    p = np.array([r.get("fit", {}).get("p", 1.0) if not r.get("fit", {}).get("thin") else 1.0 for r in rows])
    rej = C.bh_reject(p, q=0.10)
    for r, rj in zip(rows, rej):
        f, c = r.get("fit", {}), r.get("confirm", {})
        r["bh_pass"] = bool(rj)
        same = (f.get("effect") is not None and c.get("effect") is not None and np.sign(f["effect"]) == np.sign(c["effect"]))
        excl = c.get("lo") is not None and (c["lo"] > 0 or c["hi"] < 0)
        r["confirmed"] = bool(rj and same and excl)
    out = dict(about="V1.4 B5 pre-registered tests (docs/PREREG_v14_tests.md, committed 9189887 before fitting).",
               method="fit <= 2024, confirm 2025; BH q = 0.10 over the whole family; confirmed = BH pass and 2025 same "
                      "sign with 95% CI excluding 0", family_size=len(rows), deviations=DEVIATIONS, results=rows)
    C.dump_json(out, os.path.join(C.OUT, "prereg_results_v14.json"))
    write_md(out, os.path.join(C.OUT, "prereg_results_v14.md"))
    C.write_manifest("b5_prereg", [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE)) if f.endswith(".parquet")] +
                     [C.HS_DB, C.COLLEGE_DB, os.path.join(C.STATCAST, "MLB")],
                     seasons={"fit": "<= 2024", "confirm": [2025]},
                     row_counts={f"{r['test']}|{r['level']}": r.get("fit", {}).get("n") for r in rows},
                     seeds={"bootstrap": C.SEED, "B": 1000}, outputs=[os.path.join(C.OUT, "prereg_results_v14.json")])
    C.log(f"B5 done: {sum(r['confirmed'] for r in rows)} of {len(rows)} confirmed")


def write_md(o, path):
    f = lambda v, k: "" if v.get(k) is None else f"{v[k]:+.3f}"
    L = ["# V1.4 B5: pre-registered test results (generated)", "", o["method"], "",
         "| test | idea | level | fit effect [95% CI] | p | BH | 2025 effect [95% CI] | confirmed |", "|---|---|---|---|---|---|---|---|"]
    for r in o["results"]:
        fi, co = r.get("fit", {}), r.get("confirm", {})
        fs = "thin" if fi.get("thin") else (r.get("error", "") or f"{f(fi, 'effect')} [{f(fi, 'lo')}, {f(fi, 'hi')}]")
        cs = "thin" if co.get("thin") else (f"{f(co, 'effect')} [{f(co, 'lo')}, {f(co, 'hi')}]" if co else "")
        L.append(f"| {r['test']} | {r['idea']} | {r['level']} | {fs} | {fi.get('p', 1):.2g} | {'pass' if r.get('bh_pass') else '-'} | "
                 f"{cs} | **{'yes' if r.get('confirmed') else 'no'}** |")
    if o["deviations"]:
        L += ["", "Deviations from the pre-registration:", ""] + [f"- {d}" for d in o["deviations"]]
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(L) + "\n")


if __name__ == "__main__":
    main()
