# Reviewer points not fixed (none is a blocker)

## Job C (10e), final commit da14e1e1
1. The report does not say outright that filter-on, filter-off and none games each run on their own path and drift apart
   after the first different call; only table D compares the same state (v14/REPORT_job10e.md:276-278).
2. Later re-runs could mix files: readthrough.js:148 always writes v14/READTHROUGH_job10e.md (a new label would overwrite
   this one); part-file and tables.md headers carry the engine path but no file or bundle hash (games.js:104-119,
   tables.js:213); lib.js:63 always takes the situation generator from the current app/engine_v14_test.js. No effect on
   today's numbers. MUST be handled before these scripts are re-run for job D or after jobs A/B.
3. Section 7's 3-2 bullet puts "one pitch kind in 93.8%" beside "scout right 65.0%" without saying why both are true
   (REPORT:509-511).
4. Size words in a report that judges nothing ("hardly moves", "much easier", "small drop", "a little less often";
   REPORT:529, 540, 542, 598, 652-654).
5. REPORT:546-547 "by the third time through, filter off is guessed right at least as often" is true for the
   count-and-last-pitch guesser and the in-game learner, not for the count-only scout (tables.md:49).
6. Two remarks without pasted output (REPORT:486 "(no number changed)", :739 "All five were checked ... and hold").
7. Table F's first-pitch / later-pitch split is not in the "Choices the loop made" list.
8. Read-through rows 19 and 21 mark a finisher in the close list while the draw is "among: all" (the setup was already
   used in that at-bat; the page does not say so). Seven 1-1 rows (10, 14, 17, 23, 24, 27, 30) share the same made log.
9. REPORT:576-577 has a stray sentence about fastball strike grade 3. The report is 800 lines.

## Job 10d, late minors (review 7, at 9257637a; not blockers)
- REPORT_job10d.md:16-17 and the round-6 entry: brake_off.txt and the pasted test run were made on job 10c part 2's
  bundle, not said; on the old bundle brake_off also gives 42 of 42 (review 7 re-ran it), so the claim holds.
- REPORT_job10d.md:525 "the engine is not changed in this job" means "in this round"; :579 heading "two reviews" stale;
  :32 "Both effects below" introduces three bullets.
- Contract 4.2 step 4 (e) / 4.3 opener: chase and coach spots come from 4.4 and the coach, not 4.3 (engine right,
  cross-reference loose). Also review 5's note on the same sentence.
- Review 8: no test checks "(he's seen this one)" on a start sentence; test 41's random loop accepts the marker on any
  finish/start sentence (app/engine_v14_test.js:1841-1843); only fixed case (i) catches it. Two report claims rest on
  a reviewer's scratch grid, not a kept file (section 2 item 1 "200 -> 370; 1,374 and 1,820 of 5,760"; round 2).
- Review 8: true-by-rules label oddities: a start sentence can name a used setup "(he's seen this one)" while an open
  setup put the call in the pool (8-30 per 12,500 calls); section 1 "unless a changeup is in the arsenal" means a
  valid changeup payoff.

## Job 10c part 2, minors left at DONE (reviews 5 and 6, at a2cae1c9)
- REPORT_job10c2.md:31 "section 6" should be section 7; :148-149 lines 18-19 are printed by test 17, not test 6;
  :239 pasted lines list misses line 48; :133 blank line splits the section 5 table.
- Answer bullet does not set the 3-0 shift beside Drew's 3-0 rule (only section 6 does).
- No "files changed, each with its reason" list (build.py, setups.py, sources.py, SOURCES.md, contract c26b299c,
  bench, fixtures); Decided items 12-19 give no file/line. Reviewers checked those diffs: they match the prompt.
- :67-69 drop cells.md's caveat that se_within leaves out the fastball cell's own SE (at most 0.0028).
- :28 "off changeups (102)" includes 9 changeup-to-changeup; one more rounding note (3-2 curveball foul).
- Layout differs from the prompt's report spec (no START in the answer, only last lines of engine tests).

## Job 10g, minors left at DONE (reviews 1 and 2, at f5f9bfcc)
- REPORT_job10g.md:34/220: does not say plainly that the piece's real lean in row 39 is toward the high fastball
  (17.2% -> 20.4%); the curve flip comes from the same draw landing in a moved band. :16 "log-odds" jargon in the
  answer. :215 "Row 39 is such a case" after setups 1, 2, 3, 6 (the curve there finishes setup 1; row titled setup 7).
- app/engine_v14.js:202 refusal message says "missing" for a string value too.
- Contract line 72: game_log holds all our pitchers "because piece 4"; piece 6 needs it too.
- READTHROUGH_job10g.md:61 "1 rows (rows 39)".
- Stale "piece 6 open" lines in the frozen spec (63, 98-99, 159) and the plan (48).

## Job 10f, minors left at DONE (reviews 3 and 4, at 925b9662)
- value_pulled* of setup 6 rows has no test (a breakage leaving them raw passes 53-61); bundle values are right
  (recomputed) and the engine does not read them for setup 6.
- test_pool.py:401: test 61 crashes (math domain error) instead of printing FAIL on two breakages (still no "0 failures").
- REPORT_job10f.md: answer (:26) leaves row 36's lost setup 2 finish and row 41's lost chase sinkers to later sections;
  "0 of 8,000 calls" should be 0 of 4,000 situations; "every changed call has a term" overstates (13 of 794 only in
  the arsenal); section 2 term list leaves out some outcomes (row 41 called 0.9388 -> 0.9938); section 4 gives only the
  guard's last line; commit list omits 925b9662.
- READTHROUGH_job10f.md:79 row 36 "terms on the new call" cell contradicts itself.
- SOURCES.md job 10f section says all 376 rows changed inplay_runs; 368 did.
- Contract change-log line "no ... output changes" could read as "no call changes" (prompt's wording).

## Job 10e2 (step 5), minors left at DONE (reviews 1 and 2, at ed4a0cfd)
- No check tests fin3's open/used split (a fin3 ignoring `used` passes pass rule 10); numbers verified another way.
- variants.js "ok" compares each copy with the text it was written from (can hardly fail); the pasted diff is the real check.
- REPORT_job10e2.md: ":17 (b) and (c) give the same calls" holds on job 10d's grid only, and from equal totals, not
  per situation; ":57 removes every whole-pool chase-up" is true by definition (CU 510 -> 81 is the number that
  carries meaning); size words ("much harder", "nearly", "close to") in a report that judges nothing; ":14/:57" (c)
  keeps finishing calls in the same state, but over whole games has fewer setup-3 finishes; 15.5% / 16.6% use
  denominators 7,535 / 6,664 that the report never shows; ":50" setup 3 not shown in a file (verified 21 of 22);
  "110 s" parallel time printed to console only; "all = what the label says" (label uses the lowest finishing setup).
- Header comments in atbats.js / readthrough.js and REPORT_job10e.md still say three variants / "filter-off call".

## Job 10i (C2), minors left at DONE (reviews 3 and 4, at 9aa6c0d8)
- Test 66 rebuilds the "old rules" label from `why.setup.starts`, which the engine fills itself; it never checks `starts` against the called pitch's own `draw.close` entry (review 4: a breakage giving 87 wrong labels in 16,866 situations passes every test).
- No test catches a hidden "too close" cutoff below about 1e-4 of the close margin (8 of 28,467 game draws have an edge that small).
- `v14/job10e/games.js` always loads variant `c2`, so it now runs only on START's engine text (job 10i); an older engine stops with an error.
- Test 52 retired, not narrowed: nothing checks piece 6 at 0 against the engine before job 10g any more (test 51's formula check remains).
- games.json / games.md headers name 8a7289eb (fix parts); the review rerun gives the same numbers.
- REPORT_job10i.md: "When a setup call is drawn, the calls worse than every setup call are dropped" should be "When group 3 decides the draw"; "harmless" and "the same by definition" (values vs gaps); one sentence could say the pairwise close test gives back today's engine; the contract rewording "removes a misreading" rather than "same meaning".
- Pass rules 8 and 9 name 40,000 situations; 33,890 were called (disclosed).

## Job 10d finish (round 3, job B), minors left at DONE (645b9d5f)

- Report top note says "After reviews 1 to 6"; the commit list stops before 645b9d5f (the review-7 fix). In job E2 the same kind of slip was counted as a blocker; here review 9 graded it minor.
- Answer line on flip 8 ("that holds for only 510 of 1,362") reads as if the mechanism held on 510 states; the 510 / 460 are states where OLD and NEW make the same call without the flip. Line 20's "7 and 8 did change, through group 3" overstates for flip 8 (852 / 783 of its differing states are where ruling 1 already changed the call).
- "Every other case changes only which setups a close call is marked as starting" is not literally complete: flip 1 (OLD and NEW) also moves the values of four non-drawn close calls on row 16 (about 3e-4); readthrough_draw.js does not compare values. Not a page field.
- Reading 9's "yes" rests on 9b, whose aim_fits half can't act; in effect 9b flips only the older pitch-before test.
- Flip 7's "letting the draw reach group 3" is reasoned from OLD = NEW base calls, not measured directly.
- Pasted guard and tests ran on 22769c29; later commits add outputs, text and readthrough_draw.js only; every reviewer's fresh run passed.
- flips.js comment: "written outside the repo by engines.js" (no engines.js committed) and "edits are applied to the original text" (applied in sequence; no overlap, no effect).
- b4grid_rerun.txt prints "(run header left out)"; the "-> v14/job10i/b4grid.md" line is second to last, not last.
- Flip 5's :1166 is NEW's line; OLD's is :1164.

## Job 10g2 (round 3, job E2), minors left at DONE (reviews 27 and 28, at 46292737)

- "About three times" spans 3.0 (split 2) to 3.6 (split 1); "three to three and a half" would be more exact.
- Dummy 4 is "missed a different type", not "only a different type" (`v14/job1/run.py:95`); dummy 4 and piece 4 were each fitted alone, never together. Review 28's own check puts the overlap's effect at about 0.1 point. Job 1 also counts a miss with no recorded type as "different".
- Job 1's log-loss comparison (piece 4 about 11 to 15 times stronger than dummy 4) is HS evidence for ruling 3 that section 0 shows only in words.
- "It follows from ruling 3's words" (zero for the whiff bump): for the whiff bump the zero follows from the loop manager's reading that "re-measure the effect" reaches it; the reach is stated as Drew's call elsewhere.
- "Zero" for the near-tie rule is loose (it has no size); "would not count it" is closer.
- Section 0 line 19: the app's size is the bundle's refit (p4_whiff 0.268, both seasons), not job 1's joint fit; "about +2.4" still holds.
- Spec 2.4 cited at `:58` (heading at :55-56); the spec `:50` quote stops mid-sentence without an ellipsis.
- check_kinds.py reads only `hs_games` games (quality-checked); reviews 26 and 28 scanned all 2022 and 2023 games (4,587 / 4,589) and found the same labels.
- The question in section 0 is four sentences; the ask itself is one. Carry-over and stop-clause paragraphs are dense for a coach.
- DECISIONS_NEEDED reading 5 still cites "engine :425-426" (stale line numbers, outside the report).
- LOG lines 119 and 130 (early E2 entries) list only (a), (b), (c); history, superseded by the report.
- Inconsistency across jobs: a stale review range in a top note was graded a blocker in E2 (review 14) and minor in job B (review 9).

## Job 10j (round 4, job E3), STOPPED under loop rule A (not reviewed)

- The builder ran `v14/job10j/games.js` once on one task before any pass rule existed (header counters only; no
  calls-changed number read). Disclosed in its report.
- The prompt's pitching-change pair (pitcher 10: four-seam, cutter; pitcher 8: sinker) shares no fastball kind, so it
  can't show reading 6's example; to fix at a restart (DECISIONS_NEEDED, Round 4).
- `app/engine_v14_bench.html` still inlines the job 10g engine (stale since job 10g; test 13 reads only the engine).

## Job 10k (round 4, job L4), minors left at DONE (reviews 1 and 2, at ab52bfbc)

- Report says the final commit is 8d1158b2; the final job commit is ab52bfbc (report and LOG only). Guard and tests
  pasted from 2f9c0a80; both reviewers' fresh runs on ab52bfbc match.
- `v14/job10k/breakages.js` was edited after the pass-rule commit (regex escape), before it gave any output; disclosed.
- `app/engine_v14_bench.html` still has the old setup 4 wording (stale since job 10g).
- Old-wording checks in closed jobs' scripts (`v14/job10e/readthrough.js:59-61`, `v14/job10d/readthrough.js:104`) now
  find nothing.
- Test 72's minimum of 20 changed labels (1 with the ending) is a sanity floor inside the test, not an engine rule.
- The reviewers' prompt context sentence about E3 was garbled ("job E3 (10j) before it stopped"); both read it right.

## Job 10j (round 5 restart, job E3), minors left at DONE (reviews 1 and 2, at f6877238)

- Report: row 36's hitter "has swung at no fastball" not checked by a reviewer (row 36's call is the same either way).
- `v14/job10j/case12609.js` kept as the round-4 record but reads the reworded condition; a re-run prints different
  counts (disclosed).
- START's engine header said "revision 19" while `CODE_VERSION` said rev 20 (left over from job 10k); now both say 21.
- `v14/job10j/guard_after.txt` lacks the trailing "exit 0" line the round-4 copy had.

## Job 10l (round 5, job L5), minors left at DONE (reviews 1 and 2, at 6a681f51)

- Test 41's job 10k comment says setup 4's sentence "no longer begins Good setup pitch" (out of date; check right).
- `v14/job10l/breakages.txt` prints "unbroken_baseline: NOT CAUGHT" for the unbroken engine passing (odd wording).
- LOG says "All 9 pass rules hold"; PASS_RULES.md has 10 items, the 10th being "nothing else is a pass rule".
- "Ending dropped" breakage is not caught by test 41 alone (65, 71, 72, 73 catch it; reported).

## Job BENCH (round 5), minors left at DONE (reviews 1 and 2, at a8633ee0)

- Report puts test 13's new checks at `app/engine_v14_test.js:787-788`; they are :786-787.
- ebc22c5e ("script fixes before the counts are read") also committed some outputs (equality, runner, breakages);
  all after the pass-rule commit; breakages rerun in aa4cf4fd.
- Test 13 uses `includes`, so it does not check the page's runner block (no call effect; possible tightening).
- `v14/bench/breakages.txt` prints empty "START's test 13 passes:" lines (shown, not judged).
- `app/engine_v14.js` line 1 header comment says "revision 21" while `CODE_VERSION` says rev 22 (left by L5); the page
  copies it. Fixing it is one engine edit plus a page rebuild; no call change.

## Job 10m (R13 restart), round 6
1. checks.js gives tests 19/20 as 13034 / 7273 chars; reviewer extraction 12424 / 7095 (line endings; text identical to START). (review 1)
2. Measurement .md files and part headers record the script commit (47ec655e); rerun at tip changes only that line. (review 1)
3. Report's breakage list names test 20 under "rule with first base open" (it fails only on the broken copy). (review 1)
4. PASS_RULES.md, engines.js and new tests name START 520a7fba; the restart began at 42dacfed (same engine bytes). (review 2)
5. Report's guard/test output is from 47ec655e, not f5f5bab2 (identical engine, tests, bench, bundle). (review 2)
6. Engine line numbers in "Decided by the loop" off by a line or two. (review 2)
7. Runner-up in BL3 measured from the value-best call (as the prompt said); noted for Drew under facts. (review 2)

## Blind set (G part 1), reviews 1 and 2 on 527e8b8d
1. REPORT_blind.md: the 2,000-phrase side balance (mean 20.0 of 40, spread 3.15) has no committed script or output; review 1 reproduced it (19.98, 3.16, all 800 used).
2. REPORT_blind.md: "4,446 files searched"; the check now prints 4,454 (it counts new files).
3. Not tested: whether browser storage works inside the claude.ai artifact view (tests used file://); the page warns when it can't save.
4. Coming back with the phrase after list 1 is finished skips the "List 2" intro screen.
5. Arsenal decision 2 uses kinds first thrown at or after the situation (review 2: 129 / 111 items; the real pitch is such a kind in 3 list-2 items). Disclosed as decision 2.
6. V1.3 never calls Chase at 2-2, 3-0 or 3-1, so a Chase at 2-2 on list 1 is certainly V1.4's (one case of the disclosed 56-of-63 note).
7. A between-innings pitching change gives the inning-start batters-faced and regression to the outgoing pitcher; the app depends on tap order.

## Blind set rebuild (1db1c7e2), from reviews 1 and 2 (both CLEAN)
1. Under (b), V1.3 still logs earlier pitches at `middle`, and two other spot-keyed reads use it: the "went back" bonus (engine.js ~1607, `succ|kind|middle`) and the hitter's look (eye level of `middle`). The owner named three reads; decision 5 discloses the rest, but the report could name went-back as spot-based.
2. Grade tell: when the pitches differ, V1.4's pitch has the higher shown grade 115 vs 71 (list 1) and 136 vs 79 (list 2). Added to the report "for Drew's eyes".
3. V1.3 command from command13 is fractional (2.78 for grade 5, 3.22 for 6); the app's field steps by 1 (index.src.html:1614) though learner.js accepts any 1-5. Disclosed as a straight line; the report could say the values aren't whole.
4. grade_check.py checks only the situation's pitcher; earlier pitchers in the game (graded for V1.3, decision 4) use the same prior() and were checked by review 1's own script (2,031 pitchers, 0 mismatches) but not by a committed check.
5. Wording: the grade spread table counts once per pool item, not once per pitcher (FB totals 400).
6. Carried over (decision 6): the arsenal includes kinds he throws later in this game, so for 25 list-1 and 20 list-2 items a kind is in the arsenal only because of pitch j or later; in 4 list-2 items that kind is the real pitch.
7. Wording: "list 2 has a few less 3-2 and loaded" - list 1 is also short in "other" (77) and loaded (130).
8. Wording: "a strike is anything but a ball or hit batter" - in the calculation a hit batter counts as a non-ball.
9. Wording: verify.js header comment (lines 6-8) is spliced out of order.

## Job 10n (S30), reviews 1 and 2 on 23a9d0fb (both CLEAN)
1. Test 85(a): in all four cases the count-table winner also has the higher value, so the tie_straight_to_value breakage is caught only by test 84 (one random case).
2. REPORT_job10n.md doesn't say why World R (185,286 vs 185,239) and two-fastball (203,483 vs 203,453) totals differ from job 10m: the games' player (START) is now job 10m's engine (review 1 proved it).
3. Every breakage also fails test 13 (bench page) by design: noise.
4. Wording: rows 19 and 20 called "the same 3-1 situation"; their logs differ.
5. Test gap: no test situation carries pitcher history, so a measure that wrongly used the history pull would pass (review 2's history_in_measure; the engine itself is right).
6. Wording: the report's top quote is a paraphrase of ruling 1; the contract (SPEC:276) has it word for word.
7. For Drew (in the round 7 report, not a code item): kind-specific g_ball and strike_rate (readings D2/D3) decide equal grades and equal records by kind; 7-8% of rule states would change with one common value.

## Job 10o (CH0), reviews 1 and 2 on 4c8f9729 (both CLEAN)
1. Test 19/20 char counts in checks.txt and the report (13,034 / 7,273) depend on the extraction; review 1 got 12,424 / 7,095; text equal either way.
2. Test 86's first version failed mid-build (the test's own assertion, pitch-around plus zone spot); corrected before commit, no engine change (in the round 7 summary for Drew).
3. Contract change log says "the reason line's words are unchanged"; the sentence forms are, but lines name only the shorter pool (rows 14, 27).
4. E3 (filter before the groups) moves strike calls in or out of the drawn pool in a few states (review 2's counts); flagged in the report but not counted there (in the round 7 summary for Drew).
5. Some breakages are caught partly through engine crashes (empty pool); each is also caught by a real check.
6. breakages.txt labels the unbroken engine "NOT CAUGHT" (meaning it passed).

## Job 10p (TODAY), reviews 1 and 2 on 3b6cc271 (both CLEAN)
1. Report summary "4,000 random situations in test 91" = 3,363 compared + 637 equal errors.
2. Test 91's touched check counts any shake-off; looser than engines.js touched (pass rule 3 uses the strict one).
3. "ALL TESTS PASSED (tests 1-91)" = 81 JS tests; 53-61 are Python.
4. Report says the frozen engine with piece 2 doubled would call the fastball at L1-046; not verified.
5. Report read-through table row 21: call column says Fastball; it is Curveball, strike, no spot (READTHROUGH_job10p.md:35).
6. No test checks that a bundle without settings.today_scale is refused (the engine does refuse it).
7. Report's "not a fastball" counts treat FB, SI, FC as fastballs; definition not stated.

## Job 10q (SCALE), reviews 1 and 2 on 17059c13 (both CLEAN)
1. load_bundle accepts a negative grades.g_ball_shared (pass rule 2 / test_bundle say >= 0); shipped bundle is positive.
2. Test 91 skips rule states that differ from DOUBLE without checking them itself (tests 84 and 87 cover them); comment overstates.
3. Report says guard/tests fresh at 0c38eda2; same app/ as 17059c13.
4. Report "nothing else in the engine changed": explain()'s information-only strike_measure field changes at every count.
5. "tests 1-95" = 85 tests (52-61 absent).
6. "Grades everywhere" shares only the grade step; piece 2's blend stays per kind outside the measure (as asked).

## Job 10r (CH0b), reviews 1 and 2 on a96b44bc (both CLEAN)
1. Every breakage also fails test 13 (bench page) by design; the real proof is the other failing tests.
2. Test 86 compares exempt states with START10O (job 10n's engine + 2x size), valid because job 10q only touches rule states.
3. Test 96's mix is one pitch in two chase directions; test 97 shows two pitches.

## App hookup H0 (wiring map), reviews 4 and 5 on e7330cf2 (both CLEAN)
1. Line offsets: radar is written at index.src.html:475 (not :478); grade_history check at players_admin.sql:18; gameplan.ts defaultInnings :16; startPlanned level guard :1603-1605.
2. engine_v14.js:220 checks the bundle's extras_runner, not a game input: the app keeps the checkbox off itself.
3. More sit readers: PCDB.likelyDuplicates (db.js:303-305) and pastFixPanel (roster.js:936); more quad readers: learn.js:76,126,247, db.js:290.
4. More portal level lists for college-off: billing/actions.ts:14, app/page.tsx:17, t/[team]/page.tsx:122, _reports/outing.tsx:22, engine_server.ts:8, games/[game]/page.tsx:58.
5. web/lib/pc_import.js is the pitch-file upload parser (the portal's opponent CSV is docs.ts parseHitters: name, number, bats only); it changes only because of the byte check.
6. spotLower and zoneSVG's label throw on an unknown spot (used at index.src.html:1073, 1289, 1363); migrateLegacy copies only grade / command / feel; opp_suggest makes no Eye suggestions; the portal grade() clamp is 1-5.

## App hookup H1 (adapter), reviews 4 and 5 on d6b25900 (both CLEAN)
1. "Mostly <pitch>" can name a different pitch from the drawn call (about 3% of Mostly cases): for Drew.
2. classify reads error text: a pitch named "Game already over" sharing a name would show the game-over message.
3. Test 23's `w` is unchecked; test 9 does not check the dropped group sentence on real engine output (test 30 does, on a made-up line); test 24 runs without coach controls.
4. Chase-spot check runs before the game-length check; two pitchers with no id and the same name share an id; off_today given as a string is dropped silently; an unknown coach spot shows the generic message.

## App hookup H2 (data), reviews 1 and 2 on f2d02b1c (both NOT CLEAN, fixed in the next commit); minors
1. A player may push `pitches`, so a player can change strike_grade (and set strike_confirmed) without a coach; H3's confirm flow should clear the confirmation when the grade changes, and the server does not log strike_confirmed in grade_history.
2. pc_revert_grade restores an old blank ("") as JSON null: the app's cleanGrade reads null as blank.
3. historyPitch skips events from before the six kinds (no type mapping, unlike relearnHitter); a seed of 1.0e2 is stored as 100.
4. web/lib/opp_model.test.ts runs in the web CI (npm test), not scripts/test-app.sh, like the other web unit tests.
5. (review 3 on 5fa7860e) A purge leaves the purged pitcher's pitches inside opponent hitters' summaries until they are rebuilt (his local events are not removed by purge, as before).
6. Dev iPads that ran f2d02b1c may hold v14p:/v14h: docs in the synced `learned` store; nothing cleans them up (dev only, never released).
7. Kinds in history: an event with a cross-up (thrownId) counts the arsenal's current kind; others keep the kind logged at the time.
8. The portal's HitterEditor note says the V1.4 calls read Eye; the call wiring lands in H3/H4.
9. (review 4) An unfinished game left in S.game is left out of the summaries at "Get ready for offline" until it is ended; a cross-up logged with `thrown` but no `thrownId` counts the called pitch's kind; events whose game record is missing are counted (as the learner counts them); reverting a strike_grade with pc_revert_grade leaves strike_confirmed as it was.

## App hookup H2, reviews 5 and 6 on 15a05541 (both CLEAN); minors
1. pc_events_v14_cols is revoked from public and anon but not authenticated (a trigger function can't be called directly).
2. cleanGrade rounds before the range check (0.6 -> 1, true -> 1, [5] -> 5); eventFields doesn't check inning; a non-array shaken_off throws a generic TypeError.
3. v14_app_test's "coaches see the new rows" checks >= 2 as the viewer, weaker than its label.
4. For H4 (calls read the summaries): a purge alone doesn't reload the roster (syncOnce reloads only on merged / skipped), so a purged pitcher can stay on today's staff and get a summary rebuilt until the next sync; a refresh running during handOver / purge can write a just-deleted summary back; summaryOf checks the bundle hash but not that the earlier pitches are unchanged (a pull or a restore uses the last built summary until prep or after-game); joining a locked team leaves V14.cache until restart; dropped pitchers keep their v14p: docs.
5. learnAfterGame loads the bundle the first time before the background sync is scheduled (about 40 ms in Node).

## App hookup H3, review 2 on 4950ede4 (NOT CLEAN: 9 innings after reload; fixed); minors
1. Every pitcher in S.setup.staff must be confirmed, even ones not on the mound or not yet eligible (strict, as the spec reads).
2. If PCV14Game failed to load, the app fails open (no block, no levels turned off) with no warning.
3. An empty lineup makes render() throw in the V1.3 live view (before H3).
4. watchCur() can still hold a stored call while the coach is on another screen after a sync removes a confirmation, until the Game screen redraws.

## App hookup H3, review 1 on 4950ede4 (NOT CLEAN: gameplan_e2e not switched; fixed); minors
1. A strike grade typed as 5.5 is rounded to 6 and confirmed (the H1 rounding rule), though the box steps by 1.
2. No test covers a pitcher brought in mid-game with unconfirmed grades (the block reads the whole staff, so it applies).
3. v11_fixture_test fails 1 of 8 on this Windows machine on a tar path (environment, not this change).

## App hookup H3, review 4 on 5e33d615 (NOT CLEAN: an at-bat solved before the upgrade kept its old level / innings; fixed); minors
1. A V1.3 setup saved at college keeps innings 9 and the extras runner until the coach picks High school (nothing reads them while the level is off).
2. On the blocked Game screen, U (undo) still pops the undo stack behind the checklist; the result keys record nothing.
3. The Roster's team Level list still offers College and Pro; hitter learning reads the team's level, so a college team record keeps college learning at HS.

## App hookup H3, review 3 on 5e33d615 (CLEAN); minors
1. A strike grade changed by sync (a player's push merged in) keeps strike_confirmed: true; only the app's own boxes clear it (H2 item 1 still open).
2. Under the V1.3 test switch, "Get ready for offline" still adds the V1.4 checklist line.
3. startPlanned marks the planned game live and claims it even while the checklist still blocks; the block stops the first call, not the start.
4. Check 4b's "call reads 7" part would pass without the reset (the call input forces 7); "innings === null" is what proves the reset.
5. The new .pstat.ok style is global (only H3's row uses it).

## App hookup H3, reviews 5 and 6 on 9d8fa05a (both CLEAN: H3 has its two clean reviews); minors
1. A call saved on screen before the upgrade can be recorded once before the next call starts the at-bat over (the reset runs at the next call, not at load). Moot from H4: high school calls come from V1.4.
2. Starting the at-bat over also clears its shake-offs and fooled list.
3. Test 4c edits the solve in memory rather than reloading an old game (review 6 ran the reload path by hand and it held).
4. Pitchers stored under the V1.3 test switch still carry blank grade fields (H2's record code; V1.3 never reads them).
5. A grade typed outside 1-10 clears the value that was there before (and a confirmed strike grade becomes unconfirmed) as well as showing the message.
6. Not checked: typing a grade then tapping Confirm may lose the tap to the redraw on blur. Not checked: the top bar may read a stale call for one redraw before the checklist clears it.

## App hookup H4, reviews 1 and 2 on cee43f3e (both NOT CLEAN; fixed: the V1.3 confidence panel beside the V1.4 call, a cross-up fixed later not reaching the engine's game log, shake-offs surviving a pitching change or an undo; also fixed: K shaking off his own pitch, the coach's spot carrying over a new batter or pitcher, an empty "Mostly" check); minors
1. "Crowds the plate" can't be turned off for a hitter whose record says he crowds the plate (the adapter ORs the tap with the record).
2. At high school a shake-off never reaches the V1.3 per-at-bat list, so the "out until the next batter" message never shows; a second shake-off of the same pitch is another entry in shaken_off_now.
3. The browser test doesn't reach the best-strike (no runner-up) or "Mostly" cases; the adapter's unit tests cover both.

## App hookup H4, reviews 3 and 4 on 2742f72d (both NOT CLEAN: shake-offs lost on undo of a logged pitch; shake-offs carried over a skip to the next hitter or revived when a pitcher came back; fixed); minors
1. The Bullpen panel on the Data screen still uses the V1.3 confidence words ("shaky today") at high school (not the live call screen).
2. Undo after a reload does nothing: the undo stack is kept in memory only (before H4).
3. With every pitch shaken off, the engine calls one that was just shaken off (the engine's soft penalty; see H4 minor 2 above).

## App hookup H4, review 6 on be96026e (NOT CLEAN: a pinch hitter in the same lineup turn kept the last hitter's taps, pitch-around and shake-offs; fixed, with K on the inning-over screen); minors
1. Taking the pitcher on the mound off today's staff in Setup moves the game to the first pitcher without bumping the turn counter (contrived: an old shake-off could come back only at the same pitch, batter and inning).
2. Changing a control (off today, a tap, the spot) while his own pitch is on screen replaces it with a new engine call.

## App hookup H4, review 5 on be96026e (CLEAN); minors
1. Fixed: at high school the title row no longer turns red (dot and warning-style "Bring in") from the V1.3 status. Still open: the V1.3 confidence keeps updating on every shake-off and pitch at high school (nothing on the live screen reads it now).
2. The zone picture and its screen-reader label use the V1.3 spot code: a V1.4 "Up", "In" or "Away" call lights the middle box and the label reads "get it over"; a fastball chase off the plate away is drawn above the zone.
3. Undo doesn't reset the manual box's picks or the "Why" view (cosmetic).
4. Test 4c at high school now only checks the 7 innings the V1.4 call reads (the old at-bat table isn't used there any more).
5. The "Why" view closes on every new call, including one redrawn by a control or tap change.

## App hookup H4, review 8 on 867c3411 (NOT CLEAN: undo of a pitch dropped the off-today choices, taps and pitch-around made after it; fixed, and the hitter key uses his id alone when he has one); minors
1. If a pitcher without a database id gets one mid-game, his off-today list and the at-bat choices are keyed to the old staff index and lost (the sample staff and roster pitchers always have ids).
2. Correcting a hitter's batting hand mid at-bat (a hitter with no database id) starts his at-bat choices over.

## App hookup H4, review 7 on 867c3411 (NOT CLEAN: the same undo issue as review 8, fixed in e203a9c4); minors
1. The coach's spot and pitch-around notes live in the V1.4 state only; the watch and the V1.3 reports never see the spot (the logged aim carries it).

## App hookup H4, review 10 on fdb8da56 (NOT CLEAN: undo copied the next at-bat's taps and pitch around over the hitter coming back; fixed: they come over only for the same at-bat, and a restored call made with other choices is asked for again); minors
1. Not checked by the reviewer: undo after Correct with V1.4 choices set.

## App hookup H4, review 9 on fdb8da56 (NOT CLEAN: after undo the restored call could be a pitch now off today, or out of step with pitch around / taps / spot; fixed in 683b73e9 and this commit: a restored call made with other choices is asked for again); minors
1. Test 7d's wording overstated what it checked; it now also checks the call left on screen right after the undo.

## App hookup H4, reviews 11 (CLEAN) and 12 (NOT CLEAN: a stuck "Working out the call" screen after undo out of a refused chase spot; fixed) on d3de6d01; minors
1. The manual box offers pitches that are off today, and a restored manual pitch isn't checked against off today (it is the coach's own entry).
2. A pinch hitter put in through Setup, then an undo: the call made for the earlier hitter can stay when the controls and taps are the same.
3. Fixed: "Leave him at least one pitch" now counts only pitches he still has.
4. Test 4c's title says more than it checks at high school (see review 5, item 4).

## App hookup H4, reviews 13 and 14 on 0323215d (both CLEAN: H4 has its two clean reviews); minors
1. Test 7d's stuck-screen check drives the app's functions rather than taps (review 13's probe did it by keys, same result).
2. At high school engineDown no longer decides anything (liveView and the call panel go by G().v14err); a comment would guard it.
3. The Bullpen's "Bring in" calls makeCall() directly, without recall() (harmless: the key changes).
4. A pinch hitter put in while the chase-spot error is up keeps the old message until the coach taps a control or enters a pitch (manual entry and the controls stay; before this commit too).
5. Undo within the 15 ms between a pitch and its re-call can replace the restored call with a fresh, valid draw (before H4).

## App hookup round 2, R1a reviews 1 and 2 on 959ea685 (both CLEAN); minors
1. A pinch hitter with no roster record, the same hand and the same slot gets the same seed and call (the engine can't tell them apart); written into SUMMARY.
2. When the history cache finishes loading between a call and "Go back", Go back draws a new call (its inputs changed).
3. Fixed in SUMMARY: undo into a game showing an engine error asks the engine again, rather than bringing the error back.
4. Test 7d's "same call, same seed" shows the snapshot came back; 11b's "new draw" checks compare random seeds (a clash is 1 in 2^32).
5. Undo, then the same pitch thrown again, gives a different next call than the first time (only the last draw is remembered); written into SUMMARY.
6. Infield in and steal settings now keep the same call (not engine inputs); written into SUMMARY.
7. Opening "Enter my own pitch" a second time, then Go back, leaves the manual box open under the engine's call (before R1a too).

## App hookup round 2, DEV reviews 1 and 2 on 994924fa (review 1: two Important, fixed or flagged; review 2: CLEAN)

1. (Review 1, Important; fixed) v14_replay.sql printed FAIL but didn't count a check that came out null; now counted, proved with a broken copy, and the fixed script run again on dev (19 of 19).
2. (Review 1, Important; flagged for Drew) Dev's migration history has Supabase's apply-time stamps, so `supabase db push` won't run against dev until repaired; the loop's repair was refused by the safety check. Steps in the record.
3. Fixed in the record: the advisor section no longer claims a local comparison; "no rows in any app table" (auth keeps one earlier account).
4. Added scripts/dev_project/grants_users.sql so the 133-grant check can be repeated (local and dev both 133, 9f041d6c...).
5. Fixed in the record: anon has no table or function grants, but can use 10 id counters on both sides (Supabase defaults).
6. The replay runs in one transaction (one now(), the last user's claims stay set during the superuser steps) where the JS test commits each call; none of the 19 checks depends on it.
7. local_schema.js skips v09_intent; the JS suites' fixture applies it. "A repo build" in the record means the chain without v09. (Since DBFIX, Dec 12: local_schema.js builds all 22 files, v09_intent included.)

## App hookup round 2, DEV reviews 3 and 4 on b8c7bc1c (both NOT CLEAN; fixed)

1. (Review 3, Important; fixed in the record) The repair steps alone don't let `db push` run: v09_intent is older than the last applied version, so the CLI wants --include-all. Now a decision for Drew; production may share it (unchecked).
2. (Review 3, Important; fixed) The record said leaked-password protection was already on the release checklist; it goes on the checklist job H7 writes.
3. (Review 3) The repair commands now say to point the CLI at dev (--db-url or link to fpoiqnswdmyprbyhgukq) so production can't be repaired by mistake.
4. (Review 3) The quoted field CHECK now reads exactly as dev returns it (with ::text).
5. (Review 4, Important; fixed) Three checks passed on a missing row (a missing row reads as all nulls): now `found and ...`; broken copies (e4, e3/e6 lookups missing) report 1 of 19 FAILED.
6. (Review 4; fixed) An error partway through lost the lines so far: now caught, reported as "FAIL stopped by an error", with the lines before it (a bad table name gives 1 of 11 FAILED).
7. (Review 4; fixed) inning, applied and the reverted confidence are compared as JSON numbers, so a string "3" fails as in the JS test; proved with a broken copy.
8. A failure that stops the run counts one failure against the checks run so far ("1 of 11 FAILED"), not against 19. Wording only.

## App hookup round 2, DEV reviews 5 and 6 on 35a4322e (both CLEAN)

1. The record and SUMMARY say dev "was 20 migrations behind"; it was 21 behind (20 applied, v09_intent left off). Wording.
2. supabase/migrations/20261211000000_v14_app.sql's header still says it was applied to the local Supabase only; it is on dev too (still never production). A comment; left alone so the migration file stays as reviewed.
3. Id counters (sequences) don't roll back: each replay run moves them on (dev's grade_history counter is at 15 with 0 rows). "Nothing left" means no rows. Harmless.
4. A run stopped by an error before the first check would print "1 of 0 FAILED" (review 6, S10). Still a failure; wording.

## App hookup round 2b, HP reviews 1 and 2 on d04d9347 (both NOT CLEAN: fixed)

1. (Both, Important; fixed) A save on a confirmed pitch filled a blank confidence with the suggestion and wouldn't let it be cleared; now only a new tick fills blanks.
2. (Review 2, Important; fixed) Boxes matched by row: a pitch removed on the iPad while the page was open moved numbers and a Confirmed tick onto another pitch; now keyed by the pitch's id.
3. (Review 2, Important; fixed) A form left open overwrote someone's newer strike grade (and the coach's stale form confirmed it); now that pitch keeps the newer numbers and the page says so.
4. (Both) Put back restores the number, not the confirmation; flagged in SUMMARY; HP2 makes a coach's put-back confirm it.
5. (Both) Retyping the same number doesn't confirm (the iPad's typing does); unticking while typing a new number still confirms (in SUMMARY, not on the page note).
6. (Review 1) The portal shows the boxes by the program's level; the iPad asks by the game's level. A college program's iPad HS game still confirms on the iPad.
7. (Review 1) The grey suggestion is from the stored Command; a Command changed in the same save gives the new suggestion.

## App hookup round 2b, HP review 3 on 7f1084d3 (NOT CLEAN: fixed)

1. (Important; fixed) The other row boxes (name, type, stuff, command, velo, in use) were still matched by row; now by pitch id, and a pitch with no row is saved as it is. Unit test and e2e step added.
2. (Fixed) 7f1084d3 turned seven files' line endings to CRLF; back to LF.
3. The "newer numbers were kept" note doesn't say which pitch, and the page marks no row. Wording.

## App hookup round 2b, HP review 4 on 7f1084d3 (NOT CLEAN: fixed)

1. (Critical; fixed in 6fd05b5e) A removed pitch let a ticked Confirmed fill from another row's Command; every row is now matched by id.
2. (Important; fixed) Pitches with no id or a shared id shared one set of boxes; their rows are now locked until a save gives each its own id (the iPad's Setup "Add a pitch" makes id-less pitches).
3. (Important; fixed in 6fd05b5e) A pitch added since the page opened lost its stuff, command and In use; now saved as it is. Other boxes: the last save still wins when two forms are open, as before HP.
4. A player can rename or retype a coach-confirmed pitch and the confirmation follows it (the iPad does the same).

## App hookup round 2b, HP reviews 5 and 6 on 8df51025 (both NOT CLEAN: fixed)

1. (Review 5, Important; fixed) Giving an id-less pitch an id cut it off from the iPad learner's values and the coach's answers kept under its name; the portal now leaves it locked and unchanged.
2. (Review 6, Important; fixed) A page opened with no pitches matched by row (no pid_0), so pitches added since lost stuff, command and In use; the form now always sends rows14=id.
3. (Both, Important; fixed) A duplicate id's first copy was editable, and if it was removed its row went to the locked copy; now every copy of a shared id is locked.
4. (Review 6; fixed, flagged) A player could move a confirmed strike grade to another pitch by changing its type; that now waits for the coach.
5. (Review 5; fixed) React row keys were undefined or duplicated for those pitches; now id plus row.

## App hookup round 2b, HP reviews 7 and 8 on 0a29ee22 (7 CLEAN; 8 NOT CLEAN: fixed)

1. (Review 8, Important; fixed) A player's old page undid a coach's later type change and its confirmation; the player row now carries the type it showed, and a type changed since stays with its confirmation (saved_stale14).
2. (Review 8) The stale guard only sees what is already on the server: an offline iPad's later confirmation can lose to a portal save with a newer time (the sync's whole-record rule, as before HP); and read-then-push has a gap of milliseconds.

## App hookup round 2b, HP reviews 9 and 10 on 833a1523 (both CLEAN)

1. (Review 9) The player's "kept the newer type and grades" note: only the type and strike/confidence are protected; his old page's stuff, command, name and In use still apply (last save wins, as recorded). Wording.
2. (Review 9) SUMMARY HP bullet missing a period after "keeps it)". Fixed.
3. (Review 10) An old player page where he also changes that pitch's type removes a coach's later confirmation; a fresh page does the same (his type change always waits for the coach).
4. (Review 10) A pitch with an id but no type would save as Four-seam (the select's first option) and, on his page, lose its confirmation. Real data always has a type (only id-less Setup pitches lack one, and those are locked); the iPad defaults by kind.

## App hookup round 2b, DBFIX reviews 1 and 2 on 3baa65e4 (1 CLEAN; 2 minors only: fixed)

1. (Reviews 1, 2; fixed) The doc's list of the prototype's tables left out pitchers.
2. (Reviews 1, 2; fixed) The Check 1 table is from before v09_intent was on dev; a note now says so and points to DBFIX item 4.
3. (Reviews 1, 2; fixed) pending.js took only 14-digit versions and folded two files with one version into one; it now reads versions as the CLI does (any digits), drops repeated history lines, and reports a second file with the same version.
4. (Review 2) The repair doesn't compare stored statements with the record's md5s; it never writes them.
5. (Review 1) Dev keeps its stored statements (comments left out) rather than the files' text; only `supabase migration fetch` would show that.

## App hookup round 2b, DBFIX review 3 on 08372460 (CLEAN)

1. pending.js prints "would apply" for newer files even when the same run found something that stops db push (the final NOT UP TO DATE line is right).
2. "A missing file older than the last applied one" (doc, pending.js header) means a file not yet applied whose version is older than the newest applied one. Wording.
3. The one-line SQL that set v09_intent's history row to 20261112120100 isn't kept as a script (it is quoted in the review brief: update ... set version = '20261112120100' where name = 'v09_intent' and version > '20261212000000', one row); STATE's "db push check" means pending.js, not the CLI.

## App hookup round 2b, DBFIX review 4 on 08372460 (CLEAN)

1. Dev's stored text for waitlist is the file exactly, comments included (the other 20 rows left comments out): DBFIX item 5 above and the DEV section's "comments outside function bodies were left out" are true for 20 of 21 rows. Wording.
2. STATE's DBFIX row was thin (no commits, "db push check" meaning pending.js). Fixed with the DONE row.
Note: review 4 ran the real Supabase CLI (2.122.1, the version promote.yml pins) on a throwaway local database holding dev's after list: `db push --dry-run` said "Remote database is up to date" and `migration list` showed LOCAL and REMOTE equal on all 22 rows; pending.js agreed with the CLI in every case it tried.

## App hookup round 2b, HP2 review 1 on f66a23e7 (1 Important, fixed; minors)

1. (Important, fixed) A player could keep a confirmed pitch's id and change its type (Fastball to Curveball), carrying the confirmation over. The rule now also requires the same kind and type; tests added (SQL test and the dev replay).
2. A put-back confirms the number it restores even if a player chose it first (his 6 to 9, then 9 to 10: putting back the second gives 9, confirmed; or the coach undoing his own change over a player's number). The coach is the one acting; the put-back button doesn't say it confirms. Recorded under Decided by the loop.
3. (Fixed) The owner check writes straight to the table as the superuser with the owner's sign-in; a real owner off the staff can't write pitchers at all. A note in the test and SUMMARY now says so.
4. (Fixed) A check that tested nothing ("no confidence change was made here") is gone.
5. (Fixed) "A player can't put a change back" now uses a change not yet put back and checks the refusal code (42501).
6. (Fixed) "No signed-in person (a minor's record stripped)": stripping a minor's record is set off by a signed-in coach or parent; harmless (that record has no pitches). Wording now names only server jobs such as a purge. "A direct write" is moot for real users (no table write grant); the test does it as the superuser.
7. A coach's confirmation landing between a player's portal read and his save (milliseconds, inside one request) is overwritten with unconfirmed; the portal's stamps (HP review 2) cover a page opened earlier. Older than HP2.
8. (Noted after review 1) A pitch stored with no type (old data, kind only) gets one from a player's portal save, so the type rule unconfirms it; the portal already did the same (HP review 10, item 4). Coaches' saves are never affected.

## App hookup round 2b, HP2 review 2 on 61f1d106 (1 Important, fixed; minors)

1. (Important, fixed) A player could add a copy of a confirmed pitch with the same id (or, with no id, the same name), or rewrite another pitch onto that id, and the copy stayed confirmed. A confirmation now stays only when its id (or name) appears once in what he sends; tests added (SQL test and the dev replay). Rewriting his other pitch onto the confirmed one's id while dropping the original, with the same type and strike grade, is the same as renaming that pitch (kept, like any rename).
2. Shape, velo and name aren't tied to the confirmation: with two confirmed pitches of the same kind and type, he could swap their names and shapes under the ids. Recorded (the rename rule above).
3. A put-back confirms the restored number even if the player changed the pitch's type in the same save (the put-back shows only the number). Close to review 1 item 2; recorded.
4. (Fixed) A kind or type stored blank and sent left out counted as a change (it failed safe); now the same.
5. A huge pitches list (tens of thousands) makes the check slow, up to the statement timeout; nothing wrong is saved. Recorded.
6. (Noted) A pitcher whose pitches already share an id (the iPad can make such pitches) loses those pitches' confirmations on a player's save; those rows are locked on his portal page already, and coaches' saves are never affected.

## App hookup round 2b, HP2 review 3 on c76c0fb4 (CLEAN)

1. A coach's put-back confirms every copy of a pitch id that a player duplicated, including a copy of another type (his save of pt1 at 9 plus a Curveball copy under pt1; the coach puts back the Fastball row: both copies become 6, confirmed). Needs a player to send a duplicate id and a coach to put it back; close to review 2 item 3. Not fixed (would be: confirm only when the id appears once).

## App hookup round 2b, HP2 review 4 on c763f16f (CLEAN)

1. A player can push his record's pitches as something other than a list (an object); the guard skips it and pc_push stores it. No confirmation leaks (nothing reads it as pitches), but the coach's iPad can copy that broken list over its own and push it back. Older than HP2; a fix would refuse a player's row whose pitches isn't a list (pc_push) or drop it in the guard.
2. Next to review 1 item 8: the portal turns a never-migrated v1.0 pitch (kind FB, shape sink) into kind SI on a player's save, so the kind check unconfirms it. Only for a record a coach confirmed without it ever being migrated; real V1.4 data is migrated.

## App hookup round 2b, H5 review 1 on da19ce9a (CLEAN; minors fixed)

1. (Fixed) After a radio gap, LAST could show a call older than the last one (calls accepted and recorded while the watch was out of reach). A dropped link or a quiet spell now forgets the last call.
2. (Fixed) The sender didn't check the sign when sealing; it shares its byte with the type now (17 would read as 1 / Four-seam). It now refuses a sign outside 1-9.
3. A watch still running the old app drops calls with a type or a new spot (it shows nothing; with receipts on the coach sees the call missing). Goes on the release checklist: upload the watch app again.
4. (Fixed) Tests: the watch app's own test now covers the type line, LAST, the button and the layout with four lines; a test checks the frame's type list against the app's PITCH_TYPES; a stale comment and a stale test label fixed.
5. (Fixed) The V1.3 "Call my own" box kept a V1.4 aim from the call it replaced (only if the level changed mid-game); it now drops it.
6. (Fixed, loop's choice) A pitch with no type sent its kind's usual type (a guess shown as fact); it now sends none.

## App hookup round 2b, H5 review 2 on 1a29253b (1 Important, fixed; minors)

1. (Important, fixed) The button brought back a call the coach had taken back (a shake-off, his own call, back to the engine's call), on that watch only, with a new call's buzz. The coach's clear now says whether the pitch was recorded; only then does the button show it (LAST). Undoing that pitch takes it back too. The replay has its own short buzz.
2. (Fixed) Pairing-only mode sent the type number on every call, so an old watch app dropped even untyped calls; it now goes only with a type.
3. A queued call overtaken by a newer clear before it was written (tens of milliseconds) never reaches the watch; if that clear says pitched, LAST shows the call before. Rare; recorded.
4. (Fixed) Tests for the quiet-spell rule (NO LINK forgets the last call; the same call repeated puts it back and counts as the last) and LAST's position left of the sign.
5. (Fixed) The replay's buzz was a new call's; it now has its own.
6. (Partly) The watch shows the type, not the roster name the coach sees; the Accept button's tooltip now says the watch gets the sign, the pitch type and the spot. Drew's call (flagged in SUMMARY).

## App hookup round 2b, H5 review 3 on fb18f536 (CLEAN)

1. An old watch app in pairing-only mode drops the pitched clear (X<n>,1), so a recorded pitch's call stays on its screen, and a typed next call is dropped too; the coach is warned only for calls (with receipts on), not clears. Sealed mode isn't affected. Release checklist: upload the new watch app to every watch before using this release; a version handshake (refuse to key an outdated watch) would close it.
2. Tests don't drive the third out, the next inning, a pitching change, a reconnect or two watches with the pitched flag in the browser (the unit test covers the third out by its effect only). The paths were traced by hand in review 3.
3. The coach app's memory of the pitched call isn't reset by end of game, soak start or a mode switch; harmless (another game has another id; at worst one extra clear).
Note for Drew: after the third out, the button shows the inning's last call until the next inning's first call is accepted.

## App hookup round 2b, H5 review 4 on bec087bc (CLEAN)

1. (Fixed, wording) The watch README and a comment in the watch app still said a shake-off's call comes back on the button.
2. watch14_e2e checks the spot words with the sender's own mapping (locCode14); the unit test (watch_test section 11) pins every mapping, so it is covered there. Recorded.
3. watch14_e2e's 'nothing readable on the air' check adds little beyond the 16-byte length check. Recorded.
For Drew: the pitch type is now readable on both wrists (a batter or a runner could see it); the 2026-11-15 prototype plan said codes only. Options: the type on the pitcher's watch only, or a setting. Added to SUMMARY.

## App hookup round 2b, H6 review 1 on 866998d5 (3 Important, fixed; minors)

1. (Important, fixed in the app) The portal's coach's calls table misread V1.4 pitches: the coach's own pitch logged no engine mix ("Not logged (older app)"), and the engine mix listed each chase direction apart, unsorted, so the report's top three were wrong. The coach's own pitch now carries the mix of the call he set aside; the mix is merged into the reports' spot words and sorted by share. The test checks the table's rows.
2. (Important, fixed in the test) The outcome checks passed trivially with no findings; they now also match the page's own "N situations checked" (outing reports and the recap).
3. (Important, fixed in the test) Dev mode cleared the named team's pitchers (the delete syncs). It now refuses a team that already has pitchers or games.
4. (Fixed) Results, Undo and Sync now are tapped on screen (not keys or calls); the no-signal message is read off the screen; Sync with the signal back must show no error.
5. (Fixed) The pitching change is mid-inning (4.1 and 2.2 innings); undoing a shake-off is checked to take it back; the 6th's shaken pitches are compared.
6. (Fixed) The site started by the test gets no email, payment or server keys from the shell.
7. (Fixed, checklist) Undo a logged pitch, the spot picker, Off today wording, where Sync now is, the home screen app's own data, ballpark Wi-Fi with no internet, fast taps not zooming, the coach's calls table.
8. The game summary check only looks for the pitchers' names on the page. Recorded.
9. Ballpark Wi-Fi with no internet ("Couldn't reach the server") isn't run by the test (the browser's offline switch is); it is on the iPad checklist. Recorded.
10. For Drew: at high school most engine calls are "strike, anywhere", logged in the reports' words as "middle", so the portal's heat map of where pitches were called shows most of them as "Get it over"; and an engine pitch thrown to the coach's own spot is logged as the engine's call. Added to SUMMARY.

## App hookup round 2b, H6 review 2 on 0bc02e46 (1 Important, fixed; minors)

1. (Important, fixed in the test) Sync now wasn't really tested: the app's own background sync sent game 1 first. Game 2 now starts offline, the test waits for game 1's learning (which syncs on its own, by design) while still offline, brings the signal back mid-game, checks game 1 isn't on the server, then taps Sync now and checks it all arrives.
2. (Fixed) The test now checks every logged pitch's count and outs against its own count (the outcome code reads them), and that each of the coach's own pitches logs exactly the mix of the call he set aside, including one entered over another.
3. Since V1.4, for an engine call: prob is the share of its own aim, while the logged mix adds up the chase directions and calls every strike "middle", so prob need not equal a mix entry's share, and dist need not be the first five of the mix. Nothing reads them that way at V1.4 (only the V1.3 logging_exact_test checks it). Don't build on it.
4. A pitch thrown with the engine down logs an empty mix; the portal's table says "Not logged (older app)". Same as V1.3; wording wrong for that case. Recorded.
5. (Fixed, checklist) "Where it ended up" grid; End game at the top of the Pitch log panel.
6. Dev mode refuses pitchiq-prod by its project ref only (a custom domain would get through) and checks the team for pitchers and games only (the test touches nothing else). Recorded.

## App hookup round 2b, H6 review 3 on ba3e5b8e (1 Important, fixed; minors)

1. (Important, fixed) Nothing proved the sync that runs by itself (after End game, when the signal or the app comes back), which a coach relies on and Safari may pause. The test now ends game 2 with a signal and waits, without a tap, for its pitches on the server; the iPad checklist has two steps for it (no tap after End game; Airplane mode off while locked).
2. The dev run was on 866998d5 (41 checks), before review 1's app change; it is run again on the final tip with a new empty team before H6 is called done.
3. (Fixed) Labels: three own pitches; the recap's strikeouts are game 1's; the no-signal sync check says what it reads; the V1.4 columns check now compares the seed too.
4. (Partly fixed) Each engine pitch's logged mix is now checked (one entry per pitch and spot, sorted, adds up to 1). Recorded: the own-pitch mix is compared with the app's own copy; the order of outings is the portal's own rule copied (the doubleheader point is with Drew); off today with two pitchers who share the pitch, and undo of a batter-ending pitch, aren't run.
5. Pitch-around, off today and the three taps aren't in the logged pitch, so a logged seed alone can't replay a call made with them, and the portal can't tell a pitch-around walk from another walk. Set in H4. For Drew (SUMMARY).
6. (Fixed) The header comment said pitches go in with keys.

## App hookup round 2b, H6 review 4 on ce5984bb (CLEAN; ran twice, 54/54 both)

1. A few fixed waits before one-shot checks (sign-in, team load, End game) could fail falsely on a slow machine; they can't pass falsely. Recorded.
2. "No sync by itself while a game is under way" is a 2.5 s window; the app's rule (quietSync skips while a game is on) makes it hold regardless. Recorded.
3. Off today lasting the game isn't checked past the 4th. Recorded.
4. Hit by pitch isn't thrown in the game (the count rule matches the app). Recorded.
5. A shake-off followed by the coach's own pitch shows only as a coach row in the portal's table (a V1.3 rule). Noted on the iPad checklist.
6. A pitching change mid at-bat: the portal charges the walk or strikeout to the pitcher who threw the last pitch, not by the official scoring rule (V1.3). Noted on the iPad checklist.
7. Outcome tracking counts deliberate chase pitches and pitch-around balls against strike rate, which V1.4 calls more often: "strike rate below normal" findings and drift notes can follow. For Drew (SUMMARY).
8. A renamed pitch keeps its old name in the table's "the engine had" and "shaken off" (outcome tracking keys by id, so it is safe). Recorded.

## App hookup round 2b, H6 review 5 on c3655f2a (1 Important, fixed in the checklist; minors)

1. (Important, fixed) The iPad checklist sent Drew to "the preview site that points at the dev project", which doesn't exist: branch previews use pitchiq-prod (PLAN_portal 2026-11-12). It now starts with how to make the branch's preview use dev (Vercel Preview variables for feat/v14-app; no server key), a check of /app/game/config.json before signing in, and how to get a dev account.
2. (Fixed) The spot picker is a pop-up list on the iPad, not a wheel.
3. (Fixed) Step 16 names where to look.
4. (Fixed when H6 is done) STATE's H6 line still said 41 checks and the dev run on 866998d5.

## App hookup round 2b, H6 review 6 on 128c34c5 (2 Important, fixed in the checklist; minors fixed)

1. (Important, fixed) Two identical PitchIQ icons, and the app never shows its project after setup: a tap on the production icon would send test games to production. The checklist now has the icon renamed PitchIQ dev, the production icon moved aside, and a fresh sign-in as the check (already signed in to the real team means the wrong app).
2. (Important, fixed) Vercel's preview login can trap the home screen app. The checklist says to turn off Vercel Authentication for previews while testing, and back on after.
3. (Fixed) Step 16: the Data tab's "With saved games (N)".
4. (Fixed) Which portal: the same preview address with the dev account.
5. (Fixed) The server key: an empty branch value (else it inherits production's key; it can't work against dev, but the wording was wrong).
6. (Fixed) Check the dev project isn't paused first.
7. (Fixed) SUMMARY flags that the checklist needs Drew's Vercel change first.

## App hookup round 2b, H6 review 7 on dd75b8cf (1 Important, fixed; minors fixed)

1. (Important, fixed) The checklist checked the portal for confirmed grades before anything synced (Confirm saves on the iPad only). The portal check now comes after Get ready for offline, which syncs.
2. (Fixed) The checklist was rewritten in one order (A site, B iPad setup, C game, D after, E not on the iPad, F cleanup): adding the two pitchers to today's staff; "Before the first pitch" expected until the grades are confirmed; ✓ and ! marks and the Safari-dependent data line; Go back to the engine's call on a later pitch; a team named DEV and Setup's "<team> as head coach, signed in as …" line as the check; a cleanup section (delete the dev icon, remove the Preview variables, Vercel login back on, tell Claude when the dev account can go).

## App hookup round 2b, H6 review 8 on f69aa175 (1 Important, fixed; minors fixed)

1. (Important, fixed) Step 8 said to tap Add to today's staff; with two pitchers both are already on it (the button reads Take off today's staff), so following it took one off and the pitching change never showed. It now says what each button means.
2. (Fixed) The portal section is Overrides and style, with The engine had and Shaken off.
3. (Fixed) The coach's portal shows confirmation as the ticked Confirmed box in the Arsenal table.
4. (Fixed) Home is already set on a fresh app: check it.
5. (Fixed) Turning off Vercel's preview login opens every branch's preview: keep it short, or use the bypass.

## App hookup round 2b, H6 review 9 on ef86a299 (CLEAN; wording fixed)

1. (Fixed) Step 7: a fresh app doesn't ask to sign in; it opens on Before the first pitch with the sample Starter and Reliever. The wrong-app check is now your real pitchers or a sync pill; and no pitch before signing in.
2. (Fixed) Vercel's preview login back on right after step 25 (step 26 is the next day and doesn't need the preview).
3. (Fixed) Step 4: the pitchers' strike grades left unconfirmed, or added on the iPad with Add a pitcher.
4. (Fixed) Step 9: typing a grade brings up the number keys and the page shouldn't stay zoomed.

## App hookup round 2b, H6 review 10 on a0b66568 (CLEAN, second in a row; wording fixed)

1. (Fixed) Step 12: tap the Where it ended up grid first, then the result (the spot goes with the next pitch logged).
2. (Fixed) Step 4: Claude makes the account and team; the pitchers by Claude or by Drew on the iPad.
3. (Fixed) Step 8: the sample Starter and Reliever may still show on the Game screen until Drew's own pitchers are on today's staff (harmless: never synced).
4. (Fixed) Step 24: the reports are under Game Day, Played, Reports.

## App hookup round 2b, H7 review 1 on 80f81f5c (5 Important, fixed; minors fixed)

1. (Important, fixed) H7's edits turned app/index.src.html, app/v121_shake_e2e.js and app/v123_fixes_e2e.js from LF to CRLF (a whole-file rewrite in git; release step 1's merge would have been one 3,822-line conflict). Back to LF: the H7 change is 6 lines; the built page is byte-identical. OPEN_MINORS.md is all LF now (review 2: its 168 CRLF lines were there before H7, from earlier rounds; it isn't on main, so no merge harm). Edits now keep each file's line endings.
2. (Important, fixed) The checklist went around the repo's Promote workflow with bare CLI commands. It now uses the workflow (as builds 1-4), in their order: auto-assign off, merge, CI, Promote, Vercel promote. A change to promote.yml adds include_all (v09_intent is older than production's last migration) and dry_run_only, both off by default (flagged); GitHub refused Claude's push of a workflow file, so it is scripts/release/promote_include_all_dry_run.patch for Drew.
3. (Important, fixed) A rollback section (Vercel Instant Rollback; the database stays; the old app on new records and the watch marked not checked).
4. (Important, fixed) Production is on 1.4.0: the changelog has "Also in this release: 1.5.0 to 1.5.5"; the checklist says leave NEXT_PUBLIC_PITCHIQ_D2 off, and offers branch protection and --no-ff.
5. (Important, fixed) The delete list had hs_rates (used by chain_v08 and the refit chain) as unused; it and chain_v08 are under Must stay, and the two data fetchers are marked "only if never fetched again".
6. (Fixed) Only v09_intent rewrites events (v14_app adds plain nullable columns).
7. (Fixed) The version line names engine 1.4.0 at a turned-off level too (new check, v14_setup_e2e 34); the APP_VERSION comment and the changelog no longer say "other levels".
8. (Fixed) The level block is v14_game.js:71; deleting a suite also removes its test-app.sh run line and PITCHIQ_KNOWN_RED entry; watch users told not to use the watch until it's re-uploaded, and the re-upload comes before any game; "two reopens" for the update; main's fixed-code watch tests get rewritten, not dropped.

## App hookup round 2b, H7 review 2 on db87d0a7 (2 Important, fixed; minors fixed)

1. (Important, fixed) No backup and no live-game check before a migration that rewrites events. Section 3 now: back up pitchiq-prod and note the time, the live-game query, the events table's size.
2. (Important, fixed) The changelog and "tell coaches" now say what's gone from the HS / travel Game screen (confidence, strike rate, trust line, fatigue warnings) and that check-ins and learned values no longer change a call.
3. (Fixed) The OPEN_MINORS line-ending record corrected.
4. (Fixed) Production's migration state isn't known: step 2.5 checks schema_migrations first (three pending, or two if v09_intent is already there: then no include_all); the changelog no longer says "none on production" for v09_intent.
5. (Fixed) The patch's dry run uses pipefail and 2>&1, so a CLI error turns the step red instead of an empty green list.
6. (Fixed) The patch goes on main before the merge (CI once); promote and tag the last push to main, with git tag -a.
7. (Fixed) CI: the four required jobs named; v14-scoreboard may be red.
8. (Fixed) Merge from origin/feat/v14-app after a fetch; turn auto-assign back on if the release is abandoned.
9. (Fixed) The rollback's "not checked" names the old portal too (its pitch form may drop the strike grade and confirmation).

## App hookup round 2b, H7 review 3 on b132f3bc (CLEAN; minors fixed)

1. (Fixed) The live-game query is run again just before the apply (a game could start during the merge and CI).
2. (Fixed) Disk room for v09_intent: three rewrites of events in one transaction; 3.3 checks the events and database sizes against the plan.
3. (Fixed) 2.5 also checks builds 1-4's last migration and v08_inputs are applied.
4. (Fixed) "section 4" / "section 5" instead of ambiguous step numbers; auto-assign off moved to release day (3.0).
5. (Fixed) CI jobs by their display names and ids.
6. (Fixed) What to do if Apply stops part way.
7. (Fixed) Opponent eye is in the opponent record, not a migration; eye joins power, contact and speed.
8. (Fixed) Section 9: portal sign-in checks and a query for which devices run the new app.
9. (Fixed) SUMMARY's "exactly the three" updated; a query to find college and pro teams.

## App hookup round 2b, H7 review 4 on 582298a0 (2 Important, fixed; minors)

1. (Important, fixed) Step 2.5's query (latest 8 versions) could never show v08_inputs or v09_intent (11th and 12th newest): a false stop. It now asks for the five versions by number.
2. (Important, fixed) `python build.py` crashes on Windows (cp1252); the checklist says `python -X utf8 build.py`.
3. (Fixed) SUMMARY: engine 1.3.5 shows only in the V1.3 test mode (a failed bundle load still reads 1.4.0 and goes to manual entry).
4. (Done when H7 closes) STATE's H7 line.

## App hookup round 2b, H7 review 5 on 2b6647ea (CLEAN; minors fixed)

1. (Fixed) The patch step has commands Drew can run on main (the file is on the branch: `git show origin/feat/v14-app:... | git apply`), with the commit and push.
2. (Fixed) The merge has -m, so no editor opens.
3. (Fixed) Abandoning after the merge: revert the merge on main first, then turn auto-assign back on.
4. (Fixed) The new-app device query groups by each pitch's own deviceId (a game's deviceId follows the device that last took it).
5. (Fixed) The rollback notes that Vercel may stop auto-assigning after an Instant Rollback (from the reviewer's memory of Vercel's docs, not checked).

## App hookup round 2b, H7 review 6 on b2ba4e42 (1 Important, fixed; minors fixed)

1. (Important, fixed) Abandoning after the merge and reverting left a trap: merging the branch again says "Already up to date". Section 3 now ends with what to do when stopping at each point (before the merge, after it, after section 4), and says to ask Claude to retry (revert the revert), never to repeat the merge.
2. (Fixed) The rebuild must change nothing; if app/dist changed, stop (a fresh Windows clone with core.autocrlf true changes the bundle's bytes).
3. (Fixed) Every git step runs in one clean release worktree, C:/dev/pc-release (shares the repo's core.autocrlf false); the patch commit names its file instead of -am.
4. (Fixed) Auto-assign goes off after the backup, live-game and room checks (3.4), so stopping at those needs nothing undone.

## App hookup round 2b, H7 review 7 on e7a5e30c (CLEAN; minors fixed)

1. (Fixed) "section 6", not "step 6", for the watch re-upload.
2. (Fixed) The revert command: find the merge's id with git log, then git revert -m 1 --no-edit (no editor).
3. (Fixed) Merged but not pushed: git reset --hard origin/main in the release folder, then auto-assign back on.
4. (Fixed) Branch protection: leave a bypass for yourself, or turn it on after the release (the checklist pushes to main directly).

## App hookup round 2b, H7 review 8 on f9c703a5 (3 Important, fixed; minors fixed)

1. (Important, fixed) Git on this PC signs in through gh without the workflow scope, so Drew's pushes of the patch and of the merge (the branch adds a ci.yml job) would be refused, like Claude's. Every change to main now goes through GitHub's web pages: the promote.yml edit in the browser, the merge as a pull request (Create a merge commit), the PR's Revert button, the tag as a GitHub release. The checklist says not to widen the sign-in (Claude's sessions use it too).
2. (Important, fixed) No git name or email on this PC: with the web route there are no local commits or tags left; the local folder is only for the rebuild check.
3. (Important, fixed) pitchiq-prod is on the free plan (may have no dashboard backup): 3.1 gives a Docker pg_dump command with the session pooler string, a size check, and stop if it can't be made.
4. (Fixed) The live-game query shows only games started from a website plan (others reach the server when they end): 3.2 says ask the coaches, and includes suspended games.
5. (Fixed) LEVEL_AVG in learn.js stays (refit_chain.py rewrites its line).
6. (Fixed) 2.6: the two new versions must not be there yet.

## App hookup round 2b, H7 review 9 on 3367155b (2 Important, fixed; minors fixed)

1. (Important, fixed) The Docker pg_dump command failed in Git Bash (it rewrites /out/...): MSYS_NO_PATHCONV=1 in front.
2. (Important, fixed) A hand-typed promote.yml edit was never checked. The whole new file is scripts/release/promote.yml (paste it); then `git apply --check -R` of the patch against main's file must pass, else stop.
3. (Fixed) The database password: URL-encode special characters; if reset, update SUPABASE_PROD_DB_URL. The backup check is pg_restore -l, not a size guess; what to do on "permission denied".
4. (Fixed) Wait for the pull request's checks before merging; re-run a failed CI job once before stopping.
5. (Fixed) Leaked-password protection is locked on the free plan: skip it.
6. (Fixed) Which watch file to upload, and how to get the pre-release one for a rollback.
7. (Fixed) A stop during section 4: auto-assign stays off.
8. (Fixed) The college/pro query lists teams with no level separately; 2.8's wording; the delete list's build.py lines; "section 1" in the changelog; SUMMARY says the web route.

## App hookup round 2b, H7 review 10 on 4195f506 (1 Important, fixed; minors fixed)

1. (Important, fixed) The apply --check -R check covered only the lines near each change (a paste missing the file's end passed), and its "no output" rule couldn't hold after git pull. Now: copy with GitHub's Copy raw file; pull as its own command; then `diff` of the whole file must print nothing (tested: a good copy prints nothing, a cut copy fails).
2. (Fixed) "local checks (2.5 and 3.6)"; replace [YOUR-PASSWORD] with the brackets, and % as %25; the revert-then-auto-assign wording; 3b795b94 is still right after the 2.5 edit; the college/pro query is a rough guide (each iPad picks its level), so tell every coach who calls college or pro; a typo in the delete list.

## App hookup round 2b, H7 review 11 on 5261a203 (CLEAN; minors fixed)

1. (Fixed) The promote.yml diff uses --strip-trailing-cr (a CRLF paste prints nothing; a cut copy still fails, tested), and the missing-final-newline exception is described as diff really shows it.
2. (Fixed) $, ! and backtick added to the password characters to URL-encode (Git Bash expands them inside double quotes).

## App hookup round 2b, H7 review 12 on 6f405e0a (CLEAN; minors fixed)

1. (Fixed) 3.7: Vercel's build of the merge commit must say Ready before section 4; a stop in section 5 leaves auto-assign off.
2. (Fixed) 3.1: `set +o history` before the docker commands and `set -o history` after, so the production password isn't kept in Git Bash's history.

## Analytics A0 report, reviews 7 and 8 on 15c0e6e8 (CLEAN)

1. (Open) Report "First" section: says the closed-season numbers of three scripts are in pushed commits c1090182 and
   b5ab59f6. Only Q1's and Q5's are; the closed-season in-play hit rate was read but never committed (q2_quality first
   appears in 3c0d0067, 2022-2023 only). Overstates, hides nothing.

## Analytics A1 (found on the way)

1. (Open) A0 report section 7 and `out/q7_surfaces.txt` say "36 files": they are 36 entries naming 35 different files
   (`supabase/migrations/20261118010000_reports.sql` is listed twice, for the public recap and for the frozen recap keys).
   A1's isolation test (`web/lib/dash_fetch.test.ts`) checks both numbers. Wording only.
2. (A1 reviews, not blocking) Average velocity on a pitch card shows from one reading, with its count beside it (a mean, not a rate).
3. (A1 reviews) The coach's games come through pc_game_list (limit 400, newest first); a team with more than 400 dated games and no season ever closed would show the coach fewer old outings than the player sees. Shared with the reports.
4. (A1 reviews) A crossed-up pitch no longer in the arsenal resolves to its snapshot's kind for a coach and to "?" for the player (pc_report_event drops the snapshot). Shared with the reports.
5. (A1 reviews) dash_access_e2e: only Sim Pitcher 14 has TrackMan uploads, so "no TrackMan rows of pitcher 22/40" can't fail; the denials on pitcher 14 (another player, another team's coach) do cover uploads. Any thrown error counts as "nothing" in the denial checks.
6. (A1 reviews) TrackMan rows from two files on one date, and PitchIQ games on one date, are ordered by database id, not time.
7. (A1 reviews) combine(): a TrackMan row that takes a PitchIQ key keeps its own kind; if a TrackMan date is the earliest row for that pitch, the card's chip follows TrackMan's kind (uploads know only FB/SL/CB/CH).
8. (A1 reviews) On the player path, V1.4 called spots fall back to the V1.3 quad (lossy); harmless while command isn't on screen.
9. (A1c reviews) Source chip counts are the whole record, not the chosen window; pitch kinds outside the six use the fastball colour; trend date labels can sit close together at 6 (phone) or 14 (laptop) outings; the phone's trend end label sits near the last point.
10. (A1 reviews) Not-found pages answer HTTP 200 (notFound() inside Suspense after streaming starts), as elsewhere in the portal; dash_fetch.ts has no "server-only" marker (aimLookup needs the key passed in); dash_access_e2e calls the read functions, not the pages (pages were checked by hand in review: 15 URLs per user); no parent-of-two, removed member, lapsed team or limited-preset coach in the seed; a name split on purpose and an HTTP fetch are beyond an import check (said in the test).
11. (A1 reviews) On the player path without the aim supplement (as the page calls it), a V1.4 pitch's `called` comes from the V1.3 quad, so command would differ from the coach's; dash_access_e2e checks parity with the supplement on and with an empty arsenal. Fix both before command goes on a screen (with Drew's answer on aim).
12. (A1c reviews) Phone dock: 8 items in a strip that scrolls with no cue ("Recap" cut at 390 px); 7 already overflowed before A1. The new pitcher's K%/BB% show the dashed level tick without its number; "at-bat" can break at the hyphen; iPad landscape cards leave a gap at the right; the grey "Normal" situation bar isn't in a legend; the movement map draws at most 3000 dots while its label averages all.
13. (A1b reviews) The isolation test follows imports, special files and slots; it does not follow `new Worker(new URL(...))` or createRequire, doesn't catch a proxy rewrite to a dashboard URL, reads nothing in the three .sql entries, and knows the dashboard by file names (a new dashboard-only helper needs its name added to DASH). A 320 px or 280 px screen, or a large browser font, can turn a 4-digit bar label into "17…" (never a wrong digit; the caption has every count).
14. (A1b reviews) The isolation test checks what surfaces import, not what dashboard code might do to shared modules (a hook registered into report_data, a write to globalThis); dash_now/dash_fetch do neither today. uploadPitches selects ivb_in/hb_in it doesn't use. The e2e "nothing" helper doesn't check the player path's game count for another pitcher.
15. (A1b reviews) dash_recap_diff.mjs removes its temp folder only on success (a failed run left one; removed by hand) and doesn't report a sign-in error as such (it still fails closed).
16. (A1b reviews) Isolation test: comments naming a dashboard module fail it (deliberate, clear message); type-only imports are treated like runtime ones (stricter than needed); a bare specifier that isn't a package (a future `~/` alias) is skipped as a package; a .d.ts-only module would fail as unresolved; a checkout under a folder named `dashboard` would fail every surface; CSS @import isn't read; `?url` asset imports would fail as unresolved. The test reads densely and its comments name review history rather than the hole each guard closes; e2e section 5's message says "every number" while parity is checked with the aim supplement on.
17. (A2a review 1) A doubleheader split across sources (Game 1 called in PitchIQ, Game 2 only as a TrackMan game file on the same date) shows only Game 1 under "All": combine() drops TrackMan rows on a charted date, and TrackMan files have no game number, so two files on one date are one outing. Pre-A2; for Drew (ruling 4 says "never silently").
18. (A2a review 1) The logged order trusts each iPad's clock: two iPads with clocks hours apart could number the games the wrong way round while the note says "by when his first pitch in each was logged". Possible guard: when game plan times exist and disagree with the logged order, say so. For Drew.
19. (A2a review 1) On the phone trend, every doubleheader game keeps its own tick label, so several doubleheaders close together in the season can crowd. The A2a commit message says 138,302 values matched; the committed recompute output (after Sim Pitcher 14's doubleheader was added) says 138,522.
20. (A2a review 2) Game numbers count only his games that day, not the team's (a tournament day where he pitches the team's 2nd and 3rd games reads Game 1 and Game 2; the note says "He pitched in 2 games"); the data has no team game number. For Drew.
21. (A2a review 2) A doubleheader with no logged pitch times: the coach orders by the game plans' times, the player (pc_my_report has no time) by the order entered, so they can differ; the note says which. More menu: Escape anywhere on the page sends focus to the More button while the menu is open; rotating to over 640 px with it open leaves it open but hidden; at 320 px the 5-item bar still scrolls. No three-game day in the recompute fixture.
22. (A2b review 1) A mark's source "suggested" is what the person says (the function can't re-run the upload check), so it can't be trusted as proof the check suggested it.
23. (A2b review 1) Two arsenal pitches with the same pitch type: upload rows go to the first one only (written in DEFINITIONS.md); flag to Drew.
24. (A2b review 1) The detector's false-alarm rate (0.2% with nothing planted) is per pitcher over 6 to 10 upload days; a season with many more bullpen days raises it roughly in proportion. Say so wherever the rate is quoted.
25. (A2b review 1) A1's simulated TrackMan rows (v14/analytics/a1/sim_games.js) store a lefty's side numbers as the catcher sees them, unlike the real importer; A2's History simulation now mirrors them, but A1's seeded lefty (Sim Pitcher 22) still shows catcher-view numbers on the movement map. Test data only.
26. (A2c review 1) Lapse and account exports (pc_lapse_data, lib/export_files.ts) leave out pitch_versions marks and their notes; the export is one of the 36 fenced places, so this is Drew's call.
27. (A2c review 1) No test runs the three drop triggers against pitch_versions (supabase/test/rls_matrix_test.js counts uploads, upload_pitches and grade_history only); no explicit removed-link read case; versionMarks reads at most 1,000 marks and historyUploads 50,000 rows without saying so; a mark on a pitch later removed from the arsenal stays (History ignores it).
28. (A2c review 2) No end-to-end test of the developing flag through the read (the seed has no developing upload pitch); two History denial checks can't fail (Sim Pitcher 51 has no uploads, 50 no marks); a failed dash_recap_diff run can leave its 2026-04-01 test mark behind (the next run then stops on the duplicate; delete it by hand).
29. (A2b review 3) A suggestion's "before" (the mean of the earlier upload days) is still a float mean, so on an exact half it can read 0.1 off the exact half-up rule the shape averages now use; display only, both scripts agree. The dashboard page needs script to show (it streams inside Suspense, as in A1), so the History sheet has no no-script path either.
30. (A2d review 1, fixed in the follow-up) focus after Remove…/mark/unmark, focus return to the widget link, Close/Escape no longer add history, Escape in a field leaves the field first, "Numbers by day" marker, range chart size, a marked version stays in the widget, biggest shape rows with a noise floor, "No difference" at 0 points, "Not comparable" hides the side-by-side rates and is not dashed, plainer wording, aligned result columns, 44 px upload link, server date check to today. Left as they are (pre-existing, not A2): the phone dock over content in full-page captures, the coach dock cutting off "Settings" on phones, WebKit rendering 600 weights as regular, WebKit's raw date input.
31. (A2d review 2, fixed in the follow-up) focus after two results in a row, card numbers kept for screen readers, the results tag moved under the shape (the shape is the headline), the point difference reads the shown rates, card arrow padding, "for him" wording, the team's date through lib/team teamToday. Left as they are: Back after Close lands on the same dashboard once; the Note hint wraps to its own line; side-break chart ticks are signed while the words say glove/arm side (explained in the note); the widget's pitch links follow the arsenal order while the cards follow usage.
32. (A2d review 3) The Versions widget's `hand` prop is now unused (history_view.tsx:96, passed from dashboard.tsx:95). "Results: no games against either side in both versions yet" would read more exactly as "in either version yet" (history_view.tsx:161).
33. (A3a, pre-existing, logged as Drew asked) The version sheet's date field shows the raw ISO date (2026-04-02) in the Windows WebKit test browser; real Safari on iPhone and iPad draws its own date picker. Not changed.
34. (A3a, pre-existing, not ours) In the Windows WebKit test browser every weight of the portal's variable fonts draws the same (a page with only the font file and explicit `font-variation-settings` draws 400, 600 and 800 identically), and the glass blur behind the phone bar is missing. The fonts do load (document.fonts: hanken and archivo "loaded"). Real Safari supports both, so nothing was changed; check on a real iPhone (docs/IPAD_CHECKLIST_v14_2026-12-12.md style) before release.
35. (A3a review 1) Coverage truth has its own sampling noise (as few as 2,480 swings for whiff) and ranges from one pitcher are correlated, so the 77-83 band's "two standard errors" is approximate. A dismissal can be saved for any day, not only a suggested one (harmless: it only hides that day). "Called not a change by the pitcher" also covers a parent signed in as him (the marks' convention). recompute_history.py was updated by the same author as the module, from DEFINITIONS.md. dash_a2_interact.js part 4 leaves a dismissed row if it fails between the click and Undo.
36. (A3a review 3) PASS_RULES_a3a.md says "as shown" while the script compares the rounded range with the unrounded truth (negligible). unmarkVersion picks its message ("Undone..." or "Mark removed.") from a form field the client sends; a hand-made post only changes the message. dash_a2_interact.js part 4 expects exactly one dismissed row, so a row left by an earlier failed run makes later runs fail there until it is undone.
37. (A3b-recal) read_a3b_recal.py prints "K%%" literally in one heading line (a doubled percent sign outside a format string); the counts are unaffected.
38. (A3c, pre-existing, fenced file not changed) web/lib/report_jobs.ts restAll pages events and games 1,000 at a time with no `order=`, so rows added between pages can be skipped or read twice on a team with more than 1,000 rows. projected_store.ts found the same pattern in its own copy (projected_job_e2e.mjs) and now requires an order on every paged read; report_jobs.ts is one of A0's 36 fenced files, so it is left for Drew.
39. (A3c review 1, left as is) Two runs for the same team at once can write an older result over a newer one, shown as current (not marked stale) until the next run for that pitcher, at worst the next day's cron. With SITE_URL unset, the trigger URL comes from the request's Host (the existing pattern in admin/actions.ts, share_actions.ts); production sets SITE_URL. Any active team member may start a run as often as they like (unchanged pitchers are skipped: reads only). The cron runs teams whose billing is locked (extra work only; the read rule uses pc_team_active).
40. (A3d review 2) On a team that isn't active (billing locked or ended) the read rule hides every Projected row (pc_coach_teams and pc_my_links need an active team) while the dashboard still opens, so the coach's card says "Not enough yet" for a pitcher with plenty of pitches. Nothing leaks; the rest of that dashboard is equally empty in this case.
41. (A3e review 1) On the shared 0-10 point scale (Drew's spec) a typical range (0.7 to 1.0 points) is under 10 px wide, so the hollow midpoint marker nearly covers the band and each bar reads as a dot; the words carry every number. The scale starts at 0, so a range's worse part (below 0) isn't drawn (no seeded row has one; the words give it). For Drew alongside the scale ruling.
42. (sixth set) Closes 40 and 41. 40: the card is now hidden on a team that isn't switched on (loadProjected takes TeamRow.active), and running it showed the premise was wrong: on a billing-locked team the dashboard itself isn't served (the app's 404 page) for the coach and for the pitcher, so "Not enough yet" was never reachable through the page; the hide is kept as a second guard (unit test, access e2e 5b, screens a3-laptop-locked and a3-iphone-player-locked). 41: the fixed 0-10 axis is replaced by one fitted axis per card (cardAxis), reaching below 0 when a range does, with an 8 px minimum bar width.
43. (sixth set review 3, left as is) Test hardening only, nothing wrong in the app: the made-up card's axis and lead checks run only when the card draws bars (they did in every run: "the biggest lever is Fastball command"); the trigger e2e's direct re-insert of its removed row is skipped if the server itself is down in that finally; access e2e 5b puts billing back as 'active' rather than the value read before (the seed's value); other@test.local's team picked with limit 1 and no order (one staff team in the seed); the under-12 s rebuild check could fail on a cold server.
44. (A4a reviews 2 and 3, wording in docs/NOTE_analytics_A4a_shape_2026-12-19.md, left as is) pc_proposal_decide is cited at v11_kinds.sql:9 (a comment); the function is at uploads.sql:267. The importer goes by the throwing hand when a file has fewer than three fastball readings, not only none (pc_import.js:157-159). The slot is also set from the iPad app (index.src.html:2253) and by an accepted slot proposal, not only the profile page. Contrast at engine_v14.js:712-727 includes the tag-based speed exemption (SPEED_EXEMPT, :705, :723). Portal data also reaches the engine through game plans (level, lineup) and opponent hitters (grades), none carrying a tag. Not wording, carried to Drew as part of open question 1: the A3 Projected job also reads doc.pitches[].shape (projected_input.ts:24, projected_tables.ts:96 and :103, cache key projected_job.ts:21), so a hookup that writes a tag into the record would change Projected results too.
45. (A4b reviews 1 and 2, left as is or carried to later steps) A row for a pitch later taken out of his arsenal stays (readable, as pitch_versions rows do; the dashboard draws arsenal pitches only; it can be cleared); loadPerceived reads up to 200 rows ordered by pitch id, so a pitcher who keeps changing pitch ids could push real rows out of his own view. A save already running when consent is withdrawn can land after the trigger (unreadable while he's held; uploads and pitch_versions behave the same). seen() in the access e2e counts any error as "reads nothing" (fine for refusals, loose as proof). "Uploads" for measured-wins counts non-developing upload days (dash_history PitchHistory.uploads), so a pitch whose only uploads are developing stays "you said": the measured shape it would be shown against leaves developing pitches out too (for Drew). The dashboard's arm slot status line is not focused after the redirect (A4e). Test accounts viewer_a4, guardian_a4, pitching_a4, caller_a4 stay in auth.users until the next seed. Carried to A4c: the measured release height and the muted "you said" line weren't on screen in A4b.
46. (A4b, loop) During A4b's reviews the local test database was reseeded once by someone other than the loop (tests/screens/dash_seed.json rewritten 10:04:53, while both reviewers were working; neither reports running it). Local TEST DATA only; the loop reseeded before every later run.
47. (A4b reviews 3 and 4, left as is) The pitch sheet's close sends focus to the Versions card even when it was opened from the In his words row; "(optional)" isn't muted inside the shape form (.pv-opt is only styled under .pv-form); "What does his … do?" and "Clear his pick" read oddly on the player's own account; check_cards' words-only check is trivially true for "sinking" and "slurve" (correct, weak as proof); the database "mirror" check in the e2e is trivially true (the side comes from the card), the real mirror check is sideWords in shape_cards.test.ts; restoring Sim Pitcher 40 in section 8 puts back his record and events but not their sync stamps (test data only); pc_perceived_shape_set picks the first arsenal entry if two share an id (fails closed on the kind).
48. (A4b reviews 5 and 6; A4b closed CLEAN twice at 20e6f319) The page gate doesn't check a held minor, a purged or a soft-deleted pitcher, so the edit controls can show and a save comes back "not allowed" (the database refuses; display only). The interaction test checks 44 px before the clear buttons exist (both carry pv-tap). Taken into A4c: section 8's guard counts five more tables the existing triggers clear (uploads, grade_history, proposals, pitch_versions, projections) and the same zero check for Sim Pitcher 52; a pitch with no kind says so instead of showing an empty section. Left as is: the sheet's kind chip shows the record's kind (dashboard.tsx history input) while the shape section uses the v1.1 kind; changing that input would change A2's history, outside A4 (for a legacy FB/sink pitch the chip says FB above sinker cards).
49. (A4c reviews 1 and 2) Fixed: a pitch whose only uploads are developing now counts as measured (ruling 5, "as soon as an upload exists"; this also settles the developing-only point in 45); no text claims a pitch is or isn't on the map (the map follows the window); side "none" reads "Little side-to-side movement"; you/your on his own screen; the chip legend line only when there's a chip; a real map comparison (Sim Pitcher 14's map byte for byte the same with a pick in). Left for Drew (wording): a coach's pick reads "He said: slow (set by a coach)" to the coach and "You said: … (set by a coach)" to the player, so "said" is credited to the pitcher even for a coach's card; a parent signed in on his child's account sees "You said". Left as is: "muted" (--text-3) inside a --text-2 line is a small step; a pitcher with no hand set is described as right-handed (hand || "R", as elsewhere on the dashboard); Sim Pitcher 22's map check compares two empty maps (no uploads) — a said-only pitch on a pitcher whose map is drawn waits for A4e's seeded pitchers.
50. (A4c reviews 3 and 4) Fixed: a pitch whose only uploads are developing says so in its sheet ("marked developing, hollow on the movement map, left out of Shape over time; they still count as measured") instead of pointing at a shape that isn't drawn; "your" on his own screen in the sheet and the In his words list; the pitchShape comment. Left as is: A2's own "No uploads of this pitch yet" in Shape over time still shows for a developing-only pitch (A2 wording, outside A4; the A4 line above it now explains); a pitch with uploads and a card picked for an earlier kind shows "measured" without the earlier-pick note; the sheet's said line reads "set by the pitcher. Breaks …" (lowercase start after the chip); the test's "svg .pw-chip" count is always 0 (the real check is the map byte comparison, laptop only).
51. (A4c reviews 5 and 6; A4c closed CLEAN twice at 54b84d37) Wording left for A4e's screen pass: on his own screen several labels still say "his" ("In his words", "How it moves, in his words", "His earlier pick", "His record doesn't say…", sideWords' "toward his arm side") beside "You said" and "In your words"; the developing-only line says "hollow on the movement map" though the map follows the window; "Words only: it is never drawn…" has no "it" when nothing is picked; "No upload of this pitch yet" also shows when the only uploads are excluded. Proof gaps: no "You said" chip on the player's own account on screen, no coach view of a normal "both" pitch, no stale card on screen, no horizontal-overflow check at 390 px (A4e's screens cover these).
52. (A4d reviews 1 and 2) Fixed: the wording test now catches hedged arm-slot advice ("he could come more over the top…", "from a lower slot", "drops down"), reads every title, allows a slot's own name only before "arm slot" or opening that note's title, checks each side's direction (not only the hand swap), and catches "it'd"/"he'd", "quarter", "once" and "always"/"guaranteed"; 9 plants (two new). A pitch thrown in games now counts as logged (it was uploads only). The fit card keeps its place between 641 and 699 px. The card is "Pairings and arm slot" and says "the arm slot he picked" when a release height supersedes it. Left for Drew: sidearm and three-quarters pitchers never get a slot note (only the pairings named); an inactive team hides fit notes from coaches too (as Projected); the arm-side "sinking" fastball and the SI "two-seam" card don't count as a "running fastball"; the record's own shape tags (pitchers.doc) aren't used, only A4 cards (ruling 6); the closing line says "your data" on a coach's screen too (Drew's words). Left as is: a pitch whose kind changed keeps its logged games; the card's one-line subtitle lives in fit_view.tsx (card text, not a note); a player's view reads the team switch twice (Projected and fit notes); the dashed note borders are decorative (0.3 alpha); the number-word and "tells him what to do" rules are strict (they'd also refuse a harmless "one" or "start").
53. (A4d reviews 3 and 4) Fixed: number words in a coach's own forms ("in the high eighties", "nineties", "fourth inning", "a couple", "hundreds"), slot advice with "go" ("could go over the top", "going to a lower slot", "the arm slot comes down", "down a notch"), grip advice with no grip word ("hold the ball", "spread it out"), curly apostrophes, "going to"/"gonna"; a game pitch also counts by name (older events and TrackMan rows key by name). Left as is: plain claims with no banned word ("the sweeper is unhittable") still pass when a hedge appears elsewhere — every note is pinned by id and read in full by Drew; wordingProblems can't tell a wrong side from a right one (the direction test pins the four notes); the over-the-top note fires for any curve, also one he called a slurve; section 5's last clean-up isn't in a finally (local test data only).
54. (A4d reviews 5 and 6) Fixed: advice in any grammar — any sentence that names the arm slot, arm angle, arm action, delivery, release point or grip and has a change word in any form ("dropping", "a change of", "raised", "coming down", "shorter") is refused, after a described slot ("the lower release") is set aside; grip names (spike, circle change, knuckle…); "tell him to", "have him", "best thrown"; game pitches counted from both sources' rows (pickSource dropped TrackMan on days PitchIQ charted). Both reviewers' probe lists now fail. Left for Drew: notes can rest on a "both" card (measured wins on screen) and on a superseded slot pick (the card says so); "can", "may" and "might" aren't banned (not in ruling 8); a switch pitcher ("S") gets the right-handed text. Left as is: .fit-notes uses auto-fill (an empty third track at wide widths, as Projected's rows).
55. (A4d reviews 7 and 8; A4d closed CLEAN twice at 412bdb4b) For Drew, about the wording test (a guard for future note edits; the four notes are pinned by id and read in full): it is now strict in one way and loose in another. Too strict: a one-sentence slot note using "changeup", "drop", "move", "lower", "higher" or "different" next to "arm slot" is refused (the current notes pass because a colon splits the sentence); "tend to" (plural) isn't counted as a hedge; Drew's own "12-6 curve" can never appear (no digits). Still loose: advice that names a slot instead of a change ("a coach could talk about trying sidearm", "a more over-the-top arm slot", "from sidearm"), "suggest"/"recommend"/"consider", "elbow"; "a sure thing", "a ball's width". Other: a pitcher with no hand set gets the right-handed text (a lefty with a blank hand would read "away from a right-handed hitter" in the two sided notes; the database holds only R and L today); "Out of the same look" is an odd phrase (a coach says "same arm slot" or "tunnel"); section 5 doesn't count the phone's columns, place the card against In his words at 660/1000 px, or read the player's subtitle; 412bdb4b's message says "12 plants" (11 plants plus the nothing-planted run).
56. (A4e reviews 1 and 2) Fixed: "his arm/glove side" on his own screen (sideWords takes a me flag; a screens check on his own shape-only pitch, linking the player to Sim Pitcher 22 for that look only); card help text no longer floats in taller cards (align-content: start); seed_a4.mjs's data broke perceived_access_e2e (picks on the main team) and projected_trigger_e2e (other@ heading two teams, a pitcher on Other Varsity): a4_screens.mjs now seeds at its start and runs seed_a4 --undo in its finally (checked: no A4 row left in any of the 33 tables with a pitcher_id; screens then access 39/39 then 88/88). Left: the said-only line on a phone puts the chip on its own line and starts the next with "(set by a coach)"; Arsenal's "None yet" under the chips can read as no pitches; the "He said" chip has a solid outline (labelled and unfilled; Drew may want a thinner or dashed one); element screenshots under the floating header/bottom bar are partly covered (proof only); every seeded pick is set by a coach, so "set by you" is proved in perceived_interact, not on a screenshot; "phones one column" is shown by the screenshots and fits(), not counted; the comment "the coach's wording is unchanged" is off by the new parentheses. Existing, not A4: projected_trigger_e2e's first run on a fresh seed fails "Sim Pitcher 51 has a cache row to remove" (its later sections build the row, so a second run passes 30/30); after it runs, perceived_access_e2e's two Sim Pitcher 40 guards fail once (the job built him a projection row that the strip then removes). (web/tests/projected_seed.mjs runs with NODE_OPTIONS --conditions=react-server; without it, it stops at a "server-only" import.)
57. (A4e review 3, clean) For Drew, layout only: the dashboard's top legend (A1) still says "measured from his pitches" on his own screen, beside A4's "your" line; on the college page the page footnote sits right under In his words and can read as that card's; at 1366 px the said text in the In his words rows floats in a middle column away from the pitch name; the A1 Arsenal cards are two per row on an iPhone (A4's own cards are one column); the iPhone shape-only sheet shots end at Save (the clear button is below the captured area).
58. (A4e review 4, clean; A4e closed with reviews 3 and 4 at 02e48277) Robustness of the screens test, no data or result touched: its finally closes the browser and database before seed_a4 --undo (if either close throws, the undo is skipped); --undo doesn't remove the brief pit_sim22 player link (only the inner finally does; a killed process leaves it, and the seed too); player_links' key is (program, pitcher), so if pit_sim22 were ever linked to someone else that check would fail with no clear reason; three labels claim more than they assert ("how much", "his pick superseded" (also "his" in a player check), "the chip"); the in-repo output check is a string prefix (refuses a sibling like C:\dev\pc-v14-x; a junction gets past it); every seed run stamps the same updatedAt (a rerun without --undo leans on pc_push taking an equal stamp; unconfirmed).
59. (A4f-1 reviews 1 and 2, both clean; closed at 2b11d953) Fixed after review 1: the coach's save message said "set by a coach" (now "It shows as “Coach set”"); a test line compared a value with itself; stale comments; an unused sheet selector for the developing tag. Left for Drew (wording): the headings and the chip list's label still say "In his words" / "In your words" and "How it moves, in his words" when a coach set the pick; the clear button says "Clear your pick" / "Clear his pick" beside "Your coach said" / "Coach set" (older than A4f; "Clear this pick" would fit both); the muted line lowercases the label ("Curveball: coach set slow", "Slider developing: coach set tight"), which reads a little run-on, also to a screen reader. Placement of "developing" (loop's reading of "the chip says developing"): a developing-only pitch is measured, so it has no chip; the word is a small dotted tag on the line under the map and on its In his words row; the pitch sheet keeps its sentence ("His only uploads of this pitch are marked developing … they still count as measured"). Proof gaps (test only): the tag on an In his words row for a measured pitch with no card is not asserted; perceived.test.ts has no saidLabel(x, null) case (null shows only with no pick, so never on screen) and its "no set by" loop can't fail after the exact checks above it; section 6c's parent is Sim Pitcher 40's own linked account plus a TEST DATA guardian row, which doesn't change what renders (the portal can't tell who is at the keyboard; that is the ruling's case).
60. (A4f-1, loop) One run of perceived_access_e2e straight after the screens test showed 86 passed, 2 failed; only its last lines were kept, so the two checks aren't known. Not reproduced in seven later runs (88/88 each, including the same order: interaction, screens, access). The access test talks only to the database and A4f-1 changed page code only. The two-failure count matches the known one-time failure of its two Sim Pitcher 40 guards after a projection job has built him a row (minor 56). From then on every run's full output was kept.
61. (A4f-2 reviews 1-4; review 2 NOT CLEAN, fixed in 4c89472a; reviews 3 and 4 CLEAN in a row at 4c89472a) Fixed: after review 1, the sheet's "differ" line mentions fit notes only when a fit card can show; Sim Pitcher 22's notes pinned at exactly two. After review 2 (blocker): a record tag with no bundle tag read "This is the tag the engine uses"; it now shows A4's label and says the engine has no tag by that name. Left for Drew: (a) review 3: "so it doesn't use it" holds for a record the iPad hasn't migrated yet (migratePitcherV11 blanks unknown tags once); a record already marked v1.1 that holds an unknown tag makes the engine's input check stop the call (app/engine.js checkInputs, "unknown shape"), older than A4f and rare (the iPad editor only offers known tags); (b) a blank record tag counts as "nothing in the record" (notes use the pick), while a tag with no card makes the notes ignore that pitch's shape; both fit the ruling, they behave differently; (c) "In his record" uses the card's word ("riding"), not the tag the iPad shows ("rides"), as A4 does. Wording left as is: on the In his words rows "In his record" sits on the same line after " · " (its own paragraph on the sheet); a tag with no card says "not used by the engine" twice in a row on the sheet; after "The pick and the record agree." the next line still says the engine doesn't use the pick (true: it uses the record); the fit card's subtitle doesn't say a record tag counts only for a pitch picked or logged; a words-only pick beside a words-only record tag repeats "words only" on one row; .pw-rec has no style of its own. 6f0a6e14's message says web tests 230/230; the run was 224/224 (rule B, the loop's own wording).
62. (A4f-3 reviews 1 and 2, both clean at d7a08bbe) Left as is: fitNotes' hand argument and FitNote's R/L no longer change anything (every note has one text; kept for the caller); the fit_notes.ts header's list of wording rules doesn't mention the new "no named hand" check (it lives in the one-text test); the two new plants print only pass/fail counts (the failures are assertion mismatches, not wordingProblems messages; counts 2 and 3 checked by hand). For Drew (wording): on the same page the sheet's side-in-words line names the hand ("away from a left-handed hitter", shape_cards.ts sideWords) while the fit card says "a same-handed hitter" (ruling 4 covered the fit notes only); in note 1 "same-handed" and "Out of the same look" put "same" twice close together; a coach might more often say "same-side hitter" or "righty on righty".
63. (A4f, loop) The A4f-2 screens check first failed 3 of 69 on the In his words rows: the chip is an inline-flex box, and the page's text puts a line break after it, so "Coach set: running · In his record: riding" didn't match. The screen was right (screenshot checked); the test now allows any whitespace there.
64. (Merge pass M2 reviews 1 and 2, both clean, at 44e59bbc and 0952dc0e) Left for Drew: the card heading "Shapes in words" (chosen by the loop to replace "In his words", which sat over a coach's pick) also sits over the arm slot, which isn't a shape; "Clear the coach’s pick" (coach's view of a coach's pick) reads a little impersonal; the arm slot's clear button still says "Clear the arm slot" whoever set it (it names no one, so it was left). Pre-existing, not changed: a stale card's "His earlier pick (…)" line (perceived_view.tsx:92) credits a coach's old pick to the player. Test gaps: the chips' new aria-label "Said in words" is not checked; perceived_interact's `neutral` helper scans all of main's text, not only the card.
65. (Merge pass M3b, Drew's ninth set item 6; reviews 1 and 2 both clean, at d54f90be and 1af1bf51) Test setup only, so both suites pass from a fresh seed on their own. perceived_access_e2e section 9 (a child a parent deleted) now runs on Sim Pitcher 53 (owns nothing on the seed; his changeup, cards "CH split" / "CH fade") instead of Sim Pitcher 52, whose seeded upload a parent's deletion removes and the test can't put back: its guard failed on every fresh seed (87/88). Sections 8 and 9 set a projection cache row aside before their guard and put it back in their finally, checked value for value (after the projection job's test both guards failed on it: 86/88; probably also minor 60's unexplained 86/88, not proven: its failing lines were not kept). projected_trigger_e2e: on a fresh seed Sim Pitcher 51 has no cache row yet (the job never ran; minor 56), so the coach's own call builds it before the unchanged check. No assertion about the app changed or was removed. Left as is (review minors): setup steps between set-aside and try (a throw there loses a cache row the job rebuilds); a throw inside putBack in finally would replace the try's error; "value for value" compares parsed values (millisecond timestamps; exact for rows the job writes); section 9 needs Sim Pitcher 53 on the roster, which projected_job_e2e marks deleted for a moment (only a crash there at that point would leave him off; its own start clears it). On a fresh seed the trigger suite's "every cached row exactly as before" snapshot only shows no row appeared (the 12 s absence check carries the test).
66. (Pre-launch F1 reviews 1 and 2, both clean, at 81f93206 and 9c044d5e) Fixed after review 1: the grant listing reads column-level grants on every column of the four tables (not only programs.projected_players) and always prints a column count line; f1_undo.sh labels its restore error count and records a migration row only when its apply succeeded; the undo scripts' headers say they were re-tested on f1_copy as postgres. Left as is: the undo headers now read "Tested only on a throwaway local copy (database m1_copy). Re-tested … on f1_copy", where "only" reads oddly beside the second copy, and those lines run past the usual width; if a column-level grant ever appears, the listing prints two "count | column" lines; f1_undo.sh counts functions by name in any schema (the owner query found exactly 13) and "other rows unchanged" there means four row counts, not contents; F1's own suite run was phase C only (one full sequence; SQL-only change), the full runs come at the end of the job. service_role keeps its default rights on the sequence and tables (outside the ruling, which names signed-out and signed-in users).
67. (Pre-launch F3 review 1, NOT CLEAN; its one problem fixed in eb2ac653 by making the readability case a failing check and stopping) Left as is: pc_delete_minor's effect on the other test pitcher isn't checked (both test pitchers are left out of the "nothing else" hashes; the seeded rows would show a broad removal); steps 3 and 4 take no snapshot after the refused calls (step 2 does); only the public schema is hashed; the leftover check after clean-up doesn't look at guardian_user_id or requested_by (the account count and the hash cover them); the re-sent record uses a newer stamp (+1 s), so pc_push's older-stamp branch after a release isn't exercised; withdrawal deletes the consent row directly (as perceived_access_e2e) rather than deleting the parent's account, which cascades through the same trigger; "his record is gone too" and the placeholder line are labelled as checks but are background. For Drew (by design, not this ruling): after consent, a held player's pitches can't be marked until a coach's iPad sends his record again (holding strips it to a placeholder).
68. (Eleventh set, F3 re-run reviews 1-6: review 1 CLEAN; reviews 2, 3 and 4 NOT CLEAN on the ledger entry only, each fixed in 93dc3a8d, 41dd2cd0 and c4a04da8; reviews 5 and 6 CLEAN in a row, at 3949ef98 and fabbed3f) Left as is: section 5 of pitch_versions_access_e2e doesn't check that marking is refused after a soft delete (pc_upload_ok refuses it) and takes no "nothing else" snapshot; "restored" (a push without deletedAt) has no screen in the app, it only shows the hiding isn't permanent; the readability check reads as the coach, not the pitcher's own account; R1/try.txt ran an earlier text of the test (R1P ran the committed one); R2's grant and undo logs were taken from the working tree just before 99ee351d was committed (the migration hasn't changed since); R2's all-roles diff against F1 also shows a "count | column" line that comes from the listing query added in 9c044d5e, not a grant; pc_pitch_version_ok and pc_projection_ok are two copies of one body that could drift apart; the ledger's "other writes" list doesn't name the reverted_at update (it changes an existing row only); the reproduction's held case inserts the minors row directly, so the record isn't stripped (doesn't matter for the read rule). For Drew (review 6, not verified by the loop, outside the read rule): a coach's team export (pc_export_rows, lapse.sql:89-121, service role, web/lib/exports.ts:86) includes soft-deleted pitchers' uploads, upload_pitches and grade_history, and late rows for a child a parent deleted (its hidden list comes from minors rows only); the proposed read-rule fix wouldn't cover it.
69. (Eleventh set, F4, loop) The first comparison said "DIFFERENT beyond metadata" for every pair, even between two downloads from one build: pdf-lib keeps the creation and modification dates inside a compressed object stream, where the raw-byte normalizing can't reach them. f4_compare.py now also compares every object with its compressed streams opened (dates normalized), leaving out the cross-reference table (byte positions only, which move when the dated stream compresses a byte longer or shorter). Supporting it: tip's and the V1.4 app's round-2 outing PDFs are byte-identical (sha256 3d6cb1fe…).
70. (Twelfth set claim review, NOT CLEAN; its one problem, the held-minor export wording, fixed) Left as is: the probe scripts in prelaunch/R7 were copied there right after they ran (their times are 0.07 s after the outputs); the plan's section 2 still points to the eleventh set's result (section 8 has the green FINAL2 result); the older plan text in section 8 still says "PGRST202 on the first call" (pc_create_org was the first function call; auth calls came before it). For Drew (from the code, not run): a held minor's real id goes into a coach's team export inside games' staffIds and packs' staff entries (pc_hold_minor keeps both; pc_export_rows filters only the top-level pitcherId); a learned row with id p:<id> and no pitcherId would pass too.
