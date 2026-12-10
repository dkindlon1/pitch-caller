# V1.4 job 10m: read-through for Drew, best strike pitch when a walk forces in a run (revision 23)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START 520a7fba `b8edccec9de971a3f6f47b43f062467e691cf8b81359017878d278b71248c31c` (engine_v14 job10l (contract rev 22)); new `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee` (engine_v14 job10m (contract rev 23)). Bundle (both sides) own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266, sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3. Script commit 47ec655efc63ea7800e6b5edaf75f949f1379c8e. Seed 20261205 for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d, 10f, 10g, 10i, 10k, 10j, 10l).

Checks: (a) old side equals job 10l's page: ok; (b) row 13 calls Fastball, strike, no spot: ok; (c) no other row changes in any field but code_version, every change in a bases-loaded three-ball state: ok; (d) bases-loaded three-ball rows call the best strike pitch (recomputed from explain()): ok; (e) hard rules at 3-0 and 3-1: ok.

Rows whose call changed: 1 (rows 13). Rows with any output field changed (but code_version): 1 (rows 13). Bases-loaded three-ball rows: 13.

## All 42 rows

| # | Count | Bases loaded, 3 balls | Old call | New call | What changed |
|---|---|---|---|---|---|
| 1 | 0-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 2 | 0-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 3 | 1-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 4 | 3-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 5 | 3-0 | no | Slider, strike, no spot | Slider, strike, no spot | same |
| 6 | 3-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 7 | 3-1 | no | Slider, strike, no spot | Slider, strike, no spot | same |
| 8 | 2-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 9 | 3-2 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 10 | 1-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 11 | 0-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 12 | 2-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 13 | 3-2 | yes | Changeup, strike, no spot | Fastball, strike, no spot | call, draw |
| 14 | 1-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 15 | 0-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 16 | 1-0 | no | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 17 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 18 | 0-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 19 | 3-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 20 | 3-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 21 | 2-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 22 | 1-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 23 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 24 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 25 | 2-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 26 | 0-0 | no | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | same |
| 27 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 28 | 0-2 | no | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | same |
| 29 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 30 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 31 | 3-0 | no | Changeup, strike, no spot | Changeup, strike, no spot | same |
| 32 | 3-0 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 33 | 0-1 | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 34 | 1-1 | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 35 | 0-1 | no | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | same |
| 36 | 1-1 | no | Cutter, strike, spot away (door) | Cutter, strike, spot away (door) | same |
| 37 | 1-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 38 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 39 | 1-2 | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 40 | 0-1 | no | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 41 | 1-2 | no | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | same |
| 42 | 0-1 | no | Slider, strike, spot away (door) | Slider, strike, spot away (door) | same |

## Every row that changed, old and new side by side

### Row 13. Bases loaded, full count, late (3-2) — proposed

3-2, bases loaded, 2 outs, 7th, tie, our home game.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, foul → Fastball (FB) aimed at the zone, foul → Curveball (CB) aimed at the zone, foul → Curveball (CB) aimed at the zone, ball
- What changed: call, draw
- Strike chance (1 - ball - hit-by-pitch, explain(), intent strike): Fastball 0.6757 (value 0.3829); Curveball 0.5800 (value 0.3925); Changeup 0.6123 (value 0.3945)

| | Old (START, revision 22) | New (job 10m, revision 23) |
|---|---|---|
| Call | Changeup, strike, no spot | Fastball, strike, no spot |
| Label | none | Finishes the setup: two off-speed pitches, now the fastball. |
| Group (draw among) | all | best_strike |
| Close list | Curveball strike 4.4%; Changeup strike 95.6% | Fastball strike ✔fin s4_base ▶start 3 100.0% |
| Reason line | Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 7th: the score and inning change the best pitch here. | Bases loaded, 3-2: a walk forces in a run. Fastball: the pitch most likely to land for a strike (landing today, 11 of 19 for strikes). |
