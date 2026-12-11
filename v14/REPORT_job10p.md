# V1.4 job 10p (round 7, step B, job TODAY): REPORT

> Drew, Dec 11, step B, ruling 1, word for word:
> 1. Today's results: 2× the measured size, at every count, since today's results feed every pitch's value.

## Answer first

**Built and every check of the job passed.** Piece 2 (today's results) now counts at twice the measured size everywhere it is
used: every pitch's chances (so every count and every value) and the 3-0 / 3-1 / walk-forces-a-run strike measure. The
size is `settings.today_scale × pieces.p2_ball` = 2 × -0.37523 = -0.75046; `p2_ball` stays as fitted. Guard: 0 failures.
`node app/engine_v14_test.js`: ALL TESTS PASSED (tests 1-91), run fresh after the final engine commit. Tests 19 and 20 are
unchanged and pass. All three breakages are caught. Serial equals parallel (17 of 17 part files). Pass rules 1-10 hold.

**The change is exactly the size.** On every state measured (read-through, 569,365 game states, 4,000 + 6,000 stream
calls, 4,000 random situations in test 91) the new engine's result equals START's engine with its piece-2 size doubled, in
every field but `code_version`. Every change is in a state where this pitcher has today's record for a pitch in his
arsenal.

**Row 13 and L1-046 still call the fastball** (tests 74 / 83 / 90 and 79 / 90; read-through check (e)). Strike measure at
2x: L1-046 Fastball 53.79%, Curveball 49.42%, Changeup 50.28% (was 54.24 / 52.76 / 52.26); row 13 Fastball 65.45%,
Curveball 63.22%, Changeup 63.11%. No chase pitch at 3-0 / 3-1 or with the bases loaded and three balls on any measured call.

**Test 89 (Drew's two examples, report T2's plain fastball at 0-0):** 2 of 8 today: 56.0% -> 47.7%, **-8.2 points** (START
-4.5); 25 of 30: 56.0% -> 67.8%, **+11.8 points** (START +5.7). These equal T2's 2x column.

**Calls changed (pitch, intent or spot), START's engine (job 10o's) vs job 10p's, same bundle, states and seeds:**

| Where | Calls changed | Pitch changed | 0-0 | 0-1 | 0-2 | 1-0 | 1-1 | 1-2 | 2-0 | 2-1 | 2-2 | 3-0 | 3-1 | 3-2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Read-through (42 rows) | 0 of 42 | 0 | - | - | - | - | - | - | - | - | - | - | - | - |
| Whole games, World P (plain) | 20,440 of 182,126 (11.2%) | 18,770 | 4,429 | 2,506 | 837 | 2,548 | 1,734 | 1,939 | 1,353 | 1,370 | 1,641 | 380 | 574 | 1,129 |
| Whole games, World R (real) | 21,332 of 184,161 (11.6%) | 19,327 | 4,614 | 2,582 | 890 | 2,787 | 1,842 | 1,683 | 1,500 | 1,561 | 1,712 | 399 | 597 | 1,165 |
| E3 two-fastball games | 29,054 of 203,078 (14.3%) | 26,623 | 7,056 | 2,952 | 1,422 | 3,791 | 2,421 | 2,967 | 2,081 | 2,125 | 2,483 | 237 | 244 | 1,275 |
| 3-0 / 3-1 stream (2,000 each) | 362 of 4,000 | 362 | - | - | - | - | - | - | - | - | - | 172 | 190 | - |
| Bases-loaded stream (2,000 each) | 537 of 6,000 | 537 | - | - | - | - | - | - | - | - | - | 176 | 183 | 178 |

In the games, the 3-0 / 3-1 and bases-loaded three-ball states ("rule states") changed P 954 of 8,762, R 1,042 of 10,122,
two-fastball 493 of 10,915. Where the best strike pitch decides, the new call is less often a fastball: rule states not a
fastball P 5,151 (START 4,386), R 6,290 (5,465), two-fastball 7,379 (6,886); 3-0 stream 1,101 (1,073), 3-1 stream 1,132
(1,091); bases-loaded stream 3-0 1,162 (1,117), 3-1 1,178 (1,149), 3-2 1,131 (1,106). Pitch mix in `v14/job10p/games.md`,
`threeball.md`, `blstream.md`.

**Against the forecast (report T2's 2x column; shown, not judged):** World P and World R agree with T2 **exactly**: the
same totals (182,126 / 184,161 calls), the same calls changed (20,440 / 21,332), pitch changed (18,770 / 19,327), rule
states changed (954 / 1,042) and every count's number. The games are the same, played by the same engine (START, job 10o's),
and the new engine is START's engine with piece 2 doubled, which is what T2's 2x bundle variant asked. Test 89 equals T2's
Table 1 (-8.2, +11.8).

**Game totals differ from job 10o's** (World P 182,126 calls vs 182,516; World R 184,161 vs 184,981; two-fastball 203,078
vs 203,417). The games are played by START's engine, which is now job 10o's; in job 10o they were played by job 10n's
engine. Job 10o's rule changed calls at 0-0, 1-0, 1-1, 2-0 and 2-1, and a different pitch can take a game down another path.
Seeds, game list and machinery are the same. (They equal report T2's totals, whose games job 10o's engine also played.)

**Read-through:** no call changed in the 42 rows. 40 rows have today's record and their result changed (every value in
`draw.close` moves with piece 2). Of those, 17 rows show a change in a field on Drew's page (close list draw chances, and
in 5 rows the reason line); the runner-up's pitch changed in 3 rows. All listed below.

## Commits
- `cdb85d5d`: pass rules and measurement scripts (and the bundle script), before any bundle or engine change.
- `6c3bd2cf`: the bundle field (`settings.today_scale` = 2, own hash 7820f9ff), the engine (contract revision 26), test
  changes the size requires, tests 89-91, fixtures re-made, bench page rebuilt, `build.py` / `test_bundle.py` /
  `SOURCES.md` / `fixtures_job3.py`. **This is the final engine commit.**
- `74a5c62b`: `v14/job10p/breakages.js`, committed before it was run.
- `dd900629`: the measurement outputs.
- `ee5fcafc`: guard and test output (`v14/job10p/guard_after.txt`, `test_after.txt`). (This report was refused by the
  builder's write tool; the loop manager saved it from the builder's returned text, with the test output pasted from
  `test_after.txt`.)

The guard and tests below were run fresh at `dd900629`. Its `app/` folder is byte for byte that of `6c3bd2cf`.

## Read-through rows changed (`v14/READTHROUGH_job10p.md`, `v14/job10p/readthrough.json`)

No call changed (pitch, intent, spot all the same in 42 of 42). Rows 1 and 18 have no record today and are identical.
Rows 4-7, 10-13, 16-17, 19-20, 25, 28-29, 31-38 changed only in values inside `draw.close` and in the runner-up's
`runs_behind`; nothing on Drew's page changed there except the runner-up pitch in row 5 (below). The rows with a change on
the page:

| # | Count | Call (old = new) | Old close list (draw chances) | New close list | Old reason line | New reason line |
|---|---|---|---|---|---|---|
| 2 | 0-2 | Curveball, chase down, spot chase down (pro data) | CB strike 12.1%; CB chase down 87.3%; CH chase down 0.6% | CB strike 12.2%; CB chase down 82.0%; CH chase down 5.8% | "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one." | the same |
| 3 | 1-2 | Curveball, chase down, spot chase down (pro data) | CB strike 28.3%; CB chase down 60.4%; CH chase down 11.4% | CB strike 21.3%; CB chase down 39.8%; **CH strike 14.9%**; CH chase down 24.0% | "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one." | "Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one." |
| 8 | 2-2 | Curveball, chase down (pro data) | CB strike 36.2%; CB chase down 63.8% | 35.4%; 64.6% | "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one." | the same |
| 9 | 3-2 | Curveball, strike, no spot | CB strike 42.6%; CH strike 57.4% | 46.3%; 53.7% | "Curveball or Changeup: too close to call, mixing so he can't sit on one." | the same |
| 14 | 1-1 | Curveball, strike, no spot | CB strike 72.0%; CH strike 28.0% | 77.6%; 22.4% | "Curveball or Changeup: too close to call, mixing so he can't sit on one." | the same |
| 15 | 0-1 | Fastball, strike, no spot | FB strike (fin s9, start 3) 66.9%; CH strike (fin s9) 33.1% | 74.7%; 25.3% | unchanged | the same |
| 21 | 2-1 | Fastball, strike, no spot | FB 38.3%; CB 36.9%; CH (fin s3) 24.8% | 41.7%; 38.4%; 19.9% | unchanged | the same |
| 22 | 1-2 | Curveball, chase down (pro data) | CB strike 16.3%; CB chase down 83.7% | 17.5%; 82.5% | unchanged | the same |
| 23 | 1-1 | Fastball, strike, no spot | FB strike 60.6%; CB strike 39.4% | 70.2%; 29.8% | unchanged | the same |
| 24 | 1-1 | Fastball, strike, no spot | FB strike 60.6%; CB strike 39.4% | 70.2%; 29.8% | unchanged | the same |
| 26 | 0-0 | Fastball, strike, spot down away (coach) | FB strike (start 3) 100%; CH strike (outside the pool) | FB strike (start 3) 100% (CH no longer close) | "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup." | "Fastball: best pitch here (landing today, 9 of 15 for strikes)." |
| 27 | 1-1 | Fastball, strike, no spot | FB strike (start 3) 93.5%; CH strike 6.5% | FB strike (start 3) 100% (CH no longer close) | "Fastball or Changeup: too close to call, mixing so he can't sit on one." | "Fastball: best pitch here (landing today, 10 of 16 for strikes)." |
| 30 | 1-1 | Fastball, strike, no spot | FB strike (start 3) 58.9%; CB strike 41.1% | 66.8%; 33.2% | unchanged | the same |
| 39 | 1-2 | Curveball, strike, spot down (setup) | FB chase up 20.4%; CB strike 24.3%; CB chase down 26.4%; CH strike 15.3%; CH chase down 13.6% (finishers) | 20.7%; 24.8%; 27.2%; 14.6%; 12.7% | unchanged | the same |
| 40 | 0-1 | Fastball, chase up (pro data) | FB strike 34.7%; FB chase up 11.4%; CH strike 39.2%; CH chase down 14.6% (finishers) | 35.6%; 12.6%; 38.2%; 13.6% | "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Down 1, 6th: the score and inning change the best pitch here." | the same, plus " Bottom of the order on deck: that changes the best pitch here." |
| 41 | 1-2 | Sinker, strike, spot in (door) | SI strike (fin s4, start 2, 3) 100% | SI strike 59.9%; **SI chase down (fin s4, start 3) 40.1%** | "Sinker: best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one finishes a setup." | "Sinker or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup." |
| 42 | 0-1 | Slider, strike, spot away (door) | SL strike (fin s2) 55.6%; CH strike (fin s2, s3) 44.4% | 57.0%; 43.0% | unchanged | the same |

Runner-up pitch changed: row 5 Fastball strike -> Changeup strike; row 40 Changeup strike -> Curveball strike; row 42
Changeup strike -> Fastball strike. (Labels and draw groups unchanged in every row.) Rows 3, 27 and 41 are the ones whose
mix changed: row 3 adds the changeup strike, row 27 drops the changeup strike, row 41 adds the sinker chase down. Each is a
state with today's record and each equals START's engine with piece 2 doubled.

## Pass rules (`v14/job10p/PASS_RULES.md`, committed in `cdb85d5d`, unchanged)

1. Guard 0 failures, ALL TESTS PASSED on the final commit (tests 89-91 included; test 89 -8.2 and +11.8 to one decimal):
   **holds** (below).
2. Tests 19 / 20 text same as START (13,034 / 7,273 chars) and ok; `app/engine.js` sha256 6ed771bb... unchanged; bundle: no
   top-level field added or removed, every field but `hash` and `settings` canonical-equal, `settings.today_scale` = 2 the
   only added key, `p2_ball` unchanged, hash checked by START's `load_bundle`; START's engine same on both bundles (42
   rows, 2,000 random, 304 of them the same error on both): **holds** (`v14/job10p/checks.txt`).
3. Every change is in a touched state, everywhere measured: **holds** (read-through, games, both streams: 0 changes outside).
4. The new result equals DOUBLE's in every field but `code_version` in every measured state: **holds** (42 rows, 569,365
   game states, 4,000 + 6,000 stream calls; 0 differ).
5. Read-through: START's side equals job 10o's page; every changed row touched: **holds**.
6. Row 13 Fastball, strike, no spot (read-through check (e)); tests 74, 79, 83, 90 ok: **holds**.
7. No chase pitch at 3-0 / 3-1 (pitch-around not in force) or with the bases loaded and three balls, and hard rules on both
   engines: **holds** (0 breaks; 364,252 / 368,322 / 406,156 checks in the games, 8,000 in the 3-0 / 3-1 stream, 12,000 in
   the bases-loaded stream, 84 in the read-through).
8. Serial equals parallel: **holds** (17 of 17 part files).
9. Each breakage fails at least one test, and the unbroken engine passes: **holds** (below).
10. Nothing else is judged.

No measurement script was run before the pass rules were committed. The first test run on the changed engine came after
`cdb85d5d`.

## Tests

Changed (only where the size requires it):
- 7, 46, 47, 48, 51: their hand formula for piece 2 (`shiftByHand`, `shiftByHand3`) now uses the contract's size
  `today_scale × p2_ball` (it used `p2_ball`).
- 8: text unchanged; its fixtures were re-made (`python -m v14.bundle.fixtures_job3`, HS 2022-2023 with the guard) with job
  1's code at the new size (`fixtures_job3.py`: `beta_2 = today_scale × p2_ball`). Only `bundle_hash` and the expected
  chances of the 5,029 of 5,400 cases with piece 2 changed; every other field of every case is the same.
- 79, 84 and the other users of `measure10n` / `bestStrike10n` (75, 77, 80-83, 85, 90): the test's own strike measure uses
  `today_scale × p2_ball`. Test 79's record of the blind set's call ("START called the curveball") now reads the frozen
  engine as it was (`start10n(true)`, piece 2 at the measured size), the engine the blind set ran; with piece 2 doubled the
  frozen engine would call the fastball there.
- 65, 70, 71, 72, 73, 76, 84, 86, 87, 88 (older-engine comparisons): each older engine (START10I, 10J, 10K, 10L, 10M, 10N,
  10O) is loaded with its piece-2 size made `today_scale × p2_ball` (helper `todayScaled`, the same expression as this
  engine's; it asserts the text is found and no `today_scale` was there), as job 10j's `BRAKE_APP_KIND` patch did for the
  brake. The comparisons stay as wide as before.
- 32 and 41 (cases iv): at 3-1 the best strike pitch decides; with the curveball 0 of 3 today now counted twice, no curveball
  grade (7-10) beats a grade-5 fastball. The search also tries the fastball's strike grade 4, 3, 2 (found at fastball 2 /
  curveball 10). The 2-1 cases are found as before (fastball 5).
- 35: in 9 of 130 draws a back-door spot now goes on the slider; the label is then the door sentence (the label order of test
  41: door, else finishes, else the missed pitch, else starts). The group is still `missed` and the slider is still drawn.
- 45: with the fastball's 1 of 1 today counted twice, no state at fastball grade 6 has exactly one finishing call among
  several close calls; the search also tries fastball grade 5 (found: 0 outs, 6th inning).
- 13: unchanged; needs the rebuilt bench page (`node app/engine_v14_bench_build.js`).
- 19, 20: unchanged and pass.

Added:
- 89: report T2's plain situation (Fastball + Curveball, no grades or history, hitter with no slot, nobody on, 0-0, 3rd,
  tie, home; the log holds only the fastball's record, thrown to another hitter): 2 of 8 moves the strike chance -8.2
  points, 25 of 30 +11.8 (checked to one decimal); with no record the chance equals START's (56.0%).
- 90: L1-046 and row 13 call the fastball, strike, no spot on 100 seeds each, and the test's own measure picks the
  fastball. Tests 74 / 83 (row 13) and 79 (L1-046) stay as the full checks.
- 91: 4,000 random situations (seed 20261225, with random coach choices): every result equals DOUBLE's (START fb788319 with
  each `b.pieces.p2_ball` -> `(2 * b.pieces.p2_ball)`) in every field but `code_version`, errors equal (637); 3,332 results
  differ from START's, each with today's record for an arsenal pitch.

## Breakages (`v14/job10p/breakages.js`, committed in `74a5c62b` before it ran; whole test file per breakage)

| Breakage | Caught | Tests that fail (besides 13, see note) |
|---|---|---|
| unbroken engine | passes all | none |
| scale left out of `pitch_chances` | yes | 7, 8, 46, 47, 48, 51, 65, 70, 71, 72, 73, 76, 84, 86, 87, 88, 89, 91 |
| scale left out of the strike measure | yes | 77, 79, 84, 87, 91 |
| scale applied twice (both places) | yes | 7, 8, 32, 41, 42, 46, 47, 48, 51, 65, 70, 71, 72, 73, 76, 77, 79, 84, 86, 87, 88, 89, 91 |

Note: test 13 fails in every broken run, because the bench page inlines the committed engine text, not the broken copy.
Full lines in `v14/job10p/breakages.txt`.

## Guard and tests, fresh on the final engine (run at `dd900629`; `app/` identical to `6c3bd2cf`)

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
ok   3 Drew's repeat check: 1,000 draws for 20 situations (55 calls checked, alpha per call 1.82e-5, smallest p 3.24e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 210)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.1e-16), group 200 (1.1e-16), grade 200 (1.1e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1409 strike calls, 20 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.931 ms, slowest 11.540 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.931 ms, slowest 11.540 ms)
ok   14 reason lines (643 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
     3-1, 1 out, runner on 2nd, tie game, 7th (we home): call Changeup strike; L 0.2365; close: Changeup strike 100%; "3-1: throw a strike. Changeup: the pitch most likely to land for a strike."
     3-1, 1 out, runner on 2nd, up 8, 2nd (we home): call Changeup strike; L 0.0239; close: Changeup strike 100%; "3-1: throw a strike. Changeup: the pitch most likely to land for a strike."
     1-2, 1 out, runner on 3rd, tie game, 7th: call Slider chase_down chase_down; L 0.2205; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
     1-2, 1 out, runner on 3rd, up 8, 2nd: call Slider chase_down chase_down; L 0.0220; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, bottom (9-hole) on deck: -0.49 points of winning chance (43.28% -> 43.77%)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, heart (4-hole) on deck: 1.88 points of winning chance (43.28% -> 41.39%)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
     19.1 3-2, bases loaded, 2 outs, tie, 7th, home: close: Fastball strike 100%; best Curveball strike
     19.2 3-2, bases loaded, 1 out, down 1, 6th: close: Fastball strike 100%; best Curveball strike
     19.3 3-2, 1st and 2nd, 2 outs, up 1, bottom 7th, away: close: Curveball strike 100%; best Curveball strike
     19.4 REPORT 3-2, bases empty, 2 outs, tie, 3rd: call Curveball strike; close: Fastball strike 27%, Curveball strike 37%, Curveball chase_down 9%, Changeup strike 27%
     19.5 0-2, bases empty, 1 out: close: Curveball strike 11%, Curveball chase_down 75%, Changeup chase_down 14%
     19.7 inplay_adj (runs): Fastball up -0.0068 down 0.0061 away -0.0064; Curveball up -0.0084 down 0.0032 away -0.0090; Slider up -0.0074 down 0.0031 away -0.0128; Change-Up up -0.0057 down 0.0005 away -0.0163; other up -0.0071 down 0.0040 away -0.0106
     19.8 3-1, FB 10 of 12, CB 2 of 6: best Fastball strike; close: Fastball strike 100%
     19.9 3-1, SL 8 of 9, FB 3 of 10: best Slider strike; close: Slider strike 100%
     19.10 3420 states; walk minus best call, largest: 1.695e-3 (3-0, 0 out, bases 001, inning 7 away, diff 0)
     19.10 the walk beats the best call in 2 state(s):
     19.10   3-0, 0 out, bases 001, inning 7 away, diff 0: better_by 0.169; reasons: Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter | Already 3-0: he walks a lot of the time from here anyway
     19.10   3-0, 0 out, bases 011, inning 7 away, diff 1: better_by 0.058; reasons: Loads the bases: a force at every base | Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter | Already 3-0: he walks a lot of the time from here anyway
     19.11 up 11 in the 7th, 1-1: decided true; L 1.747e-4; close: Fastball strike 100%; best Fastball strike
     19.12 up 2, bottom 7th, away, bases empty, 0-0: close: Fastball strike 100%; best Fastball strike
     19.12 REPORT 3-1, runner on 2nd, 1 out, tie, 7th, home: call Fastball strike; close: Fastball strike 100%; "3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 15 for strikes)."
     19.12 REPORT 3-1, runner on 2nd, 1 out, up 8, 2nd, home: call Fastball strike; close: Fastball strike 100%; "3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 15 for strikes)."
     19.12 REPORT 2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck: call Curveball strike; close: Fastball strike 31%, Curveball strike 38%, Changeup strike 31%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
     19.12 REPORT 1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5: call Curveball chase_down; close: Curveball strike 20%, Curveball chase_down 80%; "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Fastball strike; better_by 0.169 points; "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 5.5% if walked vs 5.4% pitching to him."
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Fastball strike; better_by 0.058 points; "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 18.8% if walked vs 18.7% pitching to him."
     20.4 16902 situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in 103 (32 in decided games); reasons: Loads the bases 30; Two outs, first base open 37; Already 3-0 76; Brings up a weaker hitter 59; Sets up a double play 57; Winning (or tying) run is already on third 4; Already 3-1 1
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 103 with the option, 105 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (5 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (483 fastball strikes with no setup spot and no start (untagged, rev 17), 180 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 1643, among starters 818; door spots 914, setup spots 573
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 1643, starters 818; door spots 914, setup spots 573)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (32 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 259, among starters 904
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 259, starters 904)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (130 draws: the slider every time, labelled "Back to the pitch he missed earlier." (9 with a door spot, labelled with the door sentence; job 10p))
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (100 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (184 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 265, missed pitch 4849, starters 938, all 8359; spot sources null 8665, coach 3040, door 919, pro data 4024, setup 257
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 265, missed 4849, starts 938, all 8359)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 561 untagged (no spot, no "fastball in / up" label), 90 riding (spot up, starts 1), 58 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 480, S2 318, S3 1379, S4 333, S7 226, S9 280. Picked calls that start each setup: S1 173, S2 156, S3 631, S4 176, S7 165, S9 146
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 6055 other close calls checked; picked calls start S1 173, S2 156, S3 631, S4 176, S7 165, S9 146)
     41 REPORT 16960 calls, 7355 with a label (door 962, finishes 334, missed pitch 5317, starts 742). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 107 calls; on 11 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7355 labels, each one fixed sentence (door 962, finishes 334, missed 5317, starts 742); setup 4 start sentence 107, of them third off-speed in a row 11; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 936 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (21 say finishes, 33 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
     48 REPORT slider whiff then fastball foul, 0-2: real bundle: Slider chase_down, group missed, label "Back to the pitch he missed earlier."; p6_whiff = 0: Slider chase_down, group missed, label "Back to the pitch he missed earlier."
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
     51 REPORT 16905 situations: the trigger held in 695; in 14 of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 49, FB+CB 60 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 15 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (889 random group-3 results (pool = the starters only 625, with a better call that starts nothing 264; 3589 draws replayed); 46 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
     64 REPORT 16902 calls: group 3 decided 944, of them the pool keeps a better call that starts nothing 312
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 944, pool keeps a better non-starter 312; 9440 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 380, missed 8761, all 15031, starts with no better non-starter 1219; group 3 keeping a better non-starter 524 (of them 524 differ: call or reason line); bases-loaded three-ball and 3-0 / 3-1 states skipped 4904; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 2988)
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 103; pool keeps a non-starter but no call left out (no group sentence) 179; old sentences kept: several 29, one 127; labels checked 282 (of them the call starts nothing open 192))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (13101 calls, every output but the label equal to START's engine (code_version taken out); labels changed 100 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 13001; bases-loaded three-ball and 3-0 / 3-1 states skipped 2387; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 1508)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 76 times (in group 2 every time), cutter close 85 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 76 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (91 close calls) and so is the two-seam (84); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
     71 REPORT 17028 calls: group 2 decided 5035 (START 4326); group 2's members differ from START's in 1300; calls changed (pitch, intent or spot) 446
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 8701 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 5035 (START 4326); changed calls 446, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
ok   73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending (12972 calls, every output but the label equal to START's engine (code_version taken out); labels changed 95 (with "(he's seen this one)" 7), all round 4 setup 4 sentence -> new; unchanged 12877; bases-loaded three-ball and 3-0 / 3-1 states skipped 2455; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 1515)
     74 REPORT row 13 (strike measure): Fastball 65.45% (value 0.3822), Curveball 63.22% (value 0.3908), Changeup 63.11% (value 0.3929); START Changeup|strike, now Fastball|strike; "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes)."
ok   74 read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th): Fastball, strike, no spot (Fastball strike, no spot, one call in the draw; START called the changeup)
ok   75 bases-loaded 3-2 where today's log makes the curveball land most: the curveball is called (81 calls, each the curveball strike (no log: the fastball))
ok   76 first base open at 3-2 and every state outside the best-strike rule (no walk forcing in a run, not 3-0 / 3-1 with pitch-around off): START10M's engine exactly (12 fixed open-first and not-loaded states; 16919 random situations: 13075 equal to START's engine in every field but code_version, 2360 bases-loaded three-ball or 3-0 / 3-1 (not compared), 1484 with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 (not compared))
ok   77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1 (1316 calls (coach zone spot 303, off today 431, shake-off 358), every one the best strike pitch at intent strike; chase spots ignored at 3-2 with the note 670, refused at 3-0 / 3-1 1292)
ok   78 tie: two pitches with exactly equal strike chances; the better value is called (8 ties (higher-valued first and second in the arsenal; normal and decided game): the better value called each time)
     79 REPORT L1-046 strike measure: Fastball 53.79% (HS count table 55.53%), Curveball 49.42% (HS count table 59.07%), Changeup 50.28% (HS count table 55.69%); START Curveball|strike, now Fastball|strike
ok   79 blind-set situation L1-046 (bases loaded, 3-0; FB 5 / CB 6 / CH 5; FB 17 of 30, CB 2 of 8, CH 0 of 1 today): the fastball, strike, no spot (Fastball strike, no spot, one call; 50 seeds; START called the curveball)
ok   80 3-0, grades FB 6 / CB 5 / CH 5, no game log: the fastball is called (32 calls, each the fastball strike, no spot)
ok   81 3-0, grades FB 5 / CB 6 (and with a changeup at 5), no game log: the curveball is called (64 calls, each the curveball strike, no spot)
ok   82 grades equal, curveball 8 of 10 today, fastball 3 of 10: the curveball is called (3-0 and 3-1) (128 calls (grades 5 / 5 and blank), each the curveball strike, no spot)
ok   83 read-through row 13 still calls the fastball under the strike measure (Fastball strike, no spot, on 200 seeds (test 74 is the full check))
ok   84 random 3-0 / 3-1 and bases-loaded three-ball situations with random grades, logs and coach choices: the best strike pitch; elsewhere START exactly (4950 rule states (3-0 2042, 3-1 2077, 3-2 831; bases loaded 2539; coach zone spot 521, off today 733, shake-off 739; not a fastball 2829; rule entry shown 745), each the best strike pitch at intent strike; chase spots refused 477, ignored at 3-2 84; START's engine exactly on 273 pitch-around 3-0 / 3-1 and 1934 other states (212 with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 not compared))
ok   85 exact tie on the strike measure: the HS count table, then the value, then arsenal order (count table decided 4, value 16, arsenal order 4; a bundle without base_pooled refused)
ok   86 at 0-0, 1-0, 1-1, 2-0 and 2-1: no chase call in the draw unless it is the best legal call; every close strike call of START stays with its weight; the pool is START's minus the other chase calls (2065 calls (1009 with random coach choices); 405 lost 1102 chase calls (199 mixed draws became one call); best call a chase call 163 (still mixed with strike calls 3); pitch-around 96 (cut 62), coach chase spot 78 (cut 29); nothing cut and START exactly 1660; chase spots refused at 2-0 20)
ok   87 at 0-1, 0-2, 1-2, 2-2 and 3-0, 3-1, 3-2: START's result exactly, chases included (hand-made 0-2: Curveball|chase_down 1.000, Changeup|chase_down 0.369; 1-2: Curveball|strike 0.042, Curveball|chase_down 1.000, Changeup|chase_down 0.136 (4 seeds each); 3593 random calls at 0-1, 0-2, 1-2, 2-2, 3-0, 3-1, 3-2 equal to START's in every field but code_version (chase calls 1389, mixed draws holding a chase call 1193; chase spots refused 43))
     88 REPORT (a) 1-1: START Fastball|strike 1.000, Slider|strike 0.917, Slider|chase_down 0.088, Changeup|strike 0.573 -> Fastball|strike 1.000, Slider|strike 0.917, Changeup|strike 0.573; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     88 REPORT (b) 0-0: START Cutter|strike 0.837, Cutter|chase_up 0.921, Cutter|chase_away 1.000 -> Cutter|strike 0.837, Cutter|chase_away 1.000; "Cutter or Cutter (chase away): too close to call, mixing so he can't sit on one."
ok   88 hand-made: at 1-1 a chase call that is not the best leaves the draw and the strike calls stay; at 0-0 the best call, a chase call, stays mixed with the close strike call (2 states: the non-best chase call gone in 300 seeds each, the rest still drawn)
     89 REPORT plain fastball, 0-0, strike chance: 2 of 8: 56.0% -> 47.7% (-8.2; START -4.5); 25 of 30: 56.0% -> 67.8% (+11.8; START +5.7)
ok   89 a plain fastball at 0-0 (report T2's situation): 2 of 8 today moves the strike chance -8.2 points, 25 of 30 +11.8 (2 of 8: 56.0% -> 47.7% (-8.2; START -4.5); 25 of 30: 56.0% -> 67.8% (+11.8; START +5.7))
     90 REPORT strike measure at 2x: L1-046: Fastball 53.79%, Curveball 49.42%, Changeup 50.28%; row 13: Fastball 65.45%, Curveball 63.22%, Changeup 63.11%
ok   90 L1-046 and read-through row 13 still call the fastball at 2x today (Fastball strike, no spot, 100 seeds each (tests 74, 79, 83 are the full checks))
ok   91 random situations: the result equals START's engine with piece 2's size doubled, in every field but code_version (3363 results equal to DOUBLE's (637 the same error on both); 3332 differ from START's, each with today's record)
ALL TESTS PASSED
```

## Files changed
- `app/engine_v14.js`: piece 2's size `settings.today_scale * pieces.p2_ball` in `pitch_chances` and `strike_measure`;
  `load_bundle` refuses a bundle without `settings.today_scale` (plain message); `CODE_VERSION` 'engine_v14 job10p (contract
  rev 26)'; first-line comment revision 26. Revision 26 is the next number (the branch was at 25).
- `app/engine_v14_bundle.json`: `settings.today_scale` = 2 added, hash 505f1228 -> 7820f9ff (written by
  `python -m v14.job10p.today_scale`; every other field byte for byte, `v14/job10p/today_scale.json`).
- `app/engine_v14_test.js`: changes and tests 89-91 as listed. `app/engine_v14_bench.html`: rebuilt.
  `app/fixtures/engine_v14_chances.json`: re-made at the new size.
- `docs/SPEC_v14_output_contract.md`: revision 26 (status line; 3.2 step 3 with Drew's ruling quoted; 4.2a step 2.3; the
  bundle section; change log).
- `v14/bundle/build.py` (`SETTINGS` writes `today_scale`; the full build was not re-run), `v14/bundle/test_bundle.py`
  (expects it; `python -m v14.bundle.test_bundle` on the new bundle: 0 failures), `v14/bundle/SOURCES.md`,
  `v14/bundle/fixtures_job3.py`.
- `v14/job10p/`: pass rules, scripts, outputs; `v14/READTHROUGH_job10p.md`; this report.
- Not touched: `app/engine.js` (V1.3), main, production, Supabase, any tag. HS data read: only by `fixtures_job3.py` and
  `test_bundle.py` (2022 and 2023, guard on).

## Fixes I made
- The first test run on the changed engine failed 21 tests (7, 32, 35, 41, 45, 46, 47, 48, 51, 65, 70, 71, 72, 73, 76, 77,
  79, 84, 86, 87, 88). Each is a hand formula, an older-engine comparison, or a hand-made search whose today record the size
  moves; each is handled as listed under Tests. The second run left 32, 35, 41, 45 (handled as listed) and 79 (its record
  of the blind set's call needed the frozen engine as it was). The engine was not changed after its first build.

## Decided by the loop (flagged where it touches a call)
- P1 the scale is a bundle setting (`settings.today_scale` = 2), not an edited `p2_ball`. **Touches calls** (it is the
  change).
- P2 "every count" = everywhere piece 2 is used: `pitch_chances` and the strike measure. **Touches calls**: the strike
  measure part decides the 3-0 / 3-1 and bases-loaded pick (rule states changed: P 954, R 1,042, two-fastball 493;
  streams 362 + 537). The other use of `strike_rate` (the setups' "working today" test) has no size and is untouched.
- Mine: the size is written `(today_scale * p2_ball) * x2`. Doubling is exact in floating point, so this equals START with
  `(2 * p2_ball)` bit for bit (test 91, pass rule 4). No call effect beyond the ruling.
- Mine: DOUBLE (the measuring copy) uses the literal 2, not the bundle field, so the check does not lean on the new field.
- Mine: "a touched state" = this pitcher has today's record (pitches plus shake-offs, as the engine counts piece 2's n) for
  the HS kind of a pitch in his arsenal. It is the set where piece 2 is not 0; a check definition, no call effect.
- Mine: the hard-rule check adds "no chase call in the draw" in bases-loaded three-ball states and at 3-0 / 3-1 without
  pitch-around (job 10n's rule); a stricter check, no call effect.
- Mine: test 8's fixtures are re-made with job 1's code at the new size (`fixtures_job3.py` reads the bundle's
  `today_scale`), not the test changed. Closest to how jobs 10c and 10n kept test 8 (re-made fixtures).
- Mine: older engines in the test file get the size by a text patch, as `BRAKE_APP_KIND` did in job 10j; test 79's
  historical line keeps the frozen engine as it was.
- Mine: tests 32 / 41 / 45 widen their search over the fastball's strike grade rather than change their logs; test 35
  accepts the door sentence when a door sets the spot (the existing label order). Test-only, no call effect.
- Mine: contract text in 3.2 step 3 (with Drew's ruling quoted), 4.2a step 2.3 and the bundle section; change-log line.

## Could not do
The builder's write tool refused this report file; its text was returned to the loop manager, who saved it. Nothing else
left undone.
