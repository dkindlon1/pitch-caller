# V1.4 regrade packet (job 6, label v14core3)

For Drew. **Passing: 77 of 98** (job 5: 73; V1.3: 96). Nothing was tuned to these rows. The full mixes are in `v14/core/results/rows.json` (k = 1). The same rows at k = 0 / 0.5 / 2 are in `rows_k*.json`.

- **New passes:** H3, J1, S1f, S9f, P5.
- **New fail:** P1 (sinker in-on-the-hands share 20%, floor 25%).
- **Still failing (21):** A1, A2, A3, A4, A6, C6, D2, D3, D6, D9, E2, F5, F6, F7, H4, I2, I4, J7, S6f, S7f, P1.

"acc" means the share of V1.4's mix on your acceptable list. "not" means the share on your not-acceptable list.

## 0. Your rulings win: regrade

These rows fail because they ask for more than your own rulings allow. The first five ask one hitter read to move the call further than the one-tap cap (≤ 15 points; Group 2 reads also scaled by 1.5× / 2× as borrowed). The last three ask for "no chase at 2-2", which your ruling makes a soft cost (L9), not a ban. Under your rulings, V1.4's answer is the right one. Please regrade these rows to match the rulings, or tell me a ruling should change.

| row | what the row expected | what V1.4 calls (k = 1) | why |
|---|---|---|---|
| F6 | 1-1, hitter late on the FB twice: FB up or in ≥ 45% | acc 2.5%. Mix FB 38% / SL 37% / CH 25%; pick slider down-away 16% | "Late on the fastball" is a Group 2 read (borrowed from MLB+HS, × 0.5). One read may move the mix ≤ 15 points, and here it is worth about 0.0001 runs. A 45% swing to FB up/in would be one read scripting the at-bat. |
| F7 | 1-1, hitter out front on the slider: SL down / chase, or CH ≥ 70% | acc 47% (job 5: 34%). Mix FB 37% / SL 37% / CH 26% | "Out front on off-speed" is logic, unproven (Group 2): capped the same way. It moves the call toward soft stuff, within the cap. |
| H3 | 1-1, he hit FB up-in hard once: FB away or off-speed | **now passes** (acc 75%) | One hard-hit ball, "avoid but not banned": the measured away-from-the-hard-side effect, within the cap. Listed because it is the same kind of row. |
| H4 | 1-1, hitter crowds the plate: FB in ≥ 45% | acc 0.4%. Mix FB 38% / SL 37% / CH 25% | Crowding is one read. No V1.4 effect is proven for it (V1.4 has no crowding term in the data), and the one-tap cap would hold a logic term to ≤ 15 points anyway. |
| I2 | 1-2, second trip, CH down-away got 2 whiffs last trip: CH down-away / chase ≥ 45% | acc 35% (job 5: 31%). Mix SL 39% / CH 34% / FB 26% | The matchup term (V1.3's fitted, Group 1) does favour the changeup (−0.006 runs). Your one-tap cap still applies to a single earlier-trip event. |
| A3 | 2-2, bases loaded, 2 outs: any zone, no chase | acc 100%, chase 0.0% (a trace; job 5 printed 0.0% too) | 2-2 is soft (your ruling): chase is a cost, not a ban. Even so, V1.4 calls almost no chase here. The row fails on a rounding-level trace. |
| A4 | 2-2, slider landing 8 of 10: FB or SL in the zone, no chase | acc 89%, chase 0.02%. Leans on the landing slider (SL 71%) | Same as A3: a trace of chase under the soft 2-2 rule. |
| C6 | 2-2, runner on 2nd, 2 outs: any zone, no chase | chase 10.3%. Pick slider down-away 47% (part of it lands as a chase) | 2-2 is soft. Part A says off-speed saves runs at 2-2 at every level (HS SL −1.9 ± 0.4 runs/100 vs FB). With 2 outs, the cost of a ball is low. |

## What job 6 changed in the rows

- **Exact-spot picks:** 34 → 59 of 98 rows (exact share of the mix 0.24 → 0.45).
  - The separate exact-spot rule is deleted. Its test ("the spot must still beat the broad area at one grade worse command") is now the command part of each call's SE inside the cautious objective.
  - The old rule removed an exact spot outright below its margin. The objective prices the margin smoothly, so an exact spot that roughly ties its broad area keeps some share.
  - Sensitivity: exact picks are 69 / 66 / 59 / 44 at k = 0 / 0.5 / 1 / 2.
- **College 1-1 rows** (F6, H4, B5 and the like) now mix slider down-away / FB zone / CH down-away at about 16 / 14 / 12%: a near-tie that the old exact-spot rule broke in favour of the zone.

## Job 5 packet (label v14core2b), kept for reference

The job 6 changes are above. Rows that still fail for the same reason keep their job 5 explanation below.

For Drew. These are the graded rows V1.4 fails (25 of 98), plus the exact-corner rows. Each one says what the row tests, what you expected, what V1.4 calls now, and why. Nothing was tuned to these rows. The numbers come from `v14/core/results/rows.json`, where the full mixes are.

**Passing: 73 of 98.** Stage 2 passed 70 and V1.3 passes 96.
- New passes: B8, C5, C7, E6.
- New fail: S9f.

"acc" means the share of V1.4's mix on your acceptable list. "not" means the share on your not-acceptable list.

---

## 1. A3, A4, C6, F5, I4: V1.4 puts some weight on a call you marked not acceptable

| row | what it tests | you expected | V1.4 now | why |
|---|---|---|---|---|
| A3 | 2-2, bases loaded, 2 outs | any pitch in the zone; no chase | acc 100%, chase 0.04% (prints 0.0%). Mostly slider down half / slider zone | Fails only on a rounding-level trace of chase. Your Dec 2 ruling on P4 says chase at 2-2 is reported, not judged. If that applies here too, the row passes. |
| A4 | 2-2, slider landing 8 of 10 | FB or SL in the zone; no chase | acc 89%, chase 0.1%: slider zone 35%, slider down half 30% | Same as A3: a 0.1% chase trace. Leans on the landing slider, as you asked. |
| C6 | 2-2, runner on 2nd, 2 outs | any zone; no chase | chase 10.4%: slider down-away 42% (part of it lands as a chase) | Part A says off-speed saves runs at 2-2 at every level (HS SL −1.9 ± 0.4 runs/100 vs the fastball; Single-A SL −1.4 ± 0.3). With 2 outs V1.4 accepts a chase pitch. Question: is "no chase at 2-2 with 2 outs" a hard rule, or covered by your P4 ruling? |
| F5 | 0-1, last pitch CH down-away hit hard foul | FB or SL; ≤ 5% CH down-away | CH down-away 18.7% | V1.4's only related effect is "away from the side he hit hard". It is measured, small, and works by side (in vs away), not by pitch and spot. V1.4 has no "avoid the pitch and spot he just hit hard" effect, because the data hasn't shown one. The row needs one. |
| I4 | 0-0, third trip, he hit FB middle hard both trips | FB corners or off-speed in the zone; ≤ 5% FB middle | FB "zone (aim middle)" 17% plus FB down half; not 30.5% | The same effect works by side (in/away), not by height, so "middle" isn't avoided. V1.4's "zone (aim middle)" is an aim that misses around the middle; the row treats it as "FB middle". It is also an exact-corner row (group 4). |

## 2. A1, A2, A6: hitter's counts

Part A's plain answer for these counts is in the report. In short:
- **Pro and the nearest college proxy (Single-A):** the fastball is as good as or better than off-speed at 3-0 and 3-1. Single-A 3-1: CB +2.0 ± 1.0, CH +3.3 ± 1.0 runs/100 worse than the fastball.
- **HS 3-0:** the curveball does better than the fastball (−2.1 ± 0.9). The cause is takes: HS hitters sit fastball at 3-0 and take the curve for a strike.
- **HS 3-1:** about even (CB −0.6 ± 0.7).

| row | what it tests | you expected | V1.4 now | why |
|---|---|---|---|---|
| A1 | college 3-0 | FB in the zone (≥ 70%); OS zone arguable | FB 67%, CH 19%, SL 14%, all in the zone. No chase. | Misses the 70% line by 3 points. The game solve mixes so a hitter can't sit fastball. Real college 3-0 FB share is 94% and V1.4 has 85%. The data doesn't say off-speed is better here. The rare-pitch boost is off at college (≈ 0), so this is the solve itself. |
| A2 | college 3-1, runner on 1st | FB in the zone (≥ 70%) | FB 61%, CH 25%, SL 14%, all zone | Same as A1. Real college 3-1 FB is 85% vs 82% for V1.4's four-pitch usage check. This row's arsenal and runner push it lower. |
| A6 | HS 3-1, two-pitch FB/CB | FB in the zone (≥ 70%) | **CB zone 79%**, FB 21% | The HS strike fix credits the curve's landing-based strike rate. The fitted HS humility (0.0025) makes the solve decisive, so a small edge becomes a big share. The data says HS 3-1 is about even on runs (CB −0.6 ± 0.7) and the curve gets more good results (+5 points). It does not say "79% curves": real HS pitchers throw 90% fastballs here. **This one needs your call.** A two-pitch HS arsenal at 3-1 is where the model and real usage differ most. |

## 3. C7, E6, E2: a pitch not landing today

| row | what it tests | you expected | V1.4 now | why |
|---|---|---|---|---|
| C7 | 3-2, 2 outs, changeup landing 2 of 8 | FB or SL in the zone; no CH, no chase | **passes**: CH 1.5%, SL zone 34% | The landing fix at every count (Part B) takes the take-driven called-strike credit off the changeup. |
| E6 | 3-2, 2 outs, CB (grade 4) landing 1 of 6 | FB or SL zone; no CB, no chase | **passes**: CB 0.3% | Same as C7. |
| E2 | 2-0, slider landing 2 of 9 | FB zone ≥ 70%; no SL, no chase | SL 0.0%, FB 69%, CH zone 31% | The not-landing rule works (no slider). It fails on the fastball share by 1.3 points, for the same reason as A1. |

## 4. Exact-corner rows

These 27 rows list a corner or exact spot as acceptable. V1.4 passes 21:
- B1, B2, B4, B5, B6, C1, C2, C3, C4, C10, D7, D10, E8, F2, G1, G3, H2, I1, I3, J2, J3.

V1.4's top call is an exact spot in 35 of 98 rows. It aims at a corner only when the corner beats the broad target by the exact-spot margin, which assumes one grade worse command. Otherwise it names the broad area (zone, down half, down-away).

| row | you expected | V1.4 now | why |
|---|---|---|---|
| D3 | 1-1, runner on 3rd, SL landing 2 of 9, catcher blocks 2: FB corners or CH/SL zone | FB down half 20%, FB zone 19%, glove half 16% (acc 44%) | With the runner on 3rd and a poor-blocking catcher, the corner fails the exact-spot margin. V1.4 aims at the broad area, and those calls aren't on the "corners" list. Question: should "FB down half" count as acceptable here? |
| I4 | see group 1 | | |
| J7 | 1-2, opposite-side, plus CH and plus SL: CH down-away/chase, SL down-in, FB corners | CH zone 18%, CH arm half 16%, CH down half 15% (acc 14%) | Picks the right pitch (changeup 54%) but in broad areas, not your exact spots. |
| F7, H3, I2 | see group 5 | | |

## 5. Everything else (14 rows)

**Location intent from the base state (D2, D9, J1).** You expect "down" with a runner on 3rd or 1st. V1.4's down share:
- D2: acc 22%.
- D9: 33%.
- J1: 63%.

V1.4 values a ground ball only through the run values of the outcomes. V1.3's runner-on-3rd ground-ball credit was removed with Group 3 and hasn't been re-measured. So "zone (aim middle)" often ties with "down half". Question: should a measured ground-ball item come back?

**One-tap game reads (F6, F7, H3, H4, I2).**

| row | read | expected | V1.4 acc |
|---|---|---|---|
| F6 | late on FB | FB up/in ≥ 45% | 3% |
| F7 | out front on SL | SL down/CH ≥ 70% | 34% |
| H3 | hit FB up-in hard | FB away/OS ≥ 70% | 62% |
| H4 | crowds the plate | FB in ≥ 45% | 1% |
| I2 | CH down-away got 2 whiffs last trip | CH down-away/chase ≥ 45% | 31% |

Your Dec 2 single-tap rule (P2: one tap moves the mix at most 15 points) caps these. A row that needs a 40-point swing from one read can't pass while P2 holds. P2 passes, with a worst move of exactly 0.15. **These rows and P2 can't both pass. Which one wins?**

**Steal threat (D6).** 1-1, 9th, runner on 1st, high steal threat, no chase:
- Changeup and slider down-away get 38%.
- acc is 63% (needs 70%); not is 0.2%.
- V1.4 has no steal-threat item yet, so the call ignores the runner.

**Shape-floor rows (S1f, S6f, S7f, S9f, P5).** These fail a minimum share for a shape-specific call:

| row | needs | V1.4 |
|---|---|---|
| S1f | CB down/CH down/OS chase ≥ 38% | 27% |
| S6f | FB zone ≥ 41% | 32% |
| S7f | FB chase ≥ 5% | 0.6% |
| S9f | SL chase/down-away ≥ 12% | 10.0% (new fail; stage 2 passed) |
| P5 | CH down/chase ≥ 20% | 14% |

S9f changed because Part B's landing fix now applies at 1-2. That moved some slider weight to the cutter down-away (44%).

All of these rows pass the acceptable list itself (acc 100%). Each fails only its floor.
