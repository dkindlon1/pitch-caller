# V1.4 desktop data work: report (Dec 2)

Prompt: `docs/PROMPT_v14_desktop_data_v2_2026-12-02.md`. Branch `feat/v14-partner`. Data root `C:\dev\pitchiq-data-final`;
every output is under `fits/v14/`, manifests are in `fits_manifests/v14/`. No 2026 row was read: `hitter_data/guard_2026.py`
is called on every load, and `tests_guard_2026.py` passes. Nothing touched production, main or the shipped tables.

## The B1 stop, and Drew's ruling

**The stop rule fired.** In B1, even with the pitcher controlled and "landed so far today" in the model, curveballs and
sliders were less ball-prone than fastballs at 3-0. I stopped; Drew ruled (Dec 2, recorded in `docs/DECISIONS_v14.md`):
- **The HS model may favour a curveball or slider at 3-0**, but only when that day's evidence clearly shows the pitch
  landing for strikes better than the fastball.
- **The fit stays as it is.** The limit lives in the engine:
  - the lean scales with how sure we are that today's strike rate beats the fastball's: none at 50%, full at 80%+, smooth
    in between;
  - plus the adaptive hitter, and the 15-point band against real usage (below about 80% fastballs at 3-0 is flagged).
- **Velocity today is out of the HS model.** It's an open question (see B1).

Then B1 was refit to that ruling, and B5, B6, B3 and B7 ran in full.

**HS 3-0 ball rate (6-way "ball", HBP excluded), final model:**

| Kind | Pitches | Raw | No pitcher control (A) | + pitcher and batter (B) | + landed today (C, final) |
|---|---|---|---|---|---|
| Fastball | 65,550 | .438 | .437 | .423 | **.410** |
| Curveball | 2,526 | .407 | .378 | .347 | **.341** |
| Slider | 1,316 | .400 | .384 | .366 | **.360** |
| Change-up | 1,556 | .428 | .392 | .427 | **.423** |

- **Within the same pitcher at 3-0** (pitcher bootstrap): curveball −4.8 points vs his fastball (SE 1.3), slider −4.0
  (SE 1.8), change-up −0.7 (SE 1.7).
- **At 3-1** the gap is smaller (curveball −1.8, SE 0.8). **At 2-0 it reverses:** off-speed is a ball 3.5–5.8 points
  more often.
- HS pitchers throw 92% fastballs at 3-0, so these are rare, chosen pitches. Same-day selection the model can't see may
  remain. That is why the ruling puts the limit on today's evidence.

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

## B1: HS outcome model (pitcher-controlled), final per Drew's ruling

**Data:** 3.58 M pitches (2022–25), 38,029 pitchers, 53,156 batters.

**The model:** the engine's sequential stack, five GLMM nodes (swing; whiff | swing; foul | contact; called strike |
take; HBP):
- count, kind, shrunk count × kind;
- velocity, relative to his own mean and absolute;
- context (outs × bases, platoon, late);
- pitcher intercept, pitcher × off-speed slope, batter intercept;
- in model C, "landed so far today", with **one slope per kind × count group** (early / hitter's / 3-0 / two strikes).

Velocity today is no longer in it.

**Log loss on 2025 held out** (fit 2022–24; 815,375 pitches, 3,897 games, game-clustered B = 1000; 5-way per pitch):

| Comparison | Difference (SE) |
|---|---|
| C (final) − shipped V1.3 HS table | **−0.0158 (0.0003)** |
| B − shipped | −0.0143 (0.0003) |
| A (no pitcher control) − shipped | −0.0130 (0.0002) |

**Leave-one-season-out, C − A:** −0.0031 / −0.0043 / −0.0041 / −0.0028 (2022 / 23 / 24 / 25); pooled −0.0036,
season- and game-clustered SE 0.0003.

**Landed so far today, by count × kind.** P(ball) at the average pitcher after 3 of 3 vs 0 of 3 earlier today with that
kind (SE from the slopes' covariance):

| Count | Fastball | Curveball | Slider | Change-up |
|---|---|---|---|---|
| 2-0 | −8.7 (0.3) | −6.7 (1.0) | −9.0 (1.6) | −1.7 (1.7) |
| 3-0 | −6.7 (0.6) | **−7.0 (3.3)** | **−0.5 (5.1)** | **−0.7 (4.8)** |
| 3-1 | −9.1 (0.3) | −6.1 (0.9) | −8.5 (1.5) | −1.8 (1.6) |

- In the counts with volume it is clear, 6–9 points for fastballs, curveballs and sliders. That is Drew's "what's
  working today", measured.
- **At 3-0 it is thin for off-speed:** the curveball is −7.0 ± 3.3; the slider and change-up can't be told from zero
  (SE about 5 points). There are only 1,300–2,500 such pitches in four seasons.
- **For the engine:** the 3-0 slopes are too noisy to use alone. The "how sure" probability should come from today's
  strike-rate posterior (k = 4 pseudo-pitches at the level's kind rate, below). Whether to pool the 3-0 slope with the
  hitter's-count slope is the cloud session's call; both slopes and their covariance are exported.

**Engine-readable export:** `fits/v14/hs_outcome_v14.json` → `landed_so_far_engine`:
- the covariate's definition: x = logit((s + 4 m) / (n + 4)) − logit(m), where s / n are today's strikes / pitches with
  that kind and m is the level's strike rate for the kind (FB .589, CB .533, SL .555, CH .539);
- per node, the slopes by kind × count group, with game-clustered SEs and full covariance;
- every count × kind's P(ball) and P(strike) with no history today, 3 of 3 and 0 of 3, and their differences with SEs.

**Other headline numbers:**
- **Swing rate at 3-0 (C):** FB .125, CB .140, SL .131, CH .131.
- **0-2 slider / fastball whiff ratio:** raw 1.41, after control 1.31.

**Velocity today: open question (out of the model, Drew).** In the first run, with each pitch's own relative velocity in
the model, a fastball down 3+ mph today came with *more* called strikes (+0.14 logit) and more whiffs per swing (+0.12).
That's the reverse of the raw split, and the term overlaps with the pitch's own speed. The first run is archived in
`fits/v14/b1/hs_outcome_v14_run1_with_vday.json`.

**Other outputs:** P6 by count × kind at the average pitcher, kind multipliers in the engine's stack form, all
coefficients and the random-effect SDs, in the same file. The per-pitcher and per-batter effects are in `fits/v14/b1/`.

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

## B5: pre-registered tests

**How they ran:** exactly as committed in 9189887 before any test was fit; no change to the pre-registration.
- Fit on ≤ 2024, confirm on 2025.
- Benjamini–Hochberg at q = 0.10 over all 65 test × level cells.
- Confirmed = it passes BH on the fit seasons, and the 2025 estimate has the same sign with a 95% CI excluding 0.

**36 of 65 confirmed.** Full table: `fits/v14/prereg_results_v14.md` / `.json`. Effects are log-odds unless stated.

| Idea | MLB | AAA | A | HS | D1 / D2 / D3 | Plain reading |
|---|---|---|---|---|---|---|
| S1 Doubling up (whiff / swing) | **+.12 ✓** | **+.10 ✓** | **+.13 ✓** | **+.04 ✓** | — | The same pitch twice gets *more* whiffs. V1.3's repetition penalty points the wrong way. |
| S2 Fastball after fastball vs after off-speed (whiff / swing) | **+.08 ✓** | **+.06 ✓** | **+.07 ✓** | **+.07 ✓** | — | A second fastball in a row gets more whiffs, at every level. |
| S3 Crossover (hard contact) | +.02 | +.05 | +.06 | — | — | Not confirmed anywhere (thin: ~3k balls in play). |
| S4 Pitching backward (strike rate, breaking vs FB at 0-0, 2-0, 2-1, 3-1) | **−.13 ✓** | **−.16 ✓** | **−.23 ✓** | **−.24 ✓** | — | Pooled over those four counts, breaking balls land for strikes *less* often than fastballs after pitcher control. This doesn't contradict the 3-0 finding, which is one count. |
| S5 / L1 Late on the fastball: soft vs hard (whiff / swing) | **−.03 ✓** | +.01 | −.10 (not in 2025) | **−.13 ✓** | — | After the "late" proxy, going soft gets *fewer* extra whiffs than staying hard (MLB, HS). It favours "keep throwing it". |
| S6 Tunnel to his fastball (whiff / swing, per SD) | +.02 (not in 2025) | **+.03 ✓** | **+.02 ✓** | — | — | A tighter release tunnel helps a little (MiLB). |
| S7 Third time through × top hitters | −.02 (not in 2025) | 0 | +.03 | +.03 | not confirmed | Not confirmed anywhere. |
| S8 Count path (3-2 via 0-2 vs via 3-0, swing) | **+.09 ✓** | +.04 | −.03 | **−.13 ✓** | 0 | MLB hitters who started 0-2 swing more at 3-2. HS hitters do the *opposite*. College: nothing. |
| S9 Front / back door (called strike) | **+.50 ✓** | **+.17 ✓** | **+.20 ✓** | — | — | Breaking balls that come back over the edge steal called strikes. Large. |
| L2 Hit hard to one side → go to the other side (hard contact) | **−.05 ✓** | **−.05 ✓** | **−.06 ✓** | — | — | Pitching away from the side he just hit hard does lower hard contact. |
| L3 Went back after a whiff (whiff / swing) | **+.55 ✓** | **+.58 ✓** | **+.63 ✓** | **+.35 ✓** | — | Same pitch (and, at Statcast levels, the same height third) after a whiff gets many more whiffs. Part of this is the hitter's own weakness on that pitch. |
| L4 Chase above vs below (correlation across batters) | r = .09 | .13 | .26 | — | — | Positive in the fit seasons, but no 2025 CI excludes 0. Not confirmed. |
| L5 Steal success, off-speed vs fastball | — | — | — | thin | — | The HS log matches no caught-stealing rows, so it can't be tested. |
| L6 0-2 HBP risk | **+.44 ✓** | **+.33 ✓** | +.24 | +.06 | not confirmed | MLB / AAA hit more batters at 0-2. HS, college and Single-A: not confirmed. |
| L7 Runner on 3rd, < 2 outs: K / popup vs GB out (runs after) | **−.20 ✓** | — | — | **−.31 ✓** | **D1 −.05 ✓**; D2 / D3 not confirmed | A strikeout or popup saves 0.2–0.3 runs over a ground-ball out at MLB / HS. This backs Drew's ruling removing the R3 ground-ball credit. |
| L9 2-2: out of zone vs in zone (run value, batting side) | **+.027 ✓** | **+.043 ✓** | **+.056 ✓** | — | — | A pitch out of the zone at 2-2 costs the pitcher 0.03–0.06 runs on average vs one in the zone. Attack beats chase at 2-2, more so the lower the level. |

(✓ = confirmed. "Not in 2025" = passed BH on the fit seasons but the 2025 CI includes 0.)

## B6: hitter guessing sharpness: not identified

The question: do hitters punish a pitcher's count tendencies? The design asked whether a pitcher's off-speed whiffs go
up (and his fastball whiffs down) when he is more fastball-heavy than his level at that count. Pitcher random intercepts
and off-speed slopes were in.

| Level | Main estimate (logit per +1.0 of fastball tendency) | Range over the 4 specs | Previous-season mix spec |
|---|---|---|---|
| MLB | −0.31 [−0.36, −0.26] | −0.85 to +0.05 | +0.05 (SE 0.03) |
| AAA | −0.60 [−0.67, −0.54] | −1.06 to −0.47 | −0.47 (0.05) |
| Single-A | −0.74 [−0.85, −0.63] | −1.00 to −0.63 | −0.63 (0.11) |
| HS | −0.76 [−1.03, −0.49] | −1.23 to −0.41 | −0.41 (0.17) |

**Plain reading:**
- The sign is the reverse of "hitters guess". It moves toward zero as pitcher control gets stronger:
  - no pitcher effects: most negative;
  - with them: less negative;
  - with last season's mix: about zero at MLB.
- That's the fingerprint of **pitcher selection** (pitchers throw more fastballs in the counts where their off-speed is
  weak), not of hitters reading tendencies.
- **This data can't pin the sharpness number.** The engine should keep it as a stated prior, and set it from G2 / G7
  and real usage (B4), as the proposal's risk section allows.
- College is borrowed (no pitch types).

`fits/v14/hitter_sharpness_v14.json`.

## B3: wild pitches and passed balls by height × catcher

**MLB (Retrosheet labels matched to Statcast):**
- 11,689 of 12,148 games matched (2021–25);
- 8,824 wild pitches / passed balls;
- 1.18 M pitches with a runner on.

**Rate per 1,000 pitches with a runner on (SE):**

| Height | FB | CB | SL | CH |
|---|---|---|---|---|
| In the dirt (≥ 1 ft below the zone) | 81 (3) | 85 (2) | 75 (2) | 84 (2) |
| 0.5–1 ft below | 16 (1) | 12 (1) | 12 (1) | 6 (0.5) |
| Just below | 4.7 | 1.6 | 2.7 | 1.6 |
| Lower half of the zone | 1.4 | 0.7 | 1.1 | 0.6 |
| Upper half | 0.8 | 0.4 | 0.7 | 1.1 |
| Above the zone | 4.6 | 7.2 | 9.2 | 9.8 |

- **Height is the whole story:** a pitch in the dirt is about 60× likelier to get away than one in the lower zone. It's
  similar for every kind.
- **Catcher matters (MLB):**
  - passed balls: catcher SD 0.35 logit, so a +1 SD catcher vs a −1 SD catcher is ×2.0;
  - wild pitches: ×1.4.
- **AAA / Single-A:** a proxy only (a runner advanced on a non-contact pitch; steals mixed in). Checked at MLB, it catches
  94% of real wild pitches / passed balls, but only 36% of what it flags is one. Its height profile has the same shape
  (dirt 103 / 149 per 1,000).
- **College:** height not identifiable. The catcher is identified through the starting catcher:
  - passed-ball catcher SD 0.54–0.69 (×3–4 between ±1 SD);
  - wild-pitch catcher SD 0.32–0.39.
- **HS:** height and catcher not identifiable. The PA's curveball and slider share raises the chance of a wild pitch /
  passed ball (+0.40 and +0.39 logit per unit share; SE 0.08 and 0.11). That's a kind proxy for height.

`fits/v14/wp_by_height_v14.json`.

## B7: cross-level model and miss spread

**Cross-level** (`fits/v14/cross_level_v14.json`): one Gaussian chain on each node's count shape, MLB → AAA → A → D1 →
D2 → D3 → HS, with the deviation size fit by marginal likelihood. Separate per-level fits are kept as the fallback,
reported in the same form.
- **How much each level borrows** (mean over counts):
  - swing and called strike: ≤ 2% everywhere; each level's own data decides;
  - whiff: 2–16%;
  - foul: 15–57% (most at Single-A and D3);
  - HBP: 6–44%.
- **Deviation between neighbouring levels:** about 0.15 logit for swing and called strike, 0.06 for whiff and 0.015 for
  foul.
- **Plain reading:** the count *shape* of swing and take decisions really differs by level, so it shouldn't be borrowed.
  Foul and HBP shapes are close to shared.

**Miss spread, INFERRED** (`fits/v14/miss_spread_inferred_v14.json`):
- **Method:** a mixture over a fixed grid of likely aims; one SD of the miss per level × kind × command tier (the
  pitcher's zone rate, in thirds); 2023–25.
- **Label: inferred.** No aim data exists, and PitchIQ logs were not used.
- **Results, one SD of the miss in inches (horizontal × vertical):**

| Level | Fastball | Curveball | Slider | Change-up |
|---|---|---|---|---|
| MLB | 7.3–7.7 × 9.2–9.9 | 8.5–8.8 × 10.4–10.5 | 8.4–9.4 × 9.9–10.3 | 7.2–7.4 × 8.9–9.1 |
| AAA | 7.7–8.3 × 10.9–11.9 | 9.1–9.8 × 12.2–12.5 | 8.7–9.6 × 11.5–12.1 | 8.0–8.2 × 10.5–11.0 |
| Single-A | 8.1–9.1 × 11.3–12.4 | 9.5–10.8 × 12.5–12.7 | 9.3–10.2 × 11.8–12.8 | 8.6–9.5 × 10.9–11.6 |

- **Command tiers:** low → high command narrows the spread by only 0.3–1.3 inches, and the pitcher-bootstrap SEs are
  ≤ 0.3 inches.
- **Grid check:** a finer 7 × 7 aim grid gives the same numbers to within 0.1 inch.
- **Plain reading:** the miss grows as the level drops, about +1 inch wide and +2 inches tall from MLB to Single-A. HS
  and college borrow from Single-A, plus more for lower command.
- **Caution:** these are upper-bound-style numbers. Any spread in where pitchers actually aim, beyond the grid, is
  counted as miss.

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

## Post-hoc check: "steal strike one with a breaking ball" at 0-0 alone

**Post-hoc, not pre-registered.** S4 pooled 0-0, 2-0, 2-1 and 3-1. This runs the same method on 0-0 only:
- the outcome is a strike (anything but a ball);
- breaking ball (curve or slider) vs fastball;
- the batter's side, plus a pitcher random intercept;
- standard errors clustered by game;
- fit on ≤ 2024, checked on 2025.

Script: `v14/spike/s4_00.py`. Result: `v14/spike/s4_00_result.json`.

| Level | Fit ≤ 2024 (log-odds, SE) | 2025 (95% CI) | 2025 raw strike rate: FB / breaking | 2025 pitches |
|---|---|---|---|---|
| MLB | −0.13 (0.004) | −0.15 [−0.17, −0.13] | 63.6% / 60.1% | 166k |
| AAA | −0.17 (0.006) | −0.15 [−0.17, −0.13] | 59.9% / 56.4% | 154k |
| Single-A | −0.24 (0.010) | −0.17 [−0.21, −0.13] | 59.0% / 55.1% | 39k |
| HS | −0.25 (0.005) | −0.21 [−0.23, −0.19] | 55.6% / 50.9% | 204k |

**Reading:** at 0-0 alone, a breaking ball lands for a strike less often than a fastball at every level, after pitcher
control. The gap is about 3.5 to 4.7 points. The 2025 CI is below zero at all four levels.

**Drew's rule:** the result is clearly negative, so **"steal strike one with a breaking ball" moves to Group 3.** The
engine still throws a breaking ball at 0-0 wherever its measured outcomes win (whiffs, weak contact). What goes is
the idea that it is a better *strike* pitch.

## Notes

- **Variance components:** fit by the method of moments on each level's score. The EM fixed point was far too slow for
  thinly informed pitchers.
- **B1 rerun (Drew's ruling):** only model C was refit; models A and B are unchanged. Run 1 (with velocity today) is
  archived in `fits/v14/b1/`.
- **B5 L5:** the HS log's steal rows show no caught stealing at all, so it is "too thin" (it stays in the BH family as
  p = 1).
- **"Shipped V1.3 HS table" in B1** is the as-scored ≤ 2024 copy: the p13 core engine table without the kind stack,
  times plan v5 variant (b)'s kind × velocity stack. That is the 1.3.4 / 1.3.5 HS table.
