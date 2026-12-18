"""A3b recalibration verify rule 7: an independent read of out/a3b_reverify_rows.jsonl. Written from
PASS_RULES_a3b_recal.md only; does not import the summary script or the module. Builds every range from the row's point
estimate, its 10th and 90th percentiles and the fitted curves in out/a3b_fit.json, then counts coverage and false gains
and compares them with out/a3b_reverify_counts.json (the summary script's counts).
    python v14/analytics/a3/read_a3b_recal.py
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
M = ['runs_per_7', 'K_pct', 'BB_pct', 'strike_pct', 'quality_strike_pct']
MINS = {'command': 50, 'missing_bats': 100, 'velocity': 100}


def curve(c, n, lo):
    return math.exp(c['a'] + c['b'] * math.log(min(400, max(lo, n)) / 100.0))


def rng(pt, q0, q1, w):
    return min(pt, pt - w * (pt - q0)), max(pt, pt + w * (q1 - pt))


def main():
    with open(os.path.join(HERE, 'out', 'a3b_fit.json'), encoding='utf8') as f:
        fit = json.load(f)
    with open(os.path.join(HERE, 'out', 'a3b_reverify_counts.json'), encoding='utf8') as f:
        theirs = json.load(f)
    rows = []
    with open(os.path.join(HERE, 'out', 'a3b_reverify_rows.jsonl'), encoding='utf8') as f:
        for line in f:
            if line.strip():
                rows.append(json.loads(line))
    sizes = sorted({r['N'] for r in rows})
    mine = {'coverage': {}, 'change': {}}
    printed_off = 0
    for lever in ('command', 'missing_bats', 'velocity'):
        for n in sizes:
            xs = [r for r in rows if r['N'] == n and lever in r['levers'] and 'point' in r['levers'][lever]]
            if not xs:
                continue
            c = {'n': len(xs)}
            for k in M:
                hit = 0
                for r in xs:
                    x = r['levers'][lever]
                    w = 1.0 if lever == 'velocity' else curve(fit[lever][k], x['n'], MINS[lever])
                    lo, hi = rng(x['point'][k], x['q'][k][0], x['q'][k][1], w)
                    if abs(lo - x['range'][k][0]) > 1e-12 or abs(hi - x['range'][k][1]) > 1e-12:
                        printed_off += 1
                    t = r['truth'][lever][k]
                    if lo <= t <= hi:
                        hit += 1
                c[k] = hit
            mine['coverage']['%s|%d' % (lever, n)] = c
    for n in sizes:
        xs = [r for r in rows if r['N'] == n]
        w = curve(fit['change'], n, 50)
        d = {'n': len(xs)}
        for case in ('none', 'command', 'missing_bats'):
            hold = gain = 0
            for r in xs:
                m = r['measured'][case]
                lo, hi = rng(m['point'], m['q10'], m['q90'], w)
                if lo <= m['truth'] <= hi:
                    hold += 1
                if hi < 0:
                    gain += 1
            d['hold_' + case] = hold
            d['gain_' + case] = gain
        mine['change'][str(n)] = d
    lines = ['A3b recalibration: independent Python read of the verify rows (%d rows, %d pitchers)' % (len(rows), len({r['i'] for r in rows})),
             'printed ranges that differ from the ranges rebuilt from the fit file: %d' % printed_off, '',
             'coverage of the true change (runs per 7 / K%% / BB%%), counts out of pitchers:']
    for key in sorted(mine['coverage'], key=lambda s: (s.split('|')[0], int(s.split('|')[1]))):
        c = mine['coverage'][key]
        lines.append('  %-18s %4d  %s' % (key, c['n'], '  '.join('%5.1f%%' % (100.0 * c[k] / c['n']) for k in ('runs_per_7', 'K_pct', 'BB_pct'))))
    lines.append('false gain (nothing planted, range below zero), from 50 up:')
    for n in sizes:
        d = mine['change'][str(n)]
        lines.append('  %4d  %5.1f%%  (planted command held %5.1f%%, missing bats %5.1f%%)' % (n, 100.0 * d['gain_none'] / d['n'], 100.0 * d['hold_command'] / d['n'], 100.0 * d['hold_missing_bats'] / d['n']))
    same = mine['coverage'] == theirs['coverage'] and mine['change'] == theirs['change'] and printed_off == 0
    lines.append('')
    lines.append('RESULT: %s' % ('SAME COUNTS as the summary script, every lever, size and case' if same else 'DIFFERENT from the summary script'))
    out = '\n'.join(lines) + '\n'
    with open(os.path.join(HERE, 'out', 'a3b_reverify_python.txt'), 'w', encoding='utf8', newline='\n') as f:
        f.write(out)
    print(out, end='')


if __name__ == '__main__':
    main()
