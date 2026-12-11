# Report T2: calls changed in whole games (written by v14/today2/games_summary.js)

| Games | Calls | 2x changes | One-for-one changes |
|---|---|---|---|
| World P (plain) | 182,126 | 20,440 (11.2%) | 29,338 (16.1%) |
| World R (real) | 184,161 | 21,332 (11.6%) | 30,996 (16.8%) |

| Games | Where | 2x | One-for-one |
|---|---|---|---|
| P | 3-0 / 3-1 or bases loaded with 3 balls (8,762 calls) | 954 | 1,265 |
| P | pitch changed (of all changes) | 18,770 | 26,899 |
| R | 3-0 / 3-1 or bases loaded with 3 balls (10,122 calls) | 1,042 | 1,316 |
| R | pitch changed (of all changes) | 19,327 | 28,106 |

**By count** (calls changed / calls at that count)

| Count | P 2x | P one | R 2x | R one |
|---|---|---|---|---|
| 0-0 | 4,429 / 48,600 | 6,459 | 4,614 / 48,600 | 6,808 |
| 0-1 | 2,506 / 20,968 | 3,650 | 2,582 / 20,864 | 3,789 |
| 0-2 | 837 / 10,240 | 1,261 | 890 / 10,031 | 1,339 |
| 1-0 | 2,548 / 21,139 | 3,655 | 2,787 / 21,195 | 4,065 |
| 1-1 | 1,734 / 17,464 | 2,542 | 1,842 / 18,084 | 2,751 |
| 1-2 | 1,939 / 14,666 | 2,768 | 1,683 / 14,094 | 2,486 |
| 2-0 | 1,353 / 8,139 | 1,866 | 1,500 / 8,789 | 2,106 |
| 2-1 | 1,370 / 10,176 | 1,995 | 1,561 / 10,879 | 2,266 |
| 2-2 | 1,641 / 12,688 | 2,321 | 1,712 / 12,726 | 2,531 |
| 3-0 | 380 / 3,199 | 521 | 399 / 3,489 | 501 |
| 3-1 | 574 / 5,563 | 744 | 597 / 6,014 | 749 |
| 3-2 | 1,129 / 9,284 | 1,556 | 1,165 / 9,396 | 1,605 |

Bases loaded at 3-2: P 0 calls (2x 0, one 0); R 619 calls (2x 46, one 66).

Check 4 (measured size reproduces START, every field, every state): holds (P calls changed 0, results differing 0; R 0, 0). Part counters match rows: true.
Check 5 (serial equals parallel): holds (6 of 6 part files the same: part_000.jsonl, part_009.jsonl, part_017.jsonl, part_018.jsonl, part_062.jsonl, part_107.jsonl).
