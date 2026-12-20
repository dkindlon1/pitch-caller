# Merging the analytics work into main: plan for Drew (merge-readiness pass, Dec 19 to 20, 2026)

**Nothing in this plan was done to main, origin, Vercel, the dev project or pitchiq-prod.** Every command in section 10
is written out and was **not run**. Everything marked "run" below ran on this machine against the local Docker
Supabase, with TEST DATA only. Logs are in `C:/dev/pitch-caller-logs/merge_ready/` (named in each section).

The work being merged: feat/analytics-a0 de1cfeb2, a1 ae1d64bb, a2 e993a377, a3 d7c70d9b, a4 c1befcbc, plus this pass's
commits on feat/analytics-a4: the three wording fixes (44e59bbc, 0952dc0e), the test-setup change M3b (d54f90be,
1af1bf51), and the pass's own files (1f84c07e: undo scripts, probes, the M7 script and ledger entry in
v14/analytics/merge, docs, v14/loop; later commits: this plan and v14/loop only), and the pre-launch fixes of Dec 20
(81f93206 and 9c044d5e: the pitch_versions migration amended in place, f1_grants.sql, undo-script headers; 3c4f5c89:
dash_seed.js and schema_wait.js; c69d116a and eb2ac653: the new web/tests/pitch_versions_access_e2e.mjs; then this plan
and v14/loop), and Drew's eleventh set (99ee351d: the pitch_versions read rule, migration amended in place again, the
test extended; 7d246962: a comment; dd7b6765 to fabbed3f: the ledger entry on main's tables
v14/analytics/merge/LEDGER_ENTRY_main_read_gap_2026-12-20.md and its reproduction script; then this plan and v14/loop), and Drew's twelfth set (150719b5: the seed's retry on "not in the schema cache", web/tests/dash_seed.js, and the rulings in SUMMARY; 05dfc653: the ledger entry's export finding and its check script v14/analytics/merge/check_export_soft_held.mjs; then this plan and v14/loop). The engine (app/engine_v14.js, sha256 db308edf…) and the bundle (09a3ab6a…) are unchanged: the
hashes were printed at each step, and saved to logs at the twelfth set's runs' start and end (prelaunch/R7/ and prelaunch/FINAL2/hashes_*.txt), the pre-launch fixes' final runs' start and end (prelaunch/FINAL/hashes_*.txt), M3's start and end (merge_ready/M3/hashes_*.txt), M3b's end
(merge_ready/M3b/hashes_end.txt) and after M6 (merge_ready/M8_checks.txt: the engine hash, and no file under app/, where the bundle lives, changed
between c1befcbc and this pass's commits).

## 1. What a merge brings in, and the recommended order and method

- **The analytics branches sit on top of the V1.4 app branch.** main (3b795b94) is an ancestor of feat/v14-app
  (e1b45f0b), and feat/v14-app is an ancestor of feat/analytics-a0. Merging feat/analytics-a4 into main therefore
  brings the 564 commits of the V1.4 app (PitchIQ 1.6.0, engine 1.4.0) and the analytics commits: 99 up to A4f's
  c1befcbc (663 in all), plus this pass's own commits (`git log c1befcbc..feat/analytics-a4`; also listed in SUMMARY and STATE). (Run:
  `git rev-list --count origin/main..c1befcbc` and `e1b45f0b..c1befcbc`.)
- **Recommended order:** first release the V1.4 app on its own, by its own checklist (docs/RELEASE_v1.6.0.md: merge
  feat/v14-app, its two migrations, its iPad steps). Then, as a separate step, merge feat/analytics-a4. That keeps the
  game app's release and the portal's analytics apart, so a problem in one can be rolled back without the other.
  *Decided by the loop (flagged): the plan could also merge everything at once; the trial below shows that would work
  too, but it would ship the V1.4 app and the analytics as one change.*
- **Method: a merge commit (`--no-ff`), not a rebase.** Run in a scratch worktree (C:/dev/pc-merge-trial):
  - **Trial merge** (branch `scratch/merge-trial-2026-12-19`, kept, local only): origin/main, then a0, a1, a2, a3, a4
    merged in that order with `--no-ff`. Every merge exited 0 with **no conflicts** (seen in the run; no log file, the
    branch's five merge commits are the record); the trial branch's tip (58558d4e) has
    **the same tree as feat/analytics-a4 at c1befcbc**. Since a4 contains a0 to a3, one `--no-ff` merge of
    feat/analytics-a4 gives the same tree. The trial used c1befcbc. This pass's later commits change screen code (the wording fixes in
    perceived_view.tsx, dashboard.tsx, dash.css, web/lib/perceived.ts, shape_cards.ts) as well as tests and docs; they
    weren't trial-merged on the scratch branch again, but a read-only `git merge-tree --write-tree origin/main
    feat/analytics-a4` (re-run at 530e84b3, logged in merge_ready/M8_checks.txt) merged with no conflict and gave a4's own tree. *Decided by the loop (flagged): one merge of a4, not five.*
  - **Trial rebase** (branch `scratch/rebase-trial-2026-12-19`, kept, tip ba5b6e35): replaying the stack onto
    origin/main replays 645 commits (644 on the kept branch; why one dropped out was not looked into) and flattens the 18 merges; it stopped **11 times on conflicts**, all in older V1.3
    and V1.4 files (scripts/test-app.sh, app/dist/pitch-caller.html, engine data files, docs/TABLES_v13.md, engine.py,
    tests_v13_tables.py, data_tables/build_v13refit.py, app/index.src.html, app/watch.js, the watch files), none in
    analytics files. Resolved automatically it ended **11 files different from a4** (among them the data_tables/*_v13refit.json
    files deleted, watch files, app/dist/pitch-caller.html, app/index.src.html, data_tables/build_v12.py). Log: merge_ready/M0_rebase_log.txt (stops and the "11 files changed" line); the file list and the 18 merges from the kept branch (`git diff --stat c1befcbc ba5b6e35`, `git rev-list --count --merges origin/main..c1befcbc`). **The merge is
    cleaner; don't rebase.**
- Other local branches: every other branch is already contained in the stack except five, none needed: the old
  review/merge-stack, -2, -3 and -4 throwaways (their extra commits are trial merges: `git cherry` finds no patch of their own, though -3 and -4 carry merge
  resolutions), and feat/v13-hs-hanger-cv (stopped work; it shares no analytics file, 5 files with the whole stack).
- origin has a0 to a2, an **older a3 (b12fb21a, 16 commits behind the local a3)** and **no a4**. Merging needs a4 pushed
  first (section 10).

## 2. Migrations

The stack adds three, after main's 21 and the V1.4 app's two (20261211000000_v14_app, 20261212000000_v14_strike_confirm):

| Order | File | What it adds | Needs |
|---|---|---|---|
| 1 | 20261217000000_pitch_versions.sql | table pitch_versions (version marks, suggestions), its functions and triggers | main's upload and team functions (pc_upload_ok, pc_coach_teams, pc_my_links, pc_minor_unconsented) |
| 2 | 20261217010000_projected.sql | table projections (the estimates' cache), column programs.projected_players (boolean, default false, not null), the switch function | main's team functions (pc_can_manage, pc_coach_teams, pc_minor_unconsented, pc_my_links); its place after 1 is by timestamp, not a dependency |
| 3 | 20261219000000_perceived_shape.sql | tables perceived_shapes and perceived_slots (shapes and arm slot in words), their functions | 2 (pc_projection_ok), main's upload and team functions (pc_upload_ok, pc_coach_teams, pc_my_links, pc_minor_unconsented) and main's v11 functions (pc_shape_ok, pc_migrate_pitch, from 20261115000000_v11_kinds.sql) |

Run (logs merge_ready/M1_*.txt):
- **No collisions** (merge_ready/M8_checks.txt): on every local and remote branch, each of the three timestamps is
  only ever this file name. Whether another branch creates the same objects under another name was checked by reading
  the branches' migration lists in M1, not saved to a log.
- **Fresh apply**: a local database reset to main's 21 migrations, then the V1.4 two and these three: every one exited 0
  (only "skipping" notices). M1_fresh_apply.txt.
- **Access rules** (M1_rls_check.txt): all four tables have row security on, with one read policy for signed-in users;
  writes only through the functions; signed-in users may only read, the service key may do anything, signed-out
  visitors get nothing. 12 security-definer functions (13 since the eleventh set: private.pc_pitch_version_ok, below), each with an empty search_path, plus pc_shape_cards (fixed
  values, no one may call it directly). 9 triggers. **Sequence grant revoked (pre-launch fixes F1, Dec 20, Drew's tenth set ruling 1):**
  Supabase's default grants gave signed-out and signed-in users SELECT, UPDATE and USAGE on the pitch_versions id
  sequence (the only sequence the three migrations create; merge_ready/M8_checks.txt). 20261217000000_pitch_versions.sql
  was amended in place (no sign it was applied anywhere but local Docker) with `revoke all on sequence
  public.pitch_versions_id_seq from public, anon, authenticated`. On a fresh local database the listing
  (v14/analytics/merge/f1_grants.sql) changed by exactly those six rows and nothing else for any role
  (prelaunch/F1/grants_diff.txt, grants_all_roles_diff.txt): anon and PUBLIC now hold nothing on any of the analytics
  objects; signed-in users hold SELECT on the four tables and EXECUTE on the 8 write functions and
  private.pc_projection_ok; no column-level grants (prelaunch/F1/grants_after_v2.txt). **Re-run after the read-rule
  change (eleventh set, ruling 2; prelaunch/R2/):** the only rows added are EXECUTE on the new
  private.pc_pitch_version_ok for signed-in users (and its owner and the service key); no other grant changed for any
  role (grants_diff_vs_F1.txt; the all-roles diff also shows a "count | column" line that comes from the listing query
  added in F1, not from a grant). The undo on a fresh copy as postgres removes all 14 functions and everything else, and
  the re-apply's grants are identical (undo_copy.txt). Marking still works (the functions
  run as the sequence's owner): one full sequence of the e2e and screens suites passed on the amended migration
  (prelaunch/F1C/: job, trigger, dashboard, projected and perceived access, perceived and history interaction, the four
  screens checks, recap unchanged vs main). They ran again, with the repeated runs, at the end of the
  pre-launch fixes (section 8: all passed but two dashboard-access repeats, whose seeds failed).
- **On a copy of a filled database** (M1_copy_apply_undo.txt; the local state was backed up first to
  local_state_before_M1.dump): applying a migration that is already there fails with "already exists" (**they are not re-runnable**); the
  row counts were printed at the start and after the undo, not right after that failed apply. The three undo scripts (section 7) ran newest
  first, each exit 0, left 0 analytics objects, and other row counts were unchanged (pitchers 12, programs 4, events
  3722, uploads 11). Re-applying then exited 0. The schema did **not** match line for line: with owner lines left out, 106 diff lines
  remain; the part the log kept shows grants to postgres that come with the new owner, and the count of grants and
  policies on the four tables went from 38 to 43. The rest of that diff wasn't kept, so a full match isn't shown.
  **Re-run in pre-launch F1 (Dec 20) as postgres** on a throwaway copy owned by postgres like the local database (f1_copy,
  owners kept; prelaunch/F1/undo_copy.txt): the three undo scripts exit 0 and leave 0 tables, sequences, functions, column
  and triggers, the other counts unchanged (pitchers 12, programs 4, events 3722, uploads 11), migrations 26 to 23; the
  re-apply as postgres exits 0 and the listing (anon, authenticated and PUBLIC rows, plus counts for every role) is
  identical to a fresh database's. A first try on a copy owned by supabase_admin failed at the re-apply with "permission
  denied for schema public" (prelaunch/F1/undo_copy_try1_copy_owned_by_supabase_admin.txt), as M1 found. The notes that
  follow are M1's.
  **In M1 the undo and re-apply ran as supabase_admin only**: run as postgres (the role the Supabase CLI uses) on that copy
  they failed with "must be owner of function …" and "permission denied for schema public" (log step 4, marked void). The log puts it down to the copy being
  restored as supabase_admin, which gives postgres no rights on it; the functions were also owned by supabase_admin
  after step 3's re-apply. On a database where the migrations ran as postgres, postgres owns them, but that wasn't run.

## 3. Environment variables, secrets and the daily job

**Nothing new for the site.** The environment variables the site's code (web/app, web/lib) reads are the same on
feat/v14-app (e1b45f0b) and feat/analytics-a4 (c1befcbc) (run: `git grep` for process.env on both). Five new names are
read by tests only (BASE_REF, CRON_SECRET_TEST, PJ_CG, PJ_SG, TEMP, in web/tests). web/vercel.json is unchanged: two daily jobs,
retention at 09:17 UTC and reports at 10:41 UTC.

How the projection job runs (read in web/app/api/reports/run/route.ts, web/app/api/projections/run/route.ts and
web/app/app/_uploads/actions.ts):
- The daily reports job (already on Vercel's schedule), after it answers, calls `SITE_URL/api/projections/run` with
  `Bearer CRON_SECRET`. That builds the estimates for every active or ending HS and travel team, within a 240-second budget (web/lib/projected_store.ts).
- An upload, an upload's edit or deletion, or an accepted proposal calls the same route for that pitcher with the person's own
  sign-in token. The app's own after-sync call to the reports route does it for that team.
- The projection route answers at once (202) and works after the answer; a failure is only written to the server
  log. The reports route builds its reports first, then answers, then calls the projection route.

| If this is missing | What happens (read in the code; only the last row was run) |
|---|---|
| CRON_SECRET | Both daily routes answer 503 "not_configured"; no daily reports and no daily estimates. (Already true today for reports.) |
| SITE_URL | The trigger falls back to the request's own address (reports route: the request URL; uploads: x-forwarded-proto plus the host header). Not run on a real host. |
| SUPABASE_URL / publishable key | The POST calls (uploads, the app's sync) answer 503 "not_configured"; the daily GETs check only CRON_SECRET. |
| SUPABASE_SERVICE_ROLE_KEY | The job (web/lib/projected_store.ts) stops with "not_configured" after the 202 and only logs it; no estimates. The reports job needs it too. |
| The projections table (migration 2 not applied) | Routes still answer 202; the job logs "Could not find the table 'public.projections'" and writes nothing; the card says "Projected couldn't be read just now. Try again in a moment." (run, M4) |

## 4. What goes live: per screen, who sees it, once the code is live and the migrations applied

Read in web/app/app/_dash/dashboard.tsx, web/app/app/_uploads/access.ts, web/lib/fit_notes.ts, web/lib/perceived.ts
and the three migrations; the coach and player columns were also seen on the local site (M4 probe, HS team).

| Screen or card | Coaches on the team | The pitcher (or a parent signed in as him) | Signed out | Off by default? |
|---|---|---|---|---|
| Dashboard page (coach tab on a pitcher; "Dashboard" in the player's menu) | every staff role can open it | his own only | no | no: on for every team once deployed |
| Season numbers, movement, called spots (A1) | yes | his own | no | no |
| Pitch versions card and a pitch's history sheet (A2) | read: yes; mark: a coach with "review uploads" on an active team | read his own; mark his own on an active team (same people who may upload for him) | no | no |
| Projected card (A3) | HS and travel teams only, on an active team | **only if the team switch is on** | no | **yes, for players**: programs.projected_players defaults to off; coaches see it as soon as it's live |
| Projected team switch (settings) | coaches who may manage the roster, HS and travel only | no | no | starts at "Coaches only" |
| Shapes in words card and a pitch sheet's "How it moves, in words" (A4) | read: yes; save: a coach with "review uploads", active team | read; save his own on an active team | no | no (empty until someone picks) |
| Fit notes, "Pairings and arm slot" (A4) | HS and travel, active team | **only with the same team switch on** | no | **yes, for players** |
| Public recap link and PDF | unchanged | unchanged | the link's recap byte for byte the same as main's (section 8); both PDFs (the link's and a player's outing) the same as origin/main's and the V1.4 app's apart from their creation and modification dates, with the PDFs' compressed parts opened and the byte-position table left out; text identical (pre-launch F4, section 8) | n/a |

Never for a held minor (no consent) or a child a parent deleted: their rows are removed and nothing can be written.
The perceived and projected access suites check this, and **for pitch versions web/tests/pitch_versions_access_e2e.mjs
does (pre-launch F3, re-run on Drew's eleventh set): 50 of 50, 3 of 3 alone and 3 of 3 after the other suites, each from
a fresh seed** (prelaunch/R1P/, and again in both final runs, prelaunch/FINAL/P_*.txt and prelaunch/FINAL2/P_*.txt). After a parent's deletion
(pc_delete_minor), a hold (pc_mark_minor) and a withdrawn consent, his marks are removed, reading gives nothing and
marking is refused for his own account, his coach and an outside coach, and nothing else in the database changes; after
the deletion and while he's held, a row that gets there anyway (written straight into the database) **is not readable by
his coach** (that check isn't made for the withdrawal case). A healthy pitcher's marks
stay readable by his own account and his coach (an outside coach is refused), and a soft-deleted pitcher's are hidden
while still stored. The fix (eleventh set, ruling 0): the read rule now also requires
private.pc_pitch_version_ok (the same check as pc_projection_ok: his record present and not soft-deleted, not deleted
at a parent's request, not an unconsented minor), amended in place in 20261217000000_pitch_versions.sql. main's
uploads, upload_pitches, proposals and grade_history have the same gap and were **not** changed; ledger entry
v14/analytics/merge/LEDGER_ENTRY_main_read_gap_2026-12-20.md (with a TEST DATA reproduction; it also names a visible
effect today: the coach's Roster badge counts a removed pitcher's pending proposals). Drew's twelfth set, ruling 8: not
changed in this release. **A coach's team export** (pc_export_rows, run with the service key outside every read rule;
checked on TEST DATA, nothing changed, prelaunch/R8/export_check.txt) **includes a soft-deleted pitcher's** uploads,
upload_pitches, grade history and every document row naming him (events, check-ins, sessions, packs, readings,
learned; his record is left out), and, for a child a parent deleted, rows that land after the deletion; for a held
minor it leaves out every row naming him at the top level, but (read in the code, not run) his real id still goes out
inside games' staffIds and packs' staff entries, which the hold doesn't change to his stand-in; proposals are never
exported. Written into the ledger entry, for Drew.

## 5. An off switch

**There isn't one for the dashboard.** Once deployed, every team's coaches see the Dashboard tab. **Drew's go (eleventh
set, ruling 6): no code off switch; promoting the previous deployment is the off switch, on the plan's conditions
(sections 6 and 7).**
- What exists: the Projected and fit notes cards are off for players by default (the team switch). Taking a migration
  away (section 7) makes its card say "aren't switched on for this team yet" or "couldn't be read just now" without
  breaking the page (run, M4), but that deletes the data in it.
- **The smallest way to add one (not built):** an environment variable read like NEXT_PUBLIC_PITCHIQ_D2 in
  web/lib/levels.ts (for example `NEXT_PUBLIC_PITCHIQ_DASHBOARD === "1"`), checked in four places: the coach tab
  (web/app/app/_uploads/panels.tsx:29, the tabs list), the player's menu (web/lib/nav.ts:45), and the two dashboard page.tsx files
  (show "not found" when off). nav.ts is one of A0's fenced files and panels.tsx is reached from a fenced page; the
  import test (web/lib/dash_fetch.test.ts, lines 19 and 64) stops fenced files from reaching the analytics modules by
  name (dash_now, dash_fetch, dash_server, dash_history, projected*, perceived*, fit_notes and others). So the flag must
  live in a file without one of those names that imports none of those modules (levels.ts, where the D2 flag is, fits).

## 6. Deploy order (from M4: code ahead of the schema, and old code on the new schema)

**Migrations first, then the code.** Both directions were run, and neither breaks a page:
- **New code, schema behind** (M4, four states: no analytics migrations, only 1, only 1 and 2, all three; logs
  merge_ready/M4/): every page loaded for the coach, the player and signed out (public link and PDF, HTTP 200). (The first probe
  with all three migrations misread the PDF, which downloads instead of opening, and then failed to write its file; it
  was fixed and rerun: probe_all_three_rerun_console.txt. The other states' probes couldn't write their --out
  files either (a path slip); their console files are the record. The coach "reports" address answers 404 in every state: it
  has no page of its own.) With a
  table missing, its card says so: "Projected couldn't be read just now. Try again in a moment.", "Shapes in words
  aren't switched on for this team yet.", "Marking isn't switched on for this team yet."; there's no save button on the
  words card; with no analytics migrations (the only state this was run in) the team switch's save is refused: the page went
  to `?error=projected` (M4_switch.log; with all three in
  place the same press went to `?ok=projected_off`). The message for that code is "That couldn't be saved. Try again in
  a moment." (web/app/app/t/[team]/ui.tsx:23); the probe didn't read it off the page. (The earlier detail runs
  didn't wait for that redirect and recorded /settings with no result; M4_switch.log is the run that did.) The server log's only errors were the projection job's "Could not find the table
  'public.projections'" (14 lines across the runs). Fit notes still show (built from the pitcher record).
- **Old code, new schema** (the rollback case; M4_oldcode.log): feat/v14-app built in the scratch worktree and served
  against a database with all three migrations. Its own upload test passed **33 of 33** (database reset with the
  analytics migrations in place; their triggers act only on a hold, a parent's deletion or a withdrawn consent,
  which that test doesn't do, so they weren't exercised), every page it has loaded (the dashboard and
  the job route answer 404: that code doesn't have them), the daily reports route answered 200, no server errors.

So migrations first leaves no window where a card says "couldn't be read", and an old deployment keeps working while
they're in.

## 7. Rollback

- **Code**: promote the previous Vercel deployment. Safe with the migrations left in (section 6, run).
- **Schema** (only if the tables must go; **deletes every mark, estimate and word pick**): the undo scripts in
  v14/analytics/merge/, newest first: undo_20261219000000_perceived_shape.sql, undo_20261217010000_projected.sql,
  undo_20261217000000_pitch_versions.sql. Each drops its triggers, functions and tables (projected also the
  programs.projected_players column) and removes its schema_migrations row, in one transaction. Run on a local copy
  (section 2), not on any hosted database. *Decided by the loop (flagged): they live outside supabase/migrations so
  `supabase db push` never runs them.*

## 8. Tests at the merge point

**The merge point is green** (Drew's twelfth set, Dec 20; every run of the final fresh set passed, prelaunch/FINAL2/,
one file per run, totals in FINAL2_totals.txt, every step and suite exit 0): build exit 0, web unit tests 225 of 225,
type check clean, guard 0 failures, engine test passed, fence plants (A3's, and A4's 11) and the import test 7 of 7,
wording plants, cards; one full sequence on one fresh seed (plus the Projected seed for its screens; the A4 and A4f screens lay their own data): job 36, trigger 32, dashboard access 67, projected access
28, perceived access 90, pitch versions 50, perceived interaction 98, history interaction 41, screens A4, dashboard,
history, projected 78 and A4f all exit 0, public recap unchanged vs origin/main; repeats, each from a fresh seed:
perceived access 90 ×3 alone and ×3 after the job, trigger 32 ×3 alone and ×3 after the job, dashboard access 67 ×3,
projected access 28 ×3 after the job, pitch versions 50 ×3 alone and ×3 in suite order (job, trigger, dashboard,
projected and perceived access passing each time). Engine and bundle unchanged at the start and end. All 26 seeds exit
0; in one (D_seed_da_alone_2, the same repeat that failed in the eleventh set) the API answered "not in the schema
cache" to pc_create_org after the wait, and the seed's new retry (ruling 7, below) got through after 29 retries, 15.2 s.
The rest of this section is the history behind it.

**Before the twelfth set the merge point was not called green** (the eleventh set's final runs, below). Before that it was green only after M3b. As the branches were (feat/analytics-a4 at 0952dc0e), the perceived
access suite failed on every fresh seed and the trigger suite failed alone; M3b changed only the test setup (Drew's ninth set, item 6; commits d54f90be and 1af1bf51,
OPEN_MINORS 65), and after it every run passed until the final runs. **Pre-launch final runs (Dec 20, after the eleventh set;
prelaunch/FINAL/, one file per run, totals in FINAL_totals.txt): every suite passed except two dashboard-access repeats,
whose seeds failed (test setup, not the app):** build exit 0, web unit tests 225 of 225, type check clean, guard 0
failures, engine test passed, fence plants (A3 and A4's 11) and the import test 7 of 7, wording plants, cards; one full
sequence: job 36, trigger 32, dashboard access 67, projected access 28, perceived access 90, pitch versions 50,
perceived interaction 98, history interaction 41, screens A4 69, projected 78, A4f 18, dashboard and history exit 0,
recap unchanged vs main; repeats from a fresh seed each: perceived access 90 ×3 alone and ×3 after the job, trigger
32 ×3 alone and ×3 after the job, projected access 28 ×3, pitch versions 50 ×3 alone and ×3 in suite order (with job,
trigger, dashboard, projected and perceived access passing each time); **dashboard access alone 67 of 67 once, then
two seed failures** (D_seed_da_alone_2 and 3, exit 1): each printed "schema cache ready: 8 functions found after 1
try" (361 and 367 ms after the wait started, right after the reset), then the API answered "Could not find the function public.pc_create_org(level,
name) in the schema cache" to its first call, so nothing was seeded and the suite crashed reading it. F2's wait (it
checks the API's list of functions) was satisfied while the API still refused the call; probably the list was answered
before the API reloaded after the reset, not proven. Not changed then (rule A): section 12, question 7, answered by the
twelfth set's ruling 7 (below).

| Suite (local, TEST DATA, fresh seed each run) | Before M3b (folder M3) | After M3b (folder M3b) |
|---|---|---|
| perceived access, alone, 3 runs | 87 of 88, 87 of 88, 87 of 88 (Sim Pitcher 52's seeded upload) | 90 of 90 ×3 |
| perceived access, after the projection job's test, 3 runs | 86 of 88 ×3 (Sim Pitcher 40's and 52's cache rows) | 90 of 90 ×3 |
| projection trigger, alone, 3 runs | 31 of 32 ×3 (no cache row before the job ever ran: minor 56) | 32 of 32 ×3 |
| projection trigger, after the job's test, 3 runs | 32 of 32 ×3 | 32 of 32 ×3 |
| dashboard access, alone, 3 runs | 67 of 67, **crash** (its seed had failed; see below), 67 of 67 | 67 of 67 ×3 |
| projected access, after the job's test, 3 runs | 28 of 28 ×3 | 28 of 28 ×3 |

(Perceived access has two more checks than before: the cache row put back, value for value, in its sections 8 and 9;
its section 9 now uses Sim Pitcher 53 instead of 52. The trigger suite gained a setup step, not a check. Dashboard
access and projected access weren't changed.)
Files: `merge_ready/M3/D_*.txt` and `merge_ready/M3b/D_*.txt`, one per run, with totals in `M3_totals.txt` and
`M3b_totals.txt`.

**The dashboard-access crash had a seed failure under it.** Before M3b, dashboard access run 2 crashed (the player
read 0 pitches, then a TypeError; merge_ready/M3/D_dash_access_alone_2.txt). The seed just before it had failed
(D_seed_da_alone_2.txt, exit 1): right after the database reset, the API answered "Could not find the function
public.pc_create_org(level, name) in the schema cache" (it hadn't reloaded yet), so nothing was seeded (no team was created) and the
suite read nothing. A test-setup timing problem in the seed, not the dashboard. **Pre-launch F2 (Dec 20, test setup only, Drew's tenth set ruling 2)
added a wait, but it did not prevent the same error twice in the eleventh set's final runs (above; section 12, question 7, now answered by ruling 7, below):** web/tests/dash_seed.js now waits (web/tests/schema_wait.js) until the
API lists every function it calls, with a 60 s timeout and a message naming what's missing. Shown in prelaunch/F2/: three
reset-then-seed runs (the API was already ready at the first try each time), the API stopped and started mid-wait (ready
after 6 tries, 7.6 s) and the timeout message. Before the final runs every later dashboard seed recorded exit 0 (13 more in M3,
18 in M3b; the 6 seeds in merge_ready/probe/ didn't record an exit code but printed their normal output), and dashboard
access passed in all 10 of its later runs (M3's run 3, 6 in probe/, 3 in M3b). "It hadn't reloaded yet" is read from
the error code (PGRST202, the API's "not in its schema cache"), not shown otherwise.

**Ruling 7 (twelfth set, Dec 20; test setup only, 150719b5):** after the wait, any setup call the seed makes that is
answered "not in the schema cache" (PGRST202; the function didn't run) is tried again every 500 ms, for about 60 s
from that call's first such answer (the limit is checked before each retry, so it can run over by one request), then the seed stops with a message naming the call, the retries and the last answer.
Proof (prelaunch/R7/, totals in R7_totals.txt): 5 reset-and-seeds straight away, all exit 0, and dashboard access 67 of
67 ×3, each from a fresh seed. In those 8 seeds the wait passed at its first try and no PGRST202 came, so the retry
didn't run there; it was exercised separately with the seed's own retry code copied into a scratch probe
(retry_probe.txt: a function that doesn't exist stopped at 60.25 s after 117 retries with the message;
retry_probe_fresh.txt: a throwaway function created in the local test database and called at once got PGRST202, then
answered after 1 retry, 3 of 3; a forced schema reload just before a real call didn't bring PGRST202 back: a normal
answer in 33 ms), and in the final fresh set it caught the real case once (above). The cause is still
not proven; the evidence fits the API answering the function list from its cache of the database before the reset
(the same functions), then briefly refusing calls while it reloaded.

Also run once on one fresh seed (plus the Projected seed for its screens) in the order the runner used, meant to
follow the suites' headers (merge_ready/M3/C_*.txt), before M3b:
perceived access **86 of 88** (the two guards above); the projection job 36 of 36; trigger 32 of 32; dashboard access 67 of 67; projected access 28 of 28; perceived interaction 98 of 98; history
interaction 41 of 41; screens checks: A4 69 of 69, projected 78 of 78, A4f 18 of 18, dashboard and history exit 0. Web
unit tests 225 of 225; type check clean; build exit 0; engine test 88 ok; guard 0 failures.

Public recap and fence (merge_ready/M5/): the public recap built by the merged code is **byte for byte the same** as
origin/main's and feat/analytics-a0's; the import fence catches every planted import (A3's set, and A4's 11) and passes
with none, every file put back byte for byte; the import test passes 7 of 7; the signed-out recap on a phone (link and
PDF, its own seeded season) passed 41 of 41.

Lighthouse (mobile, median of 3, merge_ready/M6/lighthouse.txt): all 13 views ran with every seed laid (dashboard,
history, Projected, A4).

| View | Performance (median) | Accessibility | Layout shift | Largest paint (median) |
|---|---|---|---|---|
| dashboard-full | 87 | 100 | 0.000 | 3.9 s |
| dashboard-outing | 87 | 100 | 0.000 | 3.9 s |
| dashboard-new | 87 | 100 | 0.000 | 3.9 s |
| history-widget | 87 | 100 | 0.000 | 3.9 s |
| history-sheet | 87 | 100 | 0.000 | 3.9 s |
| history-manual | 89 | 100 | 0.000 | 3.8 s |
| history-empty | 89 | 100 | 0.000 | 3.8 s |
| projected-how | 88 | 100 | 0.000 | 3.8 s |
| projected-early | 87 | 100 | 0.000 | 3.9 s |
| projected-few | 87 | 100 | 0.000 | 3.9 s |
| projected-settings | 89 | 100 | 0.000 | 3.7 s |
| a4-shape-sheet | 87 | 100 | 0.000 | 4.0 s |
| a4-shape-only | 89 | 100 | 0.000 | 3.8 s |

Local production build on this machine, so these compare views with each other, not with a hosted site.

**History views re-run (pre-launch, eleventh set ruling 3; prelaunch/R3/lighthouse.txt; mobile, median of 3, the same
seeds):** history-widget 87 (87, 87, 87), history-sheet 88 (88, 86, 88), history-manual 90 (89, 90, 90), history-empty
87 (87, 87, 87); accessibility 100 and layout shift 0.000 on all four; largest paint 3.6 to 4.1 s. All above the 85
floor; against M6's 87, 87, 89, 89: the same, +1, +1, -2.

**PDFs (pre-launch F4, eleventh set ruling 4; prelaunch/F4/):** one seeded season (D3), served by the stack tip, the V1.4
app (C:/dev/pc-merge-trial, e1b45f0b) and origin/main (a scratch worktree C:/dev/pc-main-pdf at 3b795b94), each PDF
fetched twice from each. Raw bytes differ, also between two downloads from one build: pdf-lib puts the creation and
modification dates inside a compressed part of the file. With every object opened and those dates set aside (the file's
table of byte positions left out, which moves with them), both PDFs are **identical** tip vs the V1.4 app and tip vs
origin/main, and the text is identical page by page (compare_vs_v14app.txt, compare_vs_main.txt; each build against
itself gives the same result, compare_self_*.txt). Tip's and the V1.4 app's round-2 outing PDFs are byte-identical. The
known code difference, web/lib/report_data.ts vs origin/main (the D2 averages row, "D2 (D3 averages)", and the pro
averages), is the only difference on the PDF path (code_diff.txt); it doesn't show in a D3 season's PDFs. Tip vs the V1.4
app: no difference on the PDF path.

## 9. Never tested

- **Real PitchIQ-logged games.** Every number on the dashboard was run on simulated games and uploads (TEST DATA).
- **Real Safari on an iPhone and an iPad.** The dashboard, history and Projected screens checks
  ran in Playwright's WebKit at phone and iPad sizes; the A4 screens, A4f screens, perceived interaction and the signed-out
  phone recap ran in Chromium only; Lighthouse ran in
  Chrome's mobile emulation.
- **A hosted database.** Migrations, access rules and undo ran only on local Docker Supabase.
- **The daily job with a real secret on a real host.** Locally the routes answered with a test secret; Vercel's own
  schedule, after() on Vercel, and the call back to SITE_URL were not run.
- Also not run: the merge on main itself, the push of a4, a Vercel preview build.

## 10. Exact commands (written out, NOT run)

This follows docs/RELEASE_v1.6.0.md's route, which is the only route to production: a pull request with green checks,
production deploys held back, then the "Promote migrations to prod" workflow on main, then promoting the built
deployment. The Promote workflow applies migrations from main, so on production the code is merged first but **not
served** until the migrations are in: that keeps section 6's order (migrations live before the new code is).

```
# 0. after docs/RELEASE_v1.6.0.md is done (V1.4 app on main and in production)
git fetch origin
git push origin feat/analytics-a4                 # a4 isn't on origin; the local a3 is 16 ahead of origin's (a4 contains it)

# 1. dev project first (pitch-caller; never pitchiq-prod from a laptop; it has V1.4's two: docs/DEV_PROJECT_v14_2026-12-12.md)
# run in a checkout of feat/analytics-a4 (C:/dev/pc-v14): db push reads that folder's supabase/migrations.
# This PC has no Supabase CLI login, so use the connection string, as docs/DEV_PROJECT_v14_2026-12-12.md does:
cd C:/dev/pc-v14
npx -y supabase@2.122.1 db push --db-url "<dev pitch-caller connection string>" --dry-run
                                                  # must list exactly the three files in section 2 (dev already has
                                                  # V1.4's two; if it lists more, or a history mismatch, stop)
npx -y supabase@2.122.1 db push --db-url "<dev pitch-caller connection string>"

# 2. local check of the merge, in a clean worktree from origin's main
git worktree add ../pc-main-merge origin/main
cd ../pc-main-merge && git switch -c merge-analytics-check
git -c user.name="<your name>" -c user.email="<your email>" merge --no-ff feat/analytics-a4 -m "Merge analytics A0 to A4 (dashboard, pitch versions, Projected, shapes in words)"
npm --prefix web ci && npm --prefix web run build && npm --prefix web test
# (this branch is for the check only; it isn't pushed. This PC has no git name set (release doc 2.4), hence the -c.)

# 3. production, by the release doc's steps:
#    a. back up pitchiq-prod (the pg_dump step in RELEASE_v1.6.0.md 3.1, with a new file name so the 1.6.0 backup
#       isn't overwritten)
#    b. Vercel: turn OFF "Auto-assign Custom Production Domains" (its 3.4)
#    c. GitHub: pull request feat/analytics-a4 -> main; wait for green checks; "Create a merge commit" (its 3.5);
#       CI on main green and the Vercel build of the merge "Ready" (its 3.7)
#    d. Actions, "Promote migrations to prod" on main: dry run first (must list exactly the three files); check no game
#       is live (its 4.2); then apply (its section 4); then Supabase Advisors: no new security errors
#    e. Vercel: promote the deployment built from that merge; turn auto-assign back ON (its section 5)

# 4. after: the daily jobs keep their schedule (web/vercel.json unchanged); check the next 10:41 UTC run's log for
#    "projections failed" (the job's own line; the one M4 produced), "projection input failed", "projection write
#    failed", "projection delete failed", "projections trigger refused", "projections trigger failed",
#    "projections run failed" or "projections cron: out of time"
# if you stop partway (the release doc's "If you stop partway through section 3"):
#    - before the merge (3a, 3b): just turn auto-assign back on;
#    - after the merge, before Promote applies (3c, 3d's dry run): revert the pull request, and only after the revert
#      is merged turn auto-assign back on;
#    - once Promote has applied the migrations (3d) or during 3e: DON'T revert (production has them, and the next
#      Promote would stop on a history mismatch); leave auto-assign off and ask Claude

# rollback: Vercel Instant Rollback to the previous deployment; the schema can stay (section 7). After a rollback,
#    Vercel may stop putting later pushes to main live by themselves until it's undone (release doc, "If it goes wrong")
```

## 11. Decided by the loop (flagged: not covered by Drew's rulings when decided; items 1, 2 and 7 are now Drew's go, eleventh set ruling 6)

1. The card heading replacing "In his words": **"Shapes in words"**, subtitle "What his pitches do and his arm slot, as
   he or a coach picked them." (his own screen: "…as you or your coach picked them."); the sheet's part "How it moves,
   in words". It also sits over the arm slot, which isn't a shape (OPEN_MINORS 64).
2. The clear button's words: "Clear your pick" / "Clear his pick" for the player's pick, "Clear your coach’s pick" /
   "Clear the coach’s pick" for a coach's. The arm slot's button stays "Clear the arm slot" (it names no one).
3. "The A4 order" for the repeat runs: a fresh seed, then the projection job's test, then the suite. projected access
   always runs after the job's test (its header says it needs the job's rows).
4. The undo scripts are kept in v14/analytics/merge/, outside supabase/migrations.
5. The unknown-tag write-up is its own file (v14/analytics/merge/LEDGER_ENTRY_unknown_tag_2026-12-19.md), for the v14
   ledger to take as is.
6. M4's starting point: feat/analytics-a4's code against the V1.4 schema (main's 21 migrations plus the V1.4 two), with
   0, 1, 2 and 3 of the analytics migrations. Code against main's schema alone (without V1.4's two) was not run: the
   analytics code is never meant to run without the V1.4 app.
7. Release the V1.4 app first, then merge the analytics as a second step, by one `--no-ff` merge of feat/analytics-a4.
8. (Eleventh set) The read check for pitch_versions is its own function, private.pc_pitch_version_ok, a copy of
   pc_projection_ok's body: that function is created in the next migration, and the check can't be written into the rule
   itself (the rule runs as the signed-in user, who can't read the purged and minors tables). It adds one function and
   its grant.
9. (Eleventh set) F4 compared the tip with origin/main through a third scratch worktree, C:/dev/pc-main-pdf (detached at
   3b795b94, node_modules copied from pc-merge-trial, same lock file); kept, not needed after this.
10. (Eleventh set) F4's comparison opens the PDF's compressed parts to set the dates aside, and leaves out the file's
   table of byte positions (section 8).
11. (Twelfth set) Ruling 7 took the retry, not a harmless first call: the 60 s limit is per call (from its first
   PGRST202), the earlier wait is kept, and the retry was also exercised by a scratch probe outside the repo
   (prelaunch/R7/r7_retry_probe*.js), one of which made and dropped throwaway functions in the local test database.
12. (Twelfth set) Ruling 8's check writes its rows straight into the database (as the ledger's reproduction does) and
   reads the export by calling pc_export_rows as the database owner; the player's own export was read in the code, not
   run (ledger entry).

## 12. Open questions for Drew, in order of what they block

0. The pitch-versions read rule: **answered** (eleventh set, ruling 0): the broad check, pitch_versions only, amended in
   place; main's four tables not changed, ledger entry written (section 4).
1. The plan's order: **answered, go as a plan** (eleventh set, ruling 6): V1.4 first, then the analytics. **No release
   without a separate go from Drew.**
2. An off switch: **answered, no code switch** (eleventh set, ruling 6): promoting the previous deployment is the off
   switch, on the plan's conditions (sections 6 and 7).
3. "Shapes in words" and the clear-button wording: **answered, keep** (eleventh set, ruling 6).
4. The seed's timing after a reset: ruled (tenth set, ruling 2), settled as a question by ruling 6 of the eleventh set
   (Drew's words: "settled by rulings 2 and 0"); the wait was added in pre-launch F2, but two seeds still failed in the
   final runs (section 8; question 7, now answered).
5. The leftover sequence grant: ruled (tenth set, ruling 1) and revoked in pre-launch F1 (section 2).
6. The unknown-tag risk at college levels: **answered, its own job** (eleventh set, ruling 6; ledger entry
   v14/analytics/merge/LEDGER_ENTRY_unknown_tag_2026-12-19.md).
7. The seed's wait let two seeds through too early: **answered** (twelfth set, ruling 7): the seed retries any setup
   call answered "not in the schema cache", 60 s limit, clear message; proven (section 8, prelaunch/R7/ and FINAL2/).
8. main's four tables (uploads, upload_pitches, proposals, grade_history): **answered for this release** (twelfth set,
   ruling 8): not changed; the ledger entry stays with Drew. The export was checked on TEST DATA and the finding written
   into the ledger entry (section 4): a coach's team export includes a soft-deleted pitcher's rows and late rows of a
   child a parent deleted; a held minor's rows are left out except his id inside games and packs (from the code). Whether to change the read rules or the export is Drew's, later.
