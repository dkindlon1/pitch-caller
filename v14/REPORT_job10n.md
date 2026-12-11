# V1.4 job 10n (round 7, job S30): REPORT

## Answer first

**L1-046 now calls the fastball: Fastball, strike, no spot.** The draw holds that one call (`among` `best_strike`, 100%).
Reason line: "Bases loaded, 3-0: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing
today, 17 of 30 for strikes)." On START it called the **curveball** (same `best_strike` draw, reason line "... Curveball:
the pitch most likely to land for a strike (landing today, 2 of 8 for strikes).").

> Drew, Dec 11, ruling 1 (as quoted in the contract, revision 24): at 3-0 and 3-1, and when a walk forces in a run, the
> call is the pitcher's best strike pitch. L1-046 (bases loaded, 3-0, grades FB 5 / CB 6) should call the fastball.

| L1-046 | Strike grade | Today | Strike measure (new) | START's strike chance (HS count table, grade, today) | HS count table strike chance |
|---|---|---|---|---|---|
| Fastball | 5 | 17 of 30 | **54.24%** | 55.03% | 55.53% |
| Curveball | 6 | 2 of 8 | 52.76% | **57.61%** | 59.07% |
| Changeup | 5 | 0 of 1 | 52.26% | 53.13% | 55.69% |

Why START picked the curveball: it measured on the HS count table by kind, where the 3-0 curveball's ball chance (40.5%) is
3.3 points below the fastball's (43.8%). That lead outweighed today's results.

Why the fastball wins now: step 1 of the measure (the pooled 3-0 row, `base_pooled`) is **the same for every pitch**. So the
order comes **only from the strike grade term plus today's results (piece 2)**. On the ball log-odds, those two add
FB +0.0684 (grade +0.0349, today +0.0336), CB +0.2488 (grade -0.0430, today +0.2918), CH +0.2111 (grade +0.0466, today
+0.1645). The fastball's ball chance rises least, so it is the best strike pitch. This matches the loop manager's
hand-check (about +0.069 / +0.249 / +0.211). The engine's `explain()` measure equals my own code bit for bit.

A consequence to note: with no strike grade and an empty log, every pitch's measure is exactly the pooled row, so the
measure ties and the **HS count table decides** (the tie order). Example: test 85(a).

**Every check of the job passed.** Guard: 0 failures. `node app/engine_v14_test.js`: ALL TESTS PASSED (tests 1-85), run
fresh at the final commit. Tests 19 and 20 are unchanged and pass. All five breakages are caught. Serial equals parallel
(17 of 17 part files). Pass rules 1-10 hold.

**Calls changed (pitch, intent or spot), START's engine vs job 10n's, same bundle, states and seeds:**

| Where | Calls changed | Rule states | Rule-state calls changed by count (3-0 / 3-1 / 3-2 BL3) | New call not a fastball (START) |
|---|---|---|---|---|
| Read-through (42 rows) | 4 (rows 19, 20, 31, 32) | 9 | 2 / 2 / 0 (row 13 was already the fastball) | 3 of 9 (rows 5, 7, 20) |
| Whole games, World P (plain) | 2,817 of 182,673 | 8,845 | 1,161 of 3,222 / 1,656 of 5,623 / - | 4,704 (5,014) |
| Whole games, World R (real) | 3,864 of 185,286 | 10,447 | 1,505 of 3,580 / 2,161 of 6,220 / 198 of 647 | 5,746 (6,485) |
| 3-0 / 3-1 stream (4,000) | 1,088 of 4,000 | 4,000 | 613 of 2,000 / 475 of 2,000 / - | 2,164 (2,078) |
| E3 two-fastball games | 5,404 of 203,483 | 11,083 | 1,889 of 3,976 / 3,337 of 6,736 / 178 of 371 | 7,135 (5,677) |
| Bases-loaded stream (6,000) | 1,115 of 6,000 | 6,000 | 239 / 315 / 561, each of 2,000 | 3,372 (3,107) |

"Rule state" = 3-0 or 3-1 with pitch-around not in force, or bases loaded with three balls. "Not a fastball" counts every
pitch not in the HS fastball group (sinker and cutter count as fastballs). Every changed call, and every other changed
output field, is in a rule state, everywhere measured. In every rule state the new call is the best strike pitch
(recomputed independently from the bundle), intent strike, no chase, and no spot unless the coach picked a zone spot. In
3-0 / 3-1 states the draw now always becomes the one `best_strike` call, so many results change in the draw field even
where the call stays the same. The pitch mix is in `v14/job10n/games.md`, `threeball.md` and `blstream.md`. Drew's point
holds: the curveball, slider or changeup is still called when it is the pitcher's best strike pitch (for example
read-through rows 5, 7 and 20, and about half of all rule-state calls).

**Row 13 (3-2, bases loaded, 2 outs, tie, 7th): unchanged, Fastball, strike, no spot**, with the same reason line as job
10m ("... Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes)."). Strike measure:
Fastball 65.68%, Curveball 63.70%, Changeup 63.61%.

## Commits
- `12a5e7ba`: pass rules and measurement scripts, before any bundle or engine change; L1-046 on START (report only);
  `pooled.py`; `fit_A`'s count mix factored out (`count_mix`, numbers unchanged); build.py, test_bundle.py and SOURCES.md
  for `base_pooled`.
- `fb5e1bd0`: the rule (contract revision 24); bundle with `base_pooled` only (own hash 505f1228); fixtures rehashed;
  bench page rebuilt; test changes the rule requires; tests 79-85. **This is the final engine commit.**
- `6eac2962`: `v14/job10n/breakages.js`, committed before it was run.
- The report commit: this report, the measurement outputs, and the guard and test output.

The guard and tests below were run fresh at `6eac2962`. Its engine, tests, bench page and bundle are byte for byte those of
`fb5e1bd0`.

## Read-through rows changed (`v14/READTHROUGH_job10n.md`, `v14/job10n/readthrough.json`)

The calls changed in 4 rows (19, 20, 31, 32). Another 4 rows (4, 5, 6, 7) keep the call, but their draw and reason line
change to the one best-strike call. Row 13 is unchanged. All 8 changed rows are 3-0 / 3-1 rule states. Measure columns give
the strike measure (and the HS count table's strike chance).

| # | Situation | Old call (START) | New call | Old reason line | New reason line | Strike measure (HS count table) |
|---|---|---|---|---|---|---|
| 4 | 3-0, fastball landing | Fastball, strike, no spot (draw FB 80.1% / CB 19.9%) | Fastball, strike, no spot (one call) | "Fastball or Curveball: too close to call, mixing so he can't sit on one." | "3-0: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 10 of 15 for strikes)." | FB 57.71% (55.53), CB 52.13% (59.07), CH 51.52% (55.69) |
| 5 | 3-0, breaking ball landing better today | Slider, strike, no spot | Slider, strike, no spot | "Slider: best pitch here (landing today, 8 of 10 for strikes)." | "3-0: throw a strike. Slider: the pitch most likely to land for a strike (landing today, 8 of 10 for strikes)." | FB 51.33%, SL 58.50%, CH 53.94% |
| 6 | 3-1, fastball landing | Fastball, strike, no spot | Fastball, strike, no spot | "Fastball: best pitch here (landing today, 11 of 16 for strikes)." | "3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 11 of 16 for strikes)." | FB 63.19%, CB 57.03%, CH 56.38% |
| 7 | 3-1, breaking ball landing better today | Slider, strike, no spot | Slider, strike, no spot | "Slider: best pitch here (landing today, 9 of 10 for strikes)." | "3-1: throw a strike. Slider: the pitch most likely to land for a strike (landing today, 9 of 10 for strikes)." | FB 55.98%, SL 66.01%, CH 57.77% |
| 19 | 3-1, tie game in the 7th | **Curveball**, strike, no spot (FB 32.4 / CB 43.7 / CH 23.8%) | **Fastball**, strike, no spot | "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one." | "3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 10 of 18 for strikes)." | FB 60.73% (60.58), CB 59.12% (61.32), CH 57.77% (61.53) |
| 20 | The same 3-1, up 8 in the 2nd | **Curveball**, strike, no spot (FB 12.5 / CB 64.2 / CH 23.3%) | **Changeup**, strike, no spot | "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one." | "3-1: throw a strike. Changeup: the pitch most likely to land for a strike (landing today, 3 of 5 for strikes)." | FB 59.76%, CB 59.12%, CH 60.13% |
| 31 | Walk spot: tie, runner on third, bottom 7th (3-0) | **Changeup**, strike, no spot (finishes setup 3) | **Fastball**, strike, no spot | "3-0: throw a strike. Changeup: best pitch here (landing today, 2 of 4 for strikes). Of the close calls, this one finishes a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here." | "3-0: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 17 for strikes)." | FB 55.34%, CB 53.16%, CH 53.94% |
| 32 | Walk spot: up 1, second and third, bottom 7th (3-0) | **Curveball**, strike, no spot (FB 26.2 / CB 33.4 / CH 40.4%) | **Fastball**, strike, no spot | "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here." | "3-0: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 17 for strikes)." | FB 55.34%, CB 54.08%, CH 52.80% |

Rows 19 and 20 are the same 3-1 situation in two game states. Their logs differ (row 20's changeup is 3 of 5 today), so
the best strike pitch differs. In rows 31 and 32 only the call, the draw and the reason line change; the walk option field is
unchanged. The read-through script's checks (a)-(e) all pass: START's
side equals job 10m's page; row 13 is Fastball, strike, no spot; every change is in a rule state; every rule-state row
calls the recomputed best strike pitch; hard rules hold.

## Pass rules (`v14/job10n/PASS_RULES.md`, committed in `12a5e7ba`, unchanged)

1. Guard 0 failures, ALL TESTS PASSED on the final commit: **holds** (below).
2. Tests 19 / 20 text same as START (13,034 / 7,273 chars) and ok; `app/engine.js` sha256 6ed771bb... unchanged; bundle
   only `base_pooled` added, every other field canonical-equal; `fit_A` unchanged; START's engine gives the same output on
   both bundles (42 of 42 read-through rows, 2,000 of 2,000 random situations): **holds** (`v14/job10n/checks.txt`).
3. Every change is in a rule state, everywhere measured: **holds** (read-through, games, both streams).
4. The rule holds in every rule state measured (intent strike, the recomputed best strike pitch, one-call `best_strike`
   draw, no spot unless a coach zone spot): **holds**.
5. Read-through: row 13 Fastball, strike, no spot; changed rows are rule states; START's side equals job 10m's new side:
   **holds**.
6. L1-046 calls Fastball, strike, no spot: **holds** (test 79, `v14/job10n/l1046.json`).
7. Hard rules on every measured call of both engines: **holds** (0 breaks; for example 365,346 / 370,572 / 406,966 checks in
   the games).
8. Serial equals parallel: **holds** (17 of 17 part files).
9. Each breakage fails at least one test, and the unbroken engine passes: **holds** (below).
10. Nothing else is judged.

## Tests

Changed (only where the rule requires it):
- Helper `drawPool` (used by tests 2, 3, 4, 11, 14, 38, 64, 71) now takes the situation and the coach choices. In a 3-0 /
  3-1 state without pitch-around it returns the one best-strike call, because the rule now makes the draw a single call
  there. Callers pass `s` and the coach. New helper `bestStrikeState(s, coach)`.
- 65, 72, 73 and 71's START comparison: these compare with older engines, so they now skip 3-0 / 3-1 states as well as
  bases-loaded three-ball states. Wording: "bases-loaded three-ball and 3-0 / 3-1 states skipped".
- 70: `explain()` now carries `strike_measure` and `strike_measure_chances`. Those fields are taken out before the
  comparison with START (piece 4 itself is unchanged).
- 74, 75, 77: "best strike pitch" is now the strike measure (new helpers `measure10n` and `bestStrike10n`; `start10n()` loads
  START's engine from `git show 8c79297a`, sha-checked). Test 74 reports the measure.
- 76: retitled to "every state outside the best-strike rule". Its fixed states are now only 3-2 (3-0 / 3-1 with first base
  open are rule states now). The random part skips rule states.
- 8: unchanged, but its fixtures were re-made (`python -m v14.bundle.fixtures_job3`): only `bundle_hash` changed, and every
  case is identical.
- 13: unchanged, but needs the rebuilt bench page (`node app/engine_v14_bench_build.js`).
- 19, 20, 78: unchanged and pass.

Added (Drew's list first):
- 79 L1-046 in full (seed 2758583926): Fastball, strike, no spot, one call, the exact reason line, on 50 more seeds as well.
  START calls the curveball. The measures equal my own code.
- 80 3-0, FB 6 / CB 5 / CH 5, no log: the fastball (32 states).
- 81 3-0, FB 5 / CB 6, with and without CH 5, no log: the curveball (64 states).
- 82 equal grades (5 / 5 and blank), CB 8 of 10, FB 3 of 10: the curveball at 3-0 and 3-1 (128 states).
- 83 row 13 still the fastball under the measure (200 seeds; test 74 is the full check).
- 84 9,000 random draws, forced to 3-0 / 3-1, bases-loaded three balls, or left as drawn, with random coach choices:
  4,950 rule states, each the best strike pitch at intent strike. A coach zone spot is kept, and no chase call is legal.
  The rule entry lists the strike calls valued above the pick. A chase spot is refused at 3-0 / 3-1 and ignored at
  bases-loaded 3-2. Pitch-around 3-0 / 3-1 (273) and other states (2,146) equal START's engine exactly.
- 85 exact ties: the HS count table decides (4 cases), then the value (16), then arsenal order (4). A bundle without
  `base_pooled` is refused.

## Breakages (`v14/job10n/breakages.js`, committed in `6eac2962` before it ran; whole test file per breakage)

| Breakage | Caught | Tests that fail (besides 13, see note) |
|---|---|---|
| unbroken engine | passes all 85 | none |
| rule off at 3-0 / 3-1 (`bsRule = lc.wfr`) | yes | 2, 3, 4, 11, 14, 38, 64 and more (draw not `best_strike`) |
| measure on `base[cnt][kind]` | yes | 77, 79 (calls the curveball), 80, 84 |
| grade left out | yes | 32, 41, 77, 79, 80, ... |
| today left out | yes | 75, 77, 79, 82, 84 |
| tie straight to value | yes | 84 |

Note: test 13 fails in every broken run, because the bench page inlines the committed engine text, not the broken copy.
Each breakage also fails at least one test of the rule itself, listed above. Full lines are in
`v14/job10n/breakages.txt`.

## Guard and tests, fresh on the final engine (run at `6eac2962`; engine identical to `fb5e1bd0`)

`python tests_guard_2026.py` (`v14/job10n/guard_after.txt`):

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

`node app/engine_v14_test.js` (`v14/job10n/test_after.txt`):

```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (52 calls checked, alpha per call 1.92e-5, smallest p 1.39e-1)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 215)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 2.2e-16), group 200 (1.1e-16), grade 200 (1.7e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1406 strike calls, 21 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.691 ms, slowest 2.492 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.691 ms, slowest 2.492 ms)
ok   14 reason lines (753 of 2,000 drawn)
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
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (453 fastball strikes with no setup spot and no start (untagged, rev 17), 157 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 1699, among starters 829; door spots 951, setup spots 555
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 1699, starters 829; door spots 951, setup spots 555)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 255, among starters 942
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 255, starters 942)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 269, missed pitch 5000, starters 990, all 8152; spot sources null 8599, coach 3040, door 909, pro data 4094, setup 263
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 269, missed 5000, starts 990, all 8152)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 661, S2 333, S3 1598, S4 349, S7 239, S9 278. Picked calls that start each setup: S1 188, S2 164, S3 662, S4 168, S7 174, S9 124
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9107 other close calls checked; picked calls start S1 188, S2 164, S3 662, S4 168, S7 174, S9 124)
     41 REPORT 16960 calls, 7507 with a label (door 977, finishes 321, missed pitch 5449, starts 760). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 102 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7507 labels, each one fixed sentence (door 977, finishes 321, missed 5449, starts 760); setup 4 start sentence 102, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 929 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (22 say finishes, 33 say starts))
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
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 426, missed 10186, all 16243, starts with no better non-starter 1324; group 3 keeping a better non-starter 724 (of them 724 differ: call or reason line); bases-loaded three-ball and 3-0 / 3-1 states skipped 4904)
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 129; pool keeps a non-starter but no call left out (no group sentence) 195; old sentences kept: several 25, one 136; labels checked 324 (of them the call starts nothing open 205))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (14609 calls, every output but the label equal to START's engine (code_version taken out); labels changed 103 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 14506; bases-loaded three-ball and 3-0 / 3-1 states skipped 2387)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 83 times (in group 2 every time), cutter close 100 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 83 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (107 close calls) and so is the two-seam (97); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
     71 REPORT 17028 calls: group 2 decided 5185 (START 5038); group 2's members differ from START's in 1664; calls changed (pitch, intent or spot) 627
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 9854 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 5185 (START 5038); changed calls 627, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
ok   73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending (14487 calls, every output but the label equal to START's engine (code_version taken out); labels changed 100 (with "(he's seen this one)" 7), all round 4 setup 4 sentence -> new; unchanged 14387; bases-loaded three-ball and 3-0 / 3-1 states skipped 2455)
     74 REPORT row 13 (strike measure): Fastball 65.68% (value 0.3829), Curveball 63.70% (value 0.3925), Changeup 63.61% (value 0.3945); START Changeup|strike, now Fastball|strike; "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes)."
ok   74 read-through row 13 (3-2, bases loaded, 2 outs, tie, 7th): Fastball, strike, no spot (Fastball strike, no spot, one call in the draw; START called the changeup)
ok   75 bases-loaded 3-2 where today's log makes the curveball land most: the curveball is called (81 calls, each the curveball strike (no log: the fastball))
ok   76 first base open at 3-2 and every state outside the best-strike rule (no walk forcing in a run, not 3-0 / 3-1 with pitch-around off): START10M's engine exactly (12 fixed open-first and not-loaded states; 16919 random situations: 14559 equal to START's engine in every field but code_version, 2360 bases-loaded three-ball or 3-0 / 3-1 (not compared))
ok   77 never a chase pitch when a walk forces in a run: random coach choices; the best strike pitch; a chase spot ignored at 3-2, refused at 3-0 / 3-1 (1316 calls (coach zone spot 303, off today 431, shake-off 358), every one the best strike pitch at intent strike; chase spots ignored at 3-2 with the note 670, refused at 3-0 / 3-1 1292)
ok   78 tie: two pitches with exactly equal strike chances; the better value is called (8 ties (higher-valued first and second in the arsenal; normal and decided game): the better value called each time)
     79 REPORT L1-046 strike measure: Fastball 54.24% (HS count table 55.53%), Curveball 52.76% (HS count table 59.07%), Changeup 52.26% (HS count table 55.69%); START Curveball|strike, now Fastball|strike
ok   79 blind-set situation L1-046 (bases loaded, 3-0; FB 5 / CB 6 / CH 5; FB 17 of 30, CB 2 of 8, CH 0 of 1 today): the fastball, strike, no spot (Fastball strike, no spot, one call; 50 seeds; START called the curveball)
ok   80 3-0, grades FB 6 / CB 5 / CH 5, no game log: the fastball is called (32 calls, each the fastball strike, no spot)
ok   81 3-0, grades FB 5 / CB 6 (and with a changeup at 5), no game log: the curveball is called (64 calls, each the curveball strike, no spot)
ok   82 grades equal, curveball 8 of 10 today, fastball 3 of 10: the curveball is called (3-0 and 3-1) (128 calls (grades 5 / 5 and blank), each the curveball strike, no spot)
ok   83 read-through row 13 still calls the fastball under the strike measure (Fastball strike, no spot, on 200 seeds (test 74 is the full check))
ok   84 random 3-0 / 3-1 and bases-loaded three-ball situations with random grades, logs and coach choices: the best strike pitch; elsewhere START exactly (4950 rule states (3-0 2042, 3-1 2077, 3-2 831; bases loaded 2539; coach zone spot 521, off today 733, shake-off 739; not a fastball 2762; rule entry shown 873), each the best strike pitch at intent strike; chase spots refused 477, ignored at 3-2 84; START's engine exactly on 273 pitch-around 3-0 / 3-1 and 2146 other states)
ok   85 exact tie on the strike measure: the HS count table, then the value, then arsenal order (count table decided 4, value 16, arsenal order 4; a bundle without base_pooled refused)
ALL TESTS PASSED
```

## Files changed
- `app/engine_v14.js`: `strike_measure`; the rule state (`bsRule`) at 3-0 / 3-1 without pitch-around and when a walk
  forces in a run; the tie order; the `best_strike_3_0_3_1` rule entry; the reason line; `explain()` fields; `load_bundle`
  refuses a missing or incomplete `base_pooled`; `CODE_VERSION` 'engine_v14 job10n (contract rev 24)'.
- `app/engine_v14_bundle.json`: `base_pooled` added (own hash 505f1228); nothing else changed.
- `app/engine_v14_test.js`: changes and tests 79-85 as listed.
- `app/engine_v14_bench.html`: rebuilt. `app/fixtures/engine_v14_chances.json`: `bundle_hash` only.
- `docs/SPEC_v14_output_contract.md`: revision 24 (4.1 rules 8-9, 4.2a, section 5 `base_pooled`, 6.1, change log; Drew's
  ruling quoted).
- `v14/job1/run.py` (`count_cells` / `count_mix` factored out of `fit_A`, numbers unchanged), `v14/bundle/build.py`,
  `v14/bundle/test_bundle.py`, `v14/bundle/SOURCES.md`.
- `v14/job10n/`: pass rules, scripts, `pooled.py` / `pooled.json`, measurement outputs; `v14/READTHROUGH_job10n.md`; this
  report.
- Not touched: `app/engine.js` (V1.3), main, production, Supabase, any tag. HS data 2022-2023 only (1,863,724 rows: 2022
  923,681, 2023 940,043; guard checked every row).

## Fixes I made
- None to the rule after the first full test run. The first run (engine changed, tests not yet edited) failed 10 tests,
  each one a test that compared against the old rule or the old hash (3, 8, 13, 65, 70, 71, 72, 73, 76, 77). Each was
  changed as listed under Tests, or fixed by re-making the fixtures and the bench page. Tests 79-85 passed on their first
  run.

## Decided by the loop (flagged where it touches a call)
- D1 the pooled table is `fit_A`'s count mix (the same code, factored out as `count_mix`), added to the bundle as
  `base_pooled`. **Touches calls.**
- D2 only the strike grade and today's results enter the measure (no history, no hitter, no confidence grade, no pieces 4 /
  6, no setups). **Touches calls.**
- D3 "today's results" is piece 2 exactly as the engine computes it (blended toward the kind's average strike rate,
  shake-offs counted as now). **Touches calls.**
- D4 no grade means no change. **Touches calls.**
- D5 the tie order: count table, then value, then arsenal order. **Touches calls**, notably with no grade and an empty log,
  where every measure ties and the HS count table decides (mine to flag: this is how a blank pitcher's 3-0 / 3-1 call is
  made).
- D6 pitch-around in force at 3-0 / 3-1 is unchanged (START's engine exactly, test 84), and the rule applies in decided
  games. **Touches calls** (decided games).
- D7 output names and reason-line words.
- Mine: at 3-0 / 3-1 the reason line always starts "<count>: throw a strike." exactly once (added when no rule sentence
  already says it), then "<Pitch>: the pitch most likely to land for a strike (landing today, s of n for strikes)." The
  bases-loaded wording is unchanged. Wording only.
- Mine: `explain()` fields are named `strike_measure` and `strike_measure_chances`.
- Mine: `load_bundle` requires `base_pooled` to have every count with 6 finite numbers, and otherwise refuses with a message
  naming `python -m v14.job10n.pooled`.
- Mine: the fixtures were re-made (only `bundle_hash` changed). The full bundle build (`v14/bundle/build.py`) was not
  re-run. `base_pooled` was added to the current bundle by `pooled.py`, which checks every other field byte for byte and
  `fit_A` unchanged. build.py now writes the same field for a future full build.
- Mine: test 85 also holds the check that a bundle without `base_pooled` is refused.

## Could not do
Nothing left undone.
