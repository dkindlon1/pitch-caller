"""A0 review: recompute the question 1, 5 and 6 numbers a second way and compare with the primary outputs.
  Q1 local rows: SQL on the jsonb in Postgres (not Python dict logic); backup: Node; HS: SQL group-bys; TrackMan: the
     site's parser instead of Python's csv module.
  Q5 bin rates: pandas groupby (not numpy masks); slope: weighted least squares on half-mph bins (a different estimator:
     expected to be close, not equal).
  Q6 fills: Python csv on the raw TrackMan columns (not the site's parser); uploads per pitcher: pandas.
Run: python -I v14/analytics/review_q156.py
"""
import csv, json, os, re, sqlite3, subprocess, sys
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hs_open   # HS 2022-2023 only (loop hard limit 2)

ok = bad = 0
def cmp(label, mine, theirs, tol=0.05):
    global ok, bad
    same = theirs is not None and abs(mine - theirs) <= tol
    ok += same; bad += (not same)
    print(f"{'MATCH' if same else 'DIFF '} {label}: review {mine:.1f}, primary {theirs}")

q1 = open('v14/analytics/out/q1_coverage.txt', encoding='utf8').read().splitlines()
def q1val(field, col):
    for l in q1:
        if l.startswith(field):
            v = l[len(field):].split()
            x = v[col]
            return None if x == '-' else float(x.replace(',', ''))
    return None

# ---- Q1, local V1.4 rows, in SQL
sql = """select count(*),
 100.0*avg(coalesce(doc ? 'end' and jsonb_typeof(doc->'end')='boolean', false)::int),
 100.0*sum(coalesce(doc->>'res'='play' and coalesce(doc->>'contact','')<>'', false)::int)/nullif(sum(coalesce(doc->>'res'='play', false)::int),0),
 100.0*avg(coalesce(jsonb_typeof(doc->'locCell')='array' and jsonb_array_length(doc->'locCell')=2, false)::int),
 100.0*avg(coalesce(jsonb_typeof(doc->'aim')='object' and doc->'aim'->>'intent' is not null, false)::int),
 100.0*avg(coalesce(doc->'sit'->'outs' is not null and jsonb_typeof(doc->'sit'->'bases')='array', false)::int),
 sum(coalesce((doc->>'end')::boolean, false)::int)
 from public.events where type='pitch' and deleted_at is null"""
out = subprocess.run(['docker', 'exec', 'supabase_db_pitch-caller', 'psql', '-U', 'postgres', '-At', '-F', ',', '-c', sql], capture_output=True, text=True, check=True).stdout.strip().split(',')
n, endf, contact, loc, aim, sit, ends = int(out[0]), *map(float, out[1:6]), int(out[6])
cmp('Q1 local pitches', n, q1val('pitches', 0), 0)
cmp('Q1 local plate appearances', ends, q1val('plate appearances (end flags)', 0), 0)
cmp('Q1 local end flag filled', endf, q1val('at-bat-end flag filled', 0))
cmp('Q1 local contact on balls in play', contact, q1val('contact quality on balls in play', 0))
cmp('Q1 local landing cell', loc, q1val('landing cell (where it went)', 0))
cmp('Q1 local aim', aim, q1val('aim, V1.4 (intent + spot)', 0))
cmp('Q1 local situation', sit, q1val('situation (outs + bases before the pitch)', 0))

# ---- Q1, backup, in Node
js = r"""const b=require('./app/fixtures/v10_kinds_backup.json');const e=b.stores.events.filter(x=>x.type==='pitch'&&!x.deletedAt&&!x.deleted);
const p=e.filter(x=>x.res==='play');console.log(JSON.stringify([e.length,e.filter(x=>x.end===true).length,100*p.filter(x=>x.contact).length/p.length,100*e.filter(x=>Array.isArray(x.locCell)).length/e.length,100*e.filter(x=>x.quad).length/e.length]))"""
bk = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
cmp('Q1 backup pitches', bk[0], q1val('pitches', 1), 0)
cmp('Q1 backup plate appearances', bk[1], q1val('plate appearances (end flags)', 1), 0)
cmp('Q1 backup contact on balls in play', bk[2], q1val('contact quality on balls in play', 1))
cmp('Q1 backup landing cell', bk[3], q1val('landing cell (where it went)', 1))
cmp('Q1 backup called spot (quad)', bk[4], q1val('called spot, V1.3 words (quad)', 1))

# ---- Q1, HS archive (2022-2023), SQL group-bys
con = hs_open.connect()
W = hs_open.OPEN_SQL
hs_open.check([r[0] for r in con.execute('select distinct season from hs_games g where ' + W)], 'review hs')
g = dict(con.execute(f'select coalesce(p.count_ok, -1), count(*) from hs_pitch p join hs_games g on g.game_id = p.game_id where {W} group by 1').fetchall())
tot = sum(g.values())
cmp('Q1 HS pitches', tot, q1val('pitches', 2), 0)
cmp('Q1 HS count before the pitch', 100 * g.get(1, 0) / tot, q1val('count before the pitch', 2))
rr = dict(con.execute(f"select a.result is null, count(*) from hs_pa a join hs_games g on g.game_id = a.game_id where {W} group by 1").fetchall())
cmp('Q1 HS how the PA ended', 100 * rr.get(0, 0) / (rr.get(0, 0) + rr.get(1, 0)), q1val('how the at-bat ended (paEnd) on end pitches', 2))

# ---- Q1 + Q6, TrackMan through the site's parser (Node) vs raw csv (Python)
rows = list(csv.DictReader(open('web/tests/data/Track_Combo.csv', encoding='utf8', newline='')))
ipr = [r for r in rows if r['PitchCall'] == 'InPlay']
cmp('Q1 TrackMan contact (exit speed) on balls in play', 100 * sum(1 for r in ipr if r['ExitSpeed'].strip()) / len(ipr), q1val('contact quality on balls in play', 3))
parsed = json.loads(subprocess.run(['node', '-e', "const P=require('./web/lib/pc_import.js');const t=require('fs').readFileSync('web/tests/data/Track_Combo.csv','utf8');const p=P.parse(t);const ok=v=>v!==null&&v!==undefined&&Number.isFinite(v);console.log(JSON.stringify([p.rows.length,100*p.rows.filter(r=>ok(r.px)&&ok(r.pz)).length/p.rows.length]))"], capture_output=True, text=True, check=True).stdout)
cmp('Q1 TrackMan landing (plate location) via the parser', parsed[1], q1val('landing cell (where it went)', 3))

q6 = open('v14/analytics/out/q6_uploads.txt', encoding='utf8').read()
def q6val(label):
    m = re.search(re.escape(label) + r'\s+([\d.]+)%', q6)
    return float(m.group(1)) if m else None
known = [r for r in rows if (r['TaggedPitchType'] or '').strip() not in ('', 'Undefined', 'Other')]   # rows the parser keeps (pitch type known)
for col, label in [('RelSpeed', 'velocity'), ('InducedVertBreak', 'up-down break (induced)'), ('HorzBreak', 'side break'), ('SpinRate', 'spin'),
                   ('RelHeight', 'release height'), ('RelSide', 'release side'), ('PlateLocSide', 'plate location side')]:
    v = 100 * sum(1 for r in known if r[col].strip()) / len(known)
    cmp(f'Q6 {label} filled (raw csv, rows with a known pitch type: {len(known)})', v, q6val(label), 0.15)
df = pd.DataFrame(rows)
ups = df.groupby(['PitcherId', 'Date']).size()
cmp('Q6 uploads (pitcher-dates)', len(ups), float(re.search(r'uploads \(pitcher-dates\): (\d+)', q6).group(1)), 0)
cmp('Q6 pitchers', df['PitcherId'].nunique(), float(re.search(r'pitchers: (\d+)', q6).group(1)), 0)

# ---- Q5, pandas
q5 = open('v14/analytics/out/q5_velo.txt', encoding='utf8').read()
d = pd.read_sql_query(f"""select g.season, p.pitcher_id, p.velo, p.letter, p.strikes from hs_pitch p join hs_games g on g.game_id = p.game_id
  where {hs_open.OPEN_SQL} and p.pitch_type = 'Fastball' and p.velo is not null and p.velo between 40 and 100 and p.pitcher_id is not null""", con)
hs_open.check(d['season'].values, 'review q5')
grp = d.groupby(['season', 'pitcher_id'])['velo']
d['n'] = grp.transform('size'); d['rel'] = d['velo'] - grp.transform('mean')
s = d[(d['n'] >= 10) & d['letter'].isin(['S', 'F', 'X'])].copy()
s['whiff'] = (s['letter'] == 'S').astype(float)
s['bin'] = pd.cut(s['rel'], [-np.inf, -3, -1, 1, 3, np.inf], right=True, labels=['3+ below', '1-3 below', 'within 1', '1-3 above', '3+ above'])
s['part'] = np.where(s['season'] == 2022, 'fit', 'held')
br = s.groupby(['bin', 'part'], observed=True)['whiff'].mean().unstack()
for b in br.index:
    m = re.search(re.escape(b) + r'\s+([\d.]+)%\s+[\d,]+\s+([\d.]+)%', q5)
    cmp(f'Q5 {b} fit-season whiffs per swing', 100 * br.loc[b, 'fit'], float(m.group(1)), 0.051)
    cmp(f'Q5 {b} held-out whiffs per swing', 100 * br.loc[b, 'held'], float(m.group(2)), 0.051)
cmp('Q5 swings (all seasons)', len(s), float(re.search(r'swings at fastballs with a norm.*?: ([\d,]+)', q5).group(1).replace(',', '')), 0)
# a different estimator for the slope: half-mph bins in -6..6 within two-strike / fewer-strike swings, log-odds of each
# cell's rate, weighted least squares with a two-strike term (the primary controls for two strikes too)
s['k2'] = (s['strikes'].fillna(0) == 2).astype(float)
for part, label in (('fit', 'fit'), ('held', 'held out')):
    t = s[(s['part'] == part) & (s['rel'].abs() <= 6)].copy()
    t['b'] = np.round(t['rel'] * 2) / 2
    agg = t.groupby(['b', 'k2'])['whiff'].agg(['mean', 'size']).reset_index()
    agg = agg[(agg['mean'] > 0) & (agg['mean'] < 1)]
    y = np.log(agg['mean'] / (1 - agg['mean'])); w = agg['size'] * agg['mean'] * (1 - agg['mean'])
    X = np.column_stack([np.ones(len(agg)), agg['b'].values, agg['k2'].values])
    beta = np.linalg.solve((X * w.values[:, None]).T @ X, (X * w.values[:, None]).T @ y.values)
    prim = float(re.search(r'Within-pitcher slope.*?: fit ([\d.]+), held out ([\d.]+)', q5).group(1 if part == 'fit' else 2))
    same = abs(beta[1] - prim) <= 0.006
    ok += same; bad += (not same)
    print(f"{'MATCH' if same else 'DIFF '} Q5 slope {label} (other estimator: binned least squares, two-strike term, within 0.006): review {beta[1]:.4f}, primary {prim}")
print(f'\nnumbers checked: {ok + bad}; MATCH {ok}; DIFF {bad}')
print('REVIEW CLEAN' if bad == 0 else 'REVIEW NOT CLEAN')
