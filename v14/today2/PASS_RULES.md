# Report T2 (today's sizes) checks (written and committed with the scripts, before any of them is run; never changed afterwards)

START = bd2a4a70b290a16d70f3f0fa5099d7e7923f601b. Engine = START's `app/engine_v14.js` (job 10o's, contract revision 25).
Bundle = START's `app/engine_v14_bundle.json` (file sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717,
own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, `pieces.p2_ball` -0.3752315510018903).
The three sizes = `pieces.p2_ball` set to: measured (the bundle's own number), 2x (twice it), one-for-one (-1.0).
Variant bundles are written by `v14/today2/variants.py` to `$PITCHIQ_DATA/fits/v14/today2/bundle_<size>.json`, hash by
`v14/bundle/build.py` `bundle_hash`, text as `v14/job10n/pooled.py` writes it (sorted keys, indent 1, final newline).
"A call" = pitch, intent and spot. This is a report: there is no pass rule on the sizes themselves, only checks that the
measurement is right. If any check fails, the job stops and reports (loop rule A).

1. `variants.py`: the input bundle file is START's (sha256 above) and round-trips byte for byte; the measured-size variant
   file is byte for byte START's bundle file (same hash); each variant equals START's bundle in every field but
   `pieces.p2_ball` and `hash`.
2. Every variant loads with the engine's own `load_bundle` (its hash check passes).
3. `table.js`: for every row, kind, count and size, the strike chance from `explain()` (1 - P[ball] - P[hbp] of
   `chances_intent` at intent strike) equals a direct computation from the bundle (HS count table by kind, piece 2, the
   clip, the rescale) to within 1e-12; the 3-0 strike measure from `explain()` equals a direct computation from
   `base_pooled` and piece 2 to within 1e-12; the engine's 3-0 call (`call_v14`) is the pitch with the higher measure
   (exact ties to the higher HS count-table strike chance), in every case asked.
4. `games.js`: World P and World R (job 10o's games, tasks 0-107 of `v14/job10o/games.js`, played by START's engine and
   bundle): the measured-size variant reproduces START in every state: 0 calls changed and the whole result equal in every
   field.
5. Serial equals parallel: tasks 0, 9, 17, 18, 62 and 107 run serially give part files with the same sha256 as the parallel
   run.
6. `git diff START -- app docs/SPEC_v14_output_contract.md` is empty; `python tests_guard_2026.py` prints `0 failures`.
