# PitchIQ 1.6.0 (engine 1.4.0): release checklist

**For Drew to run, in order. Claude did none of it:** nothing merged to main, no production migration, no Vercel
change or promote, no tag. What's in the release: docs/CHANGELOG_v1.6.0.md.

## 1. Bring main's watch commits into the branch (needs your decision first)

Main has two commits this branch doesn't (Nov 30, `41281566` and `3b795b94`): the watch button replays the last call,
pairing-only is the default message security (with a pairing setting), and the watch shows the pitch's name through
fixed pitch codes. H5 built the same two features another way (the type travels in the sign byte, so the coach's own
signs stay). A trial merge conflicts in app/index.src.html, app/watch.js, watch/bangle/pitchiq.app.js, its test and
README, and app/dist. Nothing was merged.

- Decide: keep H5's way of sending the pitch name (Claude's suggestion: it keeps the coach's signs and adds the spot in
  words), and keep main's pairing-only default and pairing setting, which H5 doesn't touch.
- Then ask Claude to merge `main` into `feat/v14-app` that way, rebuild, and run every watch test and the full checks.
  Steps 2 to 9 assume that merge is done and green.

## 2. Before anything goes to production

1. The branch's full checks are green on its last commit (app, SQL, web, guard, engine test, frozen hashes:
   engine `db308edf…`, bundle `09a3ab6a…`).
2. Your iPad checklist is done: docs/IPAD_CHECKLIST_v14_2026-12-12.md (including its cleanup section).
3. In production, see which teams are at a college or pro level: they'll get "turned off" instead of calls. Tell those
   coaches first. And tell every high school and travel coach that the first game after the update needs each pitcher's
   strike grades confirmed once (Roster, Confirm), before the first pitch.

## 3. Production database (pitchiq-prod), three migrations, in a quiet hour

1. `supabase migration list` against production: note the last applied version.
2. `supabase db push --include-all --dry-run` against production. It must list exactly these three, and nothing else:
   - `20261112120100_v09_intent.sql` (three read-only columns on events; older than the last applied version, hence
     `--include-all`)
   - `20261211000000_v14_app.sql` (grades, the log fields, opponent eye)
   - `20261212000000_v14_strike_confirm.sql` (HP2: a player can't confirm his own strike grade)
   If it lists anything else or stops on a history mismatch, stop and ask Claude (dev needed a history repair: the
   DBFIX section of docs/DEV_PROJECT_v14_2026-12-12.md).
3. Run it without `--dry-run`. v09_intent and v14_app add stored columns to `events`, which rewrites that table and
   holds a lock while it does: run it when no game is being called.
4. `supabase migration list` again: the three are applied. Supabase, pitchiq-prod, Advisors: no new security errors.

## 4. Leaked-password protection

Supabase, pitchiq-prod, Authentication, Attack Protection (or Providers, Email): turn on leaked-password protection
(the dev project's advisor flagged it off there; check production the same way). It needs a plan that offers it.

## 5. Merge to main

Merge `feat/v14-app` into `main` (a pull request or a merge commit), after steps 1 and 2. Don't squash: the job
commits are the record.

## 6. Vercel

1. Let the production build from `main` finish. It must be green.
2. Promote it to production (if production doesn't take main's build by itself).
3. Open `<production>/app/game/config.json`: it shows `csjgwpgqxaywgspxakfs`. The setup screen of the installed game
   app reads `PitchIQ 1.6.0 · engine 1.4.0` on a high school team after it updates (close and reopen it once).
4. Remove the `feat/v14-app` Preview variables if the iPad checklist's cleanup hasn't already.

## 7. Re-upload the watch app

H5 changed the message format: an old watch app drops calls that carry a pitch type. Upload the new
`watch/bangle/pitchiq.app.js` to every Bangle.js the same way as before (watch/bangle/README.md), and pair again if
asked. Then on a laptop in Chrome, accept one call: the watch shows the pitch type and the spot in words.

## 8. Tag

Tag the merge commit on main `v1.6.0` and push the tag.

## 9. After

Watch the first real high school game's reports in the portal (Game Day, Played, Reports): lines match the scorebook,
and the coach's calls show under Overrides and style.
