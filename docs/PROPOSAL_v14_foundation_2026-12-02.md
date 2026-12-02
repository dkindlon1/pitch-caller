# V1.4 proposal: what changes in the foundation (Dec 2, for Drew's go / no-go)

Nothing below is built yet. Everything in "What we measured" was run on V1.3 (engine f799d0a) today. The tools are
`v14/addons.py` and `v14/knobs.py`; the results are in `v14/results/*_v13_baseline.json`.

## What we measured

**1. Switching each layer of add-ons off** (288 situations: the 198-call sheet, plus 90 with one hitter read logged)

| Layer switched off | How much the call moves (avg) | Top call changes |
|---|---|---|
| HS fastball floors | 29 pts at HS (2 at college) | 39 of 66 HS situations; +28 pts of fastball |
| Coaching bonuses, after one read | 43 pts | 65 of 90 |
| The caps (read cap, hot cap) | 22 pts pulled back off the bonuses | 14 of 90 |
| Tie-break | under 1 pt | 2 of 288 |
| All soft add-ons off | HS 30 pts, college 6 pts; after a read, 46 pts | 130 of 288 |

**2. Halving each hand-set number, one at a time** (68 numbers, all 98 graded rows)
- **Biggest movers:** the call windows (17 pts avg, top call changes in 35 of 98 rows), the location window (15), the
  per-level hitter-read weight (14) and the temperature (11). None was ever fit to data.
- **Never-fit model parameters:** 26 of the 37 core hitter-model numbers are the spec's starting guesses. The top ones
  move calls 3–6 pts on average and up to 30. Nine of them do nothing at all; they are dead code.
- **Every soft rule holds up exactly the row it was sized on.** Halve it and that row fails, and nothing else moves:
  - late_fb → F6, crowd → H4, plus_opp → J7, squared_up → F5, hot → C5;
  - setup credits → S6f / S7f, mashed → I4, read cap → F6 / H4 / I2, the hitter's-count floor → A2 / A6 / E2.

## What's wrong with the weights

1. **The bonuses are huge next to the engine's own scale.** The engine spreads its calls by a "temperature" of 0.010
   runs. The coaching bonuses are 0.012–0.045 runs, so at full strength one bonus makes a call up to:
   - 3× more likely (away);
   - 7× (early on off-speed);
   - 12× (plus pitch, opposite side);
   - 24× (late on the fastball);
   - 55× (crowding, hot);
   - 90× (went back to it).

   That is why one tap could make a call 97%. The caps were then added to undo it: a patch on a patch.
2. **The rules were sized to pass the graded rows.** Each was set to "the smallest size that passes its row." So the
   rows became the training set, not a test. Passing 96/98 proves much less than it looks.
3. **The things that move calls most were never measured:** the windows, the temperature, the read weights and 26 model
   guesses. Meanwhile about 19,000 fitted numbers (the zone, count and run tables) do the real statistical work
   underneath, and the hand-set layer overrides them.

## The V1.4 foundation, layer by layer

| V1.3 layer | V1.4 replacement | How we'll know |
|---|---|---|
| HS fastball floors deciding ~30% of HS calls | A ground-up HS hitter-and-pitcher model fit on real HS data (desktop B1). If HS pitchers really throw fastballs in those counts, the fit produces it. | The floor is deleted; the HS fastball share is checked against real HS usage (B4) |
| Separate level fudges (RHO_L 0.6, per-level cL / hL, outcome shifts) | **One hierarchical model across levels.** HS, D3, D2, D1 and MLB share what is common and differ only where their own data says so. Thin levels borrow strength automatically; big levels speak for themselves. | Held-out 2025 calibration per level (G3) |
| 26 never-fit hitter parameters | Fit on the desktop where the data can measure them; deleted where it can't. | Every remaining number is labelled "fit" or "rule", with its source |
| Coaching bonuses (+ caps to rein them in) | **Reads become evidence, not bonuses.** "Late on the fastball" updates the engine's belief about his timing. Its effect on whiff and contact is measured from data, and it is weighted by how sure we are (one tap = a little; three consistent taps = more). No cap is needed, because no single tap can be oversized. | P2: no single read moves the mix more than the limit you set; no read scripts an at-bat |
| On/off switches: hot at the 7th strike of 9, big spot, the "late" threshold, mashed at 2 | **Smooth, probability-based.** Today's landing becomes a running estimate of his true strike rate vs his normal, with its uncertainty. "Not landing" stays a hard rule, decided on that estimate, with no cliff. | P3: zero cliffs |
| Temperature, call windows, count-specific spread patches | **A real game against an adapting hitter.** The hitter guesses what's coming from what he's seen, the way real hitters do, so being predictable costs runs. The mix comes out of that game instead of hand-set spread numbers. The hitter's sharpness is one number, fit to real hitter behavior. | G2: paired sims vs a reference staff, against the adaptive hitter, at every level |
| Rules applied after the math (floors, blocks, caps overwrite the answer) | **Hard rules are built into the solve as limits.** The engine finds the best call that obeys them, instead of finding a call and then bending it. | G1 hard checks 100%; the why line names the limit when one decides the call |
| The why line guessed from the output | **The why line comes from the actual math:** which terms made this call beat the next best. | Every why line traces to the numbers |
| Graded rows used to size rules | **Graded rows are a test only, never a tuning dial.** A new blind set (~40 rows you grade without seeing the call) is held out. | G1 + the blind set; every changed row comes to you |
| Speed (1.25 s worst case) | One solve instead of re-solving per rule, cached, run in the background thread on the iPad | G5 ≤ 200 ms |

**What gets deleted outright:**
- both fastball floors and their fades and ramps;
- the read cap and hot cap as output squishes;
- the 9 coaching bonuses as flat credits;
- the setup credits as flat credits;
- the tie-break;
- the stakes and big-spot patches;
- 9 dead parameters.

That is about 500 lines of rule code in each engine (about 1,000 across the Python and iPad engines). Coaching knowledge isn't thrown away: each
read and setup idea becomes either a measured effect or, where data can't measure it, a priced term with a written
bound and your sign-off.

## What makes this cutting edge (and honest)

- **Game theory with a learning opponent.** Most pitch tools rank pitches by averages. V1.4 plays the at-bat as a game
  against a hitter who adapts, with your hard rules as limits.
- **Partial pooling across levels.** High school is modeled as high school while still learning from the larger college
  and MLB data, without a hand-set 0.6 fudge.
- **Live updating with uncertainty.** Every in-game signal (landing, taps, hard contact) updates a belief with error bars.
  Thin evidence moves the call a little; strong evidence moves it a lot.
- **Proved, not claimed.** A frozen scoreboard (7 gates plus property sweeps over thousands of states), a blind test set,
  and sims against real staffs. If V1.4 can't beat V1.3 on the scoreboard, it doesn't ship, and you see exactly where.

## Order of work (after your go)

1. **Desktop:** the HS ground-up fit, the college refit, usage by count, and wild pitches by height × catcher (the prompt
   is ready; it now also fits the hierarchical model and the hitter's sharpness).
2. **Here:** the constrained game solve with the adaptive hitter, on the Python engine, against the scoreboard.
3. **Here:** reads and landing as evidence; switches out; patches deleted.
4. **JS twin**, pace, iPad.
5. Blind rows, sims, a fresh audit. Then YES / NO.
