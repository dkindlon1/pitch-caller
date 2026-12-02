"""V1.4 scoreboard tool: how much of each call the hand-set add-ons decide (rules sized to pass graded rows, not fitted
from data). Switches each group off in the Python reference engine and measures how far the call mix moves.

  floors   the HS fastball floor (apply_fb_floor) and the hitter's-count floor (72% / 50% / 72%, fades, ramps)
  bonuses  the nine coaching-read credits (COACH_RULE), the ground-ball credit, the setup / payoff credits, swing path
  caps     the hot cap and the read cap (they exist to rein in the bonuses)
  tiebrk   the tie-break nudge (TIE_CAP)
Hard rules stay on in every run: no chase at 3-0 / 3-1 / 2-2, shake-offs, the confidence cutoff, the not-landing
block, mashed.

States: the 198-call sheet (no reads logged) and 90 states with one hitter read logged (late on the fastball, early on
off-speed, crowding) at five counts. usage: python3 v14/addons.py [--json PATH] [--workers N]"""
import json
import os
import sys
import time
from dataclasses import replace
from multiprocessing import Pool

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
os.chdir(ROOT)
A = sys.argv[1:]
WORKERS = int(A[A.index("--workers") + 1]) if "--workers" in A else (os.cpu_count() or 2)

GROUPS = ("floors", "bonuses", "caps", "tiebrk")
CONFIGS = {"no_floors": ("floors",), "no_bonuses": ("bonuses",), "bonuses_uncapped": ("caps",),
           "no_tiebreak": ("tiebrk",), "all_soft_off": GROUPS}


def switch_off(e, groups):
    if "floors" in groups:
        e.apply_fb_floor = lambda pi, s, fb, costs=None, temp=None: pi
        e.hitters_count_floor = lambda pi, full, arsenal, s: pi
    if "bonuses" in groups:
        e.coach_credit = lambda p, q, s, arsenal=None: 0.0
        e.setup_payoff = lambda p, q, s, arsenal: (0.0, None, None)
        e.GB_RULE_BONUS = 0.0
    if "caps" in groups:
        e.cap_hot = lambda pi, *a, **k: pi
        e.cap_reads = lambda pi, *a, **k: pi
    if "tiebrk" in groups:
        e.tie_break = lambda pi, full, arsenal, s, exclude, M: pi


def states():
    import engine as e
    P = e.Pitch
    AVG3 = [P("Fastball", "FB", 3, 3, 0.80, "ride", 86), P("Slider", "SL", 3, 3, 0.75, "tight", 78),
            P("Changeup", "CH", 3, 3, 0.70, "fade", 78)]
    FBCB = [P("Fastball", "FB", 3, 3, 0.80, "ride", 84), P("Curveball", "CB", 3, 3, 0.70, "12-6", 70)]
    FOUR = AVG3 + [P("Curveball", "CB", 3, 2, 0.60, "12-6", 72)]
    ARS = {"FB/SL/CH": AVG3, "FB/CB": FBCB, "FB/SL/CH/CB": FOUR}
    SITS = {"empty, 0 out, 3rd, tie": dict(outs=0, bases=(False, False, False), inning=3, margin=0),
            "runner on 3rd, 1 out, 7th, tie": dict(outs=1, bases=(False, False, True), inning=7, margin=0),
            "bases loaded, 2 out, 5th, up 1": dict(outs=2, bases=(True, True, True), inning=5, margin=1)}
    COUNTS = [(0, 0), (1, 0), (0, 1), (2, 0), (1, 1), (0, 2), (2, 1), (1, 2), (3, 0), (3, 1), (2, 2), (3, 2)]
    out = []
    for lvl in ("hs", "college_d3", "college_d1"):
        for an in ARS:
            for sn, sk in SITS.items():
                for b, k in COUNTS:      # the 198-call sheet (v14/g4/make_sheet.py)
                    if an == "FB/CB" and not sn.startswith("empty"):
                        continue
                    if an == "FB/SL/CH/CB" and (b, k) not in ((0, 0), (2, 0), (0, 2), (3, 1), (3, 2), (1, 2)):
                        continue
                    out.append(("sheet", lvl, an, sn, f"{b}-{k}", "none", dict(sk, balls=b, strikes=k)))
    for lvl in ("hs", "college_d3"):
        for an in ("FB/SL/CH", "FB/CB", "FB/SL/CH/CB"):
            for b, k in ((0, 0), (1, 1), (3, 1), (1, 2), (2, 2)):
                for read, kw in (("late_fb", {"timing": {"FB": 0.6}}), ("early_os", {"timing": {"OS": -0.6}}),
                                 ("crowding", {"crowding": True})):
                    out.append(("read", lvl, an, "empty, 0 out, 3rd, tie", f"{b}-{k}", read,
                                dict(outs=0, bases=(False, False, False), inning=3, margin=0, balls=b, strikes=k, **kw)))
    return out, ARS


def run_config(args):
    cfg, idx = args
    import engine as e
    if cfg != "full":
        switch_off(e, CONFIGS[cfg])
    sts, ARS = states()
    res = {}
    for i in idx:
        fam, lvl, an, sn, cnt, read, kw = sts[i]
        s = e.Situation(level=lvl, pitch_count=45, batters_faced=12, **kw)
        tab = e.solve_table(ARS[an], replace(s, balls=0, strikes=0, timing={}, crowding=False))
        pi = e.root_call(ARS[an], s, tab)[0]
        res[i] = {f"{a[0]}|{a[1]}": v for a, v in pi.items()}
    return cfg, res


def tv(a, b):
    return 0.5 * sum(abs(a.get(k, 0) - b.get(k, 0)) for k in set(a) | set(b))


def main():
    t0 = time.time()
    sts, _ = states()
    n = len(sts)
    chunks = [list(range(i, n, 6)) for i in range(6)]
    jobs = [(c, ch) for c in ["full"] + list(CONFIGS) for ch in chunks]
    with Pool(WORKERS, maxtasksperchild=1) as pool:      # one config per process: the switches are module patches
        out = pool.map(run_config, jobs, chunksize=1)
    R = {}
    for cfg, res in out:
        R.setdefault(cfg, {}).update(res)
    full = R["full"]
    rep = {"states": n, "configs": {}}
    for cfg in CONFIGS:
        by = {}
        for i, (fam, lvl, an, sn, cnt, read, kw) in enumerate(sts):
            m0, m1 = full[i], R[cfg][i]
            top0, top1 = max(m0, key=m0.get), max(m1, key=m1.get)
            fb0 = sum(v for k, v in m0.items() if k.startswith("Fastball"))
            fb1 = sum(v for k, v in m1.items() if k.startswith("Fastball"))
            for g in (f"{fam}", f"{fam}|{lvl}"):
                d = by.setdefault(g, {"n": 0, "tv": 0.0, "moved_10": 0, "top_changed": 0, "max_tv": 0.0, "fb_move": 0.0})
                j = tv(m0, m1)
                d["n"] += 1
                d["tv"] += j
                d["moved_10"] += j > 0.10
                d["top_changed"] += top0 != top1
                d["max_tv"] = max(d["max_tv"], j)
                d["fb_move"] += fb0 - fb1
        rep["configs"][cfg] = {g: dict(n=d["n"], avg_move=round(d["tv"] / d["n"], 3), moved_over_10pts=d["moved_10"],
                                       top_call_changed=d["top_changed"], worst_move=round(d["max_tv"], 3),
                                       avg_fastball_added=round(d["fb_move"] / d["n"], 3))
                               for g, d in sorted(by.items())}
    rep["wall_s"] = round(time.time() - t0, 1)
    if "--json" in A:
        json.dump(rep, open(A[A.index("--json") + 1], "w"), indent=1)
    for cfg, gs in rep["configs"].items():
        print(cfg)
        for g, d in gs.items():
            print(f"  {g:18s} n={d['n']:3d} avg move {d['avg_move']:.3f}  >10pts {d['moved_over_10pts']:3d}  "
                  f"top changed {d['top_call_changed']:3d}  worst {d['worst_move']:.3f}  fb added {d['avg_fastball_added']:+.3f}")
    print("wall", rep["wall_s"], "s")


if __name__ == "__main__":
    main()
