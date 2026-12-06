"""Job 4, Part 1: writes v14/job4/PART1_tables.md from $PITCHIQ_DATA/fits/v14/job4/part1.json (old rulebook bands, Single-A
and MLB), the B5B6 part of the new build ($PITCHIQ_DATA/fits/v14/bundle/parts/B.json, called-zone bands) and per_count.json."""
import json, os
DATA = os.environ["PITCHIQ_DATA"]; ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P1 = json.load(open(os.path.join(DATA, "fits", "v14", "job4", "part1.json")))
NEW = json.load(open(os.path.join(DATA, "fits", "v14", "bundle", "parts", "B.json")))["B5B6"]
PC = json.load(open(os.path.join(DATA, "fits", "v14", "job4", "per_count.json")))
K = ["Fastball", "Curveball", "Slider", "Change-Up", "other"]; I = ["chase_up", "chase_down", "chase_away"]
G = ["first", "ahead", "even", "behind", "two_strikes"]
f6 = lambda v: " ".join(f"{x:.3f}" for x in v)
L = ["# V1.4 job 4, Part 1: chase cells side by side", "",
     "Rates in the outcome order ball, hbp, called, whiff, foul, inplay. *Band raw* = before the pull; *band pulled* = after "
     "(300 pseudo-pitches toward the kind's band rate over all counts); *all* = every located pitch of that kind and count group. "
     "Ratio = pulled ÷ all. Check = ball ratio above 1 and in-play ratio below 1.", "",
     "**Old bands** = the rulebook zone (as in the job 3 bundle). **New bands** = the zone as called, per season and batter side "
     "(the job 4 bundle). MLB columns use the old rulebook bands (MLB's called side edge is close to the rulebook line); "
     "MLB with its own called zone, by single count, is in the last table.", ""]
for name, src in (("Single-A, old bands", P1["A"]["as_built"]), ("Single-A, new bands (job 4 bundle)", None), ("MLB, old bands", P1["MLB"]["as_built"])):
    L += [f"## {name}", "", "| Kind | Intent | Count group | Band pitches | Band raw | Band pulled | All | Ratio | Check |", "|---|---|---|---|---|---|---|---|---|"]
    for k in K:
        for it in I:
            for g in G:
                if src is None:
                    r = NEW["rates"][f"{k}|{it}|{g}"]; n = NEW["cells"][k][it][g]["band_pitches"]
                    raw, pul, al = r["raw"], r["pulled"], r["all"]; rat = NEW["chase"][k][it][g]
                else:
                    r = src[f"{k}|{it}|{g}"]; n = r["n"]; raw, pul, al, rat = r["raw"], r["pulled"], r["all"], r["ratio"]
                ok = rat[0] > 1 and rat[5] < 1
                L.append(f"| {k} | {it} | {g} | {n:,} | {f6(raw)} | {f6(pul)} | {f6(al)} | {f6(rat)} | {'ok' if ok else '**fails**'} |")
    L.append("")
L += ["## By single count, called-zone bands, Single-A beside MLB (raw band rate ÷ all-pitch rate; no pull)", "",
      "| Kind | Intent | Count | A band pitches | A ball | A whiff | A in play | MLB band pitches | MLB ball | MLB whiff | MLB in play |", "|---|---|---|---|---|---|---|---|---|---|---|"]
for k in K[:4]:
    for it in I:
        for c in ["0-0", "0-1", "1-1", "1-0", "2-0", "2-1", "3-0", "3-1", "0-2", "1-2", "2-2", "3-2", "two_strikes"]:
            a, m = PC["A"][f"{k}|{it}|{c}"], PC["MLB"][f"{k}|{it}|{c}"]
            r = lambda v, o: f"{v['ratio'][o]:.2f}" if v["ratio"][o] == v["ratio"][o] else "-"
            L.append(f"| {k} | {it} | {c} | {a['n']:,} | {r(a,0)} | {r(a,3)} | {r(a,5)} | {m['n']:,} | {r(m,0)} | {r(m,3)} | {r(m,5)} |")
L += ["", "## Other checks", ""]
for lv in ("A", "MLB"):
    c = P1[lv]["count_check"]; h = P1[lv]["hbp_by_side"]
    L.append(f"- {lv}: walk rows at 3 balls {c['walk_rows_at_3_balls']:.4f} of {c['walk_rows']:,}; strikeout rows at 2 strikes "
             f"{c['strikeout_rows_at_2_strikes']:.4f} of {c['strikeout_rows']:,} (so the count is the one before the pitch); "
             f"hit-by-pitch share on the inside half {h['inside_half']:.4f}, away half {h['away_half']:.6f} (so the away sign is right).")
    L.append(f"- {lv} raw descriptions: " + ", ".join(f"{k} {v:,}" for k, v in P1[lv]["raw_descriptions"].items()))
L.append("- Called side edges by season and side (inside / away, ft): " + "; ".join(
    f"{lv} {k} {v['in']:.3f}/{v['away']:.3f}" for lv in ("A", "MLB") for k, v in sorted(P1[lv]["called_edges"].items())))
open(os.path.join(ROOT, "v14", "job4", "PART1_tables.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
print("v14/job4/PART1_tables.md written")
