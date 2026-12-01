"""v1.3.3 (plan v5 P2-P4): the per-level call-policy table (data_tables/policy_v13.json).
  python3 tests_policy_v13.py
1. the table passes its format check (engine.check_policy), and broken tables are refused;
2. app/engine_data.json carries it unchanged (POLICY) and its outcome_version leaves it out: a policy-only change moves
   "version" but not "outcome_version" (so the app doesn't relearn; roster.js staleModel);
3. changing one level's value moves only that level's calls (final call, call_v08 / callV08), in both engines, for each
   entry kind (the hitter's-count floor, the read cap, a coaching read, the hot cap, the not-landing block)."""
import copy, json, os, random, subprocess, sys, tempfile
from dataclasses import replace
import engine as e
from engine import Pitch, Situation

HERE = os.path.dirname(os.path.abspath(__file__))
fails = checks = 0


def check(ok, msg):
    global fails, checks
    checks += 1
    print(("[PASS] " if ok else "[FAIL] ") + msg, flush=True)
    if not ok:
        fails += 1


# 1. format
check(e.check_policy(copy.deepcopy(e.POLICY)) is not None, "policy_v13.json passes check_policy")
def refused(mut, what):
    t = copy.deepcopy(e.POLICY)
    mut(t)
    try:
        e.check_policy(t)
    except ValueError:
        return True
    print("   not refused:", what)
    return False
bad = [
    (lambda t: t["levels"].pop("travel"), "travel missing"),
    (lambda t: t["levels"]["hs"].pop("READ_CAP"), "an entry missing"),
    (lambda t: t["units"].update(HC_FB_E="share"), "a wrong unit"),
    (lambda t: t["levels"]["mlb"].update(HC_RAMP=0.05), "HC_RAMP where the floor is off"),
    (lambda t: t["levels"]["hs"].update(HC_FB_E=None), "HC_FB_E off where the floor is on"),
    (lambda t: t["levels"]["hs"]["COACH_RULE"].pop("away"), "a coaching read missing"),
    (lambda t: t["levels"]["hs"].update(LAND_BLOCK_N=4.5), "LAND_BLOCK_N not an int"),
    (lambda t: t["levels"]["hs"].update(READ_CAP=1.5), "a share over 1"),
    (lambda t: t["levels"]["hs"]["HC_FLOOR"].update({"4-0": 0.5}), "a floor at a count that doesn't exist"),
]
check(all(refused(m, w) for m, w in bad), f"check_policy refuses {len(bad)} broken tables")
check(set(e.POLICY["levels"]) >= {"mlb", "college_d1", "college_d2", "college_d3", "hs", "travel"},
      "every level is listed, travel and mlb included")

# 2. engine_data.json carries it; outcome_version leaves it out
D = json.load(open(os.path.join(HERE, "app", "engine_data.json"), encoding="utf8"))
check(D.get("POLICY") == json.loads(json.dumps(e.POLICY)), "engine_data.json POLICY = data_tables/policy_v13.json")
with tempfile.TemporaryDirectory() as td:
    t = copy.deepcopy(e.POLICY)
    t["levels"]["hs"]["READ_CAP"] = 0.2
    pp, out = os.path.join(td, "policy_test.json"), os.path.join(td, "ed.json")
    json.dump(t, open(pp, "w", encoding="utf8"))
    r = subprocess.run([sys.executable, os.path.join("app", "export_data.py"), "--out", out], cwd=HERE, capture_output=True,
                       text=True, env=dict(os.environ, PITCH_POLICY_TABLE=pp))
    D2 = json.load(open(out, encoding="utf8")) if r.returncode == 0 else {}
check(r.returncode == 0 and D2.get("outcome_version") == D.get("outcome_version") and D2.get("version") != D.get("version")
      and D2["POLICY"]["levels"]["hs"]["READ_CAP"] == 0.2,
      f"a policy-only change moves version ({D.get('version')} -> {D2.get('version')}) but not outcome_version "
      f"({D.get('outcome_version')} -> {D2.get('outcome_version')}) {r.stderr[-200:]}")

# 3. one level's value moves only that level's calls
E3 = (False,) * 3
P = lambda n, k, g, c, cf, sh, v: Pitch(n, k, grade=g, command=c, conf=cf, shape=sh, velo=v)
AVG3 = [P("Fastball", "FB", 3, 3, 0.80, "ride", 86), P("Slider", "SL", 3, 3, 0.75, "tight", 78),
        P("Changeup", "CH", 3, 3, 0.65, "fade", 78)]
FBCB = [P("Fastball", "FB", 3, 3, 0.80, "ride", 84), P("Curveball", "CB", 3, 3, 0.70, "12-6", 70)]
LEVELS = ["mlb", "college_d1", "college_d2", "college_d3", "hs", "travel"]
COUNTS = [(0, 0), (1, 1), (2, 0), (2, 1), (3, 1), (0, 2)]
SITS = [  # name, arsenal, extra situation fields
    ("plain", AVG3, {}),
    ("late", AVG3, {"timing": {"FB": 0.6}}),
    ("hot", FBCB, {"landing_today": {"Curveball": (8, 10), "Fastball": (10, 15)}}),
    ("cold", FBCB, {"landing_today": {"Curveball": (2, 9), "Fastball": (10, 15)}}),
]
CHANGES = [  # key, target level, new value (engine form), JSON form for the JS engine
    ("HC_FLOOR", "hs", {(2, 0): 0.9, (2, 1): 0.8, (3, 1): 0.9}, {"2-0": 0.9, "2-1": 0.8, "3-1": 0.9}),
    ("READ_CAP", "college_d1", 0.02, 0.02),
    ("COACH_RULE", "travel", dict(e.COACH_RULE, late_fb=0.12), dict(e.COACH_RULE, late_fb=0.12)),
    ("HOT_CAP", "college_d3", 0.01, 0.01),
    ("LAND_BLOCK_EST", "college_d2", -0.6, -0.6),
]


def grid_py():
    out = {}
    for lv in LEVELS:
        for name, ars, ex in SITS:
            s0 = Situation(0, 0, 1, E3, inning=4, level=lv, pitch_count=45, batters_faced=11, **ex)
            tab = e.solve_table(ars, s0)
            for b, k in COUNTS:
                _, d, _, _ = e.call_v08(ars, replace(s0, balls=b, strikes=k), rng=random.Random(0), tab=tab)
                out[(lv, name, b, k)] = {(p.name, q): pr for pr, _, p, q in d}
    return out


def moved(a, b):
    keys = set(a) | set(b)
    return max(abs(a.get(x, 0.0) - b.get(x, 0.0)) for x in keys)


base = grid_py()
for key, lv, val, _ in CHANGES:
    old = e.set_policy(key, val, [lv])
    try:
        g = grid_py()
    finally:
        e.restore_policy(key, old)
    other = [c for c in base if c[0] != lv and moved(base[c], g[c]) > 0.0]
    mine = max(moved(base[c], g[c]) for c in base if c[0] == lv)
    check(not other and mine > 0.005, f"python: {key} changed at {lv} only moves {lv} calls (max move there {mine * 100:.1f} pts; "
          f"{len(other)} other-level cells moved: {other[:3]})")
check(moved(base[("hs", "plain", 3, 1)], grid_py()[("hs", "plain", 3, 1)]) == 0.0, "python: restore_policy puts every call back")

JS = r"""
const E = require("./app/engine.js"); const D0 = require("./app/engine_data.json");
const [LEVELS, COUNTS, SITS, CHANGES] = JSON.parse(process.argv[1]);
const P = (o) => E.Pitch(Object.assign({ base_conf: o.conf }, o));
const A = { AVG3: [P({ name: "Fastball", kind: "FB", grade: 3, command: 3, conf: 0.8, shape: "ride", velo: 86 }), P({ name: "Slider", kind: "SL", grade: 3, command: 3, conf: 0.75, shape: "tight", velo: 78 }), P({ name: "Changeup", kind: "CH", grade: 3, command: 3, conf: 0.65, shape: "fade", velo: 78 })],
            FBCB: [P({ name: "Fastball", kind: "FB", grade: 3, command: 3, conf: 0.8, shape: "ride", velo: 84 }), P({ name: "Curveball", kind: "CB", grade: 3, command: 3, conf: 0.7, shape: "12-6", velo: 70 })] };
function grid(D) {
  E.init(D); const out = {};
  for (const lv of LEVELS) for (const [name, ars, ex] of SITS) for (const [b, k] of COUNTS) {
    const s = E.Situation(Object.assign({ balls: b, strikes: k, outs: 1, bases: [false, false, false], inning: 4, level: lv, pitch_count: 45, batters_faced: 11 }, ex));
    let seed = 7; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const r = E.callV08(A[ars], s, { rng }); const m = {};
    for (const d of r.dist) m[d.pitch.name + "|" + d.quad] = (m[d.pitch.name + "|" + d.quad] || 0) + d.prob;
    out[[lv, name, b, k].join(" ")] = m;
  }
  return out;
}
const mv = (a, b) => Math.max(...[...new Set([...Object.keys(a), ...Object.keys(b)])].map((x) => Math.abs((a[x] || 0) - (b[x] || 0))));
const base = grid(D0), res = [];
for (const [key, lv, val] of CHANGES) {
  const D = JSON.parse(JSON.stringify(D0)); D.POLICY.levels[lv][key] = val;
  const g = grid(D); const other = [], mine = [];
  for (const c in base) (c.split(" ")[0] === lv ? mine : other).push([c, mv(base[c], g[c])]);
  res.push([key, lv, Math.max(...mine.map((x) => x[1])), other.filter((x) => x[1] > 0).map((x) => x[0])]);
}
E.init(D0); console.log(JSON.stringify(res));
"""
spec = [LEVELS, [list(c) for c in COUNTS], [[n, "AVG3" if a is AVG3 else "FBCB", {k: (dict((kk, list(vv)) for kk, vv in v.items()) if k == "landing_today" else v) for k, v in ex.items()}] for n, a, ex in SITS],
        [[k, lv, js] for k, lv, _, js in CHANGES]]
r = subprocess.run(["node", "-e", JS, json.dumps(spec)], cwd=HERE, capture_output=True, text=True)
try:
    res = json.loads(r.stdout)
except ValueError:
    res = None
check(res is not None, f"js grid ran {r.stderr[-300:]}")
for key, lv, mine, other in (res or []):
    check(not other and mine > 0.005, f"js: {key} changed at {lv} only moves {lv} calls (max move there {mine * 100:.1f} pts; "
          f"{len(other)} other-level cells moved: {other[:3]})")

print(f"{checks - fails}/{checks} checks passed")
sys.exit(1 if fails else 0)
