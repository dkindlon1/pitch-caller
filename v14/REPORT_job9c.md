# V1.4 job 9c: back to the missed pitch beats starting a setup; no default setup spot

Branch `feat/v14-partner`, from job 9b's `83ba1e31`. Engine `app/engine_v14.js` (`engine_v14 job9c (contract rev 16)`).
The bundle is unchanged (`bf8e56d9…`). Nothing touches production, `main`, tags or V1.3's `app/engine.js`.

## The answer

- **Row 15 is fixed.** At 0-1 against the hitter who whiffed at a slider earlier, the call is the slider again. The draw
  is made only among the two slider calls (strike 58%, chase down 42%), and the label says "Back to the pitch he missed
  earlier." The fastball still starts a setup, but it is left out of the draw.
- **The default spot `in` is gone.** A setup start now sets a spot only when his shapes point one way. On job 6's 32
  situations, the 8 spot-`in` calls of job 9b now have no spot. That is because those pitchers' pitches are untagged.
- **Job 9c gives exactly job 7's call on all 32 of job 6's situations**: same pitch, intent and spot. Setups still
  label calls ("Good setup pitch…"), but in these rows they no longer change the call.
- **Predictability.** After a fastball, the next pitch is off-speed 20.7% of the time (job 7: 18.2%, job 9b: 25.1%).
  Four-pitch alternation happens in 2.9% of at-bats (job 7: 2.2%, job 9b: 4.4%). Guessing the most common next kind is
  right 70.4% of the time (job 7: 75.8%, job 9b: 67.4%). So job 9c sits between job 7 and job 9b, nearer job 7.
- **All 38 tests (39 lines, with 25a) pass.** The coach-logic checks (19) and the walk-option test (20) pass. The guard
  shows 0 failures.
- **For Drew to look at: the missed-pitch group acts often.** In test 38's 20,000 random situations it decided the draw
  in 11,407 of 16,905 calls, because those random logs are long and full of whiffs. In a real game it will act whenever
  this hitter has whiffed at that kind of pitch earlier in the game, from any pitcher. That is how piece 4 is defined.

## What changed (contract revision 16)

1. **Close-call order (4.2 step 4).** The draw is made among the first group that is not empty:
   1. calls that finish an unused setup;
   2. **calls that go back to a pitch he missed.** Piece 4 applies: he whiffed at that HS kind earlier this game;
   3. calls that start an unused setup;
   4. otherwise, all close calls.

   What is recorded:
   - Each `draw.close` entry carries `missed`.
   - `draw.among` and `why.setup.group` name the group that decided.
   - When group 2 decides, the label adds "Back to the pitch he missed earlier." It comes last in `why.setup.line`.
2. **Starting spot (4.3 step 3).** A start of setup 1 only, or 7 only, still gives `up`; setup 2 only still gives `in`.
   - When the call starts 1 and 2, or (at two strikes) 7 and 1 or 2: the shape rule decides as in job 9b.
   - If neither side or both sides fit, the setup gives **no spot**. There is no `value_pulled` comparison any more, and
     its code is removed.
   - The call keeps its "Good setup pitch" label, and the spot step goes on to the pro spot table. That table almost
     never clears its bar, so in practice: no spot.
   - Finishing spots and doors are unchanged.

## Tests

Guard (`python tests_guard_2026.py`), run first:

```
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

`node app/engine_v14_test.js`. The full output is in `v14/job9c/test_run.txt`. The report lines of tests 16, 19 and 20
are left out here.

```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (51 calls checked, alpha per call 1.96e-5, smallest p 1.87e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 216)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1400 strike calls, 0 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.679 ms, slowest 2.541 ms)
ok   14 reason lines (896 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 105 with the option, 107 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (12 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 a fastball strike with no setup in this at-bat starts one; untagged, it gets no setup spot (rev 16); a door comes first (559 starts with no setup spot (untagged, rev 16), 215 front doors)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25a starting weight: a setup term with n = 0 adds exactly setup_start_runs x L; a very large n adds almost nothing (n = 0 adds 1.4640e-4 (= 0.0017 x L 0.0861); n = 1e12 adds 3.91e-14; decided game -0.0017 runs)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 2059, among starters 387; door spots 948, setup spots 586
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2059, starters 387; door spots 948, setup spots 586)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (44 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 329, among starters 567
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 329, starters 567)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (180 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike that starts setups 1 and 2 with untagged pitches: no setup spot, label kept (186 calls: no setup spot, "Good setup pitch" label kept)
     38 REPORT 16905 calls: draw among finishers 329, missed pitch 11407, starters 618, all 4551; spot sources null 8501, coach 3042, door 947, pro data 4146, setup 269
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 329, missed 11407, starts 618, all 4551)
ALL TESTS PASSED
```

The report counts of tests 28 and 34 cover only the finishes and starts groups, as before. Test 38 also counts the
missed-pitch group.

**Existing tests changed** (only where the two fixes require it):

- **The shared `drawPool` helper** (used by tests 2, 3, 11, 14 and now 38) adds the missed-pitch group between finishes
  and starts (fix 1).
- **Test 11.** Its random pitchers have untagged pitches. A start of exactly one of setups 1, 2 or 7 must still give
  that setup's spot. A start of several must not give a setup spot, and then falls through to the existing pro-table
  check (fix 2). Before, any start had to give `up` or `in`.
- **Test 22.** Untagged fastball strikes that start setups 1 and 2 must now give no setup spot. Before, they expected
  `in` from the value comparison (fix 2). Its name was updated to match. Doors are checked as before.
- The bench page (`app/engine_v14_bench.html`) was rebuilt for the new engine. Test 13 checks it.

## Tilt check (check 2)

Job 6's 32 situations, seed 20261205. Full per-row table (call, spot source and group for each engine):
`v14/job9c/tilt.md`. Script: `node v14/job9c/tilt.js`.

| | Job 9b vs job 7 | Job 9c vs job 7 | Job 9c vs job 9b |
|---|---|---|---|
| Calls changed (pitch, intent or spot) | 8 | **0** | 8 |
| Pitch or intent changed | 1 | **0** | 1 |

| | Job 7 | Job 9b | Job 9c |
|---|---|---|---|
| Group that decided the call (its pool smaller than the close list) | — | starts 9 | starts 8, missed 1 |
| Spot sources | none 25, pro data 6, coach 1 | setup 8, pro data 6, none 17, coach 1 | none 25, pro data 6, coach 1 |

| Count group | Calls | Job 7 | Job 9b | Job 9c |
|---|---|---|---|---|
| first | 4 | FB 4 / strike 4 | FB 4 / strike 4 | FB 4 / strike 4 |
| ahead | 1 | SL 1 / strike 1 | FB 1 / strike 1 | SL 1 / strike 1 |
| even | 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 |
| behind | 12 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 |
| two_strikes | 7 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 |

In 8 situations the draw was still made among the setup-starting calls: rows 1, 11, 17, 18, 27, 29, 30, plus row 26,
where the coach picked the spot. In every one, the call is the fastball strike job 7 also drew, now with no spot. Row 15
was decided by the missed-pitch group.

## Predictability check (check 3)

This is job 9b's simulation with the same definitions: 2,000 at-bats per engine, the same at-bats for all three.
Script: `node v14/job9c/predictability.js`. Table: `v14/job9c/predictability.md`.

| | Job 7 (`71cc142`) | Job 9b (`83ba1e31`) | Job 9c |
|---|---|---|---|
| Pitches (per at-bat) | 7475 (3.74) | 7399 (3.70) | 7416 (3.71) |
| Right after a fastball: share off-speed | 18.2% of 2626 | 25.1% of 2649 | 20.7% of 2758 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.2% | 4.4% | 2.9% |
| Guess share (consecutive pitches in an at-bat) | 75.8% | 67.4% | 70.4% |
| Guess share, at-bat pitch 1 → pitch 2 only | 73.1% | 62.4% | 66.4% |

**In plain words:**

- Job 9c falls into fastball → off-speed less than job 9b and only a little more than job 7.
- It is easier to guess than job 9b and harder than job 7.
- Part of the change: a hitter who whiffs at a pitch earlier in the at-bat now tends to see that pitch again (the
  missed-pitch group). That makes repeats more common.

## Row 15 and the read-through (check 4)

`v14/READTHROUGH_job9c.md` has job 9b's 42 situations at seed 20261205, every row marked "proposed". Script:
`node v14/job9c/readthrough.js`.

**Row 15** (0-1, nobody on, 0 outs, 5th, tie; this hitter swung through a slider in his first at-bat):

- Job 9b: **Fastball strike, spot `in`**. The draw was among the setup-starting calls, and the fastball was the only one.
- Job 9c: **Slider strike, no spot.**
  - The draw is among the close calls that go back to the missed pitch: slider strike 58.4%, slider chase down 41.6%.
  - Left out: the fastball strike (it starts setups 1, 2, 3) and the changeup strike.
  - Label: "Back to the pitch he missed earlier."
  - Reason line: "Slider or Slider (chase down): too close to call, mixing so he can't sit on one. Mixing only among the
    close calls that go back to the pitch he missed."
  - This is job 7's call again.

**Other changes from job 9b:**

- **Rows 1, 11, 17, 18, 27, 29, 30 and 37:** still the fastball strike with the "Good setup pitch" label, but now
  without spot `in`. The shapes don't point one way.
- **Row 38** (setup 4: two off-speed, then the fastball): still the fastball strike that finishes setup 4. The `in` spot
  it had came from also starting setups 1 and 2, so it now has no spot.
- **The other 31 rows are unchanged.** That includes the finishing spots of rows 33–36 (`down`, `away`) and the doors of
  rows 41–42.

**Data against the ideas:** rows 38, 39 and 41 remain the read-through rows where a setup that costs runs decided the
call. The overall list is unchanged, since the bundle is the same.

## Anything not done exactly as written, and readings taken

1. **Reason line.** When the missed-pitch group narrows the draw, the reason line says "Mixing only among the close
   calls that go back to the pitch he missed." (or "Of the close calls, this one goes back to the pitch he missed." for
   a single call). The prompt names only the label. Without this, the existing sentence would have wrongly said the
   calls "start a setup".
2. **When the label appears.** "Back to the pitch he missed earlier." is added only when group 2 decided the draw
   (`draw.among` = `missed`). It is not added on every call where piece 4 applies.
3. **"Missed" ignores used setups and contrast.** It is piece 4 exactly: this hitter whiffed at a pitch of the call's HS
   kind earlier this game, from any pitcher, in any at-bat, the current one included.
4. **Two-strike rule.** A call that starts 7 and 1 (not 2) at two strikes now gets `up` only if a setup 7 or setup 1
   shape fits; otherwise no spot. That follows "7 and 1 or 2: the shape rule decides… neither → no spot". In job 9b it
   always got `up`.
5. **Not run:** the 2024 check, any refit, HS data after 2023, any snapshot or archive file. No number or bundle field
   changed.
