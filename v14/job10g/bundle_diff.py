"""V1.4 job 10g, steps 3 and 4: compare two bundle files field by field.

    python -m v14.job10g.bundle_diff <old bundle> <new bundle>

One line per top-level field: `same` or `differs`, comparing canonical JSON text (`canonical`,
v14/bundle/build.py). Inside `pieces`: one line per key with both values in full (repr). For `setups`, `profiles` and
`doors` (when present): also the row counts. Last line `ok` when the only differences are `pieces.p6_whiff` (in the new
bundle only), `code_commit` and `hash`; else `FAIL` and the list (pass rule 3).
"""
import json
import sys

from v14.bundle.build import canonical

MISSING = "<missing>"


def main(old_path, new_path):
    a = json.load(open(old_path, encoding="utf-8"))
    b = json.load(open(new_path, encoding="utf-8"))
    print(f"old {old_path}: hash {a.get('hash')}")
    print(f"new {new_path}: hash {b.get('hash')}")
    bad = []
    for k in sorted(set(a) | set(b)):
        if k == "pieces":
            continue
        va, vb = a.get(k, MISSING), b.get(k, MISSING)
        same = (k in a) and (k in b) and canonical(va) == canonical(vb)
        extra = ""
        if k in ("setups", "profiles", "doors"):
            extra = f"  rows old {len(va) if va is not MISSING else '-'}, new {len(vb) if vb is not MISSING else '-'}"
        print(f"{k:14s} {'same' if same else 'differs'}{extra}")
        if not same and k not in ("code_commit", "hash"):
            bad.append(k)
    pa, pb = a.get("pieces", {}), b.get("pieces", {})
    print(f"{'pieces':14s} (per key)")
    for k in sorted(set(pa) | set(pb)):
        va, vb = pa.get(k, MISSING), pb.get(k, MISSING)
        same = (k in pa) and (k in pb) and canonical(va) == canonical(vb) and va == vb
        print(f"  pieces.{k:9s} {'same' if same else 'differs'}  old {va!r}  new {vb!r}")
        if k == "p6_whiff":
            if k in pa or k not in pb:
                bad.append("pieces.p6_whiff (must be in the new bundle only)")
        elif not same:
            bad.append(f"pieces.{k}")
    if "p6_whiff" not in pb:
        bad.append("pieces.p6_whiff missing in the new bundle")
    for k in ("code_commit", "hash"):
        print(f"  {k}: old {a.get(k)!r}  new {b.get(k)!r}")
    print("ok" if not bad else "FAIL " + ", ".join(bad))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
