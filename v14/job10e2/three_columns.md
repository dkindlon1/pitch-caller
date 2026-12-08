# V1.4 job 10e2: the three columns

Run inputs: engine sha256 1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3 (engine_v14 job10g (contract rev 18)); bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; commit 2e0fbcad3ebd1a74bb25e4890151111fab6acddf.

(a) filter on (the engine as it is; ruling C1) | (b) filter off (only going back to a missed pitch narrows the draw) |
(c) starts only label (finishing a setup and the missed pitch narrow the draw; starting a setup only labels the call).
Every cell is World P / World R unless said. Nothing here is judged. The reference version `none` (nothing narrows) is in
`tables.md` and `atbats.md`, not here.

## 1. Job 10e's answer table (from `summary.json`; `tables.md` sections A1, A2, F, B, C, E)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Drew's guesser as a scout (knows the count and the last pitch), all pitches | 79.1% / 72.9% | 79.9% / 75.3% | 76.4% / 69.9% |
| The same guesser learning in the game | 77.0% / 69.0% | 76.4% / 70.1% | 74.0% / 65.6% |
| The scout on the first pitch of an at-bat | 82.5% / 79.2% | 72.2% / 65.6% | 71.8% / 65.1% |
| The scout from pitch 2 on | 77.9% / 70.7% | 82.6% / 78.8% | 78.0% / 71.6% |
| The count-only scout from pitch 2 on | 74.7% / 67.7% | 75.7% / 71.1% | 74.3% / 68.5% |
| All calls: the pool is one kind | 85.4% / 81.8% | 65.0% / 59.3% | 71.2% / 66.8% |
| All calls: mean largest kind chance | 0.954 / 0.940 | 0.888 / 0.856 | 0.909 / 0.883 |
| 3-2: the pool is one call | 79.6% / 75.0% | 69.5% / 66.4% | 75.8% / 71.2% |
| 3-2: the pool is one kind | 90.5% / 86.5% | 80.7% / 78.8% | 86.6% / 83.1% |
| 3-2: the close list is one kind (before any narrowing) | 77.1% / 73.5% | 75.1% / 72.4% | 76.6% / 73.2% |
| Fastball share of calls (FB, SI, FC) | 57.3% / 50.0% | 54.5% / 47.5% | 52.7% / 45.3% |
| Pitches per at-bat | 3.75 / 3.80 | 3.77 / 3.82 | 3.78 / 3.82 |

## 2. Pool concentration (from `summary.json`; `tables.md` section B)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Calls narrowed by `finishes`: count (share) | 16878 (9.3%) / 22374 (12.1%) | 0 (0.0%) / 0 (0.0%) | 16214 (8.8%) / 19842 (10.7%) |
| Calls narrowed by `missed`: count (share) | 15725 (8.6%) / 20005 (10.8%) | 18975 (10.4%) / 23325 (12.6%) | 16163 (8.8%) / 20040 (10.8%) |
| Calls narrowed by `starts`: count (share) | 30810 (16.9%) / 31913 (17.3%) | 0 (0.0%) / 0 (0.0%) | 0 (0.0%) / 0 (0.0%) |
| "Made sure by the narrowing" (close list two or more kinds, pool one kind): count (share) | 57104 (31.4%) / 66816 (36.1%) | 18744 (10.2%) / 22982 (12.4%) | 29944 (16.3%) / 36553 (19.7%) |

## 3. By time through the order (from `summary.json`; `tables.md` section A3)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Scout (count and last pitch), time 1 | 81.4% / 76.7% | 79.5% / 75.1% | 75.6% / 69.5% |
| Scout (count and last pitch), time 2 | 78.8% / 71.8% | 79.9% / 75.2% | 76.6% / 69.5% |
| Scout (count and last pitch), time 3 | 77.1% / 70.3% | 80.2% / 75.7% | 76.9% / 70.6% |
| In-game learner, time 1 | 77.3% / 70.4% | 73.0% / 66.6% | 70.1% / 62.4% |
| In-game learner, time 2 | 77.3% / 68.3% | 77.0% / 70.5% | 75.4% / 66.1% |
| In-game learner, time 3 | 76.5% / 68.3% | 78.8% / 73.0% | 76.1% / 68.1% |

## 4. Same state, same seed (table D on the `on` path; from `summary.json` `paired`; `tables.md` section D)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Calls on the `on` path (the same calls for every column) | 182109 / 184877 | 182109 / 184877 | 182109 / 184877 |
| Different pitch or intent from (a): count (share) | — | 25253 (13.9%) / 34152 (18.5%) | 12771 (7.0%) / 17144 (9.3%) |
| Different kind from (a): count (share) | — | 23492 (12.9%) / 30492 (16.5%) | 11378 (6.2%) / 14068 (7.6%) |
| (a) call narrowed by `finishes`: calls; different pitch or intent; different kind | — | 16878; 12482; 12114 / 22374; 17007; 16423 | 16878; 0; 0 / 22374; 0; 0 |
| (a) call narrowed by `missed`: calls; different pitch or intent; different kind | — | 15725; 0; 0 / 20005; 0; 0 | 15725; 0; 0 / 20005; 0; 0 |
| (a) call narrowed by `starts`: calls; different pitch or intent; different kind | — | 30810; 12771; 11378 / 31913; 17144; 14068 | 30810; 12771; 11378 / 31913; 17144; 14068 |
| (a) call not narrowed: calls; different pitch or intent; different kind | — | 118696; 0; 0 / 110585; 1; 1 | 118696; 0; 0 / 110585; 0; 0 |

## 5. The at-bat check's five lines (2,000 at-bats; one cell each; from `atbats.md`)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Pitches (per at-bat) | 7419 (3.71) | 7445 (3.72) | 7433 (3.72) |
| Right after a fastball (FB, SI, FC): share off-speed (SL, CB, CH) | 21.1% of 2789 | 13.9% of 2918 | 20.5% of 2857 |
| At-bats with four pitches in a row alternating fastball / off-speed | 2.9% | 1.6% | 3.0% |
| Guess share: next pitch's kind = the most common kind after that kind (consecutive pitches in an at-bat) | 69.1% | 75.4% | 69.4% |
| Same, at-bat pitch 1 → pitch 2 only | 64.5% | 73.0% | 66.5% |

## 6. Fastball then changeup, right after a fastball swing-and-miss or foul (section G; from `summary.json` key `g`; `tables.md` section G)

Each line as **open** (setup 3 not used yet) / **used** ("(he's seen this one)") / **all**.

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| Calls finishing setup 3, open: count (share of calls) | 9372 (5.1%) / 10969 (5.9%) | 4339 (2.4%) / 4764 (2.6%) | 8456 (4.6%) / 9738 (5.2%) |
| Calls finishing setup 3, used: count (share of calls) | 4284 (2.4%) / 5551 (3.0%) | 1494 (0.8%) / 1745 (0.9%) | 3479 (1.9%) / 4208 (2.3%) |
| Calls finishing setup 3, all: count (share of calls) | 13656 (7.5%) / 16520 (8.9%) | 5833 (3.2%) / 6509 (3.5%) | 11935 (6.5%) / 13946 (7.5%) |
| Of them (open), right after a fastball-kind swing-and-miss: count (share) | 967 (10.3%) / 873 (8.0%) | 48 (1.1%) / 45 (0.9%) | 900 (10.6%) / 785 (8.1%) |
| Of them (open), right after a fastball-kind foul: count (share) | 2101 (22.4%) / 2065 (18.8%) | 1088 (25.1%) / 1020 (21.4%) | 1998 (23.6%) / 1883 (19.3%) |
| Of them (used), right after a fastball-kind swing-and-miss: count (share) | 201 (4.7%) / 233 (4.2%) | 34 (2.3%) / 30 (1.7%) | 139 (4.0%) / 136 (3.2%) |
| Of them (used), right after a fastball-kind foul: count (share) | 910 (21.2%) / 1090 (19.6%) | 324 (21.7%) / 390 (22.3%) | 849 (24.4%) / 951 (22.6%) |
| Of them (all), right after a fastball-kind swing-and-miss: count (share) | 1168 (8.6%) / 1106 (6.7%) | 82 (1.4%) / 75 (1.2%) | 1039 (8.7%) / 921 (6.6%) |
| Of them (all), right after a fastball-kind foul: count (share) | 3011 (22.0%) / 3155 (19.1%) | 1412 (24.2%) / 1410 (21.7%) | 2847 (23.9%) / 2834 (20.3%) |
| Pitches right after a fastball-kind whiff or foul: count | 23109 / 20588 | 22061 / 19818 | 21627 / 19111 |
| … whose call finishes setup 3, open: count (share) | 3068 (13.3%) / 2938 (14.3%) | 1136 (5.1%) / 1065 (5.4%) | 2898 (13.4%) / 2668 (14.0%) |
| … whose call finishes setup 3, used: count (share) | 1111 (4.8%) / 1323 (6.4%) | 358 (1.6%) / 420 (2.1%) | 988 (4.6%) / 1087 (5.7%) |
| … whose call finishes setup 3, all: count (share) | 4179 (18.1%) / 4261 (20.7%) | 1494 (6.8%) / 1485 (7.5%) | 3886 (18.0%) / 3755 (19.6%) |
| For those calls (open, after a whiff): what the missed group would have called | none 32, FB strike 270, FB chase down 236, FB chase up 110, FB chase away 86, SI strike 72, FC strike 66, SI chase down 42, FC chase up 41, CB chase down 4, CH chase down 4, SI chase away 2, FC chase away 1, SI chase up 1 / none 15, FB strike 328, FB chase up 212, SI strike 72, FB chase down 70, FC strike 55, FC chase up 40, FB chase away 30, SI chase down 20, SI chase up 18, CB chase down 2, CH strike 2, FC chase away 2, SI chase away 2, CB chase away 1, CB strike 1, CH chase down 1, FC chase down 1, SL strike 1 | none 33, CH chase down 12, CH strike 3 / none 39, CH chase down 5, CH strike 1 | none 33, FB strike 259, FB chase down 214, FB chase up 106, FB chase away 75, SI chase down 51, FC strike 49, SI strike 47, FC chase up 34, CH chase down 10, CB chase down 6, CH strike 6, SI chase away 6, FC chase away 2, SL chase down 1, SL strike 1 / none 9, FB strike 298, FB chase up 139, FB chase down 75, FC strike 57, SI strike 52, FB chase away 39, FC chase up 36, SI chase down 31, CH chase down 15, SI chase up 13, CB chase down 8, CH strike 4, FC chase away 4, CB strike 2, SL strike 2, SL chase down 1 |
| For those calls (open, after a foul): what the missed group would have called | none 2070, CB chase down 10, CH chase down 9, SL strike 5, CH strike 4, SL chase down 2, CB strike 1 / none 2028, SL strike 14, CB chase down 6, CH chase down 6, CH strike 6, CB strike 2, SL chase down 2, CB chase away 1 | none 1060, CH strike 20, CH chase down 8 / none 989, CH strike 27, CH chase down 4 | none 1910, CH chase down 51, CH strike 19, CB chase down 8, SL strike 7, CB strike 3 / none 1794, CH chase down 35, CH strike 30, SL strike 15, CB chase down 4, CB strike 4, SL chase down 1 |
| For those calls (used, after a whiff): what the missed group would have called | none 38, CH chase down 66, CH strike 29, SI chase down 27, SI strike 16, FC chase up 13, FC strike 7, FB chase away 2, FB chase down 1, FB strike 1, SI chase away 1 / none 36, CH strike 37, FB chase down 33, CH chase down 27, FB strike 19, SI chase down 17, SI strike 17, FC strike 14, FB chase up 11, FC chase up 7, SI chase up 7, FB chase away 5, SI chase away 2, CH chase up 1 | none 16, CH strike 11, CH chase down 7 / none 15, CH strike 9, CH chase down 6 | none 21, CH chase down 48, CH strike 21, SI chase down 18, SI strike 14, FC chase up 8, FC strike 4, FB chase down 3, FB chase away 1, FB strike 1 / none 38, CH strike 25, CH chase down 22, SI chase down 16, FB chase down 10, FB strike 7, FC strike 5, SI strike 4, FB chase up 3, FB chase away 2, SI chase away 2, FC chase up 1, SI chase up 1 |
| For those calls (used, after a foul): what the missed group would have called | none 695, CH strike 109, CH chase down 106 / none 811, CH strike 175, CH chase down 99, CH chase away 3, SL chase away 1, SL strike 1 | none 277, CH strike 28, CH chase down 19 / none 330, CH strike 38, CH chase down 21, CH chase away 1 | none 650, CH chase down 104, CH strike 95 / none 734, CH strike 132, CH chase down 80, CH chase away 4, CH chase up 1 |
| For those calls (all, after a whiff): what the missed group would have called | none 70, FB strike 271, FB chase down 237, FB chase up 110, FB chase away 88, SI strike 88, FC strike 73, CH chase down 70, SI chase down 69, FC chase up 54, CH strike 29, CB chase down 4, SI chase away 3, FC chase away 1, SI chase up 1 / none 51, FB strike 347, FB chase up 223, FB chase down 103, SI strike 89, FC strike 69, FC chase up 47, CH strike 39, SI chase down 37, FB chase away 35, CH chase down 28, SI chase up 25, SI chase away 4, CB chase down 2, FC chase away 2, CB chase away 1, CB strike 1, CH chase up 1, FC chase down 1, SL strike 1 | none 49, CH chase down 19, CH strike 14 / none 54, CH chase down 11, CH strike 10 | none 54, FB strike 260, FB chase down 217, FB chase up 106, FB chase away 76, SI chase down 69, SI strike 61, CH chase down 58, FC strike 53, FC chase up 42, CH strike 27, CB chase down 6, SI chase away 6, FC chase away 2, SL chase down 1, SL strike 1 / none 47, FB strike 305, FB chase up 142, FB chase down 85, FC strike 62, SI strike 56, SI chase down 47, FB chase away 41, CH chase down 37, FC chase up 37, CH strike 29, SI chase up 14, CB chase down 8, FC chase away 4, CB strike 2, SI chase away 2, SL strike 2, SL chase down 1 |
| For those calls (all, after a foul): what the missed group would have called | none 2765, CH chase down 115, CH strike 113, CB chase down 10, SL strike 5, SL chase down 2, CB strike 1 / none 2839, CH strike 181, CH chase down 105, SL strike 15, CB chase down 6, CH chase away 3, CB strike 2, SL chase down 2, CB chase away 1, SL chase away 1 | none 1337, CH strike 48, CH chase down 27 / none 1319, CH strike 65, CH chase down 25, CH chase away 1 | none 2560, CH chase down 155, CH strike 114, CB chase down 8, SL strike 7, CB strike 3 / none 2528, CH strike 162, CH chase down 115, SL strike 15, CB chase down 4, CB strike 4, CH chase away 4, CH chase up 1, SL chase down 1 |

## 7. B4 (job 10d's grid; one cell per version, no World split; from `b4grid.json`)

| Arsenal | Count | Version | CU | WHOLE | OPEN | OPEN, off-speed called | FS | Changed from (a) |
|---|---|---|---|---|---|---|---|---|
| FB+SL | 0-1 | (a) filter on | 275 | 275 | 310 | 73 | 372 | — |
| FB+SL | 0-1 | (b) filter off | 41 | 0 | 585 | 175 | 493 | 234 |
| FB+SL | 0-1 | (c) starts only label | 41 | 0 | 585 | 175 | 493 | 234 |
| FB+SL | 1-0 | (a) filter on | 51 | 51 | 317 | 77 | 592 | — |
| FB+SL | 1-0 | (b) filter off | 8 | 0 | 368 | 90 | 622 | 43 |
| FB+SL | 1-0 | (c) starts only label | 8 | 0 | 368 | 90 | 622 | 43 |
| FB+SL | 1-1 | (a) filter on | 76 | 76 | 415 | 142 | 496 | — |
| FB+SL | 1-1 | (b) filter off | 13 | 0 | 491 | 168 | 533 | 63 |
| FB+SL | 1-1 | (c) starts only label | 13 | 0 | 491 | 168 | 533 | 63 |
| FB+SL | 2-2 | (a) filter on | 25 | 25 | 514 | 498 | 16 | — |
| FB+SL | 2-2 | (b) filter off | 3 | 0 | 539 | 511 | 24 | 22 |
| FB+SL | 2-2 | (c) starts only label | 3 | 0 | 539 | 511 | 24 | 22 |
| FB+SL | **8 counts where setups can start** | (a) filter on | 510 | 484 | 2664 | 1811 | 1577 | — |
| FB+SL | **8 counts where setups can start** | (b) filter off | 81 | 0 | 3857 | 2310 | 2171 | 827 |
| FB+SL | **8 counts where setups can start** | (c) starts only label | 81 | 0 | 3857 | 2310 | 2171 | 827 |
| FB+CB | 0-1 | (a) filter on | 255 | 255 | 307 | 118 | 343 | — |
| FB+CB | 0-1 | (b) filter off | 41 | 0 | 562 | 217 | 450 | 214 |
| FB+CB | 0-1 | (c) starts only label | 41 | 0 | 562 | 217 | 450 | 214 |
| FB+CB | 1-0 | (a) filter on | 32 | 32 | 333 | 108 | 579 | — |
| FB+CB | 1-0 | (b) filter off | 2 | 0 | 365 | 121 | 594 | 30 |
| FB+CB | 1-0 | (c) starts only label | 2 | 0 | 365 | 121 | 594 | 30 |
| FB+CB | 1-1 | (a) filter on | 77 | 77 | 461 | 170 | 450 | — |
| FB+CB | 1-1 | (b) filter off | 15 | 0 | 538 | 195 | 487 | 62 |
| FB+CB | 1-1 | (c) starts only label | 15 | 0 | 538 | 195 | 487 | 62 |
| FB+CB | 2-2 | (a) filter on | 40 | 40 | 483 | 448 | 35 | — |
| FB+CB | 2-2 | (b) filter off | 2 | 0 | 523 | 472 | 48 | 38 |
| FB+CB | 2-2 | (c) starts only label | 2 | 0 | 523 | 472 | 48 | 38 |
| FB+CB | **8 counts where setups can start** | (a) filter on | 558 | 521 | 2269 | 1508 | 1632 | — |
| FB+CB | **8 counts where setups can start** | (b) filter off | 82 | 0 | 3321 | 1957 | 2117 | 767 |
| FB+CB | **8 counts where setups can start** | (c) starts only label | 82 | 0 | 3321 | 1957 | 2117 | 767 |
| FB+CH | 8 counts where setups can start | (a) filter on | 16 | 0 | 0 | 0 | 1616 | — |
| FB+CH | 8 counts where setups can start | (b) filter off | 129 | 0 | 3595 | 1902 | 2551 | 1609 |
| FB+CH | 8 counts where setups can start | (c) starts only label | 12 | 0 | 585 | 175 | 1445 | 190 |
| FB+SL+CH | 8 counts where setups can start | (a) filter on | 6 | 0 | 998 | 998 | 1381 | — |
| FB+SL+CH | 8 counts where setups can start | (b) filter off | 59 | 0 | 3850 | 2572 | 1912 | 1736 |
| FB+SL+CH | 8 counts where setups can start | (c) starts only label | 7 | 0 | 1970 | 1405 | 1271 | 228 |

## 8. Read-through (42 rows, same state, same seed; from `readthrough.json`; all rows proposed)

| | (b) filter off | (c) starts only label |
|---|---|---|
| Rows whose call (pitch, intent or spot) differs from (a) | 9: 15, 20, 27, 31, 33, 34, 35, 40, 41 | 1: 27 |
| Rows whose label differs from (a) | 9: 15, 20, 27, 31, 33, 34, 35, 40, 41 | 1: 27 |

## 9. 3-0 / 3-1 (from `threeball.json`)

| | (a) filter on | (b) filter off | (c) starts only label |
|---|---|---|---|
| The three checks (generated / games / read-through rows), all versions together | ok / ok / ok | same | same |
| Generated 3-0 (2,000): calls that differ from (a) | — | 14 | 0 |
| Generated 3-1 (2,000): calls that differ from (a) | — | 8 | 0 |
| Game calls at 3-0 / 3-1 (each version's own path) | 6841 / 11829 | 6857 / 11898 | 6902 / 11981 |

Each version plays its own games, so after the first different call the games drift apart; table 4 compares calls in the same state with the same seed.
