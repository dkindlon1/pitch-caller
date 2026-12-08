# Job 10i pass rules (written and committed before any measurement of section 6 is run; never changed afterwards)

START = 677976a78b023960dc66d43da614317788855f24. Old engine = START's `app/engine_v14.js` (sha256 1f8d8e41...);
new engine = this job's. Same bundle on both sides.

1. `python tests_guard_2026.py` prints `0 failures` on the final commit.
2. `node app/engine_v14_test.js` ends `ALL TESTS PASSED` on the final commit: tests 1-51 and the new tests 62-66 (test 52
   retired, with its reason, as its own comment asks of a job that changes calls on purpose).
3. Tests 19 and 20: their text in `app/engine_v14_test.js` is the same as at START (compared block by block).
4. The hard rules hold on every measured call, old and new: no chase intent at 3-0 or 3-1; at 2-0, 3-0 and 3-1 intent
   strike and no spot (no coach choices). Checked by `v14/job10i/threeball.js` (a) on its 8,000 calls,
   `v14/job10i/b4grid.js` on its 69,120 calls, `v14/job10i/games_summary.js` on every `on`-path call and every paired
   job 10i call, and `v14/job10i/compare.js` (d) (test 1's rule, coach choices included) on the read-through rows at 3-0
   and 3-1.
5. B4: on job 10d's grid (`v14/job10i/b4grid.js`, the `v14/job10e2/b4grid.js` method), the new engine makes zero Fastball
   chase-up calls while a close call that starts no open setup and is better than the chase-up is left out of the pool
   (column LEFT = 0 over all 48 cells).
6. Every changed call in the same-state comparisons is a group-3 call whose new pool keeps a close call that starts no
   open setup (finishes and missed calls never change): `compare.js` check (c) prints ok, `threeball.js` check (b) prints
   ok, and `games_summary.js` reports 0 changed calls that are not such group-3 calls in World P and World R.
7. The read-through's old side equals job 10f's page (`v14/job10f/readthrough.json`, its new side): `compare.js` check (a)
   prints ok (42 of 42); the test file's generator is unchanged since START: check (b) prints ok.
8. `lib.poolOf` (revision 19) equals the new engine's own pool, and `lib.poolOf18` START's, everywhere checked:
   `compare.js` check (e) on the 42 read-through rows, `checks.js` (3) on 40,000 random situations, `b4grid.js` on every
   grid call.
9. Variant `c2` is the new engine: `checks.js` (1) (text) and (2) (40,000 random situations, 0 differ) print ok, and on
   every `on`-path state of the games the new engine file equals `c2` (games part headers: 0 differ).
10. The bundle is unchanged: `app/engine_v14_bundle.json` sha256 7c9f5b168c87f2e1e4a343950c7e3f4b4bd1b1eb6e0a3f9568db04d8689b82e3
    (own hash 74ae666977c6ca126deefdf002dd9c659a56ca35a5e5c1b706e8fcd56983e266) at START and on the final commit; `app/engine.js`
    sha256 6ed771bb43f6381dffb24fa06ae9deee6968e19c2d632dbdae17514a9bdf0165 at START and on the final commit.
11. Heavy runs equal a serial run: every 10th task of `v14/job10e/games.js`, run with `--serial`, gives a part file with the
    same sha256 as the parallel run's.
12. Nothing else is a pass rule. The share of calls that change (plain / real), the read-through rows that change, the 3-0
    and 3-1 counts, the B4 grid's other columns and the distance to version (c) are shown to Drew, not judged.
