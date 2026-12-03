"""job 5, Part D: real-usage table for all counts and levels (fastball share), stage 2 -> Part B (priors) -> final,
flags over 15 points, and Part A's 'what works' column. Writes v14/core/results/usage_table_stage2b.md"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, "results")
DATA = os.environ.get("PITCHIQ_DATA", r"C:\dev\pitchiq-data-final")
CKS = ["0-0", "1-0", "0-1", "1-1", "2-0", "2-1", "1-2", "0-2", "3-0", "3-1", "2-2", "3-2"]
HC = {"2-0", "2-1", "3-0", "3-1"}
TWO = {"0-2", "1-2", "2-2", "3-2"}
PART_A = {"hs": "HS", "mlb": "MLB", "college_d1": "A", "college_d2": "A", "college_d3": "A"}
KN = ["FB", "CB", "SL", "CH"]


def works(o, lv, ck):
    """best kind by same-pitcher runs; an off-speed kind 'works better' only if it beats the fastball by > 2 SE"""
    O = o["outcomes"]
    iR = O.index("runs")
    c = [c for c in o["cells"] if c["level"] == lv and c["count"] == ck][0]
    best, txt = None, []
    bestgap, worse, seen = 0.0, 0, 0
    for j in range(1, 4):
        if c["n_kind"][j] < 200:
            continue
        g, se = 100 * c["gap"][j][iR], 100 * c["gap_se"][j][iR]
        txt.append(f"{KN[j]} {g:+.1f}±{se:.1f}")
        seen += 1
        worse += g > 2 * se
        if g < -2 * se and g < bestgap:
            best, bestgap = KN[j], g
    if best is None:
        best = "FB" if seen and 2 * worse >= seen else "about even"
    return best, ", ".join(txt)


def main():
    b = json.load(open(os.path.join(R, "usage_stage2.json")))
    m = json.load(open(os.path.join(R, "usage_partB_priors.json")))
    f = json.load(open(os.path.join(R, "usage.json")))
    o = json.load(open(os.path.join(DATA, "fits", "v14", "outcomes_by_count_kind_v14.json")))
    L = ["# V1.4 job 5: fastball share by count, real vs V1.4 (all levels)", "",
         "Fastball share of V1.4's call mix (four-pitch arsenal, check.py usage) vs real pitchers. **stage 2** = before job 5; "
         "**Part B** = the strike fix at every count, stated priors; **final** = Part B + the settings picked on the 2024 "
         "replay (HS humility 0.0025; other levels unchanged). Flag = final more than 15 points from real. "
         "**What works** (Part A, same-pitcher): the kind with the fewest runs; an off-speed kind is named only if it "
         "beats the fastball by more than 2 SE, FB if none beats it and at least half the off-speed kinds are worse by more than 2 SE, else 'about even'; the gaps are runs/100 pitches vs the fastball (negative = better than the "
         "fastball). College has no pitch-by-pitch outcome data: Single-A is shown as the nearest level.", ""]
    for lv in f["levels"]:
        L += [f"## {lv}  (what works from {PART_A[lv]})", "",
              "| count | stage 2 | Part B | final | real | gap | flag | what works | off-speed vs FB, runs/100 ± SE |",
              "|---|---|---|---|---|---|---|---|---|"]
        for ck in CKS:
            x, y, z = (d["levels"][lv]["counts"][ck] for d in (b, m, f))
            tag = " ⚑H" if ck in HC else (" ⚑2K" if ck in TWO else "")
            w, t = works(o, PART_A[lv], ck)
            L.append(f"| {ck}{tag} | {x['v14']:.2f} | {y['v14']:.2f} | {z['v14']:.2f} | {z['real']:.2f} | "
                     f"{z['gap_points']:+.0f} | {'FLAG' if z['flag'] else ''} | {w} | {t} |")
        L.append("")
    open(os.path.join(R, "usage_table_stage2b.md"), "w", encoding="utf-8", newline="\n").write("\n".join(L))
    print("\n".join(L))


def main3():
    """job 6: job 5 final -> job 6 at k = 1 (the result), with k = 0.5 / 2 (sensitivity) beside it"""
    f5 = json.load(open(os.path.join(R, "usage_core2b.json")))
    ks = {k: json.load(open(os.path.join(R, f"usage_k{k}.json"))) for k in ("0.5", "1", "2")}
    o = json.load(open(os.path.join(DATA, "fits", "v14", "outcomes_by_count_kind_v14.json")))
    L = ["# V1.4 job 6: fastball share by count, real vs V1.4 (all levels)", "",
         "Fastball share of V1.4's call mix (four-pitch arsenal, check.py usage, typical days) vs real pitchers. "
         "**job 5** = job 5's final (HS humility 0.0025); **k = 1** = job 6 (cautious solve, HS humility 0.010, the "
         "recalibrated ≤2024 model); k = 0.5 / 2 = sensitivity only. Flag = k = 1 more than 15 points from real. "
         "**What works** (Part A, same-pitcher; college: Single-A shown as the nearest level): as in job 5.", ""]
    for lv in ks["1"]["levels"]:
        L += [f"## {lv}  (what works from {PART_A[lv]})", "",
              "| count | job 5 | k = 0.5 | **k = 1** | k = 2 | real | gap (k = 1) | flag | what works | off-speed vs FB, runs/100 ± SE |",
              "|---|---|---|---|---|---|---|---|---|---|"]
        for ck in CKS:
            z5 = f5["levels"][lv]["counts"][ck]
            a, b, c = (ks[k]["levels"][lv]["counts"][ck] for k in ("0.5", "1", "2"))
            tag = " ⚑H" if ck in HC else (" ⚑2K" if ck in TWO else "")
            w, t = works(o, PART_A[lv], ck)
            L.append(f"| {ck}{tag} | {z5['v14']:.2f} | {a['v14']:.2f} | **{b['v14']:.2f}** | {c['v14']:.2f} | {b['real']:.2f} | "
                     f"{b['gap_points']:+.0f} | {'FLAG' if b['flag'] else ''} | {w} | {t} |")
        L.append("")
    NL = chr(10)
    open(os.path.join(R, "usage_table_stage3.md"), "w", encoding="utf-8", newline=NL).write(NL.join(L))
    print(NL.join(L))


if __name__ == "__main__":
    import sys
    main3() if "--stage3" in sys.argv else main()
