# Job 10k pass rules (written and committed with the scripts before any measurement of section 6 is run and before the
# test file is run; never changed afterwards)

START = 836fefb86948b6a98ef11ce9aaed0ff81c4d27bf. Old engine = START's `app/engine_v14.js` (sha256 af5657a4...), saved as
`$PITCHIQ_DATA/fits/v14/job10k/engine_old.js`; new engine = this job's. Same bundle on both sides. "A call" is pitch,
intent and spot; "the draw" is the whole `draw` object (close list with values, weights and marks, u, group, used).
"The rewording" = START's label is "Good setup pitch: second off-speed in a row sets up the fastball." and the new label is
"Off-speed again: sets up the fastball.", or START's is "Good setup pitch: second off-speed in a row sets up the fastball
(he's seen this one)." and the new is "Off-speed again: sets up the fastball (he's seen this one)."

1. Guard and tests on the final commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (test 72 included).
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START (`v14/job10k/checks.js`), and both print
   ok in the final test run.
3. The bundle is unchanged: `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3
   (own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266) at START and on the final commit; `app/engine.js`
   sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 at START and on the final commit (`checks.js`).
4. 0 calls changed and 0 draws changed everywhere measured: the read-through (`v14/job10k/readthrough.js` check (c)), the
   whole games World P and World R (`v14/job10k/games_summary.js`: zero_calls_changed, zero_draws_changed) and the 3-0 / 3-1
   stream (`v14/job10k/threeball.js` check (b)).
5. Every changed label is the rewording, and no output field but `why.setup.line` and `code_version` differs, everywhere
   measured: `readthrough.js` check (c), `games_summary.js` every_label_is_the_rewording and zero_other_fields,
   `threeball.js` check (b).
6. The read-through's old side equals job 10i's page (`v14/job10i/readthrough.json`, its new side) on every field shown
   (check (a)); its new side equals that page on every field but the label, and its label differs from the page's only by
   the rewording (check (b)).
7. Hard rules on every measured call of both engines: at 2-0, 3-0 and 3-1 with no coach choices intent strike and no spot,
   so no chase pitch at 3-0 or 3-1 (`threeball.js` check (a) on its 8,000 calls; `games_summary.js` hard_rules on every
   game call; `readthrough.js` check (d), test 1's rule with coach choices, on the rows at 3-0 and 3-1).
8. Heavy runs equal a serial run: every 10th task of `v14/job10k/games.js` (0, 10, ..., 100), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
9. Each of the three breakages in `v14/job10k/breakages.js` (a typo in the new words; the ending dropped for setup 4;
   setup 3's sentence changed) fails at least one test, and the unbroken engine passes those tests.
10. Nothing else is a pass rule. How many labels change, where, and how many sit on a third-or-later off-speed pitch in a
    row are shown to Drew, not judged.
