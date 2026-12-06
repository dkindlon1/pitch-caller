# V1.4 job 5: chase pitches judged as aimed, with normal misses

**Short answer: no, 10 of the 12 coach-logic checks pass and 2 fail. Checks 1, 2 and 3 now pass:** at 3-2 in a close game
the curveball in the dirt is out, and the curveball strike is the only close call, on every seed. Two checks still fail,
and I stopped there as the rules say. The engine, the checks and the numbers were not changed to force them:
- **Check 7** (chase pitches don't get hit harder) fails for `chase_down` on all five kinds, by +0.0005 to +0.0061
  runs per ball in play. The cause is in how the contract places the aim points and in real Single-A data, not a code bug
  (section 1). Fixing it needs Drew's decision.
- **Check 10** fails in one state, by 0.08 points of winning chance: bottom 7th, up 1, runners on second and third,
  nobody out, 3-0. Drew's ruling 3 covers "the winning run on third". Here the runner on third is the tying run and the
  winning run is on second, so the ruling as written does not cover it. It is the same state job 4 found, and nothing
  in this job touched it.

New bundle hash: `1c1d1a162bf250cfc17c986aeadeeff5988e8845d28d5c20e5923556a2302393` (parallel and one-at-a-time builds
match; loader test 0 failures). Tests 1–18 pass; test 19 fails on checks 7 and 10 only. Both runs give the same output
apart from the measured times. The engine code did not change. **11 of the 30 read-through calls changed** (table in
section 3). 3 changed pitch or intent; 8 only lost the spot the pro table used to suggest.

## 1. Did all 12 coach-logic checks pass? No: 7 and 10 fail

| # | Check | Result |
|---|---|---|
| 1 | 3-2, bases loaded, 2 outs, tie, 7th, home → strike, every seed | **Passes.** Curveball strike 100% (job 4: curveball in the dirt drawn on 287 of 500 seeds) |
| 2 | 3-2, bases loaded, 1 out, down 1, 6th → strike | **Passes.** Curveball strike 100% (job 4: curveball in the dirt 100%) |
| 3 | 3-2, first and second, 2 outs, up 1, bottom 7th, away → strike | **Passes.** Curveball strike 100% (job 4: curveball in the dirt 100%) |
| 4 | 3-2, bases empty, 2 outs, tie, 3rd (report only) | Call: curveball in the dirt. Close: fastball strike 17%, curveball strike 40%, curveball in the dirt 12%, changeup strike 31% |
| 5 | 0-2, bases empty, 1 out → a chase in the close list | Passes. Curveball strike 5%, curveball in the dirt 70%, changeup in the dirt 24% |
| 6 | Three balls: chase ball chance above the strike's | Passes, all six pitch kinds |
| 7 | Chase pitches don't get hit harder: `inplay_adj` ≤ 0 for every kind and chase intent | **Fails** for `chase_down`, all five kinds (table below). Chase up and chase away pass everywhere |
| 8 | 3-1, fastball 10 of 12, curveball 2 of 6 → fastball best | Passes. Fastball strike 100% |
| 9 | 3-1, slider 8 of 9, fastball 3 of 10 → slider best | Passes. Slider strike 100% |
| 10 | Heart hitter up, heart on deck, 3-0/3-1/3-2, first base open → a walk never beats the best strike (ruling-3 spots reported) | **Fails** in 1 of 3,408 checked states, by 0.08 points. In the 12 ruling-3 states (reported, not checked), the walk comes out ahead in 1: tie, runner on third, nobody out, 3-0, by 0.18 points |
| 11 | Up 11 in the 7th → decided, at most 4 close calls, no chase drawn unless best | Passes. Fastball strike 91%, curveball strike 9% |
| 12 | Up 2, bottom 7th, away, bases empty, 0-0 → strike | Passes. Fastball strike 100% |

### Check 7, with the numbers
`inplay_adj` = what a ball in play off the chase call is worth to the hitter, minus off a pitch aimed anywhere in the
zone, in runs (positive = the chase call gets hit harder). The standard error comes from 200 game-bootstrap replicates.

| Kind | chase up | chase down | chase away |
|---|---|---|---|
| Fastball | −0.0068 (0.0012) | **+0.0061 (0.0012)** | −0.0064 (0.0020) |
| Curveball | −0.0084 (0.0011) | **+0.0032 (0.0011)** | −0.0090 (0.0017) |
| Slider | −0.0074 (0.0012) | **+0.0031 (0.0011)** | −0.0128 (0.0019) |
| Change-Up | −0.0057 (0.0013) | **+0.0005 (0.0013)** | −0.0163 (0.0020) |
| other | −0.0071 (0.0012) | **+0.0040 (0.0011)** | −0.0106 (0.0019) |

**What I ruled out:** count mixing (the gap is the same at 0-0, 0-1 and 1-1, which are single counts); a coding slip (the raw
data lines up with it once the aim is applied); noise for the fastball (the gap is positive in each of the five seasons,
+0.002 to +0.008, and without any pull, +0.0059).

**What causes it** (`v14/job5/explore_adj.py`, `explore_adj2.py`, `explore_bip.py`):
1. **Where the contract puts the aims, about a third of it.** `chase_down` is aimed at the **middle of the plate**,
   while "anywhere in the zone" spreads its aims over the whole width, corners included. A curveball aimed in the dirt that
   misses up comes in belt-high down the middle, the hanging breaking ball every coach fears. Pitches aimed at the corners
   miss off the plate and are hit weakly. With the dirt aims spread across the width the same way, the fastball's gap
   falls from +0.0061 to +0.0044.
2. **High misses, about a sixth of it.** Aims in the top row of the zone miss above it, and those balls in play are
   pop-ups. In Single-A, a ball in play off a pitch 0–5 inches above the zone was worth −0.021 runs at 0-0, against +0.053
   for the middle third. Leaving the top row out of the zone aims takes off another 0.001.
3. **The rest is the data.** In Single-A, a low pitch put in play is usually a grounder, and grounders there produce runs
   (errors, infield hits). For the curveball, slider and change-up, part of the gap comes from the pull, which leans thin
   off-speed cells on the all-kinds cell (mostly fastballs). With no pull at all, the curveball is −0.0017, the slider
   +0.0013 and the change-up −0.0096. With both 1 and 2 removed and the pull kept, the fastball is +0.0034, curveball
   +0.0009, slider +0.0006 and change-up −0.0023.

**Why I did not fix it here:** the aim points are the contract's (*proposed*, section 3.2 step 4), and so is the pull. The
prompt fixes both. Changing either would change the contract to make a check pass. **Drew decides**, for example:
- (a) aim `chase_down` the same way as "anywhere in the zone" (spread across the width, not at the plate's middle). This
  is a contract change. It halves the gap but does not close it for the fastball;
- (b) accept that in this data a dirt-aimed pitch put in play is worth slightly more to the hitter, and rewrite check 7 as
  "not by more than noise". This is a change to the check, which only Drew can make;
- (c) leave it. **What it costs:** at most +0.0061 runs per ball in play × about 0.13 balls in play per chase-down
  pitch ≈ 0.0008 runs per pitch, under a tenth of the 0.010-run close margin. I checked it directly: with the five
  `chase_down` values set to 0 (a scratch bundle, not committed), all 30 read-through calls are the same. Only the draw
  weights move, by up to 3.5 points, slightly toward the chase.

### Check 10, with the numbers
- **Fails:** bottom 7th, up 1, runners on second and third, nobody out, 3-0: walk 18.77% against the best strike 18.69%
  (+0.079 points). The runner on third is the tying run; the winning run is on second. Drew's ruling 3 says "winning run on
  third", so I read it as a tie with a runner on third and kept this state checked. **Drew: does the ruling also cover the
  winning run on second with the tying run on third** (loading the bases sets up a force at every base, the same textbook
  reason)?
- **Reported (ruling 3):** 12 states (bottom 7th, tie, runner on third, 0 or 1 out, 3-0/3-1/3-2, with or without a runner
  on second). The walk comes out ahead in 1: runner on third, nobody out, 3-0, by 0.18 points (5.54% against 5.36%).

## 2. What aiming with misses changed, in a few sentences a coach would follow

Before, a chase pitch was judged only on the pitches that actually ended up in the dirt, as if the pitcher always hit his
spot. Now every pitch, chase or strike, is aimed at a spot and lands somewhere within about a foot of it, like a Single-A
pitcher with below-average command. So a curveball aimed in the dirt sometimes bounces, sometimes catches the bottom of the
zone and sometimes hangs. **At 3-2 with the bases loaded, the curveball in the dirt is now a ball 46.5% of the time
instead of 42.7%, and gets a swing and miss 22.0% of the time instead of 31.4%.** That makes it clearly worse than throwing
the curveball for a strike (winning chance 38.2% against 39.7%; before, it was a hair better). At 0-2 and 1-2 it is still
the main call, because there a ball costs little. Wild pitches went up a little (a fastball aimed half a foot under the zone
bounces a foot or more under it about a third of the time). **Spots:** with a foot of normal miss, aiming at the top,
bottom, inside or outside third barely changes where the ball goes. No spot gains the 0.010 runs the rule asks for, so the
engine no longer suggests one ("just throw a strike"). Every old and new ratio is in `v14/REPORT_job2.md`, section "Job 5
rebuild".

## 3. Read-through calls that changed, and the new bundle hash

Bundle `1c1d1a162bf250cfc17c986aeadeeff5988e8845d28d5c20e5923556a2302393`. Full page: `v14/READTHROUGH_job5.md` (same 30
situations, same seed 20261205). A call here is pitch, intent and spot.

| # | Situation | Job 4 call | Job 5 call | Why |
|---|---|---|---|---|
| 9 | 3-2 late | Curveball, chase down (in the dirt) | Curveball, strike | Judged with misses, the curveball in the dirt gets 1.41 times the misses of one aimed in the zone (was 1.91) and 1.20 times the balls (was 1.05). At 3-2 that loses, so the curveball strike is the only close call |
| 10 | Runner on third, 1 out | Curveball, strike, spot up | Curveball, strike | Spot gone (no spot gains 0.010 runs with misses). The fastball chase up and curveball in the dirt left the close list |
| 13 | Bases loaded, full count, late | Curveball, strike, spot up | Curveball, strike | Spot gone. The curveball in the dirt (56% of the close list in job 4) is out: check 1 passes |
| 14 | A pitch shaken off | Curveball, chase down (in the dirt) | Curveball, strike | Drawn both times. The curveball in the dirt fell from 22% to 7% of the close list, so the same seed now lands on the curveball strike |
| 15 | Hitter who missed a slider earlier | Slider, strike, spot away | Slider, strike | Spot gone (best gain 0.0095 runs, under the 0.010 line) |
| 17 | A two-pitch pitcher | Fastball, strike, spot away | Fastball, strike | Spot gone |
| 23 | Up 11 in the 7th (blowout) | Fastball, strike, spot away | Fastball, strike | Spot gone |
| 24 | Up 12 in the 7th (decided game) | Fastball, strike, spot away | Fastball, strike | Spot gone |
| 27 | Curveball off today | Fastball, strike, spot away | Fastball, strike | Spot gone; the fastball chase up left the close list |
| 29 | Switch hitter at 1-1 | Fastball, strike, spot up | Fastball, strike | Spot gone |
| 30 | Coach tap: late on the fastball | Fastball, strike, spot away | Fastball, strike | Spot gone |

(Job 4's report counted only pitch and intent. On that basis 3 calls changed: #9, #13's close list and #14.)

## 4. Fixes I made, and what I could not check

**Fixes I made (technical, under the Dec 5 rule):**
1. **Grid edges.** z runs from −2.5 to +4.0 in 39 rows of 2 inches. The prompt's top, +2.0 above a 1.9 ft zone = 3.9, is
   not a whole number of 2-inch rows, so it falls inside the last row. The outer rows and columns are open-ended: pitches
   beyond the grid (1.4% of them) go in the edge cells, and so does the normal's mass beyond the grid.
2. **"other" has no miss spread** in the file: it uses the four kinds' Single-A low-command spreads, weighted by their
   Single-A pitches (0.791, 1.032 ft). No kind was missing the low-command tier, so mid command was not needed.
3. **Ball-in-play value in cells with no balls in play.** 607 of 1,170 all-kinds cells, all far from the plate, never had
   one. They take the mean over all balls in play. Their weight is about 0, because their in-play rate is 0.
4. **Combining `inplay_adj` over count groups** (the contract keeps one number per kind and intent): weighted by the kind's
   pitches in each group × the chase aim's in-play rate, the same idea as job 4's weighting by band balls in play.
5. **One zone for the aims.** The grid pools seasons and batter sides, so the aims use the called zone's edges averaged
   over all located pitches: inside 0.913 ft, away 0.940 ft (top and bottom are 0 and 1.9 by construction).
6. **The spot table's pull** keeps side one level up: kind × side × count group → kind × side → all kinds and sides.
7. **Wild pitches.** An aimed chase-down pitch can land in or above the zone, so all six MLB height bands are used, each
   pitch placed by its raw height against `sz_bot`, as `hitter_data/v14_wp.py` does.
8. **Standard errors.** The spot table uses 1,000 game-bootstrap replicates (2,802 Single-A games). They are small (median
   0.0002 runs); a split-half check gave the same size (0.00014). `inplay_adj` uses 200 replicates, report only, not in
   the bundle.
9. **Supporting files.** The loader test expects `chase_model` and checks its shape. `report_tables.py` reads the new
   fields, and `REPORT_job2.md`'s appendix is regenerated. Test 8's fixtures and test 13's bench page were rebuilt (both are
   tied to the bundle hash). `report_tables.py` needs `PYTHONIOENCODING=utf-8` on this console.
10. **My own slips:** two scripted edits garbled their strings; the read-through header still said "job 3" on its first
    run. Both were fixed before anything was written or committed.

**Test 19 changes, and nothing else:** check 7 is now `inplay_adj ≤ 0` for every kind and chase intent. Check 10 skips
and reports bottom 7th or later, away, tie, runner on third, fewer than two outs (first base is open in every state of
that check). Tests 1–18 are unchanged.

**The engine** (`app/engine_v14.js`) did not change: no line differs from job 4. Its version label still says "job4
(contract rev 9)", because contract rev 10 changed only what the bundle's numbers mean, not the fields or how the engine
uses them.

**What I could not check:**
- whether HS pitchers miss like Single-A pitchers with low command. The spread is inferred (no aim data exists);
- the miss file measures height on Statcast's zone scaled to 1.9 ft, while the grid uses the called zone scaled to 1.9 ft.
  They differ by a few percent of zone height; I did not re-fit the spread;
- the iPad speed (the bench page is rebuilt; Node: median 0.031 ms per call);
- options (a) and (b) for check 7, which change the contract or the check.

## Test 19 output (run 1; run 2 identical; the quoted reason lines are trimmed from the 19.12 lines)
```
19.1 3-2, bases loaded, 2 outs, tie, 7th, home: close: Curveball strike 100%; best Curveball strike
19.2 3-2, bases loaded, 1 out, down 1, 6th: close: Curveball strike 100%; best Curveball strike
19.3 3-2, 1st and 2nd, 2 outs, up 1, bottom 7th, away: close: Curveball strike 100%; best Curveball strike
19.4 REPORT 3-2, bases empty, 2 outs, tie, 3rd: call Curveball chase_down; close: Fastball strike 17%, Curveball strike 40%, Curveball chase_down 12%, Changeup strike 31%
19.5 0-2, bases empty, 1 out: close: Curveball strike 5%, Curveball chase_down 70%, Changeup chase_down 24%
19.7 inplay_adj (runs): Fastball up -0.0068 down 0.0061 away -0.0064; Curveball up -0.0084 down 0.0032 away -0.0090; Slider up -0.0074 down 0.0031 away -0.0128; Change-Up up -0.0057 down 0.0005 away -0.0163; other up -0.0071 down 0.0040 away -0.0106
19.8 3-1, FB 10 of 12, CB 2 of 6: best Fastball strike; close: Fastball strike 100%
19.9 3-1, SL 8 of 9, FB 3 of 10: best Slider strike; close: Slider strike 100%
19.10 3408 states checked; walk minus best strike, largest: 7.925e-4 (3-0, 0 out, bases 011, inning 7 away, diff 1)
19.10 REPORT last-inning walk spots (Drew's ruling 3; reported, not checked): 12 states; the walk comes out ahead in 1: 3-0, 0 out, bases 001, inning 7 away, diff 0 (by 1.81e-3)
19.11 up 11 in the 7th, 1-1: decided true; L 1.747e-4; close: Fastball strike 91%, Curveball strike 9%; best Fastball strike
19.12 up 2, bottom 7th, away, bases empty, 0-0: close: Fastball strike 100%; best Fastball strike
19.12 REPORT 3-1, runner on 2nd, 1 out, tie, 7th, home: call Curveball strike; close: Fastball strike 22%, Curveball strike 45%, Changeup strike 32%
19.12 REPORT 3-1, runner on 2nd, 1 out, up 8, 2nd, home: call Curveball strike; close: Fastball strike 38%, Curveball strike 36%, Changeup strike 25%
19.12 REPORT 2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck: call Curveball strike; close: Fastball strike 29%, Curveball strike 38%, Changeup strike 34%
19.12 REPORT 1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5: call Curveball chase_down; close: Curveball strike 20%, Curveball chase_down 80%
19 FAILED CHECK 7: Fastball chase_down: inplay_adj +0.0061 runs (a ball in play off this chase call is worth more to the hitter than off the strike call)
19 FAILED CHECK 7: Curveball chase_down: inplay_adj +0.0032 runs (a ball in play off this chase call is worth more to the hitter than off the strike call)
19 FAILED CHECK 7: Slider chase_down: inplay_adj +0.0031 runs (a ball in play off this chase call is worth more to the hitter than off the strike call)
19 FAILED CHECK 7: Change-Up chase_down: inplay_adj +0.0005 runs (a ball in play off this chase call is worth more to the hitter than off the strike call)
19 FAILED CHECK 7: other chase_down: inplay_adj +0.0040 runs (a ball in play off this chase call is worth more to the hitter than off the strike call)
19 FAILED CHECK 10: walk beats the best strike by 7.93e-4 at 3-0, 0 out, bases 011, inning 7 away, diff 1
```
Full outputs: `v14/job5/test_run1.txt`, `v14/job5/test_run2.txt` (they differ only in the speed line's times).

## Commands and output
```
python tests_guard_2026.py                 # 0 failures
python -m v14.bundle.build                 # 22 workers (cores - 2), memory guard; hash 1c1d1a162bf250cfc17c986aeadeeff5988e8845d28d5c20e5923556a2302393 (24 s)
python -m v14.bundle.build --serial        # hash 1c1d1a162bf250cfc17c986aeadeeff5988e8845d28d5c20e5923556a2302393 (52 s)
python -m v14.bundle.test_bundle           # 0 failures
python -m v14.bundle.fixtures_job3         # test 8 fixtures; node app/engine_v14_bench_build.js  # test 13 page
node app/engine_v14_test.js                # twice: 1-18 ok, 19 FAIL (checks 7, 10); same apart from times
node v14/job5/readthrough.js               # v14/READTHROUGH_job5.md (11 of 30 calls changed)
PYTHONIOENCODING=utf-8 python -m v14.job5.report_section   # REPORT_job2 "Job 5 rebuild" tables
```
Seeds: game bootstrap 20261205 (spots: `[seed, b]`; `inplay_adj`: `[seed, 1, b]`); read-through 20261205. Data: Single-A
Statcast 2021–2025 caches, the MLB section of `wp_by_height_v14.json`, `miss_spread_inferred_v14.json` (pro only, not
re-run); HS 2022–2023 only through the existing build tasks. No snapshot, archive or HS data after 2023 was opened.
Commits on `feat/v14-partner`: 4a9c05d (spec rev 12, contract rev 10), 5eb5999 (build code), acab988 (bundle, tests,
REPORT_job2), then the read-through and this report. Nothing touched main, tags or production.
