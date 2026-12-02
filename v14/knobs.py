"""V1.4 pre-work: every hand-set number that can change a call, and how much each one matters. Halves each knob (one at a
time, everything else as shipped) and re-runs Drew's 98 graded rows (scenarios v12) on the Python reference engine.
Reports, per knob: the average and worst move of the call mix over the rows, how many rows' top call changes, and how
many graded rows pass (V1.3 as shipped: 96/98).

A knob that moves nothing here is either inactive in every graded row or not read at call time; "no effect" is not proof
that it is dead. Fitted numbers (the zone / count / run / mean-preservation tables, the 11 fitted v0.8 parameters, the
matchup memory and profile terms) are not swept: they come from data and V1.4 refits them on the desktop.
usage: python3 v14/knobs.py [--factor 0.5] [--json PATH] [--workers N] [--only name,name]"""
import json
import os
import sys
import time
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ARGS = sys.argv[1:]
sys.argv = [sys.argv[0], "--suite", "v12"]
sys.path[:0] = [os.path.join(ROOT, "readthrough"), ROOT]
os.chdir(ROOT)
FACTOR = float(ARGS[ARGS.index("--factor") + 1]) if "--factor" in ARGS else 0.5
WORKERS = int(ARGS[ARGS.index("--workers") + 1]) if "--workers" in ARGS else (os.cpu_count() or 2)

COACH = ["late_fb", "early_os", "crowd", "squared_up", "away", "went_back", "hot", "plus_opp", "ride_up_2k"]
P08_HAND = ["sit_tW", "sit_hW", "sit_tH", "sit_hH", "sit_tS", "sit_hS", "dead", "ramp", "ch_hi", "ch_decay", "fast_mult",
            "capW", "capH", "kappa_brk", "rep_whiff_same", "rep_whiff_other", "rep_same_spot", "fam_cap", "crowd", "kv",
            "kv_cap", "kg", "kg_cap", "g_c", "g_w", "g_d"]

# name -> (group, what it does in plain words)
KNOBS = {}
for c in COACH:
    KNOBS[f"coach.{c}"] = ("bonus", f"coaching-read credit '{c}' (runs)")
KNOBS.update({
    "pol.READ_CAP": ("cap", "most one hitter read may raise a call or pitch type"),
    "pol.HOT_CAP": ("cap", "most the 'hot pitch' read may raise a pitch"),
    "pol.HC_FLOOR": ("floor", "hitter's-count fastball floor (2-0 72%, 2-1 50%, 3-1 72%)"),
    "pol.HC_FLOOR_OS": ("floor", "off-speed share kept inside the hitter's-count floor"),
    "pol.HC_FADE": ("floor", "how wide the floor's tie fade is"),
    "pol.HC_RAMP": ("floor", "HS ramp into the floor"),
    "pol.LAND_BLOCK_EST": ("block", "how far under normal a pitch must land to count as not landing"),
    "pol.LAND_BLOCK_BAND": ("block", "width of the not-landing fade band (FROM..FULL)"),
    "pol.LAND_BLOCK_K": ("block", "shrinkage on today's landing record (pitches)"),
    "GB_RULE_BONUS": ("bonus", "ground-ball credit: down in the zone with DP / runner on 3rd"),
    "MASHED_PENALTY": ("bonus", "penalty on a height he has hit hard twice today"),
    "HIT_PATH_RULE": ("bonus", "swing-path tag penalty"),
    "SETUP_RULE": ("bonus", "setup / payoff credits (S1-S9, N2), all together"),
    "SETUP_CAP": ("cap", "most setup credit a call can get"),
    "HOT_EST": ("switch", "how much better than normal a pitch must land to be 'hot' (on/off)"),
    "HOT_COUNT_W": ("bonus", "count weights on the hot credit"),
    "TIE_CAP": ("nudge", "most the tie-break moves a call"),
    "LEARN_PRIOR_W": ("mechanics", "how slowly the hitter's belief about the mix learns (prior weight 32)"),
    "LOC_WINDOW": ("mechanics", "location window: how far behind the best spot a spot can be and still be called"),
    "TAPER": ("mechanics", "taper on the call windows"),
    "RAMP_W": ("mechanics", "width of the confidence band under the cutoff"),
    "RHO_L": ("scale", "HS / travel scaling of MLB-fitted hitter terms (0.6)"),
    "DMG_SCALE": ("mechanics", "size of the damage term"),
    "UMP_A0": ("mechanics", "umpire prior (takes)"),
    "READ_T": ("switch", "timing tap size that counts as 'late' / 'early' (on/off)"),
    "HANGER_GATE_FULL": ("mechanics", "hanger gate full-strength point"),
    "COMEBACK_N": ("mechanics", "pitches before a blocked pitch can come back"),
    "MASHED_N": ("switch", "hard-hit count that triggers 'mashed'"),
    "temperature": ("mechanics", "how spread the mix is (0.010 runs; halved in big spots)"),
    "big_spot": ("switch", "big-spot tightening (late, close, runner in scoring position): halves the temperature"),
    "windows": ("mechanics", "pitch-type and location windows (0.030 / 0.010 runs)"),
    "LEVEL.cL": ("scale", "per-level confidence weight"),
    "LEVEL.hL": ("scale", "per-level hitter-read weight"),
})
for k in P08_HAND:
    KNOBS[f"p08.{k}"] = ("unfitted", f"v0.8 model parameter '{k}' (spec starting value, never fitted)")


def apply(e, name, f):
    pols = []
    seen = set()
    for lv, P in e._POL.items():
        if id(P) not in seen:
            seen.add(id(P))
            pols.append(P)
    if name.startswith("coach."):
        key, done = name[6:], set()
        for P in pols:
            cr = P["COACH_RULE"]
            if id(cr) not in done:
                done.add(id(cr))
                cr[key] *= f
    elif name.startswith("pol."):
        key = name[4:]
        for P in pols:
            if key == "LAND_BLOCK_BAND":
                mid = 0.5 * (P["LAND_BLOCK_FROM"] + P["LAND_BLOCK_FULL"])
                P["LAND_BLOCK_FROM"] = mid + f * (P["LAND_BLOCK_FROM"] - mid)
                P["LAND_BLOCK_FULL"] = mid + f * (P["LAND_BLOCK_FULL"] - mid)
            elif P.get(key) is None:
                continue
            elif key == "HC_FLOOR":
                P[key] = {c: v * f for c, v in P[key].items()}
            else:
                P[key] = P[key] * f
    elif name == "SETUP_RULE":
        for k in e.SETUP_RULE:
            e.SETUP_RULE[k] *= f
    elif name == "HOT_COUNT_W":
        for k in e.HOT_COUNT_W:
            e.HOT_COUNT_W[k] *= f
    elif name == "RHO_L":
        for k in e.RHO_L:
            e.RHO_L[k] = 1.0 - f * (1.0 - e.RHO_L[k])       # halve the shrink: 0.6 -> 0.8
    elif name in ("COMEBACK_N", "MASHED_N", "LEARN_PRIOR_W"):
        setattr(e, name, max(1, int(round(getattr(e, name) * f))))
    elif name == "temperature":
        t0 = e.temperature
        e.temperature = lambda a, s: f * t0(a, s)
    elif name == "big_spot":
        e.is_big_spot = lambda s: False
    elif name == "windows":
        w0 = e.windows
        e.windows = lambda s: tuple(f * x for x in w0(s))
    elif name.startswith("LEVEL."):
        key = name[6:]
        for lv in e.LEVEL:
            e.LEVEL[lv][key] *= f
    elif name.startswith("p08."):
        e.P08[name[4:]] *= f
    else:
        setattr(e, name, getattr(e, name) * f)


def run(job):
    name, f = job
    import scenarios as R
    e = R.e
    if name != "base":
        apply(e, name, f)
    doc, _ = R.load()
    t = time.time()
    out = {}
    for row in doc["rows"]:
        try:
            g = R.grade(doc, row, "v09")
            out[row["id"]] = dict(passed=g["passed"], calls={f"{c[0]}|{c[1]}": c[2] for c in g["calls"]})
        except Exception as ex:
            out[row["id"]] = dict(passed=False, calls={}, error=f"{type(ex).__name__}: {ex}")
    return name, out, round(time.time() - t, 1)


def tv(a, b):
    return 0.5 * sum(abs(a.get(k, 0) - b.get(k, 0)) for k in set(a) | set(b))


def main():
    names = list(KNOBS)
    if "--only" in ARGS:
        names = ARGS[ARGS.index("--only") + 1].split(",")
    t0 = time.time()
    with Pool(WORKERS, maxtasksperchild=1) as pool:
        res = pool.map(run, [("base", 1.0)] + [(n, FACTOR) for n in names], chunksize=1)
    base = res[0][1]
    rep = {"factor": FACTOR, "rows": len(base), "base_pass": sum(r["passed"] for r in base.values()), "knobs": []}
    for name, out, secs in res[1:]:
        moves = [tv(base[i]["calls"], out[i]["calls"]) for i in base]
        tops = sum(1 for i in base if base[i]["calls"] and out[i]["calls"]
                   and max(base[i]["calls"], key=base[i]["calls"].get) != max(out[i]["calls"], key=out[i]["calls"].get))
        newly_fail = [i for i in base if base[i]["passed"] and not out[i]["passed"]]
        newly_pass = [i for i in base if not base[i]["passed"] and out[i]["passed"]]
        errs = [i for i in out if out[i].get("error")]
        g, what = KNOBS.get(name, ("?", ""))
        rep["knobs"].append(dict(knob=name, group=g, what=what, avg_move=round(sum(moves) / len(moves), 4),
                                 worst_move=round(max(moves), 3), rows_moved_10=sum(m > 0.10 for m in moves),
                                 top_changed=tops, passing=sum(r["passed"] for r in out.values()),
                                 newly_fail=newly_fail, newly_pass=newly_pass, errors=errs[:5], secs=secs))
    rep["knobs"].sort(key=lambda r: -r["avg_move"])
    rep["wall_s"] = round(time.time() - t0, 1)
    if "--json" in ARGS:
        json.dump(rep, open(ARGS[ARGS.index("--json") + 1], "w"), indent=1)
    print(f"factor {FACTOR}; base {rep['base_pass']}/{rep['rows']}")
    for r in rep["knobs"]:
        print(f"{r['knob']:22s} {r['group']:9s} avg {r['avg_move']:.3f} worst {r['worst_move']:.2f} rows>10 {r['rows_moved_10']:2d} "
              f"top {r['top_changed']:2d} pass {r['passing']} -{len(r['newly_fail'])} +{len(r['newly_pass'])}"
              + (f" ERR {r['errors']}" if r["errors"] else ""))
    print("wall", rep["wall_s"])


if __name__ == "__main__":
    main()
