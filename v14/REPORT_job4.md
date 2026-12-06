# V1.4 job 4: fix what the read-through exposed, checked against how a pitching coach thinks

**Short answer: I fixed one real bug in the chase numbers, but 5 of the 12 coach-logic checks still fail, and I stopped
there as the rules say.** The chase bands started at the rulebook edge of the plate, while in this Single-A data the
zone as it was actually called runs about 1–2 inches wider. So part of "chase away" was really inside the called zone.
The fix measures the called zone and starts the bands there. After it, the changeup chase away at 3-2 with the bases
loaded is gone. But the engine still finds a **curveball in the dirt at 3-2 about as good as a strike** (checks 1, 2,
3). I could not fix that at its source inside this job, because the cause is in how the contract defines a chase call,
not a bug in the code. **Drew needs to decide how to handle it (section 2).** The engine and the checks were not
changed to force an answer.

New bundle hash: `9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3` (parallel and one-at-a-time builds
match; loader test 0 failures). Tests 1–18 pass. Test 19 (the coach-logic checks) fails on checks 1, 2, 3, 7 and 10. Both
runs give the same output apart from the measured times. Six of the 30 read-through calls changed (table in section 3).

## 1. What was wrong with the chase numbers, and what fixed it

**Ruled out first (all checked on the data, Single-A and MLB):**
- the outcome mapping from Statcast's `description`;
- the count: it is the one before the pitch (99.96% of walk rows are at 3 balls);
- the away sign: hit-by-pitches land on the inside half (1.2% of pitches there, 0.003% on the away half);
- the count-group mapping: as the contract says;
- the pull: it moves no rate in a large cell by more than 0.019.

Tables: `v14/job4/PART1_tables.md`.

**The bug: the zone's side edges.** The bands began at the rulebook zone (0.829 ft from the plate's centre). In
Single-A, half of the taken pitches at zone height are still called strikes at **0.90–0.98 ft**, widest in 2022–2024
(the league's robot-umpire years). The strip just outside the rulebook edge was called a strike on 82–84% of takes in
those years. In the change-up's two-strike chase-away band, that strip had a 4% ball rate and a 42% in-play rate. So the
band was mostly pitches that really were strikes. The top and bottom edges as called match the rulebook lines closely.

**The fix (`v14/bundle/build.py`):** each edge of the zone is measured, per season and batter side, as the line where
half of the taken pitches are called strikes. The chase bands start there; the spot table uses the same zone. Band
sizes are as the spec says (1 ft beyond the side or top, anywhere below).

What changed:

| Ratio | Before | After |
|---|---|---|
| Change-up chase away, two strikes: ball | 0.914 | 1.155 |
| Change-up chase away, two strikes: in play | 1.251 | 1.037 |
| Fastball chase up, two strikes: ball | 1.016 | 1.134 |
| Curveball chase down, two strikes: ball | 1.013 | 1.045 |

Before, 3 Single-A cells failed the logic check (ball ratio above 1, in-play ratio below 1); now 1 does. That one is
**change-up chase away at two strikes, in play 1.037**. In the data, 21.5% of change-ups landing in that band are put
in play, against 20.1% of all change-ups at two strikes; MLB, measured the same way, gives 1.20. That is what the data
says, so it stays, not edited. Every ratio, old and new, is in `v14/REPORT_job2.md`, section "Job 4 rebuild".

**Something I found but did not change:** the "two strikes" group pools 0-2, 1-2, 2-2 and 3-2. At 0-2 pitchers throw
many waste pitches, so the pooled ball ratios are lower than at 3-2. For example, a curveball in the dirt has a ball
ratio of 0.97 at 0-2 and 1.12 at 3-2. The grouping is in the contract. It is also not what causes checks 1–3 (section 2).

## 2. Did all 12 coach-logic checks pass? No: 1, 2, 3, 7 and 10 fail

| # | Check | Result |
|---|---|---|
| 1 | 3-2, bases loaded, 2 outs, tie, 7th, home → strike, every seed | **Fails.** Close list: curveball strike 44%, curveball in the dirt 56% (287 of 500 seeds draw the chase) |
| 2 | 3-2, bases loaded, 1 out, down 1, 6th → strike | **Fails.** Curveball in the dirt 100% |
| 3 | 3-2, first and second, 2 outs, up 1, bottom 7th, away → strike | **Fails.** Curveball in the dirt 100% |
| 4 | 3-2, bases empty, 2 outs, tie, 3rd (report only) | Call: curveball in the dirt. Close list: fastball strike 4%, fastball chase up 14%, curveball strike 22%, curveball chase down 31%, changeup strike 15%, changeup chase away 14% |
| 5 | 0-2, bases empty, 1 out → a chase in the close list | Passes. Fastball chase up 23%, curveball chase down 77% |
| 6 | Three balls: chase ball chance above the strike's | Passes, all six pitch kinds |
| 7 | Every count: chase in-play chance below the strike's | **Fails** for change-up chase away at all four two-strike counts. For example, 3-2: 0.2085 against 0.1949 |
| 8 | 3-1, fastball 10 of 12, curveball 2 of 6 → fastball best | Passes. Fastball strike 100% |
| 9 | 3-1, slider 8 of 9, fastball 3 of 10 → slider best | Passes. Slider strike 100% |
| 10 | Heart hitter up, heart on deck, 3-0/3-1/3-2, first base open → a walk never beats the best strike | **Fails** in 2 of 3,420 states, by 0.18 and 0.08 points |
| 11 | Up 11 in the 7th → decided, at most 4 close calls, no chase drawn unless best | Passes. Decided (a run is worth 0.017 points); fastball strike 91%, curveball strike 9% |
| 12 | Up 2, bottom 7th, away, bases empty, 0-0 → strike | Passes. Fastball strike 100%. Report-only lines are in section 5 |

### Checks 1–3: a curveball in the dirt at 3-2. The cause, with the numbers

Check 1, worked through by the engine. Each call's chances are ball / hbp / called / whiff / foul / in play.

| Call | Value (our win chance) | Chances |
|---|---|---|
| Fastball strike | 0.3884 | .321 / .009 / .076 / .114 / .220 / .259 |
| Curveball strike | 0.3972 | .377 / .016 / .130 / .152 / .149 / .177 |
| **Curveball in the dirt** | **0.3977** | .427 / 0 / .008 / .314 / .140 / .111 |

What each result is worth: walk 0.186; strikeout 0.668; ball in play 0.458.

The curveball in the dirt has 5 more points of balls (a walk-in run) than the curveball strike, but twice the misses
(31% against 15%). Those two effects cancel almost exactly, to 0.002 runs. In checks 2 and 3 the chase is ahead by 0.02
runs, so it is the only close call.

Why the chase call gets that many misses:
1. **The borrowed numbers say so.** In Single-A, a curveball landing below the zone at two strikes gets 1.9 times the
   misses of an average curveball and only 1.05 times the balls.
2. **A chase call is credited with perfect aim.** The contract computes it from pitches that *landed* in the band
   ("assumes he hits the chase spot"). A strike call uses the HS chances as they are, misses included. So a chase call
   gets a command bonus a strike call never gets. At 3-2, where the walk is the disaster, that bonus decides the call.
   This is in the contract's own definition (3.2 step 4, and the spec's known limits), not a coding bug.
3. **The count grouping is not it.** With Single-A ratios from 3-2 alone, the curveball in the dirt gets *better*
   (0.4015 against the strike's 0.3976), because its miss ratio rises to 2.14. With MLB's ratios the strike would win
   (0.3777 against 0.3976).

**What Drew can decide** (I made none of these, because each changes the contract):
- **(a) My recommendation: give a chase call the pitcher's usual miss.** Treat it as *aimed* at the band, with the same
  spread around the target as the average pitch of that kind and count has. Then it carries misses back over the plate
  and non-competitive misses, just as a strike call does. This removes the perfect-aim bonus at its source. I have not
  built or tested it.
- (b) Take the chase ratios from MLB instead of Single-A. Checks 1–3 would pass by the numbers above, but choosing a
  source because it gives the wanted answer is not a principled fix.
- (c) Split 3-2 into its own count group. This does not fix checks 1–3 (point 3 above).

### Check 7: change-up chase away is put in play a little more than a change-up strike at two strikes
This is the one cell that still fails the data check in section 1 (ratio 1.037). The data shows it in both sources, and
those balls in play are weak (in-play adjustment −0.059 runs). Option (a) above would probably change it, because the
band would no longer be made only of pitches that just missed. Until Drew decides, it stays as the data says.

### Check 10: two walk-off states where the walk wins by a hair
- Bottom 7th, tie, runner on third, nobody out, 3-0: walk 5.54% against best strike 5.36%.
- Bottom 7th, up 1, runners on second and third, nobody out, 3-0: walk 18.77% against 18.69%.

These are the textbook spots for putting the hitter on: the extra runner doesn't matter and sets up a force or a double
play. The edge is noise-sized. After the walk, the chance of no runs scoring is 0.111 (2,015 PAs). Continuing the at-bat
at 3-1, it is 0.104 (210 PAs, standard error about 0.02). In the other 3,418 states the walk costs us. I left the check as
written. **Drew: do you want this check to allow the last-inning case with the winning run on third?**

## 3. Read-through calls that changed, and the new bundle hash

Bundle `9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3`. Full page: `v14/READTHROUGH_job4.md`
(same 30 situations, same seed 20261205).

| # | Situation | Job 3 call | Job 4 call | Why |
|---|---|---|---|---|
| 10 | Runner on third, 1 out | Fastball, chase up | Curveball, strike | Drawn both times. The curveball strike was and is the best call; the close list was re-weighted (counts now valued with this 5-hole hitter at the plate, chase numbers rebuilt), so the same seed now lands on the curveball strike |
| 13 | Bases loaded, full count, late | Changeup, chase away | Curveball, strike | The changeup chase away is gone (two-strike ball ratio 0.91 → 1.16 with the called zone). A curveball in the dirt is still in the close list (check 1 fails); the seed drew the strike |
| 18 | Every grade blank | Curveball, strike | Fastball, strike | Drawn both times. Counts are now valued with a top-of-the-order hitter at the plate, which widened the fastball strike's lead (weight 37% → 61%) |
| 23 | Up 11 in the 7th (blowout) | Curveball, chase down | Fastball, strike | Now a decided game (a run is worth 0.02 points, under the new 1-point line): ranked by runs allowed, 2 close calls instead of 12 |
| 24 | Up 12 in the 7th (decided game) | Fastball, chase up | Fastball, strike | Still decided. The chase-up fastball has more balls after the zone fix (1-1 ball ratio 1.37 → 1.50) and fell out of the close list |
| 30 | Coach tap: late on the fastball | Fastball, chase up | Fastball, strike | The chase-up fastball fell out of the close list (same reason), and counts are valued with this hitter at the plate. Fastball strike 84% |

## 4. Fixes I made, and what I could not check

**Fixes I made (technical, under the Dec 5 rule):**
1. **Wild-pitch height bands.** The chase-down band now starts at the measured bottom edge. The build's assert assumed
   the rulebook edge, so "low" is now the rest of the chase-down band.
2. **Spot table.** Its thirds now come from the same called zone, so "in the zone" means the same thing for spots and
   chases. 16 of the 240 spot gains crossed the "0.010 runs and 2 SE" line one way or the other; they are listed in
   REPORT_job2.
3. **Tests 10 and 16** looked up `runs.D` with the old keys. They now add the hitter's lineup group (`|any`, or `|heart`
   for the 4-hole hitter in test 16), as contract rev 9 requires. What they check is unchanged. The decided-game search
   in test 10 now finds up 9 in the 5th under the 0.01 line.
4. **Test 8 and test 13.** Test 8's fixtures were rebuilt (`python -m v14.bundle.fixtures_job3`), and so was test 13's
   bench page (`node app/engine_v14_bench_build.js`). Both are tied to the bundle hash.
5. **Supporting files.** The loader test (`test_bundle.py`) now expects 1,152 `D` cells and `decided_run_worth` 0.01.
   `report_tables.py` reads the `D|any` sizes. The engine's version label now says "job4 (contract rev 9)".
6. **My own read-through script** had a broken replacement on its first run, which made the changed-calls list empty;
   fixed before the page was written.

**Part 2 (D by lineup group), and something to know about it.**
- Group cells are mixed toward `D[...|any]` with 50 PAs. Effective sizes: top median 453 PAs, heart 932, bottom 1,383.
- 19 of 1,152 cells have under 100 PAs (16 top, 2 heart, 1 bottom; listed in REPORT_job2).
- These cells mostly measure **who bats after** the hitter, not the hitter himself. At 0-0, nobody on, nobody out, the
  expected runs are 0.648 with a heart hitter leading off, 0.715 for a bottom hitter, 0.811 for a top hitter. Behind the
  1–2 hitters comes the heart of the order. `Dpa` was already built this way, so the comparison is consistent. But it
  means a heart hitter at the plate does not make continuing the at-bat look worse for us. Walking him at 3-1 with the
  9-hole hitter on deck still raises our winning chance by 0.49 points (43.28% → 43.77%; it was 0.56). With a heart
  hitter on deck the walk costs 1.88 points. A coach often pitches around in that spot, so this may be fine. It is
  reported, not judged.

**Engine changes (Part 4):** only the `D` lookup, which now adds this hitter's lineup group, and the version label. The
decided-game line was already read from the bundle.

**What I could not check:**
- the iPad speed (the bench page is rebuilt; Node: median 0.03 ms);
- whether HS umpires call a zone like Single-A's (the bands are measured on the Single-A zone, because they are applied
  as Single-A ratios);
- option (a) above, which I did not build.

Part 6's "every test passes" is not met: test 19 fails as described above.

## 5. Test 19's report-only lines (run 1)
- 4: 3-2, bases empty, 2 outs, tie, 3rd: curveball in the dirt (close list in section 2).
- 12a: 3-1, runner on 2nd, 1 out, tie, 7th, home: curveball strike. Fastball 22% / curveball 45% / changeup 32%, all strikes.
- 12b: the same 3-1, up 8 in the 2nd: curveball strike. Fastball 38% / curveball 36% / changeup 25%, all strikes.
- 12c: 2-1, runner on 2nd, 2 outs, tie, 6th, 8-hole hitter with power 5, 9-hole on deck: curveball in the dirt drawn.
  Close: fastball strike 27%, curveball strike 35%, curveball in the dirt 7%, changeup strike 31%.
- 12d: 1-2, nobody on, tie, contact-5 leadoff hitter: curveball in the dirt 100%.

## Commands and output
```
python tests_guard_2026.py                 # 0 failures
python -m v14.job4.part1                   # Part 1 diagnosis -> $PITCHIQ_DATA/fits/v14/job4/part1.json
python -m v14.job4.per_count               # single-count ratios -> $PITCHIQ_DATA/fits/v14/job4/per_count.json
python -m v14.bundle.build                 # hash 9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3
python -m v14.bundle.build --serial        # hash 9b1a50953c6c370e816dd8801aed8d5227924dadbcce526c6a359493839336e3
python -m v14.bundle.test_bundle           # 0 failures
node app/engine_v14_test.js                # twice: v14/job4/test_run1.txt, test_run2.txt (1-18 ok, 19 FAIL; same apart from times)
node v14/job4/readthrough.js               # v14/READTHROUGH_job4.md (6 of 30 calls changed)
```
Commits on `feat/v14-partner`: 2e3ecd2 (spec rev 11, contract rev 9), 9efa4f6 (build code), then the bundle, engine,
tests, reports and this report. Nothing touched main, tags, production or HS data after 2023.
