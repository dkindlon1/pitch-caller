# D2 world file: the demo world, table by table

Demo world, job S1, step S1g (Dec 21, 2026). Written from the spec's world section (docs/SPEC_demo_world_seed_2026-12-21.md,
"The world"), adjusted for what spikes U1, U2, U3, U7, U8 found (v14/seed/INVENTORY.md, v14/seed/SPIKES.md) and the
minimums read in S1a (v14/seed/NOTES_S1a.md). **This file plans; nothing here has been built.** Every number below is
a target for S2 to S5, not a measurement, unless it says "measured". Changes from the spec are flagged **[A#]** and
listed under "Proposed amendments" at the end; Drew approves them, and none is applied here.

**Drew's rulings, Dec 22 (word for word in v14/loop/SUMMARY.md and the spec's "Approved amendments (Dec 22)").** A1 to
A19 approved as written, with conditions; A20 option (a); A21 approved with a fix. What they change here:
- A1: option A only (college and D1 on the V1.3 app); fallback B is **not approved**, so every "under option B" figure
  below is void. The report says where the V1.3 label can be seen.
- A2: extra check: every team that isn't lapsed has a game or an upload in the 7 days up to Dec 20 (Dec 14 to 20).
- A4: every column and document key left out of the two-build comparison is listed; pitches, results, grades, counts
  and states stay compared; nothing is added to that list without Drew.
- A5: local only. Direct updates touch seed rows by id only; every trigger turned off is turned back on, and a check
  shows it. Triggers off on dev is asked again before S6.
- A9: before S6, mail rows are marked skipped before any dev load, and dev and the preview have no mail provider (both
  checked).
- A10: the platform admin right is for the export only, removed right after it, and shown gone (asked again for dev).
- A14: uploads for a player with a linked login go in as that player if the function allows it; otherwise said so.
- A15: before building, the 14U season dates are shown and checked against the 14U games after Nov 30 that A21 needs.
- A16: the end pass runs after all uploads; a check shows the upload-driven results (version suggestions, proposals).
- A17: approved; a sparse audit page is accepted, not padded.
- A18: a planted jump is not adjusted until the detector fires; if it doesn't fire for R16-01, he gets a manual mark,
  reported.
- A20: option (a): the export link's expiry and the date inside the export file are the only two dates allowed after
  Dec 20.
- A21: at least 8 named no-story pitchers are scheduled for 20+ pitches in the last 3 weeks (R14-02, R14-03, L06,
  R16-05, L07, R14-04 and two spares named in the schedule, S2b); the check fails if fewer than 6 qualify; of those
  judged at most 1 may be outside two standard errors, and it is named; seeds are never changed for a pass; only when
  pitches are thrown changes, not totals or tiers. The improvers and non-landing sliders get a floor by schedule
  (pitches in the first and last 3 weeks; sliders), stated before building (S2b).

**Drew's rulings on A22 to A24, Dec 22 (word for word in v14/loop/SUMMARY.md and the spec).** A22 approved with
conditions; A23 and A24 approved. What they change here:
- A22: D5b judges the improvers and the non-landing sliders on **zone %** as the dashboard computes it (landing cell
  inside the zone, of located pitches), recomputed by the independent script with its own code: improvers last 3 weeks
  at least 8 points over the first 3; non-landing sliders at least 5 points under their teammates' sliders (his own
  excluded). At most one of the five may miss its margin, named, and it must still go the right way, or D5b fails. The
  planted true grades are checked exactly for all five. A story that misses is not shown as a story in the walkthrough.
  Strike % is printed next to zone % for information. D10b also checks zone % against raw rows. Seeds are never
  changed for a pass. The pass chance under these rules is printed before building (check_schedule.js); under 85%, stop.
- A23: Rivers: no game the day after a doubleheader; 14U games end after 6 innings (time limit).
- A24: planned totals move from section 3's numbers where game length needs it (new pitchers one batter, about 4; the
  lapsed team 115, 95, 45, 40, 30, 20; the pitcher with the most room in his band takes each game's leftover).

**Drew's rulings on A25 to A28 and the dating step, Dec 22 (word for word in v14/loop/SUMMARY.md and the spec).** What
they change here:
- A25: option (a): L05's slider floor is 12 (was 30); his grades and story do not change; his slider count is printed
  next to his D5b result. Section 5's "30+ sliders each" now reads 30+ for R16-03 and 12+ for L05.
- The 85% pass-chance line is removed from check_schedule.js; D5b on the built data is the check, A22's conditions
  unchanged; seeds are never changed.
- A26: not approved; game endings stay as they are. Section 3's tier table is judged with a range: among HS and travel
  pitchers "full" 3 to 5 and "early" 7 to 9; "not enough yet" (14) and "new" (6) exact. Anyone outside his planned
  tier is named.
- A27: approved (the driver changes pitchers 8 under the limit; "called: no pitcher left").
- A28: approved, on condition that a column or document key is left out of D3 only where its value is a date, a time,
  an id or a random secret, shown by a check (dump.js).
- D3: dated columns are compared as the calendar date in the team's time zone, not the exact time.
- Pitch total: up to 8,300 accepted (section 1's 6,000 to 8,000).
- The dating step gets one more fix attempt for its two open defects, each with a check written first that fails on
  build A: timestamps without a time zone read and written as UTC (every such column); and for every invited person,
  invite, then sign-up, then terms acceptance, then consent (under 18), then membership.

## 1. Window and shape

- Window: the 12 weeks ending Dec 20, 2026 (Sep 28 to Dec 20). Dated as a busy season whatever the weather; no "fall
  ball" label anywhere on screen (spec; loop choice in the spec, kept).
- Nothing dated after Dec 20 (D5c). Server-written dates need direct updates to meet this (section 7, [A5]); that
  includes the pending invites, whose created_at is set to Dec 20 [A6].

## 2. The programs

| Program | Teams (level) | Pitchers | Staff (accounts) | Projected switch | Charted games | Charted pitches | Engine that calls its games |
|---|---|---|---|---|---|---|---|
| Seed: Lakeview HS | varsity (hs) | 14 | head coach (owner), pitching coach: 2 | on | 15 | about 1,760 | V1.4 (1.4.0, bundle 09a3ab6a…) |
| Seed: Rivers Travel | 14U, 16U (travel) | 18 (9 + 9) | one coach on both, different roles (spec): head coach (owner) on 16U, pitching coach on 14U with the manage_roster toggle turned on (`pc_set_member` member_perms, live definition 20261114000000_game_plans.sql:75), because adding pitchers and catchers needs manage_roster, which the pitching preset lacks (pitchiq_teams.sql:200; the live write rule, 20261119003000_owner_opponents.sql:55-57); needed in S2 already (14U's roster and the under-13 steps), so S2 checks the toggle works: 1 account, 2 memberships | on, both teams | 8 (14U) + 10 (16U) | about 765 + 1,030 | V1.4 |
| Seed: Northfield College (D3) | 1 (college_d3) | 16 | owner, pitching coach, pitch-caller-only, read-only viewer: 4 | off (level not supported) | 18 | about 2,340 | **V1.3 (1.3.5) [A1]** |
| Seed: Summit D1 | 1 (college_d1) | 10 | owner, one coach; light use: 2 | off (same) | 6 | about 780 | **V1.3 (1.3.5) [A1]** |
| Seed: Lapsed (fifth organization) **[A10]** | 1 (hs) | 6 | owner: 1 | off (the organization is locked) | 3, before the lapse | about 330 | V1.4 |
| **Total** | 6 teams in 5 organizations | **64** | **10 staff accounts, 11 staff memberships** | 3 teams on | **60** | **about 7,000** | |

The spec's "about 60 charted games, 6,000 to 8,000 charted pitches" holds **only if the college programs chart about
24 games** (section 4, [A2]). Per-game pitch counts measured in the spikes: V1.4 HS games 92 to 147 our pitches
(S1b 102 to 128; S1f's runs 92 to 147, s1f_12games_run.txt and s1f_pergame.txt; 7 innings), V1.3 college games 121 and 136 (S1c). The plan uses about 117 for HS, 95 to 105 for travel, 130 for
college (inside the two measured college games; the V1.3 app's innings setting for college was not measured). The HS and
travel numbers in this table are PitchIQ-called pitches (section 3); charted (raw) pitches run about 3% higher where coach
overrides are planned. Either way the total stays inside the spec's 6,000 to 8,000.

- **Bullpen uploads:** about 110 sessions, about 2,750 upload pitches (section 6).
- **Linked logins:** 35 of 58 pitchers in the four programs (60%), including the under-13 player (R14-07), whose link is held by a
  parent's account, and the under-18 (R16-06) whose parent approval is pending **[A11]**. The lapsed organization has no linked
  players, so over all 64 pitchers the share is 55%; the spec's "about 60%" holds over the four programs [A10].

## 3. Volume tiers: the 32 HS and travel pitchers

Minimums (S1a, web/lib/projected.ts:40-41): command 50 pitches of that pitch, missing bats 100, velocity 100 fastballs;
each "early" until double. Velocity's minimum equals missing bats', so **it does not move the tiers (U4)**. In practice
(NOTES_S1a.md section 3): "full" = one pitch at 100+; "early" = busiest pitch 50 to 99; "not enough yet" = every pitch
under 50 **[A12]**; "new" = under 10 game pitches.

**These are counts of PitchIQ-called pitches** (source "engine", by the pitch actually thrown, with a count, intent and
hitter side): Projected leaves out a coach's own pitch ("manual") and anything logged without a call
(web/lib/projected_input.ts:1-6, 37-46). Raw totals run about 3% higher where coach overrides are planned (section 4);
the D5b tier check must count the way projected_input.ts does, not raw pitches.

Game pitches per pitcher (PitchIQ-called, totals over the window; "busiest" is his most-thrown pitch, normally the fastball):

| Tier (spec count) | Pitcher (team) | Game pitches | Busiest pitch | Card states it should show | Story |
|---|---|---|---|---|---|
| full (4) | L01 (Lakeview) | 520 | FB 270 | FB: command, missing bats, velocity all shown | one suggestion dismissed (changeup, uploads) |
| | L02 (Lakeview) | 430 | FB 230; SL 110 | FB all shown; SL command shown, missing bats early | slider sweeper to gyro, **manual mark** |
| | R16-01 (16U) | 380 | FB 210; SL 110 (a little over the lines, so the card states don't flip at exactly 200 and 100) | FB all shown; SL command shown, missing bats early | slider sweeper to gyro, **upload suggestion** |
| | R14-01 (14U) | 300 | FB 160 | FB command shown, missing bats and velocity early | curveball suggestion left pending (uploads) [A18] |
| early (8) | L03 (Lakeview) | 175 | FB 95 | command early on FB | improves steadily |
| | L04 (Lakeview) | 160 | FB 88 | command early | improves steadily |
| | L05 (Lakeview) | 140 | FB 75; SL 40 | command early on FB; SL not enough yet | slider that does not land |
| | R16-02 (16U) | 170 | FB 92 | command early | improves steadily |
| | R16-03 (16U) | 150 | FB 80; SL 45 | command early on FB | slider that does not land |
| | R16-04 (16U) | 120 | FB 66 | command early | injured two weeks |
| | R14-02 (14U) | 150 | FB 82 | command early | none |
| | R14-03 (14U) | 110 | FB 60 | command early | none |
| not enough yet (14) | L06, L07, L08, L09, L10, L11 (Lakeview) | 85, 70, 60, 45, 35, 25 | every pitch under 50 | counts and "not enough yet" | none |
| | R16-05, R16-06, R16-07, R16-08 (16U) | 80, 60, 40, 25 | every pitch under 50 | same | none |
| | R14-04, R14-05, R14-06, R14-07 (14U) | 75, 55, 40, 25 | every pitch under 50 | same | none |
| new (6) | L12, L13 (Lakeview) | 8, 4 | – | "not enough yet" everywhere | none |
| | L14 (Lakeview) | 0 (bullpen-only: uploads only) **[A13]** | – | game widgets empty; uploads shown | none |
| | R16-09 (16U) | 6 | – | same | none |
| | R14-08, R14-09 (14U) | 7, 3 | – | same | none |

Totals: full 1,630; early 1,175; not enough yet 720; new 28; **3,553 game pitches** for the 32 (Lakeview 1,757, 16U
1,031, 14U 765). Pitch counts stay within each team's rule (a per-pitcher cap, pitchCap, 105 by default, app/index.src.html:343, 2255;
the bullpen bar's "about 105" (110 for college) at :2061 is only a display): L01's 520 is about 6 starts of about 87.

College and D1 pitchers (26) have no tiers (no Projected); their Now and History states follow from their games.

The lapsed organization's 6 HS pitchers (about 330 pitches in 3 games before the lock) are outside the spec's 32: the
projection job picks every active HS/travel team (projected_store.ts:123), so they get projection rows; the lock only sets the organization's billing_status, and the jobs pick teams by
programs.status (projected_store.ts:123, report_jobs.ts:84-85), and a lock stops the reports run for the team (it needs an active billing status, pitchiq_teams.sql:215; reports.sql:477) while
projections still run; so the lock comes after the last job run (the end pass, in S4). Planned in called pitches (as section 3): 2 early (about 90 and 70, busiest pitch 50 to 60) and 4 not enough yet
(about 60, 50, 35, 25); about 340 charted pitches with the coach-called ones (section 2's about 330 is the called count).

## 4. Habits (spec list, each with a count)

| Habit (spec) | Plan | Count |
|---|---|---|
| games every 2 to 4 days | **only partly [A2]: Lakeview every 4 to 7 days, with one bye of 8 or more days**; Rivers weekend tournaments (2 or 3 games a weekend); Northfield 1 or 2 a week; Summit light | 60 games |
| a bye week | Lakeview, one week with no game | 1 |
| a few doubleheaders ("Game 1", "Game 2") | Rivers 16U twice, 14U once | 3 days, 6 games |
| starters, relievers, one bullpen-only pitcher | every game has a starter; nearly every HS and college game has 1 or 2 relievers (about 117 and 130 pitches a game against a per-pitcher cap of 105 by default, pitchCap, index.src.html:343, 2255), travel games about half; L14 is bullpen-only | 1 bullpen-only |
| pitch counts within each team's rule | per-pitcher limit in the new driver (INVENTORY.md scaling item 4) | all games |
| about 15% of pitches with no landing cell | `pNoLoc` 0.15 at the input (measured 17.5% on one game, S1d) | about 1,050 of about 7,000 |
| about 25% with no contact quality | `pNoContact` 0.25 **of balls in play [A3]** (measured 22.7% on one game, S1d) | about 25% of about 1,300 balls in play |
| a couple of partly charted games | stop charting after 3 or 4 innings (the game still ends) | 2 |
| coach overrides | the V1.4 pick (pitch and spot) in the new driver **[A8]** | about 3% of pitches |
| shake-offs, cross-ups | the driver's own (measured 17 re-calls and 11 cross-ups in 350 pitches, S1b) | about 5% and 3% |
| one offline game synced a day late | the season seed's pattern (offline browser context, sync the next day); not the last game day, so the sync stays on or before Dec 20 | 1 |
| one game ended the next morning | the clock moved to the next morning before End game; not on Dec 20, so the end stays on or before Dec 20 | 1 |
| grade changes with one reverted | coach changes strike/confidence grades on the roster through the app (grade_history by its trigger); the 6 changes are made on the iPad during S2, between that team's games and dated with them (an iPad only sends records stamped after its own last push of that table, app/sync.js:85, 126, 149, so a change made later but dated earlier is never sent); the revert is done after that pitcher's last iPad edit [A19] | about 6 changes, 1 reverted (7 grade_history rows); every pitcher's grades are confirmed in the app before that roster's first sync, since any grade filled in after the pitcher is on the server writes grade_history rows too (v14_app.sql:42-58; Confirm fills blank grades, app/v14_game.js:46-49) |
| learned-value flags of different ages | follows from the learner across the window (learned rows); D5c reads the spread of their dates | about 330 learned rows (section 6); ages not planned one by one |
| invites pending, accepted late, cancelled | pending 3 (created_at set to Dec 20 [A6]), accepted late 2, cancelled 2 (cancelled_at backdated) | 7 |
| opponents with unevenly filled hitters | 4 to 12 hitters each | about 34 opponents, about 270 hitters |
| coach notes | outing and at-bat notes, some shared | about 25 |
| a few sent recaps | outing and summary mail rows **[A9]** | see report_mail |
| one frozen season recap | Rivers 14U's first season (Sep 28 to Oct 25, inside the window) marked over; the rest of 14U's games fall in the current season, implied after it **[A15]** | 1 season |
| one public link with two sections on | one adult player's link, two sections | 1 |
| sign-ups spread over four months | auth.users.created_at backdated over Aug 24 to Dec 20 **[A5]** | about 46 accounts |
| (D7) shape drift | each uploader's pitch shapes wander a little week to week (not only the planted jumps) | all about 110 sessions |
| (D7) excluded and "developing" pitches | warm-up pitches marked excluded, a few marked developing (they don't count toward a story's 5+ a day, dash_history.ts:160-166, so story days get extra pitches), as the upload table allows (upload_pitches.excluded, .developing; web/lib/dash_history.ts:160) | about 5% excluded, about 2% developing |
| (D5c) audit entries | read as grade_history (7: 6 changes plus the revert's own row) plus admin_audit (5 or more, from the lapse [A10]); too few for per-week counts **[A17]** | about 12 |

## 5. Planted stories

| Story | Pitcher | Pitches it needs | How it is made (real path) |
|---|---|---|---|
| slider sweeper to gyro, manual mark | L02 (Lakeview, full) | 110 sliders in games: about 55 before the mark and 55 after; about 4 upload days with sliders to show the shape change | the slider's true shape changes on the mark date (uploads' side break drops by about 10 in); the coach marks it through `pc_pitch_version_mark` (source manual) |
| slider sweeper to gyro, upload suggestion | R16-01 (16U, full) | 110 sliders in games (55 / 55); **at least 4 upload days with 5+ sliders each** (2 before to set his norm, 1 with the jump, 1 to confirm; A0) | 6 upload days planned (3 before, 3 after, 8 to 12 sliders each). The suggestion is computed when the page loads and is not stored while pending (D7's "pending" state is seen on the screen, not in a table); A0 measured 40% catch on a 6-in side-break jump, and this jump is larger, so it may still miss (spec: allowed). If shown, the coach accepts it, which stores a "suggested" pitch_versions row, so he has two versions to compare (D7; dash_history.ts:170-178 builds versions from pitch_versions only) **[A18]**. If it misses, the coach marks it by hand instead and S3 reports the miss |
| one other suggestion dismissed | L01 (changeup) | **6 upload days with 5+ changeups**: 2 before, then a jump that lasts (the jump day and the next upload day with 5 or more of the pitch both moved the same way by as much; dash_history.ts:117-124) | dismissed through the app ("Not a change", pitch_versions status dismissed). The spec allows a miss only for the slider suggestion, so a miss here leaves D7 without its dismissed state: D7 then fails and S3 stops and reports (rule A); pitch_versions would have 2 rows (L02's manual mark and R16-01's). A larger, lasting jump makes a miss less likely. (`pc_pitch_version_dismiss` takes any day, so a dismissed row can also be made by hand; that would not show the detector working) |
| one suggestion left pending (D7) **[A18]** | R14-01 (14U, full; curveball) | 6 upload days with 5+ curveballs, 2 before and a lasting jump | shown on the page, not acted on (not stored while pending); if the detector misses, D7 has no pending state and fails, so S3 stops and reports (rule A) |
| three improve steadily | L03, L04, R16-02 (early) | about 40+ pitches in the first 3 weeks and 40+ in the last 3 | the driver's true command grade rises game by game; D5b checks **zone %** last 3 weeks minus first 3 weeks: 8 points or more (A22, approved; strike % printed for information) |
| two sliders that do not land | L05 (40 sliders), R16-03 (45 sliders) | 30+ sliders each | low true command on the slider; D5b: **zone %** 5+ points under his teammates' sliders, his own excluded (A22, approved) |
| one injured for two weeks | R16-04 | regular use before and after | no appearance for 14 days |
| at least six with no story | 22 of the 32 (every pitcher above marked "none") | – | D5b: within a stated band of their own average (proposed, [A21]: checked only on the no-story pitchers with 20 or more pitches in the last 3 weeks; strike % there within two standard errors of their own whole-window rate, about 15 points at 40 pitches; the others are reported, not judged) |

## 6. Counts per table, and where each table's rows come from

"Real path" = the game app (V1.4, or V1.3 for college [A1]) driven by the new driver, synced by the app itself.
"App function" = one of the app's own database functions, called as the signed-in person. "Job" = the reports or
projection route. "Direct" = the build writes it itself (owner connection or the auth admin API), with the reason.

| Table | Target rows | Source | Why |
|---|---|---|---|
| auth.users | about 46 (10 staff, 34 players, 1 parent who runs the under-13 player's login, 1 seed platform admin for the lapse [A10]) | direct: auth admin API, email confirmed, no mail | the existing seeds' way; sign-up pages send mail. created_at backdated **[A5]** |
| legal_acceptances | about 92 (2 per account) | direct | as every existing seed |
| organizations | 5 | app function `pc_create_org`; billing set by direct update; the lapsed org locked by direct update (billing_status 'locked' and billing_changed_at, which becomes the export's lapse_at, NOT NULL, lapse.sql:15, 66; dated Dec 20 or earlier) **[A10]** | no Stripe |
| programs | 6 (one per team) | app function `pc_create_team`; status by direct update; Projected switch through `pc_set_projected_players` | |
| members | about 46 (11 staff memberships; 35 player memberships, the under-13 player's held by the parent's account, which `pc_accept_invite` makes a player member, pitchiq_teams.sql:702-703) | app functions (`pc_create_team`, `pc_accept_invite`) | added_at backdated **before the jobs** [A5]. Staff (and the under-13's parent, who joins in S2) exist from S2 and get per-game mail; the other players join in S3, so their mail comes only from the S4 end pass |
| invites | about 45 (used 40: 35 players and 5 invited staff, Lakeview 1, Northfield 3, Summit 1; pending 3; cancelled 2; 2 of the used accepted late) | app functions (`pc_invite`, `pc_accept_invite`, cancel) | created_at / used_at / cancelled_at backdated only after use or cancel; pending ones set to Dec 20 [A6] |
| player_links | 35 | app function (`pc_accept_invite`) | linked_at backdated before the jobs [A5] |
| minors, minor_guardians, guardian_consents, minor_releases | under-13 (R14-07, 14U): the coach's invite to the parent's email is marked under 13, and `pc_invite` flags him at once (minors row, pitchiq_teams.sql:573); flagging strips his server pitcher record to the placeholder, stamped with the real now (`pc_strip_minor`, :352-369, :367), and a full record is refused until consent (the live pc_push, 20261119003000_owner_opponents.sql:162); after the parent's consent releases him, the first full record an iPad sends replaces the placeholder whatever its date (20261119003000_owner_opponents.sql:172-181), and the app sends its kept copy once per release (app/sync.js:183-187). So: his full record synced, he is invited and flagged, the parent consents, the iPad re-sends him (not spiked). All of this comes before 14U's first game, so it runs in S2, not S3 (the plan puts D6 in S3); the parent signs in and records consent on that invite (`pc_record_guardian_consent`, :648; guardian_consents 1), which releases him (the parent's consent through `pc_record_guardian_consent`, which calls the private `pc_release_minor`, pitchiq_teams.sql:667; minor_releases 1); then the parent accepts the invite. Under-18 (R16-06, 16U, among the 35): parent marked (`pc_set_minor18`, minor_guardians 1). minors 1 | app functions | order matters; S3 checks it step by step |
| pitchers | 64 live, plus about 12 deleted rows (the app's 2 sample pitchers on each of the 6 teams' iPads; deleting them in the app leaves a deleted row that still syncs, app/db.js:127-130) **[A7]** | real path (the app's roster calls, synced) | |
| teams (app documents) | about 40 (6 own, about 34 opponents) | real path | "Our team" renamed per program [A7] |
| hitters | about 270 | real path | |
| catchers | about 12 (2 a team) | real path | |
| games | 60 | real path | |
| events | about 7,200 (about 7,000 planned pitches, plus about 3% coach-called pitches on HS/travel teams, plus non-pitch rows) | real path | |
| packs | about 60 (at least 1 a game: measured for V1.4, 3 for 3 games and 12 for 12; V1.3 games expected to write them too, makePack is not V1.4-specific, app/roster.js:330-336, but not measured: S2 checks it, D4 needs a pack version on every game) | real path | |
| learned | about 330 (pitchers plus hitters faced; measured 21 for 3 pitchers and 18 hitters) | real path | |
| checkins, readings, sessions | 0 (not in the spec; the driver logs no check-ins) | – | |
| grade_history | about 7 (6 changes, 1 of them reverted, and the revert writes its own row: v14_app.sql:42-58, v14_strike_confirm.sql:87) | real path (its trigger: on a pitcher's sync for the 6 changes, and through the app function pc_revert_grade for the revert) | |
| uploads | about 110 (at most 50 per pitcher in any 24 hours by created_at, uploads.sql:153, which is the real time: fine at about 6 per pitcher) | app function `pc_upload_add` as the signed-in coach, with the session date in its details (uploads.sql:145, 156-157; the site's upload action calls the same function, web/app/app/_uploads/actions.ts:64) [A14] | uploads.created_at takes the real now: set directly |
| upload_pitches | about 2,750 | the same call (its pitches) | |
| proposals | 6 (2 pending, 2 accepted, 2 rejected) | app functions (`pc_proposals_set`, once per pitcher, since each call marks that pitcher's pending ones superseded, v11_kinds.sql:78; `pc_proposal_decide`) | accepting re-stamps the pitcher record with the real now (uploads.sql, `pc_bump`, pitchiq_teams.sql:314-317), after which iPad edits with the faked clock lose (20261119003000_owner_opponents.sql:183); so the 2 accepted ones fall on pitchers with no later iPad edits (no grade changes planned for them), done after their last game [A19] |
| pitch_versions | 3: 1 manual (L02), 1 suggested and accepted (R16-01), 1 dismissed (L01); 2 if the detector misses L01's change (if it misses R16-01's, he is marked by hand and the count stays 3) [A18] | app functions | |
| recap_shares | 2 (1 live with two sections; 1 waiting on a parent if [A11] reads it that way) | app functions | |
| seasons | 1 (Rivers 14U, Sep 28 to Oct 25, ended; a season row is always an ended one, end_date and ended_at NOT NULL, reports.sql:72-73; the current season is implied after it, :86) | direct insert, as the season seed (backdated) | the portal's `pc_mark_season_over` sets the end date to the real today (reports.sql:98, 108) |
| recap_versions | up to 9 (one per 14U pitcher with games between that season's start and end dates) [A15] | job | |
| report_mail | hundreds (every owed outing and summary mail for people who joined before each game); not derived here, S2 measures it on the first program [A9] | job | status "no_provider" with mail off |
| report_notes | about 25 | direct insert with triggers off, so both dates hold (pc_note_stamp, reports.sql:52-62) [A5] | |
| outcome_findings | about 150 (one per outing, a pitcher in a game, report_jobs.ts:291-295) | job (measured 18 for 12 games of a 3-pitcher team) | |
| peak_baselines | about 63 (one per pitcher with games: 31 HS/travel, 26 college if every college pitcher appears, 6 lapsed) | job | |
| projections | 38 (the 32 HS and travel pitchers plus the lapsed team's 6, built before the lock; 0 for college and D1) | job (measured: every pitcher on an HS team gets a row, 0 for college) | |
| opp_suggestions | whatever the job makes (58 at 12 games, S1f) | job | |
| perceived_shapes, perceived_slots | 0 (not in the spec) | – | |
| exports | 1 (the lapsed org's team file for its owner; no linked players), via `runLapse` after the lock, which also writes the file to local storage [A10] | app code (admin "resend exports", which needs the org already locked, web/app/admin/actions.ts:23-24) | not spiked; mail goes out only with RESEND_API_KEY set (web/lib/email.ts:14-15) |
| admin_audit, platform_admins | admin_audit 5 or more (each admin org page load logs twice, pc_admin_org and pc_admin_exports, web/app/admin/org/[org]/page.tsx:25; open, resend, redirect back), platform_admins 1 | admin_audit: app code (the admin page as a seed platform admin) [A10]; platform_admins: direct insert (no app path adds one) | the platform admin is one more account: auth.users 46, legal_acceptances 92 |
| deletion_log, purged, opp_fields, opp_merges, team_watches, upload_templates, report_backfill, waitlist, private.stripe_events, private.retention_log | 0 | – | not in the spec |

## 7. Dates (from S1e)

The iPad's clock is set to each game's date, so every document date and the synced tables' updated_at are right
through the real path, except the about 4 pitcher records the server re-stamps (below). These are written with the real time and need a direct update (S1e table):
synced_at on every synced table (triggers off: pc_stamp overwrites it), members.added_at and player_links.linked_at
(before the jobs), invites.created_at / used_at (after use only), auth.users dates, organizations.created_at,
programs.created_at, legal_acceptances.accepted_at, report_notes.created_at / updated_at (both only with triggers off: pc_note_stamp sets updated_at to now() on every
write and keeps the old created_at on every update, 20261118010000_reports.sql:52-62), grade_history.reverted_at (set to now() by a revert), proposals.decided_at (set to now() when decided or
superseded, 20261115000000_v11_kinds.sql:78; uploads.sql:292), the pitcher record's own date (doc.updatedAt, which pitchers.updated_at copies,
pitch_caller.sql:129) on the about 4 pitchers the server re-stamps (accepted proposals, the revert, the under-13's strip and
re-send: A19), set with triggers off, and their synced_at again (every server update of a pitcher re-stamps it, so synced_at is dated
last, in S4, after every server write), invites.cancelled_at (not in S1e: no invite was cancelled there), grade_history.changed_at and proposals.created_at
(both default now(), players_admin.sql:23, uploads.sql:63), auth.identities / auth.sessions / auth.refresh_tokens dates, and the job tables' built_at /
created_at / updated_at (after the last job run). Taking the real now by the code (not measured): exports.created_at, link_expires_at (30 days after the real now, so after Dec
20; it is a plain column, lapse.sql:24, written at exports.ts:95, so it can be set directly, but then the download link reads as expired; the
spec's check allows no exception, so this is amendment [A20]), (emailed_at stays empty with no mail provider, lapse.sql:140), admin_audit.at, platform_admins' date and
seasons.ended_at (default now(), reports.sql:73, so the direct insert sets it in the same insert), uploads.created_at, recap_shares and pitch_versions dates (reports.sql:201;
pitch_versions.sql:28), the minors, guardian_consents and minor_releases dates (pitchiq_teams.sql:130, 141, 160), minor_guardians.marked_at,
recap_versions.created_at and report_mail.created_at (reports.sql:144, 121, 341; recap_versions only with triggers off,
pc_recap_frozen blocks every update, SPIKES S1e); these also need a direct update. So do the export file's storage dates (storage.objects, written by runLapse, exports.ts:23-33),
auth.audit_log_entries, and the organizations' billing dates if the billing update sets them (period_ends_at,
subscription_synced_at, billing.sql:15-16). All of these are read in the code;
none of these tables had rows in S1, so the step that first makes each one (S2, S3 or S4) confirms it.

The D5c date check runs at the end of S2 and again after S4 (the lock, the export, the revert and the decided proposals
all come later than S2) [A5]. The S2 run checks only what the iPads and the account setup wrote (games, pitches, documents, pitcher records
except the about 4 the server re-stamps, accounts, organizations, teams, members); every other server-written date (synced_at,
grade_history, the re-stamped records, the minors tables, invites, and the job tables outcome_findings, peak_baselines,
projections, opp_suggestions, report_mail) is set in the final dating step in S4 and checked by the S4 run, which covers
everything. Account dates (auth.users, auth.identities, legal_acceptances, members' added_at, and the organizations' and teams'
created_at) are set right after each
account is made, before any job run that should owe that person mail: staff in S2 before the first game (the app's own
job request runs after every game, and mail is owed only to people who joined before the game ended,
report_jobs.ts:115, 145), the under-13's parent in S2 before 14U's games, and the S3 players, memberships and links in S3
before the S4 end pass. Sign-ins take the real now each time (auth.users.last_sign_in_at, auth.sessions,
auth.refresh_tokens, auth.audit_log_entries), and S4's browser checks (D9, D10b) and S5's (D12) sign people in, so these
are dated again at the end of each step that signs in, and the after-S4 date check runs after S4's browser checks.

## Proposed amendments

Rows are grouped by the step they block, in number order within each group. "Blocks" is the step that builds what the amendment changes (S2 first, then S3; a later step is named where part of
it is built later); the Effect column names the checks it
touches in that step and later ones (D3 to D5 and D5c are S2; D5b, D6 and D7 S3; D8 to D10 S4; D11 and D12 S5; D13 S6).

| # | Change from the spec | Why (spike) | Effect on the deliverables | Blocks |
|---|---|---|---|---|
| A1 | Northfield and Summit games are charted through the same game app and sync with the V1.3 test switch on, engine 1.3.5, labelled "charted on the V1.3 app (college)" (option A). **Approved Dec 22, option A only; fallback B not approved** | U7: the V1.4 app refuses college levels; nothing else in the tree charts them | D4 reads "frozen V1.4 engine for HS and travel; V1.3 engine 1.3.5 for college"; D10's check allows V1.3 events on college teams only | S2 |
| A2 | Volume: the tier caps hold the 32 HS/travel pitchers to about 3,550 called pitches (33 games); the spec's 60 games and 6,000 to 8,000 pitches need about 24 college games (A1). The spacing differs from "every 2 to 4 days" for every team: Lakeview every 4 to 7 days, Rivers in weekend tournaments, Northfield 1 or 2 a week, Summit light. Under option B (6 + 3 college games) the totals become about 45 games and about 5,050 pitches | arithmetic from the tiers (section 3) and the measured pitches per game | D5c per-week counts; the habit "every 2 to 4 days" changes for every team; totals change under B | S2 |
| A3 | "25% no contact quality" and D5's 22 to 28% are measured over balls in play | U2: contact exists only on balls in play; 85.8% of all pitches have none by design | D5's check uses balls in play as the base | S2 |
| A4 | Determinism: the build seeds the page's crypto.getRandomValues (harness only); D3's dropped-column list adds synced_at, sync_xid, synced_by, built_at, created_at, updated_at, cache_key and the documents' clock keys; S2 tests pinning the page clock in case learned and packs carry clock-dependent values | U3: unseeded builds differ (377 vs 374 pitches); seeded builds are identical; one third-decimal difference in learned seen once | D3's check can pass; the dropped columns are listed | S2 |
| A5 | Server-written dates are set by direct update in a final dating step: synced_at with triggers off (one transaction, after all syncs, listed); added_at and linked_at before the jobs; auth.users dates; report_notes by direct insert with triggers off (the note trigger resets updated_at on insert and keeps created_at on any update otherwise); grade_history.changed_at and reverted_at, proposals.created_at and decided_at, and the re-stamped pitcher records' doc.updatedAt (triggers off) | U8: those columns carry the real now; pc_stamp and pc_note_stamp overwrite plain updates; mail needs joined-before-game | D5c lists every column set by direct update; D4's "written another way" list grows | S2, S3, S4 (the job tables are dated after the end pass) |
| A7 | The build deletes the app's sample staff ("Starter", "Reliever") and renames the "Our team" document on each iPad before charting | U1 and U3: they were synced (5 pitcher rows for 3, S1b) and got projection rows (S1f) | D3 and D11 counts include the about 12 deleted sample rows; D9/D12 screens show no sample pitchers | S2 |
| A8 | Coach overrides use the V1.4 pick (pitch and spot) in a new driver under v14/seed/ | U1: chart_driver's V1.3 pick does nothing on V1.4 (0 coach calls in 350) | D4's habit list | S2 |
| A9 | report_mail rows will be many (every owed mail), recorded "no_provider" (mail off). To show "sent" locally, the season seed's fake mail service (a test key plus RESEND_FAKE_API; nothing leaves the machine) may be used, local only | code, not measured (both spikes had 0 mail rows): the reports run owes mail per game per joined person and records "no_provider" with no provider (report_jobs.ts:19, 133). **Mail risk at the dev load:** the reports run and runLapse retry no_provider rows the first time they run on a site with a real provider (report_jobs.ts:19-20, 133; exports.ts:78-81) | D5c "recaps sent" counts rows by status; spec's "no emails" kept; before the dev load those rows must be settled (for example marked skipped by direct update) or the dev site must have no provider: D13 needs a mail check | S2 (mail rows start with the per-game jobs; D13 in S6 depends on it) |
| A10 | The lapsed organization is a fifth, small HS org (not one of the four, whose screens the walkthrough needs). Its 3 games are charted in S2; the end pass runs in S4 after everything S3 adds (proposals, uploads, linked players); then, after the end pass, billing_status is set to 'locked' and billing_changed_at to a date on or before Dec 20 by direct update, and the lapse file is made through the admin "resend exports" action as a seed platform admin, with no real mail provider (local only) | the spec says "one organization is lapsed" without naming it; runLapse runs only from the Stripe webhook or the admin action, and the admin action needs the org already locked (not spiked) | D6 "the lapsed org is locked" is checked after the S4 lock (D6's other checks stay in S3); the spec's "data export sent" is met by the export file and its exports row, recorded "no_provider" (no mail sent); the spec's "60% linked" holds over the four programs only (55% over all 64); D3 and D8 counts include its 6 projection rows (2 early, 4 not enough yet) and D5b's tier recount its 6 pitchers; one more account (the platform admin); D11 removes the platform admin row, its account and the admin_audit entries too | S2 (its games), S3 (D5b's tier recount includes its pitchers), S4 (end pass, then lock and export, and D6's lock check) |
| A12 | "Not enough yet" = every pitch under 50 (the spec says "most pitches"); and every tier line is on PitchIQ-called pitches by the pitch thrown (projected_input.ts), not raw pitches. Also: velocity's minimum (100 fastballs) is Drew's ruling 4, not one "the loop set" as the spec says | otherwise the pitcher is "early" on one pitch; coach overrides don't count toward Projected | D5b's tier count rule; D8's tier counts in S4 too | S2 (the driver plans pitches by tier), S3 (D5b) |
| A13 | The bullpen-only pitcher counts as one of the 6 "new" pitchers (0 game pitches) | Projected and Now count game pitches only | D5b tier counts; D8's tier counts in S4 too | S2 (the driver plans pitches by tier), S3 (D5b) |
| A16 | Jobs: the app's own POST after each game (as the app does), and one cron pass at the end; no cron after every game | U3: the cron after each game redid nothing; per game and end pass give the same tables | D8 "once per game" met by the app's own call; the players other than the under-13's parent join in S3, so their mail rows come from the end pass only | S2 (per game), S4 (the end pass) |
| A17 | D5c's "audit entries" read as grade_history plus admin_audit (about 12 in all; the sign-in system's own log, auth.audit_log_entries, is left out and its dates set directly); a per-week count of so few is shown but not judged | the spec doesn't name the table; nothing else in the world writes an audit row | D5c's per-week table has a near-empty audit column | S2 (D5c), and the D5c check again after S4 |
| A19 | Server re-stamps with the real now beat the iPad's faked clock: accepting a proposal (pc_bump), reverting a grade (pc_revert_grade, also pc_bump), and the under-13's re-sent record after release (stamped just after the server's placeholder). After any of these, an iPad edit to that pitcher dated in the window loses. So each is done after that pitcher's last iPad edit (accepted proposals and the revert after his last game; no iPad edits to R14-07 after his release). The under-13 flow runs in S2, before 14U's games | a push wins only when newer (pitchiq_teams.sql:314-317; 20261119003000_owner_opponents.sql:180, 183; v14_strike_confirm.sql:87); found in review, not spiked | D6 and D7 order rules; the minors part of D6 moves from S3 to S2 | S2 (the under-13 steps), S3 (proposals and the revert) |
| A6 | Pending invites: created_at set to Dec 20 by direct update (no trigger on invites); they expire 14 real days after that (Jan 3, 2027), also on dev | U8: invites expire 14 days after created_at against the real now; a date after Dec 20 breaks D5c | D5c lists invites.created_at; D6 and D13: pending invites disappear from the dev demo, and from any local rebuild (run_all, D3's two builds), on or after Jan 3 unless re-made (the expiry uses the real date, pitchiq_teams.sql:583) | S3 (D13 in S6 depends on it) |
| A11 | "One under-18 with parent approval pending" read as his public recap link waiting on his parent (the season seed's case), plus the parent marked | ambiguous in the spec | D6 permission script cases | S3 |
| A14 | Uploads go in through the app's own function `pc_upload_add`, called as the signed-in coach with the session date (the function the site's upload page uses), not through the browser upload page; proposals are then made with `pc_proposals_set` once per pitcher (the page does that step itself after an upload) | the upload page needs a file per session; the function takes the parsed pitches directly (uploads.sql:145; actions.ts:64); not spiked | D7's source line; D4's "written another way" list keeps only uploads.created_at's date; the upload trigger of the projection job doesn't run per upload (the end pass covers it), so D8's "once per game and upload" becomes per game (A16) plus the end pass | S3 |
| A15 | "One frozen season recap" freezes every pitcher with games on that team in that season (up to 9 recap versions) | the reports run freezes one per pitcher when a season is over (report_jobs.ts finalRecaps) | D5c and D12 counts | S3 (the season row), S4 (the job freezes the recaps in the end pass) |
| A18 | R16-01's upload suggestion is accepted (so both planted slider pitchers have two versions to compare, D7), and the "pending" state comes from a third planted jump left alone (R14-01's curveball) | D7 needs both planted slider pitchers with two versions, and a pending suggestion is not a version | D7 checks: pitch_versions has the suggested row; the pending state is read from the page (not a table) | S3 |
| A21 | D5b's "stays within a stated band of their own average" is judged only on the no-story pitchers with 20 or more pitches in the last 3 weeks (strike % there within two standard errors of their own whole-window rate, about 15 points at 40 pitches); the rest are reported, not judged. **Approved Dec 22 with a fix:** 8+ named pitchers scheduled for 20+ (fails under 6); at most 1 outside two standard errors, named; schedule changes only when pitches are thrown | the pitchers with few pitches (6 have 0 to 8 game pitches; the "not enough yet" ones have about 5 to 25 per window) can't meet any fixed band by chance alone | D5b | S3 |
| A20 | The lapse export carries two dates after Dec 20 that the build can't fully set back: the download link's expiry (exports.link_expires_at, 30 days after it is made; a plain column, lapse.sql:24) and the date written inside the export file itself ("Made <date>", web/lib/exports.ts:66, 87; web/lib/export_files.ts:52, 92; text inside a stored zip that no update reaches). The export is made after the main dating step, so the rows it copies carry their set-back dates; a short dating pass after it sets the export's own dates (exports.created_at, its storage.objects row, admin_audit.at). **Drew's pick, Dec 22: option (a), both listed as the only two exceptions to D5c** | the spec's check allows no exception | D5c's after-S4 run; D10's export check | S4 |
| A22 | D5b judges improvers and non-landing sliders on zone % (improvers +8 points, sliders 5+ under teammates' sliders, at most one of the five misses, named, going the right way). **Approved Dec 22 with conditions** (above) | S2b: strike % can't carry these stories in the outcome model | D5b (S3); D10b also checks zone % (S4); check_schedule.js prints the pass chance under these rules (stop under 85%) | S2c |
| A23 | Rivers: no game the day after a doubleheader; 14U games end after 6 innings. **Approved Dec 22** | S2b: rest rules and the tier totals can't cover a third game in two days | A2's spacing; D5c per-week counts | S2c |
| A24 | Planned totals move where game length needs it (new pitchers one batter; lapsed team; the pitcher with the most room in his band takes each game's leftover). **Approved Dec 22** | S2b: the totals are targets; the tiers are what the spec asks for | D5b tier recount (S3); D8 (S4) | S2c |
## Decided by the loop (flagged)

- The counts the spec leaves open: invites 3 pending / 2 accepted late / 2 cancelled, about 6 grade changes, 6 proposals,
  about 110 bullpen sessions, about 34 opponents, about 25 notes, doubleheaders on 3 days, about 3% coach picks and 3%
  cross-ups; R14-07 as the under-13 and R16-06 as the under-18.
- The tier assignment of named pitchers (L01..L14, R16-01..09, R14-01..09) and their totals; the 8-point improver margin and the two-standard-error band for pitchers with no story (on those with 20+ pitches in the last 3 weeks).
- Per-team game counts (Lakeview 15, 16U 10, 14U 8, Northfield 18, Summit 6, lapsed 3).
- R16-01's suggestion is accepted and R14-01's left pending (A18).
- The bullpen-only pitcher counted as one of the "new" (A13); each team's game spacing (A2).
- Rivers' coach gets the manage_roster toggle on 14U, so the spec's "different roles" can still sync that roster.
- Story upload days (6 for R16-01, L01 and R14-01 with 5 or more of the pitch each, 8 to 12 sliders for R16-01; about 4
  for L02) and the lapsed team's 2 early / 4 not enough yet.

Not verified: A19 relies on the V1.4 game flow not saving R14-07's pitcher record after his release (a save would be
stamped with the faked clock, app/db.js:118, and lose to the server copy); S2 checks his record after 14U's games.

Not verified: turning triggers off on the hosted dev project (SPIKES S1e), which the dating step needs for D13;
learned rows from V1.3 college games (D4 needs them on every game; S2 checks them as it checks packs). The Rivers
coach's 14U pitching membership comes from making the team with join_as 'pitching' (pc_create_team,
pitchiq_teams.sql:515-524). The app's job request runs after any sync that sent something up, so grade-change syncs
add a few extra runs (harmless).

Not tried in S1: no travel game was charted (every V1.4 trial was a high school team); the code allows travel
(app/v14_game.js:17, 7 innings for every level at :18), so S2's first Rivers game is the first test.
