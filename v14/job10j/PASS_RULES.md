# Job 10j (round 5 restart) pass rules (written and committed with the scripts before any measurement is run and before
# the test file is run on this build; never changed afterwards)

START = 39fee292677fb0dc1b9db90190c4715b07ea1cf2 (the loop commit with the round 5 addendum). START's engine =
`app/engine_v14.js` at START (job 10k's, revision 20, sha256 b3b13056...), saved as
`$PITCHIQ_DATA/fits/v14/job10j/engine_old.js`. OLD = `677976a7`'s engine (revision 18, job 10d's `F.PATHS.OLD()`). NEW = this
job's `app/engine_v14.js` (revision 21). Same bundle on every side. Flips 5 and 6 are job B's (`v14/job10d_finish/flips.js`);
flip 5 is job 10g2's option (a) (`v14/job10g2/options.js` builds option (a) as `F.flipSource(ENG, '5')`). NEW+6 is flip 6's
change written on NEW's brake line (`v14/job10j/engines.js` NEW_FLIP6). "A call" is pitch, intent and spot unless a rule
says pitch or intent. "Group 2's members" are the `missed` flags of `draw.close`.

1. Step 1 holds: the engine's kinds (HS_KIND) and the app's KINDS hold FB, SI and FC as separate kinds, the engine checks
   arsenal, game-log and history kinds against HS_KIND, the app's game log keeps each pitch's kind, and two-seam is a shape
   tag of SI (`v14/job10j/checks.js` (1)).
2. On the final engine commit, run fresh: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 67-72 included).
3. Tests 19 and 20: their text is the same as at START (`checks.js` (3)) and both print ok in the final test run.
4. The bundle is unchanged (sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash
   74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266) and `app/engine.js` is unchanged (sha256
   6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165), at START and on the final commit (`checks.js` (4)).
5. Hard rules on every measured call of every engine: in the games (`games.js` header counter hard_bad = 0 in every task,
   at 2-0, 3-0 and 3-1 with no coach choices intent strike and no spot); on the 3-0 / 3-1 stream (`threeball.js` check (a),
   so no chase pitch at 3-0 or 3-1); on the read-through rows at 3-0 and 3-1, test 1's rule with the row's coach choices
   (`readthrough.js` check (d)).
6. On job 10e's games (set e10 of `games.js`: one fastball kind per pitcher, one pitcher per game), 0 calls change START ->
   NEW (pitch, intent or spot) (`games_summary.js` check e10_zero_changed).
7. Every changed call or result anywhere is a group-2 difference: wherever NEW's result differs from START's, group 2's
   members differ (`games.js` counters changed_same_flags = 0 and result_differs_same_flags = 0; `readthrough.js` check (e);
   `threeball.js` check (c); `checks.js` on test 71's 20,000-draw stream).
8. NEW equals START + flip 5 (= option (a)) on every state where both run, whole result with code_version and the added
   pool_check taken out (`games.js` counter new_vs_start5_differ = 0; `readthrough.js` check (b); `threeball.js` check (b)).
9. `lib.poolOf` equals each engine's own pool (pool_check) everywhere checked (`games.js` counter pool_bad = 0 for every
   engine; `readthrough.js` check (c); `threeball.js` check (d); `checks.js` on the 20,000-draw stream, START and NEW), and
   NEW's group 2 equals the app-kind brake recomputed (`games.js` counter brake_bad = 0; `readthrough.js` check (c);
   `checks.js`).
10. The read-through's old side equals job 10k's page (`v14/job10k/readthrough.json`, its "new" side: pitch, intent, spot,
    spot source, label, group, reason line, close list with draw chances) on every row (`readthrough.js` check (a)).
11. Heavy runs equal a serial run: tasks 0, 108, 120 and 144 of `v14/job10j/games.js`, run with `--serial` into another
    folder, give part files with the same sha256 as the parallel run's (`games_summary.js --serial`).
12. Each of the four breakages in `v14/job10j/breakages.js` (the log side keyed back to the HS kind; the pool side keyed
    back to the HS kind; SI split from its two-seam tag; piece 4 keyed by the app kind) fails at least one test, and the
    unbroken engine passes those tests.
13. On test 71's stream, every call that differs from START's engine has two fastball kinds counting the arsenal and the
    game log together, or two fastball pitches in the arsenal (Drew, Dec 10, ruling 1; test 71 itself and `checks.js`).
14. All 168 game tasks are present and the games' header counters named in rules 5, 7, 8 and 9 are 0 (`games_summary.js`
    checks all_tasks and counters_zero).
15. Nothing else is a pass rule. How many calls change (read-through, plain / real, 3-0 / 3-1, the two-fastball games), how
    often group 2 decides, the fastball kinds' shares, and readings 5 and 6 ("changed under ruling 1?" by job B's own
    definition, `v14/job10d_finish/PASS_RULES.md`, with job B's NEW read as this job's START) are shown to Drew, not judged.
