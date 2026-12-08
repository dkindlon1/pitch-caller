# Job 10e tables (label `c2_final`): full games, filter on / off / starts only label

Run inputs: engine `app/engine_v14.js` sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 a9cfbafa8bd218abdcfa21234352a3cb468371b6d8c1857c4b5c57bcb28ebdfc; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 2e0fbcad3ebd1a74bb25e4890151111fab6acddf (test file modified: false).

Engine file `app/engine_v14.js`, bundle `app/engine_v14_bundle.json`. Nothing here is judged. `on` = the engine as it is; `off` = setups no
longer narrow the draw (the missed-pitch group still does); `none` = nothing narrows the draw (a reference column only);
`startlabel` (job 10e2, version (c), "starts only label") = finishing a setup and the missed pitch still narrow the draw,
starting a setup only labels the call. Each variant plays its own games from the same first states and seeds, so after
the first call that differs their games drift apart; section D compares calls in the same state with the same seed.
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

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Keyed by nothing (= how often he throws his most common kind) | 68.8% | 68.5% | 69.1% | 65.8% | 62.5% | 62.0% | 62.4% | 60.0% |
| Keyed by the count | 76.7% | 74.8% | 77.4% | 73.6% | 70.7% | 69.7% | 72.0% | 67.6% |
| Keyed by the last pitch | 73.1% | 75.3% | 73.8% | 68.8% | 67.5% | 71.6% | 69.1% | 63.7% |
| Keyed by the count and the last pitch (Drew's guesser, as a scout) | 79.1% | 79.9% | 80.2% | 76.4% | 72.9% | 75.3% | 75.0% | 69.9% |
| Pitches scored | 182109 | 183194 | 182471 | 183506 | 184877 | 185709 | 184964 | 185667 |

### A2. The in-game learner: guess share (knows only this game so far)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Guess share | 77.0% | 76.4% | 77.6% | 74.0% | 69.0% | 70.1% | 70.3% | 65.6% |
| Pitches guessed | 180309 | 181394 | 180671 | 181706 | 183077 | 183909 | 183164 | 183867 |
| First pitches of a game, left out | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |

### A3. Both, by time through the order (the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Scout, keyed by nothing: time 1 | 68.9% | 68.9% | 68.0% | 64.3% | 63.0% | 62.4% | 62.7% | 59.2% |
| Scout, keyed by nothing: time 2 | 68.9% | 68.6% | 69.6% | 66.5% | 62.4% | 61.9% | 62.3% | 60.0% |
| Scout, keyed by nothing: time 3 | 68.6% | 67.9% | 69.7% | 66.5% | 62.1% | 61.6% | 62.3% | 60.7% |
| Scout, keyed by the count: time 1 | 79.5% | 75.9% | 76.5% | 73.5% | 74.8% | 71.3% | 72.2% | 67.8% |
| Scout, keyed by the count: time 2 | 76.4% | 74.7% | 77.7% | 73.8% | 69.6% | 68.9% | 71.6% | 67.3% |
| Scout, keyed by the count: time 3 | 74.4% | 73.8% | 78.0% | 73.5% | 67.8% | 68.8% | 72.3% | 67.8% |
| Scout, keyed by the last pitch: time 1 | 73.2% | 74.3% | 72.5% | 66.2% | 70.0% | 69.7% | 68.3% | 60.7% |
| Scout, keyed by the last pitch: time 2 | 73.1% | 75.4% | 74.1% | 69.5% | 66.4% | 71.9% | 68.7% | 63.4% |
| Scout, keyed by the last pitch: time 3 | 73.1% | 76.2% | 74.7% | 70.8% | 66.3% | 73.1% | 70.2% | 66.8% |
| Scout, keyed by the count and the last pitch: time 1 | 81.4% | 79.5% | 79.2% | 75.6% | 76.7% | 75.1% | 74.7% | 69.5% |
| Scout, keyed by the count and the last pitch: time 2 | 78.8% | 79.9% | 80.7% | 76.6% | 71.8% | 75.2% | 74.6% | 69.5% |
| Scout, keyed by the count and the last pitch: time 3 | 77.1% | 80.2% | 80.8% | 76.9% | 70.3% | 75.7% | 75.5% | 70.6% |
| In-game learner: time 1 | 77.3% | 73.0% | 73.1% | 70.1% | 70.4% | 66.6% | 66.5% | 62.4% |
| In-game learner: time 2 | 77.3% | 77.0% | 78.8% | 75.4% | 68.3% | 70.5% | 71.2% | 66.1% |
| In-game learner: time 3 | 76.5% | 78.8% | 80.6% | 76.1% | 68.3% | 73.0% | 73.1% | 68.1% |
| Pitches, time 1 | 58985 | 59291 | 59365 | 59674 | 60162 | 60365 | 60318 | 60601 |
| Pitches, time 2 | 61552 | 61770 | 61379 | 61882 | 61929 | 62490 | 62254 | 62355 |
| Pitches, time 3 | 61572 | 62133 | 61727 | 61950 | 62786 | 62854 | 62392 | 62711 |

### A4. Both, for the two halves of the games (even game numbers, odd game numbers; the scout's table is rebuilt from that half's games only)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Scout, keyed by nothing: even games | 69.1% | 68.9% | 69.3% | 66.3% | 62.7% | 62.5% | 62.3% | 60.1% |
| Scout, keyed by nothing: odd games | 68.5% | 68.1% | 69.0% | 65.3% | 62.3% | 61.7% | 62.5% | 59.9% |
| Scout, keyed by the count: even games | 76.8% | 75.0% | 77.5% | 74.1% | 71.1% | 70.2% | 72.3% | 67.8% |
| Scout, keyed by the count: odd games | 76.8% | 74.6% | 77.4% | 73.2% | 70.3% | 69.2% | 71.8% | 67.4% |
| Scout, keyed by the last pitch: even games | 73.4% | 75.4% | 73.9% | 69.2% | 67.7% | 71.7% | 69.3% | 63.6% |
| Scout, keyed by the last pitch: odd games | 72.9% | 75.3% | 73.7% | 68.5% | 67.4% | 71.5% | 68.8% | 63.7% |
| Scout, keyed by the count and the last pitch: even games | 79.3% | 80.1% | 80.5% | 77.1% | 73.2% | 75.8% | 75.3% | 70.1% |
| Scout, keyed by the count and the last pitch: odd games | 79.1% | 79.8% | 80.1% | 75.9% | 72.8% | 75.0% | 74.7% | 69.8% |
| In-game learner: even games | 77.4% | 76.6% | 77.8% | 74.6% | 69.0% | 70.3% | 70.5% | 65.6% |
| In-game learner: odd games | 76.6% | 76.1% | 77.4% | 73.3% | 69.0% | 69.9% | 70.2% | 65.6% |

### A5. The earlier check's own four lines (the copied `measure()`, one call per column, all nine pitchers' at-bats together)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Pitches (per at-bat) | 182109 (3.75) | 183194 (3.77) | 182471 (3.75) | 183506 (3.78) | 184877 (3.80) | 185709 (3.82) | 184964 (3.81) | 185667 (3.82) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 28.6% of 79541 | 20.3% of 75589 | 23.4% of 77169 | 29.3% of 73251 | 38.8% of 71181 | 24.6% of 67474 | 28.7% of 69473 | 37.4% of 64349 |
| At-bats with four pitches in a row alternating fastball / off-speed | 3.5% | 1.7% | 2.0% | 3.3% | 5.8% | 2.1% | 2.6% | 4.2% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 68.9% | 76.3% | 72.8% | 67.0% | 62.3% | 73.5% | 68.2% | 62.0% |
| Same, at-bat pitch 1 → pitch 2 only | 75.1% | 77.4% | 76.1% | 71.6% | 63.6% | 72.3% | 67.9% | 62.1% |

### A6. By pitcher

| Pitcher | Scout (count and last pitch): P `on` | P `off` | P `startlabel` | R `on` | R `off` | R `startlabel` | In-game learner: P `on` | P `off` | P `startlabel` | R `on` | R `off` | R `startlabel` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 84.3% | 82.6% | 79.4% | 73.7% | 73.8% | 69.2% | 81.6% | 78.5% | 75.9% | 69.1% | 67.9% | 64.3% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 85.1% | 82.7% | 80.2% | 75.6% | 75.7% | 69.9% | 82.5% | 78.2% | 76.8% | 71.0% | 69.9% | 64.8% |
| 3: Fastball 6/5, Changeup 5/5 | 89.9% | 91.8% | 89.7% | 80.9% | 85.7% | 79.6% | 88.0% | 89.3% | 87.4% | 77.9% | 81.9% | 76.4% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 70.2% | 72.2% | 70.3% | 60.8% | 67.4% | 61.1% | 67.9% | 67.9% | 67.9% | 56.8% | 61.1% | 56.9% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 95.7% | 95.0% | 92.4% | 92.9% | 92.6% | 89.6% | 94.4% | 92.6% | 89.3% | 91.0% | 89.7% | 85.7% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 71.5% | 69.2% | 65.6% | 65.1% | 64.3% | 57.7% | 68.9% | 65.9% | 63.6% | 59.9% | 58.4% | 54.6% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 75.6% | 75.0% | 70.7% | 70.1% | 70.3% | 66.2% | 73.4% | 71.8% | 69.2% | 65.5% | 64.1% | 60.4% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 72.2% | 75.7% | 70.2% | 68.7% | 72.3% | 65.1% | 69.8% | 72.4% | 68.7% | 65.2% | 68.3% | 62.8% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 66.7% | 74.2% | 68.6% | 67.7% | 75.3% | 70.3% | 66.0% | 70.4% | 66.7% | 64.1% | 69.3% | 64.2% |

## B. Pool concentration (over all pitches)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Calls | 182109 | 183194 | 182471 | 183506 | 184877 | 185709 | 184964 | 185667 |
| Mean close-list size | 1.91 | 1.91 | 1.90 | 1.90 | 2.45 | 2.44 | 2.44 | 2.43 |
| Mean pool size | 1.35 | 1.76 | 1.90 | 1.60 | 1.57 | 2.19 | 2.44 | 1.98 |
| Share of calls whose pool is one call (no draw) | 72.0% | 50.9% | 43.9% | 57.4% | 63.5% | 44.4% | 36.8% | 51.4% |
| Share of calls whose pool is one kind | 85.4% | 65.0% | 54.7% | 71.2% | 81.8% | 59.3% | 46.7% | 66.8% |
| Share of calls whose close list is one kind | 54.0% | 54.7% | 54.7% | 54.9% | 45.7% | 46.9% | 46.7% | 47.1% |
| Mean largest call chance | 0.910 | 0.829 | 0.800 | 0.858 | 0.871 | 0.775 | 0.736 | 0.809 |
| Mean largest kind chance | 0.954 | 0.888 | 0.855 | 0.909 | 0.940 | 0.856 | 0.811 | 0.883 |
| Mean sum of squared kind chances (1 = one kind for sure) | 0.942 | 0.857 | 0.815 | 0.884 | 0.924 | 0.819 | 0.763 | 0.853 |
| Calls narrowed by `finishes` (pool smaller than the close list): count (share) | 16878 (9.3%) | 0 (0.0%) | 0 (0.0%) | 16214 (8.8%) | 22374 (12.1%) | 0 (0.0%) | 0 (0.0%) | 19842 (10.7%) |
| Calls narrowed by `missed` (pool smaller than the close list): count (share) | 15725 (8.6%) | 18975 (10.4%) | 0 (0.0%) | 16163 (8.8%) | 20005 (10.8%) | 23325 (12.6%) | 0 (0.0%) | 20040 (10.8%) |
| Calls narrowed by `starts` (pool smaller than the close list): count (share) | 30810 (16.9%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 31913 (17.3%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |
| Close list had two or more kinds and the pool has one ("made sure by the narrowing"): count (share) | 57104 (31.4%) | 18744 (10.2%) | 0 (0.0%) | 29944 (16.3%) | 66816 (36.1%) | 22982 (12.4%) | 0 (0.0%) | 36553 (19.7%) |
| … of those, by `finishes`: count (share of calls) | 14495 (8.0%) | 0 (0.0%) | 0 (0.0%) | 14153 (7.7%) | 18467 (10.0%) | 0 (0.0%) | 0 (0.0%) | 17087 (9.2%) |
| … of those, by `missed`: count (share of calls) | 15323 (8.4%) | 18744 (10.2%) | 0 (0.0%) | 15791 (8.6%) | 19349 (10.5%) | 22982 (12.4%) | 0 (0.0%) | 19466 (10.5%) |
| … of those, by `starts`: count (share of calls) | 27286 (15.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 29000 (15.7%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) |

### B2. By count: share of calls whose pool is one kind

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 83.0% of 48600 | 44.6% of 48600 | 33.1% of 48600 | 45.7% of 48600 | 82.0% of 48600 | 40.0% of 48600 | 26.8% of 48600 | 40.8% of 48600 |
| 0-1 | 85.7% of 20715 | 60.4% of 20857 | 45.5% of 20817 | 70.8% of 20890 | 81.7% of 20238 | 56.7% of 20450 | 37.5% of 20335 | 70.9% of 20381 |
| 0-2 | 83.1% of 10092 | 65.5% of 10341 | 50.1% of 10294 | 78.9% of 10152 | 84.5% of 9674 | 70.4% of 9931 | 57.3% of 9859 | 79.2% of 9793 |
| 1-0 | 91.7% of 21223 | 81.0% of 21563 | 76.4% of 21447 | 83.7% of 21540 | 85.3% of 21728 | 63.8% of 22019 | 55.5% of 21981 | 70.6% of 22074 |
| 1-1 | 89.4% of 17515 | 76.5% of 17628 | 65.5% of 17420 | 84.9% of 17664 | 83.7% of 18150 | 66.3% of 18112 | 50.6% of 17986 | 78.1% of 18223 |
| 1-2 | 83.4% of 14717 | 67.1% of 14630 | 54.9% of 14559 | 78.1% of 14691 | 83.3% of 13900 | 71.3% of 14122 | 58.9% of 13948 | 78.4% of 13954 |
| 2-0 | 86.7% of 8202 | 79.1% of 8287 | 75.0% of 8258 | 90.6% of 8278 | 74.0% of 9137 | 63.3% of 9120 | 55.5% of 9088 | 81.4% of 9198 |
| 2-1 | 85.0% of 10279 | 82.2% of 10413 | 75.1% of 10262 | 86.7% of 10375 | 79.4% of 11209 | 69.6% of 11196 | 56.3% of 11067 | 79.1% of 11214 |
| 2-2 | 88.1% of 12760 | 72.4% of 12643 | 63.0% of 12662 | 78.9% of 12875 | 84.1% of 12777 | 73.6% of 12683 | 63.0% of 12633 | 78.8% of 12659 |
| 3-0 | 60.2% of 3219 | 55.1% of 3261 | 47.7% of 3250 | 61.4% of 3277 | 64.6% of 3622 | 50.7% of 3596 | 40.3% of 3582 | 65.4% of 3625 |
| 3-1 | 75.2% of 5582 | 63.5% of 5641 | 53.1% of 5539 | 75.9% of 5666 | 69.1% of 6247 | 59.4% of 6257 | 45.6% of 6198 | 70.9% of 6315 |
| 3-2 | 90.5% of 9205 | 80.7% of 9330 | 74.8% of 9363 | 86.6% of 9498 | 86.5% of 9595 | 78.8% of 9623 | 72.8% of 9687 | 83.1% of 9631 |

### B3. By count: share of the pitcher's most common kind at that count (the scout's table keyed by the count, that count only; pitchers pooled)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| 0-0 | 82.5% | 72.2% | 75.3% | 71.8% | 79.2% | 65.6% | 67.8% | 65.1% |
| 0-1 | 71.2% | 72.7% | 76.6% | 69.1% | 60.6% | 65.1% | 67.8% | 60.1% |
| 0-2 | 70.5% | 71.9% | 75.9% | 73.1% | 70.7% | 74.2% | 78.2% | 73.3% |
| 1-0 | 84.5% | 88.8% | 90.7% | 85.7% | 69.9% | 79.4% | 81.8% | 72.8% |
| 1-1 | 84.3% | 80.2% | 83.6% | 82.9% | 73.3% | 71.9% | 74.5% | 72.9% |
| 1-2 | 67.4% | 70.9% | 76.2% | 70.8% | 70.1% | 73.0% | 77.3% | 72.6% |
| 2-0 | 79.8% | 85.0% | 85.4% | 81.4% | 74.7% | 76.6% | 78.4% | 73.9% |
| 2-1 | 79.6% | 82.0% | 84.0% | 79.5% | 70.9% | 71.1% | 73.2% | 70.4% |
| 2-2 | 69.5% | 63.7% | 65.6% | 64.1% | 63.8% | 68.0% | 71.3% | 66.1% |
| 3-0 | 72.8% | 75.7% | 76.5% | 70.4% | 63.0% | 69.5% | 70.0% | 61.7% |
| 3-1 | 61.6% | 65.0% | 63.5% | 58.8% | 58.0% | 61.9% | 61.3% | 57.3% |
| 3-2 | 63.3% | 63.4% | 62.5% | 62.8% | 62.9% | 62.9% | 62.9% | 62.7% |

## C. 3-2

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Calls at 3-2 | 9205 | 9330 | 9363 | 9498 | 9595 | 9623 | 9687 | 9631 |
| Pool is one call (one pitch, one intent: no draw at all) | 79.6% | 69.5% | 63.9% | 75.8% | 75.0% | 66.4% | 61.4% | 71.2% |
| Pool is one pitch kind (only one pitch type can come out) | 90.5% | 80.7% | 74.8% | 86.6% | 86.5% | 78.8% | 72.8% | 83.1% |
| Close list is one kind (sure even before any narrowing) | 77.1% | 75.1% | 74.8% | 76.6% | 73.5% | 72.4% | 72.8% | 73.2% |
| Mean largest kind chance | 0.970 | 0.936 | 0.917 | 0.958 | 0.958 | 0.930 | 0.912 | 0.946 |
| Scout's guess share at 3-2 (most common 3-2 kind, per pitcher, pooled) | 63.3% | 63.4% | 62.5% | 62.8% | 62.9% | 62.9% | 62.9% | 62.7% |
| Kind mix at 3-2 | FB 31.1%, SI 1.7%, FC 3.1%, SL 17.7%, CB 10.0%, CH 36.4% | FB 28.4%, SI 1.9%, FC 3.8%, SL 20.5%, CB 12.3%, CH 33.1% | FB 27.5%, SI 2.0%, FC 3.9%, SL 20.1%, CB 12.1%, CH 34.4% | FB 29.1%, SI 1.9%, FC 3.1%, SL 19.4%, CB 10.9%, CH 35.6% | FB 22.7%, SI 1.1%, FC 2.5%, SL 19.9%, CB 13.8%, CH 39.9% | FB 20.8%, SI 1.2%, FC 2.8%, SL 22.3%, CB 14.6%, CH 38.2% | FB 19.9%, SI 1.2%, FC 2.9%, SL 21.5%, CB 14.5%, CH 40.0% | FB 21.4%, SI 1.3%, FC 3.0%, SL 20.2%, CB 14.1%, CH 40.1% |

### C2. 3-2 by pitcher

| Pitcher | Pool is one kind: P `on` | P `off` | P `startlabel` | R `on` | R `off` | R `startlabel` | Kind mix: P `on` | P `off` | P `startlabel` | R `on` | R `off` | R `startlabel` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1: Fastball 6/5, Curveball 5/6, Changeup 5/5 | 89.7% of 994 | 71.3% of 1018 | 80.7% of 1086 | 79.8% of 1079 | 68.9% of 1075 | 73.6% of 1063 | FB 53.3%, CB 27.6%, CH 19.1% | FB 44.2%, CB 35.6%, CH 20.2% | FB 44.6%, CB 28.9%, CH 26.5% | FB 33.5%, CB 37.2%, CH 29.3% | FB 30.5%, CB 40.7%, CH 28.8% | FB 32.6%, CB 38.0%, CH 29.4% |
| 2: Fastball 6/5, Slider 5/6, Changeup 5/5 | 92.9% of 956 | 79.9% of 1026 | 89.1% of 1026 | 83.4% of 1079 | 71.5% of 1052 | 80.7% of 1083 | FB 63.0%, SL 16.3%, CH 20.7% | FB 60.2%, SL 23.2%, CH 16.6% | FB 60.4%, SL 21.2%, CH 18.3% | FB 48.4%, SL 22.9%, CH 28.7% | FB 46.7%, SL 27.2%, CH 26.1% | FB 45.4%, SL 21.5%, CH 33.1% |
| 3: Fastball 6/5, Changeup 5/5 | 90.0% of 1060 | 84.5% of 978 | 90.7% of 1028 | 87.2% of 1053 | 78.9% of 1045 | 86.6% of 1036 | FB 76.8%, CH 23.2% | FB 80.4%, CH 19.6% | FB 78.0%, CH 22.0% | FB 62.7%, CH 37.3% | FB 60.5%, CH 39.5% | FB 62.8%, CH 37.2% |
| 4: Fastball –/–, Curveball –/–, Changeup –/– | 82.1% of 1052 | 71.6% of 1072 | 79.3% of 1122 | 76.4% of 1153 | 71.2% of 1144 | 72.5% of 1151 | FB 34.2%, CB 22.1%, CH 43.7% | FB 26.9%, CB 26.5%, CH 46.6% | FB 33.5%, CB 24.1%, CH 42.4% | FB 18.6%, CB 28.2%, CH 53.2% | FB 21.8%, CB 29.0%, CH 49.2% | FB 20.9%, CB 27.4%, CH 51.7% |
| 5: Fastball 3/5, Slider 6/9, Changeup 5/5 | 100.0% of 942 | 99.8% of 994 | 98.6% of 996 | 99.6% of 918 | 99.2% of 972 | 99.1% of 953 | SL 98.7%, CH 1.3% | FB 0.4%, SL 99.2%, CH 0.4% | FB 0.4%, SL 96.8%, CH 2.8% | FB 0.1%, SL 98.8%, CH 1.1% | FB 0.1%, SL 99.2%, CH 0.7% | SL 99.2%, CH 0.8% |
| 6: Fastball (rides) 6/5, Curveball (12-6) 5/6, Splitter (split) 5/5 | 87.4% of 1099 | 73.8% of 1128 | 79.1% of 1100 | 82.2% of 1180 | 72.8% of 1171 | 75.8% of 1202 | FB 32.0%, CB 37.6%, CH 30.4% | FB 27.7%, CB 44.2%, CH 28.0% | FB 27.7%, CB 41.0%, CH 31.3% | FB 21.5%, CB 50.8%, CH 27.6% | FB 14.8%, CB 54.3%, CH 30.9% | FB 16.3%, CB 52.9%, CH 30.8% |
| 7: Cutter (hard) 6/5, Changeup (fade) 5/6, Slider (tight) 5/5 | 92.7% of 928 | 76.0% of 975 | 87.7% of 954 | 89.1% of 939 | 74.7% of 968 | 83.3% of 977 | FC 30.9%, SL 5.1%, CH 64.0% | FC 36.5%, SL 8.8%, CH 54.7% | FC 30.5%, SL 6.1%, CH 63.4% | FC 25.9%, SL 10.3%, CH 63.8% | FC 27.8%, SL 16.1%, CH 56.1% | FC 29.2%, SL 9.3%, CH 61.5% |
| 8: Sinker (drop) 6/5, Changeup (fade) 5/5 | 91.0% of 1138 | 88.1% of 1111 | 90.3% of 1131 | 92.5% of 1173 | 89.1% of 1168 | 91.3% of 1156 | SI 13.4%, CH 86.6% | SI 15.7%, CH 84.3% | SI 15.8%, CH 84.2% | SI 8.8%, CH 91.2% | SI 10.1%, CH 89.9% | SI 10.5%, CH 89.5% |
| 9: Fastball (runs) 6/5, Slider (sweeper) 5/6, Changeup (fade) 5/5 | 89.9% of 1036 | 82.0% of 1028 | 85.9% of 1055 | 91.2% of 1021 | 84.7% of 1028 | 87.9% of 1010 | FB 20.2%, SL 47.7%, CH 32.1% | FB 18.3%, SL 58.9%, CH 22.8% | FB 16.8%, SL 57.5%, CH 25.7% | FB 16.3%, SL 64.5%, CH 19.2% | FB 12.8%, SL 71.9%, CH 15.3% | FB 13.4%, SL 66.8%, CH 19.8% |

## D. What the filter changes, same state, same seed (the paired calls on the `on` path)

| | World P `off` against `on` | World P `none` against `on` (reference) | World P `startlabel` against `on` | World R `off` against `on` | World R `none` against `on` (reference) | World R `startlabel` against `on` |
|---|---|---|---|---|---|---|
| Calls on the `on` path | 182109 | 182109 | 182109 | 184877 | 184877 | 184877 |
| Different pitch or intent: count (share) | 25253 (13.9%) | 32316 (17.7%) | 12771 (7.0%) | 34152 (18.5%) | 43834 (23.7%) | 17144 (9.3%) |
| Different kind: count (share) | 23492 (12.9%) | 30044 (16.5%) | 11378 (6.2%) | 30492 (16.5%) | 38985 (21.1%) | 14068 (7.6%) |
| `on` call narrowed by `finishes`: calls; different pitch or intent; different kind | 16878; 12482 (74.0%); 12114 (71.8%) | 16878; 11571 (68.6%); 11149 (66.1%) | 16878; 0 (0.0%); 0 (0.0%) | 22374; 17007 (76.0%); 16423 (73.4%) | 22374; 15925 (71.2%); 15164 (67.8%) | 22374; 0 (0.0%); 0 (0.0%) |
| `on` call narrowed by `missed`: calls; different pitch or intent; different kind | 15725; 0 (0.0%); 0 (0.0%) | 15725; 7974 (50.7%); 7517 (47.8%) | 15725; 0 (0.0%); 0 (0.0%) | 20005; 0 (0.0%); 0 (0.0%) | 20005; 10765 (53.8%); 9753 (48.8%) | 20005; 0 (0.0%); 0 (0.0%) |
| `on` call narrowed by `starts`: calls; different pitch or intent; different kind | 30810; 12771 (41.5%); 11378 (36.9%) | 30810; 12771 (41.5%); 11378 (36.9%) | 30810; 12771 (41.5%); 11378 (36.9%) | 31913; 17144 (53.7%); 14068 (44.1%) | 31913; 17144 (53.7%); 14068 (44.1%) | 31913; 17144 (53.7%); 14068 (44.1%) |
| `on` call not narrowed: calls; different pitch or intent; different kind | 118696; 0 (0.0%); 0 (0.0%) | 118696; 0 (0.0%); 0 (0.0%) | 118696; 0 (0.0%); 0 (0.0%) | 110585; 1 (0.0%); 1 (0.0%) | 110585; 0 (0.0%); 0 (0.0%) | 110585; 0 (0.0%); 0 (0.0%) |

### D2. Where the kind differs: the kinds of the `on` calls (taken away) against the kinds of the other variant's calls (put in), number of calls

| | World P `off` against `on` | World P `none` against `on` (reference) | World P `startlabel` against `on` | World R `off` against `on` | World R `none` against `on` (reference) | World R `startlabel` against `on` |
|---|---|---|---|---|---|---|
| FB | taken away 9615; put in 5949 | taken away 11034; put in 7840 | taken away 7506; put in 1062 | taken away 12022; put in 8162 | taken away 13619; put in 10684 | taken away 9074; put in 1072 |
| SI | taken away 1340; put in 1450 | taken away 1558; put in 2019 | taken away 959; put in 0 | taken away 1748; put in 1609 | taken away 1976; put in 2282 | taken away 1254; put in 0 |
| FC | taken away 1705; put in 1035 | taken away 1965; put in 1490 | taken away 1433; put in 0 | taken away 2194; put in 1249 | taken away 2542; put in 1711 | taken away 1836; put in 0 |
| SL | taken away 1382; put in 6007 | taken away 2559; put in 7246 | taken away 536; put in 4100 | taken away 2154; put in 7283 | taken away 3491; put in 8754 | taken away 752; put in 4682 |
| CB | taken away 1566; put in 4087 | taken away 2587; put in 5353 | taken away 798; put in 2426 | taken away 2243; put in 5181 | taken away 3579; put in 7085 | taken away 1020; put in 3121 |
| CH | taken away 7884; put in 4964 | taken away 10341; put in 6096 | taken away 146; put in 3790 | taken away 10131; put in 7008 | taken away 13778; put in 8469 | taken away 132; put in 5193 |
| All | 23492 calls | 30044 calls | 11378 calls | 30492 calls | 38985 calls | 14068 calls |

## E. General

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Games | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |
| At-bats | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches | 182109 | 183194 | 182471 | 183506 | 184877 | 185709 | 184964 | 185667 |
| Pitches per at-bat | 3.75 | 3.77 | 3.75 | 3.78 | 3.80 | 3.82 | 3.81 | 3.82 |
| Share of fastballs (FB, SI, FC) | 57.3% | 54.5% | 55.4% | 52.7% | 50.0% | 47.5% | 48.6% | 45.3% |
| Kind mix | FB 44.3%, SI 6.2%, FC 6.9%, SL 19.5%, CB 6.3%, CH 16.8% | FB 41.3%, SI 6.5%, FC 6.7%, SL 23.2%, CB 8.1%, CH 14.2% | FB 41.9%, SI 6.7%, FC 6.8%, SL 22.9%, CB 7.9%, CH 13.7% | FB 40.6%, SI 5.9%, FC 6.2%, SL 21.7%, CB 7.3%, CH 18.3% | FB 38.3%, SI 5.4%, FC 6.3%, SL 21.0%, CB 9.0%, CH 20.0% | FB 36.0%, SI 5.6%, FC 5.9%, SL 24.7%, CB 10.5%, CH 17.3% | FB 36.8%, SI 5.8%, FC 6.1%, SL 24.1%, CB 10.5%, CH 16.8% | FB 34.6%, SI 5.1%, FC 5.7%, SL 22.9%, CB 9.9%, CH 21.8% |
| World R: shells skipped (refused by the engine before the 200th accepted) | — | — | — | — | 0 | 0 | 0 | 0 |
| World R, decided games: share of calls with `decided` true | — | — | — | — | 2.8% (5228) | 2.9% (5313) | 2.9% (5281) | 2.8% (5268) |
| World R: at-bats whose first pitch had `decided` true | — | — | — | — | 1296 | 1296 | 1296 | 1296 |

## F. The scout's guess share, first pitch of an at-bat against pitch 2 onward (added after review; the scout's tables are the same ones as in A1; only the scoring is split)

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| Keyed by nothing: first pitch of an at-bat | 79.1% | 72.2% | 75.3% | 71.8% | 71.1% | 64.4% | 67.8% | 64.1% |
| Keyed by nothing: pitch 2 onward | 65.1% | 67.1% | 66.9% | 63.6% | 59.4% | 61.1% | 60.5% | 58.5% |
| Keyed by the count: first pitch of an at-bat | 82.5% | 72.2% | 75.3% | 71.8% | 79.2% | 65.6% | 67.8% | 65.1% |
| Keyed by the count: pitch 2 onward | 74.7% | 75.7% | 78.2% | 74.3% | 67.7% | 71.1% | 73.6% | 68.5% |
| Keyed by the last pitch: first pitch of an at-bat | 82.5% | 72.2% | 75.3% | 71.8% | 79.2% | 65.6% | 67.8% | 65.1% |
| Keyed by the last pitch: pitch 2 onward | 69.7% | 76.4% | 73.2% | 67.8% | 63.4% | 73.7% | 69.5% | 63.1% |
| Keyed by the count and the last pitch: first pitch of an at-bat | 82.5% | 72.2% | 75.3% | 71.8% | 79.2% | 65.6% | 67.8% | 65.1% |
| Keyed by the count and the last pitch: pitch 2 onward | 77.9% | 82.6% | 82.0% | 78.0% | 70.7% | 78.8% | 77.5% | 71.6% |
| Pitches: first pitch of an at-bat | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 | 48600 |
| Pitches: pitch 2 onward | 133509 | 134594 | 133871 | 134906 | 136277 | 137109 | 136364 | 137067 |
| First pitches as a share of all pitches | 26.7% | 26.5% | 26.6% | 26.5% | 26.3% | 26.2% | 26.3% | 26.2% |

## G. Fastball then changeup, right after a fastball swing-and-miss or foul (job 10e2)

"Finishes setup 3" = the called pitch's own close entry (same pitch and intent) lists setup 3's base term (`s3_base`: a
pitch of kind FB, SI or FC, then a changeup) in `finishes`. **open** = setup 3 not yet used against this hitter (the
engine's finishes-group test); **used** = already used (the label adds "(he's seen this one)"); **all** = either.
"Previous pitch" = the pitch before in the same game and at-bat, same pitcher and variant; "fastball-kind" = FB, SI or
FC. "Missed group's pick" = the draw the engine would make among the close calls marked missed (same `u`, same weights,
same order), named by kind and intent; "none" = no close call marked missed (the missed group would not decide). After a
fastball whiff the fastball's own kind is marked missed; after a fastball foul it is not (his latest swing at it was a
foul), so only an earlier missed kind can be marked. Each variant on its own path. Nothing here is judged.

| | World P `on` | World P `off` | World P `none` (reference) | World P `startlabel` | World R `on` | World R `off` | World R `none` (reference) | World R `startlabel` |
|---|---|---|---|---|---|---|---|---|
| G1. Calls | 182109 | 183194 | 182471 | 183506 | 184877 | 185709 | 184964 | 185667 |
| G2. Calls finishing setup 3, open: count (share of calls) | 9372 (5.1%) | 4339 (2.4%) | 4914 (2.7%) | 8456 (4.6%) | 10969 (5.9%) | 4764 (2.6%) | 5444 (2.9%) | 9738 (5.2%) |
| G2. Calls finishing setup 3, used: count (share of calls) | 4284 (2.4%) | 1494 (0.8%) | 2131 (1.2%) | 3479 (1.9%) | 5551 (3.0%) | 1745 (0.9%) | 2547 (1.4%) | 4208 (2.3%) |
| G2. Calls finishing setup 3, all: count (share of calls) | 13656 (7.5%) | 5833 (3.2%) | 7045 (3.9%) | 11935 (6.5%) | 16520 (8.9%) | 6509 (3.5%) | 7991 (4.3%) | 13946 (7.5%) |
| G3. Of G2 open, previous pitch a fastball-kind whiff: count (share of G2 open) | 967 (10.3%) | 48 (1.1%) | 423 (8.6%) | 900 (10.6%) | 873 (8.0%) | 45 (0.9%) | 350 (6.4%) | 785 (8.1%) |
| G3. Of G2 open, previous pitch a fastball-kind foul: count (share of G2 open) | 2101 (22.4%) | 1088 (25.1%) | 1000 (20.4%) | 1998 (23.6%) | 2065 (18.8%) | 1020 (21.4%) | 983 (18.1%) | 1883 (19.3%) |
| G3. Of G2 open, previous pitch anything else (or first pitch): count (share of G2 open) | 6304 (67.3%) | 3203 (73.8%) | 3491 (71.0%) | 5558 (65.7%) | 8031 (73.2%) | 3699 (77.6%) | 4111 (75.5%) | 7070 (72.6%) |
| G3. Of G2 used, previous pitch a fastball-kind whiff: count (share of G2 used) | 201 (4.7%) | 34 (2.3%) | 221 (10.4%) | 139 (4.0%) | 233 (4.2%) | 30 (1.7%) | 197 (7.7%) | 136 (3.2%) |
| G3. Of G2 used, previous pitch a fastball-kind foul: count (share of G2 used) | 910 (21.2%) | 324 (21.7%) | 425 (19.9%) | 849 (24.4%) | 1090 (19.6%) | 390 (22.3%) | 498 (19.6%) | 951 (22.6%) |
| G3. Of G2 used, previous pitch anything else (or first pitch): count (share of G2 used) | 3173 (74.1%) | 1136 (76.0%) | 1485 (69.7%) | 2491 (71.6%) | 4228 (76.2%) | 1325 (75.9%) | 1852 (72.7%) | 3121 (74.2%) |
| G3. Of G2 all, previous pitch a fastball-kind whiff: count (share of G2 all) | 1168 (8.6%) | 82 (1.4%) | 644 (9.1%) | 1039 (8.7%) | 1106 (6.7%) | 75 (1.2%) | 547 (6.8%) | 921 (6.6%) |
| G3. Of G2 all, previous pitch a fastball-kind foul: count (share of G2 all) | 3011 (22.0%) | 1412 (24.2%) | 1425 (20.2%) | 2847 (23.9%) | 3155 (19.1%) | 1410 (21.7%) | 1481 (18.5%) | 2834 (20.3%) |
| G3. Of G2 all, previous pitch anything else (or first pitch): count (share of G2 all) | 9477 (69.4%) | 4339 (74.4%) | 4976 (70.6%) | 8049 (67.4%) | 12259 (74.2%) | 5024 (77.2%) | 5963 (74.6%) | 10191 (73.1%) |
| G4. Pitches whose previous pitch was a fastball-kind whiff: count | 7535 | 7130 | 7453 | 6949 | 6664 | 6480 | 6837 | 6196 |
| G4. Pitches whose previous pitch was a fastball-kind foul: count | 15574 | 14931 | 15027 | 14678 | 13924 | 13338 | 13638 | 12915 |
| G4. Pitches whose previous pitch was a fastball-kind whiff or foul: count | 23109 | 22061 | 22480 | 21627 | 20588 | 19818 | 20475 | 19111 |
| G4. … after a fastball-kind whiff, call finishes setup 3, open: count (share) | 967 (12.8%) | 48 (0.7%) | 423 (5.7%) | 900 (13.0%) | 873 (13.1%) | 45 (0.7%) | 350 (5.1%) | 785 (12.7%) |
| G4. … after a fastball-kind whiff, call finishes setup 3, used: count (share) | 201 (2.7%) | 34 (0.5%) | 221 (3.0%) | 139 (2.0%) | 233 (3.5%) | 30 (0.5%) | 197 (2.9%) | 136 (2.2%) |
| G4. … after a fastball-kind whiff, call finishes setup 3, all: count (share) | 1168 (15.5%) | 82 (1.2%) | 644 (8.6%) | 1039 (15.0%) | 1106 (16.6%) | 75 (1.2%) | 547 (8.0%) | 921 (14.9%) |
| G4. … after a fastball-kind foul, call finishes setup 3, open: count (share) | 2101 (13.5%) | 1088 (7.3%) | 1000 (6.7%) | 1998 (13.6%) | 2065 (14.8%) | 1020 (7.6%) | 983 (7.2%) | 1883 (14.6%) |
| G4. … after a fastball-kind foul, call finishes setup 3, used: count (share) | 910 (5.8%) | 324 (2.2%) | 425 (2.8%) | 849 (5.8%) | 1090 (7.8%) | 390 (2.9%) | 498 (3.7%) | 951 (7.4%) |
| G4. … after a fastball-kind foul, call finishes setup 3, all: count (share) | 3011 (19.3%) | 1412 (9.5%) | 1425 (9.5%) | 2847 (19.4%) | 3155 (22.7%) | 1410 (10.6%) | 1481 (10.9%) | 2834 (21.9%) |
| G4. … after a fastball-kind whiff or foul, call finishes setup 3, open: count (share) | 3068 (13.3%) | 1136 (5.1%) | 1423 (6.3%) | 2898 (13.4%) | 2938 (14.3%) | 1065 (5.4%) | 1333 (6.5%) | 2668 (14.0%) |
| G4. … after a fastball-kind whiff or foul, call finishes setup 3, used: count (share) | 1111 (4.8%) | 358 (1.6%) | 646 (2.9%) | 988 (4.6%) | 1323 (6.4%) | 420 (2.1%) | 695 (3.4%) | 1087 (5.7%) |
| G4. … after a fastball-kind whiff or foul, call finishes setup 3, all: count (share) | 4179 (18.1%) | 1494 (6.8%) | 2069 (9.2%) | 3886 (18.0%) | 4261 (20.7%) | 1485 (7.5%) | 2028 (9.9%) | 3755 (19.6%) |
| G5. Calls finishing setup 3 (open) right after a fastball-kind whiff: the call's kind and intent | CH chase down 688, CH strike 279 | CH chase down 35, CH strike 13 | CH chase down 316, CH strike 107 | CH chase down 694, CH strike 206 | CH strike 600, CH chase down 254, CH chase away 11, CH chase up 8 | CH strike 29, CH chase down 16 | CH strike 193, CH chase down 144, CH chase away 8, CH chase up 5 | CH strike 475, CH chase down 294, CH chase away 12, CH chase up 4 |
| G5. Calls finishing setup 3 (used) right after a fastball-kind whiff: the call's kind and intent | CH strike 100, CH chase down 97, CH chase away 4 | CH strike 22, CH chase down 12 | CH chase down 120, CH strike 101 | CH strike 78, CH chase down 60, CH chase away 1 | CH strike 168, CH chase down 62, CH chase away 2, CH chase up 1 | CH strike 18, CH chase down 12 | CH strike 135, CH chase down 55, CH chase up 4, CH chase away 3 | CH strike 87, CH chase down 48, CH chase away 1 |
| G5. Calls finishing setup 3 (all) right after a fastball-kind whiff: the call's kind and intent | CH chase down 785, CH strike 379, CH chase away 4 | CH chase down 47, CH strike 35 | CH chase down 436, CH strike 208 | CH chase down 754, CH strike 284, CH chase away 1 | CH strike 768, CH chase down 316, CH chase away 13, CH chase up 9 | CH strike 47, CH chase down 28 | CH strike 328, CH chase down 199, CH chase away 11, CH chase up 9 | CH strike 562, CH chase down 342, CH chase away 13, CH chase up 4 |
| G5. Calls finishing setup 3 (open) right after a fastball-kind foul: the call's kind and intent | CH chase down 1117, CH strike 982, CH chase away 2 | CH chase down 676, CH strike 406, CH chase away 6 | CH chase down 631, CH strike 363, CH chase away 6 | CH chase down 1180, CH strike 812, CH chase away 6 | CH strike 1437, CH chase down 581, CH chase away 33, CH chase up 14 | CH strike 550, CH chase down 443, CH chase away 24, CH chase up 3 | CH strike 515, CH chase down 436, CH chase away 28, CH chase up 4 | CH strike 1227, CH chase down 605, CH chase away 41, CH chase up 10 |
| G5. Calls finishing setup 3 (used) right after a fastball-kind foul: the call's kind and intent | CH strike 533, CH chase down 377 | CH strike 174, CH chase down 150 | CH strike 225, CH chase down 200 | CH strike 477, CH chase down 370, CH chase away 2 | CH strike 779, CH chase down 295, CH chase away 14, CH chase up 2 | CH strike 270, CH chase down 105, CH chase away 10, CH chase up 5 | CH strike 336, CH chase down 146, CH chase away 11, CH chase up 5 | CH strike 625, CH chase down 299, CH chase away 24, CH chase up 3 |
| G5. Calls finishing setup 3 (all) right after a fastball-kind foul: the call's kind and intent | CH strike 1515, CH chase down 1494, CH chase away 2 | CH chase down 826, CH strike 580, CH chase away 6 | CH chase down 831, CH strike 588, CH chase away 6 | CH chase down 1550, CH strike 1289, CH chase away 8 | CH strike 2216, CH chase down 876, CH chase away 47, CH chase up 16 | CH strike 820, CH chase down 548, CH chase away 34, CH chase up 8 | CH strike 851, CH chase down 582, CH chase away 39, CH chase up 9 | CH strike 1852, CH chase down 904, CH chase away 65, CH chase up 13 |
| G5. Calls finishing setup 3 (open) right after a fastball-kind whiff or foul: the call's kind and intent | CH chase down 1805, CH strike 1261, CH chase away 2 | CH chase down 711, CH strike 419, CH chase away 6 | CH chase down 947, CH strike 470, CH chase away 6 | CH chase down 1874, CH strike 1018, CH chase away 6 | CH strike 2037, CH chase down 835, CH chase away 44, CH chase up 22 | CH strike 579, CH chase down 459, CH chase away 24, CH chase up 3 | CH strike 708, CH chase down 580, CH chase away 36, CH chase up 9 | CH strike 1702, CH chase down 899, CH chase away 53, CH chase up 14 |
| G5. Calls finishing setup 3 (used) right after a fastball-kind whiff or foul: the call's kind and intent | CH strike 633, CH chase down 474, CH chase away 4 | CH strike 196, CH chase down 162 | CH strike 326, CH chase down 320 | CH strike 555, CH chase down 430, CH chase away 3 | CH strike 947, CH chase down 357, CH chase away 16, CH chase up 3 | CH strike 288, CH chase down 117, CH chase away 10, CH chase up 5 | CH strike 471, CH chase down 201, CH chase away 14, CH chase up 9 | CH strike 712, CH chase down 347, CH chase away 25, CH chase up 3 |
| G5. Calls finishing setup 3 (all) right after a fastball-kind whiff or foul: the call's kind and intent | CH chase down 2279, CH strike 1894, CH chase away 6 | CH chase down 873, CH strike 615, CH chase away 6 | CH chase down 1267, CH strike 796, CH chase away 6 | CH chase down 2304, CH strike 1573, CH chase away 9 | CH strike 2984, CH chase down 1192, CH chase away 60, CH chase up 25 | CH strike 867, CH chase down 576, CH chase away 34, CH chase up 8 | CH strike 1179, CH chase down 781, CH chase away 50, CH chase up 18 | CH strike 2414, CH chase down 1246, CH chase away 78, CH chase up 17 |
| G5. … the same calls (open, after a whiff): the missed group's pick | none 32, FB strike 270, FB chase down 236, FB chase up 110, FB chase away 86, SI strike 72, FC strike 66, SI chase down 42, FC chase up 41, CB chase down 4, CH chase down 4, SI chase away 2, FC chase away 1, SI chase up 1 | none 33, CH chase down 12, CH strike 3 | none 23, FB chase away 87, FB chase down 85, SI chase down 54, FB strike 53, FB chase up 27, CH chase down 23, FC chase up 19, FC strike 18, CH strike 16, SI strike 8, CB chase down 3, SI chase away 3, SL chase down 2, SL strike 2 | none 33, FB strike 259, FB chase down 214, FB chase up 106, FB chase away 75, SI chase down 51, FC strike 49, SI strike 47, FC chase up 34, CH chase down 10, CB chase down 6, CH strike 6, SI chase away 6, FC chase away 2, SL chase down 1, SL strike 1 | none 15, FB strike 328, FB chase up 212, SI strike 72, FB chase down 70, FC strike 55, FC chase up 40, FB chase away 30, SI chase down 20, SI chase up 18, CB chase down 2, CH strike 2, FC chase away 2, SI chase away 2, CB chase away 1, CB strike 1, CH chase down 1, FC chase down 1, SL strike 1 | none 39, CH chase down 5, CH strike 1 | none 28, FB chase away 56, FB chase up 45, FB strike 43, FB chase down 38, SI chase down 30, FC chase up 25, CH strike 21, CH chase down 18, SI strike 16, FC strike 15, SI chase away 7, SI chase up 3, CB chase down 2, CB chase away 1, CH chase away 1, SL strike 1 | none 9, FB strike 298, FB chase up 139, FB chase down 75, FC strike 57, SI strike 52, FB chase away 39, FC chase up 36, SI chase down 31, CH chase down 15, SI chase up 13, CB chase down 8, CH strike 4, FC chase away 4, CB strike 2, SL strike 2, SL chase down 1 |
| G5. … the same calls (used, after a whiff): the missed group's pick | none 38, CH chase down 66, CH strike 29, SI chase down 27, SI strike 16, FC chase up 13, FC strike 7, FB chase away 2, FB chase down 1, FB strike 1, SI chase away 1 | none 16, CH strike 11, CH chase down 7 | none 7, CH strike 55, CH chase down 43, SI chase down 40, FB chase down 17, FB chase away 15, FC chase up 10, FC strike 10, FB chase up 9, SI strike 9, FB strike 6 | none 21, CH chase down 48, CH strike 21, SI chase down 18, SI strike 14, FC chase up 8, FC strike 4, FB chase down 3, FB chase away 1, FB strike 1 | none 36, CH strike 37, FB chase down 33, CH chase down 27, FB strike 19, SI chase down 17, SI strike 17, FC strike 14, FB chase up 11, FC chase up 7, SI chase up 7, FB chase away 5, SI chase away 2, CH chase up 1 | none 15, CH strike 9, CH chase down 6 | none 12, CH strike 53, CH chase down 28, SI strike 20, FB strike 19, SI chase down 19, FB chase down 15, FB chase up 8, FC chase up 6, FB chase away 5, SI chase up 4, SI chase away 3, FC strike 2, CB chase down 1, CH chase up 1, SL strike 1 | none 38, CH strike 25, CH chase down 22, SI chase down 16, FB chase down 10, FB strike 7, FC strike 5, SI strike 4, FB chase up 3, FB chase away 2, SI chase away 2, FC chase up 1, SI chase up 1 |
| G5. … the same calls (all, after a whiff): the missed group's pick | none 70, FB strike 271, FB chase down 237, FB chase up 110, FB chase away 88, SI strike 88, FC strike 73, CH chase down 70, SI chase down 69, FC chase up 54, CH strike 29, CB chase down 4, SI chase away 3, FC chase away 1, SI chase up 1 | none 49, CH chase down 19, CH strike 14 | none 30, FB chase away 102, FB chase down 102, SI chase down 94, CH strike 71, CH chase down 66, FB strike 59, FB chase up 36, FC chase up 29, FC strike 28, SI strike 17, CB chase down 3, SI chase away 3, SL chase down 2, SL strike 2 | none 54, FB strike 260, FB chase down 217, FB chase up 106, FB chase away 76, SI chase down 69, SI strike 61, CH chase down 58, FC strike 53, FC chase up 42, CH strike 27, CB chase down 6, SI chase away 6, FC chase away 2, SL chase down 1, SL strike 1 | none 51, FB strike 347, FB chase up 223, FB chase down 103, SI strike 89, FC strike 69, FC chase up 47, CH strike 39, SI chase down 37, FB chase away 35, CH chase down 28, SI chase up 25, SI chase away 4, CB chase down 2, FC chase away 2, CB chase away 1, CB strike 1, CH chase up 1, FC chase down 1, SL strike 1 | none 54, CH chase down 11, CH strike 10 | none 40, CH strike 74, FB strike 62, FB chase away 61, FB chase down 53, FB chase up 53, SI chase down 49, CH chase down 46, SI strike 36, FC chase up 31, FC strike 17, SI chase away 10, SI chase up 7, CB chase down 3, SL strike 2, CB chase away 1, CH chase away 1, CH chase up 1 | none 47, FB strike 305, FB chase up 142, FB chase down 85, FC strike 62, SI strike 56, SI chase down 47, FB chase away 41, CH chase down 37, FC chase up 37, CH strike 29, SI chase up 14, CB chase down 8, FC chase away 4, CB strike 2, SI chase away 2, SL strike 2, SL chase down 1 |
| G5. … the same calls (open, after a foul): the missed group's pick | none 2070, CB chase down 10, CH chase down 9, SL strike 5, CH strike 4, SL chase down 2, CB strike 1 | none 1060, CH strike 20, CH chase down 8 | none 937, CH chase down 41, CH strike 15, SL strike 4, CB chase down 2, CB strike 1 | none 1910, CH chase down 51, CH strike 19, CB chase down 8, SL strike 7, CB strike 3 | none 2028, SL strike 14, CB chase down 6, CH chase down 6, CH strike 6, CB strike 2, SL chase down 2, CB chase away 1 | none 989, CH strike 27, CH chase down 4 | none 881, CH chase down 45, CH strike 35, CH chase away 8, CB chase down 3, CB strike 3, SL chase away 3, SL strike 3, CB chase away 2 | none 1794, CH chase down 35, CH strike 30, SL strike 15, CB chase down 4, CB strike 4, SL chase down 1 |
| G5. … the same calls (used, after a foul): the missed group's pick | none 695, CH strike 109, CH chase down 106 | none 277, CH strike 28, CH chase down 19 | none 267, CH strike 84, CH chase down 74 | none 650, CH chase down 104, CH strike 95 | none 811, CH strike 175, CH chase down 99, CH chase away 3, SL chase away 1, SL strike 1 | none 330, CH strike 38, CH chase down 21, CH chase away 1 | none 301, CH strike 117, CH chase down 74, CH chase away 4, CH chase up 1, SL strike 1 | none 734, CH strike 132, CH chase down 80, CH chase away 4, CH chase up 1 |
| G5. … the same calls (all, after a foul): the missed group's pick | none 2765, CH chase down 115, CH strike 113, CB chase down 10, SL strike 5, SL chase down 2, CB strike 1 | none 1337, CH strike 48, CH chase down 27 | none 1204, CH chase down 115, CH strike 99, SL strike 4, CB chase down 2, CB strike 1 | none 2560, CH chase down 155, CH strike 114, CB chase down 8, SL strike 7, CB strike 3 | none 2839, CH strike 181, CH chase down 105, SL strike 15, CB chase down 6, CH chase away 3, CB strike 2, SL chase down 2, CB chase away 1, SL chase away 1 | none 1319, CH strike 65, CH chase down 25, CH chase away 1 | none 1182, CH strike 152, CH chase down 119, CH chase away 12, SL strike 4, CB chase down 3, CB strike 3, SL chase away 3, CB chase away 2, CH chase up 1 | none 2528, CH strike 162, CH chase down 115, SL strike 15, CB chase down 4, CB strike 4, CH chase away 4, CH chase up 1, SL chase down 1 |
| G5. … the same calls (open, after a whiff or foul): the missed group's pick | none 2102, FB strike 270, FB chase down 236, FB chase up 110, FB chase away 86, SI strike 72, FC strike 66, SI chase down 42, FC chase up 41, CB chase down 14, CH chase down 13, SL strike 5, CH strike 4, SI chase away 2, SL chase down 2, CB strike 1, FC chase away 1, SI chase up 1 | none 1093, CH strike 23, CH chase down 20 | none 960, FB chase away 87, FB chase down 85, CH chase down 64, SI chase down 54, FB strike 53, CH strike 31, FB chase up 27, FC chase up 19, FC strike 18, SI strike 8, SL strike 6, CB chase down 5, SI chase away 3, SL chase down 2, CB strike 1 | none 1943, FB strike 259, FB chase down 214, FB chase up 106, FB chase away 75, CH chase down 61, SI chase down 51, FC strike 49, SI strike 47, FC chase up 34, CH strike 25, CB chase down 14, SL strike 8, SI chase away 6, CB strike 3, FC chase away 2, SL chase down 1 | none 2043, FB strike 328, FB chase up 212, SI strike 72, FB chase down 70, FC strike 55, FC chase up 40, FB chase away 30, SI chase down 20, SI chase up 18, SL strike 15, CB chase down 8, CH strike 8, CH chase down 7, CB strike 3, CB chase away 2, FC chase away 2, SI chase away 2, SL chase down 2, FC chase down 1 | none 1028, CH strike 28, CH chase down 9 | none 909, CH chase down 63, CH strike 56, FB chase away 56, FB chase up 45, FB strike 43, FB chase down 38, SI chase down 30, FC chase up 25, SI strike 16, FC strike 15, CH chase away 9, SI chase away 7, CB chase down 5, SL strike 4, CB chase away 3, CB strike 3, SI chase up 3, SL chase away 3 | none 1803, FB strike 298, FB chase up 139, FB chase down 75, FC strike 57, SI strike 52, CH chase down 50, FB chase away 39, FC chase up 36, CH strike 34, SI chase down 31, SL strike 17, SI chase up 13, CB chase down 12, CB strike 6, FC chase away 4, SL chase down 2 |
| G5. … the same calls (used, after a whiff or foul): the missed group's pick | none 733, CH chase down 172, CH strike 138, SI chase down 27, SI strike 16, FC chase up 13, FC strike 7, FB chase away 2, FB chase down 1, FB strike 1, SI chase away 1 | none 293, CH strike 39, CH chase down 26 | none 274, CH strike 139, CH chase down 117, SI chase down 40, FB chase down 17, FB chase away 15, FC chase up 10, FC strike 10, FB chase up 9, SI strike 9, FB strike 6 | none 671, CH chase down 152, CH strike 116, SI chase down 18, SI strike 14, FC chase up 8, FC strike 4, FB chase down 3, FB chase away 1, FB strike 1 | none 847, CH strike 212, CH chase down 126, FB chase down 33, FB strike 19, SI chase down 17, SI strike 17, FC strike 14, FB chase up 11, FC chase up 7, SI chase up 7, FB chase away 5, CH chase away 3, SI chase away 2, CH chase up 1, SL chase away 1, SL strike 1 | none 345, CH strike 47, CH chase down 27, CH chase away 1 | none 313, CH strike 170, CH chase down 102, SI strike 20, FB strike 19, SI chase down 19, FB chase down 15, FB chase up 8, FC chase up 6, FB chase away 5, CH chase away 4, SI chase up 4, SI chase away 3, CH chase up 2, FC strike 2, SL strike 2, CB chase down 1 | none 772, CH strike 157, CH chase down 102, SI chase down 16, FB chase down 10, FB strike 7, FC strike 5, CH chase away 4, SI strike 4, FB chase up 3, FB chase away 2, SI chase away 2, CH chase up 1, FC chase up 1, SI chase up 1 |
| G5. … the same calls (all, after a whiff or foul): the missed group's pick | none 2835, FB strike 271, FB chase down 237, CH chase down 185, CH strike 142, FB chase up 110, FB chase away 88, SI strike 88, FC strike 73, SI chase down 69, FC chase up 54, CB chase down 14, SL strike 5, SI chase away 3, SL chase down 2, CB strike 1, FC chase away 1, SI chase up 1 | none 1386, CH strike 62, CH chase down 46 | none 1234, CH chase down 181, CH strike 170, FB chase away 102, FB chase down 102, SI chase down 94, FB strike 59, FB chase up 36, FC chase up 29, FC strike 28, SI strike 17, SL strike 6, CB chase down 5, SI chase away 3, SL chase down 2, CB strike 1 | none 2614, FB strike 260, FB chase down 217, CH chase down 213, CH strike 141, FB chase up 106, FB chase away 76, SI chase down 69, SI strike 61, FC strike 53, FC chase up 42, CB chase down 14, SL strike 8, SI chase away 6, CB strike 3, FC chase away 2, SL chase down 1 | none 2890, FB strike 347, FB chase up 223, CH strike 220, CH chase down 133, FB chase down 103, SI strike 89, FC strike 69, FC chase up 47, SI chase down 37, FB chase away 35, SI chase up 25, SL strike 16, CB chase down 8, SI chase away 4, CB strike 3, CH chase away 3, CB chase away 2, FC chase away 2, SL chase down 2, CH chase up 1, FC chase down 1, SL chase away 1 | none 1373, CH strike 75, CH chase down 36, CH chase away 1 | none 1222, CH strike 226, CH chase down 165, FB strike 62, FB chase away 61, FB chase down 53, FB chase up 53, SI chase down 49, SI strike 36, FC chase up 31, FC strike 17, CH chase away 13, SI chase away 10, SI chase up 7, CB chase down 6, SL strike 6, CB chase away 3, CB strike 3, SL chase away 3, CH chase up 2 | none 2575, FB strike 305, CH strike 191, CH chase down 152, FB chase up 142, FB chase down 85, FC strike 62, SI strike 56, SI chase down 47, FB chase away 41, FC chase up 37, SL strike 17, SI chase up 14, CB chase down 12, CB strike 6, CH chase away 4, FC chase away 4, SI chase away 2, SL chase down 2, CH chase up 1 |
| G6. All pitches right after a fastball-kind whiff (whatever the call): the missed group's pick | none 498, FB strike 4421, FC strike 573, FB chase down 492, SI strike 434, FC chase up 255, FB chase up 217, SI chase down 215, FB chase away 113, CB chase down 81, SL chase down 79, CH chase down 70, SL strike 31, CH strike 29, CB strike 14, FC chase away 5, SI chase away 5, SI chase up 3 | none 485, FB strike 4137, FC strike 541, FB chase down 496, SI strike 492, FC chase up 263, SI chase down 233, FB chase up 217, FB chase away 113, SL chase down 44, CB chase down 33, SL strike 23, CH chase down 19, CH strike 14, CB strike 11, SI chase up 5, SI chase away 4 | none 416, FB strike 4229, FC strike 549, SI strike 494, FB chase down 476, FC chase up 261, SI chase down 226, FB chase up 217, SL chase down 138, FB chase away 114, CB chase down 94, CH strike 80, CH chase down 79, SL strike 53, CB strike 19, SI chase up 5, SI chase away 3 | none 478, FB strike 4021, FC strike 523, FB chase down 462, SI strike 434, FC chase up 234, FB chase up 199, SI chase down 195, FB chase away 99, SL chase down 85, CB chase down 79, CH chase down 58, SL strike 31, CH strike 27, CB strike 12, SI chase away 7, FC chase away 3, SI chase up 2 | none 487, FB strike 3796, FC strike 475, FB chase up 468, SI strike 434, FC chase up 253, FB chase down 214, SI chase down 118, FB chase away 100, SL chase down 59, SL strike 52, SI chase up 44, CB chase down 40, CH strike 40, CH chase down 28, CB strike 20, FC chase away 13, SI chase away 12, SL chase away 5, FC chase down 3, CB chase away 2, CH chase up 1 | none 460, FB strike 3717, FC strike 467, SI strike 467, FB chase up 456, FC chase up 238, FB chase down 213, FB chase away 135, SI chase down 126, SI chase up 47, SL strike 34, SL chase down 25, SI chase away 24, CB chase down 21, CB strike 18, CH chase down 11, CH strike 10, FC chase away 9, FC chase down 2 | none 415, FB strike 3760, SI strike 486, FC strike 473, FB chase up 445, FC chase up 236, FB chase down 222, FB chase away 136, SI chase down 129, SL strike 98, SL chase down 96, CH strike 79, CB chase down 77, CH chase down 56, CB strike 51, SI chase up 43, SI chase away 21, FC chase away 6, CB chase away 2, CH chase away 2, SL chase away 2, CH chase up 1, FC chase down 1 | none 387, FB strike 3562, FC strike 467, SI strike 425, FB chase up 389, FC chase up 220, FB chase down 193, SI chase down 118, FB chase away 102, SL chase down 70, SL strike 57, CB chase down 52, CH chase down 37, SI chase up 37, CH strike 29, CB strike 20, SI chase away 15, FC chase away 12, SL chase away 3, FC chase down 1 |
| G6. All pitches right after a fastball-kind foul (whatever the call): the missed group's pick | none 14954, SL chase down 129, CH chase down 115, CH strike 113, CB chase down 94, CB strike 85, SL strike 84 | none 14554, SL strike 88, SL chase down 85, CB strike 73, CB chase down 56, CH strike 48, CH chase down 27 | none 13799, CH strike 239, SL chase down 239, SL strike 230, CB strike 197, CB chase down 167, CH chase down 156 | none 13931, SL chase down 180, CH chase down 155, CH strike 116, CB chase down 111, SL strike 100, CB strike 85 | none 13170, CH strike 182, SL strike 138, SL chase down 115, CB strike 109, CH chase down 107, CB chase down 88, SL chase away 7, CB chase away 5, CH chase away 3 | none 12981, SL strike 92, CB strike 80, CH strike 65, SL chase down 54, CB chase down 37, CH chase down 25, CB chase away 2, CH chase away 1, SL chase away 1 | none 12149, CH strike 400, SL strike 340, CB strike 255, SL chase down 178, CH chase down 155, CB chase down 131, CH chase away 17, SL chase away 6, CB chase away 4, CH chase up 2, CB chase up 1 | none 12118, CH strike 167, SL strike 155, SL chase down 131, CB strike 124, CH chase down 118, CB chase down 90, CB chase away 4, CH chase away 4, SL chase away 3, CH chase up 1 |
| G6. All pitches right after a fastball-kind whiff or foul (whatever the call): the missed group's pick | none 15452, FB strike 4421, FC strike 573, FB chase down 492, SI strike 434, FC chase up 255, FB chase up 217, SI chase down 215, SL chase down 208, CH chase down 185, CB chase down 175, CH strike 142, SL strike 115, FB chase away 113, CB strike 99, FC chase away 5, SI chase away 5, SI chase up 3 | none 15039, FB strike 4137, FC strike 541, FB chase down 496, SI strike 492, FC chase up 263, SI chase down 233, FB chase up 217, SL chase down 129, FB chase away 113, SL strike 111, CB chase down 89, CB strike 84, CH strike 62, CH chase down 46, SI chase up 5, SI chase away 4 | none 14215, FB strike 4229, FC strike 549, SI strike 494, FB chase down 476, SL chase down 377, CH strike 319, SL strike 283, CB chase down 261, FC chase up 261, CH chase down 235, SI chase down 226, FB chase up 217, CB strike 216, FB chase away 114, SI chase up 5, SI chase away 3 | none 14409, FB strike 4021, FC strike 523, FB chase down 462, SI strike 434, SL chase down 265, FC chase up 234, CH chase down 213, FB chase up 199, SI chase down 195, CB chase down 190, CH strike 143, SL strike 131, FB chase away 99, CB strike 97, SI chase away 7, FC chase away 3, SI chase up 2 | none 13657, FB strike 3796, FC strike 475, FB chase up 468, SI strike 434, FC chase up 253, CH strike 222, FB chase down 214, SL strike 190, SL chase down 174, CH chase down 135, CB strike 129, CB chase down 128, SI chase down 118, FB chase away 100, SI chase up 44, FC chase away 13, SI chase away 12, SL chase away 12, CB chase away 7, CH chase away 3, FC chase down 3, CH chase up 1 | none 13441, FB strike 3717, FC strike 467, SI strike 467, FB chase up 456, FC chase up 238, FB chase down 213, FB chase away 135, SI chase down 126, SL strike 126, CB strike 98, SL chase down 79, CH strike 75, CB chase down 58, SI chase up 47, CH chase down 36, SI chase away 24, FC chase away 9, CB chase away 2, FC chase down 2, CH chase away 1, SL chase away 1 | none 12564, FB strike 3760, SI strike 486, CH strike 479, FC strike 473, FB chase up 445, SL strike 438, CB strike 306, SL chase down 274, FC chase up 236, FB chase down 222, CH chase down 211, CB chase down 208, FB chase away 136, SI chase down 129, SI chase up 43, SI chase away 21, CH chase away 19, SL chase away 8, CB chase away 6, FC chase away 6, CH chase up 3, CB chase up 1, FC chase down 1 | none 12505, FB strike 3562, FC strike 467, SI strike 425, FB chase up 389, FC chase up 220, SL strike 212, SL chase down 201, CH strike 196, FB chase down 193, CH chase down 155, CB strike 144, CB chase down 142, SI chase down 118, FB chase away 102, SI chase up 37, SI chase away 15, FC chase away 12, SL chase away 6, CB chase away 4, CH chase away 4, CH chase up 1, FC chase down 1 |
| G6. after a whiff: their calls: finishing setup 3 open / used / all (count) | 967 / 201 / 1168 | 48 / 34 / 82 | 423 / 221 / 644 | 900 / 139 / 1039 | 873 / 233 / 1106 | 45 / 30 / 75 | 350 / 197 / 547 | 785 / 136 / 921 |
| G6. after a foul: their calls: finishing setup 3 open / used / all (count) | 2101 / 910 / 3011 | 1088 / 324 / 1412 | 1000 / 425 / 1425 | 1998 / 849 / 2847 | 2065 / 1090 / 3155 | 1020 / 390 / 1410 | 983 / 498 / 1481 | 1883 / 951 / 2834 |
| G6. after a whiff or foul: their calls: finishing setup 3 open / used / all (count) | 3068 / 1111 / 4179 | 1136 / 358 / 1494 | 1423 / 646 / 2069 | 2898 / 988 / 3886 | 2938 / 1323 / 4261 | 1065 / 420 / 1485 | 1333 / 695 / 2028 | 2668 / 1087 / 3755 |

ok on the off path, calls drawn among missed whose missed_pick equals the call: 91789 of 91789; open plus used equals all, and G3's three parts add up to G2, in every column; G4's whiff and foul parts add up
