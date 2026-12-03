# V1.4 core engine, stage 2: report (Dec 2)

Prompt: `docs/PROMPT_v14_desktop_core2_2026-12-02.md` (Drew's rulings on stage 1). Branch `feat/v14-partner`. Python only.

**In short:**
- All four rulings are in the model. None of them is an override on the solve's answer.
- **P1 (landing order) and P7 (evidence step) now pass.**
  - Worst dip: 0.7 points (stage 1: 3.9).
  - Worst soft evidence step: 14.4 points (stage 1: 23).
- G6 passes without `PYTHONUTF8`.
- **Still failing:** P3 has 3 cliffs. The HS 3-1 score cliff did **not** go away (below).
- **HS hitter's counts improved but are still far from real usage:** fastball 50–56% vs 87–92% real.
  - The fastball is now the top call in 53 of 60 HS typical-day states.
  - The mix stays soft because humility is still V1.3's stated prior.
  - **For Drew.**
- **Graded rows: 70/98** (stage 1: 72, V1.3: 96). Every change is listed below.

No V1.3 engine file was edited. The one V1.3 file touched is `golden/fast.py`: two `encoding="utf-8"` arguments in the test harness (item 6). Nothing was tuned to the graded rows. Nothing touched production, main or tags. No 2026 data was read. Pools ran on 22 workers (cores − 2) with the 48 GB guard and BLAS = 1. Timing ran serially.

## What changed

| # | Ruling | How it's built (all in `v14/core/`) |
|---|---|---|
| 1 | **Hitter's counts = land a strike today** | See "Item 1" below. |
| 2 | **Not landing is hard** | The weight is 1 − smoothstep((P(not landing) − 0.5) / 0.3): fully blocked at 80%+ sure. The evidence step no longer touches it, and the old evidence cap (`env`) is gone. It never blocks the last allowed pitch. |
| 3 | **No landing-order dip** | With two strikes, the landed-so-far slopes are clipped at zero wherever they make a landing pitch worse: whiff (−), called strike (−), HBP (+) and **swing (+)**. (See the note below.) |
| 4 | **Exact spots need a clear margin** | See "Item 4" below. |
| 5 | **Leftover property failures** | The evidence step is a general limit now (below). It is 14.4 points at worst. |
| 6 | **Parity encoding** | `golden/fast.py` reads the golden file and the JS output as UTF-8. Checked: it passes with `PYTHONUTF8` unset. |

**Why swing is in the item 3 clip.** Clipping whiff alone left the HS 1-2 dip. With two strikes the measured swing slope is positive, and swings cost the pitcher called third strikes. Example, slider at HS 1-2: 63.9% at 5 of 9 → 61.0% at 6 of 9. Foul is left as measured: it is small and has either sign.

**Item 1: hitter's counts (2-0 / 3-0 / 3-1).** `hc_fix`, applied to the outcome arrays in every table count and at the root.
1. **The strike total.** Each call's chance of a strike (anything but a ball or HBP) becomes a landing-based chance, built in logit:
   - the model's own strike rate for that pitch at that target (location and his command; pitcher-controlled);
   - at HS, a move from the count cell to his normal rate with that kind over Drew's hitter's counts (V1.4 model C, pooled by real HS usage): FB .609 > CH .604 > SL .600 > CB .597;
   - his learned profile (`strike_rate` vs `strike_ref`), when served;
   - today's news (Beta posterior, k = 4), evidence-limited.
2. **What else changes.** A called strike is now the landed strike he didn't swing at, so hitters taking a breaking ball no longer add strikes. Swings, damage on contact and balls in play stay as the solve has them. Balls take the rest.
3. **Targets.** In these counts the targets are the broad zone areas only (rule `zone_hc`: no exact spots, no chase).
4. **The 3-0 lean is gone.** Drew's 3-0 rule now comes from this model, not a separate rule.
5. **Not added: taking the HS swing kind ratio out too.** I tested it. It *helps* breaking balls, because more swings at them means more whiffs. The prompt asks only for the strike-total fix, so I left the ratio in.

**Item 4: exact spots.**
- An exact spot is kept only if it still beats the best broad area containing it **when his command is one grade worse than entered**. One grade is one between-pitcher SD, V1.3's calibration. That loss is "the model's own uncertainty for his command".
- It is measured by refilling the in-zone calls at command − 1. The weight then ramps over one location-humility unit (no cliff).
- **Double-counted miss:** none left. Broad areas are aim-point interpolations and exact spots are single aims, each carrying V1.3's one miss. The margin measures uncertainty *about* the miss size, not the miss again.

**The evidence-step limit (Drew, Dec 2, 18:11)** is now one mechanism for all soft evidence: landed so far, and today's strike rate in the hitter's counts.
- Each pitch's record enters at an effective strike count s0 + λ (strikes − s0), where s0 = his expected strikes on those pitches.
- λ = min(1, 4 × 0.15 × T / d), where d is the largest cost change on any of the pitch's calls from one strike more or less. A cost change d moves a share by at most d / 4T.
- The slope is uniform, so the same limit holds at every step of a ladder. Hard rules read the raw record.

**Two engine fixes found on the way (`solver.py`).** Stage 1's limit rule ("a limited call keeps w × its free share; unlimited calls share the rest") was discontinuous in two places:
- **At w = 1.** Slider at HS 1-2: 30.5% at confidence 0.4999, 46.6% at 0.50.
- **At w → 0.** A call entering with a tiny weight still counted in its pitch's nested-logit value.

Now W (the pitch's limit) multiplies the pitch's share, and u (the target's own limit) weights the target inside the pitch's logit. Every weight is continuous. One side effect: a pitch-level ramp (the confidence band) can be steep near its bottom (P3, below).

## Scoreboard (`results/scoreboard_v14core2.json`, `props_v14core2.json`)

| Gate | V1.3 baseline | Stage 1 | **Stage 2** |
|---|---|---|---|
| G1 hard checks | FAIL (hit hard once) | all pass | **all pass** |
| G1 graded rows | 96/98 | 72/98 | **70/98** (hard rows with a Not share: A3, A4, C6, all 2-2 chase) |
| P1 landing order | dip 2.6 | FAIL, dip 3.9 | **pass**, worst dip 0.7 (30 ladders; 3-0 added) |
| P2 one tap | 121 over | pass, worst 10.8 | **pass**, worst 11.5 |
| P3 cliffs | 23, worst 50 | 2 (score), plus P7's | **FAIL: 3**, worst 22.9 (below) |
| P4 hard rules | pass | pass | **pass** (2-2 chase max 0.19%, soft) |
| P5 well-formed | pass | pass | **pass** |
| P6 ranked list | — | pass | **pass**, 18/18 |
| P7 evidence step | — | 12 over, worst 23 | **pass**, 150 steps, worst soft move 14.4 |
| G2 / G3 / G4 / G5 | pending | pending | pending (G5 needs the JS twin, stage 3) |
| G6 engineering | pass | pass with `PYTHONUTF8` | **pass**, and `fast.py` passes without it |

**P7, how it's measured now:** each ladder step is split in two.
- **The soft move:** hard rules held at the previous record (`opts.rule_landing`). This must be ≤ 15 points.
- **The hard-rule move:** reported only. 60 steps have one, the biggest 45.8 points at HS 0-0 (two-pitch HS arsenal, curveball 2 → 3 of 9, where the not-landing block lifts). That is Drew's "hard and fast".

**P3, the three cliffs left:**
1. **Score +1 run late at HS 3-1:** 22.9 (four-pitch) and 22.3 (three-pitch), limit 20. Same as stage 1, so **item 1 did not remove it**.
   - Pitch shares move at most 6 points from +1 to +2 runs (fastball 34–35% throughout).
   - The move is in *which broad area* inside each pitch. The win objective shrinks the cost gaps between areas, and the target-level humility is T / 3, so the split shifts.
   - Not a hitter's-count issue. Two-level humility is my stage 1 engineering call, so this goes to Drew with item 6 of "Needs Drew".
2. **Confidence +0.02 at HS 1-2:** 21.7, two-pitch HS arsenal, curveball confidence 0.40 → 0.42.
   - That is the bottom of V1.3's confidence band (a 0.10-wide linear ramp, a hard rule), where the weight goes 0 → 0.2.
   - With the continuous solver, a pitch the model likes a lot climbs fast off zero.
   - Stage 1's rule had the same jump at the top of the band instead (23 points; fixed above).

## Item 1: hitter's counts

**Intent check** (`results/hc.json`). The sweep: 10 arsenals × 5 levels × 2-0 / 3-0 / 3-1 × both sides × 3 days, 290 states per day. The days:
- **typical:** no record;
- **slider day:** slider (else curve) 8 of 9, fastball 4 of 9;
- **fb_off:** fastball 3 of 9.

| | Top call = the pitch most likely to land today | Typical day: top call = his most consistent strike pitch |
|---|---|---|
| HS | typical 53/60, slider day 54/54, fb_off 57/60 | 53/60 |
| College D1–D3 | typical 180/180, slider day 142/162, fb_off 151/180 | 180/180 |
| MLB | typical 59/60, slider day 48/54, fb_off 42/60 | 59/60 |

**Where the solve disagrees.** 95 of 870 states disagree. Every one, with its cost split, is in `hc.json → disagreements`.
- **They are near-ties.** The median gap in strike chance is 0.7 points, the largest 6.5.
- **The reasons:**
  - 45: a close mix that the hitter's response evens out;
  - 33: the top pitch gives up less on contact than it loses in strikes (damage on contact, as the ruling allows);
  - 17: the hitter is leaning toward the strike-best pitch.
- **On typical days (8 states), the top call isn't his most consistent strike pitch:**
  - 7 at HS: the three-pitch, two-pitch and FB/SL arsenals at 2-0 / 3-0, and cutter vs fastball at 2-0. Strike chances there are within 1 point, and the three-pitch slider at 77 mph lands slightly more by V1.4's HS velocity coefficients.
  - 1 at MLB: dead-zone arsenal at 2-0, where the sinker lands 1.5 points more than the four-seamer.
- **On fb_off days at MLB / college,** the top call is often the changeup when the slider lands 0.1–0.4 points more. These are ties.

**Fastball share, typical days vs real usage** (college vs Single-A):

| Level | 2-0 | 3-0 | 3-1 |
|---|---|---|---|
| HS | .53 / .87 ⚑ (stage 1 .61) | .56 / .92 ⚑ (stage 1 1.00, forced) | **.50 / .90 ⚑ (stage 1 .42)** |
| D1 | .79 / .80 | .84 / .94 | .82 / .85 |
| D2 | .79 / .80 | .83 / .94 | .81 / .85 |
| D3 | .80 / .80 | .83 / .94 | .82 / .85 |
| MLB | .71 / .72 | .82 / .95 | .79 / .78 |

**Fastball share on the slider day** (slider 8 of 9, fastball 4 of 9):

| Level | 2-0 | 3-0 | 3-1 |
|---|---|---|---|
| HS | .11 | .14 | .10 |
| D1 | .43 | .45 | .53 |
| D2 | .42 | .44 | .51 |
| D3 | .44 | .43 | .53 |
| MLB | .29 | .40 | .44 |

**What this means:**
- **The fastball leads by little.** On typical days it is the top pitch, but by small strike-chance margins: HS 3-1 FB .623 vs SL .607 / CB .601 / CH .588 at the zone (four-pitch). The humility (V1.3's 0.010 × run scale, stated prior) and the hitter's mixing keep the share at about 50% at HS.
- **The 3-0 lean is gone.** 3-0 at every level is now 82–84% (college / MLB) instead of stage 1's forced 100%. HS is 56%.
- **The fit's selection effect is out of the strike.** That is what lifted HS 3-1 from 42% to 50%. The rest of the gap is humility, plus the damage edge that breaking balls still have on contact.
- **3-2 (item 1.4)** runs the normal solve (strike plus putaway, not landing still hard). Fastball share: MLB .42 vs .62 real; college .37–.39 vs .67; HS .18 vs .81. All flagged. It is the same pattern as the two-strike gap below.

## Item 2: not landing (`results/not_landing.json`)

| Row | Count | Pitch, record | Sure it isn't landing | Weight removed | Share | Call |
|---|---|---|---|---|---|---|
| B7 | 2-0 | CH 2 of 8 | 70% | 74% | 1.7% (stage 1: 10%) | FB zone. **Passes now** |
| C7 | 3-2 | CH 2 of 8 | 70% | 74% | 7.5% (stage 1: 10%) | SL zone; fails "CH > 5%" |
| E6 | 3-2 | CB 1 of 6 | 76% | 94% | 5.7% (stage 1: 26%) | SL zone; fails "CB > 5%" by 0.7 points |
| E2 | 2-0 | SL 2 of 9 | 78% | 99% | 0.03% | FB zone; fails on FB 69.5% < 70% (changeup 30%) |

**Ladder** (changeup, three-pitch arsenal, x of 8; D3 2-0 shown, HS and 0-0 / 3-2 in the file):

| Strikes landed | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Sure it isn't landing | 98% | 89% | 70% | 46% | 24% | 9% | 2% | 0% | 0% |
| Changeup share | 0 | 0 | 1.7% | 11.0% | 18.5% | 28.7% | 40.7% | 52.8% | 63.6% |

Monotone. The block is fully on at 0–1 of 8 and fully off from 3 of 8. With k = 4, 2 of 8 sits on the ramp at 70% sure.

## Item 4: exact spots

| | Stage 1 | **Stage 2** |
|---|---|---|
| 98 rows: an exact spot is the pick | 38 | **35** (D3 35 of 92, HS 0 of 6) |
| 98 rows: mean exact share of the mix | 30% | **26%** |
| Property sweep: exact pick | — | **HS 9.1% (41 of 449), D3 19.4% (87 of 449), D1 20% (24 of 120)** |

Exact picks are mostly off-speed down-and-away with two strikes (C2, C10, F2, G1, G3, I2, J7). That is where the one-grade-worse test still holds.

## Item 7: two-strike fastball gap (kept watching, not fixed)

V1.4 fastball share minus real usage, in points:

| Level | 0-2 | 1-2 | 2-2 | 3-2 |
|---|---|---|---|---|
| MLB | −13 | −13 | −14 | −21 |
| D1–D3 | −12 to −14 | −5 to −7 | −12 to −14 | −29 to −30 |
| HS | −25 | −23 | −36 | −63 |

- MLB and college are about the same as stage 1.
- HS is wide in every count. With the hitter's sharpness at the dull end of its prior, the hitter barely leans (it sits ~1/3 on each pitch), so nothing pushes pitchers back to the fastball. This is for G2 / G7.

## The 98 graded rows

**70 pass** (V1.3: 96; stage 1: 72). Stage 1 → stage 2 moved 6 rows:

| Row | Stage 1 → 2 | Why |
|---|---|---|
| A1 (3-0) | pass → **fail** (FB 67% < 70%) | The 3-0 lean (a separate hard rule) is gone, per ruling 1. FB is top, at 67%. |
| B7 (2-0, CH 2 of 8) | fail → **pass** | Not landing is hard: CH 10% → 1.7%. |
| D3 (1-1, R3, SL 2 of 9) | pass → **fail** (61% < 70%) | Exact-spot margin plus the continuous solver: FB down-away gave way to FB down; the grader counts "down" as arguable. |
| J1 (1-1, R3 after a WP) | pass → **fail** (65% < 70%) | Same: FB down-away (25%) is the pick, but more broad "down". |
| N2f (0-1) | fail → **pass** | Limits are continuous now (sinker down-away keeps its share). |
| P5 (1-2, opposite side) | pass → **fail** (CH down / chase 13.9% < floor 20%) | CH zone took share from CH down after the two-strike clip and the exact margin. |

**Every row that changes vs V1.3** (pass/fail or top pitch, 36 rows; full detail in `results/rows.json`):

| Row | V1.3 → V1.4 | V1.3 mix → V1.4 mix, pick | Reason |
|---|---|---|---|
| A1 | P → F | FB 92 → FB 67, FB zone | 3-0: no separate lean rule; humility spreads the mix (item 1) |
| A2 | P → F | FB 72 → FB 61, FB zone | 3-1: the model, no floor; FB top |
| A3, C6 | P → F | 2-2 | 2-2 chase is soft now (Drew, Dec 2): Not 0.01% / 9.1% |
| A4 | P → F | SL 67 → SL 59 | 2-2 chase soft: Not 0.1% |
| A6 | P → F | FB 72 → CB 58, CB zone | HS 3-1 two-pitch: curve and fastball land within 1 point today. **For Drew** |
| B6, D7, D10, G3, S3n, S9f, S9n, P7 | pass both | top pitch changed | The mix changed, the grade didn't |
| B8 | P → F | FB 100 → FB 68 | HS 0-0, CB 3 of 10: the HS model and no floor; the CB is 65.5% sure not landing, so 53% of its weight is removed (on the ramp) and it keeps 32% |
| C5 | P → F | CB 50 → FB 39 / CB 35 | The location ruling: the row's CB down / chase gets less than V1.3's corner-heavy mix |
| C7, E6 | P → F | | Not landing: 7.5% / 5.7% vs the row's 5% limit (on the ramp, 70% / 76% sure) |
| D2, D9 | P → F | | The location ruling (broad areas by default): the row's specific spots get less; the world model alone decides here (no other term moved the call) |
| D3, J1 | P → F | | Exact-margin change (above) |
| D6 | F → F | | Unchanged fail |
| E2 | P → F | FB 72 → FB 70 | 69.5% < 70%: SL blocked, CH takes 30% |
| F5 | P → F | | "Fouled back" is Group 3 now (Drew, Dec 2): CH down-away 18.5% |
| F6, H4 | P → F | FB 67 / 64 → FB 42 | Read sizes: V1.3's late-fastball and crowding credits were sized on these rows; V1.4 uses the small measured late-fastball effect and a Group 2 crowding nudge, so the reads barely move the call |
| F7 | P → F | SL 47 → FB 41 | Out front on off-speed is a 0.15 Group 2 nudge, capped |
| H3 | P → F | | The location ruling: FB away gets broad-area share; the hard-side term is small here |
| I2, J7 | P → F | CH 54 / 70 → SL / CH split | Plus-pitch reads are Group 2 (≤ 1.5×); the row asks CH down-away |
| I4 | P → F | | Mashed is Group 2 now (Drew, Dec 2): FB middle 30.5% |
| S1f, S6f, S7f | P → F | | The setup floors leaned on V1.3's flat setup credits; setups are small Group 2 terms now |
| P5 | P → F | | Above |

**Regrade list for Drew.** These rows test rules he changed on Dec 2, or ask for an exact corner:

| Row | What the row expects | V1.4 now | Why |
|---|---|---|---|
| A3 (2-2, loaded, 2 out) | zone only, no chase | SL down 40%; chase 0.01% | 2-2 chase is soft; at 2 outs, bases loaded, a ball costs a run, so chase is nearly 0 anyway |
| A4 (2-2, SL 8 of 10) | FB / SL zone, no chase | SL zone 32%; chase 0.1% | 2-2 chase soft |
| C6 (2-2, R2, 2 out) | zone only, no chase | SL down-away 45%; chase 9.1% | 2-2 chase soft; the measured 2-2 gap (L9) is in |
| F5 (0-1, CH down-away fouled back) | not CH down-away | CH down-away 18.5% | "Fouled back" is Group 3 (dropped) |
| I4 (0-0, FB middle hit hard twice) | FB corners / OS zone, not FB middle | FB zone 17%; FB middle 30.5% | Mashed is a Group 2 nudge (≤ 1.5×) |
| A1 (3-0) | FB zone ≥ 70% | FB 67% | No separate 3-0 rule (ruling 1) |
| A2 (3-1, R1) | FB zone ≥ 70% | FB 61% | The model in hitter's counts |
| A6 (HS 3-1, FB / CB) | FB zone ≥ 70% | CB 58%, FB 42% | HS FB and CB land within 1 point at 3-1 (.62 vs .63 cell; .609 vs .597 pooled) |
| C7 / E6 (3-2, not landing) | that pitch ≤ 5% | 7.5% / 5.7% | 70% / 76% sure, on the 50 → 80% ramp |
| E2 (2-0, SL 2 of 9) | FB zone ≥ 70% | FB 69.5%, SL 0.03% | SL blocked; CH 30% |
| B2 (0-0, FB cmd 2 / SL cmd 4) | corners for FB / SL, or middle | SL down 21% (passes) | Exact margin |
| C2, C10, F2, G1, G3 (two strikes) | named corners or chase | exact down-away picks (passes) | Off-speed down-away still clears the one-grade-worse test |
| C4 (1-2, R3) | FB away / up-in / chase, CH down, SL zone | FB chase down 32% (passes) | |
| D3, J1 (1-1, R3) | FB corners | FB down / FB down-away (fail, 61% / 65%) | The margin moves share from the corner to the broad "down" area |
| E8, I1 | FB corners or others | broad picks (passes) | |
| I2, J7 (1-2, plus CH) | CH down-away / chase | SL down-away picks (fail) | Plus-pitch reads are Group 2 |

## Python speed (`results/bench_py.json`)

Serial, one thread, cold every call, worst of 6 counts × 3 repeats:

| Pitches | Stage 1 | **Stage 2** |
|---|---|---|
| 4 | 285 ms | **288 ms** |
| 6 | 344 ms | **495 ms** |
| 8 | 463 ms | **707 ms** (fill 454, solve 128) |

- **The cost is the exact-spot margin:** a second in-zone fill at command − 1 in every count except the hitter's counts.
- **For the JS twin (G5, 200 ms):** that refill is the first thing to make cheap. It only needs the 6 in-zone grid aims and could be shared across counts.

## Needs Drew
1. **HS hitter's counts:** fastball 50–56% vs 87–92% real. FB is the top call in 53 of 60 typical-day states, but by about 1–2 strike-chance points.
   - The remaining gap is humility (a stated prior) plus the breaking ball's damage edge on contact.
   - Options: accept; wait for G3 / G7 to set humility; or revisit the HS kind fit.
2. **3-0 without the separate lean:** 82–84% fastballs at college / MLB vs 94–95% real, and 56% at HS. Your "below ~80% at 3-0" check is met everywhere but HS.
3. **Regrade the list above.** A1 / A2 / A6 and C7 / E6 are new on it.
4. **P3:**
   - the HS 3-1 score cliff (target split under the win objective);
   - the bottom of the confidence band (V1.3's 0.10 linear ramp, a hard rule).
   Widen the band, accept, or change two-level humility?
5. **Two-strike gap** (item 7), worst at HS 3-2 (18% vs 81%).
6. **Humility and sharpness** are still stated priors. Most of what is above rests on them.

**Rerun:**
```
set PITCHIQ_DATA=C:\dev\pitchiq-data-final
set PYTHONUTF8=1
python v14/gates.py --engine v14 --label v14core2
python v14/core/check.py rows | hc | nl | usage | bench
```
