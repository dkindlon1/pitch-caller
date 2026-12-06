# V1.4 job 3: read-through for Drew (30 situations)

**For Drew to grade. Nothing here is marked right or wrong.** Engine `app/engine_v14.js` (engine_v14 job3 (contract rev 8)), bundle
`4b3248c25b00…`, seed 20261205 for every call (a different seed can change a drawn call, never the close list).

Default set-up unless the situation says otherwise: right-handed pitcher with fastball (strike grade 6, confidence 5),
curveball (5, 6) and changeup (5, 5); earlier today he threw fastballs 9 of 15 for strikes, curveballs 3 of 6, changeups 2 of 4;
right-handed hitter batting 5th with no grades, 6-hole hitter on deck; 3rd inning, tie, our home game.

How to read each one: **the call** (pitch, intent, spot), **the reason line** the coach would see, **the close calls**
(every call within 0.010 runs of the best, with the chance it is drawn), and **the runner-up** (the best call with a
different pitch, and how far behind it is in runs). "Win chance" is our chance of winning from this pitch.

## 1. First pitch to a new hitter
0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 45.5%; Curveball strike 30.0%; Changeup strike 24.5%
- Runner-up: Curveball strike, 0.003 runs behind
- Win chance now 50.0%; one run is worth 8.54 points

## 2. 0-2, two strikes
0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Fastball (chase up) or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Fastball chase up 28.1%; Curveball chase down (in the dirt) 71.9%
- Runner-up: Fastball chase up, 0.006 runs behind
- Win chance now 54.9%; one run is worth 11.29 points; borrowed: chase

## 3. 1-2, two strikes, runner on first
1-2, runner on first, 1 out, 4th, up 1.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball (chase down): best pitch here (landing today, 3 of 6 for strikes)."
- Close calls: Curveball chase down (in the dirt) 100.0%
- Runner-up: Fastball chase up, 0.012 runs behind
- Win chance now 64.6%; one run is worth 12.59 points; borrowed: chase, wild pitch

## 4. 3-0, fastball landing
3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Curveball strike, 0.014 runs behind
- Win chance now 45.0%; one run is worth 11.40 points

## 5. 3-0, breaking ball landing better today
3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- **Call: Slider, strike**, no spot
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Close calls: Slider strike 100.0%
- Runner-up: Changeup strike, 0.019 runs behind
- Win chance now 45.0%; one run is worth 11.40 points

## 6. 3-1, fastball landing
3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Curveball strike, 0.025 runs behind
- Win chance now 47.5%; one run is worth 14.51 points

## 7. 3-1, breaking ball landing better today
3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- **Call: Slider, strike**, no spot
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Close calls: Slider strike 100.0%
- Runner-up: Changeup strike, 0.013 runs behind
- Win chance now 47.5%; one run is worth 14.51 points

## 8. 2-2 late
2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Fastball (chase up) or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Fastball chase up 5.8%; Curveball chase down (in the dirt) 94.2%
- Runner-up: Fastball chase up, 0.009 runs behind
- Win chance now 58.6%; one run is worth 35.33 points; borrowed: chase, wild pitch

## 9. 3-2 late
3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball (chase down): best pitch here (landing today, 3 of 6 for strikes)."
- Close calls: Curveball chase down (in the dirt) 100.0%
- Runner-up: Changeup chase away, 0.016 runs behind
- Win chance now 78.7%; one run is worth 42.24 points; borrowed: chase, wild pitch

## 10. Runner on third, 1 out
1-1, runner on third, 1 out, 5th, tie.

- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Reason line: "Fastball, Fastball (chase up) or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 11.2%; Fastball chase up 39.4%; Curveball strike 49.3%
- Runner-up: Curveball strike, 0.000 runs behind
- Win chance now 42.6%; one run is worth 13.19 points; borrowed: chase

## 11. Runner on third, nobody out
0-0, runner on third, 0 outs, 6th, down 1.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 53.9%; Curveball strike 33.5%; Changeup strike 12.6%
- Runner-up: Curveball strike, 0.004 runs behind
- Win chance now 19.9%; one run is worth 7.70 points

## 12. Bases loaded
2-1, bases loaded, 1 out, 6th, down 1.

- **Call: Fastball, strike**, spot **up** (pro data)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.027 runs behind
- Win chance now 18.3%; one run is worth 7.07 points; borrowed: spot

## 13. Bases loaded, full count, late
3-2, bases loaded, 2 outs, 7th, tie, our home game.

- **Call: Changeup, chase away**, spot **chase away** (pro data)
- Reason line: "Changeup (chase away): best pitch here (landing today, 2 of 4 for strikes). Tie game, 7th: the score and inning change the best pitch here."
- Close calls: Changeup chase away 100.0%
- Runner-up: Curveball chase down (in the dirt), 0.022 runs behind
- Win chance now 39.3%; one run is worth 22.67 points; borrowed: chase

## 14. A pitch shaken off
1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball, Curveball (chase down), Changeup or Changeup (chase away): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 32.5%; Curveball chase down (in the dirt) 15.6%; Changeup strike 30.2%; Changeup chase away 21.7%
- Runner-up: Changeup strike, 0.001 runs behind
- Win chance now 54.3%; one run is worth 13.21 points; borrowed: chase

## 15. Hitter who missed a slider earlier
0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.

- **Call: Slider, strike**, spot **away** (pro data)
- Reason line: "Fastball, Fastball (chase up), Slider, Slider (chase down), Slider (chase away), Changeup or Changeup (chase away): too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 26.3%; Fastball chase up 15.7%; Slider strike 24.8%; Slider chase down (in the dirt) 13.1%; Slider chase away 8.9%; Changeup strike 2.2%; Changeup chase away 8.9%
- Runner-up: Fastball strike, 0.000 runs behind
- Win chance now 51.3%; one run is worth 15.56 points; borrowed: spot

## 16. Pitch-around on
1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).

- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Reason line: "Pitching around: chase pitches only. Fastball (chase up), Fastball (chase away) or Changeup (chase away): too close to call, mixing so he can't sit on one."
- Close calls: Fastball chase up 45.2%; Fastball chase away 20.2%; Changeup chase away 34.6%
- Runner-up: Changeup chase away, 0.002 runs behind
- Win chance now 44.5%; one run is worth 17.78 points; borrowed: chase

## 17. A two-pitch pitcher
1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.

- **Call: Fastball, strike**, spot **away** (pro data)
- Reason line: "Fastball: best pitch here (landing today, 6 of 10 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.014 runs behind
- Win chance now 50.2%; one run is worth 9.44 points; borrowed: spot

## 18. Every grade blank
0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 37.2%; Curveball strike 33.1%; Changeup strike 29.7%
- Runner-up: Fastball strike, 0.000 runs behind
- Win chance now 50.0%; one run is worth 8.54 points

## 19. 3-1, tie game in the 7th
3-1, runner on second, 1 out, 7th, tie, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 20.1%; Curveball strike 47.8%; Changeup strike 32.1%
- Runner-up: Changeup strike, 0.003 runs behind
- Win chance now 40.8%; one run is worth 23.65 points

## 20. The same 3-1, up 8 in the 2nd
3-1, runner on second, 1 out, 2nd, up 8, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 8, 2nd: the score and inning change the best pitch here."
- Close calls: Fastball strike 38.5%; Curveball strike 36.0%; Changeup strike 25.5%
- Runner-up: Fastball strike, 0.000 runs behind
- Win chance now 94.4%; one run is worth 2.39 points

## 21. Power-5 hitter, first base open, 9-hole on deck
2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Fastball (chase up), Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
- Close calls: Fastball strike 24.7%; Fastball chase up 7.4%; Curveball strike 30.4%; Curveball chase down (in the dirt) 9.9%; Changeup strike 27.6%
- Runner-up: Changeup strike, 0.001 runs behind
- Win chance now 54.9%; one run is worth 22.19 points

## 22. Contact-5 leadoff hitter at 1-2
1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Fastball (chase up) or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Fastball chase up 16.3%; Curveball chase down (in the dirt) 83.7%
- Runner-up: Fastball chase up, 0.008 runs behind
- Win chance now 51.5%; one run is worth 10.83 points; borrowed: chase

## 23. Up 11 in the 7th (blowout)
1-1, runner on first, 1 out, 7th, up 11, our home game.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Fastball, Fastball (chase up), Fastball (chase down), Fastball (chase away), Curveball, Curveball (chase up), Curveball (chase down), Curveball (chase away), Changeup, Changeup (chase up), Changeup (chase down) or Changeup (chase away): too close to call, mixing so he can't sit on one. Up 11, 7th: the score and inning change the best pitch here."
- Close calls: Fastball strike 3.3%; Fastball chase up 11.1%; Fastball chase down (in the dirt) 6.5%; Fastball chase away 9.7%; Curveball strike 3.3%; Curveball chase up 3.7%; Curveball chase down (in the dirt) 6.7%; Curveball chase away 11.6%; Changeup strike 3.3%; Changeup chase up 7.4%; Changeup chase down (in the dirt) 9.1%; Changeup chase away 24.3%
- Runner-up: Changeup chase away, 0.000 runs behind
- Win chance now 100.0%; one run is worth 0.01 points; borrowed: chase, wild pitch

## 24. Up 12 in the 7th (decided game)
1-1, runner on first, 1 out, 7th, up 12, our home game.

- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Reason line: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball, Fastball (chase up), Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 41.5%; Fastball chase up 25.2%; Curveball strike 24.0%; Changeup strike 9.4%
- Runner-up: Curveball strike, 0.004 runs behind
- Win chance now 100.0%; one run is worth 0.00 points; **decided game: ranked by runs allowed**; borrowed: chase
- Notes: Decided game: one run moves the winning chance by less than 0.0001, so pitches are ranked by expected runs allowed.

## 25. 2-0, nobody on
2-0, nobody on, 1 out, 3rd, tie.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.015 runs behind
- Win chance now 52.1%; one run is worth 10.92 points

## 26. Coach picks the spot (down and away)
0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.

- **Call: Fastball, strike**, spot **down away** (coach)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.012 runs behind
- Win chance now 50.0%; one run is worth 12.38 points

## 27. Curveball off today
1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- **Call: Fastball, strike**, spot **away** (pro data)
- Reason line: "Fastball, Fastball (chase up) or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 71.1%; Fastball chase up 15.4%; Changeup strike 13.5%
- Runner-up: Changeup strike, 0.008 runs behind
- Win chance now 54.3%; one run is worth 13.21 points; borrowed: spot

## 28. Strong slider, wild fastball (grades)
0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.

- **Call: Slider, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Slider (chase down): best pitch here."
- Close calls: Slider chase down (in the dirt) 100.0%
- Runner-up: Fastball chase up, 0.031 runs behind
- Win chance now 54.5%; one run is worth 9.88 points; borrowed: chase

## 29. Switch hitter at 1-1
1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).

- **Call: Fastball, strike**, spot **up** (pro data)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.017 runs behind
- Win chance now 50.2%; one run is worth 10.64 points; borrowed: spot

## 30. Coach tap: late on the fastball
1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".

- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Reason line: "Fastball, Fastball (chase up), Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 34.3%; Fastball chase up 27.7%; Curveball strike 24.9%; Changeup strike 13.1%
- Runner-up: Curveball strike, 0.003 runs behind
- Win chance now 50.6%; one run is worth 12.51 points; borrowed: chase
- Notes: Late on the fastball: staying hard is reasonable.

---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
