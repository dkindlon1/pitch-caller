# V1.4 job 2: data checks, then the engine's data file (the bundle)

*(Answers go here once the checks have run. Sections 0 and A-bars were written and committed before any check or
fit was run.)*

## 0. Choices this prompt leaves open, fixed before any result was looked at

### Games and sources
- **Game set, everywhere (A1, A2, A3, B1–B4b):** HS games with `hs_games.season IN (2022, 2023)`,
  `hs_games.parsed IS NOT NULL` and `hs_game_qc.full_log = 1`. That is the same game set the 2022 / 2023 HS cache
  files were built from (`hitter_data/fit_count_hs.py: hs_games`), so the checks look at exactly the games the bundle
  is built from. Every SQL query joins `hs_games` and filters `season IN (2022, 2023)`; after each load the set of
  seasons is asserted to be exactly {2022, 2023} and printed, and `guard_2026.check_rows` is run.
- B1, B2, B3 and B4b read pitches from the HS cache (`hs_2022.parquet`, `hs_2023.parquet`) through job 1's
  `load_seasons` and `features` (unchanged). B4 and B4b's lineup spots read `hs_pa` / `hs_pitch` by SQL.
- Pro data: Single-A Statcast cache, seasons 2021–2025 (every season there is). MLB wild-pitch rates: the MLB section
  of `fits/v14/wp_by_height_v14.json`, which `hitter_data/v14_wp.py` built from MLB 2021–2025 (its `SEASONS`; that
  script was read, not run).

### A1 (one id = one person)
- Source: `hs_pa` (one row per plate appearance: `pitcher_id`, `throws`, `batter_id`, `bats`, `half`), plus
  `hs_games.home_team / away_team` for the fielding team (home fields in the top half). Blank ids are left out.
  Fastball velocities come from `hs_pitch` (`pitch_type = 'Fastball'`, velocity recorded and between 50 and 100 mph,
  so a typo such as 8 or 870 mph is not read as a different person).
- Pitcher hand: distinct values among `R` and `L`. `B` (532 PAs) is not counted as a hand; how many ids carry it is reported.
- Hitter side: an id "recorded with both L and R" in a season has both `L` and `R` among its `bats` values. Two
  subsets are counted separately and are **not** counted as mix-ups: ids ever marked `S` (switch) that season, and ids
  with both `L` and `R` in one game. The barred measure is the rest (both sides in the season, never `S`, never both in
  one game).
- Two fielding teams in one game: a pitcher id that pitched for both teams of one game (both halves).
- Within-season shares are over the ids seen that season (with a recorded hand / side for the hand measures),
  computed per season; each season must meet the bar.
- Crossing ids: ids seen in both seasons with a recorded hand / side in both. Each id's hand / side in a season = its
  most common value. Match = the same value; for hitters a season value of `S` matches `L` or `R` (a switch hitter is
  often written down by the side he batted from). Fielding team (information only): the id's set of fielding teams
  (`team_key` of the name) in 2022 and in 2023 share at least one team.
- Fastball velocity change: pitchers with at least 20 fastball velocities (as above) in each season; change = mean 2023
  minus mean 2022; the bar counts |change| > 8 mph.

### A2 (at-bats in game order)
- Rows: every `hs_pa` row of the game set, ordered by `idx`.
- Test 1: the key (inning, top = 0 / bottom = 1) never decreases from one row to the next across the game. A game with
  any decrease fails.
- Test 2: per game and batting side, the PAs **with a result**, in `idx` order. A step from one to the next is counted
  when both have a slot. In order = next slot is previous + 1, or previous is the side's highest slot in that game and
  next is 1. Exception (prompt): a repeat of the same slot across a half-inning boundary counts as in order when the
  earlier half ended on a caught stealing or pickoff: the earlier half's last `hs_pa` row has no result, or its text
  contains "caught stealing", "picked off" or "pickoff" (case ignored).
- Test 3: total `outs_agree` / total `outs_checked` over the game set.
- Examples: the first 20 failures of each test, by game id (sorted). Bunching: failure rate by season, and by event
  (`hs_games.event`), with the 10 events with most failures and their game counts.

### A3 (lineup spots)
- Pitches = the cache rows (the pitches the bundle is built from), matched to `hs_pa.slot` by (game, PA index).
  PAs = `hs_pa` rows with a result. Highest spot per (game, batting side) = the largest `slot` of that side's PAs:
  shares at 8 or less, 9, 10, 11 or more.

### B1, B2 (base, pull strength, pieces 2 and 4)
- Data: job 1's `load_seasons()` and `features()` on both seasons together (pooled), unchanged.
- Base = `fit_A` on all pooled pitches (job 1's six types, "missing" included in the fit, as job 1 did); the bundle
  keeps the four named kinds and "other" (type index 1–5).
- k = `fit_k_and_crossfit` on the pooled pitches, unchanged (its folds split the pooled games in half with seed
  20261204 + 2022, as its code does for a data set whose first row is 2022).
- B2: job 1's `piece_x` (fit and scored data = the pooled data), then `fit_beta` on the cross-fitted chances with
  features x2 → ball and x4 → whiff, exactly as `run_all` builds C-all. `strike_rate[kind]` = `piece_x`'s m_t for
  type indices 1–5.
- Stop rule: compared with **each** of job 1's two joint values (split 1: −0.379 / +0.272; split 2: −0.381 / +0.266):
  stop if a sign differs or |new − job 1| > 0.5 × |job 1| for either split.
- Same numbers one at a time: B1 + B2 run once inside a `pool_map` worker and once in the main process; A, k, Bcf
  checksum and both betas must be identical (printed).

### B3 (grade slopes)
- Unit: pitcher-season (pitcher id ≠ 0) with at least 100 pitches of that kind in that season. E = sum of the base
  table's chance (B1's A, pooled) over his pitches of that kind; O = how many had the outcome.
  log(O/E) is computed as log((O + 0.5) / (E + 0.5)) so a pitcher with no whiffs is not infinite.
- Sampling variance of each pitcher's log(O/E) = sum over his pitches of p(1 − p), divided by E², where p is the base
  table's chance (the variance if he were exactly average). Real spread = variance of log(O/E) across pitchers
  (ddof = 1) minus the mean sampling variance, floored at 0 (reported if hit). g = half its square root.
- "other": the all-kinds values = the same computation over each pitcher-season's pitches of every type (all six,
  missing included), pitcher-seasons with at least 100 pitches.
- Grade effects reported per kind for a pitcher with no history, starting from the kind's HS outcome mix over all
  counts (the base table averaged over that kind's pitches): r_ball = exp(−g_ball (grade − 5.5)) for the strike grade
  alone and r_whiff = exp(g_miss (grade − 5.5)) for the confidence grade alone, then rescaled (contract 3.3).

### B4 (run chances, win table)
- Half-innings that count: (a) reached three outs = max over its PAs of `outs_before + outs_on_play` ≥ 3, or its last
  PA has no result with 2 outs before it and the game has a later half (the inning ended on a baserunning out during
  that PA; the parser records `outs_on_play = 0` there); or (b) a walk-off = the game's last half, a bottom half, home
  final runs > away final runs (`hs_games`), and the home team was not ahead at the half's first PA. Walk-offs before
  the 7th are counted separately in the report.
- `D`: `hs_pitch` rows that are pitches (letter B, K, S, F, X or H; runner-only rows `U` and interference `I` are not
  pitches), with count 0–3 / 0–2, outs 0–2, a three-character base state and `runs_rest_inning` recorded. Raw
  distribution = over pitches; cell size for the pull = distinct PAs. `runs_rest_inning` on a pitch row counts runs
  from that pitch on, including runs scored on it.
- `Dpa`: every `hs_pa` row in a counted half (with or without a result: each is the start of a PA), its
  `outs_before`, `bases_before`, `runs_rest_inning`, grouped by its `slot` (1–2 top, 3–5 heart, 6+ bottom). `any` = all
  rows, with or without a slot.
- `Dinplay`: PAs with `in_play = 1` and a result, except bunts (`bip_type = 'bunt'` or result `SH`), because the base
  table's ball-in-play chance has no bunts (the cache leaves bunt PAs out). The PA's last pitch row (highest
  `pitch_no`) gives outs, bases and `runs_rest_inning`.
- Pull: mixed = (n × raw + 50 × target) / (n + 50), n = distinct PAs in the cell; D's target = `Dpa[outs|bases|any]`
  (after Dpa's own any cell, which has no pull); Dpa / Dinplay group cells' target = the same table's any cell. An empty
  cell is the target. Runs are capped into the last bin (10 or more).
- Win table: as `we_tables.py: build`, with every half's run chances = `Dpa[0|000|any]`, the bin "10 or more" taken as
  10 runs, leads clamped to −15…+15 after every step, 13 innings, walk-off the moment home leads in the bottom of the
  7th or later, a tie after the 13th = 0.5. Stored from the fielding team's side: top half → home's chance with
  lead = home minus away; bottom half → away's chance with lead = away minus home.
- Reports: expected runs = mean of each 11-bin distribution (10+ taken as 10). "Runner moving during the PA" = any
  pitch row of the PA whose `bases_before` or `outs_before` differs from the PA's own; by the PA's starting base state.
- Note: spec section 8 says the runs table is pulled with 200 pseudo-pitches; this prompt says 50 PAs (about the same
  at roughly 4 pitches per PA). This job follows the prompt.

### B4b (batting-group ratios)
- Pitches = the cache rows matched to `hs_pa.slot`; E = B1's base chance; O/E per outcome summed over each group's
  pitches, both seasons together. PAs without a slot are in no group.
- `power_*`: each group's mean of its `Dinplay` cell (the pulled numbers that go in the bundle), averaged over (outs,
  bases) states weighted by the share of all counted in-play PAs in each state. Only `top`, `heart`, `bottom` compete
  for the six names.

### B5, B7 (Single-A chase and spot tables)
- Rows: Single-A Statcast 2021–2025 with `plate_x`, `plate_z`, `sz_top`, `sz_bot`, `stand` (L/R), `p_throws`, count
  0–3 / 0–2, `delta_run_exp` recorded where a run value is needed.
- Outcomes: ball / blocked_ball / pitchout → ball; hit_by_pitch → hbp; called_strike → called; swinging_strike /
  swinging_strike_blocked / foul_tip → whiff; foul → foul; hit_into_play → inplay. Left out: bunts (any description
  containing "bunt", and balls in play whose `events` or `des` mention a bunt), intent_ball, automatic_ball,
  automatic_strike (no pitch), and anything else.
- Zone (rulebook: any part of the ball over the plate): |plate_x| ≤ 17/24 ft + 0.121 ft (ball radius) and
  sz_bot − 0.121 ≤ plate_z ≤ sz_top + 0.121. Away for the batter: x_away = plate_x for a right-handed batter,
  −plate_x for a left-handed batter (plate_x is from the catcher's view, first-base side positive).
- chase_down = below the zone (any distance) and horizontally within the zone's width; chase_up = above the zone by at
  most 1 ft and horizontally within the zone's width; chase_away = beyond the zone's away edge by at most 1 ft, with
  height inside the zone. Pitches off the corners diagonally, inside, or farther away are not used.
- Chase ratio denominator = every pitch of that kind and count group that has a location. Pull: band cell rate =
  (outcome count + 300 × the kind's band rate over all counts) / (cell pitches + 300).
- Run values: Statcast's `delta_run_exp` (filled for about 99.6% of Single-A pitches; batting side positive = runs
  allowed). `inplay_adj[kind][intent]`: within each count group, mean run value of the band's balls in play minus that
  of all the kind's balls in play; then averaged over count groups weighted by the band's balls in play in each, so a
  count mix difference is not read as a band effect. Not pulled (the prompt names no pull for it); row counts reported.
- B7: zone pitches; thirds of the zone above (height), lower, inner (x_away < −W/3) and outer (x_away > W/3), with W
  = the zone's half width and the height split in equal thirds of [sz_bot − 0.121, sz_top + 0.121]. Same or opposite
  side: `stand` vs `p_throws` (switch hitters are already one side in Statcast). Standard error of (third mean − all
  zone mean) clustered by game: a sandwich (linearised) estimate summing each game's influence, with the G / (G − 1)
  correction. No pull.

### B6 (wild pitch)
- wp[kind] = sum over the three below-zone height bands of (share of that kind's Single-A chase_down pitches in the
  band) × (MLB "any" rate = wild pitch or passed ball, per pitch with a runner on, in that band and kind). Bands are the
  file's own (`plate_z − sz_bot`: ≤ −1.0, −1.0 to −0.5, −0.5 to 0). Kinds: Fastball → FB, Curveball → CB, Slider → SL,
  Change-Up → CH. The file puts SV with curveballs; in the Single-A height mix SV counts as Slider (the B5 mapping).
  "other" = the four MLB kinds pooled (events / pitches per band) with the all-kinds Single-A chase_down height mix.

### Machine
- `v14_common.pool_map`, `WORKERS` = cores − 2, memory guard 48 GB, one math thread per worker (set before numpy
  loads). The only random draw is job 1's fold split (fixed seed); B7 standard errors are analytic, so no bootstrap seeds.

## A. Bars, written before the checks ran (assumptions Drew can change)
- **A1 (gate):** each within-season measure (pitcher ids with two throwing hands; hitter ids with both L and R not
  explained by a switch mark or both sides in one game; pitcher ids for two fielding teams in one game) under 1% of
  ids, in each season; hand or side matches for at least 97% of crossing ids (pitchers and hitters each); at most 3% of
  crossing pitchers (20+ fastball velocities each season) change mean fastball velocity by more than 8 mph. These
  checks catch only gross id mix-ups: two different pitchers share a throwing hand most of the time.
- **A2 (gate):** at least 99.5% of games pass test 1; at least 97% of slot steps in order (test 2); the outs check
  agrees for at least 97% of checked PAs (test 3).
- **A3 (reported, not a gate):** if fewer than 80% of pitches have a lineup spot, the report's first line says so.
