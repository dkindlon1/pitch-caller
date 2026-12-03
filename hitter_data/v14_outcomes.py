"""V1.4 job 5, Part A (Drew's question): what actually works, by pitch kind and count. Seasons <= 2025; 2026 is never
opened (guard_2026 on every load).

For every count x pitch kind (fastball / curveball / slider / change-up) at HS, MLB, AAA and Single-A (college has no
pitch types):
  usage; ball, called strike, whiff, foul; in play: out, hit, extra-base hit; HBP; runs per pitch; good result %.
Two columns each:
  raw           the plain rate over every pitch of that kind in that count;
  same-pitcher  a linear model per count with a pitcher fixed effect (each pitcher compared only with himself), kind
                dummies, and "landed so far today" (B1's covariate: logit of his shrunk strike rate with THAT kind earlier
                in the game, 4 pseudo-pitches at the level's kind rate, minus the level's logit), one slope per kind. The
                same-pitcher rate of kind k = the count's raw fastball rate + k's within-pitcher gap to the fastball at
                no evidence today (x = 0). The gap itself is reported with its SE.
SEs: game-clustered bootstrap (B = 200, multinomial game weights, fixed seed), the same draws for raw and same-pitcher.

Runs per pitch (batting side; lower is better for the pitcher):
  Statcast levels  delta_run_exp (Statcast's change in run expectancy over base-out-count, plus runs scored);
  HS               the same quantity built from the HS log: RE(outs, bases, count) = mean runs from that pitch to the end
                   of the half-inning, at HS; a pitch's value = RE(after) - RE(before) + runs scored on it (PA end:
                   runs in the PA, from runs-rest-of-inning of this PA and the next; the next PA's 0-0 state). Rows whose
                   inning has mid-PA runner events, or is truncated, are left out of runs (run_ok).
Good result = a strike of any kind (called, whiff, foul) or an out in play; bad = a ball, HBP, a hit, or reached on an
error.

    python -m hitter_data.v14_outcomes      # -> fits/v14/outcomes_by_count_kind_v14.json / .md
"""
import os
import sys

import numpy as np
import pandas as pd

from . import v14_common as C
from .guard_2026 import check_rows
from .harness_adapters import CI

CK = {v: f"{b}-{k}" for (b, k), v in CI.items()}
CI_OF = {v: k for k, v in CK.items()}
KINDS = ("Fastball", "Curveball", "Slider", "Change-Up")
SC_KIND = {"FF": 0, "SI": 0, "FT": 0, "FC": 0, "FA": 0, "CU": 1, "KC": 1, "CS": 1, "SV": 1, "SL": 2, "ST": 2,
           "CH": 3, "FS": 3, "FO": 3, "SC": 3}
OUTS = ("ball", "called", "whiff", "foul", "inplay", "out", "hit", "xbh", "hbp", "good", "runs")
B = 200
LSF_K = 4.0
HITTERS = ("2-0", "3-0", "3-1", "2-1")
TWO_K = ("0-2", "1-2", "2-2", "3-2")
LEVELS = ("HS", "MLB", "AAA", "A")
SC_SEASONS = {"MLB": (2021, 2022, 2023, 2024, 2025), "AAA": (2023, 2024, 2025), "A": (2021, 2022, 2023, 2024, 2025)}


# ================================================================================================== frames
def lsf(game, pid, kind, strike):
    """per pitch, for its own kind: strikes / pitches of that kind by this pitcher earlier in this game; rows must be in
    game order"""
    n = len(kind)
    _u, grp = np.unique(np.stack([game, pid], 1), axis=0, return_inverse=True)
    grp = grp.ravel()
    order = np.lexsort((np.arange(n), grp))
    cs = np.zeros(n)
    cn = np.zeros(n)
    g = grp[order]
    start = np.r_[True, g[1:] != g[:-1]]
    for j in range(4):
        a = (kind[order] == j).astype(np.int64)
        b = a * strike[order]
        ca, cb = np.cumsum(a) - a, np.cumsum(b) - b
        ba = np.maximum.accumulate(np.where(start, ca, 0))
        bb = np.maximum.accumulate(np.where(start, cb, 0))
        m = kind[order] == j
        idx = order[m]
        cn[idx] = (ca - ba)[m]
        cs[idx] = (cb - bb)[m]
    return cs, cn


def lsf_x(cs, cn, kind, strike):
    m = np.array([strike[kind == j].mean() for j in range(4)])
    mk = m[np.clip(kind, 0, 3)]
    r = (cs + LSF_K * mk) / (cn + LSF_K)
    return np.log(r / (1 - r)) - np.log(mk / (1 - mk))


def hs_frame():
    from .v14_cache import load
    cols = ["season", "g", "pa", "pn", "inning", "top", "ci", "o", "bi", "y", "kind", "pid", "br", "rr", "run_ok"]
    d = load("hs", (2022, 2023, 2024, 2025), columns=cols)
    check_rows(d["season"], "job5 A hs")
    d = d.sort_values(["season", "g", "pa", "pn"], kind="stable").reset_index(drop=True)
    d["game"] = d["season"].astype(np.int64) * 1_000_000 + d["g"].astype(np.int64)
    y = d["y"].to_numpy()
    br = d["br"].to_numpy()
    out = pd.DataFrame({"game": d["game"], "pid": d["pid"].astype(np.int64), "ci": d["ci"], "kind": d["kind"],
                        "season": d["season"]})
    out["ball"] = (y == 0).astype(float)
    out["hbp"] = (y == 1).astype(float)
    out["called"] = (y == 2).astype(float)
    out["whiff"] = (y == 3).astype(float)
    out["foul"] = (y == 4).astype(float)
    out["inplay"] = (y == 5).astype(float)
    out["out"] = ((y == 5) & (br == 0)).astype(float)
    out["hit"] = ((y == 5) & np.isin(br, (1, 2, 3, 4))).astype(float)
    out["xbh"] = ((y == 5) & np.isin(br, (2, 3, 4))).astype(float)
    out["good"] = (np.isin(y, (2, 3, 4)) | ((y == 5) & (br == 0))).astype(float)
    out["runs"] = hs_runs(d)
    return out


def hs_runs(d):
    """per pitch: RE(after) - RE(before) + runs on the pitch, from the HS log (NaN where run_ok is 0)"""
    ok = d["run_ok"].to_numpy() == 1
    o, bi, ci = d["o"].to_numpy(), d["bi"].to_numpy(), d["ci"].to_numpy()
    rr = d["rr"].to_numpy().astype(float)
    st = (o * 8 + bi) * 12 + ci                               # 24 base-out x 12 counts
    RE = np.full(288, np.nan)
    s_ok = st[ok]
    sums = np.bincount(s_ok, weights=rr[ok], minlength=288)
    ns = np.bincount(s_ok, minlength=288)
    RE[ns > 0] = sums[ns > 0] / ns[ns > 0]
    n = len(d)
    key = d["game"].to_numpy() * 100000 + d["inning"].to_numpy() * 10 + d["top"].to_numpy()
    pa = d["pa"].to_numpy()
    # next pitch in the same PA?
    same_pa_next = np.r_[(pa[1:] == pa[:-1]) & (d["game"].to_numpy()[1:] == d["game"].to_numpy()[:-1]), False]
    v = np.full(n, np.nan)
    nxt = np.arange(1, n + 1).clip(max=n - 1)
    v_mid = RE[st[nxt]] - RE[st]
    # PA-ending pitch: next PA in the same half-inning (first pitch row of the next PA)
    end = ~same_pa_next
    idx_end = np.nonzero(end)[0]
    nx = idx_end + 1
    has_next = (nx < n)
    nx_c = np.minimum(nx, n - 1)
    same_half = has_next & (key[nx_c] == key[idx_end])
    rr_next = np.where(same_half, rr[nx_c], 0.0)
    re_next = np.where(same_half, RE[st[nx_c]], 0.0)
    runs_pa = rr[idx_end] - rr_next
    v_end = runs_pa + re_next - RE[st[idx_end]]
    v[~end] = v_mid[~end]
    v[idx_end] = v_end
    # PAs whose rows are dropped by the cache filters break the chain: require the next PA's rr <= this rr
    bad = np.zeros(n, bool)
    bad[idx_end] = same_half & (rr_next > rr[idx_end] + 1e-9)
    v[~ok | bad] = np.nan
    return v


def sc_frame(level):
    from .v14_cache import load
    cols = ["season", "game_date", "game_pk", "pitcher", "pitch_type", "balls", "strikes", "description", "events",
            "delta_run_exp", "at_bat_number", "pitch_number", "des"]
    d = load(f"sc_{level}", SC_SEASONS[level], columns=cols)
    check_rows(d["game_date"], f"job5 A statcast {level}", kind="date")
    d = d[d["balls"].between(0, 3) & d["strikes"].between(0, 2)]
    desc = d["description"].fillna("").astype(str)
    ev = d["events"].fillna("").astype(str)
    bunt = desc.isin(["foul_bunt", "missed_bunt", "bunt_foul_tip"]) | ev.isin(["sac_bunt", "sac_bunt_double_play"]) | \
        d["des"].fillna("").astype(str).str.contains(" bunt", regex=False)
    d = d[~bunt]
    desc = d["description"].fillna("").astype(str)
    ev = d["events"].fillna("").astype(str)
    d = d.sort_values(["game_pk", "at_bat_number", "pitch_number"], kind="stable").reset_index(drop=True)
    desc = d["description"].fillna("").astype(str).to_numpy()
    ev = d["events"].fillna("").astype(str).to_numpy()
    two = d["strikes"].to_numpy() == 2
    out = pd.DataFrame({"game": d["game_pk"].astype(np.int64), "pid": d["pitcher"].fillna(0).astype(np.int64),
                        "ci": (d["balls"] * 3 + d["strikes"]).astype(int),
                        "kind": d["pitch_type"].map(SC_KIND).fillna(-1).astype(int), "season": d["season"]})
    whiff = np.isin(desc, ("swinging_strike", "swinging_strike_blocked")) | ((desc == "foul_tip") & two)
    foul = (desc == "foul") | ((desc == "foul_tip") & ~two)
    ip = desc == "hit_into_play"
    hit = ip & np.isin(ev, ("single", "double", "triple", "home_run"))
    other = ip & np.isin(ev, ("field_error", "catcher_interf"))
    out["ball"] = np.isin(desc, ("ball", "blocked_ball", "pitchout", "automatic_ball")).astype(float)
    out["hbp"] = (desc == "hit_by_pitch").astype(float)
    out["called"] = (desc == "called_strike").astype(float)
    out["whiff"] = whiff.astype(float)
    out["foul"] = foul.astype(float)
    out["inplay"] = ip.astype(float)
    out["hit"] = hit.astype(float)
    out["xbh"] = (ip & np.isin(ev, ("double", "triple", "home_run"))).astype(float)
    out["out"] = (ip & ~hit & ~other).astype(float)
    out["good"] = (out["called"] + out["whiff"] + out["foul"] + out["out"]).astype(float)
    out["runs"] = pd.to_numeric(d["delta_run_exp"], errors="coerce").to_numpy(float)
    keep = (out[["ball", "hbp", "called", "whiff", "foul", "inplay"]].sum(axis=1) == 1).to_numpy()
    return out[keep].reset_index(drop=True)


def frame(level):
    return hs_frame() if level == "HS" else sc_frame(level)


# ================================================================================================== estimates
def fe_fit(Y, X, grp, w, ng):
    """weighted least squares of each column of Y on X, with a group (pitcher) fixed effect: weighted within-transform.
    Returns beta [p, K]."""
    sw = np.bincount(grp, weights=w, minlength=ng)
    sw = np.where(sw > 0, sw, 1.0)
    Z = np.concatenate([X, Y], axis=1)
    means = np.stack([np.bincount(grp, weights=w * Z[:, j], minlength=ng) for j in range(Z.shape[1])], 1) / sw[:, None]
    R = Z - means[grp]
    Xr, Yr = R[:, :X.shape[1]], R[:, X.shape[1]:]
    A = (Xr * w[:, None]).T @ Xr
    b = (Xr * w[:, None]).T @ Yr
    return np.linalg.lstsq(A + 1e-9 * np.eye(A.shape[0]), b, rcond=None)[0]


def count_job(spec):
    level, c, seed = spec
    d = pd.read_parquet(os.path.join(C.OUT, "job5", f"a_{level}.parquet"))
    d = d[(d["ci"] == c)].reset_index(drop=True)
    known = d["kind"].between(0, 3).to_numpy()
    kind = d["kind"].to_numpy()
    games, ginv = np.unique(d["game"].to_numpy(), return_inverse=True)
    G = len(games)
    Y = d[list(OUTS)].to_numpy(float).copy()
    runs_ok = ~np.isnan(Y[:, -1])
    Y[~runs_ok, -1] = 0.0
    # same-pitcher design (kind known only)
    dk = d[known].reset_index(drop=True)
    kk = kind[known]
    _pu, pg = np.unique(dk["pid"].to_numpy(), return_inverse=True)
    npg = len(_pu)
    x = dk["lsfx"].to_numpy(float)
    X = np.zeros((len(dk), 7))
    for j in (1, 2, 3):
        X[:, j - 1] = (kk == j)
    for j in range(4):
        X[:, 3 + j] = x * (kk == j)
    Yk = Y[known]
    rk = runs_ok[known]
    gk = ginv[known]

    def stats(wg):
        w = wg[ginv]
        out = {}
        tw = w[known].sum()
        usage = np.array([w[known & (kind == j)].sum() / tw for j in range(4)])
        raw = np.zeros((4, len(OUTS)))
        for j in range(4):
            m = known & (kind == j)
            ww = w[m]
            sw = ww.sum()
            raw[j, :-1] = Y[m, :-1].T @ ww / max(sw, 1e-12)
            mr = m & runs_ok
            raw[j, -1] = Y[mr, -1] @ w[mr] / max(w[mr].sum(), 1e-12)
        wk = wg[gk]
        beta = fe_fit(Yk[:, :-1], X, pg, wk, npg)                     # [7, K-1]
        mr = rk
        _pu2, pg2 = np.unique(dk["pid"].to_numpy()[mr], return_inverse=True)
        beta_r = fe_fit(Yk[mr][:, -1:], X[mr], pg2, wk[mr], len(_pu2))
        gap = np.zeros((4, len(OUTS)))
        gap[1:, :-1] = beta[:3]
        gap[1:, -1] = beta_r[:3, 0]
        return usage, raw, gap
    u0, r0, g0 = stats(np.ones(G))
    rng = np.random.default_rng(seed)
    U, Rw, Gp = [], [], []
    for _ in range(B):
        wg = rng.multinomial(G, np.full(G, 1.0 / G)).astype(float)
        u, r, g = stats(wg)
        U.append(u), Rw.append(r), Gp.append(g)
    U, Rw, Gp = np.array(U), np.array(Rw), np.array(Gp)
    same = r0[0][None, :] + g0                                       # FB raw + within-pitcher gap
    same_reps = Rw[:, 0][:, None, :] + Gp
    n_kind = [int((known & (kind == j)).sum()) for j in range(4)]
    res = dict(level=level, count=CK[c], n=int(len(d)), n_known=int(known.sum()), games=G, n_kind=n_kind,
               pitchers_kind=[int(dk[kk == j]["pid"].nunique()) for j in range(4)],
               usage=u0.tolist(), usage_se=U.std(0, ddof=1).tolist(),
               raw=r0.tolist(), raw_se=Rw.std(0, ddof=1).tolist(),
               same=same.tolist(), same_se=same_reps.std(0, ddof=1).tolist(),
               gap=g0.tolist(), gap_se=Gp.std(0, ddof=1).tolist())
    return res


def build_frames(level):
    p = os.path.join(C.OUT, "job5", f"a_{level}.parquet")
    if os.path.exists(p):
        return level, len(pd.read_parquet(p, columns=["ci"]))
    d = frame(level)
    strike = (1.0 - d["ball"] - d["hbp"]).to_numpy().astype(np.int64)
    kind = d["kind"].to_numpy()
    cs, cn = lsf(d["game"].to_numpy(), d["pid"].to_numpy(), np.where(kind >= 0, kind, 9), strike)
    k = kind >= 0
    x = np.zeros(len(d))
    x[k] = lsf_x(cs[k], cn[k], kind[k], strike[k])
    d["lsfx"] = x
    check_rows(d["season"], f"job5 A {level}")
    os.makedirs(os.path.dirname(p), exist_ok=True)
    d.to_parquet(p + ".tmp")
    os.replace(p + ".tmp", p)
    return level, len(d)


def main():
    C.ensure_dirs()
    rows = dict(C.pool_map(build_frames, list(LEVELS), workers=4))
    C.log(f"frames: {rows}")
    specs = [(lv, c, C.SEED + 100 * i + c) for i, lv in enumerate(LEVELS) for c in range(12)]
    res = C.pool_map(count_job, specs)
    out = dict(about=__doc__.split("\n    python")[0], outcomes=list(OUTS), kinds=list(KINDS), bootstrap_B=B,
               seed=C.SEED, seasons={"HS": [2022, 2025], **{k: list(v) for k, v in SC_SEASONS.items()}},
               cells=res)
    out["answer"] = answer(res)
    C.dump_json(out, os.path.join(C.OUT, "outcomes_by_count_kind_v14.json"))
    md = write_md(out)
    open(os.path.join(C.OUT, "outcomes_by_count_kind_v14.md"), "w", encoding="utf-8", newline="\n").write(md)
    C.write_manifest("job5_outcomes_by_count_kind",
                     [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE))
                      if f.endswith(".parquet") and (f.startswith("hs_2") or f.startswith("sc_"))],
                     seasons=out["seasons"], row_counts=rows, seeds={"bootstrap": C.SEED, "B": B},
                     outputs=[os.path.join(C.OUT, "outcomes_by_count_kind_v14.json"),
                              os.path.join(C.OUT, "outcomes_by_count_kind_v14.md")])
    C.log("done")


# ================================================================================================== the answer
def answer(res):
    """per level x count: best kind by runs and by good-result %, raw and same-pitcher, with the FB gap and its SE"""
    iR, iG = OUTS.index("runs"), OUTS.index("good")
    out = {}
    for r in res:
        n = np.array(r["n_kind"])
        ok = n >= 200
        a = {}
        for col in ("raw", "same"):
            v = np.array(r[col])
            se = np.array(r[col + "_se"])
            runs = np.where(ok, v[:, iR], np.inf)
            good = np.where(ok, v[:, iG], -np.inf)
            a[col] = dict(best_runs=KINDS[int(np.argmin(runs))], best_good=KINDS[int(np.argmax(good))])
        g = np.array(r["gap"])
        gs = np.array(r["gap_se"])
        a["vs_fb"] = {KINDS[j]: dict(n=int(n[j]), usage=r["usage"][j],
                                     runs_gap=g[j, iR], runs_gap_se=gs[j, iR], good_gap=g[j, iG], good_gap_se=gs[j, iG],
                                     raw_runs_gap=r["raw"][j][iR] - r["raw"][0][iR],
                                     raw_good_gap=r["raw"][j][iG] - r["raw"][0][iG])
                      for j in (1, 2, 3)}
        out[f"{r['level']}|{r['count']}"] = a
    return out


def write_md(o):
    cells = {(r["level"], r["count"]): r for r in o["cells"]}
    L = ["# V1.4 job 5, Part A: what works by pitch kind and count (generated by hitter_data/v14_outcomes.py)", "",
         "Seasons <= 2025 (HS 2022-25, MLB 2021-25, AAA 2023-25, Single-A 2021-25). Rates are per pitch, in %. Runs = "
         "runs per 100 pitches, batting side (lower is better for the pitcher). Each cell: **raw / same-pitcher**; "
         "SEs (game-clustered bootstrap, B = 200) in the JSON. Same-pitcher = the count's raw fastball rate + the "
         "kind's within-pitcher gap to his fastball, with landed-so-far today held at no evidence. "
         "Hitter's counts and two-strike counts are marked.", ""]
    order = ["0-0", "1-0", "0-1", "1-1", "2-0", "2-1", "1-2", "0-2", "3-0", "3-1", "2-2", "3-2"]
    cols = [("usage", None), ("ball", "ball"), ("called", "called"), ("whiff", "whiff"), ("foul", "foul"),
            ("out", "out"), ("hit", "hit"), ("xbh", "xbh"), ("hbp", "hbp"), ("good", "good"), ("runs", "runs")]
    for lv in LEVELS:
        L += [f"## {lv}", "", "| count | kind | n | usage | ball | called | whiff | foul | IP out | hit | XBH | HBP | "
              "good | runs/100 |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
        for ck in order:
            r = cells[(lv, ck)]
            tag = " ⚑H" if ck in HITTERS else (" ⚑2K" if ck in TWO_K else "")
            for j, kn in enumerate(KINDS):
                if r["n_kind"][j] < 50:
                    continue
                parts = []
                for nm, key in cols:
                    if key is None:
                        parts.append(f"{100 * r['usage'][j]:.1f}")
                        continue
                    i = OUTS.index(key)
                    f = 100.0
                    a, b = f * r["raw"][j][i], f * r["same"][j][i]
                    parts.append(f"{a:.1f} / {b:.1f}" if j else f"{a:.1f}")
                L.append(f"| {ck}{tag} | {kn} | {r['n_kind'][j]:,} | " + " | ".join(parts) + " |")
        L.append("")
    L += ["## Off-speed vs the fastball, same pitcher (gap, SE) in runs/100 and good-result points", "",
          "| level | count | kind | usage % | runs gap raw | runs gap same-pitcher (SE) | good gap raw | good gap same-pitcher (SE) |",
          "|---|---|---|---|---|---|---|---|"]
    for lv in LEVELS:
        for ck in HITTERS + TWO_K:
            a = o["answer"][f"{lv}|{ck}"]["vs_fb"]
            for kn, v in a.items():
                if v["n"] < 200:
                    continue
                L.append(f"| {lv} | {ck} | {kn} | {100 * v['usage']:.1f} | {100 * v['raw_runs_gap']:+.2f} | "
                         f"{100 * v['runs_gap']:+.2f} ({100 * v['runs_gap_se']:.2f}) | {100 * v['raw_good_gap']:+.1f} | "
                         f"{100 * v['good_gap']:+.1f} ({100 * v['good_gap_se']:.1f}) |")
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    main()
