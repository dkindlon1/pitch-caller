# D1 inventory: what the existing test seed creates (spike U1)

Demo world, job S1, step S1b (Dec 21, 2026). Branch feat/demo-world. Engine db308edf…, bundle 09a3ab6a…, unchanged at
the start and end of the step (the hashes are printed in v14/seed/spikes/out/s1b.json, `hashesStart` and `hashesEnd`).

"The existing test seed" is **web/tests/dash_seed.js**: the access and trigger suites call it (dash_access,
projected_access, projected_trigger, projected_job, perceived_access and pitch_versions_access e2e; found by grep),
as do other dashboard tests (by grep for "dash_seed" in web/tests: dash_a2_interact, dash_a2_screens, dash_lighthouse, dash_screens, projected_screens; others such as dash_recap_diff and perceived_interact read its output) and
projected_seed.mjs.
The other seeds are listed at the end.

## The command

    node v14/seed/count_rows.mjs [--nonzero] [--json out.json]

It prints the row count of every base table in the public and private schemas (50 tables: 48 public, 2 private) plus auth.users (sign-in
accounts) of the LOCAL database. It refuses a database that isn't on 127.0.0.1 or localhost, and prints no key or
connection string.

Run fresh here: `node web/tests/dash_seed.js` (it resets the local database itself: every migration applied fresh,
exit 0; the shell timed it at 31 s, printed in the session's terminal and not saved to a file), then the command. Output (v14/seed/spikes/out/s1b_counts_dash_seed.txt, every table):

```
      0  private.retention_log
      0  private.stripe_events
      0  public.admin_audit
      0  public.catchers
      0  public.checkins
      0  public.deletion_log
   2400  public.events
      0  public.exports
     46  public.games
      0  public.grade_history
      0  public.guardian_consents
      0  public.hitters
      2  public.invites
      0  public.learned
      8  public.legal_acceptances
      4  public.members
      0  public.minor_guardians
      0  public.minor_releases
      0  public.minors
      0  public.opp_fields
      0  public.opp_merges
      0  public.opp_suggestions
      2  public.organizations
      0  public.outcome_findings
      0  public.packs
      0  public.peak_baselines
      0  public.perceived_shapes
      0  public.perceived_slots
      1  public.pitch_versions
      8  public.pitchers
      0  public.platform_admins
      2  public.player_links
      2  public.programs
      0  public.projections
      0  public.proposals
      0  public.purged
      0  public.readings
      1  public.recap_shares
      0  public.recap_versions
      0  public.report_backfill
      0  public.report_mail
      0  public.report_notes
      0  public.seasons
      0  public.sessions
      0  public.team_watches
      2  public.teams
    453  public.upload_pitches
      0  public.upload_templates
     12  public.uploads
      0  public.waitlist
      4  auth.users
   2947  (all 51 tables)
```

The seed's own line: "8 simulated pitchers (Sim Pitcher 14 608, Sim Pitcher 22 316, Sim Pitcher 31 99, Sim Pitcher 40
(new) 7, Sim Pitcher 50 (slider change) 677, Sim Pitcher 51 (marked by hand) 532, Sim Pitcher 52 (one upload) 161, Sim
Pitcher 53 (nothing yet) 0); 2400 events; 453 upload pitches" (v14/seed/spikes/out/s1b_dash_seed.txt).

## Every table it touches, and where its rows come from

"Real game path" means the game app running the engine and syncing. "App function" means one of the app's own
database functions (the same ones the portal and game app call), called by the seed as the signed-in person.
"Direct" means the seed writes the table itself, with the database owner's connection or the admin API.

| Table | Rows | How the seed writes them (web/tests/dash_seed.js line) | Source |
|---|---|---|---|
| auth.users | 4 | Supabase admin API, email already confirmed (66) | direct (admin API; no sign-up page, no mail) |
| public.legal_acceptances | 8 | insert, 2 per account (71) | direct |
| public.organizations | 2 | `pc_create_org` (74, 76), then billing set by update (80) | app function + direct update |
| public.programs | 2 | `pc_create_team` (75, 77), then status set by update (81) | app function + direct update |
| public.members | 4 | `pc_create_team` with join_as head (2), `pc_accept_invite` (2) | app function |
| public.invites | 2 | `pc_invite` (125) | app function |
| public.player_links | 2 | `pc_accept_invite` (126, 127) | app function |
| public.teams | 2 | `pc_push`, the game app's sync function, as the coach (92) | app's sync, but rows built by the seed |
| public.pitchers | 8 | `pc_push` (98) | app's sync, rows built by the seed |
| public.games | 46 | `pc_push` (104), from sim_games.js and sim_history.js | app's sync, rows built by the simulator |
| public.events | 2,400 | `pc_push` (106), from sim_games.js and sim_history.js | app's sync, rows built by the simulator: **not the game app and not the engine** |
| public.uploads | 12 | insert (113) | direct ("the site's upload path is not under test here", line 108) |
| public.upload_pitches | 453 | insert (116) | direct |
| public.recap_shares | 1 | `pc_share_create`, `pc_share_sections` (128, 129), then approved_at set by update (130) | app function + direct update |
| public.pitch_versions | 1 | `pc_pitch_version_mark` as the coach (133) | app function |

Not touched (0 rows): every other table, including the ones the real game path fills (packs, learned, and on a
logged check-in, checkins and readings), the job tables (outcome_findings, peak_baselines, projections, recap_versions,
report_mail, opp_suggestions), opponents (hitters), catchers, seasons, report_notes, minors and guardians, audit and
deletion logs.

**Answer to U1:** the existing test seed does not use the real game path for games. Its events come from a
simulator (v14/analytics/a1/sim_games.js) that writes rows in the shape a V1.4 pitch is logged in; the calls, results
and spots are drawn by its own code, not by the game app or the engine, and no pack or learned rows exist. It sends
them through the app's own sync function, so the server side is exercised, but the iPad side is not. Uploads are
inserted directly. By the spec, D4 therefore needs a driver through the real path; the 3-game build below shows the
existing pieces already make one.

## A 3-game season through the real path, with the existing pieces

Script: v14/seed/spikes/spike_games.js (throwaway; uses v14/seed/spikes/spike_lib.js). It resets the local database,
makes one coach, one organization and one high school team with the app's own functions (billing switched on by a
direct update and 2 legal_acceptances rows inserted, as every existing seed does), starts the built site (web/.next, which serves this tree's game app;
checked), opens the game app in a browser **without** the V1.3 switch (the V1.4 app), signs in on the Setup screen,
adds 3 pitchers and 2 opponents with 9 hitters each through the app's own database calls, confirms the strike grades
with the app's own rule (`PCV14Game.confirmAll`), and charts 3 games with app/chart_driver.js `playGame` (the app's own
`makeCall`, `shakeOff`, `record`, `finishGameRecord`, `learnAfterGame`), the browser's clock set to each game's date.
Results and landings are drawn from the V1.3 engine's outcome table with each pitcher's true grades, as the season
seed does. Every reports call the app made after a sync was blocked in this run (5 calls, all blocked; jobs are S1f).

Run fresh: `node v14/seed/spikes/spike_games.js --label s1b --jobs none` (output v14/seed/spikes/out/s1b.txt and
s1b.json):

```
game 1 2026-12-10: 102 pitches, sync {"applied":0,"rejected":0}, 7463 ms
game 2 2026-12-12: 120 pitches, sync {"applied":0,"rejected":0}, 6478 ms
game 3 2026-12-15: 128 pitches, sync {"applied":0,"rejected":0}, 4739 ms
db: 3 games, 350 pitches (352 event rows); engines [{"app":"1.6.0","v13_engine":"1.3.5","v14_engine":"1.4.0","bundle":"09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d","source":"engine","n":350}]
timing: {"resetMs":24125,"siteMs":2363,"rosterMs":6387,"gamesMs":18681,"jobsMs":0,"totalMs":53714}; server failure lines: 0; page errors: 0
server pid 2188 stopped: true
```

(The sync after each game sent nothing, `applied: 0`, because the game app's learning step had already sent the
finished game up, by design. The server holds all 350 pitches.)

- **Did it work:** yes. 3 games, 350 pitches on the server, every one called by the frozen V1.4 engine (`v14_source`
  "engine", bundle 09a3ab6a…, app 1.6.0; the V1.3 engine 1.3.5 is the record keeper the app always logs beside it).
  0 page errors, 0 server failure lines.
- **How long:** 53.7 s in all: database reset 24.1 s, account, team, site and browser start 2.4 s, browser page, sign-in and roster 6.4 s, the 3 games 18.7 s
  (about 6.2 s a game, 53 ms a pitch), and 2.2 s after the games (database reads, browser and site shutdown).
- **How many pitches:** 350 (102, 120, 128), plus 2 non-pitch rows (type "play").

Counts after the build (`node v14/seed/count_rows.mjs --nonzero`; s1b_counts_3games.txt; teams = the iPad's "Our team"
plus the 2 opponents; pitchers = the 3 plus the app's 2 sample pitchers):

```
    352  public.events
      3  public.games
     18  public.hitters
     21  public.learned
      2  public.legal_acceptances
      1  public.members
      1  public.organizations
      3  public.packs
      5  public.pitchers
      1  public.programs
      3  public.teams
      1  auth.users
    411  (all 51 tables)
```

What the driver produced, read from the events (SQL on the local database; output in
v14/seed/spikes/out/s1b_event_breakdown.txt, with the 5 pitcher names):

| | engine call | shake-off then re-call ("recall") | coach's own pitch ("coach") |
|---|---|---|---|
| pitches | 333 | 17 | **0** |
| thrown a different pitch (cross-up) | 11 | 0 | – |
| no landing tap | 30 | 2 | – |
| balls in play / with no contact | 63 / 4 | 2 / 0 | – |

## What would stop it scaling to about 60 games

Time is not the problem: about 6 s a game, so about 6 to 7 minutes for 60 games on one browser, and the four programs
can run side by side (one browser context per team, as an iPad holds one team). These would:

1. **College games (D3 and D1 alike) can't go through it at all.** The V1.4 app calls high school and travel ball
   only; every college level and pro is turned off (app/v14_game.js:17, 20; S1c).
2. **The coach's own pitch never happens on V1.4.** `playGame`'s "Call my own" step fills the V1.3 choice
   (`pickSel`, app/chart_driver.js:37). The V1.4 manual box is shown (app/index.src.html:1232-1241, 1810), but its
   "Use this pitch" button stays disabled until `v14Pick` is filled, so the driver finds no enabled button and closes
   the box again (chart_driver.js:38-39): 0 coach calls in 350 pitches (the spec wants coach overrides). A new driver under v14/seed/ (not an edit of
   app/chart_driver.js) must use the V1.4 pick (pitch and spot). Shake-offs (17) and cross-ups (11) do work.
3. **The app's sample staff is synced.** The game app starts with a sample "Starter" and "Reliever" and a team named
   "Our team"; they went to the server (5 pitcher rows for 3 real pitchers). The build must remove them first, as the
   H6 test does (`DB.D.del` before adding the staff), or every seed team shows two fake pitchers.
4. **Pitch counts are per game, not per pitcher.** `playGame` takes one `maxPitches` for the game and a change at an
   inning or a pitch count; staying inside each pitcher's rule (HS 105) and making relievers, a bullpen-only pitcher and
   doubleheaders needs per-pitcher limits in the new driver. Doubleheaders also need care: `playOne` finds the game by
   its date.
5. **One clock per iPad, forward only.** The season seed's note: a rewound iPad clock stamps pitches before its own
   last sync and they are never sent. Each team's games must be charted in date order on its own browser context; the
   offline and next-morning games need the season seed's patterns (offline context, clock moved forward).
6. **Uploads aren't on the game path.** The existing seed inserts them directly; the site's own upload action
   (web/app/app/_uploads/actions.ts) is a separate path (not tried in S1).
7. **Memory and parallel runs:** one Chromium per program; not measured here, but the 3-game run used one browser
   for under a minute.

## The other seeds (not the access and trigger suites' seed)

- web/tests/season_seed.js: a D3 college team, 13 games through the real game app with the **V1.3** test switch on
  (`window.PC_V13_LEVELS = true`), the browser clock set per game, a report run with a local CRON_SECRET and a fake mail
  server, a backdated season row (direct insert), notes and share links. Real path, older engine. Not run in S1b.
- web/tests/projected_seed.mjs: Projected pitchers added on top of dash_seed. Not run in S1b.
- web/tests/v14_game_e2e.js: the H6 V1.4 game test (two games by clicking the buttons). Not run in S1b.
