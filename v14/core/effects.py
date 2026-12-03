"""V1.4 core, stage 1: Group 1 effects (measured) and Group 2 nudges (logic, unproven) as named, priced terms.

Each term is an "item": node logit shifts per call (swing, whiff | swing, foul | contact, called strike | take,
hard | in play, HBP | ball-or-HBP) and / or a run cost per call. The engine applies them to the outcome arrays, so a term
moves a call only through what it does to outcomes and runs, and the why line can price it.

Group 1 (docs/REVIEW_v14_logic_calls_2026-12-02.md, "The three groups"): the pre-registered fit-season estimate
(prereg_results_v14.json) at the levels where it was confirmed. At an engine level whose data can't measure it, the
nearest measured levels' estimate is borrowed, shrunk by KAPPA = 0.5, and the term falls under the Group 2 limits there.
Group 2: a stated logic size (LOGIC logit on one node), labelled "logic, unproven". The engine enforces the limits
(each Group 2 term <= 1.5x on any call's odds, all of them together <= 2x) by measuring the call with and without.
Group 3 is not here: the repetition penalty, fouled straight back, the runner-on-3rd ground-ball credit, pitching backward
as a rule, steal strike one, count path at college, velocity today.
"""
import math

import numpy as np

from . import calls as CL
from . import world as W

LOGIC = 0.15            # Group 2 logic size, logit on one node (Claude's stated prior; the 1.5x / 2x limits bind on top)
KAPPA = W.KAPPA
FB_KINDS = ("FB", "SI", "FC")
NODES = ("swing", "whiff", "foul", "cstrike", "hard", "hbp")
SRC = {"mlb": "MLB", "hs": "HS", "travel": "HS"}       # college levels: no pitch-level effect is measured there


def _pre():
    if not hasattr(_pre, "d"):
        _pre.d = W.prereg()
    return _pre.d


def size(test, level, borrow_from):
    """(log-odds, group, how) for a measured idea at an engine level: its own confirmed estimate (Group 1), else the
    mean of the confirmed estimates at borrow_from x KAPPA (Group 2 there), else None"""
    P = _pre()
    own = SRC.get(level)
    if own and (test, own) in P and P[(test, own)][1]:
        return P[(test, own)][0], 1, f"measured at {own}"
    vals = [P[(test, l)][0] for l in borrow_from if (test, l) in P and P[(test, l)][1]]
    if not vals:
        return None
    return KAPPA * sum(vals) / len(vals), 2, f"borrowed from {'+'.join(borrow_from)} x {KAPPA}"


class Item:
    __slots__ = ("id", "label", "source", "group", "shift", "cost", "read", "how", "scale")

    def __init__(self, id, label, source, group, A, read=None, how=""):
        self.id, self.label, self.source, self.group, self.read, self.how = id, label, source, group, read, how
        self.shift = {}
        self.cost = None
        self.scale = 1.0

    def add(self, node, arr):
        if node in self.shift:
            self.shift[node] = self.shift[node] + arr
        else:
            self.shift[node] = np.asarray(arr, float)

    def active(self):
        return any(np.abs(v).max() > 1e-12 for v in self.shift.values()) or \
            (self.cost is not None and np.abs(self.cost).max() > 1e-12)


def is_fb(p):
    return p.kind in FB_KINDS


def is_br(p):
    return p.kind in ("SL", "CB")


def apply(P, shifts):
    """P [..., 9] (ball, wp, hbp, cs, whiff, foul, weak, solid, hard); shifts {node: array broadcastable to P[..., 0]}.
    Exact stack transforms: each node's odds move by its shift, the rest of its branch is scaled to keep the total."""
    if not shifts:
        return P
    P = P.copy()
    eps = 1e-15

    def split(a_idx, b_idx, d):
        a = P[..., a_idx].sum(axis=-1)
        b = P[..., b_idx].sum(axis=-1)
        tot = a + b
        pa = np.clip(a / np.maximum(tot, eps), 1e-12, 1 - 1e-12)
        na = 1.0 / (1.0 + (1 - pa) / pa * np.exp(-d))
        fa = np.where(a > eps, na * tot / np.maximum(a, eps), 0.0)
        fb = np.where(b > eps, (1 - na) * tot / np.maximum(b, eps), 0.0)
        for i in a_idx:
            P[..., i] *= fa
        for i in b_idx:
            P[..., i] *= fb
    if "swing" in shifts:
        split([4, 5, 6, 7, 8], [0, 1, 2, 3], shifts["swing"])
    if "cstrike" in shifts:
        split([3], [0, 1, 2], shifts["cstrike"])
    if "hbp" in shifts:
        split([2], [0, 1], shifts["hbp"])
    if "whiff" in shifts:
        split([4], [5, 6, 7, 8], shifts["whiff"])
    if "foul" in shifts:
        split([5], [6, 7, 8], shifts["foul"])
    if "hard" in shifts:
        split([8], [6, 7], shifts["hard"])
    return P


# ================================================================================================ count-level items
def landed_x(rec, kind, L, st_eff=None):
    """V1.4's landed-so-far covariate for a pitch: logit((s + k m) / (n + k)) - logit(m). st_eff (stage 2): the strike
    count after the evidence-step limit (call.evidence_scale), used in place of the raw count"""
    if not rec:
        return 0.0, 0.0, 0.0
    st, n = float(rec[0]), float(rec[-1])
    if st_eff is not None:
        st = st_eff
    m = L["m"][W.ENGINE_KIND[kind]]
    return W.logit(max(1e-9, st + L["k"] * m) / (n + L["k"])) - W.logit(m), st, n


TWO_K = 3           # landed_so_far_engine group index of "two strikes (x-2)"
# Drew, Dec 2 (stage 1 ruling 3): no landing-order dip at any count. With two strikes a measured slope is clipped at
# zero where it makes a pitch that is landing worse for the pitcher: whiff (fewer whiffs), called strike (fewer called
# third strikes), HBP (more), and swing (more swings: with two strikes a take is a called third strike or a ball, a
# swing is a whiff, a foul or a ball in play; measured on the engine, the positive two-strike swing slope is what made
# HS 1-2 dip, e.g. slider 5 -> 6 of 9: 63.9% -> 61.0%). Foul is left as measured (small, either sign).
AGAINST = {"whiff": -1, "cstrike": -1, "hbp": +1, "swing": +1}


def slope(L, node, kn, g):
    s = L["slope"][node][kn][g]
    if g == TWO_K and node in AGAINST and s * AGAINST[node] > 0:
        return 0.0
    return s


def count_items(ctx, b, k, eff=None):
    """terms that depend only on the count and today (applied in every table count and at the root). eff: {pitch index:
    effective strike count} from the evidence-step limit"""
    ars, A, level, s = ctx.ars, ctx.A, ctx.level, ctx.s
    out = []
    L = ctx.L
    g = L["group"][f"{b}-{k}"]
    own = level in ("hs", "travel")
    it = Item("landed_today", "what's landing today", "data", 1 if own else 2, A,
              how="measured at HS (landed_so_far_engine)" if own else f"borrowed from HS x {KAPPA}")
    for i, p in enumerate(ars):
        x, st, n = landed_x((s.landing_today or {}).get(p.name), p.kind, L, (eff or {}).get(i))
        if not n:
            continue
        kn = W.ENGINE_KIND[p.kind]
        f = 1.0 if own else KAPPA
        for node in ("swing", "whiff", "foul", "cstrike", "hbp"):
            sl = slope(L, node, kn, g)
            v = np.zeros(A)
            v[ctx.pidx == i] = f * sl * x
            it.add(node, v)
    if it.active():
        out.append(it)
    if (b, k) == (0, 2):
        sz = size("L6", level, ("MLB", "AAA"))
        if sz:
            it = Item("hbp_0_2", "no free base at 0-2 (hit-by-pitch risk)", "data", sz[1], A, how=sz[2])
            it.add("hbp", np.full(A, sz[0]))
            out.append(it)
    return out


# ================================================================================================ root items
def last_pitch(s, ars):
    if not s.last:
        return None, None, None
    by = {p.name: p for p in ars}
    lp = by.get(s.last[0])
    return lp, s.last[1], (s.last[2] if len(s.last) > 2 else None)


def _grid_of_v13(q, kind):
    """a V1.3 target name (as logged) -> grid feature vector"""
    gi = {g: i for i, g in enumerate(CL.GRID)}
    v = np.zeros(CL.NG)
    if q == "chase":
        v[CL.G_CHASE_UP if kind in FB_KINDS else CL.G_CHASE_DOWN] = 1.0
    elif q in gi:
        v[gi[q]] = 1.0
    elif q in CL.TGT:                                         # a V1.4 target id
        v = CL.target_weights(True)[CL.TGT.index(q)]
    else:
        v[gi["middle"]] = 1.0
    return v


def root_items(ctx):
    s, ars, A, level = ctx.s, ctx.ars, ctx.A, ctx.level
    Wc = ctx.Wcall                                            # [A, NG]
    up, down = Wc @ CL.G_UP, Wc @ CL.G_DOWN
    side_in, side_away = Wc @ CL.G_IN, Wc @ CL.G_AWAY
    chase_up, chase_down = Wc[:, CL.G_CHASE_UP], Wc[:, CL.G_CHASE_DOWN]
    arm = side_in if s.same_side else side_away
    pk = [ars[i] for i in ctx.pidx]
    fbm = np.array([1.0 if is_fb(p) else 0.0 for p in pk])
    osm = 1.0 - fbm
    brm = np.array([1.0 if is_br(p) else 0.0 for p in pk])
    items = []
    lp, lq, lres = last_pitch(s, ars)
    lg = _grid_of_v13(lq, lp.kind) if lp is not None else None

    # ---- Group 1: doubling up / went back after a whiff / second fastball in a row
    if lp is not None:
        same = np.array([1.0 if p.name == lp.name else 0.0 for p in pk])
        went_back = lres == "whiff"
        if went_back:
            sz = size("L3", level, ("HS", "A"))
            if sz:
                # at the Statcast levels L3 is the same pitch AND the same height third; HS has no location (kind only)
                if level in ("hs", "travel"):
                    f = same
                else:
                    lh = np.array([lg @ CL.G_UP, lg @ CL.G_MID, lg @ CL.G_DOWN])
                    hh = np.stack([up, Wc @ CL.G_MID, down], axis=1) @ lh
                    f = same * hh
                it = Item("went_back", "went back to the pitch he just whiffed on", "data", sz[1], A, how=sz[2])
                it.add("whiff", sz[0] * f)
                items.append(it)
        if not went_back or level not in ("hs", "travel"):
            sz = size("S1", level, ("HS", "A"))
            if sz:
                f = same if not went_back else same * 0.0
                it = Item("doubling_up", "doubling up (same pitch twice)", "data", sz[1], A, how=sz[2])
                it.add("whiff", sz[0] * f)
                if it.active():
                    items.append(it)
        if is_fb(lp):
            sz = size("S2", level, ("HS", "A"))
            if sz:
                f = fbm * (1.0 - same)
                it = Item("fb_after_fb", "second fastball in a row", "data", sz[1], A, how=sz[2])
                it.add("whiff", sz[0] * f)
                if it.active():
                    items.append(it)

    # ---- Group 1: late on the fastball -> stay hard (soft gets fewer extra whiffs)
    tf = (s.timing or {}).get("FB", 0.0)
    if tf > 0:
        sz = size("S5", level, ("MLB", "HS"))
        if sz:
            f = min(1.0, tf / 0.6)
            it = Item("late_fb", "he's late on the fastball", "data", sz[1], A, read="timing_FB", how=sz[2])
            it.add("whiff", sz[0] * f * osm)                  # sz < 0: off-speed gets fewer whiffs than staying hard
            items.append(it)

    # ---- Group 1: away from the side he hit hard (earlier trips and this at-bat)
    hard_in = hard_away = 0.0
    for key, n in (s.matchup or {}).items():
        parts = key.split("|")
        if parts[0] == "hard" and len(parts) == 3:
            if parts[2].endswith("-in"):
                hard_in += n
            elif parts[2].endswith("-away"):
                hard_away += n
    for x in (s.pa_log or ()):
        if len(x) > 4 and x[4] == "hard" and isinstance(x[1], str):
            if x[1].endswith("-in") or x[1].endswith("_in"):
                hard_in += 1
            elif x[1].endswith("-away") or x[1].endswith("_away"):
                hard_away += 1
    if hard_in or hard_away:
        sz = size("L2", level, ("AAA", "A"))
        if sz:
            f = min(1.0, hard_in) * side_away + min(1.0, hard_away) * side_in
            it = Item("away_from_hard_side", "away from the side he hit hard", "data", sz[1], A, read="matchup", how=sz[2])
            it.add("hard", sz[0] * f)                         # sz < 0: less hard contact on the other side
            if it.active():
                items.append(it)

    # ---- Group 1: front door / back door (breaking ball to the arm-side edge, comes back over it)
    sz = size("S9", level, ("AAA", "A"))
    if sz:
        f = brm * arm * ctx.edge_share
        it = Item("front_back_door", "front door / back door breaking ball", "data", sz[1], A, how=sz[2])
        it.add("cstrike", sz[0] * f)
        if it.active():
            items.append(it)

    # ---- Group 1 (minors) / 2 here: tunnel to his main fastball (release distance vs the fastball, per 2 in)
    fb = ctx.primary_fb
    if fb is not None:
        d = np.array([math.hypot(p.release_offset_in[0] - fb.release_offset_in[0],
                                 p.release_offset_in[1] - fb.release_offset_in[1]) for p in pk])
        if d.max() > 0:
            sz = size("S6", "none", ("AAA", "A"))
            if sz:
                it = Item("tunnel_fb", "tunnels off his fastball", "data", 2, A, how=sz[2] + "; release SD 2 in (stated)")
                it.add("whiff", -sz[0] * (d / 2.0) * osm)
                items.append(it)

    # ---- Group 1: count path at 3-2 (MLB +, HS -; college Group 3)
    if (s.balls, s.strikes) == (3, 2) and level in ("mlb", "hs", "travel"):
        path = [(0, 0)]
        b_, k_ = 0, 0
        for x in (s.pa_log or ()):
            r = x[2] if len(x) > 2 else None
            if r == "ball":
                b_ += 1
            elif r in ("cstrike", "whiff") or (r == "foul" and k_ < 2):
                k_ = min(2, k_ + 1)
            path.append((b_, k_))
        via02, via30 = (0, 2) in path, (3, 0) in path
        if via02 != via30:
            sz = size("S8", level, ())
            if sz:
                it = Item("count_path", "how the count got to 3-2", "data", sz[1], A, how=sz[2])
                it.add("swing", np.full(A, (0.5 if via02 else -0.5) * sz[0]))
                items.append(it)

    # ---- Group 2 logic nudges
    def logic(id_, label, node, arr, read=None):
        it = Item(id_, label, "logic", 2, A, read=read, how="logic, unproven")
        it.add(node, LOGIC * arr)
        if it.active():
            items.append(it)
    if lp is not None and lg is not None:
        l_fb = is_fb(lp)
        if l_fb and lg[3] > 0 and True:                       # fastball down-away, then off-speed up-in: crossover
            logic("crossover", "crossover (fastball down-away, then soft up-in)", "hard", osm * Wc[:, 0])
        if l_fb and lg @ CL.G_UP > 0:                         # up, then down
            logic("setup_up_down", "fastball up, then soft down", "whiff", osm * (down + chase_down))
        if l_fb and lg @ CL.G_IN > 0:                         # hard in, soft away
            logic("setup_in_away", "hard in, then soft away", "whiff", osm * side_away)
        if l_fb and lg @ CL.G_UP > 0 and s.strikes == 2:       # climb the ladder
            logic("climb_ladder", "climb the ladder", "whiff", fbm * (chase_up + Wc @ CL.G_UP * (1 - Wc @ CL.G_CHASEV)))
        if lg @ CL.G_CORNER > 0 and lres in ("cstrike", "foul"):   # work the edge, then expand
            logic("edge_expand", "worked the edge, now expand", "whiff", chase_up + chase_down)
        if lp.kind == "CH":                                   # no sinker after a changeup
            si = np.array([1.0 if p.kind == "SI" else 0.0 for p in pk])
            logic("no_si_after_ch", "no sinker right after a changeup", "hard", si)
    to = (s.timing or {}).get("OS", 0.0)
    if to < 0:
        logic("early_os", "he's out front on off-speed", "whiff", min(1.0, -to / 0.6) * osm * (down + chase_down),
              read="timing_OS")
    if s.crowding:
        logic("crowd", "he crowds the plate: fastball in", "hard", -fbm * side_in, read="crowding")
    tags = s.hitter_tags or {}
    if tags.get("path") in ("lift", "flat"):
        f = up if tags["path"] == "lift" else down               # lift: beat him up; flat: beat him down
        logic("swing_path", f"his swing path ({tags['path']})", "hard", -f, read="tag_path")
    if not s.same_side:
        po = np.array([1.0 if (p.grade >= 4 and p.kind in ("CH", "SL")) else 0.0 for p in pk])
        ch_away = np.array([1.0 if p.kind == "CH" else 0.0 for p in pk]) * (Wc[:, 3] + chase_down)
        sl_in = np.array([1.0 if p.kind == "SL" else 0.0 for p in pk]) * Wc[:, 2]
        logic("plus_opp", "his plus pitch vs the opposite side", "whiff", po * (ch_away + sl_in))
    # mashed: a pitch kind hit hard at a height earlier today (evidence, small weight)
    m = s.matchup or {}
    mash = np.zeros(A)
    for i_, p in enumerate(ars):
        kk = ctx.key_kind(p.kind)
        for h, vec in (("up", up), ("down", down)):
            n = sum(v for key, v in m.items() if key.startswith(f"hard|{kk}|") and
                    ((h == "up" and key.split("|")[2].startswith("up")) or (h == "down" and key.split("|")[2].startswith("down"))))
            if n:
                mash += (ctx.pidx == i_) * vec * 0.5 * min(n, 2)
    if mash.max() > 0:
        logic("mashed", "he hit this pitch hard at this height today", "hard", mash, read="matchup")
    return items
