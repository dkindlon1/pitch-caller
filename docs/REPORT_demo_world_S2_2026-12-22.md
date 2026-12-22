# Report: demo world, job S2 (Dec 22, 2026): STOPPED at S2b

Branch feat/demo-world, started at b3d736f8 (had not moved). Local Docker database only, mail off, nothing pushed.
Engine db308edf… and bundle 09a3ab6a… unchanged at the start and end (`node v14/analytics/a1/hashes.js`: "engine and
bundle unchanged" both times; end copy in v14/seed/out/s2b_hashes_end.txt). No file outside v14/seed/ and docs/ changed
except v14/loop/SUMMARY.md, as the prompt says; in docs/ the spec only gained its "Approved amendments (Dec 22)" section.

## Why it stopped

Drew's A21 fix says: guarantee by schedule that each improver and each non-landing slider has enough pitches to be
judged; state the floor; "if a total is too small for that, stop and report". The schedule check shows that **no
schedule inside the tier totals can make those story checks pass reliably**, so I stopped before building any game.

- The driver draws each pitch's result from the V1.3 engine's outcome model with the pitcher's true grades (as
  app/chart_driver.js does). In that model, moving a pitch's true command across the whole 1 to 5 scale moves its
  strike % by only about 17 points for a fastball (43% to 60%) and 13 for a slider (43% to 56%). The 1 to 5 "grade"
  doesn't move it at all. (Checked against the S2a trial game: its fastballs, true command 2.8, were 57.0% strikes on 79
  pitches, against about 54% in the model, inside the noise; v14/seed/spikes/out/s2a_rates.txt.)
- **Improvers** (L03, L04, R16-02; early tier, 160 to 175 game pitches): even with true command rising from 1.5 to 5
  and 60 pitches in each of the first and last 3 weeks, the expected gain is about 12 strike points against D5b's
  8-point margin, with a standard error of about 9. Each passes about 68 to 69% of the time. Being 95% sure would take
  roughly 650 to 850 pitches on each side.
- **Non-landing sliders** (L05, R16-03): at true command 1 the slider's strike % is 42.9 against about 49.5 for the
  teammates' sliders (the team's average read as his teammates' sliders; counting his own pulls the average toward
  his and narrows the gap by about 0.6 to 1.2 points, so this is the generous reading; if the spec's
  "their team's average" means the team's strike % over all pitches, Lakeview's is about 52 to 53% and the gap 9 to 10,
  16U's about 52% and the gap about 9, so each passes 43 to 50% of the time: still short). That expected gap of about 6.5 points is already under the spec's own "10+ points under". Each
  passes about 34% of the time, and more sliders only lower it (the expected gap is under the margin).
- **All five together pass in about 4% of correct builds** (at most one misses: 23%). The 8-point margin was the loop's
  own proposal in S1 (WORLD.md section 5), made without checking it against the outcome model; the 10 points is in the
  spec's D5b.

## What was done

**S2a.** Drew's Dec 22 rulings recorded word for word in v14/loop/SUMMARY.md and under a new heading in the spec;
WORLD.md updated (header list; A1, A20, A21 rows). One Rivers travel game charted end to end
(`node v14/seed/spikes/s2a_travel.js`, out/s2a.txt), next to a high school game with the same seeds:
- Nothing stored differs between travel and high school except the level. Same seeds, same 150 calls pitch by pitch
  (travel uses the high school numbers). Same event and game keys. 1 pack and 11 learned rows each. The app's reports
  call answered 200 three times. Projections built for all 4 pitchers. 0 page errors, 0 server failure lines.
- The same sign-in trap as college: the iPad's level stays "hs" after signing in to a travel team, so the build sets
  "travel" itself.
- Gaps on that game (s2a_gaps.txt; the trial script's own gap line in s2a.txt read the wrong key and says 0 balls in
  play): no landing cell 13.3%, no contact on 8 of 25 balls in play, coach calls 0 (the old driver's pick
  does nothing on V1.4, as S1 found; A8's new driver was not built).

**S2b.** New files: v14/seed/world.js (the fixed world: teams, game dates, staff, 64 pitchers with tiers, arsenals,
true grades, stories, grade changes), v14/seed/schedule.js (turns it into v14/seed/schedule.json; deterministic, no
random numbers), v14/seed/check_schedule.js (separate code; reads the schedule and the world). Run fresh
(out/s2b_check.txt):

```
PASS  games LV 15, R16 10, R14 8, NF 18, SU 6, PC 3; 60 in all; every game inside Sep 28 to Dec 20
PASS  tier counts: full 4, early 8, not enough yet 14, new 6; the lapsed team 2 early, 4 not enough yet
      every tiered pitcher inside his band at the assumed mix (all 38 PASS; table in the output file)
PASS  no 'not enough yet' or 'new' pitcher finishes a game
info  planned totals by team: LV 1724 (world 1753), R16 1119 (world 1029), R14 815 (world 763), NF 2528 (world 2270), SU 840 (world 780), PC 345 (world 345)
PASS  every planned outing at least 12 under the team's limit (LV, Pinecrest 105; Rivers 95; college 110)
PASS  every game covered: planned pitches within 10 of its expected length either way, closer under the limit
PASS  rest days by planned pitches (66+: 4 days; 51-65: 3; 36-50: 2; 21-35: 1); nobody pitches twice on one day
PASS  A2: LV Dec 17; R16 Dec 19; R14 Dec 19; NF Dec 15, 19; SU Dec 18
PASS  A21: 8 named (6 Drew named, spares L08 and R16-06); scheduled 20+ in the last 3 weeks:
      R14-02 30, R14-03 93, L06 30, R16-05 30, L07 30, R14-04 30, L08 30, R16-06 35 -> 8 qualify; none has a story
PASS  improvers: L03 60 and 61, L04 60 and 60, R16-02 72 and 60 (floor 60 in the first and last 3 weeks)
PASS  non-landing sliders: L05 about 38, R16-03 about 46 sliders at the assumed share (floor 30)
PASS  injured R16-04: none Oct 25 to Nov 7, 2 games before, 3 after, 1 team game missed
PASS  2 partly charted (LV-08, R16-09), 1 offline (LV-05), 1 ended next morning (LV-11), doubleheaders 16U twice,
      14U once, 6 grade changes (none on R14-07), L14 no game
PASS  A15: 14U season Sep 28 to Oct 25 has games; its games in it Oct 10 (2), Oct 18, Oct 24; after Nov 30: Dec 6, 13, 19
info  alternatives (all five pass / at most one misses): D5b as stated 4% / 23%; strike %, direction only 48% / 86%;
      zone %, improvers +8, sliders 10+ under 43% / 87%; zone %, improvers +8, sliders 5+ under 69% / 96%;
      zone %, improvers +8, sliders under the team at all 85% / 99%
FAIL  the planted-story checks (D5b as WORLD.md states them) all pass in a correct build at least 9 times in 10: 4%
1 check(s) FAILED
```

The line "every tiered pitcher inside his band" uses **assumed** mix shares (fastball 62%, 52% or 42% for 2, 3 or 4
pitches). The engine picks the pitches, so the real shares are only known after a pilot build, and none was run.

**A15** (shown before building, as ruled): 14U's frozen season is Sep 28 to Oct 25. The 14U games after Nov 30 that
A21 needs (Dec 6, 13, 19) fall outside it. A frozen recap takes only games dated inside its season and is built once
(web/lib/report_jobs.ts:172-176, 187), so there is no contradiction.

## D3, D4, D5, D5c

Not run: S2c to S2e were not started (the stop above). No generator, no world build, no dating step, no D3 comparison.
Games, pitches and pitchers per program are **planned only**: Lakeview 15 games, 1,724 pitches, 13 of 14 pitchers
(L14 is bullpen-only); Rivers 18, 1,934, 18 of 18; Northfield 18, 2,528, 16 of 16; Summit 6, 840, 10 of 10; Pinecrest
(lapsed) 3, 345, 6 of 6; 7,371 in all, inside the spec's 6,000 to 8,000. No gap rates were measured beyond the trial game.

## Decided by the loop (flagged)

- How pitchers are given to games (schedule.js header): phase budgets, floors first, full-tier pitchers last; the
  pitcher with the most room in his band finishes each game; full-tier and college pitchers take a game's leftover.
- Team rules: per-game limits LV and Pinecrest 105 (the app's default cap), Rivers 95 (Pitch Smart, ages 13 to 16),
  college 110; rest days by planned pitches as above; plans stay 12 under the limit.
- Rivers: no game the day after a doubleheader. The first draft had a third weekend game, and the roster's tier totals
  couldn't cover it under rest rules without a "not enough yet" pitcher finishing it. 16U plays 7 innings; 14U
  tournament games end after 6 under a time limit.
- "New" pitchers face one batter once (planned 4) instead of WORLD.md's 8, 4, 6, 7, 3. The lapsed team's totals moved
  to 115, 95, 45, 40, 30, 20 so its two early pitchers' busiest pitch can reach the check's 55 in 3 games (X01 is
  planned 130: he finishes all three games).
- Planned totals by team differ from WORLD.md (above). Each game is planned to its expected length; the pitcher with the
  most room in his band finishes it (full-tier, college or early), so some early pitchers go past their WORLD.md totals
  up to a band-safe ceiling (R14-03 110 to 162, R16-04 120 to 163) and some pitchers stay under (L01 502 of 520).
  Tiers unchanged.
- Floors: improvers 60 pitches in each of the first and last 3 weeks; A21 pitchers 30 in the last 3; non-landing
  sliders 30 sliders (WORLD.md's number).
- The 6 grade changes (pitchers and dates in world.js), the game dates, opponents and hitters per opponent, arsenals,
  pitcher names.

## Proposed amendments

| # | Change | Why | Effect |
|---|---|---|---|
| A22 | Judge the improvers and the non-landing sliders on **zone %** (landing cell inside the zone, of located pitches; the dashboard's own zone %, web/lib/dash_now.ts:111, which is the driver's heart and edge cells) instead of strike %: improvers +8 points last 3 weeks over first 3; non-landing sliders 5+ points under the teammates' sliders; at most one of the five may miss, and it is named | strike % can't carry these stories in this outcome model (above); true command moves zone % about 34 points across the scale, twice as much, and coaches see zone % on the dashboard | D5b (S3). Chance a correct build passes: 96% (all five 69%). Other choices with their numbers are in the "alternatives" line: zone % with sliders under the team at all 85% / 99%; strike %, direction only 48% / 86%; as stated 4% / 23% |
| A23 | Rivers: no game the day after a doubleheader (WORLD.md's "2 or 3 games a weekend" becomes doubleheader Saturdays plus single weekend games); 14U games end after 6 innings (time limit) | rest rules and the tier totals can't cover a third game in two days | A2's spacing; D5c per-week counts |
| A24 | Planned totals move from WORLD.md where game length needs it: new pitchers one batter (about 4), the lapsed team as above, the pitcher with the most room in his band (full-tier, college or early) takes each game's leftover, early ones only up to a band-safe ceiling | the totals are targets; the tiers are what the spec asks for | D5b tier recount (S3); D8 (S4) |

## Go or hold for S3

**Hold.** S2 isn't done: S2c to S2e need Drew's pick on A22 (it sets the true grades and floors the generator plants),
then A23 and A24. After that S2 can go on from S2c with the same schedule code.

## Not verified

- The mix shares: assumed, not measured. A pilot build is the first step of S2c.
- The pass chances use a normal approximation, the outcome model averaged over seven spots and nine counts with fixed
  weights, the assumed slider share, 85% located, feel and confidence fixed at 0.7 in the model's pitch, L04's slider at a flat 3.25 in Lakeview's average, and the five pitchers treated as independent (L04 is in
  L05's team average). They are estimates, not measured on built games.
- That the coaches' confirmed grades (which the engine reads) won't shift the improvers' and sliders' pitch counts
  between phases: the engine calls fewer of a pitch the coach grades low.
- The V1.4 coach-pick driver (A8), V1.3 college games in the new driver, determinism with the page clock pinned, the
  under-13 steps, the dating step: none started.
- Reviews of check_schedule.js and this report's numbers: recorded in v14/loop/SUMMARY.md.
