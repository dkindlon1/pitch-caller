"""Independent recompute of the A2 History numbers.

Reads out/a2_raw.json, recomputes every History number in v14/analytics/a2/DEFINITIONS.md straight from the raw rows,
and compares every leaf against out/a2_module.json with exact equality. Standard library only. Written from
DEFINITIONS.md alone (it does not read or import the module under test). Game rows come from the independent A1
recompute (v14/analytics/a1/recompute.py), source "all".

Run: python v14/analytics/a2/recompute_history.py
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
RAW = os.path.join(OUT, 'a2_raw.json')
MOD = os.path.join(OUT, 'a2_module.json')
TXT = os.path.join(OUT, 'a2_recompute.txt')

sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'a1'))
from recompute import (pitchiq_rows, trackman_rows, source_rows, is_strike, is_quality, is_unknown,  # noqa: E402
                       js_round, is_num, compare)

SECTIONS = ['points', 'versions', 'marks', 'suggestions', 'dismissed', 'compare', 'other']
MEASURES = ['velo', 'ivb', 'hb', 'spin', 'relH', 'relS']
FIELD = {'velo': 'velo_mph', 'ivb': 'ivb_in', 'hb': 'hb_in', 'spin': 'spin_rpm', 'relH': 'rel_height_ft',
         'relS': 'rel_side_ft'}
Z = 1.2815515655446004
JUMP = {'ivb': 5, 'hb': 5, 'spin': 400, 'velo': 3}
FLOOR = {'ivb': 1.3, 'hb': 1.3, 'spin': 73, 'velo': 0.8}


# ---------- rounding (JavaScript Math.round semantics) ----------

def r1(x):
    return js_round(x * 10) / 10


def r2(x):
    return js_round(x * 100) / 100


def r3(x):
    return js_round(x * 1000) / 1000


def rwhole(x):
    return js_round(x)


ROUND = {'velo': r1, 'ivb': r1, 'hb': r1, 'spin': rwhole, 'relH': r2, 'relS': r2}


# ---------- matching ----------

def upload_pitch(u, arsenal):
    t = u.get('pitch_type')
    if isinstance(t, str) and t != '':
        for P in arsenal:
            if P.get('type') == t:
                return P
    if t is not None:
        for P in arsenal:
            if P.get('name') == t:
                return P
    return None


def game_rows(p):
    # DEFINITIONS "Game rows": TrackMan pitch_name = name of the arsenal pitch whose type equals the row's pitch_type
    ups = []
    for u in p['uploads']:
        u2 = dict(u)
        t = u.get('pitch_type')
        nm = None
        if isinstance(t, str) and t != '':
            for P in p['pitches']:
                if P.get('type') == t:
                    nm = P['name']
                    break
        u2['pitch_name'] = nm
        ups.append(u2)
    q = dict(p, uploads=ups)
    return source_rows(pitchiq_rows(q), trackman_rows(q), 'all')


# ---------- shape ----------

def shape(rows):
    out = {'n': len(rows)}
    for m in MEASURES:
        vals = [u[FIELD[m]] for u in rows if is_num(u.get(FIELD[m]))]
        if vals:
            # DEFINITIONS: hundredths summed as whole numbers, rounded half up exactly
            S = sum(js_round(v * 100) for v in vals)
            u = 1 if m == 'spin' else 100 if m in ('relH', 'relS') else 10
            n = len(vals)
            out[m] = {'n': n, 'avg': ((2 * S * u + 100 * n) // (200 * n)) / u}
        else:
            out[m] = None
    return out


# ---------- results ----------

def range_rate(k, n):
    if n < 10:
        return {'k': k, 'n': n, 'pct': None, 'lo': None, 'hi': None}
    p = k / n
    z2 = Z * Z
    d = 1 + z2 / n
    c = (p + z2 / (2 * n)) / d
    h = Z * math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / d
    return {'k': k, 'n': n, 'pct': js_round(k / n * 1000) / 10, 'lo': r1(100 * max(0, c - h)), 'hi': r1(100 * min(1, c + h))}


def is_swing(r):
    return r['res'] in ('whiff', 'foul', 'play')


def results_of(G):
    swings = [r for r in G if is_swing(r)]
    known = [r for r in G if not is_unknown(r)]
    return {
        'pitches': len(G), 'swings': len(swings),
        'strike': range_rate(sum(1 for r in G if is_strike(r)), len(G)),
        'whiff': range_rate(sum(1 for r in swings if r['res'] == 'whiff'), len(swings)),
        'quality': range_rate(sum(1 for r in known if is_quality(r)), len(known)),
    }


def in_version(d, v):
    return (v['from'] is None or d >= v['from']) and (v['to'] is None or d < v['to'])


def count_group(r):
    b, s = r['balls'], r['strikes']
    if b == 0 and s == 0:
        return '0-0'
    if b == 3:
        return 'three'
    if s == 2:
        return 'two'
    if s > b:
        return 'ahead'
    if b > s:
        return 'behind'
    return 'even'


GROUPS = ['0-0', 'three', 'two', 'ahead', 'behind', 'even']


def mix(a, b):
    if not a or not b:
        return None
    ca = {g: 0 for g in GROUPS}
    cb = {g: 0 for g in GROUPS}
    for r in a:
        ca[count_group(r)] += 1
    for r in b:
        cb[count_group(r)] += 1
    # exact, per DEFINITIONS.md: S / (2 na nb) rounded half up to three decimals with whole numbers
    na, nb = len(a), len(b)
    S = sum(abs(ca[g] * nb - cb[g] * na) for g in GROUPS)
    D = 2 * na * nb
    return ((2000 * S + D) // (2 * D)) / 1000


# ---------- per pitch ----------

def sign(x):
    return (x > 0) - (x < 0)


def suggestions(points, starts):
    def stretch(d):
        return sum(1 for s in starts if s <= d)
    st = [stretch(pt['date']) for pt in points]
    out = []
    start = 0
    for j, pt in enumerate(points):
        if j > 0 and st[j] != st[j - 1]:
            start = j
        if pt['n'] < 5:
            continue
        nxt = None
        for k in range(j + 1, len(points)):
            if st[k] != st[j]:
                break
            if points[k]['n'] >= 5:
                nxt = points[k]
                break
        if nxt is None:
            continue

        def usable(day, m):
            return day[m] is not None and day[m]['n'] >= 5
        fired = []
        for m in ('ivb', 'hb', 'spin', 'velo'):
            if not (usable(pt, m) and usable(nxt, m)):
                continue
            base = [points[i][m]['avg'] for i in range(start, j) if usable(points[i], m)]
            if len(base) < 2:
                continue
            tot = 0
            for v in base:
                tot += v
            b = tot / len(base)
            ss = 0
            for v in base:
                ss += (v - b) * (v - b)
            sd = math.sqrt(ss / (len(base) - 1))
            s = max(sd, FLOOR[m])
            d1 = pt[m]['avg'] - b
            d2 = nxt[m]['avg'] - b
            if (abs(d1) >= JUMP[m] and abs(d1) / s >= 3 and sign(d2) == sign(d1) and abs(d2) >= JUMP[m]
                    and abs(d2) / s >= 3):
                fired.append({'measure': m, 'before': ROUND[m](b), 'after': pt[m]['avg'], 'change': ROUND[m](pt[m]['avg'] - ROUND[m](b)),
                              'z': r1(abs(d1) / s)})
        if fired:
            out.append({'date': pt['date'], 'confirmedBy': nxt['date'], 'measures': fired})
            start = j
    return out


def rate_cmp(before, after, comparable):
    if before['pct'] is None or after['pct'] is None:
        return {'before': before, 'after': after, 'diff': None, 'label': 'not enough yet', 'overlap': None}
    if not comparable:
        return {'before': before, 'after': after, 'diff': None, 'label': 'not comparable', 'overlap': None}
    return {'before': before, 'after': after, 'diff': r1(after['pct'] - before['pct']), 'label': 'early sign',
            'overlap': before['lo'] <= after['hi'] and after['lo'] <= before['hi']}


def comparison(versions, grows):
    if len(versions) < 2:
        return None
    A, B = versions[-2], versions[-1]
    sh = {}
    for m in MEASURES:
        a, b = A['shape'][m], B['shape'][m]
        if a is not None and b is not None:
            sh[m] = {'before': a['avg'], 'after': b['avg'], 'change': ROUND[m](b['avg'] - a['avg'])}
        else:
            sh[m] = None
    sides = {}
    for s in ('R', 'L'):
        a = [r for r in grows if r['side'] == s and in_version(r['date'], A)]
        b = [r for r in grows if r['side'] == s and in_version(r['date'], B)]
        mx = mix(a, b)
        comp = mx is not None and mx <= 0.25
        o = {'before': len(a), 'after': len(b), 'mix': mx, 'comparable': comp}
        for key in ('strike', 'whiff', 'quality'):
            o[key] = rate_cmp(A['results'][s][key], B['results'][s][key], comp)
        sides[s] = o
    cands = []
    for s in ('R', 'L'):
        o = sides[s]
        tot = o['before'] + o['after']
        if tot > 0:
            early = sum(1 for key in ('strike', 'whiff', 'quality') if o[key]['label'] == 'early sign')
            cands.append((early, tot, 1 if s == 'R' else 0, s))
    headline = max(cands)[3] if cands else None
    return {'before': A['no'], 'after': B['no'], 'shape': sh, 'shapeMeasured': any(v is not None for v in sh.values()),
            'sides': sides, 'mainSide': headline}


def pitch_history(P, prow, grows_all, pmarks_all):
    # A3a (DEFINITIONS "Not a change"): a dismissed row is not a mark; it only hides that day's suggestion
    pmarks = [mk for mk in pmarks_all if mk.get('status') != 'dismissed']
    dismissed = sorted([mk for mk in pmarks_all if mk.get('status') == 'dismissed'], key=lambda mk: (mk['starts_on'], mk['id']))
    off = set(mk['starts_on'] for mk in dismissed)
    days = sorted(set(u['session_date'] for u in prow))
    points = []
    for d in days:
        rs = [u for u in prow if u['session_date'] == d]
        pt = {'date': d, 'sessions': sorted(set(u['session_type'] for u in rs))}
        pt.update(shape(rs))
        points.append(pt)
    starts = sorted(set(mk['starts_on'] for mk in pmarks))
    marks = sorted(pmarks, key=lambda mk: (mk['starts_on'], mk['id']))
    grows = [r for r in grows_all if r['key'] == P['id'] or r['name'] == P['name']]
    bounds = [None] + starts
    versions = []
    for i, fr in enumerate(bounds):
        to = starts[i] if i < len(starts) else None
        v = {'no': i + 1, 'from': fr, 'to': to}
        v['mark'] = None if fr is None else next(mk for mk in marks if mk['starts_on'] == fr)
        v['shape'] = shape([u for u in prow if in_version(u['session_date'], v)])
        g = [r for r in grows if in_version(r['date'], v)]
        v['results'] = {'all': results_of(g), 'R': results_of([r for r in g if r['side'] == 'R']),
                        'L': results_of([r for r in g if r['side'] == 'L'])}
        versions.append(v)
    return {'id': P['id'], 'name': P['name'], 'kind': P['kind'], 'points': points, 'versions': versions,
            'marks': marks, 'suggestions': [s for s in suggestions(points, starts) if s['date'] not in off],
            'dismissed': dismissed, 'compare': comparison(versions, grows),
            'uploads': len(points)}


def history(p):
    arsenal = p['pitches']
    ids = set(P['id'] for P in arsenal)
    live = [u for u in p['uploads'] if not u.get('excluded')]
    owner = [upload_pitch(u, arsenal) for u in live]
    grows = game_rows(p)
    pitches = []
    for P in arsenal:
        prow_all = [u for u, o in zip(live, owner) if o is P]
        prow = [u for u in prow_all if not u.get('developing')]   # DEFINITIONS: developing rows stay out of the shape
        pmarks = [mk for mk in p['marks'] if mk['pitch_id'] == P['id']]
        ph = pitch_history(P, prow, grows, pmarks)
        ph['developing'] = len(prow_all) - len(prow)
        pitches.append(ph)
    um = {}
    for u, o in zip(live, owner):
        if o is None:
            um[u.get('pitch_type')] = um.get(u.get('pitch_type'), 0) + 1
    unmatched = [{'type': t, 'n': n} for t, n in sorted(um.items(), key=lambda kv: (-kv[1], str(kv[0])))]
    return {'pitches': pitches, 'uploadDays': len(set(u['session_date'] for u in live)),
            'marks': sum(1 for mk in p['marks'] if mk['pitch_id'] in ids and mk.get('status') != 'dismissed'), 'unmatched': unmatched}


# ---------- comparing ----------

def main():
    with open(RAW, encoding='utf8') as f:
        raw = json.load(f)
    with open(MOD, encoding='utf8') as f:
        mod = json.load(f)
    pitchers = {p['id']: p for p in raw['pitchers']}
    sec = {s: [0, 0] for s in SECTIONS}
    mism = []
    total = 0
    ok = 0
    if [d['pitcher'] for d in mod] != [p['id'] for p in raw['pitchers']]:
        mism.append(('*', 'pitcher order', [p['id'] for p in raw['pitchers']], [d['pitcher'] for d in mod]))
        total += 1
    for d in mod:
        pid = d['pitcher']
        mine = history(pitchers[pid])
        theirs = d['history']
        pm = []

        def tally(section, a, b, path):
            out = []
            n = compare(a, b, path, out)
            sec[section][0] += n
            sec[section][1] += n - len(out)
            pm.extend(out)
            return n
        n = 0
        # pitcher-level fields and object keys -> "other"
        if sorted(mine.keys()) != sorted(theirs.keys()):
            pm.append(('history{keys}', sorted(mine.keys()), sorted(theirs.keys())))
            sec['other'][0] += 1
            n += 1
        for key in ('uploadDays', 'marks', 'unmatched'):
            n += tally('other', mine.get(key), theirs.get(key), key)
        mp, tp = mine['pitches'], theirs.get('pitches')
        if not isinstance(tp, list) or len(mp) != len(tp):
            pm.append(('pitches[len]', len(mp), len(tp) if isinstance(tp, list) else tp))
            sec['other'][0] += 1
            n += 1
            tp = tp if isinstance(tp, list) else []
        for i in range(min(len(mp), len(tp))):
            a, b = mp[i], tp[i]
            base = 'pitches[%d]' % i
            if sorted(a.keys()) != sorted(b.keys()):
                pm.append((base + '{keys}', sorted(a.keys()), sorted(b.keys())))
                sec['other'][0] += 1
                n += 1
            for key in a:
                if key not in b:
                    continue
                s = key if key in SECTIONS else 'other'
                n += tally(s, a[key], b[key], base + '.' + key)
        total += n
        if not pm:
            ok += 1
        for m in pm:
            mism.append((pid,) + m)
    lines = []
    lines.append('A2 independent recompute (from DEFINITIONS.md + out/a2_raw.json) vs out/a2_module.json')
    lines.append('pitchers compared: %d (all fields equal: %d)' % (len(mod), ok))
    lines.append('leaf values compared: %d' % total)
    lines.append('matching: %d' % (total - len(mism)))
    lines.append('mismatching: %d' % len(mism))
    lines.append('per section (compared / matching):')
    for s in SECTIONS:
        lines.append('  %-12s %7d / %7d' % (s, sec[s][0], sec[s][1]))
    if mism:
        lines.append('first %d mismatches (pitcher | path | mine | module):' % min(20, len(mism)))
        for m in mism[:20]:
            lines.append('  %s | %s | %s | %s' % (m[0], m[1], json.dumps(m[2]), json.dumps(m[3])))
        lines.append('RESULT: MISMATCH')
    else:
        lines.append('RESULT: ALL MATCH')
    text = '\n'.join(lines) + '\n'
    sys.stdout.write(text)
    with open(TXT, 'w', encoding='utf8', newline='') as f:
        f.write(text)
    return 0 if not mism else 1


if __name__ == '__main__':
    sys.exit(main())
