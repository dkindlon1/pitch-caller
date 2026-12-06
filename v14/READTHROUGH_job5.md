# V1.4 job 5: read-through for Drew (the same 30 situations as jobs 3 and 4)

**For Drew to grade. Nothing here is marked right or wrong.** Engine `app/engine_v14.js` (engine_v14 job4 (contract rev 9)), bundle
`1c1d1a162bf2…`, seed 20261205 for every call (a different seed can change a drawn call, never the close list).

Default set-up unless the situation says otherwise: right-handed pitcher with fastball (strike grade 6, confidence 5),
curveball (5, 6) and changeup (5, 5); earlier today he threw fastballs 9 of 15 for strikes, curveballs 3 of 6, changeups 2 of 4;
right-handed hitter batting 5th with no grades, 6-hole hitter on deck; 3rd inning, tie, our home game.

## Calls that changed from job 4 (seed 20261205 both times; a call is pitch, intent and spot)

| # | Situation | Job 4 call | Job 5 call | Why |
|---|---|---|---|---|
| 9 | 3-2 late | Curveball, chase down (in the dirt), spot chase down | Curveball, strike | The curveball in the dirt is now judged with normal misses: at two strikes it gets 1.41 times the misses of a curveball aimed in the zone (job 4: 1.91) and 1.20 times the balls (job 4: 1.05). At 3-2 that costs more than it gains, so it left the close list and the curveball strike is the only close call |
| 10 | Runner on third, 1 out | Curveball, strike, spot up | Curveball, strike | Same pitch and intent; the `up` spot is gone (with a foot of normal miss no spot gains 0.010 runs). The fastball chase up and the curveball in the dirt left the close list: judged with misses, both get fewer swings and misses than before and still more balls than a strike |
| 13 | Bases loaded, full count, late | Curveball, strike, spot up | Curveball, strike | Same pitch and intent; the `up` spot is gone (same reason as #10). The curveball in the dirt, drawn 56% of the time in job 4, is out of the close list: this is check 1, which now passes |
| 14 | A pitch shaken off | Curveball, chase down (in the dirt), spot chase down | Curveball, strike | Drawn both times. The curveball in the dirt lost most of its weight (22% to 7%) once its misses and balls were counted, and the changeup strike moved up; the same seed now lands on the curveball strike |
| 15 | Hitter who missed a slider earlier | Slider, strike, spot away | Slider, strike | Same pitch and intent; the `away` spot is gone: aiming at a third with a foot of normal miss gains at most 0.0095 runs, under the 0.010 line |
| 17 | A two-pitch pitcher | Fastball, strike, spot away | Fastball, strike | Same pitch and intent; the `away` spot is gone (same reason as #15) |
| 23 | Up 11 in the 7th (blowout) | Fastball, strike, spot away | Fastball, strike | Same pitch and intent; the `away` spot is gone (same reason as #15) |
| 24 | Up 12 in the 7th (decided game) | Fastball, strike, spot away | Fastball, strike | Same pitch and intent; the `away` spot is gone (same reason as #15) |
| 27 | Curveball off today | Fastball, strike, spot away | Fastball, strike | Same pitch and intent; the `away` spot is gone (same reason as #15). The fastball chase up left the close list |
| 29 | Switch hitter at 1-1 | Fastball, strike, spot up | Fastball, strike | Same pitch and intent; the `up` spot is gone (same reason as #15) |
| 30 | Coach tap: late on the fastball | Fastball, strike, spot away | Fastball, strike | Same pitch and intent; the `away` spot is gone (same reason as #15) |

11 of 30 calls changed. Close lists for the changed ones (job 4 → job 5):

- #9: Curveball chase down (in the dirt) 100.0% → **Curveball strike 100.0%**
- #10: Fastball chase up 38.3%; Curveball strike 45.4%; Curveball chase down (in the dirt) 14.1%; Changeup strike 2.2% → **Curveball strike 95.3%; Changeup strike 4.7%**
- #13: Curveball strike 44.1%; Curveball chase down (in the dirt) 55.9% → **Curveball strike 100.0%**
- #14: Curveball strike 40.3%; Curveball chase down (in the dirt) 22.0%; Changeup strike 37.7% → **Curveball strike 47.8%; Curveball chase down (in the dirt) 7.3%; Changeup strike 44.8%**
- #15: Fastball strike 18.8%; Fastball chase up 13.6%; Slider strike 34.8%; Slider chase down (in the dirt) 31.7%; Changeup strike 1.1% → **Fastball strike 23.7%; Slider strike 43.8%; Slider chase down (in the dirt) 31.2%; Changeup strike 1.3%**
- #17: Fastball strike 86.4%; Changeup strike 13.6% → **Fastball strike 86.4%; Changeup strike 13.6%**
- #23: Fastball strike 91.0%; Curveball strike 9.0% → **Fastball strike 91.0%; Curveball strike 9.0%**
- #24: Fastball strike 91.0%; Curveball strike 9.0% → **Fastball strike 91.0%; Curveball strike 9.0%**
- #27: Fastball strike 72.6%; Fastball chase up 2.2%; Changeup strike 25.2% → **Fastball strike 74.2%; Changeup strike 25.8%**
- #29: Fastball strike 99.1%; Curveball strike 0.9% → **Fastball strike 99.1%; Curveball strike 0.9%**
- #30: Fastball strike 84.1%; Curveball strike 15.9% → **Fastball strike 84.1%; Curveball strike 15.9%**

How to read each one: **the call** (pitch, intent, spot), **the reason line** the coach would see, **the close calls**
(every call within 0.010 runs of the best, with the chance it is drawn), and **the runner-up** (the best call with a
different pitch, and how far behind it is in runs). "Win chance" is our chance of winning from this pitch.

## 1. First pitch to a new hitter
0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 93.1%; Changeup strike 6.9%
- Runner-up: Changeup strike, 0.009 runs behind
- Win chance now 49.3%; one run is worth 8.49 points

## 2. 0-2, two strikes
0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 5.5%; Curveball chase down (in the dirt) 70.3%; Changeup chase down (in the dirt) 24.3%
- Runner-up: Changeup chase down (in the dirt), 0.007 runs behind
- Win chance now 55.0%; one run is worth 11.30 points; borrowed: chase

## 3. 1-2, two strikes, runner on first
1-2, runner on first, 1 out, 4th, up 1.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 29.7%; Curveball chase down (in the dirt) 70.3%
- Runner-up: Changeup chase down (in the dirt), 0.017 runs behind
- Win chance now 64.9%; one run is worth 12.67 points; borrowed: chase, wild pitch

## 4. 3-0, fastball landing
3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Curveball strike, 0.018 runs behind
- Win chance now 46.3%; one run is worth 11.67 points

## 5. 3-0, breaking ball landing better today
3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- **Call: Slider, strike**, no spot
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Close calls: Slider strike 100.0%
- Runner-up: Changeup strike, 0.024 runs behind
- Win chance now 46.3%; one run is worth 11.67 points

## 6. 3-1, fastball landing
3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Curveball strike, 0.026 runs behind
- Win chance now 47.4%; one run is worth 14.49 points

## 7. 3-1, breaking ball landing better today
3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- **Call: Slider, strike**, no spot
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Close calls: Slider strike 100.0%
- Runner-up: Changeup strike, 0.012 runs behind
- Win chance now 47.4%; one run is worth 14.49 points

## 8. 2-2 late
2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 34.5%; Curveball chase down (in the dirt) 65.5%
- Runner-up: Changeup chase down (in the dirt), 0.013 runs behind
- Win chance now 58.2%; one run is worth 35.06 points; borrowed: chase, wild pitch

## 9. 3-2 late
3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Close calls: Curveball strike 100.0%
- Runner-up: Changeup strike, 0.011 runs behind
- Win chance now 78.5%; one run is worth 41.71 points

## 10. Runner on third, 1 out
1-1, runner on third, 1 out, 5th, tie.

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 95.3%; Changeup strike 4.7%
- Runner-up: Changeup strike, 0.010 runs behind
- Win chance now 41.8%; one run is worth 12.99 points

## 11. Runner on third, nobody out
0-0, runner on third, 0 outs, 6th, down 1.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 47.4%; Curveball strike 39.1%; Changeup strike 13.5%
- Runner-up: Curveball strike, 0.002 runs behind
- Win chance now 20.3%; one run is worth 7.84 points

## 12. Bases loaded
2-1, bases loaded, 1 out, 6th, down 1.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.024 runs behind
- Win chance now 18.3%; one run is worth 7.05 points

## 13. Bases loaded, full count, late
3-2, bases loaded, 2 outs, 7th, tie, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Close calls: Curveball strike 100.0%
- Runner-up: Changeup strike, 0.016 runs behind
- Win chance now 36.8%; one run is worth 21.21 points

## 14. A pitch shaken off
1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 47.8%; Curveball chase down (in the dirt) 7.3%; Changeup strike 44.8%
- Runner-up: Changeup strike, 0.001 runs behind
- Win chance now 54.4%; one run is worth 13.23 points

## 15. Hitter who missed a slider earlier
0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.

- **Call: Slider, strike**, no spot
- Reason line: "Fastball, Slider, Slider (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 23.7%; Slider strike 43.8%; Slider chase down (in the dirt) 31.2%; Changeup strike 1.3%
- Runner-up: Fastball strike, 0.005 runs behind
- Win chance now 52.1%; one run is worth 15.80 points

## 16. Pitch-around on
1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).

- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Reason line: "Pitching around: chase pitches only. Fastball (chase up): best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball chase up 100.0%
- Runner-up: Curveball chase up, 0.014 runs behind
- Win chance now 44.2%; one run is worth 17.62 points; borrowed: chase

## 17. A two-pitch pitcher
1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 86.4%; Changeup strike 13.6%
- Runner-up: Changeup strike, 0.008 runs behind
- Win chance now 50.8%; one run is worth 9.50 points

## 18. Every grade blank
0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 61.3%; Curveball strike 14.7%; Changeup strike 24.0%
- Runner-up: Changeup strike, 0.006 runs behind
- Win chance now 49.3%; one run is worth 8.49 points

## 19. 3-1, tie game in the 7th
3-1, runner on second, 1 out, 7th, tie, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 22.3%; Curveball strike 45.4%; Changeup strike 32.3%
- Runner-up: Changeup strike, 0.003 runs behind
- Win chance now 40.6%; one run is worth 23.50 points

## 20. The same 3-1, up 8 in the 2nd
3-1, runner on second, 1 out, 2nd, up 8, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 8, 2nd: the score and inning change the best pitch here."
- Close calls: Fastball strike 38.2%; Curveball strike 36.3%; Changeup strike 25.4%
- Runner-up: Fastball strike, 0.000 runs behind
- Win chance now 94.4%; one run is worth 2.37 points

## 21. Power-5 hitter, first base open, 9-hole on deck
2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
- Close calls: Fastball strike 28.7%; Curveball strike 37.8%; Changeup strike 33.6%
- Runner-up: Changeup strike, 0.001 runs behind
- Win chance now 55.3%; one run is worth 22.38 points

## 22. Contact-5 leadoff hitter at 1-2
1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 19.6%; Curveball chase down (in the dirt) 80.4%
- Runner-up: Changeup chase down (in the dirt), 0.014 runs behind
- Win chance now 50.8%; one run is worth 10.74 points; borrowed: chase

## 23. Up 11 in the 7th (blowout)
1-1, runner on first, 1 out, 7th, up 11, our home game.

- **Call: Fastball, strike**, no spot
- Reason line: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 91.0%; Curveball strike 9.0%
- Runner-up: Curveball strike, 0.009 runs behind
- Win chance now 100.0%; one run is worth 0.02 points; **decided game: ranked by runs allowed**
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.

## 24. Up 12 in the 7th (decided game)
1-1, runner on first, 1 out, 7th, up 12, our home game.

- **Call: Fastball, strike**, no spot
- Reason line: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 91.0%; Curveball strike 9.0%
- Runner-up: Curveball strike, 0.009 runs behind
- Win chance now 100.0%; one run is worth 0.00 points; **decided game: ranked by runs allowed**
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.

## 25. 2-0, nobody on
2-0, nobody on, 1 out, 3rd, tie.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Runner-up: Changeup strike, 0.012 runs behind
- Win chance now 52.5%; one run is worth 10.98 points

## 26. Coach picks the spot (down and away)
0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.

- **Call: Fastball, strike**, spot **down away** (coach)
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 70.0%; Curveball strike 8.9%; Changeup strike 21.1%
- Runner-up: Changeup strike, 0.007 runs behind
- Win chance now 50.9%; one run is worth 12.55 points

## 27. Curveball off today
1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 74.2%; Changeup strike 25.8%
- Runner-up: Changeup strike, 0.007 runs behind
- Win chance now 54.4%; one run is worth 13.23 points

## 28. Strong slider, wild fastball (grades)
0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.

- **Call: Slider, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Slider (chase down): best pitch here."
- Close calls: Slider chase down (in the dirt) 100.0%
- Runner-up: Changeup chase down (in the dirt), 0.031 runs behind
- Win chance now 54.5%; one run is worth 9.89 points; borrowed: chase

## 29. Switch hitter at 1-1
1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 99.1%; Curveball strike 0.9%
- Runner-up: Curveball strike, 0.010 runs behind
- Win chance now 50.9%; one run is worth 10.74 points

## 30. Coach tap: late on the fastball
1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 84.1%; Curveball strike 15.9%
- Runner-up: Curveball strike, 0.008 runs behind
- Win chance now 50.2%; one run is worth 12.45 points
- Notes: Late on the fastball: staying hard is reasonable.

---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
