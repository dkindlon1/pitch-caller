# PitchIQ 1.6.0 (engine 1.4.0): release checklist

**For Drew to run, in order. Claude did none of it:** nothing merged to main, no production migration, no Vercel
change or promote, no tag. What's in the release: docs/CHANGELOG_v1.6.0.md. Production today is `main`: app 1.4.0,
engine 1.2.3. The V1.3 releases (1.5.0 to 1.5.5) never shipped, so they go out with this one too (changelog, "Also in
this release").

## 1. Bring main's watch commits into the branch: DONE (Dec 13, on Drew's go of Dec 12)

Main's two Nov 30 watch commits (`41281566`, `3b795b94`) are merged into `feat/v14-app` (merge commit `7ccd9540`), the
way Drew chose:
- kept H5's way of sending the call: the coach's sign, the pitch type in the sign byte, the spot in words, and H5's
  button replay;
- kept main's pairing-only default message security, Setup's order, and the watch's pairing setting (`pitchiq.json`);
- left out main's fixed pitch codes; main's new watch tests were rewritten for H5's format, not dropped.

The page was rebuilt, every watch test and the full checks ran green after the merge (v14/loop/SUMMARY.md, "Job
MERGE"). Main itself is unchanged: the merge reaches it with the pull request in 3.5. Nothing else to do here.

## 2. Before the release day

1. The branch's full checks are green on its last commit (app, SQL, web, guard, engine test, frozen hashes:
   engine `db308edf…`, bundle `09a3ab6a…`).
2. Your iPad checklist is done, cleanup included: docs/IPAD_CHECKLIST_v14_2026-12-12.md.
3. Tell coaches before the release:
   - High school and travel: the first game after the update needs each pitcher's strike grades confirmed once (Roster,
     Confirm). A game can't start until then.
   - High school and travel: the Game screen no longer shows the pitcher's confidence, strike rate, trust line or
     fatigue warnings, just his pitches and his pitch count. Check-ins and what the app learned still show on Roster,
     but no longer change a call.
   - Teams at a college or pro level get "turned off" instead of calls. Find them first in production's SQL editor:
     `select id, name, level, status from public.programs where level is null or level not in ('hs', 'travel') order by level nulls first;`
     This only roughly finds them: each iPad picks its own level on Setup (starting at high school), and a game planned
     on the website carries its own. So also tell every coach who calls college or pro games.
   - Watch users: don't use the watch from the release until its app is re-uploaded (section 6). An old watch app drops
     calls that carry a pitch type.
4. **Main changes go through GitHub's web pages, not pushes from this PC.** Git on this PC signs in to GitHub without
   the "workflow" permission, so GitHub refuses any push that changes a workflow file: the patch in 2.5, and the merge
   itself (the branch adds a job to ci.yml). Don't widen that sign-in: Claude's sessions on this PC use it too. The web
   pages (an edit, a pull request, a release) need neither that permission nor a git name and email on this PC.
   For the local checks (2.5 and 3.6), make a clean folder now, in Git Bash:
   `git -C C:/dev/pitch-caller worktree add C:/dev/pc-release main`. It shares the repo's settings
   (`core.autocrlf false`, so files keep their exact bytes; a fresh Windows clone would change them).
   **(Dec 23, 2026: sections 2.5 and 4 below describe an older Promote workflow. The one on feat/golive-fixes replaces
   it: two runs, dry run then apply. Use docs/RUNBOOK_firebase_2026.md 2.1. The two files 2.5 names are only on
   feat/v14-app now.)**
5. **The Promote workflow change, on GitHub.** The whole new file is `scripts/release/promote.yml` on the branch
   `feat/v14-app` (the change alone is `scripts/release/promote_include_all_dry_run.patch`). On GitHub, open that file
   on `feat/v14-app` and press **Copy raw file** (don't copy it from a terminal: a long file gets cut). Then open
   `.github/workflows/promote.yml` on `main`, Edit, select all, paste, and commit directly to `main` ("Promote workflow:
   include_all and dry_run_only"). It adds two options, both off by default: include_all (apply a pending file dated
   before production's last migration) and dry_run_only (list what would be applied, apply nothing). Doing it now
   means CI runs once for it, before the merge.
   **Then check main's file is exactly right**, in Git Bash, two commands. First `git -C C:/dev/pc-release pull` (it
   prints its own lines; that's fine). Then:
   `git -C C:/dev/pitch-caller show origin/feat/v14-app:scripts/release/promote.yml | diff --strip-trailing-cr - C:/dev/pc-release/.github/workflows/promote.yml`
   It must print nothing. (One exception is fine: the last line shown twice with `\ No newline at end of file`.)
   Anything else means stop: a missing
   line could make the "dry run" in section 4 apply for real, or drop the row-level security check.
6. In production's SQL editor, see which migrations are applied:
   `select version, name from supabase_migrations.schema_migrations where version in ('20261112120000', '20261112120100', '20261119020000', '20261211000000', '20261212000000') order by version;`
   - `20261119020000` (builds 1-4's last) and `20261112120000` (v08_inputs) must both be there. If either is missing,
     stop and ask Claude.
   - If `20261112120100` (v09_intent) is **not** there, three migrations are pending, and section 4 needs include_all.
   - If it **is** there, two are pending (v14_app and v14_strike_confirm): leave include_all off.
   - `20261211000000` and `20261212000000` must not be there yet. If one is, stop and ask Claude.
   Nobody has checked this yet.
7. Vercel, production environment variables: no new one is needed. Leave `NEXT_PUBLIC_PITCHIQ_D2` off (college is
   turned off in the app anyway).
8. If you want it, turn on branch protection for `main` on GitHub (the V1.3 audit asked for it), but leave yourself able
   to bypass it, or turn it on after the release: 2.5 commits to main directly and 3.5 merges a pull request.

## 3. Release day: back up, check no game is live, merge

1. **Back up pitchiq-prod.** pitchiq-prod is on the free plan, which may have no backup in the dashboard to restore
   (check Supabase, pitchiq-prod, Database, Backups). Make your own copy with Docker (installed on this PC): copy the
   **session pooler** connection string from Supabase, pitchiq-prod, Connect (replace `[YOUR-PASSWORD]`, brackets included, with the database password), then
   in Git Bash, first `set +o history` (so the password isn't saved in Git Bash's history), then: `MSYS_NO_PATHCONV=1 docker run --rm -v C:/dev:/out postgres:17 pg_dump "<that connection string>" -Fc -f /out/pitchiq-prod-before-1.6.0.dump`
   (`MSYS_NO_PATHCONV=1` stops Git Bash from rewriting `/out/...`). If the password has `%`, `@`, `#`, `/`, `:`, `$`, `!` or a backtick in it,
   write those as `%25`, `%40`, `%23`, `%2F`, `%3A`, `%24`, `%21`, `%60` in the string. The Connect page doesn't show the password: if you reset it
   to get one, also update the `SUPABASE_PROD_DB_URL` secret on GitHub's production environment, or section 4 fails.
   The command must print no error, and the file must list its contents:
   `MSYS_NO_PATHCONV=1 docker run --rm -v C:/dev:/out postgres:17 pg_restore -l /out/pitchiq-prod-before-1.6.0.dump`
   (a long list including `public` tables such as `events`). Afterwards type `set -o history`. If pg_dump stops with
   "permission denied" on a schema, or you can't make it, stop and ask Claude. Keep that file private (it is the whole production database) and delete it once 1.6.0 has run fine for a while. Write down the time.
2. **No game being called.** Ask the coaches: most games don't reach the server until they end. In the SQL editor,
   `select program_id, id, doc->>'status', doc->>'date' from public.games where deleted_at is null and doc->>'status' in ('live', 'suspended');`
   shows only games started from a website plan, or paused. It should return nothing from today (an old row from a
   game never ended doesn't matter, but check its date). Ideally a weekday morning with no games scheduled.
3. **How big the events table is, and the room for v09_intent's rewrite:**
   `select pg_size_pretty(pg_total_relation_size('public.events')) as events, pg_size_pretty(pg_database_size(current_database())) as database;`
   v09_intent is three changes in one go, so `events` is rewritten three times and the old copies are freed only at
   the end: the database needs about three times the events size free on top of what it uses, within the plan's
   limit (the free plan allows 500 MB). If it doesn't fit, stop and ask Claude. The lock lasts longer the bigger the
   table: builds 1-4's events change took milliseconds on a 1 GB copy, but it didn't rewrite the table.
4. Hold production deploys back until the migrations are in: Vercel, Settings, Environments, Production, turn **off**
   "Auto-assign Custom Production Domains". The merge then builds a production deployment but doesn't serve it until
   you promote it (section 5).
5. **Merge, on GitHub:** a pull request from `feat/v14-app` into `main` ("PitchIQ 1.6.0 (engine 1.4.0)"). Wait for
   its checks to go green (the same jobs as 3.7), then merge it with **Create a merge commit** (not squash, not rebase: the job commits are the record).
6. **Check the built page**, in Git Bash: `cd C:/dev/pc-release && git pull && cd app && python -X utf8 build.py && cd .. && git status`.
   It must say nothing changed: the branch's built page already matches (without `-X utf8`, Windows Python can't read
   the files). If app/dist changed, stop and ask Claude (see "If you stop" below: main now has the merge).
7. CI on main must pass: "Supabase sync and security (Postgres 17)", "Engine, parity, build and app checks", "Web app
   (public site)" and "Web shell, offline game and coach portal on a real local Supabase" (job ids `sql`,
   `engine-and-app`, `web`, `web-shell`) green. "V1.4 scoreboard" is allowed to be red (it's marked continue-on-error;
   V1.3 fails some of its gates on purpose). If a job fails, re-run the failed jobs once; if it fails again, stop: with auto-assign off nothing has changed for
   anyone. Also, in Vercel, Deployments: the build of the merge commit must say **Ready** before section 4. If it
   failed, stop and ask Claude.

**If you stop partway through section 3:**
- Before the merge (3.1 to 3.4): just turn auto-assign back on if you turned it off.
- After the merge: on the merged pull request's page, press **Revert**, which opens a revert pull request; merge it.
  Only after the revert is merged, turn auto-assign back on (turned on while main still has 1.6.0, it would serve
  1.6.0 without its migrations). To try again
  later, don't open the same pull request again (GitHub will say there's nothing to merge, because the branch is
  already in main's history): ask Claude (the usual way is to revert the revert).
- Stopped during section 4 or 5 (waiting for Claude): leave auto-assign off until it's sorted; nothing new is served.
- If section 4 had already run, don't revert the migration files off main: production has them applied, and the next
  Promote would stop on a history mismatch. Ask Claude.

## 4. Production database: the Promote workflow (the repo's only route to production)

| Migration | What it does | Lock |
|---|---|---|
| `20261112120100_v09_intent.sql` (if pending, see 2.6) | Three read-only stored columns on `events` (intent labels from each event's doc) | **Rewrites `events` three times**, with an exclusive lock for as long as that takes: the portal's reads of events and any sync wait |
| `20261211000000_v14_app.sql` | Grade history for the new grades, the V1.4 log columns (plain nullable, filled by a trigger from now on) | Milliseconds (no rewrite) |
| `20261212000000_v14_strike_confirm.sql` | HP2: a player can't confirm his own strike grade (a trigger on pitchers) | Milliseconds |

1. Actions, "Promote migrations to prod", Run workflow on `main`: type `PROMOTE`, tick **dry_run_only** (and
   **include_all** if 2.6 said so), approve on the production environment. The run's summary lists what would be
   applied: it must be exactly what 2.6 said (three or two). If it lists anything else, shows an error, or stops on a
   history mismatch, stop and ask Claude (dev needed a history repair: the DBFIX section of
   docs/DEV_PROJECT_v14_2026-12-12.md).
2. Just before, check again as in 3.2 (ask, and run the query): a game that started since would wait on the lock. Then run the
   workflow again the same way, but with **dry_run_only** not ticked. It applies them, checks nothing is left, and
   checks row-level security on every public table: both must pass. If Apply fails part way, don't do section 5: ask
   Claude. The files before the failing one stay applied; the old portal and app don't use them.
3. Supabase, pitchiq-prod, Advisors: no new security errors.

## 5. Vercel

1. Promote the production deployment built from the last push to main (Vercel, Deployments, that deployment,
   Promote). Then turn "Auto-assign Custom Production Domains" back on.
2. Open `<production>/app/game/config.json`: it shows `csjgwpgqxaywgspxakfs`.
3. Every iPad (and laptop used for games), after its current game: open the game app and check the line under Game on
   the setup screen. The new app reads `PitchIQ 1.6.0 · engine 1.4.0`. If it still reads `PitchIQ 1.4.0 · engine
   1.2.3`, close and reopen it again: the new version installs in the background and never takes over during a game,
   so it can take two reopens.

## 6. Re-upload the watch app (before any game with a watch)

H5 changed the message format. Upload the new `C:/dev/pc-release/watch/bangle/pitchiq.app.js` (current after 3.6) to every Bangle.js the same way as before
(watch/bangle/README.md), and pair again if asked. Then on a laptop in Chrome, accept one call: the watch shows the
pitch type and the spot in words.
- A watch from the Nov 30 desk test may still have `pitchiq.json` with `pairing: "none"` (anyone in range can send it a
  call). Re-uploading the app keeps that file. Before a game, in the IDE console with Programmable on, run
  `require("Storage").read("pitchiq.json")`. If it says `"none"`, the watch is for the desk and bullpen only, never a
  game. On your Windows laptop only `"none"` worked on Nov 30 (passkey and justworks both failed: README, "Pairing
  setting"), so keep it for the bullpen; a game with the watch waits until a secure pairing works. For a game, remove
  the file with `require("Storage").erase("pitchiq.json")` (or set `"justworks"`), run `load("pitchiq.app.js")`, then
  turn Programmable off again.
- Message security is pairing-only by default now. A laptop that saved a watch setting under an older build keeps full
  encryption, which is too slow on the Bangle.js 2: in Setup, Watches, Message security, pick **Pairing only**.

## 7. Leaked-password protection

Supabase, pitchiq-prod, Authentication, Attack Protection (or Providers, Email): turn on leaked-password protection
(the dev project's advisor flagged it off there; check production the same way). It needs a paid plan: on the free
plan the switch is locked, so skip this step. Nothing breaks; the advisor's warning stays until the plan changes.

## 8. Tag

On GitHub, Releases, Draft a new release: tag `v1.6.0`, target `main` (it must point at main's latest commit), title
"PitchIQ 1.6.0 (engine 1.4.0)", Publish. Then the release folder can go:
`git -C C:/dev/pitch-caller worktree remove C:/dev/pc-release`.

## 9. After

1. Sign in to the portal as a coach and as a player: the home page, a pitcher's arsenal (the Strike and Confidence
   boxes on a high school team) and a past game's report open without errors.
2. Which devices have the new app, after each device's first game syncs (a V1.4 pitch carries its source):
   `select e.doc->>'deviceId' as device, bool_or(e.v14_source is not null) as new_app, count(*) from public.events e where e.synced_at > now() - interval '1 day' and e.doc->>'type' = 'pitch' group by 1;`
   A device showing `false` is still on the old app: reopen it.
3. Watch the first real high school game's reports (Game Day, Played, Reports): the lines match the scorebook, and the
   coach's own pitches show under Overrides and style.

## If it goes wrong

- **Portal or game app:** Vercel, Deployments, the previous production deployment (built from main before the merge),
  Promote (Instant Rollback). Vercel may then stop putting later pushes to main live by themselves until you undo the
  rollback: check before rolling forward. Then point coaches back to the old app: an iPad that already loaded 1.6.0 keeps it until
  it's reopened.
- **The database stays as it is.** The migrations only add columns, a trigger and functions. None has a down script,
  and a rollback doesn't need one. A restore to the backup in 3.1 is the last resort: it loses everything since.
- **Not checked:** the old 1.4.0 app and the old portal reading and saving pitcher and pitch records that 1.6.0 wrote.
  The new fields are extra keys in the same records. The old app should carry them along, but the old portal's pitch
  form may drop the strike grade and its confirmation when a coach saves a pitcher, and then coaches would confirm
  again after rolling forward. No test ran either. After a rollback, look at one team's Roster and its last game on an
  iPad before the next game.
- **The watch:** not checked how the rolled-back game app and the new watch app work together. After a rollback,
  re-upload the watch app from `main` as it was before the merge:
  `git -C C:/dev/pitch-caller show 3b795b94:watch/bangle/pitchiq.app.js > C:/dev/pitchiq-watch-1.4.0.js` (3b795b94 is
  main before 1.6.0; the 2.5 promote.yml edit doesn't change the watch file).
