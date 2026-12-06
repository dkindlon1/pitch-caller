# V1.4 job 3, Part D: old V1.4 code the new engine does not use

**Nothing was deleted.** This lists, by file and function, the code in `v14/` outside `job1/` and `bundle/` (and outside
`job3/`, this job's own scripts) that nothing in the new engine, its tests or job 2 imports. A later job deletes it on Drew's go
(contract section 7).

How it was checked (Dec 5, 2026, commit after Part B):
- `app/engine_v14.js` imports nothing (no `require`, no `import`; test 12 searches the file for it).
- `app/engine_v14_test.js` requires only `app/engine_v14.js` and Node's `fs`, `path`, `child_process`; `app/engine_v14_bench_build.js`
  reads only the engine and the bundle; `v14/job3/readthrough.js` requires only the engine.
- Job 2 (`v14/bundle/*.py`) and the test-8 fixture script import only `v14.job1.run`, `v14.bundle.*` and `hitter_data.*`
  (`v14_common`, `guard_2026`, `harness`, `harness_adapters`, `fit_count_hs`, `score_core`). Job 1 (`v14/job1/*`) imports only
  `hitter_data.*` and its own files. None of those `hitter_data` modules imports anything under `v14/` (the only match for
  `v14/core` in `hitter_data/v14_common.py` is a comment about an output folder).
- So every file below is reached by nothing the new engine, its tests or job 2 use. Several of them import each other
  (for example `v14/core/call.py` uses `v14/core/world.py`); that does not change the answer.

## Code files (Python)

- `v14/addons.py`: `switch_off`, `states`, `run_config`, `tv`, `main`
- `v14/calib.py`: `log`, `out_dir`, `eng_job`, `cache`, `sc_regions`, `deconv`, `miss_sd`, `aims`, `frame_eval`, `train_mu`, `kterm`, `predict`, `node_sums`, `outc_from_nodes`, `lg`, `sg_`, `fit_map`, `se_fit_table`, `level_check`, `fit`, `coverage_only`, `confirm`, `main`
- `v14/gates.py`: `run`, `js_version`, `sha`
- `v14/knobs.py`: `apply`, `run`, `tv`, `main`
- `v14/props.py`: `offspeed`, `dist`, `job`, `tv`, `pitch_mix`, `tv_pitch`, `share`, `top`, `base`, `plan`, `main`
- `v14/replay.py`: `data_out`, `log`, `pool`, `arsenal_masks`, `region_of`, `frame_hs`, `frame_mlb`, `frame_college`, `frame_job`, `state_list`, `make_arsenal`, `make_sit`, `v14_job`, `v13_job`, `cache`, `ncdf`, `region_probs`, `miss_sd`, `v14_target_regions`, `v13_region`, `off_targets`, `state_tables`, `fit_mu`, `fit_vbar`, `replay`, `g7_row`, `dev`, `confirm`, `main`
- `v14/core/__init__.py`: (no functions; script or package marker)
- `v14/core/adapter.py`: `run`, `dist_ids`, `grid_view`, `call_dist_v14`, `patch_scenarios`
- `v14/core/base.py`: `_cu`, `_load`, `self_check`, `apply_v14_world`
- `v14/core/call.py`: `_load_fitted`, `humility_of`, `sharp_of`, `cls3`, `smoothstep`, `Ctx`, `ends`, `table_sit`, `root_sit`, `wp_rate`, `fill_count`, `_fill_count`, `node_probs`, `cal_apply`, `lo_from_cap`, `dP_lo`, `apply_items`, `item_cost`, `beta_post`, `today`, `m_kind`, `sure_beats`, `not_landing`, `limits`, `today_shift`, `logit_arr`, `strike_of`, `hc_land`, `hc_fix`, `evidence_scale`, `belief`, `compositions`, `project`, `build_M`, `solve_state`, `_solve_state`, `node_dP`, `Unc`, `l9_cost`, `solve_table`, `seen_from_log`, `tv`, `odds_shift`, `Root`, `why_terms`, `plain_rule`, `call_v14`, `why_line`, `grid_dist`, `full_mix`
- `v14/core/calls.py`: `target_weights`, `contains`, `center_in`
- `v14/core/check.py`: `R`, `pool`, `build`, `dump`, `selftest`, `solver_states`, `solver_job`, `solver`, `typical_inputs`, `fb_share_job`, `shares`, `sharpness`, `usage`, `worst_state`, `bench`, `row_job`, `rows`, `day_record`, `hc_job`, `hc`, `nl_job`, `nl`
- `v14/core/effects.py`: `_pre`, `size`, `Item`, `is_fb`, `is_br`, `apply`, `landed_x`, `slope`, `count_items`, `last_pitch`, `_grid_of_v13`, `root_items`
- `v14/core/run_v13_checks.py`: (no functions; script or package marker)
- `v14/core/solver.py`: `_prep`, `Game`, `solve`
- `v14/core/usage_table.py`: `works`, `main`, `main3`
- `v14/core/world.py`: `data_dir`, `fitset`, `fit_path`, `fit`, `hs_table_p6`, `logit`, `sig`, `nodes_of`, `p6_of`, `lg`, `ex`, `pooled`, `solve_base`, `cross_adjust`, `hs_usage`, `hs_v14_pooled`, `hs_v13_targets`, `engine_ref`, `hs_kind_and_mp`, `mp_deltas_college`, `hs_pitch_velo_v14`, `_inputs_sha`, `derived`, `install`, `landed`, `hc_strike`, `wp_model`, `prereg`, `usage_prior`, `usage_fb_share`, `usage_n`, `miss_sd`, `rare_boost`, `calibration`, `cal_map`, `cell_var`, `kind_term`
- `v14/g4/make_sheet.py`: (no functions; script or package marker)
- `v14/spike/check.py`: `data`, `doc`, `pool_map`, `twin`, `one_ab`, `bench`, `offspeed`, `proto_dist`, `props_job`, `base`, `props_plan`, `tv`, `top`, `props`, `expand`, `grade_dist`, `row_job`, `rows`
- `v14/spike/proto.py`: `data_dir`, `load_data`, `cls3`, `tier`, `Prep`, `table_sit`, `fill_count`, `to_calls`, `fill`, `ends`, `ncdf`, `sure_beats`, `today`, `limits`, `solve_game`, `belief`, `compositions`, `project`, `Ctx`, `build_M`, `solve_table`, `first_call`, `mix_list`, `seen_from_log`, `worst_state`, `run_case`
- `v14/spike/s4_00.py`: `t_S4_00`, `run`, `main`

## Code files (JavaScript)

- `v14/pace.js`: `cpu`
- `v14/spike/profile_v13.js`: (no named functions; top-level script)
- `v14/spike/proto.js`: `loadEngine`, `noChase`, `now`, `dataDir`, `loadData`, `cls3`, `tier`, `rep`, `Prep`, `tableSit`, `fillCount`, `toCalls`, `fill`, `ends`, `sureBeats`, `today`, `limits`, `solveGame`, `belief`, `compositions`, `project`, `skey`, `Ctx`, `buildM`, `solveTable`, `firstCall`, `mixList`, `worstState`
- `v14/spike/run.js`: `pct`, `tv`, `oneAtBat`, `bench`, `twin`

## Data and reports that only the old code reads or wrote (not code; listed so nothing is missed)

- `v14/baseline.json`
- `v14/core/results/` (all files), `v14/core/REGRADE_v14.md`, `v14/core/REPORT_stage1.md`, `REPORT_stage2.md`, `REPORT_stage2b.md`, `REPORT_stage3.md`
- `v14/results/` (all files)
- `v14/g4/sheet_f799d0a.json`
- `v14/spike/results/` (all files), `v14/spike/s4_00_result.json`, `v14/spike/NOTES.md`, `v14/spike/REPORT.md`

## Outside `v14/` but tied to the old core (not in this job's scope; noted only)

- `hitter_data/v14_core3_fit.py` writes fit sets that `v14/core/world.py` reads. Nothing the new engine, its tests or job 2 use imports it.
