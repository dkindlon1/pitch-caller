# V1.4 job 10g: read-through for Drew, late on the fastball (piece 6)

Every row and every remark is proposed. Drew grades them; nothing here is marked right or wrong.

- Old engine: `c9d050e1bcd4bdd2673db292aa6338e2c3e5af95b9b1bd8cc51028a3565560a2` (engine_v14 job10d (contract rev 17)); old bundle `eb1b64ac1701b500cf26f6cd5e7d1f1a85e2a0cdac4370243edd5fceebab90ec`
- New engine: `1f8d8e417ff9122223fb2e562b3b4cd5c140e58287f91836777490ea4f6c5bf3` (engine_v14 job10g (contract rev 18)); new bundle `6a1727a74805944c8101aea0fee0b159eab0b73bb1c6d5c298ceee4dd86efd2f`
- Seed 20261205 for every call; each row's own coach choices.
- `p6_whiff` = -0.12547720426040193 (added to the log-odds of a swing and miss on a curveball, slider or changeup thrown right after a fastball the hitter swung through or fouled, same at-bat).

The at-bat logs are job 10e's (made by job 10e's engine on the bundle before the refit, as in jobs 10d and 10c part 2); in a real game the new engine's at-bats could unfold differently.

Checks: (a) old side is job 10c part 2's page: ok; (b) generator unchanged: ok; (c) no trigger, no change: ok; (d) hard rules at 3-0 and 3-1: ok.

## All 42 rows

| # | Count | Piece applied (this at-bat's last pitch) | Old call | New call | What changed |
|---|---|---|---|---|---|
| 1 | 0-0 | no (no pitch yet) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 2 | 0-2 | no (Changeup (CH), foul) | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 3 | 1-2 | no (Curveball (CB), ball) | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 4 | 3-0 | no (Fastball (FB), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 5 | 3-0 | no (Slider (SL), ball) | Slider, strike, no spot | Slider, strike, no spot | same |
| 6 | 3-1 | no (Fastball (FB), called) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 7 | 3-1 | no (Slider (SL), called) | Slider, strike, no spot | Slider, strike, no spot | same |
| 8 | 2-2 | no (Curveball (CB), foul) | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 9 | 3-2 | no (Curveball (CB), ball) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 10 | 1-1 | no (Changeup (CH), ball) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 11 | 0-0 | no (no pitch yet) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 12 | 2-1 | no (Fastball (FB), called) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 13 | 3-2 | no (Curveball (CB), ball) | Changeup, strike, no spot | Changeup, strike, no spot | same |
| 14 | 1-1 | no (Changeup (CH), ball) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 15 | 0-1 | no (Slider (SL), called) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 16 | 1-0 | no (Fastball (FB), ball) | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 17 | 1-1 | no (Changeup (CH), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 18 | 0-0 | no (no pitch yet) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 19 | 3-1 | no (Fastball (FB), called) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 20 | 3-1 | no (Changeup (CH), called) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 21 | 2-1 | no (Fastball (FB), called) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 22 | 1-2 | no (Changeup (CH), ball) | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | same |
| 23 | 1-1 | no (Changeup (CH), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 24 | 1-1 | no (Changeup (CH), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 25 | 2-0 | no (Fastball (FB), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 26 | 0-0 | no (no pitch yet) | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | same |
| 27 | 1-1 | no (Changeup (CH), ball) | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 28 | 0-2 | no (Slider (SL), whiff) | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | same |
| 29 | 1-1 | no (Fastball (FB), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 30 | 1-1 | no (Changeup (CH), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 31 | 3-0 | no (Fastball (FB), ball) | Changeup, strike, no spot | Changeup, strike, no spot | same |
| 32 | 3-0 | no (Changeup (CH), ball) | Curveball, strike, no spot | Curveball, strike, no spot | same |
| 33 | 0-1 | no (Fastball (FB), called) | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 34 | 1-1 | no (Fastball (FB), called) | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | same |
| 35 | 0-1 | no (Fastball (FB), called) | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | same |
| 36 | 1-1 | no (Cutter (FC), called) | Changeup, strike, spot away (setup) | Changeup, strike, spot away (setup) | same |
| 37 | 1-0 | no (Fastball (FB), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 38 | 1-1 | no (Changeup (CH), ball) | Fastball, strike, no spot | Fastball, strike, no spot | same |
| 39 | 1-2 | yes (Fastball (FB), foul) | Curveball, chase down, spot chase down (pro data) | Curveball, strike, spot down (setup) | call, spot, label, draw chances |
| 40 | 0-1 | no (Curveball (CB), called) | Fastball, chase up, spot chase up (pro data) | Fastball, chase up, spot chase up (pro data) | same |
| 41 | 1-2 | no (Changeup (CH), ball) | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | same |
| 42 | 0-1 | no (Fastball (FB), called) | Slider, strike, spot away (door) | Slider, strike, spot away (door) | same |

Piece applied in 1 rows (rows 39). Rows changed: 1 (rows 39).

## Every changed row, old and new side by side

### Row 39. Setup 7: two strikes, fastball high in the zone, then above it (1-2) — proposed

1-2, nobody on, 2 outs, 5th, tie. This at-bat: fastball (called), curveball (foul), fastball above the zone (ball), fastball aimed up in the zone (foul).

- This at-bat's log: Fastball (FB) aimed at the zone, called → Curveball (CB) aimed at the zone, foul → Fastball (FB) aimed chase up, ball → Fastball (FB) aimed up, foul
- Piece 6 applied: yes (last pitch of this at-bat: Fastball (FB), foul)
- What changed: call, spot, label, draw chances

| | Old (before job 10g) | New (piece 6) |
|---|---|---|
| Call | Curveball, chase down, spot chase down (pro data) | Curveball, strike, spot down (setup) |
| Label | Finishes the setup: fastball up, now the off-speed pitch just below the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| Group (draw among) | finishes | finishes |
| Close list | Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 17.2% (0.17230438414024388); Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 24.9% (0.24861635646517685); Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 28.4% (0.2838344924306118); Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 15.4% (0.1537974091540424); Changeup chase down ✔fin s1_base_chase_down+s3_base 14.1% (0.1414473578099251) | Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 20.4% (0.20400435479162085); Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 24.3% (0.24263104670291746); Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 26.4% (0.2642292207590648); Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 15.3% (0.15330978093255254); Changeup chase down ✔fin s1_base_chase_down+s3_base 13.6% (0.13582559681384437) |
| Reason line | Fastball (chase up), Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. | Fastball (chase up), Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. |
| Curveball (CB) whiff chance, intent strike | 16.9% (0.16866825455788392) | 15.4% (0.1543786870834081) |
| Changeup (CH) whiff chance, intent strike | 16.1% (0.16061699163116272) | 14.7% (0.14681101853770337) |

## Rows at 3-0 and 3-1

- Row 4 (3-0, "3-0, fastball landing"): old Fastball, strike, no spot; new Fastball, strike, no spot (same); piece applied: no.
- Row 5 (3-0, "3-0, breaking ball landing better today"): old Slider, strike, no spot; new Slider, strike, no spot (same); piece applied: no.
- Row 6 (3-1, "3-1, fastball landing"): old Fastball, strike, no spot; new Fastball, strike, no spot (same); piece applied: no.
- Row 7 (3-1, "3-1, breaking ball landing better today"): old Slider, strike, no spot; new Slider, strike, no spot (same); piece applied: no.
- Row 19 (3-1, "3-1, tie game in the 7th"): old Curveball, strike, no spot; new Curveball, strike, no spot (same); piece applied: no.
- Row 20 (3-1, "The same 3-1, up 8 in the 2nd"): old Curveball, strike, no spot; new Curveball, strike, no spot (same); piece applied: no.
- Row 31 (3-0, "Walk spot: tie, runner on third, bottom 7th"): old Changeup, strike, no spot; new Changeup, strike, no spot (same); piece applied: no.
- Row 32 (3-0, "Walk spot: up 1, second and third, bottom 7th"): old Curveball, strike, no spot; new Curveball, strike, no spot (same); piece applied: no.

Check (d), test 1's hard rule with coach choices, on these rows: holds on both sides.
