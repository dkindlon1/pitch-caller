# Job 10e at-bat check (label `pre10d_prerefit`): 2000 at-bats per variant, the same at-bats for all three

Job 9c's check (`v14/job9c/predictability.js`) with only the list of engines changed. Engine file `app/engine_v14.js`
(engine_v14 job9c (contract rev 16)), bundle `bf8e56d92e10…`. Generator: `randomSituation` from
`app/engine_v14_test.js` with seed 14 (situations already over skipped), count 0-0, this at-bat empty in the log, a
hitter id unique to the at-bat, no coach choices. Pitch j of at-bat i: seed 14000000 + 100 i + j; outcome from the
engine's own six chances for the called pitch, mulberry32 seeded by seed + 7. Each at-bat has a different random
pitcher. Nothing here is judged.

| | `on` (the engine as it is) | `off` (setups do not narrow the draw) | `none` (nothing narrows; reference) |
|---|---|---|---|
| Pitches (per at-bat) | 7416 (3.71) | 7440 (3.72) | 7434 (3.72) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 20.7% of 2758 | 14.5% of 2759 | 17.0% of 2728 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.9% | 2.2% | 2.7% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 70.4% | 75.6% | 73.2% |
| Same, at-bat pitch 1 → pitch 2 only | 66.4% | 72.3% | 71.2% |

Job 9c's own column (`v14/job9c/predictability.md`): 7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%.
