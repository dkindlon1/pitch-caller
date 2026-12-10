> Written by the builder; its tool refused the file, so the loop manager saved its text verbatim (only this note added; the guard and engine-test blocks are the committed `v14/job10l/guard_after.txt` and `test_after.txt`, the same text the builder pasted).

# V1.4 job 10l (round 5, job L5): setup 4 label wording, second version

**Status: PASS.** Every pass rule in `v14/job10l/PASS_RULES.md` holds. The rules and scripts were committed in 3b56b088 (with the engine, test and contract change), before any measurement and before the test file was run, and have not changed since. The guard shows 0 failures and the engine tests end ALL TESTS PASSED, both run fresh on 3b56b088 (the final engine commit; ee0b0bf8 adds only their outputs and the measurement outputs).

Drew's ruling (Dec 10):

> 4. Setup 4 label: use "Good setup pitch: off-speed again sets up the fastball." This matches the other setup labels
> and replaces the round 4 wording.

## Answer

**The new sentence.** Setup 4's start sentence is now "Good setup pitch: off-speed again sets up the fastball." It was "Off-speed again: sets up the fastball." (round 4). When the setup was already used against this hitter it reads "Good setup pitch: off-speed again sets up the fastball (he's seen this one)." (`app/engine_v14.js:666`).

**Calls changed** (same states, same seeds, START's engine 43255ddb against the new one). A call is pitch, intent and spot; the whole draw (close list, values, weights, marks, u, group, used) was compared too.

| Where | Calls | Calls changed | Draws changed | Other fields changed (all but label and code_version) |
|---|---|---|---|---|
| Plain games (World P) | 182,673 | **0** | 0 | 0 |
| Real games (World R, 2022-23 game situations) | 185,239 | **0** | 0 | 0 |
| 3-0 stream | 2,000 | **0** | 0 | 0 |
| 3-1 stream | 2,000 | **0** | 0 | 0 |
| Read-through | 42 | **0** | 0 | 0 |
| E3's two-fastball games (tasks 108-167) | 203,453 | **0** | 0 | 0 |

**Labels changed, and where.** Every changed label is round 4's sentence turned into the new one, with the same ending. None are anything else.

| Where | Labels changed | With "(he's seen this one)" | On a third-or-later off-speed pitch in a row |
|---|---|---|---|
| Plain games | 7,084 of 182,673 | 875 | 3,512 |
| Real games | 7,643 of 185,239 | 1,362 | 3,990 |
| Two-fastball games | 8,230 of 203,453 | 1,532 | 3,231 |
| 3-0 / 3-1 | 0 of 4,000 | 0 | 0 |
| Read-through | 0 of 42 | 0 | 0 |

The plain and real label counts are the same as job 10k's (7,084 and 7,643): the same calls carry the setup 4 start sentence; only its words changed. The split of the two-fastball games by set and order is in `v14/job10l/games.md`. In the pitching-change games only pitcher 10's at-bats carry the sentence (pitchers 8 and 2 never get it there), so order 10-8 and order 10-2 show the same counts (their first 13 at-bats are the same games).

**Read-through rows whose label or call changed: none.** No row of the 42 carries the setup 4 start sentence, at START or now, so the page is E3's page row for row (`v14/READTHROUGH_job10l.md`).

**3-0 and 3-1:** 0 of 2,000 calls changed at each count. The hard rules (intent strike, no spot, so no chase pitch) hold on all 8,000 calls (2 engines x 4,000), with 0 chase calls.

## Pass rules and results (`v14/job10l/PASS_RULES.md`, committed in 3b56b088, not changed)

| # | Rule | Result |
|---|---|---|
| 1 | Guard 0 failures; tests ALL TESTS PASSED on the final engine commit | ok (pasted below) |
| 2 | Tests 19 and 20 text unchanged since START, and passing | ok (`checks.txt`: 19 same, 13,034 chars; 20 same, 7,273 chars; both print ok) |
| 3 | Bundle and `app/engine.js` unchanged | ok (bundle 7c9f5b16..., own hash 74ae6669...; engine.js 6ed771bb..., at START and now) |
| 4 | 0 calls and 0 draws changed everywhere measured | ok (read-through (c); games P, R and two-fastball, 168 tasks; 3-0/3-1 (b)) |
| 5 | Every changed label is the rewording; nothing else differs but code_version | ok (22,957 game labels, all the rewording; 0 other fields) |
| 6 | Read-through old side = E3's page; new side = it but for the rewording | ok (checks (a), (b): 42 of 42) |
| 7 | Hard rules on every measured call | ok (3-0/3-1 8,000 calls; games 0 breaks in 1,142,730 calls over both engines; read-through rows at 3-0/3-1) |
| 8 | Serial = parallel | ok (17 of 17 part files, tasks 0, 10, ..., 160, same sha256) |
| 9 | Each breakage fails a test; the unbroken engine passes | ok (`breakages.txt`) |

Parallel run: 168 tasks on 22 workers, 61 s, memory guard 48 GB, fixed seeds.

## Tests changed and added (`app/engine_v14_test.js`)

**Changed.** Each change was needed because the sentence changed:
- **Test 41, expected string** (`STA[3]`, :1861) and **report message** (:1903): the new sentence. Its starts check (names the starts sentences one by one, from job 10k) is unchanged; it still works with the new sentence.
- **Test 65** (:2544-2545): START10I's engine (677976a7) has the original sentence ("Good setup pitch: second off-speed in a row sets up the fastball."); it is now read as the new sentence (was read as round 4's) before comparing.
- **Test 66, expected string** (`STAW[4]`, :2590): the new sentence.
- **Test 71** (:2717-2723 helper `reword10l`, :2835): it compares whole results with START10J's engine (39fee292, job 10k's wording) wherever group 2's members are the same. That engine's round 4 sentence is read as the new one, same ending, before comparing; nothing else in the test changed. Without this, every setup 4 start label would count as a difference and fail the check.
- **Test 72** (:2649-2650): keeps its purpose (START10K's original sentence -> the current one); its new side's expected label is now the new sentence.
- **Header comment:** a line for job 10l.

**Added: test 73** (:2855-2884). 20,000 gen38 situations (rngFrom(20261218), a seed no other test uses) through the new engine and START's engine (43255ddb, read with `git show`, sha256 539cc9cd... checked, same bundle text). Every output but the label must be equal (code_version taken out). The label must equal START's, except where START's is round 4's sentence (with or without the ending): there it must be the new sentence with the same ending. At least 20 changed labels and at least 1 with the ending are required. Result: 16,942 calls, 100 labels changed (7 with the ending), 16,842 unchanged.

## Breakages (`v14/job10l/breakages.js`, output `v14/job10l/breakages.txt`)

Each run on its own engine copy under `$PITCHIQ_DATA/fits/v14/job10l/breakages/`, against tests 41, 65, 66, 71, 72 and 73:
- Unbroken engine: all 6 pass.
- Typo in the new words ("set up" for "sets up"): caught by 41, 65, 66, 71, 72 and 73.
- Ending dropped for setup 4: caught by 65, 71, 72 and 73.
- Setup 3's sentence changed ("sets up the changeup." for "sets up the changeup next."): caught by 41, 65, 66, 71, 72 and 73.

## Guard output (fresh, commit 3b56b088; `v14/job10l/guard_after.txt`)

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

## `node app/engine_v14_test.js` output (fresh, commit 3b56b088; full text in `v14/job10l/test_after.txt`, committed in ee0b0bf8)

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
     speed in Node: median 0.928 ms, slowest 11.136 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.928 ms, slowest 11.136 ms)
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
     41 REPORT 16960 calls, 7721 with a label (door 977, finishes 329, missed pitch 5652, starts 763). The setup 4 start sentence ("Good setup pitch: off-speed again sets up the fastball.") shows on 102 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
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
ok   73 setup 4 wording only (round 5): every output but the label is START's engine; the label changes only from the round 4 setup 4 sentence to the new, same ending (16942 calls, every output but the label equal to START's engine (code_version taken out); labels changed 100 (with "(he's seen this one)" 7), all round 4 setup 4 sentence -> new; unchanged 16842)
ALL TESTS PASSED
exit 0
```

## Files changed

- `app/engine_v14.js`: `START_WORDS[4]` and `CODE_VERSION` ('engine_v14 job10l (contract rev 22)'). Nothing else.
- `app/engine_v14_test.js`: tests 41, 65, 66, 71, 72 as listed; test 73; header comment.
- `docs/SPEC_v14_output_contract.md`: status line revision 22; the 6.1a note gives the new words with ruling 4 of Dec 10 quoted, round 4's note kept as history marked replaced; change-log line "Dec 10 (revision 22, Drew, Dec 10: ruling 4): wording only; no call changes".
- `v14/job10l/`: `PASS_RULES.md`, `engines.js`, `checks.js`, `readthrough.js`, `games.js`, `games_summary.js`, `threeball.js`, `breakages.js` (all copied from `v14/job10k/`; games.js takes job 10j's 168-task list) and outputs (`readthrough.json`, `games.json`, `games.md`, `threeball.json`, `threeball.md`, `breakages.txt`, `checks.txt`, `guard_after.txt`, `test_after.txt`).
- `v14/READTHROUGH_job10l.md`; `v14/REPORT_job10l.md` (this file).
- Data, outside git: `$PITCHIQ_DATA/fits/v14/job10l/engine_old.js` (START's engine, sha256 539cc9cd...), `games/parts` (168 part files), `games/serial` (17), `breakages/`.

## Fixes I made

- None after the pass-rule commit. Before it (no number had been produced), the new test 73's name had an unescaped apostrophe ("START's") that `node --check` reported as a syntax error; it was escaped as in test 72.

## Decided by the loop

1. **Contract revision number.** The branch's contract was at revision 21 (E3), as the prompt expected, so this is 22.
2. **Test 71 changed too** (`app/engine_v14_test.js:2717-2723, 2835`). Open: the prompt names tests 41, 65, 66, 72 as job 10k's set; test 71 (added by E3 after job 10k) also compares whole results with an engine that has round 4's wording. Chosen: read that engine's round 4 sentence as the new one before comparing, the same way test 65 already rewords START10I's sentence. Closest to the existing code; the check itself is unchanged.
3. **Test 41's starts check kept as job 10k left it** (`app/engine_v14_test.js:1890-1891`). The new sentence begins "Good setup pitch" again, so the old prefix check would also work, but the named list is the current code and catches the same mistakes. Its comment (from job 10k) says the sentence "no longer begins Good setup pitch"; that is now out of date but left as job 10k's history (minor, rule B).
4. **"E3's two-fastball games" = all of tasks 108-167** of `v14/job10j/games.js` (pitcher 10 alone, and the pitching changes 10-8, 8-10, 10-2, 2-10), played the same way as the plain and real games (START plays, both engines asked).
5. **Serial check covers every 10th task of all 168** (0, 10, ..., 160), so it includes two-fastball tasks 110-160.

## Not done

- Nothing in this job was left undone. (The builder's tool refused to write this report file; its text was returned to the loop manager.)
