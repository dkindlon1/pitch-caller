# Plan v5 (rev 4): HS pitch-kind × velocity and the hanger (round-7 review draft, 2026-11-28)

Supersedes v4. Round-3 to round-5 must-fixes (plan3_*.md, plan4_*.md, plan5_*.md) are folded in; sources in [brackets]. Drew's rulings stand:
- HS 2-0/3-1: the fastball gets 72% when it's allowed.
- The caps win over every floor.
- A coaching-rule hanger if the data can't identify one.
- Relearn once on an engine data change.
- **New, Nov 28:**
  - reads capped at +45 (he first ruled +30; 30 broke his graded rows H4 and I2), then, after round 4, **per pitch type,
    measured against no read logged at all**; after round 5 he left the last step to me ("make the best decision"):
    **per pitch type and per single call, both vs no read**; then **25 points** ("definitely make it gentler"), and he
    regraded F6, H4 and I2 as passing at that size (row bar 45%);
  - the tie step smoothed;
  - **"one model doesn't have to fit all levels"** (see P below).

## Done in code (audit/v13-final-audit; engine 1.3.2 / app 1.5.2)
- **f738240:** tie fade, version bump, `raw_root_mix`, mean_preserve overrides, tests_audit 10 checks (round 3).
- **dffeefc (round 4):** per-type cap vs no tap, fastball class in the floor and fade, mean_preserve guards, 12 audit
  checks. opponent_exact_test failed at f738240 (2 of 12) and passes from dffeefc on.
- **Round-5 commit (this round):**
  - **Cap size 0.25 (round-6 commit, Drew):** one tap moves any pitch type and any single call at most 25 points vs no
    tap. Read-through: F6 / H4 / I2 now give 53 / 50 / 50% acceptable; Drew passed all three (each row carries its own
    `acc_min` 0.45; scenarios_v12 re-frozen). The 0.45 numbers below are kept as history.
  - **Read cap, per pitch type and per call, both vs no tap** [stats, coach, gameday M5-1 / S5-1].
    - One logged read moves any pitch type, and any single call, at most 0.45 against the same call with no read logged.
    - Over the cap, the whole read effect is scaled down evenly. That's a blend of two floored mixes, so the floors hold and
      a read never lowers what it favours.
    - All 20 graded read rows pass.
    - **One late tap** (tests_audit_v13 prints these), no tap → tap:
      - HS 0-0: fastball 54 → 77%, top spot fastball up-away 10 → 55% (it was 91% with the type cap alone);
      - HS 1-1: 45 → 90%, up-away 7 → 36%;
      - D3 0-0: 40 → 69%, up-away 6 → 51%;
      - D3 1-1: 36 → 77%, up-away 1 → 33%.
    - Over 12 counts × 2 reads, the fastball type reaches 100% only at 3-0, where he's 76–84% with no read.
    - If Drew wants a read to always leave real doubt, the lever is an absolute ceiling on a pitch type's share after a
      read (e.g. ≤ 85%), not a smaller cap [gt should].
    - tests_audit_v13 prints the HS / D3 0-0 and 1-1 one-tap numbers.
  - **The no-tap baseline keeps last trip's results** [adv M1]. Only timing, crowding and the "back" tag are cleared. The
    mashed rule and the fitted earlier-trip memory stay; the two coaching reads that use those results (away, went back)
    are switched off while the baseline is solved. Test: D3 3-1 with the fastball hit hard at every height; the cap
    doesn't raise the mashed fastball.
  - **Pace** [gameday M5-1, arch 1]. The no-read table is solved once per at-bat table, from that table's own arsenal and
    starting situation, and cached on it in both engines; the JS cross-at-bat cache is gone.
    - Measured: before, 113–320 ms on every pitch after a read; after, one solve (~0.3–0.6 s in node) the first time a read
      is active in an at-bat, then 3–22 ms.
    - A hitter with a hard-hit or whiff record counts as a read from his second trip, so that first-pitch solve happens on
      most at-bats after the first time through the order [gameday S5-2, arch].
    - A4 adds a pace check, second time through, results only: median call ≤ 50 ms CPU in node; the first pitch of an at-bat
      ≤ 0.6 s; and a mid-at-bat re-solve with a read active (two solves) timed and reported [gameday S6-1].
    - `tab._notap` is never serialized (comment in both engines).
    - Follow-ups: moving the at-bat solve to the worker (the first pitch with a live read is two solves, ~1.5–2 s CPU for a
      6-pitch HS pitcher) [arch should]; snapshot `tab.ars` in `Table` in both engines (sims hold the live list); fall
      back to solving from the current situation when a table has no `s0` [adv round 6].
  - **JS fade sums use `psum`,** matching Python's compensated `sum()` [arch should].
  - **mean_preserve** [integ R5-1, data V1 / should]:
    - `write_table` creates `MP_PATH`'s folder;
    - `verify` is guarded too;
    - the guard matches anything under `{DATA}/mean_preserve` (as-scored subdirs included, `normcase`).
- **Checks on this commit:** see the commit note. Every gate is re-run before it's pushed.
- **For Drew, unchanged:**
  - the not-landing block (HS 3-1: 72% fastball → 0% at 5/10 → 4/10);
  - D6;
  - the why line;
  - **the fastball class as one "fastball"** for the 72% / 50% rules. With FB + SI + FC + CB at HS 3-1, the top single
    pitch can be 28% [adv should]. Coach's alternative: count only trusted fastballs (command ≥ 3), so a shaky sinker
    doesn't fill the 72% [coach should];
  - **went_back ignores the count:** two whiffs last trip make that pitch the first pitch of the at-bat 46% (HS) and 72%
    (D3) [coach should];
  - **the read cap can take the college top type under 50%** (e.g. D1/D3 2-0 with went_back on the curve plus an early read:
    CB 45 / FB 25). Legal under "the caps win", written down in DECISIONS [adv should].

## P. Per level (Drew, Nov 28: "one model doesn't have to fit all levels")
1. Every decision below is made **per level**: HS, travel, D3, D2, D1. Scores, gates and ship calls are reported per level, and a
   change ships only at the levels where it passes. HS and travel share the HS data, so they ship together unless a travel
   gate fails.
2. **Policy constants become per-level tables in the data** [arch P1, coach 2, saber P-a]:
   - `data_tables/policy_v13.json` lists every level, travel included, with null meaning "off".
   - It's exported into `engine_data.json`; the JS engine reads it from there, so there's one source.
   - The format is checked at export time and in a test, never at app start.
   - Entries: `READ_CAP`, `HOT_CAP`, `HC_FB_E`, `HC_FADE`, `HC_FLOOR`, `HC_FLOOR_OS`, `HC_RAMP`, `COACH_RULE`,
     `LAND_BLOCK_EST` / `_K` / `_N`, and the coaching-rule hanger cost (B7 fallback; runs before run scale).
   - **The data-fit hanger H is not a policy entry** [arch round 6]: it's a hard-contact logit and stays in `zone_v13.json`
     `class.hanger_gate` (per level: `class.hanger_gate_by_level`), is part of `outcome_version`, and is never scaled by run
     scale.
   - **Units** [saber S-1, arch]: run-valued entries (`HC_FB_E`, `COACH_RULE`, the coaching-rule hanger cost) are in runs
     before run scale; the
     rest are shares (`READ_CAP`, `HOT_CAP`, `HC_FLOOR*`), a multiplier (`HC_FADE`), wild_today units (`HC_RAMP`) or counts
     (`LAND_BLOCK_*`), never multiplied by run scale. The format check records each entry's unit. mlb is listed
     explicitly.
   - **Drew's hard rules stay global, not table entries:** no chase at 3-0/3-1, the zone at 2-2, shake-offs, mashed.
   - Today's values are copied to every level. No call changes; the golden's sha256 stays the same.
3. **No relearn from a policy-only change** [arch P2]:
   - `export_data.py` writes an `outcome_version` (the data hash without the policy table);
   - the engine exposes it;
   - `staleModel` in `roster.js` keys on it.
4. **P ships alone first** as engine 1.3.3 / app 1.5.3 [arch P3]: golden sha256 unchanged, plus a test that changing one level's
   value moves only that level's calls. C5 becomes the next unused version (1.3.4 / 1.5.4).
5. **A per-level value differs from the shared one only with graded rows at that level** [stats should]:
   - at least 3 graded rows at that level, at least one of them not used to choose the value, and that row must also pass
     with room;
   - "with room" means ≥ 5 points over the row's bar.
   - HS's 1.67× sizes and windows over D3 (run scale) are an inherited convention still waiting on Drew's ruling; HS and D3
     have nearly the same RE00 (0.803 vs 0.810) [saber P-b].
6. The A4 tables and the game mixes run at every level a change touches. For this plan: HS and travel for the kind × velocity
   table; every level for the hanger.

## Execution environment [arch 2, 3]
- **Where:** Drew's laptop via the device bridge. Approved folders `C:/dev/pitchiq-data-final` and `C:/dev/pc-cv`.
  - Commits are made only in this container, never with git on the mount.
  - Device outputs go only to `$OUT/proposed/` and come back with `device_stage_files`.
- **Explicit env, recorded in `$OUT/env.txt`:**
  - `PITCHIQ_DATA`, `PITCHIQ_ARCHIVE`, `PITCHIQ_HS_ARCHIVE`;
  - `HS_HANGER_CV_OUT=$PITCHIQ_DATA/fits/hs_hanger_cv_v3`;
  - **every mp solve sets `MP_OUT_DIR` / `MP_PATH` under `$HS_HANGER_CV_OUT/mp/<variant>/s<fold>/`;**
  - BLAS threads = 1;
  - workers and memory guard from the VM size.
- **Jobs:** detached, with pid and done markers; atomic writes; seeds from job names; polled in ≤ 180 s calls.
- **Shipped-file guard** [integ M1, data M1]:
  - record sha256 of `{DATA}/fits/candidates/**`, `{DATA}/fits/hs/**`, `{DATA}/fits/count_layer/**`, `{DATA}/fits/runs/**`,
    `{DATA}/mean_preserve/**`, and the code copy's `data_tables/*.json` and `command_targets_v13.json`, before A0;
  - check them **after every job**; stop on any change.
- **`MP_AS_SCORED` is set per job only, never session-wide** [integ R4-2]. C0 starts with `env -u MP_AS_SCORED` and asserts
  the written table has `version == "v13"` and `inputs` includes "mlb statcast".

## A0. Preflight (no outcome is read until it passes)
1. **Branch.**
   - Rebase cv-run (4ae5a4e) onto the audit-branch tip at run time into the new branch `feat/v13-hs-hanger-cv-v3` (no
     force-push) [integ should].
   - The one conflict: keep `stable_pid` and cv-run's `keep_extra` "br".
   - Assert kind < 8 and game index < 100,000 wherever pid·8·100000 keys are built.
2. **Inputs on this laptop:** both archives, season caches, the Savant minors pull. Stop and ask if anything is missing.
   - Check that the mean_preserve caches (`hs_kind_usage.json`, `mlb_statcast.json`, and `s2024/hs_kind_usage.json`) exist
     and match the sha256 recorded in the shipped mp files' `inputs` (matched by input key, not path: the recorded paths
     use Windows backslashes), so no solve creates a cache inside the guarded tree
     [integ, data should].
   - Copy the SQLite archives to VM-local disk.
   - Run `freeze --check` against the VM copy.
   - venv pinned to requirements-dev.
3. **Caches.**
   - Copy the hs4 caches aside.
   - Build hs5 once, snapshot it read-only, and refuse rebuilds.
   - Re-score v1's (iii) − (i) = −0.01240 within 2e-5.
   - Rebuild the thru-2025 table **through `pitch_table()` into `$HS_HANGER_CV_OUT/repro/`** and diff it against
     `count_v13core.json`. Never run `fit_count_hs --pitch-table` or a writing `fit_count_hs` run: they overwrite
     `fits/hs/pitch_velo_thru2025.json`, the drift evidence [data M1]. Explain any drift before using a "vs shipped" number.
   - The rebuilt file keeps "thru2025" in `about` and records the hs5 season keys [data S3].
4. **Sample rules** [stats 2, data S1].
   - A pitcher qualifies with ≥ 30 other-game pitches of any kind **and** ≥ 10 other-game hitter's-count pitches.
   - Tertiles use an empirical-Bayes shrunk share (k = 20, toward the level share).
   - Report the split-half reliability of the share. **Below 0.5: A1 = UNRESOLVED** (pre-registered) [data should].
   - Pitchers under the floor form a separate "unknown" group, reported only. Stop if under 40% qualify.
   - Robustness fit on games ≥ 95% typed.

## A1. Selection test (2022–24 only; 2025 isn't read)
**Estimand:** the multiplier for an HS pitcher with the engine's inputs, averaged over pitchers.

**Effect (deterministic)** [saber N3, S2]:
- The 3-1 and 2-0 cost gap of **curve down-away minus fastball middle** (the 3-1 rows' targets), in runs on the engine scale.
- Neutral pitcher, empty bases, 0-out row.
- The two gaps are combined, weighted by real 3-1 and 2-0 curve counts.
- CIs: pitcher-clustered bootstrap, B = 1000, fixed seed.

1. **Usage tertiles** on the shrunk other-game share of curves in hitter's counts, leaving out the scored game. The low tertile
   needs ≥ 2,000 hitter's-count curves and ≥ 50 pitchers.
2. **Same-day form covariates:** the earlier-in-game strike rate of that pitch (the engine's `wild_today`, from earlier
   pitches only) and in-game usage so far.
3. **Within-pitcher fit:**
   - shrunk pitcher × class random effects;
   - same-pitcher difference-in-differences: (curve − fastball) in 3-1/2-0 minus the same in 0-0/1-1.
4. **Engine-input proxies** [saber N1, S3; stats N1; adv F3].
   - Grade = 3 + the pitcher's leave-game-out z-score of other-game whiff rate for the kind (one grade point = one SD), as
     an empirical-Bayes posterior mean with the ≥ 30-pitch rule [stats should].
   - Command is the same, from strike rate.
   - Confidence is not proxied; say so.
   - **If the proxies explain ≥ 50% of the tertile gap (point estimate and 95% CI lower bound):** fit every variant with the
     proxies as covariates, ship them at the neutral pitcher (3/3), and classify the remaining (proxy-adjusted) gap by A1.5.
     No point-estimate override.
5. **Outcome:**
   - **No effect:** the pooled gap CI contains 0 → (a).
   - **NOT:** the low-tertile CI lower bound ≥ 50% of pooled **and** the DiD CI lower bound ≥ 50% of pooled.
   - **SELECTION-DOMINATED:** both upper bounds < 50% of pooled.
   - **UNRESOLVED:** anything else, or the minimums aren't met.

## A2. Variants (existing per-count `pitch_velo` schema; no engine code change)
- All are fit with the same-day form covariate (and the proxies if A1.4 fired), shipped at neutral form [coach 1, gt 1].
- Report each variant's gap with and without the form covariate [gt minor].
- **(a)** per-count kind × velocity on the engine base.
- **(b)** kind pooled over count groups (early / hitter's / two-strike), velocity as (a).
- **(c)** (a) + the usage covariate, averaged over the level's usage distribution.

## A3. Choice rule (pre-registered)
1. **Variant chosen on 2022–24 leave-one-season-out** [integ M1.4, R4-3; data should].
   - Folds are named `ho{season}` (`s{year}` already means "fit ≤ year"), with results under
     `$HS_HANGER_CV_OUT/mp/<variant>/ho<season>/`.
   - **Stated caveat:** the code can only build "fit ≤ year" bases, so every fold shares the thru-2024 base and mp, which
     saw the held-out season. Leave-one-season-out only ranks the variants, which share the same leak. **Only the 2025
     score is leak-free, and only it decides shipping** (A3.2).
   - No effect / NOT → (a).
   - SELECTION-DOMINATED → (c) if no worse than (a) by more than 0.003 nats/pitch, else (b).
   - UNRESOLVED → (b).
2. **2025 scored once** on the thru-2024 base (`count_v13core_s2024` + `mp_v13_s2024`, read only; the variant's own
   as-scored mp goes to its `MP_PATH`).
   - SE = the max of the game / home / two-team / pitcher-cluster bootstraps.
   - Ship only if the variant beats shipped by > 2 SE and the hitter's-count group is not worse than shipped by more than
     1 SE. Losing the LOSO average is a blocking check only (it can stop a ship, never cause one) [stats should]. Else stop
     for Drew.
   - Unsolved levels in the as-scored table come from `data_tables/mp_v13.json`. That is fine for an HS-only score.
3. **What ships:** the chosen variant refit on 2022–2025, with the thru-2025 mp solve (C0).

## A4. Gates (on exactly the files that would ship; HS and travel)
- **Read-through v12:** 96/98, same fails (D6, P7).
- **All 98 rows plus the 35 H13 rows at HS and travel:**
  - stop on any not-acceptable share in a hard-rule row;
  - list every Drew-graded row that moves ≥ 5 points.
- **tests.py ≥ 42/45** with no new failing names; **tests_audit_v13 10/10.**
- **game_mix_e2e (D3) and a new HS game mix** (21 games, default HS pitcher FB/CB/CH, no speeds), on the pooled share:
  - D3: ≤ 3 games over 70%, and at 4, two more seed blocks with pooled ≤ 14.3%;
  - HS: curve ≤ 60% of two-strike calls, and a rise ≤ 10 points vs shipped.
- **HS floor-binding cell count doesn't rise** vs f738240 (re-measured there).
- **Before/after mix table, default HS pitcher, 12 counts × 6 days:** normal, curve not landing, curve hot, low feel,
  fastball slightly under (`wild_today` 0.003 and 0.05), fastball not landing.
  - Stop if, in any count on any day, the curve rises more than 10 points.
  - **Stop if the 3-1 curve tops 35% on a day the fastball is allowed** (the first five). On the fastball-not-landing day,
    the ≤ 10-point rise vs shipped applies instead [coach, adv F2].
  - **Raw share** [adv F1]: from `raw_root_mix` (both floors off), for shipped and candidate. Stop if the raw 3-1 fastball
    share drops more than 20 points, or the 3-1 cost gap flips sign vs shipped (unless A1 says NOT).
  - Report the 3-1 cost gap with its CI.
  - Print the not-landing-block row (5/10 vs 4/10) with numbers for Drew [gameday].
  - **Tie-fade sweep** [gt 2]: HS 2-0, 2-1 and 3-1, default HS pitcher, bases empty, 0 out, wt = 0.003 and 0.05.
    - The gap is the best **fastball-class** call's (FB / SI / FC) full cost minus the best call's, at the root (mashed calls
      out; HS runs, not ÷ run scale) [gt round 5].
    - Sweep a curve cost offset so the gap covers a fixed [0, 0.012] in 0.0005 steps (the fade lives in [0.0033, 0.0083]).
    - Mark where the shipped and candidate gaps sit.
    - Stop if any step is over 1 pt per 0.0005. Measured: 0.53 on FB/CB at 2-0 / 3-1, 0.27 at 2-1 on the default HS pitcher,
      0.93 on FB + SI + CB [gt round 6].
  - **Type share after each of the six reads, HS and D3, 0-0 and 1-1**, shipped vs candidate (report) [gt 1, gameday M4-1].
- **Read cap and hot cap on the final call** (tests_audit_v13).
- **CI:** green except known-red; the FAIL-line diff of the known-red suites shows no new failing names.
- **If the statistics pass but a gate fails:** stop. Report the rows, mixes and A1 numbers; Drew rules.

## A5. Report (decisions never use the HS sim)
- 0-2 SL/FB whiff ratio vs 1.45; two-strike SL whiff per swing vs 0.360; HBP per pitch.
- Calibration by count × kind on 2025, overall and for low-usage pitchers.
- Per variant: the 3-1 cost gap with CI; raw vs played 3-1 fastball share; floor cost in runs per pitch.
- The not-landing-block row.

## B. Hanger from MiLB Statcast (Single-A; Triple-A as the check)
1. **Data.**
   - Savant minors pull in a fresh cache dir; sort by (game_pk, at_bat_number, pitch_number) and dedupe.
   - A season counts with ≥ 90% of the Single-A schedule's games, ≥ 80% of pitches with location, and launch-speed coverage
     reported.
   - Drop days truncated at the row cap, and rows missing sz_top/sz_bot. Stop if no season qualifies.
2. **Definitions from `zone_defs`:** heart = `bands_from_location`; off-speed = the engine's classes; hard = exit velocity
   ≥ 95 mph on the logit scale.
   - xwOBA is report-only.
   - **Robustness, report-only** [data S4]: hard defined on `events` for balls in play missing exit velocity.
3. **The one deciding regressor:** `1[wt > 0]·min(1, wt / HANGER_GATE_FULL)`, with wt = `wild_today` from earlier pitches vs a
   prior-games-only normal. The in-zone version is report-only.
4. **Model:**
   - logit(hard | ball in play), crediting only off-speed × heart × reg beyond fastball × heart × reg;
   - controls: count group × kind × heart and times through the order as fixed effects; **pitcher-season and batter-season as
     random effects** [stats should];
   - the report notes the sim uses `wild_true`.
5. **Power first,** on the off-speed − fastball difference term, from the regressor's distribution before outcomes:
   **MDE > 0.5 logit → NOT IDENTIFIABLE** (MDE = 2.8 SE, so this also covers SE > 0.18).
6. **Fit 2023–24, score 2025; also leave-one-season-out over 2023–25, reported** [stats should]. Ship only if:
   - held-out gain > 2 SE;
   - difference term > 2 SE;
   - **no level trend:** the Triple-A − Single-A difference has MDE ≤ 0.5 logit (the same power rule) **and** lies within 2 SE
     of 0. If Triple-A fails the power rule: "level trend unverified" → step 7 [stats N2, adv minor];
   - the A4 gates hold at every level.
7. **Otherwise, no silent H = 0:**
   - **Identifiable, with the difference term's CI upper bound < 0.25 logit:** report "the data show no hanger beyond the
     fastball effect". Drew rules; no size is proposed by default [saber S1].
   - **Not identifiable, not significant, or level trend unverified:** propose a coaching-rule hanger, per Drew. It's a
     policy cost on off-speed in the heart when that pitch is under its expectation today, sized per level (P2) as the
     smallest round size that passes the HG rows with room.
     - Per P5, HS uses D3's size (× run scale at use) unless HS has ≥ 3 graded HG rows; the HS-row size and D3 × 1.669 are
       reported for Drew [saber round 6].
     - `scenarios_hg_v13.json` has 5 HG rows: 4 at the default level (D3) and 1 at HS. Where a level has none, size at D3 ×
       run scale and say so. Also report D3's size × 1.669 next to HS's own; if they differ by more than one round step,
       show both for Drew [saber P-c]
       [adv minor].
     - Reported with the not-landing slider-middle scenario.
   - Drew rules before anything ships.
8. **Per-level hanger** [integ N1, P2, arch round 6]: a data-fit H goes in `zone_v13.json` `class.hanger_gate_by_level`
   (outcome data, so changing it relearns); a coaching-rule hanger cost goes in the policy table. Both engines, a format
   check and a Python = JS golden row, gated at every level (the D1/D2/D3 read-through and game mix included).

## C. Re-export and checks
1. **C0 on the device:** `env -u MP_AS_SCORED MP_OUT_DIR=$HS_HANGER_CV_OUT/mp/ship
   MP_PATH=$HS_HANGER_CV_OUT/proposed/mp_v13.json PITCH_COUNT_TABLE=<the new count table> python -m hitter_data.mean_preserve
   solve hs --merge`. The caches are read from the default dir, so `mlb_statcast.json` is found there.
   - Assert `version == "v13"` and that `inputs` includes "mlb statcast".
   - The non-HS level blocks must be byte-identical to `data_tables/mp_v13.json` (diffed).
   - Make a fresh `git archive` tree at `$HS_HANGER_CV_OUT/c0tree` and copy **both** the new count table and
     `proposed/mp_v13.json` into its `data_tables/`. Then run `cd $HS_HANGER_CV_OUT/c0tree &&
     MP_OUT_DIR=$HS_HANGER_CV_OUT/mp/ship python3 tests_v13_meanpreserve.py`. The guarded code copy stays untouched until
     the release commit [data W1, V1].
   - The non-HS byte-identical diff can't fail under `--merge` (it copies them), so it's a sanity check, not evidence
     [integ should].
   - At the start of C, re-baseline the `data_tables/` hashes in the guard, since C changes those files on purpose [integ
     should].
2. **Export:** `python3 app/export_data.py`, then `--check`. Copy to web/lib and byte-compare. Run trim-engine-data and its
   test. Rebuild dist and check the new data version is embedded.
3. **Golden** re-made; JS PASS; fast.py 40 at default / hs / travel / college_d2.
4. **Same commit as the tables:**
   - re-pin tests_v13_core (count/zone sha256, structure pin, `hanger_gate` pin);
   - fix the readiness frozen list (add mp_v13, spread_params, sim_constants, fit_v08 and the WE tables; drop the unused);
   - `final_test.py` refuses if `results/v13step6/RAN.json` exists.
5. **Versions:** the next unused version (1.3.4 / 1.5.4 if P shipped as 1.3.3), in the same commit as the new
   `engine_data.json`.
   - The outcome version changes, so the learner relearns each pitcher once, from his current values. Learned pitchers move
     ≤ 0.15 a game toward the relearned values.
   - The release note names the engine, app and data versions, and says HS curve calls changed [gameday S4-1].
6. **The why line** is unchanged and still can't name V1.3 drivers. Say so plainly.
7. **Final checks:**
   - the full local keep-going suite and the web test, typecheck and build;
   - push the new branch and wait for CI;
   - fast-forward the audit branch only after CI is green.
8. **Short report.** Step 6's 2026 result covers c602f1c's outcome tables; changes here are validated by 2025 and
   leave-one-season-out only.
