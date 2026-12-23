# Demo world S2 final: report (Dec 22, 2026)

Branch feat/demo-world, from d58eba21 (had not moved). Local Docker Supabase only, mail off, nothing pushed.
Engine db308edf… and bundle 09a3ab6a… were unchanged at the start and end of both builds. Plan a4b1387c… (the same
60 games as c055e27c…; only A25's floor was added). Outputs are in v14/seed/out/s2_*.txt.

## Result: HOLD for S3

**D3 fails: two builds from fresh databases don't match in game play.** The tier check fails on build A and passes
on build B, so that result depends on the same problem.

| Check | Build A | Build B |
|---|---|---|
| D3 two builds match | **FAIL**: 45 tables the same, 8 differ (events, games, learned, packs, projections, peak_baselines, outcome_findings, opp_suggestions). Same plan hash; A28 passes in both dumps | |
| D4 events, pack, learned rows, engines | PASS: 60 games, 60 packs, 251 learned; V1.4 for HS and travel, V1.3 1.3.5 for college | PASS |
| D5 messiness | PASS: cells 15.3%, contact 26.0%, 2 partly charted | PASS: 15.3%, 25.8%, 2 |
| Pitch total (up to 8,300) | PASS: 8,170 | PASS: 8,139 |
| Caps, rest, A2 | PASS (8-pitch margin: none over) | PASS |
| D5b stories (A22) | PASS: all five meet their margins | PASS: all five |
| D5b true grades, injured, A21 | PASS (8 judged, none outside) | PASS |
| D5b tiers (full 3-5, early 7-9, ney 14, new 6) | **FAIL**: 5 / 8 / **13** / 6 | PASS: 5 / 7 / 14 / 6 |
| D5c nothing after Dec 20, none before Aug 1 | PASS | PASS |
| D5c timestamps without a time zone | PASS (6 sessions) | PASS |
| D5c order for every invited person | PASS (6 invites) | PASS |

**Outside their planned tier.** Build A: Brady Klein (early to full, busiest 144) and Carter Hale (not enough yet to
early, busiest 53). Build B: Brady Klein (early to full, busiest 125).

**Stories, zone %** (A / B):
- L03: +21.5 / +21.5
- L04: +30.3 / +30.3
- R16-02: +12.8 / +23.6 (each needs +8)
- L05 slider: 10.8 / 10.8 under, **slider count 17 of 144** (floor 12)
- R16-03 slider: 9.9 / 9.2 under, 74 / 53 sliders (each needs 5)

**Why D3 fails.** The two pitch logs match for 608 pitches, then part at NF-02 (Northfield, Oct 3), pitch 3. The V1.3
engine called a Splitter in build A and a Slider in build B, at the same count after the same two pitches. Every
account, dating, invite, consent, legal and mail table matches, so the dating step is repeatable. Game play is not.
My guess (**not verified**) is state the iPad holds between games, such as learned values from NF-01 reaching the iPad at a
different moment in each build. This is a generator defect, outside the fixes this job allowed, so I did not try to
fix it.

## The two dating fixes (one attempt, each with a check first)

1. **Timestamps without a time zone.** Only three such columns exist: auth.sessions.refreshed_at, and
   auth.one_time_tokens created_at and updated_at (0 seed rows). The new check failed on the old build A (6 of 6
   sessions out of span; s2_check_buildA_dating_checks.txt). The fix makes dating.js read these columns as UTC (it
   already wrote UTC). In both new builds, refreshed_at equals updated_at to the second.
2. **Order for every invited person.** The new check failed on the old build A: the parent's sign-up came before the
   invite. The fix has the parent consent at 09:35, after terms at 09:32. In both new builds, invite 13:30, sign-up
   13:30, terms 13:32, consent 13:35, membership 13:35.

## Decided by the loop (flagged)

- Tier ruling read strictly: "not enough yet" and "new" must be the same 14 and 6 pitchers, not only the counts.
  Build A fails under either reading.
- projections.cache_key (bundle hash plus a hash of the inputs) is treated as an id under A28.
- Learned-row ids (h2:hitter, p:pitcher) are now compared after relabelling, not left out. That makes D3 stricter.
- A session's refreshed_at must be within a minute of its updated_at (review 1).
- The D5c cutoff is midnight in each team's time zone (review 1). For Summit that is Chicago, one hour later.
- Tier rows also need a hitter side and one of the six results, as projRowsOf counts them (review 1).
- admin_audit rows the seed admin writes with no organization are now in scope (review 1). Build A ran with the older
  dating.js, which lacks this. It can't change S2 data: there are 0 admin_audit rows.

## Reviews

- Review 1: four defects found and fixed in 6eec0750.
- Review 2: clean.
- Review 3: clean, so reviews 2 and 3 are **two clean in a row**. It confirmed the D3 fail is real: the build logs differ
  on their own, and a second dump of build B matched it in all 53 tables.
- One latent false-FAIL is noted and left as a conservative bound. It is the Eastern cutoff for a timestamp without a
  time zone in a row with no created_at or updated_at. No such row exists now.

S3/S4 items left open on purpose, since fixing them would reset the count and none affects S2 data:
- the count rule should be ported from countOf;
- dump.js device labels for an iPad shared by two teams;
- zone-less strings in documents;
- A20's export dates;
- the A2 line counting uploads;
- the order check placing used_at.

## Not verified

- The cause of the D3 difference (hypothesis above).
- Whether a third build would land in build A's or build B's tiers.
- Review of the dating step (dating.js, build.js) itself. The reviews cover check.js and dump.js, as the spec asks.
- Tier counts approximate projected_input.ts (the pitch-resolver key is not ported). The app's own projections are S3 (D8).
- S3 not started.
