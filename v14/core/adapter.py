"""V1.4 core: the scoreboard's views of call_v14.

  dist_ids(ars, s, exclude)      {"pitch|target": share} on V1.4 target ids, every call (no 0.005 floor)
  call_dist_v14(mode, ars, s, ex) readthrough/scenarios.call_dist's form on V1.3's grid targets (each V1.4 target split by
                                  its aim weights; chase_up / chase_down -> V1.3's 'chase'), so the graded rows and V1.3's
                                  hard checks grade V1.4 unchanged
  patch_scenarios(R)             point a loaded readthrough/scenarios module at V1.4 (in memory; the file is unchanged)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from . import calls as CL  # noqa: E402
from .call import call_v14, full_mix  # noqa: E402


def run(ars, s, exclude=None, **opts):
    o = dict(opts)
    o["exclude"] = list(exclude or ())
    o["internal"] = True
    out = call_v14(ars, s, o)
    out["mix_all"] = full_mix(out)
    return out


def dist_ids(ars, s, exclude=None, **opts):
    out = run(ars, s, exclude, **opts)
    m = {}
    for c in out["mix_all"]:
        k = f"{c['pitch']}|{c['target']}"
        m[k] = m.get(k, 0.0) + float(c["prob"])
    return m, out


def grid_view(out, ars, s):
    W_ = CL.target_weights(s.same_side)
    kind = {p.name: p.kind for p in ars}
    acc = {}
    for c in out["mix_all"]:
        t = CL.TGT.index(c["target"])
        for g in range(CL.NG):
            w = W_[t, g]
            if w <= 0:
                continue
            q = "chase" if g >= CL.G_CHASE_UP else CL.GRID[g]
            key = (c["pitch"], kind[c["pitch"]], q)
            acc[key] = acc.get(key, 0.0) + c["prob"] * w
    tot = sum(acc.values())
    return sorted([(float(v / tot), nm, kd, q) for (nm, kd, q), v in acc.items()], key=lambda x: -x[0])


def call_dist_v14(mode, ars, s, exclude):
    out = run(ars, s, exclude)
    return grid_view(out, ars, s)


def patch_scenarios(R):
    R.call_dist = call_dist_v14
    R.ENGINE_V14 = True
    return R
