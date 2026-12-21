# Demo world S1: spikes U7, U2, U8, U3

Demo world, job S1 (Dec 21, 2026). Branch feat/demo-world. Every spike ran on the LOCAL Docker Supabase only, against
the built site started by the spike (stopped by its own process id at the end of each run; each run prints "server pid
… stopped: true"). Mail off: the site was started without RESEND_API_KEY. Engine db308edf… and bundle 09a3ab6a…: each
run's JSON holds `hashesStart` and `hashesEnd`, both "engine and bundle unchanged". Nothing outside v14/seed/ was
changed. Scripts: v14/seed/spikes/; outputs: v14/seed/spikes/out/.

## S1c. College and D1 games (spike U7)

Run: `node v14/seed/spikes/spike_college.js` (output s1c.txt, s1c.json, s1c.server.log; screenshots in the session's
scratch folder, not committed). It resets the local database, makes a D3 team and a D1 team with `pc_create_org` and
`pc_create_team` (both levels accepted), and for each team: (1) the game app as it ships, (2) for comparison only, the
V1.3 test mode the season seed uses, (3) the daily cron with a local CRON_SECRET, (4) the portal as the team's coach.

```
d3 (college_d3): V1.4 app REFUSED ["level"]; V1.3 test mode charted 121 pitches
d1 (college_d1): V1.4 app REFUSED ["level"]; V1.3 test mode charted 136 pitches
events: [{"team":"Seed Spike College D3","level":"college_d3","t":"pitch","v13_engine":"1.3.5","v14_engine":null,"has_bundle":false,"src":null,"n":121},{…"t":"play"…"n":1},{"team":"Seed Spike D1","level":"college_d1","t":"pitch","v13_engine":"1.3.5","v14_engine":null,"has_bundle":false,"src":null,"n":136},{…"t":"play"…"n":1}]
games: [{"team":"Seed Spike College D3","level":"college_d3","status":"final","pitches":121,"setup_engine":"v09"},{"team":"Seed Spike D1","level":"college_d1","status":"final","pitches":136,"setup_engine":"v09"}]
projections: [{"team":"Seed Spike College D3","n":0},{"team":"Seed Spike D1","n":0}]; cron {"status":200,"ms":600}
d3 portal: team 200, dashboard 200 {"Projected":0,"If he improved":0,"Estimate":0,"Pitch versions":1,"not enough yet":12,"Strike":1,"K/BB":1,"Now":0,"History":0,"turned off":0}; errors 0
d1 portal: team 200, dashboard 200 {"Projected":0,"If he improved":0,"Estimate":0,"Pitch versions":1,"not enough yet":9,"Strike":1,"K/BB":1,"Now":0,"History":0,"turned off":0}; errors 0
server failure lines: 0; server pid 20684 stopped: true
```

What happened, exactly:

- **The V1.4 app refuses.** With the team's level set (college_d3 or college_d1), the app's own check returned one
  blocker, code "level": "College and pro games are turned off for now: the new calls are built for high school and
  travel ball. Pick High school or Travel ball in Setup." The game screen shows the heading "This level is turned off"
  with that text and an "Open Setup" button. No pitch was charted, nothing was called, no error on the page. The
  level choices on the iPad: hs and travel on; college_d3, college_d2, college_d1 and mlb off.
- **A trap, recorded and not used:** after signing in on a college team, the iPad's own setup level was still "hs"
  and V1.4 was on (`v14signIn: {"level":"hs","v14":true}` in s1c.json). The game app does not take the level from the
  team. A coach who leaves "High school" picked could chart V1.4 HS calls under a college team. The spike set the
  team's level, as that team's coach would; the world must never use the trap (it would put HS calls and HS averages on
  a college team). The V1.3 test mode doesn't take the level from the team either: on the D1 team its sign-in showed
  "college_d3" (s1c.json; app/db.js:271 defaults to it), so the build sets college_d1 for Summit explicitly.
- **The V1.3 test mode charts both.** With `window.PC_V13_LEVELS = true` (the season seed's switch; the code says
  "Never set in use"), the same app path charted 121 and 136 pitches. Every pitch carries the V1.3 engine 1.3.5
  (`doc.v.engine`), no V1.4 engine, no bundle and no V1.4 source; the games are level college_d3 / college_d1, setup
  engine "v09" (the V1.3 app's setup label).
- **Dashboard and portal for those teams:** the team page and the pitcher's dashboard answer 200 with no page errors.
  The dashboard shows (seen on the session's screenshots, which were not committed; the saved s1c.json keeps only the
  counts and confirms "D3 level average" on the D3 team and "D1 level average" on the D1 team) Now (the season card: K/BB, K %, BB %, strike %, quality strike %, zone %; "Where he loses
  at-bats", the count grid; the level-average line reads "D3 level average" on the D3 team), the History part ("Pitch
  versions", empty: no uploads and no marks), and **no Projected**: "Projected", "If he improved" and "Estimate" each
  appear 0 times. (The words "Now" and "History" are not headings on the page: the sections have their own titles,
  which is why they count 0.)
- **The jobs:** the cron answered 200 in 600 ms (`{"teams":2,…,"outcomes":4}`: outcome findings were built for both
  college teams) and wrote **0 projection rows** for either team. The job selects HS and travel teams only
  (web/lib/projected_store.ts:123), the dashboard hides the card for other levels (web/lib/projected_view.ts:24), and
  the read rule refuses them (supabase/migrations/20261217010000_projected.sql:44).

**Answer to U7: no.** The frozen engine and the V1.4 game app cannot call a college D3 or D1 game at all. The only path
in this tree that charts college games is the V1.3 test mode (engine 1.3.5), through the same app and the same sync.

**The smallest honest ways to give Northfield (D3) and Summit (D1) game history** (Drew decides; not applied):

| Option | What it is | What it loses |
|---|---|---|
| A. V1.3 test mode, same path | Chart their games through the same game app and sync with the V1.3 switch on, as web/tests/season_seed.js already does. Games carry engine 1.3.5, the V1.3 engine in this branch's app (main's live app is older: engine 1.2.3, git show origin/main:app/engine.js line 103). | Calls are V1.3's, not V1.4's: no V1.4 fields (source, aim, seed, bundle), no strike/confidence grade confirmation; the switch is test-only, so the demo would show college games the V1.4 app itself can't make. If V1.4 ships with college off, a college team with games dated after the release would not be possible for a real customer. |
| B. Fewer games, dated before the V1.4 release, then uploads only | Same as A, but only a handful of games early in the window (for example 6 for Northfield, 3 for Summit), then bullpen uploads only, which need no game app. | Thin Now and History for those two teams; the "light use" Summit is fine, Northfield's 16 pitchers would mostly sit at "not enough yet". The 6,000-8,000 pitch total can't be reached: the tier caps hold HS and travel to about 3,550 called pitches, so B gives about 45 games and about 5,050 pitches (WORLD.md, A2). |
| C. No games for college and D1; uploads only | Their dashboards show upload-only data. | No game stats at all for 26 of the 58 pitchers in the four programs; the read-only viewer and pitch-caller roles have little to see. |

The loop's recommendation (flagged): **A**, labelled in WORLD.md and the walkthrough as "charted on the V1.3 app
(college)". It uses the same app path, it is the V1.3 engine a college game would get in this branch's app before V1.4 (main's live app still runs engine 1.2.3), and Projected is off for
those teams anyway. B is the fallback if Drew wants nothing the V1.4 app can't make.

## S1d. Messiness at the charting input (spike U2)

Run: `node v14/seed/spikes/spike_games.js --label s1d --games 1 --messy --jobs none` (s1d.txt, s1d.json), then SQL on
the local database (s1d_rates.txt). Without `--messy` the driver's own defaults already leave gaps (pNoLoc 0.08, pNoContact 0.1, app/chart_driver.js:15), so
the other runs are not gap-free. `--messy` sets app/chart_driver.js's own input options `pNoLoc: 0.15` (the coach
doesn't tap where the pitch landed) and `pNoContact: 0.25` (on a ball in play, no contact quality entered). Both act at
the moment of entry, inside the game page, before `record()`; nothing in the engine or the app is changed.

```
game 1 2026-12-10: 120 pitches, sync {"applied":0,"rejected":0}, 7449 ms
db: 1 games, 120 pitches (121 event rows); engines [{"app":"1.6.0","v13_engine":"1.3.5","v14_engine":"1.4.0","bundle":"09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d","source":"engine","n":120}]
 pitches | no_landing | no_landing_pct | in_play | in_play_no_contact | no_contact_pct_of_in_play | no_contact_pct_of_all
---------+------------+----------------+---------+--------------------+---------------------------+-----------------------
     120 |         21 |           17.5 |      22 |                  5 |                      22.7 |                  85.8
```

- **Accepted and stored:** yes. The game app recorded all 120 pitches (the app's own sync after End game sent them; the spike's later sync call had
  nothing left to send, hence "applied 0" in its log), and the server holds
  all 120 (the game's own count is 120). 0 page errors, 0 server failure lines.
- **Measured rates from the database:** no landing cell on 21 of 120 pitches (17.5%); no contact quality on 5 of 22
  balls in play (22.7%).
- **A wording point for the spec:** contact quality exists only on a ball in play (the app asks "Contact, if you saw
  it" only then, and only at input level 2 and up). Counted over all pitches, 85.8% have none, by design. So the
  spec's "25% of pitches with no contact quality" and D5's "contact gap 22 to 28%" can only be measured over balls in
  play. Proposed amendment in WORLD.md.
- One game is a small sample (22 balls in play: one more or one fewer missing moves the rate by 4.5 points). Over about
  60 games (roughly 1,300 balls in play at this game's rate) the measured gap will sit close to the setting.

**Answer to U2: yes.** The gaps can be applied at the charting input with the existing driver's own options, and the
app's own code accepts and stores them.

## S1e. Backdating (spike U8)

Run: `node v14/seed/spikes/spike_games.js --label s1e --games 1 --days-ago 40 --people --jobs pergame` (s1e.txt,
s1e.json), then the read-only classifier `node v14/seed/spikes/s1e_dates.mjs` (s1e_dates.txt, s1e_dates.json). The
iPad's clock was set to 2026-11-11 (40 days before Dec 21) and the game charted and synced under it; `--people` also
made at real time a player invite that was used and a pending pitching-coach invite (through the app's own functions)
and a coach note (written through the REST interface with the coach's own sign-in, so the access rules apply; spike_games.js:88); the app's own reports calls (3, s1e.json, and the projection job they start) and one cron run followed the game. The
classifier reads every timestamp and date column of every table in public and private, auth.users and its sign-in
tables, the bigint `*_at` columns of the synced tables, and the date-like keys inside the synced documents, and sorts
each value: within 2 days of the faked day, within the real run, or other.

Result (s1e_dates.txt; columns with only empty values left out here):

| Carries the FAKED date (the iPad's clock) | Carries the REAL "now" (the server's clock) |
|---|---|
| events: updated_at (bigint), doc.ts, doc.createdAt, doc.updatedAt (107 rows) | events.synced_at (107) |
| games: updated_at, doc.date, doc.startedAt, doc.endedAt, doc.createdAt, doc.updatedAt | games.synced_at |
| pitchers, teams, hitters, learned, packs: updated_at, doc.createdAt, doc.updatedAt (learned and packs also doc.at) | pitchers, teams, hitters, learned, packs: synced_at |
| | auth.users: created_at, confirmed_at, email_confirmed_at, last_sign_in_at, updated_at; auth.identities: created_at, updated_at, last_sign_in_at; auth.sessions, auth.refresh_tokens: created_at, updated_at (sessions.refreshed_at classed "other", s1e_dates.txt) |
| | organizations.created_at, programs.created_at |
| | members.added_at, player_links.linked_at, legal_acceptances.accepted_at |
| | invites: created_at (2), used_at (1 used; 1 pending, empty) |
| | report_notes: created_at, updated_at |
| | outcome_findings.built_at, peak_baselines.built_at, projections.built_at, opp_suggestions: created_at, updated_at |

Not written in this spike (0 rows, so not measured): report_mail (see below), recap_versions, seasons, uploads and
upload_pitches, pitch_versions, recap_shares, admin_audit, deletion_log, exports, minors and guardians, checkins,
readings, public.sessions.

**report_mail had 0 rows**, and the reports run answered `"outingMails":0,"summaryMails":0`: the coach and the player
"joined" the team at real time (members.added_at, player_links.linked_at), after the game's end on Nov 11, and the
reports run only owes mail to people who joined on or before the game's end (web/lib/report_jobs.ts:104-118, 145). So
for backdated games the "a few sent recaps" and outing mails can exist only if added_at and linked_at are backdated
**before** the jobs run.

**Every column that would need a direct update to look right, and what an update could break:**

| Column | Why it needs it | Trigger | Job order | Permission rule |
|---|---|---|---|---|
| synced_at on events, games, pitchers, teams, hitters, learned, packs (and catchers, checkins, readings, sessions when used) | it says the real build time | **Yes: pc_stamp sets synced_at := now(), synced_by and a new sync_xid on every insert and update** (supabase/migrations/20261103000000_pitch_caller.sql:114-116). A plain update is overwritten. Only an update with triggers off (session_replication_role = replica, which needs a superuser or an explicit grant; on hosted dev not verified) holds, (pc_events_v14_cols, pc_events_logging_cols, pc_strike_confirm_guard and pc_grade_history fire only on an update of doc, so a synced_at-only update skips them either way). | iPads pull by sync_xid, not synced_at (pitch_caller.sql:375-379); an update with triggers on bumps sync_xid and every iPad pulls the row again (harmless, but it is a write). Jobs don't read synced_at for order (findings order by the game's date, report_jobs.ts:286). | none read it |
| members.added_at, player_links.linked_at | they say the build day; and they gate report mail (above) | none on these tables | **must be set before the reports run**, or no outing or summary mail is owed for older games | not read by the read rules (only defaults in the migrations); team_watches has its own added_at (not touched) |
| invites.created_at, invites.used_at | invite dates | none | none | **Yes: an invite expires 14 days after created_at** (pitchiq_teams.sql:583, 643, 730, 762, 896, compared with the real now()); a coach approving an invite that waited on approval resets created_at to now() (pitchiq_teams.sql:739). Backdate only after it is used or cancelled. A pending invite backdated more than 14 days is dead, and a pending invite made at build time dies 14 real days after the build (on dev too). |
| auth.users.created_at (sign-ups), confirmed_at, email_confirmed_at, last_sign_in_at | sign-ups spread over four months | none in the app; the auth schema belongs to Supabase's auth service | none | none in the app; the admin page counts sign-ups and organizations by created_at (players_admin.sql:205-209), which is the point. Whether a direct write to auth.users is allowed on hosted dev is not verified. |
| organizations.created_at, programs.created_at | the build day | none | the billing and lapse code orders teams by created_at (billing.sql:38, 138; lapse.sql:79): order only, kept if dates keep the same order | none |
| legal_acceptances.accepted_at | the build day | none | none | acceptance is by version, not date (not otherwise checked) |
| report_notes.created_at, updated_at | the build day | **Yes: pc_note_stamp keeps created_at on update and sets updated_at := now() on every write** (20261118010000_reports.sql:52-62). created_at can be given on insert by the owner; updated_at holds only with triggers off. | none | coaches write notes through the API under the read rules; a direct insert skips those (owner) |
| outcome_findings, peak_baselines, projections: built_at; opp_suggestions: created_at, updated_at | the job ran on the build day | none on these tables | built_at is written by each run (a new run sets it again); a Projected card that shows its date would show the build day | none (projections are read by level and team, not date) |
| report_mail.created_at, recap_versions, seasons.ended_at, uploads, pitch_versions.created_at, recap_shares, admin_audit, exports | not measured here (no rows) | recap_versions: pc_recap_frozen blocks every update of a recap_versions row (BEFORE UPDATE, reports.sql:132-134) | seasons.ended_at decides when a final recap is due | to be measured in S2 |

**Answer to U8: partly.** Everything the iPad writes (the documents and the synced tables' updated_at) carries the
faked date through the real path. Everything the server writes carries the real now: synced_at, every account and
membership date, invites, notes and the job tables. Of those, synced_at and report_notes.updated_at can't be backdated
without switching triggers off, invites can only be backdated after use, and added_at / linked_at must be backdated
before the jobs or older games are never mailed.

## S1f. Jobs once per game (spike U3)

**The route and the secret.** The prompt's jobs are two routes (web/app/api; a third cron route, retention, is not part of the game jobs):
- `/api/reports/run`: GET with `Authorization: Bearer $CRON_SECRET` runs every team (the daily cron path); POST with the
  access token of any member with a role on an active team runs that team only. The game app makes that POST itself after
  any sync that sent something up, when it is signed in to a managed team with a site address set (app/roster.js:1289,
  1303-1308). It builds outing and summary mail (report_mail),
  final recaps (recap_versions), opponent suggestions (opp_suggestions), outcome findings (outcome_findings) and
  baselines (peak_baselines), and then calls the projection route over HTTP after its answer.
- `/api/projections/run`: answers 202 at once and computes afterwards (projections). GET with the CRON_SECRET: every
  HS/travel team with status active or ending (projected_store.ts:123); POST with a member's token: that team. It logs nothing when it finishes.
The secret is compared with timingSafeEqual after a length check (so only its length could leak); without CRON_SECRET set the GET answers 503 "not_configured". The spike
starts the built site with a throwaway local secret (random per run, never printed) and no RESEND_API_KEY (mail off).
"Pitch versions" is not a job (suggestions are computed when the dashboard loads), so the prompt's five jobs are these
two routes.

**The order it needs.** Games in date order on each team's own iPad (one clock, moving forward); the app's POST fires
after each game's sync; findings and baselines order a pitcher's games by the game's date (report_jobs.ts:286), and
every run works out every outing again, so a late-synced game is placed by its date, not its sync time. The projection
job must be allowed to finish before the site is stopped: the first 12-game end-of-build run stopped the site 3 s
after the last projection change, the job was cut off mid-run and one pitcher's row was never built (empty built_at, s1f_end12_projections_after.txt;
that run is superseded). The wait was raised to 20 s of no change (longer than one pitcher takes) and both 12-game runs
were run again.

**Runs** (all with the page's `crypto.getRandomValues` seeded, see below; outputs s1f_*_seeded.txt / .json /
.tables.json and s1f_pergame12 / s1f_end12; the two 12-game runs' screen output is in s1f_12games_run.txt):

| Run | Games, pitches | Jobs | Failure lines in the site's log | Page errors |
|---|---|---|---|---|
| s1f_pergame_seeded | 3, 349 | app POST after each game, then one cron GET after each game | 0 | 0 |
| s1f_end_seeded | 3, 349 | app POST blocked; one cron GET after the last game | 0 | 0 |
| s1f_pergame12 | 12, 1,412 | as pergame | 0 | 0 |
| s1f_end12 | 12, 1,412 | as end | 0 | 0 |

**Time** (12 games, one team of 3 pitchers plus the app's 2 sample pitchers; s1f_timing12.txt):
- The app's POST (reports run) per game: 164, 362, 332, 394, 371, 440, 501, 531, 582, 569, 619, 629 ms (5.5 s in all).
  It grows with the games already played, about 218 + 37 ms times the game's number (least squares), because every run works
  out every outing again.
- The projection job after each POST, until its last row: 5.6, 1.4, 3.2, 2.2, 3.7, 2.4, 3.7, 2.7, 4.2, 4.0, 4.3,
  4.0 s (41.1 s in all) timed from the start of the app's POST, so they include it (fresh rows per game: 3, 2, 1, 2, 1, 2, 1, 2, 1, 2,
  1, 2; game 1's 3 are Ace and the 2 sample pitchers, who have no games). Not steady per pitcher: games with 1 fresh row took 3.2 to 4.3 s, games with 2 took 1.4 to 4.0 s (both including the
  POST).
- The cron GET after each game: 222 to 611 ms (5.4 s in all); it never had a projection to redo (0 fresh rows each
  time in the 12-game run): after the app's own POST it repeated work already done. (The 3-game seeded run and S1e also show 0 fresh rows from the cron. Their "projections after it 309 to 356 ms" is a
  harness artifact: that earlier version of the wait counted its first poll as a change, so the figure is just the cron's
  own time plus about 1 ms; the 12-game runs use the fixed wait, which times only fresh rows, spike_lib.js:157-162.)
- One pass at the end instead: the cron GET 755 ms, then the projection job 8.2 s for all 5 pitchers.
- Charting itself: about 5.6 s a game in the per-game run (4.8 to 8.5 s) and 5.2 s in the end run (4.1 to 7.5 s); the time
  to chart, not counting the job waits.
- Whole run, measured: 12 games with jobs per game 622 s (10.4 minutes), almost all of it the harness's waits: after
  each game it waits for the projection job to go quiet for 20 s (the job logs nothing when it finishes), twice per game
  (after the app's POST and after the cron GET); 12 games with one pass at the end 123 s (s1f_12games_run.txt:14, 31).

**Which tables fill:** outcome_findings (18 rows at 12 games: one per outing, a pitcher in a game, report_jobs.ts:291-295), peak_baselines (3: one per
pitcher with games), projections (5: every pitcher on the HS team, the app's 2 sample pitchers included),
opp_suggestions (58). report_mail and recap_versions stay empty: no mail is owed (the joined-date rule, S1e) and no
season was marked over.

**Per game against one pass at the end: the same tables.** With the same games, both ways give identical rows after
ids, clock columns, seeds, device ids, user ids and cache keys are taken out; events are compared as a per-pitch summary
(date, number, pitcher, pitch, spot, result, contact, cell, choice, pitch thrown, source), not as whole rows
(v14/seed/spikes/s1f_dump.mjs:37-50, compared by s1f_compare.mjs):

```
table                         s1f_pergame12                s1f_end12  result
outcome_findings        18 f5a07ef1c1efc82e      18 f5a07ef1c1efc82e  same
peak_baselines           3 2599ad0a3e134765       3 2599ad0a3e134765  same
projections              5 69b76042ae76efcc       5 69b76042ae76efcc  same
recap_versions           0 e3b0c44298fc1c14       0 e3b0c44298fc1c14  same
opp_suggestions         58 6f4069f50a0070bf      58 6f4069f50a0070bf  same
report_mail              0 e3b0c44298fc1c14       0 e3b0c44298fc1c14  same
packs                   12 f7697971808d8042      12 f7697971808d8042  same
learned                 21 d929481f5c4ddeb8      21 d929481f5c4ddeb8  same
events                1412 9eb25aafdbb581b5    1412 9eb25aafdbb581b5  same
9 tables the same, 0 different
```

The 3-game pair gave the same result (s1f_compare_seeded.txt: 9 the same, 0 different), but it ran with the 3 s wait,
so the 12-game pair is the one to rely on. In the superseded first 12-game pair, besides the missing projection, packs
and learned differed in the third decimal on one hitter's and one pitch's learned values (iPad side); the re-run showed
no difference. (That pair's files were overwritten by the re-run; only s1f_end12_projections_after.txt is kept from it,
the packs and learned difference was seen in the session's terminal.) Cause not proven (the page clock keeps running after it is set, and the two ways wait differently
between games).

Two things that are not the same: built_at shows when each row was last built, and with per-game runs a coach could
act between games (accept or dismiss a suggestion), which the end pass can't show in order. Mail and recaps were
compared only as empty (0 rows in both runs).

**Determinism found on the way (matters for D3).** Without seeding, two builds of the "same" 3 games gave 377 and 374
pitches (s1f_compare_unseeded.txt: 7 of 9 tables different). The V1.4 adapter draws every call's seed from
`crypto.getRandomValues` (app/engine_v14_adapter.js:185-195, 301), which chart_driver.js doesn't seed. Seeding it in the
page (an init script in the harness, as chart_driver.js seeds Math.random; v14/seed/spikes/spike_lib.js `cryptoSeed`)
made the games identical run to run (the events' per-pitch summary the same at 3 and at 12 games; whole event rows were
not compared). No app file changed.

**Projected to about 60 games** (the loop's estimate from the 12-game run, not measured; the teams will be bigger than
this 3-pitcher team, and reports and projection work grow with each team's events):
- Charting: 60 × about 5.4 s ≈ 5.4 minutes on one browser; about 2 minutes if the 6 teams run side by side (the longest
  team, about 18 games, sets the time), plus about 25 s for the reset.
- Jobs once per game, the app's own POST only: reports about 218 + 37 n ms on a team's n-th game: about 10 s for an
  18-game team, about 30 s for all 60 games; projections only for the HS/travel games (33, plus 3 for the team locked later, see WORLD.md),
  measured 41.1 s for 12 games (3.4 s a game) ≈ 2 minutes for 36 games, more for the larger teams, run one team at a time. Adding a cron GET after every game
  adds work (it covers every team each time) and redid nothing in this run: not recommended.
- One pass at the end: reports about 1 s a team; projections for the 38 HS/travel pitchers (the lapsed team's 6 included) at about 1.6 s each (8.2 s for 5
  pitchers measured in the end run) to 4 s each (allowing for the bigger teams) ≈ 1 to 2.5 minutes, inside the cron's own
  240 s budget for starting teams (projected_store.ts:121). The lapsed team's 6 pitchers are covered by the same pass if
  the lock comes after it (the lock only sets billing; the jobs pick teams by programs.status).
- Whole build with jobs per game: the job work is small (reports about 0.5 minute, projections about 2), but each
  HS/travel game has to wait for its projection job to go quiet, as measured (about 20 s plus the job; the build skips
  the wait after college games, which have no projection job, an assumption: the spike waited after every game): about 36 × 23 s ≈
  14 minutes if the teams run one after another, about 6 minutes if the teams run side by side (Lakeview's 15 games set
  it); with reset and charting about 7.5 to 20 minutes in all (the 41.1 s of projection time measured already includes
  the reports POST, so the two overlap a little). Dropping the cron GET after each game halves the waits of
  the measured run.
- Whole build with one pass at the end: reset 0.4 + charting 2 to 5.5 + the pass 1 to 2.5 (plus one 20 s quiet wait) ≈
  about 4 to 9 minutes.

**Answer to U3: yes.** The jobs run locally with a local CRON_SECRET, cleanly (0 failure lines), in a few seconds per
game; per game and one pass at the end give the same tables for the same games. No need to split by program for time.
