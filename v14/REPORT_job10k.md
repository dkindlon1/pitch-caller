> Written by the builder; its tool refused the file, so the loop manager saved its text verbatim (only this note added; the engine-test block is the committed `v14/job10k/test_after.txt`, which is the same text the builder pasted).

# V1.4 job 10k (round 4, job L4): setup 4 label wording

**Status: PASS.** Every pass rule in `v14/job10k/PASS_RULES.md` holds. The rules were committed in 4ee2e857, before any measurement and before the test file was run, and have not changed since. The guard shows 0 failures and the engine tests end ALL TESTS PASSED. Both were run fresh on 2f9c0a80; the final commit 8d1158b2 adds only their output files (`v14/job10k/guard_after.txt`, `test_after.txt`).

Drew's ruling (Dec 9):

> 3. Setup 4 label: change the wording to "Off-speed again: sets up the fastball."

## Answer

**The new sentence.** Setup 4's start sentence is now "Off-speed again: sets up the fastball." It used to be "Good setup pitch: second off-speed in a row sets up the fastball." When the setup was already used against this hitter, it reads "Off-speed again: sets up the fastball (he's seen this one)." (`app/engine_v14.js:665`).

**Calls changed** (same states, same seeds, START's engine against the new one). A call is the pitch, intent and spot. The draw (close list, values, weights, marks and group) was compared too.

| Where | Calls | Calls changed | Draws changed | Other fields changed (all but label and code_version) |
|---|---|---|---|---|
| Plain games (World P) | 182,673 | **0** | 0 | 0 |
| Real games (World R, 2022-23 game situations) | 185,239 | **0** | 0 | 0 |
| 3-0 stream | 2,000 | **0** | 0 | 0 |
| 3-1 stream | 2,000 | **0** | 0 | 0 |
| Read-through | 42 | **0** | 0 | 0 |

**Labels changed, and where.** Every changed label is the old setup 4 sentence turned into the new one, with the same ending. None are anything else.

| Where | Labels changed | With "(he's seen this one)" | On a third-or-later off-speed pitch in a row |
|---|---|---|---|
| Plain games | 7,084 of 182,673 | 875 | 3,512 (49.6%) |
| Real games | 7,643 of 185,239 | 1,362 | 3,990 (52.2%) |
| 3-0 / 3-1 | 0 of 4,000 | 0 | 0 |
| Read-through | 0 of 42 | 0 | 0 |

"Third-or-later off-speed pitch in a row" uses test 41's measure. The two pitches before the call came in this at-bat, from this pitcher, and both were off-speed, and the call is off-speed too. On those calls the old sentence said "second off-speed in a row", which was wrong. The new sentence is true there too. This was the round-2 point that the ruling answers.

**Read-through rows whose label or call changed: none.** No row of the 42 carries the setup 4 start sentence, at START or now, so the page is the same row for row (`v14/READTHROUGH_job10k.md`).

**3-0 and 3-1:** 0 of 2,000 calls changed at each count. The hard rules (intent strike, no spot, so no chase pitch) hold on all 8,000 calls (2 engines x 4,000), with 0 chase calls.

## Pass rules and results (`v14/job10k/PASS_RULES.md`, committed in 4ee2e857, not changed)

| # | Rule | Result |
|---|---|---|
| 1 | Guard 0 failures; tests ALL TESTS PASSED on the final commit | ok (pasted below) |
| 2 | Tests 19 and 20 text unchanged since START, and passing | ok (`checks.js`: 19 same, 13,034 chars; 20 same, 7,273 chars; both print ok) |
| 3 | Bundle and `app/engine.js` unchanged | ok (bundle 7c9f5b16..., own hash 74ae6669...; engine.js 6ed771bb..., at START and now) |
| 4 | 0 calls and 0 draws changed everywhere measured | ok (read-through (c); games P and R; 3-0/3-1 (b)) |
| 5 | Every changed label is the rewording; nothing else differs but code_version | ok (14,727 game labels, all the rewording; 0 other fields) |
| 6 | Read-through old side = job 10i's page; new side = it but for the rewording | ok (checks (a), (b): 42 of 42) |
| 7 | Hard rules on every measured call | ok (3-0/3-1 8,000 calls; games 0 breaks in 735,824 calls over both engines; read-through rows at 3-0/3-1) |
| 8 | Serial = parallel | ok (11 of 11 part files, tasks 0, 10, ..., 100, same sha256) |
| 9 | Each breakage fails a test; the unbroken engine passes | ok (`breakages.txt`) |

## Tests changed and added (`app/engine_v14_test.js`)

**Changed.** Each change was needed because the sentence changed:
- **Test 41, expected string** (:1857): `STA[3]` now holds the new sentence.
- **Test 41, starts check** (:1886-1887): this check picked out starts sentences by the prefix `/^Good setup pitch/`. The new sentence does not begin that way, so it would have fallen into the finishes check and failed. The check now names the starts sentences one by one (`STA`, with or without the ending). The rule it checks is the same.
- **Test 41, report message** (:1899): it now quotes the new sentence.
- **Test 65** (:2528-2537): this test compares the whole result with START10I's engine (677976a7), which still has the old sentence. Before comparing, that engine's setup 4 sentence is read as the new one, with the same ending. Nothing else in the test changed.
- **Test 66, expected string** (:2574): `STAW[4]` now holds the new sentence.
- **Header comment:** a line for job 10k.

**Added: test 72** (:2619-2649). It runs 20,000 gen38 situations (rngFrom(20261210)) through the new engine and through START's engine (836fefb8, read with `git show`, sha256 af5657a4... checked, same bundle text). Every output except the label must be equal (code_version taken out), which covers the call, spot, draw, close list and reason line. The label must equal START's, except where START's label is the old setup 4 sentence: there the new label must be the new sentence with the same ending. At least 20 changed labels are needed, at least 1 of them with the ending. Result: 16,996 calls, 106 labels changed (2 with the ending), 16,890 unchanged.

## Breakages (`v14/job10k/breakages.js`, output `v14/job10k/breakages.txt`)

Each breakage was run on its own engine copy under `$PITCHIQ_DATA/fits/v14/job10k/breakages/`, against tests 41, 65, 66 and 72:
- Unbroken engine: all 4 pass.
- Typo in the new words ("set up" instead of "sets up"): caught by 41, 65, 66 and 72.
- Ending dropped for setup 4: caught by 65 and 72.
- Setup 3's sentence changed ("sets up the changeup." instead of "sets up the changeup next."): caught by 41, 65, 66 and 72.

## Guard output (fresh, commit 2f9c0a80)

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

## `node app/engine_v14_test.js` output (fresh, commit 2f9c0a80; full text in `v14/job10k/test_after.txt`)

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
     speed in Node: median 0.631 ms, slowest 4.564 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.631 ms, slowest 4.564 ms)
ok   14 reason lines (878 of 2,000 drawn)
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
     28 REPORT 16947 calls: draw among finishers 2013, among starters 840; door spots 942, setup spots 560
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2013, starters 840; door spots 942, setup spots 560)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (40 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 307, among starters 957
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 307, starters 957)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (148 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 317, missed pitch 5800, starters 989, all 9799; spot sources null 8587, coach 3042, door 901, pro data 4110, setup 265
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 317, missed 5800, starts 989, all 9799)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 456 untagged (no spot, no "fastball in / up" label), 81 riding (spot up, starts 1), 47 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 661, S2 333, S3 1597, S4 349, S7 241, S9 278. Picked calls that start each setup: S1 193, S2 160, S3 667, S4 170, S7 173, S9 124
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9322 other close calls checked; picked calls start S1 193, S2 160, S3 667, S4 170, S7 173, S9 124)
     41 REPORT 16960 calls, 7642 with a label (door 982, finishes 329, missed pitch 5573, starts 758). The setup 4 start sentence ("Off-speed again: sets up the fastball.") shows on 100 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7642 labels, each one fixed sentence (door 982, finishes 329, missed 5573, starts 758); setup 4 start sentence 100, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by HS kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 938 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (29 say finishes, 36 say starts))
ok   46 piece 6 applies on the next pitch after a fastball swing-and-miss or foul, same at-bat (24 cases (FB / SI / FC before; whiff / foul; p1 / p2; alone / after a ball and a called strike): x6 = 1 on SL, CB, CH and 0 on FB, SI, FC; hand formula within 1e-15; late_fastball true)
ok   47 piece 6 applies at no other time (10 cases: empty log; fastball called; fastball ball; fastball in play; slider whiff; curveball foul; changeup whiff; two pitches later; the next at-bat; another hitter)
     48 REPORT slider whiff then fastball foul, 0-2: real bundle: Slider chase_down, group missed, label "Back to the pitch he missed earlier."; p6_whiff = 0: Slider chase_down, group missed, label "Back to the pitch he missed earlier."
ok   48 piece 6 with the missed-pitch piece on the same pitch: the two whiff shifts add before the one rescale (slider x4 = 1 and x6 = 1 (hand formula within 1e-15); curveball x4 = 0, x6 = 1; fastball x6 = 0)
ok   49 piece 6's size is the bundle's number, and only the bundle's (shift on the whiff log-odds -0.125477204260402 = bundle -0.12547720426040193 (within 1e-12); doubled bundle gives -0.25095440852080375; removed or string refused)
ok   50 piece 6 adds no words, and the late-on-the-fastball tap still moves nothing (24 cases with the piece on: no words about it; tap on against off in 201 situations: only the tap's note differs)
     51 REPORT 16905 situations: the trigger held in 695; in 17 of those the call (pitch or intent) differs between the real bundle and p6_whiff = 0
ok   51 with p6_whiff = 0, piece 6 is gone (16905 situations, 59535 arsenal pitches: two-piece formula within 1e-15 at p6_whiff = 0; no trigger -> same result)
ok   62 B4: a fastball chase-up is never called over a better close call that starts nothing, just to start a setup (fixed cases: FB+SL 91, FB+CB 102 (the Fastball strike in the pool every time; 200 seeds replayed on 3 of each); grid sample 2880 calls, 16 fastball chase-ups, none with a better non-starter left out)
ok   63 the pool is the starters plus the calls that start nothing and are better than the worst starter; a tie goes to the starter (960 random group-3 results (pool = the starters only 613, with a better call that starts nothing 347; 3660 draws replayed); 36 tied cases (e.g. 0-0, 0 out, inning 1; 0-0, 0 out, inning 3): the tie went to the starter in 100 seeds each)
     64 REPORT 16902 calls: group 3 decided 1001, of them the pool keeps a better call that starts nothing 401
ok   64 20,000 random situations: the pool is the rule (option B), recomputed; better calls stay; hard rules; same inputs same result (16902 calls; group 3 1001, pool keeps a better non-starter 401; 10010 draws replayed from the recomputed pool)
ok   65 groups 1 and 2, and a pool with no better non-starter, are START's engine exactly (same as START's engine (code_version taken out): finishes 502, missed 11760, all 19503, starts with no better non-starter 1292; group 3 keeping a better non-starter 750 (of them 750 differ: call or reason line))
ok   66 the reason line names the better calls; the label is the one the old rules give for the call (new sentence 142; pool keeps a non-starter but no call left out (no group sentence) 195; old sentences kept: several 26, one 130; labels checked 337 (of them the call starts nothing open 211))
ok   72 setup 4 wording only: every output but the label is START's engine; the label changes only from the old setup 4 sentence to the new (16996 calls, every output but the label equal to START's engine (code_version taken out); labels changed 106 (with "(he's seen this one)" 2), all old setup 4 sentence -> new; unchanged 16890)
ALL TESTS PASSED
exit 0
```

## Files changed

- `app/engine_v14.js`: `START_WORDS[4]` and `CODE_VERSION` ('engine_v14 job10k (contract rev 20)'). Nothing else changed.
- `app/engine_v14_test.js`: tests 41, 65 and 66 as listed above; test 72; header comment.
- `docs/SPEC_v14_output_contract.md`: status line set to revision 20; a 6.1a note with Drew's ruling quoted; the change-log line "Dec 10 (revision 20, Drew, Dec 9: ruling 3): wording only; no call changes".
- `v14/job10k/`: `PASS_RULES.md`, `engines.js`, `readthrough.js`, `games.js`, `games_summary.js`, `threeball.js`, `checks.js`, `breakages.js`, and outputs (`readthrough.json`, `games.json`, `games.md`, `threeball.json`, `threeball.md`, `breakages.txt`, `guard_after.txt`, `test_after.txt`).
- `v14/READTHROUGH_job10k.md`; `v14/REPORT_job10k.md` (this file).
- Data, outside git: `$PITCHIQ_DATA/fits/v14/job10k/engine_old.js` (START's engine, sha256 af5657a4...), `games/parts` (108 part files), `games/serial` (11), `breakages/`.

## Fixes I made

- `v14/job10k/breakages.js` (fixed in 2f9c0a80, before it produced any output): the text it searched for in the engine was written with a single backslash in a JavaScript string (`/\.$/`). JavaScript read that as `/.$/`, so the "ending dropped" breakage could not find its line and the script stopped before running anything. Fixed to `/\\.$/`. No pass rule or check changed.

## Decided by the loop

1. **The ruling's words are the whole sentence.** Open: should the new words follow "Good setup pitch:" or replace it? Chosen: they replace it, giving "Off-speed again: sets up the fastball." This is the prompt's reading (section 2) and the ruling's words exactly. No call changes either way (`app/engine_v14.js:665`).
2. **Test 41's starts check** (`app/engine_v14_test.js:1886-1887`). Open: the check found starts sentences by the prefix "Good setup pitch", which the new sentence no longer has. Chosen: name the starts sentences from the test's own `STA` list. This is closest to the existing test: same list, same assertion, and it catches the same mistakes.
3. **Test 65 reads START10I's old sentence as the new** (`app/engine_v14_test.js:2528-2537`). Open: test 65 compares whole results with an older engine (677976a7) that has the old wording, so every setup 4 start label would count as a difference. Chosen: reword that engine's label before comparing, and keep every other field of the comparison as it is.
4. **Read-through new-side check** (`v14/job10k/readthrough.js` check (b)). Open: the prompt says the new side must equal job 10i's new side, but a setup 4 label would differ by design. Chosen: equal on every field, with the label allowed to differ only by the rewording. No row carried the sentence, so in fact the new side equals job 10i's page exactly.
5. **Old-wording checks in earlier scripts no longer match.** `v14/job10e/readthrough.js:59-61` and `v14/job10d/readthrough.js:104` look for "second off-speed in a row" in labels. They would now find nothing on the new engine. They belong to closed jobs and are outside this job's scope, so they are left as they are.
6. **"A call changed" includes the draw.** Chosen: the pitch, intent and spot, plus the whole draw object (close list, values, weights, marks, u, group, used). This covers the prompt's "pitch, intent, spot, draw chances, close list".

## Not done

- Nothing in this job was left undone. `app/engine_v14_bench.html` still carries an older engine (job 10g). It was not touched, because it is outside this job's scope and test 13 still passes.
