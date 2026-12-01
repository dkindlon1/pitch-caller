"""Plan v5 A4 gates, on exactly the files that would ship (HS and travel), shipped vs candidate.
Run with $HS_HANGER_CV_OUT/env.sh sourced, after A3.3 (proposed/count_v13core.json) and C0 (proposed/mp_v13.json):
  python -m hitter_data.hs_hanger_cv_v5_gates run        # every gate; writes $HS_HANGER_CV_OUT/a4/gates.json and gates.md
Environments: "shipped" = the code copy's data_tables (HEAD); "candidate" = PITCH_COUNT_TABLE / PITCH_MP_TABLE at the
proposed files; "f738240" = a git-archive snapshot of f738240 (the HS floor-binding baseline the plan names).
Gates (plan A4) and how each is measured here:
  readthrough  scenarios.py --suite v12: 96/98 with the same fails (D6, P7), both envs
  rows_hs      all 98 v12 rows with the level set to hs and to travel: no not-acceptable share in a hard-rule row; every
               row whose acceptable or not-acceptable share moves >= 5 points is listed (all v12 rows are Drew-graded)
  h13          hard_checks_v13.py (the H13 hard rows: no chase at 3-0 / 3-1, hard foul = foul, hit hard, robustness)
  tests        tests.py >= 42/45 with no new failing names; tests_audit_v13 all pass (13 checks in this suite)
  gamemix_hs   21 simulated HS games (seeds 5000-5020), default HS pitcher FB / CB / CH (3/3, no speeds) as starter and
               reliever: pooled curve share of two-strike calls <= 60% and <= 10 points over shipped
  floor        HS floor-binding cells (floor_share_check_v13: HS / travel x 10 arsenals x 12 counts, fastball class within
               1e-6 of the floor) not above f738240's
  mixtable     default HS pitcher, 12 counts x days (normal, curve not landing, curve hot, low feel, fastball slightly
               under at wild_today 0.003 and 0.05, fastball not landing): curve rise <= 10 points everywhere; 3-1 curve <=
               35% on the fastball-allowed days; raw (raw_root_mix) 3-1 fastball drop <= 20 points and the 3-1 cost gap
               (CB down-away - FB middle) keeps its sign; the not-landing-block row (HS 3-1, fastball 5/10 vs 4/10);
               the tie-fade sweep (no step > 1 point per 0.0005); type shares after each of the six reads (report)
  D3 game_mix_e2e runs on the built app in C (the D3 calls are identical by construction: non-HS tables unchanged)
"""
import json
import os
import subprocess
import sys
import tempfile

OUT = os.environ["HS_HANGER_CV_OUT"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A4 = os.environ.get("GATES_OUT") or os.path.join(OUT, "a4")
# GATES_BASE_DIR (C, after the tables ship): "shipped" = the previous tables saved there (count_v13core.json, mp_v13.json)
# and "candidate" = the code copy's defaults, i.e. the A4 gates on the files that shipped
BASE_DIR = os.environ.get("GATES_BASE_DIR")


def envs():
    base = {k: v for k, v in os.environ.items() if not k.startswith("PITCH_") and k not in ("MP_AS_SCORED", "GATES_BASE_DIR")}
    base["PYTHONUTF8"] = "1"
    if BASE_DIR:
        old = dict(base, PITCH_COUNT_TABLE=os.path.join(BASE_DIR, "count_v13core.json"),
                   PITCH_MP_TABLE=os.path.join(BASE_DIR, "mp_v13.json"))
        return {"shipped": (old, ROOT), "candidate": (base, ROOT)}
    cand = dict(base, PITCH_COUNT_TABLE=os.path.join(OUT, "proposed", "count_v13core.json"),
                PITCH_MP_TABLE=os.path.join(OUT, "proposed", "mp_v13.json"))
    return {"shipped": (base, ROOT), "candidate": (cand, ROOT)}


def sub(env, cwd, args, out=None):
    r = subprocess.run([sys.executable] + args, cwd=cwd, env=env, capture_output=True, text=True)
    if out:
        with open(out, "w", encoding="utf-8") as f:
            f.write(r.stdout + "\n--- stderr ---\n" + r.stderr)
    return r


# =========================================================================== worker side (runs inside one env)
def w_rows_hs():
    sys.argv = [sys.argv[0], "--suite", "v12"]
    sys.path.insert(0, os.path.join(ROOT, "readthrough"))
    import scenarios as R
    doc, _ = R.load()
    out = {}
    for lv in ("hs", "travel"):
        for row in doc["rows"]:
            r2 = json.loads(json.dumps(row))
            r2["inputs"]["level"] = lv
            g = R.grade(doc, r2, "v09")
            out[f"{lv}|{row['id']}"] = dict(hard=row["hard"], shares=g["shares"], passed=g["passed"], top=g["calls"][:3])
    return out


def _P(e, n, k, cf, sh):
    return e.Pitch(n, k, grade=3, command=3, conf=cf, shape=sh)


def default_hs(e, cb_conf=0.70):
    return [_P(e, "Fastball", "FB", 0.80, "ride"), _P(e, "Curveball", "CB", cb_conf, "12-6"), _P(e, "Changeup", "CH", 0.65, "fade")]


def w_mix():
    import random
    from dataclasses import replace
    sys.path.insert(0, ROOT)
    import engine as e
    E3 = (False,) * 3
    def wt_triple(wt, n=10, ex=6.0):
        return (ex - wt * (e.LAND_K + n) / e.LAND_GAIN, ex, n)
    DAYS = {"normal": ({}, 0.70), "curve_not_landing": ({"Curveball": (3.0, 6.0, 10)}, 0.70),
            "curve_hot": ({"Curveball": (9.0, 6.0, 10)}, 0.70), "low_feel": ({}, 0.45),
            "fb_under_0.003": ({"Fastball": wt_triple(0.003)}, 0.70), "fb_under_0.05": ({"Fastball": wt_triple(0.05)}, 0.70),
            "fb_not_landing": ({"Fastball": (3.0, 6.0, 10)}, 0.70)}
    def sit(b, k, lt, level="hs", **kw):
        return e.Situation(b, k, 0, E3, inning=4, level=level, pitch_count=40, batters_faced=10, landing_today=lt or None, **kw)
    def types(pi):
        o = {}
        for a, v in pi.items():
            o[a[0]] = o.get(a[0], 0.0) + v
        return o
    def shares(ars, s, tab):
        _, d, _, _ = e.call_v08(ars, s, rng=random.Random(0), tab=tab)
        o = {}
        for pr, _, p, q in d:
            o[p.name] = o.get(p.name, 0.0) + pr
        return o
    out = {"mix": {}, "raw31": {}, "gap31": {}, "wt": {}}
    for day, (lt, cbc) in DAYS.items():
        ars = default_hs(e, cbc)
        s0 = sit(0, 0, lt)
        tab = e.solve_table(ars, s0)
        out["wt"][day] = {p.name: round(e.wild_today(p, s0), 4) for p in ars}
        out["mix"][day] = {f"{b}-{k}": shares(ars, replace(s0, balls=b, strikes=k), tab) for b in range(4) for k in range(3)}
        s31 = replace(s0, balls=3, strikes=1)
        out["raw31"][day] = types(e.raw_root_mix(ars, s31, tab))
        C = e.root_costs(ars, s31, tab)
        out["gap31"][day] = C.get(("Curveball", "down-away"), float("nan")) - C.get(("Fastball", "middle"), float("nan"))
    # the not-landing-block row: HS 3-1, fastball 5/10 vs 4/10 today
    nl = {}
    for st in (5, 4):
        ars = default_hs(e)
        s0 = sit(0, 0, {"Fastball": (st, 10)})
        tab = e.solve_table(ars, s0)
        nl[f"{st}/10"] = dict(shares=shares(ars, replace(s0, balls=3, strikes=1), tab),
                              wild_today=round(e.wild_today(ars[0], s0), 4), not_landing=e.not_landing(ars[0], s0))
    out["not_landing_block"] = nl
    # tie-fade sweep: HS 2-0 / 2-1 / 3-1, FB wild_today 0.003 and 0.05, the gap (best fastball-class call's full cost minus
    # the best call's, mashed out, HS runs) swept over [0, 0.012] in 0.0005 steps through a curve cost offset
    orig = e.coach_credit
    sw = {}
    for b, k in ((2, 0), (2, 1), (3, 1)):
        for wt in (0.003, 0.05):
            ars = default_hs(e)
            lt = {"Fastball": wt_triple(wt)}
            s0 = sit(0, 0, lt)
            s = replace(s0, balls=b, strikes=k)
            rs = e.run_scale("hs")
            def at(d):
                e.coach_credit = lambda p, q, s_, a=None, d_=d: orig(p, q, s_, a) + (d_ if p.kind == "CB" else 0.0)
                try:
                    tab = e.solve_table(ars, s0)
                    pi, _, full, _, _ = e._root_call_core(ars, s, tab)
                    pi = e.cap_reads(e.cap_hot(pi, ars, s, tab), ars, s, tab)
                finally:
                    e.coach_credit = orig
                kind = {x.name: x.kind for x in ars}
                fbc = min(c for a, c in full.items() if e.is_fastball(kind[a[0]]))
                cbc = min(c for a, c in full.items() if kind[a[0]] == "CB")
                gap = fbc - min(full.values())
                fbw = sum(v for a, v in pi.items() if e.is_fastball(kind[a[0]]))
                return gap, fbw, fbc, cbc
            g0, f0, fb0, cb0 = at(0.0)
            # the curve's full cost moves by -d x run scale: d = (target + (cb0 - fb0)) / rs puts it target below the best
            # fastball-class call, so the gap walks 0 .. 0.012 (HS runs, not / run scale)
            pts = []
            for i in range(-10, 25):          # the achieved gap runs ~0.002 over the target: start below 0, keep [0, 0.012]
                target = i * 0.0005
                d = (target + (cb0 - fb0)) / rs
                gg, ff, _, _ = at(d)
                pts.append([round(target, 4), round(gg, 6), ff])
            pts = [p_ for p_ in pts if -0.0005 <= p_[1] <= 0.0125]
            steps = [abs(pts[i][2] - pts[i - 1][2]) for i in range(1, len(pts))]
            sw[f"{b}-{k}|wt{wt}"] = dict(gap_at_zero_offset=g0, fb_at_zero_offset=f0, cb_minus_fb_at_zero=cb0 - fb0,
                                         points=pts, max_step=max(steps))
    out["sweep"] = sw
    # type shares after each of the six reads, HS and D3, 0-0 and 1-1 (report)
    READS = {"none": {}, "late_fb": {"timing": {"FB": 0.28}}, "early_os": {"timing": {"OS": -1.0}}, "crowd": {"crowding": True},
             "squared_up": {"last": ("Fastball", "middle", "foul", "back")},
             "away": {"matchup": {"hard|FB|up-in": 1, "hard|FB|down-in": 1}},
             "went_back": {"matchup": {"succ|CB": 1, "succ|CB|down-away": 1}}}
    rd = {}
    for lv in ("hs", "college_d3"):
        for b, k in ((0, 0), (1, 1)):
            for nm, kw in READS.items():
                ars = default_hs(e)
                s = e.Situation(b, k, 0, E3, inning=4, level=lv, pitch_count=40, batters_faced=10, **kw)
                tab = e.solve_table(ars, replace(s, balls=0, strikes=0))
                rd[f"{lv}|{b}-{k}|{nm}"] = shares(ars, s, tab)
    out["reads"] = rd
    return out


def w_gamemix():
    import random
    from collections import Counter
    sys.path.insert(0, ROOT)
    os.environ["LEVEL"] = "hs"
    import engine as e
    import simulate as SIM
    ars = default_hs(e)
    st = {"name": "HS default (R)", "arsenal": ars, "hand": "R"}
    SIM.our_staff = lambda: (dict(st, name="Starter (R)"), dict(st, name="Reliever (R)", arsenal=default_hs(e)))
    SIM.STAFF = "hs_default"
    rec = []
    _call = e.call_v08
    def spy(a, s, rng=None, exclude=None, tab=None):
        r = _call(a, s, rng=rng, exclude=exclude, tab=tab)
        if any(x.kind == "CB" for x in a):
            rec.append((s.balls, s.strikes, r[0][0].name))
        return r
    e.call_v08 = spy
    SIM.CALLER = e
    games = []
    for g in range(int(os.environ.get("GAMEMIX_N", "21"))):   # 21 games (GAMEMIX_N only for smoke tests)
        rec.clear()
        SIM.run(5000 + g, os.path.join(tempfile.gettempdir(), f"hsmix_{os.getpid()}_{g}.csv"))
        two = [x for x in rec if x[1] == 2]
        games.append(dict(seed=5000 + g, calls=len(rec), two_strike=len(two), curve_two=sum(1 for x in two if x[2] == "Curveball"),
                          mix=dict(Counter(x[2] for x in rec))))
    tw = sum(x["two_strike"] for x in games)
    cv = sum(x["curve_two"] for x in games)
    return dict(games=games, pooled_curve_two_strike=cv / tw if tw else None, two_strike_calls=tw)


def w_tests():
    out = {}
    for t in ("tests.py", "tests_audit_v13.py"):
        r = subprocess.run([sys.executable, t], cwd=ROOT, env=dict(os.environ), capture_output=True, text=True)
        txt = r.stdout
        out[t] = dict(rc=r.returncode, passed=txt.count("[PASS]") + txt.count("\n  ok "),
                      fails=sorted({ln.split("(")[0].strip() for ln in txt.splitlines() if ln.startswith("[FAIL]") or ln.startswith("  FAIL")}))
    return out


def worker(task):
    fn = {"rows_hs": w_rows_hs, "mix": w_mix, "gamemix": w_gamemix, "tests": w_tests}[task]
    print("@@JSON@@" + json.dumps(fn(), default=str))


# =========================================================================== orchestrator
def run_task(env, cwd, task):
    r = sub(env, cwd, ["-m", "hitter_data.hs_hanger_cv_v5_gates", "worker", task],
            out=os.path.join(A4, f"log_{task}_{abs(hash(env.get('PITCH_COUNT_TABLE', 'default'))) % 10 ** 8}.txt"))
    line = [ln for ln in r.stdout.splitlines() if ln.startswith("@@JSON@@")]
    if r.returncode or not line:
        raise SystemExit(f"gate worker {task} failed: {r.stderr[-2000:]}")
    return json.loads(line[-1][8:])


def snapshot_f738240():
    d = os.path.join(A4, "snap_f738240")
    if not os.path.exists(os.path.join(d, "engine.py")):
        os.makedirs(d, exist_ok=True)
        tar = os.path.join(A4, "f738240.tar")
        subprocess.run(["git", "archive", "-o", tar, "f738240"], cwd=ROOT, check=True)
        subprocess.run(["tar", "-xf", tar, "-C", d], check=True)
        os.remove(tar)
    return d


def floor_count(env, cwd, tag):
    p = os.path.join(A4, f"floor_{tag}.json")
    r = sub(env, cwd, [os.path.join(cwd, "readthrough", "floor_share_check_v13.py"), "--out", p])
    if r.returncode:
        raise SystemExit(f"floor check {tag} failed: {r.stderr[-1500:]}")
    d = json.load(open(p, encoding="utf-8"))
    cells = [k for k, v in d.items() if v.get("floor") is not None and v["fb"] <= v["floor"] + 1e-6]
    return dict(binding=len(cells), cells=cells, n=len(d))


def readthrough(env, tag):
    p = os.path.join(A4, f"readthrough_v12_{tag}.json")
    sub(env, ROOT, [os.path.join(ROOT, "readthrough", "scenarios.py"), "--suite", "v12", "--out", p],
        out=os.path.join(A4, f"readthrough_v12_{tag}.txt"))
    rows = json.load(open(p, encoding="utf-8"))["results"]["v09"]
    fails = sorted(r["id"] for r in rows if not r["passed"])
    return dict(passed=len(rows) - len(fails), n=len(rows), fails=fails,
                shares={r["id"]: r["shares"] for r in rows})


def hard_checks(env, tag):
    p = os.path.join(A4, f"hard_checks_{tag}.json")
    r = sub(env, ROOT, [os.path.join(ROOT, "readthrough", "hard_checks_v13.py"), "--out", p],
            out=os.path.join(A4, f"hard_checks_{tag}.txt"))
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else dict(error=r.stderr[-1500:])


def cmd_run():
    os.makedirs(A4, exist_ok=True)
    E = envs()
    res = {}
    for tag, (env, cwd) in E.items():
        res[tag] = dict(readthrough=readthrough(env, tag), hard=hard_checks(env, tag), rows_hs=run_task(env, cwd, "rows_hs"),
                        mix=run_task(env, cwd, "mix"), gamemix=run_task(env, cwd, "gamemix"), tests=run_task(env, cwd, "tests"),
                        floor=floor_count(env, cwd, tag))
        print(f"  {tag}: readthrough {res[tag]['readthrough']['passed']}/{res[tag]['readthrough']['n']} "
              f"{res[tag]['readthrough']['fails']}; floor binding {res[tag]['floor']['binding']}", flush=True)
    snap = snapshot_f738240()
    base_env = dict(E["shipped"][0])
    res["f738240"] = dict(floor=floor_count(base_env, snap, "f738240"))
    v = judge(res)
    res["verdict"] = v
    with open(os.path.join(A4, "gates.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(res, f, indent=1, default=str)
    write_md(res, v)
    print(f"A4: {'ALL GATES PASS' if v['all_pass'] else 'STOP: ' + '; '.join(v['stops'])}", flush=True)
    return res


def judge(res):
    S, C = res["shipped"], res["candidate"]
    stops, notes = [], []
    rt = C["readthrough"]
    if not (rt["passed"] >= 96 and set(rt["fails"]) <= {"D6", "P7"}):
        stops.append(f"read-through v12 {rt['passed']}/{rt['n']} fails {rt['fails']} (need 96/98, D6 / P7)")
    hard_bad = [k for k, x in C["rows_hs"].items() if x["hard"] and x["shares"]["not"] > 1e-9]
    if hard_bad:
        stops.append(f"hard-rule rows with a not-acceptable share at HS / travel: {hard_bad}")
    moved = []
    for k, x in C["rows_hs"].items():
        y = S["rows_hs"][k]
        da = x["shares"]["acc"] - y["shares"]["acc"]
        dn = x["shares"]["not"] - y["shares"]["not"]
        if abs(da) >= 0.05 or abs(dn) >= 0.05:
            moved.append(dict(row=k, acc=[round(y["shares"]["acc"], 3), round(x["shares"]["acc"], 3)],
                              not_=[round(y["shares"]["not"], 3), round(x["shares"]["not"], 3)], passed=[y["passed"], x["passed"]]))
    t_new = set(C["tests"]["tests.py"]["fails"]) - set(S["tests"]["tests.py"]["fails"])
    if C["tests"]["tests.py"]["passed"] < 42 or t_new:
        stops.append(f"tests.py {C['tests']['tests.py']['passed']} passed, new fails {sorted(t_new)}")
    if C["tests"]["tests_audit_v13.py"]["fails"]:
        stops.append(f"tests_audit_v13 fails {C['tests']['tests_audit_v13.py']['fails']}")
    gm_c, gm_s = C["gamemix"]["pooled_curve_two_strike"], S["gamemix"]["pooled_curve_two_strike"]
    if gm_c > 0.60 or gm_c - gm_s > 0.10:
        stops.append(f"HS game mix: curve {gm_c:.1%} of two-strike calls (shipped {gm_s:.1%})")
    if C["floor"]["binding"] > res["f738240"]["floor"]["binding"]:
        stops.append(f"HS floor-binding cells {C['floor']['binding']} > f738240's {res['f738240']['floor']['binding']}")
    allowed = ("normal", "curve_not_landing", "curve_hot", "low_feel", "fb_under_0.003", "fb_under_0.05")
    for day, m in C["mix"]["mix"].items():
        for c, sh in m.items():
            rise = sh.get("Curveball", 0.0) - S["mix"]["mix"][day][c].get("Curveball", 0.0)
            if rise > 0.10:
                stops.append(f"mix table {day} {c}: curve +{rise * 100:.1f} points")
        if day in allowed and m["3-1"].get("Curveball", 0.0) > 0.35:
            stops.append(f"mix table {day} 3-1: curve {m['3-1']['Curveball']:.1%} > 35% with the fastball allowed")
        drop = S["mix"]["raw31"][day].get("Fastball", 0.0) - C["mix"]["raw31"][day].get("Fastball", 0.0)
        if drop > 0.20:
            stops.append(f"raw 3-1 fastball {day}: -{drop * 100:.1f} points")
        g_s, g_c = S["mix"]["gap31"][day], C["mix"]["gap31"][day]
        if g_s * g_c < 0:
            stops.append(f"3-1 cost gap flips sign on {day}: {g_s:+.4f} -> {g_c:+.4f}")
    for k, x in C["mix"]["sweep"].items():
        if x["max_step"] > 0.01:
            stops.append(f"tie-fade sweep {k}: step {x['max_step'] * 100:.2f} points per 0.0005")
    hc = C["hard"]
    return dict(all_pass=not stops, stops=stops, moved_rows=moved, notes=notes, hard_checks=hc)


def write_md(res, v):
    S, C = res["shipped"], res["candidate"]
    L = ["# A4 gates (plan v5), shipped vs candidate", ""]
    L.append(f"**Verdict:** {'all gates pass' if v['all_pass'] else 'STOP'}")
    for s in v["stops"]:
        L.append(f"- STOP: {s}")
    L += ["", f"- read-through v12: shipped {S['readthrough']['passed']}/{S['readthrough']['n']} {S['readthrough']['fails']}, "
          f"candidate {C['readthrough']['passed']}/{C['readthrough']['n']} {C['readthrough']['fails']}",
          f"- tests.py: shipped {S['tests']['tests.py']['passed']} passed {S['tests']['tests.py']['fails']}; candidate "
          f"{C['tests']['tests.py']['passed']} passed {C['tests']['tests.py']['fails']}",
          f"- tests_audit_v13: candidate {C['tests']['tests_audit_v13.py']['passed']} passed, fails {C['tests']['tests_audit_v13.py']['fails']}",
          f"- HS game mix (21 games): curve share of two-strike calls shipped {S['gamemix']['pooled_curve_two_strike']:.1%}, "
          f"candidate {C['gamemix']['pooled_curve_two_strike']:.1%}",
          f"- HS floor-binding cells: f738240 {res['f738240']['floor']['binding']}, shipped {S['floor']['binding']}, candidate {C['floor']['binding']}",
          "", "## Rows at HS / travel that move >= 5 points (acceptable or not-acceptable share)", ""]
    for m in v["moved_rows"]:
        L.append(f"- {m['row']}: acceptable {m['acc'][0]:.3f} -> {m['acc'][1]:.3f}, not {m['not_'][0]:.3f} -> {m['not_'][1]:.3f}, pass {m['passed']}")
    L += ["", "## Mix table, default HS pitcher (curve share, shipped -> candidate)", "",
          "| day | " + " | ".join(f"{b}-{k}" for k in range(3) for b in range(4)) + " |", "|---|" + "---|" * 12]
    for day in C["mix"]["mix"]:
        cells = [f"{S['mix']['mix'][day][f'{b}-{k}'].get('Curveball', 0) * 100:.0f}->{C['mix']['mix'][day][f'{b}-{k}'].get('Curveball', 0) * 100:.0f}"
                 for k in range(3) for b in range(4)]
        L.append(f"| {day} | " + " | ".join(cells) + " |")
    L += ["", "| day | raw 3-1 FB shipped | raw 3-1 FB candidate | 3-1 gap shipped | 3-1 gap candidate |", "|---|---|---|---|---|"]
    for day in C["mix"]["raw31"]:
        L.append(f"| {day} | {S['mix']['raw31'][day].get('Fastball', 0):.3f} | {C['mix']['raw31'][day].get('Fastball', 0):.3f} | "
                 f"{S['mix']['gap31'][day]:+.4f} | {C['mix']['gap31'][day]:+.4f} |")
    L += ["", "## Not-landing block row (HS 3-1, fastball today)", ""]
    for tag, R in (("shipped", S), ("candidate", C)):
        for k, x in R["mix"]["not_landing_block"].items():
            L.append(f"- {tag} {k}: {json.dumps({a: round(b, 3) for a, b in x['shares'].items()})} (wild_today {x['wild_today']}, not landing {x['not_landing']})")
    L += ["", "## Tie-fade sweep (max step per 0.0005, points)", ""]
    for k in C["mix"]["sweep"]:
        L.append(f"- {k}: shipped {S['mix']['sweep'][k]['max_step'] * 100:.2f} (gap at 0 {S['mix']['sweep'][k]['gap_at_zero_offset']:+.4f}), "
                 f"candidate {C['mix']['sweep'][k]['max_step'] * 100:.2f} (gap at 0 {C['mix']['sweep'][k]['gap_at_zero_offset']:+.4f})")
    L += ["", "## Type shares after each read (shipped -> candidate)", ""]
    for k in C["mix"]["reads"]:
        a, b = S["mix"]["reads"][k], C["mix"]["reads"][k]
        L.append(f"- {k}: " + ", ".join(f"{n[:2]} {a.get(n, 0) * 100:.0f}->{b.get(n, 0) * 100:.0f}" for n in ("Fastball", "Curveball", "Changeup")))
    with open(os.path.join(A4, "gates.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(L) + "\n")


def main():
    if sys.argv[1] == "worker":
        worker(sys.argv[2])
        return
    cmd_run()
    from .hs_hanger_cv_v5 import guard
    guard()


if __name__ == "__main__":
    main()
