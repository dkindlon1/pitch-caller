# Job 10m pass rules (written and committed with the measurement scripts before the engine is changed, before the test
# file is run on a changed engine and before any measurement of section 7 is run; never changed afterwards)

START = 520a7fbaf795a3d45faa47c10db561b82c0ec9e0 (the loop commit after job BENCH and round 6's rulings). Old engine =
START's `app/engine_v14.js` (job 10l's, revision 22, sha256 b8edccec...), saved as
`$PITCHIQ_DATA/fits/v14/job10m/engine_old.js`; new engine = this job's (revision 23). Same bundle on both sides.
"A call" is pitch, intent and spot. "BL3" = a walk forces in a run: first, second and third all occupied and 3 balls
(3-0, 3-1 or 3-2). "The best strike pitch" = recomputed by `v14/job10m/engines.js` `bestStrike` from `explain()` only:
among the pitches legal at intent strike (off today and shake-off as contract 4.1), the highest `1 - P[ball] - P[hbp]`
of `explain(s, pitch, 'strike').chances`; an exact tie goes to the better `explain().value` (lower in a decided game),
then the first in the arsenal. "The rule holds" = `engines.js` `ruleBad` returns null: intent strike, the best strike
pitch, no spot and no spot source unless the coach chose a zone spot (then that spot, source coach), the draw holds that
one call (`among` `'best_strike'`), no chase call in it.

1. Guard and tests on the final engine commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 74-78 included).
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START, and both print ok in the final test
   run (`v14/job10m/checks.js`). The bundle is unchanged: `app/engine_v14_bundle.json` sha256
   7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3 (own hash
   74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266) at START and on the final commit; `app/engine.js`
   sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 at START and on the final commit (`checks.js`).
3. Every call or other output field that changes (any field but `code_version`) is in a BL3 state, everywhere measured:
   the read-through (`v14/job10m/readthrough.js` check (c)), the whole games World P, World R and E3's two-fastball games
   (`v14/job10m/games_summary.js` every_change_in_a_bases_loaded_three_ball_state, over all 168 tasks), the 3-0 / 3-1
   stream (`v14/job10m/threeball.js` check (b)). (The bases-loaded stream, `v14/job10m/blstream.js`, is BL3 only.)
4. In every BL3 state measured the rule holds, recomputed independently from `explain()`: `readthrough.js` check (d),
   `games_summary.js` rule_holds_in_every_bases_loaded_three_ball_state, `threeball.js` check (c), `blstream.js` check (a).
5. Read-through: row 13 calls Fastball, intent strike, no spot (spot and spot source null) (`readthrough.js` check (b)); no
   other row changes in any field but `code_version` (check (c)); START's side equals job 10l's page
   (`v14/job10l/readthrough.json`, its new side) on every field shown (check (a)).
6. Hard rules on every measured call of both engines (no coach choices): at 2-0, 3-0 and 3-1 intent strike and no spot, so
   no chase pitch at 3-0 or 3-1 (`threeball.js` check (a) on its 8,000 calls; `blstream.js` check (b) on its 3-0 and 3-1
   calls; `games_summary.js` hard_rules on every game call; `readthrough.js` check (e), test 1's rule with coach choices, on
   the rows at 3-0 and 3-1).
7. Heavy runs equal a serial run: every 10th task of `v14/job10m/games.js` (0, 10, ..., 160), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
8. Each of the four breakages in `v14/job10m/breakages.js` (the rule off; strike chance read as `1 - P[ball]` only; a tie
   decided by arsenal order; the rule applied with first base open) fails at least one test, and the unbroken engine
   passes those tests. (`breakages.js` is written after the engine change, since it edits the engine's text, and is
   committed before it is run.)
9. Nothing else is a pass rule. How many calls change, at which counts, the pitch mix, how often START's call was already
   the best strike pitch, and the share of mixed calls whose top call holds 90% or more of the draw are shown to Drew, not
   judged.
