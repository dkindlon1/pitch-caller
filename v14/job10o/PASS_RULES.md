# Job 10o pass rules (written and committed with the measurement scripts before the engine is changed, before the test
# file is run on a changed engine and before any measurement of section 6 is run; never changed afterwards)

START = 2d181785527260dfa200e628bcc18deea0e77653 (job 10n done, with job CH0's prompt). Old engine = START's
`app/engine_v14.js` (job 10n's engine, revision 24, sha256 c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95),
saved as `$PITCHIQ_DATA/fits/v14/job10o/engine_old.js`; new engine = this job's (revision 25). Both engines run on the same
bundle, `app/engine_v14_bundle.json`, unchanged in this job (own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a,
file sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717).
"A call" is pitch, intent and spot. "The five counts" = 0-0, 1-0, 1-1, 2-0, 2-1. "A chase call" = intent `chase_up`,
`chase_down` or `chase_away`. "The best legal call" = recomputed by `v14/job10o/engines.js` `bestOf` from a result's own
`values` list (legal calls only; the highest value, or the lowest in a decided game; an exact tie to the first in the list,
arsenal then intent order). "The pool check holds" = `engines.js` `poolBad` returns null: at every count but the five, NEW's
result equals START's in every field but `code_version`; at the five counts, NEW's `values` equal START's, NEW's
`draw.close` equals START's `draw.close` minus every chase call other than START's best legal call (every field of every
entry), the best legal call is the same on both, NEW's call is in NEW's `draw.close`, no chase call other than the best is
in NEW's `draw.close`, and when START's `draw.close` holds no chase call other than the best, NEW's whole result equals
START's in every field but `code_version`. "Hard rules" = `engines.js` `hardBad` (test 1's rules, with the coach choices
where there are any) returns null.

1. Guard and tests on the final engine commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 86-88 included).
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START, and both print ok in the final test run.
   `app/engine.js` sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 and the bundle file sha256
   c58e9454... at START and on the final commit (`v14/job10o/checks.js`).
3. Every call or other output field that changes (any field but `code_version`) is at one of the five counts, everywhere
   measured: the read-through (`v14/job10o/readthrough.js` check (b)), the whole games World P, World R and E3's
   two-fastball games (`v14/job10o/games_summary.js` every_change_at_the_five_counts, over all 168 tasks), the 3-0 / 3-1
   stream (`v14/job10o/threeball.js` check (b)), the coach-choice stream (`v14/job10o/coachstream.js` check (b), which also
   requires an error to be the same error on both engines, check (a)).
4. In every state measured the pool check holds (the new draw pool is START's minus its chase calls other than the best
   legal call, recomputed independently from START's output; no call leaves or enters otherwise): `readthrough.js` check
   (c), `games_summary.js` pool_is_start_minus_non_best_chase, `threeball.js` check (b), `coachstream.js` check (b).
5. Read-through: every changed row is at one of the five counts and START's close list there holds a chase call other than
   the best legal call (`readthrough.js` check (b)); START's side equals job 10n's new side (`v14/job10n/readthrough.json`)
   on every field shown (check (a)).
6. Hard rules on every measured call of both engines: `readthrough.js` check (d), `games_summary.js` hard_rules,
   `threeball.js` check (a) (also: no chase call, and no chase call in either engine's draw, at 3-0 / 3-1),
   `coachstream.js` check (c).
7. Heavy runs equal a serial run: every 10th task of `v14/job10o/games.js` (0, 10, ..., 160), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
8. Each of the four breakages in `v14/job10o/breakages.js` (the rule off; the rule also applied at 0-1, 0-2, 1-2 and 2-2;
   the best chase call also left out; strike calls also cut to the best only) fails at least one test, and the unbroken
   engine passes them. (`breakages.js` is written after the engine change, since it edits the engine's text, and is
   committed before it is run.)
9. Nothing else is a pass rule. How many calls change, the chase share by count, how many mixed draws become unmixed, how
   many changed calls are under pitch-around or a coach chase spot, and the pitch mix are shown to Drew, not judged.
