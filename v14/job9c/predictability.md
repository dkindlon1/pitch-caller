# Job 9c predictability check: 2000 at-bats per engine, the same at-bats for all three

Generator: `randomSituation` from `app/engine_v14_test.js` with seed 14 (situations already over skipped), count 0-0,
this at-bat empty in the log, a hitter id unique to the at-bat, no coach choices. Pitch j of at-bat i: seed
14000000 + 100 i + j; outcome from the engine's own six chances for the called pitch, mulberry32 seeded by seed + 7.

| | Job 7 (`71cc142`) | Job 9b (`83ba1e31`) | Job 9c |
|---|---|---|---|
| Pitches (per at-bat) | 7475 (3.74) | 7399 (3.70) | 7416 (3.71) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 18.2% of 2626 | 25.1% of 2649 | 20.7% of 2758 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.2% | 4.4% | 2.9% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 75.8% | 67.4% | 70.4% |
| Same, at-bat pitch 1 → pitch 2 only | 73.1% | 62.4% | 66.4% |

Run time 10 s.
