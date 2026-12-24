# Go-live: the release, step by step

Written December 23, 2026. It replaces `RELEASE_v1.6.0.md`, which described the old Vercel release. **Claude has rehearsed
steps 1, 4, 5 and 10 on throwaway databases on this PC (the last section). Nothing here has been done to production.**

What goes out: the whole branch `feat/golive-fixes` in one merge, twelve database migrations, and the site on Firebase
instead of Vercel. The database stays on Supabase (pitchiq-prod). Firebase's screens and commands are in
[RUNBOOK_firebase_2026.md](RUNBOOK_firebase_2026.md); this says the order, who does what, and where to stop.

**Before the day**
- The branch's last commit is green on GitHub, and the smoke test passes on staging.
- [LAUNCH_BLOCKERS.md](LAUNCH_BLOCKERS.md) is done, and your [iPad and iPhone check](IPAD_CHECKLIST_v14_2026-12-12.md) too.
- Runbook 2.1 step 1 (GitHub's secret) and 2.2 steps 1, 2 and 4 (the production backend, its secrets, its name) are done.
  Making the backend starts a build of the old `main` by itself. Ignore it, failed or not, and turn automatic rollouts
  **off** straight after, or step 3 puts the new site on Firebase before its database is ready.
- Pick a weekday morning with no games. Allow half a day.

**The order matters:** the new site needs the new database, so the database always goes first. Up to step 5, stopping costs
nothing. After step 5 the database only goes forward.

| # | Step | Who |
|---|---|---|
| 1 | Backup and a test restore | Drew runs, Claude reads the result |
| 2 | Vercel's automatic deploys off | Drew |
| 3 | Merge to main | Drew |
| 4 | Migrations: dry run | Drew starts, both read the list |
| 5 | Migrations: apply | Drew |
| 6 | Firebase rollout | Drew |
| 7 | Smoke test | Claude |
| 8 | The domain | Drew |
| 9 | Sign-in addresses | Drew |
| 10 | Clear your test organization | Drew runs, Claude reads the counts |
| 11 | Confirm it's empty, and open the doors | both |

---

## 1. Backup and a test restore (Drew)

Docker Desktop must be running. In Git Bash, in the repository's folder:

```
scripts/release/backup.sh C:/dev/pitchiq-backups
```

It asks for the connection string (Supabase, pitchiq-prod, **Connect**, Session pooler, with the database password in it) and
doesn't show it. It only reads production. It makes one file, restores it into a throwaway database on this PC, and compares
the row count of every table.

- **Check:** the last lines say `BACKUP OK`, and the counts of teams and accounts look right to you.
- **Stop if** it says `STOP`. Without a restore that worked, there is no backup.
- The file is everybody's data. Keep it on this PC, never in the repository. Delete it a month after a good launch.

## 2. Vercel's automatic deploys off (Drew)

Vercel, the project's settings, the production branch settings: turn **Auto-assign Custom Production Domains** off. The merge
would otherwise put the new site up before its database.

- **Check:** reload the page; it's still off.
- **Stop if** you can't find the switch. Don't merge without it.

## 3. Merge to main (Drew)

On GitHub, open a pull request from `feat/golive-fixes` into `main`. Merge it with **Create a merge commit**. One merge, no
tag.

- **Check:** the CI run on `main` is green. It includes the long engine suites, so it takes about two hours. "V1.4
  scoreboard" may be red; it's only a report.
- **Stop if** anything else is red. Nothing has changed for anyone: the old site still runs. Press **Revert** on the pull
  request, or wait for the fix.

## 4. Migrations: the dry run (Drew)

GitHub, **Actions > Promote migrations to prod > Run workflow**, on `main`, action **dry run**, include_all **not** ticked.

- **Check:** the run's summary lists exactly these twelve, in this order:

| | Migration | What it does |
|---|---|---|
| 1 | `20261211000000_v14_app` | the new game log columns and grade history |
| 2 | `20261212000000_v14_strike_confirm` | a player can't confirm his own strike grade |
| 3 | `20261217000000_pitch_versions` | pitch versions on the dashboard |
| 4 | `20261217010000_projected` | the Projected card |
| 5 | `20261219000000_perceived_shape` | shapes in words, and arm slot |
| 6 | `20261223000000_my_learned_v2` | what a player sees of what the engine learned |
| 7 | `20261223010000_removed_and_held_private` | removed and held pitchers stay out of exports and pages |
| 8 | `20261223020000_alerts` | error emails, at most one an hour |
| 9 | `20261223030000_open_checkout` | one payment page at a time per organization |
| 10 | `20261223040000_mail_claims` | no email goes out twice |
| 11 | `20261223050000_unnamed_hitter_side` | Stats by hitter side counts hitters without a name |
| 12 | `20261224000000_pitching_coach_adds` | a pitching coach can add pitchers to the roster |

- **Stop if** the list has anything more, less or different, or if it asks for include_all. This list assumes production is
  where we think: last migration `20261119020000_watch_security`, with `20261112120100_v09_intent` applied. Another list
  means that's wrong. Nothing has been applied; send Claude the summary.

## 5. Migrations: apply (Drew)

Ask that nobody is calling a game. Then Run workflow again: action **apply**, `dry_run_id` = the number from step 4's summary,
`confirm` = `PROMOTE`.

- **Check:** the run is green. Its last lines say "Nothing left to apply" and "row-level security is on for every public
  table". Open the old site and sign in: it still works.
- **Stop if** it's red. It says which file failed; the ones before it stay applied. Don't
  go on to step 6, and don't restore the backup: send Claude the run.
- **From here the database only goes forward.** The twelve add tables, columns and functions, tighten a few rules, and remove no
  data. The old site should keep working on it, but no test ran the old site on the new database: that's what your sign-in
  here is for. The backup is the last resort, because restoring it loses everything saved since step 1.

## 6. Firebase rollout (Drew)

Firebase, the **production** project (check the name at the top), the backend, **Create rollout**, and pick the merge commit
from step 3.

- **Check:** the rollout says it's live, and the site opens on its Firebase address. At `/app/game/config.json` it shows
  `csjgwpgqxaywgspxakfs`, the production database.
- **Stop if** the build fails, or the address shows another database. Nobody uses this address yet; the old site still runs.

## 7. Smoke test (Claude)

```
node scripts/apphosting/smoke.mjs https://THE-FIREBASE-ADDRESS
```

- **Check:** "all … smoke checks passed". Search engines are still kept out at this point, and the test expects that.
- Then, in this order (Drew): **runbook 2.1 step 6**, Vercel gets the same commit, by hand, because both sites are about to
  answer Stripe and the old version doesn't have the "one email each" protection; **2.3**, sign in, start and end one test
  game; **2.4**, the new Stripe endpoint beside the old one.
- **Stop if** anything fails. The domain hasn't moved, so nobody has noticed.

## 8. The domain (Drew)

Runbook 2.5, all of it, in its order: `SITE_URL` first, a rollout of the same commit, then the domain, then let search engines
in.

- **Check:** the smoke test on `https://` your domain passes, with the word `indexed` at the end. Claude runs it.
- **Stop if** the domain doesn't answer after a day, or it fails. The way back is Part 3 of the runbook: Vercel's records at
  your DNS. Don't delete anything on Vercel for a week.
- The same day: runbook 2.6, the daily jobs move from Vercel to Google.

## 9. Sign-in addresses (Drew)

Supabase, pitchiq-prod, **Authentication > URL Configuration**. **Site URL** = `https://` your domain. **Redirect URLs**: your
domain and the Firebase address, each ending in `/**`. Take out old preview addresses, but leave Vercel's for the week.

- **Check:** on the domain, sign out, ask for a new password, and open the link in the email. It must land on your domain,
  signed in.
- **Stop if** the link goes anywhere else. Don't invite anyone until it's right: invites and sign-ups use the same setting.

## 10. Clear your test organization (Drew)

Do this after your last test on production, and before the first real coach.

1. Stripe: cancel the test organization's subscription, if it has one. The script can't do that.
2. Supabase, pitchiq-prod, **Storage > exports**: delete what's in it, if anything. The script refuses until it's empty.
3. Wait ten minutes, so Stripe's last messages arrive before you clear.
4. In Git Bash, in the repository's folder. It asks for the connection string (as in step 1) and the organization's exact name,
   and only counts:

```
scripts/release/clear_test_org.sh
```

5. Read the counts. If they're a test organization's counts, run it again with the confirm word:

```
scripts/release/clear_test_org.sh CLEAR
```

It removes the organization, its teams, and everything under them, and leaves every account, your admin access and the admin
log. It's all or nothing.

- **Check:** `CLEARED`, every "after" is 0, and the accounts and admins are the same number as before.
- **Stop if** it says `REFUSED`. It changed nothing. If it says there is another organization, somebody real may have signed
  up: don't work around it, ask Claude.
- It counts the accounts that aren't admins. If you made test coaches or players, delete those yourself in Supabase,
  **Authentication > Users**.

## 11. Confirm it's empty, and open the doors (both)

Run `scripts/release/clear_test_org.sh` once more, without the word.

- **Check:** `EMPTY: there is no organization in this database`. Sign in on the domain: you have no teams, and `/admin` opens.
- **Stop if** there's any row left other than accounts and admins. One exception: a few `private.stripe_events` rows are
  harmless. They're late messages from Stripe about the organization you removed.
- Then invite the first coach.

## After

- **The watch:** put the new `watch/bangle/pitchiq.app.js` from `main` on every Bangle.js before a game with a watch
  (watch/bangle/README.md). An older watch app drops calls that carry a pitch type.
- **An iPad that already had the app** takes the new version after its current game, and may need opening twice. Setup's
  version line says `PitchIQ 1.6.0 · engine 1.4.0`.

---

## If it goes wrong later

- **A bad version of the site:** runbook Part 3, then the smoke test.
- **Firebase itself, in the first week:** back to Vercel, runbook Part 3.
- **Data that's wrong or missing:** don't restore. Send Claude what you see; the backup can be opened beside the real
  database and compared. If a real restore is ever needed, Claude does it with you: in a new database the sync numbers in
  `sync_xid` must be reset first, or iPads and phones stop getting the older rows. (Seen in the rehearsal.)

## What was rehearsed (December 23, 2026, on this PC only)

- **Steps 4 and 5:** a fresh Supabase database at production's level (21 migrations, the last `20261119020000`, with
  `20261112120100` applied), a test organization in it and 20,000 pitches. The Promote workflow's own script listed exactly
  the first eleven above (the twelfth is from December 24 and only changes one function) and applied none of them; then it applied them in 6 seconds. Every row that was there was still there and
  unchanged, and row-level security was on for every table. Then every database suite passed.
- **Step 1:** the script, on that database: 80 tables, restored with the same counts.
- **Step 10:** the script, on that database, signed in the way you will be, through the same command; and `clear_test_org_test.sh`, which puts a row in
  every table that can point at an organization or a team, then tries every way it should refuse.
- **Not rehearsed:** everything on GitHub, Vercel, Firebase, Stripe and at your DNS; production's real size; and whether
  production really is at the level this assumes. Step 4 answers the last one before anything changes.
