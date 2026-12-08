"""V1.4 job 10f: tests 53-61 (the tag-pair pooling and the bundle it makes). Each prints ok or FAIL with counts, then
"N failures".

    python -m v14.job10f.test_pool                 # all of 53-61 (needs step 5's files under $PITCHIQ_DATA/fits/v14/job10f/)
    python -m v14.job10f.test_pool --only 53-56    # the tests on made-up numbers only (no bundle, no real term value)
Test 58 writes v14/job10f/bundle_diff.txt.
Test 61 (added after review 1 and 2) recomputes every pooled number from the raw field names of setups_measured.json
without calling v14/bundle/tagpool.py, and compares it with pool.json and with the bundle rows, outcome by outcome.
"""
import argparse
import json
import math
import os
from collections import Counter

import numpy as np

from hitter_data.v14_common import DATA, ROOT
from v14.bundle.build import canonical
from v14.bundle.tagpool import INPLAY, NUMBERS, SHIFTS, Z90, is_tag_pair, pool_terms

J = os.path.join(DATA, "fits", "v14", "job10f")
OLD = os.path.join(J, "before", "engine_v14_bundle.json")
POOLED_BUNDLE = os.path.join(J, "bundle_pooled.json")
NOPOOL_BUNDLE = os.path.join(J, "bundle_nopool.json")
POOL_JSON = os.path.join(J, "pool.json")
MEASURED = os.path.join(ROOT, "v14", "job8", "setups_measured.json")
DIFF_TXT = os.path.join(ROOT, "v14", "job10f", "bundle_diff.txt")
ROW_FIELDS = ("ratio", "inplay_runs", "value_pulled", "value_pulled_lo", "value_pulled_hi")
SAME_TOP = ("base", "k", "strike_rate", "pieces", "grades", "chase", "chase_model", "inplay_adj", "wp", "runs", "win",
            "groups", "spots", "settings", "profiles", "doors", "kinds", "outcomes", "count_groups", "fit_seasons",
            "version")
OUTC = ("ball", "hbp", "called", "whiff", "foul", "inplay")
SHIFT_IDX = (0, 2, 3, 4, 5)

FAIL = []


def result(n, title, ok, detail):
    if not ok:
        FAIL.append(n)
    print(f"{'ok  ' if ok else 'FAIL'} {n} {title} ({detail})")


# ---------------------------------------------------------------- made-up terms (no real value is used in 53-56)
def fake(n, x, s, name, at_bound=(), inplay=True):
    """a made-up setup 6 tag pair: the same x and s for all five shifts and for the in-play change"""
    t = dict(setup=6, role="bonus", name=name, pitches=n, aimed_factor=1.0, value_source="pro", at_bound=list(at_bound),
             landed_logodds={o: x for o in SHIFTS}, se_logodds={o: s for o in SHIFTS})
    if inplay:
        t["inplay_runs_per100_landed"] = x
        t["range90_inplay_aimed"] = [x - Z90 * s, x + Z90 * s]
    else:
        t["inplay_runs_per100_landed"] = None
        t["range90_inplay_aimed"] = None
    return t


THREE = [fake(100, 0.5, 0.2, "made-up 1"), fake(200, -0.3, 0.1, "made-up 2"), fake(700, 0.1, 0.05, "made-up 3"),
         dict(setup=6, role="base", name="made-up kind pair", pitches=5000),          # not a tag pair: ignored
         dict(setup=6, role="bonus", name="made-up empty", pitches=0)]                # no pitches: not in the output


def t53():
    # by hand: N = 1000; seen = (100 * .25 + 200 * .09 + 700 * .01) / 1000 = .05; noise = (100 * .04 + 200 * .01 +
    # 700 * .0025) / 1000 = .00775; T = .04225; B = .04225 / (.04225 + s^2) = 169/329, 169/209, 169/179
    want = dict(seen=0.05, noise=0.00775, T=0.04225)
    wantB = {0: 169 / 329, 1: 169 / 209, 2: 169 / 179}
    wantP = {0: 0.5 * 169 / 329, 1: -0.3 * 169 / 209, 2: 0.1 * 169 / 179}
    pooled, info = pool_terms(THREE)
    worst, cells = 0.0, 0
    for q in NUMBERS:
        nb = info["numbers"][q]
        for k in want:
            worst = max(worst, abs(nb[k] - want[k])); cells += 1
        for j in range(3):
            worst = max(worst, abs(info["terms"][j]["B"][q] - wantB[j])); cells += 1
            v = pooled[j]["logodds"][q] if q in SHIFTS else pooled[j]["inplay_per100"]
            worst = max(worst, abs(v - wantP[j])); cells += 1
    ok = worst < 1e-12 and sorted(pooled) == [0, 1, 2] and info["numbers"]["ball"]["N"] == 1000
    result(53, "the formula, by hand (three made-up terms)", ok,
           f"{cells} numbers against the hand-worked seen .05, noise .00775, T .04225, B 169/329, 169/209, 169/179 and "
           f"pooled values; largest difference {worst:.1e}; terms in the output {sorted(pooled)}")


def between(info):
    bad, n = 0, 0
    for t in info["terms"].values():
        for q in NUMBERS:
            B, x, v = t["B"][q], t["x"][q], t["pooled"][q]
            if B is None:
                continue
            n += 1
            if not (0 <= B <= 1) or abs(v) > abs(x) + 0 or (v != 0 and math.copysign(1, v) != math.copysign(1, x)):
                bad += 1
    return n, bad


def t54(real):
    _, info = pool_terms(THREE)
    n1, b1 = between(info)
    det = f"made-up: {n1} numbers, {b1} outside"
    ok = b1 == 0
    if real:
        d = json.load(open(MEASURED, encoding="utf-8"))
        _, ri = pool_terms(d["terms"])
        n2, b2 = between(ri)
        ok = ok and b2 == 0
        old = {r["id"]: r for r in json.load(open(OLD, encoding="utf-8"))["setups"]}
        new = json.load(open(POOLED_BUNDLE, encoding="utf-8"))["setups"]
        further = sum(1 for r in new if r["number"] == 6 and r["kind"] == "bonus" and r["n"] > 0 and
                      any(abs(a - 1) > abs(b - 1) for a, b in zip(r["ratio"], old[r["id"]]["ratio"])))
        det += (f"; real tag pairs: {n2} numbers, {b2} outside; reported, not judged: {further} tag-pair rows have an "
                f"outcome whose |ratio - 1| is larger than in the old bundle")
    else:
        det += "; real tag pairs: not run (step 5 files not there yet)"
    result(54, "between the raw term and the kind pair (0 <= B <= 1, same sign or 0, no larger)", ok, det)


def t55(real):
    terms = [fake(300, 0.4, s, f"made-up s={s}") for s in (0.02, 0.05, 0.1, 0.2, 0.4, 0.8)] + \
            [fake(300, -0.4, 0.3, "made-up neg"), fake(500, 0.1, 0.05, "made-up b")]
    sets = [("made-up", pool_terms(terms))]
    if real:
        d = json.load(open(MEASURED, encoding="utf-8"))
        sets.append(("real", pool_terms(d["terms"])))
    det, ok = [], True
    for nm, (pooled, info) in sets:
        ups = 0
        for q in NUMBERS:
            tt = sorted((t for t in info["terms"].values() if t["B"][q] is not None), key=lambda t: t["s"][q])
            ups += sum(1 for a, b in zip(tt, tt[1:]) if b["B"][q] > a["B"][q] and b["s"][q] > a["s"][q])
        det.append(f"{nm}: B goes up as s goes up {ups} times")
        ok = ok and ups == 0
    _, info = sets[0][1]
    same_x = [info["terms"][j] for j in range(6)]       # same x = 0.4, s rising
    nearer = all(abs(b["pooled"][q]) < abs(a["pooled"][q]) for q in NUMBERS for a, b in zip(same_x, same_x[1:]))
    ok = ok and nearer
    det.append(f"same x, larger s ends nearer 0 in every step: {nearer}")
    result(55, "a larger error moves further", ok, "; ".join(det))


def t56():
    terms = [fake(100, 0.01, 0.5, "made-up a"), fake(400, -0.02, 0.3, "made-up b"), fake(50, 0.05, 0.9, "made-up c")]
    p1, i1 = pool_terms(terms)
    p2, i2 = pool_terms(terms)
    Ts = [i1["numbers"][q]["T"] for q in NUMBERS]
    zeros = all((v["logodds"][q] if q in SHIFTS else v["inplay_per100"]) == 0.0 for v in p1.values() for q in NUMBERS)
    below = all(i1["numbers"][q]["seen"] < i1["numbers"][q]["noise"] and i1["numbers"][q]["max_needed"] for q in NUMBERS)
    same = json.dumps([p1, i1], sort_keys=True, default=str) == json.dumps([p2, i2], sort_keys=True, default=str)
    result(56, "zero spread pools fully, and nothing is random", all(T == 0 for T in Ts) and zeros and below and same,
           f"seen below noise in all six: {below}; T = {Ts}; every pooled value exactly 0: {zeros}; two calls identical: {same}")


# ---------------------------------------------------------------- tests on the real file and the bundles
def t57():
    d = json.load(open(MEASURED, encoding="utf-8"))
    T = d["terms"]
    pooled, info = pool_terms(T)
    saved = json.load(open(POOL_JSON, encoding="utf-8"))
    same_file = canonical(saved["pooled"]) == canonical({str(j): v for j, v in pooled.items()})
    kp = {tuple(t["name"].split(": ")[1].split(" -> ")) for t in T if t["setup"] == 6 and t["role"] == "base"}
    wall, wall_bad, null_ip, null_bad, empty, empty_bad, nokp, nokp_in = 0, 0, 0, 0, 0, 0, 0, 0
    inU = {q: 0 for q in NUMBERS}
    for j, t in enumerate(T):
        if not is_tag_pair(t):
            continue
        if int(t["pitches"]) == 0:
            empty += 1
            empty_bad += j in pooled
        else:
            r = info["terms"][j]
            for q in t.get("at_bound") or []:
                wall += 1
                if pooled[j]["logodds"][q] != 0.0 or q not in r["left_out"] or r["B"][q] is not None:
                    wall_bad += 1
            if t["inplay_runs_per100_landed"] is None:
                null_ip += 1
                if pooled[j]["inplay_per100"] is not None or INPLAY not in r["left_out"]:
                    null_bad += 1
            for q in NUMBERS:
                inU[q] += q not in r["left_out"]
        a, b = t["name"].split(": ")[1].split(" -> ")
        if (a.split(" ")[0], b.split(" ")[0]) not in kp:
            if int(t["pitches"]) > 0:
                nokp += 1
                nokp_in += j in pooled
    u_ok = all(inU[q] == info["numbers"][q]["terms_in_U"] for q in NUMBERS)
    ok = (wall_bad == 0 and null_bad == 0 and empty_bad == 0 and nokp == nokp_in and u_ok and same_file and wall > 0)
    result(57, "left-out numbers [D5] and the tag pairs with no setup 6 kind pair [D3] (real file)", ok,
           f"shifts at the wall {wall}, not 0 or in U {wall_bad}; null in-play {null_ip}, not None or in U {null_bad}; "
           f"no-pitch tag pairs {empty}, in the output {empty_bad}; tag pairs with no setup 6 kind pair and pitches "
           f"{nokp}, pooled {nokp_in}; U sizes match {u_ok}; pool.json = a fresh run {same_file}")


def t58():
    old = json.load(open(OLD, encoding="utf-8"))
    new = json.load(open(POOLED_BUNDLE, encoding="utf-8"))
    lines, ok = [], True
    lines.append(f"Field-by-field diff: OLD ({OLD}, hash {old['hash']}) against the pooled bundle "
                 f"({POOLED_BUNDLE}, hash {new['hash']}). Compared as canonical JSON text (v14/bundle/build.py:862-863).")
    lines.append("")
    lines.append("Top-level fields:")
    keys = sorted(set(old) | set(new))
    differ_top = []
    for k in keys:
        s = k in old and k in new and canonical(old[k]) == canonical(new[k])
        lines.append(f"  {k}: {'same' if s else 'differs'}")
        if not s:
            differ_top.append(k)
    top_ok = set(differ_top) <= {"setups", "code_commit", "hash"} and all(k in old and k in new for k in SAME_TOP)
    ok = ok and top_ok
    so, sn = old["setups"], new["setups"]
    ids_ok = [r["id"] for r in so] == [r["id"] for r in sn]
    ok = ok and ids_ok
    lines.append("")
    lines.append(f"setups: {len(so)} rows old, {len(sn)} rows new; ids and order the same: {ids_ok}")
    same_by, diff_by, fields = Counter(), Counter(), Counter()
    wrong_rows, wrong_fields, kind_pair_same = [], 0, 0
    for a, b in zip(so, sn):
        key = f"setup {a['number']} {a['kind']}"
        if canonical(a) == canonical(b):
            same_by[key] += 1
            if a["number"] == 6 and a["kind"] == "base":
                kind_pair_same += 1
            continue
        diff_by[key] += 1
        if not (a["number"] == 6 and a["kind"] == "bonus" and a["n"] > 0):
            wrong_rows.append(a["id"])
        for f in sorted(set(a) | set(b)):
            if canonical(a.get(f)) != canonical(b.get(f)):
                fields[f] += 1
                if f not in ROW_FIELDS:
                    wrong_fields += 1
    for key in sorted(set(same_by) | set(diff_by), key=lambda x: (int(x.split()[1]), x)):
        lines.append(f"  {key}: {same_by[key]} same, {diff_by[key]} differ")
    lines.append("Rows that differ, by field (count of rows):")
    for f in sorted(fields):
        lines.append(f"  {f}: {fields[f]}")
    kp_total = sum(1 for a in so if a["number"] == 6 and a["kind"] == "base")
    lines.append(f"Kind-pair rows (setup 6 base) identical: {kind_pair_same} of {kp_total}")
    lines.append(f"Rows that differ but are not setup 6 bonus rows with pitches: {wrong_rows or 'none'}")
    lines.append(f"Differing fields outside {', '.join(ROW_FIELDS)}: {wrong_fields}")
    ok = ok and not wrong_rows and wrong_fields == 0 and kind_pair_same == kp_total == 21
    with open(DIFF_TXT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")
    result(58, "the bundle differs only where it should (OLD against the pooled bundle)", ok,
           f"top-level fields that differ: {', '.join(differ_top)}; setups ids and order same {ids_ok}; rows that differ "
           f"{sum(diff_by.values())} (all setup 6 bonus with pitches: {not wrong_rows}), fields outside the five {wrong_fields}; "
           f"kind-pair rows identical {kind_pair_same} of {kp_total}; written {os.path.relpath(DIFF_TXT, ROOT)}")


def t59():
    old = json.load(open(OLD, encoding="utf-8"))
    nop = json.load(open(NOPOOL_BUNDLE, encoding="utf-8"))
    keys = sorted(set(old) | set(nop))
    differ = [k for k in keys if not (k in old and k in nop and canonical(old[k]) == canonical(nop[k]))]
    result(59, "no pooling = the old bundle", set(differ) <= {"code_commit", "hash"},
           f"{len(keys)} top-level fields; differ: {', '.join(differ) or 'none'}")


def shifted(p, b):
    """job 1's `shifted` (written out again here, as v14/bundle/setups.py:43-49): shift five log-odds, rescale once"""
    q = np.array(p, float)
    for o in SHIFT_IDX:
        pc = min(max(p[o], 1e-12), 1 - 1e-9)
        q[o] = 1.0 / (1.0 + np.exp(-(np.log(pc / (1 - pc)) + b[o])))
    return q / q.sum()


def t60():
    d = json.load(open(MEASURED, encoding="utf-8"))
    from v14.bundle.setups import term_id
    saved = json.load(open(POOL_JSON, encoding="utf-8"))["pooled"]
    new = json.load(open(POOLED_BUNDLE, encoding="utf-8"))
    rows = {r["id"]: r for r in new["setups"]}
    k = np.array(new["k"], float)
    worst, n = 0.0, 0
    for j, t in enumerate(d["terms"]):
        if not is_tag_pair(t) or int(t["pitches"]) == 0:
            continue
        pv = saved[str(j)]
        nn, f = int(t["pitches"]), t["aimed_factor"]
        p = np.array([t["typical_rate"][o] for o in OUTC])
        b = np.array([pv["logodds"].get(o, 0.0) for o in OUTC])
        dp = f * (shifted(p, b) - p)
        dL = 0.0 if pv["inplay_per100"] is None else f * pv["inplay_per100"] / 100.0
        w = nn / (nn + k)
        ratio = (p + w * dp) / p
        inplay = w[5] * dL
        r = rows[term_id(t)]
        worst = max(worst, float(np.max(np.abs(ratio - np.array(r["ratio"])))), abs(inplay - r["inplay_runs"]))
        n += 1
    result(60, "the rows are what the formula says [D1] (count pull included)", worst < 1e-12 and n > 0,
           f"{n} tag-pair rows; largest difference in ratio or inplay_runs {worst:.1e}")


# ---------------------------------------------------------------- test 61 (after review 1 and 2): an independent recompute
def t61():
    """Written from the raw field names of v14/job8/setups_measured.json alone; calls nothing from v14/bundle/tagpool.py
    or v14/bundle/setups.py. For each of the six numbers: seen, noise and T; for each tag pair and each named outcome:
    B and the pooled value. Compared (1) with pool.json (info.numbers, info.terms[j].B, pooled[j]) and (2) with the
    pooled inputs read back out of each bundle row: the row's ratio for outcome o (by the bundle's own `outcomes` list)
    is undone through the count pull w = n / (n + k_o), the aimed factor and the one rescale (hbp gets no shift, so it
    fixes the rescale), giving the log-odds shift that went in for o; inplay_runs is undone the same way."""
    names5 = ["ball", "called", "whiff", "foul", "inplay"]           # the five shifted outcomes, by name
    runs = "inplay_runs"
    z = 1.645                                                         # job 8's 90% range: estimate +- 1.645 se
    d = json.load(open(MEASURED, encoding="utf-8"))
    tp = [(j, t) for j, t in enumerate(d["terms"]) if t["setup"] == 6 and t["role"] == "bonus" and int(t["pitches"]) > 0]
    # x, s per term per number; a shift named in at_bound is left out (pooled 0); a null in-play estimate is left out (None)
    X, S, OUT_ = {}, {}, {}
    for j, t in tp:
        wall = set(t["at_bound"] or [])
        X[j], S[j], OUT_[j] = {}, {}, set()
        for o in names5:
            X[j][o] = float(t["landed_logodds"][o])
            if o in wall:
                OUT_[j].add(o)
            else:
                S[j][o] = float(t["se_logodds"][o])
        if t["inplay_runs_per100_landed"] is None:
            OUT_[j].add(runs)
        else:
            lo, hi = t["range90_inplay_aimed"]
            X[j][runs] = float(t["inplay_runs_per100_landed"])
            S[j][runs] = (float(hi) - float(lo)) / (2 * z * float(t["aimed_factor"]))
    mine = {}
    for o in names5 + [runs]:
        js = [j for j, _ in tp if o not in OUT_[j]]
        n = {j: int(dict(tp)[j]["pitches"]) for j in js}
        N = sum(n.values())
        seen = sum(n[j] * X[j][o] ** 2 for j in js) / N
        noise = sum(n[j] * S[j][o] ** 2 for j in js) / N
        mine[o] = dict(U=len(js), N=N, seen=seen, noise=noise, T=max(0.0, seen - noise))
    Bm, Pm = {}, {}
    for j, _ in tp:
        Bm[j], Pm[j] = {}, {}
        for o in names5 + [runs]:
            if o in OUT_[j]:
                Bm[j][o], Pm[j][o] = None, (None if o == runs else 0.0)
            else:
                T = mine[o]["T"]
                Bm[j][o] = 0.0 if T == 0 else T / (T + S[j][o] ** 2)
                Pm[j][o] = Bm[j][o] * X[j][o]

    rel = lambda a, b: abs(a - b) / max(1.0, abs(b))
    bad = []                                                           # (where, number or outcome, mine, theirs)
    # (1) pool.json
    pj = json.load(open(POOL_JSON, encoding="utf-8"))
    for o in names5 + [runs]:
        th = pj["info"]["numbers"][o]
        if th["terms_in_U"] != mine[o]["U"] or th["N"] != mine[o]["N"]:
            bad.append(("pool.json U/N", o, (mine[o]["U"], mine[o]["N"]), (th["terms_in_U"], th["N"])))
        for k_ in ("seen", "noise", "T"):
            if rel(mine[o][k_], th[k_]) > 1e-12:
                bad.append((f"pool.json {k_}", o, mine[o][k_], th[k_]))
    worst_pool, cells_pool = 0.0, 0
    if sorted(int(j) for j in pj["pooled"]) != sorted(j for j, _ in tp):
        bad.append(("pool.json terms", "-", len(tp), len(pj["pooled"])))
    for j, t in tp:
        pv, ti = pj["pooled"].get(str(j)), pj["info"]["terms"].get(str(j))
        if pv is None or ti is None:
            continue
        for o in names5 + [runs]:
            theirs_p = pv["logodds"][o] if o != runs else pv["inplay_per100"]
            theirs_b = ti["B"][o]
            for what, a, b in (("pooled", Pm[j][o], theirs_p), ("B", Bm[j][o], theirs_b)):
                cells_pool += 1
                if (a is None) != (b is None):
                    bad.append((f"pool.json {what} {t['name']}", o, a, b))
                elif a is not None:
                    e = rel(a, b)
                    worst_pool = max(worst_pool, e)
                    if e > 1e-12:
                        bad.append((f"pool.json {what} {t['name']}", o, a, b))
    # (2) the bundle rows: undo the count pull, the aimed factor and the rescale, outcome by outcome
    bun = json.load(open(POOLED_BUNDLE, encoding="utf-8"))
    app = json.load(open(os.path.join(ROOT, "app", "engine_v14_bundle.json"), encoding="utf-8"))
    if canonical(app) != canonical(bun):
        bad.append(("app/engine_v14_bundle.json is not the pooled bundle", "-", bun.get("hash"), app.get("hash")))
    outs = list(bun["outcomes"])
    kk = dict(zip(outs, [float(v) for v in bun["k"]]))
    rows = {r["id"]: r for r in bun["setups"]}
    lg = lambda v: math.log(v / (1 - v))
    worst_bun, cells_bun = 0.0, 0
    for j, t in tp:
        a_, b_ = t["name"].split(": ")[1].split(" -> ")
        rid = "s6_" + a_.replace(" ", ".") + "_" + b_.replace(" ", ".")
        r = rows.get(rid)
        if r is None or int(r["n"]) != int(t["pitches"]):
            bad.append(("bundle row", rid, int(t["pitches"]), None if r is None else r["n"]))
            continue
        n, f = int(t["pitches"]), float(t["aimed_factor"])
        rr_ = dict(zip(outs, r["ratio"]))
        p = {o: float(t["typical_rate"][o]) for o in outs}
        q = {o: p[o] + p[o] * (rr_[o] - 1) / (n / (n + kk[o])) / f for o in outs}     # the rescaled shifted rates
        scale = p["hbp"] / q["hbp"]                                                    # hbp is not shifted
        for o in names5:
            pc = min(max(p[o], 1e-12), 1 - 1e-9)
            back = lg(q[o] * scale) - lg(pc)                                           # the shift that went in for o
            e = abs(back - Pm[j][o])
            worst_bun = max(worst_bun, e); cells_bun += 1
            if e > 1e-7:
                bad.append((f"bundle {rid}", o, Pm[j][o], back))
        back_runs = r["inplay_runs"] * 100.0 / (n / (n + kk["inplay"])) / f
        want_runs = 0.0 if Pm[j][runs] is None else Pm[j][runs]
        e = abs(back_runs - want_runs) / max(1.0, abs(want_runs))
        worst_bun = max(worst_bun, e); cells_bun += 1
        if e > 1e-7:
            bad.append((f"bundle {rid}", runs, want_runs, back_runs))
    for b in bad[:8]:
        print(f"     61 differs: {b[0]} [{b[1]}]: recomputed {b[2]!r}, file {b[3]!r}")
    by = Counter(b[1] for b in bad)
    result(61, "an independent recompute from setups_measured.json's own field names matches pool.json and the bundle rows, "
               "outcome by outcome", not bad and len(tp) > 0,
           f"{len(tp)} tag pairs; seen/noise/T for {', '.join(names5 + [runs])}; pool.json: {cells_pool} B and pooled values, "
           f"largest relative difference {worst_pool:.1e}; app bundle = pooled bundle {canonical(app) == canonical(bun)}; bundle rows read back: {cells_bun} pooled inputs, largest "
           f"difference {worst_bun:.1e}; differences {len(bad)}" + (f" by number {dict(by)}" if bad else ""))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="53-61")
    a = ap.parse_args()
    want = set()
    for part in a.only.split(","):
        lo, _, hi = part.partition("-")
        want |= set(range(int(lo), int(hi or lo) + 1))
    real = os.path.exists(POOL_JSON) and os.path.exists(POOLED_BUNDLE) and want >= set(range(53, 61))
    tests = {53: t53, 54: lambda: t54(real), 55: lambda: t55(real), 56: t56, 57: t57, 58: t58, 59: t59, 60: t60, 61: t61}
    for nmb in sorted(want):
        tests[nmb]()
    print(f"{len(FAIL)} failures")
    return len(FAIL)


if __name__ == "__main__":
    raise SystemExit(1 if main() else 0)
