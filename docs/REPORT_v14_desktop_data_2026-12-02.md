# V1.4 desktop data work: report (Dec 2)

Prompt: `docs/PROMPT_v14_desktop_data_v2_2026-12-02.md`. Branch `feat/v14-partner`. Data root `C:\dev\pitchiq-data-final`;
every output is under `fits/v14/`, manifests are in `fits_manifests/v14/`. No 2026 row was read: `hitter_data/guard_2026.py`
is called on every load, and `tests_guard_2026.py` passes. Nothing touched production, main or the shipped tables.

## The stop (B1, step 5)

**The prompt's stop rule fired.** With the pitcher controlled and the "landed so far today" term in, off-speed is still
less ball-prone than the fastball at 3-0 for curveballs and sliders. It is not true for change-ups. As the prompt says,
I stopped there:
- B5 was halted before it finished; no results were written.
- B6, B3 and B7 were written but not run.
- B2, B4 and the baseline sims (the same parallel step as B1) finished.

**What the data shows, HS 3-0, ball rate (6-way "ball", HBP excluded):**

| kind | pitches | raw | no pitcher control (A) | + pitcher and batter (B) | + landed today, velocity today (C) |
|---|---|---|---|---|---|
| Fastball | 65,550 | 0.438 | 0.437 | 0.423 | **0.412** |
| Curveball | 2,526 | 0.407 | 0.378 | 0.347 | **0.340** |
| Slider | 1,316 | 0.400 | 0.384 | 0.366 | **0.360** |
| Change-up | 1,556 | 0.428 | 0.392 | 0.427 | **0.423** |

- **Pitcher control doesn't remove the gap; it widens it** for the curveball (raw −3.1 points → −7.2 in C).
- **Within the same pitcher** (pitchers who threw both at 3-0, pitcher bootstrap):
  - curveball −4.8 points vs his fastball (SE 1.3);
  - slider −4.0 (SE 1.8);
  - change-up −0.7 (SE 1.7).
- **At 3-1** it is smaller: curveball −1.8 (0.8), slider −1.6 (1.0).
- **At 2-0 it reverses:** off-speed is *more* ball-prone than the fastball (+3.5 to +5.8 points, within pitcher).
- **How rare these pitches are:** HS pitchers throw 92% fastballs at 3-0. So these are rare, chosen pitches, and some
  same-day selection the model can't see may remain. The 3-0 curve is likely the "get-me-over" pitch thrown into a
  hitter who takes 87–89% of the time, with an umpire whose 3-0 zone is generous.
- **Not forced:** these are the numbers, and Drew decides.

**Why it matters:** with these numbers, the rebuilt HS model will allow, and sometimes favour, a curveball at 3-0. That
is "the ranked list" (Drew's P6), but it runs against the old HS rule (72% fastball). It's Drew's call whether the
data's 3-0 curveball is trusted.

## B0: data and the effect × level table

`docs/TABLE_v14_effects_by_level.md` (committed b1dfe0e).

| Level | What it has |
|---|---|
| **MLB** (Statcast) | Everything except aim. Bat tracking 2024–25; batter position 2025. Retrosheet labels each wild pitch / passed ball by pitch. |
| **AAA and Single-A** (Statcast) | Location, movement, velocity, type; no bat tracking. Single-A covers about a third of the schedule. |
| **College** | Ball / strike / foul / in-play by count on lettered PAs (D1 47%, D2 30%, D3 10%). No type, velocity or location. Pitchers and batters are names. Starting catcher only. |
| **HS** | Type 98%, velocity 94%, order, count, hands, pitcher and batter ids. **No location, no catcher.** |

**What the data rules out:**
- **Never measurable below MLB / MiLB:** tunneling, eye level, crossover, miss spread, riding fastball up, ground balls by
  location. These are borrowed.
- **Not identifiable at college and HS:** crowding, swing path, chase zones. These become bounded rules (≤ 2×).
- **Wild-pitch height:** not identifiable at college or HS.

## B1: HS outcome model (pitcher-controlled)

**Data:** 3.58 M pitches (2022–25), 38,029 pitchers, 53,156 batters.

**The model:** the engine's sequential stack, five GLMM nodes:
- count, kind, shrunk count × kind;
- velocity, relative and absolute;
- context;
- pitcher intercept, pitcher × off-speed slope and batter intercept;
- in model C, "landed so far today" and velocity today.

**Log loss on 2025 held out** (fit 2022–24; 815,375 pitches, 3,897 games, game-clustered B = 1000; 5-way per pitch):

| Comparison | Difference (SE) |
|---|---|
| C − shipped V1.3 HS table | **−0.0160 (0.0003)** |
| B − shipped | −0.0143 (0.0003) |
| A (no pitcher control) − shipped | −0.0130 (0.0002) |
| C − A | −0.0031 (0.0001) |

**Leave-one-season-out:**
- C − A = −0.0035 / −0.0046 / −0.0043 / −0.0031 (2022 / 23 / 24 / 25);
- pooled −0.0039, season- and game-clustered SE 0.0003.

**Landed so far today** (3 of 3 vs 0 of 3 earlier with this kind, average pitcher):
- P(ball) drops 5–8 points in the hitter's counts, for every kind, SE ≤ 0.003. At 3-0 the fastball drops 0.440 → 0.389.
- This is Drew's "what's working today", measured.
- It works through more swings (+0.19 logit per unit) and more called strikes (+0.09).

**Other headline numbers:**
- **Swing rate at 3-0 (model C):** FB .128, CB .150, SL .136, CH .138.
- **0-2 slider / fastball whiff ratio:** raw 1.41, after control 1.34.
- **Velocity today vs his norm:** with each pitch's own relative velocity already in the model, a pitcher whose fastball
  is down 3+ mph today gets *more* called strikes (+0.14 logit) and more whiffs per swing (+0.12). It's the opposite of
  the raw split.
  - It is collinear with the pitch's own velocity term, so read it as "today's level beyond this pitch's speed".
  - It needs a look before anyone relies on it.

**Output:** `fits/v14/hs_outcome_v14.json`:
- P6 by count × kind at the average pitcher;
- kind multipliers in the engine's stack form;
- all coefficients;
- the random-effect SDs.

The per-pitcher / per-batter effects are in `fits/v14/b1/`.

## B2: college (count level, pitcher + batter effects)

**2025 held out, minus V1.3's shipped college tables** (5-way per pitch, game-clustered B = 1000):

| Level | Difference (SE) |
|---|---|
| D1 | −0.0032 (0.0001) |
| D2 | −0.0037 (0.0002) |
| D3 | −0.0039 (0.0003) |

**Where the gain comes from:** almost all of it is pitcher and batter control. Without them, the gain is only −0.0003 to
−0.0005.

**Shipped vs pitcher-controlled table, cells differing by more than 2 SE:** D1 35, D2 37, D3 21 (of 48 rates). The SEs
are tiny, so all of these are within 2 points (largest 1.9). The biggest:
- swing at 3-1 / 2-1 / 3-2 / 2-0 is 1–2 points higher at the average pitcher;
- swing at 0-2 is 1 point lower.

**Output:** `fits/v14/college_outcome_v14.json`.

## B4: real usage

`fits/v14/usage_by_count_v14.json`.

**Fastball share at 2-0 / 3-0 / 3-1:**

| Level | 2-0 | 3-0 | 3-1 |
|---|---|---|---|
| MLB | .72 | .95 | .78 |
| AAA | .74 | .95 | .80 |
| A | .80 | .94 | .85 |
| HS | .87 | .92 | .90 |

**Ranked-list check (HS):** when the best non-fastball has landed clearly better than the fastball so far today, the
non-fastball share in the hitter's count goes up:

| Count | Raw (SE) | Within pitcher (SE) |
|---|---|---|
| 2-0 | +6.8 points (0.3) | +4.4 (0.4) |
| 3-0 | +2.3 (0.4) | +2.1 (0.6) |
| 3-1 | +6.3 (0.4) | +4.2 (0.5) |
| 2-1 | +10.5 | +7.6 |

So real HS pitchers already lean on today's best strike pitch a little. That is P6's direction.

## B5–B7: not run (stop)

- **B5:** the pre-registration is committed (9189887) **before** any test was fit. The test code is `hitter_data/v14_prereg.py`.
- **B6, B3, B7:** the code is ready:
  - B6: `v14_sharpness.py`;
  - B3: `v14_wp.py`;
  - B7: `v14_cross_level.py` and `v14_miss_spread.py`.

  Each was smoke-tested on a slice, but none was run in full because of the stop.

**Smoke-test numbers from B3 (not final, not reported as results):**
- the Retrosheet ↔ Statcast match for MLB 2024: 2,358 of 2,429 games;
- college catcher spread on passed balls: about ×3–4 between a +1 SD and a −1 SD catcher;
- HS: the PA's curveball / slider share raises the chance of a wild pitch / passed ball, height not identifiable.

**To resume after Drew's ruling:**

```
python -m hitter_data.v14_prereg
python -m hitter_data.v14_sharpness
python -m hitter_data.v14_wp
python -m hitter_data.v14_cross_level
python -m hitter_data.v14_miss_spread
```

Run each with `PITCHIQ_DATA=C:/dev/pitchiq-data-final`.

## Baseline: V1.3 ruling-17 sims on f799d0a

This reran the same jobs, sizes and seeds as `EDGE_v13_SIMS_final.md`, against the f799d0a snapshot. Full tables:
`docs/EDGE_v13_SIMS_f799d0a.md`.

| engine − reference (paired) | MLB | D1 | D2 | D3 | HS |
|---|---|---|---|---|---|
| K | −2.0 ± 0.4 | −0.2 ± 0.4 | +1.0 ± 0.4 | +0.5 ± 0.4 | +5.1 ± 0.3 |
| BB | +2.8 ± 0.3 | +2.8 ± 0.3 | +2.9 ± 0.3 | +4.3 ± 0.3 | −0.4 ± 0.2 |
| HBP | +0.5 ± 0.1 | +0.5 ± 0.2 | +0.7 ± 0.2 | +0.4 ± 0.2 | +0.3 ± 0.1 |
| **runs / game** | −0.06 ± 0.18 | −0.23 ± 0.21 | +0.13 ± 0.27 | +0.08 ± 0.30 | **−1.70 ± 0.20** |
| runs test (engine not higher) | pass | pass | higher (0.5 SE) | higher (0.3 SE) | pass |
| K − target (+1.5 flag) | −0.1 | +1.6 flag | +2.7 flag | +1.9 flag | +3.7 flag |

**f799d0a vs the final-archive run** (598c96a; engine-called games paired by seed), runs per game:
- D1 −0.47 ± 0.21;
- HS −0.43 ± 0.18;
- D2 +0.30 ± 0.25;
- D3 +0.17 ± 0.28;
- MLB +0.03 ± 0.18.

**What moved:**
- **D1:** it now passes the runs test; in the final run it was +0.30, "higher".
- **D2 and D3:** they flip to "higher" by point estimate, but by less than 1 SE.
- **HS:** K vs the reference staff falls from +6.4 to +5.1, and BB from +1.2 to −0.4.

## Notes

- **Variance components:** fit by the method of moments on each level's score. The EM fixed point was far too slow for
  thinly informed pitchers.
- **"Shipped V1.3 HS table" in B1** is the as-scored ≤ 2024 copy: the p13 core engine table without the kind stack,
  times plan v5 variant (b)'s kind × velocity stack. That is the 1.3.4 / 1.3.5 HS table.
