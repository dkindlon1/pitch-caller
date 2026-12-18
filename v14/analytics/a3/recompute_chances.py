"""A3b rule 1(b), side 2: recompute one call's six chances, with and without each lever, from the bundle and
DEFINITIONS_a3b.md only. Never imports the module (web/lib/projected*.ts) or A0's tables.js.
Reads app/engine_v14_bundle.json, out/a3b_chances_in.json; compares with out/a3b_chances_module.json.
    python v14/analytics/a3/recompute_chances.py
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
FAMILY = {'FB': 'Fastball', 'SI': 'Fastball', 'FC': 'Fastball', 'SL': 'Slider', 'CB': 'Curveball', 'CH': 'Change-Up'}


def norm(v):
    t = sum(v)
    return [x / t for x in v]


def through_logit(p):
    # step 7: clip, logit, shift 0, back
    q = min(max(p, 1e-12), 1 - 1e-9)
    x = math.log(q / (1 - q)) + 0.0
    return 1 / (1 + math.exp(-x))


def setup_applies(T, pitch, intent, cnt, side, prev):
    sp, pa = T['setup'], T['payoff']
    if prev is None:
        return False
    if sp['kinds'] is not None and prev['kind'] not in sp['kinds']:
        return False
    if sp.get('pitches') == 2:
        return False                      # needs a pitch two back; a projection never has one
    area = sp.get('area')
    if area == 'up' and prev['intent'] != 'chase_up':
        return False                      # the previous spot is always null in a projection
    if area in ('in', 'zone_up'):
        return False
    if sp['strikes'] is not None and prev['count']['strikes'] != sp['strikes']:
        return False
    if sp['count'] is not None and '%d-%d' % (prev['count']['balls'], prev['count']['strikes']) != sp['count']:
        return False
    if sp['result'] is not None and prev['result'] != sp['result']:
        return False
    if pa['kinds'] is not None and pitch['kind'] not in pa['kinds']:
        return False
    if pa['intent'] is not None and pa['intent'] != intent:
        return False
    if pa['count'] is not None and pa['count'] != cnt:
        return False
    if T['side'] != 'any' and T['side'] != side:
        return False
    if T['kind'] == 'bonus':
        if not pitch['shape']:
            return False
        mine = pitch['kind'] + ' ' + pitch['shape']
        theirs = (prev['kind'] + ' ' + prev['shape']) if prev.get('shape') else None
        return any((q['setup'] is None or q['setup'] == theirs) and q['payoff'] == mine and (q['side'] == 'any' or q['side'] == side)
                   for q in T['pairs'])
    return True


def profile_applies(P, pitch, intent, side):
    if not pitch['shape'] or P['kind'] != pitch['kind'] or P['tag'] != pitch['shape']:
        return False
    if P['applies'] == 'platoon':
        return P['side'] == side
    if P['applies'] == 'chase':
        return P['intent'] == intent
    return False


def chances(B, sit, lever):
    pitch, cnt, side, intent, hist, prev = sit['pitch'], sit['cnt'], sit['side'], sit['intent'], sit['hist'], sit['prev']
    t = FAMILY[pitch['kind']]
    g = B['grades']
    r = [1.0] * 6
    if pitch['strike_grade'] is not None:
        r[0] = math.exp(-g['g_ball'][t] * (pitch['strike_grade'] - g['center']))
    if pitch['confidence_grade'] is not None:
        r[3] = math.exp(g['g_miss'][t] * (pitch['confidence_grade'] - g['center']))
    h = hist['by_kind'].get(t) if hist else None
    if h and h['n'] > 0:
        r = [r[o] + (h['n'] / (h['n'] + B['k'][o])) * (h['O'][o] / h['E'][o] - r[o]) for o in range(6)]
    if 'ball_mult' in lever:
        r[0] *= lever['ball_mult']
    if 'whiff_mult' in lever:
        r[3] *= lever['whiff_mult']
    a = B['groups']['ratio']['any']
    q = [a[0], a[1], a[2], a[3], a[4], a[5]]
    p = norm([B['base'][cnt][t][o] * r[o] * q[o] for o in range(6)])
    p[0] = through_logit(p[0])
    p[3] = through_logit(p[3])
    p = norm(p)
    if intent != 'strike':
        ch = B['chase'][t][intent][B['count_groups'][cnt]]
        p = norm([p[o] * ch[o] for o in range(6)])
    ratio, ids = [1.0] * 6, []
    for T in B['setups']:
        if setup_applies(T, pitch, intent, cnt, side, prev):
            ids.append(T['id'])
            ratio = [ratio[o] * T['ratio'][o] for o in range(6)]
    for P in B['profiles']:
        if profile_applies(P, pitch, intent, side):
            ids.append(P['id'])
            ratio = [ratio[o] * P['ratio'][o] for o in range(6)]
    if ids:
        p = norm([p[o] * ratio[o] for o in range(6)])
    return p, ids


def main():
    with open(os.path.join(ROOT, 'app', 'engine_v14_bundle.json'), encoding='utf8') as f:
        B = json.load(f)
    with open(os.path.join(HERE, 'out', 'a3b_chances_in.json'), encoding='utf8') as f:
        ins = json.load(f)
    with open(os.path.join(HERE, 'out', 'a3b_chances_module.json'), encoding='utf8') as f:
        mod = json.load(f)
    worst, sets, term_diff, with_setup, with_profile, by_lever = 0.0, 0, 0, 0, 0, {}
    for sit, m in zip(ins, mod):
        for name, lever in sit['levers'].items():
            p, ids = chances(B, sit, lever)
            d = max(abs(a - b) for a, b in zip(p, m[name]['P']))
            worst = max(worst, d)
            by_lever[name] = max(by_lever.get(name, 0.0), d)
            if sorted(ids) != sorted(m[name]['terms']):
                term_diff += 1
            sets += 1
            if name == 'none':
                if any(not (i.startswith('platoon') or i.startswith('chase')) for i in ids):
                    with_setup += 1
                if any(i.startswith('platoon') or i.startswith('chase') for i in ids):
                    with_profile += 1
    lines = ['A3b rule 1(b): independent recompute of the per-pitch chances (bundle + DEFINITIONS_a3b.md) vs the module',
             'situations: %d; chance sets compared: %d (none, command, missing bats, velocity on fastballs)' % (len(ins), sets),
             'situations with a setup term: %d; with a profile term: %d' % (with_setup, with_profile),
             'term lists that differ: %d' % term_diff,
             'largest difference: %.3g (%s)' % (worst, ', '.join('%s %.3g' % (k, v) for k, v in sorted(by_lever.items())))]
    ok = len(ins) == len(mod) and term_diff == 0 and worst <= 1e-12
    lines.append('RESULT: %s' % ('MATCH (largest difference at most 1e-12)' if ok else 'MISMATCH'))
    out = '\n'.join(lines) + '\n'
    with open(os.path.join(HERE, 'out', 'a3b_recompute_chances.txt'), 'w', encoding='utf8', newline='\n') as f:
        f.write(out)
    print(out, end='')


if __name__ == '__main__':
    main()
