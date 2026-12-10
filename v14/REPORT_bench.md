# V1.4 job BENCH (round 5): speed-test page rebuilt on the current engine

> Written by the builder; its tool refused the file, so the loop manager saved its text verbatim. The guard and engine-test blocks are the committed `v14/bench/guard_after.txt` and `v14/bench/test_after.txt` (commit c7e0f628), run fresh on aa4cf4fd; the loop manager pasted the full test output where the builder asked.

**Status: PASS.** Every pass rule in `v14/bench/PASS_RULES.md` holds. The rules and scripts were committed in 9b461146, before the page was rebuilt (16afa316) and before any measurement or test run. The rules have not changed since.

## Answer

- **Rebuilt: yes.** `app/engine_v14_bench.html` was rebuilt by the existing builder (`node app/engine_v14_bench_build.js`, unchanged). It now carries `engine_v14 job10l (contract rev 22)`; before, it carried `engine_v14 job10g (contract rev 18)`.
- **Byte equality: yes.**
  - The page's engine is `app/engine_v14.js` byte for byte: both sha256 b8edccec9de971a3..., 70,295 bytes.
  - The page's bundle is `app/engine_v14_bundle.json` byte for byte: both sha256 7c9f5b168c87f2e1..., 1,014,979 bytes.
- **Calls changed: 0 everywhere.** The engine taken out of the page was compared with `app/engine_v14.js` on every field of the result:

| Where | Situations | Whole results differing | Calls changed |
|---|---|---|---|
| Random (test generator, `rngFrom(20261210)`) | 20,000 | 0 | 0 |
| Read-through states | 42 | 0 | 0 |
| 3-0 stream (`rngFrom(20261207)`) | 2,000 | 0 | 0 |
| 3-1 stream (`rngFrom(20261207)`) | 2,000 | 0 | 0 |
| Plain / real games | not run | 0 by identity (same engine text) | 0 by identity |

- **No chase pitch at 3-0 or 3-1.** All 8,000 calls (both engines) were intent strike with no spot: 0 chase calls, 0 hard-rule breaks.
- **The page runs.** I ran its own runner in Node with a stand-in for `document`, `performance` and `navigator` (no browser). It made 200 calls with no error and printed median 0.64 ms, slowest 3.20 ms, "PASS".

## Pass rules

1. **Byte equality** (`v14/bench/equality.txt`): ok, as above.
   - The builder writes `<script>\n` + engine + `\n</script>` and does nothing else to the engine text. So the engine is compared with those two newlines dropped.
   - `CODE_VERSION` in the page is the file's: `engine_v14 job10l (contract rev 22)`.
2. **0 calls changed** (`v14/bench/calls.json`): ok.
   - Random set: 22,920 drawn, 2,920 skipped because the game was over.
   - 464 of the 20,000 have coach choices that both engines refuse (a chase spot at 2-0, 3-0 or 3-1 without pitch-around). For those, the refusal message counts as the output, and it is the same on both engines.
   - Read-through and 3-0/3-1: 0 refusals.
   - The 3-0/3-1 stream is job 10l's: 27,992 drawn, 3,745 over, 75 dropped. These match `v14/job10l/threeball.json`.
3. **Hard rules at 3-0 / 3-1:** ok (8,000 calls).
4. **Games:** 0 by identity. The byte equality is rule 1.
5. **Page runner** (`v14/bench/runner.txt`): ok.

```
bundle 74ae666977c6... loaded and hash checked in 39 ms
200 calls (6 pitches, 120-pitch log):
  median  0.64 ms
  slowest 3.20 ms
  bar: under 2000 ms per call -> PASS
device: Node v24.18.0 (vm stand-in, win32)
---
error: none
call_v14 called 200 times
```

6. **Old page vs new** (`equality.txt`): the old page's engine (sha256 1f8d8e41...) is not the current engine. Its bundle was already the current one.

```
- var CODE_VERSION = 'engine_v14 job10g (contract rev 18)';
+ var CODE_VERSION = 'engine_v14 job10l (contract rev 22)';
```

7. **Guard and tests:** guard 0 failures, tests ALL TESTS PASSED (below).
   - Tests 19 and 20: text same as at START, and both print ok.
   - `node v14/bench/checks.js`: `app/engine_v14.js`, `app/engine_v14_bundle.json` and `app/engine.js` are all "unchanged" since START.
8. **Test 13 breakages** (`v14/bench/breakages.txt`): ok.

## Test 13's change and breakages

- **Before:** the line at START (`app/engine_v14_test.js:783`) checked only that the page contained the engine's last 30 lines and the bundle hash.
- **Now:** two lines (:787-788) check that the page contains `<script>\n` + the whole engine text + `\n</script>`, and `<script type="application/json" id="bundle">` + the whole bundle text + `</script>`, exactly as the builder writes them.
- **Reason:** the page went stale and nothing caught it. This job's change requires the edit (hard limit 5).
- I also added two comment lines to the header (lines 22-23).

| Page given to test 13 | New test 13 | START's test 13 (shown, not judged) |
|---|---|---|
| Old page (START's, job 10g engine) | FAIL ("bench page does not inline the whole current engine") | ok |
| Rebuilt page, one character of its engine changed ("V1.4" -> "V1.5" in line 1) | FAIL | ok |
| Rebuilt page as it is | ok | ok |

## Guard (fresh, commit aa4cf4fd)

```
aa4cf4fdab0f65c0678d5ead04d9e9b8e224885e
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
guard exit 0
```

## `node app/engine_v14_test.js` (fresh, commit aa4cf4fd; `v14/bench/test_after.txt`, full)

```
aa4cf4fdab0f65c0678d5ead04d9e9b8e224885e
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
     speed in Node: median 0.663 ms, slowest 9.056 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.663 ms, slowest 9.056 ms)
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
test exit 0
```

(0 FAIL lines. An earlier full run on 16afa316 also ended ALL TESTS PASSED.)

aa4cf4fd is the last commit that changes code or measurement outputs. c7e0f628 adds only the two output files, and the report commit adds only this file.

## Files changed

- `app/engine_v14_bench.html`: rebuilt; sha256 c3b4fe4b... -> 451a5f60...
- `app/engine_v14_test.js`: in test 13, two assert lines replace one; two header comment lines added.
- `v14/bench/` (new):
  - scripts and rules: `PASS_RULES.md`, `lib.js`, `equality.js`, `calls.js`, `runner.js`, `checks.js`, `breakages.js`
  - outputs: `equality.txt`, `calls.json`, `runner.txt`, `breakages.txt`, `guard_after.txt`, `test_after.txt`
- `v14/REPORT_bench.md`: this file.

Not changed: `app/engine_v14.js`, `app/engine_v14_bundle.json`, `app/engine.js`, the builder, the contract.

## Fixes I made

- **`v14/bench/calls.js` (ebc22c5e).** Its first run stopped with an error on the first random situation whose coach choices the engine refuses ("chase spots at 2-0, 3-0 and 3-1 need pitch-around"). No count had been printed.
  - The test file's generator draws such choices, and the test file skips them.
  - To keep the pass rule's wording (20,000 situations, own coach choices, only "over" ones skipped), the script now records a refusal as that engine's output and compares it like any result.
  - 464 of the 20,000 are refused by both engines with the same message. The pass rule was not changed.
- **`v14/bench/breakages.js` (ebc22c5e).** It did not print test 13's "ok" line, because the test file puts extra spaces after "ok". The pattern now allows those spaces. Only the printing changed; the pass/fail result is judged the same way.

## Decided by the loop

- **Test 13 checks the whole page text.**
  - Open: how to stop the page going stale unnoticed.
  - Chosen: test 13 checks that the page contains the whole engine text and the whole bundle text, exactly as the builder inlines them.
  - Why closest: it is the smallest change to the existing check. There is no new test and no rebuild inside the test.
  - No call changes. `app/engine_v14_test.js:787-788`.
- **"Prints 200 timings".**
  - Open: the page's runner times 200 calls but prints only the median and the slowest, not 200 lines.
  - Chosen: the check counts 200 `call_v14` calls and requires the median, slowest and bar lines. The runner's own output is unchanged.
  - Why closest: it leaves the existing builder as it is. `v14/bench/runner.js`, PASS_RULES rule 5.
- **Refused coach choices in the random set.**
  - Chosen: the refusal is compared as the output instead of skipping the situation (see "Fixes I made").
  - No call changes. `v14/bench/calls.js`, function `run`/`pair`.
- **No browser.** The page runner was checked in Node only (vm with stand-ins), as the prompt allows.
