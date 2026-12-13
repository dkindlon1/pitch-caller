# PitchIQ 1.6.0 (engine 1.4.0): changelog

Branch `feat/v14-app`. Not released: nothing is on main or production until Drew's go (see docs/RELEASE_v1.6.0.md).
The setup screen reads `PitchIQ 1.6.0 · engine 1.4.0` on a high school or travel team.

## For coaches

- **New calls for high school and travel ball (engine 1.4.0).** Each call is a pitch and its aim in words (for example
  Fastball with "Strike, up and in", Slider with "Chase, just below the zone", or Fastball with just "Strike"). The engine and its tables are frozen
  (engine_v14.js, bundle 09a3ab6a…); the app only shows and logs what it says.
- **College and pro levels are turned off** until a college version of the new calls exists. A team or a planned game
  at those levels gets a plain message instead of calls.
- **Strike and confidence grades, 1 to 10, per pitch.** Filled in from Command (strike = 2 × Command) and Stuff
  (confidence = 2 × Stuff); a blank box suggests 6. The coach confirms each strike grade on Roster (or in the portal).
  **A game can't start until every pitch on today's staff has a confirmed strike grade**: on the first game after the
  update, each high school or travel coach confirms them once.
- **High school and travel games are 7 innings, no extra-innings runner**, and need Home or Away set.
- **The live call screen**: the call big and clean; "Why this call" shows the reason, the runner-up and the close calls.
  Coach controls: Pitch around him, Off today, a spot for one pitch, He shook it off, Enter my own pitch (and Go back to
  the engine's call, which shows the same call again), three taps (late on the fastball, out front on off-speed, crowds
  the plate). Results: ball, called, whiff, foul, in play, hit by pitch, with a Where it ended up grid.
- **No longer on the high school and travel Game screen:** the pitcher's confidence, strike rate, trust line and
  fatigue warnings. It shows his pitches, their signs, what's off today and his pitch count. Check-ins (arm, sleep) and
  what the app learned still show on Roster, but no longer change a call.
- **Undo puts everything back** as it was before that pitch, including the spot and the taps.
- **Engine errors never block a game**: a clear message, and the coach enters the pitch himself.
- **Eye** joins power, contact and speed in the opponent database (1 to 3, or Unknown), on the iPad and in the portal.
- **The watch** shows the pitch type and the spot in words after the coach accepts the call, and the watch's button
  shows the last call again. The message format changed: **the watch app must be re-uploaded** (an old watch app drops
  calls that carry a type).
- **The portal**: Strike and Confidence 1 to 10 boxes in the pitch forms on high school and travel teams (coach and
  player). A player's change to his own strike grade waits for his coach to confirm it; the database enforces that.

## Behind the scenes

- Every pitch logs where its call came from (engine or the coach's own), the aim, any shake-offs, the inning, the seed,
  the engine version and the bundle's hash, plus the engine's mix of the call (for the reports).
- Each pitcher's and hitter's history from earlier games is summarized for the engine, cached by the bundle's hash, and
  included in the offline game-plan download.
- Database: two new migrations (`20261211000000_v14_app.sql`: grade history for the new grades and the log fields; opponent eye lives in the
  opponent record, no migration;
  `20261212000000_v14_strike_confirm.sql`: the confirm rule) and the older `20261112120100_v09_intent.sql` (three
  read-only columns), all three on the dev project and local. The two new ones aren't on production; whether v09_intent already is wasn't
  checked (release checklist, 2.6).
- Tests added: the adapter, the data layer, setup, the live screen, the watch frames, the portal grade boxes, the confirm
  rule, and a full 7-inning high school game end to end against a real database (54 checks; also run on the dev project).
- Not changed: the V1.3 engine and the learners stay in the app (the record keeping on every pitch, the logged
  versions, the learning after each game). What can be deleted
  later is listed in docs/DELETE_LIST_v14_2026-12-12.md; nothing was deleted.

## Also in this release: 1.5.0 to 1.5.5 (V1.3, never released)

Production is on 1.4.0 (engine 1.2.3), so the V1.3 work ships with 1.6.0 too. What coaches or Drew meet for the
first time:
- Each pitcher's learned values are worked out again once, on the first open (the V1.3 engine's tables changed; 1.5.1
  to 1.5.4). It runs in the background; nothing to do.
- The engine-down fallback and the unknown-level guard (1.5.0). At high school and travel the V1.4 screen's own engine
  error handling (manual entry) is what coaches see.
- The portal's copy of the V1.3 engine (its demo and story pages run the V1.3 call) and the college D2 switch
  (`NEXT_PUBLIC_PITCHIQ_D2`, off: leave it off).
- The V1.3 calls themselves (1.5.0, 1.5.2 to 1.5.5) reach no live team: high school and travel use V1.4, and college
  and pro are turned off.

## Known, for Drew (details in v14/loop/SUMMARY.md)

- Main has two watch commits (Nov 30) this branch doesn't: a different way to show the pitch's name, the button replay,
  and pairing-only as the default message security. They conflict with this branch's watch change and must be merged
  first (release checklist, section 1).
- The portal's "where it was called" heat map shows most high school calls as "Get it over" (the engine's "strike,
  anywhere").
- Outcome tracking counts deliberate chase pitches against a pitcher's strike rate.
- The coach's controls at the time of a pitch (pitch around, off today, taps) aren't saved with it.
