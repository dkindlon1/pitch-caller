# V1.4 job 3: tests first, then the JavaScript engine

**Yes: all 18 tests pass, twice, in two fresh processes.** The second run matched the first line for line except the two
lines with measured times in test 13. Before the engine existed, all 18 failed for the right reason ("app/engine_v14.js does
not exist"). To get there I made two small fixes to my own tests, both technical (under "Fixes I made" below). No test was
changed to fit the engine's answers. **Speed in Node: median 0.031 ms per call, slowest 23.7 ms** (the first call, while
Node warms up). The bar is 2 seconds on an iPad. **Drew: please open `app/engine_v14_bench.html` on the iPad** (it is one
file with nothing to download; open it from Files or AirDrop). It runs 200 calls and prints the median and slowest times.

Two things Drew should look at first (reported, not judged):
1. **"Up 11" is not a decided game under the 0.0001 rule.** With this win table, L first drops below 0.0001 at up 15 in the
   top of the 6th, or up 12 in the 7th. Up 11 in the 7th has L ≈ 0.0001 to 0.0005, so almost every call is within 0.010 × L
   of the best, and the engine mixes all 12 calls (read-through #23). Up 12 in the 7th is decided and ranks by runs (#24).
2. **Walking a heart-of-the-order hitter at 3-1 with the 9-hole hitter on deck raises our winning chance by 0.56 points**
   (test 18 report: 43.21% → 43.77%; with a heart hitter on deck the walk costs 1.82 points). The worth during the at-bat
   is the HS average hitter (spec section 9), and `Dpa` with a bottom hitter coming up is worth more to us than that
   average. This is the contract working as written.

Commits on `feat/v14-partner`: f4c3204 (spec rev 10, contract rev 8), c50af07 (Part 0 code), f54dd2c (bundle rebuilt,
hash `4b3248c2…`), 2e89911 (Part A: tests, fixtures, failing output), 02d353f (Part B: engine, bench page), plus this report,
the read-through and the unused-code list. Nothing touched main, tags, production, `app/engine.js` or `engine.py`.

## Part 0: bundle rebuild

Done as written; details in `v14/REPORT_job2.md`, section "Bundle rebuild (job 3, Part 0)". In short: the B3 noise term is
now (1 − p)/E. Every kind now has a spread above 0, so none uses the all-kinds value: g_ball goes from 0.0116 / 0 / 0 / 0
to 0.0697 / 0.0859 / 0.0977 / 0.0932 (FB / CB / SL / CH), and g_miss from 0.147 / 0.080 / 0 / 0 to 0.163 / 0.167 / 0.176 / 0.161.
Power groups now come from extra-base share: heart 9.7%, top 8.5%, bottom 7.0%, so **`power_high` = heart** (it was top) and
`power_low` = bottom. The parallel and one-at-a-time builds both give hash
`4b3248c25b00b708707c22a8a3e6b332ac7b993c31feab8d56b6dcb6b93752e4`; the loader test has 0 failures. Pre-checks before
Part A: job 2's report says A2 passed and A1 passed under Drew's Dec 5 ruling. The hash in the new section matches
`app/engine_v14_bundle.json`.

## 1. The tests

### Part A (before the engine existed): all fail because the engine is missing
```
FAIL 1 hard rules never broken (20,000 random situations): app/engine_v14.js does not exist
FAIL 2 the draw replays from the log (2,000 situations): app/engine_v14.js does not exist
FAIL 3 Drew's repeat check: 1,000 draws for 20 situations: app/engine_v14.js does not exist
FAIL 4 weights fall in a straight line to 0 at 0.010 x L: app/engine_v14.js does not exist
FAIL 5 coach choices act before the values: app/engine_v14.js does not exist
FAIL 6 manual entry builds on like an engine pitch: app/engine_v14.js does not exist
FAIL 7 pieces 2 and 4 match the contract formulas (hand-worked): app/engine_v14.js does not exist
FAIL 8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py): app/engine_v14.js does not exist
FAIL 9 grades are the starting point: app/engine_v14.js does not exist
FAIL 10 winning chance is worked out as written: app/engine_v14.js does not exist
FAIL 11 spot: app/engine_v14.js does not exist
FAIL 12 no hidden inputs: app/engine_v14.js does not exist
FAIL 13 speed (2,000 calls, 6 pitches, 120-pitch log): app/engine_v14.js does not exist
FAIL 14 reason lines: app/engine_v14.js does not exist
FAIL 15 bundle checks on load: app/engine_v14.js does not exist
FAIL 16 value pieces: chase in-play adjustment and wild-pitch cost: app/engine_v14.js does not exist
FAIL 17 the game changes the call only through the numbers (REPORT + code search): app/engine_v14.js does not exist
FAIL 18 batting groups: app/engine_v14.js does not exist
18 FAILED
```

### Part B, run 1
```
ok   1 hard rules never broken (20,000 random situations) (16902 calls, 2701 game-over errors, 397 chase-spot errors, 1003 pitch-around-ignored)
ok   2 the draw replays from the log (2,000 situations) (2000 replayed, 300 recomputed identically)
ok   3 Drew's repeat check: 1,000 draws for 20 situations (64 calls checked, alpha per call 1.56e-5, smallest p 9.71e-2)
ok   4 weights fall in a straight line to 0 at 0.010 x L (2,000 results)
ok   5 coach choices act before the values (shake-off checked on 290 situations; came back as the call after in 226)
ok   6 manual entry builds on like an engine pitch (whiff, called, ball)
ok   7 pieces 2 and 4 match the contract formulas (hand-worked) (piece 2 (plain, other pitcher, sinker, shake-off inside / outside 10, before any pitch, now), piece 4 (5 cases))
ok   8 chances match job 1's own code (fixtures from v14/bundle/fixtures_job3.py) (plain 5000 (max diff 1.7e-16), group 200 (1.1e-16), grade 200 (2.2e-16))
ok   9 grades are the starting point (six kinds x 12 grades; pull from grade 9 toward O/E 1.3 over n = 0..10,000)
ok   10 winning chance is worked out as written (L tied 7th 0.2978, up 10 in 3rd 8.39e-3; decided at up 15 in the 6th (top))
ok   11 spot (1061 strike calls, 234 with a pro-data spot)
ok   12 no hidden inputs (body search clean, 2 processes identical, 12 errors clear, summary ok)
     speed in Node: median 0.031 ms, slowest 23.717 ms per call (bar: under 2,000 ms on an iPad)
ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.031 ms, slowest 23.717 ms)
ok   14 reason lines (930 of 2,000 drawn)
ok   15 bundle checks on load (real bundle loads; swapped outcomes and a changed number refused)
ok   16 value pieces: chase in-play adjustment and wild-pitch cost (in-play adjustment x3, wild pitch: not ball four, ball four with runner on 2nd / 3rd / loaded, nobody on, strike call)
     3-1, 1 out, runner on 2nd, tie game, 7th (we home): call Changeup strike; L 0.2365; close: Fastball strike 25%, Slider strike 31%, Changeup strike 43%; "Fastball, Slider or Changeup: too close to call, mixing so he can't sit on one."
     3-1, 1 out, runner on 2nd, up 8, 2nd (we home): call Changeup strike; L 0.0239; close: Fastball strike 31%, Changeup strike 69%; "Fastball or Changeup: too close to call, mixing so he can't sit on one."
     1-2, 1 out, runner on 3rd, tie game, 7th: call Slider chase_down chase_down; L 0.2205; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
     1-2, 1 out, runner on 3rd, up 8, 2nd: call Slider chase_down chase_down; L 0.0220; close: Slider chase_down 100%; "Slider (chase down): best pitch here."
ok   17 the game changes the call only through the numbers (REPORT + code search) (score and inning read only in validate_situation, win_context and the reason-line text)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, bottom (9-hole) on deck: -0.56 points of winning chance (43.21% -> 43.77%)
     walk cost, heart hitter up, 3-1, 1 out, runner on 2nd, tie, 6th, heart (4-hole) on deck: 1.82 points of winning chance (43.21% -> 41.39%)
ok   18 batting groups (lineup groups, grades, null spot, on deck)
ALL TESTS PASSED
```

### Part B, run 2 (fresh process): the same apart from the measured times
```
--- run 1
+++ run 2
@@ -13,2 +13,2 @@
-     speed in Node: median 0.031 ms, slowest 23.717 ms per call (bar: under 2,000 ms on an iPad)
-ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.031 ms, slowest 23.717 ms)
+     speed in Node: median 0.032 ms, slowest 23.072 ms per call (bar: under 2,000 ms on an iPad)
+ok   13 speed (2,000 calls, 6 pitches, 120-pitch log) (median 0.032 ms, slowest 23.072 ms)
```
(Full run 2: `v14/job3/partB_run2.txt`.)

### Test 8: the thin wrapper around job 1's code
`v14/bundle/fixtures_job3.py` **imports** job 1's `pred_B`, `piece_x`, `shifted`, `fit_A`, `person_stats` and `lookup`.
It asserts that job 1's `fit_A` on the 2022–2023 rows equals the bundle's base table exactly, and that `piece_x`'s strike
rates equal the bundle's `strike_rate`. The only added code is this wrapper. With every starting point at 1 it gives
exactly job 1's `pred_B`, and the script asserts a difference of 0 on all 5,000 plain cases:
```python
def wrapped_pred_B(A, st, d, k, r_p, q_h):
    kp = d["pid"].to_numpy(np.int64) * 8 + d["t6"].to_numpy()
    kh = d["bid"].to_numpy(np.int64)
    Op, Ep, np_ = J.lookup(st["p"], kp)
    Oh, Eh, nh = J.lookup(st["h"], kh)
    np_ = np.where(d["pid"].to_numpy() == 0, 0.0, np_)
    nh = np.where(d["bid"].to_numpy() == 0, 0.0, nh)
    wp = np_[:, None] / (np_[:, None] + k[None, :])
    wh = nh[:, None] / (nh[:, None] + k[None, :])
    rp = r_p + wp * (Op / Ep - r_p)
    rh = q_h + wh * (Oh / Eh - q_h)
    raw = J.pred_A(A, d) * rp * rh
    return raw / raw.sum(1, keepdims=True)
```
Then `J.shifted(PW, X, [BALL, WHIFF], beta)` with the bundle's betas. Cases: 5,000 plain, 200 with a lineup spot or
contact / eye grade (`q` from the bundle's group ratios, as in contract 2.1a and 3.2), and 200 with strike / confidence
grades (`r` from contract 3.3). Situations come from 2023 rows and history summaries from 2022 rows. The "missing" kind
**and "other"** are dropped, because no app kind maps to "other" (contract 3.1). The fixtures
(`app/fixtures/engine_v14_chances.json`) hold no player ids; the script checks this with job 2's own id check. Largest
difference from the engine: 2.2e-16.

## 2. Speed
Node on the desktop, 2,000 calls with a 6-pitch arsenal and a 120-pitch game log: **median 0.031 ms, slowest 23.7 ms**
(run 2: 0.032 / 23.1 ms). The same page logic run headless in Node took 1.4 ms at the slowest, and checking the
bundle's hash on load took 11 ms. **Drew: open `app/engine_v14_bench.html` on the iPad and send back the two numbers it
prints.** To rebuild it after an engine or bundle change, run `node app/engine_v14_bench_build.js` (test 13 checks that the
page holds the current engine and bundle).

## 3. What could not be built exactly as written, choices I had to make, and what I could not check

**Where the contract left a choice, I made the one below.** Drew can overrule any of them. None changes a rule, a hard rule
or which pieces are in the engine.
1. **The bundle hash needs the file's text.** JavaScript cannot tell `5` from `5.0` after parsing, and Python's canonical
   JSON keeps the difference. So `load_bundle(text)` rebuilds the canonical text from the file itself, with numbers
   exactly as written, and checks SHA-256 with a SHA-256 written inside the engine (no `crypto`). `call_v14` refuses a
   bundle object that did not come through `load_bundle`. The contract's signature `call_v14(situation, bundle, seed,
   coach)` is unchanged.
2. **`diag.ms` is `null`.** The engine reads no clock (contract 1), so the app has to time the call.
3. **Shake-off window (3.2):** a shake-off before pitch j stays in n while fewer than 10 of this pitcher's pitches have
   been thrown since it, counting pitch j itself. The shake-off on the current call (`shaken_off_now`) counts too, with 0
   pitches since.
4. **`runner_up.runs_behind`** is measured from the best legal call, in runs (winning-chance gap ÷ L; expected runs in a
   decided game). When the draw picks a call that is not the best, the runner-up can be the best call itself, at 0.000
   (read-through #10, #15, #18).
5. **An engine chase call** reports its spot as the chase direction with `spot_source: "pro data"`.
6. **Pitch-around with a coach zone spot:** contract 4.1 rule 4 says rule 7 then decides, so the call is a strike to that
   spot. Test 1 checks "only chase intents" whenever the coach did not pick a zone spot.
7. **Reason lines (6.1):** "the game situation decided it" is detected by comparing the winning-chance best pitch with the
   expected-runs best pitch. "The on-deck hitter mattered" is detected by recomputing with an unknown on-deck hitter.
   Both checks run after the call is fixed and only choose words. The words read the score and inning ("Tie game, 7th"),
   so test 17's code search allows the input checks, the win formula (`win_context`) and the two text functions
   (`reason_line`, `game_words`).
8. **Game over:** we are away and the home team leads in the bottom of the 7th or later; or we are home, it is the top of
   the 8th or later, and we lead (impossible, since extras start tied). Both give "the game is already over".
9. Every result carries the note "Winning chance assumes a 7-inning game with plain extra innings" (contract 2.1).
10. `hitter.taps`, `hitter.history`, `on_deck`, `shaken_off_now` and the whole `coach` object may be left out and mean
    "none". Everything else is checked and gives a clear error.
11. Grades accept any number from 1 to 10. Test 9 uses 5.5, the prompt's own case.
12. In a decided game the chase in-play adjustment is added in runs (expected runs instead of winning chance).
13. `why.rules` lists the calls a hard rule removed that would have beaten the legal best.
14. **Numbers in the engine that are not in the bundle:** the SHA-256 and mulberry32 constants, the 1e-12 / 1 − 1e-9 clip,
    2^32, and the 13-inning and ±15-lead limits. The contract names all of them.
15. Appendix 2 repeats one sentence inside the "Value of a call" bullet of contract section 0 ("A second fresh review of
    revision 6 found blockers…"). I copied it exactly, as instructed.

**What I could not check:** the speed on an iPad (only the page logic, headless in Node); whether the reason-line wording
reads well to a coach (that is the read-through's job); whether chase spots match what HS pitchers aim for; and how far the
Single-A and MLB numbers carry over to HS (spec section 9).

## Fixes I made (technical snags, under Drew's Dec 5 rule)
1. **Test 10 (decided game):** my Part A version looked for a decided state only in the 5th inning, which was my own
   assumption; the prompt names no inning. This win table has none there (up 15 in the 5th still has L = 2.2e-4), so the
   search now runs over innings 5–7, both halves, leads 6–15. It finds up 15 in the top of the 6th. What the test checks
   is unchanged: decided is reported, values are expected runs, and the best is the lowest.
2. **Test 12 (separate processes):** the inputs for the child processes went on the command line, which is longer than
   Windows allows, so the child never started. They now go in on stdin. The check itself is unchanged.
3. **The engine** had a local variable named `window`, which test 12's search for hidden inputs flagged. I renamed it to
   `keep` (engine fix, not a test change).
4. Part 0 needed no fixes. Every kind's spread is above 0, so the fallback rule never applied.

## Also written
- `v14/READTHROUGH_job3.md`: 30 situations with call, spot, reason line, close calls with chances, and runner-up. Nothing
  is marked right or wrong. It is made by `node v14/job3/readthrough.js` with seed 20261205.
- `v14/UNUSED_job3.md`: old V1.4 code in `v14/` that nothing in the new engine, its tests or job 2 imports, by file and
  function. Nothing deleted.
