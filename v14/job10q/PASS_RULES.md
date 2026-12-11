# Job 10q pass rules (written and committed with the measurement scripts and the bundle script before the bundle or the
# engine is changed, before the test file is run on a changed engine and before any measurement is run; never changed afterwards)

START = a9685694715b2263a6161617d8e8a5a644a8a9cc (job 10p, TODAY, done: reviews 1 and 2 clean). Old engine = START's
`app/engine_v14.js` (job 10p's engine, revision 26, sha256 e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249),
saved as `$PITCHIQ_DATA/fits/v14/job10q/engine_old.js` (START's bundle file saved next to it as `bundle_old.json`); new
engine = this job's (revision 27). Both engines run on the **new** bundle (START's bundle plus the top-level field
`strike_rate_shared` and the key `grades.g_ball_shared`, which START's code does not read; pass rule 2 shows START gives the
same output on both bundles).
"A call" is pitch, intent and spot. "BL3" = bases loaded and 3 balls. "A rule state" = a BL3 state, or a 3-0 / 3-1 state
where pitch-around is not in force (`coach.pitch_around` with first base open): the states where the best strike pitch
decides, the only place the strike measure is used, so the only states Drew's ruling touches. "The rule holds" =
`v14/job10q/engines.js` `ruleBad` returns null: intent strike; the pitch is the best strike pitch recomputed by
`engines.js` `bestStrike` from the bundle with its own code (not the engine's function): among the pitches legal at intent
strike (contract 4.1) the highest strike measure of prompt section 2 (`base_pooled[count]`; the strike grade's ball term
`exp(-g_ball_shared × (strike_grade - center))`, rescale; piece 2 on the ball chance with this pitcher's record today for
the pitch's HS kind, shake-offs counted as the engine counts them, `x2 = logit((s + 4 m) / (n + 4)) - logit(m)` with
`m = strike_rate_shared`, size `today_scale × p2_ball`, the 1e-12 / 1 - 1e-9 clip, rescale; measure = 1 - P[ball] - P[hbp]);
only an exact tie goes to the higher HS count-table strike chance, then the better `explain().value` (lower in a decided
game), then the first in the arsenal; no spot and no spot source unless the coach chose a zone spot (then that spot, source
coach); the draw holds that one call (`among` `'best_strike'`), no chase call in it.
"Hard rules" = `engines.js` `hardBad` (v14/job10p/engines.js hardBad) returns null.

1. Guard and tests on the final engine commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED` (tests 92-95 included). Test 92: at 3-0 with no log, FB 5 / CB 5 and FB 6 / CB 6 each give exactly
   equal measures (`===`) and the tie rule decides.
2. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START, and both print ok in the final test run.
   `app/engine.js` sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 at START and on the final commit.
   The bundle: no top-level field removed; `strike_rate_shared` the only added top-level field (a number in (0, 1)); every
   top-level field but `hash`, `grades` and `strike_rate_shared` canonical-equal to START's bundle (own hash
   7820f9fffbbd2e66618c5a596fb6faf11f5a45b00c0eb1168f10b5e08a848c1f, file sha256
   dca86f5bc47ca9144b3cf6c60662dea824be950b513518c5d1e4528efe624dc9); in `grades` `g_ball_shared` the only added key (a
   number >= 0) and every other key unchanged, so the per-kind `g_ball` and `g_miss` stay; the stored `hash` checked by
   START's own `load_bundle`; START's engine gives the same output on START's bundle and on the new bundle, apart from
   `bundle_hash`, for the 42 read-through rows and 2,000 random situations of the test file's generator
   (`v14/job10q/checks.js`). `v14/job10q/shared.py` asserts every other field byte for byte, that the refactored B3 code gives
   START's per-kind results exactly and the bundle's `g_ball` / `g_miss`, and that piece_x's `m_t` on its rows equals the
   bundle's `strike_rate`.
3. Every call or other output field that changes (any field but `code_version`) is in a rule state, everywhere measured:
   the read-through (`v14/job10q/readthrough.js` check (b)), the whole games World P, World R and E3's two-fastball games
   (`v14/job10q/games_summary.js` every_change_in_a_rule_state, over all 168 tasks), the 3-0 / 3-1 stream
   (`v14/job10q/threeball.js` check (c)), the bases-loaded stream (`v14/job10q/blstream.js` check (c)).
4. In every rule state measured the rule holds with the shared numbers, recomputed independently: `readthrough.js` check (c),
   `games_summary.js` rule_holds_in_every_rule_state, `threeball.js` check (b), `blstream.js` check (b).
5. Read-through: START's side equals job 10p's new side (`v14/job10p/readthrough.json`) on every field shown (`readthrough.js`
   check (a)); every changed row is a rule state (check (b)).
6. Row 13 and L1-046 still call the fastball: row 13 calls Fastball, intent strike, no spot (spot and spot source null)
   (`readthrough.js` check (e)); tests 74 / 83 (row 13), 79 (L1-046), 90 and 95 ok in the final test run.
7. No chase pitch at 3-0 / 3-1 (pitch-around not in force) or in a BL3 state on any measured call, and hard rules on every
   measured call of both engines: `readthrough.js` check (d), `games_summary.js` hard_rules, `threeball.js` check (a),
   `blstream.js` check (a).
8. Heavy runs equal a serial run: every 10th task of `v14/job10q/games.js` (0, 10, ..., 160), run with `--serial`, gives a
   part file with the same sha256 as the parallel run's (`games_summary.js --serial`).
9. Each of the three breakages in `v14/job10q/breakages.js` (the kind's step back in the measure; the kind's strike rate back
   in the measure; the shared numbers also used outside the measure) fails at least one test, and the unbroken engine passes
   them. (`breakages.js` is written after the engine change, since it edits the engine's text, and is committed before it is
   run.)
10. Nothing else is a pass rule. How many calls change, at which counts, the pitch mix, how often the new call is not a
    fastball, how many picks are exact ties and which step settles them, and the "grades everywhere" counts (EVERY and
    EVERY2 against the new engine, report only) are shown to Drew, not judged.
