"""V1.4 solver spike: the reference prototype (Python). proto.js is its iPad twin and must match it to 1e-9.

Speed is the question here; the numbers it calls are not the final engine. It imports V1.3's outcome model
(engine.outcome_probs / sit_shift through outcome_probs' pure sits) and never edits it.

Shape (docs/PROMPT_v14_desktop_spike_2026-12-02.md, Job A):
  calls     every arsenal pitch x 10 targets: 5 broad (zone, up half, down half, glove half, arm half), the 4 corners,
            and V1.3's one chase (fastball: above the zone; off-speed: below it). V1.3 models only that one chase per
            pitch kind, so "chase up" for off-speed and "chase down" for a fastball are not offered (they would need a
            new outcome model).
  broad     a broad target is a weighted mix of the V1.3 grid targets inside its area (zone: all six in-zone targets;
            up / down half: its two corners + middle (+ down-middle for down); glove / arm half: its two corners +
            middle). Weight = a 2-D normal around the area's centre with the fitted miss spread
            (fits/v14/miss_spread_inferred_v14.json, INFERRED, upper bound; HS / college borrow Single-A's, the widest
            measured level). Weights under 1% are dropped and the rest renormalised. Caveat: V1.3's grid targets
            already carry their own miss (about 12.5-13.5 in, wider than the fitted 8-12 in), so a broad target's
            landing spread is counted twice; the real engine should fit one landing model per level instead.
  outcomes  P[count][call][sit][outcome] in flat float64 arrays, filled once per at-bat from engine.outcome_probs on
            V1.3's grid (pitch x 7 grid targets x 12 counts x 3n pure sits); no cell is ever recomputed. Contact
            outcomes are folded into one in-play run value per cell (their values depend only on the grid target).
  hitter    sits on (pitch, height) by a quantal response, sharpness LAMBDA = SHARP[...] / run_scale (a STATED PRIOR:
            B6 couldn't identify it; low / mid / high reported). His belief over classes (FB / breaking / CH) =
            (W0 x level usage by count + seen counts this at-bat) / (W0 + n seen); within a class he expects the
            pitcher's own split. He anticipates the pitcher's real class mix with weight ALPHA (stated prior).
  pitcher   min expected runs + humility (entropy at V1.3's temperature) over the ALLOWED calls: the free mix
            f(a) proportional to exp(-C(a) / T); a pitch under a limit (weight w < 1) keeps w x its free share and the
            unlimited pitches share the rest (V1.3's "blend with and without the pitch", done inside one solve, so a
            limit moves the mix by at most its change in w; if every pitch is limited, pi is proportional to w x f).
            The hard rules are the weights w(a) in [0, 1]:
            banned (shake-off / coach ban) and chase at 3-0 / 3-1 / 2-2 -> exactly 0; the confidence band
            (V1.3 band_weight) and not-landing (1 - V1.3 block_weight, in V1.3's counts) -> smooth;
            Drew's 3-0 rule: off-speed weight x clip((Pr[today's strike rate beats the fastball's] - 0.5) / 0.3, 0, 1),
            Pr from today's strike counts (Beta posteriors, normal approximation). No 2^k re-solve anywhere.
  at-bat    backward induction over the 12 counts; each count's game by a damped fixed point (adaptive damping); the
            2-strike foul self-loop is part of the fixed point.
  beliefs   option a: one table at the prior belief; only the first call uses the real belief.
            option b: the table is solved over belief states (counts seen per class), so every count knows what the
            hitter has seen along the way.
Left out on purpose (V1.4 brings them back as Group 1 / 2 terms): V1.3's look bins, coach / setup credits, the
mashed / ground-ball rules, steal and pitch-cap terms, the floors / caps / tie-break.
"""
import json
import math
import os
import sys
import time
from dataclasses import replace

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)
import engine as e  # noqa: E402

OUTS = ("ball", "wp_ball", "hbp", "cstrike", "whiff", "foul", "weak", "solid", "hard")
GRID = ("up-in", "up-away", "down-in", "down-away", "middle", "down-middle", "chase")
NG = len(GRID)
TGT = ("zone", "up", "down", "glove", "arm", "up-in", "up-away", "down-in", "down-away", "chase")
NT = len(TGT)
T_CHASE = 9
AREA = {"zone": (0, 1, 2, 3, 4, 5), "up": (0, 1, 4), "down": (2, 3, 4, 5), "in": (0, 2, 4), "away": (1, 3, 4)}
AIM = {"zone": (0.0, 0.0), "up": (0.0, 4.0), "down": (0.0, -4.0), "in": (10.0 / 3.0, 0.0), "away": (-10.0 / 3.0, 0.0)}
COUNTS = [(b, k) for b in range(4) for k in range(3)]          # ci = 3b + k
ORDER = sorted(range(12), key=lambda i: (-(COUNTS[i][0] + COUNTS[i][1]), i))
NO_CHASE = ((3, 0), (3, 1), (2, 2))                            # V1.3 targets(): Drew's 3-0 / 3-1 rule and 2-2 attack
SHARP = {"low": 1 / 0.03, "mid": 1 / 0.010, "high": 1 / 0.003}  # hitter sharpness x 1/run_scale (stated prior)
ALPHA = 0.5          # how much the hitter anticipates the pitcher's real class mix (stated prior)
W0 = 6.0             # prior weight of level usage, in pitches
TOL = 1e-10          # fixed point: max |pi_new - pi| (undamped step) and |V_new - V|
MAXIT = 3000
ETA0, ETA_MIN = 0.5, 0.02
MISS_SRC = {"mlb": "MLB", "hs": "A", "travel": "A", "college": "A", "college_d1": "A", "college_d2": "A", "college_d3": "A"}
USE_SRC = {"mlb": "MLB", "hs": "HS", "travel": "HS", "college": "A", "college_d1": "A", "college_d2": "A", "college_d3": "A"}
KIND4 = {"FB": "FB", "SI": "FB", "FC": "FB", "SL": "SL", "CB": "CB", "CH": "CH"}


def data_dir():
    return os.path.join(os.environ.get("PITCHIQ_DATA", r"C:\dev\pitchiq-data-final"), "fits", "v14")


def load_data(d=None):
    d = d or data_dir()
    ms = json.load(open(os.path.join(d, "miss_spread_inferred_v14.json")))
    us = json.load(open(os.path.join(d, "usage_by_count_v14.json")))
    sig = {f'{c["level"]}|{c["kind"]}|{c["tier"]}': (c["sx_in"], c["sz_in"]) for c in ms["cells"]}
    prior = {}
    for lv in ("MLB", "A", "HS"):
        for cnt, r in us["levels"][lv]["all"].items():
            ks = r["kind_share"]
            v = (ks["Fastball"], ks["Curveball"] + ks["Slider"], ks["Change-Up"])
            t = v[0] + v[1] + v[2]
            prior[f"{lv}|{cnt}"] = (v[0] / t, v[1] / t, v[2] / t)
    return {"sig": sig, "prior": prior, "label": ms.get("label", "inferred")}


def cls3(kind):
    return 0 if kind in ("FB", "SI", "FC") else (1 if kind in ("SL", "CB") else 2)


def tier(cmd):
    return "low command" if cmd <= 2 else ("mid command" if cmd == 3 else "high command")


# ================================================================================================ per-arsenal prep
class Prep:
    """everything that depends only on the arsenal and the level / handedness: reused by a warm (second) at-bat"""

    def __init__(self, ars, s, data):
        e.resolve_speeds(ars)
        self.ars, self.n, self.level, self.same = ars, len(ars), s.level, s.same_side
        n = self.n
        self.cls = [cls3(p.kind) for p in ars]
        self.present = sorted(set(self.cls))
        self.sits = [(p.name, j) for p in ars for j in e.HEIGHTS]
        self.S = len(self.sits)
        self.A = n * NT
        self.W = np.zeros((n, NT, NG))
        self.aim_sd = []
        glove, arm = ("away", "in") if s.same_side else ("in", "away")
        for i, p in enumerate(ars):
            sx, sz = data["sig"][f"{MISS_SRC[s.level]}|{KIND4[p.kind]}|{tier(p.command)}"]
            self.aim_sd.append((sx, sz))
            for t, name in enumerate(TGT):
                if t >= 5:
                    self.W[i, t, GRID.index(name)] = 1.0
                    continue
                key = {"glove": glove, "arm": arm}.get(name, name)
                mx, mz = AIM[key]
                w = np.zeros(NG)
                for g in AREA[key]:
                    gx, gz = e.GEO_Q[GRID[g]]
                    w[g] = math.exp(-0.5 * (((gx - mx) / sx) ** 2 + ((gz - mz) / sz) ** 2))
                w /= w.sum()
                w[w < 0.01] = 0.0
                self.W[i, t] = w / w.sum()


def table_sit(s, b, k):
    return replace(s, balls=b, strikes=k, last=None, pa_log=(), usage_this_count={}, usage_by_call={})


# ================================================================================================ outcome fill
def fill_count(prep, sc, P, IP):
    """one count's grid cells with V1.3's functions, each exactly once: P[i, g, sit, 0:6], IP[i, g, sit]"""
    ars, b, k = prep.ars, sc.balls, sc.strikes
    pre = {}
    for i, p in enumerate(ars):
        for g, q in enumerate(GRID):
            if q == "chase" and (b, k) in NO_CHASE:
                continue
            ipv = [e.in_play_value_typed(c, p, q, sc) for c in ("weak", "solid", "hard")]
            for kk, (nm, j) in enumerate(prep.sits):
                o = e.outcome_probs(p, q, sc, ars, sit=("pure", nm, j), _pre=pre)
                P[i, g, kk, 0] = o["ball"]
                P[i, g, kk, 1] = o["wp_ball"]
                P[i, g, kk, 2] = o["hbp"]
                P[i, g, kk, 3] = o["cstrike"]
                P[i, g, kk, 4] = o["whiff"]
                P[i, g, kk, 5] = o["foul"]
                IP[i, g, kk] = o["weak"] * ipv[0] + o["solid"] * ipv[1] + o["hard"] * ipv[2]


def to_calls(prep, Pg, IPg):
    """grid -> calls: Pc[a, sit, 6], IPc[a, sit] with a = i * NT + t"""
    n, S = prep.n, prep.S
    Pc = np.zeros((n * NT, S, 6))
    IPc = np.zeros((n * NT, S))
    for i in range(n):
        for t in range(NT):
            a = i * NT + t
            for g in range(NG):
                w = prep.W[i, t, g]
                if w == 0.0:
                    continue
                Pc[a] += w * Pg[i, g]
                IPc[a] += w * IPg[i, g]
    return Pc, IPc


def fill(prep, s):
    """the whole at-bat's outcome arrays: Pc[12, A, S, 6], IPc[12, A, S]"""
    n, S = prep.n, prep.S
    Pc = np.zeros((12, prep.A, S, 6))
    IPc = np.zeros((12, prep.A, S))
    Pg = np.zeros((n, NG, S, 6))
    IPg = np.zeros((n, NG, S))
    for ci, (b, k) in enumerate(COUNTS):
        Pg.fill(0.0)
        IPg.fill(0.0)
        fill_count(prep, table_sit(s, b, k), Pg, IPg)
        Pc[ci], IPc[ci] = to_calls(prep, Pg, IPg)
    return Pc, IPc


def ends(s):
    o, B = s.outs, s.bases

    def walk_end(bases, runs):
        b1, b2, b3 = bases
        return e.v_end(s, o, (True, b1 or b2, b3 or (b1 and b2)), runs + (1 if (b1 and b2 and b3) else 0))
    nb, r = e.advance_all(B)
    return dict(base=e.v_end(s, o, B, 0), walk0=walk_end(B, 0), wp_walk=walk_end(nb, r), wp_shift=e.v_end(s, o, nb, r),
                k_end=e.v_end(s, o + 1, B, 0))


# ================================================================================================ limits
def ncdf(x):
    return e.geo_ncdf(x)


def sure_beats(st_a, n_a, st_b, n_b):
    """Pr[strike rate a > strike rate b] from today's counts: Beta(1 + st, 1 + n - st) posteriors, normal approximation"""
    ma, mb = (1 + st_a) / (2 + n_a), (1 + st_b) / (2 + n_b)
    va, vb = ma * (1 - ma) / (3 + n_a), mb * (1 - mb) / (3 + n_b)
    return ncdf((ma - mb) / math.sqrt(va + vb))


def today(p, s):
    rec = (s.landing_today or {}).get(p.name)
    if rec is None:
        return 0.0, 0.0
    st, _ex, n = e.landing_triple(p, rec)
    return float(st), float(n)


def limits(prep, sc, exclude=()):
    """w[a] in [0, 1]: the hard rules as limits inside the solve. Returns (w, info)"""
    ars, b, k = prep.ars, sc.balls, sc.strikes
    wp = [e.band_weight(p, sc) for p in ars]
    if max(wp) == 0.0:                                    # he trusts nothing: his most trusted pitch (V1.3 candidates)
        best = max(range(prep.n), key=lambda i: (ars[i].conf, -i))
        wp = [1.0 if i == best else 0.0 for i in range(prep.n)]
    if sc.landing_today and e.land_block_count(sc):       # not landing: V1.3's fade weight, in V1.3's counts
        nw = [wp[i] * (1.0 if e.comeback(p, sc) else 1.0 - e.block_weight(p, sc)) for i, p in enumerate(ars)]
        if max(nw) > 0.0:
            wp = nw
    ex = set(x if isinstance(x, str) else x[0] for x in (exclude or ()))
    wp = [0.0 if p.name in ex else wp[i] for i, p in enumerate(ars)]
    lean = None
    if (b, k) == (3, 0) and any(c == 0 for c in prep.cls):
        fb = e.primary_fb(ars)
        sf, nf = today(fb, sc)
        lean = {}
        for i, p in enumerate(ars):
            if prep.cls[i] != 0:
                sa, na = today(p, sc)
                pr = sure_beats(sa, na, sf, nf)
                lam = min(1.0, max(0.0, (pr - 0.5) / 0.3))
                lean[p.name] = (pr, lam)
                wp[i] *= lam
    if max(wp) == 0.0:                                    # everything banned / leaned out: nothing to call
        raise ValueError("no allowed call")
    w = np.zeros(prep.A)
    no_chase = (b, k) in NO_CHASE
    for i in range(prep.n):
        for t in range(NT):
            w[i * NT + t] = 0.0 if (t == T_CHASE and no_chase) else wp[i]
    return w, {"pitch_w": wp, "lean30": lean}


# ================================================================================================ the count game
def solve_game(M0, F, w, cls_call, bcls, lam, T, pi0=None, V0=None):
    """damped fixed point. M0[A, S] pitcher cost given the sit (without the 2-strike foul self-loop), F[A, S] that
    foul's probability (or None). Returns dict(pi[A], sigma[S], V, it, conv, resid)."""
    idx = np.nonzero(w > 0.0)[0]
    Ms, ws, cl = M0[idx], w[idx], cls_call[idx]
    Fs = None if F is None else F[idx]
    pres = sorted(set(cl.tolist()))
    bb = np.zeros(3)
    for c in pres:
        bb[c] = bcls[c]
    tb = bb.sum()
    bb = bb / tb if tb > 0 else np.array([1.0 / len(pres) if c in pres else 0.0 for c in range(3)])
    ncl = np.bincount(cl, minlength=3).astype(float)
    if pi0 is not None and pi0[idx].sum() > 0:
        pi = pi0[idx] / pi0[idx].sum()
    else:
        pi = ws / ws.sum()
    S = Ms.shape[1]
    V = V0 if V0 is not None else float(pi @ Ms.mean(axis=1))
    part = ws < 1.0
    part_all = bool(part.all())
    eta, prev, it, conv, d = ETA0, math.inf, 0, False, math.inf
    sg = np.full(S, 1.0 / S)
    for it in range(1, MAXIT + 1):
        M = Ms + Fs * V if Fs is not None else Ms
        pc = np.bincount(cl, weights=pi, minlength=3)
        q = np.empty(len(idx))
        for j in range(len(idx)):
            c = cl[j]
            q[j] = pi[j] / pc[c] * (ALPHA * pc[c] + (1 - ALPHA) * bb[c]) if pc[c] > 0 else (1 - ALPHA) * bb[c] / ncl[c]
        U = q @ M
        z = np.exp(lam * (U - U.max()))
        sg = z / z.sum()
        C = M @ sg
        f = np.exp(-(C - C.min()) / T)
        sf = f / f.sum()                       # the free (unlimited) mix over the allowed calls
        if part_all:
            pn = ws * sf
            pn /= pn.sum()
        else:                                  # a limited pitch keeps w x its free share; the rest share what's left
            fixed = float((ws[part] * sf[part]).sum())
            free = float(sf[~part].sum())
            pn = np.where(part, ws * sf, sf * ((1.0 - fixed) / free))
        Vn = float(pn @ C)
        d = max(float(np.abs(pn - pi).max()), abs(Vn - V))
        if d > prev:
            eta = max(ETA_MIN, eta * 0.5)
        prev = d
        pi = (1 - eta) * pi + eta * pn
        V = (1 - eta) * V + eta * Vn
        if d < TOL:
            conv = True
            break
    full = np.zeros(len(w))
    full[idx] = pi
    return {"pi": full, "sigma": sg, "V": V, "it": it, "conv": conv, "resid": d}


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


def project(seen, n, present):
    """seen counts -> the table's state with n pitches (largest remainder, ties to the lower class index)"""
    tot = sum(seen)
    if tot == n:
        return tuple(seen)
    if tot == 0:
        return compositions(n, present)[0] if n else (0, 0, 0)
    raw = [seen[c] * n / tot for c in range(3)]
    v = [int(math.floor(x)) for x in raw]
    left = n - sum(v)
    order = sorted(range(3), key=lambda c: (-(raw[c] - v[c]), c))
    for c in order[:left]:
        v[c] += 1
    return tuple(v)


class Ctx:
    """one at-bat: the prep, the filled arrays, the terminal values, the limits per count"""

    def __init__(self, prep, s, data, exclude=(), timings=None):
        self.prep, self.s, self.data, self.exclude = prep, s, data, exclude
        t0 = time.perf_counter()
        self.Pc, self.IPc = fill(prep, s)
        self.t_fill = (time.perf_counter() - t0) * 1000
        self.end = ends(s)
        self.cls_call = np.array([prep.cls[a // NT] for a in range(prep.A)], dtype=np.int64)
        self.W, self.T, self.prior = [], [], []
        for (b, k) in COUNTS:
            sc = table_sit(s, b, k)
            self.W.append(limits(prep, sc, exclude)[0])
            self.T.append(e.temperature(prep.ars, sc))
            pr = data["prior"][f"{USE_SRC[s.level]}|{b}-{k}"]
            self.prior.append(pr)


def build_M(ctx, ci, Pc, IPc, nextV):
    """M0[A, S] and F (2-strike foul, else None). nextV(ci2, cls) -> continuation value"""
    b, k = COUNTS[ci]
    E_ = ctx.end
    A = ctx.prep.A
    vb = np.zeros(A)
    vw = np.zeros(A)
    vk = np.zeros(A)
    vf = np.zeros(A)
    for a in range(A):
        c = ctx.cls_call[a]
        if b + 1 == 4:
            vb[a], vw[a] = E_["walk0"], E_["wp_walk"]
        else:
            t_b = nextV(3 * (b + 1) + k, c)
            vb[a], vw[a] = t_b, t_b + E_["wp_shift"] - E_["base"]
        if k + 1 == 3:
            vk[a] = E_["k_end"]
        else:
            vk[a] = nextV(3 * b + k + 1, c)
            vf[a] = vk[a]
    M0 = (Pc[:, :, 0] * vb[:, None] + Pc[:, :, 1] * vw[:, None] + Pc[:, :, 2] * E_["walk0"]
          + (Pc[:, :, 3] + Pc[:, :, 4]) * vk[:, None] + IPc)
    if k < 2:
        M0 = M0 + Pc[:, :, 5] * vf[:, None]
        return M0, None
    return M0, Pc[:, :, 5]


def solve_table(ctx, sharp, option, warm=None):
    """backward induction over the counts (and belief states for option b). Returns tab dict."""
    prep = ctx.prep
    lam = SHARP[sharp] / e.run_scale(ctx.s.level)
    V, PI, stats = {}, {}, []
    for ci in ORDER:
        b, k = COUNTS[ci]
        states = [(0, 0, 0)] if option == "a" else compositions(b + k, prep.present)
        for st in states:
            if option == "a":
                nextV = lambda ci2, c: V[(ci2, (0, 0, 0))]
            else:
                def nextV(ci2, c, st=st):
                    v = list(st)
                    v[c] += 1
                    return V[(ci2, tuple(v))]
            M0, F = build_M(ctx, ci, ctx.Pc[ci], ctx.IPc[ci], nextV)
            bc = belief(ctx.prior[ci], st) if option == "b" else list(ctx.prior[ci])
            w0 = warm["PI"].get((ci, st)) if warm else None
            v0 = warm["V"].get((ci, st)) if warm else None
            r = solve_game(M0, F, ctx.W[ci], ctx.cls_call, bc, lam, ctx.T[ci], w0, v0)
            V[(ci, st)] = r["V"]
            PI[(ci, st)] = r["pi"]
            stats.append((ci, st, r["it"], r["conv"], r["resid"]))
    return {"V": V, "PI": PI, "stats": stats, "option": option, "sharp": sharp, "lam": lam}


def first_call(ctx, tab, s, seen=(0, 0, 0), exclude=None):
    """the root mix at the actual count with the actual belief, today's landing and the actual last pitch / look"""
    prep = ctx.prep
    b, k = s.balls, s.strikes
    ci = 3 * b + k
    Pg = np.zeros((prep.n, NG, prep.S, 6))
    IPg = np.zeros((prep.n, NG, prep.S))
    fill_count(prep, s, Pg, IPg)
    Pc, IPc = to_calls(prep, Pg, IPg)
    present = prep.present
    if tab["option"] == "a":
        nextV = lambda ci2, c: tab["V"][(ci2, (0, 0, 0))]
        key = (ci, (0, 0, 0))
    else:
        base = project(list(seen), b + k, present)

        def nextV(ci2, c):
            v = list(base)
            v[c] += 1
            return tab["V"][(ci2, tuple(v))]
        key = (ci, base)
    M0, F = build_M(ctx, ci, Pc, IPc, nextV)
    w, info = limits(prep, s, ctx.exclude if exclude is None else exclude)
    bc = belief(ctx.prior[ci], seen)
    r = solve_game(M0, F, w, ctx.cls_call, bc, tab["lam"], e.temperature(prep.ars, s), tab["PI"].get(key),
                   tab["V"].get(key))
    r["w"], r["info"] = w, info
    return r


def mix_list(prep, pi, top=None):
    out = [(prep.ars[a // NT].name, TGT[a % NT], float(pi[a])) for a in range(prep.A) if pi[a] > 0]
    out.sort(key=lambda x: -x[2])
    return out[:top] if top else out


def seen_from_log(ars, pa_log):
    by = {p.name: p for p in ars}
    v = [0, 0, 0]
    for x in pa_log or ():
        if x[0] in by:
            v[cls3(by[x[0]].kind)] += 1
    return tuple(v)


# ================================================================================================ timing states
KINDS = [("Fastball", "FB", "rides", 86), ("Slider", "SL", "tight", 78), ("Changeup", "CH", "fade", 78),
         ("Curveball", "CB", "12-6", 72), ("Sinker", "SI", "run", 85), ("Cutter", "FC", "hard", 83),
         ("Splitter", "CH", "split", 80), ("Sweeper", "SL", "sweeper", 76)]


def worst_state(n, level, outs=1, bases=(False, False, False)):
    """v14/pace.js's worst case: odd pitches inside the confidence band (cutoff - 0.05), every pitch 3 of 9 strikes
    today (near the not-landing line), a hitter read on (late on the fastball)."""
    cut = e.LEVEL[level]["cutoff"]
    ars = [e.Pitch(name=nm, kind=kd, grade=3, command=3, conf=(cut - 0.05) if i % 2 else 0.8, shape=sh, velo=v)
           for i, (nm, kd, sh, v) in enumerate(KINDS[:n])]
    s = e.Situation(balls=0, strikes=0, outs=outs, bases=bases, level=level, inning=6, margin=0,
                    landing_today={p.name: (3, 9) for p in ars}, timing={"FB": 0.6})
    return ars, s


def run_case(n, level, sharp="mid", option="b", warm_ab=True):
    """cold at-bat, then a warm second at-bat with the same arsenal (outs + 1). ms per phase."""
    data = load_data()
    ars, s = worst_state(n, level)
    t0 = time.perf_counter()
    prep = Prep(ars, s, data)
    t_prep = (time.perf_counter() - t0) * 1000
    ctx = Ctx(prep, s, data)
    t1 = time.perf_counter()
    tab = solve_table(ctx, sharp, option)
    t_solve = (time.perf_counter() - t1) * 1000
    t2 = time.perf_counter()
    r = first_call(ctx, tab, replace(s, balls=0, strikes=0))
    t_first = (time.perf_counter() - t2) * 1000
    out = {"cold": {"prep": t_prep, "fill": ctx.t_fill, "solve": t_solve, "first": t_first,
                    "total": t_prep + ctx.t_fill + t_solve + t_first}}
    if warm_ab:
        s2 = replace(s, outs=s.outs + 1)
        ctx2 = Ctx(prep, s2, data)
        t1 = time.perf_counter()
        tab2 = solve_table(ctx2, sharp, option, warm=tab)
        t_solve2 = (time.perf_counter() - t1) * 1000
        t2 = time.perf_counter()
        first_call(ctx2, tab2, s2)
        t_first2 = (time.perf_counter() - t2) * 1000
        out["warm"] = {"prep": 0.0, "fill": ctx2.t_fill, "solve": t_solve2, "first": t_first2,
                       "total": ctx2.t_fill + t_solve2 + t_first2}
    out["iters_max"] = max(x[2] for x in tab["stats"])
    out["nonconv"] = [(COUNTS[x[0]], x[1]) for x in tab["stats"] if not x[3]]
    out["states"] = len(tab["stats"])
    out["top"] = mix_list(prep, r["pi"], 3)
    return out


if __name__ == "__main__":
    import pprint
    pprint.pprint(run_case(int(sys.argv[1]) if len(sys.argv) > 1 else 4, sys.argv[2] if len(sys.argv) > 2 else "hs"))
