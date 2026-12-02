"""V1.4 B3: wild pitches and passed balls by height x catcher, per level, where the data can say. 2026 is never opened
(the Retrosheet 2026 file isn't present and is never asked for; guard_2026 on every load).

  MLB      Retrosheet (2021-2025) labels each WP / PB with the pitch it happened on (pitch strings accumulate within a PA);
           games are matched to Statcast (date, home team, game number; kept only when the PA counts agree and >= 95% of PAs
           have the same pitch count), so each labelled pitch gets its Statcast height, kind and catcher (fielder_2).
           Rates per pitch with a runner on, by height band x kind; a logistic with catcher and pitcher random effects.
  AAA / A  no labels on the pitch rows: a proxy, "a runner advanced between two pitches of the same PA on a pitch not put
           in play" (WP + PB + steals + balks). The proxy's height profile is checked against the labels at MLB.
  college  WP / PB per half-inning from the play text, the fielding team's starting catcher: catcher spread (Poisson
           log-normal, moments). Height: not identifiable (no location).
  HS       WP / PB mentions per PA (play text): kind mix of the PA as a proxy for height. No catcher, no location: height
           and catcher not identifiable.

    python -m hitter_data.v14_wp     # -> fits/v14/wp_by_height_v14.json / .md
"""
import io
import os
import re
import sys
import zipfile

import numpy as np
import pandas as pd

from . import v14_common as C
from .guard_2026 import check_rows, check_season

SEASONS = (2021, 2022, 2023, 2024, 2025)
RETRO_TEAM = {"ANA": "LAA", "ARI": "AZ", "ATL": "ATL", "BAL": "BAL", "BOS": "BOS", "CHA": "CWS", "CHN": "CHC", "CIN": "CIN",
              "CLE": "CLE", "COL": "COL", "DET": "DET", "HOU": "HOU", "KCA": "KC", "LAN": "LAD", "MIA": "MIA", "MIL": "MIL",
              "MIN": "MIN", "NYA": "NYY", "NYN": "NYM", "OAK": "OAK", "ATH": "ATH", "PHI": "PHI", "PIT": "PIT", "SDN": "SD",
              "SEA": "SEA", "SFN": "SF", "SLN": "STL", "TBA": "TB", "TEX": "TEX", "TOR": "TOR", "WAS": "WSH"}
NON_PA = ("SB", "CS", "PO", "POCS", "WP", "PB", "BK", "DI", "OA", "FLE", "NP", "OBS")
PITCH_LETTERS = set("BCFHIKLMOPQRSTUVXY")
HEIGHT = ("dirt (<= -1.0 ft below zone)", "very low (-1.0 to -0.5)", "low (-0.5 to bottom)", "zone lower half",
          "zone upper half", "above zone")
SC_KIND = {"FF": 0, "SI": 0, "FT": 0, "FC": 0, "FA": 0, "CU": 1, "KC": 1, "CS": 1, "SV": 1, "SL": 2, "ST": 2,
           "CH": 3, "FS": 3, "FO": 3, "SC": 3}
KINDS = ("FB", "CB", "SL", "CH")


# =================================================================================================== Retrosheet
def _event_head(ev):
    return re.split(r"[/.+;]", ev, maxsplit=1)[0]


def retro_season(season):
    """-> (games, labels). A PA = consecutive play records of the same batter in the same half-inning, until a record
    whose event is a batting event (not SB / CS / PO / WP / PB / BK / DI / OA / FLE / NP). A partial PA cut by the end of
    a half-inning is its own PA (Statcast counts it too). k = pitches thrown so far in the PA (the pitch strings
    accumulate); the WP / PB happened on pitch k."""
    check_season(season)
    p = os.path.join(C.RETRO, f"{season}eve.zip")
    games, labels = [], []
    with zipfile.ZipFile(p) as z:
        for name in z.namelist():
            if not name.upper().endswith((".EVA", ".EVN")):
                continue
            txt = z.read(name).decode("latin-1")
            gid, info, counts = None, {}, []
            cur_bat = cur_half = None
            ended = True

            def close():
                if gid is not None:
                    games.append(dict(gid=gid, date=info.get("date"), number=int(info.get("number", "0") or 0),
                                      home=gid[:3], gametype=info.get("gametype", ""), n_pa=len(counts), pa_pitches=list(counts)))
            for line in txt.splitlines():
                parts = line.split(",")
                if parts[0] == "id":
                    close()
                    gid, info, counts = parts[1], {}, []
                    cur_bat = cur_half = None
                    ended = True
                elif parts[0] == "info" and len(parts) >= 3:
                    info[parts[1]] = parts[2]
                elif parts[0] == "play" and len(parts) >= 7:
                    inn, half, bat, pitches, ev = parts[1], parts[2], parts[3], parts[5], ",".join(parts[6:])
                    head = _event_head(ev)
                    if head == "NP" and not pitches.strip("."):
                        continue
                    if ended or bat != cur_bat or (inn, half) != cur_half:
                        counts.append(0)
                        cur_bat, cur_half = bat, (inn, half)
                    k = sum(ch in PITCH_LETTERS for ch in pitches)
                    counts[-1] = max(counts[-1], k)
                    toks = re.split(r"[+;]", ev.split(".")[0])
                    for tag in ("WP", "PB"):
                        if any(t.startswith(tag) for t in toks):
                            labels.append(dict(gid=gid, pa=len(counts) - 1, k=k, kind=tag))
                    ended = not any(head.startswith(x) for x in NON_PA)
            close()
    return pd.DataFrame(games), pd.DataFrame(labels)


def retro_all():
    gs, ls = [], []
    for s in SEASONS:
        g, l = retro_season(s)
        g["season"] = s
        l["season"] = s
        gs.append(g)
        ls.append(l)
    g, l = pd.concat(gs, ignore_index=True), pd.concat(ls, ignore_index=True)
    check_rows(g["season"], "B3 retrosheet games")
    return g[g["gametype"].isin(["regular", ""])], l


def match_games(rg, sc):
    """rg: retrosheet games; sc: statcast pitches -> mapping gid -> game_pk (PA counts agree, >= 95% PA pitch counts)"""
    sg = sc.groupby("game_pk").agg(date=("game_date", "first"), home=("home_team", "first"),
                                   n_pa=("at_bat_number", "nunique"), max_ab=("at_bat_number", "max")).reset_index()
    pc = sc.groupby(["game_pk", "at_bat_number"])["pitch_number"].max()
    sg = sg.sort_values("game_pk")
    sg["nth"] = sg.groupby(["date", "home"]).cumcount() + 1
    sg["n_same"] = sg.groupby(["date", "home"])["game_pk"].transform("size")
    key = {(r.date, r.home, r.nth): r for r in sg.itertuples()}
    out, stats = {}, dict(retro_games=len(rg), matched=0, pa_mismatch=0, pitch_mismatch=0, not_found=0)
    for r in rg.itertuples():
        date = (r.date or "").replace("/", "-")
        home = RETRO_TEAM.get(r.home, r.home)
        nth = max(r.number, 1)
        s = key.get((date, home, nth))
        if s is None and home == "OAK":
            s = key.get((date, "ATH", nth))
        if s is None:
            stats["not_found"] += 1
            continue
        if s.n_pa != r.n_pa or s.max_ab != r.n_pa:
            stats["pa_mismatch"] += 1
            continue
        sp = pc.loc[s.game_pk].reindex(range(1, r.n_pa + 1)).to_numpy()
        same = np.mean(np.asarray(r.pa_pitches) == sp)
        if same < 0.95:
            stats["pitch_mismatch"] += 1
            continue
        out[r.gid] = int(s.game_pk)
        stats["matched"] += 1
    return out, stats


def height_band(dz, h):
    return np.select([dz <= -1.0, dz <= -0.5, dz <= 0, dz <= h / 2, dz <= h], [0, 1, 2, 3, 4], 5)


def mlb_section():
    from .v14_cache import load
    sc = load("sc_MLB", SEASONS)
    check_rows(sc["game_date"], "B3 statcast MLB", kind="date")
    rg, rl = retro_all()
    gmap, stats = match_games(rg, sc)
    rl = rl[rl["gid"].isin(gmap)].copy()
    rl["game_pk"] = rl["gid"].map(gmap)
    rl["at_bat_number"] = rl["pa"] + 1
    rl["pitch_number"] = rl["k"]
    m = sc[sc["game_pk"].isin(set(gmap.values()))].copy()
    lab = rl.groupby(["game_pk", "at_bat_number", "pitch_number", "kind"]).size().unstack(fill_value=0).reset_index()
    for c in ("WP", "PB"):
        if c not in lab.columns:
            lab[c] = 0
    m = m.merge(lab[["game_pk", "at_bat_number", "pitch_number", "WP", "PB"]], on=["game_pk", "at_bat_number", "pitch_number"], how="left")
    m[["WP", "PB"]] = m[["WP", "PB"]].fillna(0).clip(0, 1)
    stats["labels"] = int(len(rl))
    stats["labels_on_pitch_rows"] = int(m["WP"].sum() + m["PB"].sum())
    on = m["on_1b"].notna() | m["on_2b"].notna() | m["on_3b"].notna()
    stats["labels_bases_empty_dropped"] = int((m.loc[~on, "WP"] + m.loc[~on, "PB"]).sum())
    m = m[on & m["plate_z"].notna() & m["sz_bot"].notna()].copy()
    m["kind"] = m["pitch_type"].map(SC_KIND).fillna(-1).astype(int)
    m = m[m["kind"] >= 0]
    h = (m["sz_top"] - m["sz_bot"]).to_numpy()
    m["hb"] = height_band((m["plate_z"] - m["sz_bot"]).to_numpy(), h)
    m["any"] = ((m["WP"] + m["PB"]) > 0).astype(int)
    out = dict(match=stats, pitches_with_runner_on=int(len(m)), events=dict(WP=int(m["WP"].sum()), PB=int(m["PB"].sum())))
    # raw rates by height x kind, game-clustered SE
    tab = {}
    for hb in range(6):
        tab[HEIGHT[hb]] = {}
        for k in range(4):
            x = m[(m["hb"] == hb) & (m["kind"] == k)]
            row = dict(n=int(len(x)))
            for ev in ("any", "WP", "PB"):
                if len(x) >= 200:
                    mu, se = C.cluster_boot_mean(x[ev].to_numpy(float), x["game_pk"].to_numpy(), B=1000, seed=C.SEED + hb * 10 + k)
                    row[ev] = dict(rate=mu, se=se, events=int(x[ev].sum()))
            tab[HEIGHT[hb]][KINDS[k]] = row
    out["rates_by_height_kind"] = tab
    # catcher and pitcher random effects
    cells = (m["hb"] * 4 + m["kind"]).to_numpy(np.int64)
    res = {}
    for ev in ("any", "WP", "PB"):
        cu, ci = np.unique(m["fielder_2"].fillna(0).astype(np.int64).to_numpy(), return_inverse=True)
        pu, pi = np.unique(m["pitcher"].fillna(0).astype(np.int64).to_numpy(), return_inverse=True)
        D = C.Design([("cell", C.onehot(cells, 24), "fixed"),
                      ("catcher", C.onehot(ci.ravel(), len(cu)), "random"),
                      ("pitcher", C.onehot(pi.ravel(), len(pu)), "random")])
        y = m[ev].to_numpy(float)
        r = C.fit_logit(D, y, em_iter=4)
        # SE of the catcher SD: catcher bootstrap of the moment estimate, holding the fit
        sd_c, sd_p = float(np.sqrt(r["tau2"]["catcher"])), float(np.sqrt(r["tau2"]["pitcher"]))
        res[ev] = dict(catcher_sd_logit=sd_c, pitcher_sd_logit=sd_p, catchers=int(len(cu)), pitchers=int(len(pu)),
                       catcher_plus1sd_vs_minus1sd_ratio=float(np.exp(2 * sd_c)),
                       cell_logit={f"{HEIGHT[c // 4]}|{KINDS[c % 4]}": float(r["beta"][D.sl('cell')][c]) for c in range(24)})
    out["random_effects"] = res
    # validation set for the proxy: the proxy computed at MLB on the same pitches
    out["proxy_check"] = proxy_rates(sc, labels=m)
    return out


# =================================================================================================== MiLB proxy
def proxy_flags(sc):
    """per pitch: did a runner advance between this pitch and the next pitch of the same PA, on a pitch not in play?"""
    d = sc.sort_values(["game_pk", "at_bat_number", "pitch_number"]).copy()
    g = d.groupby(["game_pk", "at_bat_number"], sort=False)
    nxt = {c: g[c].shift(-1) for c in ("on_1b", "on_2b", "on_3b", "bat_score")}
    has_next = g["pitch_number"].shift(-1).notna()
    adv = np.zeros(len(d), bool)
    b1, b2, b3 = d["on_1b"].to_numpy(), d["on_2b"].to_numpy(), d["on_3b"].to_numpy()
    n1, n2, n3 = nxt["on_1b"].to_numpy(), nxt["on_2b"].to_numpy(), nxt["on_3b"].to_numpy()
    scored = (nxt["bat_score"].to_numpy() > d["bat_score"].to_numpy())
    with np.errstate(invalid="ignore"):
        adv |= ~np.isnan(b1) & ((n2 == b1) | (n3 == b1))
        adv |= ~np.isnan(b2) & (n3 == b2)
        adv |= ~np.isnan(b3) & scored & np.isnan(n3)
    nonplay = d["description"].isin(["ball", "blocked_ball", "called_strike", "swinging_strike", "swinging_strike_blocked"]).to_numpy()
    d["proxy"] = (adv & has_next.to_numpy() & nonplay).astype(int)
    return d


def proxy_rates(sc, labels=None):
    d = proxy_flags(sc)
    on = d["on_1b"].notna() | d["on_2b"].notna() | d["on_3b"].notna()
    d = d[on & d["plate_z"].notna() & d["sz_bot"].notna()].copy()
    d["kind"] = d["pitch_type"].map(SC_KIND).fillna(-1).astype(int)
    d = d[d["kind"] >= 0]
    d["hb"] = height_band((d["plate_z"] - d["sz_bot"]).to_numpy(), (d["sz_top"] - d["sz_bot"]).to_numpy())
    out = dict(pitches=int(len(d)), proxy_events=int(d["proxy"].sum()), by_height={})
    for hb in range(6):
        x = d[d["hb"] == hb]
        if len(x) >= 200:
            mu, se = C.cluster_boot_mean(x["proxy"].to_numpy(float), x["game_pk"].to_numpy(), B=1000, seed=C.SEED + hb)
            out["by_height"][HEIGHT[hb]] = dict(n=int(len(x)), rate=mu, se=se)
    if labels is not None:
        j = d.merge(labels[["game_pk", "at_bat_number", "pitch_number", "any"]], on=["game_pk", "at_bat_number", "pitch_number"], how="inner")
        out["share_of_proxy_events_that_are_labelled_wp_pb"] = float(j.loc[j["proxy"] == 1, "any"].mean()) if (j["proxy"] == 1).any() else None
        out["share_of_labelled_wp_pb_caught_by_proxy"] = float(j.loc[j["any"] == 1, "proxy"].mean()) if (j["any"] == 1).any() else None
    return out


def milb_section():
    from .v14_cache import load, SC_SEASONS
    out = {}
    for lv in ("AAA", "A"):
        sc = load(f"sc_{lv}", SC_SEASONS[lv])
        check_rows(sc["game_date"], f"B3 statcast {lv}", kind="date")
        out[lv] = proxy_rates(sc)
        out[lv]["label"] = "PROXY: runner advanced on a non-contact pitch (WP + PB + steals + balks); no per-pitch WP label"
    return out


# =================================================================================================== college, HS
def college_section():
    from .v14_cache import load
    out = {}
    for lv in ("D1", "D2", "D3"):
        p = load(f"college_{lv}", SEASONS, columns=["season", "g", "top", "cid"])
        gt = load(f"college_{lv}_games", SEASONS)
        check_rows(p["season"], f"B3 college {lv}")
        half = p.groupby(["season", "g", "top"]).agg(n=("cid", "size"), cid=("cid", "first")).reset_index()
        gt2 = gt.set_index(["season", "g"])
        half = half.join(gt2[["wp_top", "pb_top", "wp_bot", "pb_bot"]], on=["season", "g"])
        half["wp"] = np.where(half["top"] == 1, half["wp_top"], half["wp_bot"])     # top half: home team fields
        half["pb"] = np.where(half["top"] == 1, half["pb_top"], half["pb_bot"])
        half = half[half["cid"] != 0]
        res = dict(halves=int(len(half)), pitches=int(half["n"].sum()), wp=int(half["wp"].sum()), pb=int(half["pb"].sum()))
        for ev in ("wp", "pb"):
            cs = half.groupby(["season", "cid"]).agg(y=(ev, "sum"), n=("n", "sum")).reset_index()
            cs = cs[cs["n"] >= 300]
            mu = cs["y"].sum() / cs["n"].sum()
            e = mu * cs["n"]
            tau2 = max(((cs["y"] - e) ** 2 - e).sum() / (e ** 2).sum(), 0.0)
            rng = np.random.default_rng(C.SEED)
            reps = []
            arr = cs[["y", "n"]].to_numpy(float)
            for _ in range(1000):
                ix = rng.integers(0, len(arr), len(arr))
                a = arr[ix]
                m_ = a[:, 0].sum() / a[:, 1].sum()
                ee = m_ * a[:, 1]
                reps.append(np.sqrt(max(((a[:, 0] - ee) ** 2 - ee).sum() / (ee ** 2).sum(), 0.0)))
            res[ev] = dict(rate_per_pitch=float(mu), catcher_seasons=int(len(cs)), catcher_sd_log=float(np.sqrt(tau2)),
                           catcher_sd_log_se=float(np.std(reps, ddof=1)),
                           plus1sd_vs_minus1sd_ratio=float(np.exp(2 * np.sqrt(tau2))))
        res["height"] = "NOT IDENTIFIABLE: college play-by-play has no pitch location (or type)"
        res["catcher_note"] = "the fielding team's starting catcher (lineup); mid-game changes not seen"
        out[lv] = res
    return out


def hs_section():
    from .v14_cache import load
    p = load("hs", SEASONS[1:], columns=["season", "g", "game_id", "pa", "pn", "bi", "kind"])
    w = load("hs_wp", SEASONS[1:])
    check_rows(p["season"], "B3 hs")
    pa = p.groupby(["season", "game_id", "pa"]).agg(n=("pn", "size"), bi=("bi", "first"),
                                                    cb=("kind", lambda s: (s == 1).sum()), sl=("kind", lambda s: (s == 2).sum()),
                                                    ch=("kind", lambda s: (s == 3).sum()), g=("g", "first")).reset_index()
    pa = pa.merge(w[["season", "game_id", "pa", "wp", "pb"]], on=["season", "game_id", "pa"], how="left").fillna({"wp": 0, "pb": 0})
    pa = pa[pa["bi"] > 0].copy()
    pa["y"] = ((pa["wp"] + pa["pb"]) > 0).astype(int)
    pa["game"] = pa["season"].astype(np.int64) * 1_000_000 + pa["g"]
    X = np.column_stack([np.log(pa["n"]), pa["cb"] / pa["n"], pa["sl"] / pa["n"], pa["ch"] / pa["n"]])
    D = C.Design([("const", C.dense_cols(np.ones(len(pa))), "fixed"), ("x", C.dense_cols(X), "fixed")])
    y = pa["y"].to_numpy(float)
    r = C.fit_logit(D, y)
    s = D.sl("x")
    se, _ = C.cluster_sandwich_se(D, r["beta"], y, pa["game"].to_numpy(), list(range(s.start, s.stop)))
    names = ["log pitches in PA", "curveball share", "slider share", "change-up share"]
    return dict(pas_with_runner_on=int(len(pa)), pas_with_wp_or_pb=int(y.sum()),
                coefficients={nm: dict(logit=float(r["beta"][s][i]), se=float(se[i])) for i, nm in enumerate(names)},
                height="NOT IDENTIFIABLE: no pitch location in the HS log; the PA's kind mix is the only height proxy",
                catcher="NOT IDENTIFIABLE: no catcher in the HS log",
                note="WP / PB from the PA's play text (seasons 2023-2025 with text); a PA-level, not pitch-level, label")


def main():
    C.ensure_dirs()
    out = dict(about="V1.4 B3 wild pitches / passed balls by height x catcher (hitter_data.v14_wp). PROPOSED.",
               seasons=list(SEASONS))
    out["MLB"] = mlb_section()
    C.log("B3 MLB done")
    out["MiLB_proxy"] = milb_section()
    C.log("B3 MiLB done")
    out["college"] = college_section()
    C.log("B3 college done")
    out["HS"] = hs_section()
    C.log("B3 HS done")
    out["identifiability"] = {"MLB": "height and catcher: measured (Retrosheet labels + Statcast)",
                              "AAA/A": "height: proxy only (steals mixed in); catcher: fielder_2 exists but labels are proxies",
                              "D1/D2/D3": "height NOT identifiable; catcher measured (starting catcher)",
                              "HS": "height NOT identifiable (kind proxy only); catcher NOT identifiable"}
    C.dump_json(out, os.path.join(C.OUT, "wp_by_height_v14.json"))
    write_md(out, os.path.join(C.OUT, "wp_by_height_v14.md"))
    C.write_manifest("b3_wp", [C.RETRO] + [os.path.join(C.CACHE, f) for f in sorted(os.listdir(C.CACHE)) if f.endswith(".parquet")],
                     seasons={"all": list(SEASONS)}, row_counts={"mlb_pitches_runner_on": out["MLB"]["pitches_with_runner_on"],
                                                                 "mlb_events": out["MLB"]["events"]},
                     seeds={"bootstrap": C.SEED, "B": 1000}, outputs=[os.path.join(C.OUT, "wp_by_height_v14.json")])


def write_md(o, path):
    L = ["# V1.4 B3: wild pitches / passed balls by height x catcher (generated)", "", f"MLB match: {o['MLB']['match']}", "",
         "| height | " + " | ".join(KINDS) + " |", "|---|---|---|---|---|"]
    for hb, row in o["MLB"]["rates_by_height_kind"].items():
        L.append(f"| {hb} | " + " | ".join(
            (f"{row[k]['any']['rate'] * 1000:.2f} ({row[k]['any']['se'] * 1000:.2f}) n={row[k]['n']:,}" if "any" in row[k] else f"n={row[k]['n']:,}")
            for k in KINDS) + " |")
    L += ["", "(WP + PB per 1,000 pitches with a runner on; SE in brackets)", ""]
    for ev, r in o["MLB"]["random_effects"].items():
        L.append(f"- {ev}: catcher SD {r['catcher_sd_logit']:.3f} logit (+1 SD vs -1 SD catcher x{r['catcher_plus1sd_vs_minus1sd_ratio']:.2f}), pitcher SD {r['pitcher_sd_logit']:.3f}")
    L += ["", "MLB proxy check: " + str({k: v for k, v in o["MLB"]["proxy_check"].items() if k != "by_height"}), ""]
    for lv, r in o["MiLB_proxy"].items():
        L.append(f"- {lv} proxy by height (per 1,000): " + ", ".join(f"{k}: {v['rate'] * 1000:.1f}" for k, v in r["by_height"].items()))
    L.append("")
    for lv, r in o["college"].items():
        L.append(f"- {lv}: WP {r['wp']['rate_per_pitch'] * 1000:.2f}/1000 (catcher SD {r['wp']['catcher_sd_log']:.2f} +- {r['wp']['catcher_sd_log_se']:.2f}), "
                 f"PB {r['pb']['rate_per_pitch'] * 1000:.2f}/1000 (catcher SD {r['pb']['catcher_sd_log']:.2f} +- {r['pb']['catcher_sd_log_se']:.2f}); height not identifiable")
    L += ["", f"- HS: {o['HS']['coefficients']}; {o['HS']['height']}; {o['HS']['catcher']}"]
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(L) + "\n")


if __name__ == "__main__":
    main()
