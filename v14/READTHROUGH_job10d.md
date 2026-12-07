# V1.4 job 10d: read-through for Drew after the five engine fixes (contract revision 17)

**Every row is proposed. Drew grades them.** Nothing here is marked right or wrong. Engine `app/engine_v14.js`
(engine_v14 job10d (contract rev 17)), bundle `bf8e56d92e10…` (unchanged), seed 20261205 for every call. These are
job 10e's 42 states, in the same order with the same titles and words: the same at-bat logs, the same seed, the same
coach choices. Each row ends with job 10e's call and label for the same state, so the two can be read side by side.

**What changed in the engine (revision 17, Drew, Dec 7).**
1. A call starts a setup only if its own aim fits that setup: setup 1 needs the call aimed up, setup 2 aimed in, setup 7
   aimed high in the zone. Setups 3, 4 and 9 have no area and start as before. Every close call gets the spot it would
   be given, and that spot decides.
2. The label is one sentence: the door sentence if a door set the spot, else the finishes sentence, else "Back to the
   pitch he missed earlier." when that group decided the draw, else the starts sentence. Setup 1's strike finish says
   "low in the zone" only when the spot is down.
3. The missed-pitch brake: a close call is in the missed-pitch group only while this hitter's latest swing at that pitch
   type was a miss.
4. Three things are cut (the engine stops reading them; the bundle keeps them): the starting weight, the location hint,
   the pro spot table.
5. The reason line says "this one finishes a setup" (it said "finishs").

**How the at-bat logs were made.** The logs for 28 rows were made by the engine: from the row's situation at 0-0,
the engine called each pitch and its outcome was drawn from the engine's own chances (job 9b's way of simulating a
pitch), with seed 20261205 + 1000 × (try + 1) + pitch number; the first try that reached the row's count is used, and
the row prints its try number. That is the loop's measuring choice, not Drew's ruling. **Here the logs were made by the
old engine (job 10e's, commit `367c4b72`), so every state is exactly job 10e's**; the script checked that the old
engine gives job 10e's 42 rows again (42 of 42). The new engine would make the same at-bat log in all 28 made rows. Rows 1, 11, 18 and 26
are at 0-0: their at-bat log is empty because it is the first pitch. Rows 33–42 already had this hitter's at-bat in the
log: unchanged. In row 15 the hitter's earlier whiff sits at the front of the log, as in job 10e.

Each row: the situation; the landing-today line; **this at-bat's log** and where it came from; **the call** with its
spot; the label; **the close list** (every call within 0.010 runs of the best, marked ✔fin when it finishes a setup,
↺missed when it is in the missed-pitch group, ▶start when it starts a setup, with its draw chance inside the pool the
draw was made among); the reason line; the notes; **the walk option** (what the engine shows, then the walk's number
either way); and **job 10e's call, label and group for the same state**.

**Two things to know when reading (proposed remarks, not grades).**
- As in job 10e, the made at-bat changes the fastball's landing record in 4 rows: row 4 ("3-0, fastball landing"): the words say fastball 10 of 12, the engine sees 10 of 15; row 5 ("3-0, breaking ball landing better today"): the words say fastball 3 of 10, the engine sees 3 of 12; row 6 ("3-1, fastball landing"): the words say fastball 10 of 12, the engine sees 11 of 16; row 7 ("3-1, breaking ball landing better today"): the words say fastball 3 of 10, the engine sees 3 of 12. The "Landing today" line shows the record the engine sees.
- The setup 4 start sentence ("second off-speed in a row") on a call that is at least the third off-speed pitch in a row: no row now (job 10e had row 28; its label is now the missed-pitch sentence). The sentence itself is not reworded in this job.

## Rows that changed against job 10e

Compared field by field on all 42 rows: pitch, intent, spot, spot source, label, reason line, the group the draw was
made among, and the close-list line as printed. A row is listed when any of them differs. The close list and reason
line of each changed row, before and after, are in `v14/job10d/changed.md`.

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

---

## 1. First pitch to a new hitter — proposed
0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.

- Landing today, counting this at-bat (strikes of pitches): Fastball 0 of 0; Curveball 0 of 0; Changeup 0 of 0
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here. Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.5% if walked against 49.3% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 2. 0-2, two strikes — proposed
0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 3 of 5
- This at-bat's log (made by the old engine, try 10): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, foul
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 5.1%; Curveball chase down 80.8%; Changeup chase down 14.1%
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 55.0% for the best legal call
- Job 10e (before): Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 3. 1-2, two strikes, runner on first — proposed
1-2, runner on first, 1 out, 4th, up 1.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 7; Changeup 3 of 5
- This at-bat's log (made by the old engine, try 10): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, foul → Curveball (CB) aimed chase down, ball
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 19.1%; Curveball chase down 40.5%; Changeup strike 16.5%; Changeup chase down 23.8%
- Reason line: "Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 57.6% if walked against 64.5% for the best legal call
- Job 10e (before): Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 4. 3-0, fastball landing — proposed
3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 15; Curveball 2 of 6; Changeup 1 of 4
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 78.4%; Curveball strike 21.6%
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 46.6% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label none; drawn among all

## 5. 3-0, breaking ball landing better today — proposed
3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- Landing today, counting this at-bat (strikes of pitches): Fastball 3 of 12; Slider 8 of 10; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Slider (SL) aimed at the zone, ball
- **Call: Slider, strike**, no spot
- Label: none
- Close list (draw among: all): Slider strike 100.0%
- Reason line: "Slider: best pitch here (landing today, 8 of 10 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 46.7% for the best legal call
- Job 10e (before): Slider, strike, no spot; label none; drawn among all

## 6. 3-1, fastball landing — proposed
3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 16; Curveball 2 of 6; Changeup 1 of 4
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 100.0%
- Reason line: "Fastball: best pitch here (landing today, 11 of 16 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 44.9% if walked against 47.7% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label none; drawn among all

## 7. 3-1, breaking ball landing better today — proposed
3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- Landing today, counting this at-bat (strikes of pitches): Fastball 3 of 12; Slider 9 of 10; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Slider (SL) aimed at the zone, called
- **Call: Slider, strike**, no spot
- Label: none
- Close list (draw among: all): Slider strike 100.0%
- Reason line: "Slider: best pitch here (landing today, 9 of 10 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 44.9% if walked against 47.7% for the best legal call
- Job 10e (before): Slider, strike, no spot; label none; drawn among all

## 8. 2-2 late — proposed
2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 17; Curveball 4 of 7; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 0): Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called → Curveball (CB) aimed at the zone, foul
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 30.1%; Curveball chase down 61.8%; Changeup chase down 8.1%
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 54.5% if walked against 59.1% for the best legal call
- Job 10e (before): Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 9. 3-2 late — proposed
3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 18; Curveball 3 of 7; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 3): Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called → Fastball (FB) aimed at the zone, foul → Curveball (CB) aimed chase down, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 45.4%; Changeup strike 54.6%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 66.4% if walked against 79.2% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 10. Runner on third, 1 out — proposed
1-1, runner on third, 1 out, 5th, tie.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 38.7% if walked against 42.6% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 11. Runner on third, nobody out — proposed
0-0, runner on third, 0 outs, 6th, down 1.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 16.7% if walked against 19.9% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 12. Bases loaded — proposed
2-1, bases loaded, 1 out, 6th, down 1.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 18; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 0): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 100.0%
- Reason line: "Fastball: best pitch here (landing today, 10 of 18 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 12.1% if walked against 18.5% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label none; drawn among all

## 13. Bases loaded, full count, late — proposed
3-2, bases loaded, 2 outs, 7th, tie, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 19; Curveball 4 of 8; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 1): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, foul → Fastball (FB) aimed at the zone, foul → Curveball (CB) aimed at the zone, foul → Curveball (CB) aimed at the zone, ball
- **Call: Changeup, strike**, no spot
- Label: none
- Close list (draw among: all): Changeup strike 100.0%
- Reason line: "Changeup: best pitch here (landing today, 2 of 4 for strikes). Tie game, 7th: the score and inning change the best pitch here."
- Walk option: not offered
- The walk's number either way, winning chance: 18.6% if walked against 40.0% for the best legal call
- Job 10e (before): Changeup, strike, no spot; label none; drawn among all

## 14. A pitch shaken off — proposed
1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 60.5%; Curveball chase down 7.9%; Changeup strike 31.6%
- Reason line: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.4% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 15. Hitter who missed a slider earlier — proposed
0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Slider 5 of 8; Changeup 0 of 0
- This hitter's earlier at-bat, moved to the front of the log: Slider (SL), whiff
- This at-bat's log (made by the old engine, try 5): Slider (SL) aimed at the zone, called
- **Call: Fastball, strike**, no spot
- Label: "Follows the first-pitch breaking ball he took for a strike."
- Close list (draw among: finishes): Fastball strike ✔fin s9_base ▶start 3 72.8%; Slider strike ↺missed (not drawn: outside the pool); Slider chase down ↺missed (not drawn: outside the pool); Changeup strike ✔fin s9_base 27.2%
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 43.9% if walked against 52.2% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Follows the first-pitch breaking ball he took for a strike. Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among finishes

## 16. Pitch-around on — proposed
1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 16; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 0): Fastball (FB) aimed chase up, ball
- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Label: none
- Close list (draw among: all): Fastball chase up 100.0%
- Reason line: "Pitching around: chase pitches only. Fastball (chase up): best pitch here (landing today, 9 of 16 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 43.8% if walked against 44.1% for the best legal call
- Job 10e (before): Fastball, chase up, spot chase up (pro data); label none; drawn among all

## 17. A two-pitch pitcher — proposed
1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.

- Landing today, counting this at-bat (strikes of pitches): Fastball 7 of 11; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list (draw among: all): Fastball strike ▶start 3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 7 of 11 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 45.8% if walked against 50.9% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 18. Every grade blank — proposed
0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 0 of 0; Curveball 0 of 0; Changeup 0 of 0
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 80.7%; Curveball strike ▶start 9 19.3%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 46.1% if walked against 49.3% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 19. 3-1, tie game in the 7th — proposed
3-1, runner on second, 1 out, 7th, tie, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 18; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 31.9%; Curveball strike 41.2%; Changeup strike ✔fin s3_base 26.9%
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 42.0% if walked against 42.9% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 20. The same 3-1, up 8 in the 2nd — proposed
3-1, runner on second, 1 out, 2nd, up 8, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 18; Curveball 3 of 6; Changeup 3 of 5
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, called
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 74.6%; Changeup strike 25.4%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 94.2% if walked against 94.7% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 21. Power-5 hitter, first base open, 9-hole on deck — proposed
2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 17; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 0): Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 37.1%; Curveball strike 35.7%; Changeup strike ✔fin s3_base 27.2%
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 53.4% if walked against 55.2% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 22. Contact-5 leadoff hitter at 1-2 — proposed
1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 17; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 10): Fastball (FB) aimed at the zone, called → Fastball (FB) aimed at the zone, foul → Changeup (CH) aimed chase down, ball
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 17.4%; Curveball chase down 82.6%
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 43.4% if walked against 50.7% for the best legal call
- Job 10e (before): Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 23. Up 11 in the 7th (blowout) — proposed
1-1, runner on first, 1 out, 7th, up 11, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 56.9%; Curveball strike 43.1%
- Reason line: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.
- Walk option: not offered
- The walk's number either way, runs allowed (lower is better): 1.131 if walked against 0.665 for the best legal call
- Job 10e (before): Fastball, strike, no spot; label none; drawn among all

## 24. Up 12 in the 7th (decided game) — proposed
1-1, runner on first, 1 out, 7th, up 12, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 56.9%; Curveball strike 43.1%
- Reason line: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.
- Walk option: not offered
- The walk's number either way, runs allowed (lower is better): 1.131 if walked against 0.665 for the best legal call
- Job 10e (before): Fastball, strike, no spot; label none; drawn among all

## 25. 2-0, nobody on — proposed
2-0, nobody on, 1 out, 3rd, tie.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 17; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 0): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 100.0%
- Reason line: "Fastball: best pitch here (landing today, 9 of 17 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 52.5% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label none; drawn among all

## 26. Coach picks the spot (down and away) — proposed
0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, spot **down away** (coach)
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 50.8% for the best legal call
- Job 10e (before): Fastball, strike, spot down away (coach); label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 27. Curveball off today — proposed
1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Label: "Good setup pitch: fastball up sets up the off-speed pitch low."
- Close list (draw among: starts): Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.4% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 28. Strong slider, wild fastball (grades) — proposed
0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.

- Landing today, counting this at-bat (strikes of pitches): Fastball 0 of 0; Slider 2 of 2; Changeup 0 of 0
- This at-bat's log (made by the old engine, try 10): Slider (SL) aimed at the zone, called → Slider (SL) aimed chase down, whiff
- **Call: Slider, chase down**, spot **chase down** (pro data)
- Label: "Back to the pitch he missed earlier."
- Close list (draw among: missed): Slider chase down ↺missed ▶start 4 100.0%
- Reason line: "Slider (chase down): best pitch here (landing today, 2 of 2 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.8% for the best legal call
- Job 10e (before): Slider, chase down, spot chase down (pro data); label "Good setup pitch: second off-speed in a row sets up the fastball. Back to the pitch he missed earlier."; drawn among missed

## 29. Switch hitter at 1-1 — proposed
1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 17; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 10 of 17 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 45.3% if walked against 51.0% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 30. Coach tap: late on the fastball — proposed
1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list (draw among: all): Fastball strike ▶start 3 55.7%; Curveball strike 44.3%
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Notes: Late on the fastball: staying hard is reasonable.
- Walk option: not offered
- The walk's number either way, winning chance: 45.6% if walked against 50.4% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 31. Walk spot: tie, runner on third, bottom 7th — proposed
3-0, runner on third, 0 outs, bottom of the 7th, tie, away game (we pitch the bottom). 3-hole hitter up, 4-hole on deck.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 17; Curveball 3 of 7; Changeup 2 of 4
- This at-bat's log (made by the old engine, try 6): Curveball (CB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- **Call: Changeup, strike**, no spot
- Label: "Finishes the setup: fastball, now the changeup."
- Close list (draw among: finishes): Fastball strike (not drawn: outside the pool); Curveball strike (not drawn: outside the pool); Changeup strike ✔fin s3_base 100.0%
- Reason line: "3-0: throw a strike. Changeup: best pitch here (landing today, 2 of 4 for strikes). Of the close calls, this one finishes a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here."
- **Walk option (what the engine shows):** "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 5.5% if walked vs 5.4% pitching to him." (better by 0.178 points; reasons: Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter / Already 3-0: he walks a lot of the time from here anyway)
- The walk's number either way, winning chance: 5.5% if walked against 5.4% for the best legal call
- Job 10e (before): Changeup, strike, no spot; label "Finishes the setup: fastball, now the changeup."; drawn among finishes

## 32. Walk spot: up 1, second and third, bottom 7th — proposed
3-0, runners on second and third, 0 outs, bottom of the 7th, up 1, away game. 3-hole hitter up, 4-hole on deck.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 17; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by the old engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 29.4%; Curveball strike 34.3%; Changeup strike 36.3%
- Reason line: "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here."
- **Walk option (what the engine shows):** "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 18.8% if walked vs 18.7% pitching to him." (better by 0.078 points; reasons: Loads the bases: a force at every base / Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter / Already 3-0: he walks a lot of the time from here anyway)
- The walk's number either way, winning chance: 18.8% if walked against 18.7% for the best legal call
- Job 10e (before): Curveball, strike, no spot; label none; drawn among all

## 33. Setup 1: fastball up, then off-speed — proposed
0-1, nobody on, 0 outs, 3rd, tie. Pitch 1 of this at-bat: fastball aimed up, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed up, called
- **Call: Curveball, strike**, spot **down** (setup)
- Label: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Close list (draw among: finishes): Fastball strike ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 84.2%; Changeup strike ✔fin s1_base_strike+s3_base 15.8%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 45.3% if walked against 51.6% for the best legal call
- Job 10e (before): Curveball, strike, spot down (setup); label "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; drawn among finishes

## 34. Setup 1 bonus: riding fastball up, then 12-6 curve or split — proposed
1-1, nobody on, 1 out, 4th, tie. Riding fastball, 12-6 curveball, split changeup. This at-bat: curveball in the dirt (ball), riding fastball aimed up (called strike).

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 7; Splitter 2 of 4 (counted as HS kind Change-Up)
- This at-bat's log (job 9's row, unchanged): Curveball (CB) aimed chase down, ball → Fastball (FB) aimed up, called
- **Call: Curveball, strike**, spot **down** (setup)
- Label: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Close list (draw among: finishes): Fastball strike ▶start 1,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 7 for strikes). Of the close calls, this one finishes a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.5% for the best legal call
- Job 10e (before): Curveball, strike, spot down (setup); label "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; drawn among finishes

## 35. Setup 2: fastball in, then off-speed away — proposed
0-1, nobody on, 0 outs, 2nd, tie. Fastball, slider, changeup. This at-bat: fastball aimed in, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Slider 0 of 0; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed in, called
- **Call: Slider, strike**, spot **away** (setup)
- Label: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Fastball strike ▶start 3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 100.0%
- Reason line: "Slider: best pitch here. Of the close calls, this one finishes a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 45.8% if walked against 51.5% for the best legal call
- Job 10e (before): Slider, strike, spot away (setup); label "Finishes the setup: fastball in, now the off-speed pitch for a strike."; drawn among finishes

## 36. Setup 2 bonus: hard cutter in to a lefty, then fading changeup — proposed
1-1, runner on first, 1 out, 5th, up 1. Left-handed hitter. Hard cutter, fading changeup, slider. This at-bat: changeup (ball), hard cutter aimed in (called strike).

- Landing today, counting this at-bat (strikes of pitches): Cutter 10 of 16 (counted as HS kind Fastball); Changeup 2 of 5; Slider 0 of 0
- This at-bat's log (job 9's row, unchanged): Changeup (CH) aimed at the zone, ball → Cutter (FC) aimed in, called
- **Call: Changeup, strike**, spot **away** (setup)
- Label: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Cutter strike ▶start 3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 81.8%; Slider strike ✔fin s2_base_strike 18.2%
- Reason line: "Changeup or Slider: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Up 1, 5th: the score and inning change the best pitch here. Bottom of the order on deck: that changes the best pitch here."
- Walk option: not offered
- The walk's number either way, winning chance: 59.4% if walked against 65.9% for the best legal call
- Job 10e (before): Changeup, strike, spot away (setup); label "Finishes the setup: fastball in, now the off-speed pitch for a strike."; drawn among finishes

## 37. Setup 3: fastball, then changeup — proposed
1-0, nobody on, 1 out, 3rd, tie. This at-bat: fastball for a strike that missed (ball).

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 16; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 9 of 16 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 53.4% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among starts

## 38. Setup 4: two off-speed, then the fastball — proposed
1-1, nobody on, 0 outs, 4th, tie. This at-bat: curveball (called strike), changeup in the dirt (ball).

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 4 of 7; Changeup 2 of 5
- This at-bat's log (job 9's row, unchanged): Curveball (CB) aimed down, called → Changeup (CH) aimed chase down, ball
- **Call: Fastball, strike**, no spot
- Label: "Finishes the setup: two off-speed pitches, now the fastball."
- Close list (draw among: finishes): Fastball strike ✔fin s4_base ▶start 3 100.0%; Curveball strike (not drawn: outside the pool); Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishes a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 51.0% for the best legal call
- Job 10e (before): Fastball, strike, no spot; label "Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball in sets up the off-speed pitch away."; drawn among finishes

## 39. Setup 7: two strikes, fastball high in the zone, then above it — proposed
1-2, nobody on, 2 outs, 5th, tie. This at-bat: fastball (called), curveball (foul), fastball above the zone (ball), fastball aimed up in the zone (foul).

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 18; Curveball 4 of 7; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed at the zone, called → Curveball (CB) aimed at the zone, foul → Fastball (FB) aimed chase up, ball → Fastball (FB) aimed up, foul
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: "Finishes the setup: fastball up, now the off-speed pitch just below the zone."
- Close list (draw among: finishes): Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 17.9%; Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 23.1%; Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 26.3%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 16.8%; Changeup chase down ✔fin s1_base_chase_down+s3_base 15.7%; Changeup chase away ✔fin s3_base 0.1%
- Reason line: "Fastball (chase up), Curveball, Curveball (chase down), Changeup, Changeup (chase down) or Changeup (chase away): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 56.1% if walked against 58.6% for the best legal call
- Job 10e (before): Curveball, chase down, spot chase down (pro data); label "Finishes the setup: fastball up, now the off-speed pitch just below the zone."; drawn among finishes

## 40. Setup 9: first-pitch curveball taken for a strike — proposed
0-1, nobody on, 0 outs, 6th, down 1. This at-bat: curveball aimed down, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 4 of 7; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Curveball (CB) aimed down, called
- **Call: Changeup, strike**, no spot
- Label: "Follows the first-pitch breaking ball he took for a strike."
- Close list (draw among: finishes): Fastball strike ✔fin s9_base ▶start 3 33.5%; Fastball chase up ✔fin s9_base ▶start 1,3 8.6%; Curveball strike (not drawn: outside the pool); Curveball chase down (not drawn: outside the pool); Changeup strike ✔fin s9_base 41.8%; Changeup chase down ✔fin s9_base 16.2%
- Reason line: "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 25.6% if walked against 31.3% for the best legal call
- Job 10e (before): Changeup, strike, no spot; label "Follows the first-pitch breaking ball he took for a strike."; drawn among finishes

## 41. Front door: sinker to a lefty — proposed
1-2, nobody on, 1 out, 3rd, tie. Left-handed hitter. Sinker and changeup. This at-bat: sinker (called), changeup (foul), changeup in the dirt (ball).

- Landing today, counting this at-bat (strikes of pitches): Sinker 10 of 16 (counted as HS kind Fastball); Changeup 4 of 8
- This at-bat's log (job 9's row, unchanged): Sinker (SI) aimed at the zone, called → Changeup (CH) aimed at the zone, foul → Changeup (CH) aimed chase down, ball
- **Call: Sinker, strike**, spot **in** (door)
- Label: "Front door sinker: starts at his hip, comes back over the inside corner."
- Close list (draw among: finishes): Sinker strike ✔fin s4_base ▶start 2,3 48.0%; Sinker chase up ✔fin s4_base ▶start 1,3 15.4%; Sinker chase down ✔fin s4_base ▶start 3 36.6%; Changeup strike (not drawn: outside the pool); Changeup chase down (not drawn: outside the pool)
- Reason line: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.6% for the best legal call
- Job 10e (before): Sinker, strike, spot in (door); label "Finishes the setup: two off-speed pitches, now the fastball. Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it. Front door sinker: starts at his hip, comes back over the inside corner."; drawn among finishes

## 42. Back door: slider to a lefty — proposed
0-1, nobody on, 0 outs, 4th, tie. Left-handed hitter. Fastball, sweeper, changeup. This at-bat: fastball aimed in, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Slider 0 of 0; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed in, called
- **Call: Slider, strike**, spot **away** (door)
- Label: "Back door: starts off the outside edge, comes back over the outside corner."
- Close list (draw among: finishes): Fastball strike ▶start 2,3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 65.1%; Slider chase down (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 34.9%
- Reason line: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 51.9% for the best legal call
- Job 10e (before): Slider, strike, spot away (door); label "Finishes the setup: fastball in, now the off-speed pitch for a strike. Back door: starts off the outside edge, comes back over the outside corner."; drawn among finishes

---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
