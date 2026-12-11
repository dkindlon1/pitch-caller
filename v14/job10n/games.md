# V1.4 job 10n: whole games, START's engine against job 10n's (same bundle, same states and seeds)

Engines: START `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee`; new `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95`. Bundle own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 6eac296219628d6d96084b80c964c544521d1ab4. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine called on every state with the same seed. A call changes when pitch, intent or spot differs. "Rule state" = 3-0 or 3-1 (no coach choices, so pitch-around is never in force), or bases loaded with three balls (BL3, which adds 3-2).

| World | Calls | Calls changed | Draws changed | Other fields changed | Changes outside a rule state | Rule states | Rule-state calls changed | Changed by count (3-0 / 3-1 / 3-2) | Of them bases loaded (3-0 / 3-1 / 3-2) | New call not a fastball (START) | START already the best strike pitch | Rule check fails | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P (plain) | 182,673 | 2,817 | 8,845 | 8,845 | 0 | 8,845 | 2,817 | 1,161 of 3,222 / 1,656 of 5,623 / 0 of 0 | 0 of 0 / 0 of 0 / 0 of 0 | 4,704 (5,014) | 6,028 of 8,845 | 0 | 0 of 365,346 |
| R (real) | 185,286 | 3,864 | 9,639 | 9,639 | 0 | 10,447 | 3,864 | 1,505 of 3,580 / 2,161 of 6,220 / 198 of 647 | 52 of 161 / 82 of 332 / 198 of 647 | 5,746 (6,485) | 6,583 of 10,447 | 0 | 0 of 370,572 |
| TF (two-fastball games, all) | 203,483 | 5,404 | 10,692 | 10,692 | 0 | 11,083 | 5,404 | 1,889 of 3,976 / 3,337 of 6,736 / 178 of 371 | 23 of 96 / 64 of 189 / 178 of 371 | 7,135 (5,677) | 5,679 of 11,083 | 0 | 0 of 406,966 |
| TF: alone 10 P | 20,136 | 550 | 990 | 990 | 0 | 990 | 550 | 192 of 368 / 358 of 622 / 0 of 0 | 0 of 0 / 0 of 0 / 0 of 0 | 698 (410) | 440 of 990 | 0 | 0 of 40,272 |
| TF: alone 10 R | 20,568 | 626 | 1,105 | 1,105 | 0 | 1,181 | 626 | 222 of 402 / 367 of 706 / 37 of 73 | 5 of 19 / 11 of 37 / 37 of 73 | 817 (590) | 555 of 1,181 | 0 | 0 of 41,136 |
| TF: change 10-8 P | 20,329 | 479 | 1,038 | 1,038 | 0 | 1,038 | 479 | 171 of 389 / 308 of 649 / 0 of 0 | 0 of 0 / 0 of 0 / 0 of 0 | 584 (585) | 559 of 1,038 | 0 | 0 of 40,658 |
| TF: change 8-10 P | 20,320 | 523 | 1,046 | 1,046 | 0 | 1,046 | 523 | 182 of 391 / 341 of 655 / 0 of 0 | 0 of 0 / 0 of 0 / 0 of 0 | 617 (525) | 523 of 1,046 | 0 | 0 of 40,640 |
| TF: change 10-8 R | 20,761 | 567 | 1,155 | 1,155 | 0 | 1,238 | 567 | 183 of 429 / 357 of 734 / 27 of 75 | 3 of 19 / 21 of 40 / 27 of 75 | 723 (785) | 671 of 1,238 | 0 | 0 of 41,522 |
| TF: change 8-10 R | 20,546 | 585 | 1,133 | 1,133 | 0 | 1,196 | 585 | 197 of 429 / 353 of 706 / 35 of 61 | 8 of 20 / 12 of 37 / 35 of 61 | 728 (694) | 611 of 1,196 | 0 | 0 of 41,092 |
| TF: change 10-2 P | 19,994 | 454 | 1,006 | 1,006 | 0 | 1,006 | 454 | 178 of 380 / 276 of 626 / 0 of 0 | 0 of 0 / 0 of 0 / 0 of 0 | 684 (484) | 552 of 1,006 | 0 | 0 of 39,988 |
| TF: change 2-10 P | 20,008 | 466 | 986 | 986 | 0 | 986 | 466 | 154 of 360 / 312 of 626 / 0 of 0 | 0 of 0 / 0 of 0 / 0 of 0 | 648 (400) | 520 of 986 | 0 | 0 of 40,016 |
| TF: change 10-2 R | 20,457 | 580 | 1,120 | 1,120 | 0 | 1,206 | 580 | 213 of 421 / 328 of 705 / 39 of 80 | 3 of 19 / 10 of 39 / 39 of 80 | 813 (632) | 626 of 1,206 | 0 | 0 of 40,914 |
| TF: change 2-10 R | 20,364 | 574 | 1,113 | 1,113 | 0 | 1,196 | 574 | 197 of 407 / 337 of 707 / 40 of 82 | 4 of 19 / 10 of 36 / 40 of 82 | 823 (572) | 622 of 1,196 | 0 | 0 of 40,728 |

Pitch mix in rule states (count, pitch, intent), old -> new:
- World P:
  - 3-0 Changeup strike: old 283, new 762
  - 3-0 Curveball strike: old 772, new 407
  - 3-0 Cutter strike: old 168, new 165
  - 3-0 Fastball strike: old 959, new 1,053
  - 3-0 Sinker strike: old 297, new 259
  - 3-0 Slider strike: old 720, new 517
  - 3-0 Splitter strike: old 23, new 59
  - 3-1 Changeup strike: old 1,744, new 1,214
  - 3-1 Curveball strike: old 576, new 694
  - 3-1 Cutter strike: old 316, new 296
  - 3-1 Fastball strike: old 1,924, new 1,937
  - 3-1 Sinker strike: old 167, new 431
  - 3-1 Slider strike: old 628, new 894
  - 3-1 Splitter strike: old 268, new 157
- World R:
  - 3-0 Changeup strike: old 743, new 856
  - 3-0 Curveball strike: old 879, new 499
  - 3-0 Cutter strike: old 121, new 163
  - 3-0 Fastball strike: old 811, new 1,137
  - 3-0 Sinker strike: old 217, new 283
  - 3-0 Slider strike: old 750, new 592
  - 3-0 Splitter strike: old 59, new 50
  - 3-1 Changeup strike: old 1,976, new 1,509
  - 3-1 Curveball strike: old 940, new 839
  - 3-1 Cutter strike: old 322, new 306
  - 3-1 Fastball strike: old 1,832, new 2,032
  - 3-1 Sinker strike: old 160, new 440
  - 3-1 Slider strike: old 816, new 951
  - 3-1 Splitter strike: old 174, new 143
  - 3-2 Changeup strike: old 74, new 124
  - 3-2 Curveball strike: old 6, new 90
  - 3-2 Cutter strike: old 57, new 40
  - 3-2 Fastball strike: old 412, new 258
  - 3-2 Sinker strike: old 30, new 42
  - 3-2 Slider strike: old 59, new 80
  - 3-2 Splitter strike: old 9, new 13
- Two-fastball games:
  - 3-0 Changeup strike: old 992, new 1,383
  - 3-0 Cutter strike: old 659, new 32
  - 3-0 Fastball strike: old 803, new 802
  - 3-0 Sinker strike: old 505, new 519
  - 3-0 Slider strike: old 1,017, new 1,240
  - 3-1 Changeup strike: old 3,330, new 2,528
  - 3-1 Cutter strike: old 1,287, new 116
  - 3-1 Fastball strike: old 1,541, new 1,499
  - 3-1 Sinker strike: old 314, new 836
  - 3-1 Slider strike: old 264, new 1,757
  - 3-2 Changeup strike: old 72, new 169
  - 3-2 Cutter strike: old 53, new 19
  - 3-2 Fastball strike: old 217, new 91
  - 3-2 Sinker strike: old 27, new 34
  - 3-2 Slider strike: old 2, new 58

Checks: every_change_in_a_rule_state ok; rule_holds_in_every_rule_state ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 17 of 17 part files equal to the parallel run's.
