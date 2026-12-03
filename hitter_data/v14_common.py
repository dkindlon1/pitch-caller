"""V1.4 desktop data work (docs/PROMPT_v14_desktop_data_v2_2026-12-02.md): shared paths, manifests, the penalised
logistic fitter with random effects, and clustered bootstraps. Nothing here reads 2026 (hitter_data.guard_2026).

Every output goes under $PITCHIQ_DATA/fits/v14/. Every fit writes a manifest (amendment 9) to fits_manifests/v14/<name>.json
in the repo (and a copy next to its output): source files with sha256, seasons, row counts, seeds, the script's commit.
"""
import hashlib
import json
import os
import subprocess
import sys
import time

for _k in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ.setdefault(_k, "1")

import numpy as np
import scipy.sparse as sp
from scipy.optimize import minimize

from . import DATA

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(DATA, "fits", "v14", "cache")
# job 6: a season-split fit set writes under fits/v14/core3/<set>/ (V14_FIT_OUT), the cache stays shared. (The engine
# reads a fit set with V14_FITSET: a different variable, so replay / calibration paths are never redirected.)
FITSET = os.environ.get("V14_FIT_OUT", "")
OUT = os.path.join(DATA, "fits", "v14", "core3", FITSET) if FITSET else os.path.join(DATA, "fits", "v14")
MANIFESTS = os.path.join(ROOT, "fits_manifests", "v14")
STATCAST = os.path.join(DATA, "statcast")
STATSAPI = os.path.join(DATA, "statsapi")
RETRO = os.path.join(DATA, "retrosheet")
HS_DB = os.path.join(DATA, "hs", "hs.sqlite3")
COLLEGE_DB = os.path.join(DATA, "college", "college.sqlite3")
COUNTS = [(b, s) for s in range(3) for b in range(4)]       # order irrelevant; CI below is the harness's
SEED = 20261202
WORKERS = max(1, (os.cpu_count() or 4) - 2)
MEM_GUARD_GB = 48.0


def ensure_dirs():
    for d in (OUT, CACHE, MANIFESTS):
        os.makedirs(d, exist_ok=True)


def log(msg, fh=None):
    line = f"[{time.strftime('%H:%M:%S')}] {msg}"
    print(line, flush=True)
    if fh is not None:
        fh.write(line + "\n")
        fh.flush()


def mem_used_gb():
    """used physical memory in GB (Windows: GlobalMemoryStatusEx; elsewhere /proc/meminfo); None if unknown"""
    try:
        if sys.platform == "win32":
            import ctypes

            class MS(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                            ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                            ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                            ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                            ("ullAvailExtendedVirtual", ctypes.c_ulonglong)]
            m = MS()
            m.dwLength = ctypes.sizeof(MS)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
            return (m.ullTotalPhys - m.ullAvailPhys) / 2 ** 30
        kv = dict(l.split(":", 1) for l in open("/proc/meminfo"))
        return (int(kv["MemTotal"].split()[0]) - int(kv["MemAvailable"].split()[0])) / 2 ** 20
    except Exception:
        return None


def pool_map(fn, items, workers=None, guard=MEM_GUARD_GB):
    """process pool (spawn) with a memory guard: a new task is only submitted while used RAM < guard. Results in input
    order. fn must be importable (module level)."""
    import concurrent.futures as cf
    from multiprocessing import get_context
    w = workers or WORKERS
    out = [None] * len(items)
    with cf.ProcessPoolExecutor(max_workers=w, mp_context=get_context("spawn")) as ex:
        pending, idx = {}, 0
        while idx < len(items) or pending:
            while idx < len(items) and len(pending) < w:
                mu = mem_used_gb()
                if mu is not None and mu >= guard and pending:
                    break
                pending[ex.submit(fn, items[idx])] = idx
                idx += 1
            done, _ = cf.wait(list(pending), return_when=cf.FIRST_COMPLETED, timeout=5)
            for f in done:
                out[pending.pop(f)] = f.result()
    return out


# ---------------------------------------------------------------------------------------------------------------- lineage
_SHA_CACHE = os.path.join(OUT, "sha256_cache.json")


def sha256_file(path):
    st = os.stat(path)
    key = f"{os.path.abspath(path)}|{st.st_size}|{int(st.st_mtime)}"
    try:
        cache = json.load(open(_SHA_CACHE, encoding="utf-8"))
    except (OSError, ValueError):
        cache = {}
    if key in cache:
        return cache[key]
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 22), b""):
            h.update(chunk)
    d = h.hexdigest()
    try:
        cache = json.load(open(_SHA_CACHE, encoding="utf-8"))
    except (OSError, ValueError):
        cache = {}
    cache[key] = d
    os.makedirs(os.path.dirname(_SHA_CACHE), exist_ok=True)
    tmp = _SHA_CACHE + f".{os.getpid()}.tmp"
    json.dump(cache, open(tmp, "w", encoding="utf-8"), indent=0)
    os.replace(tmp, _SHA_CACHE)
    return d


def sha256_dir(path, pattern_ok=lambda fn: True):
    """one digest over a directory's files (names + sha256 of each), sorted; returns (digest, n_files)"""
    items = []
    for dp, _dn, fns in os.walk(path):
        for fn in sorted(fns):
            if pattern_ok(fn):
                p = os.path.join(dp, fn)
                items.append(os.path.relpath(p, path).replace("\\", "/") + ":" + sha256_file(p))
    items.sort()
    return hashlib.sha256("\n".join(items).encode()).hexdigest(), len(items)


def script_commit():
    try:
        c = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        dirty = subprocess.run(["git", "status", "--porcelain", "--", "hitter_data"], cwd=ROOT, capture_output=True,
                               text=True).stdout.strip()
        return c + ("+dirty(hitter_data)" if dirty else "")
    except OSError:
        return "unknown"


def write_manifest(name, sources, seasons, row_counts, seeds, outputs=(), extra=None):
    if FITSET:
        name = f"{name}_core3_{FITSET}"
    """sources: [path] (files or directories); seasons: {source: [seasons]}; row_counts: {name: n}; seeds: {name: seed}"""
    ensure_dirs()
    src = []
    for p in sources:
        if os.path.isdir(p):
            d, n = sha256_dir(p)
            src.append(dict(path=p.replace("\\", "/"), kind="dir", files=n, sha256=d))
        elif os.path.exists(p):
            src.append(dict(path=p.replace("\\", "/"), kind="file", bytes=os.path.getsize(p), sha256=sha256_file(p)))
        else:
            src.append(dict(path=p.replace("\\", "/"), kind="missing"))
    outs = []
    for p in outputs:
        if os.path.exists(p):
            outs.append(dict(path=p.replace("\\", "/"), bytes=os.path.getsize(p), sha256=sha256_file(p)))
    m = dict(name=name, written=time.strftime("%Y-%m-%d %H:%M:%S"), script_commit=script_commit(),
             command=" ".join([os.path.basename(sys.executable)] + sys.argv), sources=src, seasons=seasons,
             row_counts=row_counts, seeds=seeds, outputs=outs, never_2026=True, extra=extra or {})
    for d in (MANIFESTS, os.path.join(OUT, "manifests")):
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, f"{name}.json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump(m, f, indent=1, default=str)
            f.write("\n")
    return m


def dump_json(obj, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, indent=1, default=_np_default)
        f.write("\n")


def _np_default(o):
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating,)):
        return None if np.isnan(o) else float(o)
    if isinstance(o, np.ndarray):
        return o.tolist()
    return str(o)


# ------------------------------------------------------------------------------------------------- penalised logistic
class Design:
    """A sparse design: fixed-effect blocks (lightly ridged) + random-effect blocks (Gaussian, variance tau2 each).
    blocks: [(name, csr matrix n x k, kind 'fixed'|'random')]."""

    def __init__(self, blocks):
        self.names = [b[0] for b in blocks]
        self.kinds = [b[2] for b in blocks]
        self.sizes = [b[1].shape[1] for b in blocks]
        self.X = sp.hstack([b[1] for b in blocks], format="csr").astype(np.float64)
        self.offs = np.concatenate([[0], np.cumsum(self.sizes)])

    def sl(self, name):
        i = self.names.index(name)
        return slice(self.offs[i], self.offs[i + 1])


def onehot(idx, k, valid=None, values=None):
    """n x k sparse one-hot (rows with idx < 0 or not valid are all-zero); values = per-row value instead of 1"""
    idx = np.asarray(idx, np.int64)
    n = len(idx)
    ok = idx >= 0
    if valid is not None:
        ok &= valid
    v = np.ones(n) if values is None else np.asarray(values, float)
    return sp.csr_matrix((v[ok], (np.nonzero(ok)[0], idx[ok])), shape=(n, k))


def dense_cols(M):
    M = np.asarray(M, float)
    if M.ndim == 1:
        M = M[:, None]
    return sp.csr_matrix(M)


def _sig(z):
    return 0.5 * (1 + np.tanh(0.5 * z))


def fit_logit(D, y, w=None, tau2=None, fixed_ridge=1e-4, beta0=None, maxiter=500, em_iter=4, tau2_floor=1e-4,
              offset=None, log_fn=None, bounds=None):
    """MAP fit of a logistic GLMM (Laplace-style EM for the random-effect variances). Returns dict(beta, tau2, ll, n).
    y in {0,1}; w optional weights; offset optional per-row logit offset."""
    y = np.asarray(y, float)
    n = len(y)
    w = np.ones(n) if w is None else np.asarray(w, float)
    off = np.zeros(n) if offset is None else np.asarray(offset, float)
    X = D.X
    XT = X.T.tocsr()
    tau2 = dict(tau2 or {})
    for nm, kd in zip(D.names, D.kinds):
        if kd == "random":
            tau2.setdefault(nm, 0.1)
    beta = np.zeros(X.shape[1]) if beta0 is None else beta0.copy()
    wsum = w.sum()

    def pen_vec():
        lam = np.full(X.shape[1], fixed_ridge)
        for nm, kd in zip(D.names, D.kinds):
            if kd == "random":
                lam[D.sl(nm)] = 1.0 / max(tau2[nm], tau2_floor)
        return lam

    def f(b, lam):
        z = X @ b + off
        # log-likelihood (stable)
        ll = w * (y * z - np.logaddexp(0, z))
        p = _sig(z)
        g = XT @ (w * (p - y))
        obj = -ll.sum() + 0.5 * (lam * b * b).sum()
        # unscaled (sum) objective: per-level random-effect gradients are O(1), so the stopping rule (projected gradient
        # max-norm <= gtol) does not stop before thinly informed levels have converged
        return obj, g + lam * b

    rounds = em_iter if any(k == "random" for k in D.kinds) else 1
    hist = []
    for r in range(rounds):
        lam = pen_vec()
        if bounds is not None:
            beta = np.clip(beta, [b[0] if b[0] is not None else -np.inf for b in bounds],
                           [b[1] if b[1] is not None else np.inf for b in bounds])
        res = minimize(f, beta, args=(lam,), jac=True, method="L-BFGS-B", bounds=bounds,
                       options=dict(maxiter=maxiter, gtol=1e-4, maxcor=20))
        beta = res.x
        if not any(k == "random" for k in D.kinds) or r == rounds - 1:
            hist.append(dict(round=r, obj=float(res.fun), tau2=dict(tau2), iters=int(res.nit)))
            break
        z = X @ beta + off
        for nm, kd in zip(D.names, D.kinds):
            if kd != "random":
                continue
            s = D.sl(nm)
            Xb = X[:, s]
            # method of moments on the score of each level, with this block's own contribution taken out:
            #   r_j = sum_i x_ij (y_i - p_i),  E[r_j^2] ~ V_j + tau2 V_j^2,  V_j = sum_i x_ij^2 p_i (1 - p_i)
            pm = _sig(z - Xb @ beta[s])
            rj = np.asarray(Xb.T @ (w * (y - pm))).ravel()
            Vj = np.asarray(Xb.multiply(Xb).T @ (w * pm * (1 - pm))).ravel()
            used = Vj > 0
            if not used.any():
                continue
            tau2[nm] = float(np.clip((rj[used] ** 2 - Vj[used]).sum() / (Vj[used] ** 2).sum(), tau2_floor, 25.0))
        hist.append(dict(round=r, obj=float(res.fun), tau2=dict(tau2), iters=int(res.nit)))
        if log_fn:
            log_fn(f"    EM round {r}: obj {res.fun:.6f} iters {res.nit} tau2 " +
                   ", ".join(f"{k}={v:.4f}" for k, v in tau2.items()))
    z = X @ beta + off
    ll = float((w * (y * z - np.logaddexp(0, z))).sum())
    return dict(beta=beta, tau2=tau2, ll=ll, n=int(n), hist=hist, converged=bool(res.success), msg=str(res.message))


def predict_logit(D, beta, offset=None, zero=()):
    """P(y=1) with the named blocks zeroed (e.g. zero=('pitcher',) = the average pitcher)"""
    b = beta.copy()
    for nm in zero:
        if nm in D.names:
            b[D.sl(nm)] = 0
    z = D.X @ b
    if offset is not None:
        z = z + offset
    return _sig(z)


def cluster_sandwich_se(D, beta, y, cluster, cols, w=None, offset=None, fixed_ridge=1e-4, tau2=None):
    """cluster-robust (sandwich) SEs for the fixed-effect columns `cols` (indices), conditional on the other
    coefficients: bread = (X_c' W X_c + ridge)^-1 on those columns, meat = sum over clusters of s_g s_g'."""
    w = np.ones(len(y)) if w is None else w
    z = D.X @ beta + (0 if offset is None else offset)
    p = _sig(z)
    Xc = D.X[:, cols].toarray() if sp.issparse(D.X) else D.X[:, cols]
    Wd = w * p * (1 - p)
    bread = Xc.T @ (Xc * Wd[:, None]) + fixed_ridge * np.eye(len(cols))
    r = w * (y - p)
    _u, inv = np.unique(cluster, return_inverse=True)
    S = np.zeros((len(_u), len(cols)))
    np.add.at(S, inv, Xc * r[:, None])
    meat = S.T @ S
    Bi = np.linalg.pinv(bread)
    V = Bi @ meat @ Bi
    return np.sqrt(np.maximum(np.diag(V), 0)), V


# ------------------------------------------------------------------------------------------------------- bootstraps
def cluster_boot_mean(values, cluster, B=1000, seed=SEED, strata=None):
    """mean of `values` with a cluster bootstrap (multinomial cluster weights; within strata if given, which gives the
    'season- and game-clustered' two-stage version when strata = season and the season level is resampled too).
    Returns (mean, se)."""
    v = np.asarray(values, float)
    _u, inv = np.unique(cluster, return_inverse=True)
    s = np.bincount(inv, weights=v)
    n = np.bincount(inv).astype(float)
    rng = np.random.default_rng(seed)
    if strata is None:
        W = rng.multinomial(len(_u), np.full(len(_u), 1.0 / len(_u)), size=B).astype(float)
    else:
        st = np.asarray(strata)
        cst = np.zeros(len(_u), dtype=st.dtype)
        cst[inv] = st
        W = np.zeros((B, len(_u)))
        levels = np.unique(cst)
        for b in range(B):
            pick = rng.choice(levels, size=len(levels), replace=True)      # season level
            for lv in pick:
                idx = np.nonzero(cst == lv)[0]
                W[b, idx] += rng.multinomial(len(idx), np.full(len(idx), 1.0 / len(idx)))
    reps = (W @ s) / np.maximum(W @ n, 1e-12)
    return float(s.sum() / n.sum()), float(reps.std(ddof=1))


def logit(p):
    p = np.clip(p, 1e-9, 1 - 1e-9)
    return np.log(p / (1 - p))


def bh_reject(pvals, q=0.10):
    """Benjamini-Hochberg: boolean reject array"""
    p = np.asarray(pvals, float)
    m = len(p)
    order = np.argsort(p)
    thresh = q * (np.arange(1, m + 1) / m)
    passed = p[order] <= thresh
    k = np.max(np.nonzero(passed)[0]) + 1 if passed.any() else 0
    rej = np.zeros(m, bool)
    rej[order[:k]] = True
    return rej
