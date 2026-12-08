"""V1.4 job 2: write v14/bundle/SOURCES.md from the build's own output (parts/B.json) and the bundle.

    python -m v14.bundle.sources
"""
import json
import os

from hitter_data.v14_common import ROOT
from v14.bundle.build import APP_COPY
from v14.bundle.common import PARTS

DB = "`$PITCHIQ_DATA/hs/hs.sqlite3` (read-only; joined to `hs_games`, `season IN (2022, 2023)`, parsed, `full_log = 1`)"
CACHE = "`$PITCHIQ_DATA/fits/v14/cache/hs_2022.parquet`, `hs_2023.parquet`"
SC = "`$PITCHIQ_DATA/fits/v14/cache/sc_A_2021.parquet` … `sc_A_2025.parquet` (Single-A Statcast)"


def main():
    P = json.load(open(os.path.join(PARTS, "B.json"), encoding="utf-8"))
    b = json.load(open(APP_COPY, encoding="utf-8"))
    b12, b3, b4, b4b, b56, b7 = P["B1B2"], P["B3"], P["B4"], P["B4b"], P["B5B6"], P["B7"]
    rs = b12["rows_by_season"]
    hs_rows = f"{b12['rows']:,} pitches (2022: {rs['2022']:,}; 2023: {rs['2023']:,})"
    L = [f"# V1.4 bundle: where every number comes from",
         "",
         f"Bundle hash `{b['hash']}`, built by `python -m v14.bundle.build` at commit `{b['code_commit']}`.",
         f"File: `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json`, copy `app/engine_v14_bundle.json`. Nothing in it is set by",
         "hand except the numbers the job 2 prompt and the contract name (listed under `settings`, `grades.center`,",
         "`win.innings`, `win.extras_runner`, the pull weights 50 PAs / 300 pseudo-pitches and the 5-pitch pull in job 1's",
         "base table). Choices: `v14/REPORT_job2.md` sections 0, 0b and 0c.",
         "",
         "| Field | Source | Seasons | Rows | How |",
         "|---|---|---|---|---|",
         f"| `outcomes`, `kinds`, `count_groups` | contract section 5 | | | fixed by the contract; outcome order = job 1's `OUTC` (asserted) |",
         f"| `base` | {CACHE} via job 1's `load_seasons` / `features` | HS 2022 + 2023 | {hs_rows} | Fastball and other: job 1's `fit_A` (count × type, 5 pseudo-pitches toward the count's mix); Curveball, Slider and Change-Up: the Fastball cell plus that kind's within-pitcher difference per outcome (job 10c part 2: job 10c1's `six`, each pitcher against himself over 2022-23, unknown pitchers left out); type \"missing\" ({b12['rows_by_type']['missing']:,} pitches) is in the fit but not the bundle |",
         f"| `k` | same | HS 2022 + 2023 | {hs_rows}; folds {b12['fold_sizes'][0]:,} / {b12['fold_sizes'][1]:,} | job 1's `fit_k_and_crossfit` (grid {', '.join(str(x) for x in (10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000))}, two game folds, seed 20261204 + 2022) |",
         f"| `strike_rate` | same | HS 2022 + 2023 | {hs_rows} | job 1's `piece_x` m_t: share of called / whiff / foul / in play per type |",
         f"| `pieces` | same | HS 2022 + 2023 | {hs_rows} | job 1's `fit_beta` on the cross-fitted model B chances, x2 → ball and x4 → whiff fitted together (as C-all); x6 → whiff fitted alone (job 10g) |",
         f"| `grades.g_ball`, `grades.g_miss` | {CACHE} | HS 2022 + 2023 | " +
         "; ".join(f"{k}: {v['pitcher_seasons']:,} pitcher-seasons, {v['pitches']:,} pitches" for k, v in b3["kinds"].items()) +
         " | half the square root of the between-pitcher spread of O/E (E-weighted variance of O/E minus the E-weighted mean of 1/E, floored at 0), every pitcher-season with 1+ pitch of the kind (no cutoff, Drew, Dec 5); \"other\" = all kinds |",
         f"| `grades.center` | contract 3.3 | | | 5.5 |",
         f"| `runs.D` | {DB}: `hs_pitch`, `hs_pa`, `hs_games` | HS 2022 + 2023 | {b4['rows']['D_pitches']:,} pitches in {b4['rows']['D_pas']:,} PAs (by season {b4['rows']['D_by_season']}) | runs in the rest of the half from each pitch's state; cells mixed with `Dpa[outs|bases|any]` at 50 PAs |",
         f"| `runs.Dpa` | {DB}: `hs_pa`, `hs_games` | HS 2022 + 2023 | {b4['rows']['Dpa_pas']:,} PA starts (by season {b4['rows']['Dpa_by_season']}) | by the group of the hitter at the plate; groups mixed with `any` at 50 PAs |",
         f"| `runs.Dinplay` | {DB}: `hs_pa`, `hs_pitch`, `hs_games` | HS 2022 + 2023 | {b4['rows']['Dinplay_pas']:,} balls in play (no bunts) | state and runs of the PA's last pitch; groups mixed with `any` at 50 PAs |",
         f"| (half-innings used by all three) | {DB} | HS 2022 + 2023 | {b4['halves']['total']:,} halves; {b4['halves']['total'] - b4['halves']['left_out']:,} counted ({b4['halves']['walkoff']:,} walk-offs) | three outs or a walk-off |",
         f"| `win` | `runs.Dpa[0|000|any]` | HS 2022 + 2023 | as `runs.Dpa` | backward recursion as `we_tables.py: build`: 7 innings, extras to 13 with no runner placed, walk-off, 0.5 after 13; fielding team's side |",
         f"| `groups.ratio` and the six names | {CACHE} + `hs_pa.slot` from {DB}; names for power from `runs.Dinplay` | HS 2022 + 2023 | " +
         "; ".join(f"{g}: {v['pitches']:,} pitches" for g, v in b4b["sizes"].items()) +
         " | O/E against `base`, pooled; `any` = 1 by rule |",
         f"| `chase` | {SC} | A 2021–2025 | {b56['rows_located']:,} located pitches (by season {b56['rows_by_season']}); bands: " +
         ", ".join(f"{k} {v:,}" for k, v in b56["band_rows"].items()) +
         " | band rate (pulled with 300 pseudo-pitches toward the kind's all-count band rate) ÷ rate over all pitches of the kind and count group |",
         f"| `inplay_adj` | {SC} (`delta_run_exp`) | A 2021–2025 | band balls in play: " +
         "; ".join(f"{k} " + "/".join(f"{b56['inplay_cells'][k][i]['band_bip']:,}" for i in ('chase_up', 'chase_down', 'chase_away')) for k in b["kinds"]) +
         " (up/down/away) | within count group, band BIP mean run value minus the kind's BIP mean, weighted by band BIP |",
         f"| `wp` | MLB section of `$PITCHIQ_DATA/fits/v14/wp_by_height_v14.json` (built by `hitter_data/v14_wp.py` from Retrosheet labels + Statcast; not run here) × Single-A `chase_down` height mix | MLB {b['fit_seasons']['wp']['seasons']}; A 2021–2025 | Single-A chase-down pitches: " +
         "; ".join(f"{k} {v['single_a_chase_down_pitches']:,}" for k, v in b56["wp_detail"].items()) +
         " | wild pitch + passed ball per pitch with a runner on, by height band, weighted by the height mix |",
         f"| `spots` | {SC} (`delta_run_exp`) | A 2021–2025 | {b7['rows']:,} zone pitches (by season {b7['rows_by_season']}) | gain = mean run value of all zone pitches in the cell minus that of the third; SE clustered by game |",
         f"| `settings` | contract section 5 | | | as written there |",
         ""]
    open(os.path.join(ROOT, "v14", "bundle", "SOURCES.md"), "w", encoding="utf-8", newline="\n").write("\n".join(L))
    print("\n".join(L))


if __name__ == "__main__":
    main()
