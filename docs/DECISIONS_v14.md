# V1.4 decisions

One line of ruling per entry, then what it changes. Newest last.

## D1. The B1 stop: off-speed at 3-0 in high school (Drew, Dec 2, 16:11)

**What triggered it.** The B1 HS outcome model controls for the pitcher and includes "landed so far today". Even so,
curveballs (.340) and sliders (.360) are less ball-prone than fastballs (.412) at 3-0. Within the same pitcher the gap is
−4.8 points for the curveball (SE 1.3) and −4.0 for the slider (SE 1.8). Change-ups show no gap. The prompt's stop rule
fired (`docs/REPORT_v14_desktop_data_2026-12-02.md`).

**Ruling:**
- **3-0 off-speed only when today shows it.** The HS model may favour a curveball or slider at 3-0, but only when that
  day's evidence clearly shows the pitch landing for strikes better than the fastball.
- **Keep the fit as it is.** Don't push it toward the fastball. The limit lives in the engine, not the fit.
- **Engine form, no cliff.** The 3-0 off-speed lean scales with how sure we are that the pitch's strike rate today beats
  the fastball's:
  - none at 50% sure;
  - full at 80% sure or more;
  - smooth in between.
- **Also applying:**
  - the adaptive hitter;
  - the 15-point band against real usage: below about 80% fastballs at 3-0 is flagged to Drew.

**What it changes:**
- **B1 fit.** It now gives "landed so far today" one slope per pitch kind × count group (early / hitter's / 3-0 / two
  strikes), each with a game-clustered SE and covariance.
- **Engine-readable export.** `fits/v14/hs_outcome_v14.json` → `landed_so_far_engine` holds:
  - the covariate's definition (k, the level's kind rates);
  - the slopes and their covariance;
  - the effect on P(ball) and P(strike) for every count × kind, with SEs.

  The engine's 3-0 limit and the "how sure" probability are built from it in the cloud session.

## D2. Velocity today stays out of the HS model (Drew, Dec 2, 16:11)

**What triggered it.** In B1's first run, velocity today vs his norm was fit with each pitch's own relative velocity also
in the model. It came out backwards against the raw split. A pitcher whose fastball is down 3+ mph today got more called
strikes (+0.14 logit) and more whiffs per swing (+0.12). The term overlaps with the pitch's own speed term.

**Ruling:** leave velocity today out of the HS model. It's an open question for later (radar is optional in the app anyway).

**What it changes:**
- Model C no longer has it.
- The first run's numbers are archived:
  - `fits/v14/b1/hs_outcome_v14_run1_with_vday.json` (and `.md`);
  - its task files in `fits/v14/b1/tasks_run1/`.
