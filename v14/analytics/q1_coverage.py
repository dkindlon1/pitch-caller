"""A0 question 1: what the plan's "Now" stats need, and how much of it the rows on disk carry (read-only).

Sources (each said plainly, real or not):
  LOCAL_V14  local Docker Supabase public.events: the V1.4 game app's own rows from web/tests/v14_game_e2e.js (job H6's
             scripted 7-inning HS game + 2 innings; results drawn by the test). FIXTURE, not a real game.
  BACKUP_V10 app/fixtures/v10_kinds_backup.json: a game-app backup made by app/sim_backup.js (simulated, college D3).
             FIXTURE.
  HS_ARCHIVE PITCHIQ_DATA hs/hs.sqlite3 (Perfect Game DiamondKast), seasons 2022-2023 only (loop hard limit 2). REAL games, not logged by PitchIQ:
             it has no PitchIQ fields, only their equivalents.
  TRACKMAN   web/tests/data/Track_Combo.csv (32 college pitchers, public TrackMan data, CC BY 4.0). REAL games
             (scrimmages), the shape of a TrackMan game upload.
Run: python -I v14/analytics/q1_coverage.py
"""
import csv, json, os, sqlite3, subprocess, sys
from collections import Counter

def pct(a, b):
    return None if not b else 100.0 * a / b

def fmt(x):
    return '  -  ' if x is None else f'{x:5.1f}'

# ------------------------------------------------------------------ PitchIQ app events (local DB and the backup)
def db_events():
    out = subprocess.run(['docker', 'exec', 'supabase_db_pitch-caller', 'psql', '-U', 'postgres', '-At', '-c',
                          "select doc::text from public.events where type = 'pitch' and deleted_at is null order by game_id, (doc->>'n')::int"],
                         capture_output=True, text=True, encoding='utf8', check=True).stdout
    return [json.loads(l) for l in out.splitlines() if l.strip()]

def backup_events():
    b = json.load(open('app/fixtures/v10_kinds_backup.json', encoding='utf8'))
    ev = [e for e in b['stores']['events'] if e.get('type') == 'pitch' and not e.get('deletedAt') and not e.get('deleted')]
    return sorted(ev, key=lambda e: (e.get('gameId'), e.get('n', 0)))

def terminal(e):
    """would this pitch end the plate appearance, from its result and the count before it (dropped third strike aside)"""
    try:
        b, s = (int(x) for x in str(e.get('count')).split('-'))
    except Exception:
        return None
    r = e.get('res')
    return (r == 'ball' and b == 3) or r == 'hbp' or (r in ('cstrike', 'whiff') and s == 2) or r == 'play'

def app_cov(ev):
    n = len(ev)
    play = [e for e in ev if e.get('res') == 'play']
    ends = [e for e in ev if e.get('end') is True]
    has = lambda e, k: e.get(k) not in (None, '', [])
    sit_ok = lambda e: isinstance(e.get('sit'), dict) and e['sit'].get('outs') is not None and isinstance(e['sit'].get('bases'), list)
    cons = [terminal(e) == bool(e.get('end')) for e in ev if terminal(e) is not None]
    loc = [e for e in ev if isinstance(e.get('locCell'), list) and len(e['locCell']) == 2]
    zone = [e for e in loc if 0 <= e['locCell'][0] <= 4 and 0 <= e['locCell'][1] <= 4]
    aim14 = [e for e in ev if isinstance(e.get('aim'), dict) and e['aim'].get('intent')]
    return {
        'pitches': n, 'plate appearances (end flags)': len(ends),
        'result logged': pct(sum(has(e, 'res') for e in ev), n),
        'count before the pitch': pct(sum(terminal(e) is not None for e in ev), n),
        'at-bat-end flag filled': pct(sum(isinstance(e.get('end'), bool) for e in ev), n),
        'at-bat-end flag agrees with result+count': pct(sum(cons), len(cons)),
        'how the at-bat ended (paEnd) on end pitches': pct(sum(has(e, 'paEnd') for e in ends), len(ends)),
        'play result (out/1B/...) on balls in play': pct(sum(has(e, 'out') for e in play), len(play)),
        'contact quality on balls in play': pct(sum(has(e, 'contact') for e in play), len(play)),
        'landing cell (where it went)': pct(len(loc), n),
        'called spot, V1.3 words (quad)': pct(sum(has(e, 'quad') for e in ev), n),
        'aim, V1.4 (intent + spot)': pct(len(aim14), n),
        'called spot, either kind': pct(sum(1 for e in ev if has(e, 'quad') or e in aim14), n),
        'called spot AND landing cell (command)': pct(sum(1 for e in ev if (has(e, 'quad') or e in aim14) and e in loc), n),
        'situation (outs + bases before the pitch)': pct(sum(sit_ok(e) for e in ev), n),
        'hitter side (bs or sit.same_side)': pct(sum(has(e, 'bs') or (isinstance(e.get('sit'), dict) and e['sit'].get('same_side') is not None) for e in ev), n),
        'pitch kind': pct(sum(has(e, 'kind') for e in ev), n),
        '_balls_in_play': len(play), '_landing_in_grid': len(zone),
    }

# ------------------------------------------------------------------ HS archive (real games)
def hs_cov():
    """HS 2022-2023 only (loop hard limit 2); reads go through hs_open.py"""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import hs_open
    con = hs_open.connect()
    q = lambda s: con.execute(s).fetchone()
    W = hs_open.OPEN_SQL
    hs_open.check([r[0] for r in con.execute(f"select distinct g.season from hs_pitch p join hs_games g on g.game_id = p.game_id where {W}")], 'q1 hs pitches')
    n, cnt_ok, side, sit, kind = q(f"select count(*), sum(p.count_ok = 1), sum(p.bat_side is not null), sum(p.outs_before is not null and p.bases_before is not null), sum(p.pitch_type is not null) from hs_pitch p join hs_games g on g.game_id = p.game_id where {W}")
    pa, pa_res = q(f"select count(*), sum(a.result is not null) from hs_pa a join hs_games g on g.game_id = a.game_id where {W}")
    bip, bip_res, bip_type = q(f"select count(*), sum(a.result is not null), sum(a.bip_type is not null and a.bip_type != 'unknown') from hs_pa a join hs_games g on g.game_id = a.game_id where {W} and a.in_play = 1")
    lastpitch = q(f"select count(*) from (select p.game_id, p.pa_idx from hs_pitch p join hs_games g on g.game_id = p.game_id where {W} group by 1, 2)")[0]
    return {
        'pitches': n, 'plate appearances (end flags)': pa,
        'result logged': 100.0, 'count before the pitch': pct(cnt_ok, n),
        'at-bat-end flag filled': pct(lastpitch, pa) if pa else None,
        'at-bat-end flag agrees with result+count': None,
        'how the at-bat ended (paEnd) on end pitches': pct(pa_res, pa),
        'play result (out/1B/...) on balls in play': pct(bip_res, bip),
        'contact quality on balls in play': 0.0,
        'landing cell (where it went)': 0.0, 'called spot, V1.3 words (quad)': 0.0, 'aim, V1.4 (intent + spot)': 0.0,
        'called spot, either kind': 0.0, 'called spot AND landing cell (command)': 0.0,
        'situation (outs + bases before the pitch)': pct(sit, n), 'hitter side (bs or sit.same_side)': pct(side, n),
        'pitch kind': pct(kind, n), '_batted_ball_type_on_bip': pct(bip_type, bip), '_balls_in_play': bip,
    }

# ------------------------------------------------------------------ TrackMan game file (real college scrimmages)
def tm_cov():
    rows = list(csv.DictReader(open('web/tests/data/Track_Combo.csv', encoding='utf8', newline='')))
    n = len(rows)
    f = lambda r, k: (r.get(k) or '').strip() not in ('', 'Undefined')
    ip = [r for r in rows if r['PitchCall'] == 'InPlay']
    ends = [r for r in rows if r['PitchCall'] in ('InPlay', 'HitByPitch') or r['KorBB'] in ('Strikeout', 'Walk')]
    return {
        'pitches': n, 'plate appearances (end flags)': len(ends),
        'result logged': pct(sum(f(r, 'PitchCall') for r in rows), n),
        'count before the pitch': pct(sum(f(r, 'Balls') and f(r, 'Strikes') for r in rows), n),
        'at-bat-end flag filled': pct(sum(f(r, 'PitchofPA') for r in rows), n),
        'at-bat-end flag agrees with result+count': None,
        'how the at-bat ended (paEnd) on end pitches': pct(sum(f(r, 'KorBB') or f(r, 'PlayResult') or r['PitchCall'] == 'HitByPitch' for r in ends), len(ends)),
        'play result (out/1B/...) on balls in play': pct(sum(f(r, 'PlayResult') for r in ip), len(ip)),
        'contact quality on balls in play': pct(sum(f(r, 'ExitSpeed') for r in ip), len(ip)),
        'landing cell (where it went)': pct(sum(f(r, 'PlateLocHeight') and f(r, 'PlateLocSide') for r in rows), n),
        'called spot, V1.3 words (quad)': 0.0, 'aim, V1.4 (intent + spot)': 0.0, 'called spot, either kind': 0.0, 'called spot AND landing cell (command)': 0.0,
        'situation (outs + bases before the pitch)': 0.0,
        'hitter side (bs or sit.same_side)': pct(sum(f(r, 'BatterSide') for r in rows), n),
        'pitch kind': pct(sum(f(r, 'TaggedPitchType') or f(r, 'AutoPitchType') for r in rows), n),
        '_outs_only': pct(sum(f(r, 'Outs') for r in rows), n), '_balls_in_play': len(ip),
    }

SRC = [('LOCAL_V14', 'fixture'), ('BACKUP_V10', 'fixture'), ('HS_ARCHIVE', 'REAL'), ('TRACKMAN', 'REAL')]
cov = {'LOCAL_V14': app_cov(db_events()), 'BACKUP_V10': app_cov(backup_events()), 'HS_ARCHIVE': hs_cov(), 'TRACKMAN': tm_cov()}
fields = [k for k in cov['LOCAL_V14'] if not k.startswith('_')]
print('Field coverage, % of pitches (or of the rows named)')
print(f"{'field':<46}" + ''.join(f'{s:>12}' for s, _ in SRC))
print(f"{'(real game or fixture)':<46}" + ''.join(f'{t:>12}' for _, t in SRC))
for k in fields:
    vals = [cov[s].get(k) for s, _ in SRC]
    if k in ('pitches', 'plate appearances (end flags)'):
        print(f'{k:<46}' + ''.join(f'{v:>12,}' for v in vals))
    else:
        print(f'{k:<46}' + ''.join(f'{fmt(v):>12}' for v in vals))
print('notes:', json.dumps({s: {k: v for k, v in cov[s].items() if k.startswith('_')} for s, _ in SRC}))

# per Now stat: the fields it needs; the stat's coverage on a source = the lowest of its fields
NOW = [
    ('K, BB, K/BB, K%, BB%, batters faced, hits', ['result logged', 'at-bat-end flag filled', 'how the at-bat ended (paEnd) on end pitches', 'play result (out/1B/...) on balls in play']),
    ('Strike %, ball/strike ratio', ['result logged']),
    ('Quality strike % (contact rule)', ['result logged', 'contact quality on balls in play', 'play result (out/1B/...) on balls in play']),
    ('Quality strike % (fallback: out good, hit bad)', ['result logged', 'play result (out/1B/...) on balls in play']),
    ('Zone %', ['landing cell (where it went)']),
    ('Damage counts', ['result logged', 'count before the pitch', 'at-bat-end flag filled']),
    ('Put-away report', ['count before the pitch', 'at-bat-end flag filled', 'called spot, either kind', 'hitter side (bs or sit.same_side)']),
    ('Ahead/behind flow', ['count before the pitch', 'at-bat-end flag filled']),
    ('Pressure splits', ['situation (outs + bases before the pitch)']),
    ('Pitch scorecard', ['result logged', 'pitch kind', 'count before the pitch']),
    ('Command (called vs landed)', ['called spot AND landing cell (command)']),
]
print('\nNow stats: share of pitches carrying every field the stat needs (lowest field)')
print(f"{'stat':<48}" + ''.join(f'{s:>12}' for s, _ in SRC))
for name, need in NOW:
    print(f'{name:<48}' + ''.join(f"{fmt(min((cov[s].get(k) if cov[s].get(k) is not None else 100.0) for k in need)):>12}" for s, _ in SRC))
print('\n(For HS_ARCHIVE "at-bat-end flag filled" = PAs with pitch rows / all PAs; the archive marks PAs by pa_idx.')
print(' For TRACKMAN "at-bat-end flag" = PitchofPA present (the end is derived from KorBB / PitchCall); no runners column.)')
