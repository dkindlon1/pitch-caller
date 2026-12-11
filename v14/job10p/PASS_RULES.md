# Job 10p pass rules (written and committed with the measurement scripts before the bundle or the engine is changed,
# before the test file is run on a changed engine and before any measurement is run; never changed afterwards)

START = fb788319b28c1a4843d4a30b7a114897e1676b87 (round 7 step B start: Drew's picks of Dec 11 and the prompt for jobs
10p, 10q, 10r). Old engine = START's `app/engine_v14.js` (job 10o's engine, revision 25, sha256
46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b), saved as `$PITCHIQ_DATA/fits/v14/job10p/engine_old.js`
(START's bundle file saved next to it as `bundle_old.json`); new engine = this job's (revision 26). Both engines run on the
**new** bundle (START's bundle plus the one settings key `today_scale`, which START's code does not read; pass rule 2 shows
START gives the same output on both bundles).
"A call" is pitch, intent and spot. "DOUBLE" = START's engine text with each of its two `b.pieces.p2_ball` replaced by
`(2 * b.pieces.p2_ball)` (`v14/job10p/engines.js`), nothing else edited. "A touched state" = this pitcher has today's record
(his pitches this game plus shake-offs, counted as the engine counts piece 2's n) for the HS kind of at least one pitch in
his arsenal (`engines.js` `touched`); in any other state piece 2 is 0 for every pitch. "BL3" = bases loaded and 3 balls.
"Hard rules" = `engines.js` `hardBad` returns null (test 1's rules with the coach choices where there are any; no chase
intent and no chase call in the draw in a BL3 state, or at 3-0 / 3-1 with pitch-around not in force).

1. Guard and tests on the final engine commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 89-91 included). Test 89: a plain fastball at 0-0 (T2's situation), 2 of 8 today, strike
   chance moves -8.2 points to one decimal; 25 of 30, +11.8 to one decimal.
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START, and both print ok in the final test run.
   `app/engine.js` sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 at START and on the final commit.
   The bundle: no top-level field added or removed; every top-level field but `hash` and `settings` canonical-equal to
   START's bundle (own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, file sha256
   c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717), so `pieces.p2_ball` stays as fitted; in `settings`
   `today_scale` is the only added key and equals 2, every other key unchanged; the stored `hash` checked by START's own
   `load_bundle`; START's engine gives the same output on START's bundle and on the new bundle, apart from `bundle_hash`, for
   the 42 read-through rows and 2,000 random situations of the test file's generator (`v14/job10p/checks.js`).
   `v14/job10p/today_scale.py` asserts every other field byte for byte.
3. Every call or other output field that changes (any field but `code_version`) is in a touched state, everywhere measured:
   the read-through (`v14/job10p/readthrough.js` check (b)), the whole games World P, World R and E3's two-fastball games
   (`v14/job10p/games_summary.js` every_change_in_a_touched_state, over all 168 tasks), the 3-0 / 3-1 stream
   (`v14/job10p/threeball.js` check (c)), the bases-loaded stream (`v14/job10p/blstream.js` check (c)).
4. Exactly the size: in every state measured, the new engine's result equals DOUBLE's in every field but `code_version`:
   `readthrough.js` check (c), `games_summary.js` new_equals_double, `threeball.js` check (b), `blstream.js` check (b).
5. Read-through: START's side equals job 10o's new side (`v14/job10o/readthrough.json`) on every field shown
   (`readthrough.js` check (a)); every changed row is in a touched state (check (b)).
6. Row 13 and L1-046 still call the fastball: row 13 calls Fastball, intent strike, no spot (spot and spot source null)
   (`readthrough.js` check (e)); tests 74 / 83 (row 13), 79 (L1-046) and 90 ok in the final test run.
7. No chase pitch at 3-0 / 3-1 (pitch-around not in force) or in a BL3 state on any measured call, and hard rules on every
   measured call of both engines: `readthrough.js` check (d), `games_summary.js` hard_rules, `threeball.js` check (a),
   `blstream.js` check (a).
8. Heavy runs equal a serial run: every 10th task of `v14/job10p/games.js` (0, 10, ..., 160), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
9. Each of the three breakages in `v14/job10p/breakages.js` (the scale left out of `pitch_chances`; the scale left out of
   the strike measure; the scale applied twice) fails at least one test, and the unbroken engine passes them.
   (`breakages.js` is written after the engine change, since it edits the engine's text, and is committed before it is run.)
10. Nothing else is a pass rule. How many calls change, at which counts, the pitch mix, how often the new call is not a
    fastball, and how the counts compare with report T2's 2x column (the forecast) are shown to Drew, not judged.
