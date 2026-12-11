# V1.4 job 10o: read-through for Drew, fewer early chase calls (revision 25)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Engines: START 2d181785 `c45c6290ac456930028f0774de404d7b65d8f9c646cf12cda89c14d8b3585f95` (engine_v14 job10n (contract rev 24)); new `46d60ac9d67d145780cad539d8dc393c51ccb3a34c4953492635ab78c46df05b` (engine_v14 job10o (contract rev 25)). Bundle (both sides) own hash 505f1228aa6bbbc149de73568e4c3c65194220155ac4e86c88c2fbd375d9a02a, sha256 c58e945486dd41c63002af715e479d597ffd1c813aeae46371efafa23b506717. Script commit 2713e2281284b33e015d92ebd688144cbca83141. Seed 20261205 for every call; each row's own coach choices. The at-bat logs are job 10e's (as in jobs 10d-10n).

Checks: (a) old side equals job 10n's page: ok; (b) every change (any field but code_version) is at one of the five counts and lost a non-best chase call: ok; (c) the new pool is START's minus its chase calls other than the best legal call, nothing else changes: ok; (d) hard rules on both sides: ok.

Rows whose call changed: none (0 of 42). Rows with any output field changed (but code_version): 3 (rows 14, 27, 34). Rows at the five counts: 1, 10, 11, 12, 14, 16, 17, 18, 21, 23, 24, 25, 26, 27, 29, 30, 34, 36, 37, 38. Rows at the five counts where START's close list holds a chase call other than the best: 14, 27, 34.

## All 42 rows

| # | Count | One of the five counts | Old call | New call | Chase calls left out | What changed |
|---|---|---|---|---|---|---|
| 1 | 0-0 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 2 | 0-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | same |
| 3 | 1-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | same |
| 4 | 3-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 5 | 3-0 | no | Slider, strike, no spot | Slider, strike, no spot | none | same |
| 6 | 3-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 7 | 3-1 | no | Slider, strike, no spot | Slider, strike, no spot | none | same |
| 8 | 2-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | same |
| 9 | 3-2 | no | Curveball, strike, no spot | Curveball, strike, no spot | none | same |
| 10 | 1-1 | yes | Curveball, strike, no spot | Curveball, strike, no spot | none | same |
| 11 | 0-0 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 12 | 2-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 13 | 3-2 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 14 | 1-1 | yes | Curveball, strike, no spot | Curveball, strike, no spot | Curveball chase down | draw |
| 15 | 0-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 16 | 1-0 | yes | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | none | same |
| 17 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 18 | 0-0 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 19 | 3-1 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 20 | 3-1 | no | Changeup, strike, no spot | Changeup, strike, no spot | none | same |
| 21 | 2-1 | yes | Curveball, strike, no spot | Curveball, strike, no spot | none | same |
| 22 | 1-2 | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | same |
| 23 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 24 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 25 | 2-0 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 26 | 0-0 | yes | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | none | same |
| 27 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | Fastball chase up | draw |
| 28 | 0-2 | no | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | none | same |
| 29 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 30 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 31 | 3-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 32 | 3-0 | no | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 33 | 0-1 | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | none | same |
| 34 | 1-1 | yes | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | Fastball chase up | draw |
| 35 | 0-1 | no | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | none | same |
| 36 | 1-1 | yes | Cutter, strike, spot away (door) | Cutter, strike, spot away (door) | none | same |
| 37 | 1-0 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 38 | 1-1 | yes | Fastball, strike, no spot | Fastball, strike, no spot | none | same |
| 39 | 1-2 | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | none | same |
| 40 | 0-1 | no | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | none | same |
| 41 | 1-2 | no | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | none | same |
| 42 | 0-1 | no | Slider, strike, spot away (door) | Slider, strike, spot away (door) | none | same |

## Every row that changed, old and new side by side

### Row 14. A pitch shaken off (1-1) — proposed

1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- This at-bat's log: Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- What changed: draw
- Best legal call (recomputed from START's values): Curveball strike; chase calls left out: Curveball chase down
- Mixed: old true, new true; runner-up: old Changeup strike, new Changeup strike

| | Old (START, revision 24) | New (job 10o, revision 25) |
|---|---|---|
| Call | Curveball, strike, no spot | Curveball, strike, no spot |
| Label | none | none |
| Group (draw among) | all | all |
| Close list | Curveball strike 65.4%; Curveball chase down 9.1%; Changeup strike 25.5% | Curveball strike 72.0%; Changeup strike 28.0% |
| Reason line | Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one. | Curveball or Changeup: too close to call, mixing so he can't sit on one. |

### Row 27. Curveball off today (1-1) — proposed

1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- This at-bat's log: Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- What changed: draw
- Best legal call (recomputed from START's values): Fastball strike; chase calls left out: Fastball chase up
- Mixed: old true, new true; runner-up: old Changeup strike, new Changeup strike

| | Old (START, revision 24) | New (job 10o, revision 25) |
|---|---|---|
| Call | Fastball, strike, no spot | Fastball, strike, no spot |
| Label | Good setup pitch: sets up the changeup next (he's seen this one). | Good setup pitch: sets up the changeup next (he's seen this one). |
| Group (draw among) | starts | all |
| Close list | Fastball strike ▶start 3 90.0%; Fastball chase up ▶start 1,3 3.8%; Changeup strike 6.2% | Fastball strike ▶start 3 93.5%; Changeup strike 6.5% |
| Reason line | Fastball, Fastball (chase up) or Changeup: too close to call, mixing so he can't sit on one. | Fastball or Changeup: too close to call, mixing so he can't sit on one. |

### Row 34. Setup 1 bonus: riding fastball up, then 12-6 curve or split (1-1) — proposed

1-1, nobody on, 1 out, 4th, tie. Riding fastball, 12-6 curveball, split changeup. This at-bat: curveball in the dirt (ball), riding fastball aimed up (called strike).

- This at-bat's log: Curveball (CB) aimed chase down, ball → Fastball (FB) aimed up, called
- What changed: draw
- Best legal call (recomputed from START's values): Fastball strike; chase calls left out: Fastball chase up
- Mixed: old false, new false; runner-up: old Fastball strike, new Fastball strike

| | Old (START, revision 24) | New (job 10o, revision 25) |
|---|---|---|
| Call | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) |
| Label | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| Group (draw among) | finishes | finishes |
| Close list | Fastball strike ▶start 1,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0% | Fastball strike ▶start 1,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0% |
| Reason line | Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishes a setup. | Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishes a setup. |
