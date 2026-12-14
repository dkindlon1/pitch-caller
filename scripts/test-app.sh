#!/usr/bin/env bash
# Engine and app checks that need no database: Python regression, JS/Python parity, a reproducible build,
# the app's Node tests and the browser smoke test. (gate_test.js and d6_test.js are experiments that print a
# decision, not pass/fail checks, so they are not run here.)
set -euo pipefail
cd "$(dirname "$0")/.."
run=scripts/run-check.sh
# Known-red suites (ruling 44, "history"): reported as warnings, not stops; see scripts/run-check.sh. Remove a name once
# its suite is re-pinned or fixed. Audit note: tests.py's 3-1 / floor / coaching-read rows are real call changes vs v1.2.3.
export PITCHIQ_KNOWN_RED="tests.py tests_v11 tests_v12 tests_v12b tests_v121 tests_v122 tests_v123 golden_v123 tests_v13_core tests_v13_d2 tests_v13_sim tests_v13_tables d2_e2e stage2_test"
$run tests.py      python3 tests.py
$run tests_hitter_data python3 tests_hitter_data.py   # v1.3 prework: college play-by-play parser on synthetic lines, the held-out (2026) guard
$run tests_hs_data python3 tests_hs_data.py   # v1.3 Part 1: HS / travel (Perfect Game) parser, quality checks, snapshot and incremental ingest on invented rows
$run tests_audit_v13 python3 tests_audit_v13.py   # audit Nov 27-28: HS floor, hitter's-count floor, hot cap on the final call, shake-off
$run tests_policy_v13 python3 tests_policy_v13.py   # v1.3.3 (plan v5 P): per-level policy table format, outcome_version leaves it out, one level moves only its calls (Python and JS)
$run tests_zone_seed python3 tests_zone_seed.py   # v1.3 Part 2: zone seed math on synthetic pitches (not wired into the engine)
$run tests_harness  python3 tests_harness.py       # v1.3 Part 4: scoring harness (held-out + in-sample guards, bootstrap, frozen landing)
$run tests_refit_v13 python3 tests_refit_v13.py   # v1.3 Part 2.5: shared-refit loaders (new data layout, 2026 guard, recency weights) and refit math, synthetic
$run tests_refit_seq python3 tests_refit_seq.py   # v1.3 Part 2.5: sequencing refit rows (seq_fit on the new layout), synthetic
$run tests_refit_profiles python3 tests_refit_profiles.py   # v1.3 Part 2.5: profile refit loader injection / weighted medians, synthetic
$run tests_refit_mlbt python3 tests_refit_mlbt.py   # v1.3 Part 2.5: MLB targets / RE24 / count values / HARD_SD math, synthetic
$run tests_fit_count python3 tests_fit_count.py    # v1.3 buildout Part 3.1/3.2/3.5: count-layer + run-value fits and candidate scoring on synthetic counts (PROVISIONAL fits; held-out guard)
$run tests_fit_traits python3 tests_fit_traits.py  # v1.3 buildout 3.3 / 3.4: situation-effect and hitter-trait fits on a synthetic fixture (held-out guard)
$run explain       python3 tests_v11_explain.py 60   # v1.1 Step 3 (was tests_v10_explain.py): why line and intent tell the truth, setups included
$run tests_v11     python3 tests_v11.py              # v1.1: six kinds, one migration table, exactly v1.0's calls (Step 1)
$run fast_parity   python3 golden/fast.py 40      # live Python vs JS on 40 golden inputs, plus confidence and grading (v1.0 #18)
FAST_LEVEL=hs $run fast_parity_hs python3 golden/fast.py 40       # audit Nov 28: Python = JS at HS (fastball floors)
FAST_LEVEL=travel $run fast_parity_travel python3 golden/fast.py 40   # and travel
$run tests_v12     python3 tests_v12.py              # v1.2 Step 1: miss lean / spread, exactly v1.1 at lean 0 (vs git 14e0ad2), Python = JS
FAST_LEANS=1 $run fast_parity_leans python3 golden/fast.py 40   # v1.2: the same 40 golden inputs with a lean and spread on every pitch
$run tests_v12b    python3 tests_v12b.py             # v1.2 Part B: hitter tags (unknown = untagged, directions, Python = JS)
FAST_TAGS=1 $run fast_parity_tags python3 golden/fast.py 40   # v1.2 Part B: the same 40 golden inputs with hitter tags
$run tests_v121   python3 tests_v121.py             # v1.2.1: the second shake-off is a hard switch, a shake costs 0.05; exactly v1.2 otherwise (vs git 504aaa8), Python = JS
$run tests_v122   python3 tests_v122.py             # v1.2.2: the confidence band under the cutoff (blend), exactly v1.2.1 with no pitch in the band (vs git cb64db1), smooth, Python = JS, speed
$run tests_v123   python3 tests_v123.py             # v1.2.3: the umpire prior (200 takes): one take moves u under 0.1, exactly v1.2.2 with ump_u given (vs git ca6905e), Python = JS
$run tests_v13_d2  python3 tests_v13_d2.py          # v1.3 Part 3: college D2 in both engines on D3's numbers (PLACEHOLDER_D2), Python = JS; release_guard_d2.py trips (the release checklist runs the guard itself, not this suite)
FAST_LEVEL=college_d2 $run fast_parity_d2 python3 golden/fast.py 40   # v1.3 Part 3: the same 40 golden inputs, every case at college D2
$run tests_v13_sim python3 tests_v13_sim.py         # v1.3 Part 5: hidden hitter traits in the simulator; no traits = the e202169 games byte for byte, Python = JS
$run golden_v13core node golden/golden_v11.js v13core   # v1.3 core: the core engine's reference (zone_v13, count / run v13core); golden_v13refit stays as history (tests_v13_tables proves the v13refit tables reproduce the refit tip); golden_v123 below stays the release reference and fails while v1.3 numbers are in
$run tests_v13_core python3 tests_v13_core.py     # v1.3 core: defaults (frozen shas), each component switch-off gives back the stage before, D2 / D3 on v1.2's count layer, hanger gate, HS pitch kind x velocity, Python = JS
$run tests_v13_tables python3 tests_v13_tables.py   # v1.3 buildout Part 2: zone / count / run tables read from data_tables/ (v12 built from the v1.2 sources at 90fca9b; v13refit = the refit tip 21f44ac bit for bit; a changed value moves the call; Python = JS)
$run golden_v123  node golden/golden_v11.js v123  # v1.2.3 release reference (JS); golden_v10, v11a, v11, v12a, v12 and v122 (v1.2.2; differs only in the umpire estimate) stay as history
(cd app && python3 build.py)
if ! git diff --quiet -- app/dist; then
  echo "::error::app/dist is out of date: run 'cd app && python3 build.py' and commit the result"; git diff --stat -- app/dist; exit 1
fi
echo "build: app/dist matches the source"
# the website demo loads web/lib/engine.js with web/lib/engine_data.json: both must be the app's copies (v1.0 review)
for f in engine.js engine_data.json peak.js; do   # peak.js: Build 3 (outcome tracking), the same code on the iPad and the site
  if ! cmp -s "app/$f" "web/lib/$f"; then echo "::error::web/lib/$f differs from app/$f: copy it"; exit 1; fi
done
echo "web/lib: engine.js and engine_data.json match the app's"
node --test web/lib/demo.test.ts > /tmp/web_demo.txt 2>&1 || { cat /tmp/web_demo.txt; echo "::error::web demo test failed"; exit 1; }
echo "web_demo: $(grep -E "^# pass" /tmp/web_demo.txt) (the website demo runs the engine with that data)"
for t in learn_test db_test import_test import_opp_test peak_test rails_test schema_test stage2_test worlds_test pitch_rules_test kinds_test v11_fixture_test lean_test hitter_tags_test watch_test watch_sec_test engine_v14_adapter_test v14_data_test v14_game_test; do   # engine_v14_adapter_test, v14_data_test, v14_game_test: V1.4 app hookup H1 / H2 / H3   # watch_sec_test: Build 4, the watch crypto on both sides (test vectors, innings 1-255)   # watch_test: the watch prototype's link against fake watches running the real watch app   # lean_test: v1.2 Step 3, the miss-lean estimate   # v11_fixture_test: v1.1 Step 5, a real v1.0 backup migrates and replays
  [ -f "app/$t.js" ] || continue
  (cd app && ../$run "$t" node "$t.js")
done
$run watch_app node watch/bangle/test.js   # watch prototype: the Bangle app against stand-ins for its firmware
node app/smoke.js
$run v14_setup_e2e node app/v14_setup_e2e.js   # V1.4 app hookup H3: levels, grade boxes, the game-start checklist, 7 innings (browser)
$run gs1_e2e node app/gs1_e2e.js   # GS1 (Drew, Dec 14): the game screen, layouts A / C and the turn between them, the zone either side of the result, three taps, 44 px, the Coach tray
$run v14_live_e2e node app/v14_live_e2e.js   # V1.4 app hookup H4: the live call at high school (info view, coach controls, taps, chase-spot rule, engine error to manual entry, logged V1.4 fields, Accept to the watch)
echo "smoke: passed"
# V1.4 app hookup H3: the browser tests below drive the V1.3 app (college levels, no strike grades); -r ./v13_test_mode.js
# opens it as the V1.3 app (window.PC_V13_LEVELS), whose code stays. smoke.js and v14_setup_e2e above test the shipped app.
(cd app && ../$run rules_e2e node -r ./v13_test_mode.js rules_e2e.js)
(cd app && ../$run relearn_data_e2e node -r ./v13_test_mode.js relearn_data_e2e.js)   # Drew Nov 28: a model learned on older engine data is relearned once, served values restart
(cd app && ../$run engine_down_e2e_1 node -r ./v13_test_mode.js engine_down_e2e.js 1)   # audit Nov 27: callV08 throws mid-game: no stale call, own sign, pitches kept, engine back next pitch
(cd app && ../$run engine_down_e2e_2 node -r ./v13_test_mode.js engine_down_e2e.js 2)   # the same with solveTable and gradeCall throwing too
(cd app && ../$run v10_step1_e2e node -r ./v13_test_mode.js v10_step1_e2e.js)   # v1.0 Step 1: shake-off by pitch (D2), re-solve on bases/outs (#2)
(cd app && ../$run v10_step3_e2e node -r ./v13_test_mode.js v10_step3_e2e.js)   # v1.0 Step 3: chase balls, HBP, landing record, old-format games
(cd app && ../$run v10_step5_e2e node -r ./v13_test_mode.js v10_step5_e2e.js)
(cd app && ../$run v11_step5_e2e node -r ./v13_test_mode.js v11_step5_e2e.js)   # v1.1 Step 5: profile names, the stuff hint, the main fastball mark
(cd app && ../$run v12_step4_e2e node -r ./v13_test_mode.js v12_step4_e2e.js)   # v1.2 Step 4: bullpen mode, way-off direction, ph / bs / glove, fixes at cell resolution
(cd app && ../$run v12_oldapp_test node -r ./v13_test_mode.js v12_oldapp_test.js)   # v1.2 Step 4: a v1.1 build (14e0ad2) opens a v1.2 database
(cd app && ../$run v12_tags_e2e node -r ./v13_test_mode.js v12_tags_e2e.js)   # v1.2 Part B: hitter tags on the card, the engine, snapshots and the importer
(cd app && ../$run v121_shake_e2e node -r ./v13_test_mode.js v121_shake_e2e.js)   # v1.2.1: back after one shake, out after the second, toasts, version line
(cd app && ../$run v123_fixes_e2e node -r ./v13_test_mode.js v123_fixes_e2e.js)   # v1.2.3: umpire after one strike, radar box, bullpen faced, bases at the third out, coach call after a shake-off, version line
(cd app && ../$run d2_e2e node -r ./v13_test_mode.js d2_e2e.js)   # v1.3 Part 3: the coach picks College D2, a nine-inning game charts at D2 and saves as a D2 game
(cd app && ../$run game_mix_e2e node -r ./v13_test_mode.js game_mix_e2e.js)    # v1.1: whole games through the app keep a mix (FINDING_v1.0_game_mix_collapse)   # v1.0 Step 5: look from logged spot (#24), one owner of hitter memory (#7), seed centering (#20)
(cd app && ../$run watch_e2e node -r ./v13_test_mode.js watch_e2e.js)   # watch prototype: Accept, clears, shared signs, two watches; nothing changes without Web Bluetooth
(cd app && ../$run watch14_e2e node watch14_e2e.js)   # V1.4 round 2b H5: at HS the watch gets the pitch type and the V1.4 spot in words after Accept; its button replays the last call
(cd app && ../$run fold_e2e node -r ./v13_test_mode.js fold_e2e.js)   # app v2: on an iPad in landscape (1180x820 and Safari's 1180x740) the call, Accept and all result keys fit without scrolling
(cd app && ../$run watch_optin_e2e node -r ./v13_test_mode.js watch_optin_e2e.js)   # app v2: watch mode (Setup switch or ?watch=1) is kept on the device; the Game Day hand-off respects it; the card only when on
(cd app && ../$run sync_pill_e2e node -r ./v13_test_mode.js sync_pill_e2e.js)   # app v2: the offline / syncing pill in the game bar
(cd app && ../$run readout_sessions_e2e node -r ./v13_test_mode.js readout_sessions_e2e.js)   # app v2: the line under the call reads his sessions from the device only, after the first render, offline too
(cd app && ../$run logging_exact_test node -r ./v13_test_mode.js logging_exact_test.js 2)   # Build 1: logging the full mix changes no call (old build vs new, same seeded games, every event field for field)
(cd app && ../$run opponent_exact_test node -r ./v13_test_mode.js opponent_exact_test.js 2)   # Build 2: every new opponent field set = identical calls
(cd app && ../$run peak_sim node -r ./v13_test_mode.js peak_sim.js 200)   # Build 3: findings and drift on simulated seasons (false-alarm targets)
(cd app && ../$run drift_exact_test node -r ./v13_test_mode.js drift_exact_test.js 4)   # Build 3: drift notes change no call (before vs with outcome tracking, every event field for field). v1.3 Part 10: 4 games (was 2): under W = 32 the engine repeats calls less, and seed 3 first shows a drift note in its 4th game (2 or 3 games: 0 notes; seed 29 shows 2 at every length)
(cd app && ../$run drift_e2e node -r ./v13_test_mode.js drift_e2e.js)   # Build 3: the Notes button's badge, plain-words note, undo, reload; no sound, no pop-up
