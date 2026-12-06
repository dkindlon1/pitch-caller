# V1.4 job 6: read-through for Drew (the same 30 situations as jobs 3 to 5, plus two walk spots)

**For Drew to grade. Nothing here is marked right or wrong.** Engine `app/engine_v14.js` (engine_v14 job6 (contract rev 11)), bundle
`1c1d1a162bf2…`, seed 20261205 for every call (a different seed can change a drawn call, never the close list).

Default set-up unless the situation says otherwise: right-handed pitcher with fastball (strike grade 6, confidence 5),
curveball (5, 6) and changeup (5, 5); earlier today he threw fastballs 9 of 15 for strikes, curveballs 3 of 6, changeups 2 of 4;
right-handed hitter batting 5th with no grades, 6-hole hitter on deck; 3rd inning, tie, our home game.

## Calls that changed from job 5 (seed 20261205 both times; a call is pitch, intent and spot)

**None.** All 30 calls are the same as in job 5.
The close lists and their draw chances are the same as in job 5 for all 30 as well.

## Situations that show a walk option

| # | Situation | Call (unchanged) | Better by | Reasons |
|---|---|---|---|---|
| 31 | Walk spot: tie, runner on third, bottom 7th | Curveball, strike | 0.181 points | Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter |
| 32 | Walk spot: up 1, second and third, bottom 7th | Curveball, strike | 0.079 points | Loads the bases: a force at every base / Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter |

2 of 32 situations show a walk option (0 of the original 30).

How to read each one: **the call** (pitch, intent, spot), **the reason line** the coach would see, **the close calls**
(every call within 0.010 runs of the best, with the chance it is drawn), and **the runner-up** (the best call with a
different pitch, and how far behind it is in runs). "Win chance" is our chance of winning from this pitch. **Walk option**
(new in job 6, contract 4.4a): shown only when putting the hitter on is worth at least the best call minus the close
margin; it is information for the coach and never the call.

## 1. First pitch to a new hitter
0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 93.1%; Changeup strike 6.9%
- Walk option: none
- Runner-up: Changeup strike, 0.009 runs behind
- Win chance now 49.3%; one run is worth 8.49 points

## 2. 0-2, two strikes
0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 5.5%; Curveball chase down (in the dirt) 70.3%; Changeup chase down (in the dirt) 24.3%
- Walk option: none
- Runner-up: Changeup chase down (in the dirt), 0.007 runs behind
- Win chance now 55.0%; one run is worth 11.30 points; borrowed: chase

## 3. 1-2, two strikes, runner on first
1-2, runner on first, 1 out, 4th, up 1.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 29.7%; Curveball chase down (in the dirt) 70.3%
- Walk option: none
- Runner-up: Changeup chase down (in the dirt), 0.017 runs behind
- Win chance now 64.9%; one run is worth 12.67 points; borrowed: chase, wild pitch

## 4. 3-0, fastball landing
3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Close calls: Fastball strike 100.0%
- Walk option: none
- Runner-up: Curveball strike, 0.018 runs behind
- Win chance now 46.3%; one run is worth 11.67 points

## 5. 3-0, breaking ball landing better today
3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- **Call: Slider, strike**, no spot
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Close calls: Slider strike 100.0%
- Walk option: none
- Runner-up: Changeup strike, 0.024 runs behind
- Win chance now 46.3%; one run is worth 11.67 points

## 6. 3-1, fastball landing
3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Close calls: Fastball strike 100.0%
- Walk option: none
- Runner-up: Curveball strike, 0.026 runs behind
- Win chance now 47.4%; one run is worth 14.49 points

## 7. 3-1, breaking ball landing better today
3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- **Call: Slider, strike**, no spot
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Close calls: Slider strike 100.0%
- Walk option: none
- Runner-up: Changeup strike, 0.012 runs behind
- Win chance now 47.4%; one run is worth 14.49 points

## 8. 2-2 late
2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 34.5%; Curveball chase down (in the dirt) 65.5%
- Walk option: none
- Runner-up: Changeup chase down (in the dirt), 0.013 runs behind
- Win chance now 58.2%; one run is worth 35.06 points; borrowed: chase, wild pitch

## 9. 3-2 late
3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Close calls: Curveball strike 100.0%
- Walk option: none
- Runner-up: Changeup strike, 0.011 runs behind
- Win chance now 78.5%; one run is worth 41.71 points

## 10. Runner on third, 1 out
1-1, runner on third, 1 out, 5th, tie.

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 95.3%; Changeup strike 4.7%
- Walk option: none
- Runner-up: Changeup strike, 0.010 runs behind
- Win chance now 41.8%; one run is worth 12.99 points

## 11. Runner on third, nobody out
0-0, runner on third, 0 outs, 6th, down 1.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 47.4%; Curveball strike 39.1%; Changeup strike 13.5%
- Walk option: none
- Runner-up: Curveball strike, 0.002 runs behind
- Win chance now 20.3%; one run is worth 7.84 points

## 12. Bases loaded
2-1, bases loaded, 1 out, 6th, down 1.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Walk option: none
- Runner-up: Changeup strike, 0.024 runs behind
- Win chance now 18.3%; one run is worth 7.05 points

## 13. Bases loaded, full count, late
3-2, bases loaded, 2 outs, 7th, tie, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Close calls: Curveball strike 100.0%
- Walk option: none
- Runner-up: Changeup strike, 0.016 runs behind
- Win chance now 36.8%; one run is worth 21.21 points

## 14. A pitch shaken off
1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- **Call: Curveball, strike**, no spot
- Reason line: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 47.8%; Curveball chase down (in the dirt) 7.3%; Changeup strike 44.8%
- Walk option: none
- Runner-up: Changeup strike, 0.001 runs behind
- Win chance now 54.4%; one run is worth 13.23 points

## 15. Hitter who missed a slider earlier
0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.

- **Call: Slider, strike**, no spot
- Reason line: "Fastball, Slider, Slider (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 23.7%; Slider strike 43.8%; Slider chase down (in the dirt) 31.2%; Changeup strike 1.3%
- Walk option: none
- Runner-up: Fastball strike, 0.005 runs behind
- Win chance now 52.1%; one run is worth 15.80 points

## 16. Pitch-around on
1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).

- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Reason line: "Pitching around: chase pitches only. Fastball (chase up): best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball chase up 100.0%
- Walk option: none
- Runner-up: Curveball chase up, 0.014 runs behind
- Win chance now 44.2%; one run is worth 17.62 points; borrowed: chase

## 17. A two-pitch pitcher
1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 86.4%; Changeup strike 13.6%
- Walk option: none
- Runner-up: Changeup strike, 0.008 runs behind
- Win chance now 50.8%; one run is worth 9.50 points

## 18. Every grade blank
0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 61.3%; Curveball strike 14.7%; Changeup strike 24.0%
- Walk option: none
- Runner-up: Changeup strike, 0.006 runs behind
- Win chance now 49.3%; one run is worth 8.49 points

## 19. 3-1, tie game in the 7th
3-1, runner on second, 1 out, 7th, tie, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 22.3%; Curveball strike 45.4%; Changeup strike 32.3%
- Walk option: none
- Runner-up: Changeup strike, 0.003 runs behind
- Win chance now 40.6%; one run is worth 23.50 points

## 20. The same 3-1, up 8 in the 2nd
3-1, runner on second, 1 out, 2nd, up 8, our home game.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 8, 2nd: the score and inning change the best pitch here."
- Close calls: Fastball strike 38.2%; Curveball strike 36.3%; Changeup strike 25.4%
- Walk option: none
- Runner-up: Fastball strike, 0.000 runs behind
- Win chance now 94.4%; one run is worth 2.37 points

## 21. Power-5 hitter, first base open, 9-hole on deck
2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.

- **Call: Curveball, strike**, no spot
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 6th: the score and inning change the best pitch here."
- Close calls: Fastball strike 28.7%; Curveball strike 37.8%; Changeup strike 33.6%
- Walk option: none
- Runner-up: Changeup strike, 0.001 runs behind
- Win chance now 55.3%; one run is worth 22.38 points

## 22. Contact-5 leadoff hitter at 1-2
1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.

- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Close calls: Curveball strike 19.6%; Curveball chase down (in the dirt) 80.4%
- Walk option: none
- Runner-up: Changeup chase down (in the dirt), 0.014 runs behind
- Win chance now 50.8%; one run is worth 10.74 points; borrowed: chase

## 23. Up 11 in the 7th (blowout)
1-1, runner on first, 1 out, 7th, up 11, our home game.

- **Call: Fastball, strike**, no spot
- Reason line: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 91.0%; Curveball strike 9.0%
- Walk option: none
- Runner-up: Curveball strike, 0.009 runs behind
- Win chance now 100.0%; one run is worth 0.02 points; **decided game: ranked by runs allowed**
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.

## 24. Up 12 in the 7th (decided game)
1-1, runner on first, 1 out, 7th, up 12, our home game.

- **Call: Fastball, strike**, no spot
- Reason line: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 91.0%; Curveball strike 9.0%
- Walk option: none
- Runner-up: Curveball strike, 0.009 runs behind
- Win chance now 100.0%; one run is worth 0.00 points; **decided game: ranked by runs allowed**
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.

## 25. 2-0, nobody on
2-0, nobody on, 1 out, 3rd, tie.

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Close calls: Fastball strike 100.0%
- Walk option: none
- Runner-up: Changeup strike, 0.012 runs behind
- Win chance now 52.5%; one run is worth 10.98 points

## 26. Coach picks the spot (down and away)
0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.

- **Call: Fastball, strike**, spot **down away** (coach)
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 70.0%; Curveball strike 8.9%; Changeup strike 21.1%
- Walk option: none
- Runner-up: Changeup strike, 0.007 runs behind
- Win chance now 50.9%; one run is worth 12.55 points

## 27. Curveball off today
1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 74.2%; Changeup strike 25.8%
- Walk option: none
- Runner-up: Changeup strike, 0.007 runs behind
- Win chance now 54.4%; one run is worth 13.23 points

## 28. Strong slider, wild fastball (grades)
0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.

- **Call: Slider, chase down (in the dirt)**, spot **chase down** (pro data)
- Reason line: "Slider (chase down): best pitch here."
- Close calls: Slider chase down (in the dirt) 100.0%
- Walk option: none
- Runner-up: Changeup chase down (in the dirt), 0.031 runs behind
- Win chance now 54.5%; one run is worth 9.89 points; borrowed: chase

## 29. Switch hitter at 1-1
1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 99.1%; Curveball strike 0.9%
- Walk option: none
- Runner-up: Curveball strike, 0.010 runs behind
- Win chance now 50.9%; one run is worth 10.74 points

## 30. Coach tap: late on the fastball
1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".

- **Call: Fastball, strike**, no spot
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Close calls: Fastball strike 84.1%; Curveball strike 15.9%
- Walk option: none
- Runner-up: Curveball strike, 0.008 runs behind
- Win chance now 50.2%; one run is worth 12.45 points
- Notes: Late on the fastball: staying hard is reasonable.

## 31. Walk spot: tie, runner on third, bottom 7th
3-0, runner on third, 0 outs, bottom of the 7th, tie, away game (we pitch the bottom). 3-hole hitter up, 4-hole on deck.

- **Call: Curveball, strike**, no spot
- Reason line: "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 7th, runner on third: the score and inning change the best pitch here."
- Close calls: Fastball strike 31.9%; Curveball strike 32.1%; Changeup strike 36.0%
- **Walk option:** "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Win chance 5.5% if walked vs 5.4% pitching to him." (better by 0.181 points; reasons: Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter)
- Runner-up: Changeup strike, 0.000 runs behind
- Win chance now 3.7%; one run is worth 3.74 points; rule that removed the best call: no_chase_3_0_3_1 (Fastball chase up, Fastball chase away, Curveball chase up, Curveball chase away, Changeup chase up, Changeup chase away)

## 32. Walk spot: up 1, second and third, bottom 7th
3-0, runners on second and third, 0 outs, bottom of the 7th, up 1, away game. 3-hole hitter up, 4-hole on deck.

- **Call: Curveball, strike**, no spot
- Reason line: "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here."
- Close calls: Fastball strike 31.7%; Curveball strike 32.7%; Changeup strike 35.6%
- **Walk option:** "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Win chance 18.8% if walked vs 18.7% pitching to him." (better by 0.079 points; reasons: Loads the bases: a force at every base / Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter)
- Runner-up: Changeup strike, 0.000 runs behind
- Win chance now 16.3%; one run is worth 12.44 points; rule that removed the best call: no_chase_3_0_3_1 (Fastball chase up, Fastball chase away, Curveball chase up, Curveball chase away, Changeup chase up, Changeup chase away)

---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
