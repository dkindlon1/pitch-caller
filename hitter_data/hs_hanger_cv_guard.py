"""Plan v5 "Execution environment": the shipped-file sha256 guard for the HS kind x velocity / hanger run.
  python -m hitter_data.hs_hanger_cv_guard record [--rebaseline-tables]   -> writes $HS_HANGER_CV_OUT/guard.json
  python -m hitter_data.hs_hanger_cv_guard check                          -> exit 1 (and prints every change) on any change
Guarded: {DATA}/fits/candidates/**, {DATA}/fits/hs/**, {DATA}/fits/count_layer/**, {DATA}/fits/runs/** (absent on this
machine; fits/run_values/** is guarded in its place too), {DATA}/mean_preserve/**, and the code copy's data_tables/*.json
and command_targets_v13.json. --rebaseline-tables (plan C1, start of C): re-record only the code copy's data_tables/
hashes, which C changes on purpose; the data-tree hashes must still match the first record."""
import hashlib, json, os, sys, time
from . import DATA

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("HS_HANGER_CV_OUT") or os.path.join(DATA, "fits", "hs_hanger_cv_v3")
GUARD = os.path.join(OUT, "guard.json")
TREES = ["fits/candidates", "fits/hs", "fits/count_layer", "fits/runs", "fits/run_values", "mean_preserve"]


def _sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def snapshot():
    data, code = {}, {}
    for t in TREES:
        base = os.path.join(DATA, t)
        for dp, _, fs in os.walk(base):
            for f in fs:
                p = os.path.join(dp, f)
                data[os.path.relpath(p, DATA).replace("\\", "/")] = _sha(p)
    for f in sorted(os.listdir(os.path.join(ROOT, "data_tables"))):
        if f.endswith(".json"):
            code["data_tables/" + f] = _sha(os.path.join(ROOT, "data_tables", f))
    code["command_targets_v13.json"] = _sha(os.path.join(ROOT, "command_targets_v13.json"))
    return data, code


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "check"
    data, code = snapshot()
    if mode == "record":
        os.makedirs(OUT, exist_ok=True)
        if "--rebaseline-tables" in sys.argv:
            g = json.load(open(GUARD, encoding="utf8"))
            bad = {k for k in set(g["data"]) | set(data) if g["data"].get(k) != data.get(k)}
            if bad:
                raise SystemExit(f"guard: data tree changed, not rebaselining: {sorted(bad)[:10]}")
            g["code"], g["rebaselined_at"] = code, time.strftime("%Y-%m-%d %H:%M:%S")
        else:
            if os.path.exists(GUARD):
                raise SystemExit(f"{GUARD} exists (record once; --rebaseline-tables at the start of C)")
            g = dict(recorded_at=time.strftime("%Y-%m-%d %H:%M:%S"), data_root=DATA, code_root=ROOT, data=data, code=code)
        tmp = GUARD + ".tmp"
        json.dump(g, open(tmp, "w", encoding="utf8"), indent=1, sort_keys=True)
        os.replace(tmp, GUARD)
        print(f"guard recorded: {len(data)} data files, {len(code)} code files -> {GUARD}")
        return
    g = json.load(open(GUARD, encoding="utf8"))
    ch = [f"data {k}" for k in sorted(set(g["data"]) | set(data)) if g["data"].get(k) != data.get(k)]
    ch += [f"code {k}" for k in sorted(set(g["code"]) | set(code)) if g["code"].get(k) != code.get(k)]
    if ch:
        print(f"GUARD FAIL: {len(ch)} shipped file(s) changed: {ch[:20]}")
        sys.exit(1)
    print(f"guard ok: {len(data)} data + {len(code)} code files unchanged")


if __name__ == "__main__":
    main()
