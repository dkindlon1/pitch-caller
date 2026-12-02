# V1.4 pre-registered tests (amendment 5), Dec 2

**Committed before any B5 test is fit.** The code that runs them is `hitter_data/v14_prereg.py`; it's written after this
file is committed and implements exactly what is written here. If the code has to differ (for example, a field turns
out to be missing), the difference is reported next to the result, never quietly changed.

## Common method (applies to every test)

- **Data and seasons:**
  - Statcast MLB 2021–2025, AAA 2023–2025, Single-A 2021–2025;
  - HS / travel 2022–2025;
  - college D1 / D2 / D3 2021–2025 (lettered PAs).

  These are the V1.4 caches (`hitter_data/v14_cache.py`). 2026 is never read (`guard_2026`).
- **Fit seasons vs confirm season:**
  - **fit** on every season ≤ 2024;
  - **confirm** on 2025 alone, with the same model refit on 2025.
- **Levels:** a test runs only at the levels the effect × level table (`docs/TABLE_v14_effects_by_level.md`) marks M or
  M\* for it.
- **Default model:** a logistic regression of the outcome on:
  - count × pitch-kind cells (count only at college);
  - the test indicator;
  - the listed controls;
  - a pitcher random intercept (Gaussian; variance by moments, as in B1).

  The **effect** is the indicator's log-odds coefficient. Its 95% CI comes from a game-clustered sandwich SE, and the
  p-value is two-sided (normal). Tests with a different measure say so.
- **Pitch kinds:**
  - Statcast: FF / SI / FT / FC / FA = fastball; CU / KC / CS / SV = curveball; SL / ST = slider; CH / FS / FO / SC =
    change-up; the rest = other.
  - HS: Perfect Game's kinds.
- **"Swing"** = swinging strike, foul, foul tip or ball in play. **"Whiff"** = a swinging strike, including a strike-three
  foul tip.
- **False discoveries:** Benjamini–Hochberg at q = 0.10 across **all** tests × levels below (one family), on the fit
  seasons' p-values.
- **Confirmed** means both:
  - it passes BH on the fit seasons;
  - the 2025 estimate has the same sign, with a 95% CI that excludes 0.

  Anything else is "not confirmed". Nothing ships unless it is confirmed.
- **Minimum sample:** a test × level runs only with ≥ 200 events of the outcome in both the fit and confirm data.
  Otherwise it is reported "too thin", and it stays in the BH family as p = 1.
- **Not tested here:** first base open with a weaker hitter on deck (sim only, Drew).

## The tests

### Sequencing ideas (proposal, "New sequencing ideas to test")

| # | Idea | Exact test | Levels | Effect measure | Decision |
|---|---|---|---|---|---|
| S1 | Doubling up | Pitches with a previous pitch in the same PA. Indicator: same kind as the previous pitch. Outcome: whiff given swing. Controls: count × kind cells, previous kind. | MLB, AAA, A, HS | log-odds of the indicator | common rule; positive = doubling up gets more whiffs |
| S2 | Speed-change direction | Fastballs with a previous pitch in the same PA. Indicator: previous pitch was a fastball (fast→fast) vs off-speed (slow→fast). Outcome: whiff given swing. Controls: count cells. | MLB, AAA, A, HS | log-odds | common rule; positive = a second fastball in a row gets more whiffs |
| S3 | Crossover penalty | Off-speed pitches (CB / SL / CH) put in play, whose previous pitch in the PA was a fastball down-away (plate_z < sz_bot + 0.33 × zone height, and plate_x on the batter's far side, > 0.28 ft from the middle). Indicator: the current pitch is up-in (plate_z > zone middle and plate_x on the batter's near side). Outcome: hard contact (launch speed ≥ 95 mph) given ball in play. Controls: count × kind cells. | MLB, AAA, A | log-odds | common rule; positive = the crossover is hit harder (an anti-pattern) |
| S4 | Pitching backward | Pitches at 0-0, 2-0, 2-1, 3-1. Indicator: breaking ball (CB / SL) vs fastball; other kinds excluded. Outcome: not a ball (strike, foul or in play; HBP counts as a ball). Controls: count cells, platoon side. | MLB, AAA, A, HS | log-odds | common rule; positive = the breaking ball lands for a strike at least as often as the fastball after pitcher control |
| S5 | Late on the fastball: keep throwing it or go soft (also logic call L1) | Pitches whose previous pitch in the PA was a fastball the batter swung through or fouled (the "late" proxy). Interaction indicator: late proxy × current pitch is off-speed. Main effects: late proxy, off-speed (in the cells). Outcome: whiff given swing. Controls: count × kind cells. Reference group: pitches whose previous pitch was a fastball taken for a ball or called strike. | MLB, AAA, A, HS | log-odds of the interaction | common rule; positive = going soft after "late" gets more whiffs than staying hard |
| S6 | Arsenal-level tunneling | Sliders and curveballs. Covariate: the distance in inches between this pitch's release point (x, z) and the pitcher's mean fastball release in that game, standardised (per 1 SD); the effect is reported as the negative, so positive = a tighter tunnel helps. Outcome: whiff given swing. Controls: count cells, kind, whether the previous pitch was a fastball. | MLB, AAA, A | log-odds per 1 SD (sign flipped) | common rule |
| S7 | Times through the order as hitter learning | Indicator: 3rd+ time this batter faces this pitcher today × top-third batter (by the batter's whiff given swing that season, best third = fewest whiffs). Main effects: 3rd+ time, top third. Outcome: whiff given swing. Controls: count × kind cells (count at college). | MLB, AAA, A, HS, D1, D2, D3 | log-odds of the interaction | common rule; negative = the best hitters learn more (fewer whiffs the 3rd time) |
| S8 | Count path | Pitches at 3-2. Indicator: the PA passed through 0-2 vs through 3-0 (PAs that passed through neither are excluded). Outcome: swing. Controls: kind cells (none at college). | MLB, AAA, A, HS, D1, D2, D3 | log-odds | common rule; positive = hitters who started 0-2 protect more at 3-2 |
| S9 | Front door / back door | Breaking balls (CB / SL) taken, on the plate's edge band (0.71 ≤ \|plate_x\| ≤ 1.0 ft). Indicator: the pitch's horizontal break moves it toward the plate's middle (it started off the plate and came back) vs away. Outcome: called strike given take. Controls: count cells, platoon side, plate_z band (3). | MLB, AAA, A | log-odds | common rule; positive = the front / back door steals more called strikes |

### New logic calls and open reads (logic review)

| # | Read | Exact test | Levels | Effect measure | Decision |
|---|---|---|---|---|---|
| L1 | Late on the fastball (fastball vs soft) | = S5 (one test, counted once) | | | |
| L2 | Hit hard to one side → go to the other side | PAs where the same batter earlier today hit a ball ≥ 95 mph to the pull side (spray angle > 15° toward pull). Indicator: the pitch is on the plate's half away from that side (outer half for a pull hitter). Outcome: hard contact (≥ 95 mph) given ball in play. Controls: count × kind cells, the plate half alone (main effect from all PAs), and the "hit hard earlier" flag. The effect is the interaction (hit hard earlier × away half). | MLB, AAA, A | log-odds of the interaction | common rule; negative = going to the other side after a hard pull reduces hard contact |
| L3 | Went back (got a whiff there → go back) | Pitches whose previous pitch in the PA was a whiff. Indicator: same kind as that whiff (and, at Statcast levels, same zone third vertically: low / middle / high). Outcome: whiff given swing. Controls: count × kind cells. | MLB, AAA, A, HS | log-odds | common rule |
| L4 | Hitter chase zones | Batters with ≥ 100 out-of-zone pitches above and ≥ 100 below the zone in the season. Measure: the correlation across batters between the chase rate above the zone and the chase rate below it. | MLB, AAA, A | Pearson r (Fisher z CI) | BH on the Fisher-z p-value; confirmed if 2025's r has the same sign with a CI excluding 0 |
| L5 | Steal threat: pitch type | HS only (MLB / MiLB pitch rows don't carry steals). Stolen-base and caught-stealing rows in the HS pitch log; the pitch kind of the pitch on that row (or the next pitch row in the PA when the row is blank). Indicator: off-speed vs fastball. Outcome: success (SB vs CS). No pitcher effect (too few per pitcher). | HS | log-odds | common rule; Drew's expectation is "pitch type barely matters": a non-confirmation is consistent with it |
| L6 | 0-2 HBP risk | All pitches. Indicator: count is 0-2. Outcome: HBP. Controls: kind cells (none at college), platoon side. | MLB, AAA, A, HS, D1, D2, D3 | log-odds | common rule; positive = a higher HBP chance at 0-2 |
| L7 | Runner on 3rd, < 2 outs: strikeout / popup value | PAs starting with a runner on 3rd and 0 or 1 outs that end in a strikeout, a popup / infield fly out, or a ground-ball out. Outcome: runs scored from that PA to the end of the inning. Measure: mean runs after a strikeout or popup minus mean runs after a ground-ball out, within base-out state (pooled with the states' weights). CI by game-clustered bootstrap (B = 1000). | MLB, HS, D1, D2, D3 (MLB runs from the score columns; MiLB is left out because its score columns are unreliable in the pull) | runs difference | BH on the bootstrap p; confirmed if 2025's difference has the same sign with a CI excluding 0; negative = the strikeout / popup is worth more |
| L8 | First base open, weaker hitter on deck | sim only | — | — | not in this family |
| L9 | 2-2: attack vs chase by level | Pitches at 2-2. Indicator: out of the zone (Statcast zone 11–14) vs in the zone (1–9). Outcome: `delta_run_exp` (the pitch's run value from the batting side). Measure: OLS difference with count fixed (2-2 only) and kind controls, game-clustered SE. | MLB, AAA, A | runs per pitch | common rule; negative = chasing at 2-2 is better for the pitcher |

## What is reported

A table of idea × level with:
- effect, 95% CI and p on the fit seasons;
- the BH decision;
- effect and 95% CI on 2025;
- confirmed: yes / no.

The results go to `$PITCHIQ_DATA/fits/v14/prereg_results_v14.json`; a short version goes in the desktop report.
