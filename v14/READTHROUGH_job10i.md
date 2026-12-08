# V1.4 job 10i: read-through for Drew, starting a setup never overrides a better pitch

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

Run inputs: engine `app/engine_v14.js` sha256 a5d44dfece30befb6f6df888ca19d39e7d5f667e8bcd59b39f77fe25aa160025 (engine_v14 job10i (contract rev 19)); bundle `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3, own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266; test file `app/engine_v14_test.js` sha256 42312c1605b4a0e3b8f51195260efeb84344083f603ab4b8d3fe38c72b645420; generator slice sha256 ba5f1aa01c83c4075a02d06041b60579be027a0b04f4592c962e6caa26435cfa; commit 0970ca3b5757a32aa5fe3614a131cf278269fd12 (test file modified: false).

- Old engine (START 677976a7): `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3` (engine_v14 job10g (contract rev 18))
- New engine: `a5d44dfece30befb6f6df888ca19d39e7d5f667e8bcd59b39f77fe25aa160025` (engine_v14 job10i (contract rev 19))
- Bundle (both sides): `74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266`
- Seed 20261205 for every call; each row's own coach choices.

The at-bat logs are job 10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d, 10c part 2, 10g and 10f).

Checks: (a) old side is job 10f's page: ok; (b) generator unchanged: ok; (c) only group-3 rows whose new pool keeps a better call that starts nothing change: ok; (d) hard rules at 3-0 and 3-1: ok; (e) the pool rules equal the engines' own pools: ok.

## All 42 rows

| # | Count | Group (new) | New pool keeps a better call that starts nothing | Old call | New call | What changed |
|---|---|---|---|---|---|---|
| 1 | 0-0 | starts | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 2 | 0-2 | all | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 3 | 1-2 | all | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 4 | 3-0 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 5 | 3-0 | all | no | Slider, strike, no spot | Slider, strike, no spot | same |
| 6 | 3-1 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 7 | 3-1 | all | no | Slider, strike, no spot | Slider, strike, no spot | same |
| 8 | 2-2 | all | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 9 | 3-2 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 10 | 1-1 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 11 | 0-0 | starts | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 12 | 2-1 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 13 | 3-2 | all | no | Changeup, strike, no spot | Changeup, strike, no spot | same |
| 14 | 1-1 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 15 | 0-1 | finishes | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 16 | 1-0 | all | no | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 17 | 1-1 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 18 | 0-0 | starts | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 19 | 3-1 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 20 | 3-1 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 21 | 2-1 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 22 | 1-2 | all | no | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 23 | 1-1 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 24 | 1-1 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 25 | 2-0 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 26 | 0-0 | starts | no | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | same |
| 27 | 1-1 | starts | yes | Fastball, chase up, spot chase up (pro data) | Fastball, strike, no spot | call, spot, label, reason line, close list members or marks |
| 28 | 0-2 | missed | no | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | same |
| 29 | 1-1 | starts | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 30 | 1-1 | all | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 31 | 3-0 | finishes | no | Changeup, strike, no spot | Changeup, strike, no spot | same |
| 32 | 3-0 | all | no | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 33 | 0-1 | finishes | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 34 | 1-1 | finishes | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 35 | 0-1 | finishes | no | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | same |
| 36 | 1-1 | starts | no | Cutter, strike, spot away (door) | Cutter, strike, spot away (door) | same |
| 37 | 1-0 | starts | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 38 | 1-1 | finishes | no | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 39 | 1-2 | finishes | no | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 40 | 0-1 | finishes | no | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 41 | 1-2 | finishes | no | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | same |
| 42 | 0-1 | finishes | no | Slider, strike, spot away (door) | Slider, strike, spot away (door) | same |

New pool keeps a better call that starts nothing in 1 rows (rows 27). Rows whose call changed: 1 (rows 27). Rows where anything changed: 1 (rows 27).

## Every changed row, old and new side by side

### Row 27. Curveball off today (1-1) — proposed

1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- This at-bat's log: Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- What changed: call, spot, label, reason line, close list members or marks
- Why: Group 3 (starting a setup). Best close call that starts an open setup: Fastball chase up (starts 1,3). Better than it and starting nothing open, so now kept in the draw: Fastball strike, Changeup strike. Still left out: none.

| | Old (START, revision 18) | New (job 10i, revision 19) |
|---|---|---|
| Call | Fastball, chase up, spot chase up (pro data) | Fastball, strike, no spot |
| Label | Good setup pitch: fastball up sets up the off-speed pitch low. | Good setup pitch: sets up the changeup next (he's seen this one). |
| Group (draw among) | starts | starts |
| Close list | Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 100.0%; Changeup strike (not drawn: outside the pool) | Fastball strike ▶start 3 90.0%; Fastball chase up ▶start 1,3 3.8%; Changeup strike 6.2% |
| Reason line | Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup. | Fastball, Fastball (chase up) or Changeup: too close to call, mixing so he can't sit on one. |

## Rows at 3-0 and 3-1

- Row 4 (3-0, "3-0, fastball landing"): old Fastball, strike, no spot; new Fastball, strike, no spot (same).
- Row 5 (3-0, "3-0, breaking ball landing better today"): old Slider, strike, no spot; new Slider, strike, no spot (same).
- Row 6 (3-1, "3-1, fastball landing"): old Fastball, strike, no spot; new Fastball, strike, no spot (same).
- Row 7 (3-1, "3-1, breaking ball landing better today"): old Slider, strike, no spot; new Slider, strike, no spot (same).
- Row 19 (3-1, "3-1, tie game in the 7th"): old Curveball, strike, no spot; new Curveball, strike, no spot (same).
- Row 20 (3-1, "The same 3-1, up 8 in the 2nd"): old Curveball, strike, no spot; new Curveball, strike, no spot (same).
- Row 31 (3-0, "Walk spot: tie, runner on third, bottom 7th"): old Changeup, strike, no spot; new Changeup, strike, no spot (same).
- Row 32 (3-0, "Walk spot: up 1, second and third, bottom 7th"): old Curveball, strike, no spot; new Curveball, strike, no spot (same).

Check (d), test 1's hard rule with coach choices, on these rows: holds on both sides.
