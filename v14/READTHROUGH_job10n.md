# V1.4 job 10n: read-through for Drew, the best strike pitch at 3-0 and 3-1 (revision 24)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START 8c79297a `cfc2c6c53b3a128c884c5b9d24fe225e494017b422b5ab2ecf296f531e5673ee` (engine_v14 job10m (contract rev 23)); new `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95` (engine_v14 job10n (contract rev 24)). Bundle (both sides) own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 6eac296219628d6d96084b80c964c544521d1ab4. Seed 20261205 for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d, 10f, 10g, 10i, 10k, 10j, 10l, 10m).

Checks: (a) old side equals job 10m's page: ok; (b) row 13 calls Fastball, strike, no spot: ok; (c) every change (any field but code_version) is in a rule state: ok; (d) rule-state rows call the best strike pitch (recomputed from the bundle): ok; (e) hard rules at 3-0 and 3-1: ok.

Rows whose call changed: 4 (rows 19, 20, 31, 32). Rows with any output field changed (but code_version): 8 (rows 4, 5, 6, 7, 19, 20, 31, 32). Bases-loaded three-ball rows: 13. Rule-state rows: 4, 5, 6, 7, 13, 19, 20, 31, 32. Rule-state rows whose new call is not a fastball: 5, 7, 20.

## All 42 rows

| # | Count | Rule state (BL3 = bases loaded, 3 balls) | Old call | New call | What changed |
|---|---|---|---|---|---|
| 1 | 0-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 2 | 0-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 3 | 1-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 4 | 3-0 | yes (3-0 / 3-1) | Fastball, strike, no spot | Fastball, strike, no spot | draw |
| 5 | 3-0 | yes (3-0 / 3-1) | Slider, strike, no spot | Slider, strike, no spot | draw |
| 6 | 3-1 | yes (3-0 / 3-1) | Fastball, strike, no spot | Fastball, strike, no spot | draw |
| 7 | 3-1 | yes (3-0 / 3-1) | Slider, strike, no spot | Slider, strike, no spot | draw |
| 8 | 2-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 9 | 3-2 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 10 | 1-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 11 | 0-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 12 | 2-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 13 | 3-2 | yes (BL3) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 14 | 1-1 | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 15 | 0-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 16 | 1-0 | no | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 17 | 1-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 18 | 0-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 19 | 3-1 | yes (3-0 / 3-1) | Curveball, strike, no spot | Fastball, strike, no spot | call, draw |
| 20 | 3-1 | yes (3-0 / 3-1) | Curveball, strike, no spot | Changeup, strike, no spot | call, draw |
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
| 31 | 3-0 | yes (3-0 / 3-1) | Changeup, strike, no spot | Fastball, strike, no spot | call, draw |
| 32 | 3-0 | yes (3-0 / 3-1) | Curveball, strike, no spot | Fastball, strike, no spot | call, draw |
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

### Row 4. 3-0, fastball landing (3-0) — proposed

3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- What changed: draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.5771 (HS count table 0.5553, value 0.4657); Curveball 0.5213 (HS count table 0.5907, value 0.4648); Changeup 0.5152 (HS count table 0.5569, value 0.4624)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Fastball, strike, no spot | Fastball, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Fastball strike 80.1%; Curveball strike 19.9% | Fastball strike 100.0% |
| Reason line | Fastball or Curveball: too close to call, mixing so he can't sit on one. | 3-0: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 10 of 15 for strikes). |

### Row 5. 3-0, breaking ball landing better today (3-0) — proposed

3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Slider (SL) aimed at the zone, ball
- What changed: draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.5133 (HS count table 0.5553, value 0.4638); Slider 0.5850 (HS count table 0.5774, value 0.4660); Changeup 0.5394 (HS count table 0.5569, value 0.4628)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Slider, strike, no spot | Slider, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Slider strike 100.0% | Slider strike 100.0% |
| Reason line | Slider: best pitch here (landing today, 8 of 10 for strikes). | 3-0: throw a strike. Slider: the pitch most likely to land for a strike (landing today, 8 of 10 for strikes). |

### Row 6. 3-1, fastball landing (3-1) — proposed

3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- What changed: draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.6319 (HS count table 0.6058, value 0.4767); Curveball 0.5703 (HS count table 0.6132, value 0.4740); Changeup 0.5638 (HS count table 0.6153, value 0.4731)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Fastball, strike, no spot | Fastball, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Fastball strike 100.0% | Fastball strike 100.0% |
| Reason line | Fastball: best pitch here (landing today, 11 of 16 for strikes). | 3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 11 of 16 for strikes). |

### Row 7. 3-1, breaking ball landing better today (3-1) — proposed

3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Slider (SL) aimed at the zone, called
- What changed: draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.5598 (HS count table 0.6058, value 0.4735); Slider 0.6601 (HS count table 0.5876, value 0.4764); Changeup 0.5777 (HS count table 0.6153, value 0.4740)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Slider, strike, no spot | Slider, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Slider strike 100.0% | Slider strike 100.0% |
| Reason line | Slider: best pitch here (landing today, 9 of 10 for strikes). | 3-1: throw a strike. Slider: the pitch most likely to land for a strike (landing today, 9 of 10 for strikes). |

### Row 19. 3-1, tie game in the 7th (3-1) — proposed

3-1, runner on second, 1 out, 7th, tie, our home game.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- What changed: call, draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.6073 (HS count table 0.6058, value 0.4285); Curveball 0.5912 (HS count table 0.6132, value 0.4291); Changeup 0.5777 (HS count table 0.6153, value 0.4280)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Curveball, strike, no spot | Fastball, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Fastball strike 32.4%; Curveball strike 43.7%; Changeup strike ✔fin s3_base 23.8% | Fastball strike 100.0% |
| Reason line | Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. | 3-1: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 10 of 18 for strikes). |

### Row 20. The same 3-1, up 8 in the 2nd (3-1) — proposed

3-1, runner on second, 1 out, 2nd, up 8, our home game.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, called
- What changed: call, draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.5976 (HS count table 0.6058, value 0.9470); Curveball 0.5912 (HS count table 0.6132, value 0.9472); Changeup 0.6013 (HS count table 0.6153, value 0.9470)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Curveball, strike, no spot | Changeup, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Fastball strike 12.5%; Curveball strike 64.2%; Changeup strike 23.3% | Changeup strike 100.0% |
| Reason line | Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. | 3-1: throw a strike. Changeup: the pitch most likely to land for a strike (landing today, 3 of 5 for strikes). |

### Row 31. Walk spot: tie, runner on third, bottom 7th (3-0) — proposed

3-0, runner on third, 0 outs, bottom of the 7th, tie, away game (we pitch the bottom). 3-hole hitter up, 4-hole on deck.

- This at-bat's log: Curveball (CB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- What changed: call, draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.5534 (HS count table 0.5553, value 0.0536); Curveball 0.5316 (HS count table 0.5907, value 0.0535); Changeup 0.5394 (HS count table 0.5569, value 0.0537)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Changeup, strike, no spot | Fastball, strike, no spot |
| Label | Finishes the setup: fastball, now the changeup. | none |
| Group (draw among) | finishes | best_strike |
| Close list | Fastball strike (not drawn: outside the pool); Curveball strike (not drawn: outside the pool); Changeup strike ✔fin s3_base 100.0% | Fastball strike 100.0% |
| Reason line | 3-0: throw a strike. Changeup: best pitch here (landing today, 2 of 4 for strikes). Of the close calls, this one finishes a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here. | 3-0: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 17 for strikes). |

### Row 32. Walk spot: up 1, second and third, bottom 7th (3-0) — proposed

3-0, runners on second and third, 0 outs, bottom of the 7th, up 1, away game. 3-hole hitter up, 4-hole on deck.

- This at-bat's log: Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball
- What changed: call, draw
- Strike measure (pooled count table, strike grade, today; recomputed from the bundle): Fastball 0.5534 (HS count table 0.5553, value 0.1867); Curveball 0.5408 (HS count table 0.5907, value 0.1869); Changeup 0.5280 (HS count table 0.5569, value 0.1871)

| | Old (START, revision 23) | New (job 10n, revision 24) |
|---|---|---|
| Call | Curveball, strike, no spot | Fastball, strike, no spot |
| Label | none | none |
| Group (draw among) | all | best_strike |
| Close list | Fastball strike 26.2%; Curveball strike 33.4%; Changeup strike 40.4% | Fastball strike 100.0% |
| Reason line | 3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here. | 3-0: throw a strike. Fastball: the pitch most likely to land for a strike (landing today, 9 of 17 for strikes). |
