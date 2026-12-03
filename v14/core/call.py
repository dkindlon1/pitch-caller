"""V1.4 core: call_v14(arsenal, situation, opts) -> the output contract (docs/SPEC_v14_output_contract.md).

Built beside V1.3 (engine.py is never edited; its outcome functions run from a private in-memory copy, v14.core.base).

The call, in order:
  1. outcomes, once per at-bat into flat arrays: P[count][call][sit][9 outcomes] from V1.3's outcome functions on the
     V1.4 world model (base.py / world.py), wild pitches by height x catcher (world.wp_model), each target as aim-point
     interpolation (calls.py: the miss is counted once). Terms that depend only on the count and today (landed so far,
     0-2 HBP) are applied in every count.
     Stage 2, hitter's counts (2-0 / 3-0 / 3-1, Drew's ruling 1): a strike is valued only as the pitcher landing it
     (hc_fix): each call's strike chance is his normal strike rate with that pitch in these counts (pitcher-controlled),
     moved by the target's location and by today's landing record; the hitter's swing at a strike comes from the solve
     (his sitting), not from the data's kind ratio, which carries hitters taking breaking balls because they expect a
     fastball. Damage on contact is unchanged.
     Today's soft evidence (landed so far, today's strike rate) is limited so one more pitch of evidence moves the call
     at most 15 points (evidence_scale).
  2. limits per count (Drew's hard rules as weights in [0, 1] inside the solve): shake-off, confidence band, not landing
     (hard, a smooth ramp from 50% to 80% sure, not slowed by the evidence step), no chase at 3-0 / 3-1, zone targets in
     the hitter's counts, exact spots only with a clear margin (they must still beat the broad area if his command is one
     grade worse than entered).
  3. the at-bat by backward induction over the 12 counts x what the hitter has seen (option b), each count game solved
     exactly (solver.py: Newton on the equilibrium).
  4. the root call at the real count with this pitch's Group 1 / Group 2 terms, then Drew's limits on reads: each
     Group 2 term <= 1.5x on any call's odds and all of them <= 2x; one read (tap) moves the mix <= 15 points and never
     makes a call 60%+ alone. Each is enforced by measuring the call with and without the term and shrinking it.
  5. the output: pick, alt, mix, targets, why (from the terms that made the pick beat the alt), limits, beliefs, diag.

job 6 (core 3), Drew's core fix, uncertainty-aware decisions:
  - the outcome model comes from a season-split fit (world.fitset: le2024 for the engine) with predictive rates, and the
    calibration layer estimated on 2024 (world.calibration): at most one monotone map per level x node (applied inside
    the outcome fill, as the last layer of the model) and the model-error variance per level x node;
  - every call's value carries its SE: the count x kind x node cells' variance (fit SE^2 + model error) propagated
    through the count table by the delta method (each state's value gradient over the 240 cells, holding the policy
    fixed; the continuation values carry their own gradients), plus his command's uncertainty (one grade, one
    between-pitcher SD: the cost change at command - 1, the old exact-spot margin's quantity);
  - inside the solve the pitcher's value for a call = expected runs + K_SE x SE (K_SE = 1, Drew's stated rule); the
    hitter and the state values use the mean. The SE is evaluated at the hitter's response in the mean game (one extra
    solve per state). Stage 2's separate exact-spot margin is deleted: an exact spot carries more miss uncertainty, so
    under mean + 1 SE it wins only when clearly better.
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

VERSION = "1.4.0-core3"
E = B.E
B.apply_v14_world()

# Hitter sharpness: a STATED PRIOR, one number per level (B6 could not identify it). Value = 1 / x run-scale units,
# picked by matching real usage by count (v14/core/sharpness_fit.py; not the graded rows). See REPORT_stage1.md.
SHARP = {lv: 1 / 0.1 for lv in ("mlb", "college", "college_d1", "college_d2", "college_d3", "hs", "travel")}
# (v14/core/results/sharpness.json: grid x = 0.1 ... 0.002; the usage loss is lowest at x = 0.1 at every level, the dull
# end of the grid, and nearly flat: real usage does not pin the hitter's sharpness in this engine either. G2 / G7 should.)
W0 = 6.0                    # prior weight of level usage in the hitter's belief, in pitches (stated prior, the spike's)
HUMILITY = 0.010            # the pitcher's humility term, x run scale (V1.3's base temperature; the stated prior)
# job 5, Part C: humility and sharpness fitted from real at-bats (the G7 replay, picked on 2024, confirmed once on 2025).
# Filled from v14/core/results/settings_fit.json when present; each value carries its source. Levels without a fit keep
# the stated priors above.
FITTED = {}


def _load_fitted():
    import json as _j
    import os as _o
    p = _o.path.join(_o.path.dirname(_o.path.abspath(__file__)), "results", "settings_fit.json")
    if _o.path.exists(p) and not _o.environ.get("V14_NO_FIT"):      # V14_NO_FIT=1: the stated priors (diagnostics)
        d = _j.load(open(p, encoding="utf-8"))
        for lv, v in d.get("levels", {}).items():
            FITTED[lv] = v


def humility_of(level):
    v = FITTED.get(level)
    return v["humility"] if v and v.get("humility") is not None else HUMILITY


def sharp_of(level):
    v = FITTED.get(level)
    return v["sharp"] if v and v.get("sharp") is not None else SHARP[level]


_load_fitted()
LOC_RATIO = 1.0 / 3.0       # target-within-pitch humility / pitch humility (V1.3's location / call window, 0.010 / 0.030)
K_LAND = 4.0                # today's strike-rate posterior: k pseudo-pitches at the expected rate (B1's k)
STEP = 0.15                 # Drew: one more pitch of evidence moves the call at most this much (soft effects only)
KAPPA_EV = 4 * STEP         # evidence-step limit, first order: a cost change d on a pitch moves its share by at most
#                             d / (4 T) (logit choice, share 1/2), so one pitch of evidence may change any call's cost by
#                             at most 4 x STEP x T. Measured per pitch and count (evidence_scale); checked by P7.
HC = ((2, 0), (3, 0), (3, 1))   # Drew's hitter's counts: a strike is the pitcher landing it (stage 1 ruling 1)
K_SE = 1.0                  # job 6, Drew's core fix: the pitcher's value = expected runs + K_SE x its SE (a stated rule)
EV_LIMIT = True             # the evidence-step limiter (Drew, Dec 2); job 6 item 2.5 tests it as a check (see REPORT_stage3)
KIND4 = {"FB": 0, "SI": 0, "FC": 0, "CB": 1, "SL": 2, "CH": 3}      # the outcome model's cells (world.KINDS4 order)
NODES5 = ("swing", "whiff", "foul", "cstrike", "hbp")
NCELL = 12 * 4 * 5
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
        hum = opts.get("humility")
        self.humility = humility_of(s.level) if hum is None else hum
        self.T = self.humility * self.rs
        sharp = opts.get("sharp")
        self.sharp = sharp_of(s.level) if sharp is None else sharp
        self.lam = self.sharp / self.rs
        use = W.usage_prior()
        src = W.USE_SRC[s.level]
        self.prior = [use[f"{src}|{b}-{k}"] for (b, k) in COUNTS]
        self.exclude = list(opts.get("exclude") or ())
        self.edge_share = np.zeros(self.A)
        self.ends = ends(s)
        self.t_fill = 0.0
        self.t_solve = 0.0
        # today's landing records (soft evidence) and the record the hard rules read (opts rule_landing: the property
        # test holds the hard rules at one record while the soft evidence moves; default: the same record)
        self.rec = [today(p, s) for p in ars]
        rl = opts.get("rule_landing")
        self.rule_land = s.landing_today if rl is None else rl
        self.hs = s.level in ("hs", "travel")
        self.prof = np.array([(W.logit(p.strike_rate) - W.logit(p.strike_ref))
                              if (p.strike_rate is not None and p.strike_ref is not None) else 0.0 for p in ars])
        self.hc_k = {}
        if self.hs:
            H = W.hc_strike()
            for (b, k) in HC:
                ck = f"{b}-{k}"
                kn = [W.ENGINE_KIND[p.kind] for p in ars]
                self.hc_k[(b, k)] = np.array([W.logit(H["group"][x]) - W.logit(H["cell"][ck][x]) for x in kn])[self.pidx]
        # job 5, Part B: the landing fix at every count. Outside Drew's HS hitter's-count rule (stage 2's cell -> his
        # normal rate over 2-0 / 3-0 / 3-1), the only kind move is removing the rare-pitch boost (world.rare_boost)
        rb = W.rare_boost(E, s.level)
        self.rare = {}
        for (b, k) in COUNTS:
            if self.hs and (b, k) in HC:
                continue
            self.rare[(b, k)] = np.array([rb[f"{b}-{k}"][W.ENGINE_KIND[p.kind]] for p in ars])[self.pidx]
        self.inzone = ~np.isin(self.tidx, CL.T_CHASE)
        self.no_hc_fix = bool(opts.get("no_hc_fix"))        # diagnostic only (the report's before / after)
        self.lo_full = bool(opts.get("lo_full"))            # stage 2's second full fill for the exact-spot margin
        self.caps = None
        self.fix_counts = opts.get("fix_counts", "all")     # "all" (job 5) or "hc" (stage 2's scope; diagnostic)
        # job 6: uncertainty-aware decisions
        # (V14_K_SE / V14_EV_LIMIT: diagnostics only, the sensitivity runs k = 0.5 / 2 and the limiter-off P7 test)
        import os as _os
        ks = opts.get("k_se", _os.environ.get("V14_K_SE"))
        self.k_se = K_SE if ks is None else float(ks)
        el = opts.get("ev_limit", _os.environ.get("V14_EV_LIMIT"))
        self.ev_limit = EV_LIMIT if el is None else (el not in ("0", 0, False, "false"))
        self.kind4_call = np.array([KIND4[ars[i].kind] for i in self.pidx], dtype=np.int64)
        self.var_cell = W.cell_var(s.level).reshape(NCELL)
        self.cmap = W.cal_map(s.level)
        kt = W.kind_term(s.level)                               # [4 kinds, 5 nodes]
        self.kterm = {n: kt[self.kind4_call, j][:, None] for j, n in enumerate(NODES5)} if np.abs(kt).max() > 0 else None
        self.G = {}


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


def fill_count(ctx, sc, root=False, lo=False, cap=False):
    """one count's outcomes: P [A, S, 9], Vt [A, S, 3] (run value per contact type), each V1.3 cell exactly once.
    lo: the same in-zone calls with every pitch's command one grade worse than entered (the exact-spot margin); chase
    calls are left empty"""
    t_0 = time.perf_counter()
    try:
        return _fill_count(ctx, sc, root, lo, cap)
    finally:
        ctx.t_fill += time.perf_counter() - t_0


def _fill_count(ctx, sc, root=False, lo=False, cap=False):
    ars, n, S = ctx.ars, ctx.n, ctx.S
    ctx.caps = caps = {} if cap else None
    if lo:
        ars = [replace(p, command=p.command - 1) for p in ars]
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
                if chase and ((b, k) in NO_CHASE or lo):
                    continue
                d = ("up" if g == CL.G_CHASE_UP else "down") if chase else None
                q = "chase" if chase else CL.GRID[g]
                E.CHASE_DIR[0] = d
                pre = pres[d]
                Vg[i, g] = [E.in_play_value_typed(c, p, q, sc) for c in ("weak", "solid", "hard")]
                for kk, (nm, j) in enumerate(ctx.sits):
                    if cap:
                        E._CAP[0] = []
                    o = E.outcome_probs(p, q, sc, ars, sit=("pure", nm, j), _pre=pre)
                    if cap:
                        caps[(i, g, kk)] = E._CAP[0]
                        E._CAP[0] = None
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
        E._CAP[0] = None
    Pc = np.einsum("tg,igsk->itsk", ctx.Wt, Pg).reshape(ctx.A, S, 9)
    num = np.einsum("tg,igsk,igk->itsk", ctx.Wt, Pg[..., 6:9], Vg).reshape(ctx.A, S, 3)
    Vt = np.where(Pc[..., 6:9] > 1e-15, num / np.maximum(Pc[..., 6:9], 1e-300), 0.0)
    if root:
        ctx.edge_share = (np.einsum("tg,ig->it", ctx.Wt, edge)).reshape(ctx.A)
    return cal_apply(ctx, Pc), Vt


def node_probs(P):
    """the stack's node chances of P [..., 9]: swing, whiff | swing, foul | contact, called strike | take, HBP | ball"""
    t = P.sum(axis=-1)
    sw = P[..., 4:9].sum(axis=-1)
    tk = P[..., 0:4].sum(axis=-1)
    ct = P[..., 5:9].sum(axis=-1)
    bh = P[..., 0:3].sum(axis=-1)
    e = 1e-300
    return (sw / np.maximum(t, e), P[..., 4] / np.maximum(sw, e), P[..., 5] / np.maximum(ct, e),
            P[..., 3] / np.maximum(tk, e), P[..., 2] / np.maximum(bh, e))


def cal_apply(ctx, P):
    """job 6, the outcome model's last layer: the calibration layer's monotone map per node (logit -> a + b logit), used
    only where the 2024 check showed the model still miscalibrated (v14/calib.py); else identity. (The kind term before
    it is off: world.kind_term, a diagnostic only.)"""
    live = P.sum(axis=-1) > 0
    if ctx.kterm is not None:
        P = np.where(live[..., None], FX.apply(P, ctx.kterm), P)
    if not ctx.cmap:
        return P
    nps = dict(zip(NODES5, node_probs(P)))
    sh = {}
    for n, (a, b) in ctx.cmap.items():
        z = logit_arr(nps[n])
        sh[n] = a + (b - 1.0) * z
    out = FX.apply(P, sh)
    return np.where(live[..., None], out, P)


def lo_from_cap(ctx, sc, caps, P):
    """job 5 (speed): the outcomes at one grade worse command, rebuilt from the normal fill instead of a second full fill
    (job 6: the command part of each call's SE, chase calls included). V1.3's outcome is a mixture over four landing bands (heart / edge / off / non-competitive); command
    enters it only through the band shares (landing) and the command-whiff term (cmd_whiff x (command - 3) on whiff |
    swing). So each in-zone call is re-mixed with the band shares at command - 1 and the whiff term moved by one grade,
    then V1.4's wild-pitch rate is re-applied at the new height spread, exactly as the full fill does. Chase calls are left
    empty (as before; the margin never reads them). Returns P_lo - P."""
    t_0 = time.perf_counter()
    ars, n, S = ctx.ars, ctx.n, ctx.S
    cmdw = E.LEVEL[sc.level].get("cmd_whiff", 0.0)
    Pg = np.zeros((n, CL.NG, S, 9))
    runners = any(sc.bases)
    for i, p in enumerate(ars):
        plo = replace(p, command=p.command - 1)
        for g in range(CL.NG):
            chase = g >= CL.G_CHASE_UP
            if (i, g, 0) not in caps:                  # not filled (chase at 3-0 / 3-1)
                continue
            q = "chase" if chase else CL.GRID[g]
            E.CHASE_DIR[0] = ("up" if g == CL.G_CHASE_UP else "down") if chase else None
            land = E.landing(plo, q, sc)
            for kk in range(S):
                rec = caps[(i, g, kk)]
                o = np.zeros(9)
                for (z, _pz, Sv, Cv, Wv, Fv, h2, w2, s2, hb, wp) in rec[:-1]:
                    pz = land[z]
                    if cmdw:
                        Wv = 1.0 / (1.0 + (1.0 - Wv) / Wv * math.exp(-cmdw)) if 0.0 < Wv < 1.0 else Wv
                    take = 1.0 - Sv
                    ball_p = pz * take * (1.0 - Cv)
                    if hb is not None:
                        o[2] += ball_p * hb
                        ball_p *= (1.0 - hb)
                    if wp is not None:
                        o[1] += ball_p * wp
                        ball_p *= (1.0 - wp)
                    o[0] += ball_p
                    o[3] += pz * take * Cv
                    o[4] += pz * Sv * Wv
                    o[5] += pz * Sv * (1.0 - Wv) * Fv
                    c = pz * Sv * (1.0 - Wv) * (1.0 - Fv)
                    o[6] += c * w2
                    o[7] += c * s2
                    o[8] += c * h2
                pv = rec[-1][1]
                if pv is not None:
                    mb, mh, mc, mw, mf, mi = pv
                    o *= np.array([mb, mb, mh, mc, mw, mf, mi, mi, mi])
                    o /= o.sum()
                Pg[i, g, kk] = o
            bm = Pg[i, g, :, 0] + Pg[i, g, :, 1]
            if runners:
                wt = wp_rate(ctx, plo, q, sc)
                wpn = np.minimum(0.9 * bm, wt * bm / max(bm.mean(), 1e-12))
            else:
                wpn = np.zeros(S)
            Pg[i, g, :, 1] = wpn
            Pg[i, g, :, 0] = bm - wpn
    E.CHASE_DIR[0] = None
    Pc = cal_apply(ctx, np.einsum("tg,igsk->itsk", ctx.Wt, Pg).reshape(ctx.A, S, 9))
    ctx.t_fill += time.perf_counter() - t_0
    live = P.sum(axis=-1) > 0
    return np.where(live[..., None], Pc - P, 0.0)


def dP_lo(ctx, sc, P):
    """the exact-spot margin's outcome change at one grade worse command: rebuilt from the fill's bands (default), or
    stage 2's second full fill (opts lo_full: the before / after check)"""
    if ctx.lo_full:
        Plo = fill_count(ctx, sc, lo=True)[0]
        return np.where((Plo.sum(axis=-1) > 0)[..., None], Plo - P, 0.0)
    return lo_from_cap(ctx, sc, ctx.caps, P)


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


def not_landing(ctx, p, s):
    """the not-landing block (Drew's hard rule; stage 1 ruling 2): (ramp, sure). sure = Pr[today's strike rate is under
    his expected rate by LAND_BLOCK_EST or more] (Beta posterior, K_LAND pseudo-pitches at his expected rate); ramp is
    smooth from 50% sure (0) to 80% sure (1, fully blocked). Not slowed by the evidence step. None without a record."""
    rec = (ctx.rule_land or {}).get(p.name)
    if rec is None:
        return None
    st, ex, n = (float(x) for x in E.landing_triple(p, rec))
    if n <= 0:
        return None
    r0 = ex / n if ex else m_kind(ctx, p)
    thr = r0 + E.pol(s.level, "LAND_BLOCK_EST")
    m, v = beta_post(st, n, r0)
    pb = E.geo_ncdf((thr - m) / math.sqrt(v))
    return smoothstep((pb - 0.5) / 0.3), pb


def limits(ctx, sc):
    """w [A] in [0, 1] and the record of what each hard rule did"""
    ars = ctx.ars
    b, k = sc.balls, sc.strikes
    rec = []
    wp = [E.band_weight(p, sc) for p in ars]
    if max(wp) == 0.0:
        best = max(range(ctx.n), key=lambda i: (ars[i].conf, -i))
        wp = [1.0 if i == best else 0.0 for i in range(ctx.n)]
    if min(wp) < 1.0:
        rec.append(("confidence", [ars[i].name for i in range(ctx.n) if wp[i] < 1.0]))
    nl = {}
    if ctx.rule_land and E.land_block_count(sc):           # behind in the count or 0-0 (V1.3 scope, Drew)
        blocked = []
        for i, p in enumerate(ars):
            x = not_landing(ctx, p, sc)
            if x is None or E.comeback(p, sc) or wp[i] <= 0:
                continue
            nl[p.name] = {"sure_not_landing": round(x[1], 4), "blocked": round(x[0], 4)}
            if x[0] > 0:
                keep = [wp[j] * (1.0 - x[0]) if j == i else wp[j] for j in range(ctx.n)]
                if max(keep) > 0.0:                         # never block the last allowed pitch
                    wp = keep
                    blocked.append(p.name)
        if blocked:
            rec.append(("not_landing", blocked))
    ex = E.shaken_names(ctx.exclude)
    if ex:
        nw = [0.0 if p.name in ex else wp[i] for i, p in enumerate(ars)]
        if max(nw) > 0.0:
            wp = nw
            rec.append(("shake_off", sorted(ex)))
    w = np.repeat(np.array(wp, float), CL.NT)
    if (b, k) in NO_CHASE:
        for t in CL.T_CHASE:
            w[ctx.tidx == t] = 0.0
        rec.append(("no_chase_3_0_3_1", ["chase"]))
    if (b, k) in HC:                                        # Drew: in the hitter's counts the target is the zone
        for t in CL.T_EXACT + CL.T_CHASE:
            w[ctx.tidx == t] = 0.0
        rec.append(("zone_hc", ["exact spots", "chase"]))
    return w, rec, nl


# ===================================================================================================== hitter's counts
def today_shift(ctx, i, st_eff):
    """today's strike-rate news on pitch i, logit: posterior mean (K_LAND pseudo-pitches at his expected rate on those
    calls) vs that expected rate"""
    t = ctx.rec[i]
    if t is None or t[2] <= 0:
        return 0.0
    st, ex, n = t
    r0 = ex / n if ex else m_kind(ctx, ctx.ars[i])
    m, _ = beta_post(st if st_eff is None else st_eff, n, r0)
    return W.logit(m) - W.logit(r0)


KEEP_CS = ("front_back_door",)     # Group 1 called-strike effects measured with the pitcher controlled (S9)


def logit_arr(p):
    p = np.clip(p, 1e-9, 1 - 1e-9)
    return np.log(p / (1 - p))


def strike_of(P):
    return 1.0 - P[..., 0] - P[..., 1] - P[..., 2]


def hc_land(ctx, bk, Sm, eff, a_today=1.0, dz_keep=None):
    """each call's landing-based strike chance in a hitter's count: logit = the model's own strike rate for this pitch at
    this target (location, his command; pitcher-controlled) + [HS] the move from the count cell to his normal rate with
    that kind over the hitter's counts (V1.4 model C) + his learned profile (strike_rate vs strike_ref, when served) +
    today's news (evidence-limited)"""
    z = np.log(np.clip(Sm, 1e-9, 1 - 1e-9) / np.clip(1 - Sm, 1e-9, 1))
    if ctx.hs and bk in HC:
        z = z + ctx.hc_k[bk]
    else:
        z = z + ctx.rare[bk]
    tdy = np.array([today_shift(ctx, i, (eff or {}).get(i)) for i in range(ctx.n)])
    z = z + (ctx.prof + a_today * tdy)[ctx.pidx]
    if dz_keep is not None:
        z = z + dz_keep
    return 1.0 / (1.0 + np.exp(-z))


def hc_fix(ctx, bk, P, Sm, eff, a_today=1.0, dz_keep=None):
    """stage 2, hitter's counts: value a strike only as the pitcher landing it. Each call's strike total (anything but a
    ball or HBP) becomes its landing-based chance (hc_land), whatever the hitter does: the take-driven called-strike
    credit (hitters taking a breaking ball because they expect a fastball) no longer adds strikes. A called strike is
    the landed strike he didn't swing at. His swings, damage on contact and balls in play stay as the solve has them;
    balls take the rest."""
    if ctx.no_hc_fix or (bk not in HC and ctx.fix_counts == "hc"):
        return P
    P = P.copy()
    St = hc_land(ctx, bk, Sm, eff, a_today, dz_keep)[:, None]
    if bk not in HC:
        # job 5, Part B: every count. Chase calls keep the model's own strike chance (a chase pitch is aimed out of the
        # zone: landing it well today is not a strike); only the in-zone calls are re-based on landing
        S0 = strike_of(P)
        St = np.where(ctx.inzone[:, None], St, S0)
    sw = P[..., 4:9].sum(axis=-1)
    cs = np.clip(St - sw, 0.0, 1.0 - sw)
    bl = 1.0 - sw - cs
    old = P[..., 0] + P[..., 1] + P[..., 2]
    live = P.sum(axis=-1) > 0                              # calls with no outcomes (chase at 3-0 / 3-1) stay empty
    f = np.where(old > 1e-15, bl / np.maximum(old, 1e-15), 0.0)
    for j in (0, 1, 2):
        P[..., j] = np.where(live, P[..., j] * f, 0.0)
    P[..., 0] = np.where(live & (old <= 1e-15), bl, P[..., 0])
    P[..., 3] = np.where(live, cs, 0.0)
    return P


# ===================================================================================================== evidence step
def evidence_scale(ctx, ci, Praw, Sm, nextV, w):
    """Drew (Dec 2, 18:11): one more pitch of evidence moves the call at most STEP. Today's soft evidence on pitch i
    (landed so far; today's strike rate in the hitter's counts) enters at an effective strike count
    s0 + lam (strikes - s0), s0 = his expected strikes on those pitches. lam = min(1, KAPPA_EV T / d), d = the largest
    change in any of the pitch's allowed calls' cost (any hitter sit) from one strike more or less: a uniform slope, so
    the same limit holds at every step of a ladder. Hard rules are not limited (not landing reads the raw record)."""
    b, k = COUNTS[ci]
    eff, lam = {}, {}
    idx = [i for i in range(ctx.n) if ctx.rec[i] is not None and ctx.rec[i][2] > 0]
    if not idx:
        return eff, lam

    def Pof(e):
        P = apply_items(Praw, FX.count_items(ctx, b, k, e))
        return hc_fix(ctx, (b, k), P, Sm, e)

    def Mof(P):
        M0, F = build_M(ctx, ci, P, ctx.Vtt[ci], nextV)
        if F is not None:
            M0 = M0 + F * float(np.median(M0[w > 0]))
        return M0
    st0 = {i: ctx.rec[i][0] for i in idx}
    for i in idx:
        sl = slice(i * CL.NT, (i + 1) * CL.NT)
        ok = w[sl] > 0
        if not ok.any():
            eff[i], lam[i] = st0[i], 1.0
            continue
        s0 = ctx.rec[i][1] if ctx.rec[i][1] else ctx.rec[i][2] * m_kind(ctx, ctx.ars[i])
        # job 5: the slope is measured around his EXPECTED strikes s0 (one more / one fewer) and as the average slope out
        # to none landed and to all landed, never around today's record: lam is then the same at every step of a
        # ladder, so each extra strike moves the effective count by exactly lam (stage 2 measured it at the record; with
        # Part B's strike fix at every count the slope is no longer uniform and lam flipped between steps, P7)
        nt = float(ctx.rec[i][2])
        e = dict(st0)
        e[i] = s0
        M_s0 = Mof(Pof(e))[sl][ok]
        d = 0.0
        for x in (s0 + 1.0, s0 - 1.0, 0.0, nt):
            if abs(x - s0) < 1e-9:
                continue
            e = dict(st0)
            e[i] = x
            d = max(d, float(np.abs(Mof(Pof(e))[sl][ok] - M_s0).max()) / max(1.0, abs(x - s0)))
        L = 1.0 if d <= 0 else min(1.0, KAPPA_EV * ctx.T / d)
        eff[i], lam[i] = s0 + L * (st0[i] - s0), L
    return eff, lam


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


def build_M(ctx, ci, P, Vt, nextV, linear=False):
    """the cost of each call against each hitter sit; linear in P (every term is an outcome chance x a value), so it
    also maps an outcome difference to a cost difference (linear=True only documents that use)"""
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


def solve_state(ctx, M0, F, w, bc, x0=None, unc=None):
    t_0 = time.perf_counter()
    try:
        return _solve_state(ctx, M0, F, w, bc, x0, unc)
    finally:
        ctx.t_solve += time.perf_counter() - t_0


def _solve_state(ctx, M0, F, w, bc, x0=None, unc=None):
    """job 6: the count game with the pitcher's cautious value. First the mean game (his value = expected runs), whose
    hitter response sets each call's SE (unc.se); then the game he actually plays, choosing on expected runs + K_SE x SE
    (the hitter and V on the mean). Without uncertainty (K_SE = 0 or no unc) it is the mean game. Stage 2's exact-spot
    margin pass is gone: the command part of the SE prices an exact spot's extra miss risk inside the same objective."""
    r1 = SV.solve(M0, F, w, ctx.cls_call, bc, ctx.lam, ctx.T, x0, ctx.pidx, ctx.T * LOC_RATIO)
    r1["w"], r1["se"], r1["pen"], r1["passes"] = w, None, None, 1
    if unc is None or ctx.k_se == 0.0:
        return r1
    se, parts = unc.se(r1["sigma"], r1["V"], r1["pi"])
    pen = ctx.k_se * se
    r2 = SV.solve(M0, F, w, ctx.cls_call, bc, ctx.lam, ctx.T, r1["x"], ctx.pidx, ctx.T * LOC_RATIO, pen=pen)
    r2["it"] += r1["it"]
    r2["conv"] = r2["conv"] and r1["conv"]
    r2["w"], r2["se"], r2["se_parts"], r2["pen"], r2["passes"] = w, se, parts, pen, 2
    r2["pi_mean_game"] = r1["pi"]
    return r2


def node_dP(P, eps=1e-4):
    """dP / d(node logit) for each of the 5 stack nodes, every call and hitter sit (the model's cells move by node)"""
    return [(FX.apply(P, {n: eps}) - P) / eps for n in NODES5]


class Unc:
    """one count state's value uncertainty (delta method). A call's cost C_a = sum_s sigma_s M[a, s] depends on the
    model's count x kind x node cells directly (its own count and kind, through P) and through the values of the counts
    it can lead to (each with its own gradient, held at their policies). Gradients are over the 240 cells; the variance
    of each cell is world.cell_var. The command part: |cost change at command - 1| (one grade = one between-pitcher SD),
    local to the call."""

    def __init__(self, ctx, ci, P, Vt, nextV, nextG, dPlo):
        b, k = COUNTS[ci]
        self.ctx, self.ci, self.P, self.k2 = ctx, ci, P, (k == 2)
        A = ctx.A
        self.dM = [build_M(ctx, ci, d, Vt, nextV, linear=True) for d in node_dP(P)]
        self.Gb = np.zeros((A, NCELL))
        self.Gs = np.zeros((A, NCELL))
        for c in ctx.present:
            m = ctx.cls_call == c
            if b + 1 < 4:
                self.Gb[m] = nextG(3 * (b + 1) + k, c)
            if k + 1 < 3:
                self.Gs[m] = nextG(3 * b + k + 1, c)
        self.cell0 = (ci * 4 + ctx.kind4_call) * 5
        self.dlo = None if dPlo is None else build_M(ctx, ci, dPlo, Vt, nextV, linear=True)
        self.ar = np.arange(A)

    def grads(self, sg, V, pi):
        """g [A, 240] (each call's cost gradient), gV [240] (the state value's gradient at policy pi)"""
        Pb = np.einsum("asj,s->aj", self.P, sg)
        cs = Pb[:, 3] + Pb[:, 4] + (0.0 if self.k2 else Pb[:, 5])
        g = (Pb[:, 0] + Pb[:, 1])[:, None] * self.Gb + cs[:, None] * self.Gs
        for j, (dM0, dF) in enumerate(self.dM):
            dm = dM0 if dF is None else dM0 + dF * V
            g[self.ar, self.cell0 + j] += dm @ sg
        if self.k2:                                     # a foul repeats the count: V's own gradient, closed form
            fpi = float(pi @ Pb[:, 5])
            gself = (pi @ g) / max(1e-9, 1.0 - fpi)
            g = g + Pb[:, 5][:, None] * gself
            return g, gself
        return g, pi @ g

    def se(self, sg, V, pi):
        g, _ = self.grads(sg, V, pi)
        se_m = np.sqrt((g * g) @ self.ctx.var_cell)
        if self.dlo is not None:
            dM0, dF = self.dlo
            se_c = np.abs((dM0 if dF is None else dM0 + dF * V) @ sg)
        else:
            se_c = np.zeros_like(se_m)
        return np.sqrt(se_m ** 2 + se_c ** 2), {"model": se_m, "command": se_c}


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
    ctx.Wcount, ctx.lim_rec, ctx.nl = [], [], []
    ctx.Praw, ctx.Sm, ctx.dPlo, ctx.Vtt = [], [], [], []
    ctx.Pt, ctx.eff, ctx.lam_ev = [None] * 12, [None] * 12, [None] * 12
    G = ctx.G
    use_unc = ctx.k_se != 0.0
    for ci, (b, k) in enumerate(COUNTS):
        sc = table_sit(ctx.s, b, k)
        w, rec, nl = limits(ctx, sc)
        ctx.Wcount.append(w)
        ctx.lim_rec.append(rec)
        ctx.nl.append(nl)
        P, Vt = fill_count(ctx, sc, cap=use_unc and not ctx.lo_full)
        ctx.Praw.append(P)
        ctx.Vtt.append(Vt)
        ctx.Sm.append(strike_of(P).mean(axis=1))
        ctx.dPlo.append(dP_lo(ctx, sc, P) if use_unc else None)
    ctx.l9 = None
    for ci in ORDER:
        b, k = COUNTS[ci]
        k0 = project([0, 0, 0], b + k, ctx.present, ctx.prior[ci])

        def nextV0(ci2, c, st=k0):
            v = list(st)
            v[c] += 1
            return V[(ci2, tuple(v))]
        if ctx.ev_limit:
            eff, lam = evidence_scale(ctx, ci, ctx.Praw[ci], ctx.Sm[ci], nextV0, ctx.Wcount[ci])
        else:
            eff, lam = {}, {}
        ctx.eff[ci], ctx.lam_ev[ci] = eff, lam
        ctx.Pt[ci] = hc_fix(ctx, (b, k), apply_items(ctx.Praw[ci], FX.count_items(ctx, b, k, eff)), ctx.Sm[ci], eff)
        for st in compositions(b + k, ctx.present):
            def nextV(ci2, c, st=st):
                v = list(st)
                v[c] += 1
                return V[(ci2, tuple(v))]

            def nextG(ci2, c, st=st):
                v = list(st)
                v[c] += 1
                return G[(ci2, tuple(v))]
            M0, F = build_M(ctx, ci, ctx.Pt[ci], ctx.Vtt[ci], nextV)
            unc = Unc(ctx, ci, ctx.Pt[ci], ctx.Vtt[ci], nextV, nextG, ctx.dPlo[ci]) if use_unc else None
            bc = belief(ctx.prior[ci], st)
            x0 = (warm or {}).get((ci, st))
            if (b, k) == (2, 2):
                if ctx.l9 is None:
                    r0 = solve_state(ctx, M0, F, ctx.Wcount[ci], bc, x0, unc)
                    ctx.l9 = l9_cost(ctx, r0) or False
                if ctx.l9:
                    M0 = M0 + ctx.l9.cost[:, None]
            r = solve_state(ctx, M0, F, ctx.Wcount[ci], bc, x0, unc)
            V[(ci, st)], PI[(ci, st)], X[(ci, st)] = r["V"], r["pi"], r["x"]
            G[(ci, st)] = unc.grads(r["sigma"], r["V"], r["pi"])[1] if unc is not None else np.zeros(NCELL)
            stats.append((ci, st, r["it"], r["conv"], r["resid"]))
    return {"V": V, "PI": PI, "X": X, "G": G, "stats": stats}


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
        self.w, self.rec, self.nl = limits(ctx, s)
        t0 = time.perf_counter()
        self.reads_base = [r for r in ("matchup", "tag_approach") if self._has(r)]
        use_unc = ctx.k_se != 0.0
        self.Pfull, self.Vt = fill_count(ctx, root_sit(s), root=True, cap=use_unc and not ctx.lo_full)
        self.Sm = strike_of(self.Pfull).mean(axis=1)
        self.dPlo = dP_lo(ctx, root_sit(s), self.Pfull) if use_unc else None
        self.Pdrop = {}
        for r in self.reads_base:
            self.Pdrop[r], _ = fill_count(ctx, root_sit(s, drop=(r,)))
        self.fill_ms = (time.perf_counter() - t0) * 1000
        self.eff = ctx.eff[self.ci]
        self.items = FX.count_items(ctx, b, k, self.eff) + FX.root_items(ctx)
        if (b, k) == (2, 2) and ctx.l9:
            self.items.append(ctx.l9)
        cap = self.pitch_cap_item()
        if cap is not None:
            self.items.append(cap)
        self.scales = {it.id: 1.0 for it in self.items}
        self.hc_today = (ctx.fix_counts == "all" or (b, k) in HC) and any(t is not None and t[2] > 0 for t in ctx.rec)
        if self.hc_today:
            self.scales["land_hc_today"] = 1.0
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

    def nextG(self, ci2, c):
        v = list(self.key)
        v[c] += 1
        return self.tab["G"][(ci2, tuple(v))]

    def P_at(self, base_scale):
        P = self.Pfull
        for r, a in base_scale.items():
            if a < 1.0:
                P = self.Pdrop[r] + a * (P - self.Pdrop[r])
        return P

    def finish(self, P, scales):
        """the landing fix on the root's outcomes (today's part scaled like a term, for the why line). Proven
        called-strike effects (Group 1, KEEP_CS: front / back door) stay intact: their move of each call's strike chance
        is carried into the landing-based strike chance instead of being overwritten by it"""
        dz = None
        keep = [it for it in self.items if it.id in KEEP_CS and it.group == 1]
        if keep:
            Sk = strike_of(apply_items(self.P_at(self.base_scale), keep, scales)).mean(axis=1)
            dz = logit_arr(Sk) - logit_arr(self.Sm)
        return hc_fix(self.ctx, (self.ctx.s.balls, self.ctx.s.strikes), P, self.Sm, self.eff,
                      a_today=scales.get("land_hc_today", 1.0), dz_keep=dz)

    def solve(self, scales=None, base_scale=None, items=None):
        scales = self.scales if scales is None else scales
        base_scale = self.base_scale if base_scale is None else base_scale
        items = self.items if items is None else items
        P = self.finish(apply_items(self.P_at(base_scale), items, scales), scales)
        M0, F = build_M(self.ctx, self.ci, P, self.Vt, self.nextV)
        M0 = M0 + item_cost(items, self.ctx.A, scales)[:, None]
        self.solves += 1
        unc = Unc(self.ctx, self.ci, P, self.Vt, self.nextV, self.nextG, self.dPlo) if self.ctx.k_se != 0.0 else None
        r = solve_state(self.ctx, M0, F, self.w, self.bc, self.x0, unc)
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
    P_all = root.finish(apply_items(root.P_at(root.base_scale), root.items, root.scales), root.scales)
    c_all = costs(P_all, item_cost(root.items, ctx.A, root.scales))
    gap_all = c_all[a_alt] - c_all[a_pick]
    terms = []
    for it in root.items:
        if root.scales.get(it.id, 1.0) == 0.0 or not it.active():
            continue
        sc = dict(root.scales)
        sc[it.id] = 0.0
        P0 = root.finish(apply_items(root.P_at(root.base_scale), root.items, sc), sc)
        c0 = costs(P0, item_cost(root.items, ctx.A, sc))
        d = gap_all - (c0[a_alt] - c0[a_pick])
        if abs(d) > 1e-6:
            terms.append(dict(id=it.id, label=it.label, source=it.source, group=it.group, effect_runs=round(float(d), 4),
                              how=it.how))
    if root.hc_today:
        sc = dict(root.scales)
        sc["land_hc_today"] = 0.0
        P0 = root.finish(apply_items(root.P_at(root.base_scale), root.items, sc), sc)
        c0 = costs(P0, item_cost(root.items, ctx.A, sc))
        d = gap_all - (c0[a_alt] - c0[a_pick])
        if abs(d) > 1e-6:
            terms.append(dict(id="land_hc_today", label="which pitch is landing for strikes today", source="data",
                              group=1, effect_runs=round(float(d), 4),
                              how="today's strike rate (Beta posterior), evidence-limited; hitter's counts"))
    for rr in root.reads_base:
        bs = dict(root.base_scale)
        bs[rr] = 0.0
        P0 = root.finish(apply_items(root.P_at(bs), root.items, root.scales), root.scales)
        c0 = costs(P0, item_cost(root.items, ctx.A, root.scales))
        d = gap_all - (c0[a_alt] - c0[a_pick])
        if abs(d) > 1e-6:
            lab = {"matchup": "what he did against these pitches earlier today",
                   "tag_approach": "his approach (aggressive / patient)"}[rr]
            terms.append(dict(id=rr, label=lab, source="data", group=1, effect_runs=round(float(d), 4),
                              how="V1.3's fitted term (kept)"))
    if r.get("pen") is not None:                       # job 6: how sure the model is of each call (K_SE x SE)
        d = float(r["pen"][a_alt] - r["pen"][a_pick])
        if abs(d) > 1e-6:
            terms.append(dict(id="caution", label="the model is surer of this call", source="rule", group=None,
                              effect_runs=round(d, 4),
                              how=f"value = expected runs + {ctx.k_se:g} x its SE (Drew's rule, Dec 2); SE from the "
                                  "outcome model's cells (fit SE + model error) and his command"))
    sc0 = {k: 0.0 for k in root.scales}
    P_none = root.finish(root.P_at({k: 0.0 for k in root.reads_base}), sc0)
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
            "no_chase_3_0_3_1": "no chase at 3-0 or 3-1",
            "zone_hc": "in a hitter's count the target is the zone"}.get(rule, rule)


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
    zeroed = []
    for rule, names in root.rec:
        if rule == "no_chase_3_0_3_1":
            calls = [f"{p.name}|{CL.TGT[t]}" for p in ars for t in CL.T_CHASE]
        elif rule == "zone_hc":
            calls = [f"{p.name}|{CL.TGT[t]}" for p in ars for t in CL.T_EXACT + CL.T_CHASE]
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
            if rule not in ("no_chase_3_0_3_1", "zone_hc") and nm in names:
                decided = rule
                break
    mixing = bool(pi[a_pick] < 0.6)
    line = why_line(ctx, root, a_pick, a_alt, pi, terms, mixing, decided)
    # beliefs
    land = {}
    fb = ctx.primary_fb
    bk = (ctx.s.balls, ctx.s.strikes)
    S_hc = hc_land(ctx, bk, root.Sm, root.eff) if bk in HC else None
    for i, p in enumerate(ars):
        t = ctx.rec[i]
        d = {}
        if t is not None and t[2] > 0:
            r0 = t[1] / t[2] if t[1] else m_kind(ctx, p)
            m, v = beta_post(t[0], t[2], r0)
            d = {"strike_rate_today": round(m, 3), "sd": round(math.sqrt(v), 3), "expected": round(r0, 3),
                 "n_today": int(t[2]), "evidence_scale": round((ctx.lam_ev[root.ci] or {}).get(i, 1.0), 3),
                 "sure_better_than_fb": (round(sure_beats(ctx, p, fb, ctx.s), 3) if fb is not None and p is not fb
                                         and cls3(p.kind) != 0 else None)}
            if p.name in root.nl:
                d["sure_not_landing"] = root.nl[p.name]["sure_not_landing"]
        if S_hc is not None:
            d["strike_chance_zone"] = round(float(S_hc[i * CL.NT + 0]), 4)
        if d:
            land[p.name] = d
    sg = r["sigma"]
    sit = {c: 0.0 for c in CLASS_NAMES}
    for kk, (nm, j) in enumerate(ctx.sits):
        p = next(x for x in ars if x.name == nm)
        sit[CLASS_NAMES[cls3(p.kind)]] += float(sg[kk])
    unc_out = None
    if r.get("se") is not None:
        def u(a):
            return None if a is None else {"se_runs": round(float(r["se"][a]), 5),
                                           "model": round(float(r["se_parts"]["model"][a]), 5),
                                           "command": round(float(r["se_parts"]["command"][a]), 5),
                                           "expected_runs": round(float(C_all[a]), 5)}
        unc_out = {"k": ctx.k_se, "pick": u(a_pick), "alt": u(a_alt)}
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
                   "not_landing": root.nl,
                   "evidence_scale": {ars[i].name: round(v, 4) for i, v in (ctx.lam_ev[root.ci] or {}).items()},
                   "caution_k": ctx.k_se,
                   "group2_scales": {it.id: round(root.scales[it.id], 4) for it in root.items if it.group == 2 and it.active()},
                   "tap_scales": {k: round(v, 4) for k, v in taps.items()}},
        "beliefs": {"landing": land, "hitter": {"sitting": {k: round(v, 4) for k, v in sit.items()},
                                                "sharpness_prior": round(ctx.sharp, 4)}},
        "uncertainty": unc_out,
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
        gone = [(r_, n) for r_, n in root.rec if r_ in ("not_landing", "shake_off", "confidence")]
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
