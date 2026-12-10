# V1.4 job 10k: whole games, START's engine against job 10k's (same bundle, same states and seeds)

Engines: START `af5657a43f8a9d1a856a43198076583dc0f6e991ca227e08bfe772efd14ff28d`; new `b3b1305663abb4b7f7eb7c4ba7c4853c355c94e4a97e5011b5fa037080e5655d`. Bundle own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 4ee2e857dddde65f1fa4bc28dea44691f0d02856. Job 10e's games (tasks 0-17 World P plain, 18-107 World R real 2022-23 game situations), played by START's engine; the new engine called on every state with the same seed. A call changes when pitch, intent or spot differs.

| World | Calls | Calls changed | Draws changed | Other fields changed | Labels changed | Changed labels that are not the setup 4 rewording | Changed labels on a third-or-later off-speed pitch in a row | Hard-rule breaks (both engines) |
|---|---|---|---|---|---|---|---|---|
| P (plain) | 182,673 | 0 | 0 | 0 | 7,084 (with "(he's seen this one)" 875) | 0 | 3,512 | 0 of 365,346 |
| R (real) | 185,239 | 0 | 0 | 0 | 7,643 (with "(he's seen this one)" 1,362) | 0 | 3,990 | 0 of 370,478 |

Changed labels, old -> new:
- World P:
  - 6,209: Good setup pitch: second off-speed in a row sets up the fastball. -> Off-speed again: sets up the fastball.
  - 875: Good setup pitch: second off-speed in a row sets up the fastball (he's seen this one). -> Off-speed again: sets up the fastball (he's seen this one).
- World R:
  - 6,281: Good setup pitch: second off-speed in a row sets up the fastball. -> Off-speed again: sets up the fastball.
  - 1,362: Good setup pitch: second off-speed in a row sets up the fastball (he's seen this one). -> Off-speed again: sets up the fastball (he's seen this one).

Checks: zero_calls_changed ok; zero_draws_changed ok; zero_other_fields ok; every_label_is_the_rewording ok; hard_rules ok; headers_match_rows ok; serial_equals_parallel ok. Serial run: 11 of 11 part files equal to the parallel run's.
