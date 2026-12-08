# Job 10e at-bat check (label `rev18_job10g`): 2000 at-bats per variant, the same at-bats for all three

Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 af62688dbb68c1f0a8ed7e9b6161ae838066b37512ac48bb2f9acc5bdb9f42c5, own hash 6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f; test file `app/engine_v14_test.js` sha256 b85676abdba51e2624066f183ad4ff809bc6daf2d2054a3dc9cffcd4fdd865b5; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 07ac29ff4d02f5614fc62392ffa9f3d663b799e5 (test file modified: false).

Job 9c's check (`v14/job9c/predictability.js`) with only the list of engines changed. Engine file `app/engine_v14.js`
(engine_v14 job10g (contract rev 18)), bundle `6a1727a74805…`. Generator: `randomSituation` from
`app/engine_v14_test.js` with seed 14 (situations already over skipped), count 0-0, this at-bat empty in the log, a
hitter id unique to the at-bat, no coach choices. Pitch j of at-bat i: seed 14000000 + 100 i + j; outcome from the
engine's own six chances for the called pitch, mulberry32 seeded by seed + 7. Each at-bat has a different random
pitcher. Nothing here is judged.

| | `on` (the engine as it is) | `off` (setups do not narrow the draw) | `none` (nothing narrows; reference) |
|---|---|---|---|
| Pitches (per at-bat) | 7419 (3.71) | 7445 (3.72) | 7429 (3.71) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 21.1% of 2789 | 13.9% of 2918 | 15.4% of 2900 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.9% | 1.6% | 1.8% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 69.1% | 75.4% | 74.0% |
| Same, at-bat pitch 1 → pitch 2 only | 64.5% | 73.0% | 72.3% |

Job 9c's own column (`v14/job9c/predictability.md`): 7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%.
