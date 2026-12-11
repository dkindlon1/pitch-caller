# Job 10n pass rules (written and committed with the measurement scripts before the bundle or the engine is changed,
# before the test file is run on a changed engine and before any measurement of section 7 is run; never changed afterwards)

START = 8c79297a963a61f40cd68203e56251cd08100c56 (the loop commit with Drew's rulings of Dec 11). Old engine = START's
`app/engine_v14.js` (the frozen engine, revision 23, sha256 cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee),
saved as `$PITCHIQ_DATA/fits/v14/job10n/engine_old.js`; new engine = this job's (revision 24). Both engines run on the
**new** bundle (START's bundle plus the one field `base_pooled`).
"A call" is pitch, intent and spot. "BL3" = a walk forces in a run: first, second and third occupied and 3 balls (3-0, 3-1
or 3-2). "A rule state" = a BL3 state, or a 3-0 / 3-1 state where pitch-around is not in force (pitch-around in force =
`coach.pitch_around` with first base open). "The best strike pitch" = recomputed by `v14/job10n/engines.js` `bestStrike`
from the bundle with its own code (not the engine's function): among the pitches legal at intent strike (off today and
shake-off as contract 4.1), the highest strike measure of prompt 3b (`base_pooled[count]`; the strike grade's ball term of
contract 3.3, rescale; piece 2 on the ball chance with this pitcher's game log and shake-offs counted as the engine counts
them, blended toward `strike_rate[kind]` with `today_pseudo`, size `pieces.p2_ball`, the 1e-12 / 1 - 1e-9 clip, rescale;
measure = 1 - P[ball] - P[hbp]); only an exact tie goes to the higher HS count-table strike chance
`1 - base[count][kind][0] - base[count][kind][1]`, then the better `explain().value` (lower in a decided game), then the
first in the arsenal. "The rule holds" = `engines.js` `ruleBad` returns null: intent strike, the best strike pitch, no spot
and no spot source unless the coach chose a zone spot (then that spot, source coach), the draw holds that one call
(`among` `'best_strike'`), no chase call in it.

1. Guard and tests on the final engine commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 79-85 included).
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START, and both print ok in the final test
   run. `app/engine.js` sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 at START and on the final
   commit. The bundle: every top-level field but `hash` and `base_pooled` is canonical-equal to START's bundle
   (own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, file sha256
   7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3); `base_pooled` is the only added field, 12 counts of
   6 numbers each summing to 1 (within 1e-12); the stored `hash` is the canonical hash of the rest. `fit_A` is unchanged:
   `v14/job10n/pooled.py` asserts that the refactored `fit_A` gives exactly (bitwise) the table of START's formula on the same
   rows. START's engine gives the same output on START's bundle and on the new bundle, apart from `bundle_hash`, for the
   42 read-through rows and 2,000 random situations of the test file's generator (`v14/job10n/checks.js`).
3. Every call or other output field that changes (any field but `code_version`) is in a rule state, everywhere measured:
   the read-through (`v14/job10n/readthrough.js` check (c)), the whole games World P, World R and E3's two-fastball games
   (`v14/job10n/games_summary.js` every_change_in_a_rule_state, over all 168 tasks), the 3-0 / 3-1 stream
   (`v14/job10n/threeball.js` check (b)). (The bases-loaded stream, `v14/job10n/blstream.js`, is BL3 only.)
4. In every rule state measured the rule holds, recomputed independently from the bundle: `readthrough.js` check (d),
   `games_summary.js` rule_holds_in_every_rule_state, `threeball.js` check (c), `blstream.js` check (a).
5. Read-through: row 13 calls Fastball, intent strike, no spot (spot and spot source null) (`readthrough.js` check (b));
   every changed row is a rule state (check (c)); START's side equals job 10m's new side (`v14/job10m/readthrough.json`) on
   every field shown (check (a)).
6. L1-046 (test 79, and `v14/job10n/l1046.js` on the new engine) calls the Fastball, intent strike, no spot.
7. Hard rules on every measured call of both engines (no coach choices): at 2-0, 3-0 and 3-1 intent strike and no spot, so
   no chase pitch at 3-0 or 3-1 (`threeball.js` check (a); `blstream.js` check (b) on its 3-0 and 3-1 calls;
   `games_summary.js` hard_rules on every game call; `readthrough.js` check (e), test 1's rule with coach choices, on the
   rows at 3-0 and 3-1).
8. Heavy runs equal a serial run: every 10th task of `v14/job10n/games.js` (0, 10, ..., 160), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
9. Each of the five breakages in `v14/job10n/breakages.js` (the rule off at 3-0 / 3-1; the measure on the HS count table
   `base[count][kind]` instead of `base_pooled`; the grade left out of the measure; today left out of the measure; an exact
   tie straight to the value, the count table skipped) fails at least one test, and the unbroken engine passes those tests.
   (`breakages.js` is written after the engine change, since it edits the engine's text, and is committed before it is run.)
10. Nothing else is a pass rule. How many calls change, at which counts, the pitch mix and how often the new call is not a
    fastball are shown to Drew, not judged.
