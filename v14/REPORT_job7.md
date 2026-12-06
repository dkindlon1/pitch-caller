# V1.4 job 7: the one check on 2024

**Short answer: yes, V1.4 beat the plain table on HS 2024, and the pass rule set beforehand is met.** Average log loss
per pitch: plain table 1.477758, V1.4 1.473658. V1.4 is lower by **0.0041** (90% range 0.0039 to 0.0044, entirely below
zero), on 883,539 pitches in 4,313 games. The gain is small, about 0.28% of the log loss, as job 1 predicted: most of
what happens on a pitch can't be forecast. It is larger for pitchers we have history on (0.0052) and largest when both
pitcher and hitter are known (0.0064). It is still real for pitchers never seen before (0.0034), where only the
hitter's record, his batting group and pieces 2 and 4 help. One run, nothing tuned. Part 1: all 20 engine tests pass.

## The bar (written and committed before any 2024 row was read)

- **Question:** on HS 2024, which V1.4 never saw, does V1.4's forecast of each pitch's outcome beat a plain table?
- **Plain table (A):** job 1's model A, fitted on 2022 + 2023 (the bundle's `base`).
- **V1.4:** the engine's own chances before intent for the pitch actually thrown: the bundle's base, pulled toward each
  pitcher's and hitter's 2022–2023 record (their history summaries, built from 2022–2023 rows only, as the app's logs
  would be), the hitter's batting group from `hs_pa.slot`, and pieces 2 and 4 from earlier pitches in the same 2024 game.
  No grades. Computed in Python with job 1's `pred_B` and `shifted` plus the group ratios, and 1,000 random rows checked
  against the JavaScript engine's `explain()` to 1e-12.
- **Score:** average log loss over every 2024 pitch both can score (same rows), with a 90% range from 1,000 re-draws of
  whole games. Also shown separately for pitches by pitchers seen in 2022–2023 and pitchers who weren't.
- **Pass:** V1.4's log loss is lower than the plain table's and the 90% range of the difference is entirely below zero.
- **If it fails:** stop and report the numbers. Nothing is changed to make it pass. One run only.

Details fixed now, before the run:
- **Rows both can score:** 2024 pitches whose HS kind is Fastball, Curveball, Slider or Change-Up. The engine has no app
  kind for "missing" or "other" (contract 3.1), so it cannot forecast those; they are left out of both, and their count is
  reported.
- **Data:** 2024 rows from the cache file `hs_2024` (read-only); the hitter's lineup spot from `hs_pa.slot` for 2024
  games, read-only. A pitch whose at-bat has no slot gets group `any` (ratio 1), as the engine does. 2022–2023 rows come
  through job 1's loader. Nothing from 2025 or 2026 is opened.
- **History summaries:** job 1's `person_stats` on all 2022–2023 rows with job 1's `fit_A` on the same rows (asserted equal
  to the bundle's `base`), exactly as `v14/bundle/fixtures_job3.py` builds them for test 8. Pitchers by HS kind, hitters
  over all pitches. Id 0 (unknown) has no history and no pieces, as in job 1.
- **Pieces 2 and 4:** job 1's `features` on the 2024 rows (earlier pitches in the same game only), piece 2's x with the
  bundle's `strike_rate`, both betas from the bundle.
- **Difference:** V1.4 minus plain table, per pitch; mean over pitches; game re-draws with a fixed seed (7007), the same
  1,000 draws for every group.
- **"Pitcher seen in 2022–2023":** the pitcher's id is not 0 and he has at least one 2022–2023 pitch.

## Results (one run, Dec 5, 2026, 22:57; `python -m v14.job7.run`; output `v14/job7/results.json`)

### 1. Did V1.4 beat the plain table on 2024? Yes.

| Pitches | Count | Plain table | V1.4 | V1.4 minus plain | 90% range (1,000 game re-draws) |
|---|---:|---:|---:|---:|---|
| **All both can score** | **883,539** | **1.477758** | **1.473658** | **−0.004100** | **−0.004351 to −0.003856** |
| Pitcher seen in 2022–2023 | 339,579 | 1.486665 | 1.481507 | −0.005158 | −0.005653 to −0.004684 |
| Pitcher not seen | 543,960 | 1.472197 | 1.468757 | −0.003440 | −0.003664 to −0.003191 |
| Pitcher and hitter both seen | 202,398 | 1.482506 | 1.476096 | −0.006409 | −0.007050 to −0.005771 |

**Pass rule:** V1.4 lower (yes) and the whole 90% range below zero (yes). **Passed.**

In plain words: on a season it never saw, V1.4's chances for each pitch were a little closer to what happened than the
count-by-pitch-type table's, every time the games were re-drawn. The edge is about 0.28% overall, 0.35% for known
pitchers and 0.43% when both pitcher and hitter are known. Job 1 measured about 0.09% for knowing the pitcher and hitter,
and about as much again for pieces 2 and 4. This check also includes the batting groups. More logged history should
mean a bigger edge, because the gain grows with what the engine knows about the players.

What went in, as counts:
- 2024 pitches loaded: 905,224 (season asserted exactly 2024). Scored: 883,539. Left out: 21,036 with no pitch type
  and 649 "other" (the engine has no app kind for them, as fixed in the bar).
- Pitches by a pitcher seen in 2022–2023: 339,579 (38%). By a hitter seen: 408,827 (46%).
- Piece 2 (what's working today) had earlier pitches of that type in the game on 825,648 pitches. Piece 4 (back to the
  pitch he missed) was on for 187,750.
- Lineup spot found for 98.8% of pitches. Groups: bottom 403,355, heart 274,062, top 195,873, unknown 10,249.
- **Python against the JavaScript engine:** 1,000 random 2024 rows, largest difference from `explain()` 1.1e-16 (bar
  1e-12). The batting group matched on all 1,000.

### Calibration: when V1.4 says about X%, how often it happened (2024, 883,539 pitches)

Bins of 10 points centred on the label. The first bin is 0–5%. Bins with fewer than 100 pitches are left out.

| Outcome | V1.4 said → happened |
|---|---|
| Ball | 24% → 28% (358) · 33% → 35% (92,478) · 40% → 41% (611,047) · 48% → 48% (178,858) · 56% → 57% (798) |
| Hit-by-pitch | 0.9% → 1.0% (all pitches) |
| Called strike | 4.5% → 5.4% · 10.4% → 10.7% · 20.0% → 20.2% · 29.0% → 28.6% · 41.2% → 42.1% · 46.8% → 47.2% (3,484) |
| Swing and miss | 3.5% → 3.5% · 9.6% → 8.7% (703,757) · 17.8% → 15.8% (138,370) · 26.9% → 24.2% (3,182) |
| Foul | 3.9% → 4.1% · 11.8% → 12.0% · 17.5% → 17.7% · 25.7% → 23.7% (139) |
| In play | 4.4% → 4.4% · 11.5% → 11.7% · 18.7% → 18.4% · 27.0% → 25.6% (28,748) · 36.5% → 29.0% (207) |

Averages over all scored pitches:

| Outcome | Happened | Plain table said | V1.4 said |
|---|---:|---:|---:|
| Ball | 41.80% | 41.28% | 41.06% |
| Hit-by-pitch | 0.99% | 0.92% | 0.91% |
| Called strike | 17.51% | 17.41% | 17.31% |
| Swing and miss | 9.63% | 10.34% | 10.66% |
| Foul | 14.06% | 13.93% | 13.86% |
| In play | 16.01% | 16.11% | 16.19% |

Read this way: balls, called strikes, fouls and balls in play are well calibrated. **Swings and misses are forecast too
high**, by about 1 point overall and 2 to 3 points in the 20–30% bins. Most of that is the season: 2024 hitters missed
less often (9.6%) than the 2022–2023 table expects (10.3%), and the plain table is high by the same amount. V1.4 adds
another 0.3 points, mostly through piece 4, which raises the miss chance. Balls run about half a point low in both.
Nothing was changed for this. Real pitch usage was not used anywhere.

### 2. Part 1: did every test pass? Yes, all 20.

The engine change: the walk option's reasons now follow contract 4.4a revision 12. "Two outs, first base open: puts a
force at more bases" and "Already 3-0 / 3-1 / 3-2: he walks a lot of the time from here anyway" (the real count) are
added in the contract's order. "Brings up a weaker hitter" uses heart > top > bottom, and only when both groups are
known. Nothing else changed. Tests 1–19 print exactly what job 6 printed, apart from times and one line: test 19.10 lists
the walk option's reasons for its two states, and those now end with "Already 3-0: he walks a lot of the time from here
anyway". Test 20.5 now passes: no walk option is left without a reason. The 9 reasonless ones from job 6 had two outs
with first base open.

```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (60 calls checked, alpha per call 1.67e-5, smallest p 1.87e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 220)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked)
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 9 in the 5th (top))
ok   11 spot (1393 strike calls, 0 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.031 ms, slowest 2.466 ms)
ok   14 reason lines (1056 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost
ok   17 the game changes the call only through the numbers (REPORT + code search)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
     19.10   3-0, 0 out, bases 001, inning 7 away, diff 0: better_by 0.181; reasons: Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter | Already 3-0: he walks a lot of the time from here anyway
     19.10   3-0, 0 out, bases 011, inning 7 away, diff 1: better_by 0.079; reasons: Loads the bases: a force at every base | Sets up a double play | Winning (or tying) run is already on third: the walk's runner doesn't matter | Already 3-0: he walks a lot of the time from here anyway
ok   19 coach-logic checks (12 checks: 54 three-ball chase/strike pairs, 15 kind x chase-intent in-play adjustments, 3420 walk states (2 with the walk ahead, each showing the walk option))
     20.1 bottom 7th, away, tie, runner on 3rd, 0 out, 3-0: call Curveball strike; better_by 0.181 points; "Option: walk him. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 5.5% if walked vs 5.4% pitching to him."
     20.2 bottom 7th, away, up 1, runners on 2nd and 3rd, 0 out, 3-0: call Curveball strike; better_by 0.079 points; "Option: walk him. Loads the bases: a force at every base. Sets up a double play. Winning (or tying) run is already on third: the walk's runner doesn't matter. Already 3-0: he walks a lot of the time from here anyway. Win chance 18.8% if walked vs 18.7% pitching to him."
     20.4 16902 situations compared; call, draw, runner_up and values identical with the option off. Walk option shown in 108 (33 in decided games); reasons: Loads the bases 30; Two outs, first base open 38; Already 3-0 76; Brings up a weaker hitter 61; Sets up a double play 61; Winning (or tying) run is already on third 4; Already 3-1 2
ok   20 the walk option (2 spots shown, 3rd-inning 0-0 absent, 16902 compared, 108 with the option, 110 lines checked)
ALL TESTS PASSED
```
(Some detail lines are trimmed here. The full output is in `v14/job7/test_run.txt`.)

`python tests_guard_2026.py` before the 2024 run: 12 checks ok, 0 failures.

### 3. Fixes I made, and what I could not check

Fixes I made:
- **A dry run on 2023 before the one 2024 run.** The script takes the season from an environment variable
  (`JOB7_DRYRUN_SEASON=2023`, and only 2023 or 2024 are allowed). I ran it once on 2023 first so a code error could not
  crash the real run after its numbers printed. 2023 is training data, so that run's numbers mean nothing. They were not
  used and are not reported. They sit in `$PITCHIQ_DATA/fits/v14/job7_dryrun_2023/`, not in git. The 2024 run was then
  made once, with no change to the method in between (only a printed label was fixed).
- In the JavaScript check, a lineup spot above 20 would be passed as 20, because the engine refuses spots above 20. The
  group is the same (bottom). All 1,000 groups matched.

What I could not check, or that should be read with care:
- **This checks forecasts, not calls.** It shows V1.4's chances for the pitch actually thrown beat the plain table's. It
  says nothing about whether V1.4's choice of pitch is better. Chase intent, the value of a situation, spots and the walk
  option are not tested by it. The product line "not yet shown to beat a coach's calling" stays.
- The hitters' history summaries include their 2022–2023 pitches with no recorded pitch type. That is how
  `fixtures_job3.py` (test 8) builds them. The app's own logs would always have a type, so the difference is small.
- "Pitcher not seen" includes pitches whose pitcher id is 0 (unknown). Those get no history and no piece 2, as in job 1.
- Swings and misses are forecast about 1 point too high in 2024 (see calibration). It is mostly a season-level shift that
  the plain table shares. It is reported, not corrected.
- "Use the machine": the whole run takes 5 seconds in one process with vectorised arrays, using 10 GB against a 48 GB
  guard. No worker pool was needed, and the bootstrap is a single matrix product with a fixed seed (7007).
- The 2024 file and `hs_pa` were opened read-only. Nothing from 2025 or 2026 was opened. No archive or snapshot file was
  touched. Production, main and tags were not touched.
