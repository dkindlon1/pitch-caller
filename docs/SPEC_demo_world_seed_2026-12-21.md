# Spec: demo world (simulated day-to-day usage) for PitchIQ

**Status: version 2, after review (Dec 21, 2026). Draft for Drew's approval.** Replaces docs/PROMPT_seed_usage_sim_2026-12-17.md once approved. Nothing here has been run. Claude has not seen the repo; D1 and spikes U1 to U3, U7 and U8 are the loop's first step.
**Changes from v1:** minimums from A3 now set the pitch volumes (new tier table); planted stories get their own data check (D5b); timestamps and backdating added (D5c); determinism check fixed so database-made ids and dates don't break it; the loop's detector is allowed to miss a planted change (manual mark is the main path); jobs run once per game in date order; college and D1 games may not be callable by the frozen engine (new unknown U7); removal covers sign-in accounts; the dashboard is checked against raw rows; how Drew views it on a phone is now an open question.

## Goal
One repeatable command builds a simulated "demo world" of four programs after 12 weeks of normal use, so every analytics screen and the portal look lived-in and can be clicked through, first on local Docker, then on the dev project.

## Non-goals
- Nothing on pitchiq-prod, main, tags, Vercel promote.
- No engine, bundle, iPad app, migration or analytics-code changes. If one seems needed, stop and report.
- Not real data and not evidence: it can't stand in for checklist item 12 (checking Now numbers against a real logged game).
- No tuning of the analytics to the planted stories. No emails, no Stripe, no outside services.
- No use of HS seasons 2024 to 2026 (stay closed; hs_open.py, 2022 to 2023, only if ever needed).

## Constraints
- Base: feat/analytics-a4 (tip 2b8c8e8f at the last report; confirm). New branch feat/demo-world. Push only on Drew's go.
- Engine sha256 db308edf…, bundle 09a3ab6a… printed at the start and end of every step.
- New files only under v14/seed/. Reuse the existing test seed by calling or importing it; never edit its files (they may live under web/ or app/).
- Local Docker Supabase for build and checks. The dev project (pitch-caller, fpoiqnswdmyprbyhgukq) only after D1 to D12 pass, and each hosted step waits for Drew's go.
- No secret, key, connection string or password printed in chat or in a report. Account passwords live in a git-ignored local file.
- Fixed seeds. Heavy runs use the desktop (about cores minus 2, memory guard).
- Commit as Claude (git -c user.name=Claude -c user.email=noreply@anthropic.com).

## The world (Drew's choices, Dec 21)
Window: the 12 weeks ending Dec 20, 2026. It is dated to look like a busy season whatever the weather (loop choice, flagged); no "fall ball" labels anywhere on screen.
| Program | Teams | Pitchers | Staff | Projected switch |
|---|---|---|---|---|
| Seed: Lakeview HS | varsity | 14 | head coach (owner), pitching coach | on |
| Seed: Rivers Travel | 14U, 16U | 18 | one coach on both, different roles | on, both teams |
| Seed: Northfield College (D3) | 1 | 16 | owner, pitching coach, pitch-caller-only, one read-only viewer | off (level not supported) |
| Seed: Summit D1 | 1 | 10 | owner, one coach; light use | off (same) |
One organization is lapsed (locked out, data export sent). About 60 charted games, 6,000 to 8,000 charted pitches, plus bullpen uploads. About 60% of pitchers have a linked login; one under-13 account run by a parent; one under-18 with parent approval pending.

**Volume tiers for the 32 HS and travel pitchers** (from A3's rulings: command needs 50 pitches of that pitch, missing bats 100, each tagged "early" until double; velocity has its own minimum the loop set). The point is that the dashboard shows every state, not that totals hit a number:
- 4 "full" pitchers: at least one lever past "early" (about 100+ of a pitch for command, 200+ for missing bats).
- 8 "early" pitchers: past a minimum, not yet double.
- 14 "not enough yet" pitchers: real use, but under the minimums on most pitches.
- 6 "new" pitchers: under 10 pitches; widgets say so.

Habits, not just volume: games every 2 to 4 days with a bye week and a few doubleheaders (shown as "Game 1" and "Game 2"); starters, relievers, one bullpen-only pitcher; pitch counts within each team's rule; about 15% of pitches with no landing cell and 25% with no contact quality; a couple of partly charted games; coach overrides, shake-offs, cross-ups; one offline game synced a day late; one game ended the next morning; grade changes with one reverted; learned-value flags of different ages; invites pending, accepted late, cancelled; opponents with unevenly filled hitters; coach notes, a few sent recaps, one frozen season recap, one public link with two sections on; sign-ups spread over four months.

Planted stories (never tuned for): two pitchers change a slider from sweeper to gyro mid-window, each with enough slider pitches in both versions to compare, a manual version mark on one and an upload-triggered suggestion on the other (the detector may miss; A2 measured 40 to 70% on a 6-inch change, and it can't fire before the 4th upload with that pitch); one other suggestion is dismissed; three pitchers improve steadily; two have a slider that does not land; one is injured for two weeks; at least six have no story.

## Deliverables and checks
| ID | What exists when done | Acceptance check |
|---|---|---|
| D1 | v14/seed/INVENTORY.md: what the existing test seed creates, table by table, and whether rows come from the real game path or direct inserts | Command prints per-table row counts of the existing seed; the file lists every table touched and its source |
| D2 | v14/seed/WORLD.md: this spec's numbers per table, tiers, stories, source of each table's rows | Review: every row of the world section appears with a count |
| D3 | Deterministic generator and one command for the whole world | Two builds from fresh databases give the same generator plan (a file hash) and the same per-table row counts and checksums after dropping database-made ids and clock columns; the dropped columns are listed |
| D4 | Games and pitches written through the real path (frozen engine, existing simulator, the app's own sync) | Independent script: every game has events, pack version and learned rows; no event type the app never writes. Any table written another way is listed |
| D5 | The messiness above | Measured rates: landing-cell gap 12 to 18%, contact gap 22 to 28%, 2 or more partly charted games |
| D5b | Planted stories present in the raw rows | Script recomputes from events: improvers' strike % in the last 3 weeks beats the first 3 by a stated margin; non-landing sliders sit 10+ points under their team's average; the injured pitcher has no appearance for 14 days; story-free pitchers stay within a stated band of their own average; tier counts match the table |
| D5c | Dates spread over the window, not clustered at build time | Per-week counts of games, uploads, invites used, sign-ups, audit entries, recaps sent; nothing dated after Dec 20; any column set by direct update is listed |
| D6 | Accounts, roles, invites, minors, parent link, lapsed org | Permission script: a coach sees only his team; a player only himself; a parent only his child; the owner reads opponents on every team; signed out sees nothing; the lapsed org is locked |
| D7 | Uploads at realistic cadence; shape drift; proposals (pending, accepted, rejected); excluded and "developing" pitches; version marks and suggestions | Script prints sessions per active uploader per 2 weeks and field fill rates next to what the schema allows; the two planted slider pitchers each have two versions to compare; suggestion states (pending, dismissed) present |
| D8 | The app's own background jobs run in game date order, once per game and upload, with a local CRON_SECRET | Job log has no failure lines; per-pitcher state counts (full, early, not enough yet, new) match the tier table; projection rows only for HS and travel, none for college and D1 |
| D9 | Projected team switch on for Lakeview and both Rivers teams, off elsewhere | A player on an "on" team sees the Projected card; on an "off" team sees nothing and no empty box; a college page shows no Projected |
| D10 | Independent check script (separate code from the generator), reading only the database | Runs clean on local; output saved to a file |
| D10b | Dashboard against raw rows | For 5 pitchers (one per tier, plus a doubleheader day), K, BB, strike % and the count grid from the dashboard match an independent recompute from raw events. This is test data, not checklist item 12 |
| D11 | Remove script by seed ids in v14/seed/manifest.json (soft delete where the app syncs; sign-in accounts removed too) | On a throwaway local copy: zero seed rows and accounts visible; rows outside the seed unchanged (checksums before and after) |
| D12 | Demo walkthrough: scripted browser pass as coach, player and parent at 1440x900, 820x1180, 390x844; signed-out recap and PDF | Screenshots saved, not committed; signed-out recap and PDF contain none of "Projected", "If he improved", "Estimate", "early sign" (searched, count 0); a list of anything empty, uniform or fake |
| D13 | Dev load, after Drew's go: `db push` dry run lists exactly the three analytics migrations; apply; load; check script against dev | Dry-run output pasted; dev row counts before and after; check script clean; Advisors show no new security error; the existing dev rows are untouched |
| D13b | Demo reachable on Drew's iPhone and iPad (Drew's choice, Dec 21: both devices), via a preview deploy of feat/demo-world pointed at the dev project, after Drew's go to push the branch and set the preview's environment variables | Before the push, Drew confirms the preview's Supabase target is the dev project and not pitchiq-prod (checklist Phase 0, item 2); the loop prints which project the preview's variables name, without printing any key; the app loads on both devices and the seed accounts can sign in; if the target is wrong, stop |
| D14 | docs/REPORT_demo_world_2026-12-21.md | Short, plain words, Verified and Not verified lists |

**End-to-end check:** on a fresh local database, one command resets, applies main plus V1.4 plus analytics, builds the world, runs the jobs, runs the check scripts and the walkthrough, then removes it on a copy. It prints pass or fail per deliverable D3 to D12.

**Judgment calls for Drew:** does it look like a real customer; do the stories read as believable; is anything too uniform. Real iPhone and iPad Safari are Drew's checks (checklist step 10), done through D13b. The preview must be signed-in only for seed accounts and must not be shared publicly; it holds fake data but real-looking pages.

## Interfaces
- Seed programs and organizations are named "Seed: …"; accounts use @example.test emails and a "Seed" name tag.
- No marker on each row (several tables can't carry one without a migration). Every seeded row hangs under a seed program or organization, listed in v14/seed/manifest.json (with the account ids). Removal and "nothing outside the seed changed" both use it.
- Commands (names proposed): `v14/seed/build`, `check`, `jobs`, `walkthrough`, `remove`, `run_all`.

## Unknowns and spikes (run first, throwaway)
| # | Unknown | Spike | Result that changes the design |
|---|---|---|---|
| U1 | What the existing test seed does and whether it scales to about 60 games | D1 inventory plus a 3-game build | If it inserts rows directly, D4 needs a driver through the real path |
| U2 | Can messiness be applied at the charting input without touching the engine | One game with gaps applied, then the app's own sync | If not, apply it as a later stage and list those tables |
| U3 | Do the jobs run locally with a CRON_SECRET, and how long for about 60 pitchers, once per game | Run on the 3-game build | If slow or failing, split by program |
| U4 | ~~Minimum pitches~~ Answered by A3 rulings (50 command, 100 missing bats, "early" until double). Still to read: velocity's minimum and the A0 report | Read A3's report | Tier sizes move if the velocity minimum is large |
| U5 | Dev facts: what a Vercel preview points at; none of the three migrations on dev (checklist Phase 0, items 2 and 3) | Drew's checks | If a preview points at prod or a migration is already on dev, stop before D13 |
| U6 | Creating seed sign-in accounts on hosted dev without sending mail | Local test of the admin path first | If it would send mail, create them with confirmation off and say so |
| U7 | V1.4 is HS/travel only. Can the frozen engine and game app call games for college and D1 teams at all, and with which engine? | Create a college team locally and chart one game | If not, college and D1 games come from the older engine through the same app path, or shrink to a few games; say which |
| U8 | Can dates (created, synced, used, audit) be backdated through the real path | Chart one game under a faked clock; read the columns | Columns that can't be backdated get a direct update, listed in D5c |

## Definition of done
All of D3 to D12 pass in a fresh run with output pasted; D13 passes if Drew has said go; existing suites still pass unchanged (python tests_guard_2026.py, node app/engine_v14_test.js, web build, tsc, web tests); both hashes unchanged; two clean reviews in a row on the check scripts; a Verified and Not verified report. Nothing is called done that was not run.

## Change control
Frozen after approval. New information becomes a proposed amendment with its effect on the deliverables; Drew approves it. No check is weakened to make something pass. After two failed fix attempts on one deliverable, stop and report.

## Not read by Claude
The A0 and A3 reports (only their prompts), the merge plan, and the repo itself.

## Approved amendments (Dec 22)

Drew's rulings of Dec 22, recorded word for word. They apply to the amendments A1 to A21 proposed in v14/seed/WORLD.md; the text above is unchanged.

A1 to A19 are approved as written, with these conditions:
- **A1:** option A (college and D1 on the V1.3 app). Fallback B is not approved. Say in the report exactly where the V1.3 label can be seen (data, team name or screen).
- **A2, extra check:** every team that isn't lapsed has a game or an upload in the 7 days up to Dec 20.
- **A4:** list every column and document key left out of the two-build comparison. Pitches, results, grades, counts and states stay compared. Nothing else may be added to the list without Drew.
- **A5:** approved for local only. Direct updates touch seed rows by id only. Every trigger turned off is turned back on, and a check shows it. Turning triggers off on the dev project is not approved; that is asked again before S6.
- **A9 (before S6):** mail rows are marked skipped before any dev load, and dev and the preview have no mail provider. Both, checked.
- **A10:** the extra platform admin account is for the export only. Remove its admin right right after the export is made, and show that it is gone. On the dev project this is asked again before S6.
- **A14:** where a player has a linked login, call the upload function as that player if it allows it, so the upload shows as his. If it doesn't allow it, say so.
- **A15:** before building, show the 14U season dates and confirm that the 14U games after Nov 30 needed for A21 don't contradict the frozen recap. If they do, stop and report.
- **A16:** the end pass runs after all uploads, and a check shows that upload-driven results (version suggestions, proposals) are there.
- **A18:** do not adjust a planted jump until the detector fires. If it doesn't fire for R16-01, use a manual mark on him and report it.
- **A17:** approved. A sparse audit page is accepted; don't pad it with invented actions.

**A20: option (a).** The export link's expiry and the date inside the export file are the only two dates allowed after Dec 20.

**A21: approved with a fix.**
- At least 8 named no-story pitchers are scheduled to throw 20 or more pitches in the last 3 weeks (R14-02, R14-03, L06, R16-05, L07, R14-04 and two spares you name). The check fails if fewer than 6 qualify.
- Of those judged, at most 1 may be outside two standard errors, and it is named. By chance alone about 1 correct build in 4 would otherwise fail with 6 pitchers. Never change a seed to get a pass.
- Change when pitches are thrown, not totals or tiers.
- **Same problem for the planted stories:** guarantee by schedule that each improver has enough pitches in both the first 3 and the last 3 weeks, and each non-landing slider enough sliders, to be judged. State the floor for each before building. If a total is too small for that, stop and report.

### Drew's rulings on A22 to A24 (Dec 22)

Recorded word for word.

**A22: approved with conditions.** This replaces the strike % wording in D5b for improvers and non-landing sliders.
- Zone % as the dashboard computes it (located pitches only). The independent script computes it with its own code.
- Improvers: last 3 weeks at least 8 points over the first 3. Non-landing sliders: at least 5 points under their teammates' sliders, his own excluded.
- At most one of the five may miss its margin, and it is named. The one that misses must still go the right way (improver up, slider under his teammates'), or D5b fails.
- The planted true grades are checked exactly for all five, with no allowance.
- A story that misses is not presented as a story in the walkthrough.
- Strike % is printed next to zone % for all five, for information only.
- D10b also checks zone % against raw rows for the pitchers it covers.
- Never change a seed to get a pass.
- Before building, print the pass chance under these exact rules. This replaces check_schedule.js's 9-in-10 line: under 85%, stop.

**A23: approved.** **A24: approved.**

### Drew's rulings on A25 to A28 and the dating step (Dec 22)

Recorded word for word.

- **A25:** option (a). L05's slider floor is 12. His grades and story do not change. Print his slider count next to his D5b result.
- **The 85% pass-chance line is removed.** It gated on a prediction. D5b on the built data is the check, with A22's conditions unchanged. Never change a seed.
- **A26: not approved.** Game endings stay as they are. Instead, among HS and travel tiers, "full" may be 3 to 5 and "early" 7 to 9; "not enough yet" and "new" stay exact. Name anyone who landed outside his planned tier.
- **A27:** approved (8-pitch margin, "called: no pitcher left").
- **A28:** approved, with one condition: a document key or column is left out only where its value is a date, a time, an id or a random secret. A check shows that.
- **D3 dated columns:** compare the calendar date (in the team's time zone), not the exact time.
- **Pitch total:** up to 8,300 is accepted.
- **Dating step: one more fix attempt is allowed** for the two open defects. For each, first write a check that fails on build A, then fix.
  1. Timestamps without a time zone are read and written as UTC. Check every such column, not only auth.sessions.refreshed_at.
  2. Order check for every invited person: invite, then sign-up, then terms acceptance, then consent (under 18), then membership. No step earlier than the one before it.

Change to the stop rule, for this job only: if a D3, D4, D5, D5b or D5c check fails, don't stop there. Finish every step that can still run, then report all failures together. Stop at once only for: a changed engine or bundle hash, anything touching the network or a hosted project, or a secret printed.
