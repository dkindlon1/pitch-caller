"""V1.4 core, stage 1: call_v14(arsenal, situation, opts) -> the output contract (docs/SPEC_v14_output_contract.md).

Built beside V1.3 (engine.py is never edited; its outcome functions run from a private in-memory copy, v14.core.base).

The call, in order:
  1. outcomes, once per at-bat into flat arrays: P[count][call][sit][9 outcomes] from V1.3's outcome functions on the
     V1.4 world model (base.py / world.py), wild pitches by height x catcher (world.wp_model), each target as aim-point
     interpolation (calls.py: the miss is counted once). Terms that depend only on the count and today (landed so far,
     0-2 HBP) are applied in every count.
  2. limits per count (Drew's hard rules as weights in [0, 1] inside the solve): shake-off, confidence band, not landing
     (Bayesian, evidence-limited), no chase at 3-0 / 3-1, the 3-0 off-speed lean, exact spots only when clearly better.
  3. the at-bat by backward induction over the 12 counts x what the hitter has seen (option b), each count game solved
     exactly (solver.py: Newton on the equilibrium).
  4. the root call at the real count with this pitch's Group 1 / Group 2 terms, then Drew's limits on reads: each
     Group 2 term <= 1.5x on any call's odds and all of them <= 2x; one read (tap) moves the mix <= 15 points and never
     makes a call 60%+ alone. Each is enforced by measuring the call with and without the term and shrinking it.
  5. the output: pick, alt, mix, targets, why (from the terms that made the pick beat the alt), limits, beliefs, diag.
"""
import math
import time
from dataclasses import replace

import numpy as np

from . import base as B
from . import calls as CL
from . import effects as FX
from . import solver as SV
from . import world as W

VERSION = "1.4.0"
E = B.E
B.apply_v14_world()

# Hitter sharpness: a STATED PRIOR, one number per level (B6 could not identify it). Value = 1 / x run-scale units,
# picked by matching real usage by count (v14/core/sharpness_fit.py; not the graded rows). See REPORT_stage1.md.
SHARP = {lv: 1 / 0.1 for lv in ("mlb", "college", "college_d1", "college_d2", "college_d3", "hs", "travel")}
# (v14/core/results/sharpness.json: grid x = 0.1 ... 0.002; the usage loss is lowest at x = 0.1 at every level, the dull
# end of the grid, and nearly flat: real usage does not pin the hitter's sharpness in this engine either. G2 / G7 should.)
W0 = 6.0                    # prior weight of level usage in the hitter's belief, in pitches (stated prior, the spike's)
HUMILITY = 0.010            # the pitcher's humility term, x run scale (V1.3's base temperature; pending G3 / G7)
LOC_RATIO = 1.0 / 3.0       # target-within-pitch humility / pitch humility (V1.3's location / call window, 0.010 / 0.030)
K_LAND = 4.0                # today's strike-rate posterior: k pseudo-pitches at the expected rate (B1's k)
STEP = 0.15                 # Drew: one more pitch of evidence moves a pitch's weight at most this much
TAP_TV, TAP_TOP = 0.15, 0.60
G2_EACH, G2_ALL = 1.5, 2.0
CITE_MIN = 0.0005           # the why line names a term only if it moved the pick-vs-alt gap by at least this (runs)
COUNTS = [(b, k) for b in range(4) for k in range(3)]
ORDER = sorted(range(12), key=lambda i: (-(COUNTS[i][0] + COUNTS[i][1]), i))
NO_CHASE = ((3, 0), (3, 1))     # Drew's hard rule. 2-2 is no longer hard (Drew, Dec 2): the L9 term prices it
OUT9 = ("ball", "wp_ball", "hbp", "cstrike", "whiff", "foul", "weak", "solid", "hard")
CLASS_NAMES = ("fastball", "breaking", "offspeed")
WP_EDGES_IN = None


def cls3(kind):
    return 0 if kind in ("FB", "SI", "FC") else (1 if kind in ("SL", "CB") else 2)


def smoothstep(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


# ===================================================================================================== context
class Ctx:
    def __init__(self, ars, s, opts):
        E.resolve_speeds(ars)
        self.ars, self.n = ars, len(ars)
        self.level = s.level
        if s.home is not None and s.win is None:
            s = replace(s, win=E.win_constants(s))
        self.s = s
        self.opts = opts
        self.A = self.n * CL.NT
        self.pidx = np.repeat(np.arange(self.n), CL.NT)
        self.tidx = np.tile(np.arange(CL.NT), self.n)
        self.Wt = CL.target_weights(s.same_side)
        self.Wcall = self.Wt[self.tidx]
        self.cls = [cls3(p.kind) for p in ars]
        self.cls_call = np.array([self.cls[i] for i in self.pidx], dtype=np.int64)
        self.present = sorted(set(self.cls))
        self.sits = [(p.name, j) for p in ars for j in E.HEIGHTS]
        self.S = len(self.sits)
        fbs = [p for p in ars if p.kind in ("FB", "SI", "FC")]
        self.primary_fb = E.primary_fb(ars) if fbs else None
        self.L = W.landed()
        self.key_kind = E.key_kind
        self.wp = W.wp_model(s.level)
        self.rs = E.run_scale(s.level)
        self.T = HUMILITY * self.rs
        sharp = opts.get("sharp")
        self.sharp = SHARP[s.level] if sharp is None else sharp
        self.lam = self.sharp / self.rs
        use = W.usage_prior()
        src = W.USE_SRC[s.level]
        self.prior = [use[f"{src}|{b}-{k}"] for (b, k) in COUNTS]
        self.exclude = list(opts.get("exclude") or ())
        self.edge_share = np.zeros(self.A)
        self.ends = ends(s)
        self.t_fill = 0.0
        self.t_solve = 0.0


def ends(s):
    o, Bs = s.outs, s.bases

    def walk_end(bases, runs):
        b1, b2, b3 = bases
        return E.v_end(s, o, (True, b1 or b2, b3 or (b1 and b2)), runs + (1 if (b1 and b2 and b3) else 0))
    nb, r = E.advance_all(Bs)
    return dict(base=E.v_end(s, o, Bs, 0), walk0=walk_end(Bs, 0), wp_walk=walk_end(nb, r), wp_shift=E.v_end(s, o, nb, r),
                k_end=E.v_end(s, o + 1, Bs, 0))


def table_sit(s, b, k):
    """what the count tables see: no previous pitch, no reads that V1.4 replaces (timing, crowding and landing enter as
    V1.4 terms), the count's own usage history empty"""
    return replace(s, balls=b, strikes=k, last=None, pa_log=(), usage_this_count={}, usage_by_call={}, timing={},
                   crowding=False, landing_today={})


def root_sit(s, drop=()):
    s2 = replace(s, timing={}, crowding=False, landing_today={})
    if "matchup" in drop:
        s2 = replace(s2, matchup={})
    if "tag_approach" in drop and s2.hitter_tags:
        t = dict(s2.hitter_tags)
        t.pop("approach", None)
        s2 = replace(s2, hitter_tags=t)
    return s2


# ===================================================================================================== outcome fill
GZ = 15.96      # V1.3's zone half-height in its batter frame (GEO_ZONE[1], inches)


def wp_rate(ctx, p, q, sc):
    """wild pitch / passed ball chance per pitch with a runner on, from the target's height distribution under V1.3's
    landing model (its miss size solved from the landing shares) and the level's height x kind rates and catcher"""
    z = E.landing_pre(p, q, sc)
    mx, mz = E.geo_target(p, q)
    sd = E.geo_sigma(mx, mz, 1.0 - z["noncomp"] / sum(z.values()))
    edges = [-GZ - 12.0, -GZ - 6.0, -GZ, 0.0, GZ]
    cdf = [0.0] + [E.geo_ncdf((e_ - mz) / sd) for e_ in edges] + [1.0]
    ph = np.diff(np.array(cdf))
    r = float(ph @ ctx.wp["rates"][W.WP_KIND[p.kind]])
    sw, sp, sh = ctx.wp["catcher"]
    d = (sc.catcher_block or 3) - 3
    f = (1 - sh) * math.exp(-sw * d) + sh * math.exp(-sp * d)
    return r * f


def fill_count(ctx, sc, root=False):
    """one count's outcomes: P [A, S, 9], Vt [A, S, 3] (run value per contact type), each V1.3 cell exactly once"""
    t_0 = time.perf_counter()
    try:
        return _fill_count(ctx, sc, root)
    finally:
        ctx.t_fill += time.perf_counter() - t_0


def _fill_count(ctx, sc, root=False):
    ars, n, S = ctx.ars, ctx.n, ctx.S
    b, k = sc.balls, sc.strikes
    Pg = np.zeros((n, CL.NG, S, 9))
    Vg = np.zeros((n, CL.NG, 3))
    pres = {None: {}, "up": {}, "down": {}}
    runners = any(sc.bases)
    edge = np.zeros((n, CL.NG))
    try:
        for i, p in enumerate(ars):
            for g in range(CL.NG):
                chase = g >= CL.G_CHASE_UP
                if chase and (b, k) in NO_CHASE:
                    continue
                d = ("up" if g == CL.G_CHASE_UP else "down") if chase else None
                q = "chase" if chase else CL.GRID[g]
                E.CHASE_DIR[0] = d
                pre = pres[d]
                Vg[i, g] = [E.in_play_value_typed(c, p, q, sc) for c in ("weak", "solid", "hard")]
                for kk, (nm, j) in enumerate(ctx.sits):
                    o = E.outcome_probs(p, q, sc, ars, sit=("pure", nm, j), _pre=pre)
                    Pg[i, g, kk] = [o[x] for x in OUT9]
                bm = Pg[i, g, :, 0] + Pg[i, g, :, 1]
                if runners:
                    wt = wp_rate(ctx, p, q, sc)
                    wpn = np.minimum(0.9 * bm, wt * bm / max(bm.mean(), 1e-12))
                else:
                    wpn = np.zeros(S)
                Pg[i, g, :, 1] = wpn
                Pg[i, g, :, 0] = bm - wpn
                if root:
                    edge[i, g] = E.landing(p, q, sc)["edge"]
    finally:
        E.CHASE_DIR[0] = None
    Pc = np.einsum("tg,igsk->itsk", ctx.Wt, Pg).reshape(ctx.A, S, 9)
    num = np.einsum("tg,igsk,igk->itsk", ctx.Wt, Pg[..., 6:9], Vg).reshape(ctx.A, S, 3)
    Vt = np.where(Pc[..., 6:9] > 1e-15, num / np.maximum(Pc[..., 6:9], 1e-300), 0.0)
    if root:
        ctx.edge_share = (np.einsum("tg,ig->it", ctx.Wt, edge)).reshape(ctx.A)
    return Pc, Vt


def apply_items(P, items, scales=None):
    sh = {}
    for it in items:
        a = (scales or {}).get(it.id, 1.0)
        if a == 0.0:
            continue
        for node, v in it.shift.items():
            sh[node] = sh.get(node, 0.0) + a * v
    return FX.apply(P, {k: v[:, None] for k, v in sh.items()})


def item_cost(items, A, scales=None):
    c = np.zeros(A)
    for it in items:
        if it.cost is not None:
            c += (scales or {}).get(it.id, 1.0) * it.cost
    return c


# ===================================================================================================== limits
def beta_post(st, n, r0, k=K_LAND):
    a, b_ = max(1e-6, k * r0 + st), max(1e-6, k * (1 - r0) + n - st)   # (strikes may be continuous in the bisection)
    m = a / (a + b_)
    v = a * b_ / ((a + b_) ** 2 * (a + b_ + 1))
    return m, v


def today(p, s):
    rec = (s.landing_today or {}).get(p.name)
    if rec is None:
        return None
    st, ex, n = E.landing_triple(p, rec)
    return float(st), float(ex), float(n)


def m_kind(ctx, p):
    return ctx.L["m"][W.ENGINE_KIND[p.kind]]


def sure_beats(ctx, p, fb, s, st_override=None):
    """Pr[today's strike rate with p beats the fastball's], Beta posteriors at the level's kind rates (normal approx)"""
    ta, tb = today(p, s), today(fb, s)
    sa, na = (ta[0], ta[2]) if ta else (0.0, 0.0)
    if st_override is not None:
        sa = st_override
    sb, nb = (tb[0], tb[2]) if tb else (0.0, 0.0)
    ma, va = beta_post(sa, na, m_kind(ctx, p))
    mb, vb = beta_post(sb, nb, m_kind(ctx, fb))
    return E.geo_ncdf((ma - mb) / math.sqrt(va + vb))


def evidence_point(fn, n):
    """the (continuous) strike count at which fn(strikes) crosses 0.5 (fn increasing in strikes)"""
    lo, hi = -n - 20.0, n + 20.0
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if fn(mid) < 0.5:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def lean30(ctx, p, s):
    """Drew's 3-0 off-speed lean: (ramp, evidence, sure). ramp is smooth from 50% sure (0) to 80% sure (1) that today's
    strike rate beats the fastball's; evidence = strikes beyond the 50%-sure point (moves <= 1 per pitch). The solve caps
    the lean so one more pitch of evidence moves the mix <= STEP (Drew, Dec 2 18:11): see solve_state."""
    fb = ctx.primary_fb
    pr = sure_beats(ctx, p, fb, s)
    g = smoothstep((pr - 0.5) / 0.3)
    ta = today(p, s)
    st, n = (ta[0], ta[2]) if ta else (0.0, 0.0)
    s50 = evidence_point(lambda x: sure_beats(ctx, p, fb, s, st_override=x), n)

    def env(L):
        """the largest curve under the ramp that rises at most L per strike of evidence: min over s' in [s50, st] of
        ramp(s') + L (st - s')"""
        if st <= s50:
            return 0.0
        xs = np.linspace(s50, st, 41)
        return float(min(smoothstep((sure_beats(ctx, p, fb, s, st_override=x) - 0.5) / 0.3) + L * (st - x) for x in xs))
    return g, st - s50, pr, env


def not_landing(ctx, p, s):
    """the not-landing block: (ramp, evidence, sure). ramp: Pr[today's strike rate is under his expected rate by
    LAND_BLOCK_EST or more] from 50% sure (0) to 80% sure (1); evidence = strikes short of the 50%-sure point (moves <= 1
    per pitch). The solve caps it like the 3-0 lean. None without a record."""
    t = today(p, s)
    if t is None or t[2] <= 0:
        return None
    st, ex, n = t
    r0 = ex / n if ex else m_kind(ctx, p)
    thr = r0 + E.pol(s.level, "LAND_BLOCK_EST")

    def pr_bad(x):
        m, v = beta_post(x, n, r0)
        return E.geo_ncdf((thr - m) / math.sqrt(v))
    pb = pr_bad(st)
    g = smoothstep((pb - 0.5) / 0.3)
    s50 = evidence_point(lambda x: 1.0 - pr_bad(x), n)       # 1 - pr_bad increases with strikes

    def env(L):
        if st >= s50:
            return 0.0
        xs = np.linspace(st, s50, 41)
        return float(min(smoothstep((pr_bad(x) - 0.5) / 0.3) + L * (x - st) for x in xs))
    return g, s50 - st, pb, env


def limits(ctx, sc):
    """w [A] in [0, 1] and the record of what each hard rule did"""
    ars, s = ctx.ars, sc
    b, k = sc.balls, sc.strikes
    rec = []
    wp = [E.band_weight(p, sc) for p in ars]
    if max(wp) == 0.0:
        best = max(range(ctx.n), key=lambda i: (ars[i].conf, -i))
        wp = [1.0 if i == best else 0.0 for i in range(ctx.n)]
    if min(wp) < 1.0:
        rec.append(("confidence", [ars[i].name for i in range(ctx.n) if wp[i] < 1.0]))
    pend = []
    if sc.landing_today and E.land_block_count(sc):          # behind in the count or 0-0 (V1.3 scope, Drew)
        for i, p in enumerate(ars):
            nl = not_landing(ctx, p, sc)
            if nl and nl[0] > 0 and not E.comeback(p, sc) and wp[i] > 0:
                pend.append((i, "not_landing", nl[0], nl[1], nl[3]))
    ex = E.shaken_names(ctx.exclude)
    if ex:
        nw = [0.0 if p.name in ex else wp[i] for i, p in enumerate(ars)]
        if max(nw) > 0.0:
            wp = nw
            rec.append(("shake_off", sorted(ex)))
    lean = {}
    fb_ok = any(wp[i] > 0 and ctx.cls[i] == 0 for i in range(ctx.n))
    if (b, k) == (3, 0) and ctx.primary_fb is not None and fb_ok:   # (no fastball allowed: the rule has no reference)
        for i, p in enumerate(ars):
            if ctx.cls[i] != 0 and wp[i] > 0:
                g, ev, pr, env = lean30(ctx, p, sc)
                lean[p.name] = (pr, g)
                pend.append((i, "lean_3_0", g, ev, env))
    w = np.repeat(np.array(wp, float), CL.NT)
    if (b, k) in NO_CHASE:
        for t in CL.T_CHASE:
            w[ctx.tidx == t] = 0.0
        rec.append(("no_chase_3_0_3_1", ["chase"]))
    return w, rec, lean, pend


# ===================================================================================================== the count game
def belief(prior, seen):
    n = seen[0] + seen[1] + seen[2]
    return [(W0 * prior[c] + seen[c]) / (W0 + n) for c in range(3)]


def compositions(n, present):
    out = []

    def rec(i, left, cur):
        if i == len(present) - 1:
            v = [0, 0, 0]
            for c, x in zip(present, cur + [left]):
                v[c] = x
            out.append(tuple(v))
            return
        for x in range(left, -1, -1):
            rec(i + 1, left - x, cur + [x])
    rec(0, n, [])
    return out


def project(seen, n, present, prior=None):
    """seen counts -> the table's belief state with n pitches (largest remainder). With no log, the level's usage."""
    tot = sum(seen)
    if tot == n:
        return tuple(seen)
    if tot == 0:
        if not n:
            return (0, 0, 0)
        pr = [prior[c] if (prior is not None and c in present) else (1.0 if c in present else 0.0) for c in range(3)]
        t = sum(pr)
        raw = [pr[c] * n / t for c in range(3)]
    else:
        raw = [seen[c] * n / tot for c in range(3)]
    v = [int(math.floor(x)) for x in raw]
    left = n - sum(v)
    for c in sorted(range(3), key=lambda c: (-(raw[c] - v[c]), c))[:left]:
        v[c] += 1
    return tuple(v)


def build_M(ctx, ci, P, Vt, nextV):
    b, k = COUNTS[ci]
    E_ = ctx.ends
    A = ctx.A
    vb, vw, vk, vf = np.zeros(A), np.zeros(A), np.zeros(A), np.zeros(A)
    for c in ctx.present:
        m = ctx.cls_call == c
        if b + 1 == 4:
            vb[m], vw[m] = E_["walk0"], E_["wp_walk"]
        else:
            t_b = nextV(3 * (b + 1) + k, c)
            vb[m], vw[m] = t_b, t_b + E_["wp_shift"] - E_["base"]
        if k + 1 == 3:
            vk[m] = E_["k_end"]
        else:
            vk[m] = nextV(3 * b + k + 1, c)
            vf[m] = vk[m]
    M0 = (P[:, :, 0] * vb[:, None] + P[:, :, 1] * vw[:, None] + P[:, :, 2] * E_["walk0"]
          + (P[:, :, 3] + P[:, :, 4]) * vk[:, None] + (P[:, :, 6:9] * Vt).sum(axis=2))
    if k < 2:
        return M0 + P[:, :, 5] * vf[:, None], None
    return M0, P[:, :, 5].copy()


def solve_state(ctx, M0, F, w, bc, x0=None, pend=None):
    """the count game with Drew's evidence-driven limits (not landing, the 3-0 lean). Each limit is its ramp (50% -> 80%
    sure), capped so one more pitch of evidence moves the mix at most STEP: a limited pitch keeps (weight x its free
    share), so its weight may move STEP / (its unrestricted share) per pitch of evidence beyond the 50%-sure point. The
    unrestricted share comes from a first solve with those pitches unlimited."""
    t_0 = time.perf_counter()
    try:
        live = [x for x in (pend or ()) if x[2] > 0 and x[3] > 0]
        applied = {}
        w2 = w.copy()
        for x in (pend or ()):
            if x not in live and x[1] == "lean_3_0":
                w2[x[0] * CL.NT:(x[0] + 1) * CL.NT] *= 0.0
                applied[(x[0], x[1])] = (0.0, None)
        if live:
            r0 = _solve_state(ctx, M0, F, w, bc, x0)
            x0 = r0["x"]
            for (i, rule, g, ev, env) in live:
                sl = slice(i * CL.NT, (i + 1) * CL.NT)
                sf = float(r0["pi"][sl].sum())
                lim = min(g, env(STEP / max(sf, 1e-9)))
                w2[sl] *= (1.0 - lim) if rule == "not_landing" else lim
                applied[(i, rule)] = (lim, sf)
            if w2.max() <= 0:                                  # everything limited away: keep what not-landing removed
                w2 = w.copy()
                for (i, rule), (lim, _) in applied.items():
                    if rule == "lean_3_0":
                        w2[i * CL.NT:(i + 1) * CL.NT] *= lim
        r = _solve_state(ctx, M0, F, w2, bc, x0)
        r["applied"] = applied
        return r
    finally:
        ctx.t_solve += time.perf_counter() - t_0


def _solve_state(ctx, M0, F, w, bc, x0=None):
    """two passes: the game with every allowed call, then exact spots kept only where they clearly beat (by one humility
    unit) every broad area that contains them (Drew's location ruling, a limit inside the solve)"""
    r1 = SV.solve(M0, F, w, ctx.cls_call, bc, ctx.lam, ctx.T, x0, ctx.pidx, ctx.T * LOC_RATIO)
    C = r1["C"]
    cont = CL.contains(ctx.s.same_side)
    w2 = w.copy()
    gates = {}
    for i in range(ctx.n):
        for t in CL.T_EXACT:
            a = i * CL.NT + t
            if w[a] <= 0 or np.isnan(C[a]):
                continue
            bro = [C[i * CL.NT + tb] for tb in cont[t] if not np.isnan(C[i * CL.NT + tb])]
            if not bro:
                continue
            g = min(1.0, max(0.0, (min(bro) - C[a]) / (ctx.T * LOC_RATIO)))
            if g < 1.0:
                w2[a] = w[a] * g
                gates[a] = g
    if not gates:
        r1["w"], r1["gates"], r1["passes"] = w, gates, 1
        return r1
    if w2.max() <= 0:
        w2 = w
    r2 = SV.solve(M0, F, w2, ctx.cls_call, bc, ctx.lam, ctx.T, r1["x"], ctx.pidx, ctx.T * LOC_RATIO)
    r2["it"] += r1["it"]
    r2["w"], r2["gates"], r2["passes"] = w2, gates, 2
    r2["conv"] = r2["conv"] and r1["conv"]
    return r2


def l9_cost(ctx, r):
    """2-2 attack vs chase (L9): the measured run cost of a chase over a zone pitch at 2-2, minus what the model already
    charges (at the hitter's equilibrium response), added to the chase calls when the model charges less"""
    sz = FX.size("L9", ctx.level, ("AAA", "A"))
    if not sz:
        return None
    meas = sz[0] * (ctx.rs / E.run_scale("mlb") if sz[1] == 2 else 1.0)
    C = r["C"]
    gaps = []
    for i in range(ctx.n):
        cz = C[i * CL.NT + 0]
        cc = [C[i * CL.NT + t] for t in CL.T_CHASE if not np.isnan(C[i * CL.NT + t])]
        if cc and not np.isnan(cz):
            gaps.append(float(np.mean(cc)) - cz)
    if not gaps:
        return None
    model_gap = float(np.mean(gaps))
    d = max(0.0, meas - model_gap)
    it = FX.Item("attack_2_2", "attack the zone at 2-2", "data", sz[1], ctx.A, how=sz[2] +
                 f"; measured {meas:.4f} runs vs the model's {model_gap:.4f}")
    it.cost = d * np.isin(ctx.tidx, CL.T_CHASE).astype(float)
    return it


def solve_table(ctx, warm=None):
    V, PI, X, stats = {}, {}, {}, []
    ctx.Wcount, ctx.lim_rec, ctx.lean, ctx.pend = [], [], [], []
    ctx.Pt, ctx.Vtt = [], []
    for ci, (b, k) in enumerate(COUNTS):
        sc = table_sit(ctx.s, b, k)
        sc_l = replace(sc, landing_today=ctx.s.landing_today)      # limits see today's record
        w, rec, lean, pend = limits(ctx, sc_l)
        ctx.Wcount.append(w)
        ctx.pend.append(pend)
        ctx.lim_rec.append(rec)
        ctx.lean.append(lean)
        P, Vt = fill_count(ctx, sc)
        its = FX.count_items(ctx, b, k)
        ctx.Pt.append(apply_items(P, its))
        ctx.Vtt.append(Vt)
    ctx.count_items_by_ci = {ci: FX.count_items(ctx, *COUNTS[ci]) for ci in range(12)}
    ctx.l9 = None
    for ci in ORDER:
        b, k = COUNTS[ci]
        for st in compositions(b + k, ctx.present):
            def nextV(ci2, c, st=st):
                v = list(st)
                v[c] += 1
                return V[(ci2, tuple(v))]
            M0, F = build_M(ctx, ci, ctx.Pt[ci], ctx.Vtt[ci], nextV)
            bc = belief(ctx.prior[ci], st)
            x0 = (warm or {}).get((ci, st))
            if (b, k) == (2, 2):
                if ctx.l9 is None:
                    r0 = solve_state(ctx, M0, F, ctx.Wcount[ci], bc, x0, ctx.pend[ci])
                    ctx.l9 = l9_cost(ctx, r0) or False
                if ctx.l9:
                    M0 = M0 + ctx.l9.cost[:, None]
            r = solve_state(ctx, M0, F, ctx.Wcount[ci], bc, x0, ctx.pend[ci])
            V[(ci, st)], PI[(ci, st)], X[(ci, st)] = r["V"], r["pi"], r["x"]
            stats.append((ci, st, r["it"], r["conv"], r["resid"]))
    return {"V": V, "PI": PI, "X": X, "stats": stats}


# ===================================================================================================== the root call
def seen_from_log(ars, pa_log):
    by = {p.name: p for p in ars}
    v = [0, 0, 0]
    for x in pa_log or ():
        if x[0] in by:
            v[cls3(by[x[0]].kind)] += 1
    return tuple(v)


def tv(a, b):
    return 0.5 * float(np.abs(a - b).sum())


def odds_shift(p1, p0, floor=0.005):
    m = (p1 >= floor) | (p0 >= floor)
    if not m.any():
        return 0.0
    a = np.clip(p1[m], 1e-12, 1 - 1e-12)
    b_ = np.clip(p0[m], 1e-12, 1 - 1e-12)
    return float(np.abs(np.log(a / (1 - a)) - np.log(b_ / (1 - b_))).max())


class Root:
    def __init__(self, ctx, tab):
        self.ctx, self.tab = ctx, tab
        s = ctx.s
        b, k = s.balls, s.strikes
        self.ci = 3 * b + k
        self.seen = seen_from_log(ctx.ars, s.pa_log)
        self.key = project(list(self.seen), b + k, ctx.present, ctx.prior[self.ci])
        self.bc = belief(ctx.prior[self.ci], self.seen)
        self.w, self.rec, self.lean, self.pend = limits(ctx, s)
        t0 = time.perf_counter()
        self.reads_base = [r for r in ("matchup", "tag_approach") if self._has(r)]
        self.Pfull, self.Vt = fill_count(ctx, root_sit(s), root=True)
        self.Pdrop = {}
        for r in self.reads_base:
            self.Pdrop[r], _ = fill_count(ctx, root_sit(s, drop=(r,)))
        self.fill_ms = (time.perf_counter() - t0) * 1000
        self.items = FX.count_items(ctx, b, k) + FX.root_items(ctx)
        if (b, k) == (2, 2) and ctx.l9:
            self.items.append(ctx.l9)
        cap = self.pitch_cap_item()
        if cap is not None:
            self.items.append(cap)
        self.scales = {it.id: 1.0 for it in self.items}
        self.base_scale = {r: 1.0 for r in self.reads_base}
        self.x0 = tab["X"].get((self.ci, self.key))
        self.solves = 0

    def _has(self, r):
        s = self.ctx.s
        if r == "matchup":
            return bool(s.matchup)
        if r == "tag_approach":
            return bool(s.hitter_tags and s.hitter_tags.get("approach"))
        return False

    def pitch_cap_item(self):
        s, ctx = self.ctx.s, self.ctx
        if s.level not in ("hs", "travel"):
            return None
        w_ = min(1.0, max(0.0, (s.pitch_count - (s.pitch_cap - 20)) / 20))
        if w_ <= 0:
            return None
        P = self.Pfull.mean(axis=1)
        b, k = s.balls, s.strikes
        cont = P[:, 5] + (P[:, 0] + P[:, 1] if b < 3 else 0.0) + (P[:, 3] + P[:, 4] if k < 2 else 0.0)
        it = FX.Item("pitch_cap", "near his pitch limit: efficient pitches", "rule", None, ctx.A,
                     how="V1.3's pitch-cap term, unchanged")
        it.cost = 0.002 * ctx.rs * w_ * (1.0 + cont)
        return it

    def nextV(self, ci2, c):
        v = list(self.key)
        v[c] += 1
        return self.tab["V"][(ci2, tuple(v))]

    def P_at(self, base_scale):
        P = self.Pfull
        for r, a in base_scale.items():
            if a < 1.0:
                P = self.Pdrop[r] + a * (P - self.Pdrop[r])
        return P

    def solve(self, scales=None, base_scale=None, items=None):
        scales = self.scales if scales is None else scales
        base_scale = self.base_scale if base_scale is None else base_scale
        items = self.items if items is None else items
        P = apply_items(self.P_at(base_scale), items, scales)
        M0, F = build_M(self.ctx, self.ci, P, self.Vt, self.nextV)
        M0 = M0 + item_cost(items, self.ctx.A, scales)[:, None]
        self.solves += 1
        r = solve_state(self.ctx, M0, F, self.w, self.bc, self.x0, self.pend)
        r["M0"], r["F"], r["P"] = M0, F, P
        return r

    # ---------------------------------------------------------------- Drew's limits on Group 2 terms and on reads
    def enforce_group2(self):
        g2 = [it for it in self.items if it.group == 2 and it.active()]
        if not g2:
            return None, 1.0
        full = self.solve()
        for it in g2:
            def ok(a, it=it):
                sc = dict(self.scales)
                sc[it.id] = a
                r1 = self.solve(scales=sc)
                sc[it.id] = 0.0
                r0 = self.solve(scales=sc)
                return odds_shift(r1["pi"], r0["pi"]) <= math.log(G2_EACH) + 1e-9
            if not ok(1.0):
                lo, hi = 0.0, 1.0
                for _ in range(10):
                    mid = 0.5 * (lo + hi)
                    lo, hi = (mid, hi) if ok(mid) else (lo, mid)
                self.scales[it.id] = lo
        sc0 = dict(self.scales)
        for it in g2:
            sc0[it.id] = 0.0
        r0 = self.solve(scales=sc0)
        full = self.solve()
        if odds_shift(full["pi"], r0["pi"]) > math.log(G2_ALL) + 1e-9:
            base = {it.id: self.scales[it.id] for it in g2}

            def ok_all(bt):
                sc = dict(self.scales)
                for it in g2:
                    sc[it.id] = bt * base[it.id]
                return odds_shift(self.solve(scales=sc)["pi"], r0["pi"]) <= math.log(G2_ALL) + 1e-9
            lo, hi = 0.0, 1.0
            for _ in range(10):
                mid = 0.5 * (lo + hi)
                lo, hi = (mid, hi) if ok_all(mid) else (lo, mid)
            for it in g2:
                self.scales[it.id] = lo * base[it.id]
        return r0, None

    def reads(self):
        s = self.ctx.s
        out = []
        if (s.timing or {}).get("FB", 0.0) > 0:
            out.append("timing_FB")
        if (s.timing or {}).get("OS", 0.0) < 0:
            out.append("timing_OS")
        if s.crowding:
            out.append("crowding")
        if s.matchup:
            out.append("matchup")
        if s.hitter_tags and s.hitter_tags.get("path") in ("lift", "flat"):
            out.append("tag_path")
        if s.hitter_tags and s.hitter_tags.get("approach"):
            out.append("tag_approach")
        return out

    def enforce_taps(self):
        """one read moves the call mix at most 15 points and never makes a call 60%+ on its own (Drew, Dec 2)"""
        moved = {}
        for r in self.reads():
            ids = [it.id for it in self.items if it.read == r]
            has_base = r in self.reads_base

            def at(a):
                sc = dict(self.scales)
                bs = dict(self.base_scale)
                for i_ in ids:
                    sc[i_] = a * self.scales[i_]
                if has_base:
                    bs[r] = a * self.base_scale[r]
                return self.solve(scales=sc, base_scale=bs)["pi"]
            p0 = at(0.0)

            def ok(a):
                p1 = at(a)
                return tv(p1, p0) <= TAP_TV + 1e-9 and not (p1.max() >= TAP_TOP and p0.max() < TAP_TOP)
            if ok(1.0):
                moved[r] = 1.0
                continue
            lo, hi = 0.0, 1.0
            for _ in range(10):
                mid = 0.5 * (lo + hi)
                lo, hi = (mid, hi) if ok(mid) else (lo, mid)
            for i_ in ids:
                self.scales[i_] *= lo
            if has_base:
                self.base_scale[r] *= lo
            moved[r] = lo
        return moved


# ===================================================================================================== why line
def why_terms(ctx, root, r, a_pick, a_alt):
    """each term's share of (cost of the alt - cost of the pick), in runs, at the hitter's equilibrium response"""
    sg = r["sigma"]
    full_idx = np.nonzero(r["w"] > 0)[0]

    def costs(P, extra):
        M0, F = build_M(ctx, root.ci, P, root.Vt, root.nextV)
        M = M0 + extra[:, None]
        if F is not None:
            M = M + F * r["V"]
        return M @ sg_full(sg)

    S = ctx.S

    def sg_full(x):
        return x if len(x) == S else x
    P_all = apply_items(root.P_at(root.base_scale), root.items, root.scales)
    c_all = costs(P_all, item_cost(root.items, ctx.A, root.scales))
    gap_all = c_all[a_alt] - c_all[a_pick]
    terms = []
    for it in root.items:
        if root.scales.get(it.id, 1.0) == 0.0 or not it.active():
            continue
        sc = dict(root.scales)
        sc[it.id] = 0.0
        P0 = apply_items(root.P_at(root.base_scale), root.items, sc)
        c0 = costs(P0, item_cost(root.items, ctx.A, sc))
        d = gap_all - (c0[a_alt] - c0[a_pick])
        if abs(d) > 1e-6:
            terms.append(dict(id=it.id, label=it.label, source=it.source, group=it.group, effect_runs=round(float(d), 4),
                              how=it.how))
    for rr in root.reads_base:
        bs = dict(root.base_scale)
        bs[rr] = 0.0
        P0 = apply_items(root.P_at(bs), root.items, root.scales)
        c0 = costs(P0, item_cost(root.items, ctx.A, root.scales))
        d = gap_all - (c0[a_alt] - c0[a_pick])
        if abs(d) > 1e-6:
            lab = {"matchup": "what he did against these pitches earlier today",
                   "tag_approach": "his approach (aggressive / patient)"}[rr]
            terms.append(dict(id=rr, label=lab, source="data", group=1, effect_runs=round(float(d), 4),
                              how="V1.3's fitted term (kept)"))
    P_none = root.P_at({k: 0.0 for k in root.reads_base})
    c_none = costs(P_none, np.zeros(ctx.A))
    terms.append(dict(id="world_model", label="the outcome model for this count, pitch and spot", source="data",
                      group=None, effect_runs=round(float(c_none[a_alt] - c_none[a_pick]), 4),
                      how="V1.3 zone / shape / tunnel terms on V1.4's refit count rates"))
    terms.sort(key=lambda t: -abs(t["effect_runs"]))
    return terms


def plain_rule(rule, names):
    nm = ", ".join(n.lower() for n in names)
    return {"confidence": f"his trust in the {nm} is under the cutoff today",
            "not_landing": f"the {nm} isn't landing today",
            "shake_off": f"he shook off the {nm}",
            "lean_3_0": f"at 3-0 the {nm} needs clear evidence it's landing better than the fastball today",
            "no_chase_3_0_3_1": "no chase at 3-0 or 3-1",
            "exact_spot": "an exact spot only when it clearly beats the broad area"}.get(rule, rule)


# ===================================================================================================== call_v14
def call_v14(arsenal, situation, opts=None):
    """the V1.4 call (see the module docstring). opts: exclude (shake-offs, V1.3 form), sharp (override the level's
    sharpness prior), guards (default True: Group 2 and tap limits), internal (return working arrays too)"""
    opts = dict(opts or {})
    t0 = time.perf_counter()
    ctx = Ctx(list(arsenal), situation, opts)
    t1 = time.perf_counter()
    tab = solve_table(ctx)
    t2 = time.perf_counter()
    root = Root(ctx, tab)
    guards = opts.get("guards", True)
    g2_ref = None
    taps = {}
    if guards:
        g2_ref, _ = root.enforce_group2()
        taps = root.enforce_taps()
    r = root.solve()
    if guards:
        g2 = [it for it in root.items if it.group == 2 and it.active()]
        if g2:
            sc0 = dict(root.scales)
            for it in g2:
                sc0[it.id] = 0.0
            g2_ref = root.solve(scales=sc0)
    t3 = time.perf_counter()
    pi = r["pi"]
    order = np.argsort(-pi, kind="stable")
    ars = ctx.ars

    def call_of(a):
        return {"pitch": ars[a // CL.NT].name, "target": CL.TGT[a % CL.NT], "prob": round(float(pi[a]), 4)}
    mix = [call_of(a) for a in order if pi[a] >= 0.005]
    a_pick = int(order[0])
    a_alt = None
    for a in order[1:]:
        if pi[a] <= 0:
            break
        if a // CL.NT != a_pick // CL.NT or float(np.minimum(ctx.Wcall[a], ctx.Wcall[a_pick]).sum()) < 0.5:
            a_alt = int(a)
            break
    used = sorted({m["target"] for m in mix} | {CL.TGT[a_pick % CL.NT]} | ({CL.TGT[a_alt % CL.NT]} if a_alt is not None else set()))
    tier = lambda c: "low command" if c <= 2 else ("mid command" if c == 3 else "high command")
    ms = W.miss_sd()
    pk = ars[a_pick // CL.NT]
    sx, sz = ms.get(f"{W.MISS_SRC[ctx.level]}|{ {'FB':'FB','SI':'FB','FC':'FB','SL':'SL','CB':'CB','CH':'CH'}[pk.kind] }|{tier(pk.command)}", (9.0, 12.0))
    targets = {t: {"kind": CL.KIND[t], "label": CL.LABEL[t], "center_in": CL.center_in(t, ctx.s.same_side),
                   "size_in": [round(2 * sx, 1), round(2 * sz, 1)], "size_label": "inferred (+-1 SD of the fitted miss)"}
               for t in used}
    # limits record (the evidence limits as applied in the final solve)
    extra = {}
    for (i, rule), (lim, _sf) in (r.get("applied") or {}).items():
        if (rule == "not_landing" and lim > 0) or (rule == "lean_3_0" and lim < 1):
            extra.setdefault(rule, []).append(ars[i].name)
    root.rec = root.rec + sorted(extra.items())
    zeroed = []
    for rule, names in root.rec:
        if rule == "no_chase_3_0_3_1":
            calls = [f"{p.name}|{CL.TGT[t]}" for p in ars for t in CL.T_CHASE]
        else:
            calls = [f"{nm}|*" for nm in names if r["w"][[p.name for p in ars].index(nm) * CL.NT] == 0.0]
        if calls:
            zeroed.append({"rule": rule, "calls": calls})
    g2_odds = 1.0
    if g2_ref is not None:
        p1, p0 = min(max(pi[a_pick], 1e-12), 1 - 1e-12), min(max(g2_ref["pi"][a_pick], 1e-12), 1 - 1e-12)
        g2_odds = math.exp(abs(math.log(p1 / (1 - p1)) - math.log(p0 / (1 - p0))))
    # why
    terms = why_terms(ctx, root, r, a_pick, a_alt) if a_alt is not None else []
    # a rule decided it: the lowest-cost call overall is one a hard rule removed or limited
    M = r["M0"] + (r["F"] * r["V"] if r["F"] is not None else 0.0)
    C_all = M @ r["sigma"]
    C_all[r["P"].sum(axis=(1, 2)) <= 0] = np.inf               # calls with no outcomes (chase at 3-0 / 3-1)
    a_best = int(np.argmin(C_all))
    decided = None
    C_pick = C_all[a_pick]
    if r["w"][a_best] < 1.0 and a_best // CL.NT != a_pick // CL.NT and C_pick - C_all[a_best] > ctx.T:
        nm = ars[a_best // CL.NT].name
        for rule, names in root.rec:
            if rule != "no_chase_3_0_3_1" and nm in names:
                decided = rule
                break
    mixing = bool(pi[a_pick] < 0.6)
    line = why_line(ctx, root, a_pick, a_alt, pi, terms, mixing, decided)
    # beliefs
    land = {}
    fb = ctx.primary_fb
    for p in ars:
        t = today(p, ctx.s)
        if t is None:
            continue
        m, _ = beta_post(t[0], t[2], m_kind(ctx, p))
        land[p.name] = {"strike_rate_today": round(m, 3), "n_today": int(t[2]),
                        "sure_better_than_fb": (round(sure_beats(ctx, p, fb, ctx.s), 3) if fb is not None and p is not fb
                                                and cls3(p.kind) != 0 else None)}
    sg = r["sigma"]
    sit = {c: 0.0 for c in CLASS_NAMES}
    for kk, (nm, j) in enumerate(ctx.sits):
        p = next(x for x in ars if x.name == nm)
        sit[CLASS_NAMES[cls3(p.kind)]] += float(sg[kk])
    conv_all = all(x[3] for x in tab["stats"]) and r["conv"]
    resid = max([x[4] for x in tab["stats"]] + [r["resid"]])
    t4 = time.perf_counter()
    out = {
        "version": VERSION,
        "pick": call_of(a_pick),
        "alt": call_of(a_alt) if a_alt is not None else None,
        "mix": mix,
        "targets": targets,
        "why": {"line": line, "mixing": mixing, "decided_by_rule": decided,
                "terms": [{k: v for k, v in t.items() if k != "how"} | {"how": t.get("how", "")} for t in terms]},
        "limits": {"zeroed": zeroed, "group2_odds_on_pick": round(g2_odds, 4),
                   "evidence": {f"{ars[i].name}|{rule}": {"applied": round(lim, 4), "free_share": (round(sf, 4) if sf is not None else None)}
                                for (i, rule), (lim, sf) in (r.get("applied") or {}).items()},
                   "group2_scales": {it.id: round(root.scales[it.id], 4) for it in root.items if it.group == 2 and it.active()},
                   "tap_scales": {k: round(v, 4) for k, v in taps.items()}},
        "beliefs": {"landing": land, "hitter": {"sitting": {k: round(v, 4) for k, v in sit.items()},
                                                "sharpness_prior": round(ctx.sharp, 4)}},
        "diag": {"converged": bool(conv_all), "residual": float(resid), "fill_ms": round(ctx.t_fill * 1000, 2),
                 "solve_ms": round(ctx.t_solve * 1000, 2), "table_ms": round((t2 - t1) * 1000, 2),
                 "root_ms": round((t3 - t2) * 1000, 2), "call_ms": round((t4 - t0) * 1000, 2), "states": len(tab["stats"]),
                 "iters_max": max([x[2] for x in tab["stats"]] + [r["it"]]), "root_solves": root.solves},
    }
    if opts.get("internal"):
        out["_internal"] = {"ctx": ctx, "tab": tab, "root": root, "r": r}
    return out


def why_line(ctx, root, a_pick, a_alt, pi, terms, mixing, decided):
    ars = ctx.ars
    pk, tg = ars[a_pick // CL.NT].name, CL.LABEL[CL.TGT[a_pick % CL.NT]]
    head = f"{pk}, {tg}"
    reasons = []
    for t in terms:
        if t["effect_runs"] >= CITE_MIN and t["id"] != "world_model":
            tag = "" if t["source"] == "data" else (" (logic, unproven)" if t["source"] == "logic" else " (rule)")
            reasons.append(t["label"] + tag)
        if len(reasons) == 2:
            break
    if decided:
        names = next((n for r_, n in root.rec if r_ == decided), [])
        reasons.insert(0, plain_rule(decided, names) + " (rule)")
        reasons = reasons[:2]
    if not reasons and a_alt is None:
        gone = [(r_, n) for r_, n in root.rec if r_ in ("lean_3_0", "not_landing", "shake_off", "confidence")]
        if gone:
            reasons.append(plain_rule(*gone[0]) + " (rule)")
    if not reasons:
        wm = next((t for t in terms if t["id"] == "world_model"), None)
        if wm is not None and wm["effect_runs"] > 0:
            reasons.append("the fewest expected runs here")
    if mixing:
        others = [a for a in np.argsort(-pi) if a != a_pick and pi[a] >= 0.10][:2]
        mixs = ", ".join(f"{ars[a // CL.NT].name.lower()} {CL.LABEL[CL.TGT[a % CL.NT]]} {pi[a]:.0%}" for a in others)
        head = f"Mixing: {head} {pi[a_pick]:.0%}" + (f", {mixs}" if mixs else "")
        tail = "a pure call would let him sit on it"
        reasons = reasons[:1] + [tail]
    return head + (": " + ", and ".join(reasons) if reasons else "") + "."


# ===================================================================================================== V1.3-form views
def grid_dist(out, arsenal, situation):
    """the call mix on V1.3's grid targets (for the graded rows and V1.3's checks): [(share, name, kind, q)], each V1.4
    target split by its aim weights; chase_up / chase_down -> V1.3's 'chase'"""
    W_ = CL.target_weights(situation.same_side)
    kind = {p.name: p.kind for p in arsenal}
    acc = {}
    for m in out["mix_all"] if "mix_all" in out else out["mix"]:
        t = CL.TGT.index(m["target"])
        for g in range(CL.NG):
            w = W_[t, g]
            if w <= 0:
                continue
            q = "chase" if g >= CL.G_CHASE_UP else CL.GRID[g]
            key = (m["pitch"], kind[m["pitch"]], q)
            acc[key] = acc.get(key, 0.0) + m["prob"] * w
    tot = sum(acc.values())
    return sorted([(v / tot, nm, kd, q) for (nm, kd, q), v in acc.items()], key=lambda x: -x[0])


def full_mix(out_internal):
    """every call's probability (not rounded, no 0.005 floor) from an internal result"""
    r = out_internal["_internal"]["r"]
    ars = out_internal["_internal"]["ctx"].ars
    return [{"pitch": ars[a // CL.NT].name, "target": CL.TGT[a % CL.NT], "prob": float(r["pi"][a])}
            for a in range(len(r["pi"])) if r["pi"][a] > 0]
