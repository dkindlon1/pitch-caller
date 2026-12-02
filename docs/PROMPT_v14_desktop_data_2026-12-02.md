# Prompt: V1.4 desktop data work (Track B, B1–B4 plus the V1.3 sim baseline)

Run in Claude Code on the desktop (64 GB). Paste everything below the line.

---

**Branch:** `feat/v14-partner` (from audit/v13-final-audit f799d0a, plus the V1.4 plan). Make a new worktree,
`C:/dev/pc-v14`. Set `PITCHIQ_DATA=C:\dev\pitchiq-data-final`. Write outputs under `$PITCHIQ_DATA/fits/v14/`.

**Read first:** `docs/PLAN_v14_partner_engine_2026-12-02.md` (Track B). The V1.3 audit that motivates it found these
problems:
- **HS model.** The HS pitch-kind × velocity table makes off-speed less ball-prone than the fastball. HS 3-0 middle: slider
  ball .348 vs fastball .403; D3 runs the other way. HS hitters "swing" more at 3-0 off-speed (FB .124, SL .174, CH .198).
  The likely cause is selection: the fit has no pitcher control, so the pitchers who throw off-speed in hitter's counts are
  the ones who can land it.
- **Wild pitches.** Wild-pitch risk doesn't depend on target height.
- **Edge sims.** No ruling-17 edge sims have been run since Nov 26.

## Standing constraints
- **Nothing touches production:** no Supabase prod, no main, no tags.
- **Git:**
  - commit as Claude: `git -c user.name=Claude -c user.email=noreply@anthropic.com`, with this session's attribution
    lines;
  - no force-push; no images in git;
  - archives are read-only; data stays out of git.
- **2026 is spent.** Don't read, load or score 2026 data, don't unlock `--drew-go`, don't run Step 6.
- **Run everything and capture output before calling it done.** Fixed seeds.
  - Parallel workers: about cores − 2, with a ~48 GB memory guard and BLAS threads = 1.
  - Detached jobs with done markers.
- **Don't change shipped tables** (`data_tables/`, `fits/candidates/`). Every output is a new, proposed file under
  `fits/v14/`.
- Short report.

## B1. HS outcome model, ground up (pitcher-controlled)
1. Pitch-level HS data through 2025. Use the same sources `hitter_data/fit_count_hs.py` reads.
2. Fit the HS swing / whiff / foul / ball-in-play / ball (per pitch) model by:
   - count × pitch kind × velocity (relative and absolute) × location band where it exists;
   - **with pitcher random effects** (intercepts per pitcher, plus a per-pitcher kind slope if it converges);
   - batter / team random intercepts if cheap.
   Use `stable_pid`. Shrink sparse cells. Keep the engine's sequential-stack form, so the result can replace
   `count_v13core.json`'s hs block (`pitch_velo` and the count layer) in place.
3. **Report, before vs after the pitcher control:**
   - HS 3-0 / 3-1 / 2-0 ball rate by kind at the middle target (the engine adapter's numbers);
   - swing rate by kind at 3-0;
   - the 0-2 SL / FB whiff ratio vs data;
   - log loss on 2025 held out (fit ≤ 2024) vs V1.3's shipped HS table, with season- and game-clustered bootstrap SE
     (B = 1000);
   - leave-one-season-out over seasons ≤ 2025.
4. Save to `fits/v14/hs_outcome_v14.json` plus the report. **Stop and report** if, with pitcher control, off-speed is
   still less ball-prone than the fastball at 3-0 at HS. Say what the data shows; don't force it.

## B2. College check, same method
Fit the same pitcher-controlled model at D1 / D2 / D3 through 2025. Report where V1.3's shipped college tables differ by
more than 2 SE (cells and sizes) and the 2025 held-out log loss vs shipped. Save to `fits/v14/college_outcome_v14.json`.

## B3. Wild pitches and passed balls by target height × catcher
From the play-by-play and pitch data through 2025, per level:
- WP + PB per pitch by pitch kind × location band (or by height, where location isn't recorded: the pitch's result and
  the count as proxies; say which);
- the catcher-block proxy if any (catcher identity random effect).
Save to `fits/v14/wp_by_height_v14.json`, with sample sizes and SEs. If height can't be identified at a level, say so;
don't invent it.

## B4. Real pitch usage by count and level
Pitch-kind share and zone/chase share by count, level and handedness matchup, through 2025. These are the reference
staff for G2 and a sanity check for every priced soft rule. Save to `fits/v14/usage_by_count_v14.json`.

## Baseline: V1.3 ruling-17 sims on f799d0a
Rerun the paired engine-vs-reference sims that produced `docs/EDGE_v13_SIMS_final.md`, same settings and seeds, on
f799d0a: MLB / D1 / D2 / D3 at 480 games each, HS at 900. Write `docs/EDGE_v13_SIMS_f799d0a.md` in the same table form.
This is the baseline V1.4 has to beat.

## Finish
- Commit the code (fit scripts, the report) on `feat/v14-partner` and push.
- Write `docs/REPORT_v14_desktop_data_2026-12-02.md` (short): B1–B4 numbers, the baseline sim table, and any stop.
- Stop there. Track A (engine) runs in the cloud session and will use these files.
