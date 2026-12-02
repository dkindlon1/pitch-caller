"""V1.4 spike checks and Python timing (proto.py is the reference, proto.js the twin; node is the speed gate).

    python v14/spike/check.py twin     # proto.py vs proto.js to 1e-9 (fill arrays, table values, first calls)
    python v14/spike/check.py bench    # Python timing grid (serial, one thread: timing is not run in parallel)
    python v14/spike/check.py props    # banned = 0, no chase at 3-0 / 3-1 / 2-2, nudges (landing, confidence, one tap)
    python v14/spike/check.py rows     # the 98 graded rows (readthrough/scenarios_v12.json): prototype vs V1.3, report only
Parallel parts use a spawn pool of cores - 2 workers with the 48 GB guard (hitter_data.v14_common.pool_map), BLAS = 1
thread per worker. Outputs go to v14/spike/results/.
"""
import json
import math
import os
import subprocess
import sys
import time

for _v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_v, "1")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
RES = os.path.join(HERE, "results")
sys.path[:0] = [HERE, os.path.join(ROOT, "readthrough"), ROOT]
_argv = sys.argv
sys.argv = [sys.argv[0], "--suite", "v12"]
import scenarios as R  # noqa: E402
sys.argv = _argv
from dataclasses import replace  # noqa: E402

import numpy as np  # noqa: E402

import engine as e  # noqa: E402
import proto as P  # noqa: E402

DATA = None
DOC = None


def data():
    global DATA
    if DATA is None:
        DATA = P.load_data()
    return DATA


def doc():
    global DOC
    if DOC is None:
        DOC, _ = R.load()
    return DOC


def pool_map(fn, items):
    from hitter_data.v14_common import pool_map as pm
    return pm(fn, items, workers=max(1, (os.cpu_count() or 4) - 2))


# ================================================================================================ twin
TWIN = [dict(id="t4hs_b", n=4, level="hs", sharp="mid", option="b"),
        dict(id="t4hs_a", n=4, level="hs", sharp="mid", option="a"),
        dict(id="t6d3_b_hi", n=6, level="college_d3", sharp="high", option="b"),
        dict(id="t8d1_b", n=8, level="college_d1", sharp="mid", option="b"),
        dict(id="t8hs_a_lo", n=8, level="hs", sharp="low", option="a"),
        dict(id="t6hs_ban", n=6, level="hs", sharp="mid", option="b", exclude=["Fastball"])]
FIRST = [[0, 0, [0, 0, 0]], [2, 0, [2, 0, 0]], [3, 1, [2, 1, 1]], [1, 1, [1, 1, 0]], [3, 2, [3, 1, 1]], [3, 0, [3, 0, 0]],
         [1, 2, [4, 1, 0]]]


def twin():
    out = os.path.join(RES, "twin")
    os.makedirs(out, exist_ok=True)
    spec = [dict(c, first=FIRST) for c in TWIN]
    sp = os.path.join(out, "spec.json")
    json.dump(spec, open(sp, "w"))
    subprocess.run(["node", os.path.join(HERE, "run.js"), "twin", sp, out], check=True)
    js = json.load(open(os.path.join(out, "twin_js.json")))
    rows, worst = [], 0.0
    for c in TWIN:
        ars, s = P.worst_state(c["n"], c["level"])
        prep = P.Prep(ars, s, data())
        ctx = P.Ctx(prep, s, data(), tuple(c.get("exclude", ())))
        tab = P.solve_table(ctx, c["sharp"], c["option"])
        j = js[c["id"]]
        pc = np.fromfile(os.path.join(out, f'{c["id"]}_Pc.bin'), dtype="<f8").reshape(ctx.Pc.shape)
        ip = np.fromfile(os.path.join(out, f'{c["id"]}_IPc.bin'), dtype="<f8").reshape(ctx.IPc.shape)
        d_fill = max(float(np.abs(pc - ctx.Pc).max()), float(np.abs(ip - ctx.IPc).max()))
        d_w = float(np.abs(np.array(j["W"]) - prep.W.ravel()).max())
        d_v = max(abs(tab["V"][(ci, st)] - j["V"][f"{ci}:{','.join(map(str, st))}"]) for (ci, st) in tab["V"])
        d_root = 0.0
        for (b, k, seen), pj in zip(FIRST, j["roots"]):
            r = P.first_call(ctx, tab, replace(s, balls=b, strikes=k), tuple(seen))
            d_root = max(d_root, float(np.abs(r["pi"] - np.array(pj)).max()))
        d = max(d_fill, d_w, d_v, d_root)
        worst = max(worst, d)
        rows.append(dict(id=c["id"], fill=d_fill, weights=d_w, table_V=d_v, first_calls=d_root, states=len(tab["V"]),
                         it_py=max(x[2] for x in tab["stats"]), it_js=max(j["it"])))
        print(rows[-1], flush=True)
    res = dict(limit=1e-9, worst=worst, ok=worst <= 1e-9, rows=rows)
    json.dump(res, open(os.path.join(RES, "twin.json"), "w"), indent=1)
    print(json.dumps(dict(worst=worst, ok=res["ok"])))


# ================================================================================================ bench
def one_ab(n, level, sharp, option, prev=None):
    t0 = time.perf_counter()
    if prev:
        prep = prev["prep"]
        s = replace(prev["s"], outs=prev["s"].outs + 1)
    else:
        ars, s = P.worst_state(n, level)
        prep = P.Prep(ars, s, data())
    t_prep = (time.perf_counter() - t0) * 1000
    ctx = P.Ctx(prep, s, data())
    t1 = time.perf_counter()
    tab = P.solve_table(ctx, sharp, option, warm=prev["tab"] if prev else None)
    t_solve = (time.perf_counter() - t1) * 1000
    t_first = 0.0
    for b, k, seen in FIRST[:6]:
        t2 = time.perf_counter()
        P.first_call(ctx, tab, replace(s, balls=b, strikes=k), tuple(seen))
        t_first = max(t_first, (time.perf_counter() - t2) * 1000)
    return dict(prep=prep, s=s, tab=tab, t=dict(prep=t_prep, fill=ctx.t_fill, solve=t_solve, first=t_first,
                                                 total=t_prep + ctx.t_fill + t_solve + t_first))


def bench(reps=3):
    rows = []
    for n in (4, 6, 8):
        for level in ("hs", "college_d3", "college_d1"):
            for sharp in ("low", "mid", "high"):
                for option in ("a", "b"):
                    cold, warm = [], []
                    for _ in range(reps):
                        c = one_ab(n, level, sharp, option)
                        w = one_ab(n, level, sharp, option, prev=c)
                        cold.append(c["t"])
                        warm.append(w["t"])
                    summ = lambda arr: {k: dict(med=round(float(np.median([x[k] for x in arr])), 1),
                                                worst=round(max(x[k] for x in arr), 1))
                                        for k in ("prep", "fill", "solve", "first", "total")}
                    rows.append(dict(n=n, level=level, sharp=sharp, option=option, cold=summ(cold), warm=summ(warm)))
                    print(n, level, sharp, option, rows[-1]["cold"]["total"], flush=True)
    res = dict(reps=reps, worst_cold_total=max(r["cold"]["total"]["worst"] for r in rows),
               worst_first=max(max(r["cold"]["first"]["worst"], r["warm"]["first"]["worst"]) for r in rows), rows=rows)
    json.dump(res, open(os.path.join(RES, "bench_py.json"), "w"), indent=1)
    print(json.dumps({k: v for k, v in res.items() if k != "rows"}))


# ================================================================================================ props
def offspeed(a):
    for p in doc()["arsenals"][a]:
        if p["kind"] not in ("FB", "SI", "FC"):
            return p["name"]


def proto_dist(spec, sharp="mid", option="b"):
    """props.py's spec -> the prototype's first call {pitch|target: share} plus hard-rule evidence over the whole table"""
    row = {"inputs": spec["inputs"], "pitch_edits": spec.get("edits", {}), "exclude": spec.get("exclude", []),
           "matchup": spec.get("matchup", [])}
    ars, s, ex = R.build(doc(), row)
    prep = P.Prep(ars, s, data())
    ctx = P.Ctx(prep, s, data(), tuple(ex))
    tab = P.solve_table(ctx, sharp, option)
    r = P.first_call(ctx, tab, s, P.seen_from_log(ars, s.pa_log))
    m = {}
    for name, tgt, pr in P.mix_list(prep, r["pi"]):
        m[f"{name}|{tgt}"] = m.get(f"{name}|{tgt}", 0.0) + pr
    banned = {x if isinstance(x, str) else x[0] for x in ex}
    ban_max, chase_max = 0.0, 0.0
    pis = list(tab["PI"].items()) + [((3 * s.balls + s.strikes, None), r["pi"])]
    for (ci, _st), pi in pis:
        for a in range(prep.A):
            nm, t = prep.ars[a // P.NT].name, a % P.NT
            if nm in banned:
                ban_max = max(ban_max, float(pi[a]))
            if t == P.T_CHASE and P.COUNTS[ci] in P.NO_CHASE:
                chase_max = max(chase_max, float(pi[a]))
    nc = [(f"{P.COUNTS[x[0]][0]}-{P.COUNTS[x[0]][1]}", list(x[1]), x[4]) for x in tab["stats"] if not x[3]]
    if not r["conv"]:
        nc.append(("root", list(P.seen_from_log(ars, s.pa_log)), r["resid"]))
    return m, dict(ban_max=ban_max, chase_max=chase_max, nonconv=len(nc), nonconv_states=nc,
                   it_max=max(x[2] for x in tab["stats"]))


def props_job(item):
    key, spec = item
    try:
        m, ev = proto_dist(spec)
        return key, m, ev, None
    except Exception as ex:   # noqa: BLE001 - a finding, not a crash
        return key, None, None, f"{type(ex).__name__}: {ex}"


ARS3 = ["three", "four", "hs_two"]
LEVELS = ["hs", "college_d3", "college_d1"]
PCOUNTS = [(0, 0), (3, 0), (3, 1), (2, 2), (1, 2)]


def base(ars, level, b, k, **kw):
    return dict({"arsenal": ars, "level": level, "balls": b, "strikes": k}, **kw)


def props_plan():
    jobs = []
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            for b, k in [(0, 0), (2, 0), (3, 0), (3, 1), (1, 2)]:
                for st in range(2, 9):
                    jobs.append((("land", a, lv, b, k, st), {"inputs": base(a, lv, b, k, landing_today={os_name: [st, 9]})}))
    taps = {"none": {}, "late_fb": {"timing": {"FB": 0.6}}, "early_fb": {"timing": {"FB": -0.6}},
            "early_os": {"timing": {"OS": -0.6}}, "crowding": {"crowding": True}}
    for a in ARS3:
        for lv in LEVELS:
            for b, k in PCOUNTS:
                for t, inp in taps.items():
                    jobs.append((("tap", a, lv, b, k, t), {"inputs": base(a, lv, b, k, **inp)}))
                fbn = [p["name"] for p in doc()["arsenals"][a] if p["kind"] in ("FB", "SI", "FC")][0]
                jobs.append((("ban", a, lv, b, k, fbn), {"inputs": base(a, lv, b, k), "exclude": [[fbn, "middle"]]}))
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            cut = e.LEVEL[lv]["cutoff"]
            for b, k in [(0, 0), (2, 0), (1, 2)]:
                for i in range(8):
                    c = round(cut - 0.12 + 0.02 * i, 3)
                    jobs.append((("conf", a, lv, b, k, c), {"inputs": base(a, lv, b, k),
                                                           "edits": {os_name: {"conf": c, "base_conf": c}}}))
    return jobs


def tv(a, b):
    return 0.5 * sum(abs(a.get(k, 0) - b.get(k, 0)) for k in set(a) | set(b))


def top(m):
    k = max(m, key=m.get)
    return k, m[k]


def props():
    t0 = time.time()
    jobs = props_plan()
    res = pool_map(props_job, jobs)
    D, EV, errors = {}, {}, []
    for key, m, ev, err in res:
        if err:
            errors.append([list(key), err])
        else:
            D[key], EV[key] = m, ev
    out = dict(states=len(jobs), errors=errors, limits=dict(TAP_TV=0.15, TAP_TOP=0.60, source="Drew, Dec 2"))
    out["hard_rules"] = dict(states=len(EV), worst_banned_share=max(v["ban_max"] for v in EV.values()),
                             worst_chase_share_30_31_22=max(v["chase_max"] for v in EV.values()),
                             nonconverged_games=sum(v["nonconv"] for v in EV.values()),
                             it_max=max(v["it_max"] for v in EV.values()),
                             nonconverged=[[list(k), v["nonconv_states"]] for k, v in EV.items() if v["nonconv"]])
    # nudges: landing +1 strike (off-speed, 9 thrown), confidence +0.02, one tap
    moves = []
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            for b, k in [(0, 0), (2, 0), (3, 0), (3, 1), (1, 2)]:
                lad = [D.get(("land", a, lv, b, k, st)) for st in range(2, 9)]
                for i in range(1, len(lad)):
                    if lad[i - 1] is None or lad[i] is None:
                        continue
                    sh0 = sum(v for kk, v in lad[i - 1].items() if kk.split("|")[0] == os_name)
                    sh1 = sum(v for kk, v in lad[i].items() if kk.split("|")[0] == os_name)
                    moves.append(dict(nudge="landing +1 strike", state=f"{a} {lv} {b}-{k} {i + 1}->{i + 2} of 9",
                                      move=tv(lad[i - 1], lad[i]), os_share=[round(sh0, 3), round(sh1, 3)],
                                      top_before=top(lad[i - 1]), top_after=top(lad[i])))
            for b, k in [(0, 0), (2, 0), (1, 2)]:
                cut = e.LEVEL[lv]["cutoff"]
                lad = [(round(cut - 0.12 + 0.02 * i, 3)) for i in range(8)]
                for c0, c1 in zip(lad, lad[1:]):
                    m0, m1 = D.get(("conf", a, lv, b, k, c0)), D.get(("conf", a, lv, b, k, c1))
                    if m0 and m1:
                        moves.append(dict(nudge="confidence +0.02", state=f"{a} {lv} {b}-{k} {c0}->{c1}", move=tv(m0, m1),
                                          top_before=top(m0), top_after=top(m1)))
    for a in ARS3:
        for lv in LEVELS:
            for b, k in PCOUNTS:
                ref = D.get(("tap", a, lv, b, k, "none"))
                for t in ("late_fb", "early_fb", "early_os", "crowding"):
                    m = D.get(("tap", a, lv, b, k, t))
                    if ref and m:
                        moves.append(dict(nudge=f"one tap ({t})", state=f"{a} {lv} {b}-{k}", move=tv(ref, m),
                                          top_before=top(ref), top_after=top(m)))
    for r in moves:
        r["scripted"] = r["top_after"][1] >= 0.60 and r["top_before"][1] < 0.60
        r["over_15"] = r["move"] > 0.15
    by = {}
    for r in moves:
        g = r["nudge"].split(" (")[0]
        w = by.setdefault(g, dict(n=0, worst=0.0, over_15=0, scripted=0, worst_state=None))
        w["n"] += 1
        w["over_15"] += r["over_15"]
        w["scripted"] += r["scripted"]
        if r["move"] > w["worst"]:
            w["worst"], w["worst_state"] = r["move"], r["state"]
    out["nudges"] = by
    out["nudge_worst_rows"] = sorted(moves, key=lambda r: -r["move"])[:12]
    # P6 direction (ranked list) at 3-0: the off-speed share as its strikes today climb (9 thrown)
    p6 = {}
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            sh = []
            for st in range(2, 9):
                m = D.get(("land", a, lv, 3, 0, st))
                sh.append(round(sum(v for kk, v in m.items() if kk.split("|")[0] == os_name), 3) if m else None)
            p6[f"{a} {lv}"] = sh
    out["os_share_at_3_0_by_strikes_2_to_8_of_9"] = p6
    out["wall_s"] = round(time.time() - t0, 1)
    json.dump(out, open(os.path.join(RES, "props.json"), "w"), indent=1, default=str)
    print(json.dumps(dict(states=out["states"], errors=len(errors), hard=out["hard_rules"], nudges=by), default=str))


# ================================================================================================ rows
def expand(prep, pi):
    """prototype calls -> V1.3 grid calls: [(share, name, kind, q)] (a broad target split by its mix weights)"""
    acc = {}
    for a in range(prep.A):
        if pi[a] <= 0:
            continue
        i, t = divmod(a, P.NT)
        for g in range(P.NG):
            w = prep.W[i, t, g]
            if w > 0:
                key = (prep.ars[i].name, prep.ars[i].kind, P.GRID[g])
                acc[key] = acc.get(key, 0.0) + pi[a] * w
    return sorted([(v, nm, kd, q) for (nm, kd, q), v in acc.items()], key=lambda x: -x[0])


def grade_dist(row, dist, ars, s):
    sh = {"acc": 0.0, "arg": 0.0, "not": 0.0}
    for pr, name, kind, q in dist:
        sh[R.classify(row, kind, q, s.level)] += pr
    rule = doc()["pass_rule"]
    cap = rule["not_max_hard"] if row["hard"] else rule["not_max"]
    fails = []
    if sh["not"] > cap + 1e-9:
        fails.append("not")
    if sh["acc"] < row.get("acc_min", rule["acc_min"]) - 1e-9:
        fails.append("acc")
    if row.get("floor"):
        pats, mn = row["floor"]
        if R.pattern_share(pats, dist, ars, s) < mn - 1e-9:
            fails.append("floor")
    if row.get("ceiling"):
        pats, mx = row["ceiling"]
        if R.pattern_share(pats, dist, ars, s) > mx + 1e-9:
            fails.append("ceiling")
    return sh, fails


def row_job(i):
    row = doc()["rows"][i]
    ars, s, exclude = R.build(doc(), row)
    v13 = R.call_dist("v09", ars, s, exclude)
    sh13, f13 = grade_dist(row, v13, ars, s)
    ars2, s2, ex2 = R.build(doc(), row)
    prep = P.Prep(ars2, s2, data())
    ctx = P.Ctx(prep, s2, data(), tuple(ex2))
    tab = P.solve_table(ctx, "mid", "b")
    r = P.first_call(ctx, tab, s2, P.seen_from_log(ars2, s2.pa_log))
    dist = expand(prep, r["pi"])
    shp, fp = grade_dist(row, dist, ars2, s2)
    pm13, pmp = {}, {}
    for pr, nm, kd, q in v13:
        pm13[nm] = pm13.get(nm, 0) + pr
    for pr, nm, kd, q in dist:
        pmp[nm] = pmp.get(nm, 0) + pr
    top13, topp = max(pm13, key=pm13.get), max(pmp, key=pmp.get)
    kind = {p.name: p.kind for p in ars}
    return dict(id=row["id"], hard=row["hard"], count=f"{s.balls}-{s.strikes}", level=s.level,
                v13=dict(shares={k: round(v, 3) for k, v in sh13.items()}, passed=not f13, top_pitch=top13,
                         top_call=v13[0][1:] if v13 else None),
                proto=dict(shares={k: round(v, 3) for k, v in shp.items()}, passed=not fp, fails=fp, top_pitch=topp,
                           top_call=P.mix_list(prep, r["pi"], 1)[0][:2], conv=r["conv"]),
                same_top_pitch=top13 == topp, same_top_class=P.cls3(kind[top13]) == P.cls3(kind[topp]),
                pitch_tv=round(tv(pm13, pmp), 3))


def rows():
    t0 = time.time()
    n = len(doc()["rows"])
    res = pool_map(row_job, list(range(n)))
    out = dict(rows=n, v13_pass=sum(r["v13"]["passed"] for r in res), proto_pass=sum(r["proto"]["passed"] for r in res),
               same_top_pitch=sum(r["same_top_pitch"] for r in res), same_top_class=sum(r["same_top_class"] for r in res),
               pitch_tv_median=float(np.median([r["pitch_tv"] for r in res])),
               pitch_tv_worst=max(r["pitch_tv"] for r in res),
               hard_rows_with_not=[r["id"] for r in res if r["hard"] and r["proto"]["shares"]["not"] > 0],
               v13_hard_rows_with_not=[r["id"] for r in res if r["hard"] and r["v13"]["shares"]["not"] > 0],
               mean_shares_v13={k: round(float(np.mean([r["v13"]["shares"][k] for r in res])), 3) for k in ("acc", "arg", "not")},
               mean_shares_proto={k: round(float(np.mean([r["proto"]["shares"][k] for r in res])), 3) for k in ("acc", "arg", "not")},
               wall_s=round(time.time() - t0, 1), results=res)
    json.dump(out, open(os.path.join(RES, "rows.json"), "w"), indent=1, default=str)
    print(json.dumps({k: v for k, v in out.items() if k != "results"}, default=str))


if __name__ == "__main__":
    os.makedirs(RES, exist_ok=True)
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    {"twin": twin, "bench": bench, "props": props, "rows": rows}[cmd]()
