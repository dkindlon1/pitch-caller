# V1.4 job 9: setups, profiles, setup labels and setup spots

Branch `feat/v14-partner`. Code commits `067a9c55` (bundle step) and `a63e9cd0` (engine, tests, bundle copy), plus this
report's commit. Bundle `bf8e56d9…` (was `1c1d1a16…`). Nothing touches production, `main`, tags or V1.3's `app/engine.js`.

## The answer

- **Everything from job 8 is in the bundle and the engine.** That is every Part A setup term (1, 2, 3, 4, 5, 6, 7, 9),
  436 terms, every Part B profile term (198) and both doors. No term was dropped.
  - Each term's size is job 8's aimed measured change, pulled by n / (n + k).
  - Setups 1, 2, 3, 4, 7 and 9 also get the small positive starting weight: 0.0017 runs per payoff pitch × (1 − n / (n + 266.7)).
  - The 23 zero-pitch terms (all setup 6 tag pairs) have ratio 1, in-play 0 and value 0.
- **Setups decide close calls and label them.**
  - A close call that finishes a setup is drawn first. If none does, a close call that starts one.
  - Doors, then setup starts, then the pro table set strike spots.
  - Every call that finishes or starts a setup, or is a door, carries a plain-words line.
- **All 28 tests pass** (the 20 existing, with the changes Drew approved, plus 21–28). Coach checks (19) and the walk option (20) hold. Guard: 0 failures.
- **The thing to look at first: "starts a setup" tilts close calls toward the fastball.**
  - Almost every fastball strike starts setups 1 and 2, so when a fastball strike is close, the draw is made among fastballs.
  - On the job 6 situations, 15 of 32 calls changed. 5 changed pitch, every one from a curveball to a fastball strike: the 3-1 and 3-0 rows and the 2-1 power-5 row.
  - At "behind" counts, curveball calls went from 5 of 12 to 0.
  - In test 28's 16,947 random calls, the "starts" pool decided 7,551 and the "finishes" pool 2,673.
  - This is what 2c says. Contract 4.1's "nothing favours the fastball" no longer holds for close calls. Drew should decide whether "starts" should act this widely.
- **Data against the ideas (Part 3):**
  - Overall: 4 of the 15 terms of setups 1, 2, 3, 4, 7, 9, plus the S6 kind pair FB → SL and 33 S6 tag pairs (most of them thin), have stored ranges entirely above 0. Both doors are clearly good.
  - In the read-through: 3 rows (38, 39, 41).
  - All of them are still in the engine (Drew, Dec 7).

## What Drew decided during the job (asked, answered, followed)

1. **Count mixes and HS inputs.** The pulled value needs each term's count-mix outcome worth, and setups 3/4/5 need the HS shifts, rates and count mix. `setups_measured.json` doesn't carry these.
   - They are read, read-only, from job 8's value-stage files `$PITCHIQ_DATA/fits/v14/job8/value.json` and `main.json`.
   - With every pull weight at 1, the code gives back job 8's stored values: pro within 1.75e-4 per 100 (the JSON's 6-digit rounding), HS exactly.
2. **`aim` on game_log entries:** `aim: { intent, spot } | null` (contract 2.1). Missing means no area.
3. **`starts` label for setups 1 and 2:** the base term with payoff intent `strike` (the one 2d.2 compares).
4. **A call that starts 1, 2 and 7:** the 1-vs-2 comparison decides the spot.
5. **The test conflict.** Tests 2, 3, 4, 11 and 14 assumed the draw is over the whole close list and that spots come only from the pro table. Changes made:
   - `draw.close` stays the whole close list, with weights exactly as before. Each entry now carries `finishes` (term ids) and `starts` (setup numbers).
   - `draw.among` names the pool the draw was made among.
   - Tests 2, 3 and 14 now replay and count inside that pool.
   - Test 11 checks door and setup spots per 2d.
   - Tests 4 and 19 are unchanged.

## Part 3: data that goes against the ideas (for Drew)

### 3.1 Overall: every setup term and door whose stored 90% range is entirely above 0 (costs runs)

Runs allowed per 100 payoff pitches; negative is good for us. **Every one of these is still in the engine (Drew, Dec 7:
"they're still all like applicable… because the theory is there").** "Pulled" is the size the engine uses.

| Term | Pitches | Stored value [90%] | Pulled value [90%] |
|---|---|---|---|
| S1 base: FB up → off-speed chase_down | 60,976 | +0.344 [+0.297 to +0.391] | +0.343 [+0.296 to +0.390] |
| S2 base: FB in → off-speed chase_away | 16,835 | +0.139 [+0.086 to +0.192] | +0.137 [+0.085 to +0.190] |
| S2 bonus: run/cut in → sweeper/fade strike | 706 | +0.475 [+0.111 to +0.839] | +0.406 [+0.095 to +0.718] |
| S4 base: two off-speed → fastball (HS size) | 185,211 | +0.435 [+0.263 to +0.606] | +0.434 [+0.263 to +0.605] |
| S6 kinds: FB → SL | 172,224 | +0.576 [+0.392 to +0.761] | +0.576 [+0.391 to +0.760] |
| S6 tags: SI two-seam → SL gyro | 4,758 | +1.190 [+0.515 to +1.865] | +1.155 [+0.500 to +1.810] |
| S6 tags: SI two-seam → SL tight | 10,375 | +0.537 [+0.024 to +1.050] | +0.528 [+0.024 to +1.031] |
| S6 tags: SI two-seam → SL sweeper | 2,731 | +0.938 [+0.011 to +1.866] | +0.883 [+0.010 to +1.755] |
| S6 tags: CB sweeping → CH fade | 2,896 | +1.119 [+0.226 to +2.012] | +1.063 [+0.215 to +1.912] |
| S6 tags: SI drop → FB runs | 2,039 | +1.296 [+0.226 to +2.365] | +1.168 [+0.204 to +2.132] |
| S6 tags: SI drop → CB sweeping | 2,024 | +1.258 [+0.178 to +2.338] | +1.161 [+0.165 to +2.158] |
| S6 tags: CB sweeping → SL sweeper | 2,037 | +1.697 [+0.478 to +2.917] | +1.587 [+0.446 to +2.727] |
| S6 tags: CH fade → CB sweeping | 1,866 | +1.343 [+0.175 to +2.510] | +1.279 [+0.167 to +2.392] |
| S6 tags: SL tight → CH firm | 1,361 | +1.664 [+0.404 to +2.924] | +1.486 [+0.361 to +2.610] |
| S6 tags: CH firm → SL gyro | 991 | +1.830 [+0.307 to +3.354] | +1.685 [+0.282 to +3.088] |
| S6 tags: CB slow → SL sweeper | 828 | +2.363 [+0.660 to +4.066] | +2.026 [+0.566 to +3.487] |
| S6 tags: FB straight → CH firm | 825 | +1.700 [+0.172 to +3.227] | +1.482 [+0.150 to +2.814] |
| S6 tags: SL gyro → CH split | 821 | +2.082 [+0.560 to +3.605] | +1.795 [+0.482 to +3.107] |
| S6 tags: CH fade → FC big | 641 | +2.361 [+0.356 to +4.365] | +2.067 [+0.312 to +3.821] |
| S6 tags: CH firm → FB runs | 622 | +2.599 [+0.680 to +4.518] | +2.121 [+0.555 to +3.686] |
| S6 tags: SI drop → FC big | 480 | +2.582 [+0.102 to +5.062] | +1.981 [+0.078 to +3.885] |
| S6 tags: FB rides → CH firm | 431 | +3.304 [+1.197 to +5.412] | +2.543 [+0.921 to +4.164] |
| S6 tags: FC ride → SI two-seam | 422 | +2.575 [+0.090 to +5.061] | +1.813 [+0.063 to +3.563] |
| S6 tags: CB 12-6 → FC big | 271 | +3.453 [+0.165 to +6.741] | +2.119 [+0.101 to +4.138] |
| S6 tags: CB power → CH fade | 67 | +9.989 [+1.758 to +18.219] | +3.837 [+0.675 to +6.998] |
| S6 tags: CB power → SI drop | 55 | +8.450 [+2.000 to +14.901] | +3.013 [+0.713 to +5.313] |
| S6 tags: SI drop → CB slow | 49 | +6.155 [+1.019 to +11.290] | +1.766 [+0.292 to +3.239] |
| S6 tags: CH fade → CB power | 35 | +6.153 [+1.017 to +11.289] | +1.067 [+0.176 to +1.957] |
| S6 tags: SL slurve → CH drop | 32 | +5.193 [+1.139 to +9.247] | +1.257 [+0.276 to +2.239] |
| S6 tags: SL slurve → CB 12-6 | 29 | +12.762 [+2.786 to +22.738] | +2.612 [+0.570 to +4.653] |
| S6 tags: SI run → CH split | 24 | +10.160 [+4.833 to +15.486] | +1.955 [+0.930 to +2.980] |
| S6 tags: FB cuts → SI drop | 20 | +10.068 [+4.545 to +15.590] | +1.933 [+0.873 to +2.993] |
| S6 tags: CH split → FB cuts | 10 | +4.847 [+0.387 to +9.306] | +0.299 [+0.024 to +0.575] |
| S6 tags: CB power → FB runs | 9 | +4.142 [+3.317 to +4.967] | +0.075 [+0.060 to +0.091] |
| S6 tags: FC ride → SL gyro | 4 | +17.411 [+16.350 to +18.473] | +0.415 [+0.390 to +0.440] |
| S6 tags: FB straight → FC ride | 1 | +14.422 [+14.116 to +14.728] | +0.077 [+0.076 to +0.079] |
| S6 tags: CB power → CH drop | 1 | +1.359 [+1.325 to +1.393] | +0.013 [+0.013 to +0.014] |
| S6 tags: FC ride → FB straight | 1 | +1.261 [+1.247 to +1.275] | +0.016 [+0.015 to +0.016] |

- **Doors:** neither door costs runs. Front door (opposite side): −0.915 [−1.077 to −0.754]. Back door: −1.069 [−1.173 to −0.965].
- **Setups 5 and 6** change chances only. They never decide a close call or make a label.
- **The S6 tag-pair ranges with very few pitches** (1–67) come from job 8's sandwich on tiny cells. The pull shrinks their size in the engine to 0.01–3.8 runs per 100.

### 3.2 Specific instances: read-through rows where a setup decided the call and its applying base term costs runs

"Decided" means the draw was made among the finishing calls and that pool was smaller than the close list.

| Row | Situation | Call | Finishes | Stored value [90%] |
|---|---|---|---|---|
| 38 | Setup 4: two off-speed, then the fastball | Fastball strike, spot in (setup) | S4 base | +0.435 [+0.263 to +0.606] |
| 39 | Setup 7 situation (fastball high with two strikes) | Curveball chase down | S1 base chase_down: the pitch before was aimed up, so setup 1 finishes too, and the draw picked it | +0.344 [+0.297 to +0.391] |
| 41 | Front door: sinker to a lefty | Sinker strike, spot in (door) | S4 base (two changeups before it) | +0.435 [+0.263 to +0.606] |

Rows decided by a start: all 15 (job 6 rows) started setup 2's strike term, whose range includes 0 (−0.064 to +0.018). So none qualifies.

## Tests

Guard (`python tests_guard_2026.py`), run first:

```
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

Bundle check (`python -m v14.bundle.test_bundle`), last lines:

```
  ok   settings as in the contract
  ok   setups: 436 terms of setups 1-7 and 9 (job 8 Part A), ratios > 0, values, start_share for 1, 2, 3, 4, 7, 9
  ok   profiles: 198 terms (44 platoon, 88 location, 66 chase), ratios > 0
  ok   doors: front and back, opposite side, five counts
  ok   no player id in the bundle (checked 75,913 HS and Single-A ids against every key, string and integer)
0 failures
```

`node app/engine_v14_test.js` (58 s; full output in `v14/job9/test_run.txt`; test 19/20 report lines left out here):

```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (53 calls checked, alpha per call 1.89e-5, smallest p 4.88e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 195)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (...)
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1432 strike calls, 0 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.652 ms, slowest 11.195 ms)
ok   14 reason lines (803 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (...)
ok   17 the game changes the call only through the numbers (REPORT + code search) (...)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 105 with the option, 107 lines checked)
ok   21 a close call that finishes a setup is picked (...) (12 of 384 situations had exactly one finishing call; it was picked on every seed and labelled s1_base_chase_down)
ok   22 a fastball strike with no setup in this at-bat starts one and gets its spot (2d.2); a door comes first (689 setup spots (all in: setup 2's strike term -0.0230 vs setup 1's -0.0012), 215 front doors)
ok   23 a null aim on the pitch before: setups 1, 2 and 7 never apply (7200 calls checked)
ok   24 a null or empty shape: only base terms apply (7200 calls, 7044 with base terms only)
ok   25a starting weight: a setup term with n = 0 adds exactly setup_start_runs x L; a very large n adds almost nothing (n = 0 adds 1.4640e-4 (= 0.0017 x L 0.0861); n = 1e12 adds 3.91e-14; decided game -0.0017 runs)
ok   25 door spots: the five counts, opposite side only (54 kind x side x count cells checked)
ok   26 a bundle missing setups, profiles or doors is refused with a clear error (three missing fields refused; empty lists load)
ok   27 a log whose replayed count doesn't match: setups 7 and 9 don't apply, and the result says so (...)
     28 REPORT 16947 calls: draw among finishers 2673, among starters 7551; door spots 1065, setup spots 2402
ok   28 20,000 random situations with random game logs: hard rules, spots, same inputs same result (...)
ALL TESTS PASSED
```

- **Test 11's zero pro-data spots is not new:** job 7's run also had 0 of 1,393. The spot table rarely clears its 0.010-run and 2-SE bar.
- **Test 22 strike spots:** setup starts now give strike calls `in` almost always, because setup 2's strike term (−0.023) beats setup 1's (−0.001).

## Tilt check (Part 5.2)

Job 6's 32 read-through situations, seed 20261205, job 7's engine and bundle (`71cc142`, bundle `1c1d1a16`) against this job's. Full table: `v14/job9/tilt.md`; script: `node v14/job9/tilt.js`.

- **Calls changed** (pitch, intent or spot): **15 of 32.** Pitch or intent changed in 5. The other 10 kept the fastball strike and gained spot `in` from a setup start.
- **A setup decided the call** (the setup pool was smaller than the close list): **15.** The draw was made among setup calls in 21; in 6 of those, every close call was already a setup call.
- **No setup finished in these rows,** because their logs hold earlier hitters' pitches. No door either: same-side hitters, or no SI/SL/FC strike call.

| Count group | Calls | Job 7 | Job 9 |
|---|---|---|---|
| first | 4 | FB 4 / strike 4 | FB 4 / strike 4 |
| ahead | 1 | SL 1 / strike 1 | SL 1 / strike 1 |
| even | 8 | FB 6, CB 2 / strike 8 | FB 6, CB 2 / strike 8 |
| behind | 12 | FB 5, SL 2, CB 5 / strike 11, chase_up 1 | FB 10, SL 2 / strike 11, chase_up 1 |
| two_strikes | 7 | SL 1, CB 6 / strike 2, chase_down 5 | SL 1, CB 6 / strike 2, chase_down 5 |

The 5 pitch changes were all curveball strike → fastball strike:

- Rows 19 and 20: the 3-1 pair.
- Row 21: the 2-1 power-5 hitter.
- Rows 31 and 32: the two 3-0 walk spots.

## Read-through (Part 5.3)

`v14/READTHROUGH_job9.md` has 42 rows, every one marked "proposed": job 6's 32 plus 10 new ones. Script: `node v14/job9/readthrough.js`. New rows 33–42, at seed 20261205:

| # | Set-up | Call | Spot (source) | Label |
|---|---|---|---|---|
| 33 | Setup 1 | Curveball strike | — | finishes S1 (strike) |
| 34 | Setup 1 bonus (riding FB up; 12-6 CB, split) | Curveball strike | — | finishes S1 (strike); the bonus term applies too |
| 35 | Setup 2 | Slider strike | — | finishes S2 (strike) |
| 36 | Setup 2 bonus (hard cutter in to a lefty) | Changeup strike | — | finishes S2 (strike) |
| 37 | Setup 3 (fastball, then changeup) | Fastball strike | in (setup) | starts S2: the changeup was not close |
| 38 | Setup 4 | Fastball strike | in (setup) | finishes S4, starts S2 |
| 39 | Setup 7 | Curveball chase down | chase down | finishes S1 (chase down); the S7 fastball chase-up was not drawn |
| 40 | Setup 9 | Curveball strike | — | finishes S9, starts S4 |
| 41 | Front door | Sinker strike | in (door) | finishes S4, starts S7, front door |
| 42 | Back door | Slider strike | away (door) | finishes S2, back door |

A note on the job 6 rows: their counts are not 0-0, but this at-bat has no pitches in the log. So the result notes that the
log doesn't add up to the count, and setups 7 and 9 are off for those rows (Part 2's replay rule).

## Label sentences for Drew (proposed wording; `why.setup.line` joins them in this order)

| When | Sentence |
|---|---|
| Finishes S1, chase down | Finishes the setup: fastball up, now the off-speed pitch below the zone. |
| Finishes S1, strike | Finishes the setup: fastball up, now the off-speed pitch for a strike. |
| Finishes S2, chase away | Finishes the setup: fastball in, now the off-speed pitch off the outside edge. |
| Finishes S2, strike | Finishes the setup: fastball in, now the off-speed pitch for a strike. |
| Finishes S3 | Finishes the setup: fastball, now the changeup. |
| Finishes S4 | Finishes the setup: two off-speed pitches, now the fastball. |
| Finishes S7 | Finishes the setup: fastball high in the zone, now the fastball above it. |
| Finishes S9 | Follows the first-pitch breaking ball he took for a strike. |
| Starts S1 | Good setup pitch: fastball up sets up the off-speed pitch down. |
| Starts S2 | Good setup pitch: fastball in sets up the off-speed pitch away. |
| Starts S3 | Good setup pitch: sets up the changeup next. |
| Starts S4 | Good setup pitch: second off-speed in a row sets up the fastball. |
| Starts S7 | Good setup pitch: fastball high in the zone with two strikes sets up the fastball above it. |
| Starts S9 | Good setup pitch: a first-pitch breaking ball for a strike sets up the 0-1 pitch. |
| Front door | Front door sinker: starts at his hip, comes back over the inside corner. |
| Back door | Back door: starts off the outside edge, comes back over the outside corner. |

The sentences are fixed: they say "off-speed pitch", not the pitch's name. The reason line also adds "Of the close calls, this one finishes (starts) a setup." or "Mixing only among the close calls that finish (start) a setup." whenever the setup rule narrowed the draw.

## Part 6: inventory for setups 10 and 11 (read-only; app code and `supabase/` migrations only)

**Storage model.**

- IndexedDB stores are listed in `app/db.js:32-37`.
- `app/sync.js:26` pushes each store to a Supabase table of the same name.
- Each Supabase table is one jsonb `doc` plus generated columns `pitcher_id`, `game_id`, `updated_at`, `deleted_at` (`supabase/migrations/20261103000000_pitch_caller.sql:123-140`).

**Each pitcher's past sequences and results.** `events`, `type` = "pitch": one record per pitch. Built at `app/index.src.html:455-475` and `:565-567`; written by `logEvent` at `app/roster.js:348-357`, or queued and written at `:379`. Fields:

- **Order:**
  - `seq`: one running order for pitches and plays (`roster.js:352`).
  - `n`: the game pitch number.
  - `end` / `paEnd`: the at-bat's last pitch.
  - `slot`: the lineup slot.
  - `sit.batters_faced`.
  - `sit.pa_log`: the earlier pitches of this at-bat as [pitch, target, result, landed cell, contact, read] (`index.src.html:280, 507`).
  - `sit.last`: the previous pitch as [pitch, target, result] (`:572`).
- **Pitch:**
  - `pitchId`, `pitchName`, `kind`.
  - `thrown` / `thrownId`, on a cross-up.
  - `ars`: an arsenal snapshot that includes `shape` (`learn.js:42-43`).
- **Aim:**
  - `quad`: the called spot.
  - `glove`: the catcher's set-up cell (`index.src.html:439`).
  - `v08.intent`, `v08.mechanism`, `v08.why`.
  - `mix` / `styledMix`: the engine mix.
- **Landing:**
  - `locCell`: a 5×5 cell.
  - `loc`: heart, edge, off or noncomp (`index.src.html:39-44`).
  - Both are editable later via `editEvent` (`roster.js:388-396`).
- **Count and situation:** `count`, `inning`, `outs`, `sit` (balls, strikes, bases, margin, pitch_count, same_side).
- **Result:** `res`, `out`, `contact`, `read`, `wp`, `runs`, `pred`.
- **Who:** `hitterId`, `bs` (batter side), `ph`, `pitcherId`, `catcherId`, `gameId`, `ts`. The date is on `games.date` (`roster.js:292`).
- **Source:** `choice` (engine, coach or recall), `coach`, `shaken`, `v`.
- **Supabase columns generated from `doc`:**
  - `events.type` (`pitch_caller.sql:155`).
  - `radar`, `engine_v08` (`20261112120000_v08_inputs.sql:13-14`).
  - `intent`, `intent_mechanism`, `why_line` (`20261112120100_v09_intent.sql:4-6`).
  - `style_applied`, `has_mix` (`20261118000000_build1_logging.sql:15-16`).
- **Also stored:**
  - `sessions.pitches[]`: bullpens, in order, with no at-bats (`roster.js:200`).
  - `upload_pitches`: TrackMan/Rapsodo, with no hitter, at-bat or target (`20261110000000_uploads.sql:30-48`).
  - `learned` "v2:<pid>": profile, served, leans (`roster.js:245-257`).
- **Can order be rebuilt?** Yes, for game pitches: group by `gameId`, split at-bats on `end` and `slot`, then sort by `seq` or `n`. There is no explicit at-bat id or previous-pitch id.

**Each hitter's results by location or zone.**

- Per pitch: `events.hitterId` with `quad`, `locCell`, `loc`, `res`, `contact`, `bs`. This is the only raw per-location data.
- `learned` "h2:<hid>" (`roster.js:278`):
  - `damage["FB"|"OS"]` and `damage["<kind>|<quad>"]` hold [score, weight]. They are keyed by the **called** spot, not the landing cell (`learner.js:716-723`).
  - `grades.{c,w,d}` (`learner.js:744`).
- `hitters` fields:
  - `zone`: "r,c" → hot or cold, from scouting or CSV only (`import.js:269-276`, `roster.js:811`).
  - `ratings` (`import.js:259-263`).
  - `scoutTags` (`index.src.html:1708-1709`, `roster.js:809`).
  - `grades` and `crowd` (`index.src.html:1699, 1701`). On Supabase these are `grade_contact`, `grade_power`, `grade_eye` and `crowds_plate` (`v08_inputs.sql:9-12`).
  - `stats` (`roster.js:828`).
- `opp_suggestions` (`hitter_id`, `kind`, `key` e.g. "3,3", `value`, `evidence`, `n`) is defined at `20261119000000_opponent_db.sql:51-68`. It is written by a server job that is not in app/.
- `packs.hitters[id]` snapshots damage, grades and scoutTags per game (`roster.js:321-323`).

**Gaps:**

- No at-bat id.
- No per-hitter results by landing cell; it would have to be rebuilt from `events`.
- `hitters.zone` never comes from game results.
- Older migrated games (`legacy: true`) lack `sit` and `locCell`.

## Anything not done exactly as written, and readings taken

1. **Asked and answered** (above): the value-stage files as the source; the `aim` field; the `starts` term; the 1+2+7 spot; how tests 2, 3, 11 and 14 changed.
2. **Δp of a term** is the value stage's joint six-outcome change: f × (`shifted`(p, landed shift) − p).
   - The JSON's `aimed_pp` columns are single-outcome sizes with no hbp, so they were not used. The value stage didn't use them either.
   - n for the HS rows (setups 3, 4, 5) is the term's pro pitch count, the JSON's `pitches`.
3. **Bundle encoding of job 8's Part A table.**
   - The schema's `setup`/`payoff` objects gained `number`, `setup.result` (S9 `called`), `setup.pitches` (S4 = 2), `setup.area` = `zone_up` (S7) and `pairs`.
   - The bonus terms of setups 1, 2, 3, 6 and 7 pair a setup tag with a payoff tag, and S2 also with a side. Separate tag lists could not hold that.
   - Every term's `side` is "any"; S2's bonus carries its side per pair.
   - Doors in the bundle are the two opposite-side rows only, as specified.
4. **Pulled ranges.** The range is stored low then high after scaling. The ratio was never negative here: pulled and stored always had the same sign.
5. **"The pitch before that" (setup 4)** must also be by the current pitcher.
6. **Earlier pitches' tags** come from the arsenal pitch with that name and kind.
7. **The count-replay note** appears whenever the replay misses the count, including when this at-bat has no logged pitches.
8. **The door label** is given when the door sets the spot. A coach spot means no door.
9. **Extra output, information only:**
   - `why.setup.terms`: the applying term ids.
   - `why.setup.location`: the location-profile hint from 2d.
   - `explain(...).setup`: the worked numbers.
10. **Files.**
    - The job 5 bundle at `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json` is kept unchanged (job 8 reads it). The new bundle is `bundle_v14_job9.json` plus the app copy.
    - The bundle's `code_commit` is `067a9c55`.
    - The chance fixtures and the bench page were regenerated for the new hash.
    - `v14/bundle/test_bundle.py` checks the new fields.
11. **"Fixture bundles" in tests 1–20:** none existed; tests 1–20 use the real bundle. Tests 25a and 26 build rehashed fixture bundles from it.
12. **Contract.** The repo's copy was revision 12, with no appendix. Revision 14 is written into `docs/SPEC_v14_output_contract.md` (2.1 `aim`, 3.2 step 5, 3.4, 4.2 steps 4–7, 4.3 order, section 5 fields, section 6 `why.setup`, `spot_source`, `draw.among`, 6.1a, change log). Revision 13 is not in the repo copy, and the change log says so.
13. **Not run:** the 2024 check, any refit, HS data after 2023, any snapshot or archive file.
