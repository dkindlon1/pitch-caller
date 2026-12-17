"""Independent recompute of the A1 Now numbers.

Reads out/a1_raw.json, recomputes every number in DEFINITIONS.md straight from the raw rows, and compares against
out/a1_module.json field by field with exact equality. Standard library only. Written from DEFINITIONS.md alone
(it does not read or import the module under test).

Run: python v14/analytics/a1/recompute.py
"""
import calendar
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
RAW = os.path.join(OUT, 'a1_raw.json')
MOD = os.path.join(OUT, 'a1_module.json')
TXT = os.path.join(OUT, 'a1_recompute.txt')

SIX = ('ball', 'cstrike', 'whiff', 'foul', 'play', 'hbp')
HITS = ('1B', '2B', '3B', 'HR')
COUNT_RE = re.compile(r'^[0-3]-[0-2]$')
COUNT_ORDER = ['0-0', '1-0', '2-0', '3-0', '0-1', '1-1', '2-1', '3-1', '0-2', '1-2', '2-2', '3-2']
SECTIONS = ['summary', 'quality', 'zone', 'byCount', 'putAway', 'flow', 'pressure', 'scorecard', 'command', 'trend',
            'window']


# ---------- numeric helpers (JavaScript semantics) ----------

def is_num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def is_int(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and math.isfinite(x) and x.is_integer()


def js_round(x):
    """JavaScript Math.round: nearest integer, ties toward +infinity (exact, no x + 0.5 rounding error)."""
    f = math.floor(x)
    return f + 1 if x - f >= 0.5 else f


def r1(x):
    return js_round(x * 10) / 10


def r2(x):
    return js_round(x * 100) / 100


def rate(k, n):
    return {'k': k, 'n': n, 'pct': (js_round(k / n * 1000) / 10) if n >= 10 else None}


# ---------- rows ----------

def read_count(e):
    c = e.get('count')
    if isinstance(c, str) and COUNT_RE.match(c):
        return int(c[0]), int(c[2])
    sit = e.get('sit')
    if isinstance(sit, dict):
        b, s = sit.get('balls'), sit.get('strikes')
        if is_int(b) and is_int(s) and 0 <= b <= 3 and 0 <= s <= 2:
            return int(b), int(s)
    return None


def called_cell(e, side):
    left = side == 'L'
    inC = 3 if left else 1
    awC = 1 if left else 3
    off = 0 if left else 4
    aim = e.get('aim')
    if isinstance(aim, dict):
        code = aim.get('spot') if aim.get('intent') == 'strike' else aim.get('intent')
        table = {
            'up': (1, 2), 'down': (3, 2), 'in': (2, inC), 'away': (2, awC), 'up_in': (1, inC), 'up_away': (1, awC),
            'down_in': (3, inC), 'down_away': (3, awC), 'chase_up': (0, 2), 'chase_down': (4, 2),
            'chase_away': (2, off),
        }
        return table.get(code) if isinstance(code, str) else None
    q = e.get('quad')
    if not isinstance(q, str):
        return None
    if q == 'chase':
        return (0, 2) if e.get('kind') in ('FB', 'SI', 'FC') else (4, 2)
    table = {'middle': (2, 2), 'down-middle': (3, 2), 'up-in': (1, inC), 'up-away': (1, awC), 'down-in': (3, inC),
             'down-away': (3, awC)}
    return table.get(q)


def landed_cell(e):
    lc = e.get('locCell')
    if not (isinstance(lc, list) and len(lc) == 2 and is_int(lc[0]) and is_int(lc[1])):
        return None
    r, c = int(lc[0]), int(lc[1])
    if 0 <= r <= 4 and 0 <= c <= 4:
        return (r, c)
    if (r, c) in ((-1, 2), (2, -1), (2, 5), (5, 2)):
        return (r, c)
    return None


def pa_end_piq(p):
    if p == 'k':
        return 'k'
    if p == 'walk':
        return 'walk'
    if p == 'hbp':
        return 'hbp'
    if p in ('out', 'hit', 'hard'):
        return 'bip'
    return None


ID_TIME = re.compile(r'^[a-z]{3}_([0-9a-z]{8})[0-9a-z]{4,}$')
HHMM = re.compile(r'^([01][0-9]|2[0-3]):[0-5][0-9]$')
DAY_MS = 86400000


def day_ms(d):
    y, m, dd = (int(x) for x in d.split('-'))
    return int(calendar.timegm((y, m, dd, 0, 0, 0))) * 1000


def game_starts(p, game_date):
    # A2a: logged start per game = smallest id time among all its events in the input, inside the date window
    start = {}
    for e in p['events']:
        g = e.get('gameId')
        if g not in game_date:
            continue
        m = ID_TIME.match(str(e.get('id') if e.get('id') is not None else ''))
        if not m:
            continue
        t = int(m.group(1), 36)
        d0 = day_ms(game_date[g])
        if not (d0 - DAY_MS <= t < d0 + 3 * DAY_MS):
            continue
        if g not in start or t < start[g]:
            start[g] = t
    return start


def pitchiq_rows(p):
    game_date = {g['id']: g['date'] for g in p['games']}
    planned = {g['id']: (g.get('time') if isinstance(g.get('time'), str) and HHMM.match(g.get('time')) else None) for g in p['games']}
    starts = game_starts(p, game_date)
    by_id = {x['id']: x for x in p['pitches']}
    by_name = {}
    for x in p['pitches']:
        by_name.setdefault(x['name'], x)
    kept = []
    for e in p['events']:
        t = e.get('type')
        if t is not None and t != 'pitch':
            continue
        if e.get('deletedAt'):
            continue
        if e.get('legacy'):
            continue
        if e.get('res') not in SIX:
            continue
        if e.get('gameId') not in game_date:
            continue
        cnt = read_count(e)
        if cnt is None:
            continue
        kept.append((e, cnt))
    kept.sort(key=lambda t: (t[0]['gameId'], t[0].get('n'), t[0].get('seq') or 0))
    rows = []
    for e, (balls, strikes) in kept:
        thrown = e.get('thrown')
        if thrown and thrown != e.get('pitchName'):
            key = e.get('thrownId') or ('name:' + thrown)
            ev_name = thrown
        else:
            key = e.get('pitchId') or ('name:' + str(e.get('pitchName')))
            ev_name = e.get('pitchName')
        ref = by_name.get(key[5:]) if key.startswith('name:') else by_id.get(key)
        if ref is not None:
            name, kind = ref['name'], ref['kind']
        else:
            name, kind = ev_name, e.get('kind')
        bs = e.get('bs')
        if bs in ('L', 'R'):
            side = bs
        else:
            sit = e.get('sit') if isinstance(e.get('sit'), dict) else {}
            ss = sit.get('same_side')
            ph = e.get('ph') if e.get('ph') in ('L', 'R') else p.get('hand')
            if isinstance(ss, bool) and ph in ('L', 'R'):
                side = ph if ss else ('R' if ph == 'L' else 'L')
            else:
                side = None
        res = e['res']
        out = e.get('out') if (res == 'play' and e.get('out')) else None
        contact = e.get('contact') if (res == 'play' and e.get('contact') in ('weak', 'solid', 'hard')) else None
        sit = e.get('sit') if isinstance(e.get('sit'), dict) else {}
        bases = sit.get('bases')
        outs = sit.get('outs')
        if isinstance(bases, list) and len(bases) == 3 and is_int(outs) and outs in (0, 1, 2):
            situation = ([bool(b) for b in bases], int(outs))
        else:
            situation = None
        landed = landed_cell(e)
        if landed is None:
            inzone = None
        else:
            inzone = 1 <= landed[0] <= 3 and 1 <= landed[1] <= 3
        rv = e.get('radar')
        if rv is None:
            v08 = e.get('v08')
            rv = v08.get('radar') if isinstance(v08, dict) else None
        velo = rv if (is_num(rv) and rv > 40) else None
        rows.append({
            'src': 'pitchiq', 'date': game_date[e['gameId']], 'game': e['gameId'], 'n': e.get('n'),
            'key': key, 'name': name, 'kind': kind, 'side': side, 'balls': balls, 'strikes': strikes, 'res': res,
            'pa': pa_end_piq(e.get('paEnd')), 'out': out, 'contact': contact, 'sit': situation,
            'called': called_cell(e, side), 'landed': landed, 'inzone': inzone, 'velo': velo,
            'start': starts.get(e['gameId']), 'planned': planned.get(e['gameId']),
        })
    return rows


def trackman_rows(p):
    kept = []
    for u in p['uploads']:
        if u.get('session_type') != 'game':
            continue
        if u.get('excluded'):
            continue
        if u.get('balls') is None or u.get('strikes') is None:
            continue
        if u.get('res') not in SIX:
            continue
        kept.append(u)
    kept.sort(key=lambda u: (u['session_date'], u['upload_id'], u['idx']))
    rows = []
    num = {}
    for u in kept:
        d = u['session_date']
        num[d] = num.get(d, 0) + 1
        nm = u.get('pitch_name') or u.get('pitch_type')
        res = u['res']
        balls, strikes = u['balls'], u['strikes']
        if res == 'play':
            pa = 'bip'
        elif res == 'hbp':
            pa = 'hbp'
        elif res == 'ball' and balls == 3:
            pa = 'walk'
        elif res in ('whiff', 'cstrike') and strikes == 2:
            pa = 'k'
        else:
            pa = None
        x, z = u.get('plate_x_ft'), u.get('plate_z_ft')
        inzone = (abs(x) <= 0.83 and 1.5 <= z <= 3.5) if (is_num(x) and is_num(z)) else None
        v = u.get('velo_mph')
        velo = v if (is_num(v) and v > 40) else None
        # Contact: DEFINITIONS.md gives the contact rule under PitchIQ rows only; the TrackMan section does not
        # mention it. Read as the same rule (contact kept only for res play and weak/solid/hard).
        contact = u.get('contact') if (res == 'play' and u.get('contact') in ('weak', 'solid', 'hard')) else None
        rows.append({
            'src': 'trackman', 'date': d, 'game': 'tm:' + d, 'n': num[d], 'key': 'tm:' + str(nm), 'name': nm,
            'kind': u.get('kind'), 'side': u.get('batter_side') if u.get('batter_side') in ('L', 'R') else None,
            'balls': balls, 'strikes': strikes, 'res': res, 'pa': pa, 'out': None, 'contact': contact, 'sit': None,
            'called': None, 'landed': None, 'inzone': inzone, 'velo': velo, 'start': None, 'planned': None,
        })
    return rows


def source_rows(piq, tm, source):
    if source == 'pitchiq':
        rows = list(piq)
    elif source == 'trackman':
        rows = list(tm)
    else:
        dates = set(r['date'] for r in piq)
        # DEFINITIONS (Sources, all): a kept TrackMan row whose name equals the name of a PitchIQ row takes the key of
        # the first PitchIQ row (in input order) with that name. "Input order" read as the order of the PitchIQ rows
        # list (sorted by game id, n, seq), i.e. the input to the all-sources merge. Only the key changes.
        first_key = {}
        for r in piq:
            first_key.setdefault(r['name'], r['key'])
        kept_tm = []
        for r in tm:
            if r['date'] in dates:
                continue
            if r['name'] in first_key:
                r = dict(r, key=first_key[r['name']])
            kept_tm.append(r)
        rows = list(piq) + kept_tm
    idx = {(o['date'], o['game']): i for i, o in enumerate(outing_order(rows))}
    rows.sort(key=lambda r: (idx[(r['date'], r['game'])], r['n']))
    return rows


def outing_order(rows):
    # A2a: DEFINITIONS.md "Outing order"
    info = {}
    for r in rows:
        k = (r['date'], r['game'])
        if k not in info:
            info[k] = {'date': r['date'], 'game': r['game'], 'start': r['start'], 'planned': r['planned']}
        else:
            if info[k]['start'] is None:
                info[k]['start'] = r['start']
            if info[k]['planned'] is None:
                info[k]['planned'] = r['planned']
    out = []
    for d in sorted(set(k[0] for k in info)):
        xs = [v for k, v in info.items() if k[0] == d]
        if len(xs) < 2:
            by = None
            xs.sort(key=lambda x: x['game'])
        elif all(x['start'] is not None for x in xs):
            by = 'logged'
            xs.sort(key=lambda x: (x['start'], x['game']))
        elif all(x['planned'] is not None for x in xs):
            by = 'planned'
            xs.sort(key=lambda x: (x['planned'], x['game']))
        else:
            by = 'entered'
            xs.sort(key=lambda x: x['game'])
        for i, x in enumerate(xs):
            out.append({'date': d, 'game': x['game'], 'gameNo': i + 1, 'ofDay': len(xs), 'by': by})
    return out


def window_rows(rows, w):
    outs = [(o['date'], o['game']) for o in outing_order(rows)]
    if w['kind'] == 'outing':
        keep = set(outs[-1:])
        return [r for r in rows if (r['date'], r['game']) in keep]
    if w['kind'] == 'last5':
        keep = set(outs[-5:])
        return [r for r in rows if (r['date'], r['game']) in keep]
    ss = w.get('seasonStart')
    if ss is None:
        return list(rows)
    return [r for r in rows if r['date'] >= ss]


def at_bats(rows):
    abs_ = []
    prev = None
    for r in rows:
        if prev is None or r['game'] != prev['game'] or prev['pa'] is not None or (r['balls'] == 0 and r['strikes'] == 0):
            abs_.append([])
        abs_[-1].append(r)
        prev = r
    return abs_


# ---------- outcome ----------

def is_strike(r):
    return r['res'] in ('cstrike', 'whiff', 'foul', 'play')


def is_negative(r):
    if r['res'] == 'hbp':
        return True
    if r['res'] == 'ball' and r['balls'] == 3:
        return True
    if r['res'] == 'play':
        c = r['contact']
        if c == 'hard':
            return True
        if c == 'weak':
            return False
        return r['out'] in HITS
    return False


def is_unknown(r):
    # DEFINITIONS: in play, `out` missing (null), and contact neither weak nor hard.
    return r['res'] == 'play' and r['out'] is None and r['contact'] not in ('weak', 'hard')


def is_quality(r):
    # DEFINITIONS: a strike that is not negative and not unknown.
    return is_strike(r) and not is_negative(r) and not is_unknown(r)


def is_lost(r):
    # DEFINITIONS: Negative (for `lost` and `otherStrikes`): never an unknown row.
    return is_negative(r) and not is_unknown(r)


def qrate(rs):
    # DEFINITIONS: every quality strike % is rate(quality strikes, pitches that are not unknown) over the rows named.
    return rate(sum(1 for r in rs if is_quality(r)), sum(1 for r in rs if not is_unknown(r)))


# ---------- the dashboard ----------

def by_key_groups(rows):
    order = []
    groups = {}
    for r in rows:
        if r['key'] not in groups:
            groups[r['key']] = []
            order.append(r['key'])
        groups[r['key']].append(r)
    return order, groups


def sort_n_then_name(items, nfield):
    # stable sort: n descending, then name ascending (plain string comparison)
    return sorted(items, key=lambda x: (-x[nfield], x['pitch']))


def compute(rows, w, level, order):
    N = len(rows)
    present = set((r['date'], r['game']) for r in rows)
    outings = [(o['date'], o['game']) for o in order if (o['date'], o['game']) in present]
    onum = {(o['date'], o['game']): o for o in order}
    strikes = sum(1 for r in rows if is_strike(r))
    balls = N - strikes
    quality = sum(1 for r in rows if is_quality(r))

    # summary
    bf = sum(1 for r in rows if r['pa'] is not None)
    k = sum(1 for r in rows if r['pa'] == 'k')
    bb = sum(1 for r in rows if r['pa'] == 'walk')
    hbp = sum(1 for r in rows if r['pa'] == 'hbp')
    hits = sum(1 for r in rows if r['res'] == 'play' and r['out'] in HITS)
    bip = sum(1 for r in rows if r['res'] == 'play')
    bipwr = sum(1 for r in rows if r['res'] == 'play' and r['out'] is not None)
    summary = {
        'pitches': N, 'outings': len(outings), 'bf': bf, 'k': k, 'bb': bb, 'hbp': hbp, 'hits': hits, 'bip': bip,
        'bipWithResult': bipwr, 'kPct': rate(k, bf), 'bbPct': rate(bb, bf),
        'kbb': {'k': k, 'bb': bb, 'ratio': r2(k / bb) if (bf >= 10 and bb > 0) else None,
                'noWalks': bf >= 10 and bb == 0},
        'strikes': strikes, 'balls': balls, 'strikePct': rate(strikes, N),
        'strikesPerBall': r2(strikes / balls) if (N >= 10 and balls > 0) else None,
    }

    # quality
    unknown = sum(1 for r in rows if is_unknown(r))
    qsec = {
        'n': N, 'quality': quality, 'otherStrikes': sum(1 for r in rows if is_strike(r) and is_lost(r)),
        'balls': sum(1 for r in rows if not is_strike(r) and not is_unknown(r)), 'unknown': unknown,
        'rate': rate(quality, N - unknown),
        'rules': {'contact': sum(1 for r in rows if r['res'] == 'play' and not is_unknown(r)
                                 and r['contact'] is not None),
                  'fallback': sum(1 for r in rows if r['res'] == 'play' and not is_unknown(r)
                                  and r['contact'] is None),
                  'unknown': unknown},
    }

    # zone
    located = sum(1 for r in rows if r['inzone'] is not None)
    inz = sum(1 for r in rows if r['inzone'] is True)
    zone = {'total': N, 'located': located, 'inZone': inz, 'rate': rate(inz, located),
            'coveragePct': r1(located / N * 100) if N >= 10 else None}

    # byCount
    overall = qsec['rate']
    cells = []
    for c in COUNT_ORDER:
        b, s = int(c[0]), int(c[2])
        cr = [r for r in rows if r['balls'] == b and r['strikes'] == s]
        q = qrate(cr)
        st = rate(sum(1 for r in cr if is_strike(r)), len(cr))
        if q['pct'] is None or overall['pct'] is None:
            band = None
        else:
            # DEFINITIONS: d = round(cell pct x 10) - round(overall pct x 10), whole tenths.
            dt = js_round(q['pct'] * 10) - js_round(overall['pct'] * 10)
            band = 'above' if dt >= 50 else ('below' if dt <= -50 else 'near')
        cells.append({'count': c, 'n': len(cr), 'quality': q, 'strike': st,
                      'lost': sum(1 for r in cr if is_lost(r)), 'band': band})
    lowest = None
    lowv = None
    for cell in cells:
        p = cell['quality']['pct']
        if p is not None and (lowv is None or p < lowv):
            lowv, lowest = p, cell['count']
    bycount = {'overall': overall, 'cells': cells, 'lowest': lowest}

    # at-bats
    abs_ = at_bats(rows)

    # putAway
    krows = [r for r in rows if r['pa'] == 'k']
    korder, kgroups = by_key_groups(krows)
    bp = []
    for key in korder:
        g = kgroups[key]
        bp.append({'key': key, 'pitch': g[0]['name'], 'kind': g[0]['kind'], 'k': len(g),
                   'share': rate(len(g), len(krows))})
    bp = sort_n_then_name(bp, 'k')
    two = [ab for ab in abs_ if any(r['strikes'] == 2 for r in ab)]
    putaway = {
        'k': len(krows), 'byPitch': bp,
        'bySide': {'L': sum(1 for r in krows if r['side'] == 'L'), 'R': sum(1 for r in krows if r['side'] == 'R'),
                   'unknown': sum(1 for r in krows if r['side'] not in ('L', 'R'))},
        'where': {'zone': sum(1 for r in krows if r['inzone'] is True),
                  'outside': sum(1 for r in krows if r['inzone'] is False),
                  'unknown': sum(1 for r in krows if r['inzone'] is None)},
        'twoStrikeAtBats': len(two),
        'kRate': rate(sum(1 for ab in two if ab[-1]['pa'] == 'k'), len(two)),
    }

    # flow
    first00 = [ab[0] for ab in abs_ if ab[0]['balls'] == 0 and ab[0]['strikes'] == 0]
    three = [ab for ab in abs_ if len(ab) >= 3 and ab[0]['balls'] == 0 and ab[0]['strikes'] == 0]
    reached = [ab for ab in abs_ if any(r['balls'] == 3 and r['strikes'] in (0, 1) for r in ab)]
    walked = sum(1 for ab in reached if ab[-1]['pa'] == 'walk')
    flow = {
        'firstStrike': rate(sum(1 for r in first00 if is_strike(r)), len(first00)),
        'aheadAfterTwo': rate(sum(1 for ab in three if ab[2]['balls'] == 0 and ab[2]['strikes'] == 2), len(three)),
        'threeBall': {'reached': len(reached), 'walked': walked, 'rate': rate(walked, len(reached))},
    }

    # pressure
    known = [r for r in rows if r['sit'] is not None]

    def pblock(rs):
        return {'n': len(rs), 'quality': qrate(rs),
                'strike': rate(sum(1 for r in rs if is_strike(r)), len(rs))}
    pressure = {
        'known': len(known), 'total': N,
        'normal': pblock(known),
        'runnersOn': pblock([r for r in known if any(r['sit'][0])]),
        'risp': pblock([r for r in known if r['sit'][0][1] or r['sit'][0][2]]),
        'twoOuts': pblock([r for r in known if r['sit'][1] == 2]),
    }

    # scorecard
    order, groups = by_key_groups(rows)
    sc = []
    for key in order:
        g = groups[key]
        n = len(g)
        st = sum(1 for r in g if is_strike(r))
        wh = sum(1 for r in g if r['res'] == 'whiff')
        sw = sum(1 for r in g if r['res'] in ('whiff', 'foul', 'play'))
        vs = [r['velo'] for r in g if r['velo'] is not None]
        if vs:
            tot = 0
            for v in vs:
                tot += v
            velo = {'n': len(vs), 'avg': r1(tot / len(vs))}
        else:
            velo = None
        kind = g[0]['kind']
        lt = (level or {}).get(kind) if level else None
        Ls = lt.get('strike') if isinstance(lt, dict) else None
        Lw = lt.get('whiff') if isinstance(lt, dict) else None
        sc.append({
            'key': key, 'pitch': g[0]['name'], 'kind': kind, 'n': n, 'usage': rate(n, N), 'strike': rate(st, n),
            'whiff': rate(wh, sw), 'swings': sw, 'quality': qrate(g),
            'k': sum(1 for r in g if r['pa'] == 'k'), 'velo': velo,
            'level': {'strike': Ls, 'whiff': Lw},
            'shrunk': {
                'strike': r1((st + 20 * Ls) / (n + 20) * 100) if (Ls is not None and n >= 10) else None,
                'whiff': r1((wh + 20 * Lw) / (sw + 20) * 100) if (Lw is not None and sw >= 10) else None,
            },
        })
    sc = sort_n_then_name(sc, 'n')

    # command
    called = [r for r in rows if r['called'] is not None]
    both = [r for r in called if r['landed'] is not None]

    def gaps(r):
        return r['landed'][0] - r['called'][0], r['landed'][1] - r['called'][1]

    def dist(r):
        a, b = gaps(r)
        return max(abs(a), abs(b))
    dists = [dist(r) for r in both]
    md = {'up': 0, 'down': 0, 'in': 0, 'away': 0}
    for r in both:
        rg, cg = gaps(r)
        if rg < 0:
            md['up'] += 1
        elif rg > 0:
            md['down'] += 1
        if cg != 0:
            if (r['side'] == 'L' and cg > 0) or (r['side'] != 'L' and cg < 0):
                md['in'] += 1
            else:
                md['away'] += 1
    border, bgroups = by_key_groups(both)
    cbp = []
    for key in border:
        g = bgroups[key]
        ds = [dist(r) for r in g]
        cbp.append({'key': key, 'pitch': g[0]['name'], 'kind': g[0]['kind'], 'n': len(g),
                    'onSpot': rate(sum(1 for d in ds if d == 0), len(g)),
                    'within1': rate(sum(1 for d in ds if d <= 1), len(g))})
    cbp = sort_n_then_name(cbp, 'n')
    if len(both) >= 10:
        tot = 0
        for d in dists:
            tot += d
        avgmiss = r2(tot / len(both))
    else:
        avgmiss = None
    command = {
        'total': N, 'called': len(called), 'both': len(both),
        'coveragePct': r1(len(both) / N * 100) if N >= 10 else None,
        'onSpot': rate(sum(1 for d in dists if d == 0), len(both)),
        'within1': rate(sum(1 for d in dists if d <= 1), len(both)),
        'avgMiss': avgmiss, 'missDir': md, 'byPitch': cbp,
    }

    # trend
    trend = []
    for (d, gm) in outings:
        g = [r for r in rows if r['date'] == d and r['game'] == gm]
        trend.append({'key': d + '|' + gm, 'date': d, 'source': g[0]['src'], 'n': len(g),
                      'quality': qrate(g),
                      'strike': rate(sum(1 for r in g if is_strike(r)), len(g)),
                      'gameNo': onum[(d, gm)]['gameNo'], 'ofDay': onum[(d, gm)]['ofDay'], 'orderedBy': onum[(d, gm)]['by']})

    return {'window': w, 'summary': summary, 'quality': qsec, 'zone': zone, 'byCount': bycount, 'putAway': putaway,
            'flow': flow, 'pressure': pressure, 'scorecard': sc, 'command': command, 'trend': trend}


# ---------- exact comparison ----------

def compare(a, b, path, out):
    """Append (path, mine, module) for every leaf difference; return number of leaves compared."""
    if isinstance(a, dict) and isinstance(b, dict):
        n = 0
        if list(sorted(a.keys())) != list(sorted(b.keys())):
            out.append((path + '{keys}', sorted(a.keys()), sorted(b.keys())))
            n += 1
        for key in a:
            if key in b:
                n += compare(a[key], b[key], path + '.' + key, out)
        return n
    if isinstance(a, list) and isinstance(b, list):
        n = 0
        if len(a) != len(b):
            out.append((path + '[len]', len(a), len(b)))
            n += 1
        for i in range(min(len(a), len(b))):
            n += compare(a[i], b[i], path + '[%d]' % i, out)
        return n
    # leaf
    same = False
    if a is None or b is None:
        same = a is None and b is None
    elif isinstance(a, bool) or isinstance(b, bool):
        same = isinstance(a, bool) and isinstance(b, bool) and a == b
    elif is_num(a) and is_num(b):
        same = float(a) == float(b)
    elif isinstance(a, str) and isinstance(b, str):
        same = a == b
    if not same:
        out.append((path, a, b))
    return 1


def main():
    with open(RAW, encoding='utf8') as f:
        raw = json.load(f)
    with open(MOD, encoding='utf8') as f:
        mod = json.load(f)
    pitchers = {p['id']: p for p in raw['pitchers']}
    cache = {}
    total_leaves = 0
    matched = 0
    sec = {s: [0, 0] for s in SECTIONS}
    mism = []
    dash_ok = 0
    for d in mod:
        pid = d['pitcher']
        if pid not in cache:
            p = pitchers[pid]
            cache[pid] = (pitchiq_rows(p), trackman_rows(p))
        piq, tm = cache[pid]
        src_rows = source_rows(piq, tm, d['source'])
        rows = window_rows(src_rows, d['window'])
        level = raw['checkLevel'] if d['level'] == 'check' else None
        mine = compute(rows, d['window'], level, outing_order(src_rows))
        tag = '%s|%s|%s|%s' % (pid, d['source'], json.dumps(d['window'], separators=(',', ':')), d['level'])
        dmis = []
        theirs = d['now']
        if sorted(mine.keys()) != sorted(theirs.keys()):
            dmis.append(('now{keys}', sorted(mine.keys()), sorted(theirs.keys())))
            total_leaves += 1
        for s in SECTIONS:
            out = []
            n = compare(mine.get(s), theirs.get(s), s, out)
            sec[s][0] += n
            sec[s][1] += n - len(out)
            total_leaves += n
            dmis.extend(out)
        if not dmis:
            dash_ok += 1
        for m in dmis:
            mism.append((tag,) + m)
    matched = total_leaves - len(mism)
    lines = []
    lines.append('A1 independent recompute (from DEFINITIONS.md + out/a1_raw.json) vs out/a1_module.json')
    lines.append('dashboards compared: %d (all fields equal: %d)' % (len(mod), dash_ok))
    lines.append('leaf values compared: %d' % total_leaves)
    lines.append('matching: %d' % matched)
    lines.append('mismatching: %d' % len(mism))
    lines.append('per section (compared / matching):')
    for s in SECTIONS:
        lines.append('  %-10s %7d / %7d' % (s, sec[s][0], sec[s][1]))
    if mism:
        lines.append('first %d mismatches (dashboard | path | mine | module):' % min(20, len(mism)))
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
