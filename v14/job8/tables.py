"""V1.4 job 8: the markdown tables for REPORT_job8.md, from v14/job8/setups_measured.json.
    python -m v14.job8.tables > (stdout, pasted into the report by hand under the written answer)
"""
import json
import os

import numpy as np

from v14.job8 import run as R

NOUN = {"ball": "balls", "hbp": "HBPs", "called": "called strikes", "whiff": "whiffs", "foul": "fouls",
        "inplay": "balls in play"}
LEAD = {
    "S1 base: FB up -> off-speed chase_down": ("After a fastball up", "an off-speed pitch below the zone"),
    "S1 base: FB up -> off-speed strike": ("After a fastball up", "an off-speed strike"),
    "S1 bonus: FB rides up -> 12-6 CB / drop or split CH chase_down":
        ("After a riding fastball up", "a 12-6 curve or a drop/split changeup below the zone"),
    "S1 bonus: FB rides up -> 12-6 CB / drop or split CH strike":
        ("After a riding fastball up", "a 12-6 curve or a drop/split changeup for a strike"),
    "S2 base: FB in -> off-speed chase_away": ("After a fastball in", "an off-speed pitch off the outer edge"),
    "S2 base: FB in -> off-speed strike": ("After a fastball in", "an off-speed strike"),
    "S2 bonus: run/cut in -> sweeper/fade chase_away":
        ("After a running fastball in (a hard cutter in to an opposite-side hitter)",
         "a sweeper (a fading changeup) off the outer edge"),
    "S2 bonus: run/cut in -> sweeper/fade strike":
        ("After a running fastball in (a hard cutter in to an opposite-side hitter)",
         "a sweeper (a fading changeup) for a strike"),
    "S3 base: fastball -> changeup": ("After a fastball", "a changeup"),
    "S3 bonus: run -> fade CH, rides -> drop CH": ("After a running fastball (a riding one)",
                                                    "a fading (a dropping) changeup"),
    "S4 base: two off-speed -> fastball": ("After two off-speed pitches in a row", "a fastball"),
    "S4 bonus: two off-speed -> riding FB": ("After two off-speed pitches in a row", "a riding fastball"),
    "S5 base: fastball -> fastball": ("After a fastball", "another fastball"),
    "S7 base: FB high in zone, 2 strikes -> FB chase up":
        ("With two strikes, after a fastball high in the zone", "a fastball above the zone"),
    "S7 bonus: riding FB high -> riding FB chase up":
        ("With two strikes, after a riding fastball high in the zone", "another riding fastball above the zone"),
    "S9 base: 0-0 breaking ball called strike -> 0-1 pitch":
        ("After a 0-0 breaking ball taken for a called strike", "the 0-1 pitch"),
}


def s1(x, d=1):
    if x is None or (isinstance(x, float) and np.isnan(x)):
        return "n/a"
    return f"{x:+.{max(d, 2) if abs(x) < 0.1 else d}f}"


def rng(r, d=1):
    if not r or r[0] is None or np.isnan(r[0]):
        return "n/a"
    return f"{s1(r[0], d)} to {s1(r[1], d)}"


def rng_e(e, key, mo, d=1):
    """the range, or 'at bound' when the main outcome's shift sits at +-5 (sandwich SE not meaningful there)"""
    if mo in e.get("at_bound", []) and key.startswith("range90"):
        return "at bound (±5)"
    return rng(e.get(key, {}).get(mo), d)


def spans0(r):
    return bool(r) and r[0] is not None and not np.isnan(r[0]) and r[0] <= 0 <= r[1]


def fl(e):
    return " ⚑" if e.get("flag_main") else ""


def held(e):
    h = e.get("held_up")
    return "n/a" if h is None else ("yes" if h else "no")


def main_effect(e):
    mo = e["main_outcome"]
    if mo is None:
        return "no pitches", None, None
    pro = e["aimed_pp"][mo]
    ip = e.get("inplay_runs_per100_aimed")
    ips = "" if ip is None else f"; in play {s1(ip, 2)} runs/100 BIP"
    h = e.get("hs")
    if h is not None and abs(h["size"]) < abs(e["landed_logodds"][mo]):
        return f"{NOUN[mo]} **HS {s1(h['pp'])}** [pro {s1(pro)}] pp{ips}", h["pp"], "HS"
    return f"{NOUN[mo]} {s1(pro)} pp{ips}", pro, "pro"


def reading(e, val, which):
    lead, pay = LEAD.get(e["name"], (None, None))
    mo = e["main_outcome"]
    if lead is None or mo is None:
        return ""
    r = e.get("range90_pp_aimed", {}).get(mo)
    more = "more" if val >= 0 else "fewer"
    q = " (the range includes zero)" if spans0(r) and which == "pro" else ""
    hs = " (HS number)" if which == "HS" else ""
    return f"{lead}, {pay} gets {abs(val):.{2 if abs(val) < 0.1 else 1}f} {more} {NOUN[mo]} per 100{hs}{q}."


def alone_joint(e):
    if "alone_logodds_main" not in e:
        return "n/a"
    sh = e["shrink"]
    shs = "flipped" if sh == "flipped" else ("n/a" if sh is None else f"{100 * sh:.0f}%")
    return f"{e['alone_logodds_main']:+.3f} → {e['joint_logodds_main']:+.3f} ({shs})"


def hs_cell(e):
    h = e.get("hs")
    if h is None:
        return "—"
    return f"{h['size']:+.3f} (2022 {h['split1_2022']:+.3f}, 2023 {h['split2_2023']:+.3f})"


def val_cell(e):
    """run value per 100 payoff pitches (aimed), runs allowed, negative = good for the pitcher, with its 90% range"""
    v = e.get("value_runs_per100_aimed")
    if v is None:
        return "n/a"
    tag = " (HS)" if e.get("value_source") == "HS" else ""
    return f"**{v:+.3f}**{tag} [{e['range90_value'][0]:+.3f} to {e['range90_value'][1]:+.3f}]"


def drew_table(terms, doors):
    """Drew's table, sorted by run value (most runs saved first)"""
    L = ["| Setup | Pitches | Main effect (aimed) | Value, runs per 100 payoff pitches (aimed) [90%] | 90% range | "
         "Held up? | HS check | Alone → joint | Plain reading |", "|---|---|---|---|---|---|---|---|---|"]
    rows = []
    for e in terms:
        if e["part"] != "A" or e["setup"] == 6:
            continue
        me, val, which = main_effect(e)
        mo = e["main_outcome"]
        rows.append((e.get("value_runs_per100_aimed", np.inf),
                     f"| {e['name']} | {e['pitches']:,} | {me} | {val_cell(e)} | "
                     f"{rng_e(e, 'range90_pp_aimed', mo)} pp{fl(e)} | {held(e)} | {hs_cell(e)} | "
                     f"{alone_joint(e)} | {reading(e, val, which) if val is not None else ''} |"))
    for dn, label, pay in (("front door", "Front door (SI, inner third vs middle third)", "a sinker on the inner third"),
                           ("back door", "Back door (SL or FC, outer third vs middle third)",
                            "a slider or cutter on the outer third")):
        o = next(d for d in doors if d["door"] == dn and d["side"] == "opposite")
        s = next(d for d in doors if d["door"] == dn and d["side"] == "same")
        mo = o["main_outcome"]
        r = o.get("range90_pp_aimed", {}).get(mo)
        val = o["aimed_pp"][mo]
        q = " (the range includes zero)" if spans0(r) else ""
        same = (f" Same-side hitters: {s1(s['aimed_pp'][mo])} {NOUN[mo]} per 100, value "
                f"{s['value_runs_per100_aimed']:+.3f} runs per 100.")
        rows.append((o["value_runs_per100_aimed"],
                     f"| {label}, opposite-side hitter, ahead or even | {int(o['pitches_target']):,} vs "
                     f"{int(o['pitches_middle']):,} | {NOUN[mo]} {s1(val)} pp; in play "
                     f"{s1(o['inplay_runs_per100_aimed'], 2)} runs/100 BIP | {val_cell(o)} | {rng(r)} pp{fl(o)} | "
                     f"{held(o)} | — | n/a (not a term) | Against an opposite-side hitter ahead or even, {pay} instead "
                     f"of the middle third gets {abs(val):.{2 if abs(val) < 0.1 else 1}f} "
                     f"{'more' if val >= 0 else 'fewer'} {NOUN[mo]} per 100{q}.{same} |"))
    rows.sort(key=lambda x: x[0])
    return "\n".join(L + [r for _, r in rows])


def term_table(rows, label="Term"):
    L = [f"| {label} | Pitches | Main effect (aimed) | 90% range | Held up? | In play, runs/100 BIP (aimed) [90%] |",
         "|---|---|---|---|---|---|"]
    for e in rows:
        mo = e["main_outcome"]
        if mo is None:
            L.append(f"| {e['name']} | 0 | no pitches | n/a | n/a | n/a |")
            continue
        r = e.get("range90_pp_aimed", {}).get(mo)
        ip = e.get("inplay_runs_per100_aimed")
        L.append(f"| {e['name']} | {e['pitches']:,} | {NOUN[mo]} {s1(e['aimed_pp'][mo])} pp | {rng_e(e, 'range90_pp_aimed', mo)}{fl(e)} | {held(e)} | "
                 f"{s1(ip, 2)} [{rng(e.get('range90_inplay_aimed'), 2)}] |")
    return "\n".join(L)


def door_table(doors):
    L = ["| Door | Side | Pitches (third vs middle) | ball | hbp | called | whiff | foul | in play | Main (aimed) [90%] | "
         "In play, runs/100 BIP (aimed) [90%] | Held up? |", "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for d in doors:
        mo = d["main_outcome"]
        pp = d["landed_pp"]
        L.append(f"| {d['door']} | {d['side']} | {int(d['pitches_target']):,} vs {int(d['pitches_middle']):,} | "
                 + " | ".join(s1(pp[o]) for o in R.OUTC)
                 + f" | {NOUN[mo]} {s1(d['aimed_pp'][mo])} [{rng(d.get('range90_pp_aimed', {}).get(mo))}]{fl(d)} | "
                 f"{s1(d['inplay_runs_per100_aimed'], 2)} [{rng(d.get('range90_inplay_aimed'), 2)}] | {held(d)} |")
    return "\n".join(L)


def check_table(terms, doors):
    """Dec 6: each term's sandwich range next to its 50-re-draw range (main outcome, aimed pp), flagged when an end
    differs by more than a quarter of the sandwich width"""
    L = ["| Term | Main outcome | Sandwich 90% range (aimed pp) | 50 re-draws 5th–95th (aimed pp) | Flag | "
         "In play: sandwich | In play: 50 re-draws | Flag |", "|---|---|---|---|---|---|---|---|"]
    nf = ni = nn = 0
    for e in list(terms) + list(doors):
        mo = e["main_outcome"]
        if mo is None:
            continue
        nn += 1
        f1, f2 = e.get("flag_main"), e.get("flag_inplay")
        nf += bool(f1)
        ni += bool(f2)
        L.append(f"| {e['name']} | {mo} | {rng_e(e, 'range90_pp_aimed', mo, 2)} | "
                 f"{rng(e.get('redraw50_pp_aimed', {}).get(mo), 2)} | {'⚑' if f1 else ('' if f1 is not None else 'n/a')} | "
                 f"{rng(e.get('range90_inplay_aimed'), 2)} | {rng(e.get('redraw50_inplay_aimed'), 2)} | "
                 f"{'⚑' if f2 else ('' if f2 is not None else 'n/a')} |")
    head = (f"{nf} of {nn} rows flagged on the main outcome, {ni} on in-play value (⚑ = an end of the 50-re-draw "
            "range is more than a quarter of the sandwich range's width from the same end of the sandwich range).")
    return head + "\n\n" + "\n".join(L)


def corr_section(terms):
    C = np.load(os.path.join(R.OUT, "corr_partA.npy"))
    M = json.load(open(os.path.join(R.OUT, "main.json")))
    cols = M["corr_cols"]
    names = [terms[c]["name"] for c in cols]
    main = [i for i, c in enumerate(cols) if terms[c]["setup"] != 6]
    short = [names[i].split(":")[0] + (" " + names[i].split()[-1] if names[i].startswith(("S1", "S2")) else "")
             for i in main]
    L = ["Between the setups other than setup 6 (Pearson, on the fit pitches):", "",
         "| | " + " | ".join(short) + " |", "|---" * (len(main) + 1) + "|"]
    for a, i in enumerate(main):
        L.append(f"| {short[a]} | " + " | ".join("—" if i == k else ("n/a" if np.isnan(C[i, k]) else f"{C[i, k]:.2f}")
                                                for k in main) + " |")
    iu = np.triu_indices(len(cols), 1)
    v = C[iu]
    ok = ~np.isnan(v)
    order = np.argsort(-np.abs(v[ok]))[:30]
    L += ["", "The 30 largest correlations among all Part A terms (setup 6 included):", "",
          "| Term | Term | r |", "|---|---|---|"]
    ii, kk = iu[0][ok][order], iu[1][ok][order]
    for i, k, r in zip(ii, kk, v[ok][order]):
        L.append(f"| {names[i]} | {names[k]} | {r:.2f} |")
    L.append("")
    L.append(f"The full {len(cols)} × {len(cols)} matrix is in `$PITCHIQ_DATA/fits/v14/job8/corr_partA.npy` "
             "(order: the Part A terms of setups_measured.json).")
    return "\n".join(L)


def main():
    D = json.load(open(os.path.join(R.REPO_OUT, "setups_measured.json")))
    T, doors = D["terms"], D["doors"]
    print("## Drew's table\n")
    print(drew_table(T, doors))
    for role, title in (("platoon", "Part B: platoon (each tag vs the typical pitch of its kind)"),
                        ("location", "Part B: location, intent strike (each tag vs the typical pitch of its kind)"),
                        ("chase", "Part B: chase (each tag vs the typical pitch of its kind)")):
        print(f"\n## {title}\n")
        print(term_table([e for e in T if e["role"] == role]))
    print("\n## Part B: front door / back door (setup 8), read from the base cells\n")
    print(door_table(doors))
    print("\n## Setup 6: kind pairs\n")
    print(term_table([e for e in T if e["setup"] == 6 and e["role"] == "base"]))
    print("\n## Setup 6: tag pairs\n")
    print(term_table([e for e in T if e["setup"] == 6 and e["role"] == "bonus"]))
    print("\n## Sandwich ranges vs 50 real re-draws\n")
    print(check_table(T, doors))
    print("\n## Correlations between Part A terms\n")
    print(corr_section(T))


if __name__ == "__main__":
    main()
