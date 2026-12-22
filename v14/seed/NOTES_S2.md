# Demo world S2: working notes (feed the S2 report)

## S2a. Rulings recorded; one Rivers travel game end to end

Rulings of Dec 22 recorded word for word in v14/loop/SUMMARY.md and appended to the spec under "Approved amendments
(Dec 22)"; WORLD.md updated to match (its header list, A1, A20, A21 rows).

Run: `node v14/seed/spikes/s2a_travel.js` (output v14/seed/spikes/out/s2a.txt, s2a.json, s2a_gaps.txt). One reset; a
travel organization and team ("Seed: Rivers Travel" / "Seed: Rivers 16U", level travel) and, for comparison, a high
school team; the same roster, the same seeds (Math.random 2026, crypto 77, game seed 9001) and the same game on both
(Dec 12, messiness options 0.15 / 0.25, starter and a reliever from inning 5); the app's own reports POST after the
sync, then its projections.

Result: no difference between travel and high school in anything stored, except the level itself.
- Travel: no blocker, the V1.4 app on (`v14: true`), level travel kept in the game record, 7 innings; 150 pitches, every
  one engine 1.4.0, bundle 09a3ab6a, source engine.
- The same seeds gave the same 150 calls, pitch by pitch, on both levels (travel uses the high school numbers; the setup
  screen says so).
- The same event and game keys; 1 pack and 11 learned rows each; the app's reports POST answered 200 three times on
  each; projections built for all 4 pitchers on each (the 2 sample pitchers included, A7); outcome findings 2,
  baselines 2, opponent suggestions 2 on each. Page errors 0; server failure lines 0.
- Same trap as S1c: after signing in on the travel team the iPad's setup level was still "hs"; the build sets "travel"
  itself before each game.
- The game stopped at the trial driver's 150-pitch ceiling in the 7th inning (low-command trial pitchers). The new
  driver ends games by innings with per-pitcher limits; it keeps a ceiling only as a guard.
- Gaps on this game (both levels): no landing cell 20 of 150 (13.3%); no contact on 8 of 25 balls in play (32%);
  coach calls 0 (the old driver's V1.3 pick does nothing on V1.4, as S1 found; A8's new driver fixes it); cross-ups 6.
