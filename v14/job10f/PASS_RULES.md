# Job 10f pass rules (written and committed before any pooled number or tag-pair term value is read; never changed)

1. `python tests_guard_2026.py` prints `0 failures`, before and after.
2. `v14/job10f/test_pool.py` prints `ok` for tests 53-60 and `0 failures`.
3. `python -m v14.bundle.test_bundle` prints `0 failures` on the new bundle.
4. `node app/engine_v14_test.js` ends `ALL TESTS PASSED`: tests 1-52 (tests 19 and 20 included and not edited; test 52
   changed only as step 6 says).
5. `app/engine_v14.js` and `app/engine.js` have the same sha256 before and after; `$PITCHIQ_DATA/fits/v14/bundle/bundle_v14.json`
   has the same sha256 before and after.
6. Job 10e's old label reproduces with the fixed scripts (step 2): no `DIFFERENT` line, and the diffs show only header
   lines.
7. Job 10e's self-checks 1, 2, 3, 4, 5 and 7 print `ok` on both new labels (`rev18_job10g`, `rev18_job10f`). Check 6 is
   reported, not required.
8. `v14/job10f/compare.js` prints `ok` on its four checks (step 7).
9. `v14/job10f/threeball.js` prints `ok` on its two checks (step 7).
10. `v14/job10f/side_by_side.js` prints `ok` on its part-file check (step 8).
11. Nothing else is a pass rule. The spreads T_q, the pulls B, the number of changed calls and every job 10e number are
    shown to Drew, not judged.
