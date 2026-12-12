# V1.4 app hookup, round 1 (Drew's go, Dec 11, 2026)

Saved word for word from Drew's message of Dec 11, 2026.

## Branch and engine
- Work on a new branch feat/v14-app, started from tag v14-engine-frozen-2 (5f99477). Push each job to it.
- The engine and bundle are frozen. At the start and end of every job, check app/engine_v14.js sha256 (db308edf…) and the bundle hash (09a3ab6a…) against SUMMARY.md and print both. If any job would need an engine or bundle change, stop and report.
- First commit: save the plan below as docs/PLAN_v14_app_hookup_2026-12-11.md.

## Drew's decisions (record word for word in v14/loop/SUMMARY.md under "Drew's app decisions, Dec 11")
1. Levels: V1.4 is HS/travel only. College setup (D1/D2/D3) is turned off until a college V1.4 exists, with a plain message. V1.3 code stays in the repo until V1.4 ships; deleting it is a later job on Drew's go.
2. Grades: HS/travel pitchers get two new boxes per pitch: Strike grade 1–10 (required) and Confidence 1–10. Existing pitchers are prefilled from Command (strike) and Stuff (confidence); the coach confirms. A game can't start until every active pitch has a confirmed strike grade.
3. The reason line sits behind an info button. The call is big and clean; tapping "i" shows the reason line, runner-up, walk option, close calls, setup label and notes.
4. Eye is added to the opponent database, same 1–3 + Unknown style as power and contact.

## App-side display rules (the engine stays untouched)
- When one call holds 90% or more of the draw, the info view says "Mostly <pitch>" instead of "too close to call, mixing".
- At the best-strike pick (3-0, 3-1, bases loaded with three balls), hide the runner-up.
- A coach chase spot at 2-0 / 3-0 / 3-1 without pitch-around is not sent to the engine. Show "Chase spots aren't allowed here: pick a zone spot or enter the pitch manually."
- Any engine error (impossible state, game over, unsupported length) shows a clear message and offers manual entry, never a crash.

## Mappings
- Opponent DB 1–3 to engine 1–5: 1 → 2, 3 → 4, 2 or Unknown → null. Applies to power, contact and eye.
- Lineup slot from the game's lineup (1–20); none → null.
- Pitch kinds from the roster (FB, SI, FC, SL, CB, CH); shape and velo passed through.
- Result codes: ball, hbp, called, whiff, foul, inplay. Every logged pitch carries source, aim, shaken_off, inning, seed, engine version and bundle hash.
- History summaries per pitcher (by kind) and per hitter (all) from earlier games' logged pitches via summarize_history, cached by bundle hash, and included in the offline game-plan download.

## Jobs, in order, one change per job
- H0 Wiring map (read-only, no code): every place the game app, roster, learner, worker, watch, sync and portal touch V1.3, grades, the game log or the opponent DB. Write it to v14/app/WIRING.md.
- H1 Adapter: app/engine_v14_adapter.js builds situation, coach and seed (crypto random, logged) from app state, calls call_v14, and returns a display model applying the display rules above. Level guard: HS/travel only. Unit tests with fixtures, including every error path.
- H2 Data: local DB plus a dev Supabase migration (local Docker stack or the dev project only, never pitchiq-prod):
  - strike and confidence grades per pitch
  - the game-log fields listed above
  - Eye on opponents, including the portal form
  - the history-summary builder and its cache
- H3 Setup and roster:
  - the two grade boxes, prefilled and confirmed (propose the prefill formula and flag it under "Decided by the loop")
  - the game-start block until every active pitch has a confirmed strike grade
  - HS/travel locked to 7 innings
  - college levels off with a plain message
  - lineup slots and opponent grades flowing into the adapter
- H4 Live call screen:
  - the call big: pitch, plus intent and spot in words
  - the info-button view
  - coach controls: pitch-around, off today, spot, shake-off, manual entry
  - result entry (ball, called, whiff, foul, in play, HBP) with the where-it-went tap
  - taps: late on the fastball, out front on off-speed, crowds the plate
  - the coach accepts each call before it goes to the watch
  - engine errors go to manual entry
  Before building H4, load and follow the taste-skill, impeccable, web-design-guidelines and frontend-design skills. Match the existing Floodlight game-app look. Never show velo, strikes or confidence as prominent live-reading tiles.
- Later rounds, not now: H5 watch (pitch name and spot in words, button replays the last call), H6 full 7-inning HS game end to end plus portal reports, H7 release prep (version bump app 1.6.0 / engine 1.4.0, list of V1.3 and learner code to delete), stopping before main or production.

## For every job, before calling it done
- Two clean reviews in a row.
- Build the page (python app/build.py) and run the app's existing test suites plus the new tests, all fresh; paste the output.
- Run python tests_guard_2026.py and node app/engine_v14_test.js fresh; paste the output.
- Confirm the engine and bundle hashes are unchanged.
- Put any choice not covered by Drew's decisions or this plan under "Decided by the loop", flagged.

## Stop after H4
Take iPad-size screenshots of:
- the roster grade boxes
- the live call screen: a normal call, the info view open, an engine-error/manual-entry state, and a pitch-around state
Send them to Drew. Don't commit images to the repo. Then stop and report. Don't start H5.

## Rules
- A. A failed check means stop and report.
- B. Wording slips in the loop's own reports are minor (OPEN_MINORS.md).
- Commit as Claude (git -c user.name=Claude -c user.email=noreply@anthropic.com).
- Nothing touches main, production (pitchiq-prod, Vercel promote), tags, or the frozen engine and bundle.
- Heavy work uses the desktop's full capacity: about cores minus 2 in parallel, with a memory guard.
- Plain words in every report; no internal shorthand.

## Report to Drew (short, plain words)
- What each job built
- Test output (pasted)
- Anything decided by the loop
- Open questions, in order of what they block
- The screenshots
Then stop.
