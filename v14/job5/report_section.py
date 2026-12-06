"""Job 5, Part 3: the 'Job 5 rebuild' section of v14/REPORT_job2.md, from the job 4 bundle (git 39f1989) and the new one.
    PYTHONIOENCODING=utf-8 python -m v14.job5.report_section > (section text)"""
import json
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.environ["PITCHIQ_DATA"]
old = json.loads(subprocess.run(["git", "show", "39f1989:app/engine_v14_bundle.json"], cwd=ROOT, capture_output=True,
                                text=True, encoding="utf-8").stdout)
new = json.load(open(os.path.join(ROOT, "app", "engine_v14_bundle.json"), encoding="utf-8"))
P = json.load(open(os.path.join(DATA, "fits", "v14", "bundle", "parts", "B.json"), encoding="utf-8"))
b56, b7 = P["B5B6"], P["B7"]
K = ["Fastball", "Curveball", "Slider", "Change-Up", "other"]
I = ["chase_up", "chase_down", "chase_away"]
G = ["first", "ahead", "even", "behind", "two_strikes"]
O = ["ball", "hbp", "called", "whiff", "foul", "inplay"]
L = []
w = L.append
cm = new["chase_model"]
geo = b56["geometry"]
w("## Job 5 rebuild (Dec 5 night): chase and spot numbers from pitches aimed with normal misses (contract rev 10)\n")
w(f"New bundle hash: `{new['hash']}` (job 4: `{old['hash']}`). Parallel and one-at-a-time builds give the same hash; "
  "the loader test passes with 0 failures (it now also checks `chase_model`). Only `chase`, `inplay_adj`, `wp`, `spots` "
  "and the new `chase_model` changed; `code_commit` changed with the code.\n")
changed = sorted(k for k in set(old) | set(new) if k not in ("hash", "code_commit") and old.get(k) != new.get(k))
w(f"Top-level fields that differ from job 4: {', '.join(changed)}.\n")
w("### How the numbers are made now\n")
w(f"- **Landing grid (Part 1).** {b56['rows_located']:,} located Single-A pitches (2021–2025). x = feet toward the batter's "
  f"far side; z = height on the called zone scaled to 1.9 ft (0 = the called bottom). 2-inch cells, x −2.5…+2.5, z −2.5…+4.0; "
  "the outer rows and columns are open-ended. Per HS kind × count group: six outcome rates and the mean run value of balls in "
  "play, each cell pulled toward the kind's cell over all count groups (300 pseudo-pitches), and that toward the all-kinds "
  f"cell. Smallest all-kinds cell: {b56['grid']['all_kinds_cell_min']} pitches.")
w(f"- **Misses.** Single-A low command from `fits/v14/miss_spread_inferred_v14.json` (sx, sz in ft): " +
  ", ".join(f"{k} [{v[0]:.3f}, {v[1]:.3f}]" for k, v in cm["miss"].items()) +
  ". \"other\" has no spread of its own: the four kinds' spreads, weighted by their Single-A pitches. " +
  ("No tier was missing." if not b56["miss_notes"] else "; ".join(b56["miss_notes"])))
w(f"- **Aims.** Called zone (pitch-weighted over seasons and sides): inside edge {geo['e_in']:.3f} ft, away edge "
  f"{geo['e_away']:.3f} ft. chase_down [0, −0.5], chase_up [0, 2.3], chase_away [{cm['aims']['chase_away'][0]:.3f}, 0.95]. "
  "Anywhere in the zone = a 5 × 5 grid of aims at the centres of 25 equal parts of the called zone, averaged.")
w("- **Ratios** = aimed-at-chase rates ÷ aimed-anywhere-in-zone rates, per kind × intent × count group. **inplay_adj** = "
  "ball-in-play run value aimed at the chase point minus aimed in the zone, per count group, combined with weights = the "
  "kind's pitches in the group × the chase aim's in-play rate. **wp** = MLB wild-pitch + passed-ball rates for the six "
  "height bands of `wp_by_height_v14.json` (MLB section), mixed over where an aimed chase_down pitch lands.")
w(f"- **Spots** = expected run value aimed anywhere in the zone minus aimed at the middle of the third, same misses, per app "
  f"kind × count group × side (pull: kind × side × count group → kind × side → all). SE from {b7['boot']['B']} game-bootstrap "
  f"replicates over {b7['boot']['games']:,} games.\n")
# ---------------- chase ratios old -> new
w("### Chase ratios, job 4 (landed in the band) → job 5 (aimed, with misses), every cell\n")
w("| Kind | Intent | Count group | " + " | ".join(O) + " |\n|---|---|---|" + "---|" * 6)
for k in K:
    for it in I:
        for g in G:
            a, c = old["chase"][k][it][g], new["chase"][k][it][g]
            w(f"| {k} | {it} | {g} | " + " | ".join(f"{x:.3f} → {y:.3f}" for x, y in zip(a, c)) + " |")
n_ball = sum(new["chase"][k][it][g][0] > 1 for k in K for it in I for g in G)
n_ip = sum(new["chase"][k][it][g][5] < 1 for k in K for it in I for g in G)
w(f"\nCells with ball ratio above 1: {n_ball} of 75 (job 4: "
  f"{sum(old['chase'][k][it][g][0] > 1 for k in K for it in I for g in G)}). Cells with in-play ratio below 1: {n_ip} of 75 "
  f"(job 4: {sum(old['chase'][k][it][g][5] < 1 for k in K for it in I for g in G)}).\n")
# ---------------- inplay_adj, wp
w("### In-play adjustment (runs; game-bootstrap SE) and wild-pitch chance, job 4 → job 5\n")
w("| Kind | " + " | ".join(I) + " | wp |\n|---|---|---|---|---|")
for k in K:
    w(f"| {k} | " + " | ".join(f"{old['inplay_adj'][k][it]:+.4f} → {new['inplay_adj'][k][it]:+.4f} ({b56['inplay_adj_se'][k][it]:.4f})"
                              for it in I) + f" | {old['wp'][k]:.4f} → {new['wp'][k]:.4f} |")
w(f"\nSE from {b56['inplay_adj_boot']['B']} game-bootstrap replicates (report only; not in the bundle).\n")
# ---------------- spots
sig = lambda v: v[0] > 0.010 and v[0] > 2 * v[1]
ch = [(key, loc, old["spots"][key][loc], new["spots"][key][loc]) for key in new["spots"] for loc in ("up", "down", "in", "away")]
n_old = sum(any(sig(old["spots"][key][l]) for l in ("up", "down", "in", "away")) for key in old["spots"])
n_new = sum(any(sig(new["spots"][key][l]) for l in ("up", "down", "in", "away")) for key in new["spots"])
flip = [(key, loc, a, c) for key, loc, a, c in ch if sig(a) != sig(c)]
w("### Spot table, job 4 → job 5\n")
w(f"Cells where some spot passes the rule (more than 0.010 runs and 2 SE): job 4 {n_old} of 60, job 5 {n_new} of 60. "
  f"Largest gain now: {max(c[0] for _, _, _, c in ch):+.4f} runs; largest |gain| in job 4: "
  f"{max(abs(a[0]) for _, _, a, _ in ch):.4f}. Spots that crossed the line: {len(flip)}" +
  "".join(f"\n- {key} {loc}: [{a[0]:+.4f}, {a[1]:.4f}] → [{c[0]:+.4f}, {c[1]:.4f}] ({'now suggested' if sig(c) else 'no longer suggested'})"
          for key, loc, a, c in flip) + "\n")
print("\n".join(L))
