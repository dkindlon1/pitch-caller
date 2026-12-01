"""Plan v5 B7 fallback (Drew: "a coaching-rule hanger if the data can't identify one"): size the coaching-rule hanger
cost, PROPOSED only (nothing ships, no engine file changes; the cost is patched in this process).

The rule sized here: an off-speed pitch aimed at the middle (the heart) costs HANGER_COACH x run_scale x
min(1, (wild_today - W0) / (HANGER_GATE_FULL - W0)) more when wild_today > W0 (the pitch is under its expectation today;
W0 = HANGER_W0, 0 = the data gate's shape, 0.05 = a dead zone like HC_RAMP's "slightly under"), added where
the coaching reads are (engine.coach_credit, root only). HANGER_COACH is the policy entry (runs before run scale;
data_tables/policy_v13.json, null today).

Size per level (plan P2 / P5, B7): the smallest round size at which every HG row of that level passes with room (acceptable
share >= its bar + 5 points, not-acceptable share 0 where the row has not-acceptable cells), every HG relation holds, the
v12 gated rows (A5, B7, E2, C7, D3, B8, E8) pass and the v12 control rows (E1, E3, A4) keep their off-speed share (0.1
point). scenarios_hg_v13.json has 4 rows at D3 (HG-1a, 1b, 2, 3) and 1 at HS (HG-4): HS has < 3 graded rows, so HS uses
D3's size (x run scale at use); the HS-row-only size and D3 x 1.669 are reported for Drew. The HG rows are PROPOSED
(Drew hasn't graded them). Also reported: the not-landing slider-middle scenario (HG-1b) at each size.
usage (repo root): python readthrough/hanger_coach_size_v5.py --out PATH"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[1:]
OUT = argv[argv.index("--out") + 1] if "--out" in argv else None
sys.argv = [sys.argv[0], "--suite", "v12"]
sys.path.insert(0, HERE)
import scenarios as R  # noqa: E402

e = R.e
GRID = (0.0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.08, 0.10, 0.12, 0.15)
GATED = ("A5", "B7", "E2", "C7", "D3", "B8", "E8")
CONTROLS = ("E1", "E3", "A4")
ROOM = 0.05
TOL = 0.0005
_orig = e.coach_credit
SIZE = [0.0]
W0 = float(os.environ.get("HANGER_W0", "0"))   # dead zone: the cost ramps from wild_today W0 to HANGER_GATE_FULL (0 = the gate's shape)


def patched(p, q, s, arsenal=None):
    c = _orig(p, q, s, arsenal)
    if SIZE[0] and q == "middle" and e.is_offspeed(p.kind):
        wt = e.wild_today(p, s)
        if wt > W0:
            c -= SIZE[0] * min(1.0, (wt - W0) / (e.HANGER_GATE_FULL - W0))
    return c


e.coach_credit = patched


def run(size):
    SIZE[0] = size
    out = {}
    for suite, ids in (("v12", GATED + CONTROLS), ("hg_v13", None)):
        doc, _ = R.load(os.path.join(HERE, f"scenarios_{suite}.json"), os.path.join(HERE, f"scenarios_{suite}.sha256"))
        for row in doc["rows"]:
            if ids and row["id"] not in ids:
                continue
            g = R.grade(doc, row, "v09")
            ars, s, _ = R.build(doc, row)
            kinds = {p.name: p.kind for p in ars}
            os_share = sum(c[2] for c in g["calls"] if not e.is_fastball(kinds[c[0]]))
            mid = {pat: sum(c[2] for c in g["calls"] if R.matches(pat, kinds[c[0]], c[1])) for pat in ("SL:middle", "CH:middle", "CB:middle")}
            amin = row.get("acc_min", doc["pass_rule"]["acc_min"])
            out[row["id"]] = dict(suite=suite, level=s.level, passed=g["passed"], fails=g["fails"], shares=g["shares"],
                                  os_share=os_share, middle=mid, relation=row.get("relation"), acc_min=amin,
                                  has_not=bool(row["not_acceptable"]), top=g["calls"][:4])
    return out


def judge(r, b, level):
    """-> ok, why per row for the rows of `level` (HG) plus the v12 gated / control rows (D3 only)"""
    v = {}
    for rid, x in r.items():
        if x["suite"] == "hg_v13":
            if x["level"] != level:
                continue
            ok = x["passed"] and x["shares"]["acc"] >= x["acc_min"] + ROOM - 1e-9 and (not x["has_not"] or x["shares"]["not"] <= 1e-9)
            why = [f"acc {x['shares']['acc']:.3f} (bar {x['acc_min']:.2f} + room), not {x['shares']['not']:.3f}"]
            rel = x["relation"]
            if rel:
                pat = rel["pattern"]
                y = x["middle"][pat]
                if rel["type"] == "not_below_h0":
                    good = y >= b[rid]["middle"][pat] - TOL
                elif rel["type"] == "equal_h0":
                    good = abs(y - b[rid]["middle"][pat]) <= TOL
                else:
                    good = y <= 0.5 * r[rel["of"]]["middle"][pat] + TOL
                why.append(f"{pat} {y:.3f} ({rel['type']})")
                ok = ok and good
            v[rid] = dict(ok=ok, why="; ".join(why))
        elif level == "college_d3":
            if rid in GATED:
                v[rid] = dict(ok=x["passed"], why="; ".join(x["fails"]) or "passes")
            else:
                d = x["os_share"] - b[rid]["os_share"]
                v[rid] = dict(ok=abs(d) <= TOL, why=f"off-speed {x['os_share']:.3f} vs {b[rid]['os_share']:.3f} at 0")
    return all(z["ok"] for z in v.values()), v


def main():
    runs = {h: run(h) for h in GRID}
    base = runs[0.0]
    res = {"grid": list(GRID), "w0": W0, "levels": {}}
    for level in ("college_d3", "hs"):
        chosen, table = None, []
        for h in GRID:
            ok, v = judge(runs[h], base, level)
            table.append(dict(size=h, ok=ok, rows=v))
            if ok and chosen is None and h > 0:
                chosen = h
            print(f"{level} size {h:<6}: {'PASS' if ok else 'fails ' + ', '.join(k for k, x in v.items() if not x['ok'])}", flush=True)
        res["levels"][level] = dict(chosen=chosen, table=table)
    d3 = res["levels"]["college_d3"]["chosen"]
    res["hs_policy"] = dict(rule="P5: HS has 1 HG row (< 3): HS uses D3's size, x run scale at use",
                            d3_size=d3, hs_row_only_size=res["levels"]["hs"]["chosen"],
                            d3_times_1669=(round(d3 * 1.669, 4) if d3 else None),
                            hs_run_scale=e.run_scale("hs"))
    res["hg1b_slider_middle"] = {str(h): runs[h]["HG-1b"]["middle"]["SL:middle"] for h in GRID}
    res["runs"] = {str(h): r for h, r in runs.items()}
    print(json.dumps(res["hs_policy"]), flush=True)
    print("HG-1b (slider not landing, 1-1) SL middle by size:", res["hg1b_slider_middle"], flush=True)
    if OUT:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, "w", encoding="utf8", newline="\n") as f:
            json.dump(res, f, indent=1)


if __name__ == "__main__":
    main()
