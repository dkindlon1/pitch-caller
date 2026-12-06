"""Job 4, Part 3: the 'Job 4 rebuild' section of v14/REPORT_job2.md, from the job 3 bundle (git) and the new bundle."""
import json, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.environ["PITCHIQ_DATA"]
old = json.loads(subprocess.run(["git", "show", "f54dd2c:app/engine_v14_bundle.json"], cwd=ROOT, capture_output=True, text=True).stdout)
new = json.load(open(os.path.join(ROOT, "app", "engine_v14_bundle.json")))
P = json.load(open(os.path.join(DATA, "fits", "v14", "bundle", "parts", "B.json")))
b56, b4 = P["B5B6"], P["B4"]
K = ["Fastball", "Curveball", "Slider", "Change-Up", "other"]; I = ["chase_up", "chase_down", "chase_away"]
G = ["first", "ahead", "even", "behind", "two_strikes"]; O = ["ball", "hbp", "called", "whiff", "foul", "inplay"]
L = []
w = L.append
w("### Called-zone edges used for the bands and the spot thirds (ft; side edges from the plate's centre, top / bottom beyond `sz_top` / `sz_bot`)\n")
w("| Season, batter side | inside | away | top | bottom | takes measured (away / top) |\n|---|---|---|---|---|---|")
for k, v in sorted(b56["called_edges"].items()):
    w(f"| {k} | {v['in']:.3f} | {v['away']:.3f} | {v['top']:+.3f} | {v['bottom']:+.3f} | {v['away_takes']:,} / {v['top_takes']:,} |")
w(f"\nBefore: inside and away 0.829 (17/24 ft + the ball's radius), top and bottom +0.121 for every season and side.\n")
w("### Chase ratios, old → new (every cell changed). Logic check: ball ratio above 1 and in-play ratio below 1\n")
w("| Kind | Intent | Count group | Band pitches (new bands) | " + " | ".join(O) + " | check |\n|---|---|---|---|" + "---|" * 7)
fails = []
for k in K:
    for it in I:
        for g in G:
            a, c = old["chase"][k][it][g], new["chase"][k][it][g]
            n1 = b56["cells"][k][it][g]["band_pitches"]
            ok = c[0] > 1 and c[5] < 1
            if not ok: fails.append(f"{k} {it} {g}")
            w(f"| {k} | {it} | {g} | {n1:,} | " + " | ".join(f"{x:.3f} → {y:.3f}" for x, y in zip(a, c)) + f" | {'ok' if ok else '**fails**'} |")
w(f"\nCells failing the logic check after the fix: {len(fails)}: {', '.join(fails) if fails else 'none'}.\n")
w("### In-play adjustment (runs), wild-pitch chance, old → new\n")
w("| Kind | " + " | ".join(I) + " | wp |\n|---|---|---|---|---|")
for k in K:
    w(f"| {k} | " + " | ".join(f"{old['inplay_adj'][k][it]:+.4f} → {new['inplay_adj'][k][it]:+.4f}" for it in I) + f" | {old['wp'][k]:.4f} → {new['wp'][k]:.4f} |")
ch = [(key, loc, old["spots"][key][loc], new["spots"][key][loc]) for key in new["spots"] for loc in ("up", "down", "in", "away")]
sig = lambda v: v[0] > 0.010 and v[0] > 2 * v[1]
flip = [(key, loc, a, c) for key, loc, a, c in ch if sig(a) != sig(c)]
w(f"\n### Spot table\nAll {len(ch)} gains moved a little (zone pitches and thirds now come from the called zone). Largest change in a gain: "
  f"{max(abs(c[0] - a[0]) for _, _, a, c in ch):.4f} runs. Spots that crossed the 'more than 0.010 runs and 2 SE' line: {len(flip)}"
  + ("".join(f"\n- {key} {loc}: [{a[0]:+.4f}, {a[1]:.4f}] → [{c[0]:+.4f}, {c[1]:.4f}] ({'now suggested' if sig(c) else 'no longer suggested'})" for key, loc, a, c in flip)) + "\n")
sd = b4["sizes"]["D"]
w("### `runs.D` by the hitter's lineup group (Part 2)\n")
w(f"Pitch rows by the hitter's group: {', '.join(f'{g} {n:,}' for g, n in b4['D_group_rows'].items())} (`any` = no lineup spot; those rows count only in the `any` cells). "
  f"Each group cell = (its PAs × its own run chances + 50 × `D[count|outs|bases|any]`) ÷ (its PAs + 50). Effective size of a group cell = its distinct PAs:")
for g in ("top", "heart", "bottom"):
    v = sorted(sd[k]["pa"] for k in sd if k.endswith("|" + g))
    w(f"- {g}: median {v[len(v) // 2]:,} PAs, smallest {v[0]:,}, {sum(x < 100 for x in v)} cells under 100")
small = sorted((k for k in sd if sd[k]["pa"] < 100), key=lambda k: sd[k]["pa"])
w(f"\n{len(small)} of {len(sd)} cells have under 100 PAs (none of the `any` cells):\n")
w("| Cell | PAs | pitches |\n|---|---|---|")
for k in small: w(f"| `{k}` | {sd[k]['pa']} | {sd[k]['pitches']} |")
m = lambda d: sum(i * x for i, x in enumerate(d))
w("\nExpected runs in the rest of the half from `D`, a few cells, by group (any / top / heart / bottom):\n")
for k in ("0-0|0|000", "1-1|0|000", "3-1|1|010", "3-2|2|111"):
    w(f"- `{k}`: " + " / ".join(f"{m(new['runs']['D'][k + '|' + g]):.3f}" for g in ("any", "top", "heart", "bottom")))
w("\nThese mostly measure who bats *after* the hitter (a heart hitter leading off an inning has the bottom of the order "
  "behind him), the same way `Dpa`'s groups do. That is the contract's definition and it is kept; see REPORT_job4.md.\n")
print("\n".join(L))
