"""V1.4 scoreboard: property tests. Instead of grading single hand-picked rows, these sweep families of game states and
check rules that must hold in every one of them. Run on the Python reference engine (engine.py) from the repo root.

  P1 landing order    more strikes landed today on a pitch (same number thrown) never makes that pitch less likely:
                      its share may not fall by more than TOL_MONO between neighbouring strike counts
  P2 single tap       one hitter read (late / early on a class, one earlier-trip event, crowding) never scripts the
                      at-bat: the call mix moves at most TAP_TV, and no single call jumps to TAP_TOP or more
  P3 cliffs           a one-step nudge (one more strike landed, confidence +0.02 near the cutoff, one more pitch on the
                      count near the cap, the score one run different late) never moves the call mix more than CLIFF_TV
  P4 hard rules       no chase at 3-0, 3-1 or 2-2 in any state swept; a shaken-off call never comes back
  P5 well-formed      every call mix sums to 1, has no negative or NaN share, uses only the arsenal's pitches, and the
                      same state gives the same answer twice
  P6 ranked list      at 2-0 / 3-0 / 3-1 a non-fastball landing clearly better today than the fastball gains share
  P7 evidence step    one more strike landed today moves the PITCH shares (job 6) at most EVID_TV through the SOFT effects (Drew,
                      Dec 2: the step does not apply to hard rules). V1.4: each ladder step is split in two, the soft
                      move (the hard rules held at the previous record: opts rule_landing) and the hard-rule move (the
                      not-landing ramp), reported separately. V1.3: the whole move.

The thresholds are Claude's proposals, not Drew's rulings; they are printed with every run so they can be changed.
usage: python3 v14/props.py [--json PATH] [--workers N] [--quick] [--engine v13|v14]
  --engine v14   run the same checks on the V1.4 core (v14/core, call_v14; mixes on V1.4's target ids). Default v13."""
import json
import math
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
import scenarios as R  # noqa: E402

TOL_MONO = 0.02     # P1: a share may dip by at most 2 points when one more strike lands (numerical slack)
TAP_TV = 0.15       # P2: one read moves at most 15 points of the call mix (Drew, Dec 2)
TAP_TOP = 0.60      # P2: and no single call reaches 60% after one read (unless it was already there) (Drew, Dec 2)
CLIFF_TV = 0.20     # P3: a one-step nudge moves at most 20 points of the call mix
EVID_TV = 0.15      # P7: one more pitch of evidence (a strike landed today) moves the mix at most 15 points (Drew, Dec 2)
QUICK = "--quick" in ARGS
WORKERS = int(ARGS[ARGS.index("--workers") + 1]) if "--workers" in ARGS else max(1, (os.cpu_count() or 2) - 2)
ENGINE = ARGS[ARGS.index("--engine") + 1] if "--engine" in ARGS else os.environ.get("V14_PROPS_ENGINE", "v13")
os.environ["V14_PROPS_ENGINE"] = ENGINE      # spawn workers re-import this file with the rewritten sys.argv below
for _k in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(_k, "1")
DOC, _ = R.load()

ARS3 = ["three", "four", "hs_two"] if not QUICK else ["three"]
LEVELS = ["hs", "college_d3", "college_d1"] if not QUICK else ["hs", "college_d3"]
COUNTS = [(0, 0), (3, 0), (3, 1), (2, 2), (1, 2)] if not QUICK else [(0, 0), (3, 1)]
LAND_COUNTS = [(0, 0), (2, 0), (3, 0), (3, 1), (1, 2)] if not QUICK else [(0, 0), (3, 1)]   # 3-0 added in V1.4 stage 2


def offspeed(ars_key):
    for p in DOC["arsenals"][ars_key]:
        if p["kind"] not in ("FB", "SI", "FC"):
            return p["name"]


def dist(spec):
    """spec: dict(inputs=..., matchup=[...], exclude=[...], edits={name: {...}}) -> {(pitch, spot): share}"""
    row = {"inputs": spec["inputs"], "pitch_edits": spec.get("edits", {}), "exclude": spec.get("exclude", []),
           "matchup": spec.get("matchup", [])}
    ars, s, ex = R.build(DOC, row)
    if ENGINE == "v14":
        from v14.core.adapter import dist_ids
        return dist_ids(ars, s, ex, **spec.get("opts", {}))[0]
    d = R.call_dist("v09", ars, s, ex)
    m = {}
    for pr, name, kind, q in d:
        m[f"{name}|{q}"] = m.get(f"{name}|{q}", 0.0) + pr
    return m


def job(item):
    key, spec = item
    t = time.process_time()
    try:
        return key, dist(spec), time.process_time() - t, None
    except Exception as ex:     # an error is a finding, not a crash of the harness
        return key, None, time.process_time() - t, f"{type(ex).__name__}: {ex}"


def tv(a, b):
    return 0.5 * sum(abs(a.get(k, 0) - b.get(k, 0)) for k in set(a) | set(b))


def pitch_mix(m):
    out = {}
    for k, v in m.items():
        out[k.split("|")[0]] = out.get(k.split("|")[0], 0.0) + v
    return out


def tv_pitch(a, b):
    """job 6: P7 judges pitch shares (Drew): the move in which pitch is called, targets summed"""
    return tv(pitch_mix(a), pitch_mix(b))


def share(m, name):
    return sum(v for k, v in m.items() if k.split("|")[0] == name)


def top(m):
    k = max(m, key=m.get)
    return k, m[k]


def base(ars, level, b, k, **kw):
    return dict({"arsenal": ars, "level": level, "balls": b, "strikes": k}, **kw)


def plan():
    jobs = []
    # P1 / P3a: landing ladder on the arsenal's off-speed pitch, 9 thrown, 2..8 strikes
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            for b, k in LAND_COUNTS:
                for st in range(2, 9):
                    jobs.append((("land", a, lv, b, k, st), {"inputs": base(a, lv, b, k, landing_today={os_name: [st, 9]})}))
                    if ENGINE == "v14" and st > 2:      # P7: the soft move alone (hard rules held at st - 1)
                        jobs.append((("landhold", a, lv, b, k, st), {"inputs": base(a, lv, b, k, landing_today={os_name: [st, 9]}),
                                                                     "opts": {"rule_landing": {os_name: [st - 1, 9]}}}))
    # P2 / P4: single taps on clean states
    taps = {"none": ({}, []), "late_fb": ({"timing": {"FB": 0.6}}, []), "early_fb": ({"timing": {"FB": -0.6}}, []),
            "early_os": ({"timing": {"OS": -0.6}}, []), "crowding": ({"crowding": True}, []),
            "hard_fb_upin": ({"batters_faced": 10}, [{"pitch": "Fastball", "result": "hard", "target": "up-in", "trip": 1}]),
            "whiff_os": ({"batters_faced": 10}, None)}
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS:
            for b, k in COUNTS:
                for t, (inp, mu) in taps.items():
                    if mu is None:
                        mu = [{"pitch": os_name, "result": "whiff", "target": "down-away", "trip": 1}]
                    extra = dict(inp)   # history taps compare against "none10" (same hitter, 10 faced, no events)
                    jobs.append((("tap", a, lv, b, k, t), {"inputs": base(a, lv, b, k, **extra), "matchup": mu}))
                jobs.append((("tap", a, lv, b, k, "none10"), {"inputs": base(a, lv, b, k, batters_faced=10)}))
    # P3b: confidence ladder near the level's cutoff on the off-speed pitch
    import engine as e
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            cut = e.LEVEL[lv]["cutoff"]
            for b, k in [(0, 0), (2, 0), (1, 2)]:
                for i in range(8):
                    c = round(cut - 0.12 + 0.02 * i, 3)
                    jobs.append((("conf", a, lv, b, k, c), {"inputs": base(a, lv, b, k),
                                                           "edits": {os_name: {"conf": c, "base_conf": c}}}))
    # P3c: pitch count near the cap; P3d: score late
    for a in ARS3[:2]:
        for lv in LEVELS[:2]:
            for b, k in [(0, 0), (3, 1)]:
                for pc in (85, 90, 95, 100, 105, 110):
                    jobs.append((("pc", a, lv, b, k, pc), {"inputs": base(a, lv, b, k, pitch_count=pc)}))
                for mg in (-2, -1, 0, 1, 2):
                    jobs.append((("margin", a, lv, b, k, mg), {"inputs": base(a, lv, b, k, inning=8, margin=mg,
                                                                              bases=[False, True, False], outs=1)}))
    # P6 ranked list (Drew, Dec 2): at 2-0 / 3-0 / 3-1, when the off-speed pitch is landing clearly better today than
    # the fastball, its share goes up vs a day where both land the same
    for a in ARS3:
        os_name, fb = offspeed(a), "Fastball"
        for lv in LEVELS[:2]:
            for b, k in [(2, 0), (3, 0), (3, 1)]:
                jobs.append((("rank", a, lv, b, k, "even"), {"inputs": base(a, lv, b, k, landing_today={os_name: [6, 9], fb: [6, 9]})}))
                jobs.append((("rank", a, lv, b, k, "os_better"), {"inputs": base(a, lv, b, k, landing_today={os_name: [8, 9], fb: [4, 9]})}))
    # P4b: a shaken-off call never comes back (the top call of a clean state, excluded)
    return jobs


def main():
    t0 = time.time()
    jobs = plan()
    with Pool(WORKERS) as pool:
        res = pool.map(job, jobs, chunksize=4)
    D, errors, cpu = {}, [], []
    for key, m, dt, err in res:
        cpu.append(dt)
        if err:
            errors.append([list(key), err])
        else:
            D[key] = m
    out = {"engine": ENGINE, "thresholds": dict(TOL_MONO=TOL_MONO, TAP_TV=TAP_TV, TAP_TOP=TAP_TOP, CLIFF_TV=CLIFF_TV, EVID_TV=EVID_TV,
                          set_by="TAP_TV / TAP_TOP / EVID_TV: Drew (Dec 2); TOL_MONO / CLIFF_TV: Claude"),
           "states": len(jobs), "errors": errors}

    # P5 well-formed
    names = {a: {p["name"] for p in DOC["arsenals"][a]} for a in DOC["arsenals"]}
    bad = []
    for key, m in D.items():
        tot = sum(m.values())
        if not math.isclose(tot, 1.0, abs_tol=1e-6) or any((v < -1e-12 or v != v) for v in m.values()) \
                or any(k.split("|")[0] not in names[key[1]] for k in m):
            bad.append([list(key), round(tot, 6)])
    keys = sorted(D)[:: max(1, len(D) // 12)]
    redo = [(k, s) for k, s in jobs if k in set(keys)]
    nondet = [list(k) for k, m2, _, _ in map(job, redo) if m2 is None or tv(m2, D[k]) > 1e-12]
    out["P5_well_formed"] = dict(checked=len(D), bad=bad[:20], n_bad=len(bad), determinism_checked=len(redo),
                                 nondeterministic=nondet, errors=len(errors), ok=not bad and not nondet and not errors)

    # P1 landing order and P7 evidence step
    viol, cliffs, worst_dip, worst_jump = [], [], 0.0, 0.0
    ev_bad, ev_worst, hard_moves, ev_steps, ev_all = [], 0.0, [], 0, []
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            for b, k in LAND_COUNTS:
                lad = [D.get(("land", a, lv, b, k, st)) for st in range(2, 9)]
                if None in lad:
                    continue
                sh = [share(m, os_name) for m in lad]
                for i in range(1, len(sh)):
                    st = i + 2
                    dip = sh[i - 1] - sh[i]
                    worst_dip = max(worst_dip, dip)
                    if dip > TOL_MONO:
                        viol.append(dict(arsenal=a, level=lv, count=f"{b}-{k}", pitch=os_name,
                                         strikes=f"{st - 1}->{st} of 9", share=[round(sh[i - 1], 3), round(sh[i], 3)]))
                    hold = D.get(("landhold", a, lv, b, k, st))
                    if ENGINE == "v14" and hold is not None:
                        soft, hard = tv_pitch(lad[i - 1], hold), tv_pitch(hold, lad[i])
                    else:
                        soft, hard = tv_pitch(lad[i - 1], lad[i]), 0.0
                    ev_steps += 1
                    ev_worst = max(ev_worst, soft)
                    ev_all.append(dict(arsenal=a, level=lv, count=f"{b}-{k}", at=f"{st - 1}->{st} of 9",
                                       soft_move=round(soft, 3)))
                    if hard > 1e-6:
                        hard_moves.append(dict(arsenal=a, level=lv, count=f"{b}-{k}", at=f"{st - 1}->{st} of 9",
                                               hard_rule_move=round(hard, 3), soft_move=round(soft, 3),
                                               total=round(tv_pitch(lad[i - 1], lad[i]), 3)))
                    if soft > EVID_TV:
                        ev_bad.append(dict(arsenal=a, level=lv, count=f"{b}-{k}", at=f"{st - 1}->{st} of 9",
                                           soft_move=round(soft, 3), total=round(tv_pitch(lad[i - 1], lad[i]), 3)))
    out["P1_landing_order"] = dict(ladders=len(ARS3) * 2 * len(LAND_COUNTS), counts=[f"{b}-{k}" for b, k in LAND_COUNTS],
                                   violations=viol, worst_dip=round(worst_dip, 4), ok=not viol)
    out["P7_evidence_step"] = dict(steps=ev_steps, limit=EVID_TV, worst_soft_move=round(ev_worst, 4),
                                   violations=sorted(ev_bad, key=lambda r: -r["soft_move"]),
                                   hard_rule_moves=sorted(hard_moves, key=lambda r: -r["hard_rule_move"]),
                                   judged_on="pitch shares (job 6, Drew)",
                                   all_steps=sorted(ev_all, key=lambda r: -r["soft_move"])[:25],
                                   note="soft = landed so far + today's strike rate (hard rules held at the previous "
                                        "record); hard = the not-landing ramp (Drew: not slowed by the evidence step)",
                                   ok=not ev_bad)

    # P2 single tap
    tv_bad, worst_tv, tap_rows = [], 0.0, 0
    for (fam, a, lv, b, k, t), m in D.items():
        if fam != "tap" or t in ("none", "none10"):
            continue
        ref = D.get(("tap", a, lv, b, k, "none10" if t in ("hard_fb_upin", "whiff_os") else "none"))
        if ref is None:
            continue
        tap_rows += 1
        j = tv(ref, m)
        worst_tv = max(worst_tv, j)
        (tk, tvv), (rk, rv) = top(m), top(ref)
        scripted = tvv >= TAP_TOP and rv < TAP_TOP
        if j > TAP_TV or scripted:
            tv_bad.append(dict(tap=t, arsenal=a, level=lv, count=f"{b}-{k}", move=round(j, 3), scripted=scripted,
                               before=[rk, round(rv, 3)], after=[tk, round(tvv, 3)]))
    out["P2_single_tap"] = dict(taps=tap_rows, n_over_move=sum(r["move"] > TAP_TV for r in tv_bad),
                                n_scripted=sum(r["scripted"] for r in tv_bad),
                                violations=sorted(tv_bad, key=lambda r: -r["move"]),
                                worst_move=round(worst_tv, 4), ok=not tv_bad)

    # P3 cliffs (landing above, plus confidence, pitch count, score)
    for fam, axis, label in (("conf", [None], "confidence +0.02"), ("pc", [None], "pitch count +5"),
                             ("margin", [None], "score +1 run")):
        groups = {}
        for key, m in D.items():
            if key[0] == fam:
                groups.setdefault(key[1:5], []).append((key[5], m))
        for g, lst in groups.items():
            lst.sort()
            for (x0, m0), (x1, m1) in zip(lst, lst[1:]):
                j = tv(m0, m1)
                worst_jump = max(worst_jump, j)
                if j > CLIFF_TV:
                    cliffs.append(dict(nudge=label, arsenal=g[0], level=g[1], count=f"{g[2]}-{g[3]}", at=f"{x0}->{x1}",
                                       move=round(j, 3), top_before=top(m0)[0], top_after=top(m1)[0]))
    out["P3_cliffs"] = dict(cliffs=sorted(cliffs, key=lambda r: -r["move"]), worst_move=round(worst_jump, 4), ok=not cliffs)

    # P4 hard rules: no chase at 3-0 / 3-1 / 2-2 anywhere swept; shaken-off top call never returns
    chase_bad, chase22 = [], 0.0
    for key, m in D.items():
        b, k = key[3], key[4]
        if (b, k) in ((3, 0), (3, 1), (2, 2)):
            c = sum(v for kk, v in m.items() if kk.split("|")[1].startswith("chase"))
            if (b, k) == (2, 2):          # Drew, Dec 2: attack the zone at 2-2 is no longer a hard rule (reported only)
                chase22 = max(chase22, c)
            elif c > 1e-9:
                chase_bad.append(dict(state=list(key), chase=round(c, 4)))
    shake = []
    for a in ARS3:
        for lv in LEVELS:
            for b, k in COUNTS:
                ref = D.get(("tap", a, lv, b, k, "none"))
                if ref:
                    tk = top(ref)[0].split("|")
                    shake.append(((a, lv, b, k, tk), {"inputs": base(a, lv, b, k), "exclude": [tk]}))
    back = []
    for (key, spec) in shake:
        _, m, _, err = job((key, spec))
        if err:
            back.append(dict(state=list(key[:4]), error=err))
        elif m.get("|".join(key[4]), 0) > 1e-9:
            back.append(dict(state=list(key[:4]), excluded="|".join(key[4]), share=round(m["|".join(key[4])], 4)))
    out["P4_hard_rules"] = dict(chase_2_2_max_soft=round(chase22, 4),
                                rule="no chase at 3-0 / 3-1 (hard); 2-2 reported, not judged (Drew, Dec 2)",
                                chase_states=sum(1 for k in D if (k[3], k[4]) in ((3, 0), (3, 1), (2, 2))),
                                chase_violations=chase_bad[:20], shakeoff_checked=len(shake), shakeoff_returns=back,
                                ok=not chase_bad and not back)
    # P6 ranked list
    rank_bad = []
    for a in ARS3:
        os_name = offspeed(a)
        for lv in LEVELS[:2]:
            for b, k in [(2, 0), (3, 0), (3, 1)]:
                m0, m1 = D.get(("rank", a, lv, b, k, "even")), D.get(("rank", a, lv, b, k, "os_better"))
                if m0 is None or m1 is None:
                    continue
                s0, s1 = share(m0, os_name), share(m1, os_name)
                if s1 <= s0 + 1e-9:
                    rank_bad.append(dict(arsenal=a, level=lv, count=f"{b}-{k}", pitch=os_name, even=round(s0, 3), os_better=round(s1, 3)))
    out["P6_ranked_list"] = dict(checked=len(ARS3) * 2 * 3, violations=rank_bad, ok=not rank_bad)
    # exact spots: how often an exact spot is the top call in the sweep, by level (V1.4 target ids only)
    ex_by = {}
    for key, m in D.items():
        if ENGINE != "v14" or not m:
            break
        tk = top(m)[0].split("|")[1]
        d = ex_by.setdefault(key[2], [0, 0])
        d[1] += 1
        d[0] += tk in ("up_in", "up_away", "down_in", "down_away")
    out["exact_spot_picks"] = {lv: dict(states=v[1], exact_pick=v[0], share=round(v[0] / v[1], 4)) for lv, v in ex_by.items()}
    cpu_sorted = sorted(cpu)
    out["python_call_cpu_s"] = dict(median=round(cpu_sorted[len(cpu) // 2], 3), worst=round(cpu_sorted[-1], 3))
    out["ok"] = all(out[k]["ok"] for k in out if k.startswith("P"))
    out["wall_s"] = round(time.time() - t0, 1)
    if "--json" in ARGS:
        json.dump(out, open(ARGS[ARGS.index("--json") + 1], "w"), indent=1)
    summary = {k: (v["ok"] if isinstance(v, dict) and "ok" in v else v) for k, v in out.items()
               if k.startswith("P") or k in ("states", "ok", "wall_s")}
    print(json.dumps(summary))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
