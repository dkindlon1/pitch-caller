# V1.4 job 10e: read-through with at-bat logs, full-game predictability, filter on / off (measuring only)

These numbers are for the engine **before** job 10d's fixes and the bundle **before** the refit: engine
`engine_v14 job9c (contract rev 16)`, file `f36b650d03bf`; bundle `bf8e56d92e10`. Measuring only: nothing was changed
and nothing is judged. Started from HEAD `63ca679fec126ac447d19ed6ead5c950b981508c`. The engine, bundle, test and
contract hashes are the ones the prompt gave for planning time. Label of this run: `pre10d_prerefit`.

Words used below. **`on`** = the engine as it is (setups narrow the draw among close calls: the filter). **`off`** =
setups no longer narrow the draw; the missed-pitch group still does. **`none`** = nothing narrows the draw (a reference
column only, not an option). **World P** = every at-bat in one plain situation. **World R** = every at-bat starts in a
real HS 2022 / 2023 situation. Each cell below reads "World P / World R".

## 1. The answer

Every number is from `v14/job10e/pre10d_prerefit/tables.md` (line given) unless another file is named.

| | Filter on (P / R) | Filter off (P / R) | Line |
|---|---|---|---|
| 3-2: the pool is one pitch kind | 93.8% / 91.2% | 86.5% / 86.0% | 163 |
| 3-2: the pool is one call (no draw at all) | 82.8% / 77.0% | 75.0% / 71.1% | 162 |
| Drew's guesser as a scout (knows the count and the last pitch): right | 77.8% / 73.1% | 75.4% / 72.8% | 29 |
| Drew's guesser learning in the game: right | 75.4% / 68.6% | 72.5% / 67.9% | 36 |
| All calls: the pool is one kind | 89.5% / 87.6% | 66.4% / 63.9% | 110 |
| All calls: mean largest kind chance | 0.968 / 0.960 | 0.885 / 0.866 | 113 |

- **Calls the filter changes, same state and same seed:** pitch or intent differs in 29,983 of 182,120 calls (16.5%)
  in World P and 36,622 of 184,362 (19.9%) in World R; the kind differs in 29,108 (16.0%) and 34,200 (18.6%)
  (lines 188-189).
- **Read-through** (`v14/READTHROUGH_job10e.md`, lines 45, 61, 70): 3 of the 42 rows differ from job 9c's call now
  that they have an at-bat log (rows 13, 15, 31). 9 rows differ with the filter off (rows 15, 31, 33, 34, 35, 36, 39,
  40, 41). Rows 31 and 32 show a walk option.
- **The at-bat check** (`v14/job10e/pre10d_prerefit/atbats.md`, line 15) moves the other way: guessing the most
  common next kind is right 70.4% with the filter on and 75.6% with it off. That check starts at pitch 2 of an
  at-bat. Table F splits the scout's score the same way: on the first pitch of an at-bat he is right 81.8% / 78.3%
  with the filter on and 62.9% / 59.9% with it off; from pitch 2 onward Drew's guesser is right 76.3% / 71.2% with
  it on and 79.9% / 77.3% with it off (tables.md lines 231-232).

## 2. Filter on and off, side by side

The `none` columns are a reference only. Tables A to F are copied from `v14/job10e/pre10d_prerefit/tables.md`.

### A. The guesser

#### A1. The scout's table: guess share (one table per pitcher, built from all his pitches in that world and variant; pitchers pooled)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Keyed by nothing (= how often he throws his most common kind) | 65.8% | 61.8% | 62.2% | 61.5% | 58.5% | 58.1% |
| Keyed by the count | 75.1% | 68.4% | 71.9% | 69.8% | 65.6% | 68.5% |
| Keyed by the last pitch | 71.3% | 70.9% | 67.2% | 68.2% | 69.8% | 64.4% |
| Keyed by the count and the last pitch (Drew's guesser, as a scout) | 77.8% | 75.4% | 74.9% | 73.1% | 72.8% | 71.0% |
| Pitches scored | 182120 | 184917 | 184100 | 184362 | 187129 | 186250 |

#### A2. The in-game learner: guess share (knows only this game so far)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Guess share | 75.4% | 72.5% | 73.0% | 68.6% | 67.9% | 67.1% |
| Pitches guessed | 180320 | 183117 | 182300 | 182562 | 185329 | 184450 |
| First pitches of a game, left out | 1800 | 1800 | 1800 | 1800 | 1800 | 1800 |

#### A3. Both, by time through the order (the scout's tables are the same ones as in A1; only the scoring is split)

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

#### A4. Both, for the two halves of the games (even game numbers, odd game numbers; the scout's table is rebuilt from that half's games only)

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

#### A5. The earlier check's own four lines (the copied `measure()`, one call per column, all nine pitchers' at-bats together)

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Pitches (per at-bat) | 182120 (3.75) | 184917 (3.80) | 184100 (3.79) | 184362 (3.79) | 187129 (3.85) | 186250 (3.83) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 36.1% of 73928 | 27.7% of 61201 | 34.0% of 63253 | 43.3% of 67022 | 30.8% of 56000 | 39.3% of 57642 |
| At-bats with four pitches in a row alternating fastball / off-speed | 6.6% | 3.6% | 4.5% | 7.7% | 3.8% | 5.0% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 67.1% | 73.6% | 67.1% | 63.5% | 73.1% | 64.4% |
| Same, at-bat pitch 1 → pitch 2 only | 74.0% | 71.6% | 66.3% | 66.4% | 68.9% | 61.7% |

#### A6. By pitcher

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

### B. Pool concentration (over all pitches)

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

#### B2. By count: share of calls whose pool is one kind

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

#### B3. By count: share of the pitcher's most common kind at that count (the scout's table keyed by the count, that count only; pitchers pooled)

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

### C. 3-2

| | World P `on` | World P `off` | World P `none` (reference) | World R `on` | World R `off` | World R `none` (reference) |
|---|---|---|---|---|---|---|
| Calls at 3-2 | 9353 | 9553 | 9663 | 9481 | 9822 | 9885 |
| Pool is one call (one pitch, one intent: no draw at all) | 82.8% | 75.0% | 66.8% | 77.0% | 71.1% | 61.2% |
| Pool is one pitch kind (only one pitch type can come out) | 93.8% | 86.5% | 77.7% | 91.2% | 86.0% | 75.1% |
| Close list is one kind (sure even before any narrowing) | 76.0% | 75.4% | 77.7% | 74.0% | 73.8% | 75.1% |
| Mean largest kind chance | 0.981 | 0.957 | 0.928 | 0.973 | 0.955 | 0.920 |
| Scout's guess share at 3-2 (most common 3-2 kind, per pitcher, pooled) | 65.0% | 65.4% | 65.8% | 65.4% | 66.9% | 68.7% |
| Kind mix at 3-2 | FB 20.6%, SI 1.0%, FC 1.0%, SL 23.6%, CB 12.3%, CH 41.5% | FB 16.5%, SI 1.1%, FC 0.9%, SL 26.7%, CB 13.3%, CH 41.4% | FB 14.5%, SI 0.8%, FC 0.8%, SL 26.1%, CB 13.1%, CH 44.6% | FB 15.0%, SI 0.9%, FC 0.9%, SL 24.7%, CB 14.6%, CH 43.7% | FB 12.7%, SI 1.0%, FC 0.7%, SL 27.6%, CB 15.9%, CH 42.1% | FB 10.1%, SI 0.8%, FC 0.7%, SL 27.0%, CB 16.5%, CH 44.8% |

#### C2. 3-2 by pitcher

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

### D. What the filter changes, same state, same seed (the paired calls on the `on` path)

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| Calls on the `on` path | 182120 | 182120 | 184362 | 184362 |
| Different pitch or intent: count (share) | 29983 (16.5%) | 41505 (22.8%) | 36622 (19.9%) | 52052 (28.2%) |
| Different kind: count (share) | 29108 (16.0%) | 39962 (21.9%) | 34200 (18.6%) | 47860 (26.0%) |
| `on` call narrowed by `finishes`: calls; different pitch or intent; different kind | 16942; 12132 (71.6%); 11763 (69.4%) | 16942; 10875 (64.2%); 10446 (61.7%) | 20401; 15256 (74.8%); 14762 (72.4%) | 20401; 13798 (67.6%); 13122 (64.3%) |
| `on` call narrowed by `missed`: calls; different pitch or intent; different kind | 26342; 0 (0.0%); 0 (0.0%) | 26342; 12782 (48.5%); 12174 (46.2%) | 31902; 0 (0.0%); 0 (0.0%) | 31902; 16891 (52.9%); 15302 (48.0%) |
| `on` call narrowed by `starts`: calls; different pitch or intent; different kind | 39811; 17848 (44.8%); 17342 (43.6%) | 39811; 17848 (44.8%); 17342 (43.6%) | 39790; 21363 (53.7%); 19436 (48.8%) | 39790; 21363 (53.7%); 19436 (48.8%) |
| `on` call not narrowed: calls; different pitch or intent; different kind | 99025; 3 (0.0%); 3 (0.0%) | 99025; 0 (0.0%); 0 (0.0%) | 92269; 3 (0.0%); 2 (0.0%) | 92269; 0 (0.0%); 0 (0.0%) |

#### D2. Where the kind differs: the kinds of the `on` calls (taken away) against the kinds of the other variant's calls (put in), number of calls

| | World P `off` against `on` | World P `none` against `on` (reference) | World R `off` against `on` | World R `none` against `on` (reference) |
|---|---|---|---|---|
| FB | taken away 13313; put in 5318 | taken away 16431; put in 7371 | taken away 15875; put in 6937 | taken away 19621; put in 9688 |
| SI | taken away 3237; put in 780 | taken away 3930; put in 1595 | taken away 3135; put in 730 | taken away 3785; put in 1607 |
| FC | taken away 3024; put in 991 | taken away 3638; put in 1620 | taken away 3108; put in 1017 | taken away 3700; put in 1597 |
| SL | taken away 837; put in 6964 | taken away 2118; put in 9126 | taken away 1338; put in 8247 | taken away 2887; put in 10763 |
| CB | taken away 1280; put in 4543 | taken away 2366; put in 6776 | taken away 1819; put in 5806 | taken away 3235; put in 9272 |
| CH | taken away 7417; put in 10512 | taken away 11479; put in 13474 | taken away 8925; put in 11463 | taken away 14632; put in 14933 |
| All | 29108 calls | 39962 calls | 34200 calls | 47860 calls |

### E. General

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

### F. The scout's guess share, first pitch of an at-bat against pitch 2 onward (added after review; the scout's tables are the same ones as in A1; only the scoring is split)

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

### The earlier at-bat check, three variants (`v14/job10e/pre10d_prerefit/atbats.md`)

2,000 at-bats, each with a different random pitcher (job 9c's check with only the list of engines changed).

| | `on` (the engine as it is) | `off` (setups do not narrow the draw) | `none` (nothing narrows; reference) |
|---|---|---|---|
| Pitches (per at-bat) | 7416 (3.71) | 7440 (3.72) | 7434 (3.72) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 20.7% of 2758 | 14.5% of 2759 | 17.0% of 2728 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.9% | 2.2% | 2.7% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 70.4% | 75.6% | 73.2% |
| Same, at-bat pitch 1 → pitch 2 only | 66.4% | 72.3% | 71.2% |

## 3. How each thing was measured

- **A pitch** (`v14/job10e/lib.js`, `throwPitch`): the engine makes its call; the outcome is drawn from the engine's own
  six chances for the called pitch (`explain(...).chances`); the pitch goes into the game log with its aim and result.
  This is job 9b's definition (`v14/job9c/predictability.js:42-56`).
- **A game** (`v14/job10e/games.js`): one pitcher, 27 at-bats in order, nine hitters each seen three times, from an
  empty game log. No coach choices, no shake-offs. Seed of pitch j of at-bat a of game g:
  30000000 + 10000 g + 100 a + j, the same for every pitcher, world and variant.
- **The two worlds, and why there are two.** Drew's words do not say how runners, outs, score and innings move, and
  V1.4 has no model of what a ball in play becomes. So the games are run both ways and neither is "the" answer.
  - World P: every at-bat is nobody on, nobody out, 3rd inning, tie, our home game. Two lineups (nine right-handed
    hitters, nine left-handed), 100 games per pitcher per lineup: 1,800 games.
  - World R: at-bat a starts in the real situation of plate appearance a of a real game shell (inning, home or away,
    outs, runners, score, the hitter's side and lineup spot). What happens in our at-bat does not change the next
    situation. 200 shells per pitcher: 1,800 games. No shell was refused by the engine.
- **World R reads HS 2022 and 2023 plate-appearance starts only; nothing else in this job reads HS data.** It reads
  no pitch and no result, and writes no game id and no player id. The loader's line (`python -m v14.job10e.shells`):

  ```
  SEASON ASSERTION (job10e shells): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
  rows by season: {2022: 253801, 2023: 256653}
  sides: 17910; sides that qualify as a shell: 1006; written: 300
  ```
- **The three variants.** The engine has no switch for the filter, so `off` and `none` are edits of the engine's
  source text in memory (`v14/job10e/lib.js`, `loadEngine`), the method test 20 uses
  (`app/engine_v14_test.js:1138-1143`). No file is changed. The three lines, `app/engine_v14.js:1137-1139`:

  ```
  L1:  if (fin.length) { among = 'finishes'; pool = fin; }
  L2:  else if (mis.length) { among = 'missed'; pool = mis; }
  L3:  else if (sta.length) { among = 'starts'; pool = sta; }
  ```

  | Variant | Edit | In plain words |
  |---|---|---|
  | `on` | none | The engine as it is. |
  | `off` | L1 -> empty; L2 -> `if (mis.length) { among = 'missed'; pool = mis; }`; L3 -> empty | Setups no longer narrow the draw. The missed-pitch group still does. This is "filter off". |
  | `none` | L1, L2, L3 -> empty | Nothing narrows the draw. A reference column only. |

  Nothing else differs: the close list, the weights, every value, the setups' chance changes and starting weight, the
  spots and the labels come from the same code (self-check 3 below).
- **The guessers** (`v14/job10e/tables.js`). "Last pitch" = the kind of the previous pitch in the same at-bat; `start`
  for the first pitch of an at-bat.
  - The scout's table: for one pitcher, all his pitches in that world and variant are grouped by a key; the guess in
    a group is its most common kind; the share is right guesses over all pitches, pitchers pooled. Four keys:
    nothing, the count, the last pitch, the count and the last pitch (Drew's guesser).
  - The in-game learner: before each pitch, the guess is the most common kind among this pitcher's earlier pitches in
    this game with the same count and last pitch; if none, the same count; if none, all earlier pitches. The first
    pitch of a game is left out (1,800 per column).
  - **The two are not the same measure as the earlier check.** The scout's table counts the first pitch of each
    at-bat (last pitch `start`). The earlier check's guess share (the copied `measure()`, table A5 and the at-bat
    check) counts pairs of consecutive pitches only, so it starts at pitch 2 of each at-bat, and it is one table for
    all the pitchers together.
  - Table F (added after review, from the same part files; no game was run again): the scout's tables are the very
    ones of table A1 (one per pitcher, built from all his pitches in that world and variant, all four keys, the same
    tie-break: first in the arsenal). Only the scoring is split in two: "first pitch of an at-bat" = the pitches with
    at-bat pitch number 1 (count 0-0, last pitch `start`); "pitch 2 onward" = all the others. Right guesses over
    pitches in each part, pitchers pooled. The two parts add up to table A1's row. For the three keys that use the
    count or the last pitch, the first-pitch guess is the pitcher's most common first-pitch kind, so those three
    rows are equal, and equal to table B3's 0-0 row.
- **Pool concentration** (`v14/job10e/lib.js`, `poolStats`): the close list is `draw.close`; the pool is the group the
  draw was made among; a call's draw chance is its weight over the pool's total weight; a kind's chance is the sum
  over the pool's calls of that kind. "Narrowed" = the pool is smaller than the close list.
- **3-2**: three plain readings side by side: the pool is one call; the pool is one pitch kind; the close list is one
  kind even before any narrowing.
- **One note.** A pitch's outcome is drawn with `seed + 7`, so pitch j's outcome uses the same random number as the
  call draw of pitch j + 7 in the same at-bat. This comes from job 9b and only matters in at-bats of eight or more
  pitches.
- **The read-through** (`v14/job10e/cases10e.js`, `v14/job10e/readthrough.js`): job 9c's 42 rows, seed 20261205. Each
  row's words describe the state before the made at-bat (for example row 28's "Nothing thrown yet").

### Choices the loop made, not Drew

1. The 28 made at-bat logs in the read-through are engine-made. Each row also shows job 9c's call for the same row,
   so Drew sees both. Drew can ask for hand-written logs instead.
2. The in-game learner's back-off order (count and last pitch, then count, then all earlier pitches) and its
   tie-break (first in the arsenal; the scout's table uses the same tie-break).
3. The sample sizes (100 games per pitcher per lineup, 200 shells, 2,000 at-bats) and the seed formula.
4. What counts as a real game shell: a side whose first 27 plate appearances are a clean nine-man lineup three times
   through, with inning, outs, runners, score and batting side all present.
5. The pitchers: the nine arsenals of the read-through, each with its own row's grades, all right-handed.
6. Hitters and on-deck hitters carry no grades, and World P uses one fixed default situation for every at-bat.
7. Row 15: the hitter's earlier whiff is moved to the front of the log, which changes that row's input against job 9c.
8. A made at-bat is the first seeded try that reaches the row's count, with a stop (a PARK) at 5,000 tries. The
   largest try number used was 10.
9. The scout's table is built from the same pitches it is scored on, and in World P it pools the right-handed and the
   left-handed lineups.
10. "Last pitch" is read as the previous pitch in the same at-bat, with `start` for pitch 1.
11. "Filter off" keeps the missed-pitch group, which then also decides in the places where a finish used to decide.
12. The `none` column (nothing narrows the draw) is shown as a reference only; it is not an option in the filter
    question.
13. The games are run in two worlds, P (plain) and R (real situations), reported side by side, because Drew's words
    do not say how the situation moves.

Four wording points settled at the last prompt check, also the loop's:

14. Table A4 (halves): the scout's table is rebuilt from that half's games only; all four keys; no time-through split
    inside the halves.
15. Table A5 (the copied `measure()`): one call per column, all nine pitchers' at-bats in that world and variant
    together.
16. Table D2 (kind mix): reported for `off` against `on`, and the same for `none` against `on`.
17. The read-through's top paragraph says that each row's words describe the state before the made at-bat.

## 4. What this does not cover

- Pitchers with four or more pitches, and left-handed pitchers: the nine read-through arsenals have neither.
- Coach choices and shake-offs: there are none in the games.
- In World P the situation never changes. In World R our simulated at-bat does not change the next situation.
- World R's shells come only from the sides with a clean nine-man lineup for 27 plate appearances: 1,006 of 17,910
  sides qualify; the first 300 by hash order were written and the first 200 used.
- Hitters have no grades, no taps and no history.
- Read-through rows 4 and 6 ("fastball landing", words: "Fastball 10 of 12 for strikes today"): the made at-bat adds
  three fastball balls (and one called strike in row 6), so the engine sees 10 of 15 in row 4 and 11 of 16 in row 6.
  Those rows test their title less strongly than their words say. Rows 5 and 7 change the same way (fastball 3 of 10
  becomes 3 of 12), and their other records move too: row 5's slider goes from 8 of 9 to 8 of 10; row 7's slider goes
  from 8 of 9 to 9 of 10, and its changeup is 2 of 5 after one changeup ball in the made at-bat (row 7's words give
  no changeup record) (`v14/READTHROUGH_job10e.md` lines 131-134 and 159-162). In every row the "Landing today"
  line shows the record the engine sees. The read-through says this at its top (lines 26-35); its note compares the
  fastball record only and says so.

## 5. Proof

Guard (`python tests_guard_2026.py`), run first:

```
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

Engine tests (`node app/engine_v14_test.js | tail -n 3`), run before anything was measured:

```
     38 REPORT 16905 calls: draw among finishers 329, missed pitch 11407, starters 618, all 4551; spot sources null 8501, coach 3042, door 947, pro data 4146, setup 269
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 329, missed 11407, starts 618, all 4551)
ALL TESTS PASSED
```

Engine and bundle (`E.CODE_VERSION`, `B.hash`): `engine_v14 job9c (contract rev 16) bf8e56d92e1004a571f347a5802867fef240bae8a633b37489955d977f5aa715`

Self-checks (`v14/job10e/pre10d_prerefit/selfcheck.txt`; checks 1-4, then 5, 6 and 7, run in that order after the scripts were final):

```
ok   1 the three filter lines are each found exactly once, and the two edited engines load (found L1 1, L2 1, L3 1; edited engines loaded 2 of 2)
ok   2 filter on = the unmodified engine (2042 of 2042 whole results identical as JSON: 42 of 42 read-through rows, 2000 of 2000 generated situations)
ok   3 filter off does exactly what step 2 says (variant off) (of 2042: draw.close, draw.u, values and walk_option identical to on in 2042; pick equals the pick worked out outside the engine in 2042; draw.among as expected in 2042; picks that differ from on: 44 (a count, not judged))
ok   3 filter none does exactly what step 2 says (variant none) (of 2042: draw.close, draw.u, values and walk_option identical to on in 2042; pick equals the pick worked out outside the engine in 2042; draw.among as expected in 2042; picks that differ from on: 185 (a count, not judged))
ok   4 same seed, same result (tasks 0 and 1 of games.js run twice) (part_000.jsonl cde201e4540e1e31 / cde201e4540e1e31 same; part_001.jsonl 2c2374708fa8175c / 2c2374708fa8175c same)
ok   5 serial equals parallel (every 10th task) (11 of 11 part files have the same sha256; see serial_vs_parallel.txt)
ok   6 the at-bat check's on column reproduces job 9c (on column: 7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%; job 9c: 7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%)
ok   7 read-through logs add up (42 rows, 38 with an at-bat log (4 at 0-0 with none): replay reaches the row's count in 38; no "don't add up to the count" note in 38)
```

Serial against parallel (`v14/job10e/pre10d_prerefit/serial_vs_parallel.txt`):

```
Serial run of every 10th task of games.js against the same task's part file from the full parallel run (sha256).
part_000.jsonl  serial cde201e4540e1e31c2ac310e208cca7e40aca1f6d93ff40011e9141de5d06eb1  parallel cde201e4540e1e31c2ac310e208cca7e40aca1f6d93ff40011e9141de5d06eb1  same
part_010.jsonl  serial 0bbab7f59d46e8d165f0b32794722d0de63efdbcfc07a84a61bb779d44df97b7  parallel 0bbab7f59d46e8d165f0b32794722d0de63efdbcfc07a84a61bb779d44df97b7  same
part_020.jsonl  serial e9e2fc1876a12b33304b9839b8c63461a0003fb61e08266f37dfa304bc64e808  parallel e9e2fc1876a12b33304b9839b8c63461a0003fb61e08266f37dfa304bc64e808  same
part_030.jsonl  serial b80251266cff3b4bc4e79370a349aeadb636e2d2217ce9b0d263bdcd6fb01ccc  parallel b80251266cff3b4bc4e79370a349aeadb636e2d2217ce9b0d263bdcd6fb01ccc  same
part_040.jsonl  serial 424da6ca58458e5f69b356d8c1eb1242a4ced6283b0a4fc40c5d840b416115a8  parallel 424da6ca58458e5f69b356d8c1eb1242a4ced6283b0a4fc40c5d840b416115a8  same
part_050.jsonl  serial 776a1f048b4d58e1ba61d696163940246147d904274879236a43ecae55d23904  parallel 776a1f048b4d58e1ba61d696163940246147d904274879236a43ecae55d23904  same
part_060.jsonl  serial 47b62a5a1ce33d3afeb274ebaa4bf577b832d117d25c9827025ce92aa877aa27  parallel 47b62a5a1ce33d3afeb274ebaa4bf577b832d117d25c9827025ce92aa877aa27  same
part_070.jsonl  serial 0ff50387cd717afc5b8c749e0bd0cf5d8a6f1d7dbadf67577a9c1fd2490769cb  parallel 0ff50387cd717afc5b8c749e0bd0cf5d8a6f1d7dbadf67577a9c1fd2490769cb  same
part_080.jsonl  serial f494a4fe29cbe7f5d90b285ea53a3cc7d1753f59fb1f529c1dbc0157b157591e  parallel f494a4fe29cbe7f5d90b285ea53a3cc7d1753f59fb1f529c1dbc0157b157591e  same
part_090.jsonl  serial d0fae3fe0f3a17d6fe6fc2e712965eb4e5cd660f3ab6c89c7b8f76d5953047f6  parallel d0fae3fe0f3a17d6fe6fc2e712965eb4e5cd660f3ab6c89c7b8f76d5953047f6  same
part_100.jsonl  serial 629ff4dd7c9a1bb939b9b86463504da96b6a5b5b952b42e3ae7bf57e75c959d1  parallel 629ff4dd7c9a1bb939b9b86463504da96b6a5b5b952b42e3ae7bf57e75c959d1  same
11 of 11 equal
serial run of 11 tasks: 129 s
```

The full parallel run: `parallel run of 108 tasks on 22 workers: 74 s`; `World R: 200 shells accepted, 0 skipped before the 200th`.

Hashes before (`hashes_before.txt`):

```
f36b650d03bf2d550ad2bd276fceddbb4ce400721193d38b225fa4086660712e *app/engine_v14.js
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
3f404d4d4e11e04f22aec1703ce28cde3137d0a3807ec85647c3ab663e76acec *app/engine_v14_test.js
faa8be7336654fefd465c5306acfa4de090df44d2488a9e4543eab5c412ca645 *app/engine_v14_bench.html
83461200dd9cb8a0200877d0daa6d140396cd37d607dde2c32306c064625b75e *docs/SPEC_v14_output_contract.md
6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 *app/engine.js
```

Hashes after (`hashes_after.txt`), then `diff hashes_before.txt hashes_after.txt && echo SAME`:

```
f36b650d03bf2d550ad2bd276fceddbb4ce400721193d38b225fa4086660712e *app/engine_v14.js
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
3f404d4d4e11e04f22aec1703ce28cde3137d0a3807ec85647c3ab663e76acec *app/engine_v14_test.js
faa8be7336654fefd465c5306acfa4de090df44d2488a9e4543eab5c412ca645 *app/engine_v14_bench.html
83461200dd9cb8a0200877d0daa6d140396cd37d607dde2c32306c064625b75e *docs/SPEC_v14_output_contract.md
6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 *app/engine.js
SAME
```

`git diff --stat HEAD -- app docs/SPEC_v14_output_contract.md v14/bundle v14/job6 v14/job9 v14/job9b v14/job9c v14/READTHROUGH_job9c.md v14/READTHROUGH_job6.md` printed nothing (0 bytes).

## 6. Anything not done exactly as written, and readings taken

- **Order of two steps.** Self-check 5 (about two minutes) ran in the background while `tables.js` and `atbats.js`
  ran. The prompt says each check prints `ok` before going on. It printed `ok`, and no table depends on it. After the
  scripts were final, all seven checks were run again in order; that second run is the `selfcheck.txt` pasted above.
- **Two small fixes to my own read-through script after its first run** (no number changed): the landing-today line
  no longer adds "(counted as HS kind Change-Up)" to a pitch named Changeup, and the table of rows that differ from
  job 9c now also names the group the new call was drawn among. The read-through and self-check 7 were run again
  after them.
- **The job 9c line in each row.** The prompt gives the words "job 9c, no at-bat log: …". Those words are used for
  the 28 rows with a made log. Rows 33-42 say "job 9c, the same at-bat log" and the four 0-0 rows say "job 9c, the
  same first pitch", because for those rows job 9c's input was the same.
- **Part files** are one header line and one line per pitch (a list in the fixed column order the header names), not
  one JSON object. `shells_skipped` is in the header line of every World R part file.
- **`v14/job10e/__init__.py`** (empty) was added so `python -m v14.job10e.shells` runs the way job 10a's does.
- Readings taken: "by group" in table B means split by the group the draw was made among; table D's split uses the
  `on` call's group when that call was narrowed, else "not narrowed"; in World P a game's half is the game number's
  (even or odd) in both lineups.

## 7. For Drew to look at

Plain facts. Nothing here says whether a number fits an idea or not.

**Next to the idea "not predictable":**

- A guesser who knows the count and the last pitch is right 77.8% (P) and 73.1% (R) with the filter on, and 75.4%
  and 72.8% with it off. Guessing his most common kind every time, with no other knowledge, is right 65.8% / 61.5%
  (on) and 61.8% / 58.5% (off) (tables.md lines 26 and 29).
- At 3-2 only one pitch kind can come out in 93.8% / 91.2% of calls (on) and 86.5% / 86.0% (off). The close list is
  already one kind, before any narrowing, in 76.0% / 74.0% (on) (lines 163-164). A scout guessing each pitcher's most
  common 3-2 kind is right 65.0% / 65.4% (on) (line 166).
- Pitcher 5 (fastball strike grade 3, slider 6 / 9) is guessed right by the scout's table 94.7% to 97.4% of the time
  in the four columns, and at 3-2 he throws the slider in 99.2% to 100% of calls (lines 96, 177).
- The first pitch of an at-bat (0-0): with the filter on, the pool is one kind in 90.8% / 89.9% of calls and the
  scout is right 81.8% / 78.3%; with it off, 45.0% / 44.0% and 62.9% / 59.9% (lines 127, 144).

**Next to the idea "setups as the way to pick among close calls":**

- With the filter on, the pool the draw is made among is one kind in 89.5% / 87.6% of calls; off, 66.4% / 63.9%;
  with nothing narrowing, 48.8% / 43.7% (line 110). The narrowing turns a close list of two or more kinds into one
  kind in 41.8% / 45.8% of calls (on) and 18.5% / 20.9% (off) (line 118).
- The filter changes the pitch or intent in 16.5% / 19.9% of calls. Where the kind changes when the filter is
  switched off, fastball kinds (FB, SI, FC) go out 19,574 times and come in 7,089 times in World P, and sliders,
  curveballs and changeups come in more often than they go out (lines 199-204). The share of fastballs is 52.8% / 47.0%
  with the filter on and 43.6% / 39.0% with it off (line 215).
- **Two measures move in opposite directions, and the reason is the first pitch of an at-bat.** Over all pitches,
  Drew's guesser (count and last pitch) is right less often with the filter off (77.8% -> 75.4% in P, 73.1% -> 72.8%
  in R; line 29). The earlier check's guess share is right more often with the filter off: 67.1% -> 73.6% in P,
  63.5% -> 73.1% in R (line 85), and 70.4% -> 75.6% in the 2,000-at-bat check (atbats.md line 15).
  - The reason is not "knowing the count or not". Over all pitches the scout keyed by the last pitch alone hardly
    moves: 71.3% -> 70.9% in P, 68.2% -> 69.8% in R (line 28).
  - The earlier check counts pairs of pitches, so it leaves out the first pitch of every at-bat: 48,600 pitches in
    each column, 26.0% to 26.7% of all pitches (lines 233, 235). It also pools the pitchers.
  - First pitch of an at-bat (table F, line 231): the scout is right 81.8% / 78.3% with the filter on and 62.9% /
    59.9% with it off. That is 18.9 / 18.4 points more often with the filter on.
  - Pitch 2 onward, Drew's guesser (line 232): 76.3% / 71.2% with the filter on, 79.9% / 77.3% with it off. That is
    3.6 / 6.1 points more often with the filter off.
  - Pitch 2 onward, keyed by the last pitch alone (line 230): 67.5% / 64.7% on, 73.7% / 73.3% off.
  - Pitch 2 onward, keyed by the count alone (line 228): 72.7% / 66.7% on, 70.4% / 67.6% off (World P goes the other
    way here).
  - So: with the filter on, the pitcher is much easier to guess on the first pitch of an at-bat. From pitch 2 onward
    a guesser who uses the last pitch is right more often with the filter off, and that holds for Drew's own guesser.
    Over all pitches the two add up to the small drop in line 29.
  - Off-speed right after a fastball is 36.1% / 43.3% (on) and 27.7% / 30.8% (off) (line 83).
- **It changes through the game.** With the filter on, Drew's guesser as a scout is right 79.2%, 77.9%, 76.3% the
  first, second and third time through (World P). With it off: 73.6%, 75.5%, 77.2%. The in-game learner: on 75.1%,
  75.4%, 75.6%; off 67.7%, 73.2%, 76.3% (lines 53-58). So by the third time through, filter off is guessed right at
  least as often as filter on in both worlds.
- **The missed-pitch group does more of the narrowing when the filter is off:** it narrows 14.5% / 17.3% of calls
  with the filter on and 18.8% / 21.3% with it off (line 116). Today's engine counts any earlier whiff
  (`app/engine_v14.js:426`); the brake Drew ruled is in parked job 10d.
- **One pitcher goes the other way.** Pitcher 9 (running fastball, sweeper, fading changeup) is guessed right 65.3%
  / 65.0% with the filter on and 77.3% / 78.2% with it off (line 100). Pitchers 3, 4 and 5 also go up with the
  filter off, in World R only: the scout 80.0% -> 82.6%, 62.4% -> 64.9% and 94.7% -> 94.9%; the in-game learner
  76.3% -> 77.6%, 57.3% -> 58.5% and 92.6% -> 92.7% (lines 94-96).

**In the read-through:**

- Row 15 ("Hitter who missed a slider earlier"): now that the at-bat has a first pitch (a slider taken for a
  strike), the call is the fastball, drawn among the calls that finish a setup; the two slider calls that go back to
  the missed pitch are left out of the draw. With the filter off the call is the slider.
- Row 31 (3-0, walk spot): the call is a changeup for a strike, labelled "Finishes the setup: fastball, now the
  changeup"; it is the only call in the pool. With the filter off it is the curveball. Its reason line reads "this
  one finishs a setup": a spelling slip in the engine's own words (`app/engine_v14.js:1095-1096`), not touched here.
- Row 13 (3-2, bases loaded, two outs, 7th, tie game): with a made at-bat log the call is the changeup for a strike
  (job 9c: curveball). The log shows the changeup landed 2 of 4 today, and it is the only close call
  (`v14/READTHROUGH_job10e.md` lines 245-249).
- Row 28: the call is the same as job 9c's, but it is now drawn among the missed-pitch group, and its label says
  both "Good setup pitch: second off-speed in a row sets up the fastball" and "Back to the pitch he missed earlier".
  A proposed remark, not a grade: the first half of that label does not seem to fit this call. The at-bat log is
  slider, slider, so the call is the third slider in a row, not the second off-speed pitch
  (`v14/READTHROUGH_job10e.md` lines 459-461). Only this one label check was made (a label that says "second
  off-speed in a row" when the two pitches before the call were already off-speed and the call is off-speed too). No
  other label was checked, and other labels may also not fit their calls: row 26's label says "fastball in" while the
  coach's spot is down and away; row 41's says "fastball high in the zone" while the spot is in; rows 1, 11, 15, 17,
  18, 27, 29, 30, 37 and 38 say "fastball in" and the call has no spot. The labels are the engine's own wording and
  are not changed here; labels are job 10d's matter. This pitcher's fastball has strike
  grade 3.
- Of the ten job 9 rows written to show setups and doors (33-42), seven change with the filter off (33, 34, 35, 36,
  39, 40, 41).

**Other:** in World R, 2.9% of calls are in a decided game and 1,296 of 48,600 at-bats start decided (lines 218-219).

## 8. The filter question for Drew (draft)

**The numbers that bear on Drew's ideas, first** (P / R; tables.md line in the last column):

| | (a) filter on | (b) filter off | Line |
|---|---|---|---|
| "Not predictable", all pitches: Drew's guesser as a scout, right | 77.8% / 73.1% | 75.4% / 72.8% | 29 |
| "Not predictable", all pitches: Drew's guesser learning in the game, right | 75.4% / 68.6% | 72.5% / 67.9% | 36 |
| "Not predictable", all pitches: scout keyed by the last pitch alone, right (table A1) | 71.3% / 68.2% | 70.9% / 69.8% | 28 |
| Earlier check: from pitch 2 of an at-bat, pitchers pooled, guess from the last pitch alone, right | 67.1% / 63.5% | 73.6% / 73.1% | 85 |
| First pitch of an at-bat: the scout, right (table F) | 81.8% / 78.3% | 62.9% / 59.9% | 231 |
| Pitch 2 onward: scout keyed by the last pitch alone, right (table F) | 67.5% / 64.7% | 73.7% / 73.3% | 230 |
| Pitch 2 onward: Drew's guesser as a scout, right (table F) | 76.3% / 71.2% | 79.9% / 77.3% | 232 |
| Setups pick among close calls: the pool is one kind | 89.5% / 87.6% | 66.4% / 63.9% | 110 |

Read together: with the filter on the pitcher is much easier to guess on the first pitch of an at-bat. From pitch 2
onward a guesser who uses the last pitch is right more often with the filter off, and that holds for Drew's own
guesser. It does not hold for every guesser (table F, lines 226 and 228): keyed by the count alone it is 72.7% / 66.7%
with the filter on and 70.4% / 67.6% off, and guessing his most common kind alone is 62.7% / 57.7% on and 61.4% /
58.0% off, so in World P both of those go the other way. First pitches are 26.0% to 26.7% of all pitches (line 235).

**The question:** should setups keep narrowing the draw among close calls (the filter), or only label calls and move
chances?

**Options.**

- **(a) The filter stays.** Today's engine; the standing ruling "Setups stay a filter for now".
- **(b) The filter is off.** Setups no longer narrow the draw. A drawn call that finishes or starts a setup keeps its
  label, spot and measured chance changes, and the setup starting weight is still inside the values (the starting
  weight is cut in parked job 10d). The missed-pitch group still narrows (its own ruling).

One note, not an option: these numbers are from before job 10d and before the refit (the engine before job 10d's
fixes, the bundle before the refit). Job 10d's ruling "a call starts a setup only if its own aim
fits" changes which calls count as starts. Its missed-pitch brake ("it decides only while the hitter's latest swing at
that pitch type was a miss") is also not in today's engine (`app/engine_v14.js:426` counts any earlier whiff). Under
(b) the missed-pitch group is the only one left narrowing, so that brake bears on (b)'s numbers. The same scripts can
be run again after it, with a new label.

**What each changes in the calls.**

- (a) changes nothing.
- (b), same state and same seed (table D): 29,983 of 182,120 calls change pitch or intent in World P (16.5%) and
  36,622 of 184,362 in World R (19.9%). Where the kind changes (29,108 / 34,200 calls), fastball kinds (FB, SI, FC) go
  out 19,574 / 22,118 times and come in 7,089 / 8,684 times; sliders go out 837 / 1,338 and come in 6,964 / 8,247;
  curveballs go out 1,280 / 1,819 and come in 4,543 / 5,806; changeups go out 7,417 / 8,925 and come in 10,512 /
  11,463. Every changed call was one the filter had narrowed by a finish (71.6% / 74.8% of those change) or a start
  (44.8% / 53.7%), except 3 calls in each world.
- (b) in the read-through: rows 15, 31, 33, 34, 35, 36, 39, 40 and 41 change (the table at the top of
  `v14/READTHROUGH_job10e.md`).

**The numbers side by side** (P / R; tables.md lines 29, 36, 110, 113, 162-166):

| | (a) filter on | (b) filter off |
|---|---|---|
| Drew's guesser as a scout (count and last pitch) | 77.8% / 73.1% | 75.4% / 72.8% |
| Drew's guesser learning in the game | 75.4% / 68.6% | 72.5% / 67.9% |
| All calls: the pool is one kind | 89.5% / 87.6% | 66.4% / 63.9% |
| All calls: mean largest kind chance | 0.968 / 0.960 | 0.885 / 0.866 |
| 3-2: the pool is one call | 82.8% / 77.0% | 75.0% / 71.1% |
| 3-2: the pool is one pitch kind | 93.8% / 91.2% | 86.5% / 86.0% |
| 3-2: the close list is one kind before any narrowing | 76.0% / 74.0% | 75.4% / 73.8% |
| 3-2: mean largest kind chance | 0.981 / 0.973 | 0.957 / 0.955 |
| 3-2: scout's guess share | 65.0% / 65.4% | 65.4% / 66.9% |

**Evidence:** the filter, `app/engine_v14.js:1133-1139`; the contract, 4.2 step 4
(`docs/SPEC_v14_output_contract.md:278-284`); the missed-pitch count, `app/engine_v14.js:426`; the tables,
`v14/job10e/pre10d_prerefit/tables.md`; the read-through, `v14/READTHROUGH_job10e.md`.

**Recommendation (the builder's own, not a ruling).** I would not rule from these numbers alone, because they do not
point one way. Over all pitches, with the filter off Drew's own guesser is right a little less often (0.3 to 2.9
points, scout and in-game learner). That small drop is two opposite things added together: on the first pitch of an
at-bat the pitcher is much easier to guess with the filter on (18.9 / 18.4 points), and from pitch 2 onward a guesser
who uses the last pitch is right more often with the filter off, Drew's own guesser too (3.6 / 6.1 points). A guesser
keyed by the count alone is not, in World P (72.7% on, 70.4% off; World R 66.7% on, 67.6% off), and neither is
guessing his most common kind alone (World P 62.7% on, 61.4% off; World R 57.7% on, 58.0% off). By the third time
through the order the all-pitch gap for Drew's guesser is gone or reversed. Which of these weighs more is Drew's to say. Under
(b) the missed-pitch group does all the narrowing and its brake is not in the engine yet, so I would keep (a) as it
stands until job 10d lands, run these same scripts again, and rule then.

## 9. After review (what was changed, and the outputs)

An independent reviewer found one misleading explanation and four small points. Nothing
in the engine, bundle, tests or contract was touched and no game was run again: the part files are the same ones.

- **Table F added** (`v14/job10e/tables.js`; definition in section 3). Twelve of its cells, as
  `tables.md` lines 230-232 show them: first pitch 81.8% / 62.9% / 78.3% / 59.9% (P on, P off, R on, R off);
  pitch 2 onward keyed by the last pitch 67.5% / 73.7% / 64.7% / 73.3%; pitch 2 onward, Drew's guesser 76.3% / 79.9% /
  71.2% / 77.3%. The reviewer reported the same twelve figures from its own split of the same part files; that output
  is not pasted here, so this report claims only its own table.
- **Sections 1, 7 and 8 reworded** to say first pitch against later pitches, not "knowing the count or not".
- Section 8's note now says "before job 10d and before the refit". Pitcher 5 is added to section 7. Row 28's label got a
  remark (reworded in section 10). Rows 4 and 6 have a line in section 4 and at the top of the read-through.

`diff` of the old `tables.md` (as committed in f19789d4) against the new one: one block of 16 added lines at the end
(a blank line and table F); no old line changed, so no line reference into tables.md moved:

```
$ diff tables_old.md tables.md | grep -v "^>"
219a220,235
$ diff tables_old.md tables.md | grep -c "^<"   (old lines changed or removed)
0
$ diff tables_old.md tables.md | grep -c "^>"   (lines added)
16
$ head -n 219 tables.md | diff tables_old.md - && echo FIRST 219 LINES SAME
FIRST 219 LINES SAME
```

`summary.json`: `new fields removed: 48 ; rest of summary.json identical to old: True` (the 48 are table F's `first`
and `later` counts, 4 keys x 6 columns x 2).

The read-through was made again by its script (`node v14/job10e/readthrough.js ...`), which printed:

```
v14/READTHROUGH_job10e.md written. Rows that differ from job 9c: 13, 15, 31 (3). Rows where filter off differs: 15, 31, 33, 34, 35, 36, 39, 40, 41 (9). Rows with a walk option: 31, 32 (2). Tries: 2:10 3:10 4:6 5:6 6:6 7:6 8:0 9:3 10:5 12:0 13:1 14:5 15:5 16:0 17:5 19:6 20:6 21:0 22:10 23:5 24:5 25:0 27:5 28:10 29:5 30:5 31:6 32:6
```

`diff` of the old read-through against the new one is `25a26,32` only (the seven added lines at the top), and
`diff` of the old `readthrough.json` against the new one printed nothing (`readthrough.json SAME`): no call changed.

Self-check 7, run again after the read-through was made again (it added this line to `selfcheck.txt`, which now has
nine lines):

```
ok   7 read-through logs add up (42 rows, 38 with an at-bat log (4 at 0-0 with none): replay reaches the row's count in 38; no "don't add up to the count" note in 38)
```

Guard (`python tests_guard_2026.py | tail -n 3`):

```
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

Engine tests (`node app/engine_v14_test.js | tail -n 3`):

```
     38 REPORT 16905 calls: draw among finishers 329, missed pitch 11407, starters 618, all 4551; spot sources null 8501, coach 3042, door 947, pro data 4146, setup 269
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 329, missed 11407, starts 618, all 4551)
ALL TESTS PASSED
```

The six protected hashes now (`sha256sum` of the six files), then `diff hashes_before.txt <these> && echo SAME`:

```
f36b650d03bf2d550ad2bd276fceddbb4ce400721193d38b225fa4086660712e *app/engine_v14.js
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
3f404d4d4e11e04f22aec1703ce28cde3137d0a3807ec85647c3ab663e76acec *app/engine_v14_test.js
faa8be7336654fefd465c5306acfa4de090df44d2488a9e4543eab5c412ca645 *app/engine_v14_bench.html
83461200dd9cb8a0200877d0daa6d140396cd37d607dde2c32306c064625b75e *docs/SPEC_v14_output_contract.md
6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 *app/engine.js
SAME
```

## 10. After the second review (wording only)

A second reviewer found no blocker and five small points. All five were checked against the files and hold. Only this
report and the read-through's top note changed (`v14/job10e/readthrough.js` lines 125-134, text only). No table, no
call and no game changed; `tables.js`, `tables.md` and `summary.json` were not touched.

1. Section 8 (the "Read together" line and the recommendation) now says "a guesser who uses the last pitch", with the
   count-only and most-common-kind numbers from table F (tables.md lines 226, 228), as section 7 already did.
2. Row 28's label remark is marked proposed, says which one check was made, and says other labels may also not fit
   (section 7 and the read-through's top note).
3. Section 9 no longer says a reviewer "confirmed every number"; it gives this report's own table F cells and says what
   the reviewer reported.
4. Row 13 (section 7): the call is the changeup, which the log shows landed 2 of 4 today, and it is the only close
   call. No grade.
5. The landing note (section 4 and the read-through's top note) now says it compares the fastball record only; rows 5
   and 7's slider and changeup records are given in section 4.

The read-through was made again by its script; it printed the same line as in section 9 (rows 13, 15, 31; rows 15, 31,
33, 34, 35, 36, 39, 40, 41; rows 31, 32; the same tries). Diff of the old files against the new ones:

```
$ diff rt_old.json v14/job10e/pre10d_prerefit/readthrough.json && echo readthrough.json SAME
readthrough.json SAME
$ diff rt_old.md v14/READTHROUGH_job10e.md | grep -v "^[<>-]"
26c26
29,31c29,35
```

So only the top note differs (lines 26 and 29-35), no call changed, and every row sits 4 lines lower than before; the
read-through line references in this report were moved to match (sections 1, 4 and 7).

Self-check 7, run again (it added one more line to `selfcheck.txt`, which now has ten lines):

```
ok   7 read-through logs add up (42 rows, 38 with an at-bat log (4 at 0-0 with none): replay reaches the row's count in 38; no "don't add up to the count" note in 38)
```

Guard (`python tests_guard_2026.py | tail -n 3`):

```
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

Engine tests (`node app/engine_v14_test.js | tail -n 3`):

```
     38 REPORT 16905 calls: draw among finishers 329, missed pitch 11407, starters 618, all 4551; spot sources null 8501, coach 3042, door 947, pro data 4146, setup 269
ok   38 20,000 random situations: hard rules, the group order, same inputs same result (16905 calls; finishes 329, missed 11407, starts 618, all 4551)
ALL TESTS PASSED
```

The six protected hashes (`sha256sum` of the six files), then `diff hashes_before.txt <these> && echo SAME`:

```
f36b650d03bf2d550ad2bd276fceddbb4ce400721193d38b225fa4086660712e *app/engine_v14.js
92fb9263d540514b08385bce039ad493dd2868a4a03ab4b2bc6d5b0dca0f417d *app/engine_v14_bundle.json
3f404d4d4e11e04f22aec1703ce28cde3137d0a3807ec85647c3ab663e76acec *app/engine_v14_test.js
faa8be7336654fefd465c5306acfa4de090df44d2488a9e4543eab5c412ca645 *app/engine_v14_bench.html
83461200dd9cb8a0200877d0daa6d140396cd37d607dde2c32306c064625b75e *docs/SPEC_v14_output_contract.md
6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 *app/engine.js
SAME
```

## 11. The same measures on today's engine, before and after tag pooling (job 10f; labels `rev18_job10g`, `rev18_job10f`)

Added by job 10f. Sections 1-10 above are not edited; their numbers are for job 10e's engine (before job 10d) and the
bundle before the refit (label `pre10d_prerefit`). Nothing here is judged.

What was run (job 10e's scripts, fixed in job 10f step 2 so that each label writes its own read-through page and every
output header carries the hashes below; no seed, count, table or wording of a measure changed):

| | before pooling (`rev18_job10g`) | after pooling (`rev18_job10f`) |
|---|---|---|
| Engine file sha256 | 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 | 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 |
| Code version | engine_v14 job10g (contract rev 18) | engine_v14 job10g (contract rev 18) |
| Bundle own hash | 6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f | 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266 |
| Generator slice sha256 | ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa | ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa |
| Commit (test file modified) | 07ac29ff4d02f5614fc62392ffa9f3d663b799e5 (false) | bf94b9c66503f8afe25ada93944fb2ea2436179f (true: test 52 and one header line, not the generator) |

The engine is job 10d's plus piece 6 (contract revision 18); the bundle is job 10c part 2's refit plus `p6_whiff`,
before (`rev18_job10g`) and after (`rev18_job10f`) the setup 6 tag pairs were pooled. The job 10e columns below are
copied from sections 1 and 2F as they stand.

Section 1 answer table (each cell World P / World R):

| | job 10e's run, filter on (`pre10d_prerefit`) | job 10e's run, filter off (`pre10d_prerefit`) | before pooling, filter on (`rev18_job10g`) | before pooling, filter off (`rev18_job10g`) | after pooling, filter on (`rev18_job10f`) | after pooling, filter off (`rev18_job10f`) |
|---|---|---|---|---|---|---|
| 3-2: the pool is one pitch kind | 93.8% / 91.2% | 86.5% / 86.0% | 90.7% / 86.4% | 82.2% / 79.0% | 90.5% / 86.5% | 80.7% / 78.8% |
| 3-2: the pool is one call (no draw at all) | 82.8% / 77.0% | 75.0% / 71.1% | 80.1% / 75.4% | 71.2% / 66.8% | 79.6% / 75.0% | 69.5% / 66.4% |
| Drew's guesser as a scout (knows the count and the last pitch): right | 77.8% / 73.1% | 75.4% / 72.8% | 79.0% / 73.5% | 78.2% / 73.8% | 79.1% / 72.9% | 79.9% / 75.3% |
| Drew's guesser learning in the game: right | 75.4% / 68.6% | 72.5% / 67.9% | 76.3% / 68.9% | 75.1% / 68.8% | 77.0% / 69.0% | 76.4% / 70.1% |
| All calls: the pool is one kind | 89.5% / 87.6% | 66.4% / 63.9% | 85.0% / 81.9% | 64.3% / 59.3% | 85.4% / 81.8% | 65.0% / 59.3% |
| All calls: mean largest kind chance | 0.968 / 0.960 | 0.885 / 0.866 | 0.953 / 0.941 | 0.885 / 0.855 | 0.954 / 0.940 | 0.888 / 0.856 |

Calls the filter changes, same state and same seed (table D, `off` against `on`; World P / World R):

| | job 10e's run (`pre10d_prerefit`) | before pooling (`rev18_job10g`) | after pooling (`rev18_job10f`) |
|---|---|---|---|
| Different pitch or intent: count (share) | 29983 (16.5%) / 36622 (19.9%) | 24879 (13.6%) / 33410 (18.1%) | 25253 (13.9%) / 34152 (18.5%) |
| Different kind: count (share) | 29108 (16.0%) / 34200 (18.6%) | 23141 (12.7%) / 29740 (16.1%) | 23492 (12.9%) / 30492 (16.5%) |

Table F (each cell World P / World R):

| | job 10e's run, filter on (`pre10d_prerefit`) | job 10e's run, filter off (`pre10d_prerefit`) | before pooling, filter on (`rev18_job10g`) | before pooling, filter off (`rev18_job10g`) | after pooling, filter on (`rev18_job10f`) | after pooling, filter off (`rev18_job10f`) |
|---|---|---|---|---|---|---|
| Keyed by nothing: first pitch of an at-bat | 74.2% / 72.1% | 62.9% / 59.9% | 82.3% / 71.3% | 69.6% / 64.2% | 79.1% / 71.1% | 72.2% / 64.4% |
| Keyed by nothing: pitch 2 onward | 62.7% / 57.7% | 61.4% / 58.0% | 62.2% / 58.7% | 65.7% / 60.9% | 65.1% / 59.4% | 67.1% / 61.1% |
| Keyed by the count: first pitch of an at-bat | 81.8% / 78.3% | 62.9% / 59.9% | 82.3% / 79.2% | 71.4% / 65.3% | 82.5% / 79.2% | 72.2% / 65.6% |
| Keyed by the count: pitch 2 onward | 72.7% / 66.7% | 70.4% / 67.6% | 74.9% / 68.1% | 75.2% / 70.9% | 74.7% / 67.7% | 75.7% / 71.1% |
| Keyed by the last pitch: first pitch of an at-bat | 81.8% / 78.3% | 62.9% / 59.9% | 82.3% / 79.2% | 71.4% / 65.3% | 82.5% / 79.2% | 72.2% / 65.6% |
| Keyed by the last pitch: pitch 2 onward | 67.5% / 64.7% | 73.7% / 73.3% | 68.0% / 62.6% | 72.7% / 71.0% | 69.7% / 63.4% | 76.4% / 73.7% |
| Keyed by the count and the last pitch: first pitch of an at-bat | 81.8% / 78.3% | 62.9% / 59.9% | 82.3% / 79.2% | 71.4% / 65.3% | 82.5% / 79.2% | 72.2% / 65.6% |
| Keyed by the count and the last pitch: pitch 2 onward | 76.3% / 71.2% | 79.9% / 77.3% | 77.8% / 71.4% | 80.7% / 76.9% | 77.9% / 70.7% | 82.6% / 78.8% |
| Pitches: first pitch of an at-bat | 48600 / 48600 | 48600 / 48600 | 48600 / 48600 | 48600 / 48600 | 48600 / 48600 | 48600 / 48600 |
| Pitches: pitch 2 onward | 133520 / 135762 | 136317 / 138529 | 133781 / 136444 | 134913 / 137343 | 133509 / 136277 | 134594 / 137109 |
| First pitches as a share of all pitches | 26.7% / 26.4% | 26.3% / 26.0% | 26.6% / 26.3% | 26.5% / 26.1% | 26.7% / 26.3% | 26.5% / 26.2% |

The at-bat check (2,000 at-bats; each cell `on` / `off` / `none`):

| | job 10e's run (`pre10d_prerefit`) | before pooling (`rev18_job10g`) | after pooling (`rev18_job10f`) |
|---|---|---|---|
| Pitches (per at-bat) | 7416 (3.71) / 7440 (3.72) / 7434 (3.72) | 7419 (3.71) / 7445 (3.72) / 7429 (3.71) | 7419 (3.71) / 7445 (3.72) / 7429 (3.71) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 20.7% of 2758 / 14.5% of 2759 / 17.0% of 2728 | 21.1% of 2789 / 13.9% of 2918 / 15.4% of 2900 | 21.1% of 2789 / 13.9% of 2918 / 15.4% of 2900 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.9% / 2.2% / 2.7% | 2.9% / 1.6% / 1.8% | 2.9% / 1.6% / 1.8% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 70.4% / 75.6% / 73.2% | 69.1% / 75.4% / 74.0% | 69.1% / 75.4% / 74.0% |
| Same, at-bat pitch 1 → pitch 2 only | 66.4% / 72.3% / 71.2% | 64.5% / 73.0% / 72.3% | 64.5% / 73.0% / 72.3% |

Self-checks of the two new labels (`v14/job10e/rev18_job10g/selfcheck.txt`, `v14/job10e/rev18_job10f/selfcheck.txt`):
checks 1, 2, 3 (off and none), 4, 5 and 7 print `ok` on both labels. Check 6 (reported, not required) prints `FAIL` on
both: its target is job 9c's column (7416 (3.71); 20.7% of 2758; 2.9%; 70.4%; 66.4%), which belongs to an older engine
and bundle; both labels give 7419 (3.71); 21.1% of 2789; 2.9%; 69.1%; 64.5%.

Where things are: the full side-by-side of every number in the two `summary.json` files is
`v14/job10f/job10e_side_by_side.md`; the tables are `v14/job10e/rev18_job10g/tables.md` and
`v14/job10e/rev18_job10f/tables.md`; the read-through pages are `v14/job10e/rev18_job10g/READTHROUGH.md` and
`v14/job10e/rev18_job10f/READTHROUGH.md` (rows that differ between them are listed in the last section of
`v14/READTHROUGH_job10f.md`). Job 10e's own page `v14/READTHROUGH_job10e.md` is the old label's and no script writes it
any more.
