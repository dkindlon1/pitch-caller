# Job 10c part 2: read-through rows that changed with the base refit (every row proposed; Drew grades)

Engine `app/engine_v14.js` (unchanged since `7fac5902`). Old bundle `bf8e56d92e10…`, new bundle
`eb1b64ac1701…`. Same 42 states (job 10e's at-bat logs, made by `367c4b72` on the old bundle), same seed
20261205, same coach choices. Job 10d reproduced on the old bundle: 42 of 42.
With the new bundle, job 10e's engine would make a different at-bat log in 4 of the 28 made rows (rows 5, 9, 17, 20).

| # | Situation | What changed | Call before the refit | Call after | Label before | Label after |
|---|---|---|---|---|---|---|
| 1 | First pitch to a new hitter | reason line, close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: sets up the changeup next. | Good setup pitch: sets up the changeup next. |
| 2 | 0-2, two strikes | close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | none |
| 3 | 1-2, two strikes, runner on first | reason line, close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | none |
| 4 | 3-0, fastball landing | close list | Fastball, strike, no spot | Fastball, strike, no spot | none | none |
| 8 | 2-2 late | reason line, close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | none |
| 9 | 3-2 late | close list | Curveball, strike, no spot | Curveball, strike, no spot | none | none |
| 11 | Runner on third, nobody out | close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: sets up the changeup next. | Good setup pitch: sets up the changeup next. |
| 13 | Bases loaded, full count, late | reason line, close list | Changeup, strike, no spot | Changeup, strike, no spot | none | none |
| 14 | A pitch shaken off | close list | Curveball, strike, no spot | Curveball, strike, no spot | none | none |
| 15 | Hitter who missed a slider earlier | close list | Fastball, strike, no spot | Fastball, strike, no spot | Follows the first-pitch breaking ball he took for a strike. | Follows the first-pitch breaking ball he took for a strike. |
| 18 | Every grade blank | close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: sets up the changeup next. | Good setup pitch: sets up the changeup next. |
| 19 | 3-1, tie game in the 7th | close list | Curveball, strike, no spot | Curveball, strike, no spot | none | none |
| 20 | The same 3-1, up 8 in the 2nd | reason line, close list | Curveball, strike, no spot | Curveball, strike, no spot | none | none |
| 21 | Power-5 hitter, first base open, 9-hole on deck | close list | Curveball, strike, no spot | Curveball, strike, no spot | none | none |
| 22 | Contact-5 leadoff hitter at 1-2 | close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | none | none |
| 23 | Up 11 in the 7th (blowout) | close list | Fastball, strike, no spot | Fastball, strike, no spot | none | none |
| 24 | Up 12 in the 7th (decided game) | close list | Fastball, strike, no spot | Fastball, strike, no spot | none | none |
| 26 | Coach picks the spot (down and away) | close list | Fastball, strike, spot down away (coach) | Fastball, strike, spot down away (coach) | Good setup pitch: sets up the changeup next. | Good setup pitch: sets up the changeup next. |
| 30 | Coach tap: late on the fastball | close list | Fastball, strike, no spot | Fastball, strike, no spot | Good setup pitch: sets up the changeup next (he's seen this one). | Good setup pitch: sets up the changeup next (he's seen this one). |
| 32 | Walk spot: up 1, second and third, bottom 7th | close list | Curveball, strike, no spot | Curveball, strike, no spot | none | none |
| 33 | Setup 1: fastball up, then off-speed | reason line, close list | Curveball, strike, spot down (setup) | Curveball, strike, spot down (setup) | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. | Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone. |
| 36 | Setup 2 bonus: hard cutter in to a lefty, then fading changeup | reason line, close list | Changeup, strike, spot away (setup) | Changeup, strike, spot away (setup) | Finishes the setup: fastball in, now the off-speed pitch for a strike. | Finishes the setup: fastball in, now the off-speed pitch for a strike. |
| 38 | Setup 4: two off-speed, then the fastball | close list | Fastball, strike, no spot | Fastball, strike, no spot | Finishes the setup: two off-speed pitches, now the fastball. | Finishes the setup: two off-speed pitches, now the fastball. |
| 39 | Setup 7: two strikes, fastball high in the zone, then above it | reason line, close list | Curveball, chase down, spot chase down (pro data) | Curveball, chase down, spot chase down (pro data) | Finishes the setup: fastball up, now the off-speed pitch just below the zone. | Finishes the setup: fastball up, now the off-speed pitch just below the zone. |
| 40 | Setup 9: first-pitch curveball taken for a strike | pitch, intent, spot, spot source, reason line, close list | Changeup, strike, no spot | **Fastball, chase up, spot chase up (pro data)** | Follows the first-pitch breaking ball he took for a strike. | Follows the first-pitch breaking ball he took for a strike. |
| 41 | Front door: sinker to a lefty | reason line, close list | Sinker, strike, spot in (door) | Sinker, strike, spot in (door) | Front door sinker: starts at his hip, comes back over the inside corner. | Front door sinker: starts at his hip, comes back over the inside corner. |
| 42 | Back door: slider to a lefty | close list | Slider, strike, spot away (door) | Slider, strike, spot away (door) | Back door: starts off the outside edge, comes back over the outside corner. | Back door: starts off the outside edge, comes back over the outside corner. |

27 of 42 rows changed in some field. Rows whose **call** changed (pitch, intent or spot): **1** (row 40).
Rows whose **label** changed: **0**.
Walk option: it appears or goes away in no row.

## Each changed row: close list and reason line, before and after

### Row 1. First pitch to a new hitter

- Changed: reason line, close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: sets up the changeup next."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 3 100.0%; Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 100.0%
- Reason line before: "Fastball: best pitch here. Of the close calls, this one starts a setup."
- Reason line after: "Fastball: best pitch here."

### Row 2. 0-2, two strikes

- Changed: close list
- Call before: Curveball, chase down, spot chase down (pro data); drawn among all
- Call after: Curveball, chase down, spot chase down (pro data); drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 5.1%; Curveball chase down 80.8%; Changeup chase down 14.1%
- Close list after: Curveball strike 12.1%; Curveball chase down 87.3%; Changeup chase down 0.6%
- Reason line before: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Reason line after: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."

### Row 3. 1-2, two strikes, runner on first

- Changed: reason line, close list
- Call before: Curveball, chase down, spot chase down (pro data); drawn among all
- Call after: Curveball, chase down, spot chase down (pro data); drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 19.1%; Curveball chase down 40.5%; Changeup strike 16.5%; Changeup chase down 23.8%
- Close list after: Curveball strike 28.3%; Curveball chase down 60.4%; Changeup chase down 11.4%
- Reason line before: "Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Reason line after: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."

### Row 4. 3-0, fastball landing

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among all
- Call after: Fastball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Fastball strike 78.4%; Curveball strike 21.6%
- Close list after: Fastball strike 80.1%; Curveball strike 19.9%
- Reason line before: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Reason line after: "Fastball or Curveball: too close to call, mixing so he can't sit on one."

### Row 8. 2-2 late

- Changed: reason line, close list
- Call before: Curveball, chase down, spot chase down (pro data); drawn among all
- Call after: Curveball, chase down, spot chase down (pro data); drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 30.1%; Curveball chase down 61.8%; Changeup chase down 8.1%
- Close list after: Curveball strike 36.2%; Curveball chase down 63.8%
- Reason line before: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Reason line after: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."

### Row 9. 3-2 late

- Changed: close list
- Call before: Curveball, strike, no spot; drawn among all
- Call after: Curveball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 45.4%; Changeup strike 54.6%
- Close list after: Curveball strike 42.6%; Changeup strike 57.4%
- Reason line before: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Reason line after: "Curveball or Changeup: too close to call, mixing so he can't sit on one."

### Row 11. Runner on third, nobody out

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: sets up the changeup next."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."

### Row 13. Bases loaded, full count, late

- Changed: reason line, close list
- Call before: Changeup, strike, no spot; drawn among all
- Call after: Changeup, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Changeup strike 100.0%
- Close list after: Curveball strike 4.4%; Changeup strike 95.6%
- Reason line before: "Changeup: best pitch here (landing today, 2 of 4 for strikes). Tie game, 7th: the score and inning change the best pitch here."
- Reason line after: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 7th: the score and inning change the best pitch here."

### Row 14. A pitch shaken off

- Changed: close list
- Call before: Curveball, strike, no spot; drawn among all
- Call after: Curveball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 60.5%; Curveball chase down 7.9%; Changeup strike 31.6%
- Close list after: Curveball strike 65.4%; Curveball chase down 9.1%; Changeup strike 25.5%
- Reason line before: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Reason line after: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."

### Row 15. Hitter who missed a slider earlier

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among finishes
- Call after: Fastball, strike, no spot; drawn among finishes
- Label before: "Follows the first-pitch breaking ball he took for a strike."
- Label after: "Follows the first-pitch breaking ball he took for a strike."
- Close list before: Fastball strike ✔fin s9_base ▶start 3 72.8%; Slider strike ↺missed (not drawn: outside the pool); Slider chase down ↺missed (not drawn: outside the pool); Changeup strike ✔fin s9_base 27.2%
- Close list after: Fastball strike ✔fin s9_base ▶start 3 66.9%; Slider strike ↺missed (not drawn: outside the pool); Slider chase down ↺missed (not drawn: outside the pool); Changeup strike ✔fin s9_base 33.1%
- Reason line before: "Fastball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Fastball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 18. Every grade blank

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among starts
- Call after: Fastball, strike, no spot; drawn among starts
- Label before: "Good setup pitch: sets up the changeup next."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 3 80.7%; Curveball strike ▶start 9 19.3%; Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 96.2%; Curveball strike ▶start 9 3.8%; Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."
- Reason line after: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."

### Row 19. 3-1, tie game in the 7th

- Changed: close list
- Call before: Curveball, strike, no spot; drawn among all
- Call after: Curveball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Fastball strike 31.9%; Curveball strike 41.2%; Changeup strike ✔fin s3_base 26.9%
- Close list after: Fastball strike 32.4%; Curveball strike 43.7%; Changeup strike ✔fin s3_base 23.8%
- Reason line before: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Reason line after: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."

### Row 20. The same 3-1, up 8 in the 2nd

- Changed: reason line, close list
- Call before: Curveball, strike, no spot; drawn among all
- Call after: Curveball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 74.6%; Changeup strike 25.4%
- Close list after: Fastball strike 12.5%; Curveball strike 64.2%; Changeup strike 23.3%
- Reason line before: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Reason line after: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."

### Row 21. Power-5 hitter, first base open, 9-hole on deck

- Changed: close list
- Call before: Curveball, strike, no spot; drawn among all
- Call after: Curveball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Fastball strike 37.1%; Curveball strike 35.7%; Changeup strike ✔fin s3_base 27.2%
- Close list after: Fastball strike 38.3%; Curveball strike 36.9%; Changeup strike ✔fin s3_base 24.8%
- Reason line before: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Reason line after: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."

### Row 22. Contact-5 leadoff hitter at 1-2

- Changed: close list
- Call before: Curveball, chase down, spot chase down (pro data); drawn among all
- Call after: Curveball, chase down, spot chase down (pro data); drawn among all
- Label before: none
- Label after: none
- Close list before: Curveball strike 17.4%; Curveball chase down 82.6%
- Close list after: Curveball strike 16.3%; Curveball chase down 83.7%
- Reason line before: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Reason line after: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."

### Row 23. Up 11 in the 7th (blowout)

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among all
- Call after: Fastball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Fastball strike 56.9%; Curveball strike 43.1%
- Close list after: Fastball strike 60.6%; Curveball strike 39.4%
- Reason line before: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Reason line after: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."

### Row 24. Up 12 in the 7th (decided game)

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among all
- Call after: Fastball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Fastball strike 56.9%; Curveball strike 43.1%
- Close list after: Fastball strike 60.6%; Curveball strike 39.4%
- Reason line before: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Reason line after: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."

### Row 26. Coach picks the spot (down and away)

- Changed: close list
- Call before: Fastball, strike, spot down away (coach); drawn among starts
- Call after: Fastball, strike, spot down away (coach); drawn among starts
- Label before: "Good setup pitch: sets up the changeup next."
- Label after: "Good setup pitch: sets up the changeup next."
- Close list before: Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ▶start 3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."

### Row 30. Coach tap: late on the fastball

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among all
- Call after: Fastball, strike, no spot; drawn among all
- Label before: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Label after: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list before: Fastball strike ▶start 3 55.7%; Curveball strike 44.3%
- Close list after: Fastball strike ▶start 3 58.9%; Curveball strike 41.1%
- Reason line before: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Reason line after: "Fastball or Curveball: too close to call, mixing so he can't sit on one."

### Row 32. Walk spot: up 1, second and third, bottom 7th

- Changed: close list
- Call before: Curveball, strike, no spot; drawn among all
- Call after: Curveball, strike, no spot; drawn among all
- Label before: none
- Label after: none
- Close list before: Fastball strike 29.4%; Curveball strike 34.3%; Changeup strike 36.3%
- Close list after: Fastball strike 26.2%; Curveball strike 33.4%; Changeup strike 40.4%
- Reason line before: "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here."
- Reason line after: "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here."

### Row 33. Setup 1: fastball up, then off-speed

- Changed: reason line, close list
- Call before: Curveball, strike, spot down (setup); drawn among finishes
- Call after: Curveball, strike, spot down (setup); drawn among finishes
- Label before: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Label after: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Close list before: Fastball strike ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 84.2%; Changeup strike ✔fin s1_base_strike+s3_base 15.8%
- Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0%
- Reason line before: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Curveball: best pitch here (landing today, 3 of 6 for strikes). Of the close calls, this one finishes a setup."

### Row 36. Setup 2 bonus: hard cutter in to a lefty, then fading changeup

- Changed: reason line, close list
- Call before: Changeup, strike, spot away (setup); drawn among finishes
- Call after: Changeup, strike, spot away (setup); drawn among finishes
- Label before: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Label after: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list before: Cutter strike ▶start 3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 81.8%; Slider strike ✔fin s2_base_strike 18.2%
- Close list after: Cutter strike ▶start 3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 100.0%
- Reason line before: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Up 1, 5th: the score and inning change the best pitch here. Bottom of the order on deck: that changes the best pitch here."
- Reason line after: "Changeup: best pitch here (landing today, 2 of 5 for strikes). Of the close calls, this one finishes a setup."

### Row 38. Setup 4: two off-speed, then the fastball

- Changed: close list
- Call before: Fastball, strike, no spot; drawn among finishes
- Call after: Fastball, strike, no spot; drawn among finishes
- Label before: "Finishes the setup: two off-speed pitches, now the fastball."
- Label after: "Finishes the setup: two off-speed pitches, now the fastball."
- Close list before: Fastball strike ✔fin s4_base ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Close list after: Fastball strike ✔fin s4_base ▶start 3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line before: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishes a setup."
- Reason line after: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishes a setup."

### Row 39. Setup 7: two strikes, fastball high in the zone, then above it

- Changed: reason line, close list
- Call before: Curveball, chase down, spot chase down (pro data); drawn among finishes
- Call after: Curveball, chase down, spot chase down (pro data); drawn among finishes
- Label before: "Finishes the setup: fastball up, now the off-speed pitch just below the zone."
- Label after: "Finishes the setup: fastball up, now the off-speed pitch just below the zone."
- Close list before: Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 17.9%; Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 23.1%; Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 26.3%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 16.8%; Changeup chase down ✔fin s1_base_chase_down+s3_base 15.7%; Changeup chase away ✔fin s3_base 0.1%
- Close list after: Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 17.2%; Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 24.9%; Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 28.4%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 15.4%; Changeup chase down ✔fin s1_base_chase_down+s3_base 14.1%
- Reason line before: "Fastball (chase up), Curveball, Curveball (chase down), Changeup, Changeup (chase down) or Changeup (chase away): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Fastball (chase up), Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

### Row 40. Setup 9: first-pitch curveball taken for a strike

- Changed: pitch, intent, spot, spot source, reason line, close list
- Call before: Changeup, strike, no spot; drawn among finishes
- Call after: Fastball, chase up, spot chase up (pro data); drawn among finishes
- Label before: "Follows the first-pitch breaking ball he took for a strike."
- Label after: "Follows the first-pitch breaking ball he took for a strike."
- Close list before: Fastball strike ✔fin s9_base ▶start 3 33.5%; Fastball chase up ✔fin s9_base ▶start 1,3 8.6%; Curveball strike (not drawn: outside the pool); Curveball chase down (not drawn: outside the pool); Changeup strike ✔fin s9_base 41.8%; Changeup chase down ✔fin s9_base 16.2%
- Close list after: Fastball strike ✔fin s9_base ▶start 3 34.7%; Fastball chase up ✔fin s9_base ▶start 1,3 11.4%; Curveball strike (not drawn: outside the pool); Curveball chase down (not drawn: outside the pool); Changeup strike ✔fin s9_base 39.2%; Changeup chase down ✔fin s9_base 14.6%
- Reason line before: "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Down 1, 6th: the score and inning change the best pitch here."

### Row 41. Front door: sinker to a lefty

- Changed: reason line, close list
- Call before: Sinker, strike, spot in (door); drawn among finishes
- Call after: Sinker, strike, spot in (door); drawn among finishes
- Label before: "Front door sinker: starts at his hip, comes back over the inside corner."
- Label after: "Front door sinker: starts at his hip, comes back over the inside corner."
- Close list before: Sinker strike ✔fin s4_base ▶start 2,3 48.0%; Sinker chase up ✔fin s4_base ▶start 1,3 15.4%; Sinker chase down ✔fin s4_base ▶start 3 36.6%; Changeup strike (not drawn: outside the pool); Changeup chase down (not drawn: outside the pool)
- Close list after: Sinker strike ✔fin s4_base ▶start 2,3 46.8%; Sinker chase up ✔fin s4_base ▶start 1,3 16.8%; Sinker chase down ✔fin s4_base ▶start 3 36.3%; Changeup strike (not drawn: outside the pool); Changeup chase down (not drawn: outside the pool)
- Reason line before: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Bottom of the order on deck: that changes the best pitch here."

### Row 42. Back door: slider to a lefty

- Changed: close list
- Call before: Slider, strike, spot away (door); drawn among finishes
- Call after: Slider, strike, spot away (door); drawn among finishes
- Label before: "Back door: starts off the outside edge, comes back over the outside corner."
- Label after: "Back door: starts off the outside edge, comes back over the outside corner."
- Close list before: Fastball strike ▶start 2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 65.1%; Slider chase down (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 34.9%
- Close list after: Fastball strike ▶start 2,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Fastball chase down ▶start 3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 58.2%; Slider chase down (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 41.8%
- Reason line before: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Reason line after: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

## Rows 9 and 13

### Row 9. 3-2 late (3-2)

- Call before: Curveball strike, no spot; drawn among all
- Call after: Curveball strike, no spot; drawn among all
- Close list before: Curveball strike 45.4%; Changeup strike 54.6%
- Close list after: Curveball strike 42.6%; Changeup strike 57.4%

Row 9: the call did not change.

### Row 13. Bases loaded, full count, late (3-2)

- Call before: Changeup strike, no spot; drawn among all
- Call after: Changeup strike, no spot; drawn among all
- Close list before: Changeup strike 100.0%
- Close list after: Curveball strike 4.4%; Changeup strike 95.6%

Row 13: the call did not change.

## Rows at 3-0 or 3-1

- Row 4 (3-0, "3-0, fastball landing"): before Fastball strike, no spot; after Fastball strike, no spot: did not change (the call is the same; changed: close list).
- Row 5 (3-0, "3-0, breaking ball landing better today"): before Slider strike, no spot; after Slider strike, no spot: did not change.
- Row 6 (3-1, "3-1, fastball landing"): before Fastball strike, no spot; after Fastball strike, no spot: did not change.
- Row 7 (3-1, "3-1, breaking ball landing better today"): before Slider strike, no spot; after Slider strike, no spot: did not change.
- Row 19 (3-1, "3-1, tie game in the 7th"): before Curveball strike, no spot; after Curveball strike, no spot: did not change (the call is the same; changed: close list).
- Row 20 (3-1, "The same 3-1, up 8 in the 2nd"): before Curveball strike, no spot; after Curveball strike, no spot: did not change (the call is the same; changed: reason line, close list).
- Row 31 (3-0, "Walk spot: tie, runner on third, bottom 7th"): before Changeup strike, no spot; after Changeup strike, no spot: did not change.
- Row 32 (3-0, "Walk spot: up 1, second and third, bottom 7th"): before Curveball strike, no spot; after Curveball strike, no spot: did not change (the call is the same; changed: close list).

Test 1's hard rule (coach choices included) on these rows: holds on both bundles.
