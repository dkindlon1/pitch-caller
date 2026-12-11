# V1.4 job 10r: whole games, START's engine (job 10q's) against job 10r's (same bundle, same states and seeds)

Engines: START `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0`; new `db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0`; NOFILTER = START's text without job 10o's filter line. Bundle own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 3056f08433506ec30645e12e62b3cc97830a0f96. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine and NOFILTER called on every state with the same seed and no coach choices. A call changes when pitch, intent or spot differs. "Exempt" = one of the five counts (0-0, 1-0, 1-1, 2-0, 2-1) with pitch-around in force or a coach chase spot (none here: no coach choices). "Rule state" = bases loaded with three balls, or 3-0 / 3-1 (the best strike pitch decides there).

| World | Calls | Calls changed | Pitch changed | Draws changed | Other fields changed | Exempt states | Of them changed | Rule states | Of them changed | Changes outside exempt states | NEW differs from NOFILTER (exempt states) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P (plain) | 180,740 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 8,348 | 0 | 0 | 0 | 0 of 361,480 |
| R (real) | 182,792 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 9,679 | 0 | 0 | 0 | 0 of 365,584 |
| TF (two-fastball games, all) | 202,096 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 10,837 | 0 | 0 | 0 | 0 of 404,192 |
| TF: alone 10 P | 20,054 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 990 | 0 | 0 | 0 | 0 of 40,108 |
| TF: alone 10 R | 20,419 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,143 | 0 | 0 | 0 | 0 of 40,838 |
| TF: change 10-8 P | 20,323 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,061 | 0 | 0 | 0 | 0 of 40,646 |
| TF: change 8-10 P | 20,063 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,011 | 0 | 0 | 0 | 0 of 40,126 |
| TF: change 10-8 R | 20,469 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,210 | 0 | 0 | 0 | 0 of 40,938 |
| TF: change 8-10 R | 20,348 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,146 | 0 | 0 | 0 | 0 of 40,696 |
| TF: change 10-2 P | 20,076 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,022 | 0 | 0 | 0 | 0 of 40,152 |
| TF: change 2-10 P | 19,916 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 970 | 0 | 0 | 0 | 0 of 39,832 |
| TF: change 10-2 R | 20,200 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,147 | 0 | 0 | 0 | 0 of 40,400 |
| TF: change 2-10 R | 20,228 | 0 (0.0%) | 0 | 0 | 0 | 0 | 0 | 1,137 | 0 | 0 | 0 | 0 of 40,456 |
Pitch mix at the rule states (app kind of the call), old -> new: P CB 1,006 -> 1,006; CH 2,293 -> 2,293; FB 2,765 -> 2,765; FC 344 -> 344; SI 614 -> 614; SL 1,326 -> 1,326; R CB 1,310 -> 1,310; CH 2,658 -> 2,658; FB 3,084 -> 3,084; FC 389 -> 389; SI 697 -> 697; SL 1,541 -> 1,541; TF CH 3,616 -> 3,616; FB 2,501 -> 2,501; FC 124 -> 124; SI 1,200 -> 1,200; SL 3,396 -> 3,396. New call not a fastball at the rule states (START): P 4,625 (4,625), R 5,509 (5,509), TF 7,012 (7,012).

## By count, World P (plain)

| Count | Calls | Calls changed | Pitch changed | Exempt states | Of them changed |
|---|---|---|---|---|---|
| 0-0 | 48,600 | 0 | 0 | 0 | 0 |
| 0-1 | 21,675 | 0 | 0 | 0 | 0 |
| 0-2 | 11,117 | 0 | 0 | 0 | 0 |
| 1-0 | 20,384 | 0 | 0 | 0 | 0 |
| 1-1 | 16,950 | 0 | 0 | 0 | 0 |
| 1-2 | 14,745 | 0 | 0 | 0 | 0 |
| 2-0 | 7,861 | 0 | 0 | 0 | 0 |
| 2-1 | 9,881 | 0 | 0 | 0 | 0 |
| 2-2 | 12,502 | 0 | 0 | 0 | 0 |
| 3-0 | 3,044 | 0 | 0 | 0 | 0 |
| 3-1 | 5,304 | 0 | 0 | 0 | 0 |
| 3-2 | 8,677 | 0 | 0 | 0 | 0 |

## By count, World R (real)

| Count | Calls | Calls changed | Pitch changed | Exempt states | Of them changed |
|---|---|---|---|---|---|
| 0-0 | 48,600 | 0 | 0 | 0 | 0 |
| 0-1 | 21,503 | 0 | 0 | 0 | 0 |
| 0-2 | 10,824 | 0 | 0 | 0 | 0 |
| 1-0 | 20,476 | 0 | 0 | 0 | 0 |
| 1-1 | 17,611 | 0 | 0 | 0 | 0 |
| 1-2 | 14,354 | 0 | 0 | 0 | 0 |
| 2-0 | 8,473 | 0 | 0 | 0 | 0 |
| 2-1 | 10,426 | 0 | 0 | 0 | 0 |
| 2-2 | 12,387 | 0 | 0 | 0 | 0 |
| 3-0 | 3,351 | 0 | 0 | 0 | 0 |
| 3-1 | 5,747 | 0 | 0 | 0 | 0 |
| 3-2 | 9,040 | 0 | 0 | 0 | 0 |

## By count, two-fastball games

| Count | Calls | Calls changed | Pitch changed | Exempt states | Of them changed |
|---|---|---|---|---|---|
| 0-0 | 54,000 | 0 | 0 | 0 | 0 |
| 0-1 | 22,993 | 0 | 0 | 0 | 0 |
| 0-2 | 11,169 | 0 | 0 | 0 | 0 |
| 1-0 | 23,424 | 0 | 0 | 0 | 0 |
| 1-1 | 18,982 | 0 | 0 | 0 | 0 |
| 1-2 | 15,645 | 0 | 0 | 0 | 0 |
| 2-0 | 9,614 | 0 | 0 | 0 | 0 |
| 2-1 | 11,458 | 0 | 0 | 0 | 0 |
| 2-2 | 13,959 | 0 | 0 | 0 | 0 |
| 3-0 | 3,931 | 0 | 0 | 0 | 0 |
| 3-1 | 6,585 | 0 | 0 | 0 | 0 |
| 3-2 | 10,336 | 0 | 0 | 0 | 0 |

Checks: every_change_in_an_exempt_state ok; new_equals_nofilter_on_exempt_states ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 17 of 17 part files equal to the parallel run's.
