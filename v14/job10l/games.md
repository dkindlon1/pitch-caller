# V1.4 job 10l: whole games, START's engine against job 10l's (same bundle, same states and seeds)

Engines: START `539cc9cd0611eada1d18758f04e473f78d5149d95d837c63b77c2063bf6fc955`; new `b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c`. Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 3b56b088e3d9e46d89c610b9c06434d70a36a68a. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations) and E3's two-fastball games (tasks 108-167 of v14/job10j/games.js: pitcher 10 alone; pitching changes 10-8, 8-10, 10-2, 2-10), played by START's engine; the new engine called on every state with the same seed. A call changes when pitch, intent or spot differs.

| World | Calls | Calls changed | Draws changed | Other fields changed | Labels changed | Changed labels that are not the setup 4 rewording | Changed labels on a third-or-later off-speed pitch in a row | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
| P (plain) | 182,673 | 0 | 0 | 0 | 7,084 (with "(he's seen this one)" 875) | 0 | 3,512 | 0 of 365,346 |
| R (real) | 185,239 | 0 | 0 | 0 | 7,643 (with "(he's seen this one)" 1,362) | 0 | 3,990 | 0 of 370,478 |
| TF (two-fastball games, all) | 203,453 | 0 | 0 | 0 | 8,230 (with "(he's seen this one)" 1,532) | 0 | 3,231 | 0 of 406,906 |
| TF: alone 10 P | 20,136 | 0 | 0 | 0 | 1,152 (with "(he's seen this one)" 196) | 0 | 409 | 0 of 40,272 |
| TF: alone 10 R | 20,564 | 0 | 0 | 0 | 1,564 (with "(he's seen this one)" 331) | 0 | 671 | 0 of 41,128 |
| TF: change 10-8 P | 20,329 | 0 | 0 | 0 | 587 (with "(he's seen this one)" 61) | 0 | 189 | 0 of 40,658 |
| TF: change 8-10 P | 20,320 | 0 | 0 | 0 | 641 (with "(he's seen this one)" 140) | 0 | 241 | 0 of 40,640 |
| TF: change 10-8 R | 20,758 | 0 | 0 | 0 | 787 (with "(he's seen this one)" 82) | 0 | 301 | 0 of 41,516 |
| TF: change 8-10 R | 20,544 | 0 | 0 | 0 | 785 (with "(he's seen this one)" 230) | 0 | 349 | 0 of 41,088 |
| TF: change 10-2 P | 19,994 | 0 | 0 | 0 | 587 (with "(he's seen this one)" 61) | 0 | 189 | 0 of 39,988 |
| TF: change 2-10 P | 20,008 | 0 | 0 | 0 | 566 (with "(he's seen this one)" 132) | 0 | 227 | 0 of 40,016 |
| TF: change 10-2 R | 20,444 | 0 | 0 | 0 | 787 (with "(he's seen this one)" 82) | 0 | 301 | 0 of 40,888 |
| TF: change 2-10 R | 20,356 | 0 | 0 | 0 | 774 (with "(he's seen this one)" 217) | 0 | 354 | 0 of 40,712 |

Changed labels, old -> new:
- World P:
  - 6,209: Off-speed again: sets up the fastball. -> Good setup pitch: off-speed again sets up the fastball.
  - 875: Off-speed again: sets up the fastball (he's seen this one). -> Good setup pitch: off-speed again sets up the fastball (he's seen this one).
- World R:
  - 6,281: Off-speed again: sets up the fastball. -> Good setup pitch: off-speed again sets up the fastball.
  - 1,362: Off-speed again: sets up the fastball (he's seen this one). -> Good setup pitch: off-speed again sets up the fastball (he's seen this one).
- Two-fastball games:
  - 6,698: Off-speed again: sets up the fastball. -> Good setup pitch: off-speed again sets up the fastball.
  - 1,532: Off-speed again: sets up the fastball (he's seen this one). -> Good setup pitch: off-speed again sets up the fastball (he's seen this one).

Checks: zero_calls_changed ok; zero_draws_changed ok; zero_other_fields ok; every_label_is_the_rewording ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 17 of 17 part files equal to the parallel run's.
