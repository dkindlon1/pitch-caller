"""V1.4 job 2, Part A: data checks (REPORT_job2.md sections 0 and A hold the choices and bars, committed first).

    python -m v14.bundle.checks        # A1, A2, A3 in parallel -> $PITCHIQ_DATA/fits/v14/bundle/parts/A.json
"""
import os

for _v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ[_v] = "1"

import json

import numpy as np
import pandas as pd

from hitter_data.guard_2026 import check_rows
from hitter_data.harness import team_key
from hitter_data.v14_common import CACHE, pool_map
from v14.bundle.common import PARTS, log, sql

BARS = dict(within=0.01, match=0.97, velo_share=0.03, velo_mph=8.0, t1=0.995, t2=0.97, t3=0.97)


def _blank(s):
    return s.isna() | (s.astype(str).str.strip() == "")


def _modal(df, key, col):
    """most common value per key (ties: alphabetical first)"""
    c = df.groupby(key + [col]).size().reset_index(name="n")
    c = c.sort_values(key + ["n", col], ascending=[True] * len(key) + [False, True])
    return c.drop_duplicates(key).set_index(key)[col]


# ======================================================================================================== A1
def a1():
    pa = sql("p.game_id, p.idx, p.half, p.pitcher_id, p.throws, p.batter_id, p.bats, g.home_team, g.away_team",
             "hs_pa", "p", what="A1 hs_pa")
    pa["fld"] = np.where(pa["half"] == "top", pa["home_team"], pa["away_team"])
    res = dict(within={}, crossing={})
    P = pa[~_blank(pa["pitcher_id"])].copy()
    H = pa[~_blank(pa["batter_id"])].copy()
    for s in (2022, 2023):
        p = P[P["season"] == s]
        ph = p[p["throws"].isin(["R", "L"])]
        nh = ph.groupby("pitcher_id")["throws"].nunique()
        two_teams = p.groupby(["game_id", "pitcher_id"])["fld"].nunique()
        tt_ids = set(two_teams[two_teams > 1].index.get_level_values(1))
        n_pids = p["pitcher_id"].nunique()
        h = H[H["season"] == s]
        hs = h[h["bats"].isin(["R", "L", "S"])]
        flags = hs.assign(L=hs["bats"] == "L", R=hs["bats"] == "R", S=hs["bats"] == "S")
        per = flags.groupby("batter_id")[["L", "R", "S"]].any()
        gm = flags.groupby(["game_id", "batter_id"])[["L", "R"]].any()
        both_game_ids = set(gm[gm["L"] & gm["R"]].index.get_level_values(1))
        both = per["L"] & per["R"]
        bg = per.index.isin(list(both_game_ids))
        conflict = both & ~per["S"] & ~bg
        res["within"][s] = dict(
            pitcher_ids=int(n_pids), pitcher_ids_with_hand=int(len(nh)),
            pitcher_two_hands=int((nh > 1).sum()), pitcher_two_hands_share=float((nh > 1).mean()),
            pitcher_ids_with_B=int(p.loc[p["throws"] == "B", "pitcher_id"].nunique()),
            pitcher_two_fld_teams_one_game=int(len(tt_ids)), pitcher_two_fld_share=float(len(tt_ids) / n_pids),
            hitter_ids_with_side=int(len(per)), hitter_both_LR=int(both.sum()),
            hitter_marked_switch=int(per["S"].sum()), hitter_both_in_one_game=int(bg.sum()),
            hitter_both_LR_in_season_unexplained=int(conflict.sum()),
            hitter_unexplained_share=float(conflict.mean()),
            hitter_both_LR_share_all=float(both.mean()))
    # crossing
    mp = _modal(P[P["throws"].isin(["R", "L"])], ["season", "pitcher_id"], "throws").unstack(0)
    mp = mp.dropna()
    mh = _modal(H[H["bats"].isin(["R", "L", "S"])], ["season", "batter_id"], "bats").unstack(0).dropna()
    hm = (mh[2022] == mh[2023]) | (mh[2022] == "S") | (mh[2023] == "S")
    vel = sql("p.pitcher_id, p.velo", "hs_pitch", "p",
              "AND p.pitch_type = 'Fastball' AND p.velo BETWEEN 50 AND 100 AND p.pitcher_id IS NOT NULL "
              "AND p.pitcher_id <> ''", what="A1 hs_pitch fastball velocities")
    v = vel.groupby(["pitcher_id", "season"])["velo"].agg(["mean", "size"]).unstack(1)
    v = v[(v[("size", 2022)] >= 20) & (v[("size", 2023)] >= 20)]
    dv = (v[("mean", 2023)] - v[("mean", 2022)])
    teams = P.assign(t=P["fld"].map(team_key)).groupby(["pitcher_id", "season"])["t"].agg(set).unstack(1).dropna()
    tshare = float(np.mean([len(a & b) > 0 for a, b in zip(teams[2022], teams[2023])])) if len(teams) else float("nan")
    res["crossing"] = dict(
        pitchers=int(len(mp)), pitcher_hand_match=float((mp[2022] == mp[2023]).mean()),
        hitters=int(len(mh)), hitter_side_match=float(hm.mean()),
        hitter_side_match_strict=float((mh[2022] == mh[2023]).mean()),
        velo_pitchers=int(len(dv)), velo_change_mean=float(dv.mean()), velo_change_sd=float(dv.std()),
        velo_abs_over_8=int((dv.abs() > BARS["velo_mph"]).sum()), velo_abs_over_8_share=float((dv.abs() > 8).mean()),
        velo_change_pct={str(q): float(dv.quantile(q)) for q in (0.01, 0.05, 0.25, 0.5, 0.75, 0.95, 0.99)},
        pitchers_with_teams_both=int(len(teams)), fld_team_in_both_share_info=tshare)
    W, C = res["within"], res["crossing"]
    ok = all(W[s]["pitcher_two_hands_share"] < BARS["within"] and W[s]["hitter_unexplained_share"] < BARS["within"]
             and W[s]["pitcher_two_fld_share"] < BARS["within"] for s in (2022, 2023))
    ok = ok and C["pitcher_hand_match"] >= BARS["match"] and C["hitter_side_match"] >= BARS["match"]
    ok = ok and C["velo_abs_over_8_share"] <= BARS["velo_share"]
    res["passed"] = bool(ok)
    return "A1", res


# ======================================================================================================== A2
def a2():
    pa = sql("p.game_id, p.idx, p.inning, p.half, p.bat_side, p.slot, p.result, p.text, g.event", "hs_pa", "p",
             "ORDER BY p.game_id, p.idx", what="A2 hs_pa")
    qc = sql("x.game_id, x.outs_checked, x.outs_agree, g.event", "hs_game_qc", "x", what="A2 hs_game_qc")
    res = {}
    gev = pa.drop_duplicates("game_id").set_index("game_id")[["season", "event"]]
    # test 1
    ok_rows = pa["inning"].notna() & pa["half"].isin(["top", "bottom"])
    t = pa[ok_rows].copy()
    t["key"] = t["inning"].astype(int) * 2 + (t["half"] == "bottom").astype(int)
    t["back"] = t.groupby("game_id")["key"].diff() < 0
    gfail = t.groupby("game_id")["back"].any()
    games = pa["game_id"].unique()
    gfail = gfail.reindex(games, fill_value=False)
    f1 = sorted(gfail[gfail].index)
    res["t1"] = dict(games=int(len(games)), fail=len(f1), pass_share=float(1 - len(f1) / len(games)),
                     rows_without_inning_or_half=int((~ok_rows).sum()), examples=f1[:20],
                     **_bunch(pd.Index(f1), gev))
    # test 2
    pa["hk"] = pa["inning"].fillna(-1).astype(int) * 2 + (pa["half"] == "bottom").astype(int)
    last = pa.groupby(["game_id", "hk"]).tail(1).set_index(["game_id", "hk"])
    txt = last["text"].fillna("").str.lower()
    cs_end = last["result"].isna() | txt.str.contains("caught stealing|picked off|pickoff", regex=True)
    mx = pa.groupby(["game_id", "bat_side"])["slot"].max()
    r = pa[pa["result"].notna()].copy()
    r["prev_slot"] = r.groupby(["game_id", "bat_side"])["slot"].shift(1)
    r["prev_hk"] = r.groupby(["game_id", "bat_side"])["hk"].shift(1)
    r["prev_idx"] = r.groupby(["game_id", "bat_side"])["idx"].shift(1)
    st = r[r["slot"].notna() & r["prev_slot"].notna()].copy()
    st["mx"] = mx.reindex(pd.MultiIndex.from_frame(st[["game_id", "bat_side"]])).to_numpy()
    nxt, prv = st["slot"].to_numpy(), st["prev_slot"].to_numpy()
    inorder = (nxt == prv + 1) | ((prv == st["mx"].to_numpy()) & (nxt == 1))
    rep = (nxt == prv) & (st["hk"].to_numpy() != st["prev_hk"].to_numpy())
    keys = pd.MultiIndex.from_arrays([st["game_id"], st["prev_hk"].astype(int)])
    rep_ok = rep & cs_end.reindex(keys).fillna(False).to_numpy()
    st["ok"] = inorder | rep_ok
    bad = st[~st["ok"]]
    res["t2"] = dict(steps=int(len(st)), in_order=int(st["ok"].sum()), share=float(st["ok"].mean()),
                     repeat_after_cs_or_pickoff_counted_in_order=int((rep_ok & ~inorder).sum()),
                     examples=[dict(game=g, prev_idx=int(a), idx=int(b), prev_slot=int(c), slot=int(d))
                               for g, a, b, c, d in bad.sort_values(["game_id", "idx"])[
                                   ["game_id", "prev_idx", "idx", "prev_slot", "slot"]].head(20).itertuples(index=False)],
                     step_size_counts={str(k): int(v) for k, v in
                                       pd.Series(nxt[~st["ok"].to_numpy()] - prv[~st["ok"].to_numpy()]).value_counts().head(10).items()},
                     by_season={int(s): float(g["ok"].mean()) for s, g in st.groupby("season")},
                     games_with_any_bad_step=int(bad["game_id"].nunique()),
                     **_bunch(pd.Index(bad["game_id"].unique()), gev, weights=bad.groupby("game_id").size()))
    # test 3
    qc = qc.fillna({"outs_checked": 0, "outs_agree": 0})
    oc, oa = qc["outs_checked"].sum(), qc["outs_agree"].sum()
    badq = qc[qc["outs_agree"] < qc["outs_checked"]].sort_values("game_id")
    res["t3"] = dict(checked=int(oc), agree=int(oa), share=float(oa / oc),
                     by_season={int(s): float(g["outs_agree"].sum() / g["outs_checked"].sum()) for s, g in qc.groupby("season")},
                     games_with_disagreement=int(len(badq)),
                     examples=[dict(game=g, checked=int(c), agree=int(a)) for g, c, a in
                               badq[["game_id", "outs_checked", "outs_agree"]].head(20).itertuples(index=False)],
                     **_bunch(pd.Index(badq["game_id"]), gev,
                              weights=(badq.set_index("game_id")["outs_checked"] - badq.set_index("game_id")["outs_agree"])))
    res["passed"] = bool(res["t1"]["pass_share"] >= BARS["t1"] and res["t2"]["share"] >= BARS["t2"]
                         and res["t3"]["share"] >= BARS["t3"])
    return "A2", res


def _bunch(fail_games, gev, weights=None):
    """failure rate by season and the 10 events with most failing games"""
    g = gev.copy()
    g["fail"] = g.index.isin(list(fail_games))
    by_s = {int(s): dict(games=int(len(x)), failing=int(x["fail"].sum()), share=float(x["fail"].mean()))
            for s, x in g.groupby("season")}
    e = g.groupby("event")["fail"].agg(["sum", "size"]).sort_values(["sum", "size"], ascending=False).head(10)
    return dict(bunch_by_season=by_s,
                bunch_top_events=[dict(event=str(k), failing_games=int(a), games=int(b)) for k, (a, b) in e.iterrows()])


# ======================================================================================================== A3
def a3():
    parts = [pd.read_parquet(os.path.join(CACHE, f"hs_{s}.parquet"), columns=["season", "game_id", "pa"])
             for s in (2022, 2023)]
    c = pd.concat(parts, ignore_index=True)
    got = sorted(int(s) for s in c["season"].unique())
    assert got == [2022, 2023], got
    check_rows(c["season"], "A3 cache")
    print(f"SEASON ASSERTION (A3 cache pitches): seasons = {got}; rows by season = "
          f"{c['season'].value_counts().sort_index().to_dict()}: OK", flush=True)
    pa = sql("p.game_id, p.idx, p.bat_side, p.slot, p.result", "hs_pa", "p", what="A3 hs_pa")
    sl = pa.set_index(["game_id", "idx"])["slot"]
    cs = sl.reindex(pd.MultiIndex.from_arrays([c["game_id"], c["pa"]])).to_numpy()
    wr = pa[pa["result"].notna()]
    mx = pa.groupby(["game_id", "bat_side"])["slot"].max()
    res = dict(pitches=int(len(c)), pitch_share_with_spot=float(np.mean(~pd.isna(cs))),
               pitch_share_by_season={int(s): float(np.mean(~pd.isna(cs[c["season"].to_numpy() == s]))) for s in (2022, 2023)},
               pas=int(len(wr)), pa_share_with_spot=float(wr["slot"].notna().mean()),
               sides=int(len(mx)), highest_spot={"<=8": float((mx <= 8).mean()), "9": float((mx == 9).mean()),
                                                  "10": float((mx == 10).mean()), ">=11": float((mx >= 11).mean()),
                                                  "none": float(mx.isna().mean())})
    res["under_80"] = res["pitch_share_with_spot"] < 0.80
    return "A3", res


def _run(name):
    return {"A1": a1, "A2": a2, "A3": a3}[name]()


def main():
    os.makedirs(PARTS, exist_ok=True)
    out = dict(pool_map(_run, ["A1", "A2", "A3"], workers=3))
    json.dump(out, open(os.path.join(PARTS, "A.json"), "w"), indent=1, default=str)
    print(json.dumps(out, indent=1, default=str))
    log(f"A1 passed: {out['A1']['passed']}; A2 passed: {out['A2']['passed']}; "
        f"A3 pitch spot share {out['A3']['pitch_share_with_spot']:.4f}")


if __name__ == "__main__":
    main()
