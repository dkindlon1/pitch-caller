"""V1.4 core, stage 1: V1.3's outcome functions, loaded as a PRIVATE in-memory copy of engine.py.

engine.py on disk is never edited. This module reads its source, applies a few exact, counted text patches in memory,
and executes it as its own module (`v14_engine_base`). The shipped `engine` module (V1.3) is untouched in the same
process, so V1.3 and V1.4 can run side by side.

What the copy changes, and why (each is a V1.4 decision, listed in REPORT_stage1.md):
  1. Both chase spots for every pitch. V1.3 models one chase per pitch kind (fastball above the zone, off-speed below).
     The patches route every "which way is the chase" decision through `_cu(kind)`, which answers V1.3's own way
     unless `CHASE_DIR[0]` is set to "up" / "down" for the call being filled. With CHASE_DIR unset the copy is
     bit-identical to V1.3 (checked by `self_check()`).
  2. The repetition penalty is gone (Group 3): P08 rep_whiff_same / rep_whiff_other / rep_same_spot = 0. The measured
     doubling-up / went-back effects are added by v14.core.effects instead.
  3. The big-spot switch is gone (is_big_spot -> False): the win-probability objective plus the game replace it.
  4. New world-model tables (v14.core.world): the mean-preservation scalars moved to V1.4's count rates (HS and
     college), and HS's pitch kind x velocity multipliers from V1.4's pitcher-controlled HS fit.
"""
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

# (old, new, expected count) applied to engine.py's source text in memory
PATCHES = [
    ('return "up" if (q.startswith("up") or (q == "chase" and is_fastball(kind))) else "down"',
     'return "up" if (q.startswith("up") or (q == "chase" and _cu(kind))) else "down"', 1),
    ('        return 1.2 if kind in ("SL", "CB", "CH") else 3.8', '        return 3.8 if _cu(kind) else 1.2', 1),
    ('    elif q.startswith("up") or (q == "chase" and is_fastball(kind)):',
     '    elif q.startswith("up") or (q == "chase" and _cu(kind)):', 1),
    ('        return -3.0 if is_offspeed(p.kind) else 3.0', '        return 3.0 if _cu(p.kind) else -3.0', 1),
    ('        return 0.8 if is_offspeed(p.kind) else 0.3', '        return 0.3 if _cu(p.kind) else 0.8', 1),
    ('        return (0.0, -18.0 if is_offspeed(p.kind) else 18.0)', '        return (0.0, 18.0 if _cu(p.kind) else -18.0)', 1),
    ('    if (q in GEO_DOWN or (q == "chase" and is_offspeed(p.kind))) and lz < 0:',
     '    if (q in GEO_DOWN or (q == "chase" and not _cu(p.kind))) and lz < 0:', 1),
    ('    f = zc["line_low"] if (not up or q == "chase") else zc["line_up"]',
     '    f = zc["line_low"] if ((not up and q != "chase") or (q == "chase" and not _cu(p.kind))) else zc["line_up"]', 1),
    ('        h = "up" if (q.startswith("up") or q == "chase") else ("down" if q.startswith("down") else "mid")',
     '        h = "up" if (q.startswith("up") or (q == "chase" and _cu(p.kind))) else ("down" if q.startswith("down") else "mid")', 1),
    ('    tx, tz = target_xy(q, same_side, is_offspeed(p.kind))', '    tx, tz = target_xy(q, same_side, not _cu(p.kind))', 1),
    # job 5 (speed): an optional side channel that records each landing band's pieces of one outcome_probs call, so the
    # exact-spot margin can rebuild the call at one grade worse command from the same fill (v14.core.call.lo_from_cap).
    # Off (None) by default: the arithmetic is unchanged
    ('        o_hard += contact * hard2\n',
     '        o_hard += contact * hard2\n        if _CAP[0] is not None:\n'
     '            _CAP[0].append((z, pz, S, C, W, F, hard2, weak2, solid2, hb, wp))\n', 1),
    ('    pv = K.pv\n    if pv is not None:            # v1.3 core (ruling 4)',
     '    pv = K.pv\n    if _CAP[0] is not None:\n        _CAP[0].append(("pv", pv))\n'
     '    if pv is not None:            # v1.3 core (ruling 4)', 1),
]
PRELUDE = '''
CHASE_DIR = [None]
_CAP = [None]


def _cu(kind):
    """is this call's chase above the zone? V1.3's answer (fastball up, off-speed down) unless CHASE_DIR is set"""
    d = CHASE_DIR[0]
    if d is None:
        return kind not in ("SL", "CB", "CH")
    return d == "up"
'''


def _load():
    path = os.path.join(ROOT, "engine.py")
    src = open(path, encoding="utf-8").read()
    for old, new, n in PATCHES:
        got = src.count(old)
        if got != n:
            raise RuntimeError(f"v14 base patch expected {n} match(es), found {got}: {old[:70]}")
        src = src.replace(old, new)
    # the prelude goes after the module docstring / imports block: right before the first top-level 'TABLES_DIR ='
    anchor = "TABLES_DIR = "
    i = src.index(anchor)
    src = src[:i] + PRELUDE + "\n" + src[i:]
    mod = types.ModuleType("v14_engine_base")
    mod.__file__ = path
    sys.modules["v14_engine_base"] = mod
    exec(compile(src, path, "exec"), mod.__dict__)
    return mod


E = _load()
V13_P08_REP = {k: E.P08[k] for k in ("rep_whiff_same", "rep_whiff_other", "rep_same_spot")}


def self_check(n=40):
    """before any V1.4 change: the copy must equal V1.3 (engine.outcome_probs) exactly on a spread of calls"""
    import random
    import engine as v13
    rng = random.Random(7)
    worst = 0.0
    for _ in range(n):
        ars = [v13.Pitch(name="Fastball", kind="FB", grade=3, command=3, conf=0.8, velo=84),
               v13.Pitch(name="Slider", kind="SL", grade=rng.randint(2, 5), command=3, conf=0.7),
               v13.Pitch(name="Changeup", kind="CH", grade=3, command=rng.randint(2, 4), conf=0.75)]
        lv = rng.choice(["hs", "college_d3", "college_d1", "mlb"])
        s = v13.Situation(balls=rng.randint(0, 3), strikes=rng.randint(0, 2), outs=rng.randint(0, 2),
                          bases=(rng.random() < .4, False, rng.random() < .3), level=lv, same_side=rng.random() < .5)
        p = rng.choice(ars)
        q = rng.choice(v13.QUADS)
        a = v13.outcome_probs(p, q, s, ars)
        b = E.outcome_probs(p, q, s, ars)
        worst = max(worst, max(abs(a[k] - b[k]) for k in a))
    return worst


def apply_v14_world():
    """swap the V1.4 world-model tables into the private copy (idempotent). Returns the provenance dict."""
    if getattr(E, "_V14_APPLIED", None):
        return E._V14_APPLIED
    from . import world as W
    for k in V13_P08_REP:
        E.P08[k] = 0.0                                   # Group 3: V1.3's hand-set repetition penalty, out
    E.is_big_spot = lambda s: False                      # the big-spot switch, out (win objective + game)
    prov = W.install(E)
    E._V14_APPLIED = prov
    return prov
