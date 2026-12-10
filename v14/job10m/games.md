# V1.4 job 10m: whole games, START's engine against job 10m's (same bundle, same states and seeds)

Engines: START `b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c`; new `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee`. Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 47ec655efc63ea7800e6b5edaf75f949f1379c8e. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine called on every state with the same seed. A call changes when pitch, intent or spot differs. "BL3" = bases loaded with three balls (a walk forces in a run).

| World | Calls | Calls changed | Draws changed | Other fields changed | Changes outside BL3 | BL3 states | BL3 calls changed | BL3 changed by count (3-0 / 3-1 / 3-2) | START already the best strike pitch (BL3) | Rule check fails (BL3) | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| P (plain) | 182,673 | 0 | 0 | 0 | 0 | 0 | 0 | 0 of 0 / 0 of 0 / 0 of 0 | 0 of 0 | 0 | 0 of 365,346 |
| R (real) | 185,239 | 478 | 1,090 | 1,090 | 0 | 1,090 | 478 | 23 of 161 / 44 of 329 / 411 of 600 | 621 of 1,090 | 0 | 0 of 370,478 |
| TF (two-fastball games, all) | 203,453 | 264 | 619 | 619 | 0 | 619 | 264 | 33 of 96 / 45 of 190 / 186 of 333 | 355 of 619 | 0 | 0 of 406,906 |
| TF: alone 10 P | 20,136 | 0 | 0 | 0 | 0 | 0 | 0 | 0 of 0 / 0 of 0 / 0 of 0 | 0 of 0 | 0 | 0 of 40,272 |
| TF: alone 10 R | 20,564 | 59 | 123 | 123 | 0 | 123 | 59 | 7 of 19 / 11 of 37 / 41 of 67 | 64 of 123 | 0 | 0 of 41,128 |
| TF: change 10-8 P | 20,329 | 0 | 0 | 0 | 0 | 0 | 0 | 0 of 0 / 0 of 0 / 0 of 0 | 0 of 0 | 0 | 0 of 40,658 |
| TF: change 8-10 P | 20,320 | 0 | 0 | 0 | 0 | 0 | 0 | 0 of 0 / 0 of 0 / 0 of 0 | 0 of 0 | 0 | 0 of 40,640 |
| TF: change 10-8 R | 20,758 | 42 | 128 | 128 | 0 | 128 | 42 | 4 of 19 / 8 of 40 / 30 of 69 | 86 of 128 | 0 | 0 of 41,516 |
| TF: change 8-10 R | 20,544 | 48 | 114 | 114 | 0 | 114 | 48 | 11 of 20 / 8 of 38 / 29 of 56 | 66 of 114 | 0 | 0 of 41,088 |
| TF: change 10-2 P | 19,994 | 0 | 0 | 0 | 0 | 0 | 0 | 0 of 0 / 0 of 0 / 0 of 0 | 0 of 0 | 0 | 0 of 39,988 |
| TF: change 2-10 P | 20,008 | 0 | 0 | 0 | 0 | 0 | 0 | 0 of 0 / 0 of 0 / 0 of 0 | 0 of 0 | 0 | 0 of 40,016 |
| TF: change 10-2 R | 20,444 | 54 | 126 | 126 | 0 | 126 | 54 | 5 of 19 / 9 of 39 / 40 of 68 | 72 of 126 | 0 | 0 of 40,888 |
| TF: change 2-10 R | 20,356 | 61 | 128 | 128 | 0 | 128 | 61 | 6 of 19 / 9 of 36 / 46 of 73 | 67 of 128 | 0 | 0 of 40,712 |

Pitch mix in BL3 states (count, pitch, intent), old -> new:
- World P:
  - no bases-loaded three-ball states
- World R:
  - 3-0 Changeup strike: old 16, new 30
  - 3-0 Curveball strike: old 50, new 50
  - 3-0 Cutter strike: old 3, new 2
  - 3-0 Fastball strike: old 37, new 27
  - 3-0 Sinker strike: old 11, new 2
  - 3-0 Slider strike: old 43, new 49
  - 3-0 Splitter strike: old 1, new 1
  - 3-1 Changeup strike: old 84, new 96
  - 3-1 Curveball strike: old 55, new 73
  - 3-1 Cutter strike: old 19, new 13
  - 3-1 Fastball strike: old 114, new 86
  - 3-1 Sinker strike: old 5, new 4
  - 3-1 Slider strike: old 46, new 51
  - 3-1 Splitter strike: old 6, new 6
  - 3-2 Changeup strike: old 217, new 72
  - 3-2 Curveball strike: old 106, new 5
  - 3-2 Cutter strike: old 7, new 58
  - 3-2 Fastball strike: old 107, new 366
  - 3-2 Sinker strike: old 2, new 29
  - 3-2 Slider chase_down: old 55, new 0
  - 3-2 Slider strike: old 82, new 59
  - 3-2 Splitter chase_down: old 3, new 0
  - 3-2 Splitter strike: old 21, new 11
- Two-fastball games:
  - 3-0 Changeup strike: old 14, new 38
  - 3-0 Cutter strike: old 12, new 0
  - 3-0 Fastball strike: old 18, new 16
  - 3-0 Sinker strike: old 11, new 4
  - 3-0 Slider strike: old 41, new 38
  - 3-1 Changeup strike: old 97, new 117
  - 3-1 Cutter strike: old 30, new 8
  - 3-1 Fastball strike: old 48, new 45
  - 3-1 Sinker strike: old 7, new 3
  - 3-1 Slider strike: old 8, new 17
  - 3-2 Changeup strike: old 194, new 69
  - 3-2 Cutter strike: old 44, new 59
  - 3-2 Fastball strike: old 46, new 179
  - 3-2 Sinker strike: old 2, new 24
  - 3-2 Slider strike: old 47, new 2

Mixed calls and their top call's share of the draw (section 8 of the prompt; shown, not judged):

| World | START mixed calls | START top call at 90% or more | New mixed calls | New top call at 90% or more |
|---|---|---|---|---|
| P (plain) | 57,989 | 5,299 (9.1%) | 57,989 | 5,299 (9.1%) |
| R (real) | 76,766 | 5,593 (7.3%) | 76,644 | 5,577 (7.3%) |
| TF (two-fastball games, all) | 115,284 | 5,141 (4.5%) | 115,136 | 5,129 (4.5%) |

Checks: every_change_in_a_bases_loaded_three_ball_state ok; rule_holds_in_every_bases_loaded_three_ball_state ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 17 of 17 part files equal to the parallel run's.
