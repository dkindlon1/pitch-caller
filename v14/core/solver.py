"""V1.4 core, stage 1: the count game, solved exactly.

One count's game (the spike's design, docs/../v14/spike/proto.py):
  hitter   sits on (pitch, height) by a quantal response with sharpness lam: sigma = softmax(lam * u), where u = q @ M is
           the pitcher's expected cost under the hitter's anticipated call mix q (he weighs the pitcher's real class mix
           with weight ALPHA, the rest his prior belief by class; within a class the pitcher's own split)
  pitcher  the free mix over the allowed calls, C = M @ sigma, with two-level humility (a nested logit): the pitch by
           softmax(-I_p / T) of its inclusive cost I_p = -T_loc log sum exp(-C / T_loc) over its targets, and the target
           within the pitch by softmax(-C / T_loc). One level over all calls would split a pitch's share across its five
           heavily overlapping broad areas (the duplicate-alternatives flaw of a plain logit). T_loc = T / 3, the ratio
           of V1.3's location window to its call window (0.010 / 0.030), borrowed. A call under a limit (weight w < 1)
           works as W x u (stage 2): W, the pitch's limit, multiplies the pitch's share; u, the target's own limit,
           weights the target inside the pitch's logit. Continuous in every weight; no 2^k re-solve
  value    V = pi @ C. At two strikes a foul repeats the count, so M = M0 + F * V: V is part of the fixed point.

The spike solved this by a damped fixed point, which orbits for sharp hitters. Here the equilibrium is found as a root
of the fixed-point map in the hitter's utilities (and V): x = (u, V), G(x) = (q(pi(x)) @ M(V), pi(x) @ C(x)), solve
G(x) - x = 0 by Newton's method with a line search (Jacobian by batched finite differences, S + 1 <= 25 columns).
Newton converges to the equilibrium whether or not the plain iteration is stable there, so sharp hitters converge too.
A damped-iteration fallback runs only if Newton's line search fails; it has never been needed in the sweeps reported.

Reported residual (the spike's measure): one undamped step from the solution, max(|pi_new - pi|, |V_new - V|).

job 6 (Drew's core fix): the pitcher's value for a call is its expected runs plus k x its SE (pen = k x SE, a fixed
vector per solve, from v14.core.call). The pitcher chooses on C + pen; the hitter's response and the state's value V
(what the earlier counts see) use the mean C. This is the objective the solve optimizes, not a change to its output.
"""
import math

import numpy as np

ALPHA = 0.5          # how much the hitter anticipates the pitcher's real class mix (stated prior, as the spike)
TOL_F = 1e-13        # Newton stop: max |G(x) - x| (utilities are in runs)
MAXIT = 60


def _prep(M0, F, w, cls_call, bcls):
    idx = np.nonzero(w > 0.0)[0]
    Ms, ws, cl = M0[idx], w[idx], cls_call[idx]
    Fs = None if F is None else F[idx]
    pres = sorted(set(cl.tolist()))
    bb = np.zeros(3)
    for c in pres:
        bb[c] = bcls[c]
    tb = bb.sum()
    bb = bb / tb if tb > 0 else np.array([1.0 / len(pres) if c in pres else 0.0 for c in range(3)])
    oh = np.zeros((len(idx), 3))
    oh[np.arange(len(idx)), cl] = 1.0
    return idx, Ms, Fs, ws, cl, bb, oh


class Game:
    def __init__(self, M0, F, w, cls_call, bcls, lam, T, grp=None, T_loc=None, pen=None):
        self.idx, self.Ms, self.Fs, self.ws, self.cl, self.bb, self.oh = _prep(M0, F, w, cls_call, bcls)
        self.pen = None if pen is None else np.asarray(pen, float)[self.idx]
        self.lam, self.T = lam, T
        self.Tl = T if T_loc is None else T_loc
        g = np.zeros(len(self.idx), dtype=np.int64) if grp is None else np.asarray(grp)[self.idx]
        self.seg = np.flatnonzero(np.r_[True, g[1:] != g[:-1]])     # calls are ordered by pitch: contiguous groups
        self.segid = np.cumsum(np.r_[False, g[1:] != g[:-1]])
        # stage 2: a call's weight w = W (its pitch's limit: the largest weight among the pitch's calls) x u (the
        # target's own limit). W multiplies the pitch's share; u enters inside the pitch's logit (its inclusive cost and
        # the split over targets), so a target limit going to 0 is the same as the call being absent, and every weight
        # is continuous (stage 1: a limited call kept w x its free share, which jumped at w = 1 and, with the nested
        # logit, at w -> 0)
        self.Wseg = np.maximum.reduceat(self.ws, self.seg)
        self.u = self.ws / self.Wseg[self.segid]
        self.S = self.Ms.shape[1]
        self.hasV = self.Fs is not None
        self.n = self.S + (1 if self.hasV else 0)
        self.A = len(w)

    def respond(self, X):
        """X [B, n] -> (pi [B, A'], sigma [B, S], C [B, A'], M [B, A', S])"""
        u = X[:, :self.S]
        if self.hasV:
            M = self.Ms[None] + self.Fs[None] * X[:, self.S][:, None, None]
        else:
            M = np.broadcast_to(self.Ms[None], (X.shape[0],) + self.Ms.shape)
        z = self.lam * (u - u.max(axis=1, keepdims=True))
        sg = np.exp(z)
        sg /= sg.sum(axis=1, keepdims=True)
        C = np.einsum("bas,bs->ba", M, sg)
        Cp = C if self.pen is None else C + self.pen[None]            # the pitcher's cautious value (job 6)
        mg = np.minimum.reduceat(Cp, self.seg, axis=1)                # [B, groups]
        e = self.u[None] * np.exp(-(Cp - mg[:, self.segid]) / self.Tl)
        Z = np.add.reduceat(e, self.seg, axis=1)
        inner = e / Z[:, self.segid]
        inc = mg - self.Tl * np.log(Z)
        o = self.Wseg[None] * np.exp(-(inc - inc.min(axis=1, keepdims=True)) / self.T)
        o /= o.sum(axis=1, keepdims=True)
        pi = o[:, self.segid] * inner
        return pi, sg, C, M

    def G(self, X):
        pi, sg, C, M = self.respond(X)
        pc = pi @ self.oh                                        # [B, 3]
        pcj = pc[:, self.cl]
        q = pi / pcj * (ALPHA * pcj + (1 - ALPHA) * self.bb[self.cl][None])
        un = np.einsum("ba,bas->bs", q, M)
        if self.hasV:
            Vn = (pi * C).sum(axis=1, keepdims=True)
            return np.concatenate([un, Vn], axis=1), pi
        return un, pi

    def value(self, X):
        pi, sg, C, M = self.respond(X)
        return float((pi * C).sum()), pi[0], sg[0], C[0]


def solve(M0, F, w, cls_call, bcls, lam, T, x0=None, grp=None, T_loc=None, pen=None):
    """-> dict(pi [A], sigma [S], V, C [A'] at the allowed calls (mean), x (warm start), it, conv, resid, method).
    pen [A]: the pitcher's caution per call (k x SE), added to his choice only"""
    g = Game(M0, F, w, cls_call, bcls, lam, T, grp, T_loc, pen)
    n = g.n
    if x0 is not None and len(x0) == n:
        x = np.array(x0, float)
    else:                                                       # start: the hitter expects the plain call shares
        pi0 = g.ws / g.ws.sum()
        u0 = pi0 @ g.Ms
        x = np.concatenate([u0, [float(pi0 @ g.Ms.mean(axis=1))]]) if g.hasV else u0.copy()
    method = "newton"
    it = 0
    Gx, _ = g.G(x[None])
    Fx = Gx[0] - x
    nF = float(np.abs(Fx).max())
    eye = np.eye(n)
    while nF > TOL_F and it < MAXIT:
        it += 1
        h = 1e-7 * np.maximum(1.0, np.abs(x))
        Xp = x[None] + eye * h[None]
        Gp, _ = g.G(Xp)
        J = (Gp - Gx[0][None]) / h[:, None]                     # J[j, :] = dG / dx_j
        Jm = J.T - eye                                          # d(G - x) / dx
        try:
            step = np.linalg.solve(Jm, -Fx)
        except np.linalg.LinAlgError:
            step = np.linalg.lstsq(Jm, -Fx, rcond=None)[0]
        t, ok = 1.0, False
        for _ in range(40):
            xn = x + t * step
            Gn, _ = g.G(xn[None])
            Fn = Gn[0] - xn
            nn = float(np.abs(Fn).max())
            if nn < nF * (1 - 1e-4 * t) or nn < TOL_F:
                ok = True
                break
            t *= 0.5
        if not ok:                                              # fallback: damped iteration from here, then Newton again
            method = "newton+damped"
            for _ in range(200):
                Gx, _ = g.G(x[None])
                x = 0.9 * x + 0.1 * Gx[0]
            Gx, _ = g.G(x[None])
            Fx = Gx[0] - x
            nF = float(np.abs(Fx).max())
            continue
        x, Gx, Fx, nF = xn, Gn, Fn, nn
    # the spike's residual: one undamped step
    V, pi_a, sg, C = g.value(x[None])
    G1, _ = g.G(x[None])
    V1, pi_b, _, _ = g.value(G1)
    resid = max(float(np.abs(pi_b - pi_a).max()), abs(V1 - V))
    full = np.zeros(g.A)
    full[g.idx] = pi_a
    Cf = np.full(g.A, np.nan)
    Cf[g.idx] = C
    return dict(pi=full, sigma=sg, V=V, C=Cf, x=x, it=it, conv=resid <= 1e-6 and nF <= 1e-9, resid=resid,
                fres=nF, method=method)
