"""A0 review: recompute the question 3 and 4 numbers a second way, straight from out/q34_raw.jsonl (no shared code with
q34_summary.js), and compare with what q34_summary.js printed (out/q34_summary.txt). Prints MATCH or DIFF per number.
Run: python -I v14/analytics/review_q34.py
"""
import json, re
import numpy as np

import sys
RAW = sys.argv[1] if len(sys.argv) > 1 else 'q34_raw.jsonl'
SUM = sys.argv[2] if len(sys.argv) > 2 else 'q34_summary.txt'
rows = [json.loads(l) for l in open('v14/analytics/out/' + RAW, encoding='utf8') if l.strip()]
summ = open('v14/analytics/out/' + SUM, encoding='utf8').read()
Ns = sorted({r['N'] for r in rows})
print(f'rows {len(rows)}, pitchers {len({r["i"] for r in rows})}')

def med(a):
    return float(np.median(np.array(a, float)))

def fmt(m, v):
    return f'{v:.3f}' if m == 'runs_per_7' else f'{100 * v:.2f}'

def pct(a, b):
    return f'{100 * a / b:.1f}%'

ok = bad = 0
results = []
titles = {('f_strike', 'strike'): 'FORECAST from his pitches: strike grade +1', ('f_conf', 'conf'): 'FORECAST from his pitches: confidence grade +1',
          ('c_strike', 'strike'): 'MEASURED CHANGE, before vs after, strike grade +1', ('c_conf', 'conf'): 'MEASURED CHANGE, before vs after, confidence grade +1',
          ('c_none', None): 'MEASURED CHANGE, nothing planted'}
for (case, tk), title in titles.items():
    if case not in rows[0]['point']:
        continue
    block = summ.split(title, 1)[1]
    block = block.split('\n\n', 1)[0]
    for m in ['runs_per_7', 'K_pct', 'BB_pct']:
        mlines = [l for l in block.split(f'  {m} (', 1)[1].splitlines()[2:2 + len(Ns)]]
        for N, line in zip(Ns, mlines):
            R = [r for r in rows if r['N'] == N]
            tr = np.array([r['truth'][tk][m] if tk else 0.0 for r in R])
            pt = np.array([r['point'][case][m] for r in R])
            rg = np.array([r['ranges'][case][m] for r in R])
            h80 = int(((rg[:, 1] <= tr) & (tr <= rg[:, 2])).sum()); h95 = int(((rg[:, 0] <= tr) & (tr <= rg[:, 3])).sum())
            mine = [str(N), fmt(m, med(tr)), fmt(m, med(pt)), fmt(m, med(rg[:, 2] - rg[:, 1])), pct(h80, len(R)), pct(h95, len(R))]
            if tk:
                wrong = int(((np.sign(pt) != np.sign(tr)) & (pt != 0)).sum()); mine.append(pct(wrong, len(R)))
            cells = [c.strip() for c in line.split('|')]
            theirs = cells[:len(mine)]
            same = theirs == mine
            ok += same; bad += (not same)
            if not same: print('DIFF', title, m, N, 'summary:', theirs, 'review:', mine)
# labels
lab = summ.split('LABELS on a measured change', 1)[1].split('\n\n', 1)[0].splitlines()[2:] if 'LABELS on a measured change' in summ else []
for line in lab:
    c = [x.strip() for x in line.split('|')]
    N = int(c[0]); case = {'nothing planted': 'c_none', 'strike +1': 'c_strike', 'confidence +1': 'c_conf'}[c[1]]
    R = [r for r in rows if r['N'] == N]
    rg = np.array([r['ranges'][case]['runs_per_7'] for r in R])
    mine = [pct(int((rg[:, 3] < 0).sum()), len(R)), pct(int((rg[:, 2] < 0).sum()), len(R)), pct(int((rg[:, 0] > 0).sum()), len(R))]
    same = c[2:5] == mine
    ok += same; bad += (not same)
    if not same: print('DIFF labels', N, case, c[2:5], mine)
print(f'numbers checked: {ok + bad}; MATCH {ok}; DIFF {bad}')
print('REVIEW CLEAN' if bad == 0 else 'REVIEW NOT CLEAN')
