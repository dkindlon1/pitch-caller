# V1.4 job 10d: five engine fixes (contract revision 17), no bundle change

Branch `feat/v14-partner`. Starting commit (`START`): `367c4b7299d1ed2a89ae125b0bedc1c0837265e1`. Engine `app/engine_v14.js`
(`engine_v14 job10d (contract rev 17)`). The bundle is unchanged. Nothing touches production, `main`, tags, Supabase or
V1.3's `app/engine.js`. Every remark on a read-through row is **proposed**; only Drew grades.

## 1. The answer

All five fixes are in, every pass rule holds, nothing is parked.

- **Fix 1, a call starts a setup only if its own aim fits.** Row 1: "Fastball, strike, no spot" no longer carries
  "fastball in sets up the off-speed pitch away". It starts setup 3 only, and the label is "Good setup pitch: sets up
  the changeup next." Close list before: `Fastball strike ▶start 1,2,3`; after: `Fastball strike ▶start 3`.
- **Fix 2, one label sentence.** Row 41 had three sentences; it now has the door sentence alone: "Front door sinker:
  starts at his hip, comes back over the inside corner." Rows 15, 28, 38 and 42 also went from two sentences to one.
- **Fix 3, the missed-pitch brake.** No read-through row changes from it alone (`v14/job10d/brake_off.txt`: the
  committed engine and a copy with only the brake line reverted give the same 42 rows in every field): in rows 15 and 28 the hitter's latest
  swing at the slider is still a miss, so the slider stays in the group (row 28's label is now "Back to the pitch he
  missed earlier." alone). Test 42 shows the brake: after a slider whiff, a later slider foul or ball in play takes the
  slider out of the group; pitches he took do not. In test 38's random situations the group decided 11,407 draws
  before and 5,788 now.
- **Fix 4, the cuts.** The engine no longer reads the starting weight, the location terms or the pro spot table (test
  44: a bundle without those fields gives the same result on 4,000 situations). Row 36 shows the starting weight going:
  the changeup's share of the draw moved from 84.5% to 81.8%, same call. No row's spot changed from the spot-table cut.
- **Fix 5, the typo.** Row 35's reason line: "Slider: best pitch here. Of the close calls, this one finishes a setup."

**Read-through, 42 rows, same states as job 10e:** the **call** (pitch, intent or spot) changed on **1 row** (row 27);
the **label** changed on **14 rows** (1, 11, 15, 17, 18, 26, 27, 28, 29, 30, 37, 38, 41, 42). 21 rows changed in some
field (mostly the start marks in the close list). The old engine reproduced job 10e's rows 42 of 42.

**After review: row 27 is not a one-off; fix 1 moves many calls for a pitcher with no changeup (a question for Drew,
nothing changed).** Both effects below follow fix 1 with "the filter stays" (C1) as ruled. After fix 1 an unaimed
fastball strike starts no setup that is still open, so it no longer narrows the draw, unless a changeup is in the arsenal
(setup 3) and setup 3 is not yet used against this hitter. On a grid of 720 situations per count and arsenal, both engines, same states, the calls that changed were
1,307 of 8,640 (fastball + slider) and 1,435 of 8,640 (fastball + curveball), 0 with a changeup. Sorted by old call ->
new call (`v14/job10d/chaseup_split.txt`), FB+SL / FB+CB:
- **The draw opens (largest group): 636 / 538 go to an off-speed strike, 36 / 109 to an off-speed chase-down, 0 / 1 to a
  curveball chase-away.** Before, the fastball strike was alone in the starts group and drawn 100%; now it starts
  nothing, the draw is made among all close calls, and the off-speed pitch takes the call.
- **The fastball chase-up takes the call: 325 / 481.** The chase-up can still start setup 1 (section 2 item 1 gives
  when), so it is often the only call in the starts group and drawn 100% (313 / 467 of these; the other 12 / 14, at
  0-0, share the group with the breaking-ball strike), while the better-valued fastball strike is left out. Its draw
  weight before narrowing was as small as 0.0025 (0-1).
- **0-0: 299 / 298** go from the fastball strike to the slider or curveball strike, which starts setup 9 (alone in the
  starts group in 290 / 277); 11 / 8 more go from a fastball chase-up to that breaking-ball strike.

Row 27's reason line also says "best pitch here (landing today, 10 of 16 for strikes)" on a call that ranks third by
value.

**Tests:** `ALL TESTS PASSED`, 45 `ok` lines (tests 1 to 45; 25a is replaced by 43). Tests 19 and 20 pass and their text
is unchanged. Guard: `0 failures`. Bundle file hash before and after:
`92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d`; inner hash before and after:
`bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715`.

## 2. For Drew to look at (plain facts, no grades)

1. **The one changed call, row 27 (curveball off today, 1-1).** Before: Fastball, strike, no spot. After: **Fastball,
   chase up**. This at-bat was fastball, then changeup, so setup 3 is already used against this hitter. The fastball
   strike now starts only setup 3, which no longer narrows the draw; the fastball chase-up starts setup 1 and is the
   only call left in the starts group.
   - Close list before: Fastball strike ▶start 1,2,3 96.0%; Fastball chase up ▶start 1,3 4.0%; Changeup strike (not
     drawn: outside the pool)
   - Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 100.0%;
     Changeup strike (not drawn: outside the pool)
   - Worth knowing: the fastball strike was the best-valued call (it had 96% of the draw before) and is now left out
     of the draw.
   - **After review: a general pattern, not a one-off** (a question for Drew; it follows fix 1 with "the filter stays",
     C1, as ruled). After fix 1 an unaimed fastball strike starts no setup that is still open, so it no longer narrows
     the draw, unless a changeup is in the arsenal and setup 3 is not yet used against this hitter (row 27: it starts
     setup 3, already used). Two effects, sized in section 1 from
     `v14/job10d/chaseup_split.txt`: the draw opens to all close calls and the off-speed pitch takes more calls (the
     largest group), and the fastball chase-up takes the call (the second). Exactly when the chase-up starts setup 1:
     `could_start` (`app/engine_v14.js:877-890`) gives it setup 1 at counts where setups can start (not 2-0, 2-1, 3-0,
     3-1), with no pitch-around, the game not decided, its strike grade blank or at least center, and a valid off-speed
     payoff for setup 1; `aim_fits` (`:896-902`) passes it (a chase-up counts as "up"). It counts only if setup 1 is
     not yet used against this hitter (`:1157-1161`). It is then drawn 100% only if no close call finishes a setup or
     goes back to a missed pitch, and no other close call starts an open setup: at 0-0 the slider or curveball strike
     starts setup 9, and after an off-speed pitch an off-speed call can start setup 4; then they share the group.
   - Grid (`node v14/job10d/chaseup.js > v14/job10d/chaseup.txt`): old engine = `367c4b72:app/engine_v14.js` (written
     to a temp folder outside the repo), new = `app/engine_v14.js`, same bundle, same states and draw seeds. 12 counts
     x 4 arsenals (FB+SL, FB+CB, FB+CH, FB+SL+CH), 720 situations per cell. Blank grades, no tags, no coach choices, no
     hitter grades or lineup slot. At-bat log: plain fastballs with no aim, one per ball and strike of the count
     (called strike and ball alternating, strike first), so it replays to the count. Varied per situation by a fixed
     seed per cell (20261208 + cell number): outs 0-2, each base occupied half the time, inning 1-6, score -3 to +3,
     home or away, hitter L or R (pitcher R), the draw seed. "Left out" = the chase-up is the whole pool and the
     fastball strike is close with a better value. "Smallest weight" = the chase-up's weight (1 - gap / margin) before
     narrowing, in those cases; in brackets its share of all close weights (what it would get drawn among all).

     | Arsenal | Count | Chase-ups called old -> new | Left out old -> new | Smallest weight (share), new |
     |---|---|---|---|---|
     | FB+SL | 0-1 | 45 -> 211 | 0 -> 211 | 0.0025 (0.14%) |
     | FB+SL | 0-2 | 24 -> 35 | 0 -> 28 | 0.0849 (4.2%) |
     | FB+SL | 1-0 | 6 -> 51 | 0 -> 51 | 0.0077 (0.40%) |
     | FB+SL | 1-1 | 18 -> 72 | 0 -> 72 | 0.0060 (0.36%) |
     | FB+SL | 1-2 | 5 -> 22 | 0 -> 22 | 0.0615 (2.9%) |
     | FB+SL | 2-2 | 4 -> 24 | 0 -> 24 | 0.0067 (0.24%) |
     | FB+CB | 0-1 | 71 -> 272 | 0 -> 272 | 0.0062 (0.37%) |
     | FB+CB | 0-2 | 85 -> 209 | 0 -> 173 | 0.0223 (1.5%) |
     | FB+CB | 1-0 | 13 -> 32 | 0 -> 32 | 0.0077 (0.41%) |
     | FB+CB | 1-1 | 18 -> 80 | 0 -> 80 | 0.0120 (0.60%) |
     | FB+CB | 1-2 | 15 -> 43 | 0 -> 43 | 0.0243 (1.2%) |
     | FB+CB | 2-2 | 7 -> 40 | 0 -> 40 | 0.0398 (1.4%) |

     0-0: 11 -> 12 (FB+SL), 8 -> 14 (FB+CB), never left out. 2-0, 2-1, 3-0, 3-1, 3-2: no chase-ups either engine. FB+CH
     and FB+SL+CH: the same in both engines at every count (16 and 6 chase-ups at 0-0, 0 elsewhere), never left out.
     Calls changed old -> new (pitch, intent or spot), of 8,640 per arsenal: FB+SL 1,307; FB+CB 1,435; FB+CH 0;
     FB+SL+CH 0 (all at the 8 counts where setups can start). Only 325 / 481 of them are chase-ups; every change, by
     old call -> new call and count, is in `v14/job10d/chaseup_split.txt` (`node v14/job10d/chaseup_split.js`, same
     grid and seeds). For FB+SL that file has 0-0 at 322 changes (299 fastball strike -> slider strike, 12 -> fastball
     chase-up, 11 fastball chase-up -> slider strike) and 3-2 at 23 (21 fastball strike -> slider strike, 2 -> slider
     chase-down, all drawn among all). Decided games in the grid: 88 (both engines together); they draw among all.
   - Test 38's own generator (copied into the script; the test file is not touched; seed 20261209, 20,000 draws,
     16,905 calls): fastball-type (FB, SI, FC) chase-ups picked from the starts group old 48 -> new 159 (kind FB
     alone 17 -> 54); all fastball-type chase-ups picked 900 -> 925.
   - An independent reviewer's own grid (different situation spread and log layout) found the same direction and
     order of size: FB+SL 0-1 chase-ups 200 -> 370; calls changed FB+SL 1,374 and FB+CB 1,820 of 5,760, 0 with a changeup.
   - Row 27's reason line says "Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes)." The call
     ranks third by value (`node v14/job10d/row27_rank.js`: Fastball strike 0.543986, Changeup strike 0.543032,
     Fastball chase up 0.542718). That is `reason_line`'s existing wording for a pool of one (`app/engine_v14.js:1112-1114`);
     changing it is Drew's.
2. **A fastball still narrows the draw by "starting" setup 3, which has no aim: rows 1, 11, 18 and 26.** In rows 1, 11
   and 26 the fastball strike is drawn 100% and the other close strike calls are left out; row 26 is the coach's
   down-and-away fastball. In row 18 the changeup strike is left out and the draw is Fastball 80.7%, Curveball 19.3%
   (the curveball starts setup 9) (`v14/job10d/readthrough.json`). Rows 29 and 37 also start setup 3 but have one close
   call.
3. **Rows where the group changed: 17 and 30** (from "starts" to "all"). The fastball's only start is setup 3, already
   used against that hitter. Row 17 has one close call either way. Row 30 now mixes Fastball strike 55.7% and Curveball
   strike 44.3%; before it was the fastball 100%. With seed 20261205 the call is still the fastball. Both rows keep the
   label "sets up the changeup next (he's seen this one)" although the draw is now among all close calls: that follows
   the rulings (the call does start setup 3, already used against him), and it may read oddly.
4. **A coach spot or a door can now change which close calls the draw is made among** (through fix 1). Row 30's
   state, same seed: no coach spot, drawn among all (Fastball 55.7%, Curveball 44.3%); coach spot `up` or `in`, drawn
   among starts (Fastball 100%, the curveball left out); coach spot `down`, among all again. No read-through row shows
   the door case; tests 22 and 39 do (a front door aims the fastball in and it starts setup 2). The output is in section 5
   (`notes.js`).
5. **How often the missed-pitch group decides** (test 38, 16,905 calls): job 9c 11,407; job 10d 5,788. The starts
   group went from 618 to 961 and "all" from 4,551 to 9,827. Finishes stayed at 329.
6. **The setup 4 start sentence on a third off-speed pitch in a row** (test 41, 16,960 calls from test 38's
   generator): the sentence "second off-speed in a row" shows on 116 calls; on 15 of them the two pitches before the
   call (this at-bat, this pitcher) were already off-speed. No read-through row shows it now. The sentence is not
   reworded; new wording is Drew's.
7. **Row 36's reason line gained two sentences**: "Up 1, 5th: the score and inning change the best pitch here. Bottom
   of the order on deck: that changes the best pitch here." Cause found: the starting-weight cut. Before, the changeup
   strike was the best-valued call (0.658837, of which 0.000073 was starting weight) just ahead of the cutter strike
   (0.658777). Without the starting weight the cutter strike is best (0.658777 against 0.658763). Those two sentences
   are worked out from the best-valued call, and with the cutter best their answers flip. The call itself is the same
   (changeup, from the finishes group). So the line now talks about the best pitch while the pick is another one.
8. **The pro spot table cut changed no spot.** None of the table's 60 cells (240 gain numbers) clears its bar in
   today's bundle; before the change test 11 counted 0 pro-data spots on 1,400 strike calls; test 44 shows a table
   where every cell passes still changes no spot.
9. **Rows 41 and 42: the door sentence hides the finish.** Row 42's slider finishes setup 2 and row 41's sinker
   finishes setup 4; `why.setup.finishes` still says so, but the one label sentence is the door's (B2).

## 3. The rulings the job ran with (`v14/loop/RULINGS.md`)

- Line 8-9: "Missed pitch stays its own group, with a brake: it decides only while the hitter's latest swing at that
  pitch type was a miss."
- Line 10: "A call starts a setup only if its own aim fits. One label sentence."
- Line 11: "Cut: the starting weight, the location hint, the pro spot table."
- **B1**, line 33: "B1: keep revision 16's starting spot; a call starts a setup only if the spot it ends up with fits."
- **B2**, line 34: "B2: door sentence first." (The full order, from the option Drew chose: door, finishes a setup, missed
  pitch, starts a setup.)
- **B3**, line 34: "B3: the sentence with no height when the spot is not down."
- **Cut**, line 35: '"Cut" means the engine stops reading it; the bundle keeps the fields.'
- **C1**, line 40: "C1: the filter stays for now." The three pool lines in the engine are unchanged.

## 4. What changed (contract revision 17, `docs/SPEC_v14_output_contract.md`)

- Status line: revision 17.
- Section 0, one run's worth: "the spot rule" dropped from its uses.
- 3.1: the words about the spot table telling a sinker from a four-seamer are gone.
- 3.2 step 5: "Location terms are not used by the engine (revision 17; they stay in the bundle)."
- 3.4: the value is the sum over the outcomes; "Revision 17 (Drew, Dec 7): the starting weight is cut."
- 4.2 step 4, Starts: condition (e), its own aim fits.
- 4.2 step 4, the pool: group 2 with the brake; the label sentence for group 2; "and the starting weight" dropped.
- 4.2 step 7: `missed` = the call is in group 2, brake included.
- 4.3: the same steps give every close call its spot; step 3 reads "could start"; step 4 is "no spot"; the spot-table
  bullets and the location sentence are gone; one line says a coach spot or a door can change the pool.
- Section 5: `spots`, `settings.spot_margin_runs`, `spot_min_se`, `setup_start_runs`, each term's `start_share` and
  the `location` profile terms are marked "in the bundle, not read by the engine since revision 17". A bundle without
  `setup_start_runs` is no longer refused.
- Section 6: `"pro data"` only on chase calls; `why.borrowed` without `"spot"`; `why.setup` without `location`;
  `line` is one sentence or null.
- 6.1: the two fixed sentences "Of the close calls, this one finishes a setup." and "... starts a setup."
- 6.1a: one sentence, in the order door, finishes, missed pitch, starts; setup 1's strike finish with and without
  "low in the zone".
- Change log: one entry for revision 17.

## 5. Tests

Guard (`python tests_guard_2026.py`):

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

Before anything changed (`v14/job10d/test_before.txt`, the count lines used above and the last line):

```
ok   11 spot (1400 strike calls, 0 with a pro-data spot)
     28 REPORT 16947 calls: draw among finishers 2059, among starters 387; door spots 948, setup spots 586
     34 REPORT 16884 calls: draw among finishers 329, among starters 567
     38 REPORT 16905 calls: draw among finishers 329, missed pitch 11407, starters 618, all 4551; spot sources null 8501, coach 3042, door 947, pro data 4146, setup 269
ALL TESTS PASSED
```

The new tests against the unchanged engine (`v14/job10d/test_first.txt`; the 39 existing lines were all `ok`):

```
FAIL 39 a call starts a setup only if its own aim fits (fixed cases): 1-1, no coach spot: starts [1,2,3], expected [3]
FAIL 40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there: the picked call (case 1, 0-0) starts setup 1 with intent strike, spot null
FAIL 41 the label is one sentence: door, else finishes, else the missed pitch, else starts: a door set the spot but the label is "Back door: starts off the outside edge, comes back over the outside corner. Back to the pitch he missed earlier." (case 2)
FAIL 42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss: (ii) whiff, then a slider foul in the same at-bat: missed flags true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true, expected all false
FAIL 43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a): normal game: the value moved by 0.0001463958386302977
FAIL 44 the engine reads none of the cut fields (starting weight, location terms, pro spot table): engine_v14: bundle refused: settings.setup_start_runs missing (contract section 5, revision 14)
FAIL 45 the reason line says "finishes a setup" and "starts a setup": reason line: "Slider: best pitch here. Of the close calls, this one finishs a setup."
7 FAILED
```

The existing tests, unchanged, against the new engine with the bench page rebuilt: the four the prompt predicted, and
no other. After review this run was made again and kept: `v14/job10d/old_tests_on_new.txt` (the test file from
`367c4b72` run in a scratch folder outside the repo, next to copies of the new `app/engine_v14.js`, the bundle, the
fixture and a bench page built from them; the build script and fixture are the same as at `367c4b72`). Its FAIL lines
and last line, pasted from that file:

```
FAIL 22 a fastball strike with no setup in this at-bat starts one; untagged, it gets no setup spot (rev 16); a door comes first: fastball strike did not start setups 1 and 2: 
FAIL 25a starting weight: a setup term with n = 0 adds exactly setup_start_runs x L; a very large n adds almost nothing: n = 0 added 0, want 0.00014639583863024894
FAIL 30 validity: payoff available and working, setup pitch locatable: control: no start
FAIL 37 a fastball strike that starts setups 1 and 2 with untagged pitches: no setup spot, label kept: starts 3
4 FAILED
```

The final run (`node app/engine_v14_test.js > v14/job10d/test_run.txt`; the report lines of tests 16, 17, 19 and 20
are left out here, every `ok` line is kept):

```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (54 calls checked, alpha per call 1.85e-5, smallest p 4.13e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 214)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1390 strike calls, 20 with a setup spot, none from the pro spot table (cut))
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.648 ms, slowest 3.805 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.648 ms, slowest 3.805 ms)
ok   14 reason lines (857 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 105 with the option, 107 lines checked)
ok   21 a close call that finishes a setup is picked (fastball up, then the off-speed pitch below the zone) (12 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 an untagged fastball strike: no door, no spot and it starts neither setup 1 nor 2; the front door aims it in, it starts setup 2, door label (rev 17) (207 fastball strikes with no setup spot and no start (untagged, rev 17), 215 front doors that start setup 2)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (setup 7 and 9 off on mismatched logs, on with matching ones; note shown)
     28 REPORT 16947 calls: draw among finishers 2058, among starters 813; door spots 927, setup spots 617
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (16947 calls; finishers decided 2058, starters 813; door spots 927, setup spots 617)
ok   29 no setup starts at 2-0, 2-1, 3-0, 3-1, with pitch-around in force, or in a decided game (fixed cases plus 1611 random situations at those counts / pitch-around / decided)
ok   30 validity: payoff available and working, setup pitch locatable (off today, shaken now, the 3-in-2-innings + thrown-badly rule (and its exceptions), strike grade 4 / 5.5 / blank)
ok   31 contrast: speed or movement (SI -> CH firm and FC big -> CB power fail; FB rides -> CH firm, FB -> CB, FC -> SL pass)
ok   32 finishing at 3-1 (strike, no engine spot) and at 2-1 (spot down) (3-1: Curve strike, spot null; 2-1: Curve strike, spot down)
ok   33 a setup already finished against this hitter does not narrow the draw again; against another hitter it does (44 situations: setup 1 narrows for a new hitter, not for the hitter who has seen it)
     34 REPORT 16884 calls: draw among finishers 329, among starters 934
ok   34 20,000 random situations (innings, shake-offs, grades, shapes, aims): hard rules, same inputs same result (16884 calls; finishers decided 329, starters 934)
ok   35 back to the pitch he missed beats starting a setup (0-1, whiffed at a slider earlier) (120 draws: the slider every time, labelled "Back to the pitch he missed earlier.")
ok   36 a call that finishes an unused setup beats one that goes back to the missed pitch (120 draws, every one a finishing call)
ok   37 a fastball strike with untagged pitches and no door: no setup spot, it starts neither setup 1 nor 2, and the label names neither (rev 17) (186 calls: no setup spot, no start of setup 1 or 2, no "fastball in" or "fastball up" label)
     38 REPORT 16905 calls: draw among finishers 329, missed pitch 5788, starters 961, all 9827; spot sources null 8485, coach 3042, door 915, pro data 4159, setup 304
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 329, missed 5788, starts 961, all 9827)
ok   39 a call starts a setup only if its own aim fits (fixed cases) (13 fixed starts; picked fastball strikes: 563 untagged (no spot, no "fastball in / up" label), 75 riding (spot up, starts 1), 45 running (spot in, starts 2))
     40 REPORT 16996 calls. Close calls that start each setup: S1 610, S2 320, S3 1492, S4 361, S7 235, S9 293. Picked calls that start each setup: S1 251, S2 177, S3 699, S4 187, S7 197, S9 171
ok   40 20,000 random situations: a call that starts setup 1, 2 or 7 is aimed there (16996 picked calls and 9187 other close calls checked; picked calls start S1 251, S2 177, S3 699, S4 187, S7 197, S9 171)
     41 REPORT 16960 calls, 7834 with a label (door 999, finishes 355, missed pitch 5544, starts 936). The setup 4 start sentence ("second off-speed in a row") shows on 116 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7834 labels, each one fixed sentence (door 999, finishes 355, missed 5544, starts 936); setup 4 start sentence 116, of them third off-speed in a row 15; 7 fixed cases)
ok   42 the missed-pitch brake: the group holds only while his latest swing at that pitch type was a miss (slider close in 18 of 18 control situations (missed every time); foul or in play after the whiff: out of the group; taken pitches and a second whiff: in; by HS kind across pitchers; piece 4 unchanged)
ok   43 no starting weight: a finished setup with ratio 1 and no in-play change leaves the value where it was (replaces 25a) (value equal with and without the finished setup (normal and decided game); explain has no start_runs / start_value; a bundle without setup_start_runs loads)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 969 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (28 say finishes, 90 say starts))
ALL TESTS PASSED
```

Bundle, before and after, and the empty diff:

```
$ sha256sum app/engine_v14_bundle.json        (step 0)
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
$ node -e "console.log(require('./app/engine_v14_bundle.json').hash)"
bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715
$ sha256sum app/engine_v14_bundle.json        (after the final test run)
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
$ node -e "console.log(require('./app/engine_v14_bundle.json').hash)"
bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715
$ git diff --stat 367c4b72 -- app/engine_v14_bundle.json app/engine.js v14/bundle
(prints nothing)
```

The three kept pool lines (step 2), on the final engine:

```
$ node -e "const l=require('./v14/job10e/lib.js');console.log(l.lineCounts(require('fs').readFileSync('app/engine_v14.js','utf8')).join(','))"
1,1,1
```

Tests 19 and 20: their text in the test file is byte for byte the same as at `START` (compared by script), and so is
the generator text job 10e's library reads.

Read-through run and the facts of section 2 (`node v14/job10d/readthrough.js 367c4b7299d1ed2a89ae125b0bedc1c0837265e1`, then
`node v14/job10d/notes.js 367c4b7299d1ed2a89ae125b0bedc1c0837265e1`):

```
job 10e reproduced: 42 of 42
v14/READTHROUGH_job10d.md, v14/job10d/readthrough.json and v14/job10d/changed.md written.
Rows changed in some field: 1, 11, 15, 17, 18, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42 (21).
Call changed (pitch, intent or spot): 27 (1). Label changed: 1, 11, 15, 17, 18, 26, 27, 28, 29, 30, 37, 38, 41, 42 (14).
  pitch changed: rows none
  intent changed: rows 27
  spot changed: rows 27
  spot source changed: rows 27
  label changed: rows 1, 11, 15, 17, 18, 26, 27, 28, 29, 30, 37, 38, 41, 42
  reason line changed: rows 27, 30, 31, 34, 35, 36, 38
  group changed: rows 17, 30
  close list changed: rows 1, 11, 15, 17, 18, 26, 27, 29, 30, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42
The new engine would make the same at-bat log in all 28 made rows.
$ git status --short v14/READTHROUGH_job10e.md v14/job10e v14/READTHROUGH_job9c.md v14/job9c v14/job9
(prints nothing)
```

```
1. Rows where the draw is among "starts", the pool is smaller than the close list, and every call in the pool starts only setup 3 among unused setups:
   row 1 (First pitch to a new hitter): Fastball strike start 3 100.0%; Changeup strike (outside the pool)
   row 11 (Runner on third, nobody out): Fastball strike start 3 100.0%; Curveball strike (outside the pool); Changeup strike (outside the pool)
   row 26 (Coach picks the spot (down and away)): Fastball strike start 3 100.0%; Curveball strike (outside the pool); Changeup strike (outside the pool)
   rows: 1, 11, 26 (3)
2. Row 30's state (setup 3 already used against this hitter), same seed, with and without a coach spot:
   coach spot none: call Fastball strike; drawn among all; close list: Fastball strike start 3 55.7%; Curveball strike 44.3%
   coach spot up: call Fastball strike, spot up; drawn among starts; close list: Fastball strike start 1,3 100.0%; Curveball strike (outside the pool)
   coach spot in: call Fastball strike, spot in; drawn among starts; close list: Fastball strike start 2,3 100.0%; Curveball strike (outside the pool)
   coach spot down: call Fastball strike, spot down; drawn among all; close list: Fastball strike start 3 55.7%; Curveball strike 44.3%
3. Row 36: the three best legal calls by value, old engine and new engine:
   old: Changeup strike 0.658837 | Cutter strike 0.658777 | Slider strike 0.657582; starting weight inside the changeup strike's value: 0.000073
        reason line: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
   new: Cutter strike 0.658777 | Changeup strike 0.658763 | Slider strike 0.657580; starting weight inside the changeup strike's value: 0.000000
        reason line: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Up 1, 5th: the score and inning change the best pitch here. Bottom of the order on deck: that changes the best pitch here."
```

## 6. Existing tests changed

Only these; the rest of the diff of `app/engine_v14_test.js` is the header line and the new tests 39 to 45.

| Test | What changed | Reason |
|---|---|---|
| `drawPool` helper | comment only: the `missed` flag now includes the brake | fix 3 |
| 11 (spot) | its last part asserted the pro spot table's rule and read the cut table. Now: with no coach spot, not at 2-0/3-0/3-1 and no door, the spot is a setup spot that fits the call's starts (starts 2 → `in`; 1 or 7 → `up`) or `null` with source `null` | fixes 1 and 4c |
| 22 | it asserted an untagged fastball strike starts setups 1 and 2 and carries a start label. Now: with no door it starts neither, has no setup spot and no start label; with the front door it has spot `in`, starts setup 2 (not 1), and the label is the front-door sentence alone. Renamed | fixes 1 and 2 |
| 25a (starting weight) | removed; test 43 takes its place | fix 4a |
| 30 | its six control lines read `includes(1)` for an untagged fastball strike with a changeup; now `includes(3)` (setup 3 has no area; the validity rules under test are shared by every setup) | fix 1 |
| 41 (after review) | one check added inside its random loop: with no door sentence and `why.setup.finishes` set, the label is a finishes sentence. Nothing else in test 41 changed | review: no test caught the label order "finishes before the missed pitch"; with those two swapped every test passed |
| 37 | it asserted the opposite of fix 1. Now: starts neither 1 nor 2, no setup spot, the label says neither "fastball in" nor "fastball up". Renamed | fix 1 |

Not edited: test 35 (it still finds its case, 120 draws), tests 19 and 20, and every other test. Tests 28, 34 and 38
only report counts; their numbers moved.

New tests: 39 (fix 1, fixed cases), 40 (fix 1, 20,000 random situations), 41 (fix 2, one sentence, with 7 fixed
cases), 42 (fix 3, the brake), 43 (fix 4a, no starting weight), 44 (fixes 4a to 4c, the engine reads none of the cut
fields), 45 (fix 5, the typo).

## 7. The expected sentences (pass rule 7)

`node v14/job10d/check_rule7.js`, which reads `v14/job10d/readthrough.json`:

| Row | Call | Spot | Label | Check |
|---|---|---|---|---|
| 1 | Fastball strike | no spot | Good setup pitch: sets up the changeup next. | as expected |
| 11 | Fastball strike | no spot | Good setup pitch: sets up the changeup next. | as expected |
| 18 | Fastball strike | no spot | Good setup pitch: sets up the changeup next. | as expected |
| 29 | Fastball strike | no spot | Good setup pitch: sets up the changeup next. | as expected |
| 37 | Fastball strike | no spot | Good setup pitch: sets up the changeup next. | as expected |
| 17 | Fastball strike | no spot | Good setup pitch: sets up the changeup next (he's seen this one). | as expected |
| 30 | Fastball strike | no spot | Good setup pitch: sets up the changeup next (he's seen this one). | as expected |
| 26 | Fastball strike | down_away (coach) | Good setup pitch: sets up the changeup next. | as expected |
| 27 | Fastball chase_up | chase_up (pro data) | Good setup pitch: fastball up sets up the off-speed pitch low. | as expected |
| 15 | Fastball strike | no spot | Follows the first-pitch breaking ball he took for a strike. | as expected |
| 38 | Fastball strike | no spot | Finishes the setup: two off-speed pitches, now the fastball. | as expected |
| 28 | Slider chase_down | chase_down (pro data) | Back to the pitch he missed earlier. | as expected |
| 41 | Sinker strike | in (door) | Front door sinker: starts at his hip, comes back over the inside corner. | as expected |
| 42 | Slider strike | away (door) | Back door: starts off the outside edge, comes back over the outside corner. | as expected |
pass rule 7: all 14 rows show the expected call and the one expected label sentence

## 8. Tilt and predictability (shown, not judged)

Job 9c's engine is the old engine: `git diff --stat e661f57d 367c4b72 -- app/engine_v14.js app/engine_v14_bundle.json`
printed nothing.

**Tilt, job 6's 32 situations, seed 20261205** (`v14/job10d/tilt.md` has every situation):

| | Job 9c vs job 7 | Job 10d vs job 7 | Job 10d vs job 9c |
|---|---|---|---|
| Calls changed (pitch, intent or spot) | 0 | 0 | 0 |
| Pitch or intent changed | 0 | 0 | 0 |

| | Job 7 | Job 9c | Job 10d |
|---|---|---|---|
| Group that decided the call (its pool smaller than the close list) | — | starts 8, missed 1 | starts 8, missed 1 |
| Spot sources | none 25, pro data 6, coach 1 | none 25, pro data 6, coach 1 | none 25, pro data 6, coach 1 |

## Pitch kind / intent mix by count group (number of calls)

| Count group | Calls | Job 7 | Job 9c | Job 10d |
|---|---|---|---|---|
| first | 4 | FB 4 / strike 4 | FB 4 / strike 4 | FB 4 / strike 4 |
| ahead | 1 | SL 1 / strike 1 | SL 1 / strike 1 | SL 1 / strike 1 |
| even | 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 |
| behind | 12 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 |
| two_strikes | 7 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 |

Job 9c's own table for comparison (`v14/job9c/tilt.md`):

| | Job 9b vs job 7 | Job 9c vs job 7 | Job 9c vs job 9b |
|---|---|---|---|
| Calls changed (pitch, intent or spot) | 8 | 0 | 8 |
| Pitch or intent changed | 1 | 0 | 1 |

| | Job 7 | Job 9b | Job 9c |
|---|---|---|---|
| Group that decided the call (its pool smaller than the close list) | — | starts 9 | starts 8, missed 1 |
| Spot sources | none 25, pro data 6, coach 1 | setup 8, pro data 6, none 17, coach 1 | none 25, pro data 6, coach 1 |

**Predictability, 2,000 at-bats per engine** (`v14/job10d/predictability.md`):

| | Job 7 (`71cc142`) | Job 9c (`e661f57d`) | Job 10d |
|---|---|---|---|
| Pitches (per at-bat) | 7475 (3.74) | 7416 (3.71) | 7419 (3.71) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 18.2% of 2626 | 20.7% of 2758 | 22.2% of 2637 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.2% | 2.9% | 3.1% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 75.8% | 70.4% | 69.2% |
| Same, at-bat pitch 1 → pitch 2 only | 73.1% | 66.4% | 64.3% |

Job 9c's own table for comparison (`v14/job9c/predictability.md`); its job 9c column equals the job 9c column above:

| | Job 7 (`71cc142`) | Job 9b (`83ba1e31`) | Job 9c |
|---|---|---|---|
| Pitches (per at-bat) | 7475 (3.74) | 7399 (3.70) | 7416 (3.71) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 18.2% of 2626 | 25.1% of 2649 | 20.7% of 2758 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.2% | 4.4% | 2.9% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 75.8% | 67.4% | 70.4% |
| Same, at-bat pitch 1 → pitch 2 only | 73.1% | 62.4% | 66.4% |

## 9. Decided by the loop

None of these changes a call. Each takes the option closest to the existing code and contract.

From the prompt ("Already decided by the loop"):
1. **B3, what "down" means.** Open: the one spot `down`, or the engine's area down. Chosen: the area (`down`,
   `down_in`, `down_away`; `AREA_DOWN` in `app/engine_v14.js`), because the engine and contract 3.2 step 5 already
   define "down" that way. Only a coach spot can give `down_in` or `down_away`.
2. **The read-through uses job 10e's 42 states.** The at-bat logs are built with the old engine and both engines are
   called on the same states, because a before/after comparison needs the same state. The script also prints whether
   the new engine would make the same logs (it would, all 28).
3. **Read-through layout.** Job 10e's row layout without the "Filter off" and "job 9c" lines, with a "Job 10e (before)"
   line instead.
4. **Test 11 is edited although it would still pass.** Its last part asserted the cut table's rule.
5. **Test 35 is left as it is.** It still finds its case.
6. **The setup 4 start sentence is not reworded.** Test 41 counts how often it shows on a third off-speed pitch in a
   row (15 of 116).
7. **Expected sentences are a pass rule** (rule 7).

From the prompt check (the loop manager's three clarifications):
8. **Test 42 (i).** "When a slider is close, `draw.among` is missed" is asserted in the default situation only, where
   no close call finishes a setup; elsewhere a finishing call rightly outranks it. The test also asserts that the
   default situation has a slider close and no finishing call.
9. **The label order** behind "door sentence first" is door, finishes a setup, missed pitch, starts a setup: the full
   wording of the option Drew chose for B2.
10. **Attribution on commits.** The prompt's step 8 asks for it, so both commit messages carry the session's
    attribution lines.

Chosen by the builder:
11. **The area test for a call's own aim is its own small function** (`aim_fits`, `app/engine_v14.js`, after
    `start_term`), with the same three conditions as `setup_applies`. Open: share one function with `setup_applies`
    or leave `setup_applies` alone. Chosen: leave it alone, so no line of the measured terms changes.
12. **Function layout.** Today's start conditions moved unchanged into `could_start`; `setup_starts(could, aim, b)`
    applies the aim test; one function `call_aim` gives a call's spot, spot source, door and starts, and is used for
    every close call, for the picked call and in `explain`. The prompt's example name was `call_spot`.
13. **The brake's input** is a new field `miss_last` in `piece_inputs`, next to `missed`, which is untouched (piece 4
    still reads `missed`).
14. **A setup whose strike base term is missing** (only possible in a made-up test bundle): the area is read from the
    setup's other base term. With the real bundle this never happens.
15. **Test 45's fixed case** uses row 35's at-bat and strike grades without its earlier game log, and searches outs and
    innings, so the test file does not read `v14/job9/cases.js`.
16. **Test 42 (ii)** is checked two ways: the foul in the first at-bat after the whiff, and the foul in this at-bat.
17. **Test 11's old line "a start of exactly one of 1, 2, 7 gives its spot" is dropped**, because `starts` is now read
    after the aim test; the new assertion is the one the prompt gives.
18. **Read-through details.** Job 10e's note on the fastball landing record is kept (the states are the same); job
    10e's tables on filter-off and on walk options at the top are left out (each row still shows its walk option);
    `readthrough.json` also carries `close_list` and `before_close_list`.
19. **Two small extra scripts** in `v14/job10d/`: `check_rule7.js` (pass rule 7) and `notes.js` (the facts of section
    2), so the report's numbers can be run again. They write nothing.
20. **Contract wording not given in quotes** (the 6.1 bullet's lead-in, the section 5 marks in the code block and in
    one paragraph, the change-log entry) follows the document's style.

## 10. Anything not done exactly as written, and readings taken

- **Nothing is parked.** No pass rule failed.
- **`call_value`'s `ex` argument (`app/engine_v14.js:571`) left as is** (a reviewer called it unused; the engine is not
  changed in this job). It is still read for the in-play change (`ex.ip_runs`, line 575); what the starting-weight cut
  left unread is the old `ex.start_runs`, which `setup_effects` no longer returns (line 846). Tidying it is for a later job.
- **`START` is `367c4b72`**, the loop's last commit; its engine and bundle are the same as job 9c's
  `e661f57d` (empty diff, section 8).
- **Line numbers.** Code was found by name. The line numbers I used (engine `setup_starts` 876, the pool lines
  1137-1139, `reason_line` 1095-1096, test file `drawPool` 163, test 25a 1295) had not moved. I did not check every
  number in the prompt.
- **Test 45 was corrected once before `test_first.txt` was saved.** With blank grades its fixed case found two
  finishing calls (a mix), so it failed for the wrong reason; it now uses row 35's strike grades.
- **The scratch build's forecast held:** on the new engine the unchanged tests 22, 25a, 30 and 37 failed, and test 13
  passed because the bench page was already rebuilt. Test 11 would also still have passed unedited.
- **The planner's preview held on every point:** the call changes on row 27 only; the label on the 14 listed rows; the
  group on rows 17 and 30; the reason line on rows 27, 30, 31, 34, 35, 36, 38.
- **Would the new engine make the same at-bat logs?** Yes, in all 28 made rows.
- **For the loop manager:** `docs/SPEC_v14_frozen_standard_2026-12-02.md` was not edited; its lines 109 and 121 still
  mention the pro spot table.
- The tilt and predictability scripts are copies of job 9c's with the engine list, labels and paths changed; the
  first comment line of the predictability copy was put back by hand to say the definition is job 9b's.
- The run times: each full test run about 2 minutes; read-through, tilt and notes seconds; predictability 12 seconds.

## 11. Every changed read-through row (all proposed; Drew grades)

Old engine against new engine on the same 42 states, same seed. "close list" alone means only the start marks or the
draw shares in the close list moved. The close list and reason line of each row, before and after, are in
`v14/job10d/changed.md`.

| # | Situation | What changed | Job 10e call | Job 10d call | Job 10e label | Job 10d label |
|---|---|---|---|---|---|---|
| 1 | First pitch to a new hitter | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 11 | Runner on third, nobody out | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 15 | Hitter who missed a slider earlier | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Follows the first-pitch breaking ball he took for a strike. Good setup pitch: fastball in sets up the off-speed pitch away. | Follows the first-pitch breaking ball he took for a strike. |
| 17 | A two-pitch pitcher | label, group, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next (he's seen this one). |
| 18 | Every grade blank | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 26 | Coach picks the spot (down and away) | label, close list | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 27 | Curveball off today | intent, spot, spot source, label, reason line, close list | Fastball, strike, no spot | **Fastball, chase up, spot chase up (pro data)** | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: fastball up sets up the off-speed pitch low. |
| 28 | Strong slider, wild fastball (grades) | label | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | Good setup pitch: second off-speed in a row sets up the fastball. Back to the pitch he missed earlier. | Back to the pitch he missed earlier. |
| 29 | Switch hitter at 1-1 | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 30 | Coach tap: late on the fastball | label, reason line, group, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next (he's seen this one). |
| 31 | Walk spot: tie, runner on third, bottom 7th | reason line | Changeup, strike, no spot | Changeup, strike, no spot | Finishes the setup: fastball, now the changeup. | Finishes the setup: fastball, now the changeup. |
| 33 | Setup 1: fastball up, then off-speed | close list | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| 34 | Setup 1 bonus: riding fastball up, then 12-6 curve or split | reason line, close list | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| 35 | Setup 2: fastball in, then off-speed away | reason line, close list | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | Finishes the setup: fastball in, now the off-speed pitch for a strike. | Finishes the setup: fastball in, now the off-speed pitch for a strike. |
| 36 | Setup 2 bonus: hard cutter in to a lefty, then fading changeup | reason line, close list | Changeup, strike, spot away (setup) | Changeup, strike, spot away (setup) | Finishes the setup: fastball in, now the off-speed pitch for a strike. | Finishes the setup: fastball in, now the off-speed pitch for a strike. |
| 37 | Setup 3: fastball, then changeup | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 38 | Setup 4: two off-speed, then the fastball | label, reason line, close list | Fastball, strike, no spot | Fastball, strike, no spot | Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball in sets up the off-speed pitch away. | Finishes the setup: two off-speed pitches, now the fastball. |
| 39 | Setup 7: two strikes, fastball high in the zone, then above it | close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | Finishes the setup: fastball up, now the off-speed pitch just below the zone. | Finishes the setup: fastball up, now the off-speed pitch just below the zone. |
| 40 | Setup 9: first-pitch curveball taken for a strike | close list | Changeup, strike, no spot | Changeup, strike, no spot | Follows the first-pitch breaking ball he took for a strike. | Follows the first-pitch breaking ball he took for a strike. |
| 41 | Front door: sinker to a lefty | label, close list | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it. Front door sinker: starts at his hip, comes back over the inside corner. | Front door sinker: starts at his hip, comes back over the inside corner. |
| 42 | Back door: slider to a lefty | label, close list | Slider, strike, spot away (door) | Slider, strike, spot away (door) | Finishes the setup: fastball in, now the off-speed pitch for a strike. Back door: starts off the outside edge, comes back over the outside corner. | Back door: starts off the outside edge, comes back over the outside corner. |

21 of 42 rows changed in some field. Rows whose **call** changed (pitch, intent or spot): **1** (row 27).
Rows whose **label** changed: **14** (rows 1, 11, 15, 17, 18, 26, 27, 28, 29, 30, 37, 38, 41, 42).

## 12. After review (two reviews; the engine found correct as ruled)

Changed after review: this report (sections 1, 2 item 1, 5, 6), one check in test 41, and new read-only files in
`v14/job10d/`: `chaseup.js` / `chaseup.txt` (the chase-up grid), `row27_rank.js` / `row27_rank.txt` (row 27's calls by
value), `old_tests_on_new.txt` (the old tests on the new engine), `guard_after_review.txt`; `test_run.txt` re-run.
`app/engine_v14.js`, the bundle, `app/engine.js`, tests 19 and 20, `v14/loop/` and the committed read-through are untouched.

1. **The chase-up pattern** (blocker): confirmed and written up in section 1 and section 2 item 1. A question for Drew;
   nothing changed in the engine.
2. **Test gap, label order "finishes before the missed pitch"** (minor): confirmed. One check added inside test 41's
   random loop (`app/engine_v14_test.js:1844-1845` and `1856-1857`): with no door and `why.setup.finishes` set, the
   label is a finishes sentence. On a scratch copy of the engine outside the repo with those two branches swapped
   (only that change; `diff` shows the one line moved), with the bench page rebuilt from it:

   ```
   test file before the check:  ALL TESTS PASSED
   test file with the check:    FAIL 41 the label is one sentence: door, else finishes, else the missed pitch, else starts: no door, the call finishes s1_base_strike, but the label is "Back to the pitch he missed earlier." (case 5414)
                                1 FAILED
   ```

   On the real engine test 41 passes (below).
3. **The "4 FAILED" run with no file** (minor): confirmed; re-run and kept as `v14/job10d/old_tests_on_new.txt`
   (section 5 points at it). Same four FAIL lines as pasted before: 22, 25a, 30, 37.

Guard (`python tests_guard_2026.py > v14/job10d/guard_after_review.txt`), last lines:

```
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

Tests (`node app/engine_v14_test.js > v14/job10d/test_run.txt`, exit 0, 45 `ok` lines), test 41 and the last lines.
Against the run pasted in section 5 only test 13's speed line differs (median 0.659 ms, slowest 3.370 ms):

```
     41 REPORT 16960 calls, 7834 with a label (door 999, finishes 355, missed pitch 5544, starts 936). The setup 4 start sentence ("second off-speed in a row") shows on 116 calls; on 15 of them the two pitches before the call (this at-bat, this pitcher) were already off-speed
ok   41 the label is one sentence: door, else finishes, else the missed pitch, else starts (16960 calls, 7834 labels, each one fixed sentence (door 999, finishes 355, missed 5544, starts 936); setup 4 start sentence 116, of them third off-speed in a row 15; 7 fixed cases)
ok   44 the engine reads none of the cut fields (starting weight, location terms, pro spot table) (4000 situations: same result without the cut fields; a spot table that always passes changes no spot; "pro data" only on 969 chase calls)
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (28 say finishes, 90 say starts))
ALL TESTS PASSED
```

Bundle unchanged and the engine's diff empty:

```
$ sha256sum app/engine_v14_bundle.json
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
$ node -e "console.log(require('./app/engine_v14_bundle.json').hash)"
bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715
$ git diff --stat 5adc6386 -- app/engine_v14.js app/engine_v14_bundle.json app/engine.js
(prints nothing)
$ git diff --stat 5adc6386 -- app/engine_v14_test.js
 app/engine_v14_test.js | 4 ++++
 1 file changed, 4 insertions(+)
```

### After review, round 2 (report only; nothing else changed)

New read-only files: `v14/job10d/chaseup_split.js` / `chaseup_split.txt` (every changed grid call by old -> new call;
`chaseup.js` not edited). Changed: this report only (section 1's chase-up paragraph, section 2 items 1 and 2,
section 10).

1. **Size of the pattern** (blocker): confirmed. The 1,307 / 1,435 changed calls are not all chase-ups; split from the
   kept file (FB+SL / FB+CB), matching an independent reviewer's count on every line: fastball strike -> off-speed strike (drawn among
   all) 636 / 538; fastball strike -> fastball chase-up 325 / 481; fastball strike -> breaking-ball strike at 0-0
   (setup 9) 299 / 298; fastball strike -> off-speed chase-down 36 / 109; fastball chase-up -> breaking-ball strike
   (0-0) 11 / 8; fastball strike -> curveball chase-away 0 / 1. Totals 1,307 / 1,435. The scratch "299 of 322" and
   "all 23 at 3-2" claims are replaced by the file's numbers (they agree).
2. **"Drawn 100% / always starts setup 1" too broad** (minor): confirmed; section 2 item 1 now gives the exact conditions.
3. **Row 18** (minor): confirmed from `readthrough.json` (Fastball strike ▶start 3 80.7%; Curveball strike ▶start 9
   19.3%; Changeup strike outside the pool); added to section 2 item 2.
4. **`call_value`'s `ex`** (minor): partly disputed. `ex` is still read (`ex.ip_runs`, `app/engine_v14.js:575`); only
   its old `start_runs` field is gone. Noted in section 10; engine not changed.

Guard (`python tests_guard_2026.py`, exit 0), last lines:

```
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

Tests (`node app/engine_v14_test.js`, exit 0, 45 `ok` lines), last lines:

```
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (28 say finishes, 90 say starts))
ALL TESTS PASSED
```

```
$ git diff --stat origin/feat/v14-partner -- app v14/bundle
(prints nothing)
```

### After review 6 (report only, plus one read-only check)

New read-only files: `v14/job10d/brake_off.js` / `brake_off.txt` (`node v14/job10d/brake_off.js > v14/job10d/brake_off.txt`).
Changed: this report only.

1. **Fastball strike "starts nothing"** (blocker): confirmed. With setup 3 already used it still starts setup 3 (row 27,
   rows 17 and 30); it starts no setup that is still open, so it no longer narrows the draw. Sections 1 and 2 item 1 now
   say that.
2. **Reviewer talk** (minor): confirmed; the comparison in section 2 item 1 and in round 2 now says "an independent reviewer".
3. **`could_start` lines** (minor): confirmed; it is `app/engine_v14.js:877-890`.
4. **The brake alone** (minor): backed by a kept check: 42 of 42 rows the same with the brake on and off.
5. **The door case** (minor): confirmed; section 2 item 4 points to tests 22 and 39.
6. **Rows 17 and 30's label** (minor): confirmed; one sentence added to section 2 item 3.

```
$ node v14/job10d/brake_off.js
rows: 42
rows the same with the brake on and off (call, spot, label, reason line, group, close list with marks and pool): 42 of 42
```

Guard (`python tests_guard_2026.py`, exit 0), last lines:

```
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

Tests (`node app/engine_v14_test.js`, exit 0, 45 `ok` lines), last lines:

```
ok   45 the reason line says "finishes a setup" and "starts a setup" (fixed cases read "Of the close calls, this one finishes a setup." and "Of the close calls, this one starts a setup."; 4000 reason lines clean (26 say finishes, 88 say starts))
ALL TESTS PASSED
```

```
$ git diff --stat origin/feat/v14-partner -- app v14/bundle
(prints nothing)
```
