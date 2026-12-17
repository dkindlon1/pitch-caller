"""A0 question 2, quality strike %: the bundle has no split of a ball in play into hit / out / hard contact, so a chained
quality strike % needs one number from outside the engine: the chance a ball in play is a hit (HS archive; errors count
as outs, as report_outcomes.ts does when contact isn't logged). Then
  quality strike % = strike % - (balls in play per pitch) x (hit chance on a ball in play).
Seasons: fit 2022, check 2023 (loop hard limit 2: HS 2022-2023 only; reads go through hs_open.py).
Run: python -I v14/analytics/q2_quality.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hs_open

con = hs_open.connect()
HITS = ('Single', 'Double', 'Triple', 'Homerun', 'Ground Rule Double')
rows = con.execute(f"""select g.season, p.pitch_type, sum(p.outcome in {HITS}), count(*)
  from hs_pitch p join hs_games g on g.game_id = p.game_id
  where {hs_open.OPEN_SQL} and p.letter = 'X' group by 1, 2 order by 1, 4 desc""").fetchall()
hs_open.check([r[0] for r in rows], 'q2 balls in play')
for yr, label in ((2022, 'fit 2022'), (2023, 'check 2023')):
    R = [r for r in rows if r[0] == yr]
    h = sum(r[2] for r in R); n = sum(r[3] for r in R)
    print(f'hit chance on a ball in play, HS {label}: {h / n:.4f} ({h:,} hits of {n:,} balls in play)')
    for _, t, hh, nn in R:
        if nn >= 1000:
            print(f'  {str(t):<10} {hh / nn:.4f} of {nn:,}')
