"""V1.4 core stage 1 checks. Results go to v14/core/results/. Fixed seeds; sweeps use cores - 2 spawn workers with the
48 GB memory guard and BLAS = 1 thread each (hitter_data.v14_common.pool_map); timing runs serially on one thread.

  python v14/core/check.py selftest    private engine copy == V1.3 before the V1.4 tables (bit-identical)
  python v14/core/check.py solver      every count game in a state sweep at sharpness low / mid / high (+ the prior):
                                       residual, iterations, time
  python v14/core/check.py sharpness   the hitter-sharpness prior per level, by matching real usage by count
  python v14/core/check.py usage       3-0 / 2-0 / 3-1 fastball share per level vs real usage (typical days)
  python v14/core/check.py bench       Python speed (serial): the spike's worst states, 4 / 6 / 8 pitches
  python v14/core/check.py rows        the 98 graded rows on V1.3 and V1.4: pass counts and the changed-row list
"""
import json
import os
import sys
import time

for _k in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ.setdefault(_k, "1")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "readthrough"), ROOT]
RES = os.path.join(HERE, "results")
SEED = 20261202

_R = None


def R():
    global _R
    if _R is None:
        argv = sys.argv
        sys.argv = [argv[0], "--suite", "v12"]
        import scenarios
        sys.argv = argv
        _R = scenarios
        _R.DOC, _ = _R.load()
    return _R


def pool(fn, items):
    from hitter_data.v14_common import pool_map
    return pool_map(fn, items, workers=max(1, (os.cpu_count() or 4) - 2))


def build(inputs, matchup=(), exclude=(), edits=None):
    r = R()
    row = {"inputs": inputs, "pitch_edits": edits or {}, "exclude": list(exclude), "matchup": list(matchup)}
    return r.build(r.DOC, row)


def dump(name, obj):
    os.makedirs(RES, exist_ok=True)
    with open(os.path.join(RES, name), "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, indent=1, default=str)


# ===================================================================================================== selftest
def selftest():
    from v14.core import base
    import importlib
    importlib.reload(base) if False else None
    print(json.dumps({"private_copy_vs_v13_max_abs_diff": base.self_check(400)}))


# ===================================================================================================== solver
SHARPS = {"low": 1 / 0.03, "mid": 1 / 0.010, "high": 1 / 0.003}
ARS = ["three", "four", "hs_two", "two", "four_cut", "sink_sweep", "cut_ch", "ride126", "fd", "deadzone"]
LEVELS = ["hs", "college_d3", "college_d2", "college_d1", "mlb"]


def solver_states():
    import random
    rng = random.Random(SEED)
    out = []
    for a in ARS:
        for lv in LEVELS:
            for sh in list(SHARPS) + ["prior"]:
                for _ in range(2):
                    b, k = rng.randint(0, 3), rng.randint(0, 2)
                    inp = {"arsenal": a, "level": lv, "balls": b, "strikes": k, "outs": rng.randint(0, 2),
                           "bases": [rng.random() < .35, rng.random() < .25, rng.random() < .2]}
                    if rng.random() < .5:
                        inp["landing_today"] = {R().DOC["arsenals"][a][rng.randrange(len(R().DOC["arsenals"][a]))]["name"]:
                                                [rng.randint(1, 8), 9]}
                    if rng.random() < .3:
                        inp["timing"] = {"FB": 0.6}
                    out.append((a, lv, sh, inp))
    return out


def solver_job(item):
    a, lv, sh, inp = item
    from v14.core.adapter import run
    ars, s, ex = build(inp)
    t = time.perf_counter()
    o = run(ars, s, ex, sharp=None if sh == "prior" else SHARPS[sh])
    dt = time.perf_counter() - t
    tab = o["_internal"]["tab"]
    r = o["_internal"]["r"]
    st = [(x[2], bool(x[3]), float(x[4])) for x in tab["stats"]] + [(r["it"], bool(r["conv"]), float(r["resid"]))]
    return dict(arsenal=a, level=lv, sharp=sh, games=len(st), nonconv=sum(1 for x in st if not x[1]),
                resid_max=max(x[2] for x in st), it_max=max(x[0] for x in st), it_median=sorted(x[0] for x in st)[len(st) // 2],
                secs=dt, solve_ms=o["diag"]["solve_ms"], methods=sorted({r["method"]}))


def solver():
    from v14.core.call import SHARP
    items = solver_states()
    t0 = time.time()
    res = pool(solver_job, items)
    by = {}
    for r in res:
        d = by.setdefault(r["sharp"], dict(states=0, games=0, nonconv=0, resid_max=0.0, it_max=0, it_medians=[], secs=[]))
        d["states"] += 1
        d["games"] += r["games"]
        d["nonconv"] += r["nonconv"]
        d["resid_max"] = max(d["resid_max"], r["resid_max"])
        d["it_max"] = max(d["it_max"], r["it_max"])
        d["it_medians"].append(r["it_median"])
        d["secs"].append(r["secs"])
    for d in by.values():
        d["it_median"] = sorted(d.pop("it_medians"))[len(d["states"] * [0]) // 2] if False else None
        s_ = sorted(d.pop("secs"))
        d["call_s_median"], d["call_s_worst"] = round(s_[len(s_) // 2], 3), round(s_[-1], 3)
    meds = {}
    for r in res:
        meds.setdefault(r["sharp"], []).append(r["it_median"])
    for k, v in meds.items():
        by[k]["it_median"] = sorted(v)[len(v) // 2]
    out = dict(tolerance="every count game: residual (one undamped step) <= 1e-6; Newton stops at |G(x) - x| <= 1e-13",
               sharpness={k: (v if k != "prior" else "the level's prior") for k, v in SHARPS.items()},
               prior=SHARP, by_sharpness=by, wall_s=round(time.time() - t0, 1), rows=res)
    dump("solver.json", out)
    print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))


# ===================================================================================================== sharpness / usage
SH_GRID = [0.1, 0.05, 0.03, 0.02, 0.015, 0.01, 0.007, 0.005, 0.003, 0.002]
USE_REF = {"mlb": "MLB", "hs": "HS", "college_d1": "A", "college_d2": "A", "college_d3": "A"}
COUNTS12 = [(b, k) for b in range(4) for k in range(3)]


def typical_inputs(a, lv, b, k, same):
    return {"arsenal": a, "level": lv, "balls": b, "strikes": k, "same_side": same, "outs": 0,
            "bases": [False, False, False], "inning": 4, "batters_faced": 4, "pitch_count": 40}


def fb_share_job(item):
    a, lv, x, same = item
    from v14.core.adapter import run
    out = {}
    for b, k in COUNTS12:
        ars, s, ex = build(typical_inputs(a, lv, b, k, same))
        o = run(ars, s, ex, sharp=None if x is None else 1.0 / x)
        kind = {p.name: p.kind for p in ars}
        out[f"{b}-{k}"] = sum(c["prob"] for c in o["mix_all"] if kind[c["pitch"]] in ("FB", "SI", "FC"))
    return a, lv, x, same, out


def shares(levels, grid):
    items = [(a, lv, x, same) for lv in levels for x in grid for a in ARS for same in (True, False)]
    res = pool(fb_share_job, items)
    agg = {}
    for a, lv, x, same, d in res:
        for ck, v in d.items():
            agg.setdefault((lv, x), {}).setdefault(ck, []).append(v)
    return {k: {ck: sum(v) / len(v) for ck, v in d.items()} for k, d in agg.items()}


def sharpness():
    from v14.core import world as W
    t0 = time.time()
    S = shares(list(USE_REF), SH_GRID)
    out = {"method": ("for each level and each sharpness on the grid, the V1.4 call's fastball-class share at every count "
                      "on typical days (10 scenario arsenals x both batter sides, bases empty, no outs, no landing "
                      "record, no reads) vs real usage by count (usage_by_count_v14.json; college has no pitch types, "
                      "so Single-A is the reference); loss = count-weighted mean squared gap. Graded rows not used."),
           "grid_x": SH_GRID, "levels": {}}
    for lv, ref in USE_REF.items():
        cnt = {f"{b}-{k}": W.usage_n(ref, f"{b}-{k}") for b, k in COUNTS12}
        tot = sum(cnt.values())
        curve = []
        for x in SH_GRID:
            sh = S[(lv, x)]
            loss = sum(cnt[ck] * (sh[ck] - W.usage_fb_share(ref, ck)) ** 2 for ck in cnt) / tot
            curve.append(dict(x=x, sharpness=round(1 / x, 2), loss=loss, fb_share={ck: round(v, 3) for ck, v in sh.items()}))
        best = min(curve, key=lambda c: c["loss"])
        out["levels"][lv] = dict(reference=ref, real={ck: round(W.usage_fb_share(ref, ck), 3) for ck in cnt},
                                 best_x=best["x"], best_sharpness=best["sharpness"], curve=curve)
        print(lv, "best x", best["x"], "loss", round(best["loss"], 5), flush=True)
    out["wall_s"] = round(time.time() - t0, 1)
    dump("sharpness.json", out)


def usage():
    from v14.core import world as W
    t0 = time.time()
    S = shares(list(USE_REF), [None])
    out = {"what": "fastball-class share at 2-0 / 3-0 / 3-1 on typical days (no landing edge), V1.4 at each level's "
                   "sharpness prior, vs real usage (college vs Single-A: college data has no pitch types)",
           "flag_points": 15, "levels": {}}
    for lv, ref in USE_REF.items():
        rows = {}
        for ck in ("2-0", "3-0", "3-1", "0-0", "1-0", "2-1", "0-2", "1-2", "2-2", "3-2", "1-1", "0-1"):
            e_, r_ = S[(lv, None)][ck], W.usage_fb_share(ref, ck)
            rows[ck] = dict(v14=round(e_, 3), real=round(r_, 3), gap_points=round(100 * (e_ - r_), 1),
                            flag=abs(e_ - r_) > 0.15)
        out["levels"][lv] = dict(reference=ref, counts=rows)
    out["wall_s"] = round(time.time() - t0, 1)
    dump("usage.json", out)
    for lv, d in out["levels"].items():
        print(lv, {ck: (v["v14"], v["real"], "FLAG" if v["flag"] else "") for ck, v in d["counts"].items()
                   if ck in ("2-0", "3-0", "3-1")})


# ===================================================================================================== bench
KINDS = [("Fastball", "FB", "rides", 86), ("Slider", "SL", "tight", 78), ("Changeup", "CH", "fade", 78),
         ("Curveball", "CB", "12-6", 72), ("Sinker", "SI", "run", 85), ("Cutter", "FC", "hard", 83),
         ("Splitter", "CH", "split", 80), ("Sweeper", "SL", "sweeper", 76)]


def worst_state(n, level):
    import engine as e
    cut = e.LEVEL[level]["cutoff"]
    ars = [e.Pitch(name=nm, kind=kd, grade=3, command=3, conf=(cut - 0.05) if i % 2 else 0.8, shape=sh, velo=v)
           for i, (nm, kd, sh, v) in enumerate(KINDS[:n])]
    s = e.Situation(balls=0, strikes=0, outs=1, bases=(False, False, False), level=level, inning=6, margin=0,
                    landing_today={p.name: (3, 9) for p in ars}, timing={"FB": 0.6}, home=True)
    return ars, s


def bench(reps=3):
    from dataclasses import replace
    from v14.core.call import call_v14
    rows = []
    for n in (4, 6, 8):
        for lv in ("hs", "college_d3", "college_d1"):
            best = None
            for count in ((0, 0), (2, 0), (3, 1), (1, 1), (3, 2), (3, 0)):
                ars, s = worst_state(n, lv)
                s = replace(s, balls=count[0], strikes=count[1])
                for _ in range(reps):
                    o = call_v14(ars, s)
                    d = o["diag"]
                    if best is None or d["call_ms"] > best["call_ms"]:
                        best = dict(d, count=f"{count[0]}-{count[1]}")
            rows.append(dict(pitches=n, level=lv, worst=best))
            print(n, lv, best["call_ms"], "ms (fill", best["fill_ms"], "solve", best["solve_ms"], ")", flush=True)
    dump("bench_py.json", dict(note="Python, one thread, serial; worst over 6 first-call counts x 3 repeats; cold "
                                    "(table + root) every call", rows=rows))


# ===================================================================================================== rows
def row_job(i):
    r = R()
    row = r.DOC["rows"][i]
    ars, s, exclude = r.build(r.DOC, row)
    g13 = r.grade(r.DOC, row, "v09")
    from v14.core.adapter import run, grid_view
    ars2, s2, ex2 = r.build(r.DOC, row)
    o = run(ars2, s2, ex2)
    dist = grid_view(o, ars2, s2)
    saved = r.call_dist
    r.call_dist = lambda mode, a, s_, e_: dist
    try:
        g14 = r.grade(r.DOC, row, "v09")
    finally:
        r.call_dist = saved
    pm13, pm14 = {}, {}
    for c in g13["calls"]:
        pm13[c[0]] = pm13.get(c[0], 0) + c[2]
    for pr, nm, kd, q in dist:
        pm14[nm] = pm14.get(nm, 0) + pr
    exact = sum(c["prob"] for c in o["mix_all"] if c["target"] in ("up_in", "up_away", "down_in", "down_away"))
    return dict(id=row["id"], hard=row["hard"], level=s.level, count=f"{s.balls}-{s.strikes}",
                v13=dict(passed=g13["passed"], fails=g13["fails"], shares=g13["shares"], top=g13["calls"][:3],
                         pitch_mix={k: round(v, 3) for k, v in pm13.items()}),
                v14=dict(passed=g14["passed"], fails=g14["fails"], shares=g14["shares"], pick=o["pick"], alt=o["alt"],
                         why=o["why"]["line"], terms=o["why"]["terms"][:4], decided_by_rule=o["why"]["decided_by_rule"],
                         pitch_mix={k: round(v, 3) for k, v in pm14.items()}, exact_share=round(exact, 4),
                         pick_exact=o["pick"]["target"] in ("up_in", "up_away", "down_in", "down_away"),
                         converged=o["diag"]["converged"], g2=o["limits"]["group2_odds_on_pick"]),
                top_pitch_same=max(pm13, key=pm13.get) == max(pm14, key=pm14.get),
                pitch_tv=round(0.5 * sum(abs(pm13.get(k, 0) - pm14.get(k, 0)) for k in set(pm13) | set(pm14)), 3))


def rows():
    t0 = time.time()
    n = len(R().DOC["rows"])
    res = pool(row_job, list(range(n)))
    out = dict(rows=n, v13_pass=sum(r["v13"]["passed"] for r in res), v14_pass=sum(r["v14"]["passed"] for r in res),
               hard_rows_with_not_v14=[r["id"] for r in res if r["hard"] and r["v14"]["shares"]["not"] > 0],
               changed=[r["id"] for r in res if r["v13"]["passed"] != r["v14"]["passed"] or not r["top_pitch_same"]],
               top_pitch_same=sum(r["top_pitch_same"] for r in res),
               exact_share_mean=round(sum(r["v14"]["exact_share"] for r in res) / n, 4),
               pick_exact=sum(r["v14"]["pick_exact"] for r in res),
               wall_s=round(time.time() - t0, 1), results=res)
    dump("rows.json", out)
    print(json.dumps({k: v for k, v in out.items() if k != "results"}, indent=1))


if __name__ == "__main__":
    {"selftest": selftest, "solver": solver, "sharpness": sharpness, "usage": usage, "bench": bench,
     "rows": rows}[sys.argv[1]]()
