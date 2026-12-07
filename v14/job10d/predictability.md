# Job 10d predictability check: 2000 at-bats per engine, the same at-bats for all three

Generator: `randomSituation` from `app/engine_v14_test.js` with seed 14 (situations already over skipped), count 0-0,
this at-bat empty in the log, a hitter id unique to the at-bat, no coach choices. Pitch j of at-bat i: seed
14000000 + 100 i + j; outcome from the engine's own six chances for the called pitch, mulberry32 seeded by seed + 7.

| | Job 7 (`71cc142`) | Job 9c (`e661f57d`) | Job 10d |
|---|---|---|---|
| Pitches (per at-bat) | 7475 (3.74) | 7416 (3.71) | 7419 (3.71) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 18.2% of 2626 | 20.7% of 2758 | 22.2% of 2637 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.2% | 2.9% | 3.1% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 75.8% | 70.4% | 69.2% |
| Same, at-bat pitch 1 → pitch 2 only | 73.1% | 66.4% | 64.3% |

Run time 12 s.
