# V1.4 database change on the dev Supabase project (job DEV, round 2, Dec 12, 2026)

Drew's answer 2: "Yes: put the database change on the dev Supabase project (pitch-caller). Never pitchiq-prod."

Project: pitch-caller (dev). pitchiq-prod was not touched: every call named the dev project.

## What was there

The dev project was paused (inactive); it was restored first. It held only the first schema (two Nov 4 migrations,
equal to the repo's `20261103000000_pitch_caller.sql`: same 159 schema items) and no rows in any app table (auth
holds one earlier account, not a test user). It was 21
migrations behind the repo, so the round-1 change (`20261211000000_v14_app.sql`) could not go on by itself: it changes
`grade_history` and `pc_log_grades`, which come from later migrations.

## What was applied

Every repo migration after the first, one at a time and in order, the round-1 change last:

waitlist, pitchiq_teams, portal, billing, players_admin, uploads, lapse, terms, v08_inputs, retention, game_plans,
v11_kinds, build1_logging, reports, report_backfill, opponent_db, owner_opponents, outcome_tracking, watch_security,
v14_app.

- Not applied in DEV: `20261112120100_v09_intent.sql`. Its header says "NOT applied to any project: apply only on Drew's
  go-ahead". It only adds three read-only columns to events; nothing after it uses them. (Applied later, on Drew's go,
  in DBFIX: see "DBFIX" below.)
- The SQL sent is each file's statements as they are. Comments outside function bodies were left out. Comments inside
  function bodies were kept, so the stored functions match a local build exactly (checked below).
- Supabase stamps each migration with the time it was applied (Dec 12, 2026), not the repo's file date. The names
  match the files.
  **For Drew (done in DBFIX, on Drew's go; see "DBFIX" below):** because the version numbers differ, the repo's normal tool (`supabase db push`, as in
  .github/workflows/promote.yml) sees dev's 22 entries as unknown and every repo file as not applied, so it won't run
  against dev. The loop tried to set dev's history to the repo's version numbers (a change to the migration list only,
  not the schema); the session's safety check refused that step, so it was left alone. Repairing it takes two
  decisions from Drew:
  1. Point the CLI at dev, never at production: `--db-url "<dev pitch-caller connection string>"` on each command (or
     `supabase link --project-ref fpoiqnswdmyprbyhgukq` first).
  2. Then `supabase migration repair --status reverted <dev's 22 versions>` and
     `supabase migration repair --status applied <the 21 repo versions, all but v09_intent>`.
  Even after that, `db push` stops on v09_intent: its file (20261112120100) is older than the last applied version, so
  the CLI asks for `--include-all`, which would apply it, and v09_intent waits for Drew's go-ahead. Drew decides whether
  to apply it, mark it applied, or move it out of the folder. The same question may already apply to production's
  promote run if production doesn't have v09_intent; the loop can't look at production, so that is not checked.
- One failure along the way: two migrations were sent at the same moment, so they got the same stamp and the second
  (billing) was refused. Nothing from it stayed. It was sent again by itself and went on. From then on, one at a time.

## DBFIX: dev's migration history repaired, v09_intent applied (round 2b, Dec 12, 2026)

Drew's answers: "Go: repair the dev project's migration history (pitch-caller only, never pitchiq-prod) ... so
`supabase db push` works on dev" and "Go: apply v09_intent to the dev project." Every call named the dev project;
pitchiq-prod was not touched.

1. A record of dev's history before the change: `scripts/dev_project/dev_history_before_repair.txt` (each row's version,
   name, and the length and md5 of its stored statements).
2. The repair, `scripts/dev_project/repair_history.sql`, one transaction that stops and changes nothing unless every
   count comes out exactly: each of the 21 rows gets the repo's version number, matched by name, and keeps its name and
   statements. The row `20261104142520 initial_pitch_caller_schema` is removed. It is an early prototype (tables teams,
   pitchers, hitters, games, at_bats, pitch_calls, learned_values) that no repo file matches and that isn't in dev's schema
   (check 1 matches a local build without it). This is what `migration repair --status reverted` does. Its text is kept
   in `scripts/dev_project/dev_history_initial_prototype.sql`. History only: no schema change.
3. v09_intent applied to dev as its file is, then its history row set to the file's version, 20261112120100. dev's
   events now have the three generated columns intent, intent_mechanism and why_line.
4. Check 1 run again, with the local build now including v09_intent: every kind matches, 419 columns on each side
   (`7a0d3a270a56825748c2b5997a7e5c3f`), and the grants differ only for the server key, as before (same numbers as
   check 1).

The migration list (dev's history, as the Supabase connector lists it; the CLI's `supabase migration list` shows the
same versions in its REMOTE column):

```
before                                      after
20261104142520 initial_pitch_caller_schema  20261103000000 pitch_caller
20261104143136 pitch_caller                 20261105180000 waitlist
20261212050519 waitlist                     20261106000000 pitchiq_teams
20261212050950 pitchiq_teams                20261107000000 portal
20261212051037 portal                       20261108000000 billing
20261212051118 billing                      20261109000000 players_admin
20261212051213 players_admin                20261110000000 uploads
20261212052026 uploads                      20261111000000 lapse
20261212052106 lapse                        20261112000000 terms
20261212052134 terms                        20261112120000 v08_inputs
20261212052151 v08_inputs                   20261112120100 v09_intent
20261212052205 retention                    20261113000000 retention
20261212053339 game_plans                   20261114000000 game_plans
20261212053403 v11_kinds                    20261115000000 v11_kinds
20261212053519 build1_logging               20261118000000 build1_logging
20261212053642 reports                      20261118010000 reports
20261212053654 report_backfill              20261118020000 report_backfill
20261212053712 opponent_db                  20261119000000 opponent_db
20261212053759 owner_opponents              20261119003000 owner_opponents
20261212053808 outcome_tracking             20261119010000 outcome_tracking
20261212053820 watch_security               20261119020000 watch_security
20261212055507 v14_app                      20261211000000 v14_app
```

What `db push --dry-run` would decide, from the repo's files and dev's history (`scripts/dev_project/pending.js`, which
applies the CLI's rules: a history entry with no file stops it, a missing file older than the last applied one stops it
and asks for `--include-all`, a newer one is applied):

```
before: NOT UP TO DATE: 22 unknown, 22 to apply
after:  repo files 22, project history 22
        Remote database is up to date: nothing to apply, nothing unknown
```

**For Drew (flagged):** the loop has no dev connection string and doesn't look for one, so it could not run the CLI
itself. To see it from the CLI (pointed at dev, never at production):

```
supabase migration list --db-url "<dev pitch-caller connection string>"
supabase db push --dry-run --db-url "<dev pitch-caller connection string>"
```

The first should show LOCAL and REMOTE equal on all 22 rows (23 since HP2, below), and the second "Remote database is up to date."

## HP2: the strike-confirm rule on dev (round 2b, Dec 12, 2026)

Drew's answer 3: "a player's change to his own strike grade can never be saved as confirmed; only a coach (or owner)
on that team can confirm it. Dev project and local only."

1. `supabase/migrations/20261212000000_v14_strike_confirm.sql` applied to dev (pitch-caller only) with the file's exact
   text; its history row (stamped with the day applied) was given the file's version, 20261212000000 (one row).
   After review 1 the rule also requires the same pitch type (kind and type) to keep a confirmation, and after review 2
   a pitch whose id (or, with no id, name) is sent more than once keeps none: that function
   (private.pc_strike_confirm_guard) was replaced on dev and locally with the file's new text each time; its body is the
   same on both (md5 6599f931184df43d2e76101041d1a1c4). Dev's stored statements for the row are still the first
   version's text (db push reads only versions); the local stack's row has the new text.
2. `scripts/dev_project/hp2_replay.sql` (the core of `supabase/test/v14_confirm_test.js` in one block that rolls itself
   back) run on dev, after the review 2 change:

```
  ok   a head coach confirms a strike grade of 6
  ok   a player's save that leaves the strike grade alone keeps the confirmation
  ok   he changes it to 8, sent as confirmed: saved as 8, unconfirmed
  ok   the copy pc_push sends back says unconfirmed
  ok   he ticks confirmed himself: stays unconfirmed
  ok   the coach puts it back: 6, confirmed
  ok   a coach changes it to 7 and confirms: confirmed
  ok   he keeps the id but makes it a curveball: unconfirmed
  ok   he adds a copy of the confirmed pitch (same id): neither stays confirmed
ALL 9 HP2 CHECKS PASSED
```

   Afterwards: no replay users or teams left; triggers on pitchers: pc_grade_history, pc_stamp, pc_strike_confirm_guard.
3. pending.js with dev's 23 versions: `repo files 23, project history 23 / Remote database is up to date: nothing to
   apply, nothing unknown`.

The same migration is on the local Supabase (with its history row). Production: only on Drew's go at release.

## H6: a full game synced to dev (round 2b, Dec 12, 2026)

web/tests/v14_game_e2e.js ran against pitch-caller with a throwaway coach (h6-e2e-coach@example.test), org "H6 Test
High Baseball", made by SQL through the Supabase connector. The site ran locally with dev's URL and publishable key
only. A first run (team "H6 Test Eagles", on 866998d5, 41 checks) passed. The final run, on the final test at 4406ee4f
with a new empty team "H6 Final Eagles": `all 54 V1.4 game checks passed`, no page or server errors. Then, by SQL on
dev (public.events, type pitch):

| game | live pitches | marked deleted | coach's own | engine | pitchers | with shake-offs | bundle |
|---|---|---|---|---|---|---|---|
| game 1 (7 innings) | 67 | 1 (the undone pitch) | 3 | 64 | 2 | 2 | 09a3ab6a… |
| game 2 | 19 | 0 | 0 | 19 | 1 | 0 | 09a3ab6a… |

Afterwards the throwaway account, org and both teams were deleted (teams first, then the org, then the user; a
rolled-back dry run first). Dev then had no teams, and one user that isn't Claude's, untouched.

## Check 1: the schema matches a local build of the same migrations

(Run in job DEV, before v09_intent was on dev; local_schema.js then left v09_intent out. Since DBFIX it builds all 22
files, and both sides give col 419 `7a0d3a270a56825748c2b5997a7e5c3f`: see DBFIX item 4.)

`scripts/dev_project/local_schema.js` builds the same migrations in a scratch local database.
`scripts/dev_project/schema_digest.sql` was run on dev. Each gives a count and an md5 for every kind of schema item in
public and private: columns (with type, null, default, generated), function source, policies, constraints, indexes,
triggers, row level security on or off, and grants.

```
kind    local count / md5                        dev count / md5
col      416 1d6f2a554d9f7107d0195977a05dd9c9     416 1d6f2a554d9f7107d0195977a05dd9c9   same
con      239 5d4e7b91b3c11998829f1ca829eceb6a     239 5d4e7b91b3c11998829f1ca829eceb6a   same
fn       144 acebae7dcf8e2ef2d90be4c8a9ec7762     144 acebae7dcf8e2ef2d90be4c8a9ec7762   same
idx      106 2fe148f0bf484d9c9d880bdb3e5b42fb     106 2fe148f0bf484d9c9d880bdb3e5b42fb   same
pol       37 5296afaffa42699a7c47cc43c56cc4ba      37 5296afaffa42699a7c47cc43c56cc4ba   same
rls       46 eefb98295e2690450e4276ea8b8539c4      46 eefb98295e2690450e4276ea8b8539c4   same
trg       20 53d8fe3b80b7d37e3970c202e1d35599      20 53d8fe3b80b7d37e3970c202e1d35599   same
fgrant   175 0373560b16c5632705d8a9dcb0992365     221 59e6d06d55462b6c3772e27257014078   more on dev (server key only)
tgrant    47 5ff4d109c26905d14dd56c9c138b8f6d     341 a371a152ef7993600725f4c1c481f438   more on dev (server key only)
```

The grants differ only for the server key (service_role). Supabase gives it everything by default, and it skips row
level security anyway. The grants for signed-in and signed-out users were compared separately and match exactly:
133 on each side, md5 9f041d6cb09bc6f6e092d88909585d2f on both (`scripts/dev_project/grants_users.sql`, run on dev and
on a local build). Signed-out users (anon, PUBLIC) have no table or function grants on either side. (On both sides anon
can use the 10 id counters (sequences), from Supabase's default privileges; the API doesn't expose them.)

## Check 2: the V1.4 database checks, run on dev

The full SQL suites can't run on a cloud project. They make and drop their own databases and install a stand-in auth
schema, which needs a superuser. So the 19 checks of `supabase/test/v14_app_test.js` were rewritten as one SQL block,
`scripts/dev_project/v14_replay.sql`. It makes three users, an HS team (head coach, player, viewer), pushes events and
pitcher records through `pc_push` as those users, and checks the results. It ends by raising an error that carries the
results, so everything it wrote is rolled back. A check that comes out empty, a row that isn't there, or a value of
the wrong type (a string where the test wants a number) prints FAIL and counts as a failure; an error partway through
also counts, and keeps the lines printed before it. Reviews 1 and 4 found gaps here (a null check printed FAIL
without counting it; three checks passed on a missing row; two read "3" as 3); all fixed, and broken copies were run
locally to prove each now reports a failure. It was tried on a local build first (19 of 19, nothing left), then run on
dev (the output below is from the final script, run again on dev after review 4; the earlier runs printed the same 19
lines; what was sent is the script without its comment lines):

```
ROLLED BACK ON PURPOSE
1. Events: the V1.4 fields are queryable
  ok   six events pushed: {"server": [], "applied": 6, "skipped": 0, "rejected": []}
  ok   an engine pitch: source, seed (up to 2^32 - 1) and bundle hash
  ok   aim, inning, result and shake-offs stay in the doc
  ok   a manual pitch: no seed
  ok   an older event: all null
  ok   odd values: null, never an error
  ok   a seed past 2^32 - 1: null
  ok   a fractional seed: null
  ok   an update of the doc refills the columns
  ok   the Build 1 logging trigger still runs beside it
2. Grade history: strike grade and confidence
  ok   a new pitcher writes no history
  ok   a player sets two grades: two history rows (strike_grade, confidence_grade)
  ok   strike grade: blank -> 6, by the player
  ok   confidence: 6 -> 8
  ok   a change to the confirmation alone writes no grade history
  ok   a coach reverts the player's confidence change: back to 6
  ok   reverting a first strike grade puts it back to blank (null)
  ok   the field list still refuses anything else
  ok   the team's coaches see the new rows (4)
ALL 19 V1.4 DATABASE CHECKS PASSED
```

Afterwards on dev: 0 test users (auth keeps its one earlier account), 0 organizations, 0 teams, 0 events, 0 grade history rows. The events table has
v14_bundle, v14_seed and v14_source. The grade field check is
`CHECK ((field = ANY (ARRAY['grade'::text, 'command'::text, 'strike_grade'::text, 'confidence_grade'::text])))`.

## Supabase's security advisor on dev

No errors. What it lists is what these migrations are expected to give (a local Postgres has no advisor to compare with):
- 58 warnings: "signed-in users can call a security definer function". These are the app's own database functions
  (pc_push, pc_invite, ...). Each one checks the caller's permissions inside, and the RLS matrix test covers them.
- 12 notes: "row level security on, no policy". These are server-only tables (waitlist, invites, report_mail, ...):
  no signed-in user reads them directly.
- 1 warning about an auth setting on dev: leaked-password protection is off. That's a dashboard switch, not part of any
  migration. Worth turning on in production; it goes on the release checklist this round writes (job H7).
