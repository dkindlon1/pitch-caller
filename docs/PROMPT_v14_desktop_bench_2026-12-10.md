# V1.4 job BENCH (round 5): rebuild the speed-test page on the current engine

Written by the loop manager on Dec 10, 2026, from Drew's round-5 job list ("Job BENCH: rebuild
app/engine_v14_bench.html so it runs the current engine. Technical only; confirm no call changes."). One change: the
page `app/engine_v14_bench.html` is rebuilt from today's engine and bundle. The engine, bundle and contract do not
change.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first; every line holds, including **loop rules A and B**. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), end each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags, production, Supabase, `app/engine.js`, `app/engine_v14.js` or the bundle. No HS data.
- START = the commit you start from (the loop commit after job L5 is done).
- **Loop rule A:** if one of this job's own checks fails, stop, commit what you have, and report.
- Commit pass rules and scripts before anything that gives a number.

## 1. Background

The page inlines the engine and bundle so it runs as one file on an iPad. It was last built in job 10f (c644c992) and
still carries the job 10g engine (`engine_v14 job10g (contract rev 18)`), because test 13
(`app/engine_v14_test.js` about :776-780) checks only the engine's last 30 lines and the bundle hash, so later engine
changes (all above those lines) went unnoticed.

## 2. The change

1. Run `node app/engine_v14_bench_build.js` (the existing builder; do not change what it writes unless it fails).
2. Fix the cause (hard limit 4), smallest sensible way: test 13 checks that the page inlines the **whole** current
   engine text and the bundle text exactly (not only the last 30 lines), so the page can't go stale unnoticed again.
   List this under "Decided by the loop" (no call changes).

## 3. Pass rules (`v14/bench/PASS_RULES.md`, committed before measurements)

- The engine text inlined in the page equals `app/engine_v14.js` byte for byte (after the builder's own handling, if
  any; say what it is); the inlined bundle equals `app/engine_v14_bundle.json`; `CODE_VERSION` in the page is the
  current one.
- **0 calls changed:** the engine taken out of the page (evaluated in Node from the page's script text) and
  `app/engine_v14.js` give the same output, every field, on 20,000 random situations (the test file's generator, own
  seed), the 42 read-through states and the 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 each); hard rules hold on the
  3-0 / 3-1 calls (no chase pitch). Plain/real games: the page's engine is the same text as the engine, so the counts
  are 0 by identity; say so and show the byte equality.
- The page's own runner works: run its script in Node with a minimal stand-in for `document` and `performance`, and it
  prints 200 timings with no error (or open it in a browser if one is available; say which).
- Old page vs new: the stale page's engine (job 10g) is not the current one; show the diff of `CODE_VERSION` only.
- Guard 0 failures and tests ALL PASSED on the final commit; tests 19 and 20 unchanged.
- The strengthened test 13 fails on the old page (break it on purpose: put the old page back; change one character in
  the page's engine) and passes on the new one.

## 4. Report `v14/REPORT_bench.md`

Answer first: rebuilt or not; byte equality; calls changed (20,000 random, read-through, 3-0 / 3-1: each 0) and no
chase pitch at 3-0 or 3-1; the page runs. Then pass rules; test 13's change and breakages; guard and
`node app/engine_v14_test.js` output pasted fresh from the final commit; files changed; "Fixes I made"; "Decided by the
loop".

Return: commit ids, the answer section, and anything you could not do.
