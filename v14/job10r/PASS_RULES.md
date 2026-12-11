# Job 10r pass rules (written and committed with the measurement scripts before the engine is changed, before the test
# file is run on a changed engine and before any measurement is run; never changed afterwards)

START = cce4b7ade2f61808f9d64248779a93ef569fbfa7 (job 10q, SCALE, done: reviews 1 and 2 clean). Old engine = START's
`app/engine_v14.js` (job 10q's engine, revision 27, sha256 3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0),
saved as `$PITCHIQ_DATA/fits/v14/job10r/engine_old.js`; new engine = this job's (revision 28). NOFILTER = START's engine
text with job 10o's filter line (`      if (EARLY_COUNTS[cnt] && CHASE[lc.calls[j].intent] && j !== bi) return;`, found exactly
once) removed, nothing else edited (`v14/job10r/engines.js` `nofilterText`). All three run on the same bundle,
`app/engine_v14_bundle.json`, unchanged in this job (own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d,
file sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705).
"A call" is pitch, intent and spot. "The five counts" = 0-0, 1-0, 1-1, 2-0, 2-1. "A chase call" = intent `chase_up`,
`chase_down` or `chase_away`. "Exempt" = `engines.js` `exempt`: one of the five counts, and the coach picked pitch-around
in force (`coach.pitch_around` with first base open) or a chase spot (`coach.spot` a chase intent). Pitch-around picked
with first base occupied is not exempt (reading C1). "The exemption holds" = `engines.js` `exemptBad` returns null on every
exempt state: NEW's result equals NOFILTER's in every field but `code_version`. "Hard rules" = `engines.js` `hardBad`
(v14/job10p/engines.js hardBad: test 1's rules with the coach choices where there are any; with the bases loaded and three
balls no chase intent and no chase call in the draw; at 3-0 / 3-1 with pitch-around not in force no chase intent and no
chase call in the draw) returns null.

1. Guard and tests on the final engine commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 96-98 included).
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START, and both print ok in the final test run.
   `app/engine.js` sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 and the bundle file sha256
   cbe488ab... at START and on the final commit (`v14/job10r/checks.js`).
3. Every call or other output field that changes (any field but `code_version`) is in an exempt state, everywhere
   measured: the read-through (`v14/job10r/readthrough.js` check (b)), the whole games World P, World R and E3's
   two-fastball games (`v14/job10r/games_summary.js` every_change_in_an_exempt_state, over all 168 tasks), the 3-0 / 3-1
   stream (`v14/job10r/threeball.js` check (c)), the bases-loaded stream (`v14/job10r/blstream.js` check (c)), the
   coach-choice stream (`v14/job10r/coachstream.js` check (c); an error must be the same error on START, NEW and NOFILTER,
   check (a)).
4. On every exempt state measured the exemption holds (NEW equals NOFILTER in every field but `code_version`):
   `readthrough.js` check (c), `games_summary.js` new_equals_nofilter_on_exempt_states, `threeball.js` check (b),
   `blstream.js` check (b), `coachstream.js` check (b).
5. Read-through: START's side equals job 10q's new side (`v14/job10q/readthrough.json`) on every field shown
   (`readthrough.js` check (a)); every changed row is exempt (check (b)).
6. Row 13 calls Fastball, intent strike, no spot (spot and spot source null) (`readthrough.js` check (e)); tests 74 / 83
   (row 13) and 79 (L1-046) ok in the final test run.
7. No chase pitch at 3-0 / 3-1 (pitch-around not in force) or with the bases loaded and three balls on any measured call, and
   hard rules on every measured call of both engines: `readthrough.js` check (d), `games_summary.js` hard_rules,
   `threeball.js` check (a), `blstream.js` check (a), `coachstream.js` check (d).
8. Heavy runs equal a serial run: every 10th task of `v14/job10r/games.js` (0, 10, ..., 160), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
9. Each of the three breakages in `v14/job10r/breakages.js` (the exemption off; the exemption also with no coach choice; the
   exemption also for pitch-around ignored with first base occupied) fails at least one test, and the unbroken engine
   passes them. (`breakages.js` is written after the engine change, since it edits the engine's text, and is committed
   before it is run.)
10. Nothing else is a pass rule. How many calls change, at which counts, how many are under pitch-around or a chase spot,
    the chase calls given back and the draws that became mixed are shown to Drew, not judged.
