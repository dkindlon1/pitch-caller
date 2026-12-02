"""V1.4 B0: the data inventory. For every source and level: seasons, games, pitches, and the coverage % of each field
V1.4 cares about (pitch type, velocity, location, pitch order, count, result, batter hand, pitcher id, batter id, catcher
id, contact type). 2026 is never opened (season directories / rows >= 2026 are skipped before reading; guard_2026 on
what is read).

    python -m hitter_data.v14_inventory      # -> $PITCHIQ_DATA/fits/v14/inventory_v14.json / .md
"""
import gzip
import os
import sqlite3
import sys

import numpy as np
import pandas as pd

from .guard_2026 import check_rows
from .v14_common import (COLLEGE_DB, HS_DB, OUT, STATCAST, STATSAPI, dump_json, ensure_dirs, log, pool_map,
                         write_manifest)

FIELDS = ("pitch_type", "velocity", "location", "pitch_order", "count", "result", "batter_hand", "pitcher_id",
          "batter_id", "catcher_id", "contact_type")


def _pct(a, b):
    return None if not b else round(100.0 * a / b, 1)


# ------------------------------------------------------------------------------------------------------------ Statcast
def statcast_season(spec):
    level, season = spec
    if season >= 2026:
        return None
    d = os.path.join(STATCAST, level, str(season))
    use = ["pitch_type", "game_date", "release_speed", "plate_x", "plate_z", "at_bat_number", "pitch_number", "balls",
           "strikes", "description", "stand", "pitcher", "batter", "fielder_2", "type", "bb_type", "game_pk", "game_type"]
    agg = dict(files=0, games=set(), n=0, **{f: 0 for f in FIELDS}, inplay=0)
    for fn in sorted(os.listdir(d)):
        if not fn.endswith(".csv.gz"):
            continue
        p = os.path.join(d, fn)
        try:
            with gzip.open(p, "rt", encoding="utf-8-sig") as fh:
                have = [c.strip().strip('"') for c in fh.readline().strip().split(",")]
        except (OSError, EOFError):
            continue
        x = pd.read_csv(p, usecols=[c for c in use if c in have], low_memory=False, encoding="utf-8-sig")
        for c in use:
            if c not in x.columns:
                x[c] = np.nan
        check_rows(x["game_date"], f"statcast {level} {fn}", kind="date")
        if level == "MLB":
            x = x[x["game_type"] == "R"]
        agg["files"] += 1
        agg["games"].update(x["game_pk"].dropna().astype(int).tolist())
        agg["n"] += len(x)
        nn = lambda c: x[c].notna() & (x[c].astype(str).str.strip() != "")
        agg["pitch_type"] += int(nn("pitch_type").sum())
        agg["velocity"] += int(x["release_speed"].notna().sum())
        agg["location"] += int((x["plate_x"].notna() & x["plate_z"].notna()).sum())
        agg["pitch_order"] += int((x["at_bat_number"].notna() & x["pitch_number"].notna()).sum())
        agg["count"] += int((x["balls"].notna() & x["strikes"].notna()).sum())
        agg["result"] += int(nn("description").sum())
        agg["batter_hand"] += int(x["stand"].isin(["L", "R"]).sum())
        agg["pitcher_id"] += int(x["pitcher"].notna().sum())
        agg["batter_id"] += int(x["batter"].notna().sum())
        agg["catcher_id"] += int(pd.to_numeric(x["fielder_2"], errors="coerce").notna().sum())
        ip = x["type"] == "X"
        agg["inplay"] += int(ip.sum())
        agg["contact_type"] += int((ip & nn("bb_type")).sum())
    n = agg["n"]
    out = dict(source=f"Statcast {level}", level=level, season=season, files=agg["files"], games=len(agg["games"]),
               pitches=n)
    for f in FIELDS:
        out[f] = _pct(agg[f], agg["inplay"] if f == "contact_type" else n)
    return out


def statsapi_season(spec):
    level, season = spec
    if season >= 2026:
        return None
    d = os.path.join(STATSAPI, level)
    fns = sorted(f for f in os.listdir(d) if f.startswith(f"pitches_{season}_") and f.endswith(".csv.gz"))
    if not fns:
        return None
    agg = dict(games=set(), n=0, **{f: 0 for f in FIELDS}, inplay=0)
    for fn in fns:
        x = pd.read_csv(os.path.join(d, fn), low_memory=False)
        if x.empty:
            continue
        check_rows(x["season"], f"statsapi {level} {fn}")
        agg["games"].update(x["game_pk"].dropna().astype(int).tolist())
        agg["n"] += len(x)
        agg["pitch_type"] += int(x["pitch_type"].notna().sum())
        agg["velocity"] += int(x["speed"].notna().sum())
        agg["location"] += int((x["px"].notna() & x["pz"].notna()).sum())
        agg["pitch_order"] += int((x["at_bat"].notna() & x["pitch_number"].notna()).sum())
        agg["count"] += int((x["balls_before"].notna() & x["strikes_before"].notna()).sum())
        agg["result"] += int(x["call"].notna().sum())
        agg["batter_hand"] += int(x["bat_side"].isin(["L", "R"]).sum())
        agg["pitcher_id"] += int(x["pitcher"].notna().sum())
        agg["batter_id"] += int(x["batter"].notna().sum())
        ip = x["in_play"] == 1
        agg["inplay"] += int(ip.sum())
        agg["contact_type"] += int((ip & x["trajectory"].notna()).sum())
    n = agg["n"]
    out = dict(source=f"MLB Stats API (MiLB) {level}", level=level, season=season, files=len(fns),
               games=len(agg["games"]), pitches=n)
    for f in FIELDS:
        out[f] = _pct(agg[f], agg["inplay"] if f == "contact_type" else n)
    return out


# ------------------------------------------------------------------------------------------------------------ college
def college_level(level):
    con = sqlite3.connect(f"file:{COLLEGE_DB}?mode=ro", uri=True)
    seasons = [r[0] for r in con.execute(
        "SELECT DISTINCT season FROM games WHERE canonical = 1 AND level = ? AND season < 2026 ORDER BY season", (level,))]
    res = []
    for s in seasons:
        check_rows([s], f"college {level}")
        q = """SELECT COUNT(DISTINCT p.game_id), COUNT(*),
                      SUM(CASE WHEN p.pitches IS NOT NULL AND p.pitches != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.pitches IS NOT NULL AND p.pitches != '' THEN LENGTH(p.pitches) + COALESCE(p.in_play, 0) ELSE 0 END),
                      SUM(CASE WHEN p.balls IS NOT NULL AND p.strikes IS NOT NULL THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.count_ok = 1 THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.result IS NOT NULL THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.bats IN ('L','R','S','B') THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.pitcher IS NOT NULL AND p.pitcher != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.batter IS NOT NULL AND p.batter != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.in_play = 1 THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.in_play = 1 AND p.bip_type IS NOT NULL AND p.bip_type != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.throws IN ('L','R') THEN 1 ELSE 0 END)
               FROM pa p JOIN games g ON g.id = p.game_id WHERE g.canonical = 1 AND g.level = ? AND g.season = ?"""
        (gp, npa, nlet, npit, ncnt, ncok, nres, nbh, npid, nbid, nip, nct, nth) = con.execute(q, (level, s)).fetchone()
        ngames = con.execute("SELECT COUNT(*) FROM games WHERE canonical = 1 AND level = ? AND season = ?", (level, s)).fetchone()[0]
        ncat = con.execute("""SELECT COUNT(DISTINCT l.game_id) FROM lineups l JOIN games g ON g.id = l.game_id
                              WHERE g.canonical = 1 AND g.level = ? AND g.season = ? AND
                                    (LOWER(l.position) LIKE 'c' OR LOWER(l.position) LIKE 'c/%' OR LOWER(l.position) LIKE '%/c'
                                     OR LOWER(l.player) LIKE 'c %')""", (level, s)).fetchone()[0]
        res.append(dict(source=f"College play-by-play {level}", level=level, season=s, games=ngames, games_with_pas=gp,
                        pas=npa, pas_with_pitch_letters=nlet, pitches=npit,
                        pitch_type=0.0, velocity=0.0, location=0.0,
                        pitch_order=_pct(nlet, npa), count=_pct(ncok, npa), count_stated=_pct(ncnt, npa),
                        result=_pct(nres, npa), batter_hand=_pct(nbh, npa), pitcher_hand=_pct(nth, npa),
                        pitcher_id=_pct(npid, npa), batter_id=_pct(nbid, npa), catcher_id=_pct(ncat, ngames),
                        contact_type=_pct(nct, nip),
                        notes="pitch-level = the PA's ball/strike/foul letters; ids are names (team + name); catcher = "
                              "starting catcher from the lineup (% of games)"))
    return res


# ------------------------------------------------------------------------------------------------------------ HS
def hs_all():
    con = sqlite3.connect(f"file:{HS_DB}?mode=ro", uri=True)
    res = []
    for (s,) in con.execute("SELECT DISTINCT season FROM hs_games WHERE season < 2026 ORDER BY season").fetchall():
        check_rows([s], "hs")
        q = """SELECT COUNT(DISTINCT p.game_id), COUNT(*),
                      SUM(CASE WHEN p.pitch_type IS NOT NULL AND p.pitch_type != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.velo IS NOT NULL THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.seq IS NOT NULL THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.count_ok = 1 THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.outcome IS NOT NULL AND p.outcome != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.bats IN ('L','R','S','B') THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.pitcher_id IS NOT NULL AND p.pitcher_id != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.batter_id IS NOT NULL AND p.batter_id != '' THEN 1 ELSE 0 END),
                      SUM(CASE WHEN p.throws IN ('L','R') THEN 1 ELSE 0 END)
               FROM hs_pitch p JOIN hs_games g ON g.game_id = p.game_id WHERE g.season = ?"""
        gp, n, npt, nv, nord, ncnt, nres, nbh, npid, nbid, nth = con.execute(q, (s,)).fetchone()
        ngames = con.execute("SELECT COUNT(*) FROM hs_games WHERE season = ?", (s,)).fetchone()[0]
        nfull = con.execute("""SELECT COUNT(*) FROM hs_games g JOIN hs_game_qc q ON q.game_id = g.game_id
                               WHERE g.season = ? AND q.full_log = 1""", (s,)).fetchone()[0]
        nip, nct = con.execute("""SELECT SUM(CASE WHEN p.in_play = 1 THEN 1 ELSE 0 END),
                                         SUM(CASE WHEN p.in_play = 1 AND p.bip_type IS NOT NULL AND p.bip_type != '' THEN 1 ELSE 0 END)
                                  FROM hs_pa p JOIN hs_games g ON g.game_id = p.game_id WHERE g.season = ?""", (s,)).fetchone()
        res.append(dict(source="HS / travel (Perfect Game)", level="HS", season=s, games=ngames, games_full_log=nfull,
                        games_with_pitches=gp, pitches=n, pitch_type=_pct(npt, n), velocity=_pct(nv, n), location=0.0,
                        pitch_order=_pct(nord, n), count=_pct(ncnt, n), result=_pct(nres, n), batter_hand=_pct(nbh, n),
                        pitcher_hand=_pct(nth, n), pitcher_id=_pct(npid, n), batter_id=_pct(nbid, n), catcher_id=0.0,
                        contact_type=_pct(nct, nip),
                        notes="no location and no catcher; contact type = the PA's batted-ball type"))
    return res


def _job(spec):
    kind = spec[0]
    if kind == "sc":
        return [statcast_season(spec[1:])]
    if kind == "api":
        return [statsapi_season(spec[1:])]
    if kind == "college":
        return college_level(spec[1])
    if kind == "hs":
        return hs_all()


def jobs():
    j = []
    for lv in ("MLB", "AAA", "A"):
        for s in sorted(os.listdir(os.path.join(STATCAST, lv))):
            if s.isdigit() and int(s) < 2026:
                j.append(("sc", lv, int(s)))
    for lv in ("AAA", "AA", "A+", "A", "ROK"):
        seasons = sorted({int(f.split("_")[1]) for f in os.listdir(os.path.join(STATSAPI, lv)) if f.startswith("pitches_")})
        j += [("api", lv, s) for s in seasons if s < 2026]
    j += [("college", "D1"), ("college", "D2"), ("college", "D3"), ("hs",)]
    return j


def summarise(rows):
    """per source x level: seasons range, total games / pitches, pitch-weighted coverage per field"""
    df = pd.DataFrame(rows)
    out = []
    for (src, lv), g in df.groupby(["source", "level"], sort=False):
        w = g["pitches"].astype(float)
        d = dict(source=src, level=lv, seasons=f"{int(g.season.min())}-{int(g.season.max())}", n_seasons=len(g),
                 games=int(g["games"].sum()), pitches=int(w.sum()))
        for f in FIELDS:
            v = g[f].astype(float)
            d[f] = round(float((v * w).sum() / w.sum()), 1) if w.sum() else None
        out.append(d)
    return out


def write_md(rows, summ, path):
    L = ["# V1.4 B0 data inventory (generated by hitter_data.v14_inventory)", "",
         "Coverage = % of pitches with the field (contact type: % of balls in play; college catcher: % of games with a "
         "starting catcher in the lineup; college counts and order: % of PAs). Seasons through 2025 only.", "",
         "| source | level | seasons | games | pitches | " + " | ".join(FIELDS) + " |",
         "|---|---|---|---|---|" + "---|" * len(FIELDS)]
    for d in summ:
        L.append(f"| {d['source']} | {d['level']} | {d['seasons']} | {d['games']:,} | {d['pitches']:,} | " +
                 " | ".join("" if d[f] is None else f"{d[f]:.0f}" for f in FIELDS) + " |")
    L += ["", "## By season", "", "| source | season | games | pitches | " + " | ".join(FIELDS) + " |",
          "|---|---|---|---|" + "---|" * len(FIELDS)]
    for d in rows:
        L.append(f"| {d['source']} | {d['season']} | {d['games']:,} | {d['pitches']:,} | " +
                 " | ".join("" if d.get(f) is None else f"{d[f]:.0f}" for f in FIELDS) + " |")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(L) + "\n")


def main():
    ensure_dirs()
    J = jobs()
    log(f"inventory: {len(J)} jobs")
    res = pool_map(_job, J, workers=int(os.environ.get("V14_WORKERS", "8")))
    rows = [r for part in res for r in part if r]
    summ = summarise(rows)
    dump_json(dict(rows=rows, summary=summ), os.path.join(OUT, "inventory_v14.json"))
    write_md(rows, summ, os.path.join(OUT, "inventory_v14.md"))
    write_manifest("b0_inventory", [STATCAST, STATSAPI, COLLEGE_DB, HS_DB], seasons={"all": "every season < 2026"},
                   row_counts={f"{d['source']}": d["pitches"] for d in summ}, seeds={},
                   outputs=[os.path.join(OUT, "inventory_v14.json")],
                   extra=dict(note="statcast/statsapi dirs hashed file by file; 2026 directories/files skipped unread"))
    log("inventory done")


if __name__ == "__main__":
    main()
