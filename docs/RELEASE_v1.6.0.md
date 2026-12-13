# PitchIQ 1.6.0 (engine 1.4.0): release checklist

**For Drew to run, in order. Claude did none of it:** nothing merged to main, no production migration, no Vercel
change or promote, no tag. What's in the release: docs/CHANGELOG_v1.6.0.md. Production today is `main`: app 1.4.0,
engine 1.2.3. The V1.3 releases (1.5.0 to 1.5.5) never shipped, so they go out with this one too (changelog, "Also in
this release").

## 1. Bring main's watch commits into the branch (needs your decision first)

Main has two commits this branch doesn't (Nov 30, `41281566` and `3b795b94`):
- the watch button replays the last call;
- pairing-only is the default message security, with a pairing setting;
- the watch shows the pitch's name through fixed pitch codes.

H5 built the name and the replay another way: the type travels in the sign byte, so the coach's own signs stay, and
the spot comes in words. A trial merge (never committed) conflicts in app/index.src.html (11 lines), app/watch.js,
watch/bangle/pitchiq.app.js, its test and README, and app/dist.

- Decide. Claude's suggestion: keep H5's way of sending the name and the replay, and keep main's pairing-only default
  and pairing setting, which H5 doesn't touch. Main's new tests for the fixed-code name (app/watch_e2e.js,
  watch/bangle/test.js in `3b795b94`) then get rewritten for H5's format, not dropped.
- Then ask Claude to merge `main` into `feat/v14-app` that way, rebuild, and run every watch test and the full checks.
  The rest assumes that merge is done and green.

## 2. Before the release day

1. The branch's full checks are green on its last commit (app, SQL, web, guard, engine test, frozen hashes:
   engine `db308edf…`, bundle `09a3ab6a…`).
2. Your iPad checklist is done, cleanup included: docs/IPAD_CHECKLIST_v14_2026-12-12.md.
3. Tell coaches before the release:
   - High school and travel: the first game after the update needs each pitcher's strike grades confirmed once (Roster,
     Confirm). A game can't start until then.
   - Teams at a college or pro level get "turned off" instead of calls. Check which those are in production first.
   - Watch users: don't use the watch from the release until its app is re-uploaded (step 6). An old watch app drops
     calls that carry a pitch type.
4. Vercel, production environment variables: no new one is needed. Leave `NEXT_PUBLIC_PITCHIQ_D2` off (college is
   turned off in the app anyway).
5. Hold production deploys back until the migrations are in: Vercel, Settings, Environments, Production, turn **off**
   "Auto-assign Custom Production Domains". The merge then builds a production deployment but doesn't serve it until
   you promote it (step 5).
6. If you want it, turn on branch protection for `main` on GitHub (the V1.3 audit asked for it).

## 3. Merge to main (pick a quiet day, no games)

1. `git checkout main && git pull`, then `git merge --no-ff feat/v14-app`. Don't squash: the job commits are the record.
2. Rebuild the game app rather than trusting the text merge: `cd app && python build.py`. Commit `app/dist` only if it
   changed. Then `git push origin main`.
3. CI on main must pass (Actions, CI, every job green) before the migrations. If it fails, stop: with auto-assign off
   nothing has changed for anyone.

## 4. Production database: the Promote workflow (the repo's only route to production)

Three migrations are pending:

| Migration | What it does | Lock |
|---|---|---|
| `20261112120100_v09_intent.sql` | Three read-only stored columns on `events` (intent labels from each event's doc) | **Rewrites `events`**, with an exclusive lock for as long as that takes: no game may be syncing |
| `20261211000000_v14_app.sql` | Grades, the V1.4 log columns (plain nullable, filled by a trigger from now on), opponent eye, grade history | Milliseconds (no rewrite) |
| `20261212000000_v14_strike_confirm.sql` | HP2: a player can't confirm his own strike grade (a trigger on pitchers) | Milliseconds |

v09_intent is dated before production's last applied migration, so the CLI applies it only with `--include-all`, which
the workflow doesn't pass today. **Before this step, apply `scripts/release/promote_include_all_dry_run.patch` to
`.github/workflows/promote.yml` on main** (`git apply` it and push, or make the same edit on GitHub). It adds two
options, both off by default: include_all, and dry_run_only (lists what would be applied, applies nothing). Claude
couldn't push it: its GitHub access may not change workflow files.

1. Actions, "Promote migrations to prod", Run workflow on `main`: type `PROMOTE`, tick **include_all** and
   **dry_run_only**, approve on the production environment. The run's summary lists what would be applied: it must be
   exactly the three above. If it lists anything else, or stops on a history mismatch, stop and ask Claude (dev needed
   a history repair: the DBFIX section of docs/DEV_PROJECT_v14_2026-12-12.md).
2. Run it again with **include_all** ticked and **dry_run_only** not ticked. It applies the three, checks nothing is
   left, and checks row-level security on every public table: both must pass.
3. Supabase, pitchiq-prod, Advisors: no new security errors.

## 5. Vercel

1. Promote the production deployment built from the merge commit (Vercel, Deployments, that deployment, Promote). Then
   turn "Auto-assign Custom Production Domains" back on.
2. Open `<production>/app/game/config.json`: it shows `csjgwpgqxaywgspxakfs`.
3. Every iPad (and laptop used for games), after its current game: open the game app and check the line under Game on
   the setup screen. The new app reads `PitchIQ 1.6.0 · engine 1.4.0` on a high school team. If it still reads
   `PitchIQ 1.4.0 · engine 1.2.3`, close and reopen it again: the new version installs in the background and never
   takes over during a game, so it can take two reopens.

## 6. Re-upload the watch app (before any game with a watch)

H5 changed the message format. Upload the new `watch/bangle/pitchiq.app.js` to every Bangle.js the same way as before
(watch/bangle/README.md), and pair again if asked. Then on a laptop in Chrome, accept one call: the watch shows the
pitch type and the spot in words.

## 7. Leaked-password protection

Supabase, pitchiq-prod, Authentication, Attack Protection (or Providers, Email): turn on leaked-password protection
(the dev project's advisor flagged it off there; check production the same way). It needs a plan that offers it.

## 8. Tag

Tag the merge commit on main `v1.6.0` and push the tag.

## 9. After

Watch the first real high school game's reports in the portal (Game Day, Played, Reports): the lines match the
scorebook, and the coach's own pitches show under Overrides and style.

## If it goes wrong

- **Portal or game app:** Vercel, Deployments, the previous production deployment (built from main before the merge),
  Promote (Instant Rollback). Then point coaches back to the old app: an iPad that already loaded 1.6.0 keeps it until
  it's reopened.
- **The database stays as it is.** The three migrations only add columns, a trigger and functions. None has a down
  script, and a rollback doesn't need one.
- **Not checked:** the old 1.4.0 app reading pitcher and pitch records that 1.6.0 wrote (the new fields are extra keys
  in the same records, which the old app should carry along, but no test ran it). After a rollback, look at one team's
  Roster and its last game on an iPad before the next game.
- **The watch:** not checked how the rolled-back game app and the new watch app work together. After a rollback,
  re-upload the watch app from `main` as it was before the merge.
