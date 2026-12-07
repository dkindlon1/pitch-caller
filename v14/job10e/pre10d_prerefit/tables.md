# Job 10e tables (label `pre10d_prerefit`): full games, filter on / off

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
| Keyed by nothing (= how often he throws his most common kind) | 65.8% | 61.8% | 62.2% | 61.5% | 58.5% | 58.1% |
| Keyed by the count | 75.1% | 68.4% | 71.9% | 69.8% | 65.6% | 68.5% |
| Keyed by the last pitch | 71.3% | 70.9% | 67.2% | 68.2% | 69.8% | 64.4% |
| Keyed by the count and the last pitch (Drew's guesser, as a scout) | 77.8% | 75.4% | 74.9% | 73.1% | 72.8% | 71.0% |
| Pitches scored | 182120 | 184917 | 184100 | 184362 | 187129 | 186250 |

### A2. The in-game learner: guess share (knows only this game so far)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Guess share | 75.4% | 72.5% | 73.0% | 68.6% | 67.9% | 67.1% |
| Pitches guessed | 180320 | 183117 | 182300 | 182562 | 185329 | 184450 |
| First pitches of a game, left out | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |

### A3. Both, by time through the order (the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Scout, keyed by nothing: time 1 | 64.4% | 61.9% | 61.1% | 60.2% | 58.7% | 57.7% |
| Scout, keyed by nothing: time 2 | 66.4% | 62.2% | 62.8% | 62.1% | 58.4% | 57.9% |
| Scout, keyed by nothing: time 3 | 66.4% | 61.3% | 62.6% | 62.1% | 58.3% | 58.6% |
| Scout, keyed by the count: time 1 | 77.0% | 69.5% | 71.2% | 73.1% | 66.6% | 68.1% |
| Scout, keyed by the count: time 2 | 75.3% | 68.4% | 72.3% | 69.1% | 65.2% | 68.0% |
| Scout, keyed by the count: time 3 | 73.1% | 67.5% | 72.3% | 67.2% | 65.0% | 69.3% |
| Scout, keyed by the last pitch: time 1 | 70.5% | 67.8% | 65.8% | 68.0% | 65.1% | 63.0% |
| Scout, keyed by the last pitch: time 2 | 71.4% | 71.1% | 67.8% | 67.8% | 70.1% | 64.2% |
| Scout, keyed by the last pitch: time 3 | 71.9% | 73.6% | 67.9% | 68.9% | 74.0% | 66.1% |
| Scout, keyed by the count and the last pitch: time 1 | 79.2% | 73.6% | 74.1% | 74.3% | 70.6% | 70.4% |
| Scout, keyed by the count and the last pitch: time 2 | 77.9% | 75.5% | 75.3% | 72.8% | 72.8% | 70.7% |
| Scout, keyed by the count and the last pitch: time 3 | 76.3% | 77.2% | 75.3% | 72.2% | 74.9% | 71.8% |
| In-game learner: time 1 | 75.1% | 67.7% | 67.6% | 69.3% | 62.7% | 62.5% |
| In-game learner: time 2 | 75.4% | 73.2% | 74.6% | 67.6% | 68.1% | 68.2% |
| In-game learner: time 3 | 75.6% | 76.3% | 76.4% | 69.1% | 72.4% | 70.4% |
| Pitches, time 1 | 59304 | 59838 | 59878 | 60166 | 60774 | 60734 |
| Pitches, time 2 | 61400 | 62156 | 61859 | 61834 | 62903 | 62655 |
| Pitches, time 3 | 61416 | 62923 | 62363 | 62362 | 63452 | 62861 |

### A4. Both, for the two halves of the games (even game numbers, odd game numbers; the scout's table is rebuilt from that half's games only)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Scout, keyed by nothing: even games | 65.9% | 62.0% | 62.2% | 61.8% | 58.6% | 58.2% |
| Scout, keyed by nothing: odd games | 66.0% | 61.6% | 62.1% | 61.2% | 58.5% | 57.9% |
| Scout, keyed by the count: even games | 75.0% | 68.7% | 72.0% | 70.3% | 65.8% | 68.7% |
| Scout, keyed by the count: odd games | 75.3% | 68.3% | 71.9% | 69.3% | 65.5% | 68.2% |
| Scout, keyed by the last pitch: even games | 71.3% | 70.8% | 67.0% | 68.5% | 69.7% | 64.6% |
| Scout, keyed by the last pitch: odd games | 71.4% | 71.0% | 67.4% | 68.1% | 69.9% | 64.4% |
| Scout, keyed by the count and the last pitch: even games | 77.7% | 75.8% | 75.2% | 73.4% | 72.9% | 71.3% |
| Scout, keyed by the count and the last pitch: odd games | 78.1% | 75.2% | 74.7% | 72.9% | 72.8% | 70.9% |
| In-game learner: even games | 75.3% | 72.7% | 73.1% | 68.7% | 67.8% | 67.2% |
| In-game learner: odd games | 75.5% | 72.4% | 72.8% | 68.6% | 67.9% | 67.0% |

### A5. The earlier check's own four lines (the copied `measure()`, one call per column, all nine pitchers' at-bats together)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Pitches (per at-bat) | 182120 (3.75) | 184917 (3.80) | 184100 (3.79) | 184362 (3.79) | 187129 (3.85) | 186250 (3.83) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 36.1% of 73928 | 27.7% of 61201 | 34.0% of 63253 | 43.3% of 67022 | 30.8% of 56000 | 39.3% of 57642 |
| At-bats with four pitches in a row alternating fastball / off-speed | 6.6% | 3.6% | 4.5% | 7.7% | 3.8% | 5.0% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 67.1% | 73.6% | 67.1% | 63.5% | 73.1% | 64.4% |
| Same, at-bat pitch 1 → pitch 2 only | 74.0% | 71.6% | 66.3% | 66.4% | 68.9% | 61.7% |

### A6. By pitcher

| Pitcher | Scout (count and last pitch): P `on` | P `off` | R `on` | R `off` | In-game learner: P `on` | P `off` | R `on` | R `off` |
|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 81.1% | 75.4% | 73.1% | 69.5% | 78.1% | 71.3% | 68.8% | 63.6% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 84.0% | 76.5% | 75.6% | 71.1% | 80.3% | 72.4% | 69.4% | 65.6% |
| 3: Fastball 6/5, Changeup 5/5 | 86.9% | 85.7% | 80.0% | 82.6% | 84.5% | 82.5% | 76.3% | 77.6% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 69.4% | 67.8% | 62.4% | 64.9% | 66.2% | 63.2% | 57.3% | 58.5% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 97.4% | 96.9% | 94.7% | 94.9% | 95.9% | 95.0% | 92.6% | 92.7% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 73.0% | 66.4% | 66.5% | 61.8% | 70.3% | 63.8% | 61.1% | 56.9% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 69.7% | 65.8% | 67.1% | 62.8% | 67.1% | 64.3% | 61.2% | 57.9% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 72.8% | 66.3% | 72.6% | 68.7% | 68.2% | 65.6% | 66.7% | 63.9% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 65.3% | 77.3% | 65.0% | 78.2% | 67.0% | 73.7% | 63.4% | 73.2% |

## B. Pool concentration (over all pitches)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls | 182120 | 184917 | 184100 | 184362 | 187129 | 186250 |
| Mean close-list size | 1.98 | 2.01 | 1.99 | 2.50 | 2.48 | 2.47 |
| Mean pool size | 1.29 | 1.73 | 1.99 | 1.48 | 2.07 | 2.47 |
| Share of calls whose pool is one call (no draw) | 75.0% | 50.1% | 37.0% | 66.4% | 45.7% | 33.1% |
| Share of calls whose pool is one kind | 89.5% | 66.4% | 48.8% | 87.6% | 63.9% | 43.7% |
| Share of calls whose close list is one kind | 47.8% | 48.0% | 48.8% | 41.8% | 43.0% | 43.7% |
| Mean largest call chance | 0.922 | 0.825 | 0.768 | 0.886 | 0.785 | 0.720 |
| Mean largest kind chance | 0.968 | 0.885 | 0.824 | 0.960 | 0.866 | 0.793 |
| Mean sum of squared kind chances (1 = one kind for sure) | 0.960 | 0.855 | 0.779 | 0.949 | 0.835 | 0.744 |
| Calls narrowed by `finishes` (pool smaller than the close list): count (share) | 16942 (9.3%) | 0 (0.0%) | 0 (0.0%) | 20401 (11.1%) | 0 (0.0%) | 0 (0.0%) |
| Calls narrowed by `missed` (pool smaller than the close list): count (share) | 26342 (14.5%) | 34698 (18.8%) | 0 (0.0%) | 31902 (17.3%) | 39912 (21.3%) | 0 (0.0%) |
| Calls narrowed by `starts` (pool smaller than the close list): count (share) | 39811 (21.9%) | 0 (0.0%) | 0 (0.0%) | 39790 (21.6%) | 0 (0.0%) | 0 (0.0%) |
| Close list had two or more kinds and the pool has one ("made sure by the narrowing"): count (share) | 76040 (41.8%) | 34168 (18.5%) | 0 (0.0%) | 84433 (45.8%) | 39089 (20.9%) | 0 (0.0%) |
| … of those, by `finishes`: count (share of calls) | 14773 (8.1%) | 0 (0.0%) | 0 (0.0%) | 17306 (9.4%) | 0 (0.0%) | 0 (0.0%) |
| … of those, by `missed`: count (share of calls) | 25377 (13.9%) | 34168 (18.5%) | 0 (0.0%) | 30420 (16.5%) | 39089 (20.9%) | 0 (0.0%) |
| … of those, by `starts`: count (share of calls) | 35890 (19.7%) | 0 (0.0%) | 0 (0.0%) | 36707 (19.9%) | 0 (0.0%) | 0 (0.0%) |

### B2. By count: share of calls whose pool is one kind

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| 0-0 | 90.8% of 48600 | 45.0% of 48600 | 24.8% of 48600 | 89.9% of 48600 | 44.0% of 48600 | 22.1% of 48600 |
| 0-1 | 92.3% of 20933 | 61.1% of 21429 | 36.0% of 21316 | 89.9% of 20650 | 61.4% of 20951 | 33.6% of 20787 |
| 0-2 | 81.7% of 10459 | 77.0% of 10839 | 53.8% of 10719 | 86.2% of 10261 | 81.2% of 10348 | 59.9% of 10219 |
| 1-0 | 96.2% of 20964 | 78.2% of 21390 | 68.4% of 21333 | 91.5% of 21238 | 65.0% of 21757 | 49.9% of 21758 |
| 1-1 | 95.0% of 17530 | 71.3% of 17857 | 50.6% of 17673 | 93.6% of 18029 | 66.8% of 18306 | 42.8% of 18201 |
| 1-2 | 85.3% of 14789 | 78.2% of 15018 | 59.4% of 14886 | 88.3% of 14232 | 82.5% of 14646 | 63.4% of 14392 |
| 2-0 | 83.7% of 8022 | 75.6% of 8127 | 68.6% of 8114 | 73.0% of 8845 | 63.4% of 8927 | 50.7% of 8919 |
| 2-1 | 81.2% of 10172 | 78.8% of 10509 | 65.6% of 10369 | 76.1% of 10879 | 70.6% of 11203 | 50.5% of 11131 |
| 2-2 | 92.6% of 12661 | 80.4% of 12869 | 63.7% of 12844 | 90.9% of 12669 | 82.0% of 12926 | 64.5% of 12791 |
| 3-0 | 67.0% of 3120 | 49.4% of 3141 | 32.5% of 3103 | 70.1% of 3454 | 51.1% of 3480 | 32.4% of 3464 |
| 3-1 | 74.0% of 5517 | 67.8% of 5585 | 52.0% of 5480 | 70.9% of 6024 | 64.7% of 6163 | 45.9% of 6103 |
| 3-2 | 93.8% of 9353 | 86.5% of 9553 | 77.7% of 9663 | 91.2% of 9481 | 86.0% of 9822 | 75.1% of 9885 |

### B3. By count: share of the pitcher's most common kind at that count (the scout's table keyed by the count, that count only; pitchers pooled)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| 0-0 | 81.8% | 62.9% | 65.9% | 78.3% | 59.9% | 61.5% |
| 0-1 | 70.8% | 64.0% | 66.8% | 64.2% | 61.9% | 62.8% |
| 0-2 | 70.9% | 71.6% | 77.3% | 68.3% | 73.1% | 79.0% |
| 1-0 | 79.6% | 83.4% | 86.7% | 67.7% | 73.9% | 77.9% |
| 1-1 | 81.6% | 69.3% | 73.3% | 74.3% | 64.4% | 66.5% |
| 1-2 | 70.3% | 70.1% | 77.2% | 68.8% | 71.8% | 79.0% |
| 2-0 | 77.3% | 77.9% | 79.6% | 69.8% | 71.4% | 74.2% |
| 2-1 | 74.4% | 72.1% | 76.1% | 65.9% | 65.2% | 68.0% |
| 2-2 | 68.3% | 64.1% | 69.0% | 63.6% | 67.0% | 71.9% |
| 3-0 | 58.6% | 65.6% | 66.5% | 55.3% | 63.7% | 65.5% |
| 3-1 | 56.1% | 59.2% | 60.0% | 54.3% | 58.1% | 59.2% |
| 3-2 | 65.0% | 65.4% | 65.8% | 65.4% | 66.9% | 68.7% |

## C. 3-2

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls at 3-2 | 9353 | 9553 | 9663 | 9481 | 9822 | 9885 |
| Pool is one call (one pitch, one intent: no draw at all) | 82.8% | 75.0% | 66.8% | 77.0% | 71.1% | 61.2% |
| Pool is one pitch kind (only one pitch type can come out) | 93.8% | 86.5% | 77.7% | 91.2% | 86.0% | 75.1% |
| Close list is one kind (sure even before any narrowing) | 76.0% | 75.4% | 77.7% | 74.0% | 73.8% | 75.1% |
| Mean largest kind chance | 0.981 | 0.957 | 0.928 | 0.973 | 0.955 | 0.920 |
| Scout's guess share at 3-2 (most common 3-2 kind, per pitcher, pooled) | 65.0% | 65.4% | 65.8% | 65.4% | 66.9% | 68.7% |
| Kind mix at 3-2 | FB 20.6%, SI 1.0%, FC 1.0%, SL 23.6%, CB 12.3%, CH 41.5% | FB 16.5%, SI 1.1%, FC 0.9%, SL 26.7%, CB 13.3%, CH 41.4% | FB 14.5%, SI 0.8%, FC 0.8%, SL 26.1%, CB 13.1%, CH 44.6% | FB 15.0%, SI 0.9%, FC 0.9%, SL 24.7%, CB 14.6%, CH 43.7% | FB 12.7%, SI 1.0%, FC 0.7%, SL 27.6%, CB 15.9%, CH 42.1% | FB 10.1%, SI 0.8%, FC 0.7%, SL 27.0%, CB 16.5%, CH 44.8% |

### C2. 3-2 by pitcher

| Pitcher | Pool is one kind: P `on` | P `off` | R `on` | R `off` | Kind mix: P `on` | P `off` | R `on` | R `off` |
|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 88.1% of 1022 | 78.4% of 1094 | 82.4% of 1061 | 77.8% of 1089 | FB 38.2%, CB 33.1%, CH 28.8% | FB 25.8%, CB 43.3%, CH 30.9% | FB 25.1%, CB 40.3%, CH 34.6% | FB 19.1%, CB 45.5%, CH 35.4% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 93.1% of 986 | 80.0% of 1008 | 87.9% of 1031 | 80.3% of 1119 | FB 28.8%, SL 41.6%, CH 29.6% | FB 27.2%, SL 53.6%, CH 19.2% | FB 22.4%, SL 49.6%, CH 28.0% | FB 22.9%, SL 52.4%, CH 24.8% |
| 3: Fastball 6/5, Changeup 5/5 | 99.0% of 988 | 82.1% of 1042 | 99.0% of 1049 | 83.6% of 1070 | FB 68.8%, CH 31.2% | FB 54.5%, CH 45.5% | FB 50.7%, CH 49.3% | FB 44.8%, CH 55.2% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 88.4% of 1122 | 78.7% of 1100 | 85.0% of 1125 | 78.4% of 1160 | FB 18.5%, CB 27.5%, CH 54.0% | FB 14.2%, CB 28.4%, CH 57.5% | FB 14.5%, CB 29.2%, CH 56.3% | FB 10.4%, CB 34.4%, CH 55.2% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 100.0% of 944 | 100.0% of 954 | 100.0% of 920 | 100.0% of 942 | SL 99.2%, CH 0.8% | SL 100.0% | SL 99.7%, CH 0.3% | SL 99.6%, CH 0.4% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 89.9% of 1134 | 83.0% of 1100 | 85.5% of 1174 | 82.5% of 1186 | FB 23.7%, CB 44.5%, CH 31.7% | FB 20.9%, CB 44.5%, CH 34.6% | FB 14.7%, CB 53.6%, CH 31.8% | FB 12.1%, CB 56.4%, CH 31.5% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 94.1% of 979 | 89.3% of 1028 | 90.0% of 974 | 85.3% of 1014 | FC 9.6%, SL 12.9%, CH 77.5% | FC 8.7%, SL 23.7%, CH 67.6% | FC 9.2%, SL 18.0%, CH 72.8% | FC 6.3%, SL 29.2%, CH 64.5% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 99.7% of 1144 | 95.3% of 1193 | 99.7% of 1180 | 94.4% of 1210 | SI 8.0%, CH 92.0% | SI 9.0%, CH 91.0% | SI 7.3%, CH 92.7% | SI 8.2%, CH 91.8% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 92.5% of 1034 | 92.5% of 1034 | 92.8% of 967 | 93.5% of 1032 | FB 8.9%, SL 71.5%, CH 19.6% | FB 6.4%, SL 78.4%, CH 15.2% | FB 6.4%, SL 76.8%, CH 16.8% | FB 4.0%, SL 86.1%, CH 9.9% |

## D. What the filter changes, same state, same seed (the paired calls on the `on` path)

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| Calls on the `on` path | 182120 | 182120 | 184362 | 184362 |
| Different pitch or intent: count (share) | 29983 (16.5%) | 41505 (22.8%) | 36622 (19.9%) | 52052 (28.2%) |
| Different kind: count (share) | 29108 (16.0%) | 39962 (21.9%) | 34200 (18.6%) | 47860 (26.0%) |
| `on` call narrowed by `finishes`: calls; different pitch or intent; different kind | 16942; 12132 (71.6%); 11763 (69.4%) | 16942; 10875 (64.2%); 10446 (61.7%) | 20401; 15256 (74.8%); 14762 (72.4%) | 20401; 13798 (67.6%); 13122 (64.3%) |
| `on` call narrowed by `missed`: calls; different pitch or intent; different kind | 26342; 0 (0.0%); 0 (0.0%) | 26342; 12782 (48.5%); 12174 (46.2%) | 31902; 0 (0.0%); 0 (0.0%) | 31902; 16891 (52.9%); 15302 (48.0%) |
| `on` call narrowed by `starts`: calls; different pitch or intent; different kind | 39811; 17848 (44.8%); 17342 (43.6%) | 39811; 17848 (44.8%); 17342 (43.6%) | 39790; 21363 (53.7%); 19436 (48.8%) | 39790; 21363 (53.7%); 19436 (48.8%) |
| `on` call not narrowed: calls; different pitch or intent; different kind | 99025; 3 (0.0%); 3 (0.0%) | 99025; 0 (0.0%); 0 (0.0%) | 92269; 3 (0.0%); 2 (0.0%) | 92269; 0 (0.0%); 0 (0.0%) |

### D2. Where the kind differs: the kinds of the `on` calls (taken away) against the kinds of the other variant's calls (put in), number of calls

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| FB | taken away 13313; put in 5318 | taken away 16431; put in 7371 | taken away 15875; put in 6937 | taken away 19621; put in 9688 |
| SI | taken away 3237; put in 780 | taken away 3930; put in 1595 | taken away 3135; put in 730 | taken away 3785; put in 1607 |
| FC | taken away 3024; put in 991 | taken away 3638; put in 1620 | taken away 3108; put in 1017 | taken away 3700; put in 1597 |
| SL | taken away 837; put in 6964 | taken away 2118; put in 9126 | taken away 1338; put in 8247 | taken away 2887; put in 10763 |
| CB | taken away 1280; put in 4543 | taken away 2366; put in 6776 | taken away 1819; put in 5806 | taken away 3235; put in 9272 |
| CH | taken away 7417; put in 10512 | taken away 11479; put in 13474 | taken away 8925; put in 11463 | taken away 14632; put in 14933 |
| All | 29108 calls | 39962 calls | 34200 calls | 47860 calls |

## E. General

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Games | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |
| At-bats | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches | 182120 | 184917 | 184100 | 184362 | 187129 | 186250 |
| Pitches per at-bat | 3.75 | 3.80 | 3.79 | 3.79 | 3.85 | 3.83 |
| Share of fastballs (FB, SI, FC) | 52.8% | 43.6% | 44.7% | 47.0% | 39.0% | 39.8% |
| Kind mix | FB 41.8%, SI 5.6%, FC 5.4%, SL 21.0%, CB 6.0%, CH 20.2% | FB 34.9%, SI 4.4%, FC 4.3%, SL 26.1%, CB 8.0%, CH 22.3% | FB 35.5%, SI 4.6%, FC 4.5%, SL 25.6%, CB 8.3%, CH 21.5% | FB 36.8%, SI 5.1%, FC 5.0%, SL 22.1%, CB 7.6%, CH 23.3% | FB 31.1%, SI 3.9%, FC 3.9%, SL 27.3%, CB 10.3%, CH 23.5% | FB 31.4%, SI 4.2%, FC 4.2%, SL 26.8%, CB 10.7%, CH 22.8% |
| World R: shells skipped (refused by the engine before the 200th accepted) | — | — | — | 0 | 0 | 0 |
| World R, decided games: share of calls with `decided` true | — | — | — | 2.9% (5400) | 2.9% (5341) | 2.9% (5342) |
| World R: at-bats whose first pitch had `decided` true | — | — | — | 1296 | 1296 | 1296 |

## F. The scout's guess share, first pitch of an at-bat against pitch 2 onward (added after review; the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Keyed by nothing: first pitch of an at-bat | 74.2% | 62.9% | 65.8% | 72.1% | 59.9% | 61.5% |
| Keyed by nothing: pitch 2 onward | 62.7% | 61.4% | 60.9% | 57.7% | 58.0% | 56.8% |
| Keyed by the count: first pitch of an at-bat | 81.8% | 62.9% | 65.9% | 78.3% | 59.9% | 61.5% |
| Keyed by the count: pitch 2 onward | 72.7% | 70.4% | 74.1% | 66.7% | 67.6% | 70.9% |
| Keyed by the last pitch: first pitch of an at-bat | 81.8% | 62.9% | 65.9% | 78.3% | 59.9% | 61.5% |
| Keyed by the last pitch: pitch 2 onward | 67.5% | 73.7% | 67.6% | 64.7% | 73.3% | 65.5% |
| Keyed by the count and the last pitch: first pitch of an at-bat | 81.8% | 62.9% | 65.9% | 78.3% | 59.9% | 61.5% |
| Keyed by the count and the last pitch: pitch 2 onward | 76.3% | 79.9% | 78.1% | 71.2% | 77.3% | 74.4% |
| Pitches: first pitch of an at-bat | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches: pitch 2 onward | 133520 | 136317 | 135500 | 135762 | 138529 | 137650 |
| First pitches as a share of all pitches | 26.7% | 26.3% | 26.4% | 26.4% | 26.0% | 26.1% |
