# V1.4 job 10q: whole games, START's engine (job 10p's) against job 10q's (same bundle, same states and seeds)

Engines: START `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249`; new `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0`. Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 216c2b1d1e3d51a4548ddb662f2594a391c7634c. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine called on every state with the same seed and no coach choices. A call changes when pitch, intent or spot differs. "Rule state" = bases loaded with three balls, or 3-0 / 3-1 (the best strike pitch decides there; the only states the change touches).

| World | Calls | Calls changed | Pitch changed | Draws changed | Other fields changed | Rule states | Of them changed | Changes outside rule states | Rule fails (shared numbers, recomputed) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|
| P (plain) | 180,790 | 622 (0.3%) | 622 | 622 | 622 | 8,338 | 622 | 0 | 0 | 0 of 361,580 |
| R (real) | 182,743 | 617 (0.3%) | 617 | 617 | 617 | 9,665 | 617 | 0 | 0 | 0 of 365,486 |
| TF (two-fastball games, all) | 202,234 | 628 (0.3%) | 628 | 628 | 628 | 10,832 | 628 | 0 | 0 | 0 of 404,468 |
| TF: alone 10 P | 20,096 | 70 (0.3%) | 70 | 70 | 70 | 994 | 70 | 0 | 0 | 0 of 40,192 |
| TF: alone 10 R | 20,386 | 86 (0.4%) | 86 | 86 | 86 | 1,131 | 86 | 0 | 0 | 0 of 40,772 |
| TF: change 10-8 P | 20,351 | 55 (0.3%) | 55 | 55 | 55 | 1,057 | 55 | 0 | 0 | 0 of 40,702 |
| TF: change 8-10 P | 20,092 | 53 (0.3%) | 53 | 53 | 53 | 1,018 | 53 | 0 | 0 | 0 of 40,184 |
| TF: change 10-8 R | 20,463 | 70 (0.3%) | 70 | 70 | 70 | 1,201 | 70 | 0 | 0 | 0 of 40,926 |
| TF: change 8-10 R | 20,377 | 61 (0.3%) | 61 | 61 | 61 | 1,145 | 61 | 0 | 0 | 0 of 40,754 |
| TF: change 10-2 P | 20,088 | 56 (0.3%) | 56 | 56 | 56 | 1,032 | 56 | 0 | 0 | 0 of 40,176 |
| TF: change 2-10 P | 19,944 | 58 (0.3%) | 58 | 58 | 58 | 966 | 58 | 0 | 0 | 0 of 39,888 |
| TF: change 10-2 R | 20,192 | 58 (0.3%) | 58 | 58 | 58 | 1,149 | 58 | 0 | 0 | 0 of 40,384 |
| TF: change 2-10 R | 20,245 | 61 (0.3%) | 61 | 61 | 61 | 1,139 | 61 | 0 | 0 | 0 of 40,490 |

Pitch mix at the rule states (app kind of the call), old -> new: P CB 1,186 -> 979; CH 2,552 -> 2,360; FB 2,352 -> 2,737; FC 309 -> 349; SI 544 -> 612; SL 1,395 -> 1,301; R CB 1,552 -> 1,384; CH 2,883 -> 2,649; FB 2,596 -> 2,992; FC 335 -> 377; SI 626 -> 707; SL 1,673 -> 1,556; TF CH 4,266 -> 3,832; FB 2,045 -> 2,348; FC 65 -> 147; SI 1,043 -> 1,173; SL 3,413 -> 3,332. New call not a fastball at the rule states (START): P 4,640 (5,133), R 5,589 (6,108), TF 7,164 (7,679).

## Report only (not built): grades everywhere, against job 10q's engine (same states and seeds)

EVERY = job 10q's engine with grade_start's strike-grade step shared (g_ball_shared for every kind); EVERY2 = also the confidence-grade step shared (g_miss pooled by the same B3 method). Scratch copies, never committed into app/.

| World | Calls | EVERY: calls changed | EVERY: pitch changed | EVERY2: calls changed | EVERY2: pitch changed |
|---|---|---|---|---|---|
| P (plain) | 180,790 | 1,032 (0.6%) | 889 | 1,087 (0.6%) | 873 |
| R (real) | 182,743 | 1,098 (0.6%) | 888 | 1,146 (0.6%) | 900 |
| TF (two-fastball games, all) | 202,234 | 619 (0.3%) | 536 | 481 (0.2%) | 419 |

## By count, World P (plain)

| Count | Calls | Calls changed | Pitch changed | Rule states | Of them changed | Grades everywhere: calls changed (strike grade) | (strike and confidence grades) |
|---|---|---|---|---|---|---|---|
| 0-0 | 48,600 | 0 | 0 | 0 | 0 | 225 | 219 |
| 0-1 | 21,685 | 0 | 0 | 0 | 0 | 156 | 188 |
| 0-2 | 11,126 | 0 | 0 | 0 | 0 | 54 | 43 |
| 1-0 | 20,366 | 0 | 0 | 0 | 0 | 127 | 142 |
| 1-1 | 16,953 | 0 | 0 | 0 | 0 | 103 | 99 |
| 1-2 | 14,730 | 0 | 0 | 0 | 0 | 105 | 82 |
| 2-0 | 7,855 | 0 | 0 | 0 | 0 | 61 | 53 |
| 2-1 | 9,870 | 0 | 0 | 0 | 0 | 59 | 73 |
| 2-2 | 12,520 | 0 | 0 | 0 | 0 | 91 | 91 |
| 3-0 | 3,042 | 288 | 288 | 3,042 | 288 | 0 | 0 |
| 3-1 | 5,296 | 334 | 334 | 5,296 | 334 | 0 | 0 |
| 3-2 | 8,747 | 0 | 0 | 0 | 0 | 51 | 97 |

## By count, World R (real)

| Count | Calls | Calls changed | Pitch changed | Rule states | Of them changed | Grades everywhere: calls changed (strike grade) | (strike and confidence grades) |
|---|---|---|---|---|---|---|---|
| 0-0 | 48,600 | 0 | 0 | 0 | 0 | 214 | 223 |
| 0-1 | 21,509 | 0 | 0 | 0 | 0 | 155 | 177 |
| 0-2 | 10,832 | 0 | 0 | 0 | 0 | 47 | 46 |
| 1-0 | 20,462 | 0 | 0 | 0 | 0 | 148 | 146 |
| 1-1 | 17,596 | 0 | 0 | 0 | 0 | 101 | 96 |
| 1-2 | 14,345 | 0 | 0 | 0 | 0 | 120 | 109 |
| 2-0 | 8,472 | 0 | 0 | 0 | 0 | 75 | 77 |
| 2-1 | 10,402 | 0 | 0 | 0 | 0 | 81 | 79 |
| 2-2 | 12,385 | 0 | 0 | 0 | 0 | 90 | 103 |
| 3-0 | 3,359 | 275 | 275 | 3,359 | 275 | 0 | 0 |
| 3-1 | 5,739 | 320 | 320 | 5,739 | 320 | 0 | 0 |
| 3-2 | 9,042 | 22 | 22 | 567 | 22 | 67 | 90 |

## By count, two-fastball games

| Count | Calls | Calls changed | Pitch changed | Rule states | Of them changed | Grades everywhere: calls changed (strike grade) | (strike and confidence grades) |
|---|---|---|---|---|---|---|---|
| 0-0 | 54,000 | 0 | 0 | 0 | 0 | 138 | 113 |
| 0-1 | 23,003 | 0 | 0 | 0 | 0 | 61 | 48 |
| 0-2 | 11,171 | 0 | 0 | 0 | 0 | 46 | 25 |
| 1-0 | 23,441 | 0 | 0 | 0 | 0 | 77 | 65 |
| 1-1 | 18,999 | 0 | 0 | 0 | 0 | 65 | 58 |
| 1-2 | 15,670 | 0 | 0 | 0 | 0 | 63 | 35 |
| 2-0 | 9,628 | 0 | 0 | 0 | 0 | 48 | 48 |
| 2-1 | 11,460 | 0 | 0 | 0 | 0 | 34 | 30 |
| 2-2 | 13,982 | 0 | 0 | 0 | 0 | 64 | 41 |
| 3-0 | 3,940 | 339 | 339 | 3,940 | 339 | 0 | 0 |
| 3-1 | 6,580 | 273 | 273 | 6,580 | 273 | 0 | 0 |
| 3-2 | 10,360 | 16 | 16 | 312 | 16 | 23 | 18 |

Checks: every_change_in_a_rule_state ok; rule_holds_in_every_rule_state ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 17 of 17 part files equal to the parallel run's.
