# Job 10c part 2: pass rules

Written and committed before the refit is run on real data and before any number these rules judge is read.
Never edited after this commit. Copied from `docs/PROMPT_v14_desktop_job10c2_2026-12-07.md`, section "Pass rules".

START = `7fac59026a3606b66a9658a197b622e9c391c5de`.

1. Guard: `python tests_guard_2026.py` ends with `0 failures`, at the start and after the rebuild.
2. `python -m v14.job10c2.test_refit` shows 0 failures. Its yes/no facts: fastball, other and missing cells bit for
   bit the same; every row sums to 1; every cell above 0 and below 1; the 3-2 cells as job 10c1 printed them; nothing
   else in the bundle changed; serial equals parallel.
3. `python -m v14.bundle.test_bundle` shows 0 failures.
4. `node app/engine_v14_test.js` ends with `ALL TESTS PASSED` (tests 1 to 45); tests 19 and 20 pass and are not edited.
   "Tests 1 to 45" means every test the file contains at START (loop clarification). At START the file prints these
   45 tests: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38
   39 40 41 42 43 44 45 (from `v14/job10c2/test_before.txt`, which ends `ALL TESTS PASSED`).
5. Forecast check, each of job 1's two splits on its own. A split fails only if `gap > predicted + 2 * se`.
   The block of step 4, word for word:

   **The formula (Drew's A2 and A3).** For one split, with fit season F and scored season S:

   - `d = J.features(J.load_seasons())`; `d_F`, `d_S` = its rows of season F and of season S.
   - `p[c, k, o]` = the **pooled** cell: `A_F = J.fit_A(d_F)`.
   - `q[c, k, o]` = the **refit** cell: `Ar_F, info = refit_table(A_F, d_F, strict=False)`. Both tables use fit-season
     rows only (the within-pitcher fits use pitchers who threw both kinds at the count in season F).
   - `Z` = the zero cells: the off-speed cells `(c, k)`, `k` in (2, 3, 4), that are bad in `Ar_F` (a chance `<= 0`,
     `>= 1` or not finite, or no fit).
   - `n[c, k]` = the number of rows of `d_F` at count `c` with kind `k` (all rows, unknown pitchers included).
   - `N` = the number of rows of `d_F` that are not in a cell of `Z` (every kind, fastball, other and missing included).

   ```
   predicted = ( sum over off-speed cells (c, k) not in Z of  n[c, k] * sum over the six outcomes o of  p[c, k, o] * ln( p[c, k, o] / q[c, k, o] ) ) / N
   ```

   - **Which way round.** `sum of p * ln(p / q)` is the expected extra log loss, per pitch in the cell, of forecasting
     with the refit cell `q` when the pitches really come out at the pooled rates `p`. A forecaster who says `q` pays
     `-sum p ln q` on average and one who says `p` pays `-sum p ln p`; the difference is `sum p ln(p / q)`, never below 0.
     That is the right way round here: the scored season's off-speed pitches are again a pool of all pitchers, so the
     pooled table describes what they do, and the refit table is expected to forecast them worse by exactly this much.
     (`sum q ln(q / p)` would be the cost of using `p` if `q` were what happens; it is not used.)
   - **Real gap.** On the rows `i` of `d_S` that are not in a cell of `Z`:
     `g_i = J.nll(J.pred_A(Ar_F, d_S), y)[i] - J.nll(J.pred_A(A_F, d_S), y)[i]` (0 on every fastball, other and missing
     row). `r = mean_se(g, game)` on those rows; `gap = r["rate"]`, `se = r["se"]`.
   - **Verdict.** The split **fails** only if `gap > predicted + 2 * se`. Otherwise it passes.
   - **A3.** The pitches of a cell in `Z` are out of both sides: out of `n` and `N` in the prediction, out of the rows of
     the real gap. Every such cell is listed: count, kind, its six refit chances, its within-fit pitchers and pitches, and
     the fit-season and scored-season pitches left out.

6. The bundle differs from the old one only in the 36 off-speed base cells, `code_commit` and `hash`
   (`bundle_diff.txt`).
7. Hard rules: every call at 3-0 or 3-1 in the paired run (8,000 calls) has intent strike and no spot; every
   read-through row at 3-0 or 3-1 passes test 1's rule; on both bundles.
8. The engine at `START` on the old bundle reproduces `v14/job10d/readthrough.json`, 42 of 42.
9. Not pass or fail, reported as they are: the number of read-through rows that change, whether rows 9 and 13 change,
   the number of calls at 3-0 and 3-1 that change, the before and after of checks 19.1-19.3.

If any of 1-8 fails: PARK.
