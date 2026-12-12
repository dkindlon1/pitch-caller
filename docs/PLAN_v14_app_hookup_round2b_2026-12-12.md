# V1.4 app hookup, round 2b (Drew, Dec 12, 2026, after the shutdown)

Saved as given (the message to the loop).

Drew's computer shut down mid-run. Catch up from v14/loop/STATE.md, v14/loop/SUMMARY.md (app hookup) and docs/DEV_PROJECT_v14_2026-12-12.md. Branch feat/v14-app; last pushed commit d04d934 (HP built, no reviews yet).

Drew's answers, Dec 12, 2026 (record word for word in SUMMARY.md under "Drew's app answers, round 2"):
1. Go: repair the dev project's migration history (pitch-caller only, never pitchiq-prod), using the steps in docs/DEV_PROJECT_v14_2026-12-12.md, so `supabase db push` works on dev. Paste the before and after `supabase migration list`.
2. Go: apply v09_intent to the dev project. At release it goes to production too, but only on Drew's go then.
3. Close the HP gap with a database rule: a player's change to his own strike grade can never be saved as confirmed; only a coach (or owner) on that team can confirm it. Dev project and local only.
R1a and DEV are accepted. Their "Decided by the loop" items are accepted.

## Jobs, in order, one change per job
- HP: finish it. Check that the build at d04d934 is intact, then run its reviews until there are two clean in a row.
- DBFIX: answers 1 and 2. Repair dev's history, apply v09_intent to dev, then show that `supabase db push --dry-run` against dev has nothing left to apply.
- HP2: answer 3. A new migration with the rule; SQL tests that a player can't confirm his own strike grade and a coach can; apply to local and dev.
- H5 Watch: send the pitch name and the spot in words from the V1.4 call, only after the coach accepts; the watch button replays the last call. Run watch_e2e and the watch tests.
- H6 End to end: a full 7-inning HS game through the built page, including:
  - a pitching change, shake-offs, manual entries, pitch-around, off today and undo
  - offline, then sync to the dev project
  - portal reports and outcome tracking reading the V1.4 logs correctly
  Paste the summary. Then list exactly what Drew should check on his real iPad in Safari.
- H7 Release prep:
  - version bump: app 1.6.0, engine 1.4.0
  - changelog
  - a list of V1.3 and learner code that can be deleted, and the known-red V1.3 test suites that go with it (nothing deleted yet)
  - a short release checklist for Drew: production migrations including v09_intent and HP2, merge to main, Vercel promote, tag
  Stop there.

## For every job, before calling it done
- Two clean reviews in a row.
- Build the page and run all app, SQL and web tests fresh; paste the output.
- Run python tests_guard_2026.py and node app/engine_v14_test.js fresh; paste the output.
- Confirm the engine and bundle hashes are unchanged (db308edf…, 09a3ab6a…).
- Put any choice not covered by Drew's answers under "Decided by the loop", flagged.

## Rules (unchanged)
- A. A failed check means stop and report.
- B. Wording slips are minor (OPEN_MINORS.md).
- Commit as Claude (git -c user.name=Claude -c user.email=noreply@anthropic.com). Push to feat/v14-app after every job, so a shutdown loses nothing.
- Nothing touches main, production (pitchiq-prod, Vercel promote), tags, or the frozen engine and bundle.
- No images committed; send any screenshots to Drew.
- Plain words in every report.

## Report to Drew (short, plain words)
- What each job built, and the test output
- Anything decided by the loop
- The iPad checklist and the release checklist
Then stop. Nothing goes to production without Drew's go.
