# V1.4 job 10r (round 7, step B, job CH0b): REPORT

> Drew, Dec 11, step B, ruling 3, word for word:
> 3. Coach choices are exempt from the early-chase rule. The rule at 0-0, 1-0, 1-1, 2-0 and 2-1 only limits the engine's own chase calls. When the coach picks pitch-around or a chase spot, chase pitches mix as they did before CH0.

## Answer first

**Built. Every check of the job passed.**

At 0-0, 1-0, 1-1, 2-0 and 2-1, job 10o's early-chase filter no longer applies when the coach picked:
- pitch-around, with first base open (pitch-around in force), or
- a chase spot.

In those states the close list is built exactly as before job 10o, so chase pitches mix by their weights again. With no coach choice, and with pitch-around picked but ignored (first base occupied), the rule holds as before. Nothing else changed, and the bundle is unchanged.

- Guard: 0 failures.
- `node app/engine_v14_test.js`: ALL TESTS PASSED (tests 1-98), run fresh on the final commit.
- Tests 19 and 20 are unchanged and pass.
- All three breakages are caught.
- Serial equals parallel (17 of 17 part files).
- Pass rules 1-10 hold.

**Calls changed (pitch, intent or spot), START's engine (job 10q's) against job 10r's, same bundle, states and seeds:**

| Where | Calls changed | 0-0 | 1-0 | 1-1 | 2-0 | 2-1 | Any other count |
|---|---|---|---|---|---|---|---|
| Read-through (42 rows) | 0 of 42 (no field changed in any row) | 0 | 0 | 0 | - | - | 0 |
| Whole games, World P (plain) | 0 of 180,740 | 0 | 0 | 0 | 0 | 0 | 0 |
| Whole games, World R (real) | 0 of 182,792 | 0 | 0 | 0 | 0 | 0 | 0 |
| E3 two-fastball games | 0 of 202,096 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3-0 / 3-1 stream (2,000 each) | 0 of 4,000 | - | - | - | - | - | 0 |
| Bases-loaded stream (3-0 / 3-1 / 3-2, 2,000 each) | 0 of 6,000 | - | - | - | - | - | 0 |
| Coach-choice stream (seed 20261212, 2,000 at each of the five counts) | **376 of 9,815** | 109 | 78 | 94 | 34 | 61 | - |

The games and the 3-0 / 3-1 and bases-loaded streams have no coach choices. The ruling touches none of their states, and nothing changed there: not a call, not a draw, not any field.

The read-through has one exempt row: row 16 (1-0, pitch-around in force). Only one chase call is close there (Fastball chase up, 100%), so there was nothing to cut and nothing changes.

**Coach-choice stream, by coach choice** (`v14/job10r/coachstream.md`). All 376 changed calls are under an exempt coach choice:
- under pitch-around in force: **252** changed, of 892 calls;
- under a coach chase spot: **155** changed, of 829 calls;
- 31 had both (252 + 155 - 376), so these two groups overlap;
- under neither: **0** changed, of 8,203 calls.

Other numbers from the stream:
- 818 results changed in some field (all exempt), and 671 draws became mixed again.
- 1,947 chase calls came back into the close lists of those 818 states.
- The intent of the call never moved between strike and chase: 1,521 chase calls before and after. Under pitch-around or a chase spot only chase calls are legal, so a changed call is another chase call (another pitch or another chase direction).
- On every exempt state the new result equals NOFILTER's (START's engine with the filter line removed) in every field but `code_version`.
- Pitch-around picked but ignored (first base occupied): 9 of 588 calls changed. All 9 also had a coach chase spot, which is exempt on its own; no call changed outside an exempt choice.
- Pitch-around in force plus a coach zone spot: 0 of 104 changed. Only strike calls are legal there (reading C2).
- At 2-0, a chase spot without pitch-around is still refused: 185 errors, the same error on START, NEW and NOFILTER.

**Re-freeze check numbers on the final engine:**
- No chase pitch at 3-0 / 3-1 (pitch-around not in force) or with the bases loaded and three balls, on any measured call. There were 0 hard-rule breaks over: 8,000 calls in the 3-0 / 3-1 stream; 12,000 in the bases-loaded stream (no chase intent and no chase call in the draw); 1,131,256 in the games; 19,630 in the coach-choice stream; 84 in the read-through.
- Row 13 calls Fastball, strike, no spot (read-through check (e)). Tests 74, 79, 83 and 90 (row 13 and L1-046) are ok.
- Every read-through change traces to a Dec 11 ruling: this job changed no read-through row.

**Game totals differ from job 10q's:**

| Games | Job 10r | Job 10q |
|---|---|---|
| World P | 180,740 calls | 180,790 |
| World R | 182,792 | 182,743 |
| Two-fastball | 202,096 | 202,234 |

The games are played by START's engine, which is now job 10q's; in job 10q they were played by job 10p's engine. Job 10q's shared strike measure changed calls at 3-0 / 3-1 and with the bases loaded and three balls, and a different pitch can send a game down another path. Seeds, the game list and the machinery are the same.

## Commits
- `c155991b`: pass rules and measurement scripts, before any engine change.
- `48329fdd`: the exemption (contract revision 28), the test changes it requires, tests 96-98, the bench page rebuilt, the contract. **This is the final engine commit.**
- `3056f084`: `v14/job10r/breakages.js`, committed before it was run.
- `1b5310e7`: the measurement outputs and the pass rule 2 checks.
- `004d7462`: the breakages output.
- `216944a0`: the guard and test output. The builder's write tool refused this report; the loop manager saved it from the builder's text and committed it, with the full test output pasted from `v14/job10r/test_after.txt`.

The guard and tests below were run fresh at `004d7462`. Its `app/` folder is byte for byte that of `48329fdd` (checked with `git diff --quiet`).

## Read-through rows changed (`v14/READTHROUGH_job10r.md`, `v14/job10r/readthrough.json`)

**None.** In all 42 rows the whole result (every field but `code_version`) is the same as START's, so no reason line changed.

Three rows carry a coach choice:
- row 16 (1-0, pitch-around, first base open): exempt;
- rows 26 (0-0) and 27 (1-1): not exempt.

Row 16's close list is the one call Fastball chase up (100%) on both sides. Checks (a)-(e) are all ok, and START's side equals job 10q's page.

## Pass rules (`v14/job10r/PASS_RULES.md`, committed in `c155991b`, unchanged)

1. Guard 0 failures, and ALL TESTS PASSED on the final commit, tests 96-98 included: **holds** (below).
2. Tests 19 / 20 text same as START (13,034 / 7,273 chars) and ok. `app/engine.js` sha256 6ed771bb... and the bundle file sha256 cbe488ab... (own hash 09a3ab6a...) unchanged: **holds** (`v14/job10r/checks.txt`).
3. Every change is in an exempt state, everywhere measured: **holds**. 0 outside, over the read-through, 565,628 game states, both three-ball streams and the coach-choice stream. Errors are the same on all three engines.
4. On every exempt state NEW equals NOFILTER in every field but `code_version`: **holds**. That covers 1,612 exempt calls in the coach-choice stream and row 16. The games and the 3-0 / 3-1 and bases-loaded streams have no exempt states.
5. Read-through: START's side equals job 10q's page, and no row changed: **holds**.
6. Row 13 is Fastball, strike, no spot, and tests 74 / 83 and 79 are ok: **holds**.
7. No chase pitch at 3-0 / 3-1 (pitch-around not in force) or with the bases loaded and three balls, and hard rules on both engines: **holds** (0 breaks; counts above).
8. Serial equals parallel: **holds**. 17 of 17 part files are equal. The parallel run took 96 s for 168 tasks on 22 workers; the serial run took 126 s for 17 tasks.
9. Each breakage fails at least one test, and the unbroken engine passes: **holds** (below).
10. Nothing else is judged.

After the first commit, a smoke run of `checks.js`, `readthrough.js` and `coachstream.js` was made on the unchanged engine (NEW = START) to check the scripts. The coach-choice check (b) failed there, as expected with the exemption not yet built. The smoke outputs were deleted. No number about the new engine was read before the pass rules were committed.

## Tests

Changed (only where the change requires it):
- **Test 4.** The "no chase call other than the best in close at the five counts" part now skips states under an exempt coach choice (new helper `coachExempt`). There, every legal call within the margin must be in close with its weight, as before job 10o.
- **Test 86.** The "only chase calls legal: one best chase call" part becomes the exemption: under an exempt coach choice, the result must equal START10O's (job 10n's engine, before the rule) in every field but `code_version`. All other states are checked as before. The case counts now count the exempt states (pitch-around 96, chase spot 78, two or more chase calls in the draw 89) instead of the old cut counts. Its "best call a chase call" count now also counts exempt states (see "Fixes I made").
- **Test 91 (DOUBLE comparison).** A state under an exempt coach choice whose result differs from DOUBLE's (job 10o's engine, which has the filter) must equal NOFILTER's. It is counted, not compared to DOUBLE; there were 133. Everywhere else the result still equals DOUBLE's exactly.
- **Test 13.** Unchanged; it needs the rebuilt bench page (`node app/engine_v14_bench_build.js`).
- **Tests 19 and 20.** Unchanged, and both pass.
- **Tests 65, 71, 72, 73, 76 and 84** (their `chaseCut` skip from job 10o) were not changed. They skip states where the older engine's close list holds a non-best chase call at the five counts. This now also skips some exempt states that would compare equal. That is narrower but still correct, so the change does not require editing them.

Added. A new helper `start10r(nofilter)` loads START cce4b7ad's engine from `git show` with its sha256 checked; NOFILTER is that text with the filter line removed (found exactly once).
- **Test 96.** 1-0, pitch-around in force, Fastball / Curveball / Changeup with no grades and an empty log. START's close list: Fastball chase up 1.000. Now: Fastball chase up 1.000 and Fastball chase down 0.441, both drawn in 300 seeds. The result equals NOFILTER's in every field but `code_version`, on seed 1 and on 300 seeds.
- **Test 97.** 0-0, coach spot chase away, same arsenal. START: Curveball chase away 1.000 only. Now: Fastball chase away 0.925, Curveball chase away 1.000 and Changeup chase away 0.540. The draw holds two pitches at chase away (Fastball and Curveball, both drawn in 300 seeds). The spot is honored on every seed (intent chase away, spot chase away, source coach), and the result equals NOFILTER's.
- **Test 98.** 2,098 random situations at the five counts (seed 20261226) with no coach choice; one in three has pitch-around picked with first base occupied (reading C1). Each result equals START's exactly. No chase call is in the draw unless it is the best. The close list is NOFILTER's minus its chase calls other than the best: 283 states lost 664 chase calls, 71 of those states with pitch-around ignored.

## Breakages (`v14/job10r/breakages.js`, committed in `3056f084` before it ran; whole test file per breakage)

| Breakage | Caught | Tests that fail (besides 13, see note) |
|---|---|---|
| unbroken engine | passes all | none |
| exemption off | yes | 4, 86, 96, 97 |
| exemption also with no coach choice (always exempt) | yes | 4, 86, 88, 91, 98 |
| exemption also for pitch-around ignored (first base occupied) | yes | 4, 86, 91, 98 |

Test 13 fails in every broken run, because the bench page inlines the committed engine text, not the broken copy. Each breakage also fails at least one test of the change itself. The full lines are in `v14/job10r/breakages.txt`. The "88 tests run" printed there is the number of tests in the file: numbers 52-61 are not used.

## Files changed
- `app/engine_v14.js`: `coachExempt` and the filter condition in `call_v14`; `CODE_VERSION` 'engine_v14 job10r (contract rev 28)'; first-line comment revision 28. Revision 28 is the next number (the branch was at 27).
- `app/engine_v14_test.js`: the changes and tests 96-98 listed above.
- `app/engine_v14_bench.html`: rebuilt.
- `docs/SPEC_v14_output_contract.md`: revision 28 (status line; 4.2 step 3a with Drew's ruling quoted; change log).
- `v14/job10r/`: pass rules, scripts and measurement outputs; also `v14/READTHROUGH_job10r.md` and this report.
- Not touched: the bundle, `app/engine.js` (V1.3), main, production, Supabase, any tag. No HS data read.

## Fixes I made
The first full test run after the change failed one test: test 86's case-count check `best_chase > 20` got 4. The engine was fine; the mistake was in my own test edit: most states whose best call is a chase call are pitch-around states, and my edit sent those into the new exempt branch before the count was taken. I moved the count so exempt states are counted as before (163 now). The threshold is unchanged. The engine is unchanged since its first build.

## Decided by the loop (flagged where it touches a call)
- **C1** (loop manager's reading): pitch-around picked but ignored (first base occupied) is not exempt, so the rule holds there. **Touches calls**: it keeps job 10o's cut in those states (test 98 shows 71 states with a cut).
- **C2** (loop manager's reading): pitch-around plus a coach zone spot leaves only strike calls legal, so there is nothing to exempt (0 of 104 changed in the coach-choice stream). The flag `coachExempt` is set there too, since pitch-around is in force, but with no legal chase call it changes nothing.
- **Mine:** "a chase spot" is read on the coach choices as the engine keeps them after its own rules (`lc.coach`). The engine ignores a chase spot only when a walk forces in a run. That needs three balls, which is never one of the five counts, so this cannot change a call. It is the closest to the existing code: `legal_calls`' own `coach`, `app/engine_v14.js` near line 1196.
- **Mine:** NOFILTER is START's (cce4b7ad) text with the one filter line removed. That line's comment is left in place, so NOFILTER is "the current engine without job 10o's filter", as the prompt says.
- **Mine:** test 86 compares exempt states with START10O (job 10n's engine with job 10p's 2x today size), the engine before CH0. Tests 96-98 and 91 compare with NOFILTER. Both agree on every exempt state measured.
- **Mine:** the coach-choice stream reuses job 10o's generator and seed (20261212) unchanged. The games and the two three-ball streams keep no coach choices, as in jobs 10o-10q.

## Could not do
The builder's write tool refused this report file, so the text was returned to the loop manager, who saved it. Nothing else is left undone.

## Guard and tests, fresh on the final engine (run at `004d7462`; `app/` identical to `48329fdd`)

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
ok   3 Drew's repeat check: 1,000 draws for 20 situations (54 calls checked, alpha per call 1.85e-5, smallest p 6.62e-3)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 207)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.1e-16), group 200 (1.1e-16), grade 200 (1.1e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1409 strike calls, 20 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.705 ms, slowest 4.774 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.705 ms, slowest 4.774 ms)
ok   14 reason lines (709 of 2,000 drawn)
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
     28 REPORT 16947 calls: draw among finishers 1667, among starters 814; door spots 914, setup spots 573
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 1667, starters 814; door spots 914, setup spots 573)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (32 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 261, among starters 907
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 261, starters 907)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (130 draws: the slider every time, labelled "Back to the pitch he missed earlier." (9 with a door spot, labelled with the door sentence; job 10p))
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (100 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (184 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 269, missed pitch 4924, starters 939, all 8279; spot sources null 8665, coach 3040, door 919, pro data 4024, setup 257
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 269, missed 4924, starts 939, all 8279)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 561 untagged (no spot, no "fastball in / up" label), 90 riding (spot up, starts 1), 58 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 491, S2 318, S3 1405, S4 336, S7 226, S9 280. Picked calls that start each setup: S1 170, S2 156, S3 632, S4 175, S7 165, S9 146
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 7328 other close calls checked; picked calls start S1 170, S2 156, S3 632, S4 175, S7 165, S9 146)
     41 REPORT 16960 calls, 7435 with a label (door 962, finishes 335, missed pitch 5396, starts 742). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 107 calls; on 11 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7435 labels, each one fixed sentence (door 962, finishes 335, missed 5396, starts 742); setup 4 start sentence 107, of them third off-speed in a row 11; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 936 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (23 say finishes, 34 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
     48 REPORT slider whiff then fastball foul, 0-2: real bundle: Slider chase_down, group missed, label "Back to the pitch he missed earlier."; p6_whiff = 0: Slider chase_down, group missed, label "Back to the pitch he missed earlier."
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
     51 REPORT 16905 situations: the trigger held in 695; in 12 of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 49, FB+CB 60 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 15 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (891 random group-3 results (pool = the starters only 621, with a better call that starts nothing 270; 3591 draws replayed); 46 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
     64 REPORT 16902 calls: group 3 decided 950, of them the pool keeps a better call that starts nothing 324
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 950, pool keeps a better non-starter 324; 9500 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 380, missed 8761, all 15031, starts with no better non-starter 1219; group 3 keeping a better non-starter 524 (of them 524 differ: call or reason line); bases-loaded three-ball and 3-0 / 3-1 states skipped 4904; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 2988)
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 105; pool keeps a non-starter but no call left out (no group sentence) 190; old sentences kept: several 32, one 130; labels checked 295 (of them the call starts nothing open 197))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (13101 calls, every output but the label equal to START's engine (code_version taken out); labels changed 100 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 13001; bases-loaded three-ball and 3-0 / 3-1 states skipped 2387; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 1508)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 76 times (in group 2 every time), cutter close 85 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 76 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (91 close calls) and so is the two-seam (84); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
     71 REPORT 17028 calls: group 2 decided 5126 (START 4326); group 2's members differ from START's in 1300; calls changed (pitch, intent or spot) 446
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 9124 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 5126 (START 4326); changed calls 446, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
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
ok   86 at 0-0, 1-0, 1-1, 2-0 and 2-1: no chase call in the draw unless it is the best legal call; every close strike call of START stays with its weight; the pool is START's minus the other chase calls; under an exempt coach choice (pitch-around in force, a chase spot) START's result exactly (2065 calls (1009 with random coach choices); 316 lost 835 chase calls (128 mixed draws became one call); best call a chase call 163 (still mixed with strike calls 74); exempt coach choice 167 (pitch-around in force 96, coach chase spot 78; two or more chase calls in the draw 89), START exactly; nothing cut and START exactly 1582; chase spots refused at 2-0 20)
ok   87 at 0-1, 0-2, 1-2, 2-2 and 3-0, 3-1, 3-2: START's result exactly, chases included (hand-made 0-2: Curveball|chase_down 1.000, Changeup|chase_down 0.369; 1-2: Curveball|strike 0.042, Curveball|chase_down 1.000, Changeup|chase_down 0.136 (4 seeds each); 3530 random calls at 0-1, 0-2, 1-2, 2-2, 3-0, 3-1, 3-2 equal to START's in every field but code_version (chase calls 1389, mixed draws holding a chase call 1193; chase spots refused 43; best-strike states with a different pick (job 10q's shared measure, not compared) 63))
     88 REPORT (a) 1-1: START Fastball|strike 1.000, Slider|strike 0.917, Slider|chase_down 0.088, Changeup|strike 0.573 -> Fastball|strike 1.000, Slider|strike 0.917, Changeup|strike 0.573; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     88 REPORT (b) 0-0: START Cutter|strike 0.837, Cutter|chase_up 0.921, Cutter|chase_away 1.000 -> Cutter|strike 0.837, Cutter|chase_away 1.000; "Cutter or Cutter (chase away): too close to call, mixing so he can't sit on one."
ok   88 hand-made: at 1-1 a chase call that is not the best leaves the draw and the strike calls stay; at 0-0 the best call, a chase call, stays mixed with the close strike call (2 states: the non-best chase call gone in 300 seeds each, the rest still drawn)
     89 REPORT plain fastball, 0-0, strike chance: 2 of 8: 56.0% -> 47.7% (-8.2; START -4.5); 25 of 30: 56.0% -> 67.8% (+11.8; START +5.7)
ok   89 a plain fastball at 0-0 (report T2's situation): 2 of 8 today moves the strike chance -8.2 points, 25 of 30 +11.8 (2 of 8: 56.0% -> 47.7% (-8.2; START -4.5); 25 of 30: 56.0% -> 67.8% (+11.8; START +5.7))
     90 REPORT strike measure at 2x: L1-046: Fastball 54.21%, Curveball 48.43%, Changeup 50.24%; row 13: Fastball 66.02%, Curveball 62.04%, Changeup 62.60%
ok   90 L1-046 and read-through row 13 still call the fastball at 2x today (Fastball strike, no spot, 100 seeds each (tests 74, 79, 83 are the full checks))
ok   91 random situations: the result equals START's engine with piece 2's size doubled, in every field but code_version (3200 results equal to DOUBLE's (637 the same error on both); 3170 differ from START's, each with today's record; 30 rule states differ from DOUBLE's (job 10q's shared measure; not compared); 133 exempt coach choices differ from DOUBLE's (job 10r; equal to NOFILTER's))
     92 REPORT FB 5 / CB 5: both 54.6147% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball; FB 6 / CB 6: both 56.4535% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball; steps {"FB 5 / CB 5 hs_table":32,"FB 6 / CB 6 hs_table":32}; calls {"FB 5 / CB 5 Curveball":32,"FB 6 / CB 6 Curveball":32}
ok   92 3-0, no log: FB 5 / CB 5 and FB 6 / CB 6 give exactly equal measures, and the tie rule decides (64 calls: measures exactly equal each time; FB 5 / CB 5: both 54.6147% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball; FB 6 / CB 6: both 56.4535% (===), count table FB 55.53% / CB 59.07%, settled by hs_table, called Curveball)
ok   93 3-0, no log: FB 6 / CB 5 calls the fastball (32 calls, each the fastball strike, no spot)
ok   94 3-0, no log: FB 5 / CB 6 calls the curveball (32 calls, each the curveball strike, no spot)
     95 REPORT strike measure, shared numbers: L1-046: Fastball 54.21%, Curveball 48.43%, Changeup 50.24%; row 13: Fastball 66.02%, Curveball 62.04%, Changeup 62.60%
ok   95 equal grades and equal records today give equal measures; L1-046 and row 13 still the fastball; a bundle without a shared number (or today_scale) is refused (384 calls with equal grades and records (tie settled by {"hs_table":384}); L1-046: Fastball 54.21%, Curveball 48.43%, Changeup 50.24%; row 13: Fastball 66.02%, Curveball 62.04%, Changeup 62.60%; refused without strike_rate_shared, grades.g_ball_shared, settings.today_scale)
     96 REPORT 1-0, pitch-around: START Fastball|chase_up 1.000 -> Fastball|chase_up 1.000, Fastball|chase_down 0.441; drawn in 300 seeds: Fastball|chase_up, Fastball|chase_down; "Pitching around: chase pitches only. Fastball (chase up) or Fastball (chase down): too close to call, mixing so he can't sit on one."
ok   96 pitch-around in force at 1-0: chase calls mix again; the close list and the draw equal NOFILTER's (2 chase calls in the draw, equal to NOFILTER's; 2 calls drawn in 300 seeds)
     97 REPORT 0-0, coach spot chase away: START Curveball|chase_away 1.000 -> Fastball|chase_away 0.925, Curveball|chase_away 1.000, Changeup|chase_away 0.540; pitches drawn in 300 seeds: Fastball, Curveball; "Fastball (chase away) or Curveball (chase away): too close to call, mixing so he can't sit on one. Mixing among the close calls that start a setup and the ones better than at least one of them."
ok   97 a coach chase spot at 0-0 is honored with the normal mix (two or more pitches with that intent), equal to NOFILTER's (spot honored in 300 seeds; 2 pitches at chase away in the draw, 2 drawn; equal to NOFILTER's)
ok   98 no coach choice (or pitch-around ignored, first base occupied) at the five counts: job 10o's rule still holds; START's result exactly (2098 calls (700 with pitch-around ignored, first base occupied), START's exactly; 283 states where the rule left out 664 chase calls of NOFILTER's close list (71 with pitch-around ignored); best call a chase call 4)
ALL TESTS PASSED
```
