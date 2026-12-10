# V1.4 job 10m (round 6, job R13), restart: REPORT

## Answer first

**Row 13 (3-2, bases loaded, 2 outs, tie, 7th) now calls Fastball, strike, no spot.** The draw holds that one call
(`among` `best_strike`, 100%, not mixed). Reason line: "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most
likely to land for a strike (landing today, 11 of 19 for strikes)." Label: "Finishes the setup: two off-speed pitches, now
the fastball." Strike chances (explain(), intent strike): Fastball 67.57%, Changeup 61.23%, Curveball 58.00%.

**Every check of the job passed.** The guard shows 0 failures and `node app/engine_v14_test.js` ends ALL TESTS PASSED
(tests 74-78 included). Tests 19 and 20 are unchanged and pass. The four breakages are each caught. The serial run equals
the parallel run (17 of 17 part files). All pass rules 1-8 hold.

**Drew's answer (option (b)) as built:** with the bases loaded at 3-2, a coach chase spot is ignored. The call is the
best strike pitch with no spot, `why.coach.spot_used` is false, and `why.notes` carries exactly "Chase spot ignored: a
walk forces in a run." At 3-0 and 3-1 the existing error ("chase spots at 2-0, 3-0 and 3-1 need pitch-around") stays as
it was.

> Drew's answer, Dec 10: option (b). With the bases loaded and three balls, if the coach picks a chase spot, the engine
> ignores it with the note "Chase spot ignored: a walk forces in a run." and still calls the best strike pitch. Test 20
> stays unchanged. (If a coach really wants a chase pitch there, he uses a manual entry, as already built.)

**Why START called the changeup (section 2, short):** the changeup gets about twice the fastball's swing-and-miss chance
(19.2% vs 9.3%), so it ends the inning far more often. That outweighs its higher walk chance (38.8% vs 32.4%). The
fastball's extra strikes come mostly as fouls (22.5%, which leave the count at 3-2 and are worth nothing) and balls in
play (29.3%, worth less than strike three). The setup terms after two curveballs widen the gap. "Today" barely matters:
the changeup's 2 of 4 moves its ball chance by half a point.

**Calls changed (pitch, intent or spot), old engine (START) vs new:**

| Where | Calls changed | Bases-loaded three-ball (BL3) states | BL3 calls changed (3-0 / 3-1 / 3-2) |
|---|---|---|---|
| Read-through (42 rows) | 1 (row 13) | 1 | 1 (0 / 0 / 1) |
| Whole games, World P (plain) | 0 of 182,673 | 0 | 0 |
| Whole games, World R (real) | 478 of 185,239 | 1,090 | 478 (23 of 161 / 44 of 329 / 411 of 600) |
| 3-0 / 3-1 stream (4,000) | 14 of 4,000 | 110 | 14 (8 of 52 / 6 of 58 / -) |
| E3 two-fastball games | 264 of 203,453 | 619 | 264 (33 of 96 / 45 of 190 / 186 of 333) |
| Bases-loaded stream (6,000) | 1,473 of 6,000 | 6,000 | 1,473 (327 / 193 / 953, each of 2,000) |

Every changed call, and every other changed output field, is in a BL3 state, everywhere measured. In every BL3 state the
new call is the best strike pitch (recomputed independently from explain()), intent strike, no chase, no spot. In BL3
states every result changes in some field (the draw becomes `best_strike`) even when the call stays the same. On START
the call was already the best strike pitch in 621 of 1,090 (World R), 355 of 619 (two-fastball), and 1,673 / 1,807 /
1,179 of 2,000 at 3-0 / 3-1 / 3-2 (bases-loaded stream). World P has no BL3 states, because its games start every
at-bat with nobody on.

**The 96 / 4 finding (section 8):** the weight falls in a straight line from 1 at the best call to 0 at the edge of the
close margin (0.010 x run worth). Row 13's curveball sat at 95.4% of that margin, so it drew only 4.4%. "Too close to
call, mixing so he can't sit on one" is true in the sense that the curveball was inside the margin. But at 96 / 4 it
reads like a near coin-flip when the call is nearly always the changeup, so the words overstate the mixing. How often a
"too close to call" mix (more than one call in the pool) has its top call at 90% or more of the draw (count only;
nothing changed):
- World P: 5,299 of 57,989 mixed calls (9.1%), the same on both engines.
- World R: 5,577 of 76,644 on the new engine (7.3%); START 5,593 of 76,766 (7.3%).
- (Two-fastball games, shown too: new 5,129 of 115,136, 4.5%; START 5,141 of 115,284.)

## Commits
- `eb144c60` (first build, stands unchanged): pass rules, measurement scripts, row 13 explanation on START.
- `f5f5bab2` the rule (contract revision 23) with option (b), the contract, the rebuilt bench page, the needed test changes
  and tests 74-78. **This is the final engine commit.**
- `47ec655e` `v14/job10m/breakages.js`, committed before it was run.
- the report commit (this report, measurement outputs, guard and test output).

The guard and tests below were run fresh at `47ec655e`. Its engine, tests, bench page and bundle are byte for byte those of
`f5f5bab2`, since `47ec655e` only adds `breakages.js`.

## Section 2: why START called the changeup in row 13 (report only; kept from the first build; START's engine, `explain()`)

Row 13 as built by `v14/job10l/readthrough.js` (job 10e's made log), seed 20261205, no coach choices. 3-2, bases loaded,
2 outs, tie, 7th, our home game. Script `v14/job10m/row13_explain.js`, numbers in `v14/job10m/row13_explain.json`.
Run worth L 0.2121; win chance now 36.8%; not a decided game. Margin = 0.010 x L = 0.00212.

What each outcome is worth here (our winning chance after it):
- ball or hit-by-pitch: **18.6%** (ball four walks in the go-ahead run);
- called strike or whiff: **66.8%** (strike three, the inning is over, still tied);
- foul: **36.8%** (still 3-2, same as now);
- in play: **45.8%** (fastball 45.80%, curveball 45.82%, changeup 46.06%; the setup terms move it a little).

Chances at intent strike (after steps 1-5) and value:

| Pitch | ball | hbp | called | whiff | foul | in play | strike chance (1 - ball - hbp) | value |
|---|---|---|---|---|---|---|---|---|
| Fastball | 31.47% | 0.96% | 6.53% | 9.27% | 22.47% | 29.30% | **67.57%** | 0.3829 |
| Curveball | 40.39% | 1.60% | 12.96% | 15.30% | 12.07% | 17.68% | 58.00% | 0.3925 |
| Changeup | 37.56% | 1.21% | 7.58% | 19.22% | 16.66% | 17.79% | 61.23% | **0.3945** |

The chase intents (all legal at 3-2 on START) are all worth less: fastball up / down / away 0.3493 / 0.3437 / 0.3043;
curveball 0.3310 / 0.3763 / 0.3209; changeup 0.3309 / 0.3735 / 0.3178 (their ball chances are 43-64%).

How the value adds up (chance x worth, by outcome):
- Fastball: ball 0.0586 + hbp 0.0018 + called 0.0436 + whiff 0.0619 + foul 0.0828 + in play 0.1342 = 0.3829.
- Curveball: 0.0752 + 0.0030 + 0.0866 + 0.1022 + 0.0444 + 0.0810 = 0.3925.
- Changeup: 0.0700 + 0.0023 + 0.0506 + 0.1284 + 0.0613 + 0.0819 = 0.3945.

Changeup minus fastball, against a foul (worth the same as now): strike three +30.0 points x (26.8% - 15.8%) = +0.033;
walk -18.2 points x (38.8% - 32.4%) = -0.012; in play about +9 points x (17.8% - 29.3%) = -0.010; total +0.0116.

The setup terms (3.2 step 5): this at-bat went fastball, fastball, fastball, fastball, curveball, curveball. The fastball
strike gets setup 4's base term (two off-speed, now the fastball) and setup 6's curveball-to-fastball term; their measured
ratios are ball x0.98, hbp x1.07, called x0.88, whiff x0.83, foul x1.05, in play x1.16, which take the fastball's value
from about 0.3872 to 0.3829. The changeup strike gets setup 6's curveball-to-changeup term (ball x0.97, hbp x1.13, whiff
x1.09, in play x0.96), from about 0.3881 to 0.3945. The curveball gets none (about 0.3924). Without the terms the order
would be curveball, changeup, fastball; the fastball is last either way.

"Today" (piece 2), this pitcher's whole game log: Fastball **11 of 19** for strikes, Curveball **4 of 8**, Changeup
**2 of 4**. The 2 of 4 is the changeup, and it comes from the made-up earlier at-bats in the row's game log
(`v14/job9/cases.js` `S()`: `today('Changeup', 'CH', 2, 2)`, hitter "h-earlier", log entries 21-24: called, foul, ball,
ball); no changeup has been thrown in this at-bat. The fastball's 11 of 19 is the 9 of 15 default plus this at-bat's two
fouls and two balls; the curveball's 4 of 8 is 3 of 6 plus this at-bat's foul and ball. Piece 2 (p2_ball -0.375 on the
ball log-odds, pseudo-count 4) moves the ball chance: changeup x2 -0.0915, 38.21% -> 38.71% (+0.50 points); curveball x2
-0.0896, 39.91% -> 40.39% (+0.48); fastball x2 -0.0422, 32.30% -> 32.54% (+0.24) (before step 5). Today does not decide it.

In one paragraph: on START the changeup's value came out above the fastball's because at 3-2 with two outs a strike three
is worth far more (66.8%) than a foul (36.8%) or a ball in play (45.8%), and the changeup gets twice the fastball's
swing-and-miss chance; that gain (+0.033) is bigger than the cost of its extra walks (-0.012, a walk being worth 18.6%) and
of its fewer balls in play (-0.010). The setup terms for the fastball after two curveballs cut its called strikes and
whiffs further, and today's 2 of 4 for the changeup costs it only half a point of ball chance. The fastball is the pitch
most likely to land for a strike (67.6% against the changeup's 61.2%), which is what Drew's rule now asks for.

## Section 8: the 96 / 4 draw (report only, from the code; nothing changed)

`call_v14` (START, `app/engine_v14.js` in 520a7fba): close margin = `close_runs` (0.010) x L = 0.010 x 0.2121 = 0.002121
of winning chance. The best call is the changeup strike at 0.394482. The curveball strike is at 0.392459, a gap of 0.002022.
That gap is 95.4% of the margin, so the curveball's weight is `1 - gap / margin` = 1 - 0.9536 = **0.0464**. The changeup's
weight is 1. Draw chances: 0.0464 / 1.0464 = **4.4%** and 1 / 1.0464 = **95.6%**. The weights fall in a straight line from
1 at the best to 0 at the edge of the margin. So two values only 0.002 apart (0.2 points of winning chance) draw very
unevenly when that 0.002 is nearly the whole margin: the curveball is just inside the edge. Is the reason line accurate?
"Too close to call, mixing so he can't sit on one" holds in the sense that the curveball is inside the close margin and
can be drawn. But it reads like a near coin-flip, and with a 96 / 4 split the call is the changeup nearly every time, so
the words overstate the mixing. Counts from the whole games (`v14/job10m/games.md`): a mixed call has its top call at 90%
of the draw or more in 5,299 of 57,989 mixed calls in World P (9.1%) and 5,577 of 76,644 in World R (7.3%) on the new
engine. START's figures are 5,299 of 57,989 and 5,593 of 76,766. Under the new rule row 13 is no longer mixed.

## Read-through rows changed (`v14/READTHROUGH_job10m.md`, `v14/job10m/readthrough.json`)

1 of 42 rows changed: row 13. No other row changed in any field but `code_version` (check (c) ok).

Row 13, 3-2, bases loaded, 2 outs, 7th, tie, our home game:

| | Old (START, revision 22) | New (job 10m, revision 23) |
|---|---|---|
| Call | Changeup, strike, no spot | Fastball, strike, no spot |
| Label | none | Finishes the setup: two off-speed pitches, now the fastball. |
| Group (draw among) | all | best_strike |
| Close list | Curveball strike 4.4%; Changeup strike 95.6% | Fastball strike 100.0% |
| Reason line | Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 7th: the score and inning change the best pitch here. | Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes). |

Read-through checks: (a) START's side equals job 10l's page ok; (b) row 13 Fastball, strike, no spot ok; (c) no other row
changes ok; (d) BL3 rows call the best strike pitch ok; (e) hard rules at 3-0 and 3-1 ok.

## Pass rules (`v14/job10m/PASS_RULES.md`, committed in `eb144c60`, unchanged)

1. Guard 0 failures; tests ALL TESTS PASSED (below). **Holds.**
2. Tests 19 and 20 text same as START, both ok; bundle and `app/engine.js` unchanged (`v14/job10m/checks.txt`). **Holds.**
3. Every change is in a BL3 state: read-through check (c) ok; games every_change_in_a_bases_loaded_three_ball_state ok
   (all 168 tasks); 3-0 / 3-1 stream check (b) ok. **Holds.**
4. Rule holds in every BL3 state (recomputed from explain()): read-through (d), games rule check 0 fails, 3-0 / 3-1 stream
   (c), bases-loaded stream (a), all ok. **Holds.**
5. Read-through: row 13 Fastball, strike, no spot; no other row changes; START side equals job 10l's page. **Holds.**
6. Hard rules on both engines' calls: games 0 of 1,142,730 checked calls; 3-0 / 3-1 stream 0 of 8,000; bases-loaded stream
   0 of 8,000; read-through (e) ok. **Holds.**
7. Serial equals parallel: 17 of 17 part files (tasks 0, 10, ..., 160) have the same sha256. **Holds.**
8. Each breakage fails at least one test; the unbroken engine passes. **Holds** (below).

`node v14/job10m/checks.js`:
```
test 19 text same as START: true 13034 chars
test 20 text same as START: true 7273 chars
bundle sha256 now 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, at START 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266: unchanged
app/engine.js sha256 now 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165, at START 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165: unchanged
commit 47ec655efc63ea7800e6b5edaf75f949f1379c8e
```

## Tests

**Existing tests changed (each because the rule requires it); tests 19 and 20 untouched:**
- Shared helper `drawPool(d, decided, s)`: new optional third argument. When `s` is a BL3 state it expects `among`
  `best_strike` and one strike call with weight 1. Without `s`, or outside BL3, it works as before. A new helper
  `walkForces(s)` was added. Reason: the test's own pool did not know the new group.
- **2** (draw replays), **11** (spot, second part), **14** (reason lines), **38** (group order), **64** (pool rule),
  **71** (app-kind brake, its `drawPool` call): pass the situation to `drawPool`. Reason: their random situations include
  BL3 states, where the draw is the one best strike call.
- **4** (weights fall in a straight line): BL3 states are checked as the one best strike call instead of the close margin.
  Reason: in that state the draw is not made from the close list (contract 4.2a).
- **11** (spot, first part): in BL3 a strike call has no spot, and a coach chase spot gives no spot (ignored, option (b)).
  Reason: the rule's "no spot" and Drew's option (b).
- **41** (label): the missed-pitch sentence is also allowed when the draw is `best_strike` and the chosen call has the
  missed mark. Reason: contract 6.1a revision 23.
- **65**, **72**, **73** (compare with older engines on random situations): BL3 states are skipped and counted (243, 122,
  121). Reason: the rule changes those states on purpose. Every non-BL3 state is still compared.
- **71** (compare with START10J's engine): the START comparison is skipped in BL3 states. Reason: as above. Its hard-rule,
  brake and repeat checks still run on them.

**Tests added:**
- **74** read-through row 13 (the state written out in full, rebuilt from job 10m's row 13 data; it reproduces START's
  4.4% / 95.6% changeup call): Fastball, strike, no spot, one call, reason line exact, `why.rules` lists Curveball and
  Changeup strike, chase intents `removed_by` `walk_forces_run`; START calls the changeup.
- **75** bases-loaded 3-2 with a log of 12 fastball balls and 12 curveball strikes: the curveball has the best strike chance
  (by explain()) and is called, over 81 calls; with no log the fastball is best.
- **76** first base open (and first-occupied-not-loaded) at 3-0 / 3-1 / 3-2 on row 13: START exactly. On 20,000 random
  situations (seed 20261219), every non-BL3 result equals START's in every field but `code_version` (16,803 compared, 116
  BL3 not compared).
- **77** random BL3 situations (seed 20261220) with random coach choices (pitch-around, off today, shake-off, all four
  intents through no spot / zone spots / each chase spot): every call is intent strike and the best strike pitch from
  explain() (tie by value). There is never a legal chase call. A zone spot is kept (source coach). A chase spot at 3-2 is
  ignored with the note, `spot_used` false and no spot (670 cases). At 3-0 / 3-1 it is the existing error (1,292 cases).
- **78** tie: two curveballs with the same grades (12-6 and slow), a fixture bundle whose only setup is the FB rides ->
  CB 12-6 term with ratio 1 and an in-play change. Their strike chances are exactly equal and their values differ. The
  higher value (lower in a decided game) is called in all 8 cases (either arsenal order, both signs, normal and decided).

## Breakages (`v14/job10m/breakages.js`, committed in `47ec655e` before it ran; whole test file per breakage)

```
unbroken_baseline: NOT CAUGHT (68 tests run); failing: none
rule_off: caught (68 tests run); failing: FAIL 2 the draw replays from the log (2,000 situations): draw.among all, expected best_strike (a walk forces in a run) || FAIL 4 weights fall in a straight line to 0 at 0.010 x L: draw.among all, expected best_strike (a walk forces in a run) || FAIL 11 spot: draw.among all, expected best_strike (a walk forces in a run) || FAIL 13 speed (2,000 calls, 6 pitches, 120-pitch log): bench page does not inline the whole current engine (run node app/engine_v14_bench_build.js) || FAIL 14 reason lines: draw.among all, expected best_strike (a walk forces in a run) || FAIL 38 20,000 random situations: hard rules, the group order, same inputs same result: draw.among missed, expected best_strike (a walk forces in a run) || FAIL 64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result: draw.
strike_chance_ball_only: caught (68 tests run); failing: FAIL 13 speed (2,000 calls, 6 pitches, 120-pitch log): bench page does not inline the whole current engine (run node app/engine_v14_bench_build.js) || FAIL 77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1: case 15: call Curveball, best strike pitch Slider
tie_by_arsenal_order: caught (68 tests run); failing: FAIL 13 speed (2,000 calls, 6 pitches, 120-pitch log): bench page does not inline the whole current engine (run node app/engine_v14_bench_build.js) || FAIL 78 tie: two pitches with exactly equal strike chances; the better value is called: in-play 0.05, decided false, order 0: call Curve A, better value Curve B
applied_with_first_open: caught (68 tests run); failing: FAIL 1 hard rules never broken (20,000 random situations): legal situation gave an error (case 128): Cannot read properties of undefined (reading 'pitch') || FAIL 2 the draw replays from the log (2,000 situations): Cannot read properties of undefined (reading 'pitch') || FAIL 13 speed (2,000 calls, 6 pitches, 120-pitch log): Cannot read properties of undefined (reading 'pitch') || FAIL 14 reason lines: draw.among best_strike, expected missed || FAIL 20 the walk option: Cannot read properties of undefined (reading 'pitch') || FAIL 28 20,000 random situations with random game logs: hard rules, spots, same inputs same result: Cannot read properties of undefined (reading 'pitch') || FAIL 34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result: Cannot read properties of undefined (rea
```
(Lines cut at 900 characters here; full lines in `v14/job10m/breakages.txt`.) Test 13 (the bench page carries the engine
byte for byte) fails on every broken copy by design. Each breakage also fails at least one rule test: rule off: 2, 4, 11,
14, 38, 64, 71, 74, 75, 77; strike chance 1 - P[ball]: 77; tie by arsenal order: 78; applied with first base open: 1, 2, 14, 20, 28, 34, 38, 40, 41, 44, 45, 50, 51, 63-66, 71-73, 76
(with first base open, pitch-around can be on and remove every strike call, so the broken rule finds no candidate and
throws "Cannot read properties of undefined"; elsewhere it changes calls that must not change, as tests 14, 41, 65, 72,
73 and 76 show).

## Guard and tests, fresh on the final engine (run at `47ec655e`; engine identical to `f5f5bab2`)

`python tests_guard_2026.py`:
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

`node app/engine_v14_test.js`:
```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (52 calls checked, alpha per call 1.92e-5, smallest p 3.30e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 214)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 2.2e-16), group 200 (1.1e-16), grade 200 (1.7e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1406 strike calls, 21 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.770 ms, slowest 5.590 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.770 ms, slowest 5.590 ms)
ok   14 reason lines (829 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
     3-1, 1 out, runner on 2nd, tie game, 7th (we home): call Changeup strike; L 0.2365; close: Fastball strike 29%, Slider strike 28%, Changeup strike 43%; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     3-1, 1 out, runner on 2nd, up 8, 2nd (we home): call Changeup strike; L 0.0239; close: Fastball strike 39%, Changeup strike 61%; "Fastball or Changeup: too close to call, mixing so he can't sit on one."
     1-2, 1 out, runner on 3rd, tie game, 7th: call Slider chase_down chase_down; L 0.2205; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
     1-2, 1 out, runner on 3rd, up 8, 2nd: call Slider chase_down chase_down; L 0.0220; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, bottom (9-hole) on deck: -0.49 points of winning chance (43.28% -> 43.77%)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, heart (4-hole) on deck: 1.88 points of winning chance (43.28% -> 41.39%)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
     19.1 3-2, bases loaded, 2 outs, tie, 7th, home: close: Fastball strike 100%; best Curveball strike
     19.2 3-2, bases loaded, 1 out, down 1, 6th: close: Fastball strike 100%; best Curveball strike
     19.3 3-2, 1st and 2nd, 2 outs, up 1, bottom 7th, away: close: Curveball strike 99%, Changeup strike 1%; best Curveball strike
     19.4 REPORT 3-2, bases empty, 2 outs, tie, 3rd: call Curveball strike; close: Fastball strike 24%, Curveball strike 38%, Curveball chase_down 9%, Changeup strike 29%
     19.5 0-2, bases empty, 1 out: close: Curveball strike 11%, Curveball chase_down 75%, Changeup chase_down 14%
     19.7 inplay_adj (runs): Fastball up -0.0068 down 0.0061 away -0.0064; Curveball up -0.0084 down 0.0032 away -0.0090; Slider up -0.0074 down 0.0031 away -0.0128; Change-Up up -0.0057 down 0.0005 away -0.0163; other up -0.0071 down 0.0040 away -0.0106
     19.8 3-1, FB 10 of 12, CB 2 of 6: best Fastball strike; close: Fastball strike 100%
     19.9 3-1, SL 8 of 9, FB 3 of 10: best Slider strike; close: Slider strike 100%
     19.10 3420 states; walk minus best call, largest: 1.709e-3 (3-0, 0 out, bases 001, inning 7 away, diff 0)
     19.10 the walk beats the best call in 2 state(s):
     19.10   3-0, 0 out, bases 001, inning 7 away, diff 0: better_by 0.171; reasons: Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter | Already 3-0: he walks a lot of the time from here anyway
     19.10   3-0, 0 out, bases 011, inning 7 away, diff 1: better_by 0.059; reasons: Loads the bases: a force at every base | Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter | Already 3-0: he walks a lot of the time from here anyway
     19.11 up 11 in the 7th, 1-1: decided true; L 1.747e-4; close: Fastball strike 100%; best Fastball strike
     19.12 up 2, bottom 7th, away, bases empty, 0-0: close: Fastball strike 100%; best Fastball strike
     19.12 REPORT 3-1, runner on 2nd, 1 out, tie, 7th, home: call Curveball strike; close: Fastball strike 22%, Curveball strike 48%, Changeup strike 29%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 7th: the score and inning change the best pitch here."
     19.12 REPORT 3-1, runner on 2nd, 1 out, up 8, 2nd, home: call Curveball strike; close: Fastball strike 44%, Curveball strike 34%, Changeup strike 22%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
     19.12 REPORT 2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck: call Curveball strike; close: Fastball strike 30%, Curveball strike 39%, Changeup strike 32%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
     19.12 REPORT 1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5: call Curveball chase_down; close: Curveball strike 19%, Curveball chase_down 81%; "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Changeup strike; better_by 0.171 points; "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 5.5% if walked vs 5.4% pitching to him."
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Changeup strike; better_by 0.059 points; "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 18.8% if walked vs 18.7% pitching to him."
     20.4 16902 situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in 106 (33 in decided games); reasons: Loads the bases 30; Two outs, first base open 37; Already 3-0 76; Brings up a weaker hitter 59; Sets up a double play 60; Winning (or tying) run is already on third 4; Already 3-1 1
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (2 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (453 fastball strikes with no setup spot and no start (untagged, rev 17), 157 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 2000, among starters 829; door spots 951, setup spots 555
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2000, starters 829; door spots 951, setup spots 555)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 306, among starters 942
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 306, starters 942)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 314, missed pitch 5824, starters 990, all 9660; spot sources null 8599, coach 3040, door 909, pro data 4094, setup 263
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 314, missed 5824, starts 990, all 9660)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 661, S2 333, S3 1598, S4 349, S7 239, S9 278. Picked calls that start each setup: S1 188, S2 164, S3 662, S4 168, S7 174, S9 124
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9315 other close calls checked; picked calls start S1 188, S2 164, S3 662, S4 168, S7 174, S9 124)
     41 REPORT 16960 calls, 7711 with a label (door 977, finishes 329, missed pitch 5644, starts 761). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 102 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7711 labels, each one fixed sentence (door 977, finishes 329, missed 5644, starts 761); setup 4 start sentence 102, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 929 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (29 say finishes, 33 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
     48 REPORT slider whiff then fastball foul, 0-2: real bundle: Slider chase_down, group missed, label "Back to the pitch he missed earlier."; p6_whiff = 0: Slider chase_down, group missed, label "Back to the pitch he missed earlier."
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
     51 REPORT 16905 situations: the trigger held in 695; in 17 of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 91, FB+CB 102 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 16 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (947 random group-3 results (pool = the starters only 619, with a better call that starts nothing 328; 3647 draws replayed); 36 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
     64 REPORT 16902 calls: group 3 decided 1016, of them the pool keeps a better call that starts nothing 398
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 1016, pool keeps a better non-starter 398; 10160 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 499, missed 11852, all 19165, starts with no better non-starter 1324; group 3 keeping a better non-starter 724 (of them 724 differ: call or reason line); bases-loaded three-ball states skipped 243)
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 129; pool keeps a non-starter but no call left out (no group sentence) 195; old sentences kept: several 25, one 136; labels checked 324 (of them the call starts nothing open 205))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (16874 calls, every output but the label equal to START's engine (code_version taken out); labels changed 103 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 16771; bases-loaded three-ball states skipped 122)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 83 times (in group 2 every time), cutter close 100 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 83 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (107 close calls) and so is the two-seam (97); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
     71 REPORT 17028 calls: group 2 decided 6020 (START 5867); group 2's members differ from START's in 1923; calls changed (pitch, intent or spot) 726
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 10351 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 6020 (START 5867); changed calls 726, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
ok   73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending (16821 calls, every output but the label equal to START's engine (code_version taken out); labels changed 100 (with "(he's seen this one)" 7), all round 4 setup 4 sentence -> new; unchanged 16721; bases-loaded three-ball states skipped 121)
     74 REPORT row 13: Fastball 67.57% (value 0.3829), Curveball 58.00% (value 0.3925), Changeup 61.23% (value 0.3945); START Changeup|strike, now Fastball|strike; "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes)."
ok   74 read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th): Fastball, strike, no spot (Fastball strike, no spot, one call in the draw; START called the changeup)
ok   75 bases-loaded 3-2 where today's log makes the curveball land most: the curveball is called (81 calls, each the curveball strike (no log: the fastball))
ok   76 first base open at 3-2 and every state where a walk does not force in a run: START's engine exactly (36 fixed open-first and not-loaded states; 16919 random situations: 16803 equal to START's engine in every field but code_version, 116 bases-loaded three-ball (not compared))
ok   77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1 (1316 calls (coach zone spot 303, off today 431, shake-off 358), every one the best strike pitch at intent strike; chase spots ignored at 3-2 with the note 670, refused at 3-0 / 3-1 1292)
ok   78 tie: two pitches with exactly equal strike chances; the better value is called (8 ties (higher-valued first and second in the arsenal; normal and decided game): the better value called each time)
ALL TESTS PASSED
```

## Files changed
- `app/engine_v14.js`: revision 23 (c3308a8f's rule re-applied; the chase-spot error in a BL3 state replaced by option
  (b): `legal_calls` drops a chase coach spot when a walk forces in a run and returns the coach it used; `call_v14` uses
  it and adds the note). `CODE_VERSION` `'engine_v14 job10m (contract rev 23)'`; first-line comment revision 23.
- `app/engine_v14_bench.html`: rebuilt with `node app/engine_v14_bench_build.js` (no builder change). Test 13 passes:
  the page carries the engine and bundle byte for byte.
- `docs/SPEC_v14_output_contract.md`: revision 23 (c3308a8f's text, with 2.2, 4.1 rule 8 and the change-log line now
  saying option (b); Drew's answer quoted in 2.2; Drew's ruling 2 quoted in 4.1).
- `app/engine_v14_test.js`: the changes listed above; tests 74-78.
- `v14/job10m/breakages.js` (new); outputs: `readthrough.json`, `readthrough.txt`, `threeball.json/.md/.txt`,
  `blstream.json/.md/.txt`, `games.json/.md`, `games_summary.txt`, `breakages.txt`, `checks.txt`, `guard_after.txt`,
  `test_after.txt`; `v14/READTHROUGH_job10m.md`; this report. Game part files and broken engine copies are outside git under
  `$PITCHIQ_DATA/fits/v14/job10m/` (`games/parts`, `games/serial`, `breakages/`).
- Not touched: main, tags, `app/engine.js`, the bundle, Supabase, production; the pass rules and eb144c60's scripts.

## Fixes I made
- None to the rule or the pass rules. In the tests, test 72 and 73's new "skipped" count prints `|| 0` (my own first
  draft printed "undefined" when nothing was skipped); this was fixed before the commit.

## Decided by the loop (flagged where it touches a call)
1. **[touches a call]** Chase intents get `removed_by` `walk_forces_run`, set last in `legal_calls`, so an earlier reason
   (off today, shake-off, coach spot, and at 3-0 / 3-1 `no_chase_3_0_3_1`) stays (`app/engine_v14.js:1016`). Closest to
   the 3-0 / 3-1 code.
2. **[touches a call]** A tie only on exactly equal strike chances. It goes to the better value (lower in a decided game),
   then to arsenal order (`app/engine_v14.js:1184`).
3. **[touches a call]** No spot: the call's aim is replaced by spot / source / door null unless the coach set a zone spot.
   The setups it starts are worked out with no spot (`app/engine_v14.js:1197`).
4. **Drew's (b), no longer the loop's:** a coach chase spot at bases-loaded 3-2 is ignored. The note is exactly "Chase spot
   ignored: a walk forces in a run.", `spot_used` false, and the call is the best strike pitch with no spot. At 3-0 / 3-1
   the existing error comes first and stays (`app/engine_v14.js:992-993`, `:1300`). How it is built (the loop's choice,
   **touches a call** only as Drew said): the ignored spot is treated as no coach spot from the legal calls on, like the
   other "ignored" coach choices. `why.coach` gets no new field; the note sits with the other "... ignored" notes.
5. Output: `draw.close` = [the call] with weight 1, `among` `best_strike`, `u` still logged. The `why.rules` entry
   `best_strike_walk_forces_run` lists the legal strike calls valued above the call, only when there are any. The 3-0 /
   3-1 rule's entries stay as before (`app/engine_v14.js:1278`).
6. Label: the missed-pitch sentence under `best_strike` when the chosen call carries the missed mark
   (`app/engine_v14.js:1247`).
7. Reason line: "Bases loaded, <count>: a walk forces in a run. <Pitch>: the pitch most likely to land for a strike
   (landing today, s of n for strikes)." The "<count>: throw a strike." sentence comes first only when the 3-0 / 3-1 rule
   removed the best call. There is no too-close, decided-game, game or on-deck sentence (`app/engine_v14.js:1121`).
8. Contract revision number 23 (the branch was at 22, as the prompt expected).
9. `explain()` is unchanged: it does not apply the ignored chase spot (it shows the coach input as given). Nothing in the
   rule reads explain's spot.
10. Tests: test 74 writes row 13 out in full (rebuilt from `v14/job10m/row13_explain.json`, which reproduces START's
    call), not via job 10e's engine. Test 78 uses a fixture bundle (as test 43 does) to make two strike chances exactly
    equal with different values. The breakages run the whole test file (job 10l ran a subset).

## Could not do
Nothing left undone.
