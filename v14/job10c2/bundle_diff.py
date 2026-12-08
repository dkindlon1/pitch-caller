"""V1.4 job 10c part 2, step 5: every leaf that differs between the step 0 backup and the rebuilt bundle files.

    python -m v14.job10c2.bundle_diff     # -> v14/job10c2/bundle_diff.txt (and the console)

Two comparisons: bundle_v14.json old against new, and bundle_v14_job9.json old against new. Per comparison: the number of
differing leaves per top-level field, and for `base` a grid of count x kind (differing numbers out of 6). Allowed
differences (pass rule 6): `base` under Curveball, Slider and Change-Up (36 cells, 216 numbers), `code_commit`, `hash`.
"""
import json
import os
import sys

from hitter_data.v14_common import DATA, ROOT

BACKUP = os.path.join(DATA, "fits", "v14", "bundle_backup_pre_refit_job10c2")
NEW = os.path.join(DATA, "fits", "v14", "bundle")
TXT = os.path.join(ROOT, "v14", "job10c2", "bundle_diff.txt")
COUNTS = [f"{b}-{s}" for b in range(4) for s in range(3)]
KINDS = ["Fastball", "Curveball", "Slider", "Change-Up", "other"]
OFF = ("Curveball", "Slider", "Change-Up")


def leaves(o, path=()):
    if isinstance(o, dict):
        for k in o:
            yield from leaves(o[k], path + (str(k),))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from leaves(v, path + (i,))
    else:
        yield path, o


def diff(a, b):
    la, lb = dict(leaves(a)), dict(leaves(b))
    out = []
    for p in sorted(set(la) | set(lb), key=lambda p: tuple(str(x) for x in p)):
        if p not in la or p not in lb or type(la[p]) is not type(lb[p]) or la[p] != lb[p]:
            out.append((p, la.get(p, "<missing>"), lb.get(p, "<missing>")))
    return out


def compare(name):
    a = json.load(open(os.path.join(BACKUP, name), encoding="utf-8"))
    b = json.load(open(os.path.join(NEW, name), encoding="utf-8"))
    D = diff(a, b)
    L = [f"== {name}: backup {a['hash'][:16]}... against new {b['hash'][:16]}...", f"differing leaves: {len(D)}"]
    per = {}
    for p, _, _ in D:
        per[p[0]] = per.get(p[0], 0) + 1
    for k in sorted(set(a) | set(b)):
        L.append(f"  {k:14s} {per.get(k, 0)}")
    grid = {(c, k): 0 for c in COUNTS for k in KINDS}
    for p, _, _ in D:
        if p[0] == "base" and len(p) == 4:
            grid[(p[1], p[2])] += 1
    L.append("  base, differing numbers per cell (of 6):")
    L.append("    count | " + " | ".join(f"{k:9s}" for k in KINDS))
    for c in COUNTS:
        L.append(f"    {c:5s} | " + " | ".join(f"{grid[(c, k)]:9d}" for k in KINDS))
    other = [(p, x, y) for p, x, y in D if not ((p[0] == "base" and len(p) == 4 and p[2] in OFF) or p in (("code_commit",), ("hash",)))]
    cells = sum(1 for c in COUNTS for k in OFF if grid[(c, k)])
    nums = sum(grid[(c, k)] for c in COUNTS for k in OFF)
    L.append(f"  code_commit: {a['code_commit']} -> {b['code_commit']}")
    L.append(f"  hash: {a['hash']} -> {b['hash']}")
    L.append(f"  off-speed base cells that differ: {cells} of 36; numbers: {nums} of 216")
    L.append(f"  differences outside the 36 off-speed cells, code_commit and hash: {len(other)}")
    for p, x, y in other[:50]:
        L.append(f"    {'/'.join(str(s) for s in p)}: {x!r} -> {y!r}")
    return L, len(other)


def main():
    out, bad = ["Job 10c part 2: bundle files, step 0 backup against the rebuild", f"backup: {BACKUP}", f"new: {NEW}", ""], 0
    for name in ("bundle_v14.json", "bundle_v14_job9.json"):
        L, n = compare(name)
        out += L + [""]
        bad += n
    out.append("verdict: " + ("only the off-speed base cells, code_commit and hash differ" if bad == 0
                              else f"{bad} differences outside the allowed fields: PARK"))
    txt = "\n".join(out) + "\n"
    print(txt, end="")
    with open(TXT, "w", encoding="utf-8", newline="\n") as f:
        f.write(txt)
    return bad


if __name__ == "__main__":
    sys.exit(1 if main() else 0)
