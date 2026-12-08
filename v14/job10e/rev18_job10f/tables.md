# Job 10e tables (label `rev18_job10f`): full games, filter on / off

Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit bf94b9c66503f8afe25ada93944fb2ea2436179f (test file modified: true).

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
| Keyed by nothing (= how often he throws his most common kind) | 68.8% | 68.5% | 69.1% | 62.5% | 62.0% | 62.4% |
| Keyed by the count | 76.7% | 74.8% | 77.4% | 70.7% | 69.7% | 72.0% |
| Keyed by the last pitch | 73.1% | 75.3% | 73.8% | 67.5% | 71.6% | 69.1% |
| Keyed by the count and the last pitch (Drew's guesser, as a scout) | 79.1% | 79.9% | 80.2% | 72.9% | 75.3% | 75.0% |
| Pitches scored | 182109 | 183194 | 182471 | 184877 | 185709 | 184964 |

### A2. The in-game learner: guess share (knows only this game so far)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Guess share | 77.0% | 76.4% | 77.6% | 69.0% | 70.1% | 70.3% |
| Pitches guessed | 180309 | 181394 | 180671 | 183077 | 183909 | 183164 |
| First pitches of a game, left out | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |

### A3. Both, by time through the order (the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Scout, keyed by nothing: time 1 | 68.9% | 68.9% | 68.0% | 63.0% | 62.4% | 62.7% |
| Scout, keyed by nothing: time 2 | 68.9% | 68.6% | 69.6% | 62.4% | 61.9% | 62.3% |
| Scout, keyed by nothing: time 3 | 68.6% | 67.9% | 69.7% | 62.1% | 61.6% | 62.3% |
| Scout, keyed by the count: time 1 | 79.5% | 75.9% | 76.5% | 74.8% | 71.3% | 72.2% |
| Scout, keyed by the count: time 2 | 76.4% | 74.7% | 77.7% | 69.6% | 68.9% | 71.6% |
| Scout, keyed by the count: time 3 | 74.4% | 73.8% | 78.0% | 67.8% | 68.8% | 72.3% |
| Scout, keyed by the last pitch: time 1 | 73.2% | 74.3% | 72.5% | 70.0% | 69.7% | 68.3% |
| Scout, keyed by the last pitch: time 2 | 73.1% | 75.4% | 74.1% | 66.4% | 71.9% | 68.7% |
| Scout, keyed by the last pitch: time 3 | 73.1% | 76.2% | 74.7% | 66.3% | 73.1% | 70.2% |
| Scout, keyed by the count and the last pitch: time 1 | 81.4% | 79.5% | 79.2% | 76.7% | 75.1% | 74.7% |
| Scout, keyed by the count and the last pitch: time 2 | 78.8% | 79.9% | 80.7% | 71.8% | 75.2% | 74.6% |
| Scout, keyed by the count and the last pitch: time 3 | 77.1% | 80.2% | 80.8% | 70.3% | 75.7% | 75.5% |
| In-game learner: time 1 | 77.3% | 73.0% | 73.1% | 70.4% | 66.6% | 66.5% |
| In-game learner: time 2 | 77.3% | 77.0% | 78.8% | 68.3% | 70.5% | 71.2% |
| In-game learner: time 3 | 76.5% | 78.8% | 80.6% | 68.3% | 73.0% | 73.1% |
| Pitches, time 1 | 58985 | 59291 | 59365 | 60162 | 60365 | 60318 |
| Pitches, time 2 | 61552 | 61770 | 61379 | 61929 | 62490 | 62254 |
| Pitches, time 3 | 61572 | 62133 | 61727 | 62786 | 62854 | 62392 |

### A4. Both, for the two halves of the games (even game numbers, odd game numbers; the scout's table is rebuilt from that half's games only)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Scout, keyed by nothing: even games | 69.1% | 68.9% | 69.3% | 62.7% | 62.5% | 62.3% |
| Scout, keyed by nothing: odd games | 68.5% | 68.1% | 69.0% | 62.3% | 61.7% | 62.5% |
| Scout, keyed by the count: even games | 76.8% | 75.0% | 77.5% | 71.1% | 70.2% | 72.3% |
| Scout, keyed by the count: odd games | 76.8% | 74.6% | 77.4% | 70.3% | 69.2% | 71.8% |
| Scout, keyed by the last pitch: even games | 73.4% | 75.4% | 73.9% | 67.7% | 71.7% | 69.3% |
| Scout, keyed by the last pitch: odd games | 72.9% | 75.3% | 73.7% | 67.4% | 71.5% | 68.8% |
| Scout, keyed by the count and the last pitch: even games | 79.3% | 80.1% | 80.5% | 73.2% | 75.8% | 75.3% |
| Scout, keyed by the count and the last pitch: odd games | 79.1% | 79.8% | 80.1% | 72.8% | 75.0% | 74.7% |
| In-game learner: even games | 77.4% | 76.6% | 77.8% | 69.0% | 70.3% | 70.5% |
| In-game learner: odd games | 76.6% | 76.1% | 77.4% | 69.0% | 69.9% | 70.2% |

### A5. The earlier check's own four lines (the copied `measure()`, one call per column, all nine pitchers' at-bats together)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Pitches (per at-bat) | 182109 (3.75) | 183194 (3.77) | 182471 (3.75) | 184877 (3.80) | 185709 (3.82) | 184964 (3.81) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 28.6% of 79541 | 20.3% of 75589 | 23.4% of 77169 | 38.8% of 71181 | 24.6% of 67474 | 28.7% of 69473 |
| At-bats with four pitches in a row alternating fastball / off-speed | 3.5% | 1.7% | 2.0% | 5.8% | 2.1% | 2.6% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 68.9% | 76.3% | 72.8% | 62.3% | 73.5% | 68.2% |
| Same, at-bat pitch 1 → pitch 2 only | 75.1% | 77.4% | 76.1% | 63.6% | 72.3% | 67.9% |

### A6. By pitcher

| Pitcher | Scout (count and last pitch): P `on` | P `off` | R `on` | R `off` | In-game learner: P `on` | P `off` | R `on` | R `off` |
|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 84.3% | 82.6% | 73.7% | 73.8% | 81.6% | 78.5% | 69.1% | 67.9% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 85.1% | 82.7% | 75.6% | 75.7% | 82.5% | 78.2% | 71.0% | 69.9% |
| 3: Fastball 6/5, Changeup 5/5 | 89.9% | 91.8% | 80.9% | 85.7% | 88.0% | 89.3% | 77.9% | 81.9% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 70.2% | 72.2% | 60.8% | 67.4% | 67.9% | 67.9% | 56.8% | 61.1% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 95.7% | 95.0% | 92.9% | 92.6% | 94.4% | 92.6% | 91.0% | 89.7% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 71.5% | 69.2% | 65.1% | 64.3% | 68.9% | 65.9% | 59.9% | 58.4% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 75.6% | 75.0% | 70.1% | 70.3% | 73.4% | 71.8% | 65.5% | 64.1% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 72.2% | 75.7% | 68.7% | 72.3% | 69.8% | 72.4% | 65.2% | 68.3% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 66.7% | 74.2% | 67.7% | 75.3% | 66.0% | 70.4% | 64.1% | 69.3% |

## B. Pool concentration (over all pitches)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls | 182109 | 183194 | 182471 | 184877 | 185709 | 184964 |
| Mean close-list size | 1.91 | 1.91 | 1.90 | 2.45 | 2.44 | 2.44 |
| Mean pool size | 1.35 | 1.76 | 1.90 | 1.57 | 2.19 | 2.44 |
| Share of calls whose pool is one call (no draw) | 72.0% | 50.9% | 43.9% | 63.5% | 44.4% | 36.8% |
| Share of calls whose pool is one kind | 85.4% | 65.0% | 54.7% | 81.8% | 59.3% | 46.7% |
| Share of calls whose close list is one kind | 54.0% | 54.7% | 54.7% | 45.7% | 46.9% | 46.7% |
| Mean largest call chance | 0.910 | 0.829 | 0.800 | 0.871 | 0.775 | 0.736 |
| Mean largest kind chance | 0.954 | 0.888 | 0.855 | 0.940 | 0.856 | 0.811 |
| Mean sum of squared kind chances (1 = one kind for sure) | 0.942 | 0.857 | 0.815 | 0.924 | 0.819 | 0.763 |
| Calls narrowed by `finishes` (pool smaller than the close list): count (share) | 16878 (9.3%) | 0 (0.0%) | 0 (0.0%) | 22374 (12.1%) | 0 (0.0%) | 0 (0.0%) |
| Calls narrowed by `missed` (pool smaller than the close list): count (share) | 15725 (8.6%) | 18975 (10.4%) | 0 (0.0%) | 20005 (10.8%) | 23325 (12.6%) | 0 (0.0%) |
| Calls narrowed by `starts` (pool smaller than the close list): count (share) | 30810 (16.9%) | 0 (0.0%) | 0 (0.0%) | 31913 (17.3%) | 0 (0.0%) | 0 (0.0%) |
| Close list had two or more kinds and the pool has one ("made sure by the narrowing"): count (share) | 57104 (31.4%) | 18744 (10.2%) | 0 (0.0%) | 66816 (36.1%) | 22982 (12.4%) | 0 (0.0%) |
| … of those, by `finishes`: count (share of calls) | 14495 (8.0%) | 0 (0.0%) | 0 (0.0%) | 18467 (10.0%) | 0 (0.0%) | 0 (0.0%) |
| … of those, by `missed`: count (share of calls) | 15323 (8.4%) | 18744 (10.2%) | 0 (0.0%) | 19349 (10.5%) | 22982 (12.4%) | 0 (0.0%) |
| … of those, by `starts`: count (share of calls) | 27286 (15.0%) | 0 (0.0%) | 0 (0.0%) | 29000 (15.7%) | 0 (0.0%) | 0 (0.0%) |

### B2. By count: share of calls whose pool is one kind

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| 0-0 | 83.0% of 48600 | 44.6% of 48600 | 33.1% of 48600 | 82.0% of 48600 | 40.0% of 48600 | 26.8% of 48600 |
| 0-1 | 85.7% of 20715 | 60.4% of 20857 | 45.5% of 20817 | 81.7% of 20238 | 56.7% of 20450 | 37.5% of 20335 |
| 0-2 | 83.1% of 10092 | 65.5% of 10341 | 50.1% of 10294 | 84.5% of 9674 | 70.4% of 9931 | 57.3% of 9859 |
| 1-0 | 91.7% of 21223 | 81.0% of 21563 | 76.4% of 21447 | 85.3% of 21728 | 63.8% of 22019 | 55.5% of 21981 |
| 1-1 | 89.4% of 17515 | 76.5% of 17628 | 65.5% of 17420 | 83.7% of 18150 | 66.3% of 18112 | 50.6% of 17986 |
| 1-2 | 83.4% of 14717 | 67.1% of 14630 | 54.9% of 14559 | 83.3% of 13900 | 71.3% of 14122 | 58.9% of 13948 |
| 2-0 | 86.7% of 8202 | 79.1% of 8287 | 75.0% of 8258 | 74.0% of 9137 | 63.3% of 9120 | 55.5% of 9088 |
| 2-1 | 85.0% of 10279 | 82.2% of 10413 | 75.1% of 10262 | 79.4% of 11209 | 69.6% of 11196 | 56.3% of 11067 |
| 2-2 | 88.1% of 12760 | 72.4% of 12643 | 63.0% of 12662 | 84.1% of 12777 | 73.6% of 12683 | 63.0% of 12633 |
| 3-0 | 60.2% of 3219 | 55.1% of 3261 | 47.7% of 3250 | 64.6% of 3622 | 50.7% of 3596 | 40.3% of 3582 |
| 3-1 | 75.2% of 5582 | 63.5% of 5641 | 53.1% of 5539 | 69.1% of 6247 | 59.4% of 6257 | 45.6% of 6198 |
| 3-2 | 90.5% of 9205 | 80.7% of 9330 | 74.8% of 9363 | 86.5% of 9595 | 78.8% of 9623 | 72.8% of 9687 |

### B3. By count: share of the pitcher's most common kind at that count (the scout's table keyed by the count, that count only; pitchers pooled)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| 0-0 | 82.5% | 72.2% | 75.3% | 79.2% | 65.6% | 67.8% |
| 0-1 | 71.2% | 72.7% | 76.6% | 60.6% | 65.1% | 67.8% |
| 0-2 | 70.5% | 71.9% | 75.9% | 70.7% | 74.2% | 78.2% |
| 1-0 | 84.5% | 88.8% | 90.7% | 69.9% | 79.4% | 81.8% |
| 1-1 | 84.3% | 80.2% | 83.6% | 73.3% | 71.9% | 74.5% |
| 1-2 | 67.4% | 70.9% | 76.2% | 70.1% | 73.0% | 77.3% |
| 2-0 | 79.8% | 85.0% | 85.4% | 74.7% | 76.6% | 78.4% |
| 2-1 | 79.6% | 82.0% | 84.0% | 70.9% | 71.1% | 73.2% |
| 2-2 | 69.5% | 63.7% | 65.6% | 63.8% | 68.0% | 71.3% |
| 3-0 | 72.8% | 75.7% | 76.5% | 63.0% | 69.5% | 70.0% |
| 3-1 | 61.6% | 65.0% | 63.5% | 58.0% | 61.9% | 61.3% |
| 3-2 | 63.3% | 63.4% | 62.5% | 62.9% | 62.9% | 62.9% |

## C. 3-2

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls at 3-2 | 9205 | 9330 | 9363 | 9595 | 9623 | 9687 |
| Pool is one call (one pitch, one intent: no draw at all) | 79.6% | 69.5% | 63.9% | 75.0% | 66.4% | 61.4% |
| Pool is one pitch kind (only one pitch type can come out) | 90.5% | 80.7% | 74.8% | 86.5% | 78.8% | 72.8% |
| Close list is one kind (sure even before any narrowing) | 77.1% | 75.1% | 74.8% | 73.5% | 72.4% | 72.8% |
| Mean largest kind chance | 0.970 | 0.936 | 0.917 | 0.958 | 0.930 | 0.912 |
| Scout's guess share at 3-2 (most common 3-2 kind, per pitcher, pooled) | 63.3% | 63.4% | 62.5% | 62.9% | 62.9% | 62.9% |
| Kind mix at 3-2 | FB 31.1%, SI 1.7%, FC 3.1%, SL 17.7%, CB 10.0%, CH 36.4% | FB 28.4%, SI 1.9%, FC 3.8%, SL 20.5%, CB 12.3%, CH 33.1% | FB 27.5%, SI 2.0%, FC 3.9%, SL 20.1%, CB 12.1%, CH 34.4% | FB 22.7%, SI 1.1%, FC 2.5%, SL 19.9%, CB 13.8%, CH 39.9% | FB 20.8%, SI 1.2%, FC 2.8%, SL 22.3%, CB 14.6%, CH 38.2% | FB 19.9%, SI 1.2%, FC 2.9%, SL 21.5%, CB 14.5%, CH 40.0% |

### C2. 3-2 by pitcher

| Pitcher | Pool is one kind: P `on` | P `off` | R `on` | R `off` | Kind mix: P `on` | P `off` | R `on` | R `off` |
|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 89.7% of 994 | 71.3% of 1018 | 79.8% of 1079 | 68.9% of 1075 | FB 53.3%, CB 27.6%, CH 19.1% | FB 44.2%, CB 35.6%, CH 20.2% | FB 33.5%, CB 37.2%, CH 29.3% | FB 30.5%, CB 40.7%, CH 28.8% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 92.9% of 956 | 79.9% of 1026 | 83.4% of 1079 | 71.5% of 1052 | FB 63.0%, SL 16.3%, CH 20.7% | FB 60.2%, SL 23.2%, CH 16.6% | FB 48.4%, SL 22.9%, CH 28.7% | FB 46.7%, SL 27.2%, CH 26.1% |
| 3: Fastball 6/5, Changeup 5/5 | 90.0% of 1060 | 84.5% of 978 | 87.2% of 1053 | 78.9% of 1045 | FB 76.8%, CH 23.2% | FB 80.4%, CH 19.6% | FB 62.7%, CH 37.3% | FB 60.5%, CH 39.5% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 82.1% of 1052 | 71.6% of 1072 | 76.4% of 1153 | 71.2% of 1144 | FB 34.2%, CB 22.1%, CH 43.7% | FB 26.9%, CB 26.5%, CH 46.6% | FB 18.6%, CB 28.2%, CH 53.2% | FB 21.8%, CB 29.0%, CH 49.2% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 100.0% of 942 | 99.8% of 994 | 99.6% of 918 | 99.2% of 972 | SL 98.7%, CH 1.3% | FB 0.4%, SL 99.2%, CH 0.4% | FB 0.1%, SL 98.8%, CH 1.1% | FB 0.1%, SL 99.2%, CH 0.7% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 87.4% of 1099 | 73.8% of 1128 | 82.2% of 1180 | 72.8% of 1171 | FB 32.0%, CB 37.6%, CH 30.4% | FB 27.7%, CB 44.2%, CH 28.0% | FB 21.5%, CB 50.8%, CH 27.6% | FB 14.8%, CB 54.3%, CH 30.9% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 92.7% of 928 | 76.0% of 975 | 89.1% of 939 | 74.7% of 968 | FC 30.9%, SL 5.1%, CH 64.0% | FC 36.5%, SL 8.8%, CH 54.7% | FC 25.9%, SL 10.3%, CH 63.8% | FC 27.8%, SL 16.1%, CH 56.1% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 91.0% of 1138 | 88.1% of 1111 | 92.5% of 1173 | 89.1% of 1168 | SI 13.4%, CH 86.6% | SI 15.7%, CH 84.3% | SI 8.8%, CH 91.2% | SI 10.1%, CH 89.9% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 89.9% of 1036 | 82.0% of 1028 | 91.2% of 1021 | 84.7% of 1028 | FB 20.2%, SL 47.7%, CH 32.1% | FB 18.3%, SL 58.9%, CH 22.8% | FB 16.3%, SL 64.5%, CH 19.2% | FB 12.8%, SL 71.9%, CH 15.3% |

## D. What the filter changes, same state, same seed (the paired calls on the `on` path)

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| Calls on the `on` path | 182109 | 182109 | 184877 | 184877 |
| Different pitch or intent: count (share) | 25253 (13.9%) | 32316 (17.7%) | 34152 (18.5%) | 43834 (23.7%) |
| Different kind: count (share) | 23492 (12.9%) | 30044 (16.5%) | 30492 (16.5%) | 38985 (21.1%) |
| `on` call narrowed by `finishes`: calls; different pitch or intent; different kind | 16878; 12482 (74.0%); 12114 (71.8%) | 16878; 11571 (68.6%); 11149 (66.1%) | 22374; 17007 (76.0%); 16423 (73.4%) | 22374; 15925 (71.2%); 15164 (67.8%) |
| `on` call narrowed by `missed`: calls; different pitch or intent; different kind | 15725; 0 (0.0%); 0 (0.0%) | 15725; 7974 (50.7%); 7517 (47.8%) | 20005; 0 (0.0%); 0 (0.0%) | 20005; 10765 (53.8%); 9753 (48.8%) |
| `on` call narrowed by `starts`: calls; different pitch or intent; different kind | 30810; 12771 (41.5%); 11378 (36.9%) | 30810; 12771 (41.5%); 11378 (36.9%) | 31913; 17144 (53.7%); 14068 (44.1%) | 31913; 17144 (53.7%); 14068 (44.1%) |
| `on` call not narrowed: calls; different pitch or intent; different kind | 118696; 0 (0.0%); 0 (0.0%) | 118696; 0 (0.0%); 0 (0.0%) | 110585; 1 (0.0%); 1 (0.0%) | 110585; 0 (0.0%); 0 (0.0%) |

### D2. Where the kind differs: the kinds of the `on` calls (taken away) against the kinds of the other variant's calls (put in), number of calls

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| FB | taken away 9615; put in 5949 | taken away 11034; put in 7840 | taken away 12022; put in 8162 | taken away 13619; put in 10684 |
| SI | taken away 1340; put in 1450 | taken away 1558; put in 2019 | taken away 1748; put in 1609 | taken away 1976; put in 2282 |
| FC | taken away 1705; put in 1035 | taken away 1965; put in 1490 | taken away 2194; put in 1249 | taken away 2542; put in 1711 |
| SL | taken away 1382; put in 6007 | taken away 2559; put in 7246 | taken away 2154; put in 7283 | taken away 3491; put in 8754 |
| CB | taken away 1566; put in 4087 | taken away 2587; put in 5353 | taken away 2243; put in 5181 | taken away 3579; put in 7085 |
| CH | taken away 7884; put in 4964 | taken away 10341; put in 6096 | taken away 10131; put in 7008 | taken away 13778; put in 8469 |
| All | 23492 calls | 30044 calls | 30492 calls | 38985 calls |

## E. General

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Games | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |
| At-bats | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches | 182109 | 183194 | 182471 | 184877 | 185709 | 184964 |
| Pitches per at-bat | 3.75 | 3.77 | 3.75 | 3.80 | 3.82 | 3.81 |
| Share of fastballs (FB, SI, FC) | 57.3% | 54.5% | 55.4% | 50.0% | 47.5% | 48.6% |
| Kind mix | FB 44.3%, SI 6.2%, FC 6.9%, SL 19.5%, CB 6.3%, CH 16.8% | FB 41.3%, SI 6.5%, FC 6.7%, SL 23.2%, CB 8.1%, CH 14.2% | FB 41.9%, SI 6.7%, FC 6.8%, SL 22.9%, CB 7.9%, CH 13.7% | FB 38.3%, SI 5.4%, FC 6.3%, SL 21.0%, CB 9.0%, CH 20.0% | FB 36.0%, SI 5.6%, FC 5.9%, SL 24.7%, CB 10.5%, CH 17.3% | FB 36.8%, SI 5.8%, FC 6.1%, SL 24.1%, CB 10.5%, CH 16.8% |
| World R: shells skipped (refused by the engine before the 200th accepted) | — | — | — | 0 | 0 | 0 |
| World R, decided games: share of calls with `decided` true | — | — | — | 2.8% (5228) | 2.9% (5313) | 2.9% (5281) |
| World R: at-bats whose first pitch had `decided` true | — | — | — | 1296 | 1296 | 1296 |

## F. The scout's guess share, first pitch of an at-bat against pitch 2 onward (added after review; the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Keyed by nothing: first pitch of an at-bat | 79.1% | 72.2% | 75.3% | 71.1% | 64.4% | 67.8% |
| Keyed by nothing: pitch 2 onward | 65.1% | 67.1% | 66.9% | 59.4% | 61.1% | 60.5% |
| Keyed by the count: first pitch of an at-bat | 82.5% | 72.2% | 75.3% | 79.2% | 65.6% | 67.8% |
| Keyed by the count: pitch 2 onward | 74.7% | 75.7% | 78.2% | 67.7% | 71.1% | 73.6% |
| Keyed by the last pitch: first pitch of an at-bat | 82.5% | 72.2% | 75.3% | 79.2% | 65.6% | 67.8% |
| Keyed by the last pitch: pitch 2 onward | 69.7% | 76.4% | 73.2% | 63.4% | 73.7% | 69.5% |
| Keyed by the count and the last pitch: first pitch of an at-bat | 82.5% | 72.2% | 75.3% | 79.2% | 65.6% | 67.8% |
| Keyed by the count and the last pitch: pitch 2 onward | 77.9% | 82.6% | 82.0% | 70.7% | 78.8% | 77.5% |
| Pitches: first pitch of an at-bat | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches: pitch 2 onward | 133509 | 134594 | 133871 | 136277 | 137109 | 136364 |
| First pitches as a share of all pitches | 26.7% | 26.5% | 26.6% | 26.3% | 26.2% | 26.3% |
