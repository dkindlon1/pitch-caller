# V1.4 job 10q (round 7, step B, job SCALE): REPORT

> Drew, Dec 11, step B, ruling 2, word for word:
> 2. Strike grades mean the same for every pitch. In the "best strike pitch" measure (3-0, 3-1 and bases loaded with three balls), a grade's effect is measured from one shared average strike rate (all pitch kinds pooled), with one shared step per grade point, not each kind's own average and step. So equal grades and equal records today mean equal strike pitches, and only then does the tie rule apply. Build it in that measure only. Also report, without building, how many calls would change if grades meant the same everywhere in the engine.

## Answer first

**Built. Every check of the job passed.** In the best-strike measure only (3-0 / 3-1 with pitch-around not in force, and bases
loaded with three balls), the grade's step is now one shared step, `grades.g_ball_shared`, and today's record is blended toward
one shared strike rate, `strike_rate_shared`. Nothing else in the engine changed. Guard: 0 failures. `node app/engine_v14_test.js`:
ALL TESTS PASSED (tests 1-95), run fresh on the final commit. Tests 19 and 20 are unchanged and pass. All three breakages are
caught. Serial equals parallel (17 of 17 part files). Pass rules 1-10 hold.

**The two shared numbers** (HS 2022-2023, guard on, `v14/job10q/shared.json`):
- `strike_rate_shared` = **0.5777974635729325**: the mean strike over all 1,863,724 rows of job 1's piece_x (every kind, the
  unknown kind included). Per-kind rates for comparison: FB 0.5914, CB 0.5335, SL 0.5523, CH 0.5455, other 0.4734.
- `grades.g_ball_shared` = **0.07564310201883649**: the B3 method run once over 74,435 pitcher-season-kind units (kinds 1-4).
  Per-kind values, unchanged (asserted): FB 0.0697, CB 0.0859, SL 0.0977, CH 0.0932, other 0.0647.
- The new bundle hash is 09a3ab6a. The hash of START's bundle (job 10p) was 7820f9ff. Only these two fields were added.

**Test 92, tie outcomes** (3-0, no log, 32 states each): FB 5 / CB 5 gives both pitches a measure of 54.6147%, exactly equal
(`===`). FB 6 / CB 6 gives both 56.4535%, exactly equal. Both times the tie was settled at the first step, the HS count
table (FB 55.53% against CB 59.07% at 3-0), so **the curveball is called in both** (64 of 64). Test 93: FB 6 / CB 5 calls the
fastball. Test 94: FB 5 / CB 6 calls the curveball. Test 95: equal grades (5, 7, blank) with equal records today (5 of 10 and
9 of 15 for each pitch) gave equal measures in 384 of 384 cases, each settled by the count table.

**Row 13 and L1-046 still call the fastball** (tests 74, 79, 83, 90 and 95; read-through check (e)). Strike measures with the
shared numbers: L1-046 Fastball 54.21%, Curveball 48.43%, Changeup 50.24% (job 10p: 53.79 / 49.42 / 50.28). Row 13 Fastball
66.02%, Curveball 62.04%, Changeup 62.60% (job 10p: 65.45 / 63.22 / 63.11). No chase pitch at 3-0 / 3-1 or with the bases loaded
and three balls on any measured call.

**Calls changed (pitch, intent or spot), START's engine (job 10p's) against job 10q's, same bundle, states and seeds:**

| Where | Calls changed | Pitch changed | 0-0 to 2-2 | 3-0 | 3-1 | 3-2 |
|---|---|---|---|---|---|---|
| Read-through (42 rows, 9 rule states) | 0 of 42 | 0 | - | 0 | 0 | 0 |
| Whole games, World P (plain) | 622 of 180,790 (0.3%) | 622 | 0 | 288 | 334 | 0 |
| Whole games, World R (real) | 617 of 182,743 (0.3%) | 617 | 0 | 275 | 320 | 22 (bases loaded) |
| E3 two-fastball games | 628 of 202,234 (0.3%) | 628 | 0 | 339 | 273 | 16 (bases loaded) |
| 3-0 / 3-1 stream (2,000 each) | 230 of 4,000 | 230 | - | 121 | 109 | - |
| Bases-loaded stream (2,000 each) | 375 of 6,000 | 375 | - | 132 | 124 | 119 |

Every change is in a rule state (0 outside, everywhere measured). In every rule state the call is the best strike pitch,
recomputed independently with the shared numbers (0 failures). The new call is a fastball (FB, SI or FC) more often. Rule
states whose call is not a fastball, job 10q (START in brackets): P 4,640 (5,133), R 5,589 (6,108), two-fastball 7,164 (7,679).
3-0 stream 1,002 (1,101). 3-1 stream 1,037 (1,132). Bases-loaded stream: 3-0 1,049 (1,162), 3-1 1,078 (1,178), 3-2 1,035
(1,131). The pitch mix is in `v14/job10q/games.md`, `threeball.md` and `blstream.md`. Exact ties among the best pitches in the
streams (settled by the tie rule): 3-0 stream 146 (value 117, arsenal order 24, count table 5), 3-1 stream 120 (value 105,
arsenal 10, count table 5), bases-loaded 134 / 123 / 121. Most of these ties are two pitches of the same HS kind (for example
FB and SI, both "Fastball"), so the count table is equal too and the value decides.

**Grades everywhere (report only, not built; scratch copies never committed into `app/`).** These are calls changed against
job 10q's engine on the same states and seeds. EVERY = `grade_start` uses `g_ball_shared` for every kind. EVERY2 = the
confidence grade is shared too (`g_miss` pooled by the same B3 method = 0.1648462588379312; cheap, so it was done):

| Where | Strike grade shared everywhere (EVERY) | Strike and confidence grades shared (EVERY2) |
|---|---|---|
| World P (180,790 calls) | 1,032 (0.6%), pitch 889 | 1,087 (0.6%), pitch 873 |
| World R (182,743 calls) | 1,098 (0.6%), pitch 888 | 1,146 (0.6%), pitch 900 |
| Two-fastball games (202,234 calls) | 619 (0.3%), pitch 536 | 481 (0.2%), pitch 419 |
| Read-through (42 rows) | 0 | 0 |

By count, World P EVERY / EVERY2: 0-0 225 / 219, 0-1 156 / 188, 0-2 54 / 43, 1-0 127 / 142, 1-1 103 / 99, 1-2 105 / 82,
2-0 61 / 53, 2-1 59 / 73, 2-2 91 / 91, 3-0 0 / 0, 3-1 0 / 0, 3-2 51 / 97. World R: 0-0 214 / 223, 0-1 155 / 177, 0-2 47 / 46,
1-0 148 / 146, 1-1 101 / 96, 1-2 120 / 109, 2-0 75 / 77, 2-1 81 / 79, 2-2 90 / 103, 3-0 0 / 0, 3-1 0 / 0, 3-2 67 / 90.
These counts are 0 at 3-0 / 3-1 because the strike measure already uses the shared step there and decides those calls.

**Game totals differ from job 10p's** (World P 180,790 calls against 182,126; World R 182,743 against 184,161; two-fastball
202,234 against 203,078). The games are played by START's engine, which is now job 10p's. In job 10p they were played by job
10o's engine. Piece 2 at 2x changed calls at every count, and a different pitch can take a game down another path. Seeds, the
game list and the machinery are the same.

## Commits
- `9ad860c7`: pass rules, measurement scripts, the bundle script (`v14/job10q/shared.py`) and the `build.py` B3 refactor, all
  committed before any bundle or engine change and before any number they judge was read.
- `43884116`: the bundle fields (09a3ab6a), the engine (contract revision 27), the test changes the change requires, tests
  92-95, fixtures re-made (bundle hash only), the bench page rebuilt, the contract, `SOURCES.md`, `test_bundle.py`, plus
  `shared.json` and the pass rule 2 output (`checks.txt`). **This is the final engine commit.**
- `216c2b1d`: `v14/job10q/breakages.js`, committed before it was run.
- `d3c95726`: the measurement outputs.
- `0c38eda2`: the breakages output.
- The last commit adds the guard and test output and this report (see the push).

The guard and tests below were run fresh at `0c38eda2`. Its `app/` folder is byte for byte that of `43884116` (checked with
`git diff --quiet`).

## Read-through rows changed (`v14/READTHROUGH_job10q.md`, `v14/job10q/readthrough.json`)

**None.** In all 42 rows the whole result (every field but `code_version`) is the same as START's, so no reason line changed.
Nine rows are rule states (4, 5, 6, 7, 13, 19, 20, 31, 32). In each of them the same pitch stays best under the shared measure,
with no exact tie: row 4 (3-0) FB 59.64 / CB 49.18 / CH 48.61; row 5 (3-0) SL 62.48 over FB 47.54, CH 53.05; row 6 (3-1) FB
65.60; row 7 (3-1) SL 72.39; row 13 (3-2, bases loaded) FB 66.02; row 19 (3-1) FB 60.64 / CB 57.69 / CH 55.61; row 20 (3-1)
CH 60.22 / FB 58.73 / CB 57.69; row 31 (3-0) FB 54.84 / CH 53.05 / CB 50.97; row 32 (3-0) FB 54.84 / CB 52.75 / CH 50.83.
The measure is not shown on Drew's page (it is information only, in `explain()`), so nothing on the page moved.

## Pass rules (`v14/job10q/PASS_RULES.md`, committed in `9ad860c7`, unchanged)

1. Guard 0 failures, ALL TESTS PASSED on the final commit, tests 92-95 included, test 92's measures exactly equal and settled
   by the tie rule: **holds** (below).
2. Tests 19 / 20 text same as START (13,034 / 7,273 chars) and ok. `app/engine.js` sha256 6ed771bb... unchanged. The bundle:
   `strike_rate_shared` is the only added top-level field and `grades.g_ball_shared` the only added grades key. Every other
   field is canonical-equal, the hash was checked by START's `load_bundle`, and START's engine gives the same output on both
   bundles (42 rows, and 2,000 random situations of which 304 gave the same error on both): **holds**
   (`v14/job10q/checks.txt`). `shared.py` asserted byte for byte, that the refactored B3 code equals START's code, the
   unchanged per-kind `g_ball` / `g_miss`, and piece_x `m_t` = bundle `strike_rate`.
3. Every change is in a rule state, everywhere measured: **holds** (0 outside).
4. The rule holds in every rule state with the shared numbers, recomputed independently: **holds** (0 failures in the
   read-through, 28,835 game rule states, 4,000 + 6,000 stream calls).
5. Read-through: START's side equals job 10p's page, and every changed row is a rule state (none changed): **holds**.
6. Row 13 is Fastball, strike, no spot (check (e)). Tests 74, 79, 83, 90 and 95 are ok: **holds**.
7. No chase pitch at 3-0 / 3-1 or with the bases loaded and three balls, and hard rules on both engines: **holds** (0 breaks;
   361,580 / 365,486 / 404,468 checks in the games, 8,000 and 12,000 in the streams, 84 in the read-through).
8. Serial equals parallel: **holds** (17 of 17 part files).
9. Each breakage fails at least one test and the unbroken engine passes: **holds** (below).
10. Nothing else is judged.

## Tests

Changed (only where the change requires it):
- `measure10n` (the test file's own strike measure, used by tests 74, 75, 77, 79-85, 90 and the new 92-95): grade step
  `g_ball_shared`, today blend toward `strike_rate_shared`. This is the "test 84 own recomputation" update the prompt asked for.
- 32 and 41 (case iv): at 3-1 the best strike pitch decides. With one shared step per grade point, a grade-10 curveball (0 of
  3 today) no longer beats a fastball at grade 2-5. The search also tries the fastball at grade 1 (found there). The 2-1 cases
  are found as before. Test-only.
- 87: the random calls at 3-0 / 3-1 / 3-2 against START10O's engine. In a best-strike state where the result differs, the
  call must be the shared measure's best strike pitch, and it is counted and not compared. Everywhere else the result must
  still equal START's exactly.
- 91 (DOUBLE comparison): a best-strike state whose result differs from DOUBLE's (job 10p's reference) is counted and not
  compared; there were 30. Everywhere else the result still equals DOUBLE's exactly. Test 84 checks those states against
  the shared measure.
- 8: text unchanged. The fixtures were re-made (`python -m v14.bundle.fixtures_job3`); only `bundle_hash` changed (checked:
  the file is identical apart from it).
- 13: unchanged; it needs the rebuilt bench page (`node app/engine_v14_bench_build.js`).
- 19 and 20: unchanged and pass.

Added:
- 92: 3-0, no log, FB 5 / CB 5 and FB 6 / CB 6: equal measures (`===`), the engine's equal to the test's own bit for bit, the
  call follows the tie rule (count table: curveball).
- 93: FB 6 / CB 5, 3-0, no log: fastball. 94: FB 5 / CB 6: curveball.
- 95: equal grades and equal records today give equal measures and the tie rule decides. L1-046 and row 13 call the fastball
  (100 seeds each, own measure, no tie). A bundle missing `strike_rate_shared`, missing `grades.g_ball_shared`, or missing job
  10p's `settings.today_scale` (the gap the job 10p review found) is each refused with a plain message.

## Breakages (`v14/job10q/breakages.js`, committed in `216c2b1d` before it ran; whole test file per breakage)

| Breakage | Caught | Tests that fail (besides 13, see note) |
|---|---|---|
| unbroken engine | passes all | none |
| kind's step back in the measure (`g_ball[kind]`) | yes | 77, 79, 84, 87, 92, 93, 94, 95 |
| kind's strike rate back in the measure (`strike_rate[kind]`) | yes | 77, 79, 84, 87, 95 |
| shared numbers also used outside the measure (`grade_start` and `pitch_chances`) | yes | 7, 8, 9, 42, 63, 65, 70, 71, 72, 73, 76, 84, 86, 87, 88, 89, 91 |

Note: test 13 fails in every broken run, because the bench page inlines the committed engine text, not the broken copy. The
full lines are in `v14/job10q/breakages.txt`.

## Files changed
- `app/engine_v14.js`: `strike_measure` uses `g_ball_shared` and `strike_rate_shared` (x2 recomputed there from the pitch's
  record today; `pitch_chances` is unchanged). `load_bundle` refuses a bundle without either field (plain message).
  `CODE_VERSION` is 'engine_v14 job10q (contract rev 27)'; the first-line comment says revision 27.
- `app/engine_v14_bundle.json`: two fields added, hash 7820f9ff -> 09a3ab6a (written by `python -m v14.job10q.shared`).
- `app/engine_v14_test.js` (as above), `app/engine_v14_bench.html` (rebuilt), `app/fixtures/engine_v14_chances.json` (hash
  only).
- `docs/SPEC_v14_output_contract.md`: revision 27 (status line; 4.2a steps 2-3 with Drew's ruling quoted; the bundle section;
  a change-log line).
- `v14/bundle/build.py`: B3 factored into `_b3_frame` / `_b3_units`, plus `b3_shared` and `strike_rate_shared`. `task_b12` /
  `task_b3` / `assemble` write both fields (the full build was not re-run). `v14/bundle/test_bundle.py` expects them
  (`python -m v14.bundle.test_bundle`: 0 failures). `v14/bundle/SOURCES.md` has a new section.
- `v14/job10q/`: pass rules, scripts and outputs. Also `v14/READTHROUGH_job10q.md` and this report.
- Not touched: `app/engine.js`, main, production, Supabase, any tag. HS data was read only by `shared.py`, `test_bundle.py` and
  `fixtures_job3.py` (2022 and 2023, guard on).

## Decided by the loop (flagged where it touches a call)
- S1 (manager's reading): the shared rate is the pooled mean of piece_x's rows. **Mine, touches calls (slightly):** "all those
  rows" taken as all of piece_x's `m_t` rows, t = 0-5, so the unknown kind is included (0.577797). This matches base_pooled's
  precedent ("unknown included"), which is used in the same measure. Restricting to kinds 1-5 would give 0.578347.
- S2 (manager's reading): the shared step is the B3 method over all kinds' units together. **Mine, touches calls (slightly):**
  the units are the per-kind runs' pitcher-season-kind units of kinds 1-4, "as it is now" (0.0756431). Adding kind-5 units
  would give 0.0756222; adding kind-0 and kind-5 units would give 0.0766869. Neither was measured for calls.
- S3: only the strike grade enters the measure (unchanged; there is no confidence grade in it). S4: everywhere else the
  engine keeps `g_ball[t]` / `strike_rate[t]` (breakage 3 and tests 7 / 8 / 9 guard it).
- Mine: the measure recomputes its own x2 from `pc.today` (the same s and n as piece 2, shake-offs included). `pc.x2` (per
  kind) still feeds `pitch_chances` and `explain().x2`, unchanged. No call effect beyond the ruling.
- Mine: the pooled `g_miss` (0.1648) is in `shared.json` only, not the bundle (the hard limits allow only the two fields).
  EVERY2 writes it into its scratch text as a number.
- Mine: the bundle-refusal checks (including today_scale) are in test 95, since 96-98 are job 10r's numbers.
- Mine: tests 32 / 41 widen their fastball-grade search to grade 1; tests 87 / 91 set the best-strike states aside where the
  pick moved (each still checked against the shared measure by test 84 / 87). Test-only.
- Mine: contract wording in 4.2a and the bundle section, plus a change-log line.

## Guard and tests, fresh on the final engine (run at `0c38eda2`; `app/` identical to `43884116`)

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
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 207)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.1e-16), group 200 (1.1e-16), grade 200 (1.1e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1409 strike calls, 20 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.934 ms, slowest 3.576 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.934 ms, slowest 3.576 ms)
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
     40 REPORT 16996 calls. Close calls that start each setup: S1 480, S2 318, S3 1380, S4 333, S7 226, S9 280. Picked calls that start each setup: S1 173, S2 156, S3 632, S4 176, S7 165, S9 146
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 6055 other close calls checked; picked calls start S1 173, S2 156, S3 632, S4 176, S7 165, S9 146)
     41 REPORT 16960 calls, 7351 with a label (door 962, finishes 328, missed pitch 5319, starts 742). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 107 calls; on 11 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7351 labels, each one fixed sentence (door 962, finishes 328, missed 5319, starts 742); setup 4 start sentence 107, of them third off-speed in a row 11; 7 fixed cases)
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
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 8698 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 5035 (START 4326); changed calls 446, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
ok   73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending (12972 calls, every output but the label equal to START's engine (code_version taken out); labels changed 95 (with "(he's seen this one)" 7), all round 4 setup 4 sentence -> new; unchanged 12877; bases-loaded three-ball and 3-0 / 3-1 states skipped 2455; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 1515)
     74 REPORT row 13 (strike measure): Fastball 66.02% (value 0.3822), Curveball 62.04% (value 0.3908), Changeup 62.60% (value 0.3929); START Changeup|strike, now Fastball|strike; "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes)."
ok   74 read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th): Fastball, strike, no spot (Fastball strike, no spot, one call in the draw; START called the changeup)
ok   75 bases-loaded 3-2 where today's log makes the curveball land most: the curveball is called (81 calls, each the curveball strike (no log: the fastball))
ok   76 first base open at 3-2 and every state outside the best-strike rule (no walk forcing in a run, not 3-0 / 3-1 with pitch-around off): START10M's engine exactly (12 fixed open-first and not-loaded states; 16919 random situations: 13075 equal to START's engine in every field but code_version, 2360 bases-loaded three-ball or 3-0 / 3-1 (not compared), 1484 with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 (not compared))
ok   77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1 (1316 calls (coach zone spot 303, off today 431, shake-off 358), every one the best strike pitch at intent strike; chase spots ignored at 3-2 with the note 670, refused at 3-0 / 3-1 1292)
ok   78 tie: two pitches with exactly equal strike chances; the better value is called (8 ties (higher-valued first and second in the arsenal; normal and decided game): the better value called each time)
     79 REPORT L1-046 strike measure: Fastball 54.21% (HS count table 55.53%), Curveball 48.43% (HS count table 59.07%), Changeup 50.24% (HS count table 55.69%); START Curveball|strike, now Fastball|strike
ok   79 blind-set situation L1-046 (bases loaded, 3-0; FB 5 / CB 6 / CH 5; FB 17 of 30, CB 2 of 8, CH 0 of 1 today): the fastball, strike, no spot (Fastball strike, no spot, one call; 50 seeds; START called the curveball)
ok   80 3-0, grades FB 6 / CB 5 / CH 5, no game log: the fastball is called (32 calls, each the fastball strike, no spot)
ok   81 3-0, grades FB 5 / CB 6 (and with a changeup at 5), no game log: the curveball is called (64 calls, each the curveball strike, no spot)
ok   82 grades equal, curveball 8 of 10 today, fastball 3 of 10: the curveball is called (3-0 and 3-1) (128 calls (grades 5 / 5 and blank), each the curveball strike, no spot)
ok   83 read-through row 13 still calls the fastball under the strike measure (Fastball strike, no spot, on 200 seeds (test 74 is the full check))
ok   84 random 3-0 / 3-1 and bases-loaded three-ball situations with random grades, logs and coach choices: the best strike pitch; elsewhere START exactly (4950 rule states (3-0 2042, 3-1 2077, 3-2 831; bases loaded 2539; coach zone spot 521, off today 733, shake-off 739; not a fastball 2596; rule entry shown 776), each the best strike pitch at intent strike; chase spots refused 477, ignored at 3-2 84; START's engine exactly on 273 pitch-around 3-0 / 3-1 and 1934 other states (212 with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 not compared))
ok   85 exact tie on the strike measure: the HS count table, then the value, then arsenal order (count table decided 4, value 16, arsenal order 4; a bundle without base_pooled refused)
ok   86 at 0-0, 1-0, 1-1, 2-0 and 2-1: no chase call in the draw unless it is the best legal call; every close strike call of START stays with its weight; the pool is START's minus the other chase calls (2065 calls (1009 with random coach choices); 405 lost 1102 chase calls (199 mixed draws became one call); best call a chase call 163 (still mixed with strike calls 3); pitch-around 96 (cut 62), coach chase spot 78 (cut 29); nothing cut and START exactly 1660; chase spots refused at 2-0 20)
ok   87 at 0-1, 0-2, 1-2, 2-2 and 3-0, 3-1, 3-2: START's result exactly, chases included (hand-made 0-2: Curveball|chase_down 1.000, Changeup|chase_down 0.369; 1-2: Curveball|strike 0.042, Curveball|chase_down 1.000, Changeup|chase_down 0.136 (4 seeds each); 3530 random calls at 0-1, 0-2, 1-2, 2-2, 3-0, 3-1, 3-2 equal to START's in every field but code_version (chase calls 1389, mixed draws holding a chase call 1193; chase spots refused 43; best-strike states with a different pick (job 10q's shared measure, not compared) 63))
     88 REPORT (a) 1-1: START Fastball|strike 1.000, Slider|strike 0.917, Slider|chase_down 0.088, Changeup|strike 0.573 -> Fastball|strike 1.000, Slider|strike 0.917, Changeup|strike 0.573; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     88 REPORT (b) 0-0: START Cutter|strike 0.837, Cutter|chase_up 0.921, Cutter|chase_away 1.000 -> Cutter|strike 0.837, Cutter|chase_away 1.000; "Cutter or Cutter (chase away): too close to call, mixing so he can't sit on one."
ok   88 hand-made: at 1-1 a chase call that is not the best leaves the draw and the strike calls stay; at 0-0 the best call, a chase call, stays mixed with the close strike call (2 states: the non-best chase call gone in 300 seeds each, the rest still drawn)
     89 REPORT plain fastball, 0-0, strike chance: 2 of 8: 56.0% -> 47.7% (-8.2; START -4.5); 25 of 30: 56.0% -> 67.8% (+11.8; START +5.7)
ok   89 a plain fastball at 0-0 (report T2's situation): 2 of 8 today moves the strike chance -8.2 points, 25 of 30 +11.8 (2 of 8: 56.0% -> 47.7% (-8.2; START -4.5); 25 of 30: 56.0% -> 67.8% (+11.8; START +5.7))
     90 REPORT strike measure at 2x: L1-046: Fastball 54.21%, Curveball 48.43%, Changeup 50.24%; row 13: Fastball 66.02%, Curveball 62.04%, Changeup 62.60%
ok   90 L1-046 and read-through row 13 still call the fastball at 2x today (Fastball strike, no spot, 100 seeds each (tests 74, 79, 83 are the full checks))
ok   91 random situations: the result equals START's engine with piece 2's size doubled, in every field but code_version (3333 results equal to DOUBLE's (637 the same error on both); 3302 differ from START's, each with today's record; 30 rule states differ from DOUBLE's (job 10q's shared measure; not compared))
     92 REPORT FB 5 / CB 5: both 54.6147% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball; FB 6 / CB 6: both 56.4535% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball; steps {"FB 5 / CB 5 hs_table":32,"FB 6 / CB 6 hs_table":32}; calls {"FB 5 / CB 5 Curveball":32,"FB 6 / CB 6 Curveball":32}
ok   92 3-0, no log: FB 5 / CB 5 and FB 6 / CB 6 give exactly equal measures, and the tie rule decides (64 calls: measures exactly equal each time; FB 5 / CB 5: both 54.6147% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball; FB 6 / CB 6: both 56.4535% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball)
ok   93 3-0, no log: FB 6 / CB 5 calls the fastball (32 calls, each the fastball strike, no spot)
ok   94 3-0, no log: FB 5 / CB 6 calls the curveball (32 calls, each the curveball strike, no spot)
     95 REPORT strike measure, shared numbers: L1-046: Fastball 54.21%, Curveball 48.43%, Changeup 50.24%; row 13: Fastball 66.02%, Curveball 62.04%, Changeup 62.60%
ok   95 equal grades and equal records today give equal measures; L1-046 and row 13 still the fastball; a bundle without a shared number (or today_scale) is refused (384 calls with equal grades and records (tie settled by {"hs_table":384}); L1-046: Fastball 54.21%, Curveball 48.43%, Changeup 50.24%; row 13: Fastball 66.02%, Curveball 62.04%, Changeup 62.60%; refused without strike_rate_shared, grades.g_ball_shared, settings.today_scale)
ALL TESTS PASSED
```

## Could not do
Nothing left undone.
