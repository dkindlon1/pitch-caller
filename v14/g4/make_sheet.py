"""Builds the call sheet for the logic x statistics classification (engine f799d0a). One row per situation: the engine's
top call, the top three calls with shares, and pitch-type shares. Deterministic.
usage: python3 v14/g4/make_sheet.py [--out PATH] [--engine LABEL]  (v14/g4/sheet_f799d0a.json is the frozen V1.3 sheet)"""
import sys, json, itertools, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
os.chdir(ROOT)
OUT = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else os.path.join(ROOT, "v14", "results", "sheet_current.json")
ENGINE = sys.argv[sys.argv.index("--engine") + 1] if "--engine" in sys.argv else "working tree"
from dataclasses import replace
exec(open(os.path.join(ROOT, 'tests_audit_v13.py')).read().split('# 1.')[0])
ARS = {"FB/SL/CH": AVG3, "FB/CB": FBCB, "FB/SL/CH/CB": FOUR}
SITS = {
    "empty, 0 out, 3rd inn, tie": dict(outs=0, bases=(False, False, False), inning=3, score_diff=0),
    "runner on 3rd, 1 out, 7th, tie": dict(outs=1, bases=(False, False, True), inning=7, score_diff=0),
    "bases loaded, 2 out, 5th, up 1": dict(outs=2, bases=(True, True, True), inning=5, score_diff=1),
}
COUNTS = [(0, 0), (1, 0), (0, 1), (2, 0), (1, 1), (0, 2), (2, 1), (1, 2), (3, 0), (3, 1), (2, 2), (3, 2)]
rows = []
for lvl, (an, ars), (sn, sk) in itertools.product(("hs", "college_d3", "college_d1"), ARS.items(), SITS.items()):
    for b, k in COUNTS:
        if an == "FB/CB" and sn != "empty, 0 out, 3rd inn, tie":
            continue
        if an == "FB/SL/CH/CB" and (b, k) not in ((0, 0), (2, 0), (0, 2), (3, 1), (3, 2), (1, 2)):
            continue
        s = Situation(b, k, sk["outs"], sk["bases"], inning=sk["inning"], level=lvl, pitch_count=45,
                      batters_faced=12, margin=sk["score_diff"])
        tab = e.solve_table(ars, replace(s, balls=0, strikes=0))
        pi = e.root_call(ars, s, tab)[0]
        top = sorted(pi.items(), key=lambda kv: -kv[1])[:3]
        ty = {}
        for a, v in pi.items():
            ty[a[0]] = ty.get(a[0], 0) + v
        rows.append({"id": f"C{len(rows)+1:03d}", "level": lvl, "arsenal": an, "situation": sn, "count": f"{b}-{k}",
                     "top3": [[a[0], a[1], round(v, 3)] for a, v in top],
                     "types": {n: round(v, 3) for n, v in sorted(ty.items(), key=lambda kv: -kv[1])}})
json.dump({"engine": ENGINE, "pitchers": {n: [(p.name, p.kind, p.grade, p.command, p.conf, p.shape, p.velo) for p in a] for n, a in ARS.items()},
           "rows": rows}, open(OUT, "w"), indent=1)
print(len(rows), "calls")
