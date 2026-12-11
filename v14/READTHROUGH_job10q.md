# V1.4 job 10q: read-through for Drew, strike grades mean the same for every pitch in the best-strike measure (revision 27)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START a9685694 `e39fe60877e32e10003a1b13de930e4050c9b53b493d860444d14d804ed6d249` (engine_v14 job10p (contract rev 26)); new `3a3c113d57ef41da56ccf8996d7a8b4d3fd227c03efba0f8a7433bd07ff7e6c0` (engine_v14 job10q (contract rev 27)). Bundle (both sides) own hash 09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d, sha256 cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705. Script commit 216c2b1d1e3d51a4548ddb662f2594a391c7634c. Seed 20261205 for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d-10p).

Checks: (a) old side equals job 10p's page: ok; (b) every change (any field but code_version) is in a rule state (bases loaded with three balls, or 3-0 / 3-1): ok; (c) in every rule state the rule holds with the shared numbers, recomputed: ok; (d) hard rules on both sides: ok; (e) row 13 calls Fastball, strike, no spot: ok.

Rows whose call changed: none (0 of 42). Rows with any output field changed (but code_version): none (0 of 42). Rule states: 9 of 42 (rows 4, 5, 6, 7, 13, 19, 20, 31, 32).

Report only (not built), grades everywhere: rows whose call differs from job 10q's engine with the strike grade shared everywhere (EVERY): none; with the strike and confidence grades shared (EVERY2): none.

## All 42 rows

| # | Count | Today's record (this pitcher) | Old call | New call | What changed |
|---|---|---|---|---|---|
| 1 | 0-0 | none | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 2 | 0-2 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 3 of 5 | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 3 | 1-2 | Fastball 10 of 16, Curveball 3 of 7, Change-Up 3 of 5 | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 4 | 3-0 | Fastball 10 of 15, Curveball 2 of 6, Change-Up 1 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 5 | 3-0 | Fastball 3 of 12, Slider 8 of 10, Change-Up 2 of 4 | Slider, strike, no spot | Slider, strike, no spot | same |
| 6 | 3-1 | Fastball 11 of 16, Curveball 2 of 6, Change-Up 1 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 7 | 3-1 | Fastball 3 of 12, Slider 9 of 10, Change-Up 2 of 5 | Slider, strike, no spot | Slider, strike, no spot | same |
| 8 | 2-2 | Fastball 10 of 17, Curveball 4 of 7, Change-Up 2 of 5 | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 9 | 3-2 | Fastball 11 of 18, Curveball 3 of 7, Change-Up 2 of 5 | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 10 | 1-1 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 2 of 5 | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 11 | 0-0 | Fastball 9 of 15, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 12 | 2-1 | Fastball 10 of 18, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 13 | 3-2 | Fastball 11 of 19, Curveball 4 of 8, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 14 | 1-1 | Fastball 10 of 17, Curveball 3 of 6, Change-Up 2 of 5 | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 15 | 0-1 | Fastball 9 of 15, Slider 5 of 8 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 16 | 1-0 | Fastball 9 of 16, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 17 | 1-1 | Fastball 7 of 11, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 18 | 0-0 | none | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 19 | 3-1 | Fastball 10 of 18, Curveball 3 of 6, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 20 | 3-1 | Fastball 9 of 18, Curveball 3 of 6, Change-Up 3 of 5 | Changeup, strike, no spot | Changeup, strike, no spot | same |
| 21 | 2-1 | Fastball 10 of 17, Curveball 3 of 6, Change-Up 2 of 5 | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 22 | 1-2 | Fastball 11 of 17, Curveball 3 of 6, Change-Up 2 of 5 | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 23 | 1-1 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 24 | 1-1 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 25 | 2-0 | Fastball 9 of 17, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 26 | 0-0 | Fastball 9 of 15, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | same |
| 27 | 1-1 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 28 | 0-2 | Slider 2 of 2 | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | same |
| 29 | 1-1 | Fastball 10 of 17, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 30 | 1-1 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 31 | 3-0 | Fastball 9 of 17, Curveball 3 of 7, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 32 | 3-0 | Fastball 9 of 17, Curveball 3 of 6, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 33 | 0-1 | Fastball 10 of 16, Curveball 3 of 6, Change-Up 2 of 4 | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 34 | 1-1 | Fastball 10 of 16, Curveball 3 of 7, Change-Up 2 of 4 | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 35 | 0-1 | Fastball 10 of 16, Change-Up 2 of 4 | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | same |
| 36 | 1-1 | Fastball 10 of 16, Change-Up 2 of 5 | Cutter, strike, spot away (door) | Cutter, strike, spot away (door) | same |
| 37 | 1-0 | Fastball 9 of 16, Curveball 3 of 6, Change-Up 2 of 4 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 38 | 1-1 | Fastball 9 of 15, Curveball 4 of 7, Change-Up 2 of 5 | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 39 | 1-2 | Fastball 11 of 18, Curveball 4 of 7, Change-Up 2 of 4 | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 40 | 0-1 | Fastball 9 of 15, Curveball 4 of 7, Change-Up 2 of 4 | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 41 | 1-2 | Fastball 10 of 16, Change-Up 4 of 8 | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | same |
| 42 | 0-1 | Fastball 10 of 16, Change-Up 2 of 4 | Slider, strike, spot away (door) | Slider, strike, spot away (door) | same |

## Every row that changed, old and new side by side

None.
