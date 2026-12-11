# V1.4 job 10p: whole games, START's engine (job 10o's) against job 10p's (same bundle, same states and seeds)

Engines: START `46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b`; new `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249`; DOUBLE = START's text with piece 2's size doubled. Bundle own hash 7820f9fffbbd2e66618c5a596fb6faf11f5a45b00c0eb1168f10b5e08a848c1f, sha256 dca86f5bc47ca9144b3cf6c60662dea824be950b513518c5d1e4528efe624dc9. Script commit 74a5c62b37b263531ab358bf6029ae8ffbece312. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine and DOUBLE called on every state with the same seed and no coach choices. A call changes when pitch, intent or spot differs. "Touched" = this pitcher has today's record for a pitch in his arsenal (piece 2 in use). "Rule state" = bases loaded with three balls, or 3-0 / 3-1 (the best strike pitch decides there).

| World | Calls | Calls changed | Pitch changed | Draws changed | Other fields changed | Touched states | Of them changed | Rule states | Of them changed | Changes outside touched states | NEW differs from DOUBLE | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P (plain) | 182,126 | 20,440 (11.2%) | 18,770 | 179,415 | 180,326 | 180,326 | 20,440 | 8,762 | 954 | 0 | 0 | 0 of 364,252 |
| R (real) | 184,161 | 21,332 (11.6%) | 19,327 | 181,539 | 182,361 | 182,361 | 21,332 | 10,122 | 1,042 | 0 | 0 | 0 of 368,322 |
| TF (two-fastball games, all) | 203,078 | 29,054 (14.3%) | 26,623 | 197,433 | 199,478 | 199,478 | 29,054 | 10,915 | 493 | 0 | 0 | 0 of 406,156 |
| TF: alone 10 P | 20,222 | 2,978 (14.7%) | 2,746 | 19,888 | 20,022 | 20,022 | 2,978 | 994 | 0 | 0 | 0 | 0 of 40,444 |
| TF: alone 10 R | 20,539 | 3,024 (14.7%) | 2,711 | 20,211 | 20,339 | 20,339 | 3,024 | 1,143 | 0 | 0 | 0 | 0 of 41,078 |
| TF: change 10-8 P | 20,336 | 2,777 (13.7%) | 2,578 | 19,764 | 19,936 | 19,936 | 2,777 | 1,038 | 76 | 0 | 0 | 0 of 40,672 |
| TF: change 8-10 P | 20,289 | 3,068 (15.1%) | 2,832 | 19,741 | 19,889 | 19,889 | 3,068 | 1,049 | 58 | 0 | 0 | 0 of 40,578 |
| TF: change 10-8 R | 20,667 | 2,676 (12.9%) | 2,413 | 20,116 | 20,267 | 20,267 | 2,676 | 1,207 | 64 | 0 | 0 | 0 of 41,334 |
| TF: change 8-10 R | 20,423 | 2,741 (13.4%) | 2,470 | 19,904 | 20,023 | 20,023 | 2,741 | 1,172 | 67 | 0 | 0 | 0 of 40,846 |
| TF: change 10-2 P | 19,948 | 2,968 (14.9%) | 2,762 | 19,240 | 19,548 | 19,548 | 2,968 | 1,014 | 60 | 0 | 0 | 0 of 39,896 |
| TF: change 2-10 P | 20,048 | 2,826 (14.1%) | 2,648 | 19,300 | 19,648 | 19,648 | 2,826 | 990 | 52 | 0 | 0 | 0 of 40,096 |
| TF: change 10-2 R | 20,400 | 2,986 (14.6%) | 2,702 | 19,742 | 20,000 | 20,000 | 2,986 | 1,151 | 51 | 0 | 0 | 0 of 40,800 |
| TF: change 2-10 R | 20,206 | 3,010 (14.9%) | 2,761 | 19,527 | 19,806 | 19,806 | 3,010 | 1,157 | 65 | 0 | 0 | 0 of 40,412 |

Report T2's 2x column (the same World P / R games, START's engine asked with the 2x bundle variant; shown, not judged): P 182,126 calls, 20,440 changed (pitch 18,770), rule states 8,762 with 954 changed; R 184,161 calls, 21,332 changed (pitch 19,327), rule states 10,122 with 1,042 changed.

Pitch mix at the rule states (app kind of the call), old -> new: P CB 1,014 -> 1,138; CH 1,995 -> 2,567; FB 3,158 -> 2,643; FC 491 -> 359; SI 727 -> 609; SL 1,377 -> 1,446; R CB 1,375 -> 1,561; CH 2,479 -> 3,072; FB 3,381 -> 2,814; FC 476 -> 369; SI 800 -> 649; SL 1,611 -> 1,657; TF CH 3,778 -> 4,171; FB 2,474 -> 2,246; FC 107 -> 107; SI 1,448 -> 1,183; SL 3,108 -> 3,208. New call not a fastball at the rule states (START): P 5,151 (4,386), R 6,290 (5,465), TF 7,379 (6,886).

## By count, World P (plain)

| Count | Calls | Calls changed | Pitch changed | Touched states (today's record) | Of them changed | T2 2x: calls / changed |
|---|---|---|---|---|---|---|
| 0-0 | 48,600 | 4,429 | 4,429 | 46,800 | 4,429 | 48,600 / 4,429 |
| 0-1 | 20,968 | 2,506 | 2,076 | 20,968 | 2,506 | 20,968 / 2,506 |
| 0-2 | 10,240 | 837 | 650 | 10,240 | 837 | 10,240 / 837 |
| 1-0 | 21,139 | 2,548 | 2,548 | 21,139 | 2,548 | 21,139 / 2,548 |
| 1-1 | 17,464 | 1,734 | 1,730 | 17,464 | 1,734 | 17,464 / 1,734 |
| 1-2 | 14,666 | 1,939 | 1,348 | 14,666 | 1,939 | 14,666 / 1,939 |
| 2-0 | 8,139 | 1,353 | 1,353 | 8,139 | 1,353 | 8,139 / 1,353 |
| 2-1 | 10,176 | 1,370 | 1,370 | 10,176 | 1,370 | 10,176 / 1,370 |
| 2-2 | 12,688 | 1,641 | 1,238 | 12,688 | 1,641 | 12,688 / 1,641 |
| 3-0 | 3,199 | 380 | 380 | 3,199 | 380 | 3,199 / 380 |
| 3-1 | 5,563 | 574 | 574 | 5,563 | 574 | 5,563 / 574 |
| 3-2 | 9,284 | 1,129 | 1,074 | 9,284 | 1,129 | 9,284 / 1,129 |

## By count, World R (real)

| Count | Calls | Calls changed | Pitch changed | Touched states (today's record) | Of them changed | T2 2x: calls / changed |
|---|---|---|---|---|---|---|
| 0-0 | 48,600 | 4,614 | 4,610 | 46,800 | 4,614 | 48,600 / 4,614 |
| 0-1 | 20,864 | 2,582 | 2,098 | 20,864 | 2,582 | 20,864 / 2,582 |
| 0-2 | 10,031 | 890 | 553 | 10,031 | 890 | 10,031 / 890 |
| 1-0 | 21,195 | 2,787 | 2,787 | 21,195 | 2,787 | 21,195 / 2,787 |
| 1-1 | 18,084 | 1,842 | 1,835 | 18,084 | 1,842 | 18,084 / 1,842 |
| 1-2 | 14,094 | 1,683 | 1,092 | 14,094 | 1,683 | 14,094 / 1,683 |
| 2-0 | 8,789 | 1,500 | 1,500 | 8,789 | 1,500 | 8,789 / 1,500 |
| 2-1 | 10,879 | 1,561 | 1,561 | 10,879 | 1,561 | 10,879 / 1,561 |
| 2-2 | 12,726 | 1,712 | 1,206 | 12,726 | 1,712 | 12,726 / 1,712 |
| 3-0 | 3,489 | 399 | 399 | 3,489 | 399 | 3,489 / 399 |
| 3-1 | 6,014 | 597 | 597 | 6,014 | 597 | 6,014 / 597 |
| 3-2 | 9,396 | 1,165 | 1,089 | 9,396 | 1,165 | 9,396 / 1,165 |

## By count, two-fastball games

| Count | Calls | Calls changed | Pitch changed | Touched states (today's record) | Of them changed |
|---|---|---|---|---|---|
| 0-0 | 54,000 | 7,056 | 7,056 | 50,400 | 7,056 |
| 0-1 | 22,358 | 2,952 | 2,444 | 22,358 | 2,952 |
| 0-2 | 10,389 | 1,422 | 1,041 | 10,389 | 1,422 |
| 1-0 | 24,162 | 3,791 | 3,791 | 24,162 | 3,791 |
| 1-1 | 19,412 | 2,421 | 2,420 | 19,412 | 2,421 |
| 1-2 | 15,359 | 2,967 | 1,988 | 15,359 | 2,967 |
| 2-0 | 9,821 | 2,081 | 2,081 | 9,821 | 2,081 |
| 2-1 | 11,797 | 2,125 | 2,125 | 11,797 | 2,125 |
| 2-2 | 14,335 | 2,483 | 1,972 | 14,335 | 2,483 |
| 3-0 | 3,939 | 237 | 237 | 3,939 | 237 |
| 3-1 | 6,639 | 244 | 244 | 6,639 | 244 |
| 3-2 | 10,867 | 1,275 | 1,224 | 10,867 | 1,275 |

Checks: every_change_in_a_touched_state ok; new_equals_double ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 17 of 17 part files equal to the parallel run's.
