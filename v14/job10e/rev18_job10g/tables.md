# Job 10e tables (label `rev18_job10g`): full games, filter on / off

Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 af62688dbb68c1f0a8ed7e9b6161ae838066b37512ac48bb2f9acc5bdb9f42c5, own hash 6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f; test file `app/engine_v14_test.js` sha256 b85676abdba51e2624066f183ad4ff809bc6daf2d2054a3dc9cffcd4fdd865b5; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 07ac29ff4d02f5614fc62392ffa9f3d663b799e5 (test file modified: false).

Engine file `app/engine_v14.js`, bundle `app/engine_v14_bundle.json`. Nothing here is judged. `on` = the engine as it is; `off` = setups no
longer narrow the draw (the missed-pitch group still does); `none` = nothing narrows the draw (a reference column only).
World P = every at-bat in the plain default situation, 100 games per pitcher per lineup (right-handed nine, left-handed
nine). World R = each at-bat starts in the real situation of a 2022 / 2023 HS plate appearance, 200 games per pitcher.
Nine pitchers, 27 at-bats a game. "Kind" = the call's kind (FB, SI, FC, SL, CB, CH); fastballs = FB, SI, FC.

Pitchers (name, shape tag, strike grade / confidence grade; all right-handed):
- 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 (first seen in read-through row 1)
- 2: Fastball 6/5, Slider 5/6, Changeup 5/5 (first seen in read-through row 5)
- 3: Fastball 6/5, Changeup 5/5 (first seen in read-through row 17)
- 4: Fastball –/–, Curveball –/–, Changeup –/– (first seen in read-through row 18)
- 5: Fastball 3/5, Slider 6/9, Changeup 5/5 (first seen in read-through row 28)
- 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 (first seen in read-through row 34)
- 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 (first seen in read-through row 36)
- 8: Sinker (drop) 6/5, Changeup (fade) 5/5 (first seen in read-through row 41)
- 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 (first seen in read-through row 42)

## A. The guesser

### A1. The scout's table: guess share (one table per pitcher, built from all his pitches in that world and variant; pitchers pooled)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Keyed by nothing (= how often he throws his most common kind) | 67.6% | 66.7% | 67.0% | 62.0% | 61.8% | 62.1% |
| Keyed by the count | 76.8% | 74.2% | 76.7% | 71.1% | 69.4% | 71.7% |
| Keyed by the last pitch | 71.8% | 72.4% | 71.0% | 67.0% | 69.5% | 67.1% |
| Keyed by the count and the last pitch (Drew's guesser, as a scout) | 79.0% | 78.2% | 79.1% | 73.5% | 73.8% | 73.9% |
| Pitches scored | 182381 | 183513 | 182575 | 185044 | 185943 | 185155 |

### A2. The in-game learner: guess share (knows only this game so far)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Guess share | 76.3% | 75.1% | 76.3% | 68.9% | 68.8% | 69.3% |
| Pitches guessed | 180581 | 181713 | 180775 | 183244 | 184143 | 183355 |
| First pitches of a game, left out | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |

### A3. Both, by time through the order (the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Scout, keyed by nothing: time 1 | 68.4% | 66.6% | 66.3% | 62.4% | 62.4% | 61.6% |
| Scout, keyed by nothing: time 2 | 68.2% | 66.7% | 67.4% | 61.9% | 61.6% | 62.0% |
| Scout, keyed by nothing: time 3 | 66.2% | 66.9% | 67.3% | 61.9% | 61.4% | 62.5% |
| Scout, keyed by the count: time 1 | 79.8% | 75.0% | 75.8% | 75.0% | 70.7% | 71.5% |
| Scout, keyed by the count: time 2 | 76.4% | 74.3% | 77.0% | 70.0% | 68.8% | 71.3% |
| Scout, keyed by the count: time 3 | 74.5% | 73.4% | 77.3% | 68.3% | 68.9% | 72.2% |
| Scout, keyed by the last pitch: time 1 | 73.6% | 71.5% | 70.1% | 68.6% | 67.6% | 66.3% |
| Scout, keyed by the last pitch: time 2 | 71.5% | 72.3% | 71.1% | 65.9% | 69.6% | 66.7% |
| Scout, keyed by the last pitch: time 3 | 70.4% | 73.3% | 71.7% | 66.3% | 71.2% | 68.3% |
| Scout, keyed by the count and the last pitch: time 1 | 82.4% | 77.9% | 78.0% | 77.3% | 73.4% | 73.6% |
| Scout, keyed by the count and the last pitch: time 2 | 78.2% | 78.2% | 79.4% | 72.4% | 73.8% | 73.5% |
| Scout, keyed by the count and the last pitch: time 3 | 76.5% | 78.5% | 79.8% | 70.9% | 74.3% | 74.6% |
| In-game learner: time 1 | 77.2% | 71.6% | 71.6% | 70.9% | 65.3% | 65.2% |
| In-game learner: time 2 | 76.3% | 75.9% | 77.6% | 68.0% | 69.0% | 70.1% |
| In-game learner: time 3 | 75.6% | 77.4% | 79.4% | 68.0% | 71.7% | 72.3% |
| Pitches, time 1 | 59183 | 59453 | 59435 | 60288 | 60563 | 60413 |
| Pitches, time 2 | 61578 | 61844 | 61407 | 62082 | 62524 | 62229 |
| Pitches, time 3 | 61620 | 62216 | 61733 | 62674 | 62856 | 62513 |

### A4. Both, for the two halves of the games (even game numbers, odd game numbers; the scout's table is rebuilt from that half's games only)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Scout, keyed by nothing: even games | 67.7% | 67.0% | 67.3% | 62.0% | 62.2% | 62.1% |
| Scout, keyed by nothing: odd games | 67.8% | 66.8% | 66.9% | 62.1% | 61.4% | 62.0% |
| Scout, keyed by the count: even games | 77.1% | 74.5% | 76.9% | 71.2% | 70.0% | 71.9% |
| Scout, keyed by the count: odd games | 76.8% | 74.0% | 76.6% | 70.9% | 68.9% | 71.4% |
| Scout, keyed by the last pitch: even games | 72.0% | 72.3% | 71.0% | 66.9% | 69.7% | 67.4% |
| Scout, keyed by the last pitch: odd games | 71.6% | 72.7% | 71.0% | 67.1% | 69.3% | 66.9% |
| Scout, keyed by the count and the last pitch: even games | 79.3% | 78.5% | 79.4% | 73.6% | 74.3% | 74.2% |
| Scout, keyed by the count and the last pitch: odd games | 78.8% | 78.1% | 78.9% | 73.4% | 73.5% | 73.7% |
| In-game learner: even games | 76.6% | 75.2% | 76.5% | 68.7% | 69.0% | 69.5% |
| In-game learner: odd games | 76.1% | 75.0% | 76.2% | 69.1% | 68.5% | 69.1% |

### A5. The earlier check's own four lines (the copied `measure()`, one call per column, all nine pitchers' at-bats together)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Pitches (per at-bat) | 182381 (3.75) | 183513 (3.78) | 182575 (3.76) | 185044 (3.81) | 185943 (3.83) | 185155 (3.81) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 32.3% of 78828 | 24.6% of 73949 | 28.1% of 75430 | 42.3% of 70576 | 29.0% of 66473 | 33.5% of 68433 |
| At-bats with four pitches in a row alternating fastball / off-speed | 5.9% | 3.7% | 4.3% | 7.6% | 4.0% | 5.0% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 66.9% | 72.6% | 69.1% | 61.4% | 70.7% | 65.7% |
| Same, at-bat pitch 1 → pitch 2 only | 73.1% | 74.3% | 71.8% | 64.3% | 68.6% | 65.6% |

### A6. By pitcher

| Pitcher | Scout (count and last pitch): P `on` | P `off` | R `on` | R `off` | In-game learner: P `on` | P `off` | R `on` | R `off` |
|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 84.3% | 82.6% | 73.7% | 73.8% | 81.6% | 78.5% | 69.1% | 67.9% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 85.1% | 82.7% | 75.6% | 75.7% | 82.5% | 78.2% | 71.0% | 69.9% |
| 3: Fastball 6/5, Changeup 5/5 | 89.9% | 91.8% | 80.9% | 85.7% | 88.0% | 89.3% | 77.9% | 81.9% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 70.2% | 72.2% | 60.8% | 67.4% | 67.9% | 67.9% | 56.8% | 61.1% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 95.7% | 95.0% | 92.9% | 92.6% | 94.4% | 92.6% | 91.0% | 89.7% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 75.8% | 70.7% | 69.2% | 65.1% | 72.9% | 67.8% | 63.0% | 58.7% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 70.3% | 68.9% | 67.5% | 65.4% | 66.7% | 66.7% | 61.2% | 59.6% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 71.1% | 66.5% | 72.6% | 64.3% | 67.1% | 65.0% | 65.9% | 61.7% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 67.7% | 72.9% | 67.5% | 74.0% | 65.1% | 69.3% | 63.4% | 67.8% |

## B. Pool concentration (over all pitches)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls | 182381 | 183513 | 182575 | 185044 | 185943 | 185155 |
| Mean close-list size | 1.91 | 1.92 | 1.92 | 2.43 | 2.43 | 2.43 |
| Mean pool size | 1.34 | 1.76 | 1.92 | 1.56 | 2.18 | 2.43 |
| Share of calls whose pool is one call (no draw) | 72.4% | 50.8% | 43.0% | 63.8% | 44.7% | 36.7% |
| Share of calls whose pool is one kind | 85.0% | 64.3% | 53.1% | 81.9% | 59.3% | 46.3% |
| Share of calls whose close list is one kind | 53.1% | 53.3% | 53.1% | 45.6% | 46.4% | 46.3% |
| Mean largest call chance | 0.911 | 0.828 | 0.795 | 0.873 | 0.777 | 0.736 |
| Mean largest kind chance | 0.953 | 0.885 | 0.849 | 0.941 | 0.855 | 0.809 |
| Mean sum of squared kind chances (1 = one kind for sure) | 0.940 | 0.853 | 0.807 | 0.925 | 0.819 | 0.761 |
| Calls narrowed by `finishes` (pool smaller than the close list): count (share) | 17240 (9.5%) | 0 (0.0%) | 0 (0.0%) | 22212 (12.0%) | 0 (0.0%) | 0 (0.0%) |
| Calls narrowed by `missed` (pool smaller than the close list): count (share) | 16740 (9.2%) | 20456 (11.1%) | 0 (0.0%) | 20618 (11.1%) | 24357 (13.1%) | 0 (0.0%) |
| Calls narrowed by `starts` (pool smaller than the close list): count (share) | 30540 (16.7%) | 0 (0.0%) | 0 (0.0%) | 31694 (17.1%) | 0 (0.0%) | 0 (0.0%) |
| Close list had two or more kinds and the pool has one ("made sure by the narrowing"): count (share) | 58122 (31.9%) | 20194 (11.0%) | 0 (0.0%) | 67082 (36.3%) | 23996 (12.9%) | 0 (0.0%) |
| … of those, by `finishes`: count (share of calls) | 14711 (8.1%) | 0 (0.0%) | 0 (0.0%) | 18367 (9.9%) | 0 (0.0%) | 0 (0.0%) |
| … of those, by `missed`: count (share of calls) | 16324 (9.0%) | 20194 (11.0%) | 0 (0.0%) | 19939 (10.8%) | 23996 (12.9%) | 0 (0.0%) |
| … of those, by `starts`: count (share of calls) | 27087 (14.9%) | 0 (0.0%) | 0 (0.0%) | 28776 (15.6%) | 0 (0.0%) | 0 (0.0%) |

### B2. By count: share of calls whose pool is one kind

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| 0-0 | 82.4% of 48600 | 44.2% of 48600 | 31.9% of 48600 | 82.0% of 48600 | 40.3% of 48600 | 26.8% of 48600 |
| 0-1 | 85.7% of 20745 | 57.9% of 20881 | 40.1% of 20817 | 82.1% of 20258 | 55.0% of 20468 | 34.8% of 20355 |
| 0-2 | 82.3% of 10150 | 66.6% of 10344 | 50.6% of 10284 | 83.9% of 9715 | 70.5% of 9949 | 56.8% of 9852 |
| 1-0 | 91.4% of 21214 | 79.9% of 21558 | 75.3% of 21476 | 85.8% of 21714 | 64.3% of 22012 | 55.7% of 21962 |
| 1-1 | 88.4% of 17628 | 73.2% of 17677 | 59.6% of 17474 | 83.2% of 18210 | 64.5% of 18166 | 47.6% of 18065 |
| 1-2 | 83.5% of 14765 | 68.6% of 14657 | 57.2% of 14550 | 84.1% of 13944 | 72.3% of 14166 | 60.5% of 14004 |
| 2-0 | 88.0% of 8146 | 78.5% of 8238 | 74.7% of 8251 | 76.2% of 9123 | 64.6% of 9091 | 57.0% of 9058 |
| 2-1 | 85.2% of 10298 | 81.3% of 10475 | 73.6% of 10273 | 79.4% of 11224 | 69.9% of 11252 | 56.7% of 11103 |
| 2-2 | 87.5% of 12819 | 72.3% of 12786 | 61.8% of 12702 | 83.7% of 12816 | 73.5% of 12746 | 63.4% of 12679 |
| 3-0 | 57.2% of 3199 | 54.0% of 3233 | 45.7% of 3241 | 63.5% of 3613 | 51.0% of 3566 | 40.4% of 3560 |
| 3-1 | 73.8% of 5602 | 63.1% of 5673 | 51.5% of 5543 | 67.3% of 6232 | 59.5% of 6273 | 45.3% of 6227 |
| 3-2 | 90.7% of 9215 | 82.2% of 9391 | 76.6% of 9364 | 86.4% of 9595 | 79.0% of 9654 | 72.2% of 9690 |

### B3. By count: share of the pitcher's most common kind at that count (the scout's table keyed by the count, that count only; pitchers pooled)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| 0-0 | 82.3% | 71.4% | 74.6% | 79.2% | 65.3% | 67.7% |
| 0-1 | 73.2% | 70.3% | 72.5% | 63.9% | 64.4% | 66.6% |
| 0-2 | 69.9% | 73.5% | 77.4% | 69.6% | 75.3% | 79.1% |
| 1-0 | 83.2% | 89.4% | 90.6% | 70.1% | 79.8% | 81.8% |
| 1-1 | 82.5% | 77.0% | 80.9% | 72.3% | 68.8% | 71.2% |
| 1-2 | 69.5% | 72.5% | 77.2% | 70.9% | 74.1% | 77.6% |
| 2-0 | 82.2% | 83.9% | 84.9% | 76.5% | 76.9% | 78.5% |
| 2-1 | 80.2% | 81.6% | 83.6% | 71.6% | 72.2% | 74.5% |
| 2-2 | 69.8% | 64.3% | 66.4% | 63.7% | 68.1% | 71.7% |
| 3-0 | 70.2% | 74.0% | 75.2% | 62.7% | 69.1% | 69.4% |
| 3-1 | 58.0% | 62.9% | 62.0% | 56.3% | 60.3% | 59.4% |
| 3-2 | 65.1% | 64.7% | 64.2% | 62.9% | 63.1% | 62.8% |

## C. 3-2

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls at 3-2 | 9215 | 9391 | 9364 | 9595 | 9654 | 9690 |
| Pool is one call (one pitch, one intent: no draw at all) | 80.1% | 71.2% | 65.9% | 75.4% | 66.8% | 60.9% |
| Pool is one pitch kind (only one pitch type can come out) | 90.7% | 82.2% | 76.6% | 86.4% | 79.0% | 72.2% |
| Close list is one kind (sure even before any narrowing) | 77.5% | 76.7% | 76.6% | 73.0% | 72.6% | 72.2% |
| Mean largest kind chance | 0.971 | 0.942 | 0.923 | 0.958 | 0.930 | 0.909 |
| Scout's guess share at 3-2 (most common 3-2 kind, per pitcher, pooled) | 65.1% | 64.7% | 64.2% | 62.9% | 63.1% | 62.8% |
| Kind mix at 3-2 | FB 32.8%, SI 1.5%, FC 1.8%, SL 17.7%, CB 9.9%, CH 36.3% | FB 29.6%, SI 1.9%, FC 2.0%, SL 20.2%, CB 11.7%, CH 34.6% | FB 28.7%, SI 1.7%, FC 1.8%, SL 19.8%, CB 11.7%, CH 36.3% | FB 24.1%, SI 1.3%, FC 1.8%, SL 19.3%, CB 13.2%, CH 40.4% | FB 22.0%, SI 1.6%, FC 1.8%, SL 21.7%, CB 14.3%, CH 38.7% | FB 21.3%, SI 1.5%, FC 1.8%, SL 21.0%, CB 14.3%, CH 40.1% |

### C2. 3-2 by pitcher

| Pitcher | Pool is one kind: P `on` | P `off` | R `on` | R `off` | Kind mix: P `on` | P `off` | R `on` | R `off` |
|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 89.7% of 994 | 71.3% of 1018 | 79.8% of 1079 | 68.9% of 1075 | FB 53.3%, CB 27.6%, CH 19.1% | FB 44.2%, CB 35.6%, CH 20.2% | FB 33.5%, CB 37.2%, CH 29.3% | FB 30.5%, CB 40.7%, CH 28.8% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 92.9% of 956 | 79.9% of 1026 | 83.4% of 1079 | 71.5% of 1052 | FB 63.0%, SL 16.3%, CH 20.7% | FB 60.2%, SL 23.2%, CH 16.6% | FB 48.4%, SL 22.9%, CH 28.7% | FB 46.7%, SL 27.2%, CH 26.1% |
| 3: Fastball 6/5, Changeup 5/5 | 90.0% of 1060 | 84.5% of 978 | 87.2% of 1053 | 78.9% of 1045 | FB 76.8%, CH 23.2% | FB 80.4%, CH 19.6% | FB 62.7%, CH 37.3% | FB 60.5%, CH 39.5% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 82.1% of 1052 | 71.6% of 1072 | 76.4% of 1153 | 71.2% of 1144 | FB 34.2%, CB 22.1%, CH 43.7% | FB 26.9%, CB 26.5%, CH 46.6% | FB 18.6%, CB 28.2%, CH 53.2% | FB 21.8%, CB 29.0%, CH 49.2% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 100.0% of 942 | 99.8% of 994 | 99.6% of 918 | 99.2% of 972 | SL 98.7%, CH 1.3% | FB 0.4%, SL 99.2%, CH 0.4% | FB 0.1%, SL 98.8%, CH 1.1% | FB 0.1%, SL 99.2%, CH 0.7% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 93.7% of 1088 | 75.6% of 1136 | 85.1% of 1154 | 73.4% of 1151 | FB 41.5%, CB 37.0%, CH 21.5% | FB 37.0%, CB 40.1%, CH 23.0% | FB 27.9%, CB 46.7%, CH 25.4% | FB 20.8%, CB 53.2%, CH 26.1% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 89.2% of 945 | 83.9% of 979 | 87.0% of 996 | 77.5% of 1038 | FC 17.9%, SL 6.3%, CH 75.8% | FC 19.1%, SL 8.9%, CH 72.0% | FC 17.1%, SL 9.2%, CH 73.7% | FC 16.5%, SL 15.6%, CH 67.9% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 90.6% of 1160 | 88.3% of 1161 | 91.5% of 1170 | 89.4% of 1157 | SI 12.2%, CH 87.8% | SI 15.1%, CH 84.9% | SI 10.4%, CH 89.6% | SI 13.0%, CH 87.0% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 88.8% of 1018 | 85.5% of 1027 | 90.1% of 993 | 82.8% of 1020 | FB 26.2%, SL 47.2%, CH 26.5% | FB 20.6%, SL 57.2%, CH 22.2% | FB 23.1%, SL 61.1%, CH 15.8% | FB 18.1%, SL 66.6%, CH 15.3% |

## D. What the filter changes, same state, same seed (the paired calls on the `on` path)

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| Calls on the `on` path | 182381 | 182381 | 185044 | 185044 |
| Different pitch or intent: count (share) | 24879 (13.6%) | 32457 (17.8%) | 33410 (18.1%) | 43500 (23.5%) |
| Different kind: count (share) | 23141 (12.7%) | 30195 (16.6%) | 29740 (16.1%) | 38690 (20.9%) |
| `on` call narrowed by `finishes`: calls; different pitch or intent; different kind | 17240; 12119 (70.3%); 11719 (68.0%) | 17240; 11104 (64.4%); 10649 (61.8%) | 22212; 16350 (73.6%); 15764 (71.0%) | 22212; 15153 (68.2%); 14410 (64.9%) |
| `on` call narrowed by `missed`: calls; different pitch or intent; different kind | 16740; 0 (0.0%); 0 (0.0%) | 16740; 8596 (51.4%); 8127 (48.5%) | 20618; 0 (0.0%); 0 (0.0%) | 20618; 11289 (54.8%); 10305 (50.0%) |
| `on` call narrowed by `starts`: calls; different pitch or intent; different kind | 30540; 12757 (41.8%); 11419 (37.4%) | 30540; 12757 (41.8%); 11419 (37.4%) | 31694; 17058 (53.8%); 13975 (44.1%) | 31694; 17058 (53.8%); 13975 (44.1%) |
| `on` call not narrowed: calls; different pitch or intent; different kind | 117861; 3 (0.0%); 3 (0.0%) | 117861; 0 (0.0%); 0 (0.0%) | 110520; 2 (0.0%); 1 (0.0%) | 110520; 0 (0.0%); 0 (0.0%) |

### D2. Where the kind differs: the kinds of the `on` calls (taken away) against the kinds of the other variant's calls (put in), number of calls

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| FB | taken away 10048; put in 5828 | taken away 11442; put in 7747 | taken away 12509; put in 8047 | taken away 14079; put in 10664 |
| SI | taken away 1326; put in 965 | taken away 1736; put in 1690 | taken away 1603; put in 949 | taken away 1979; put in 1730 |
| FC | taken away 1489; put in 1188 | taken away 1737; put in 1774 | taken away 1892; put in 1316 | taken away 2241; put in 1818 |
| SL | taken away 1269; put in 5967 | taken away 2505; put in 7285 | taken away 1968; put in 7009 | taken away 3401; put in 8591 |
| CB | taken away 1668; put in 4266 | taken away 2709; put in 5481 | taken away 2356; put in 5455 | taken away 3727; put in 7260 |
| CH | taken away 7341; put in 4927 | taken away 10066; put in 6218 | taken away 9412; put in 6964 | taken away 13263; put in 8627 |
| All | 23141 calls | 30195 calls | 29740 calls | 38690 calls |

## E. General

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Games | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |
| At-bats | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches | 182381 | 183513 | 182575 | 185044 | 185943 | 185155 |
| Pitches per at-bat | 3.75 | 3.78 | 3.76 | 3.81 | 3.83 | 3.81 |
| Share of fastballs (FB, SI, FC) | 56.9% | 53.2% | 54.2% | 49.6% | 46.8% | 48.0% |
| Kind mix | FB 45.4%, SI 5.8%, FC 5.7%, SL 19.2%, CB 6.4%, CH 17.6% | FB 42.1%, SI 5.5%, FC 5.6%, SL 22.8%, CB 7.9%, CH 16.1% | FB 42.8%, SI 5.8%, FC 5.6%, SL 22.4%, CB 7.8%, CH 15.6% | FB 39.2%, SI 5.1%, FC 5.3%, SL 20.7%, CB 8.8%, CH 20.9% | FB 36.8%, SI 4.9%, FC 5.1%, SL 24.2%, CB 10.3%, CH 18.7% | FB 37.6%, SI 5.0%, FC 5.3%, SL 23.6%, CB 10.3%, CH 18.2% |
| World R: shells skipped (refused by the engine before the 200th accepted) | — | — | — | 0 | 0 | 0 |
| World R, decided games: share of calls with `decided` true | — | — | — | 2.8% (5229) | 2.8% (5299) | 2.9% (5281) |
| World R: at-bats whose first pitch had `decided` true | — | — | — | 1296 | 1296 | 1296 |

## F. The scout's guess share, first pitch of an at-bat against pitch 2 onward (added after review; the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Keyed by nothing: first pitch of an at-bat | 82.3% | 69.6% | 74.6% | 71.3% | 64.2% | 65.7% |
| Keyed by nothing: pitch 2 onward | 62.2% | 65.7% | 64.2% | 58.7% | 60.9% | 60.8% |
| Keyed by the count: first pitch of an at-bat | 82.3% | 71.4% | 74.6% | 79.2% | 65.3% | 67.7% |
| Keyed by the count: pitch 2 onward | 74.9% | 75.2% | 77.5% | 68.1% | 70.9% | 73.1% |
| Keyed by the last pitch: first pitch of an at-bat | 82.3% | 71.4% | 74.6% | 79.2% | 65.3% | 67.7% |
| Keyed by the last pitch: pitch 2 onward | 68.0% | 72.7% | 69.7% | 62.6% | 71.0% | 66.9% |
| Keyed by the count and the last pitch: first pitch of an at-bat | 82.3% | 71.4% | 74.6% | 79.2% | 65.3% | 67.7% |
| Keyed by the count and the last pitch: pitch 2 onward | 77.8% | 80.7% | 80.7% | 71.4% | 76.9% | 76.1% |
| Pitches: first pitch of an at-bat | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches: pitch 2 onward | 133781 | 134913 | 133975 | 136444 | 137343 | 136555 |
| First pitches as a share of all pitches | 26.6% | 26.5% | 26.6% | 26.3% | 26.1% | 26.2% |
