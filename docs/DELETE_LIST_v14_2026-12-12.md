# What V1.3 and learner code can be deleted after 1.6.0 (job H7, Dec 12, 2026)

**Nothing was deleted.** This is a list for Drew's go, later. Line numbers are at commit c9cb1273.

**In short:** very little can simply go. The V1.3 *call path* in the app can't be reached once college and pro are off.
But the V1.3 engine (app/engine.js, engine_data.json, `E.*`) still runs on every high school pitch for the record
keeping and the log, the portal's demo runs its call, and the V1.4 Python reference is built on engine.py. Learner v1
is mostly dead code. Learner v2 and the learning worker still run after every game, so removing them is a product
decision.

## A. Can be deleted after 1.6.0 (unreachable in the shipped app)

1. **The V1.3 call path inside app/index.src.html:** `paTable` (373-397), the V1.3 half of `makeCall` (406-440:
   callV08, whyLine, intentLabel, walkSuggestion), the V1.3 halves of `callPanel` (1281-1330), `pickBox` (1440-1463),
   `hitterRead` (1386-1395), `pitcherPanel` (1550-1565), and the `V13_TEST` switch and its branches (136-145, 176,
   1881-1883, 1933). No build.py change.
   - Reached today only by the test switch (app/v13_test_mode.js) or if the V1.4 glue failed to load
     (index.src.html:137). A saved setup at an old level is blocked (v14_game.js:71) and a planned game at one is
     refused (roster.js:1656).
2. **Learner v1's unused functions in app/learn.js:** `pitcherModel`, `adjusted`, `hitterModel`, `statPrior`,
   `seedDamage`, `category`, `fit` / `loglik` / `rowsFor`. (`LEVEL_AVG` stays: hitter_data/refit_chain.py rewrites its
   `mlb:` line and stops if it's missing.) The app calls only `VERSION`, `predict`,
   `snapArsenal`, `snapSituation`, `checkinFeel` and `todayLimitShift`. Goes with them: app/learn_test.js, the V1 parts
   of schema_test.js and worlds_test.js, app/shadow.js (a dev tool).
3. **app/v13_test_mode.js**, once the tests that use it are retired or moved to high school (list below).
4. **Python files nothing imports** (from v14/, readthrough/, golden/, scripts/, hitter_data/ or CI): compare_sims,
   familiarity_fit, fuzz, inputs_report, spread_test, statcast_check. Dynamic loads weren't traced in full: run
   `python v14/gates.py --quick`, a bundle rebuild check and the hitter_data refit chain before deleting.
   - fetch_statcast and pitcher_lines are the data fetchers behind fits that B keeps (profiles_fit, seq_fit,
     talent_spread; README.md 85-104): delete only if that data will never be fetched again.

**Before item 1, the tests that run in the V1.3 test mode must be retired or moved to high school.** Many test things
that are still live:
- Go with the V1.3 call path: rules_e2e, engine_down_e2e (1, 2), v10_step1/3/5_e2e, v11_step5_e2e, v12_tags_e2e,
  v121_shake_e2e, v123_fixes_e2e, game_mix_e2e.
- Test live features, so move them to high school first: relearn_data_e2e, v12_step4_e2e, v12_oldapp_test, watch_e2e,
  fold_e2e, watch_optin_e2e, sync_pill_e2e, readout_sessions_e2e, logging_exact_test, opponent_exact_test, peak_sim,
  drift_exact_test, drift_e2e.
- Web tests that load the V1.3 test mode (portal_e2e and gameplan_e2e run in CI): app_browsers, app_state_shots,
  app_videos, archetype_e2e, axe_extra, gameplan_e2e, motion_contrast_probe, opp_shots, opponents_e2e, outcome_shots,
  owner_opp_e2e, portal_e2e, recap_phone_e2e, report_audit, report_backfill_e2e, report_joined_e2e, report_retry_e2e,
  report_shots, watches_e2e.

## B. Must stay

- **app/engine.js and app/engine_data.json.** At high school, every pitch still goes through `E.*`:
  - the arsenal and situation (`E.Pitch` and `E.Situation`, index.src.html:216-241 and 290);
  - the record keeping in `record()` (576-650);
  - `E.pitcherStatus` (1117) and `E.regressConfidence` (733);
  - the logged versions (589, roster.js:328);
  - shape tags on Roster and in imports (roster.js:91, 765, 777).

  The portal keeps a byte-identical copy (web/lib/engine.js, checked by scripts/test-app.sh:48-52). Its demo and story
  run the V1.3 call (web/lib/demo.ts, story.ts), and uploads use `tagFor` and `migratePitch`.
- **The live part of learn.js:** `predict`, `snapArsenal`, `snapSituation`, `checkinFeel`, `todayLimitShift`,
  `VERSION`. Each pitch's `sit` and `ars` feed the reports (web/lib/report_data.ts, report_outcomes.ts) and outcome
  tracking (app/peak.js).
- **`learnAfterGame` and `window.PC_BUSY`** (roster.js:431-446): besides learning, they refresh outings, rebuild the
  V1.4 history and sync.
- **`PCLearner.coachValue`, `graded` and `readable`**: grade display and the data check (index.src.html:233, 1682,
  1901; roster.js:315-316, 577, 611-612, 947, 972). They'd move if learner.js went.
- **Python:** nothing runs in the app or portal, but much is still needed:
  - engine.py and its imports, plus data_tables/: they regenerate engine_data.json (app/export_data.py) and run the
    Python = JS parity checks (golden/fast.py, run in test-app.sh);
  - the V1.4 reference loads engine.py's source (v14/core/base.py:61-77; v14/core/world.py, v14/calib.py and others);
  - the V1.4 bundle build (v14/bundle/build.py);
  - CI's `python3 v14/gates.py --quick`;
  - root modules imported by v14/, hitter_data/ and readthrough/: calib, college_rates, engine, grid_v10,
    hitter_spread_params, outcome_params, profile_terms_fit, profile_terms_tables, profiles_fit, run_tables, seq_fit,
    simulate, spread_params, tests_v13_tables, fuzz_lib;
  - release_guard_d2.py (imported by export_data.py);
  - hs_rates and chain_v08: chain_v08.py:11 imports hs_rates, inplay_fit.py imports chain_v08, and
    hitter_data/refit_chain.py runs both; the same chain uses fit_all, fit_hitter_spread, inplay_fit, refit_mlb,
    talent_spread, sim_constants and we_tables.

## C. Can go only after a change first

1. **Learner v2 (app/learner.js), the learning worker (app/worker.js) and hitter memory.** They change no V1.4 call:
   their values reach only the V1.3 call. But coaches still see them:
   - Roster's learning panel and "Relearn now" (roster.js:743, 751), with its flags (682, 697, 252);
   - the game packs' `served` (roster.js:322);
   - the portal's learned page and stats panel.

   First Drew decides to drop "what it learned" from the iPad and the portal. Then remove:
   - relearnPitcher, relearnHitter, reserve, staleModel and refreshLineupMemory, with their calls;
   - the worker glue (roster.js:139-160), build.py:14, 16, 19 and 33 (the worker and its `__WORKER__` marker), worker.js and learner.js in build.py:8,, and `<script id="pc-worker">`
     (index.src.html:31-33);
   - in `arsenal()`, the learned values (swap in the coach's);
   - `learner:` in the logged versions.

   Also move coachValue, graded and readable elsewhere. Goes with it: stage2_test (known-red), worlds_test, rails_test,
   lean_test, relearn_data_e2e.
2. **Trim learn.js to its live functions** (or move them into v14_data.js or roster.js); then learn_test.js goes.
3. **Shrink engine.js to the record-keeping parts**: only after the portal's demo stops running the V1.3 call and the
   copy check changes. Not worth it for 1.6.0.
4. **The confidence, landing, umpire and look bookkeeping in `record()`** runs at high school but feeds nothing V1.4
   reads. Skipping it would change the logged `ars` / `v08` fields. The reports need `sit` and `ars`, so those must
   stay.

## D. The 14 known-red V1.3 suites

| Suite | Fails | Goes with | Note |
|---|---|---|---|
| d2_e2e | 1 | A1 | the college D2 app in V1.3 test mode |
| golden_v123 | 1 | A1 | frozen V1.2.3 reference for the JS call |
| tests.py | 3 | can go (history) | pins engine.py's calls to v1.2.3; the code stays (B) |
| tests_v11 | 2 | can go (history) | "exactly the previous release" checks; the code stays |
| tests_v12 | 3 | can go (history) | same |
| tests_v12b | 1 | can go (history) | same |
| tests_v121 | 3 | can go (history) | same |
| tests_v122 | 2 | can go (history) | same |
| tests_v123 | 1 | can go (history) | same |
| tests_v13_core | 6 | can go (history) | frozen hashes and switches; imports tests_v13_tables |
| tests_v13_sim | 4 | can go (history) | simulate.py's hitter traits; simulate.py stays (imported) |
| tests_v13_d2 | 4 | can go (history) | D2 on D3's numbers; release_guard_d2.py stays (imported) |
| tests_v13_tables | 3 | **stays as a file** | imported as a library by tests_v13_core, hitter_data/export_candidates.py:283, data_tables/build_v13refit.py |
| stage2_test | 1 | C1 only | tests learner v2, still live after every game |

Deleting a suite also means removing its run line and its name in `PITCHIQ_KNOWN_RED` in scripts/test-app.sh (line
10), and any README rows about it.

The green V1.3 suites (tests_audit_v13, tests_policy_v13, tests_v11_explain, golden_v13core, the fast_parity variants)
test the same V1.3 call and should be decided together with these 14.

## E. Found on the way (flagged, for Drew)

1. **The portal's "learned" page probably never shows the app's learning.** The app saves learned models as
   `v2:<pitcher>` (roster.js:27, 246), but the portal reads `'p:' || pitcher` (supabase/migrations/
   20261109000000_players_admin.sql:152; web/app/app/_uploads/stats-panel.tsx) and expects `doc.pitches`, where a v2
   model has `profile.pitches`. Only test seeds write `p:`. Production data wasn't checked. If it holds, it weakens the
   case for keeping learner v2 (C1).
2. **If the V1.4 glue ever failed to load, every level would quietly fall back to V1.3 calls** (index.src.html:137).
   Deleting the V1.3 path (A1) turns that into "no calls" (manual entry): arguably safer, but a change in behaviour.
3. **Some live features are tested only in the V1.3 test mode** (drift, logging, the watch, the iPad layout, the sync
   pill, opponent and report e2e, including portal_e2e and gameplan_e2e in CI). Their V1.4 counterparts cover parts of
   this (web/tests/v14_game_e2e.js, app/v14_live_e2e.js, app/watch14_e2e.js), but not all of it.
