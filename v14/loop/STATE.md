# V1.4 loop state (round 2 started 2026-12-07 evening)

Branch feat/v14-partner, worktree C:/dev/pc-v14. Round 1 ended at f1a7c2c8. Round 2 order: B, A, E, D, then the
re-run of job C's scripts (three versions), then stop. Job F closed by Drew. G not started.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | B | Job 10d: engine fixes (contract rev 17) | PARKED (B4) | built and reviewed as ruled; clean reviews 7 and 8 on 9257637a; waits for Drew on B4 (step 5 numbers) | 6b25da1f, 5adc6386, 5341d224, ccd61c9c, 9257637a |
| 2 | A | Job 10c part 2: base refit | DONE | clean reviews 5 and 6 on a2cae1c9 | cf6a2780..bef1cd4f, report b095747a |
| 3 | E | Job 10g: late on the fastball | DONE | clean reviews 1 and 2 on f5f9bfcc | d8e4d861..4c92f8a3, report f5f9bfcc |
| 4 | D | Job 10f: tag pooling | DONE | clean reviews 3 and 4 on 925b9662 | fed558c1..c644c992, report 567faf44 |
| 5 | C2 | Re-run job 10e's scripts on the final engine and bundle, three versions; then PARK the filter question | DONE, PARKED (C2 question) | clean reviews 1 and 2 on ed4a0cfd | 4784a313, 2e0fbcad, 5edfc3ca, ed4a0cfd |
| - | C | Job 10e (round 1, measuring) | DONE | - | f19789d4, 515bf5de, da14e1e1 |
| - | F | Hitter grades | CLOSED by Drew (2.1a as written; words only) | - | - |
| - | G | Blind set and app hookup | NOT STARTED - needs Drew | - | - |

Step values: RE-CHECK DRAFT, CHECK, BUILD, REVIEW (n clean in a row), FIX.

# Round 3 (started 2026-12-08, on Drew's rulings of Dec 8)

Order: C2, B, E2; one change per job; each job done only after two clean reviews in a row. G stays parked.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | C2 | Engine: starting a setup never overrides a better pitch (ruling 1; contract rev 19) | DONE | clean reviews 3 and 4 on 9aa6c0d8 | 0970ca3b, 95d45231, c378d80f, 8a7289eb, ad97782b, afcae26d, caf6c27e, 0e8dd6fa, report 9aa6c0d8 |
| 2 | B | Job 10d: finish under ruling 1; re-check its nine call-changing readings | DONE | clean reviews 9 and 10 on 645b9d5f (10 reviews; blockers in 2, 4, 5, 7 were report text, fixed by the loop manager) | bae2928b..0d2d1d48, report e4d2f327, fixes 135d3cd8, 280e5416, 245f442b, 645b9d5f |
| 3 | E2 | The brake's fastball split (ruling 3) | DONE, STOPPED as ruled (HS 2022-2023 has one fastball kind; nothing built; choices (a)/(a2)/(b)/(c) for Drew) | clean reviews 27 and 28 on 46292737 (28 reviews; every blocker was report text, fixed by the loop manager) | c6ebc863..46292737 |

Round 3 ended 2026-12-08: C2 and B done; E2 stopped as ruled and reported. G stays parked.

# Round 4 (started 2026-12-10, on Drew's rulings of Dec 9)

Order: E3, L4; one change per job; each job done only after two clean reviews in a row. Loop rules A and B
(HARD_LIMITS.md). G stays parked.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | E3 | Job 10j: the brake's fastball split, option (a) (ruling 2); two-fastball test pitcher; readings 5 and 6 | STOPPED (loop rule A: test 71 failed); waits for Drew | built, not measured, not reviewed; engine, tests and contract set back to START for L4 | dc9dba17, 363e68dc, report and set-back (this commit) |
| 2 | L4 | Job 10k: setup 4 label wording (ruling 3); wording only | DONE | clean reviews 1 and 2 on ab52bfbc | 4ee2e857, 2f9c0a80, 8d1158b2, report ab52bfbc |

Round 4 ended 2026-12-10: E3 STOPPED (loop rule A, test 71; waits for Drew); L4 DONE. G stays parked.

# Round 5 (started 2026-12-10, on Drew's rulings of Dec 10)

Order: E3, L5, BENCH; one change per job; two clean reviews in a row each. Loop rules A and B. G stays parked.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | E3 | Job 10j restart: re-apply dc9dba17, test 71 fix (1), four-seam reliever, full measuring, readings 5 and 6 | DONE | clean reviews 1 and 2 on f6877238 | 75407744, e9d1ba69, report f6877238 |
| 2 | L5 | Job 10l: setup 4 label "Good setup pitch: off-speed again sets up the fastball." (ruling 4); wording only | DONE | clean reviews 1 and 2 on 6a681f51 | 3b56b088, ee0b0bf8, report 6a681f51 |
| 3 | BENCH | Rebuild app/engine_v14_bench.html on the current engine; technical only | DONE | clean reviews 1 and 2 on a8633ee0 | 9b461146, 16afa316, ebc22c5e, aa4cf4fd, c7e0f628, report a8633ee0 |

Round 5 ended 2026-12-10: E3, L5 and BENCH DONE. G stays parked. Engine ready to freeze on Drew's word.

# Round 6 (started 2026-12-10, on Drew's rulings of Dec 10, round 6)

Order: R13; done only after two clean reviews in a row. Then freeze on Drew's advance go, only if every freeze
condition holds. Loop rules A and B. G and the blind set not started.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | R13 | Job 10m: best strike pitch when a walk forces in a run (ruling 2); row 13 explanation; 96/4 report | STOPPED (loop rule A: test 20 failed); waits for Drew | built, not measured, not reviewed; engine, tests, bench page and contract set back to START | eb144c60, c3308a8f, ec731a3c, set-back (this commit) |

Round 6 ended 2026-12-10: R13 STOPPED (loop rule A, test 20); engine NOT frozen. G and the blind set not started.

Round 6 restart (2026-12-10, Drew's answer: option (b)): R13 restarts from c3308a8f. Status: BUILD.
R13 restart DONE: clean reviews 1 and 2 on 39be2633 (f5f5bab2, 47ec655e, 39be2633). Engine FROZEN: tag v14-engine-frozen on the round 6 end commit. G and the blind set not started.

# G, part 1: the blind set (started 2026-12-10, on Drew's go)

| Job | What | Status | Step | Commits |
|---|---|---|---|---|
| BLIND | Plan step 6: v14/blind/index.html, pools of 400 per list, score.js; frozen engine unchanged | PARKED for Drew (review 2 blocker 1: the spot V1.3 is given for logged pitches) | review 1 CLEAN, review 2 NOT CLEAN on 527e8b8d | 527e8b8d, park e6320bc2 |
| BLIND2 | Rebuild on Drew's answers of Dec 10: option (b) for V1.3, strike grades from earlier games, both lists | DONE, checks pass; app hookup not started | review 1 CLEAN, review 2 CLEAN on 1db1c7e2 | 1db1c7e2, reviews (this commit) |

The app hookup is not started.

# Round 7 (started 2026-12-11, on Drew's rulings of Dec 11)

The engine is unfrozen for the three ruled changes only; tag v14-engine-frozen (04bc533a) stays as it is. Step A: S30
(ruling 1), then CH0 (ruling 3), each done only after two clean reviews in a row; then the report-only "today" table for
ruling 2; then stop and report to Drew. Step B (job TODAY, re-freeze as v14-engine-frozen-2) waits for Drew's pick.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | S30 | Job 10n: best strike pitch at 3-0 / 3-1 on the pooled count table + grade + today; same measure for bases-loaded three balls (ruling 1) | DONE | clean reviews 1 and 2 on 23a9d0fb | 12a5e7ba, fb5e1bd0, 6eac2962, report 23a9d0fb |
| 2 | CH0 | Job 10o: at 0-0, 1-0, 1-1, 2-0, 2-1 a chase call enters the draw only as the outright best (ruling 3) | DONE | clean reviews 1 and 2 on 4c8f9729 | 32910b9f, e222933e, 2713e228, db4d201e, report 4c8f9729 |
| 3 | T2 | Report only: today's results under three sizes (ruling 2); no engine change | DONE (report only, not reviewed) | v14/REPORT_today_sizes.md | 51c653b5, e10b7cce |

Round 7 step A ended 2026-12-11: S30 and CH0 DONE, T2 reported; guard and tests fresh on the tip. Stopped for Drew's pick of the size (step B). Not frozen; v14-engine-frozen untouched.

# Round 7, step B (started 2026-12-11, on Drew's rulings of Dec 11, step B)

Order: TODAY, SCALE, CH0b; one change per job; two clean reviews in a row each. Then re-freeze (Drew's go in advance) as
v14-engine-frozen-2 only if every condition holds. v14-engine-frozen stays on 04bc533a.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | TODAY | Job 10p: today's results at 2x the measured size, everywhere (ruling 1) | DONE | clean reviews 1 and 2 on 3b6cc271 | cdb85d5d, 6c3bd2cf, 74a5c62b, dd900629, ee5fcafc, report 3b6cc271 |
| 2 | SCALE | Job 10q: shared grade step and shared average strike rate in the best-strike measure; "grades everywhere" count (ruling 2) | DONE | clean reviews 1 and 2 on 17059c13 | 9ad860c7, 43884116, 216c2b1d, d3c95726, 0c38eda2, report 17059c13 |
| 3 | CH0b | Job 10r: coach pitch-around / chase spot exempt from the early-chase rule (ruling 3) | DONE | clean reviews 1 and 2 on a96b44bc | c155991b, 48329fdd, 3056f084, 1b5310e7, 004d7462, 216944a0, report a96b44bc |

Round 7 step B ended 2026-12-11: TODAY, SCALE, CH0b DONE; every re-freeze condition holds; engine FROZEN again: tag v14-engine-frozen-2 on the step B end commit. v14-engine-frozen untouched. App hookup not started.

# App hookup, round 2 (started 2026-12-12; round 2b after Drew's computer shut down, on his answers of Dec 12)

Branch feat/v14-app. Plans: docs/PLAN_v14_app_hookup_round2_2026-12-12.md, docs/PLAN_v14_app_hookup_round2b_2026-12-12.md.

| Order | Job | What | Status | Step | Commits |
|---|---|---|---|---|---|
| 1 | R1a | Undo brings everything back; back to the engine reuses the seed | DONE, accepted by Drew | clean reviews 1 and 2 | 959ea685, bbd71a5d |
| 2 | DEV | Round-1 database change on the dev project; checks there | DONE, accepted by Drew | clean reviews 5 and 6 on 35a4322e (full check run cut off by the shutdown) | 994924fa, b8c7bc1c, 35a4322e, 0dce2943 |
| 3 | HP | Strike and Confidence 1-10 in the portal | DONE | 10 reviews (9 and 10 CLEAN in a row); full checks green on 833a1523; e2e 34 checks | 833a1523 |
| 4 | DBFIX | Repair dev's migration history; v09_intent on dev | DONE | dev history repaired, v09_intent applied; pending.js (db push rules): up to date, and the real CLI agreed on a local copy (review 4); 4 reviews (3 and 4 CLEAN in a row); full checks green | 3baa65e4, 08372460 |
| 5 | HP2 | Database rule: a player can't confirm his own strike grade | DONE | migration on local and dev (dev history 23 = repo); 4 reviews (1 and 2 Important, fixed: a type change and a copied id carried a confirmation over; 3 and 4 CLEAN in a row); v14_confirm_test 28 checks; hp2_replay 9 checks passed on dev; full checks green on c76c0fb4 | f66a23e7, 61f1d106, c76c0fb4 |
| 6 | H5 | Watch: pitch name and spot in words; the button replays | DONE | pitch type and the V1.4 spot in words after Accept; the button shows the last pitched call again (never one taken back); reviews 3 and 4 CLEAN; full checks green on fb18f536 (only the 14 known-red suites; watch_test 135, watch_sec_test 32, watch_app 117, watch_e2e 47, watch14_e2e 23; hashes same); later commits docs and one comment only | da19ce9a, 1a29253b, fb18f536, bec087bc, c798a64b |
| 7 | H6 | End to end, 7-inning HS game | DONE | web/tests/v14_game_e2e.js: 54 checks pass locally and against the dev project at 4406ee4f (67 + 19 pitches synced; dev rows checked by SQL; throwaway account removed); iPad checklist in docs/IPAD_CHECKLIST_v14_2026-12-12.md; 10 reviews (9 and 10 CLEAN in a row); full checks green on ba3e5b8e (later commits: test and docs only) | 0bc02e46 (app), 4406ee4f, 869fd465 |
| 8 | H7 | Release prep | DONE (6f405e0a; reviews 11 and 12 CLEAN in a row; full checks green on db87d0a7, later commits docs only) | app 1.6.0, version line names engine 1.4.0 on V1.4 teams; changelog, delete list, release checklist; main's Nov 30 watch commits conflict (release step 1, for Drew) | c9cb1273 |

# Analytics expansion A1 (Dec 17, 2026): DONE, stopped for Drew

Branch feat/analytics-a1 (from feat/analytics-a0). Report docs/REPORT_analytics_A1_2026-12-17.md.

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| A1a | Now stat functions, hand-counted tests, independent recompute | DONE | clean in a row on 82708ddc (recompute a second way + code) | 30a154b5, 9e2ca192, 82708ddc |
| A1b | private read, access test, recap byte-identity, isolation test | DONE | clean in a row on e68331dd (isolation + whole step) | 9e2ca192 .. e68331dd |
| A1c | dashboard screen, coach tab + player menu, Lighthouse | DONE | clean in a row on 453c0cea (screens + code); later commits touch only the A1b test | 82708ddc .. 453c0cea |

Not started: A2 (waits for Drew). Screenshots sent to Drew, not committed.

# Analytics expansion A2 (Dec 17, 2026): stopped for Drew

Branch feat/analytics-a2 (from feat/analytics-a1). Report docs/REPORT_analytics_A2_2026-12-17.md. **Migration 20261217000000_pitch_versions.sql is on local Docker only; Drew decides.**

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| A2a | A1 fixes (quality strike words, Game 1 / Game 2, phone More menu, map window) | DONE | 1 and 2 clean in a row | d6103cd5, 5a9b79d7, 2a0cd360 |
| A2b | pitch versions: table (local only), History functions, check measured, recompute 258,359 of 258,359 | DONE | 1 not clean (fixed), 2 and 3 clean in a row (both recomputed a second way) | 23cefde0, 3f7b2e0e, daf38136 |
| A2c | History in the private read; access 51/51; recap byte-identical; fence catches a planted import | DONE | 1 and 2 clean in a row | 608dfaa0, 3f7b2e0e |
| A2d | arsenal cards to a pitch sheet, Pitch versions widget, empty state; interaction 28/28; Lighthouse 7/7 | DONE | 1, 2 and 3 clean in a row (1 and 2 went through every screen; 3 checked the minor fixes) | 97bd8ccc, 0a162823, ced27194 |

Not started: A3 and A4 (wait for Drew). Screenshots sent to Drew, not committed.

# Analytics expansion A3 (Dec 17-18, 2026, on Drew's go): DONE through A3e; STOPPED for Drew (A4 not started)

Branch feat/analytics-a3 (from feat/analytics-a2). **Migrations local Docker only, Drew decides: 20261217000000_pitch_versions.sql amended in A3a (dismissed status); 20261217010000_projected.sql (A3c: projections cache, programs.projected_players, pc_set_projected_players, pc_projection_ok, clean-up triggers).**

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| A3a | "Not a change" (dismissed status, local migration), A2 range coverage measured on 600 pitchers (78.5-81.9%, label kept), coach phone bar, Safari/padding/date checked | DONE | 1 not clean (fixed), 2 and 3 clean in a row | 1d87a002 .. 4f5c2331, this commit |
| A3b | projection functions; rule 1 exact matches pass; calibration fitted; verification FAILS rule 3 (command coverage by size) and rule 4 (false gain 12.2-13.0% at 50/100/400) | STOPPED | not reviewed (stopped on a failed check) | 4a900ab1, e3e8cbbc, 9fd98609 |
| A3b-recal | smooth calibration (fit 700, verify 1,100 fresh): verify FAILS rule 2 (five cells 82.8-84.5%, over 83); rules 1, 3-7 pass | STOPPED | not reviewed (stopped on a failed check) | 13ef6da6, c2aa2630, 7b751c0f, 3d2b26f3 |
| A3b-recal close | amended rule 2 (77-85%, Drew's fifth set, recorded as after the results): every verify rule holds; Python read same counts | DONE | (no new code beyond the band and labels) | 4e8574e6, 849f66ce |
| A3c | background job, cache (bundle hash + data version), team switch; local migration 20261217010000_projected.sql; triggers by HTTP from the reports route and the upload actions; job e2e 36/36, trigger 16/16, plants as expected | DONE | 1 and 2 not clean (consent race, purge race: fixed), 3 and 4 clean in a row; later minors fixed in d3335246 (reviewed in A3e review 2) | 0910390d, e1a4fbbe, cda3d238, 82c8bc47, d3335246 |
| A3d | who sees Projected (RLS + loadProjected); access e2e 24/24; recap byte-identical vs A0 and e993a377 | DONE | 1 and 2 clean in a row | c8840dfc, 82c8bc47, d3335246 |
| A3e | card, How we estimate this sheet, team switch, phones, seed pitchers; screens 28/28; Lighthouse accessibility 100 on all 11 pages | DONE | 1 not clean (.big style leak: fixed), 2 and 3 clean in a row (all three went through every screen) | b85b5c31, d3335246, eac206f7 |
| A3 sixth set | switch help line (who counts as a coach); one fitted axis per card (below 0 when a range is, 8 px minimum bars); card hidden on a team not switched on (a locked team's dashboard is a 404 anyway); made-up command-leading card shot; trigger e2e: signed-out and cross-team calls run nothing; access e2e 28/28, trigger 32/32, screens 78/78, recap byte-identical | DONE | 1 not clean (axis labels could crowd: fixed), 2 and 3 clean in a row | 3d118870, 5ac8327f, 588d39ab |

# Analytics expansion A4 (Dec 19, 2026, on Drew's go of Dec 18): DONE A4a-A4e; STOPPED for Drew (A5 not started)

Branch feat/analytics-a4 (from feat/analytics-a3 d7c70d9b). Nothing pushed or merged. Report docs/REPORT_analytics_A4_2026-12-19.md. **Migration 20261219000000_perceived_shape.sql is on local Docker only; Drew decides.**

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| A4a | read-only look: where shape tags and arm slot live; the portal can reach the engine through the pitcher record, so A4 stores in the portal only | DONE | 1 not clean (fixed), 2 and 3 clean in a row | bcea666a, bbb0a7d7 |
| A4b | storage (local migration), input on the In his words card and the pitch sheet, card check by a second script reading the bundle (24/24), access e2e 88/88, interaction 29/29 | DONE | 1-4 not clean (fixed), 5 and 6 clean in a row | 2b208a76, 68ecedca, 9eb6eb51, 20e6f319 |
| A4c | display: chip under the map for a pitch he only described, muted line once measured, release height supersedes the slot pick, side in words for his hand; interaction 57/57 | DONE | 1-4 not clean (fixed), 5 and 6 clean in a row | 8b1cc56f, 33f33fba, 54b84d37, 50c20999 |
| A4d | fit notes: all text in web/lib/fit_notes.ts (four notes, R and L), wording test 6/6 failing on 11 plants, card visibility as Projected; interaction 69/69; fence plants 9/9 | DONE | 1, 2, 3, 5 not clean (fixed), 4 clean, 7 and 8 clean in a row (one read every note as a coach) | 3528a316, c2737a5a, 310f24d1, 412bdb4b, 5fafc027 |
| A4e | screens: seeded test pitchers (laid and removed by the screens test), screens 39/39 at laptop/iPad/iPhone, player's own screen in "your" words | DONE | 1 and 2 not clean (fixed), 3 and 4 clean in a row (1 and 3 went through every screen) | 91308d0e, 02e48277, d2d12578 |

Not started: A5. Screenshots sent to Drew, not committed.

# Analytics expansion A4f (Dec 19, 2026, on Drew's go of Dec 19): DONE A4f-1 to A4f-3; STOPPED for Drew (A5 not started)

Branch feat/analytics-a4 (from A4's tip a50be45b). Nothing pushed or merged. Report docs/REPORT_analytics_A4f_2026-12-19.md. No migration.

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| A4f-1 | wording follows who set the pick (ruling 2); "developing" tag (ruling 1, Q3); interaction 90/90 | DONE | 1 and 2 clean in a row | 415e221c, 2b11d953 |
| A4f-2 | the record's own shape tag: read, "In his record" line, both shown, notes follow the record (ruling 3); fence plants 11/11; screens 69/69 | DONE | 1 clean, 2 not clean (fixed), 3 and 4 clean in a row (3 rechecked frozen, fenced, record writes) | 6f0a6e14, 711f6b00, 4c89472a |
| A4f-3 | fit notes 1 and 4 "a same-handed hitter", merged (ruling 4); wording plants 12/12 | DONE | 1 and 2 clean in a row (1 read every note as a coach) | d7a08bbe |

Screens for Drew: web/tests/a4f_screens.mjs (18/18), sent, not committed. Lighthouse: dashboard-full 86, a4-shape-sheet 86, a4-shape-only 89 (accessibility 100, layout shift 0.000). Not started: A5.

## Analytics merge-readiness pass (Drew's ninth set, Dec 19 to 20, 2026)

Read-only except the wording fixes and M3b. Nothing merged, pushed, tagged or applied anywhere but local Docker.
Plan: docs/PLAN_merge_analytics_2026-12-19.md. Logs: C:/dev/pitch-caller-logs/merge_ready/. Scratch worktree
C:/dev/pc-merge-trial (kept, detached at e1b45f0b with a copied node_modules and a build), scratch branches
scratch/merge-trial-2026-12-19 and scratch/rebase-trial-2026-12-19 (kept, local only).

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| M0 | trial merge a0..a4: no conflicts, tree = a4; trial rebase: 11 conflicting stops, 11 files differ | run | n/a | none (scratch branches) |
| M1 | three migrations: no collisions, fresh apply, access rules, apply/undo/re-apply on a copy | run | n/a | undo scripts in 1f84c07e |
| M2 | three wording fixes (ruling 2) | DONE | 1 and 2 clean in a row | 44e59bbc, 0952dc0e |
| M3 | as-is runs: access 87/88 alone, 86/88 after the job; trigger 31/32 alone; one dashboard-access crash | run | n/a | none |
| M3b | test setup only (item 6): both suites green from a fresh seed, alone and after the job, 3 runs each | DONE | 1 and 2 clean in a row | d54f90be, 1af1bf51 |
| M4 | code ahead of the schema (4 states) and old code on the new schema: no page breaks | run | n/a | probes in 1f84c07e |
| M5 | public recap byte-identical to origin/main; fence plants caught; signed-out phone recap 41/41 | run | n/a | none |
| M6 | Lighthouse, 13 views, mobile, median of 3: performance 87-89, accessibility 100, layout shift 0.000 | run | n/a | none |
| M7 | unknown tag: 0 on the seed, 1 with A4 data; V1.4 ignores it, V1.3 stops the call | run | n/a | ledger entry in 1f84c07e |
| M8 | the plan | see SUMMARY | one claim-by-claim review | 1f84c07e and after |

Stopped after M8. Not started: A5.

## Analytics pre-launch fixes (Drew's tenth set, Dec 20, 2026): STOPPED at F3 for Drew

Branch feat/analytics-a4, not pushed. Logs C:/dev/pitch-caller-logs/prelaunch/. Nothing on the dev project, production, Vercel or origin.

| Step | What | Status | Reviews | Commits |
|---|---|---|---|---|
| F1 | revoke the pitch_versions id sequence grant (migration amended in place); undo re-checked as postgres | DONE | 1 and 2 clean in a row (review 2 found nothing to fix; OPEN_MINORS 66) | 81f93206, 9c044d5e |
| F2 | seed waits for the API's schema cache | DONE | n/a (test setup) | 3c4f5c89 |
| F3 | pitch-versions deletion / hold / withdrawal tests | STOPPED (rules A, 5): 2 checks fail, the read rule lets his coach read a row that got there anyway | 1 NOT CLEAN (fixed by making it a check) | c69d116a, eb2ac653 |
| F4 | PDFs against main | not run in the tenth set; run in the eleventh (below) | - | - |

**Eleventh set (Dec 20): STOPPED at the final runs (rule A)**: two dashboard-access repeats failed at their seed (probably the schema wait let them through too early, not proven; test setup). Everything else done:

| Ruling | What | Status | Reviews | Commits |
|---|---|---|---|---|
| 0 | pitch_versions read rule (broad check, amended in place); ledger entry on main's four tables | DONE | F3 re-run reviews 5 and 6 clean in a row (1 clean; 2, 3, 4 not clean on the ledger, fixed) | 99ee351d, dd7b6765 to fabbed3f |
| 1 | F3 re-run: 50/50, 3x alone and 3x in order (R1P, again in FINAL) | DONE | as above | 99ee351d, 7d246962 |
| 2 | grants list and undo re-run | DONE: only the new function's rows | - | - |
| 3 | Lighthouse, history views | DONE: 87, 88, 90, 87 (floor 85) | - | - |
| 4 | F4 PDFs vs e1b45f0b and origin/main | DONE: identical apart from dates (compressed parts opened, byte-position table left out), text identical; report_data.ts the only code difference | - | - |
| 5 | final runs, plan, claim review | runs: all pass but 2 dashboard-access seeds (STOP); plan updated; claim review NOT CLEAN, fixed (problems 1-3 and nits) | - | - |
| 6 | plan questions 1-3, 6 closed as answered | DONE (plan section 12) | - | - |

**Twelfth set (Dec 20): DONE; the merge point is green.** Last job before Drew's hosted steps. Not pushed, not merged.

| Ruling | What | Status | Logs | Commits |
|---|---|---|---|---|
| 7 | seed retries setup calls answered PGRST202 (60 s per call, clear message); 5 seeds + dashboard access ×3 | DONE (retry also shown by probes; caught the real case once in FINAL2) | prelaunch/R7 | 150719b5 |
| 8 | coach's team export for soft-deleted, held, parent-deleted pitchers (read-only, TEST DATA) | DONE: soft-deleted and late parent-deleted rows included; held: top-level rows left out, his id still inside games and packs (code); in the ledger entry | prelaunch/R8 | 05dfc653 |
| final | the full fresh set, access and trigger suites ×3 from fresh seeds | ALL PASSED | prelaunch/FINAL2 | - |
| plan | header, sections 4, 8, 11, 12 | updated; one claim review: NOT CLEAN (held-minor export wording), fixed | - | this commit and after |
