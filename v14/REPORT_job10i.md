> Note from the loop manager: the builder's tool refused to write this file, so the builder returned its full text
> and the loop manager saved it here verbatim (only this note added). Fix commits `8a7289eb`, `ad97782b`, `afcae26d`;
> review fixes `caf6c27e`, `0e8dd6fa`.

# V1.4 job 10i (round 3, job C2): starting a setup never overrides a better pitch

**Status: PASS** (fixed engine, option B, after the prompt addendum dfec9cc2). Every pass rule in `v14/job10i/PASS_RULES.md` holds, unchanged since commit 0970ca3b. The guard shows 0 failures and the engine tests end ALL TESTS PASSED, both run fresh on caf6c27e (the review fixes; no engine or test change since ad97782b).

## Answer

**What changed in the engine.** One rule changed: group 3 of the draw, where a close call starts a setup (`app/engine_v14.js:1176-1184`). Every close call that starts an open setup stays in the draw. A close call that starts nothing stays too, when it is better than at least one of the setup calls: the engine compares it with the worst-valued setup call. It leaves the draw only when every setup call is at least as good as it, and a tie goes to the setup. So no setup call is ever drawn while a better pitch is left out. "Better" means any edge in value: every close call is "too close to tell apart" by the engine's only test, so the setup wins only on an exact tie, or against a call that is worse than every setup call. On job 10d's grid the edge that keeps such a call is under 1% of the close margin in 34 of 2,131 draws and under 10% in 331 (see "What the ruling's two sentences do together").

The "too close to tell apart" test, the weights, groups 1 and 2, spots and the label rules did not change, and no number was added. The reason line has one new sentence: "Mixing among the close calls that start a setup and the ones better than at least one of them." (`app/engine_v14.js:1130`). The contract is now revision 19.

**How many calls change** (same game state and seed, START's engine against the fixed engine):

| | Plain games (World P) | Real 2022-23 game situations (World R) |
|---|---|---|
| Calls whose pitch or intent changed | 7,049 of 182,109 (3.87%) | 12,336 of 184,877 (6.67%) |
| Calls whose pitch kind changed | 3.37% | 5.21% |
| Fastball share | 57.35% → 54.92% | 49.99% → 45.82% |
| Fastball chase-up share of calls | 1.13% → 0.50% | 3.67% → 1.72% |
| Calls that differ from version (c) "starts only label" | 3.42% (kind 3.00%) | 3.35% (kind 2.62%) |

Every changed call is a group-3 call whose new draw keeps a better pitch that starts nothing (0 exceptions in either world). For reference, today's engine differs from version (c) on 7.01% of calls (plain) and 9.27% (real).

**3-0 and 3-1.** 0 of 2,000 calls changed at 3-0 and 0 of 2,000 at 3-1. That is expected: no setup starts at those counts. The hard rules (intent strike, no spot) hold on all 8,000 calls.

**B4** (job 10d's grid, 34,560 situations; 69,120 calls over both engines):
- Fastball chase-up calls fall from 1,090 to 212.
- "Chase-up is the whole draw while a better fastball strike is left out" falls from 1,005 to 0.
- Chase-ups called while a better close call that starts nothing is left out: **0** (pass rule 5 holds). `b4left.md` lists no situations.
- Calls changed from today on the grid: 1,575.

**Read-through rows that changed** (42 rows, seed 20261205). One call changed. One other row changed only its draw chances and reason line.

- **Row 27, "Curveball off today" (1-1): the call changed.**

  | | Old | New |
  |---|---|---|
  | Call | Fastball, chase up, spot chase up (pro data) | Fastball, strike, no spot |
  | Reason line | "Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup." | "Fastball, Fastball (chase up) or Changeup: too close to call, mixing so he can't sit on one." |
  | Label | "Good setup pitch: fastball up sets up the off-speed pitch low." | "Good setup pitch: sets up the changeup next (he's seen this one)." |

  - Why: the only call that starts an open setup is the fastball chase-up (it starts setups 1 and 3; only setup 1 is open, setup 3 was already used against him). The fastball strike (its setup 3 was already used against him) and the changeup strike are both better, so they now stay in the draw.
  - New draw chances: fastball strike 90.0%, chase-up 3.8%, changeup strike 6.2%.
- **Row 18, "Every grade blank" (0-0): same call (Fastball, strike, no spot), same label.**
  - The worst setup call is the curveball strike (setup 9). The changeup strike, which starts nothing, is better than it, so it now stays in the draw.
  - Draw chances move from fastball strike 96.2% / curveball strike 3.8% to 88.7% / 3.5% / changeup strike 7.8%.
  - Old reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."
  - New reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
  - No label or spot changed in any other row.

## What the ruling's two sentences do together

Drew's ruling has two parts: starting a setup never overrides a better pitch, and pitches too close to tell apart give way to the setup. The close list is the engine's only "too close" test, and every call in it is close. So, as built, every close call that is better than a setup call by any edge, however small, counts as "a better pitch" and stays in the draw. "Start the setup" wins only on an exact tie and against calls that are worse than every setup call.

How big the edges are (`v14/job10i/edges.js`, output `edges.md` / `edges.txt`). For every group-3 draw that keeps a call that starts nothing: its edge over the worst setup call, as a share of the close margin (gap / margin = 1 - weight, so the share is the weight difference). Per draw the smallest edge is counted, the kept call nearest the worst setup call.

| Source | Draws | under 1% | under 5% | under 10% | under 25% | under 50% | 50% or more |
|---|---|---|---|---|---|---|---|
| Job 10d's B4 grid (34,560 situations, same states and seeds as `b4grid.js`) | 2,131 | 34 (1.6%) | 143 (6.7%) | 331 (15.5%) | 708 (33.2%) | 1,332 (62.5%) | 799 (37.5%) |
| Games, World P (plain) | 10,479 | 214 (2.0%) | 1,075 (10.3%) | 2,100 (20.0%) | 4,741 (45.2%) | 7,734 (73.8%) | 2,745 (26.2%) |
| Games, World R (real) | 17,988 | 538 (3.0%) | 2,536 (14.1%) | 4,623 (25.7%) | 9,168 (51.0%) | 13,901 (77.3%) | 4,087 (22.7%) |

The "under" columns are cumulative. The grid counts agree with review 2's (34 / 143 / 331 of 2,131).
- Row 27: the changeup strike is kept over the fastball chase-up by 2.69% of the margin.
- Row 18: the changeup strike is kept over the curveball strike by 4.84% of the margin.
- Review 2's case (FB+SL 0-1, k 678): the slider strike, 0.16912796734, starts nothing; the fastball chase-up, 0.16912789087, starts setup 1. The edge is 0.012% of the margin. The slider stays in, and it is the call, with no setup label.

To give "too close to tell apart" more room, the engine would need a new cutoff: a second, smaller "too close" test inside the close list. The ruling rules that out, so the loop has not added one. Whether Drew wants it is a question for him; the loop does not decide it.

**The boost.** When a setup call is drawn, the calls worse than every setup call are dropped. That can raise a chase-up's chance next to a better fastball strike, though the ratio between those two stays the same (both keep their own weights).
- Example, FB+CB 0-1, k 320: chase-up 42.0% now, against 19.1% if all close calls were mixed (100% before job 10i). The strike / chase-up weight ratio is 1.383 either way.
- Draws that hold a fastball chase-up and a better strike of the same fastball:

  | Source | Such draws | Raised (some close call dropped) |
  |---|---|---|
  | B4 grid, group-3 draws | 1,322 | 603 (45.6%) |
  | B4 grid, all draws | 1,335 | 603 (the other 13 mix all close calls, so nothing is dropped) |
  | Games, World P (plain) | 3,993 | 1,917 (48.0%) |
  | Games, World R (real) | 17,517 | 8,540 (48.8%) |

  The grid matches review 2's 603 of 1,322.

**The other reading (information only, not built).** Review 2 named a third reading, option C: when a call that starts nothing beats a setup call, drop the setup narrowing altogether and draw among all close calls; otherwise draw among the setup calls. Measured in memory (`v14/job10i/park_optionA.js`, output `park_optionA.md`):

| | Option A (first build) | Option B (built) | Option C |
|---|---|---|---|
| B4 grid: calls changed from today | 1,468 (4.25%) | 1,575 (4.56%) | 1,607 (4.65%) |
| B4 grid: fastball chase-up calls (today 1,090) | 216 | 212 | 182 |
| B4 grid: LEFT (chase-up called, a better non-starter left out) | 21 | 0 | 0 |
| Generator sample: calls changed (of 16,891) | 250 | 279 | 295 |
| Read-through: calls changed | row 27 only | row 27 only | row 27 only |

Under option C, a draw in which a call that starts nothing beats a setup call drops nothing, so the boost does not happen there.

## First build (option A) and why it changed

The first build (commits 0970ca3b, 95d45231, c378d80f) followed the prompt's first reading. A pitch that starts nothing stayed in the draw only if it was better than the **best** setup call. That failed pass rule 5: a weaker setup call could still be drawn while a better pitch was left out. The loop manager corrected the reading to option B (prompt addendum dfec9cc2).

| | Option A (first build) | Option B (fixed) |
|---|---|---|
| B4 grid: chase-ups called while a better non-starter is left out (pass rule: 0) | **21** (all at 0-0; fails) | **0** |
| Fastball chase-up calls on the grid | 216 | 212 |
| Grid calls changed from today | 1,468 | 1,575 |
| Generator sample: calls changed | 250 of 16,891 | 279 of 16,891 |
| Plain / real games: calls changed | 3.41% / 4.96% | 3.87% / 6.67% |
| Read-through row 27 | Fastball strike (same new call) | Fastball strike |
| Read-through row 18 | unchanged | changeup strike now in the draw |

Under option A, one of the 21 grid cases was exactly B4's pattern (FB+CB, 0-0):
- Curveball strike 0.257696 starts setup 9.
- Fastball strike 0.257470 starts nothing and was left out.
- Fastball chase-up 0.256874 starts setup 1 and was drawn 4.3% of the time.

That broke the last sentence of Drew's ruling. Of the other 20, 19 left out a changeup strike and 1 left out a slider chase-down. Both options are compared side by side in `v14/job10i/park_optionA.md`.

## Pass rules and results (`v14/job10i/PASS_RULES.md`, committed in 0970ca3b, not changed)

| # | Rule | Result |
|---|---|---|
| 1 | Guard 0 failures | ok (pasted below) |
| 2 | Engine tests ALL TESTS PASSED | ok (tests 1-51 and 62-66; 52 retired) |
| 3 | Tests 19 and 20 text unchanged | ok (`tests19_20.txt`) |
| 4 | Hard rules on every measured call | ok: 3-0/3-1 8,000 calls; grid 34,560 situations, 69,120 calls over both engines; games 0 breaks on today's and job 10i's calls; read-through rows at 3-0/3-1 |
| 5 | B4: zero chase-ups with a better close non-starter left out | ok: 0 (`b4grid.txt`) |
| 6 | Every changed call is a group-3 call that keeps a better non-starter | ok: read-through check (c) (rows 18, 27), 3-0/3-1 check (b), games 0 / 0 |
| 7 | Read-through old side = job 10f's page; generator unchanged | ok: 42 of 42; generator sha256 the same |
| 8 | `poolOf` = the engine's own pool | ok: 42 rows on both engines; 33,890 random situations (of 40,000 drawn; 6,110 skipped as game over or a chase coach spot at 2-0/3-0/3-1) on both engines; grid 34,560 situations, 69,120 calls over both engines |
| 9 | Variant `c2` is the new engine | ok: text equal; 33,890 random situations, 0 differ; 366,986 game states, 0 differ |
| 10 | Bundle and `app/engine.js` unchanged | ok (`hashes.txt`: bundle 7c9f5b16…, own hash 74ae6669…; engine.js 6ed771bb…) |
| 11 | Serial = parallel | ok: 11 of 11 part files equal (`serial_vs_parallel.txt`) |

## Tests changed and added (`app/engine_v14_test.js`)

**Changed**, each because the change needs it:
- `drawPool` (:178) is the test file's own copy of the pool rule. Its group 3 now follows option B: starters, plus calls that start nothing and are better than the worst starter.
  - It now takes the result's `why.game.decided`, because "better" depends on it.
  - The new helper `gapsOf` (:173) works out gaps the way the engine does.
  - Its 8 callers (tests 2, 3, 11, 14, 38, 42, and two in 45) pass `why.game.decided`; nothing else in those tests changed.
- Test 52 is retired, with its reason (:2274-2279). Its own comment asks that a job that changes calls on purpose retire it. Test 65 now pins the engine to START's everywhere the change does not reach.
- Tests 28, 34, 38 and 45 needed nothing beyond the `drawPool` argument.
- The header comment names job 10i and the fix.

**Added**, tests 62-66:
- **62. B4.**
  - Fixed cases (FB+SL 91, FB+CB 102): the better fastball strike is always in the draw, and the draws over 200 seeds follow that draw.
  - Grid sample (2,880 calls): no fastball chase-up with a better call that starts nothing left out.
- **63. The draw is the starters plus the calls that start nothing and are better than the worst starter.**
  - 960 random group-3 results: 613 are the starters only, 347 also hold a better call; 3,660 draws replayed.
  - A tie with the worst starter goes to the setup: two identical fastballs, one with strike grade 1, on a test bundle where the fastball strike-grade spread is 0. 36 tied cases, 100 seeds each.
  - (Changed in the fix: the first half used to say "best close call is a starter → draw = starters only", which no longer holds under option B.)
- **64. 20,000 random situations.**
  - The draw equals the rule recomputed on its own.
  - Every call better than the worst starter is in.
  - Hard rules hold, and the same inputs give the same result.
  - 10,010 draws replayed.
- **65. Same as START's engine elsewhere.** Compared with START's engine (`git show 677976a7`) on 40,000 random situations, the result is identical once `code_version` is taken out, in four places: groups 1 and 2, the all-calls group, and group-3 draws with no better pitch that starts nothing.
- **66. Reason line and label.**
  - The new sentence appears exactly when a group-3 draw holds a call that starts nothing and leaves some close call out; other group-3 results keep their old sentence.
  - The label is the one the old rules give for the called pitch (337 checked).

A note on tests 62 and 63: they compare values, while the engine compares gaps (the best value minus each value). The two orders are the same by definition and never differed in any sample. This is harmless, and the tests are unchanged.

**Breakages** (`v14/job10i/breakages.txt`). The unbroken engine passes tests 62-66. Each breakage fails at least one:

| Breakage | Tests that fail |
|---|---|
| Draw = setup calls again | 62, 63, 64, 66 |
| Group 3 keeps every close call | 63, 64, 65, 66 |
| A tie goes to the call that starts nothing | 63, 65 |
| Compared against the best setup call (option A) | 62, 63, 64, 66 |
| New sentence never shown | 66 |
| New sentence for every group-3 draw | 65, 66 |

## Guard and engine tests, run fresh on commit caf6c27e (saved in 0e8dd6fa as `v14/job10i/guard_after.txt` and `test_after.txt`)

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

`node app/engine_v14_test.js` (the result lines; the indented REPORT lines between them are in `v14/job10i/test_after.txt`):
```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (54 calls checked, alpha per call 1.85e-5, smallest p 3.10e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 212)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 2.2e-16), group 200 (1.1e-16), grade 200 (1.7e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1404 strike calls, 20 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.882 ms, slowest 16.458 ms)
ok   14 reason lines (878 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 106 with the option, 108 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (2 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (453 fastball strikes with no setup spot and no start (untagged, rev 17), 157 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2013, starters 840; door spots 942, setup spots 560)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 307, starters 957)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 317, missed 5800, starts 989, all 9799)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9322 other close calls checked; picked calls start S1 193, S2 160, S3 667, S4 170, S7 173, S9 124)
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7642 labels, each one fixed sentence (door 982, finishes 329, missed 5573, starts 758); setup 4 start sentence 100, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by HS kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 938 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (29 say finishes, 36 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 91, FB+CB 102 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 16 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (960 random group-3 results (pool = the starters only 613, with a better call that starts nothing 347; 3660 draws replayed); 36 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 1001, pool keeps a better non-starter 401; 10010 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 502, missed 11760, all 19503, starts with no better non-starter 1292; group 3 keeping a better non-starter 750 (of them 750 differ: call or reason line))
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 142; pool keeps a non-starter but no call left out (no group sentence) 195; old sentences kept: several 26, one 130; labels checked 337 (of them the call starts nothing open 211))
ALL TESTS PASSED
```

## Files changed

- `app/engine_v14.js`: group 3 (:1176-1184); the reason line (:1130, the `better` flag :1266); `CODE_VERSION` ('engine_v14 job10i (contract rev 19)'); the header revision.
- `docs/SPEC_v14_output_contract.md`: revision 19.
  - Status line.
  - 4.2 step 4 item (3): option B, with Drew's ruling word for word. It says the close test and every number are unchanged, and notes the first build.
  - The 6.1 sentence and the change-log line.
  - Wording fix (review, `caf6c27e`): 4.2 step 4 (3) said "When every close call that starts nothing is no better than every starter, the pool is exactly the starters", which can be misread. It now says "When no close call that starts nothing is better than W (so none is better than any starter), the pool is exactly the starters". The meaning is the same.
- `app/engine_v14_test.js`: as listed above.
- `v14/job10e/lib.js`:
  - `poolOf(d, B, decided)` follows revision 19 (option B); `poolOf18` keeps the old rule.
  - Variant `c2` added; its text is exactly the new code, and that is checked.
  - `'on'` (no edits) no longer needs the three filter lines.
  - Every variant edit must be found exactly once.
  - `poolStats` is told which pool rule to use.
- `v14/job10e/games.js`: `c2` is paired on the `on` path (columns `c2_*`), plus the `--c2check` option. In the review fixes it gained two columns, `c2_edge` and `c2_boost`, for `edges.js`. The games were rerun, and the summary is unchanged (`v14/job10i/games_rerun_same.txt`).
- `lib.poolOf` renamed to `lib.poolOf18`, so these scripts for older engines keep their rule:
  - `v14/job10c2/readthrough.js`
  - `v14/job10d/{brake_off,notes,readthrough}.js`
  - `v14/job10e/{readthrough,selfcheck}.js`
  - `v14/job10e2/b4grid.js`
  - `v14/job10f/compare.js`, `v14/job10g/compare.js`
- New scripts in `v14/job10i/`: `PASS_RULES.md`, `common.js`, `compare.js`, `checks.js`, `games_summary.js`, `threeball.js`, `b4grid.js`, `b4left.js`, `park_optionA.js` (first written as `park_optionB.js`, turned round after the fix; option C added in the review fixes), `breakages.js`, `edges.js` (review fixes).
- New outputs in `v14/job10i/`: `readthrough.json`, `compare.txt`, `checks.txt`, `games.json`, `games.md`, `games_summary.txt`, `threeball.*`, `b4grid.*`, `b4left.md`, `park_optionA.md`, `breakages.txt`, `edges.md`, `edges.txt`, `games_rerun_same.txt`, `serial_vs_parallel.txt`, `hashes.txt`, `tests19_20.txt`, `guard_after.txt`, `test_after.txt`.
- New: `v14/READTHROUGH_job10i.md`.
- Part files: under `$PITCHIQ_DATA/fits/v14/job10i/fix/`; the review rerun, with the edge columns, is under `$PITCHIQ_DATA/fits/v14/job10i/review/`. START's engine copy is at `$PITCHIQ_DATA/fits/v14/job10i/engine_old.js`.

## Fixes I made (technical)

- `lib.loadEngine(.., 'on')` refused any engine without the old group-3 line, so it could not load this job's engine. `'on'` makes no edits, so it now skips that check.
- `lib.poolOf` needs `decided` for group 3 and throws if it is not given. Older scripts that call it on older engines now call `poolOf18`, so their results stay the same.
- `poolStats` is told which pool rule to use. The games' `on`/`off`/`none`/`startlabel` paths all run on START's engine, so they keep the revision-18 pool numbers.
- In the first build, two bugs in my own new tests:
  - Test 65 used a bundle loaded by the new engine with START's engine. It now has START's engine load the same bundle text itself.
  - Test 66 required the group sentence to end the reason line, but a game or on-deck sentence can follow it. It now checks that the line contains the sentence.

## Decided by the loop

1. **Reading of the ruling.**
   - What was open: what "starting a setup never overrides a better pitch" means for the draw when the best close call starts a setup.
   - What was chosen: option B. A pitch that starts nothing stays in the draw when it is better than the worst setup call, and a tie goes to the setup.
   - Why closest: the loop manager's addendum (dfec9cc2). Option A (compare with the best setup call) was built first and failed pass rule 5 (21 cases, one of them B4's own pattern). Option B is the reading under which the ruling's B4 sentence holds.
   - Where: `app/engine_v14.js:1176-1184`.
   - Process point (both reviews): option A failed pass rule 5. The prompt says a failed pass rule means PARK. Instead of parking, the loop manager chose option B (dfec9cc2) and the job went on. Drew is to confirm both the reading and that step.
   - **Flagged**: it changes calls.
2. **Reason-line wording.**
   - What was open: the sentence for a group-3 draw that holds a call that starts nothing.
   - What was chosen: "Mixing among the close calls that start a setup and the ones better than at least one of them."
   - Why: the first sentence ("…and the ones better than them") became untrue under option B, because the kept call need only beat one setup call. Only "at least one of" was added. It is passed through the existing `r` object as `better`.
   - Where: `app/engine_v14.js:1130, 1266`.
   - No call changes.
3. **No group sentence when the draw is every close call.**
   - What was open: whether to add a group sentence when a group-3 draw holds a pitch that starts nothing but leaves no close call out (rows 18 and 27; 195 of test 66's sample).
   - What was chosen: no group sentence, as before.
   - Why: the existing rule shows a group sentence only when the setup rule left a call out (`r.n_close > r.close.length`, unchanged).
   - Where: `app/engine_v14.js:1125`.
   - No call changes.
4. **`draw.among` stays 'starts' when the group-3 draw is the whole close list.**
   - What was open: rows 18 and 27 draw from every close call, yet group 3 decided the draw.
   - What was chosen: `draw.among` stays 'starts' there.
   - Why: group 3 is the group that decided the draw. The existing group names are unchanged, and no new value was added.
   - Where: `app/engine_v14.js:1182`.
   - No call changes.
5. **Retiring test 52.**
   - What was chosen: retire it, with its reason.
   - Why: its own comment asks for this when a job changes calls on purpose.
   - Where: `app/engine_v14_test.js:2274-2279`.
   - No call changes.

## What I could not do

Nothing is outstanding. One small note: pass rules 8 and 9 name 40,000 random situations. 40,000 were drawn, but only 33,890 could be called; the other 6,110 were game-over or carried a chase coach spot at 2-0, 3-0 or 3-1, which the engine refuses.

One question is for Drew, not the loop: whether "too close to tell apart" should get more room than any edge at all (see "What the ruling's two sentences do together"). That would need a new cutoff, which the ruling rules out.
