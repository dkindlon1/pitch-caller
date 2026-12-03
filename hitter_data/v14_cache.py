"""V1.4 slim pitch caches (parquet, under $PITCHIQ_DATA/fits/v14/cache; data never in git). 2026 is never opened:
every loader checks the season it is asked for and hitter_data.guard_2026.check_rows on what comes back.

  python -m hitter_data.v14_cache all          # HS 2022-25, college D1/D2/D3 2021-25, Statcast MLB 2021-25 / AAA 2023-25 /
                                               # A 2021-25 (pool, cores - 2, memory guard)
  python -m hitter_data.v14_cache hs 2024      # one source-season

HS rows follow hitter_data.fit_count_hs.build_hs_season exactly (same games, filters and 6-way pitch events), keeping per
pitch the pitcher (stable_pid), batter, game, PA, inning, half and the order within the game. College rows follow
hitter_data.harness.build_season exactly, keeping the pitcher / batter (team key + name), the starting catcher, and per
game the wild pitch / passed ball counts from the play text. Statcast rows keep the columns V1.4 uses.
"""
import gzip
import hashlib
import os
import re
import sqlite3
import sys
from collections import Counter, defaultdict

import numpy as np
import pandas as pd

from . import assert_not_heldout
from . import harness as H
from .guard_2026 import check_rows, check_season
from .harness_adapters import BIP_TYPES, CI, bases_index
from .v14_common import CACHE, COLLEGE_DB, HS_DB, STATCAST, ensure_dirs, log, pool_map

HS_SEASONS = (2022, 2023, 2024, 2025)
COLLEGE_SEASONS = (2021, 2022, 2023, 2024, 2025)
SC_SEASONS = {"MLB": (2021, 2022, 2023, 2024, 2025), "AAA": (2023, 2024, 2025), "A": (2021, 2022, 2023, 2024, 2025)}
SC_COLS = ["pitch_type", "game_date", "release_speed", "release_pos_x", "release_pos_z", "batter", "pitcher", "events",
           "description", "zone", "game_type", "stand", "p_throws", "home_team", "away_team", "type", "hit_location",
           "bb_type", "balls", "strikes", "game_year", "pfx_x", "pfx_z", "plate_x", "plate_z", "on_3b", "on_2b", "on_1b",
           "outs_when_up", "inning", "inning_topbot", "hc_x", "hc_y", "sz_top", "sz_bot", "launch_speed", "launch_angle",
           "effective_speed", "release_spin_rate", "release_extension", "game_pk", "fielder_2", "at_bat_number",
           "pitch_number", "home_score", "away_score", "bat_score", "fld_score", "delta_run_exp", "bat_speed",
           "swing_length", "attack_angle", "swing_path_tilt", "n_thruorder_pitcher", "des", "estimated_woba_using_speedangle"]


def sid(x):
    """a stable int64 id from any text id (40 bits of sha1); 0 = missing"""
    return int(hashlib.sha1(str(x).encode()).hexdigest()[:10], 16) if x not in (None, "") else 0


def path(source, season):
    return os.path.join(CACHE, f"{source}_{season}.parquet")


# =========================================================================================================== HS
def build_hs(season):
    from . import fit_count_hs as HS
    check_season(season)
    assert_not_heldout(season)
    con = sqlite3.connect(f"file:{HS_DB}?mode=ro", uri=True)
    games = HS.hs_games(con, season)
    gidx = {g["id"]: i for i, g in enumerate(games)}
    ids = [g["id"] for g in games]
    PA_Q = """SELECT game_id, idx, inning, half, outs_before, bases_before, bat_score_before, fld_score_before, balls,
                     strikes, pitches, result, in_play, bip_type, outs_on_play, runs_rest_inning, bats, throws, text,
                     batter_id, pitcher_id, bip_dir FROM hs_pa WHERE game_id IN ({}) ORDER BY game_id, idx"""
    PI_Q = """SELECT game_id, pa_idx, seq, letter, outcome, pitch_type, pitch_class, velo, pitcher_id, count_ok
              FROM hs_pitch WHERE game_id IN ({}) ORDER BY game_id, pa_idx, pitch_no, seq"""
    pas, pitches = [], defaultdict(list)
    for i in range(0, len(ids), 400):
        part = ids[i:i + 400]
        pas.extend(con.execute(PA_Q.format(",".join("?" * len(part))), part).fetchall())
        for r in con.execute(PI_Q.format(",".join("?" * len(part))), part):
            pitches[(r[0], r[1])].append(r)
    meta = {g["id"]: g for g in games}
    home_team = {r[0]: r[1] for r in con.execute(
        f"SELECT game_id, home_team FROM hs_games WHERE season = ?", (int(season),))}
    away_team = {r[0]: r[1] for r in con.execute(
        f"SELECT game_id, away_team FROM hs_games WHERE season = ?", (int(season),))}
    last = {}
    for r in pas:
        last[(r[0], r[2], r[3])] = (r[4] or 0) + (r[14] or 0)
    short = {k for k, o in last.items() if o < 3}
    rows = defaultdict(list)
    wp_rows = []
    order = Counter()
    for (gid, idx, inn, half, o, bb, bs, fs, balls, strikes, letters, res, ip, bt, oo, rr, bats, throws, text,
         bat_id, pit_id, bip_dir) in pas:
        t = (text or "").lower()
        wp_rows.append((gid, idx, inn, half, int("wild pitch" in t), int("passed ball" in t)))
        if res is None:
            continue
        bb = bb or ""
        if len(bb) != 3 or o is None or not (0 <= o <= 2):
            continue
        bi = bases_index(bb[0] == "1", bb[1] == "1", bb[2] == "1")
        sd = H.side_of(bats, throws)
        margin = (bs or 0) - (fs or 0)
        lt = int((inn or 0) >= 5 and abs(margin) <= 2)
        ip = bool(ip)
        truncated = (gid, inn, half) in short
        bunt = bt == "bunt" or res in H.BUNT_RESULTS
        if bunt:
            continue
        br = H.bip_result(res) if ip and (balls, strikes) in CI else -1
        prow = pitches.get((gid, idx), [])
        if any(r[9] == 0 for r in prow):
            continue
        ev, why = H.pitch_events(letters or "", balls, strikes, res, ip, 1)
        if ev is None or len(prow) != len(ev):
            continue
        seqs = [r[2] for r in prow]
        mid = any(b - a != 1 for a, b in zip(seqs, seqs[1:])) or any(r[4] in HS.RUNNER_ROWS for r in prow)
        fld = home_team.get(gid) if half == "top" else away_team.get(gid)
        for j, ((ci, e6), r) in enumerate(zip(ev, prow)):
            rows["g"].append(gidx[gid])
            rows["game_id"].append(gid)
            rows["pa"].append(idx)
            rows["pn"].append(j)
            rows["seq"].append(r[2])
            rows["inning"].append(inn or 0)
            rows["top"].append(int(half == "top"))
            rows["ci"].append(ci)
            rows["o"].append(o)
            rows["bi"].append(bi)
            rows["sd"].append(sd)
            rows["lt"].append(lt)
            rows["y"].append(e6)
            rows["run_ok"].append(int(not mid and rr is not None and not truncated))
            rows["rr"].append(rr if rr is not None else 0)
            rows["cls"].append(HS.class_index(r[6]))
            rows["kind"].append(HS.kind_index(r[5]))
            rows["velo"].append(r[7] if r[7] is not None else np.nan)
            rows["pid"].append(HS.stable_pid(r[8]))
            rows["bid"].append(sid(bat_id))
            rows["fld"].append(sid(H.team_key(fld)))
            rows["bats"].append(bats or "")
            rows["throws"].append(throws or "")
            rows["br"].append(br if e6 == 5 else -1)
            rows["bt"].append((BIP_TYPES.index(bt) if bt in BIP_TYPES else -1) if e6 == 5 else -1)
            rows["bip_dir"].append((bip_dir or "") if e6 == 5 else "")
            rows["lev"].append(meta[gid]["lev"])
    df = pd.DataFrame(rows)
    df["season"] = np.int16(season)
    p = {"pid": df["pid"].to_numpy(np.int64), "cls": df["cls"].to_numpy(np.int8), "velo": df["velo"].to_numpy(np.float32),
         "g": df["g"].to_numpy(np.int32)}
    df["vrel"] = HS.relative_velo(p)
    df["vday"] = HS.day_velo(p)
    check_rows(df["season"], f"hs {season} pitches")
    wp = pd.DataFrame(wp_rows, columns=["game_id", "pa", "inning", "half", "wp", "pb"])
    wp["season"] = np.int16(season)
    return df, wp


# ====================================================================================================== college
_CATCH = re.compile(r"^\s*(c)\s+", re.I)


def college_catchers(con, game_ids):
    """starting catcher per (game, side): the first lineup row whose position (or name prefix) is c"""
    out = {}
    for i in range(0, len(game_ids), 400):
        part = game_ids[i:i + 400]
        q = f"SELECT game_id, side, source_order, player, position FROM lineups WHERE game_id IN ({','.join('?' * len(part))}) ORDER BY game_id, side, source_order"
        for gid, side, so, player, pos in con.execute(q, part):
            if (gid, side) in out:
                continue
            pos = (pos or "").lower().split("/")
            name = player or ""
            m = _CATCH.match(name)
            if "c" in pos or m:
                nm = name[m.end():] if m else name
                out[(gid, side)] = nm.strip().lower()
    return out


def college_wp(con, game_ids):
    """per game: wild pitches and passed balls in the play text, by half"""
    out = defaultdict(lambda: [0, 0, 0, 0])      # top wp, top pb, bottom wp, bottom pb
    for i in range(0, len(game_ids), 400):
        part = game_ids[i:i + 400]
        q = f"SELECT game_id, inning_label, play_text FROM plays WHERE game_id IN ({','.join('?' * len(part))})"
        for gid, lab, txt in con.execute(q, part):
            t = (txt or "").lower()
            if "wild pitch" not in t and "passed ball" not in t:
                continue
            bottom = "bottom" in (lab or "").lower()
            nwp = t.count("wild pitch")
            npb = t.count("passed ball")
            o = out[gid]
            o[2 * bottom] += nwp
            o[2 * bottom + 1] += npb
    return out


def _norm_name(x):
    return re.sub(r"[^a-z ]", "", (x or "").lower()).strip()


def build_college(level, season):
    check_season(season)
    assert_not_heldout(season)
    con = sqlite3.connect(f"file:{COLLEGE_DB}?mode=ro", uri=True)
    games = H.games_for(con, level, season, full_only=True)
    gidx = {g["id"]: i for i, g in enumerate(games)}
    ids = [g["id"] for g in games]
    cols = H.PA_COLS + ("batter", "pitcher")
    q = f"SELECT {', '.join(cols)} FROM pa WHERE game_id IN ({{}}) ORDER BY game_id, idx"
    raw = []
    for i in range(0, len(ids), 400):
        part = ids[i:i + 400]
        raw.extend(con.execute(q.format(",".join("?" * len(part))), part).fetchall())
    rows = [dict(zip(cols, r)) for r in raw]
    gmeta = {g["id"]: g for g in games}
    last, max_inn = {}, defaultdict(int)
    for d in rows:
        last[(d["game_id"], d["inning"], d["half"])] = (d["outs_before"] or 0) + (d["outs_on_play"] or 0)
        max_inn[d["game_id"]] = max(max_inn[d["game_id"]], d["inning"] or 0)
    short = {k for k, o in last.items() if o < 3}
    sched = {g["id"]: H.scheduled_innings(max_inn[g["id"]], g["margin"]) for g in games}
    catchers = college_catchers(con, ids)
    wp = college_wp(con, ids)
    out = defaultdict(list)
    for d in rows:
        gid = d["game_id"]
        bb = d["bases_before"] or ""
        o = d["outs_before"]
        if len(bb) != 3 or o is None or not (0 <= o <= 2):
            continue
        bi = bases_index(bb[0] == "1", bb[1] == "1", bb[2] == "1")
        sd = H.side_of(d["bats"], d["throws"])
        margin = (d["bat_score_before"] or 0) - (d["fld_score_before"] or 0)
        lt = int((d["inning"] or 0) >= sched[gid] - 2 and abs(margin) <= 2)
        res, ip = d["result"], bool(d["in_play"])
        if d["bip_type"] == "bunt" or res in H.BUNT_RESULTS:
            continue
        ev, why = H.pitch_events(d["pitches"], d["balls"], d["strikes"], res, ip, d["count_ok"])
        if ev is None:
            continue
        top = d["half"] == "top"
        g = gmeta[gid]
        fld, bat = (g["home"], g["away"]) if top else (g["away"], g["home"])
        cat = catchers.get((gid, "home" if top else "away"), "")
        pk = sid(fld + "|" + _norm_name(d["pitcher"]))
        bk = sid(bat + "|" + _norm_name(d["batter"]))
        for j, (ci, e6) in enumerate(ev):
            out["g"].append(gidx[gid])
            out["pa"].append(d["idx"])
            out["pn"].append(j)
            out["inning"].append(d["inning"] or 0)
            out["top"].append(int(top))
            out["ci"].append(ci)
            out["o"].append(o)
            out["bi"].append(bi)
            out["sd"].append(sd)
            out["lt"].append(lt)
            out["y"].append(e6)
            out["pid"].append(pk)
            out["bid"].append(bk)
            out["fld"].append(sid(fld))
            out["bat"].append(sid(bat))
            out["cid"].append(sid(fld + "|" + _norm_name(cat)) if cat else 0)
    df = pd.DataFrame(out)
    df["season"] = np.int16(season)
    check_rows(df["season"], f"college {level} {season} pitches")
    gtab = pd.DataFrame([dict(g=gidx[gid], game_id=gid, home=gmeta[gid]["home"], away=gmeta[gid]["away"],
                              wp_top=wp[gid][0], pb_top=wp[gid][1], wp_bot=wp[gid][2], pb_bot=wp[gid][3],
                              c_home=sid(gmeta[gid]["home"] + "|" + _norm_name(catchers.get((gid, "home"), ""))) if catchers.get((gid, "home")) else 0,
                              c_away=sid(gmeta[gid]["away"] + "|" + _norm_name(catchers.get((gid, "away"), ""))) if catchers.get((gid, "away")) else 0)
                         for gid in ids])
    gtab["season"] = np.int16(season)
    return df, gtab


# ====================================================================================================== Statcast
def build_statcast(level, season):
    check_season(season)
    assert_not_heldout(season)
    d = os.path.join(STATCAST, level, str(season))
    parts = []
    for fn in sorted(os.listdir(d)):
        if not fn.endswith(".csv.gz"):
            continue
        p = os.path.join(d, fn)
        try:
            with gzip.open(p, "rt", encoding="utf-8-sig") as fh:
                head = fh.readline()
        except (OSError, EOFError):
            continue
        have = [c.strip().strip('"') for c in head.strip().split(",")]
        use = [c for c in SC_COLS if c in have]
        x = pd.read_csv(p, usecols=use, low_memory=False, encoding="utf-8-sig")
        for c in SC_COLS:
            if c not in x.columns:
                x[c] = np.nan
        parts.append(x[SC_COLS])
    df = pd.concat(parts, ignore_index=True)
    check_rows(df["game_date"], f"statcast {level} {season}", kind="date")
    if level == "MLB":
        df = df[df["game_type"].isin(["R"])]
    df = df.drop_duplicates(subset=["game_pk", "at_bat_number", "pitch_number"])
    df["season"] = np.int16(season)
    for c in ("on_1b", "on_2b", "on_3b", "fielder_2", "batter", "pitcher"):
        df[c] = pd.to_numeric(df[c], errors="coerce")
    for c in ("description", "events", "pitch_type", "bb_type", "stand", "p_throws", "type", "des", "game_type",
              "home_team", "away_team", "inning_topbot", "game_date"):
        df[c] = df[c].astype("string")
    df = df.sort_values(["game_pk", "at_bat_number", "pitch_number"]).reset_index(drop=True)
    return df


# ====================================================================================================== jobs
def _job(spec):
    src, season = spec
    ensure_dirs()
    out = path(src, season)
    if os.path.exists(out):
        return spec, "cached"
    if src == "hs":
        df, wp = build_hs(season)
        wp.to_parquet(path("hs_wp", season))
    elif src.startswith("college_"):
        df, gt = build_college(src.split("_")[1], season)
        gt.to_parquet(path(src + "_games", season))
    elif src.startswith("sc_"):
        df = build_statcast(src.split("_")[1], season)
    else:
        raise ValueError(src)
    tmp = out + ".tmp"
    df.to_parquet(tmp)
    os.replace(tmp, out)
    return spec, len(df)


def all_jobs():
    j = [("hs", s) for s in HS_SEASONS]
    j += [(f"college_{lv}", s) for lv in ("D1", "D2", "D3") for s in COLLEGE_SEASONS]
    j += [(f"sc_{lv}", s) for lv, ss in SC_SEASONS.items() for s in ss]
    return j


def load(src, seasons, columns=None):
    """concatenate cached source-seasons (builds missing ones in this process); adds no 2026 (guarded)"""
    parts = []
    mx = os.environ.get("V14_MAX_SEASON")          # job 6: season-split refits read nothing after this season
    if mx:
        seasons = [s for s in seasons if int(s) <= int(mx)]
    for s in seasons:
        check_season(s)
        p = path(src, s)
        if not os.path.exists(p):
            _job((src.replace("_games", "").replace("hs_wp", "hs"), s))
        parts.append(pd.read_parquet(p, columns=columns))
    df = pd.concat(parts, ignore_index=True)
    if "season" in df.columns:
        check_rows(df["season"], f"{src} {list(seasons)}")
    return df


def main(argv=None):
    a = argv or sys.argv[1:]
    ensure_dirs()
    if a[0] == "all":
        jobs = all_jobs()
        jobs.sort(key=lambda j: 0 if j[0].startswith("college") else 1)      # longest first
        res = pool_map(_job, jobs, workers=int(os.environ.get("V14_WORKERS", "8")))
        for r in res:
            log(f"{r[0]}: {r[1]}")
    else:
        log(str(_job((a[0], int(a[1])))))


if __name__ == "__main__":
    main()
