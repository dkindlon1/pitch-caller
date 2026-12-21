# D2 world file: the demo world, table by table

Demo world, job S1, step S1g (Dec 21, 2026). Written from the spec's world section (docs/SPEC_demo_world_seed_2026-12-21.md,
"The world"), adjusted for what spikes U1, U2, U3, U7, U8 found (v14/seed/INVENTORY.md, v14/seed/SPIKES.md) and the
minimums read in S1a (v14/seed/NOTES_S1a.md). **This file plans; nothing here has been built.** Every number below is
a target for S2 to S5, not a measurement, unless it says "measured". Changes from the spec are flagged **[A#]** and
listed under "Proposed amendments" at the end; Drew approves them, and none is applied here.

## 1. Window and shape

- Window: the 12 weeks ending Dec 20, 2026 (Sep 28 to Dec 20). Dated as a busy season whatever the weather; no "fall
  ball" label anywhere on screen (spec; loop choice in the spec, kept).
- Nothing dated after Dec 20 (D5c). Server-written dates need direct updates to meet this (section 7, [A5]); that
  includes the pending invites, whose created_at is set to Dec 20 [A6].

## 2. The programs

| Program | Teams (level) | Pitchers | Staff (accounts) | Projected switch | Charted games | Charted pitches | Engine that calls its games |
|---|---|---|---|---|---|---|---|
| Seed: Lakeview HS | varsity (hs) | 14 | head coach (owner), pitching coach: 2 | on | 15 | about 1,760 | V1.4 (1.4.0, bundle 09a3ab6a…) |
| Seed: Rivers Travel | 14U, 16U (travel) | 18 (9 + 9) | one coach on both teams, head on 16U and pitching coach on 14U: 1 account, 2 memberships | on, both teams | 8 (14U) + 10 (16U) | about 765 + 1,030 | V1.4 |
| Seed: Northfield College (D3) | 1 (college_d3) | 16 | owner, pitching coach, pitch-caller-only, read-only viewer: 4 | off (level not supported) | 18 | about 2,340 | **V1.3 (1.3.5) [A1]** |
| Seed: Summit D1 | 1 (college_d1) | 10 | owner, one coach; light use: 2 | off (same) | 6 | about 780 | **V1.3 (1.3.5) [A1]** |
| Seed: Lapsed (fifth organization) **[A10]** | 1 (hs) | 6 | owner: 1 | (locked) | 3, before the lapse | about 330 | V1.4 |
| **Total** | 7 teams in 5 organizations | **64** | **10 staff accounts, 11 staff memberships** | 3 teams on | **60** | **about 7,000** | |

The spec's "about 60 charted games, 6,000 to 8,000 charted pitches" holds **only if the college programs chart about
24 games** (section 4, [A2]). Per-game pitch counts measured in the spikes: V1.4 HS games 92 to 147 our pitches
(S1b, S1f; 7 innings), V1.3 college games 121 and 136 (S1c). The plan uses about 115 for HS, 95 to 105 for travel, 130 for
college (inside the two measured college games; the V1.3 app's innings setting for college was not measured). The HS and
travel numbers in this table are PitchIQ-called pitches (section 3); charted (raw) pitches run about 3% higher where coach
overrides are planned. Either way the total stays inside the spec's 6,000 to 8,000.

- **Bullpen uploads:** about 110 sessions, about 2,750 upload pitches (section 6).
- **Linked logins:** 35 of 58 pitchers in the four programs (60%), including the under-13 player, whose link is held by a
  parent's account; plus one under-18 whose parent approval is pending **[A11]**. The lapsed organization has no linked
  players.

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
| | R16-01 (16U) | 380 | FB 200; SL 100 | FB all shown; SL command shown, missing bats early | slider sweeper to gyro, **upload suggestion** |
| | R14-01 (14U) | 300 | FB 160 | FB command shown, missing bats and velocity early | none |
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
1,031, 14U 765). Pitch counts stay within each team's rule (HS and travel 105 a game, the app's own limit,
app/index.src.html:2061): L01's 520 is about 6 starts of about 87.

College and D1 pitchers (26) have no tiers (no Projected); their Now and History states follow from their games.

The lapsed organization's 6 HS pitchers (about 330 pitches in 3 games before the lock) are outside the spec's 32: the
projection job picks every active HS/travel team (projected_store.ts:123), so they get projection rows while the team is
active, and those rows stay after the lock. Planned: 2 early (about 90 and 70 called pitches, busiest pitch 50 to 60) and
4 not enough yet (about 60, 50, 35, 25).

## 4. Habits (spec list, each with a count)

| Habit (spec) | Plan | Count |
|---|---|---|
| games every 2 to 4 days | **Lakeview every 4 to 7 days [A2]**; Rivers weekend tournaments (2 or 3 games a weekend); Northfield 1 or 2 a week; Summit light | 60 games |
| a bye week | Lakeview, one week with no game (the injured pitcher's two weeks overlap it partly) | 1 |
| a few doubleheaders ("Game 1", "Game 2") | Rivers 16U twice, 14U once | 3 days, 6 games |
| starters, relievers, one bullpen-only pitcher | every game has a starter; about half have 1 or 2 relievers; L14 is bullpen-only | 1 bullpen-only |
| pitch counts within each team's rule | per-pitcher limit in the new driver (INVENTORY.md scaling item 4) | all games |
| about 15% of pitches with no landing cell | `pNoLoc` 0.15 at the input (measured 17.5% on one game, S1d) | about 1,050 of about 7,000 |
| about 25% with no contact quality | `pNoContact` 0.25 **of balls in play [A3]** (measured 22.7% on one game, S1d) | about 25% of about 1,300 balls in play |
| a couple of partly charted games | stop charting after 3 or 4 innings (the game still ends) | 2 |
| coach overrides | the V1.4 pick (pitch and spot) in the new driver **[A8]** | about 3% of pitches |
| shake-offs, cross-ups | the driver's own (measured 17 re-calls and 11 cross-ups in 350 pitches, S1b) | about 5% and 3% |
| one offline game synced a day late | the season seed's pattern (offline browser context, sync the next day) | 1 |
| one game ended the next morning | the clock moved to the next morning before End game | 1 |
| grade changes with one reverted | coach changes strike/confidence grades on the roster through the app (grade_history by its trigger); one reverted | about 6 changes, 1 reverted |
| learned-value flags of different ages | follows from the learner across the window (learned rows); D5c reads the spread of their dates | about 330 learned rows (section 6); ages not planned one by one |
| invites pending, accepted late, cancelled | pending 3 (created_at set to Dec 20 [A6]), accepted late 2, cancelled 2 (cancelled_at backdated) | 7 |
| opponents with unevenly filled hitters | 4 to 12 hitters each | about 34 opponents, about 270 hitters |
| coach notes | outing and at-bat notes, some shared | about 25 |
| a few sent recaps | outing and summary mail rows **[A9]** | see report_mail |
| one frozen season recap | Rivers 14U's first season (Sep 28 to Oct 25, inside the window) marked over; the rest of 14U's games are in a second season **[A15]** | 1 season |
| one public link with two sections on | one adult player's link, two sections | 1 |
| sign-ups spread over four months | auth.users.created_at backdated over Aug 24 to Dec 20 **[A5]** | about 45 accounts |
| (D7) shape drift | each uploader's pitch shapes wander a little week to week (not only the planted jumps) | all about 110 sessions |
| (D7) excluded and "developing" pitches | warm-up pitches marked excluded, a few marked developing, as the upload table allows (upload_pitches.excluded, .developing; web/lib/dash_history.ts:160) | about 5% excluded, about 2% developing |
| (D5c) audit entries | read as grade_history (6) plus admin_audit (1, if the admin path is used for the lapse [A10]); too few for per-week counts **[A17]** | about 7 |

## 5. Planted stories

| Story | Pitcher | Pitches it needs | How it is made (real path) |
|---|---|---|---|
| slider sweeper to gyro, manual mark | L02 (Lakeview, full) | 110 sliders in games: about 55 before the mark and 55 after; about 4 upload days with sliders to show the shape change | the slider's true shape changes on the mark date (uploads' side break drops by about 10 in); the coach marks it through `pc_pitch_version_mark` (source manual) |
| slider sweeper to gyro, upload suggestion | R16-01 (16U, full) | 100 sliders in games (50 / 50); **at least 4 upload days with 5+ sliders each** (2 before to set his norm, 1 with the jump, 1 to confirm; A0) | 6 upload days planned (3 before, 3 after, 8 to 12 sliders each). The suggestion is computed when the page loads and is not stored while pending (D7's "pending" state is seen on the screen, not in a table); A0 measured 40% catch on a 6-in side-break jump, and this jump is larger, so it may still miss (spec: allowed). If shown, it is left pending; accepting it would store a "suggested" pitch_versions row |
| one other suggestion dismissed | L01 (changeup) | **6 upload days with 5+ changeups**: 2 before, then a jump that lasts (the jump day and the next day both moved the same way by as much; dash_history.ts:117-124) | dismissed through the app ("Not a change", pitch_versions status dismissed). The detector may miss (spec allows it); then there is no suggestion to dismiss and pitch_versions has 1 row; S4 reports it. A larger, lasting jump makes a miss less likely |
| three improve steadily | L03, L04, R16-02 (early) | about 40+ pitches in the first 3 weeks and 40+ in the last 3 | the driver's true command grade rises game by game; D5b checks strike % last 3 weeks minus first 3 weeks against a stated margin (proposed: 8 points or more) |
| two sliders that do not land | L05 (40 sliders), R16-03 (45 sliders) | 30+ sliders each | low true command on the slider; D5b: 10+ points under the team's slider average |
| one injured for two weeks | R16-04 | regular use before and after | no appearance for 14 days |
| at least six with no story | 23 of the 32 (every pitcher above marked "none") | – | D5b: within a stated band of their own average |

## 6. Counts per table, and where each table's rows come from

"Real path" = the game app (V1.4, or V1.3 for college [A1]) driven by the new driver, synced by the app itself.
"App function" = one of the app's own database functions, called as the signed-in person. "Job" = the reports or
projection route. "Direct" = the build writes it itself (owner connection or the auth admin API), with the reason.

| Table | Target rows | Source | Why |
|---|---|---|---|
| auth.users | about 45 (10 staff, 34 players, 1 parent who runs the under-13 player's login) | direct: auth admin API, email confirmed, no mail | the existing seeds' way; sign-up pages send mail. created_at backdated **[A5]** |
| legal_acceptances | about 90 (2 per account) | direct | as every existing seed |
| organizations | 5 | app function `pc_create_org`; billing set by direct update; the lapsed org locked by direct update (billing_status 'locked') **[A10]** | no Stripe |
| programs | 7 | app function `pc_create_team`; status by direct update; Projected switch through `pc_set_projected_players` | |
| members | about 46 (11 staff memberships; 35 player memberships, the under-13 player's held by the parent's account, which `pc_accept_invite` makes a player member, pitchiq_teams.sql:702-703) | app functions (`pc_create_team`, `pc_accept_invite`) | added_at backdated **before the jobs** [A5] |
| invites | about 45 (used 40: 35 players and 5 invited staff, Lakeview 1, Northfield 3, Summit 1; pending 3; cancelled 2; 2 of the used accepted late) | app functions (`pc_invite`, `pc_approve_invite` for the under-13, `pc_accept_invite`, cancel) | created_at / used_at / cancelled_at backdated only after use or cancel; pending ones set to Dec 20 [A6]. `pc_approve_invite` resets created_at to the real now (pitchiq_teams.sql:739), so the under-13 invite is backdated after it is used |
| player_links | 35 | app function (`pc_accept_invite`) | linked_at backdated before the jobs [A5] |
| minors, minor_guardians, guardian_consents, minor_releases | under-13: the coach's invite needs approval (`pc_approve_invite` flags him, a minors row, :744); the parent records consent (`pc_record_guardian_consent`, guardian_consents 1), which releases him (`pc_release_minor`, minor_releases 1, :407); under-18: parent marked (`pc_set_minor18`, minor_guardians 1). minors at least 1. Consent comes before his first game is charted, so the hold (`pc_hold_minor`, which deletes learned rows and rewrites events, :390-396) never meets his games | app functions | order matters (S3) |
| pitchers | 64 (sample staff removed **[A7]**) | real path (the app's roster calls, synced) | |
| teams (app documents) | about 41 (7 own, about 34 opponents) | real path | "Our team" renamed per program [A7] |
| hitters | about 270 | real path | |
| catchers | about 14 (2 a team) | real path | |
| games | 60 | real path | |
| events | about 7,300 (about 7,250 pitches plus non-pitch rows) | real path | |
| packs | about 60 (at least 1 a game: measured for V1.4, 3 for 3 games and 12 for 12; V1.3 games expected to write them too, makePack is not V1.4-specific, app/roster.js:330-336, but not measured: S2 checks it, D4 needs a pack version on every game) | real path | |
| learned | about 330 (pitchers plus hitters faced; measured 21 for 3 pitchers and 18 hitters) | real path | |
| checkins, readings, sessions | 0 (not in the spec; the driver logs no check-ins) | – | |
| grade_history | about 6 changes, 1 reverted | real path (its trigger on a pitcher's sync) | |
| uploads | about 110 | **direct, as the existing seed [A14]** (or the site's upload action, not spiked) | the upload action needs a browser upload per file |
| upload_pitches | about 2,750 | same as uploads | |
| proposals | 6 (2 pending, 2 accepted, 2 rejected) | app functions (`pc_proposals_set`, `pc_proposal_decide`) | |
| pitch_versions | 2 or 3: 1 manual (L02), 1 dismissed (L01), 1 suggested only if the coach accepts R16-01's suggestion (the plan leaves it pending, so 2) | app functions | |
| recap_shares | 2 (1 live with two sections; 1 waiting on a parent if [A11] reads it that way) | app functions | |
| seasons | 1 (Rivers 14U's earlier season, ended) | direct insert, as the season seed (backdated), or the portal action | |
| recap_versions | up to 9 (one per 14U pitcher with games between that season's start and end dates) [A15] | job | |
| report_mail | about 300 (every owed outing and summary mail for people who joined before each game) [A9] | job | status "no_provider" with mail off |
| report_notes | about 25 | API as the coach (as the portal does), or direct insert to backdate created_at [A5] | |
| outcome_findings | about 150 (one per outing, a pitcher in a game, report_jobs.ts:291-295) | job (measured 18 for 12 games of a 3-pitcher team) | |
| peak_baselines | about 63 (one per pitcher with games: 31 HS/travel, 26 college, 6 lapsed) | job | |
| projections | 38 (the 32 HS and travel pitchers plus the lapsed team's 6, built before the lock; 0 for college and D1) | job (measured: every pitcher on an HS team gets a row, 0 for college) | |
| opp_suggestions | whatever the job makes (58 at 12 games, S1f) | job | |
| perceived_shapes, perceived_slots | 0 (not in the spec) | – | |
| exports | the lapsed org's lapse file for its owner (no linked players), via `runLapse` after the lock [A10] | app code (admin "resend exports", which needs the org already locked, web/app/admin/actions.ts:23-24) | not spiked; mail goes out only with RESEND_API_KEY set (web/lib/exports.ts:78) |
| admin_audit, platform_admins | 0, or 1 each if the admin path is used for the lapse [A10] | | |
| deletion_log, purged, opp_fields, opp_merges, team_watches, upload_templates, report_backfill, waitlist, private.stripe_events, private.retention_log | 0 | – | not in the spec |

## 7. Dates (from S1e)

The iPad's clock is set to each game's date, so every document date and the synced tables' updated_at are right
through the real path. These are written with the real time and need a direct update (S1e table):
synced_at on every synced table (triggers off: pc_stamp overwrites it), members.added_at and player_links.linked_at
(before the jobs), invites.created_at / used_at (after use only), auth.users dates, organizations.created_at,
programs.created_at, legal_acceptances.accepted_at, report_notes.created_at / updated_at (updated_at only with triggers
off), invites.cancelled_at, auth.identities / auth.sessions / auth.refresh_tokens dates, and the job tables' built_at /
created_at / updated_at (after the last job run). Not measured yet: report_mail, recap_versions, seasons, uploads,
upload_pitches, pitch_versions, recap_shares, exports, admin_audit, minors, minor_guardians, guardian_consents,
minor_releases (S2).

## Proposed amendments (in order of what they block: S2 first, then S3, then S4)

| # | Change from the spec | Why (spike) | Effect on the deliverables | Blocks |
|---|---|---|---|---|
| A1 | Northfield and Summit games are charted through the same game app and sync with the V1.3 test switch on, engine 1.3.5, labelled "charted on the V1.3 app (college)" (option A); fallback option B (a few games before the release, then uploads only) | U7: the V1.4 app refuses college levels; nothing else in the tree charts them | D4 reads "frozen V1.4 engine for HS and travel; V1.3 engine 1.3.5 for college"; D10's check allows V1.3 events on college teams only | S2 |
| A2 | Volume: the tier caps hold the 32 HS/travel pitchers to about 3,550 called pitches (33 games); the spec's 60 games and 6,000 to 8,000 pitches need about 24 college games (A1). Lakeview plays every 4 to 7 days, not 2 to 4. Under option B (6 + 3 college games) the totals become about 45 games and about 4,750 pitches | arithmetic from the tiers (section 3) and the measured pitches per game | D5c per-week counts; the habit "every 2 to 4 days" changes for Lakeview; totals change under B | S2 |
| A3 | "25% no contact quality" and D5's 22 to 28% are measured over balls in play | U2: contact exists only on balls in play; 85.8% of all pitches have none by design | D5's check uses balls in play as the base | S2 |
| A4 | Determinism: the build seeds the page's crypto.getRandomValues (harness only); D3's dropped-column list adds synced_at, sync_xid, synced_by, built_at, created_at, updated_at, cache_key and the documents' clock keys; S2 tests pinning the page clock in case learned and packs carry clock-dependent values | U3: unseeded builds differ (377 vs 374 pitches); seeded builds are identical; one third-decimal difference in learned seen once | D3's check can pass; the dropped columns are listed | S2 |
| A7 | The build deletes the app's sample staff ("Starter", "Reliever") and renames the "Our team" document on each iPad before charting | U1 and U3: they were synced (5 pitcher rows for 3, S1b) and got projection rows (S1f) | D3 counts; D9/D12 screens show no sample pitchers | S2 |
| A8 | Coach overrides use the V1.4 pick (pitch and spot) in a new driver under v14/seed/ | U1: chart_driver's V1.3 pick does nothing on V1.4 (0 coach calls in 350) | D4's habit list | S2 |
| A5 | Server-written dates are set by direct update in a final dating step: synced_at with triggers off (one transaction, after all syncs, listed); added_at and linked_at before the jobs; auth.users dates; report_notes by owner insert | U8: those columns carry the real now; pc_stamp and pc_note_stamp overwrite plain updates; mail needs joined-before-game | D5c lists every column set by direct update; D4's "written another way" list grows | S2, S3 |
| A6 | Pending invites: created_at set to Dec 20 by direct update (no trigger on invites); they expire 14 real days after that (Jan 3, 2027), also on dev | U8: invites expire 14 days after created_at against the real now; a date after Dec 20 breaks D5c | D5c lists invites.created_at; D6 and D13: pending invites disappear from the dev demo on Jan 3 unless re-made | S3, S6 |
| A9 | report_mail rows will be many (every owed mail), with status "no_provider" (mail off); to show "sent", use the local fake mail server the season seed uses (nothing leaves the machine) | code, not measured (both spikes had 0 mail rows): the reports run owes mail per game per joined person and records "no_provider" with no mail service (report_jobs.ts:19, 133) | D5c "recaps sent" counts rows by status; spec's "no emails" kept | S3 |
| A10 | The lapsed organization is a fifth, small HS org (not one of the four, whose screens the walkthrough needs). Its 3 games and jobs run while active; then billing_status is set to 'locked' by direct update, and the lapse file is made through the admin "resend exports" action as a seed platform admin, with no mail service set (local only; never on a site with RESEND_API_KEY) | the spec says "one organization is lapsed" without naming it; runLapse runs only from the Stripe webhook or the admin action, and the admin action needs the org already locked (not spiked) | D6 "the lapsed org is locked"; D3 counts include its 6 projection rows; D11 removes the platform admin row and admin_audit entry too | S3 |
| A11 | "One under-18 with parent approval pending" read as his public recap link waiting on his parent (the season seed's case), plus the parent marked | ambiguous in the spec | D6 permission script cases | S3 |
| A14 | Uploads go in by direct insert (as the existing seed), listed under D4's "written another way"; the site's upload action is not used | not spiked; one browser upload per file | D7's source line; the upload trigger of the projection job doesn't run per upload (the cron pass covers it) | S3 |
| A15 | "One frozen season recap" freezes every pitcher with games on that team in that season (about 7 recap versions) | the reports run freezes one per pitcher when a season is over (report_jobs.ts finalRecaps) | D5c and D12 counts | S3 |
| A12 | "Not enough yet" = every pitch under 50 (the spec says "most pitches"); and every tier line is on PitchIQ-called pitches by the pitch thrown (projected_input.ts), not raw pitches. Also: velocity's minimum (100 fastballs) is Drew's ruling 4, not one "the loop set" as the spec says | otherwise the pitcher is "early" on one pitch; coach overrides don't count toward Projected | D5b's tier count rule | S4 |
| A13 | The bullpen-only pitcher counts as one of the 6 "new" pitchers (0 game pitches) | Projected and Now count game pitches only | D5b tier counts | S4 |
| A16 | Jobs: the app's own POST after each game (as the app does), and one cron pass at the end; no cron after every game | U3: the cron after each game redid nothing; per game and end pass give the same tables | D8 "once per game" met by the app's own call | S4 |
| A17 | D5c's "audit entries" read as grade_history plus admin_audit (about 7 in all); a per-week count of so few is shown but not judged | the spec doesn't name the table; nothing else in the world writes an audit row | D5c's per-week table has a near-empty audit column | S4 |
## Decided by the loop (flagged)

- The tier assignment of named pitchers (L01..L14, R16-01..09, R14-01..09) and their totals; the 8-point improver margin.
- Per-team game counts (Lakeview 15, 16U 10, 14U 8, Northfield 18, Summit 6, lapsed 3).
- The R16-01 suggestion is left pending, not accepted.
- Rivers' coach is head coach on 16U and pitching coach on 14U.
