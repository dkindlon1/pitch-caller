"""A0 question 5: fastball whiffs per swing vs speed, held out by season (HS archive, read-only).

Speed relative to his norm = pitch speed minus the pitcher's mean fastball speed that season (at least 10 readings), the
definition of docs/RESEARCH_hs_data_analysis_2026-11-22.md and hitter_data/fit_count_hs.py.
Fit season 2022; held-out season 2023. Loop hard limit 2: HS 2022-2023 only (2024, 2025, 2026 stay closed); all reads
go through hs_open.py, which refuses any other season and runs the repo's 2026 guard. Ranges: bootstrap over pitcher-seasons (pitches of one pitcher-season
stay together). Run: python -I v14/analytics/q5_velo.py [n_boot]
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hs_open

NB = int(sys.argv[1]) if len(sys.argv) > 1 else 400
FIT, HOLD = (2022,), (2023,)
rng = np.random.default_rng(20261217)

con = hs_open.connect()
rows = con.execute(f"""
  select g.season, p.pitcher_id, p.velo, p.letter, p.balls, p.strikes
  from hs_pitch p join hs_games g on g.game_id = p.game_id
  where {hs_open.OPEN_SQL} and p.pitch_type = 'Fastball' and p.velo is not null and p.velo between 40 and 100 and p.pitcher_id is not null
""").fetchall()
season = hs_open.check([r[0] for r in rows], 'q5 fastballs'); pid = np.array([r[1] for r in rows]); velo = np.array([r[2] for r in rows], float)
letter = np.array([r[3] for r in rows]); strikes = np.array([r[5] if r[5] is not None else 0 for r in rows])
print(f'fastballs with a speed: {len(rows):,}')

# pitcher-season groups and his norm
key = np.char.add(np.char.add(season.astype(str), '|'), pid.astype(str))
uk, inv = np.unique(key, return_inverse=True)
cnt = np.bincount(inv); mean = np.bincount(inv, weights=velo) / cnt
ok = cnt[inv] >= 10
rel = velo - mean[inv]
swing = np.isin(letter, ['S', 'F', 'X'])
whiff = letter == 'S'
m = ok & swing
S, R, W, G, K2 = season[m], rel[m], whiff[m].astype(float), inv[m], (strikes[m] == 2).astype(float)
MV = mean[G]
print(f'swings at fastballs with a norm (10+ readings that season): {m.sum():,}; pitcher-seasons: {len(np.unique(G)):,}')
for yrs, name in ((FIT, 'fit'), (HOLD, 'held out')):
    sel = np.isin(S, yrs)
    print(f'  {name} {yrs}: swings {sel.sum():,}, pitcher-seasons {len(np.unique(G[sel])):,}')

def logit_fit(X, y, w=None, it=25):
    b = np.zeros(X.shape[1])
    w = np.ones(len(y)) if w is None else w
    for _ in range(it):
        p = 1 / (1 + np.exp(-X @ b))
        H = (X * (w * p * (1 - p))[:, None]).T @ X
        g = X.T @ (w * (y - p))
        step = np.linalg.solve(H, g)
        b += step
        if np.abs(step).max() < 1e-10: break
    return b

def design(R, K2):
    return np.column_stack([np.ones_like(R), R, K2])

BINS = [(-99, -3), (-3, -1), (-1, 1), (1, 3), (3, 99)]
LAB = ['3+ below', '1-3 below', 'within 1', '1-3 above', '3+ above']
def bin_rates(sel):
    out = []
    for lo, hi in BINS:
        s = sel & (R > lo) & (R <= hi) if lo > -99 else sel & (R <= hi)
        if hi == 99: s = sel & (R > lo)
        out.append((W[s].mean() if s.sum() else float('nan'), int(s.sum())))
    return out

def cluster_boot(sel, fn):
    gs = np.unique(G[sel]); idx_by = {}
    order = np.argsort(G[sel], kind='stable'); gsel = G[sel][order]; rows_sel = np.nonzero(sel)[0][order]
    starts = np.searchsorted(gsel, gs); ends = np.searchsorted(gsel, gs, side='right')
    res = []
    for _ in range(NB):
        pick = rng.integers(0, len(gs), len(gs))
        w = np.zeros(len(W))
        np.add.at(w, rows_sel[np.concatenate([np.arange(starts[i], ends[i]) for i in pick])], 1)
        res.append(fn(w))
    return np.array(res)

fit = np.isin(S, FIT); hold = np.isin(S, HOLD)
print('\nWhiffs per swing on fastballs, by speed vs his norm (bin edges in mph):')
print(f"{'bin':<12}{'fit 2022':>14}{'n':>9}{'held 2023':>14}{'n':>9}{'model on held':>15}")
X = design(R, K2)
bF = logit_fit(X[fit], W[fit])
pred_hold = 1 / (1 + np.exp(-X @ bF))
for lab, (lo, hi), a, b in zip(LAB, BINS, bin_rates(fit), bin_rates(hold)):
    s = hold & ((R <= hi) if lo == -99 else (R > lo) if hi == 99 else ((R > lo) & (R <= hi)))
    print(f'{lab:<12}{a[0]*100:>13.1f}%{a[1]:>9,}{b[0]*100:>13.1f}%{b[1]:>9,}{pred_hold[s].mean()*100:>14.1f}%')

# within-pitcher slope (log-odds of a whiff per swing, per mph over his norm), two-strike indicator as a control.
# Decided by the loop: the slope is fit on swings within 6 mph of his norm (98.9% of them); speeds further off are most
# likely mislabeled pitches or radar misreads, and the relationship is not a straight line out there (table below).
TRIM = 6.0
print('\nSlope sensitivity to how far from his norm a swing may be (log-odds per mph; fit / held out; share of swings kept):')
for lim in (99, 10, 8, 6, 4):
    t = np.abs(R) <= lim
    print(f'  within {lim:>2} mph: fit {logit_fit(X[fit & t], W[fit & t])[1]:.4f}, held out {logit_fit(X[hold & t], W[hold & t])[1]:.4f} ({t.mean()*100:.2f}% of swings)')
tr = np.abs(R) <= TRIM
fit = fit & tr; hold = hold & tr
print(f'\nFrom here on: swings within {TRIM:.0f} mph of his norm only (fit {fit.sum():,}, held out {hold.sum():,}).')
bF = logit_fit(X[fit], W[fit])   # refit on the kept swings (the bin table above used every swing)
def slope(sel):
    def f(w):
        return logit_fit(X[sel], W[sel], w[sel])[1]
    return f
bH = logit_fit(X[hold], W[hold])
print(f'\nWithin-pitcher slope (log-odds per mph, two-strike swings controlled): fit {bF[1]:.4f}, held out {bH[1]:.4f}')
bootF = cluster_boot(fit, slope(fit)); bootH = cluster_boot(hold, slope(hold))
for nm, bo, pt in (('fit', bootF, bF[1]), ('held out', bootH, bH[1])):
    print(f'  {nm}: {pt:.4f}, 80% range {np.percentile(bo,10):.4f} to {np.percentile(bo,90):.4f}, 95% range {np.percentile(bo,2.5):.4f} to {np.percentile(bo,97.5):.4f} ({NB} resamples by pitcher-season)')
# held-out log-likelihood gain of the speed term
def ll(b, sel):
    p = np.clip(1 / (1 + np.exp(-X[sel] @ b)), 1e-12, 1 - 1e-12); return (W[sel] * np.log(p) + (1 - W[sel]) * np.log(1 - p)).sum()
b0 = logit_fit(X[fit][:, [0, 2]], W[fit])
p0 = np.clip(1 / (1 + np.exp(-X[hold][:, [0, 2]] @ b0)), 1e-12, 1 - 1e-12)
ll0 = (W[hold] * np.log(p0) + (1 - W[hold]) * np.log(1 - p0)).sum()
print(f'  held-out log-likelihood gain from the speed term (fit-season coefficients): {ll(bF, hold) - ll0:.1f} over {hold.sum():,} swings')

# what +2 mph over his norm means at the average whiff rate (two-strike mix as in held-out swings)
def plus2(b, sel):
    base = 1 / (1 + np.exp(-(X[sel] @ b) + b[1] * R[sel]))           # at his norm (rel = 0)
    up = 1 / (1 + np.exp(-(X[sel] @ b) + b[1] * R[sel] - 2 * b[1]))
    return base.mean(), up.mean()
a0, a2 = plus2(bF, hold)
lo2 = [plus2(np.array([bF[0], s, bF[2]]), hold) for s in (np.percentile(bootF, 10), np.percentile(bootF, 90))]
print(f'  +2 mph over his norm (fit slope, held-out swings): {a0*100:.1f}% -> {a2*100:.1f}% whiffs per swing '
      f'(+{(a2-a0)*100:.1f} points; 80% range +{(lo2[0][1]-lo2[0][0])*100:.1f} to +{(lo2[1][1]-lo2[1][0])*100:.1f})')

# between pitchers: does a pitcher whose season norm is 2 mph higher get more whiffs? (a different question)
print('\nBetween pitchers (season norm, not day-to-day): whiffs per swing by the pitcher-season mean fastball speed')
for lo, hi in ((0, 70), (70, 74), (74, 78), (78, 82), (82, 86), (86, 120)):
    for yrs, nm in ((FIT, 'fit'), (HOLD, 'held')):
        s = np.isin(S, yrs) & (MV >= lo) & (MV < hi)
        print(f'  norm {lo}-{hi} mph {nm}: {W[s].mean()*100:.1f}% of {s.sum():,} swings', end=';')
    print()
Xb = np.column_stack([np.ones_like(MV), MV - 78, K2])
bbF = logit_fit(Xb[fit], W[fit]); bbH = logit_fit(Xb[hold], W[hold])
print(f'  between-pitcher slope (log-odds per mph of season norm): fit {bbF[1]:.4f}, held out {bbH[1]:.4f}')
