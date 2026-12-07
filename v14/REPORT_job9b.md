# V1.4 job 9b: setups only where they make sense, contrast, no repeating patterns

Branch `feat/v14-partner`, from job 9's `72b937cb`. Engine `app/engine_v14.js` (`engine_v14 job9b (contract rev 15)`),
bundle unchanged (`bf8e56d9…`). Nothing touches production, `main`, tags or V1.3's `app/engine.js`.

## The answer

- **The fastball lean is gone.** On job 6's 32 situations, the behind-count mix is back to job 7's exactly: FB 5, SL 2,
  CB 5 (job 9 had FB 10, SL 2, CB 0). The five curveball → fastball swaps of job 9 are all undone:
  - rows 19 and 20 (3-1) and rows 31 and 32 (3-0): no setup starts at those counts any more;
  - row 21 (2-1, power-5 hitter): no start at 2-1.
- **Against job 7, 8 of 32 calls differ, and only 1 changes the pitch.** That one is row 15: a 0-1 slider strike became a
  fastball strike, because the fastball starts setup 2 and the slider doesn't. The other 7 keep job 7's fastball strike
  and gain spot `in` from a setup start, at 0-0 and 1-1.
- **A setup decided the call in 9 of the 32** (job 9: 15). All 9 were starts. No setup finished, because these rows
  have no pitch from this at-bat in the log.
- **The engine does not fall into a fastball → breaking ball pattern.** Over 2,000 simulated at-bats per engine:
  - after a fastball, the next pitch is off-speed 25.1% of the time (job 7: 18.2%, job 9: 28.6%);
  - 4.4% of at-bats have four pitches in a row alternating fastball / off-speed (job 7: 2.2%, job 9: 5.9%);
  - a hitter who always guesses the most common next kind is right 67.4% of the time (job 7: 75.8%, job 9: 66.4%).
  So it switches speeds more often than job 7, a little less than job 9, and is harder to guess than job 7. Job 7 was
  the more predictable one: it repeats the same pitch more.
- **All 34 tests (35 lines, with 25a) pass.** The coach-logic checks (19) and the walk-option test (20) pass. The guard
  shows 0 failures.

## What Drew decided during the job (asked, answered, followed)

1. **Predictability at-bats.** At-bat i is the i-th generated situation the engine accepts (situations already over
   are skipped). No coach choices and no shake-off on any pitch.
2. **"Used against him"** is per setup number. Finishing setup 1 either way (strike or chase down) uses setup 1.
3. **The starting weight** counts the `start_share` of every applying term, base and bonus, of each setup the call
   finishes by B. Applying terms of setups it does not finish add nothing.
4. **A shake-off on the current pitch (`shaken_off_now`)** counts toward the 3 shake-offs in the "not working" test.

## What changed (contract revision 15)

- **Starts (A).** A close call starts a setup only when all of these hold:
  - the count is not 2-0, 2-1, 3-0 or 3-1, pitch-around is not in force, and the game is not decided;
  - the call is a valid setup pitch;
  - a valid payoff pitch exists: not off today, not shaken off now, working today, and contrasting with the call;
  - the call's strike grade is 5.5 or more, or blank.
- **"Not working" (for setups only)** means both: 3 or more shake-offs of that HS kind in this inning and the one
  before, and a thrown-only `x_2` over the whole game below 0. `game_log` entries gain `inning`; a blank inning counts
  as the current inning. Piece 2 is unchanged.
- **Finishes (B)** need contrast with the pitch before (setup 7 always passes), and a `strike` intent at 2-0, 2-1, 3-0
  and 3-1. The measured terms still apply exactly as in job 9.
- **Contrast (C):** speed (fastball vs off-speed, unless the off-speed pitch is CH `firm` or CB `power`), or movement
  direction from the table in the prompt.
- **Spots (D):** door, then the finishing spot (setup 1 → `down`, setup 2 → `away`), then the starting spot by his
  shapes, then the pro table.
- **Repeats (E):** a setup already finished against this hitter this game no longer narrows the draw. Its sentence
  adds "(he's seen this one)". `draw.used` and `why.setup.used` list those setups.
- **Wording (F):** the setup 1 sentences say "for a strike, low in the zone", "just below the zone" and "sets up the
  off-speed pitch low". None says "in the dirt". The read-through's intent words now say "chase down", without
  "(in the dirt)".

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

`node app/engine_v14_test.js` (full output in `v14/job9b/test_run.txt`; the test 16, 19 and 20 report lines are left out
here):

```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (53 calls checked, alpha per call 1.89e-5, smallest p 5.91e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 208)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1406 strike calls, 0 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.731 ms, slowest 3.068 ms)
ok   14 reason lines (940 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 105 with the option, 107 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (12 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 a fastball strike with no setup in this at-bat starts one and gets its spot (2d.2); a door comes first (559 setup spots (all in: setup 2's strike term -0.0230 vs setup 1's -0.0012), 215 front doors)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25a starting weight: a setup term with n = 0 adds exactly setup_start_runs x L; a very large n adds almost nothing (n = 0 adds 1.4640e-4 (= 0.0017 x L 0.0861); n = 1e12 adds 3.91e-14; decided game -0.0017 runs)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 2059, among starters 2241; door spots 1004, setup spots 1400
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2059, starters 2241; door spots 1004, setup spots 1400)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (44 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 329, among starters 2123
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 329, starters 2123)
ALL TESTS PASSED
```

In test 28's 20,000 random calls, the "starts" pool decided the draw 2,241 times (job 9: 7,551) and the "finishes"
pool 2,059 times (job 9: 2,673).

**How the existing tests changed:**

- **Test 21:** unchanged. Its fastball → curveball / changeup pairs all contrast, so it passes as written.
- **Test 22:** its counts were 0-1, 1-1, 1-0 and 2-1. 2-1 is replaced by 0-0, because A forbids a start at 2-1.
  Nothing else changed.
- **The shared `drawPool` helper** (used by tests 2, 3, 11, 14) now leaves out setups already used against the hitter
  (E). Without this they would expect job 9's pool.
- **Test 17** (the code search that the score and inning are read only in a few functions) now also allows
  `working_kinds`. It reads the inning only for Drew's rolling two-inning shake-off window (A.3). **The prompt allowed
  changes to tests 21 and 22 only.** This change is needed for A, and the search is otherwise as strict as before.
- **The bench page** (`app/engine_v14_bench.html`) was rebuilt for the new engine. Test 13 checks that it inlines the
  current engine.

## Tilt check (check 2)

Job 6's 32 situations, seed 20261205. Full table: `v14/job9b/tilt.md`; script: `node v14/job9b/tilt.js`.

| | Job 9 vs job 7 | Job 9b vs job 7 | Job 9b vs job 9 |
|---|---|---|---|
| Calls changed (pitch, intent or spot) | 15 | 8 | 9 |
| Pitch or intent changed | 5 | 1 | 6 |

| | Job 7 | Job 9 | Job 9b |
|---|---|---|---|
| Draw made among setup calls (finishes / starts) | — | 21 (0 / 21) | 9 (0 / 9) |
| A setup decided the call (that pool smaller than the close list) | — | 15 | 9 |
| Spot from a setup / from a door | — | 11 / 0 | 8 / 0 |

| Count group | Calls | Job 7 | Job 9 | Job 9b |
|---|---|---|---|---|
| first | 4 | FB 4 / strike 4 | FB 4 / strike 4 | FB 4 / strike 4 |
| ahead | 1 | SL 1 / strike 1 | SL 1 / strike 1 | FB 1 / strike 1 |
| even | 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 |
| behind | 12 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 | FB 10, SL 2 / strike 11, chase_up 1 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 |
| two_strikes | 7 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 |

How job 9b differs from job 7, row by row:

- Rows 1, 11, 17, 18, 27, 29 and 30: still the fastball strike, now with spot `in` (starts setup 2).
- Row 15 (0-1, a hitter who missed a slider earlier): slider strike → fastball strike `in`.

Rows 12, 23 and 24 lost the spot `in` they had in job 9:

- Row 12 is bases loaded at 2-1.
- Rows 23 and 24 are decided games.

## Predictability check (check 3)

2,000 at-bats per engine, the same at-bats for all three. Script: `node v14/job9b/predictability.js`; table in
`v14/job9b/predictability.md`. Run time 8 s.

| | Job 7 (`71cc142`) | Job 9 (`72b937cb`) | Job 9b |
|---|---|---|---|
| Pitches (per at-bat) | 7475 (3.74) | 7428 (3.71) | 7399 (3.70) |
| Right after a fastball: share off-speed | 18.2% of 2626 | 28.6% of 2616 | 25.1% of 2649 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.2% | 5.9% | 4.4% |
| Guess share (consecutive pitches in an at-bat) | 75.8% | 66.4% | 67.4% |
| Guess share, at-bat pitch 1 → pitch 2 only | 73.1% | 59.8% | 62.4% |

**In plain words:**

- Job 9b goes fastball → off-speed more often than job 7 (one fastball in four instead of one in five). Strict
  four-pitch alternation stays rare: 1 at-bat in 23.
- A hitter guessing "the usual next pitch" is right less often against job 9b than against job 7 (67% vs 76%). That
  is because job 7 repeats the same pitch more.
- So job 9b is not more predictable than job 7. On "fastball, then breaking ball" alone, it does that more than job 7
  and less than job 9.
- Setups now act less often (test 28: starters decided 2,241 calls against job 9's 7,551).
- The "used against him" rule never fires in this simulation, because each at-bat has its own hitter id. In real games
  it acts from a hitter's second at-bat on (test 33).

**The guess share** is worked out like this:

- Take every pair of consecutive pitches in an at-bat.
- For each kind of first pitch, take the share of the most common kind of second pitch.
- Average those shares, each weighted by how often that first kind is thrown.

The pitch-1 → pitch-2 line is the same, using only the first two pitches of each at-bat. The prompt can be read either
way, so both are shown.

## Read-through (check 4)

`v14/READTHROUGH_job9b.md` has job 9's 42 situations at seed 20261205, every row marked "proposed". Script:
`node v14/job9b/readthrough.js`.

What changed from job 9:

- **Rows 33 and 34 (setup 1):** curveball strike, now with spot `down` from the setup ("for a strike, low in the zone").
- **Rows 35 and 36 (setup 2):** slider / changeup strike, now with spot `away` from the setup.
- **Row 40 (setup 9, 0-1):** the call moved from the curveball strike to the changeup strike. Both finish setup 9 and the
  draw is among them; their values moved because the starting weight now counts only the setups each call finishes.
- **Rows 37, 38, 39, 41 and 42:** the same call as in job 9.
- **Rows 12, 19, 20, 21, 23, 24, 31 and 32:** the setup no longer acts (2-1, 3-1, 3-0 or a decided game). They are back
  to job 7's calls.

## Data against the ideas (check 5: job 9's Part 3 lists, updated)

- **3.1 (overall: terms and doors whose stored 90% range is entirely above 0):** unchanged from job 9. The bundle and its
  stored and pulled values are the same, so the table in `v14/REPORT_job9.md` still holds:
  - S1 base chase_down +0.344;
  - S2 base chase_away +0.139;
  - S2 bonus strike +0.475;
  - S4 base +0.435;
  - the S6 kind pair FB → SL +0.576;
  - 33 S6 tag pairs, most of them thin.
  Both doors are still clearly good (front −0.915, back −1.069). Every one is still in the engine.
- **3.2 (read-through rows where a setup decided the call and its base term's range is above 0):** the same three rows as
  job 9:

  | Row | Situation | Call | Finishes | Stored value [90%] |
  |---|---|---|---|---|
  | 38 | Setup 4: two off-speed, then the fastball | Fastball strike, spot in (setup start) | S4 base | +0.435 [+0.263 to +0.606] |
  | 39 | Setup 7 situation | Curveball chase down | S1 base chase_down | +0.344 [+0.297 to +0.391] |
  | 41 | Front door: sinker to a lefty | Sinker strike, spot in (door) | S4 base | +0.435 [+0.263 to +0.606] |

  Rows decided by a start: all started setup 2's strike term, whose range includes 0. So none qualifies.
- **The known gap between the idea and the measurement (F).** Setup 1's strike payoff now gets spot `down` ("a strike
  on the lower half"). But its size is still job 8's "strike" term, measured on strike payoffs aimed anywhere in the
  zone, because job 8 picked the spot after the call. The low-strike version of setup 1 has not been measured on its
  own.

## Anything not done exactly as written, and readings taken

1. **Asked and answered** (above): how the predictability at-bats are built; "used" per setup number; which terms carry
   the starting weight; `shaken_off_now` counts toward the 3.
2. **Test 17** was changed to allow `working_kinds`, beyond the "21 and 22 only" in the prompt; see Tests. The shared
   `drawPool` helper (tests 2, 3, 11, 14) learned about used setups (E).
3. **Two-strike starting spot.** In D.3's shape rule for a call that starts 7 and also 1 or 2:
   - the `in` side counts only when the call starts setup 2;
   - the setup 1 part of `up` counts only when it starts setup 1;
   - the value comparison uses only the setups the call starts.
   Otherwise a call that started 7 and 1 could have been sent `in` for a setup it doesn't start. A call that starts 1
   and 7 without 2 therefore always gets `up`. This is in the contract (4.3 step 3).
4. **"Not working":**
   - only the current pitcher's own `game_log` entries count, for both the shake-offs and the thrown `x_2`;
   - `x_2` uses contract 3.2's pseudo-count and the bundle's strike rate for the HS kind, and is 0 when none were thrown;
   - a shake-off counts toward the HS kind of the arsenal pitch that was shaken off.
5. **Contrast:**
   - for starts, the call is compared with each candidate payoff pitch;
   - for finishes, with the pitch before (for setup 4 too).
   Another pitcher's earlier pitches use the kind defaults (E). The current at-bat's earlier pitches by the current
   pitcher use his arsenal tags, as in job 9.
6. **"Used against him"** counts finishes in all of this hitter's at-bats, the current one included. A setup finished
   earlier in this at-bat also counts as used.
7. **`explain`** takes an optional fifth argument, `coach`, and reports `setup.starts`, `setup.used` and
   `setup.working`. This is information only.
8. **Predictability outcomes** use `explain(...).chances`: the engine's six chances for the called pitch after setups
   (job 7's engine has no setups, so its chances are its plain ones). The outcome draw is the same mulberry32 the test
   file uses. Each simulated pitch is logged with `inning` = the situation's inning.
9. **The decided-game check for starts** uses the engine's own `decided` (L < 0.01, contract 3.4).
10. **Not run:** the 2024 check, any refit, HS data after 2023, any snapshot or archive file. The bundle is unchanged.
