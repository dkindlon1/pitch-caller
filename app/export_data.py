"""Export the Python engine's tables to app/engine_data.json for the JavaScript engine.
The Python engine is the reference; run this after any change to its tables, then golden/fast.py and golden/golden_v10.js.
Usage (from the repo root): python3 app/export_data.py [--check] [--out PATH]
  --check: compare to the current file, write nothing; --out PATH: write (or check) PATH instead of app/engine_data.json.
v1.3 Part 2: the zone, count and run tables are the versioned files the Python engine loaded (engine.TABLES; pick them with
PITCH_ZONE_TABLE / PITCH_COUNT_TABLE / PITCH_RUN_TABLE, docs/TABLES_v13.md). "TABLES" carries the zone file and the count
layer; the run values go out as RE / CV / LW and the typed in-play tables as V08.OUT_TABLE / RUNNER_FIT, as before."""
import json, os, sys
START = os.getcwd()
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
os.chdir(os.path.join(HERE, ".."))
import engine as e

LEVELS = ["mlb", "college_d1", "college_d2", "college_d3", "hs"]   # v1.3: college_d2 (D3's numbers for now: PLACEHOLDER_D2)
bk = lambda b: ("1" if b[0] else "0") + ("2" if b[1] else "0") + ("3" if b[2] else "0")
data = {
    "RE": {l: {f"{o}|{b}": v for (o, b), v in e.RE_BY_LEVEL[l].items()} for l in LEVELS},
    "CV": {l: {f"{b}-{k}": v for (b, k), v in e.CV_BY_LEVEL[l].items()} for l in LEVELS},
    "OUTCOME_ADJ": {l: dict(e.OUTCOME_ADJ[l]) for l in LEVELS},
    "LW": {l: list(e.LW_BY_LEVEL[l]) for l in LEVELS if l in e.LW_BY_LEVEL},
    "LEVEL": {l: dict(e.LEVEL[l]) for l in LEVELS},
}
# v0.8 tables (docs/SPEC_v0.8.md): fitted parameters, typed batted balls, shared simulation constants, win tables
from hitter_spread_params import HITTER_SPREAD
data["V08"] = {
    "P08": dict(e.P08), "TYPED": e.TYPED, "RHO_L": e.RHO_L,
    "SIM": {k: v for k, v in e.SIM_CONST.items() if k in ("A_BAR", "I_BAR_UMP", "I0_GRADE", "TAKE_W", "PITCHES_PER_PA")},
    "OUT_TABLE": e.OUT_TABLE, "RUNNER_FIT": e.RUNNER_FIT, "HITTER_SPREAD": HITTER_SPREAD, "RUN_GAME": dict(e.RUN_GAME),
}
# v1.3 Part 2 (docs/TABLES_v13.md): the zone table (the whole file) and the count layer (the count file without its in-play
# tables, which go out in V08 above), with the versions the engine loaded
_cnt = e.TABLES["count"]
data["TABLES"] = {
    "versions": dict(e.TABLE_VERSIONS),
    "zone": e.TABLES["zone"],
    "mp": e.TABLES["mp"],          # v1.3 (Drew's Nov 24 ruling 12): the mean-preservation scalars
    "count": dict({k: v for k, v in _cnt.items() if k != "levels"},
                  levels={lv: {k: v for k, v in L.items() if k not in ("out_table", "runner")} for lv, L in _cnt["levels"].items()}),
}
data["WE"] = json.load(open(os.path.join(HERE, "..", "we_tables.json")))
# v1.3 (plan 3.5): the tables whose college_d2 entry is still D3's (engine.D2_PLACEHOLDERS); release_guard_d2.py fails while
# this list is not empty. The JS engine reads D2 from the tables above and its win tables through WE_LEVEL (engine.js).
data["PLACEHOLDER_D2"] = list(e.D2_PLACEHOLDERS)
import hashlib
_fp = lambda d: hashlib.sha1(json.dumps(d, sort_keys=True, separators=(",", ":")).encode()).hexdigest()[:10]
# v1.3.3 (plan v5 P3): outcome_version = the fingerprint of everything except the call-policy table. It is computed exactly the
# way "version" was before POLICY existed, so it equals the 1.3.2 data version while the outcome tables are unchanged. The app
# relearns a pitcher only when it changes (roster.js staleModel), never on a policy-only change.
data["outcome_version"] = _fp(data)
# v1.3.3 (plan v5 P2): the per-level call-policy constants (data_tables/policy_v13.json), format-checked here, never at app start
data["POLICY"] = e.check_policy(json.loads(json.dumps(e.POLICY)), e.policy_path())
# a fingerprint of the tables, logged with every pitch so a replay knows which numbers made the call
data["version"] = _fp({k: v for k, v in data.items() if k != "version"})
path = os.path.join(HERE, "engine_data.json")
if "--out" in sys.argv:
    path = os.path.join(START, sys.argv[sys.argv.index("--out") + 1])
if "--check" in sys.argv:
    cur = json.load(open(path))
    def diff(a, b, p=""):
        if isinstance(a, dict):
            ks = set(a) | set(b) if isinstance(b, dict) else set(a)
            return [x for k in ks for x in diff(a.get(k), b.get(k) if isinstance(b, dict) else None, p + "." + str(k))]
        if isinstance(a, list):
            return [x for i, (u, v) in enumerate(zip(a, b or [])) for x in diff(u, v, f"{p}[{i}]")] + ([p + " length"] if len(a) != len(b or []) else [])
        return [] if (a == b or (isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(a - b) < 1e-12)) else [f"{p}: {a} vs {b}"]
    d = diff(json.loads(json.dumps(data)), cur)   # audit fix: compare as JSON (tuples vs lists gave false differences)
    print("identical to the current engine_data.json" if not d else f"{len(d)} differences, e.g. {d[:5]}")
    sys.exit(1 if d else 0)
json.dump(data, open(path, "w"), separators=(",", ":"))
print("wrote", path)
