# V1.4 job 2: data checks, then the engine's data file (the bundle)

**Part A passes under Drew's A1 ruling (A2 passed; A3: 98.8% of pitches have a lineup spot). Part B stopped at B3:
the grade-slope rule cannot be done as written on HS data, so no bundle was built and there is no hash.**

Sections 0 and A (the choices and the bars) were committed in 8233ff6 before any check ran; section 0b (Part B
choices) in 1c80d2a before Part B ran. The results below came after.

## Part B stopped at B3 (Dec 5, 19:26)

**What happened.** B3 says: among HS pitchers with **at least 100 pitches of that kind in a season**, measure the spread
of log(O/E) between pitchers. HS showcase pitchers throw few off-speed pitches in a season, so almost nobody qualifies:

| Kind | Pitcher-seasons with 100+ pitches of it | (pitchers with 100+ over both seasons) |
|---|---|---|
| Fastball | 2,527 | 3,716 |
| Curveball | 4 | 21 |
| Slider | **1** | 4 |
| Change-Up | 2 | 2 |
| (all kinds, used for "other") | 5,756 | |

With one slider pitcher there is no spread to measure, so `g_ball["Slider"]` and `g_miss["Slider"]` came out as "not a
number" and the build refused to write the bundle (the canonical JSON forbids it). Curveball (4 pitchers) and
change-up (2) did produce numbers, but a spread from 2 to 4 pitchers means nothing. The prompt says "if anything cannot
be done as written, stop and report. Do not improvise." So I stopped. I did not try another threshold or look at any
g value.

**What did run, without error, in the same build (`python -m v14.bundle.build`, log
`$PITCHIQ_DATA/fits/v14/bundle_build_parallel.log`):** the 2026 guard (0 failures), every season assertion, B1 + B2
(the B2 stop rule did **not** fire: the build got past that check), B4, B4b, B5 + B6, B7. No pre-stated fallback
fired (no zero denominators in B5, no empty `inplay_adj`). Their numbers are not reported here: they belong with the
bundle, and the next run rebuilds them in about a minute. Nothing was written: no bundle, no app copy, no `B.json`.

**What Drew needs to decide (the rest is ready).** Counts only, to help choose; no g was computed at any of these:

| Kind | 20+ pitches | 30+ | 50+ | 100+ (as written) |
|---|---|---|---|---|
| Fastball | 21,555 | 18,504 | 12,199 | 2,527 |
| Curveball | 4,926 | 1,987 | 308 | 4 |
| Slider | 1,156 | 384 | 53 | 1 |
| Change-Up | 490 | 126 | 12 | 2 |

(pitcher-seasons with at least that many pitches of the kind; pooling both seasons per pitcher adds a little:
slider 1,290 / 505 / 98 / 4.)

Options, in my order of preference:
1. **Lower the cut, for example to 20 pitches of the kind in a season.** The method already subtracts each pitcher's
   sampling noise, which is exactly what makes small samples usable; the cut only keeps the noise term from swamping
   the spread. At 20 every kind has hundreds of pitcher-seasons.
2. Keep 100 for fastballs and use the all-kinds values for every other kind (as "other" already does). Simple, but it
   assumes off-speed spreads equal the fastball-dominated all-kinds spread.
3. Pool each pitcher's two seasons (still too thin at 100: slider 4, change-up 2).

Whatever Drew picks is a change made after seeing these counts (not after seeing any g), and the report will say so.

## A1 ruling (Drew, Dec 5)

**Drew changed the fastball-speed bar after he had seen the result.** His ruling (Dec 5, 19:10): the fastball-speed
measure counts only drops of more than 8 mph. His reasons: a shared id would show up as big drops about as often as big
gains, and HS pitchers gain speed between seasons. No pitcher is removed from the data.

Recount from the existing check output (nothing was rerun):
- `A.json`, A1 crossing: `velo_pitchers 2935`, `velo_abs_over_8 102`.
- The A1 detail line in this report (same data, written after the check): `gain > 8 mph 101, drop > 8 mph 1`
  (101 + 1 = 102, matching `A.json`).
- Under the ruling: 1 of 2,935 pitchers dropped more than 8 mph = **0.034%**, under the 3% bar.

Every other A1 measure passed as written (section 1). **So A1 passes under Drew's ruling, A2 passed, and Part B runs.**
The bar in section A below is left as it was written before the check; this section records the change.

## 1. The answers

**A1, one id = one person: FAILED, on one measure out of seven.**
- 3.48% of pitchers seen in both seasons changed their mean fastball velocity by more than 8 mph (102 of 2,935
  pitchers with at least 20 fastball velocities each season). The bar was at most 3%.
- 101 of those 102 threw *harder* in 2023, and only one threw more than 8 mph slower. The average pitcher gained 2.9 mph
  (spread 2.7 mph). The 1st to 99th percentile runs from −3.2 to +9.6 mph; the largest drop was −10.0 and the largest
  gain +15.9. This looks like teenagers getting stronger between seasons, not two people sharing an id. But the bar
  counted changes in both directions and was fixed beforehand, and the prompt says not to tune after a result. So
  this is a fail, and the call is Drew's (section 3).
- Every other A1 measure passed by a wide margin:

| Measure | 2022 | 2023 | Bar |
|---|---|---|---|
| Pitcher ids with two throwing hands | 0 of 12,247 (0%) | 1 of 12,826 (0.008%) | under 1% |
| Hitter ids with both L and R, not marked switch, not both in one game | 0 of 17,939 (0%) | 0 of 19,065 (0%) | under 1% |
| (for information) hitter ids marked switch | 672 | 676 | none |
| (for information) hitter ids with both L and R in one game | 0 | 0 | none |
| Pitcher ids pitching for both teams in one game | 1 of 12,543 (0.008%) | 1 of 13,209 (0.008%) | under 1% |

| Across 2022 → 2023 | Result | Bar |
|---|---|---|
| Throwing hand matches (3,663 pitchers in both seasons) | 100% | at least 97% |
| Batting side matches (6,110 hitters in both seasons) | 99.98% (the same without the S-matches-anything rule) | at least 97% |
| Fastball velocity change over 8 mph (2,935 pitchers) | **3.48%** | **at most 3%: fails** |
| (for information) fielding team appears in both seasons | 18.4% of 3,786 pitchers | no bar |

- These checks catch only gross id mix-ups: two different pitchers share a throwing hand most of the time. They are
  weaker than they look. Exactly zero hitters have both L and R in a season, and pitcher hands match 100% across
  seasons. That suggests hand and side are stored once per player id (from a roster or profile), not written down per
  game, so a hand check can hardly fail even if an id were shared. The velocity check is the only one here that looks
  at what the player actually did.

**A2, at-bats in game order: PASSED, all three tests.**
- Test 1 (inning and half never go backwards across the game): 8,954 of 8,955 games pass (99.99%; bar 99.5%). The one
  failure is game 883869 (2023).
- Test 2 (batting order cycles): 473,139 of 476,521 slot steps are in order (99.29%; bar 97%): 99.26% in 2022 and
  99.32% in 2023. 18 repeats after a caught stealing or pickoff ending were counted as in order. The commonest
  out-of-order step skips one spot (+2: 1,139 steps); then a repeat of the same spot (417) and a step back of one
  (267). Bad steps are spread thinly: 1,301 games have at least one, 14.7% of 2022 games and 14.3% of 2023 games, and
  no event stands out against its size (the top events are simply the biggest ones).
- Test 3 (the parser's own outs check): 306,894 of 309,737 checked PAs agree (99.08%; bar 97%). Failures **do bunch by
  season**: 98.43% agree in 2022 against 99.74% in 2023, and 38% of 2022 games have at least one disagreement against
  8% of 2023 games. Within 2022 they spread across the big WWBA events in proportion to their size (about 35 to 40% of
  each event's games). Most failing games miss only one or two of about 40 checks.

**A3, lineup spots (reported, not a gate):** 98.77% of the 1,863,724 bundle pitches have a lineup spot (98.73% in 2022,
98.80% in 2023), and so do 98.81% of the 505,503 PAs with a result. A side's highest spot is 9 in 18.1% of
games, 10 in 49.4%, 11 or more in 32.4%, 8 or less in 0.07% (none in 0.02%). So the "bottom" group (spot 6 and later)
usually holds five or six hitters.

**2. Part B did not run**, so there is no bundle, no hash and no B1–B7 results.

**3. What Drew needs to decide, and what I found that will block the next run**
- **The velocity bar.** The options are: keep it as written (then the data fails, and the V1.4 bundle needs another
  identity check or another source), or make it one-sided (a drop of more than 8 mph; 1 of 2,935 pitchers = 0.03%, which
  would pass), or move the threshold for gains. Changing it after seeing the result is Drew's call, not mine.
- **A conflict that would have stopped B8 anyway.** Contract section 4.3 says the engine reads "the bundle's spot
  table" (pro gain of up / down / in / away by app kind, count group and same or opposite side), and B7 builds it. But
  contract section 5 (the bundle's exact fields, which B8 must follow "exactly") has **no field for it**. Before the
  next run, the contract needs a field (for example `spot: { "<FB|SI|FC|SL|CB|CH>": { "<count group>": { "<same|opp>":
  { "<up|down|in|away>": [gain_runs, se] } } } }`), or B7 has to be dropped. I saw this while reading, before any check
  ran. Under "if this prompt and the contract disagree, stop and report", I would have stopped at B8.
- **A smaller mismatch, which I would have followed the prompt on:** spec section 8 says the runs table pulls thin
  cells with 200 pseudo-pitches, while this prompt (B4) says 50 PAs. They are about the same at roughly 4 pitches per PA,
  but the words differ.
- Choices I made that the prompt left open are all in section 0, committed before the checks. What I could not check:
  whether two players ever share one id when they also share a hand. Nothing in this data can show that apart from
  the velocity check.

## Commands and output

Setup: `git pull` (already up to date on `feat/v14-partner`), `PITCHIQ_DATA=C:\dev\pitchiq-data-final`.

Step 0: docs committed in 06bab1d ("docs: V1.4 spec rev 8, contract rev 6, plan rev 8"). Check of the first lines:
```
$ head -3 docs/SPEC_v14_frozen_standard_2026-12-02.md | grep -o "revision 8"
revision 8
$ head -3 docs/SPEC_v14_output_contract.md | grep -o "revision 6"
revision 6
```

The 2026 guard (run first):
```
$ python tests_guard_2026.py
  ok   clean int seasons pass
  ok   one 2026 int season raises
  ok   2027 raises
  ok   string seasons: '2026' raises
  ok   float seasons with NaN: 2026.0 raises
  ok   dates: a 2026 date raises
  ok   dates: 2025 dates pass
  ok   unreadable season raises
  ok   empty passes
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
```

The checks (log at `$PITCHIQ_DATA/fits/v14/bundle_checks.log`, full numbers in `$PITCHIQ_DATA/fits/v14/bundle/parts/A.json`):
```
$ python -m v14.bundle.checks
SEASON ASSERTION (A3 cache pitches): seasons = [2022, 2023]; rows by season = {2022: 923681, 2023: 940043}: OK
SEASON ASSERTION (A3 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (A1 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (A2 hs_pa): seasons = [2022, 2023]; rows by season = {2022: 253801, 2023: 256653}; guard_2026.check_rows: 510454 rows, none 2026+: OK
SEASON ASSERTION (A2 hs_game_qc): seasons = [2022, 2023]; rows by season = {2022: 4483, 2023: 4472}; guard_2026.check_rows: 8955 rows, none 2026+: OK
SEASON ASSERTION (A1 hs_pitch fastball velocities): seasons = [2022, 2023]; rows by season = {2022: 640036, 2023: 666710}; guard_2026.check_rows: 1306746 rows, none 2026+: OK
...
[18:50:14] A1 passed: False; A2 passed: True; A3 pitch spot share 0.9877
```

A1 (from A.json):
```
within 2022: pitcher_ids 12543, with_hand 12247, two_hands 0 (0.0), ids_with_B 12, two_fld_teams_one_game 1 (0.0000797),
             hitter_ids_with_side 17939, both_LR 0, marked_switch 672, both_in_one_game 0, unexplained 0 (0.0)
within 2023: pitcher_ids 13209, with_hand 12826, two_hands 1 (0.0000780), ids_with_B 15, two_fld_teams_one_game 1 (0.0000757),
             hitter_ids_with_side 19065, both_LR 0, marked_switch 676, both_in_one_game 0, unexplained 0 (0.0)
crossing:    pitchers 3663, hand_match 1.0; hitters 6110, side_match 0.99984 (strict 0.99984);
             velo_pitchers 2935, change mean +2.888, sd 2.708, |change| > 8: 102 (0.03475);
             percentiles 1% -3.21, 5% -1.34, 25% +1.12, 50% +2.80, 75% +4.59, 95% +7.54, 99% +9.61;
             fld team in both seasons (info) 0.184 of 3786
passed: false
detail (same data, afterwards, for the report only): gain > 8 mph 101, drop > 8 mph 1, min -10.03, max +15.93
```

A2 (from A.json):
```
t1: games 8955, fail 1, pass_share 0.99989, examples ['883869']; by season 2022 0 / 4483, 2023 1 / 4472
t2: steps 476521, in_order 473139, share 0.99290 (2022 0.99261, 2023 0.99319); repeats after CS / pickoff counted in order 18;
    bad step sizes: +2: 1139, 0: 417, -1: 267, +3: 203, -2: 184, -8: 179, -9: 136, +4: 129, -3: 103, -4: 101;
    games with any bad step 1301 (2022 661 / 4483 = 0.147, 2023 640 / 4472 = 0.143)
    first 20 bad steps (game, prev idx -> idx, prev slot -> slot): 531303 26->28 6->8; 531316 29->33 7->7; 531316 37->38 2->4;
    531354 37->38 8->7; 531354 38->39 7->1; 531356 7->8 3->3; 531356 16->17 8->1; 531356 19->20 3->3; 531398 35->44 8->1;
    531458 2->3 3->5; 531458 11->15 9->9; 531460 48->55 3->5; 535946 3->4 4->7; 535946 4->5 7->6; 535946 5->6 6->5;
    535946 6->7 5->8; 535947 43->48 7->9; 535955 3->4 4->11; 535955 4->10 11->6; 535955 11->12 7->5
    top events by games with a bad step: 2022 WWBA 15U 232 / 1273; 2022 WWBA 17U 183 / 1335; 2023 WWBA 16U 178 / 1325;
    2022 WWBA 16U 164 / 1186; 2023 WWBA 15U 163 / 1085; 2023 WWBA 17U 151 / 1179; 2023 WWBA Underclass WC 63 / 338;
    2023 WWBA WC 41 / 236; 2022 WWBA 18U 35 / 236; 2022 WWBA WC 22 / 239
t3: checked 309737, agree 306894, share 0.99082 (2022 0.98425, 2023 0.99739); games with a disagreement 2079
    (2022 1700 / 4483 = 0.379, 2023 379 / 4472 = 0.085)
    first 20 games (checked / agree): 531291 39/37; 531293 38/37; 531294 38/37; 531295 26/25; 531297 49/47; 531298 40/38;
    531302 50/48; 531304 41/40; 531307 40/38; 531308 38/37; 531311 35/32; 531314 41/40; 531321 37/35; 531323 40/38;
    531332 36/33; 531335 38/37; 531337 38/37; 531348 52/51; 531354 38/37; 531355 40/38
    top events: 2022 WWBA 15U 498 / 1273; 2022 WWBA 17U 470 / 1335; 2022 WWBA 16U 455 / 1186; 2023 WWBA 15U 103 / 1085;
    2023 WWBA 17U 99 / 1179; 2022 WWBA 18U 96 / 236; 2022 WWBA WC 90 / 239; 2023 WWBA 16U 87 / 1325;
    2022 PG HS Showdown 40 / 84; 2023 WWBA Underclass WC 39 / 338
passed: true
```

A3 (from A.json):
```
pitches 1863724, with a spot 0.98769 (2022 0.98732, 2023 0.98805); PAs with a result 505503, with a spot 0.98807;
sides 17910, highest spot <= 8: 0.0007, 9: 0.1808, 10: 0.4939, >= 11: 0.3244, none: 0.0002; under 80%: no
```

Not run (A1 failed): Part B (B1–B8), the win-table checks and the bundle loader test.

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

## 0b. Part B choices added Dec 5 (night), fixed before any Part B result was looked at

Section 0 still holds. These add to it, written while coding Part B (`v14/bundle/build.py`) and committed before it ran.
- **The prompt's rules are contract revision 7.** Its section 5 now has `spots`, so the gap reported in section 3 is
  closed. Key: `"<app kind>|<count group>|<same|opp>"`, with every count group, including `behind` (1-0, 2-0, 2-1, 3-0,
  3-1 together; the engine never uses a spot at 2-0, 3-0 or 3-1).
- **Same numbers one at a time (replaces the B1 + B2-only check in section 0 with a larger one):** the whole build runs
  twice: once with `pool_map` (five tasks in parallel: B1+B2, B3, B4, B5+B6, B7; then B4b in a worker), once with every
  task in one process, one after another. The two bundle hashes must match. B1 (A's and the cross-fitted chances'
  SHA-256 of their bytes, k) and B2 (both betas, full precision) are printed side by side.
- **B2 stop rule** is checked before anything is written. If it fires, the B1/B2 numbers go to `parts/B_stopped.json`
  and no bundle is written.
- **B2, for comparison only:** the typical shift in percentage points computed as job 1 did (`typical_pp`; x2's change =
  its SD over pitches whose pitcher had thrown that type earlier in the game; x4's = 1), at the pooled overall rates.
- **B4 `Dinplay`:** "that PA's last pitch" = its highest `pitch_no` among the pitch rows `D` uses (letters B, K, S, F, X,
  H in a counted half, with a valid count, outs, bases and runs). An in-play PA with no such row is left out (counted
  in the report). If a `Dinplay` `any` cell were empty it would take `Dpa`'s `any` cell (reported if it happens).
  `hs_pa` rows without an inning or half belong to no half and are left out. Runs below 0 (none expected) count as 0.
- **B4 win-table checks:** "a 10-run lead after the 5th" = the home team leading by 10 when the bottom of the 5th ends
  (home's chance); the away team leading by 10 there is reported too. "Never falls as the lead grows" is checked on every
  stored `win.E` cell (the fielding team's side, which the engine reads).
- **B4 group effect:** for every (outs, bases), the expected runs of `Dpa` with `heart` up and with `top` up, minus with
  `bottom` up.
- **B5 rows:** Statcast rows with no `pitch_type` are left out (in HS terms they are "missing", which the bundle leaves
  out), not put in "other". KN, FA, SC, EP, PO, FT and anything else with a type → "other". Chase ratios use every
  located pitch; `inplay_adj` and B7 use pitches whose `delta_run_exp` is filled. The build asserts that home runs have a
  positive mean `delta_run_exp` (batting side positive = runs allowed); if not, it stops.
- **B5 zero denominators:** if an outcome never happens among all pitches of a kind × count group (possible only in thin
  "other" cells), that cell's denominator is pulled the same way as the band (300 pseudo-pitches toward the kind's
  all-pitch rate over all counts), so no ratio is infinite. Every cell where this happens is listed in the report. If a
  kind × intent has no band balls in play with a run value, `inplay_adj` = 0 and it is listed.
- **B6:** the Single-A `chase_down` height mix uses every `chase_down` pitch of that kind (all counts, runners on or not).
  `json.load` has to parse the whole wild-pitch file; the code then keeps only `seasons` and the `MLB` section and drops
  the rest at once. The HS section is never read by any code line.
- **Hash:** `json.dumps(everything but "hash", sort_keys=True, separators=(",", ":"), allow_nan=False)` (Python writes
  floats with `repr`; default ASCII escaping), SHA-256 of its UTF-8 bytes. The file on disk is written with sorted keys
  and an indent of 1; layout does not enter the hash. `code_commit` = `git rev-parse HEAD`; the build refuses to run if
  `v14/bundle`, `v14/job1`, `hitter_data` or `run_tables.py` have uncommitted changes, so `code_commit` is the commit
  that holds the code that built it.
- **No player id:** every key (and each `|`-separated part of a key), string value and whole-number value in the bundle
  is compared with every HS 2022 / 2023 id (cache `pid` / `bid`, `hs_pa` `pitcher_id` / `batter_id`) and every Single-A
  2021–2025 `batter` / `pitcher` / `fielder_2` id. Any match stops the build; the loader test repeats the check.
- **`SOURCES.md`** (`v14/bundle/`): for each bundle field, its source, seasons and row counts, filled in from the build's
  own output after it runs.

## 0c. B3 as replaced by Drew (Dec 5, night), fixed before any B3 result was looked at

Drew removed the 100-pitch cutoff after seeing only how many pitchers qualified at each cutoff (the counts table
above), not any g value or spread. This section replaces the B3 part of section 0; everything else in 0 and 0b holds.
- **Unit:** pitcher-season (pitcher id ≠ 0; id 0 means "not known" in the cache and is not a pitcher) with **at least
  one** pitch of that kind. O = his pitches of the kind with the outcome; E = sum of B1's base chance (model A, pooled
  2022 + 2023) over those pitches. E > 0 always (A is a smoothed table), asserted.
- **Spread:** r = O / E per pitcher-season (a pitcher with O = 0 has r = 0, no adjustment). Weighted mean m = Σ E r / Σ E
  (= Σ O / Σ E). Weighted variance = Σ E (r − m)² / Σ E (the plain weighted form, no small-sample correction: with
  thousands of pitcher-seasons it makes no difference). Noise = Σ E (1 / E) / Σ E = (number of pitcher-seasons) / Σ E,
  as the prompt writes it. Spread = variance − noise; if negative it is set to 0, g = 0, and the report says so.
- **g** = ½ √spread, for `ball` (→ `g_ball`) and `whiff` (→ `g_miss`).
- **"other"** = the all-kinds values: each pitcher-season's pitches of every type (missing included, as before), at least
  one pitch.
- **Grade effects** reported as in section 0 (the kind's HS outcome mix over all counts, one grade at a time).
- **Code check added:** B3 refits model A itself (as before); the build now asserts that its table is byte-identical to
  B1's (SHA-256), so E uses exactly the bundle's base table.

## A. Bars, written before the checks ran (assumptions Drew can change)
- **A1 (gate):** each within-season measure (pitcher ids with two throwing hands; hitter ids with both L and R not
  explained by a switch mark or both sides in one game; pitcher ids for two fielding teams in one game) under 1% of
  ids, in each season; hand or side matches for at least 97% of crossing ids (pitchers and hitters each); at most 3% of
  crossing pitchers (20+ fastball velocities each season) change mean fastball velocity by more than 8 mph. These
  checks catch only gross id mix-ups: two different pitchers share a throwing hand most of the time.
- **A2 (gate):** at least 99.5% of games pass test 1; at least 97% of slot steps in order (test 2); the outs check
  agrees for at least 97% of checked PAs (test 3).
- **A3 (reported, not a gate):** if fewer than 80% of pitches have a lineup spot, the report's first line says so.
