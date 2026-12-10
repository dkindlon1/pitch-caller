> Written by the builder; its tool refused the file, so the loop manager saved its text verbatim (only this note added; the guard and engine-test blocks are the committed `v14/job10j/guard_after.txt` and `test_after.txt`, the full text the builder pasted, with test 71's line uncut).

# V1.4 job 10j (round 5 restart, job E3): the brake's fastball split, option (a) - DONE, every pass rule holds

Branch `feat/v14-partner`. START = `39fee292677fb0dc1b9db90190c4715b07ea1cf2` (START's engine = job 10k's, revision 20, sha256 b3b13056...). Builder commits: `75407744` (engine, contract, tests, pass rules and scripts, committed before any number was read), `e9d1ba69` (measurements, checks, breakages, serial = parallel, guard and engine test output on `75407744`), and the commit that adds this report. The final engine commit is `75407744` (NEW engine sha256 539cc9cd...). The bundle is unchanged (sha256 7c9f5b16..., own hash 74ae6669...). `app/engine.js` is unchanged (6ed771bb...). Main, tags and Supabase are untouched. No HS data was read. The round-4 report is now `v14/REPORT_job10j_round4_stop.md`, unchanged.

Drew's rulings this job follows, word for word:

> 2. Fastball split: option (a). In the "has he missed this same pitch?" check, these are three separate pitches:
>    - four-seam
>    - cutter
>    - two-seam and sinker, which count as one pitch
>    The swing-and-miss bump stays one fastball group, as today, because the HS data can't measure it. Stopping in round 3
>    was right: "either can't" is what was meant.

(Dec 9.) And from Dec 10:

> 1. E3 restarts from its build (dc9dba17) with test 71's check reworded as fix (1): "two fastball kinds counting the arsenal and the game log together, or two fastball pitches in the arsenal." Stopping under rule A was right. The two calls that tripped the old check are correct under ruling 2.
> 2. Add a reliever with a four-seam to the pitching-change games, so reading 6 can actually be seen.
> 3. E3's measuring plan is approved as the loop wrote it: play the games with the old engine and ask both engines for their call on the same states, as job B did.

## Answer

- **Step 1 holds.** The pitch lists can keep four-seam, cutter and two-seam/sinker apart (`v14/job10j/checks.txt`):
  - the engine's kinds are FB, SI, FC, SL, CB, CH (`app/engine_v14.js:23`, `HS_KIND`). They are checked at `:301` (arsenal), `:311` (game log) and `:389` (history);
  - the app's kinds are `KINDS` (`app/index.src.html:79`: FB "Fastball", SI "Sinker", FC "Cutter"). "two-seam" is a shape tag of SI (`:101`);
  - the app's game log keeps each pitch's kind (`:456`, `:569`, `kind: called.kind`).
  So FB = four-seam, FC = cutter, SI = two-seam and sinker.
- **What changed in the engine.** These are dc9dba17's two lines, re-applied on START:
  - `piece_inputs` keys `missLast` by the app kind `e.kind` (`:434`);
  - the pool sets `c.missed = !!prep.pin.miss_last[a0.kind];` (`:1168`);
  - comments at `:410` and `:1166-1167`; `CODE_VERSION = 'engine_v14 job10j (contract rev 21)'`; the header says revision 21.
  Unchanged: piece 4 (`missed` `:432` and `x4` `:484`, still by HS kind), the "missed before" list, "working today", the pitcher's history by kind, piece 6's trigger, the label "Back to the pitch he missed earlier." and every number. `draw.close[].missed` is `c.missed`, so it follows on its own. The brake's kind is shown nowhere else.
- **Calls changed, plain / real (job 10e's games):** 0 of 182,673 (plain) and 0 of 185,239 (real). This was expected: each of those games has one pitcher with one fastball kind.
- **3-0 / 3-1:** 104 of 2,000 calls change at 3-0 and 78 of 2,000 at 3-1. This matches round 3's measurement of option (a) (104 and 78). The hard rules hold on all 32,000 calls checked (8 engines x 4,000 situations): intent strike, no spot. **No chase pitch is called at 3-0 or 3-1** by any engine.
- **Read-through (42 rows):** no row's call changes, and nothing else changes on any row (label, spot, close list, draw chances). One row has two fastball kinds: row 36 (Cutter in the arsenal; FB and FC in the game log). Its close list has one call (Cutter strike), and this hitter has swung at no fastball, so the brake cannot act there. The old side equals job 10k's page on every row.
- **The two-fastball test pitcher's games.** Pitcher 10 throws Fastball FB, Cutter FC, Changeup CH and Slider SL. The games are played by START's engine, and START and NEW are each asked for their call on every state. A call changes when pitch or intent changes.

  | Set | States | Calls changed (share) | Group 2 decides, START / new | FB / FC / SI share of calls, START -> new |
  |---|---|---|---|---|
  | pitcher 10 alone, P | 20,114 | 1,438 (7.15%) | 19.68% / 23.61% | 28.58/38.07/0 -> 28.33/38.75/0 |
  | pitcher 10 alone, R | 20,551 | 1,376 (6.70%) | 20.73% / 23.99% | 24.55/33.74/0 -> 24.74/34.20/0 |
  | 10 then 8, P | 20,303 | 608 (2.99%) | 18.16% / 17.16% | 13.40/17.65/29.22 -> 13.54/17.65/28.71 |
  | 8 then 10, P | 20,251 | 633 (3.13%) | 18.71% / 18.43% | 15.03/19.45/26.02 -> 14.59/19.77/26.02 |
  | 10 then 8, R | 20,703 | 553 (2.67%) | 19.00% / 17.95% | 11.44/16.34/25.14 -> 11.60/16.33/24.59 |
  | 8 then 10, R | 20,497 | 676 (3.30%) | 20.68% / 20.07% | 12.76/17.27/23.05 -> 12.23/17.55/23.05 |
  | 10 then 2, P | 19,928 | 560 (2.81%) | 18.33% / 18.93% | 49.48/17.98/0 -> 49.50/17.98/0 |
  | 2 then 10, P | 19,940 | 816 (4.09%) | 18.27% / 19.71% | 50.62/20.12/0 -> 51.72/19.15/0 |
  | 10 then 2, R | 20,389 | 525 (2.57%) | 19.28% / 19.77% | 41.18/16.59/0 -> 41.19/16.58/0 |
  | 2 then 10, R | 20,321 | 821 (4.04%) | 19.66% / 20.97% | 42.25/17.54/0 -> 43.15/16.79/0 |

  Every changed call has group-2 members that differ from START's. NEW equals START + flip 5 on every state. The hard rules hold on every call (`v14/job10j/games_summary.md`).
- **Readings 5 and 6 judged** (job B's row, filled on the two-fastball games: both sets of (i) and all four sets of (ii)):

  | # | Reading | Flip | Read-through rows, OLD / START | Share, P: OLD / START | Share, R: OLD / START | 3-0, 3-1: OLD / START | Changed under ruling 1 (job B's rule) |
  |---|---|---|---|---|---|---|---|
  | 5 | Brake "pitch type" = HS kind | the app's kind, in the brake only | none / none | 4.15% / 4.03% (4,173 / 4,055 of 100,536) | 3.96% / 3.86% (4,056 / 3,951 of 102,461) | 104, 78 / 104, 78 | **yes** (games, rule (b)) |
  | 6 | Brake counts swings against any of our pitchers, whole game | current pitcher only (flips only "any of our pitchers") | none / none | 1.56% / 1.45% (1,567 / 1,462) | 2.02% / 1.87% (2,068 / 1,919) | 62, 47 / 62, 47 | **yes** (games, rule (b)) |

  Rule (b) split of the changing states (OLD against START):
  - reading 5, P: 3,820 same pair, 181 other pair, 172 only OLD, 54 only START;
  - reading 5, R: 3,610 / 267 / 179 / 74;
  - reading 6, P: 1,150 / 219 / 198 / 93;
  - reading 6, R: 1,339 / 448 / 281 / 132.

  So, plainly:
  - **Reading 5 (replaced by ruling 2):** the brake now asks "has he missed this same pitch?" for four-seam, cutter and two-seam/sinker separately. A whiff on one no longer holds another fastball kind in group 2, and a foul on one no longer releases another. NEW equals START + flip 5 on every state measured (0 differences over 570,909 game states, 42 rows and 4,000 three-ball situations). So dropping reading 5 changes exactly the calls of the test pitcher's games above (about 7% when one pitcher has a four-seam and a cutter, about 3-4% across a pitching change), and nothing where a pitcher has one fastball kind.
  - **Reading 6 (kept):** "any of our pitchers" means a hitter's swings against the starter still count when a reliever comes in. If he whiffed at the starter's four-seam, the reliever's four-seam is a "pitch he missed" (group 2) until he next swings at a four-seam. Flip 6 under NEW (current pitcher only) would change 1,561 of 80,422 calls in the pitching-change games, P (1.94%), and 1,902 of 81,910, R (2.32%). By set:
    - P: 10-8: 142; 8-10: 421; 10-2: 370; 2-10: 628;
    - R: 10-8: 161; 8-10: 510; 10-2: 511; 2-10: 720.
    It changes 0 calls in the one-pitcher games. Flip 6 flips only "any of our pitchers", not "whole game", as job B said.
  - **Example at-bat** (task 144, World P, pitcher 10 then pitcher 2, game 0, at-bat 14, first pitch, 0-0, pitcher 2 on the mound):
    - this hitter's earlier at-bat against pitcher 10 went: Cutter foul, Fastball (FB) whiff, Changeup ball, Cutter ball, Cutter foul, Cutter foul, Cutter in play;
    - his last swing at a four-seam was the whiff against pitcher 10, so pitcher 2's Fastball strike is in group 2. Group 2 decides, and the call is Fastball, strike;
    - with flip 6 (current pitcher only) the group is "all" and the call is Slider, strike.
    The reverse also shows (task 146, pitcher 2 then pitcher 10, at-bat 15): a whiff on pitcher 2's four-seam puts pitcher 10's Fastball in group 2, and the call is Fastball, strike.

## Pass rules and results (`v14/job10j/PASS_RULES.md`, committed in `75407744` before any measurement)

1. Step 1 holds: **ok** (`checks.txt` (1)).
2. Guard `0 failures`, engine tests `ALL TESTS PASSED` on `75407744`, run fresh: **ok** (pasted below).
3. Tests 19 and 20: same text as START, and both print ok: **ok**.
4. Bundle and `app/engine.js` unchanged: **ok**.
5. Hard rules on every measured call:
   - games: 4,567,272 calls, 0 bad;
   - 3-0 / 3-1: 32,000 calls, check (a) ok;
   - read-through check (d) ok.
6. Job 10e's games: 0 calls changed: **ok** (0 of 367,912).
7. Every changed result is a group-2 difference: **ok**:
   - games: changed_same_flags 0, result_differs_same_flags 0;
   - read-through (e), 3-0 / 3-1 (c) and the 20,000-draw stream (729 changed calls, 0 bad) all ok.
8. NEW = START + flip 5 (= option (a)) everywhere both ran: **ok** (games 0 differences, read-through (b), 3-0 / 3-1 (b)).
9. `poolOf` equals each engine's pool, and NEW's group 2 equals the app-kind brake recomputed: **ok**:
   - games: pool_bad 0, brake_bad 0, all 8 engines;
   - read-through (c), 3-0 / 3-1 (d) and the 20,000-draw stream all ok.
10. The read-through's old side equals job 10k's page: **ok**.
11. Serial = parallel on tasks 0, 108, 120 and 144: **ok**, same sha256 (`v14/job10j/serial_vs_parallel.txt`).
12. Each of the four breakages fails at least one test, and the unbroken engine passes: **ok** (below).
13. Every changed call on test 71's stream meets ruling 1's condition: **ok** (729 of 729; test 71 and `checks.txt`).
14. All 168 tasks are present and the counters are 0: **ok**.

## Tests changed and added (`app/engine_v14_test.js`)

- **dc9dba17's edits re-applied:**
  - test 42 (vi): another pitcher's sinker foul no longer releases a four-seam whiff; a four-seam foul still does;
  - test 65's old engine gets the two brake lines (`BRAKE_APP_KIND`);
  - tests 67-71 are added.
  Reason: required by the change.
- **L4's edits are all kept:** tests 41, 65 (setup 4 rewording), 66 and 72.
- **Test 72 (new change).** Its old engine (`836fefb8`, revision 19) now also gets `BRAKE_APP_KIND`, as test 65's does. Reason: test 72 says "every output but the label is START's engine". Under the split, group 2 differs on states with two fastball kinds, so without the two brake lines test 72 would compare against the unsplit brake. Breakages 1 and 2 show test 72 still catches a brake keyed back to the HS kind.
- **Tests 68, 70 and 71** load the new START (`START10J = 39fee292...`, engine sha256 b3b13056...).
- **Test 71's last check** is exactly ruling 1's: "every call that differs from START's engine has two fastball kinds counting the arsenal and the game log together, or two fastball pitches in the arsenal". The rest of test 71 is unchanged.
- **Comments:** the header comment and "rev 20" become "rev 21" in the job 10j lines.
- **`drawPool` (tests) and `poolOf` (`v14/job10e/lib.js`)** read `draw.close[].missed` and do not recompute group 2, so neither changed. Both were checked against the engines' own pools:
  - `poolOf`: on all 42 read-through rows, 570,909 game states (8 engines), 4,000 three-ball situations and test 71's 17,028 calls;
  - `drawPool`: in test 71 on the same 17,028 calls.
- **Tests 19 and 20** are unchanged and pass.

## Breakages (`v14/job10j/breakages.txt`, tests 42, 65 and 67-72 run on each)

- unbroken baseline: all 8 pass.
- the game-log side keyed back to the HS kind: caught by 42, 65, 72, 67, 68, 69 and 71.
- the pool side keyed back to the HS kind: caught by 42, 65, 72, 67, 68, 69 and 71.
- SI split from its two-seam tag: caught by 65, 72 and 69.
- piece 4 keyed by the app kind (job 10g2's (a2) edit): caught by 65, 72, 70 and 71.

## Guard and engine tests, run fresh on `75407744`

`python tests_guard_2026.py` (`v14/job10j/guard_after.txt`):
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

`node app/engine_v14_test.js` (`v14/job10j/test_after.txt`, full output):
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
     speed in Node: median 0.992 ms, slowest 9.537 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.992 ms, slowest 9.537 ms)
ok   14 reason lines (831 of 2,000 drawn)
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
     19.1 3-2, bases loaded, 2 outs, tie, 7th, home: close: Curveball strike 100%; best Curveball strike
     19.2 3-2, bases loaded, 1 out, down 1, 6th: close: Curveball strike 100%; best Curveball strike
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
     28 REPORT 16947 calls: draw among finishers 2013, among starters 831; door spots 951, setup spots 561
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2013, starters 831; door spots 951, setup spots 561)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 307, among starters 949
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 307, starters 949)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 317, missed pitch 5860, starters 993, all 9735; spot sources null 8586, coach 3042, door 909, pro data 4102, setup 266
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 317, missed 5860, starts 993, all 9735)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 661, S2 333, S3 1597, S4 349, S7 241, S9 278. Picked calls that start each setup: S1 188, S2 164, S3 661, S4 168, S7 176, S9 124
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9319 other close calls checked; picked calls start S1 188, S2 164, S3 661, S4 168, S7 176, S9 124)
     41 REPORT 16960 calls, 7721 with a label (door 977, finishes 329, missed pitch 5652, starts 763). The setup 4 start sentence ("Off-speed again: sets up the fastball.") shows on 102 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7721 labels, each one fixed sentence (door 977, finishes 329, missed 5652, starts 763); setup 4 start sentence 102, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by app kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 930 chase calls)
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
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (950 random group-3 results (pool = the starters only 622, with a better call that starts nothing 328; 3650 draws replayed); 36 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
     64 REPORT 16902 calls: group 3 decided 1017, of them the pool keeps a better call that starts nothing 398
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 1017, pool keeps a better non-starter 398; 10170 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 502, missed 11928, all 19324, starts with no better non-starter 1329; group 3 keeping a better non-starter 724 (of them 724 differ: call or reason line))
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 129; pool keeps a non-starter but no call left out (no group sentence) 195; old sentences kept: several 25, one 136; labels checked 324 (of them the call starts nothing open 205))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (16996 calls, every output but the label equal to START's engine (code_version taken out); labels changed 103 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 16893)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 83 times (in group 2 every time), cutter close 100 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 83 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (107 close calls) and so is the two-seam (97); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
     71 REPORT 17028 calls: group 2 decided 6063 (START 5908); group 2's members differ from START's in 1931; calls changed (pitch, intent or spot) 729
ok   71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches (17028 calls; 10353 close calls in group 2, every one the recomputed app-kind brake; group 2 decided 6063 (START 5908); changed calls 729, each with two fastball kinds (arsenal and log together) or two fastball pitches in the arsenal)
ALL TESTS PASSED
```

## Files changed

- `app/engine_v14.js`, `app/engine_v14_test.js`, `docs/SPEC_v14_output_contract.md` (revision 21).
- `v14/job10j/`:
  - new: PASS_RULES.md, checks.js, checks.txt, games_summary.js, games_summary.json, games_summary.md, breakages.js, breakages.txt, readthrough.json, threeball.json, threeball.md, serial_vs_parallel.txt;
  - updated: engines.js, games.js, readthrough.js, threeball.js, guard_after.txt, test_after.txt.
- `v14/READTHROUGH_job10j.md`, this report, and `v14/REPORT_job10j_round4_stop.md` (moved, unchanged).
- Part files are under `$PITCHIQ_DATA/fits/v14/job10j/games/parts` (serial copies in `.../games/serial`). START's engine is saved as `$PITCHIQ_DATA/fits/v14/job10j/engine_old.js` (overwritten with job 10k's engine, b3b13056...).

## Fixes I made (purely technical)

- Resolved the cherry-pick conflicts in the engine (`CODE_VERSION`), the contract (status line and change log) and the test file (header comment; the block where tests 72 and 67-71 meet). Both sides were kept in each.
- No trial runs. Nothing that prints a number ran before `75407744`. Only `node --check` was run before it.

## Decided by the loop

- **Revision tags in comments.** dc9dba17's comments said "rev 20". Revision 20 is now job 10k's, so they say "rev 21" (engine `:410`, `:1167`; tests `:2008`, `:2294`, `:2534`, `:2640`; header comments). This is the closest to the addendum's revision 21. No call changes.
- **Test 72's old engine gets the brake lines.** The addendum did not name test 72, but it is the same situation as test 65 and is handled the same way (test file, test 72's `BRAKE_APP_KIND` line). This changes no app call. **Flagged**, only because it decides what test 72 compares against.
- **Pitching-change task layout:**
  - tasks 0-143 are as round 4 (job 10e's games 0-107, pitcher 10 alone 108-119, 10-8 / 8-10 120-143);
  - 144-167 are added for 10-2 / 2-10: 144-147 World P (10-2 R, 10-2 L, 2-10 R, 2-10 L), 148-157 World R 10-2 blocks 0-9, 158-167 World R 2-10;
  - pitcher 2 is job 10e's pitcher 2 with id `p2`;
  - at-bats 1-13 belong to the first pitcher and 14-27 to the second;
  - seeds are job 10e's.
  No app call changes.
- **Test pitcher arsenal:** as round 4 (Fastball FB, Cutter FC, Changeup CH, Slider SL; hand R; no tags). No app call changes.
- **Measuring plan** (approved by Drew, ruling 3): games are played by START's engine, and OLD, START, NEW and the flipped engines are each asked for their call. Flip 6 on NEW is written on NEW's brake line (`engines.js` NEW_FLIP6). **Flagged**, only because it decides which states the measurement sees.
- **Job B's rule (b) with START in job B's NEW column**, on the two-fastball games only (the one-pitcher games give 0 for flips 5 and 6). Rule (a) uses the read-through rows. This is the addendum's reading of section 7 item 5.
- **`v14/job10j/case12609.js` was left as the round-4 record.** It now reads `X.twoFast`, which follows ruling 1's wording, so a re-run would print different counts for "the prompt's condition". It was not re-run. No call changes.
- **`app/engine_v14_bench.html` not rebuilt.** That is round 5's BENCH job.

## What I could not do

Nothing was left undone, except saving this report: the tool refused to write `v14/REPORT_job10j.md`, so it is returned here for the loop manager to save.
