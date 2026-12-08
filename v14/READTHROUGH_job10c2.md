# V1.4 job 10c part 2: read-through for Drew after the base refit

**Every row is proposed. Drew grades them.** Nothing here is marked right or wrong. Engine `app/engine_v14.js`
(engine_v14 job10d (contract rev 17), unchanged), new bundle `57eec5269ef3…` (the base refit), old bundle `bf8e56d92e10…`
(`git show 7fac5902:app/engine_v14_bundle.json`), seed 20261205 for every call. These are job 10e's 42 states, the ones
`v14/READTHROUGH_job10d.md` uses, in the same order with the same titles and words: the same at-bat logs, the same seed,
the same coach choices. Each row ends with the call, label and group on the old bundle for the same state.

**What changed (Drew, Dec 7: A1, base table only).** In the bundle's base table, each Curveball, Slider and Change-Up
cell (12 counts) is now the Fastball cell plus that kind's within-pitcher difference per outcome (job 10a's season-long
method, 2022-23, each pitcher against himself). Fastball and other cells, and every other bundle field, are unchanged.
The engine is the same.

**How the at-bat logs were made.** As in job 10d: the logs for 28 rows were made by job 10e's engine (commit
`367c4b72`) on the old bundle, from the row's situation at 0-0, with seed 20261205 + 1000 × (try + 1) + pitch
number; the first try that reached the row's count is used. The script checked that these logs equal those in
`v14/job10d/readthrough.json` (42 of 42) and that the engine on the old bundle gives job 10d's 42 rows again
(42 of 42). With the new bundle, job 10e's engine would make a different at-bat log in 4 of the 28 made rows (rows 5, 9, 17, 20). Rows 1, 11, 18 and 26 are at 0-0 (empty log). Rows 33–42 already had this
hitter's at-bat in the log: unchanged.

Each row: the situation; the landing-today line; this at-bat's log; **the call** with its spot; the label; **the close
list** (every call within 0.010 runs of the best, ✔fin finishes a setup, ↺missed the missed-pitch group, ▶start starts a
setup, with its draw chance inside the pool); the reason line; the notes; **the walk option**; and the call **before the
refit** for the same state.

As in job 10d, the made at-bat changes the fastball's landing record in 4 rows (proposed remark): row 4 ("3-0, fastball landing"): the words say fastball 10 of 12, the engine sees 10 of 15; row 5 ("3-0, breaking ball landing better today"): the words say fastball 3 of 10, the engine sees 3 of 12; row 6 ("3-1, fastball landing"): the words say fastball 10 of 12, the engine sees 11 of 16; row 7 ("3-1, breaking ball landing better today"): the words say fastball 3 of 10, the engine sees 3 of 12.

## Rows that changed with the refit

Compared field by field on all 42 rows: pitch, intent, spot, spot source, label, reason line, the group the draw was
made among, and the close-list line as printed (job 10d's eight fields). Close lists and reason lines before and after:
`v14/job10c2/changed.md`.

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

Row 9: the call did not change. Row 13: the call did not change.

---

## 1. First pitch to a new hitter — proposed
0-0, nobody on, nobody out, 1st inning, tie, leadoff hitter (no grades), our home game. Nothing thrown yet today.

- Landing today, counting this at-bat (strikes of pitches): Fastball 0 of 0; Curveball 0 of 0; Changeup 0 of 0
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%
- Reason line: "Fastball: best pitch here."
- Walk option: not offered
- The walk's number either way, winning chance: 44.5% if walked against 49.3% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next."; drawn among starts

## 2. 0-2, two strikes — proposed
0-2, nobody on, 1 out, 3rd inning, tie, 5-hole hitter.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 3 of 5
- This at-bat's log (made by job 10e's engine, try 10): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, foul
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 12.1%; Curveball chase down 87.3%; Changeup chase down 0.6%
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 55.0% for the best legal call
- Before the refit: Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 3. 1-2, two strikes, runner on first — proposed
1-2, runner on first, 1 out, 4th, up 1.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 7; Changeup 3 of 5
- This at-bat's log (made by job 10e's engine, try 10): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, foul → Curveball (CB) aimed chase down, ball
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 28.3%; Curveball chase down 60.4%; Changeup chase down 11.4%
- Reason line: "Curveball, Curveball (chase down) or Changeup (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 57.6% if walked against 64.5% for the best legal call
- Before the refit: Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 4. 3-0, fastball landing — proposed
3-0, nobody on, 0 outs, 4th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6; changeup 1 of 4.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 15; Curveball 2 of 6; Changeup 1 of 4
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 80.1%; Curveball strike 19.9%
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 46.6% for the best legal call
- Before the refit: Fastball, strike, no spot; label none; drawn among all

## 5. 3-0, breaking ball landing better today — proposed
3-0, nobody on, 0 outs, 4th, tie. Fastball 3 of 10 for strikes today; slider 8 of 9; changeup 2 of 4.

- Landing today, counting this at-bat (strikes of pitches): Fastball 3 of 12; Slider 8 of 10; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Slider (SL) aimed at the zone, ball
- **Call: Slider, strike**, no spot
- Label: none
- Close list (draw among: all): Slider strike 100.0%
- Reason line: "Slider: best pitch here (landing today, 8 of 10 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 46.6% for the best legal call
- Before the refit: Slider, strike, no spot; label none; drawn among all

## 6. 3-1, fastball landing — proposed
3-1, runner on first, 1 out, 5th, tie. Fastball 10 of 12 for strikes today; curveball 2 of 6.

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 16; Curveball 2 of 6; Changeup 1 of 4
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 100.0%
- Reason line: "Fastball: best pitch here (landing today, 11 of 16 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 44.9% if walked against 47.7% for the best legal call
- Before the refit: Fastball, strike, no spot; label none; drawn among all

## 7. 3-1, breaking ball landing better today — proposed
3-1, runner on first, 1 out, 5th, tie. Fastball 3 of 10 today; slider 8 of 9.

- Landing today, counting this at-bat (strikes of pitches): Fastball 3 of 12; Slider 9 of 10; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Slider (SL) aimed at the zone, called
- **Call: Slider, strike**, no spot
- Label: none
- Close list (draw among: all): Slider strike 100.0%
- Reason line: "Slider: best pitch here (landing today, 9 of 10 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 44.9% if walked against 47.6% for the best legal call
- Before the refit: Slider, strike, no spot; label none; drawn among all

## 8. 2-2 late — proposed
2-2, runner on second, 2 outs, 7th, tie, our home game (we pitch the top).

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 17; Curveball 4 of 7; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 0): Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called → Curveball (CB) aimed at the zone, foul
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 36.2%; Curveball chase down 63.8%
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 54.5% if walked against 59.1% for the best legal call
- Before the refit: Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 9. 3-2 late — proposed
3-2, runners on first and second, 2 outs, 7th, up 1, away game (we pitch the bottom).

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 18; Curveball 3 of 7; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 3): Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called → Fastball (FB) aimed at the zone, foul → Curveball (CB) aimed chase down, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 42.6%; Changeup strike 57.4%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 66.4% if walked against 78.9% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 10. Runner on third, 1 out — proposed
1-1, runner on third, 1 out, 5th, tie.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 38.7% if walked against 42.6% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 11. Runner on third, nobody out — proposed
0-0, runner on third, 0 outs, 6th, down 1.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 16.7% if walked against 19.9% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next."; drawn among starts

## 12. Bases loaded — proposed
2-1, bases loaded, 1 out, 6th, down 1.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 18; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 0): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 100.0%
- Reason line: "Fastball: best pitch here (landing today, 10 of 18 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 12.1% if walked against 18.5% for the best legal call
- Before the refit: Fastball, strike, no spot; label none; drawn among all

## 13. Bases loaded, full count, late — proposed
3-2, bases loaded, 2 outs, 7th, tie, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 19; Curveball 4 of 8; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 1): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, foul → Fastball (FB) aimed at the zone, foul → Curveball (CB) aimed at the zone, foul → Curveball (CB) aimed at the zone, ball
- **Call: Changeup, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 4.4%; Changeup strike 95.6%
- Reason line: "Curveball or Changeup: too close to call, mixing so he can't sit on one. Tie game, 7th: the score and inning change the best pitch here."
- Walk option: not offered
- The walk's number either way, winning chance: 18.6% if walked against 39.4% for the best legal call
- Before the refit: Changeup, strike, no spot; label none; drawn among all

## 14. A pitch shaken off — proposed
1-1, nobody on, 1 out, 4th, tie. He just shook off the fastball.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Curveball strike 65.4%; Curveball chase down 9.1%; Changeup strike 25.5%
- Reason line: "Curveball, Curveball (chase down) or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.4% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 15. Hitter who missed a slider earlier — proposed
0-1, nobody on, 0 outs, 5th, tie. This hitter swung through a slider in his first at-bat.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Slider 5 of 8; Changeup 0 of 0
- This hitter's earlier at-bat, moved to the front of the log: Slider (SL), whiff
- This at-bat's log (made by job 10e's engine, try 5): Slider (SL) aimed at the zone, called
- **Call: Fastball, strike**, no spot
- Label: "Follows the first-pitch breaking ball he took for a strike."
- Close list (draw among: finishes): Fastball strike ✔fin s9_base ▶start 3 66.9%; Slider strike ↺missed (not drawn: outside the pool); Slider chase down ↺missed (not drawn: outside the pool); Changeup strike ✔fin s9_base 33.1%
- Reason line: "Fastball or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 43.9% if walked against 52.1% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Follows the first-pitch breaking ball he took for a strike."; drawn among finishes

## 16. Pitch-around on — proposed
1-0, runner on second, 1 out, 6th, tie, 3-hole hitter. Coach pressed pitch-around (first base open).

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 16; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 0): Fastball (FB) aimed chase up, ball
- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Label: none
- Close list (draw among: all): Fastball chase up 100.0%
- Reason line: "Pitching around: chase pitches only. Fastball (chase up): best pitch here (landing today, 9 of 16 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 43.8% if walked against 44.1% for the best legal call
- Before the refit: Fastball, chase up, spot chase up (pro data); label none; drawn among all

## 17. A two-pitch pitcher — proposed
1-1, nobody on, 0 outs, 2nd, tie. Fastball and changeup only.

- Landing today, counting this at-bat (strikes of pitches): Fastball 7 of 11; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list (draw among: all): Fastball strike ▶start 3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 7 of 11 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 45.8% if walked against 50.9% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next (he's seen this one)."; drawn among all

## 18. Every grade blank — proposed
0-0, nobody on, 0 outs, 1st, tie. Fastball, curveball, changeup with no grades entered; first batter of the game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 0 of 0; Curveball 0 of 0; Changeup 0 of 0
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 96.2%; Curveball strike ▶start 9 3.8%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one. Mixing only among the close calls that start a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 46.1% if walked against 49.3% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next."; drawn among starts

## 19. 3-1, tie game in the 7th — proposed
3-1, runner on second, 1 out, 7th, tie, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 18; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 32.4%; Curveball strike 43.7%; Changeup strike ✔fin s3_base 23.8%
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 42.0% if walked against 42.9% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 20. The same 3-1, up 8 in the 2nd — proposed
3-1, runner on second, 1 out, 2nd, up 8, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 18; Curveball 3 of 6; Changeup 3 of 5
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, called
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 12.5%; Curveball strike 64.2%; Changeup strike 23.3%
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 94.2% if walked against 94.7% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 21. Power-5 hitter, first base open, 9-hole on deck — proposed
2-1, runner on second, 2 outs, 6th, tie. 8-hole hitter graded power 5; the 9-hole hitter is on deck.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 17; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 0): Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball → Fastball (FB) aimed at the zone, called
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 38.3%; Curveball strike 36.9%; Changeup strike ✔fin s3_base 24.8%
- Reason line: "Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 53.4% if walked against 55.2% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 22. Contact-5 leadoff hitter at 1-2 — proposed
1-2, nobody on, 0 outs, 3rd, tie. Leadoff hitter graded contact 5.

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 17; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 10): Fastball (FB) aimed at the zone, called → Fastball (FB) aimed at the zone, foul → Changeup (CH) aimed chase down, ball
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: none
- Close list (draw among: all): Curveball strike 16.3%; Curveball chase down 83.7%
- Reason line: "Curveball or Curveball (chase down): too close to call, mixing so he can't sit on one."
- Walk option: not offered
- The walk's number either way, winning chance: 43.4% if walked against 50.7% for the best legal call
- Before the refit: Curveball, chase down, spot chase down (pro data); label none; drawn among all

## 23. Up 11 in the 7th (blowout) — proposed
1-1, runner on first, 1 out, 7th, up 11, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 60.6%; Curveball strike 39.4%
- Reason line: "Up 11, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.
- Walk option: not offered
- The walk's number either way, runs allowed (lower is better): 1.131 if walked against 0.665 for the best legal call
- Before the refit: Fastball, strike, no spot; label none; drawn among all

## 24. Up 12 in the 7th (decided game) — proposed
1-1, runner on first, 1 out, 7th, up 12, our home game.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 60.6%; Curveball strike 39.4%
- Reason line: "Up 12, 7th: game decided, ranking pitches by runs allowed. Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Notes: Decided game: one run moves the winning chance by less than 0.01, so pitches are ranked by expected runs allowed.
- Walk option: not offered
- The walk's number either way, runs allowed (lower is better): 1.131 if walked against 0.665 for the best legal call
- Before the refit: Fastball, strike, no spot; label none; drawn among all

## 25. 2-0, nobody on — proposed
2-0, nobody on, 1 out, 3rd, tie.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 17; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 0): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 100.0%
- Reason line: "Fastball: best pitch here (landing today, 9 of 17 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 52.5% for the best legal call
- Before the refit: Fastball, strike, no spot; label none; drawn among all

## 26. Coach picks the spot (down and away) — proposed
0-0, nobody on, 0 outs, 4th, tie. Coach picked down-and-away; the engine picks the pitch.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (first pitch of the at-bat: no pitch yet): empty
- **Call: Fastball, strike**, spot **down away** (coach)
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 50.8% for the best legal call
- Before the refit: Fastball, strike, spot down away (coach); label "Good setup pitch: sets up the changeup next."; drawn among starts

## 27. Curveball off today — proposed
1-1, nobody on, 1 out, 4th, tie. Coach marked the curveball "off today".

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Label: "Good setup pitch: fastball up sets up the off-speed pitch low."
- Close list (draw among: starts): Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 100.0%; Changeup strike (not drawn: outside the pool)
- Reason line: "Fastball (chase up): best pitch here (landing today, 10 of 16 for strikes). Of the close calls, this one starts a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.4% for the best legal call
- Before the refit: Fastball, chase up, spot chase up (pro data); label "Good setup pitch: fastball up sets up the off-speed pitch low."; drawn among starts

## 28. Strong slider, wild fastball (grades) — proposed
0-2, nobody on, 1 out, 2nd, tie. Fastball strike grade 3; slider confidence grade 9. Nothing thrown yet.

- Landing today, counting this at-bat (strikes of pitches): Fastball 0 of 0; Slider 2 of 2; Changeup 0 of 0
- This at-bat's log (made by job 10e's engine, try 10): Slider (SL) aimed at the zone, called → Slider (SL) aimed chase down, whiff
- **Call: Slider, chase down**, spot **chase down** (pro data)
- Label: "Back to the pitch he missed earlier."
- Close list (draw among: missed): Slider chase down ↺missed ▶start 4 100.0%
- Reason line: "Slider (chase down): best pitch here (landing today, 2 of 2 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.8% for the best legal call
- Before the refit: Slider, chase down, spot chase down (pro data); label "Back to the pitch he missed earlier."; drawn among missed

## 29. Switch hitter at 1-1 — proposed
1-1, nobody on, 0 outs, 3rd, tie. Switch hitter (bats left against our right-hander).

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 17; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Fastball (FB) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next."
- Close list (draw among: starts): Fastball strike ▶start 3 100.0%
- Reason line: "Fastball: best pitch here (landing today, 10 of 17 for strikes)."
- Walk option: not offered
- The walk's number either way, winning chance: 45.3% if walked against 51.0% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next."; drawn among starts

## 30. Coach tap: late on the fastball — proposed
1-1, runner on first, 1 out, 4th, tie. Coach tapped "late on the fastball".

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 5): Fastball (FB) aimed at the zone, called → Changeup (CH) aimed at the zone, ball
- **Call: Fastball, strike**, no spot
- Label: "Good setup pitch: sets up the changeup next (he's seen this one)."
- Close list (draw among: all): Fastball strike ▶start 3 58.9%; Curveball strike 41.1%
- Reason line: "Fastball or Curveball: too close to call, mixing so he can't sit on one."
- Notes: Late on the fastball: staying hard is reasonable.
- Walk option: not offered
- The walk's number either way, winning chance: 45.6% if walked against 50.4% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next (he's seen this one)."; drawn among all

## 31. Walk spot: tie, runner on third, bottom 7th — proposed
3-0, runner on third, 0 outs, bottom of the 7th, tie, away game (we pitch the bottom). 3-hole hitter up, 4-hole on deck.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 17; Curveball 3 of 7; Changeup 2 of 4
- This at-bat's log (made by job 10e's engine, try 6): Curveball (CB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball
- **Call: Changeup, strike**, no spot
- Label: "Finishes the setup: fastball, now the changeup."
- Close list (draw among: finishes): Fastball strike (not drawn: outside the pool); Curveball strike (not drawn: outside the pool); Changeup strike ✔fin s3_base 100.0%
- Reason line: "3-0: throw a strike. Changeup: best pitch here (landing today, 2 of 4 for strikes). Of the close calls, this one finishes a setup. Tie game, 7th, runner on third: the score and inning change the best pitch here."
- **Walk option (what the engine shows):** "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 5.5% if walked vs 5.4% pitching to him." (better by 0.170 points; reasons: Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter / Already 3-0: he walks a lot of the time from here anyway)
- The walk's number either way, winning chance: 5.5% if walked against 5.4% for the best legal call
- Before the refit: Changeup, strike, no spot; label "Finishes the setup: fastball, now the changeup."; drawn among finishes

## 32. Walk spot: up 1, second and third, bottom 7th — proposed
3-0, runners on second and third, 0 outs, bottom of the 7th, up 1, away game. 3-hole hitter up, 4-hole on deck.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 17; Curveball 3 of 6; Changeup 2 of 5
- This at-bat's log (made by job 10e's engine, try 6): Fastball (FB) aimed at the zone, ball → Fastball (FB) aimed at the zone, ball → Changeup (CH) aimed at the zone, ball
- **Call: Curveball, strike**, no spot
- Label: none
- Close list (draw among: all): Fastball strike 26.2%; Curveball strike 33.4%; Changeup strike 40.4%
- Reason line: "3-0: throw a strike. Fastball, Curveball or Changeup: too close to call, mixing so he can't sit on one. Up 1, 7th, runner on third: the score and inning change the best pitch here."
- **Walk option (what the engine shows):** "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 18.8% if walked vs 18.7% pitching to him." (better by 0.058 points; reasons: Loads the bases: a force at every base / Sets up a double play / Winning (or tying) run is already on third: the walk's runner doesn't matter / Already 3-0: he walks a lot of the time from here anyway)
- The walk's number either way, winning chance: 18.8% if walked against 18.7% for the best legal call
- Before the refit: Curveball, strike, no spot; label none; drawn among all

## 33. Setup 1: fastball up, then off-speed — proposed
0-1, nobody on, 0 outs, 3rd, tie. Pitch 1 of this at-bat: fastball aimed up, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Curveball 3 of 6; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed up, called
- **Call: Curveball, strike**, spot **down** (setup)
- Label: "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."
- Close list (draw among: finishes): Fastball strike ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 100.0%
- Reason line: "Curveball: best pitch here (landing today, 3 of 6 for strikes). Of the close calls, this one finishes a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 45.3% if walked against 51.6% for the best legal call
- Before the refit: Curveball, strike, spot down (setup); label "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; drawn among finishes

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
- Before the refit: Curveball, strike, spot down (setup); label "Finishes the setup: fastball up, now the off-speed pitch for a strike, low in the zone."; drawn among finishes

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
- Before the refit: Slider, strike, spot away (setup); label "Finishes the setup: fastball in, now the off-speed pitch for a strike."; drawn among finishes

## 36. Setup 2 bonus: hard cutter in to a lefty, then fading changeup — proposed
1-1, runner on first, 1 out, 5th, up 1. Left-handed hitter. Hard cutter, fading changeup, slider. This at-bat: changeup (ball), hard cutter aimed in (called strike).

- Landing today, counting this at-bat (strikes of pitches): Cutter 10 of 16 (counted as HS kind Fastball); Changeup 2 of 5; Slider 0 of 0
- This at-bat's log (job 9's row, unchanged): Changeup (CH) aimed at the zone, ball → Cutter (FC) aimed in, called
- **Call: Changeup, strike**, spot **away** (setup)
- Label: "Finishes the setup: fastball in, now the off-speed pitch for a strike."
- Close list (draw among: finishes): Cutter strike ▶start 3 (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 100.0%
- Reason line: "Changeup: best pitch here (landing today, 2 of 5 for strikes). Of the close calls, this one finishes a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 59.4% if walked against 65.9% for the best legal call
- Before the refit: Changeup, strike, spot away (setup); label "Finishes the setup: fastball in, now the off-speed pitch for a strike."; drawn among finishes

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
- Before the refit: Fastball, strike, no spot; label "Good setup pitch: sets up the changeup next."; drawn among starts

## 38. Setup 4: two off-speed, then the fastball — proposed
1-1, nobody on, 0 outs, 4th, tie. This at-bat: curveball (called strike), changeup in the dirt (ball).

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 4 of 7; Changeup 2 of 5
- This at-bat's log (job 9's row, unchanged): Curveball (CB) aimed down, called → Changeup (CH) aimed chase down, ball
- **Call: Fastball, strike**, no spot
- Label: "Finishes the setup: two off-speed pitches, now the fastball."
- Close list (draw among: finishes): Fastball strike ✔fin s4_base ▶start 3 100.0%; Curveball strike (not drawn: outside the pool)
- Reason line: "Fastball: best pitch here (landing today, 9 of 15 for strikes). Of the close calls, this one finishes a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 51.0% for the best legal call
- Before the refit: Fastball, strike, no spot; label "Finishes the setup: two off-speed pitches, now the fastball."; drawn among finishes

## 39. Setup 7: two strikes, fastball high in the zone, then above it — proposed
1-2, nobody on, 2 outs, 5th, tie. This at-bat: fastball (called), curveball (foul), fastball above the zone (ball), fastball aimed up in the zone (foul).

- Landing today, counting this at-bat (strikes of pitches): Fastball 11 of 18; Curveball 4 of 7; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed at the zone, called → Curveball (CB) aimed at the zone, foul → Fastball (FB) aimed chase up, ball → Fastball (FB) aimed up, foul
- **Call: Curveball, chase down**, spot **chase down** (pro data)
- Label: "Finishes the setup: fastball up, now the off-speed pitch just below the zone."
- Close list (draw among: finishes): Fastball strike ▶start 3 (not drawn: outside the pool); Fastball chase up ✔fin s7_base ▶start 1,3 17.2%; Fastball chase down ▶start 3 (not drawn: outside the pool); Fastball chase away ▶start 3 (not drawn: outside the pool); Curveball strike ✔fin s1_base_strike 24.9%; Curveball chase up (not drawn: outside the pool); Curveball chase down ✔fin s1_base_chase_down 28.4%; Curveball chase away (not drawn: outside the pool); Changeup strike ✔fin s1_base_strike+s3_base 15.4%; Changeup chase down ✔fin s1_base_chase_down+s3_base 14.1%
- Reason line: "Fastball (chase up), Curveball, Curveball (chase down), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 56.1% if walked against 58.6% for the best legal call
- Before the refit: Curveball, chase down, spot chase down (pro data); label "Finishes the setup: fastball up, now the off-speed pitch just below the zone."; drawn among finishes

## 40. Setup 9: first-pitch curveball taken for a strike — proposed
0-1, nobody on, 0 outs, 6th, down 1. This at-bat: curveball aimed down, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 9 of 15; Curveball 4 of 7; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Curveball (CB) aimed down, called
- **Call: Fastball, chase up**, spot **chase up** (pro data)
- Label: "Follows the first-pitch breaking ball he took for a strike."
- Close list (draw among: finishes): Fastball strike ✔fin s9_base ▶start 3 34.7%; Fastball chase up ✔fin s9_base ▶start 1,3 11.4%; Curveball strike (not drawn: outside the pool); Curveball chase down (not drawn: outside the pool); Changeup strike ✔fin s9_base 39.2%; Changeup chase down ✔fin s9_base 14.6%
- Reason line: "Fastball, Fastball (chase up), Changeup or Changeup (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Down 1, 6th: the score and inning change the best pitch here."
- Walk option: not offered
- The walk's number either way, winning chance: 25.6% if walked against 31.3% for the best legal call
- Before the refit: Changeup, strike, no spot; label "Follows the first-pitch breaking ball he took for a strike."; drawn among finishes

## 41. Front door: sinker to a lefty — proposed
1-2, nobody on, 1 out, 3rd, tie. Left-handed hitter. Sinker and changeup. This at-bat: sinker (called), changeup (foul), changeup in the dirt (ball).

- Landing today, counting this at-bat (strikes of pitches): Sinker 10 of 16 (counted as HS kind Fastball); Changeup 4 of 8
- This at-bat's log (job 9's row, unchanged): Sinker (SI) aimed at the zone, called → Changeup (CH) aimed at the zone, foul → Changeup (CH) aimed chase down, ball
- **Call: Sinker, strike**, spot **in** (door)
- Label: "Front door sinker: starts at his hip, comes back over the inside corner."
- Close list (draw among: finishes): Sinker strike ✔fin s4_base ▶start 2,3 46.8%; Sinker chase up ✔fin s4_base ▶start 1,3 16.8%; Sinker chase down ✔fin s4_base ▶start 3 36.3%; Changeup strike (not drawn: outside the pool); Changeup chase down (not drawn: outside the pool)
- Reason line: "Sinker, Sinker (chase up) or Sinker (chase down): too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup. Bottom of the order on deck: that changes the best pitch here."
- Walk option: not offered
- The walk's number either way, winning chance: 50.5% if walked against 54.6% for the best legal call
- Before the refit: Sinker, strike, spot in (door); label "Front door sinker: starts at his hip, comes back over the inside corner."; drawn among finishes

## 42. Back door: slider to a lefty — proposed
0-1, nobody on, 0 outs, 4th, tie. Left-handed hitter. Fastball, sweeper, changeup. This at-bat: fastball aimed in, called strike.

- Landing today, counting this at-bat (strikes of pitches): Fastball 10 of 16; Slider 0 of 0; Changeup 2 of 4
- This at-bat's log (job 9's row, unchanged): Fastball (FB) aimed in, called
- **Call: Slider, strike**, spot **away** (door)
- Label: "Back door: starts off the outside edge, comes back over the outside corner."
- Close list (draw among: finishes): Fastball strike ▶start 2,3 (not drawn: outside the pool); Fastball chase up ▶start 1,3 (not drawn: outside the pool); Fastball chase down ▶start 3 (not drawn: outside the pool); Slider strike ✔fin s2_base_strike 58.2%; Slider chase down (not drawn: outside the pool); Changeup strike ✔fin s2_base_strike+s3_base 41.8%
- Reason line: "Slider or Changeup: too close to call, mixing so he can't sit on one. Mixing only among the close calls that finish a setup."
- Walk option: not offered
- The walk's number either way, winning chance: 44.8% if walked against 51.8% for the best legal call
- Before the refit: Slider, strike, spot away (door); label "Back door: starts off the outside edge, comes back over the outside corner."; drawn among finishes

---
Every result also carries the note "Winning chance assumes a 7-inning game with plain extra innings"; it is left out above.
