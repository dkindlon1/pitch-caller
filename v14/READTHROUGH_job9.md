# V1.4 job 9: read-through for Drew (setups, profiles and doors)

**Every row is proposed. Drew grades them; nothing here is marked right or wrong.** Engine `app/engine_v14.js`
(engine_v14 job9 (contract rev 14)), bundle `bf8e56d92e10…`, seed 20261205 for every call. Situations 1–32 are job 6's
(set-up unchanged: the game log holds earlier hitters' pitches, so this at-bat has no pitch before and no setup can
finish; a call can still start a setup or be a door). Situations 33–42 are new: this hitter's
at-bat is in the log with where each pitch was aimed.

Each row: the situation; **this at-bat's log**; **the call** with its spot and where the spot came from (door, setup,
pro data, coach); **the label line** the coach would see; **the close list** (every call within 0.010 runs of the best,
marked ✔fin when it finishes a setup and ▶start when it starts one, with its draw chance inside the pool the draw was
made among); the reason line.

## 1. First pitch to a new hitter — proposed
0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here. Of the close calls, this one starts a setup."

## 2. 0-2, two strikes — proposed
0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 5.5%; Curveball chase down (in the dirt) 70.3%; Changeup chase down (in the dirt) 24.3%
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 3. 1-2, two strikes, runner on first — proposed
1-2, runner on first, 1 out, 4th, up 1.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 29.7%; Curveball chase down (in the dirt) 70.3%
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 4. 3-0, fastball landing — proposed
3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 5. 3-0, breaking ball landing better today — proposed
3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Slider, strike**, no spot
- Label: none
- Close list (draw among: all): Slider strike 100.0%
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 6. 3-1, fastball landing — proposed
3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 10 of 12 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 7. 3-1, breaking ball landing better today — proposed
3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Slider, strike**, no spot
- Label: none
- Close list (draw among: all): Slider strike 100.0%
- Reason line: "Slider: best pitch here (landing today, 8 of 9 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 8. 2-2 late — proposed
2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 34.5%; Curveball chase down (in the dirt) 65.5%
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 9. 3-2 late — proposed
3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 10. Runner on third, 1 out — proposed
1-1, runner on third, 1 out, 5th, tie.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 95.3%; Changeup strike 4.7%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 11. Runner on third, nobody out — proposed
0-0, runner on third, 0 outs, 6th, down 1.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 54.8%; Curveball strike ▶start 9 45.2%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."

## 12. Bases loaded — proposed
2-1, bases loaded, 1 out, 6th, down 1.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 13. Bases loaded, full count, late — proposed
3-2, bases loaded, 2 outs, 7th, tie, our home game.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 14. A pitch shaken off — proposed
1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 47.8%; Curveball chase down (in the dirt) 7.3%; Changeup strike 44.8%
- Reason line: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 15. Hitter who missed a slider earlier — proposed
0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.

- This at-bat's log: Slider (SL) no aim, whiff
- **Call: Slider, strike**, no spot
- Label: "Good setup pitch: second off-speed in a row sets up the fastball."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 16.6%; Slider strike ▶start 4 44.8%; Slider chase down (in the dirt) ▶start 4 31.9%; Changeup strike ▶start 4 6.8%
- Reason line: "Fastball, Slider, Slider (chase down) or Changeup: too close to call, mixing so he can't sit on one."

## 16. Pitch-around on — proposed
1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Label: "Good setup pitch: fastball up sets up the off-speed pitch down."
- Close list (draw among: starts): Fastball chase up ▶start 1,3 100.0%
- Reason line: "Pitching around: chase pitches only. Fastball (chase up): best pitch here (landing today, 9 of 15 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 17. A two-pitch pitcher — proposed
1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 6 of 10 for strikes). Of the close calls, this one starts a setup."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 18. Every grade blank — proposed
0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 80.7%; Curveball strike ▶start 9 19.3%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."

## 19. 3-1, tie game in the 7th — proposed
3-1, runner on second, 1 out, 7th, tie, our home game.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 20. The same 3-1, up 8 in the 2nd — proposed
3-1, runner on second, 1 out, 2nd, up 8, our home game.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup. Up 8, 2nd: the score and inning change the best pitch here."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 21. Power-5 hitter, first base open, 9-hole on deck — proposed
2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup. Tie game, 6th: the score and inning change the best pitch here."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 22. Contact-5 leadoff hitter at 1-2 — proposed
1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 19.6%; Curveball chase down (in the dirt) 80.4%
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 23. Up 11 in the 7th (blowout) — proposed
1-1, runner on first, 1 out, 7th, up 11, our home game.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed. This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 24. Up 12 in the 7th (decided game) — proposed
1-1, runner on first, 1 out, 7th, up 12, our home game.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed. This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 25. 2-0, nobody on — proposed
2-0, nobody on, 1 out, 3rd, tie.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes)."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 26. Coach picks the spot (down and away) — proposed
0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **down away** (coach)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 88.7%; Curveball strike ▶start 9 11.3%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."

## 27. Curveball off today — proposed
1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 28. Strong slider, wild fastball (grades) — proposed
0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Slider, chase down (in the dirt)**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Slider chase down (in the dirt) 100.0%
- Reason line: "Slider (chase down): best pitch here."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 29. Switch hitter at 1-1 — proposed
1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 30. Coach tap: late on the fastball — proposed
1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Notes: Late on the fastball: staying hard is reasonable. This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 31. Walk spot: tie, runner on third, bottom 7th — proposed
3-0, runner on third, 0 outs, bottom of the 7th, tie, away game (we pitch the bottom). 3-hole hitter up, 4-hole on deck.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "3-0: throw a strike. Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 32. Walk spot: up 1, second and third, bottom 7th — proposed
3-0, runners on second and third, 0 outs, bottom of the 7th, up 1, away game. 3-hole hitter up, 4-hole on deck.

- This at-bat's log: none (first pitch of the at-bat in the log)
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "3-0: throw a strike. Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup. Up 1, 7th, runner on third: the score and inning change the best pitch here."
- Notes: This at-bat's logged pitches don't add up to the count (a pitch may be missing): setups 7 and 9 not used.

## 33. Setup 1: fastball up, then off-speed — proposed
0-1, nobody on, 0 outs, 3rd, tie. Pitch 1 of this at-bat: fastball aimed up, called strike.

- This at-bat's log: Fastball (FB) aimed up, called
- **Call: Curveball, strike**, no spot
- Label: "Finishes the setup: fastball up, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 83.9%; Changeup strike ✔fin s1_base_strike+s3_base 16.1%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

## 34. Setup 1 bonus: riding fastball up, then 12-6 curve or split — proposed
1-1, nobody on, 1 out, 4th, tie. Riding fastball, 12-6 curveball, split changeup. This at-bat: curveball in the dirt (ball), riding fastball aimed up (called strike).

- This at-bat's log: Curveball (CB) aimed chase down (in the dirt), ball → Fastball (FB) aimed up, called
- **Call: Curveball, strike**, no spot
- Label: "Finishes the setup: fastball up, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishs a setup."
- Location detail (information only): best area for this shape in (-0.058 runs per 100)

## 35. Setup 2: fastball in, then off-speed away — proposed
0-1, nobody on, 0 outs, 2nd, tie. Fastball, slider, changeup. This at-bat: fastball aimed in, called strike.

- This at-bat's log: Fastball (FB) aimed in, called
- **Call: Slider, strike**, no spot
- Label: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 100.0%
- Reason line: "Slider: best pitch here. Of the close calls, this one finishs a setup."

## 36. Setup 2 bonus: hard cutter in to a lefty, then fading changeup — proposed
1-1, runner on first, 1 out, 5th, up 1. Left-handed hitter. Hard cutter, fading changeup, slider. This at-bat: changeup (ball), hard cutter aimed in (called strike).

- This at-bat's log: Changeup (CH) aimed at the zone, ball → Cutter (FC) aimed in, called
- **Call: Changeup, strike**, no spot
- Label: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Cutter strike ▶start 1,2,3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 84.5%; Slider strike ✔fin s2_base_strike 15.5%
- Reason line: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Location detail (information only): best area for this shape in (-0.228 runs per 100)

## 37. Setup 3: fastball, then changeup — proposed
1-0, nobody on, 1 out, 3rd, tie. This at-bat: fastball for a strike that missed (ball).

- This at-bat's log: Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: starts): Fastball strike ▶start 1,2,3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 9 of 16 for strikes)."

## 38. Setup 4: two off-speed, then the fastball — proposed
1-1, nobody on, 0 outs, 4th, tie. This at-bat: curveball (called strike), changeup in the dirt (ball).

- This at-bat's log: Curveball (CB) aimed down, called → Changeup (CH) aimed chase down (in the dirt), ball
- **Call: Fastball, strike**, spot **in** (setup)
- Label: "Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball in sets up the off-speed pitch away."
- Close list (draw among: finishes): Fastball strike ✔fin s4_base ▶start 1,2,3 100.0%; Curveball strike ▶start 4 (not drawn: outside the pool); Changeup strike ▶start 4 (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishs a setup."

## 39. Setup 7: two strikes, fastball high in the zone, then above it — proposed
1-2, nobody on, 2 outs, 5th, tie. This at-bat: fastball (called), curveball (foul), fastball above the zone (ball), fastball aimed up in the zone (foul).

- This at-bat's log: Fastball (FB) aimed at the zone, called → Curveball (CB) aimed at the zone, foul → Fastball (FB) aimed chase up, ball → Fastball (FB) aimed up, foul
- **Call: Curveball, chase down (in the dirt)**, spot **chase down** (pro data)
- Label: "Finishes the setup: fastball up, now the off-speed pitch below the zone."
- Close list (draw among: finishes): Fastball strike ▶start 1,2,3,7 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 18.2%; Fastball chase down (in the dirt) ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 23.1%; Curveball chase up (not drawn: outside the pool); Curveball chase down (in the dirt) ✔fin s1_base_chase_down 26.2%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 16.7%; Changeup chase down (in the dirt) ✔fin s1_base_chase_down+s3_base 15.7%; Changeup chase away ✔fin s3_base 0.1%
- Reason line: "Fastball (chase up), Curveball, Curveball (chase down), Changeup, Changeup (chase down) or Changeup (chase away): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."

## 40. Setup 9: first-pitch curveball taken for a strike — proposed
0-1, nobody on, 0 outs, 6th, down 1. This at-bat: curveball aimed down, called strike.

- This at-bat's log: Curveball (CB) aimed down, called
- **Call: Curveball, strike**, no spot
- Label: "Follows the first-pitch breaking ball he took for a strike. Good setup pitch: second off-speed in a row sets up the fastball."
- Close list (draw among: finishes): Fastball strike ✔fin s9_base ▶start 1,2,3 21.6%; Fastball chase up ✔fin s9_base ▶start 1,3 5.5%; Curveball strike ✔fin s9_base ▶start 4 22.7%; Curveball chase down (in the dirt) ✔fin s9_base ▶start 4 12.8%; Changeup strike ✔fin s9_base ▶start 4 26.9%; Changeup chase down (in the dirt) ✔fin s9_base ▶start 4 10.4%
- Reason line: "Fastball, Fastball (chase up), Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one."

## 41. Front door: sinker to a lefty — proposed
1-2, nobody on, 1 out, 3rd, tie. Left-handed hitter. Sinker and changeup. This at-bat: sinker (called), changeup (foul), changeup in the dirt (ball).

- This at-bat's log: Sinker (SI) aimed at the zone, called → Changeup (CH) aimed at the zone, foul → Changeup (CH) aimed chase down (in the dirt), ball
- **Call: Sinker, strike**, spot **in** (door)
- Label: "Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it. Front door sinker: starts at his hip, comes back over the inside corner."
- Close list (draw among: finishes): Sinker strike ✔fin s4_base ▶start 1,2,3,7 47.9%; Sinker chase up ✔fin s4_base ▶start 1,3 15.5%; Sinker chase down (in the dirt) ✔fin s4_base ▶start 3 36.6%; Changeup strike ▶start 4 (not drawn: outside the pool); Changeup chase down (in the dirt) ▶start 4 (not drawn: outside the pool)
- Reason line: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Location detail (information only): best area for this shape up (-0.058 runs per 100)

## 42. Back door: slider to a lefty — proposed
0-1, nobody on, 0 outs, 4th, tie. Left-handed hitter. Fastball, sweeper, changeup. This at-bat: fastball aimed in, called strike.

- This at-bat's log: Fastball (FB) aimed in, called
- **Call: Slider, strike**, spot **away** (door)
- Label: "Finishes the setup: fastball in, now the off-speed pitch for a strike. Back door: starts off the outside edge, comes back over the outside corner."
- Close list (draw among: finishes): Fastball strike ▶start 1,2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 64.8%; Slider chase down (in the dirt) (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 35.2%
- Reason line: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Location detail (information only): best area for this shape in (-0.436 runs per 100)

---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
