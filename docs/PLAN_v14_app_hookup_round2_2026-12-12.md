Drew's answers, Dec 12, 2026 (record word for word in v14/loop/SUMMARY.md under "Drew's app answers, round 1"):
1. Prefill stays: strike grade = 2 × Command, confidence = 2 × Stuff; a blank box suggests 6; the coach confirms.
2. Yes: put the database change on the dev Supabase project (pitch-caller). Never pitchiq-prod.
3. Yes: the portal's pitch/grade forms get the Strike 1–10 and Confidence 1–10 boxes, as their own job.
4. Yes: home or away is required for HS/travel games.
5. Undo brings back everything as it was before that pitch, including the coach's spot and any taps.
Change to a loop choice: "Go back to the engine's call" reuses the same seed and shows the same call, unless the game state changed since. It doesn't draw a new call.
All other "Decided by the loop" items from round 1 are accepted.

## Jobs, in order, one change per job (branch feat/v14-app)
- R1a Undo and back-to-engine: answers 5 and the seed change. Tests:
  - undo restores the spot and taps
  - back-to-engine gives the same call twice in a row
  - after a new pitch is logged, it can differ
- DEV Migration: apply the round-1 database change to the dev Supabase project. Run the SQL checks against it and paste the output. Never pitchiq-prod.
- HP Portal grade boxes: Strike and Confidence 1–10 in the portal's pitch forms (coach and player views, same permissions as the existing grade fields). They sync to the iPad. Values from TrackMan/Rapsodo uploads still need review before they lock, as today. Load the taste-skill, impeccable and web-design-guidelines skills first, and match the portal's current look.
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
  - a short release checklist for Drew: production migration, merge to main, Vercel promote, tag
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
- Commit as Claude (git -c user.name=Claude -c user.email=noreply@anthropic.com). Push to feat/v14-app.
- Nothing touches main, production (pitchiq-prod, Vercel promote), tags, or the frozen engine and bundle.
- No images committed; send any screenshots to Drew.
- Plain words in every report.

## Report to Drew (short, plain words)
- What each job built, and the test output
- Anything decided by the loop
- The iPad checklist and the release checklist
Then stop. Nothing goes to production without Drew's go.
