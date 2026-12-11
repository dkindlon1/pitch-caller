# V1.4 job 10o (round 7, job CH0): REPORT

> Drew, Dec 11, ruling 3, word for word:
> 3. Fewer early chase calls. At 0-0, 1-0, 1-1, 2-0 and 2-1, a chase call enters the draw only when it's the single best call outright, not just "too close to call." Strike calls still mix as now. At 0-1, 0-2, 1-2 and 2-2, nothing changes.

## Answer first

**Built and every check of the job passed.** At 0-0, 1-0, 1-1, 2-0 and 2-1 a chase call now stays in the draw only when it
is the best legal call. Strike calls keep their weights. Nothing changes at any other count. Guard: 0 failures.
`node app/engine_v14_test.js`: ALL TESTS PASSED (tests 1-88), run fresh after the final engine commit. Tests 19 and 20 are
unchanged and pass. All four breakages are caught. Serial equals parallel (17 of 17 part files). Pass rules 1-9 hold.

**Calls changed (pitch, intent or spot), START's engine (job 10n's) vs job 10o's, same bundle, states and seeds:**

| Where | Calls changed | 0-0 | 1-0 | 1-1 | 2-0 | 2-1 | Any other count |
|---|---|---|---|---|---|---|---|
| Read-through (42 rows) | 0 (3 rows lose a chase call from the draw: 14, 27, 34) | - | - | 0 of 3 | - | - | 0 |
| Whole games, World P (plain) | 2,248 of 182,516 | 1,383 | 0 | 865 | 0 | 0 | 0 |
| Whole games, World R (real) | 6,725 of 184,981 | 4,732 | 688 | 1,186 | 0 | 119 | 0 |
| E3 two-fastball games | 3,038 of 203,417 | 2,402 | 194 | 419 | 0 | 23 | 0 |
| 3-0 / 3-1 stream (4,000) | 0 of 4,000 | - | - | - | - | - | 0 |
| Coach-choice stream (2,000 at each of the five counts) | 637 of 9,815 | 218 | 113 | 192 | 35 | 79 | - |

**Chase share (chase calls / all calls at that count), before -> after:**

| Count | World P (plain) | World R (real) | Two-fastball games |
|---|---|---|---|
| 0-0 | 2.1% -> 0.0% (1,038 -> 0) | 6.4% -> 0.0% (3,105 -> 1) | 3.0% -> 0.0% (1,642 -> 0) |
| 1-0 | 0.0% -> 0.0% | 1.9% -> 0.1% (422 -> 22) | 0.5% -> 0.0% (132 -> 8) |
| 1-1 | 4.8% -> 0.0% (844 -> 0) | 6.1% -> 0.1% (1,114 -> 10) | 1.9% -> 0.0% (366 -> 2) |
| 2-0 | 0.0% -> 0.0% | 0.0% -> 0.0% | 0.0% -> 0.0% |
| 2-1 | 0.0% -> 0.0% | 1.0% -> 0.0% (111 -> 0) | 0.2% -> 0.0% (23 -> 0) |
| 0-1 / 0-2 / 1-2 / 2-2 | 13.6% / 96.2% / 78.7% / 30.4%, unchanged | 14.5% / 83.2% / 68.6% / 35.3%, unchanged | 6.8% / 88.9% / 68.3% / 21.9%, unchanged |

The chase calls left at the five counts are the ones where a chase call is the best call outright. **0-1, 0-2, 1-2 and 2-2 are
unchanged** everywhere measured: every result there equals START's in every field but `code_version` (games, test 87, and
the pool check). At 2-0 nothing changes without coach choices, because a chase call is already illegal there unless
pitch-around is in force. 3-0, 3-1 and 3-2 are unchanged too.

Mixed draws that became one call: World P 6,349, World R 11,442, two-fastball games 3,213 (by count in `v14/job10o/games.md`).
Many more draws change without changing the call (World P 12,712 draws changed, 2,248 calls), because the chase call dropped
from the draw was usually a low-weight one.

**Reading E2 (coach choices), coach-choice stream:** of the 637 changed calls, 390 were under pitch-around in force or a coach
chase spot (pitch-around 252, chase spot 169; some had both) and 247 under neither. With only chase calls legal, the draw at
these counts is now the one best chase call. At 2-0 all 35 changes are under pitch-around (a chase spot at 2-0 without
pitch-around is still refused, 185 errors, the same error on both engines).

**Game totals differ from job 10n's** (World P 182,516 calls vs 182,673; World R 184,981 vs 185,286; two-fastball 203,417 vs
203,483). The games are played by START's engine and START is now job 10n's engine. In job 10n they were played by job
10m's engine. Job 10n's rule changed calls at 3-0 / 3-1 and with the bases loaded and three balls. A different pitch has
different outcome chances, so from the first such pitch a game can take another path (another count, another at-bat
length). The seeds, game list and machinery are the same as job 10n's. Only the engine that plays the games changed, so the
number of pitches thrown changes slightly.

## Commits
- `32910b9f`: pass rules and measurement scripts, before any engine change.
- `e222933e`: the rule (contract revision 25), test changes the rule requires, tests 86-88, bench page rebuilt. **This is
  the final engine commit.**
- `2713e228`: `v14/job10o/breakages.js`, committed before it was run.
- `db4d201e`: the measurement outputs, and the guard and test output. (This report was refused by the builder's write
  tool; the loop manager saved it from the builder's returned text and committed it separately.)

The guard and tests below were run fresh at `2713e228`. Its `app/` folder is byte for byte that of `e222933e`.

## Read-through rows changed (`v14/READTHROUGH_job10o.md`, `v14/job10o/readthrough.json`)

No call changed in the 42 rows. Three rows (all at 1-1) lost a chase call that was not the best from the close list. Their
draw and, in two of them, the reason line changed:

| # | Situation | Call (old = new) | Old close list (draw chances) | New close list | Old reason line | New reason line |
|---|---|---|---|---|---|---|
| 14 | 1-1, he just shook off the fastball | Curveball, strike, no spot | Curveball strike 65.4%; Curveball chase down 9.1%; Changeup strike 25.5% | Curveball strike 72.0%; Changeup strike 28.0% | "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one." | "Curveball or Changeup: too close to call, mixing so he can't sit on one." |
| 27 | 1-1, curveball off today | Fastball, strike, no spot | Fastball strike (starts 3) 90.0%; Fastball chase up (starts 1, 3) 3.8%; Changeup strike 6.2%; group `starts` | Fastball strike (starts 3) 93.5%; Changeup strike 6.5%; group `all` | "Fastball, Fastball (chase up) or Changeup: too close to call, mixing so he can't sit on one." | "Fastball or Changeup: too close to call, mixing so he can't sit on one." |
| 34 | 1-1, riding fastball up then 12-6 curve or split | Curveball, strike, spot down (setup) | Fastball strike, Fastball chase up (both outside the pool); Curveball strike (finishes setup 1) 100% | Fastball strike (outside the pool); Curveball strike (finishes setup 1) 100% | "Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishes a setup." | the same |

In row 27 the dropped chase-up was the only close call that started an unused setup (setup 1; setup 3 was already used
against him). With it gone the draw is over all close calls (`among` `all` instead of `starts`). The label is unchanged.
Runner-up unchanged in all three. The read-through checks (a)-(d) all pass: START's side equals job 10n's page; every
changed row is at one of the five counts and lost a non-best chase call; the pool check; hard rules.

## Pass rules (`v14/job10o/PASS_RULES.md`, committed in `32910b9f`, unchanged)

1. Guard 0 failures, ALL TESTS PASSED on the final commit: **holds** (below).
2. Tests 19 / 20 text same as START (13,034 / 7,273 chars) and ok; `app/engine.js` sha256 6ed771bb... and the bundle file
   sha256 c58e9454... unchanged: **holds** (`v14/job10o/checks.txt`).
3. Every change is at one of the five counts, everywhere measured: **holds** (read-through, games, both streams).
4. The new pool is START's minus its chase calls other than the best legal call in every measured state, and nothing else
   changes: **holds** (0 pool-check failures in the read-through, 570,914 game states, 4,000 + 9,815 stream calls).
5. Read-through: changed rows at the five counts with a non-best chase call lost; START's side equals job 10n's: **holds**.
6. Hard rules on every measured call of both engines: **holds** (0 breaks; 365,032 / 369,962 / 406,834 checks in the
   games, 8,000 in the 3-0 / 3-1 stream, 19,630 in the coach-choice stream).
7. Serial equals parallel: **holds** (17 of 17 part files).
8. Each breakage fails at least one test, and the unbroken engine passes: **holds** (below).
9. Nothing else is judged.

A smoke run of `readthrough.js` and `checks.js` was made after the first commit on the unchanged engine (so NEW = START),
to check the scripts. All rows were the same. Check (c) flagged rows 14, 27 and 34, as expected with the rule not yet
built. Its outputs were deleted. No number about the new engine was read before the pass rules were committed.

## Tests

Changed (only where the rule requires it):
- 4: at the five counts a chase call other than the best legal call must not be in the close list. It used to require every
  call within the margin.
- 65, 71, 72, 73, 76, 84: these compare with older engines. They now also skip states where the older engine's close list,
  at one of the five counts, holds a chase call other than the best (the states the rule changes on purpose; new helpers
  `EARLY_COUNTS`, `bestLegal`, `chaseCut`). Skipped: 65: 2,940; 72: 1,466; 73: 1,480; 76: 1,434; 84: 211; 71 skips the
  same kind of states but prints no count. States at the five counts where nothing is cut are still compared in full.
- 13: unchanged, but needs the rebuilt bench page (`node app/engine_v14_bench_build.js`).
- 19, 20: unchanged and pass.

Added:
- 86: 2,400 random situations forced to the five counts (seed 20261223), half with random coach choices. `bi` is recomputed
  from `explain()` values over the legal calls. No chase call in the draw unless it is `bi`. Every START close strike call
  stays, with the same weight and value. The close list equals START's minus the other chase calls. When nothing is cut, the
  whole result equals START's. With only chase calls legal (pitch-around in force without a zone spot, or a chase spot),
  the draw is the one best chase call. Result: 395 states lost 1,111 chase calls; 194 mixed draws became one call.
- 87: hand-made 0-2 and 1-2 states where START mixes chase calls (0-2: Curveball chase down 1.000, Changeup chase down 0.369;
  1-2: Curveball strike 0.042, Curveball chase down 1.000, Changeup chase down 0.136), 4 seeds each, equal to START. Also
  3,593 random calls at 0-1, 0-2, 1-2, 2-2, 3-0, 3-1, 3-2 (seed 20261224, with and without coach choices) equal to START's in
  every field but `code_version`.
- 88: (a) 1-1, Fastball (strike grade 4) / Slider / Changeup: START's close list holds Fastball strike 1.000, Slider strike
  0.917, Slider chase down 0.088, Changeup strike 0.573. Now the Slider chase down is gone, the three strike calls keep
  their weights and the Slider chase down is never drawn in 300 seeds. (b) a 0-0 state where Cutter chase away is the best:
  START has Cutter strike 0.831, Cutter chase up 0.918, Cutter chase away 1.000. Now Cutter strike 0.831 and Cutter chase
  away 1.000, both still drawn.

## Breakages (`v14/job10o/breakages.js`, committed in `2713e228` before it ran; whole test file per breakage)

| Breakage | Caught | Tests that fail (besides 13, see note) |
|---|---|---|
| unbroken engine | passes all 88 | none |
| rule off | yes | 4, 86, 88 |
| rule also at 0-1, 0-2, 1-2, 2-2 | yes | 4, 21, 35, 62, 65, 71, 72, 73, 76, 84, 87 |
| best chase call also left out | yes | 1, 2, 3, 5, 20, 28, 29, 34, 38, 40, 41, 44, 45, 50, 51, 63-66, 71-73, 76, 84, 86, 88 (the engine breaks when every legal call is a chase call: empty draw) |
| strike calls also cut to the best only | yes | 4, 32, 39, 41, 65, 71, 72, 73, 76, 84, 86, 88 |

Note: test 13 fails in every broken run, because the bench page inlines the committed engine text, not the broken copy.
Each breakage also fails at least one test of the rule itself. Full lines in `v14/job10o/breakages.txt`.

## Guard and tests, fresh on the final engine (run at `2713e228`; `app/` identical to `e222933e`)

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
ok   3 Drew's repeat check: 1,000 draws for 20 situations (53 calls checked, alpha per call 1.89e-5, smallest p 3.74e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 215)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 2.2e-16), group 200 (1.1e-16), grade 200 (1.7e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1427 strike calls, 21 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.811 ms, slowest 2.986 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.811 ms, slowest 2.986 ms)
ok   14 reason lines (648 of 2,000 drawn)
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
     19.12 REPORT 3-1, runner on 2nd, 1 out, tie, 7th, home: call Fastball strike; close: Fastball strike 100%; "3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 15 for strikes)."
     19.12 REPORT 3-1, runner on 2nd, 1 out, up 8, 2nd, home: call Fastball strike; close: Fastball strike 100%; "3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 15 for strikes)."
     19.12 REPORT 2-1, runner on 2nd, 2 outs, 6th, tie; 8-hole power 5, 9-hole on deck: call Curveball strike; close: Fastball strike 30%, Curveball strike 39%, Changeup strike 32%; "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
     19.12 REPORT 1-2, nobody on, 0 outs, 3rd, tie; leadoff contact 5: call Curveball chase_down; close: Curveball strike 19%, Curveball chase_down 81%; "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Fastball strike; better_by 0.171 points; "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 5.5% if walked vs 5.4% pitching to him."
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Fastball strike; better_by 0.059 points; "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 18.8% if walked vs 18.7% pitching to him."
     20.4 16902 situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in 106 (33 in decided games); reasons: Loads the bases 30; Two outs, first base open 37; Already 3-0 76; Brings up a weaker hitter 59; Sets up a double play 60; Winning (or tying) run is already on third 4; Already 3-1 1
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (2 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (483 fastball strikes with no setup spot and no start (untagged, rev 17), 180 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 1667, among starters 823; door spots 973, setup spots 562
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 1667, starters 823; door spots 973, setup spots 562)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 251, among starters 917
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 251, starters 917)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (184 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 265, missed pitch 4902, starters 966, all 8278; spot sources null 8747, coach 3040, door 948, pro data 3904, setup 266
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 265, missed 4902, starts 966, all 8278)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 561 untagged (no spot, no "fastball in / up" label), 90 riding (spot up, starts 1), 58 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 498, S2 333, S3 1456, S4 334, S7 239, S9 278. Picked calls that start each setup: S1 178, S2 165, S3 668, S4 167, S7 174, S9 135
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 6186 other close calls checked; picked calls start S1 178, S2 165, S3 668, S4 167, S7 174, S9 135)
     41 REPORT 16960 calls, 7447 with a label (door 1011, finishes 316, missed pitch 5356, starts 764). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 100 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7447 labels, each one fixed sentence (door 1011, finishes 316, missed 5356, starts 764); setup 4 start sentence 100, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 889 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (23 say finishes, 32 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
     48 REPORT slider whiff then fastball foul, 0-2: real bundle: Slider chase_down, group missed, label "Back to the pitch he missed earlier."; p6_whiff = 0: Slider chase_down, group missed, label "Back to the pitch he missed earlier."
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
     51 REPORT 16905 situations: the trigger held in 695; in 18 of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 49, FB+CB 60 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 13 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (921 random group-3 results (pool = the starters only 641, with a better call that starts nothing 280; 3621 draws replayed); 46 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
     64 REPORT 16902 calls: group 3 decided 982, of them the pool keeps a better call that starts nothing 334
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 982, pool keeps a better non-starter 334; 9820 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 378, missed 8899, all 14853, starts with no better non-starter 1269; group 3 keeping a better non-starter 564 (of them 564 differ: call or reason line); bases-loaded three-ball and 3-0 / 3-1 states skipped 4904; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 2940)
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 108; pool keeps a non-starter but no call left out (no group sentence) 175; old sentences kept: several 25, one 141; labels checked 283 (of them the call starts nothing open 185))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (13143 calls, every output but the label equal to START's engine (code_version taken out); labels changed 101 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 13042; bases-loaded three-ball and 3-0 / 3-1 states skipped 2387; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 1466)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 76 times (in group 2 every time), cutter close 85 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 76 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (90 close calls) and so is the two-seam (84); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
     71 REPORT 17028 calls: group 2 decided 5071 (START 4401); group 2's members differ from START's in 1387; calls changed (pitch, intent or spot) 474
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 8774 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 5071 (START 4401); changed calls 474, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
ok   73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending (13007 calls, every output but the label equal to START's engine (code_version taken out); labels changed 95 (with "(he's seen this one)" 7), all round 4 setup 4 sentence -> new; unchanged 12912; bases-loaded three-ball and 3-0 / 3-1 states skipped 2455; states with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 skipped 1480)
     74 REPORT row 13 (strike measure): Fastball 65.68% (value 0.3829), Curveball 63.70% (value 0.3925), Changeup 63.61% (value 0.3945); START Changeup|strike, now Fastball|strike; "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes)."
ok   74 read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th): Fastball, strike, no spot (Fastball strike, no spot, one call in the draw; START called the changeup)
ok   75 bases-loaded 3-2 where today's log makes the curveball land most: the curveball is called (81 calls, each the curveball strike (no log: the fastball))
ok   76 first base open at 3-2 and every state outside the best-strike rule (no walk forcing in a run, not 3-0 / 3-1 with pitch-around off): START10M's engine exactly (12 fixed open-first and not-loaded states; 16919 random situations: 13125 equal to START's engine in every field but code_version, 2360 bases-loaded three-ball or 3-0 / 3-1 (not compared), 1434 with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 (not compared))
ok   77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1 (1316 calls (coach zone spot 303, off today 431, shake-off 358), every one the best strike pitch at intent strike; chase spots ignored at 3-2 with the note 670, refused at 3-0 / 3-1 1292)
ok   78 tie: two pitches with exactly equal strike chances; the better value is called (8 ties (higher-valued first and second in the arsenal; normal and decided game): the better value called each time)
     79 REPORT L1-046 strike measure: Fastball 54.24% (HS count table 55.53%), Curveball 52.76% (HS count table 59.07%), Changeup 52.26% (HS count table 55.69%); START Curveball|strike, now Fastball|strike
ok   79 blind-set situation L1-046 (bases loaded, 3-0; FB 5 / CB 6 / CH 5; FB 17 of 30, CB 2 of 8, CH 0 of 1 today): the fastball, strike, no spot (Fastball strike, no spot, one call; 50 seeds; START called the curveball)
ok   80 3-0, grades FB 6 / CB 5 / CH 5, no game log: the fastball is called (32 calls, each the fastball strike, no spot)
ok   81 3-0, grades FB 5 / CB 6 (and with a changeup at 5), no game log: the curveball is called (64 calls, each the curveball strike, no spot)
ok   82 grades equal, curveball 8 of 10 today, fastball 3 of 10: the curveball is called (3-0 and 3-1) (128 calls (grades 5 / 5 and blank), each the curveball strike, no spot)
ok   83 read-through row 13 still calls the fastball under the strike measure (Fastball strike, no spot, on 200 seeds (test 74 is the full check))
ok   84 random 3-0 / 3-1 and bases-loaded three-ball situations with random grades, logs and coach choices: the best strike pitch; elsewhere START exactly (4950 rule states (3-0 2042, 3-1 2077, 3-2 831; bases loaded 2539; coach zone spot 521, off today 733, shake-off 739; not a fastball 2762; rule entry shown 873), each the best strike pitch at intent strike; chase spots refused 477, ignored at 3-2 84; START's engine exactly on 273 pitch-around 3-0 / 3-1 and 1935 other states (211 with a chase call cut at 0-0, 1-0, 1-1, 2-0, 2-1 not compared))
ok   85 exact tie on the strike measure: the HS count table, then the value, then arsenal order (count table decided 4, value 16, arsenal order 4; a bundle without base_pooled refused)
ok   86 at 0-0, 1-0, 1-1, 2-0 and 2-1: no chase call in the draw unless it is the best legal call; every close strike call of START stays with its weight; the pool is START's minus the other chase calls (2065 calls (1009 with random coach choices); 395 lost 1111 chase calls (194 mixed draws became one call); best call a chase call 162 (still mixed with strike calls 2); pitch-around 96 (cut 68), coach chase spot 78 (cut 32); nothing cut and START exactly 1670; chase spots refused at 2-0 20)
ok   87 at 0-1, 0-2, 1-2, 2-2 and 3-0, 3-1, 3-2: START's result exactly, chases included (hand-made 0-2: Curveball|chase_down 1.000, Changeup|chase_down 0.369; 1-2: Curveball|strike 0.042, Curveball|chase_down 1.000, Changeup|chase_down 0.136 (4 seeds each); 3593 random calls at 0-1, 0-2, 1-2, 2-2, 3-0, 3-1, 3-2 equal to START's in every field but code_version (chase calls 1308, mixed draws holding a chase call 1209; chase spots refused 43))
     88 REPORT (a) 1-1: START Fastball|strike 1.000, Slider|strike 0.917, Slider|chase_down 0.088, Changeup|strike 0.573 -> Fastball|strike 1.000, Slider|strike 0.917, Changeup|strike 0.573; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     88 REPORT (b) 0-0: START Cutter|strike 0.831, Cutter|chase_up 0.918, Cutter|chase_away 1.000 -> Cutter|strike 0.831, Cutter|chase_away 1.000; "Cutter or Cutter (chase away): too close to call, mixing so he can't sit on one."
ok   88 hand-made: at 1-1 a chase call that is not the best leaves the draw and the strike calls stay; at 0-0 the best call, a chase call, stays mixed with the close strike call (2 states: the non-best chase call gone in 300 seeds each, the rest still drawn)
ALL TESTS PASSED
```

## Files changed
- `app/engine_v14.js`: `EARLY_COUNTS`; the close-list filter in `call_v14`; `CODE_VERSION` 'engine_v14 job10o (contract
  rev 25)'; first-line comment revision 25. Revision 25 is the next number (the branch was at 24).
- `app/engine_v14_test.js`: changes and tests 86-88 as listed. `app/engine_v14_bench.html`: rebuilt.
- `docs/SPEC_v14_output_contract.md`: revision 25 (status line; 4.2 step 3a with Drew's ruling quoted; change log).
- `v14/job10o/`: pass rules, scripts, measurement outputs; `v14/READTHROUGH_job10o.md`; this report.
- Not touched: the bundle, `app/engine.js` (V1.3), main, production, Supabase, any tag. No HS data read (this job reads
  only the bundle and job 10e's game shells).

## Fixes I made
- Test 86's first version said "under pitch-around or a chase spot, the draw is the one best chase call". It failed on a
  state with pitch-around plus a coach zone spot, where strike calls are legal (contract 4.1 rule 7) and the strike calls
  mix as they should. I narrowed that one assertion to "only chase calls legal" (pitch-around in force without a zone spot,
  or a coach chase spot). This was a mistake in the new test, not in the engine; no engine change followed. The engine is
  unchanged since its first build.
- After the engine change and before the test edits, the first test run failed 7 tests (4, 65, 71, 72, 73, 76, 84). Each is
  a recomputation or older-engine comparison the rule changes on purpose, handled as listed under Tests.

## Decided by the loop (flagged where it touches a call)
- E1 "the single best call outright" = the best legal call as the engine ranks it now (`bi`; in a decided game, fewest
  runs). On an exact value tie the first in arsenal / intent order is `bi`; only that one is kept. **Touches calls.**
- E2 the ruling applies whatever the coach chose. With pitch-around in force (only chase intents legal) or a coach chase
  spot, the draw at the five counts is the one best chase call. **Touches calls**: 390 of the 637 changed calls in the
  coach-choice stream (pitch-around 252, chase spot 169).
- E3 the filter runs before the draw groups, so a dropped chase call cannot come back through them; the groups work on the
  shorter list. **Touches calls** (for example row 27's group goes from `starts` to `all`).
- E4 no new `why.rules` entry; the left-out chase calls do not appear in `draw.close`.
- Mine: the runner-up is worked out as now, "the best legal call with a different pitch than the call". So it changes
  only when the drawn call's pitch changes (it did not change in any read-through row). **Touches the runner-up field**,
  not the call.
- Mine: with pitch-around in force plus a coach zone spot, only strike calls are legal, so the rule has nothing to drop
  there (the strike calls mix as now). This follows the contract as written (4.1 rule 7).
- Mine: the coach-choice stream uses the test file's own generator and its coach-choice rates (pitch-around 15%, a coach
  spot 20%, half of them chase spots), seed 20261212, keeping situations whose own count is one of the five counts.
- Mine: the contract text goes in 4.2 as a new step 3a, between the weights and the setup groups.
- Mine: the test helper that skips rule-changed states in older-engine comparisons skips only states where the older
  engine's close list holds a non-best chase call at the five counts, not every state at those counts. This keeps the
  comparisons as wide as possible.

## Could not do
The builder's write tool refused this report file; its text was returned to the loop manager, who saved it. Nothing else
left undone.
