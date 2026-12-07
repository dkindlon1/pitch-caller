"""Markdown tables for REPORT_job10c1.md from $PITCHIQ_DATA/fits/v14/job10c1/results.json (prints to stdout)."""
import json
import os

from hitter_data.v14_common import DATA

R = json.load(open(os.path.join(DATA, "fits", "v14", "job10c1", "results.json")))
COUNTS = ["3-2"] + [f"{b}-{s}" for b in range(4) for s in range(3) if f"{b}-{s}" != "3-2"]


def f(x, se):
    return f"{x:+.4f} ({se:.4f})"


def part1():
    print("| Count | Throwers: mean gap (SE) | Control: mean gap (SE) | Throwers − control (SE) | z | Over 2 SE? |")
    print("|---|---|---|---|---|---|")
    for r in R["part1"]:
        print(f"| {r['count']} | {f(r['mean_throwers'], r['se_throwers'])} | {f(r['mean_control'], r['se_control'])} | "
              f"**{f(r['diff'], r['se_diff'])}** | {r['z']:+.2f} | {'**yes**' if r['confirmed'] else 'no'} |")
    print()
    print("| Count | Group | Cases | Pitchers | Games | Pitches earlier today | Pitches in his other games | Landed earlier today (wtd) | His usual (wtd) | Cases CB / SL / CH |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for r in R["part1"]:
        for g in ("throwers", "control"):
            x = r[g]
            k = x["by_kind"]
            print(f"| {r['count']} | {g} | {x['cases']:,} | {x['pitchers']:,} | {x['games']:,} | {x['pitches_earlier']:,} | "
                  f"{x['pitches_usual']:,} | {x['w_today']:.4f} | {x['w_usual']:.4f} | "
                  f"{k.get('Curveball', 0):,} / {k.get('Slider', 0):,} / {k.get('Change-Up', 0):,} |")


def same_game():
    sg = R.get("same_game")
    if not sg:
        return
    print("| Count | Kind | Same-game gap (SE) | β_kind(c) | β_Fastball(c) | Job 10a within-pitcher gap, off-speed (SE) | SE ratio (same-game / 10a) |")
    print("|---|---|---|---|---|---|---|")
    for c in COUNTS:
        for r in sg["rows"]:
            if r["count"] != c:
                continue
            bk = "—" if r["beta_kind"] is None else f"{r['beta_kind']:+.4f}"
            bf = "—" if r["beta_fb"] is None else f"{r['beta_fb']:+.4f}"
            print(f"| {c} | {r['kind']} | {f(r['same_game'], r['se_same_game'])} | {bk} | {bf} | "
                  f"{f(r['within_10a'], r['se_within_10a'])} | ×{r['se_ratio']:.2f} |")


def part2(c):
    for r in R["part2"]:
        if r["count"] != c:
            continue
        print(f"**{c}, {r['kind']} vs fastball.** Pooled: {r['n_pitches']:,} pitches ({r['n_kind']:,} {r['kind']}, "
              f"{r['n_fb']:,} fastball), {r['n_pitchers']:,} pitchers, {r['n_games']:,} games. Within: {r['within_pitchers']:,} "
              f"pitchers, {r['within_pitches']:,} pitches ({r['within_kind']:,} {r['kind']}, {r['within_fb']:,} fastball).")
        print()
        print("| Outcome | FB rate | Kind rate | Pooled (SE) | Within (SE) | Within − pooled (SE) | z |")
        print("|---|---|---|---|---|---|---|")
        for o in r["outcomes"]:
            print(f"| {o['outcome']} | {o['fb_rate']:.4f} | {o['kind_rate']:.4f} | {f(o['pooled'], o['se_pooled'])} | "
                  f"{f(o['within'], o['se_within'])} | {f(o['diff'], o['se_diff'])} | {o['z_diff']:+.2f} |")
        print()


def base32():
    print("| Kind | Cell | ball | hbp | called | whiff | foul | inplay |")
    print("|---|---|---|---|---|---|---|---|")
    for k in ("Fastball", "Curveball", "Slider", "Change-Up"):
        t = R["base_3_2"][k]
        print(f"| {k} | current | " + " | ".join(f"{v:.4f}" for v in t["current"]) + " |")
        print(f"| {k} | job 10a method | " + " | ".join(f"{v:.4f}" for v in t["job10a_method"]) + " |")


if __name__ == "__main__":
    import sys
    what = sys.argv[1]
    if what == "part1":
        part1()
    elif what == "same_game":
        same_game()
    elif what == "base32":
        base32()
    elif what == "part2":
        for c in COUNTS:
            part2(c)
