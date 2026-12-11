# V1.4 bundle: where every number comes from

Bundle hash `da10cea08fcbc819b685c0d015af8a8220674bd467b635070633870003838308`, built by `python -m v14.bundle.build` at commit `d2bc3efd485f088d74ecbe3586361cb19c564efa`.
File: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json`, copy `app/engine_v14_bundle.json`. Nothing in it is set by
hand except the numbers the job 2 prompt and the contract name (listed under `settings`, `grades.center`,
`win.innings`, `win.extras_runner`, the pull weights 50 PAs / 300 pseudo-pitches and the 5-pitch pull in job 1's
base table). Choices: `v14/REPORT_job2.md` sections 0, 0b and 0c.

| Field | Source | Seasons | Rows | How |
|---|---|---|---|---|
| `outcomes`, `kinds`, `count_groups` | contract section 5 | | | fixed by the contract; outcome order = job 1's `OUTC` (asserted) |
| `base` | `$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet`, `hs_2023.parquet` via job 1's `load_seasons` / `features` | HS 2022 + 2023 | 1,863,724 pitches (2022: 923,681; 2023: 940,043) | Fastball and other: job 1's `fit_A` (count × type, 5 pseudo-pitches toward the count's mix); Curveball, Slider and Change-Up: the Fastball cell plus that kind's within-pitcher difference per outcome (job 10c part 2: job 10c1's `six`, each pitcher against himself over 2022-23, unknown pitchers left out); type "missing" (43,918 pitches) is in the fit but not the bundle |
| `k` | same | HS 2022 + 2023 | 1,863,724 pitches (2022: 923,681; 2023: 940,043); folds 930,829 / 932,895 | job 1's `fit_k_and_crossfit` (grid 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000, two game folds, seed 20261204 + 2022) |
| `strike_rate` | same | HS 2022 + 2023 | 1,863,724 pitches (2022: 923,681; 2023: 940,043) | job 1's `piece_x` m_t: share of called / whiff / foul / in play per type |
| `pieces` | same | HS 2022 + 2023 | 1,863,724 pitches (2022: 923,681; 2023: 940,043) | job 1's `fit_beta` on the cross-fitted model B chances, x2 → ball and x4 → whiff fitted together (as C-all); x6 → whiff fitted alone (job 10g) |
| `grades.g_ball`, `grades.g_miss` | `$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet`, `hs_2023.parquet` | HS 2022 + 2023 | Fastball: 25,644 pitcher-seasons, 1,363,082 pitches; Curveball: 22,468 pitcher-seasons, 286,090 pitches; Slider: 11,816 pitcher-seasons, 91,892 pitches; Change-Up: 14,507 pitcher-seasons, 74,249 pitches; all kinds: 25,739 pitcher-seasons, 1,859,909 pitches | half the square root of the between-pitcher spread of O/E (E-weighted variance of O/E minus the E-weighted mean of 1/E, floored at 0), every pitcher-season with 1+ pitch of the kind (no cutoff, Drew, Dec 5); "other" = all kinds |
| `grades.center` | contract 3.3 | | | 5.5 |
| `runs.D` | `$PITCHIQ_DATA/hs/hs.sqlite3` (read-only; joined to `hs_games`, `season IN (2022, 2023)`, parsed, `full_log = 1`): `hs_pitch`, `hs_pa`, `hs_games` | HS 2022 + 2023 | 1,829,739 pitches in 493,248 PAs (by season {'2022': 907689, '2023': 922050}) | runs in the rest of the half from each pitch's state; cells mixed with `Dpa[outs|bases|any]` at 50 PAs |
| `runs.Dpa` | `$PITCHIQ_DATA/hs/hs.sqlite3` (read-only; joined to `hs_games`, `season IN (2022, 2023)`, parsed, `full_log = 1`): `hs_pa`, `hs_games` | HS 2022 + 2023 | 494,122 PA starts (by season {'2022': 245884, '2023': 248238}) | by the group of the hitter at the plate; groups mixed with `any` at 50 PAs |
| `runs.Dinplay` | `$PITCHIQ_DATA/hs/hs.sqlite3` (read-only; joined to `hs_games`, `season IN (2022, 2023)`, parsed, `full_log = 1`): `hs_pa`, `hs_pitch`, `hs_games` | HS 2022 + 2023 | 295,299 balls in play (no bunts) | state and runs of the PA's last pitch; groups mixed with `any` at 50 PAs |
| (half-innings used by all three) | `$PITCHIQ_DATA/hs/hs.sqlite3` (read-only; joined to `hs_games`, `season IN (2022, 2023)`, parsed, `full_log = 1`) | HS 2022 + 2023 | 107,387 halves; 103,646 counted (525 walk-offs) | three outs or a walk-off |
| `win` | `runs.Dpa[0|000|any]` | HS 2022 + 2023 | as `runs.Dpa` | backward recursion as `we_tables.py: build`: 7 innings, extras to 13 with no runner placed, walk-off, 0.5 after 13; fielding team's side |
| `groups.ratio` and the six names | `$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet`, `hs_2023.parquet` + `hs_pa.slot` from `$PITCHIQ_DATA/hs/hs.sqlite3` (read-only; joined to `hs_games`, `season IN (2022, 2023)`, parsed, `full_log = 1`); names for power from `runs.Dinplay` | HS 2022 + 2023 | top: 412,817 pitches; heart: 576,373 pitches; bottom: 851,594 pitches; no spot (in no group): 22,940 pitches | O/E against `base`, pooled; `any` = 1 by rule |
| `chase` | `$PITCHIQ_DATA/fits/v14/cache/sc_A_2021.parquet` … `sc_A_2025.parquet` (Single-A Statcast) | A 2021–2025 | 814,988 located pitches (by season {'2021': 155213, '2022': 161818, '2023': 160462, '2024': 168592, '2025': 168903}); bands: chase_up 68,348, chase_down 99,419, chase_away 92,087 | band rate (pulled with 300 pseudo-pitches toward the kind's all-count band rate) ÷ rate over all pitches of the kind and count group |
| `inplay_adj` | `$PITCHIQ_DATA/fits/v14/cache/sc_A_2021.parquet` … `sc_A_2025.parquet` (Single-A Statcast) (`delta_run_exp`) | A 2021–2025 | band balls in play: Fastball 4,264/2,889/3,568; Curveball 163/915/647; Slider 338/2,118/2,044; Change-Up 252/1,858/2,144; other 15/12/20 (up/down/away) | within count group, band BIP mean run value minus the kind's BIP mean, weighted by band BIP |
| `wp` | MLB section of `$PITCHIQ_DATA/fits/v14/wp_by_height_v14.json` (built by `hitter_data/v14_wp.py` from Retrosheet labels + Statcast; not run here) × Single-A `chase_down` height mix | MLB [2021, 2022, 2023, 2024, 2025]; A 2021–2025 | Single-A chase-down pitches: Fastball 38,031; Curveball 11,784; Slider 25,246; Change-Up 24,124; other 99,419 | wild pitch + passed ball per pitch with a runner on, by height band, weighted by the height mix |
| `spots` | `$PITCHIQ_DATA/fits/v14/cache/sc_A_2021.parquet` … `sc_A_2025.parquet` (Single-A Statcast) (`delta_run_exp`) | A 2021–2025 | 349,192 zone pitches (by season {'2021': 67140, '2022': 67589, '2023': 66514, '2024': 73565, '2025': 74384}) | gain = mean run value of all zone pitches in the cell minus that of the third; SE clustered by game |
| `settings` | contract section 5 | | | as written there |

## Job 9 (contract revision 14): `setups`, `profiles`, `doors`, `settings.setup_start_runs`

Built by `python -m v14.bundle.setups` on top of the job 5 bundle (hash 1c1d1a16…, every other field unchanged), from
`v14/job8/setups_measured.json` (commit 468dd62c), job 8's value-stage outputs `$PITCHIQ_DATA/fits/v14/job8/value.json`
(count-mix outcome worth per term; HS version for setups 3, 4, 5) and `main.json` (HS shifts and rates for setups 3, 4,
5), read-only (Drew, Dec 7), and the bundle's `k`. `setup_start_runs` = 0.0017 from the job 9 prompt (setup 9's stored
value). Nothing refit. Bundle hash bf8e56d9….

## Job 10c part 2: the base refit (Drew, Dec 7: "A1: base table only")

`python -m v14.bundle.build` (and `--serial`, same hash) now builds `base` from the refit table of
`v14/job10c2/refit.py`: Fastball and other cells are job 1's `fit_A` as before; each Curveball, Slider and Change-Up
cell is the Fastball cell plus that kind's within-pitcher difference per outcome (job 10c1's `six`, job 10a's
season-long method, HS 2022 + 2023, unknown pitchers left out of the within fits). `k`, `strike_rate`, `pieces`,
`grades` and `groups.ratio` are still built against the pooled `fit_A` table. First-stage bundle hash 606eb104…
(code commit 8d1cb174); `python -m v14.bundle.setups` on top of it gives bundle hash eb1b64ac… (code commit 2409e467),
the file the engine reads. Against the bundles before the refit (1c1d1a16…, bf8e56d9…; backup in
`$PITCHIQ_DATA/fits/v14/bundle_backup_pre_refit_job10c2/`) only the 36 off-speed base cells, `code_commit` and `hash`
differ (`v14/job10c2/bundle_diff.txt`). The header line 3 above still names an older hash (da10cea0…); it was left as it is.

## Job 10g (contract revision 18): `pieces.p6_whiff`

`python -m v14.bundle.build` (and `--serial`, same hash) now also fits piece 6, late on the fastball, in `task_b12`:
job 1's `fit_beta` of x6 → whiff alone on the cross-fitted model B chances of HS 2022 + 2023 together (Drew, Dec 7, E1;
101,908 rows with x6 = 1: 2022 50,819, 2023 51,089). `p2_ball` and `p4_whiff` still come from their own joint fit. Both
stages were rebuilt: first-stage bundle hash 60252d8f… (code commit 96a922ec); `python -m v14.bundle.setups` on top of it
gives bundle hash 6a1727a7… (code commit fa3cc226), the file the engine reads. `p6_whiff` added; every other field
unchanged (v14/job10g/bundle_diff_stage1.txt, bundle_diff.txt). The final bundle file is still named
`bundle_v14_job9.json`.

## Job 10f: setup 6 tag pairs pooled

`python -m v14.bundle.setups` on the job 10g first-stage bundle 60252d8f… (not rebuilt), with the setup 6 tag pairs of
`v14/job8/setups_measured.json` pooled toward their kind pair through `v14/bundle/tagpool.py` (Drew, Dec 7: D1-D5 option a).
New bundle hash 74ae6669… (code commit bf94b9c6). Only the 376 setup 6 tag-pair rows with pitches changed (`ratio`,
`inplay_runs`, `value_pulled*`); every other field unchanged (v14/job10f/bundle_diff.txt). The final bundle file is still
named `bundle_v14_job9.json`.

## Job 10n (contract revision 24): `base_pooled`

`base_pooled["<b>-<s>"]` = the count's outcome mix across every pitch kind (the unknown kind included), one pseudo-pitch
per outcome, `q = (cnt + 1) / (cnt.sum + 6)`: the prior job 1's `fit_A` already uses, now factored out of `fit_A` as
`v14/job1/run.py` `count_mix` (fit_A's numbers unchanged, asserted bitwise). Source: `$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet`,
`hs_2023.parquet` via job 1's `load_seasons` / `features`, HS 2022 + 2023, the same 1,863,724 pitches as `base`. It is the
same base strike chance for every pitch at a count, used only by the 3-0 / 3-1 and walk-forces-a-run measure (Drew, Dec 11,
ruling 1). Written into the existing bundle by `python -m v14.job10n.pooled` (every other field byte for byte, hash
recomputed as `bundle_hash`; v14/job10n/pooled.json); `python -m v14.bundle.build` now writes the same field (task_b12's
`q`, `assemble`), but the full build was not re-run.

## Job 10p (contract revision 26): `settings.today_scale`

`settings.today_scale = 2`: a coaching number, Drew's pick (Dec 11, step B, ruling 1: "Today's results: 2× the measured
size, at every count, since today's results feed every pitch's value."), not measured. The engine uses
`today_scale × pieces.p2_ball` as piece 2's size everywhere piece 2 is used (every pitch's chances and the 3-0 / 3-1 /
walk-forces-a-run strike measure). `pieces.p2_ball` stays as fitted (job 1, -0.37523...). Written into the existing bundle by
`python -m v14.job10p.today_scale` (every other field byte for byte, hash recomputed as `bundle_hash`; new hash 7820f9ff…;
v14/job10p/today_scale.json); `python -m v14.bundle.build` now writes the same key (`SETTINGS`), but the full build was not
re-run. No data is read for it.

## Job 10q (contract revision 27): `strike_rate_shared`, `grades.g_ball_shared`

Drew, Dec 11, step B, ruling 2: in the best-strike measure (3-0, 3-1, bases loaded with three balls) a grade's effect is
measured from one shared strike rate (all kinds pooled) with one shared step per grade point. Both numbers from HS 2022 +
2023 with the guard on; used only by that measure (contract 4.2a).
- `strike_rate_shared` = 0.5777974635729325: job 1's piece_x `m_t` (the mean strike of the rows of kind t, t = 0-5) taken
  over all those rows together (1,863,724 rows, every kind, the unknown kind included); `v14/bundle/build.py`
  `strike_rate_shared`.
- `grades.g_ball_shared` = 0.07564310201883649: the B3 method (`_spread`: O/E of balls against the base table, spread,
  g = half the square root of the spread) run once over every kind's units together (74,435 pitcher-season-kind units of
  kinds 1-4, the units of the per-kind runs, not split by kind); `v14/bundle/build.py` `b3_shared`. The per-kind `g_ball`
  and `g_miss` are unchanged (task_b3 was factored into `_b3_frame` / `_b3_units`; asserted equal to START's code and the
  bundle). The pooled whiff step of the same run (0.1648...) is reported only (v14/job10q/shared.json), not in the bundle.
Written into the existing bundle by `python -m v14.job10q.shared` (every other field byte for byte, hash recomputed as
`bundle_hash`; new hash 09a3ab6a…; v14/job10q/shared.json); `python -m v14.bundle.build` now writes both fields
(`task_b12` `m_shared`, `task_b3` `g_ball_shared`, `assemble`), but the full build was not re-run.
