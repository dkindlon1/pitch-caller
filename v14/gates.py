"""V1.4 scoreboard: every ship gate in one command, on whatever engine is in the working tree. Run from the repo root.
It never changes engine files; results go to v14/results/scoreboard_<label>.json and a plain table on screen.

  G1 rules          the standing hard checks (readthrough/hard_checks_v13.py) all pass, and Drew's graded read-through
                    (scenarios v12, 98 rows) at least as good as the V1.3 baseline with no Not-acceptable share on a
                    hard-rule row
  P  properties     v14/props.py: landing order, single-tap limits, cliffs, hard rules and well-formed output over swept
                    families of game states (thresholds proposed by Claude, shown in the result)
  G2 edge           paired sims with an adaptive hitter: desktop run; read from v14/results/g2_<label>.json if present
  G3 calibration    held-out 2025 calibration per level: desktop run (v14/replay.py confirm); v14/results/g3_<label>.json
  G7 replay         the real-data replay (off-policy, doubly robust) on 2025: v14/replay.py confirm; g7_<label>.json
  G4 logic x stats  the 198-call sheet regenerated on this engine; labels from v14/g4/labels_<label>.json if present
                    (target: no call "neither"; "logical only" and "statistical only" each under 10%)
  G5 pace           v14/pace.js: worst first call (solve + call) <= 700 ms CPU in node (Drew, Dec 2)
  G6 engineering    Python = JS (golden/fast.py at four levels), app/engine_data.json matches the Python tables,
                    web/lib copies match app/, and a version bump whenever calls change (frozen golden v13core differs
                    -> app/engine.js VERSION must differ from the baseline's)

usage: python3 v14/gates.py [--label NAME] [--quick] [--full-golden] [--engine v13|v14]
  --engine v14    the same gates on the V1.4 core (v14/core, call_v14): G1 runs V1.3's graded rows and hard checks through
                  v14/core/run_v13_checks.py, P runs props.py --engine v14. G4 / G5 are PENDING for V1.4 until stage 3
                  (the 198-call sheet and the node pace test need the JS twin); G6 still checks that V1.3's files are
                  untouched. Default v13.
  --quick         small property sweep and 10 parity cases per level (a few minutes; for CI and iteration)
  --full-golden   also run the 500-case frozen golden check (about 5 more minutes)
Exit code 0 only if every gate that ran passed; gates that need the desktop or labels report PENDING, not PASS."""
import hashlib
import json
import os
import re
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
os.chdir(ROOT)
A = sys.argv[1:]
QUICK = "--quick" in A
LABEL = A[A.index("--label") + 1] if "--label" in A else "working"
ENGINE = A[A.index("--engine") + 1] if "--engine" in A else "v13"
RES = os.path.join(HERE, "results")
os.makedirs(RES, exist_ok=True)
BASE = json.load(open(os.path.join(HERE, "baseline.json"))) if os.path.exists(os.path.join(HERE, "baseline.json")) else None
PY = sys.executable


def run(cmd, env=None, timeout=3600):
    t = time.time()
    p = subprocess.run(cmd, capture_output=True, text=True, env=dict(os.environ, **(env or {})), timeout=timeout)
    return p.returncode, p.stdout, p.stderr, round(time.time() - t, 1)


def js_version():
    m = re.search(r'const VERSION = "([^"]+)"', open("app/engine.js").read())
    return m.group(1) if m else None


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


out = {"label": LABEL, "engine": ENGINE, "engine_js_version": js_version(), "quick": QUICK, "gates": {}}
try:
    out["commit"] = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    out["dirty_engine"] = bool(subprocess.run(["git", "status", "--porcelain", "engine.py", "app/engine.js", "data_tables"],
                                              capture_output=True, text=True).stdout.strip())
except Exception:
    pass
G = out["gates"]

# G1 rules
hc_path, sc_path = os.path.join(RES, f"hard_checks_{LABEL}.json"), os.path.join(RES, f"readthrough_{LABEL}.json")
if ENGINE == "v14":
    rc1, so1, se1, t1 = run([PY, "v14/core/run_v13_checks.py", "hard", "--out", hc_path])
    rc2, so2, se2, t2 = run([PY, "v14/core/run_v13_checks.py", "rows", "--out", sc_path])
else:
    rc1, so1, se1, t1 = run([PY, "readthrough/hard_checks_v13.py", "--out", hc_path])
    rc2, so2, se2, t2 = run([PY, "readthrough/scenarios.py", "--suite", "v12", "--out", sc_path])
g1 = {"secs": t1 + t2}
try:
    hc = json.load(open(hc_path))
    checks = {"hard_foul": hc["hard_foul"]["ok"], "hit_hard_once": hc["hit_hard"]["once_ok"],
              "hit_hard_twice": hc["hit_hard"]["twice_ok"], "no_chase_3-0_3-1": hc["no_chase_30_31"]["ok"],
              "adaptation_2-2": hc["robustness"]["2-2"]["ok_all"], "adaptation_3-2": hc["robustness"]["3-2"]["ok_all"]}
    res = json.load(open(sc_path))["results"]["v09"]
    npass = sum(r["passed"] for r in res)
    hard_bad = [r["id"] for r in res if r["hard"] and r["shares"]["not"] > 0]
    floor = BASE["G1"]["readthrough_pass"] if BASE else npass
    g1.update(hard_checks=checks, hard_checks_failed=[k for k, v in checks.items() if not v],
              hit_hard_once_move=hc["hit_hard"]["once_max_other_move"],
              readthrough=f"{npass}/{len(res)}", readthrough_pass=npass, readthrough_failed=[r["id"] for r in res if not r["passed"]],
              readthrough_floor=floor, hard_rows_with_not=hard_bad)
    g1["status"] = "PASS" if all(checks.values()) and npass >= floor and not hard_bad else "FAIL"
except Exception as ex:
    g1.update(status="ERROR", error=f"{ex}", stderr=(se1 + se2)[-800:])
G["G1"] = g1

# P properties
pp = os.path.join(RES, f"props_{LABEL}.json")
rc, so, se, t = run([PY, "v14/props.py", "--json", pp, "--engine", ENGINE] + (["--quick"] if QUICK else []))
try:
    P = json.load(open(pp))
    G["P"] = {"status": "PASS" if P["ok"] else "FAIL", "secs": t, "states": P["states"],
              "landing_order": P["P1_landing_order"]["ok"], "landing_worst_dip": P["P1_landing_order"]["worst_dip"],
              "single_tap": P["P2_single_tap"]["ok"], "tap_over_move": P["P2_single_tap"]["n_over_move"],
              "tap_scripted": P["P2_single_tap"]["n_scripted"], "tap_worst_move": P["P2_single_tap"]["worst_move"],
              "taps": P["P2_single_tap"]["taps"], "cliffs": len(P["P3_cliffs"]["cliffs"]),
              "cliff_worst_move": P["P3_cliffs"]["worst_move"], "hard_rules": P["P4_hard_rules"]["ok"],
              "ranked_list": P.get("P6_ranked_list", {}).get("ok"),
              "evidence_step": P.get("P7_evidence_step", {}).get("ok"),
              "evidence_worst_soft_move": P.get("P7_evidence_step", {}).get("worst_soft_move"),
              "exact_spot_picks": P.get("exact_spot_picks"),
              "well_formed": P["P5_well_formed"]["ok"], "python_call_cpu_s": P["python_call_cpu_s"],
              "thresholds": P["thresholds"]}
except Exception as ex:
    G["P"] = {"status": "ERROR", "error": str(ex), "stderr": se[-800:]}

# G2 / G3 / G7 (desktop)
for g in ("G2", "G3", "G7"):
    f = os.path.join(RES, f"{g.lower()}_{LABEL}.json")
    if os.path.exists(f):
        d = json.load(open(f))
        G[g] = dict(d, status=d.get("status", "PASS" if d.get("ok") else "FAIL"), source=f)
    else:
        G[g] = {"status": "PENDING", "note": "desktop run (64 GB); drop its result at " + os.path.relpath(f, ROOT)}

# G4 logic x stats
sheet = os.path.join(RES, f"sheet_{LABEL}.json")
rc, so, se, t = (0, "", "", 0.0) if ENGINE == "v14" else run([PY, "v14/g4/make_sheet.py", "--out", sheet, "--engine", f"{out.get('commit')} ({out['engine_js_version']})"])
g4 = {"secs": t}
try:
    if ENGINE == "v14":
        raise StopIteration

    rows = json.load(open(sheet))["rows"]
    frozen = json.load(open(os.path.join(HERE, "g4", "sheet_f799d0a.json")))["rows"]
    changed = [r["id"] for r, f in zip(rows, frozen) if r["top3"] != f["top3"] or r["types"] != f["types"]]
    g4.update(calls=len(rows), changed_vs_v13=len(changed), changed_ids=changed[:40])
    lab = os.path.join(HERE, "g4", f"labels_{LABEL}.json")
    if os.path.exists(lab):
        L = json.load(open(lab))      # {id: {"logical": bool, "statistical": bool}}
        n = len(L)
        both = sum(v["logical"] and v["statistical"] for v in L.values())
        neither = sum(not v["logical"] and not v["statistical"] for v in L.values())
        lo = sum(v["logical"] and not v["statistical"] for v in L.values())
        so_ = sum(v["statistical"] and not v["logical"] for v in L.values())
        g4.update(labelled=n, both=both, neither=neither, logical_only=lo, statistical_only=so_)
        g4["status"] = "PASS" if n == len(rows) and neither == 0 and lo < 0.1 * n and so_ < 0.1 * n else "FAIL"
    else:
        g4["status"] = "PENDING"
        g4["note"] = "needs two independent labellers (coach: logical? stats: sound?) at v14/g4/labels_<label>.json"
except StopIteration:
    g4.update(status="PENDING", note="V1.4: the 198-call sheet is regenerated on call_v14 with the labels (stage 3)")
except Exception as ex:
    g4.update(status="ERROR", error=str(ex), stderr=se[-800:])
G["G4"] = g4

# G5 pace
rc, so, se, t = (0, "", "", 0.0) if ENGINE == "v14" else run(["node", "v14/pace.js", "--json"])
try:
    if ENGINE == "v14":
        raise StopIteration
    d = json.loads(so.strip().splitlines()[-1])
    G["G5"] = {"status": "PASS" if d["pass"] else "FAIL", "worst_first_total_ms": d["worst_first_total_ms"],
               "limit_ms": d["limit_ms"], "by_size": {f"{r['pitches']}p {r['level']}": r["first_total_ms"] for r in d["rows"]}}
except StopIteration:
    G["G5"] = {"status": "PENDING", "note": "V1.4: the node gate needs the JS twin (stage 3); Python speed is in "
                                            "v14/core/REPORT_stage1.md"}
except Exception as ex:
    G["G5"] = {"status": "ERROR", "error": str(ex), "stderr": se[-800:]}

# G6 engineering
g6 = {"parity": {}}
n = "10" if QUICK else "25"
for lv in ("default", "hs", "travel", "college_d2"):
    env = {} if lv == "default" else {"FAST_LEVEL": lv}
    rc, so, se, t = run([PY, "golden/fast.py", n], env=env)
    g6["parity"][lv] = {"ok": rc == 0, "secs": t, "tail": (so + se).strip().splitlines()[-1:] if (so + se).strip() else []}
rc, so, se, t = run([PY, "app/export_data.py", "--check"])
g6["export_matches"] = rc == 0
g6["export_tail"] = (so + se).strip().splitlines()[-1:]
g6["web_lib_copies"] = {f: os.path.exists(f"web/lib/{f}") and sha(f"web/lib/{f}") == sha(f"app/{f}")
                        for f in ("engine.js", "engine_data.json", "peak.js")}
if "--full-golden" in A:
    rc, so, se, t = run([PY, "golden/golden_v11.py", "check", "--tag", "v13core"])
    g6["golden_v13core_same"] = rc == 0
    g6["golden_secs"] = t
    if BASE:
        g6["version_bump_ok"] = (rc == 0) or (out["engine_js_version"] != BASE["engine_js_version"])
ok6 = all(v["ok"] for v in g6["parity"].values()) and g6["export_matches"] and all(g6["web_lib_copies"].values()) \
    and g6.get("version_bump_ok", True)
g6["status"] = "PASS" if ok6 else "FAIL"
G["G6"] = g6

order = ["G1", "P", "G2", "G3", "G4", "G5", "G6", "G7"]
ran = [G[g]["status"] for g in order if G[g]["status"] != "PENDING"]
out["summary"] = {g: G[g]["status"] for g in order}
out["ship_ready"] = all(G[g]["status"] == "PASS" for g in order)
path = os.path.join(RES, f"scoreboard_{LABEL}.json")
json.dump(out, open(path, "w"), indent=1)
names = {"G1": "rules (hard checks + graded rows)", "P": "properties (swept states)", "G2": "edge vs staff (desktop sims)",
         "G3": "calibration (desktop)", "G4": "logic x stats labels", "G5": "pace (node, 200 ms)", "G6": "engineering (parity, export)",
         "G7": "real-data replay (desktop, v14/replay.py)"}
print(f"scoreboard {LABEL}  engine {ENGINE} @ {out.get('commit')} JS {out['engine_js_version']}" + ("  [quick]" if QUICK else ""))
for g in order:
    print(f"  {g:3s} {names[g]:38s} {G[g]['status']}")
print(f"ship ready: {'YES' if out['ship_ready'] else 'NO'}   wrote {os.path.relpath(path, ROOT)}")
sys.exit(0 if all(s == "PASS" for s in ran) else 1)
