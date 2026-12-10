# V1.4 job 10m (round 6, job R13): REPORT - STOPPED under loop rule A

## Answer first

**The job stopped.** The rule is built as section 3 says (contract revision 23, bench page rebuilt), and on the
read-through's row 13 it calls **Fastball, strike, no spot**, the draw holding that one call (`among` `best_strike`), reason
line "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of
19 for strikes)." (a development run, not a measurement). But one of the job's own checks fails: **test 20 (the walk
option), which must pass unchanged, now fails.** Section 3 item 4 says a coach chase spot in a bases-loaded three-ball
state "is refused, as the 3-0 / 3-1 rule refuses one", which is an error. Test 20's part 4 calls the engine on test 1's
20,000 random situations and skips only chase spots at 2-0 / 3-0 / 3-1; six of them are bases loaded at 3-2 with a coach
chase spot (cases 1877 chase_up, 2096 chase_down, 6859 chase_up, 6910 chase_up, 7202 chase_down, 15926 chase_down), so the
engine now throws and test 20 fails at case 1877. Under loop rule A and hard limit 5 ("never force it") I did not change
the refusal or test 20. Tests 74-78, the breakages and every measurement of section 7 were not done.

**PARK question (one sentence):** when the bases are loaded at 3-2 and the coach picks a chase spot, should the engine
refuse with an error (the prompt's item 4; then test 20's skip line must change, which the rules forbid), or ignore the
chase spot with a plain note and still call the best strike pitch (test 20 passes unchanged)?
- Option (a), error: the app shows the error and the coach enters the pitch by hand; needs Drew's leave to change test
  20's skip line (one line, the same skip as test 1). Calls: none made in that state.
- Option (b), ignore with a note (like "Pitch-around ignored: first base is occupied."), e.g. "Chase spot ignored: a walk
  forces in a run." and `why.coach.spot_used` false: the call is the best strike pitch with no spot. Test 20 passes
  unchanged (its part 4 compares the engine with itself, walk option off). Calls: the best strike pitch instead of an error.
- Option (c), keep the coach's chase spot: goes against Drew's rule ("aimed at the zone").
- Evidence: `app/engine_v14.js:990` (the refusal), `app/engine_v14_test.js` test 20 part 4 (the skip line and the loop over
  `rngFrom(20261205)`), `v14/job10m/test_after.txt`.
- Recommendation (the builder's own): (b). It keeps Drew's call (the best strike pitch, zone, no spot) in every
  bases-loaded three-ball state, follows how the engine already treats a coach choice it cannot honour (pitch-around,
  off today, shake-off are ignored with a note, not refused), and leaves test 20 unchanged. At 3-0 and 3-1 the existing
  error stays as it is.

**Why START called the changeup in row 13 (section 2, short):** the changeup's swing-and-miss chance (19.2% vs the
fastball's 9.3%) ends the inning far more often, and that outweighs its higher walk chance (38.8% vs 32.4%). The
fastball's extra strikes come mostly as fouls (22.5%, which leave the count at 3-2 and are worth nothing) and balls in
play (29.3%, worth less than strike three). The setup terms widen the gap: after two curveballs the fastball's chances get
setup 4's and setup 6's measured terms (called x0.88, whiff x0.83, in play x1.16: value -0.0043) and the changeup gets
setup 6's (whiff x1.09, ball x0.97: value +0.0064). "Today" barely matters: the changeup's 2 of 4 moves its ball chance by
half a point.

**Calls changed:** not measured (stopped). **96 / 4 finding:** explained from the code below; the share of mixed calls with
the top call at 90% or more in the whole games was not measured (stopped).

## Commits
- `eb144c60` pass rules, measurement scripts and the row 13 explanation (START only), committed before the engine change.
- `c3308a8f` the engine rule (revision 23), the contract and the rebuilt bench page as built; work in progress, test 20 fails.
- this report's commit (guard and test output from `c3308a8f`).

## Section 2: why START called the changeup in row 13 (report only; START's engine, `explain()`)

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

## Section 8: the 96 / 4 draw (report only, from the code)

`call_v14` (START, `app/engine_v14.js` in 520a7fba): close margin = `close_runs` (0.010) x L = 0.010 x 0.2121 = 0.002121
of winning chance. Best = changeup strike 0.394482. Curveball strike 0.392459: gap 0.002022, which is 95.3% of the margin,
so its weight is `1 - gap / margin` = 1 - 0.9536 = **0.0464**; the changeup's weight is 1. Draw chances: 0.0464 / 1.0464 =
**4.4%** and 1 / 1.0464 = **95.6%**. The weights fall in a straight line from 1 at the best to 0 at the edge of the margin, so
two values only 0.002 apart (0.2 points of winning chance) draw very unevenly when that 0.002 is nearly the whole margin:
the curveball is just inside the edge. "Too close to call, mixing so he can't sit on one" is accurate in the sense that the
curveball is inside the close margin and can be drawn, but it reads as a near coin-flip; with a 96 / 4 split the call is
the changeup nearly every time, so the words overstate the mixing. How often a mixed call in the whole games has its top
call at 90% or more of the draw: **not measured** (the games did not run; `v14/job10m/games_summary.js` has the count
ready).

## Read-through rows changed

Not measured (stopped). Development run only: row 13 old "Changeup, strike, no spot" (95.6% of the draw) -> new "Fastball,
strike, no spot"; new reason line "Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a
strike (landing today, 11 of 19 for strikes)."; label "Finishes the setup: two off-speed pitches, now the fastball."

## Pass rules

`v14/job10m/PASS_RULES.md`, committed in `eb144c60` before the engine change and before any test run on a changed engine.
Rule 1 fails on `c3308a8f` (20 tests fail). Rule 2: tests 19 and 20 text unchanged (`checks.js` below); test 19 ok, **test
20 FAIL**. Bundle and `app/engine.js` unchanged. Rules 3-8: not run.

`node v14/job10m/checks.js` on `c3308a8f`:
```
test 19 text same as START: true 13034 chars
test 20 text same as START: true 7273 chars
bundle sha256 now 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, at START 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266: unchanged
app/engine.js sha256 now 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165, at START 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165: unchanged
commit c3308a8f621027a88841e24b2103f480c9e20dca
```

## Tests

No test was changed or added (stopped before that step). The failures on `c3308a8f` and their cause:
- **Test 20: the refusal (error) of a coach chase spot in a bases-loaded three-ball state** (6 of test 1's random
  situations). This is the stop.
- Tests 1, 28, 29, 34, 40, 51, 63, 66: the same error in their random situations (each skips chase spots only at 2-0 / 3-0
  / 3-1); under option (a) each needs the same skip, under option (b) none does.
- Tests 2, 11, 14, 38, 64, 71: the test's own pool (`drawPool`) does not know `among` `best_strike`; test 4: the close list
  in that state is the one best-strike call, not every call within the margin; test 41: its missed-label check expects
  group `missed`; tests 65, 72, 73: compare with older engines on random situations that include bases-loaded three-ball
  states. All are the rule's own changes and were to be listed and changed (section 5).

## Breakages

Not done (stopped).

## Guard and tests, fresh on `c3308a8f` (the engine as built)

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
FAIL 1 hard rules never broken (20,000 random situations): legal situation gave an error (case 1877): engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
FAIL 2 the draw replays from the log (2,000 situations): draw.among best_strike, expected all
ok   3 Drew's repeat check: 1,000 draws for 20 situations (52 calls checked, alpha per call 1.92e-5, smallest p 3.30e-2)
FAIL 4 weights fall in a straight line to 0 at 0.010 x L: legal call within the margin missing from close (case 1294)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 214)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 2.2e-16), group 200 (1.1e-16), grade 200 (1.7e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
FAIL 11 spot: draw.among best_strike, expected all
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.640 ms, slowest 4.880 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.640 ms, slowest 4.880 ms)
FAIL 14 reason lines: draw.among best_strike, expected all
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
FAIL 20 the walk option: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (2 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (453 fastball strikes with no setup spot and no start (untagged, rev 17), 157 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
FAIL 28 20,000 random situations with random game logs: hard rules, spots, same inputs same result: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
FAIL 29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
FAIL 34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
FAIL 38 20,000 random situations: hard rules, the group order, same inputs same result: draw.among best_strike, expected missed
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
FAIL 40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
FAIL 41 the label is one sentence: door, else finishes, else the missed pitch, else starts: missed-pitch sentence but the draw was among best_strike (case 1359)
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
FAIL 51 with p6_whiff = 0, piece 6 is gone: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 91, FB+CB 102 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 16 fastball chase-ups, none with a better non-starter left out)
FAIL 63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
FAIL 64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result: draw.among best_strike, expected all
FAIL 65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly: test 1 case 301: the group changed (missed -> best_strike)
FAIL 66 the reason line names the better calls; the label is the one the old rules give for the call: engine_v14: chase spots are refused when a walk forces in a run (bases loaded, three balls): the call is the best strike pitch
FAIL 72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new: case 28: an output other than the label differs from START's engine (call Sweeper|strike -> Sweeper|strike)
ok   67 two fastballs: after a four-seam whiff a close four-seam call is in group 2, a close cutter call is not (54 situations: four-seam close 83 times (in group 2 every time), cutter close 100 times (never), both close in 54)
ok   68 a whiff on the four-seam, then a foul on the cutter: the four-seam stays in group 2 (under START the foul released it) (four-seam close 83 times, in group 2 every time; START's engine: out of group 2 every time (the cutter foul released it); a four-seam foul releases it)
ok   69 SI covers two-seam and sinker: a sinker tagged two-seam and one untagged count as one pitch (after a two-seam whiff the untagged sinker is in group 2 (107 close calls) and so is the two-seam (97); either one's whiff brakes both, either one's foul releases both)
ok   70 piece 4 unchanged: after a four-seam whiff the cutter's chances (bump on) equal START's (144 explain() results equal START's exactly; the four-seam's and cutter's x4 = 1 after any fastball whiff)
FAIL 71 20,000 random situations: group 2 is the app-kind brake, recomputed; hard rules; same inputs same result; every change has two fastball kinds (arsenal and log together) or two fastball pitches: draw.among best_strike, expected all
FAIL 73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending: case 166: an output other than the label differs from START's engine (call Fastball|strike -> Fastball|strike)
20 FAILED
```

## Files changed
- `app/engine_v14.js`: revision 23 (rule, `walk_forces_run`, the best-strike draw, reason line, label, `why.rules` entry,
  chase-spot refusal); `CODE_VERSION` `'engine_v14 job10m (contract rev 23)'`; first-line comment revision 23.
- `app/engine_v14_bench.html`: rebuilt with `node app/engine_v14_bench_build.js` (no builder change); test 13 passes.
- `docs/SPEC_v14_output_contract.md`: revision 23 (status line; 2.2; 4.1 rule 8 with Drew's ruling quoted; new 4.2a; 6
  output values; 6.1 reason line; 6.1a missed label; change-log line).
- `v14/job10m/`: PASS_RULES.md, engines.js, readthrough.js, games.js, games_summary.js, threeball.js, blstream.js,
  checks.js, row13_explain.js / .json, guard_after.txt, test_after.txt. Engine of START saved as
  `$PITCHIQ_DATA/fits/v14/job10m/engine_old.js` (sha256 b8edccec...).

## Fixes I made
- `v14/job10m/games.js` and `row13_explain.js`: syntax slips fixed before the first commit (a newline written into a
  string; a stray bracket). No pass rule or number involved.

## Decided by the loop (as built; flagged where it touches a call)
1. **[touches a call]** Chase intents get `removed_by` `walk_forces_run`, set last in `legal_calls`, so an earlier reason
   (off today, shake-off, coach spot, and at 3-0 / 3-1 `no_chase_3_0_3_1`) stays (`app/engine_v14.js:1013`). Closest to
   the 3-0 / 3-1 code.
2. **[touches a call]** Tie only on exactly equal strike chances: better value (lower in a decided game), then arsenal
   order (`app/engine_v14.js:1173-1183`).
3. **[touches a call]** No spot: `call_aim` is replaced by spot / source / door null unless the coach set a spot; the
   setups it starts are worked out with no spot (`app/engine_v14.js:1193-1196`).
4. **[touches a call]** A coach chase spot is refused with an error, a second message after the 3-0 / 3-1 one
   (`app/engine_v14.js:990`). **This is what makes test 20 fail; see the PARK question.**
5. Output: `draw.close` = [the call] weight 1, `among` `best_strike`, `u` still logged; `why.rules` entry
   `best_strike_walk_forces_run` listing legal strike calls valued above the call, only when there are any; the 3-0 / 3-1
   rule's entries stay as before (`app/engine_v14.js:1271-1275`).
6. Label: the missed-pitch sentence under `best_strike` when the chosen call carries the missed mark (the prompt's "missed
   mark"; today's rule reads "the missed group decided the draw") (`app/engine_v14.js:1243`).
7. Reason line: "Bases loaded, <count>: a walk forces in a run. <Pitch>: the pitch most likely to land for a strike
   (landing today, s of n for strikes)."; "<count>: throw a strike." first only when the 3-0 / 3-1 rule removed the best
   call; no too-close, decided-game, game or on-deck sentence (the decided-game sentence says "ranking pitches by runs
   allowed", which is not how this call is chosen) (`app/engine_v14.js:1116-1121`).
8. Contract revision number 23 (the branch was at 22, as the prompt expected).

## Could not do
Tests 74-78, the changes to existing tests, the four breakages, every measurement of section 7 (read-through,
World P / R, 3-0 / 3-1 stream, two-fastball games, bases-loaded stream), the serial-vs-parallel check, and the
games' 90%-share count for section 8. All stopped under loop rule A at test 20.
