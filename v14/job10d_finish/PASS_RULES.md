# Job 10d finish pass rules (written and committed before any measurement of the prompt's sections 2 and 3 is run; never changed afterwards)

START = 9aa6c0d88ead0040d9bbb862122aa16888deef1c (job C2's last commit). OLD = `677976a7`'s `app/engine_v14.js`
(revision 18, sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3); NEW = START's `app/engine_v14.js`
(revision 19, sha256 af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d). Same bundle on both
(`app/engine_v14_bundle.json`, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae6669...).
The flips are the edits written in `v14/job10d_finish/flips.js`, committed with this file.

1. `python tests_guard_2026.py` prints `0 failures`, run fresh on the final commit.
2. `node app/engine_v14_test.js` ends `ALL TESTS PASSED`, run fresh on the final commit.
3. Byte-identical to START on the final commit (sha256 before and after, and an empty `git diff START -- <file>`):
   `app/engine_v14.js` af5657a4..., `app/engine_v14_bundle.json` 7c9f5b16..., `app/engine_v14_test.js` 9c767e9e...,
   `docs/SPEC_v14_output_contract.md` 8dd34dce..., `app/engine.js` 6ed771bb....
4. NEW's read-through (no flip; job 10e's 42 states as `v14/job10i/compare.js` builds them, seed 20261205, each row's own
   coach choices) equals job 10i's page `v14/job10i/readthrough.json` row for row on its "new" side (pitch, intent, spot,
   spot source, label, group, reason line, close list with draw chances); OLD's equals its "old" side the same way.
5. The hard rules hold on every measured call of every engine and every flip (OLD, NEW, OLD+f, NEW+f): in the games, at
   2-0, 3-0 and 3-1 intent strike and no spot (no coach choices); on the 3-0 / 3-1 generator stream, intent strike and no
   spot; on the read-through rows at 2-0, 3-0 and 3-1, test 1's rule with the row's coach choices (as
   `v14/job10i/compare.js` `test1Rule`).
6. Every edit of every flip is found exactly once in the OLD text and exactly once in the NEW text, and every flipped
   text differs from its engine's text.
7. Serial = parallel: game tasks 0, 1, 18 and 107 run with `--serial` give part files with the same sha256 as the parallel
   run's.
8. The replayed game states are job 10i's: on every `on`-path row of job 10i's fix run
   (`$PITCHIQ_DATA/fits/v14/job10i/fix/games/parts`), the replay's count, pitch, intent, spot and result are the same, and
   NEW's call (pitch, intent, spot) equals that row's `c2_pitch`, `c2_intent`, `c2_spot` (calls changed by this job: 0).
9. The B4 rerun (`v14/job10i/b4grid.js`'s text, only its output folder changed) gives the same per-cell numbers as
   `v14/job10i/b4grid.json`, with whole-pool chase-ups 0 and LEFT 0 on the new engine over all 48 cells.
10. Nothing else is a pass rule. The read-through rows, the plain / real shares, the 3-0 / 3-1 counts and which readings
    changed are shown to Drew, not judged.

## How "changed under ruling 1" is decided (fixed before any number is read; not a pass rule)

For a flip f and an engine E, a call "changes" when E+f's pitch or intent differs from E's on the same state and seed.
A reading **changed under ruling 1** when either:
(a) its set of read-through rows that change under OLD+f differs from the set under NEW+f; or
(b) in World P or World R, the set of game states that change, each with its pair (E's call, E+f's call), is not the same
    under OLD as under NEW (so equal shares made of different states or different calls still count as changed).
Otherwise it is unchanged. The 3-0 / 3-1 counts are reported beside it.
