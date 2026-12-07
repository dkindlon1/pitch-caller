# Job 10d: rows that changed against job 10e (every row proposed; Drew grades)

Old engine: `git show 367c4b7299d1ed2a89ae125b0bedc1c0837265e1:app/engine_v14.js`. New engine: `app/engine_v14.js`. Same bundle, same 42 states (job
10e's at-bat logs), same seed 20261205, same coach choices. job 10e reproduced by the old engine: 42 of 42.
The new engine would make the same at-bat log in all 28 made rows.

| # | Situation | What changed | Job 10e call | Job 10d call | Job 10e label | Job 10d label |
|---|---|---|---|---|---|---|
| 1 | First pitch to a new hitter | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 11 | Runner on third, nobody out | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 15 | Hitter who missed a slider earlier | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Follows the first-pitch breaking ball he took for a strike. Good setup pitch: fastball in sets up the off-speed pitch away. | Follows the first-pitch breaking ball he took for a strike. |
| 17 | A two-pitch pitcher | label, group, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next (he's seen this one). |
| 18 | Every grade blank | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 26 | Coach picks the spot (down and away) | label, close list | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 27 | Curveball off today | intent, spot, spot source, label, reason line, close list | Fastball, strike, no spot | **Fastball, chase up, spot chase up (pro data)** | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: fastball up sets up the off-speed pitch low. |
| 28 | Strong slider, wild fastball (grades) | label | Slider, chase down, spot chase down (pro data) | Slider, chase down, spot chase down (pro data) | Good setup pitch: second off-speed in a row sets up the fastball. Back to the pitch he missed earlier. | Back to the pitch he missed earlier. |
| 29 | Switch hitter at 1-1 | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 30 | Coach tap: late on the fastball | label, reason line, group, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next (he's seen this one). |
| 31 | Walk spot: tie, runner on third, bottom 7th | reason line | Changeup, strike, no spot | Changeup, strike, no spot | Finishes the setup: fastball, now the changeup. | Finishes the setup: fastball, now the changeup. |
| 33 | Setup 1: fastball up, then off-speed | close list | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| 34 | Setup 1 bonus: riding fastball up, then 12-6 curve or split | reason line, close list | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| 35 | Setup 2: fastball in, then off-speed away | reason line, close list | Slider, strike, spot away (setup) | Slider, strike, spot away (setup) | Finishes the setup: fastball in, now the off-speed pitch for a strike. | Finishes the setup: fastball in, now the off-speed pitch for a strike. |
| 36 | Setup 2 bonus: hard cutter in to a lefty, then fading changeup | reason line, close list | Changeup, strike, spot away (setup) | Changeup, strike, spot away (setup) | Finishes the setup: fastball in, now the off-speed pitch for a strike. | Finishes the setup: fastball in, now the off-speed pitch for a strike. |
| 37 | Setup 3: fastball, then changeup | label, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: fastball in sets up the off-speed pitch away. | Good setup pitch: sets up the changeup next. |
| 38 | Setup 4: two off-speed, then the fastball | label, reason line, close list | Fastball, strike, no spot | Fastball, strike, no spot | Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball in sets up the off-speed pitch away. | Finishes the setup: two off-speed pitches, now the fastball. |
| 39 | Setup 7: two strikes, fastball high in the zone, then above it | close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | Finishes the setup: fastball up, now the off-speed pitch just below the zone. | Finishes the setup: fastball up, now the off-speed pitch just below the zone. |
| 40 | Setup 9: first-pitch curveball taken for a strike | close list | Changeup, strike, no spot | Changeup, strike, no spot | Follows the first-pitch breaking ball he took for a strike. | Follows the first-pitch breaking ball he took for a strike. |
| 41 | Front door: sinker to a lefty | label, close list | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it. Front door sinker: starts at his hip, comes back over the inside corner. | Front door sinker: starts at his hip, comes back over the inside corner. |
| 42 | Back door: slider to a lefty | label, close list | Slider, strike, spot away (door) | Slider, strike, spot away (door) | Finishes the setup: fastball in, now the off-speed pitch for a strike. Back door: starts off the outside edge, comes back over the outside corner. | Back door: starts off the outside edge, comes back over the outside corner. |

21 of 42 rows changed in some field. Rows whose **call** changed (pitch, intent or spot): **1** (row 27).
Rows whose **label** changed: **14** (rows 1, 11, 15, 17, 18, 26, 27, 28, 29, 30, 37, 38, 41, 42).

## Each changed row: close list and reason line, before and after

### Row 1. First pitch to a new hitter

- Changed: label, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 1,2,3 100.0%; Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here. Of the close calls, this one starts a setup."
- Reason line after: "Fastball: best pitch here. Of the close calls, this one starts a setup."

### Row 11. Runner on third, nobody out

- Changed: label, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."

### Row 15. Hitter who missed a slider earlier

- Changed: label, close list
- Call before: Fastball, strike, no spot; drawn among finishes
- Call after: Fastball, strike, no spot; drawn among finishes
- Label before: "Follows the first-pitch breaking ball he took for a strike. Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Follows the first-pitch breaking ball he took for a strike."
- Close list before: Fastball strike ✔fin s9_base ▶start 1,2,3 72.7%; Slider strike ↺missed (not drawn: outside the pool); Slider chase down ↺missed (not drawn: outside the pool); Changeup strike ✔fin s9_base 27.3%
- Close list after: Fastball strike ✔fin s9_base ▶start 3 72.8%; Slider strike ↺missed (not drawn: outside the pool); Slider chase down ↺missed (not drawn: outside the pool); Changeup strike ✔fin s9_base 27.2%
- Reason line before: "Fastball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Fastball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 17. A two-pitch pitcher

- Changed: label, group, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among all
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list before: Fastball strike ▶start 1,2,3 100.0%
- Close list after: Fastball strike ▶start 3 100.0%
- Reason line before: "Fastball: best pitch here (landing today, 7 of 11 for strikes)."
- Reason line after: "Fastball: best pitch here (landing today, 7 of 11 for strikes)."

### Row 18. Every grade blank

- Changed: label, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 1,2,3 80.7%; Curveball strike ▶start 9 19.3%; Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 80.7%; Curveball strike ▶start 9 19.3%; Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."
- Reason line after: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."

### Row 26. Coach picks the spot (down and away)

- Changed: label, close list
- Call before: Fastball, strike, spot down away (coach); drawn among starts
- Call after: Fastball, strike, spot down away (coach); drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."

### Row 27. Curveball off today

- Changed: intent, spot, spot source, label, reason line, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, chase up, spot chase up (pro data); drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: fastball up sets up the off-speed pitch low."
- Close list before: Fastball strike ▶start 1,2,3 96.0%; Fastball chase up ▶start 1,3 4.0%; Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball or Fastball (chase up): too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."
- Reason line after: "Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup."

### Row 28. Strong slider, wild fastball (grades)

- Changed: label
- Call before: Slider, chase down, spot chase down (pro data); drawn among missed
- Call after: Slider, chase down, spot chase down (pro data); drawn among missed
- Label before: "Good setup pitch: second off-speed in a row sets up the fastball. Back to the pitch he missed earlier."
- Label after: "Back to the pitch he missed earlier."
- Close list before: Slider chase down ↺missed ▶start 4 100.0%
- Close list after: Slider chase down ↺missed ▶start 4 100.0%
- Reason line before: "Slider (chase down): best pitch here (landing today, 2 of 2 for strikes)."
- Reason line after: "Slider (chase down): best pitch here (landing today, 2 of 2 for strikes)."

### Row 29. Switch hitter at 1-1

- Changed: label, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 1,2,3 100.0%
- Close list after: Fastball strike ▶start 3 100.0%
- Reason line before: "Fastball: best pitch here (landing today, 10 of 17 for strikes)."
- Reason line after: "Fastball: best pitch here (landing today, 10 of 17 for strikes)."

### Row 30. Coach tap: late on the fastball

- Changed: label, reason line, group, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among all
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list before: Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 55.7%; Curveball strike 44.3%
- Reason line before: "Fastball: best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup."
- Reason line after: "Fastball or Curveball: too close to call, mixing so he can't sit on one."

### Row 31. Walk spot: tie, runner on third, bottom 7th

- Changed: reason line
- Call before: Changeup, strike, no spot; drawn among finishes
- Call after: Changeup, strike, no spot; drawn among finishes
- Label before: "Finishes the setup: fastball, now the changeup."
- Label after: "Finishes the setup: fastball, now the changeup."
- Close list before: Fastball strike (not drawn: outside the pool); Curveball strike (not drawn: outside the pool); Changeup strike ✔fin s3_base 100.0%
- Close list after: Fastball strike (not drawn: outside the pool); Curveball strike (not drawn: outside the pool); Changeup strike ✔fin s3_base 100.0%
- Reason line before: "3-0: throw a strike. Changeup: best pitch here (landing today, 2 of 4 for strikes). Of the close calls, this one finishs a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here."
- Reason line after: "3-0: throw a strike. Changeup: best pitch here (landing today, 2 of 4 for strikes). Of the close calls, this one finishes a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here."

### Row 33. Setup 1: fastball up, then off-speed

- Changed: close list
- Call before: Curveball, strike, spot down (setup); drawn among finishes
- Call after: Curveball, strike, spot down (setup); drawn among finishes
- Label before: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Label after: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Close list before: Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 83.9%; Changeup strike ✔fin s1_base_strike+s3_base 16.1%
- Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 84.2%; Changeup strike ✔fin s1_base_strike+s3_base 15.8%
- Reason line before: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 34. Setup 1 bonus: riding fastball up, then 12-6 curve or split

- Changed: reason line, close list
- Call before: Curveball, strike, spot down (setup); drawn among finishes
- Call after: Curveball, strike, spot down (setup); drawn among finishes
- Label before: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Label after: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Close list before: Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0%
- Close list after: Fastball strike ▶start 1,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0%
- Reason line before: "Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishs a setup."
- Reason line after: "Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishes a setup."

### Row 35. Setup 2: fastball in, then off-speed away

- Changed: reason line, close list
- Call before: Slider, strike, spot away (setup); drawn among finishes
- Call after: Slider, strike, spot away (setup); drawn among finishes
- Label before: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Label after: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list before: Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 100.0%
- Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 100.0%
- Reason line before: "Slider: best pitch here. Of the close calls, this one finishs a setup."
- Reason line after: "Slider: best pitch here. Of the close calls, this one finishes a setup."

### Row 36. Setup 2 bonus: hard cutter in to a lefty, then fading changeup

- Changed: reason line, close list
- Call before: Changeup, strike, spot away (setup); drawn among finishes
- Call after: Changeup, strike, spot away (setup); drawn among finishes
- Label before: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Label after: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list before: Cutter strike ▶start 1,2,3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 84.5%; Slider strike ✔fin s2_base_strike 15.5%
- Close list after: Cutter strike ▶start 3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 81.8%; Slider strike ✔fin s2_base_strike 18.2%
- Reason line before: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Up 1, 5th: the score and inning change the best pitch here. Bottom of the order on deck: that changes the best pitch here."

### Row 37. Setup 3: fastball, then changeup

- Changed: label, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 1,2,3 100.0%
- Close list after: Fastball strike ▶start 3 100.0%
- Reason line before: "Fastball: best pitch here (landing today, 9 of 16 for strikes)."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 16 for strikes)."

### Row 38. Setup 4: two off-speed, then the fastball

- Changed: label, reason line, close list
- Call before: Fastball, strike, no spot; drawn among finishes
- Call after: Fastball, strike, no spot; drawn among finishes
- Label before: "Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball in sets up the off-speed pitch away."
- Label after: "Finishes the setup: two off-speed pitches, now the fastball."
- Close list before: Fastball strike ✔fin s4_base ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ✔fin s4_base ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishs a setup."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishes a setup."

### Row 39. Setup 7: two strikes, fastball high in the zone, then above it

- Changed: close list
- Call before: Curveball, chase down, spot chase down (pro data); drawn among finishes
- Call after: Curveball, chase down, spot chase down (pro data); drawn among finishes
- Label before: "Finishes the setup: fastball up, now the off-speed pitch just below the zone."
- Label after: "Finishes the setup: fastball up, now the off-speed pitch just below the zone."
- Close list before: Fastball strike ▶start 1,2,3,7 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 18.2%; Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 23.1%; Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 26.2%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 16.7%; Changeup chase down ✔fin s1_base_chase_down+s3_base 15.7%; Changeup chase away ✔fin s3_base 0.1%
- Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 17.9%; Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 23.1%; Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 26.3%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 16.8%; Changeup chase down ✔fin s1_base_chase_down+s3_base 15.7%; Changeup chase away ✔fin s3_base 0.1%
- Reason line before: "Fastball (chase up), Curveball, Curveball (chase down), Changeup, Changeup (chase down) or Changeup (chase away): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Fastball (chase up), Curveball, Curveball (chase down), Changeup, Changeup (chase down) or Changeup (chase away): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 40. Setup 9: first-pitch curveball taken for a strike

- Changed: close list
- Call before: Changeup, strike, no spot; drawn among finishes
- Call after: Changeup, strike, no spot; drawn among finishes
- Label before: "Follows the first-pitch breaking ball he took for a strike."
- Label after: "Follows the first-pitch breaking ball he took for a strike."
- Close list before: Fastball strike ✔fin s9_base ▶start 1,2,3 33.5%; Fastball chase up ✔fin s9_base ▶start 1,3 8.6%; Curveball strike (not drawn: outside the pool); Curveball chase down (not drawn: outside the pool); Changeup strike ✔fin s9_base 41.8%; Changeup chase down ✔fin s9_base 16.2%
- Close list after: Fastball strike ✔fin s9_base ▶start 3 33.5%; Fastball chase up ✔fin s9_base ▶start 1,3 8.6%; Curveball strike (not drawn: outside the pool); Curveball chase down (not drawn: outside the pool); Changeup strike ✔fin s9_base 41.8%; Changeup chase down ✔fin s9_base 16.2%
- Reason line before: "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 41. Front door: sinker to a lefty

- Changed: label, close list
- Call before: Sinker, strike, spot in (door); drawn among finishes
- Call after: Sinker, strike, spot in (door); drawn among finishes
- Label before: "Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it. Front door sinker: starts at his hip, comes back over the inside corner."
- Label after: "Front door sinker: starts at his hip, comes back over the inside corner."
- Close list before: Sinker strike ✔fin s4_base ▶start 1,2,3,7 47.9%; Sinker chase up ✔fin s4_base ▶start 1,3 15.5%; Sinker chase down ✔fin s4_base ▶start 3 36.6%; Changeup strike (not drawn: outside the pool); Changeup chase down (not drawn: outside the pool)
- Close list after: Sinker strike ✔fin s4_base ▶start 2,3 48.0%; Sinker chase up ✔fin s4_base ▶start 1,3 15.4%; Sinker chase down ✔fin s4_base ▶start 3 36.6%; Changeup strike (not drawn: outside the pool); Changeup chase down (not drawn: outside the pool)
- Reason line before: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 42. Back door: slider to a lefty

- Changed: label, close list
- Call before: Slider, strike, spot away (door); drawn among finishes
- Call after: Slider, strike, spot away (door); drawn among finishes
- Label before: "Finishes the setup: fastball in, now the off-speed pitch for a strike. Back door: starts off the outside edge, comes back over the outside corner."
- Label after: "Back door: starts off the outside edge, comes back over the outside corner."
- Close list before: Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 64.8%; Slider chase down (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 35.2%
- Close list after: Fastball strike ▶start 2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 65.1%; Slider chase down (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 34.9%
- Reason line before: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
