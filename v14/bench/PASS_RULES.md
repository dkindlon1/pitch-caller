# Job BENCH pass rules (written and committed with the scripts before the page is rebuilt, before any measurement
# of this job is run and before the test file is run; never changed afterwards)

START = 86803cf22f3ba418c3889baf8376a23bb09ed4d7 (the loop commit after job L5). "The page" = `app/engine_v14_bench.html`
as rebuilt by `node app/engine_v14_bench_build.js`; "the old page" = START's `app/engine_v14_bench.html` (job 10f's build,
sha256 c3b4fe4b...). "The page's engine" = the text of the page's second `<script>` element (the one after the bundle),
taken out of the page with its first and last newline dropped (the builder writes `<script>\n` + engine + `\n</script>`
and does nothing else to the text: that is the builder's only handling). "The page's bundle" = the text of the
`<script type="application/json" id="bundle">` element. A call is pitch, intent and spot; "the whole result" is every
field `call_v14` returns, compared as JSON.

1. Byte equality (`v14/bench/equality.js`): the page's engine equals `app/engine_v14.js` byte for byte (sha256 too); the
   page's bundle equals `app/engine_v14_bundle.json` byte for byte; `CODE_VERSION` in the page is `app/engine_v14.js`'s.
2. 0 calls changed (`v14/bench/calls.js`): the page's engine, evaluated in Node from the page's text, and `app/engine_v14.js`,
   each loading the bundle text, give the same whole result on (a) 20,000 random situations (the test file's own
   generator, `rngFrom(20261210)`, situations that are over skipped, each with its own seed and coach choices); (b) the 42
   read-through states (job 10e's rows built as in `v14/job10l/readthrough.js`, seed 20261205, each row's coach choices);
   (c) the 3-0 / 3-1 stream (`rngFrom(20261207)`, 2,000 at each count, as `v14/job10l/threeball.js`, no coach choices).
   Each count of differing results is 0.
3. Hard rules on the 3-0 / 3-1 calls of both engines (no coach choices): intent strike and spot null, so no chase pitch
   (`calls.js`, 8,000 calls).
4. Plain/real games: not run. The page's engine is the same text as the engine (rule 1), so the counts are 0 by identity.
5. The page's own runner works (`v14/bench/runner.js`): the page's three scripts run in one Node `vm` context with a
   minimal stand-in for `document` (`getElementById` for `out` and `bundle`), `performance` (Node's) and `navigator`; no
   error is thrown; the output has the bundle line, "200 calls", a median line, a slowest line and the bar line; and
   `call_v14` was called 200 times. (No browser is used.)
6. Old page vs new (`equality.js`): the old page's engine is not `app/engine_v14.js`; the diff of `CODE_VERSION` is shown.
7. Guard and tests on the final commit: `python tests_guard_2026.py` prints `0 failures`; `node app/engine_v14_test.js`
   ends `ALL TESTS PASSED`; tests 19 and 20's text is the same as at START and both print ok (`v14/bench/checks.js`);
   `app/engine_v14.js`, `app/engine_v14_bundle.json` and `app/engine.js` are the same bytes as at START (`checks.js`).
8. The strengthened test 13 (`v14/bench/breakages.js`, a copy of the test file that runs only test 13 against a page in a
   folder outside the repo): it fails on the old page and on the new page with one character of its engine changed, and
   passes on the new page unchanged.
9. Nothing else is a pass rule. The timings are shown, not judged here.
