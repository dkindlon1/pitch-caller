# Wiring map for the V1.4 app hookup (job H0)

Read-only survey of branch feat/v14-app at 5f994771. Every reference is `file:line` in this worktree. "The game page"
is `app/index.src.html`; `app/build.py` inlines `roster.js` into it at the `/*__ROSTER__*/` mark (index.src.html:1588),
so roster.js functions are globals of the game page. `app/engine_v14.js` (frozen) is not inlined anywhere yet.

## 1 Engine V1.3 calls

How the engine gets in:
- `app/build.py:6-9`: `engine.js` goes in at `/*__ENGINE__*/` (index.src.html:23); `engine_data.json` at `/*__DATA__*/`
  (index.src.html:32, `const PC_DATA`); modules (db, learn, learner, import, sync, pitch_rules, watch_sec, watch, peak,
  worker) at `/*__MODULES__*/`; the learning worker's source is engine.js + learner.js + worker.js at `/*__WORKER__*/`
  (index.src.html:28, a `text/plain` script that roster.js `learnCall` turns into a Worker, roster.js:142-158).
- index.src.html:33-34: `PitchEngine.init(PC_DATA); const E = PitchEngine;`. Every V1.3 call below goes through `E`.
- engine.js public API: `api` at engine.js:2247 (VERSION "1.3.5" at :159, `dataVersion` :168, `outcomeVersion` :169,
  `Pitch` :172, `Situation` :179); `v08` sub-API at engine.js:2241 (`callV08`, `solveTable`, `gradeCall` = gradeCallV08,
  `whyLine`, `intentLabel`, `walkSuggestion`, `leanBh`, `frozenInputs`, `needsResolve`, `winConstants`, `lookUpdate`,
  `takeStats`, `gradeStats`, `umpEstimate`, `locQuad`, `LOC_ROW_Y`, `speedToday`). Levels are checked at engine.js:829
  (`unknown level`).
- The website keeps byte copies: `web/lib/engine.js`, `web/lib/engine_data.json`, `web/lib/peak.js` (scripts/test-app.sh
  compares them; the portal demo and `web/lib/engine_server.ts` use them).

The live call flow (game page):
1. `liveView()` index.src.html:956 calls `makeCall()` when there is no `G().call` (also `topBar` go("live") :857,
   `bullpenPanel` bring-in :1488, `refreshLineupMemory` roster.js:134).
2. `arsenal()` :195-226 builds `E.Pitch({...})` per active pitch: grade/command from `PCLearner.clampServed` (learned) or
   `PCLearner.coachValue` (coach), `conf` = in-game confidence else check-in feel (`PCLearn.checkinFeel`) else `d.feel`,
   `strike_rate`/`strike_ref` (`PCLearner.strikeRate/strikeRef`), shape, velo, slot, height, lean (`leanOf` :63), measured
   ivb/hb (tier 4), `main` (`mainFbName` :116).
3. `situation()` :273-283 builds `E.Situation({...})`: count, outs, bases, inning, margin (us-them), pitch_count +
   `fatigueShift` :228, batters_faced, `level: S.setup.level`, same_side, last, hitter_seen, usage_this_count, timing,
   hitter_damage (`know()` :236), landing_today (`landToday` :256), since_thrown (:262), pa_log, catcher_block, plus
   `v08Inputs()` :322-330 (hitter_tags, familiar, matchup, crowding, grades = `hitterGrades()` :288, ump_u, radar,
   infield_in, usage_by_call, steal, pitch_cap, home, `sched_innings: +S.setup.innings`, extras_runner, look, win).
4. `paTable(ars, s)` :338-359: one `E.v08.solveTable(...)` per plate appearance, frozen in `G().pa` (re-solved by
   `E.v08.needsResolve`).
5. `makeCall()` :360-400 calls `E.callV08(ars, s, { exclude: G().pa.shaken, tab })` inside try/catch (engine down ->
   `engineDown = engineKey()`, pick box opens, toast). Writes `G().call = { id: nextCallId(), pitch, quad, prob, coach:false,
   v08:true, walk, sigma, why, intent, mechanism, intentLine, dist: top 5 [{pitch,quad,prob}], mix: [[name,quad,prob]...] }`.
   `why` (`E.whyLine`) and intent (`E.intentLabel`) are filled in a setTimeout afterwards (:392-399).
6. `recall()` :401-406: clears the watch (`watchSync`), adds body class `thinking`, re-runs makeCall after 15 ms, save, render.
7. Rendering: `callPanel()` :1034-1078 (sign box `.sign` :1060, pitch name `.pitch` :1062, spot words `SPOT[c.quad]` :1063,
   reason `.why` :1048-1052/:1064, `readout()` :1085, zone SVG `zoneSVG(c)` :1150-1192, action row `.call-acts` :1053-1057
   with Accept / shake-off / "Call my own" / back to engine, mix list `details.options` :1068-1076).
8. Coach's own call: `pickBox()` :1194-1214 calls `E.v08.gradeCall(ars, s, pitch, quad, tab, {exclude})` and replaces
   `G().call` with `coach: true, runs, verdict` (ungraded if the engine throws).
9. Result entry: `entryPanel()` :1218-1250 (KEYS :1216 ball/cstrike/whiff/foul/play/hbp; detail rows for play out/contact,
   whiff/foul read, cross-up `thrown`, wild pitch `wp`, radar), `tapResult()` :621 (opens detail if `needsDetail` :620),
   keyboard handler :1758-1769 (B C S F X H, U undo, K shake-off, Enter logs / accepts). Location picker `locPicker()`
   :1253 sets `pendingLoc`, `glovePicker()` :1273 sets `pendingGlove` (both declared roster.js:11-12).
10. `record(res)` :430-594 logs the pitch (section 4), updates the count/bases/outs, confidence (`E.updateConfidence`
    via `confEvent` :425, `E.ballConfEvent`), landing (`E.landingRecord`, `E.expectedStrike`), look (`E.v08.lookUpdate`),
    umpire takes, matchup memory, then `recall()` for the next call (or stops at the third out: `inningOver`).
11. Shake-off: `shakeOff()` :626-637 (confidence event "shakeoff", `shakenNow` list for this pitch, `G().pa.shaken`
    for the at-bat), then `recall()`.
12. Other V1.3 readers on the page: `E.pitcherStatus` (liveView :961, bullpenPanel :1477), `E.QUADS` (pickBox :1212,
    zonePanel :1520), `E.isOffspeed`, `E.keyKind`, `E.outcomeProbs` (`swingExpectation` :414), `PC_DATA.LEVEL[...].cutoff`
    (`confNote` :1125), `arsenalFor()` :1422 (bullpen panel only), `E.VERSION` on the setup screen (:1689).

## 2 Levels and innings

- Level vocabulary: `LEVELS` index.src.html:37 (hs, travel, college_d3, college_d2, college_d1, mlb); `sampleSetup` level
  "college_d3" :132; level buttons in `setupView` :1595-1599 (`st.level = k; changed(true)`); top bar stamp :870.
- Per-level constants in the app: `defaultInnings()` :155 (hs/travel 7, else 9); trust cutoff in `pitcherPanel` :1294;
  max pitch count in `bullpenPanel` :1472; `FATIGUE` roster.js:9 (also the guard in `startPlanned` roster.js:1607);
  `profilePanel` placeholder roster.js:506; opponent team level select `teamPanel` roster.js:798; `oppView` :784.
- Where level reaches V1.3: `situation()` :276 `level: S.setup.level`; `PCLearner.strikeRate/strikeRef` :216-217;
  `E.pitcherStatus` :961/:1477; `E.v08.umpEstimate` :326; learning `levelOf()` roster.js:159 (relearnPitcher :243,
  reserve :266, relearnHitter uses the opponent team's level :277).
- Innings: Setup "Scheduled innings" input :1662-1663 (`st.innings`, placeholder `defaultInnings()`); extras runner :1664;
  passed to V1.3 as `sched_innings` / `extras_runner` in `v08Inputs` :328-329; saved on the game record
  `ensureGameRecord` roster.js:296 (`setup.innings`); copied from a plan in `startPlanned` roster.js:1612. Game inning
  counter: `G().inning` (`newGame` :147, `startNextInning` :610-617; no game-end rule exists; play continues past 7/9).
- Recorded with the game: `ensureGameRecord` roster.js:292 `level`, `inputs`, `setup.engine: "v09"`; `packContents`
  roster.js:327 `level` + versions.
- Portal: `web/lib/gameplan.ts:8` LEVELS (no mlb), `defaultInnings` :15, level check `levelOffered` (web/lib/levels.ts:8,
  D2 switch `NEXT_PUBLIC_PITCHIQ_D2`); `GamePlanForm.tsx:110-111` level select and innings input; `games/opts.ts:19,31,37`;
  new-team level select `web/app/app/new/page.tsx:39-41`.
- Database: `games` generated columns `home`, `sched_innings`, `extras_runner`, `ump_seed` from `doc.setup`
  (20261112120000_v08_inputs.sql:3-6); `programs.level` (20261103000000_pitch_caller.sql:35).

Two more default levels (review 3): `sampleSetup` starts on "college_d3" (index.src.html:132) and a migrated install's
team does too (`migrateLegacy` app/db.js:271): with college off, a fresh install must not start on a disabled level.
V1.4 refuses an extra-inning runner (engine_v14.js:220, `extras_runner !== false`): the extras-runner checkbox
(index.src.html:1664) and a plan's `extrasRunner` must be off for HS/travel.

## 3 Pitcher grades (Stuff = `grade`, Command = `command`)

- Fields per pitch, inside the pitcher record's `pitches[]`: `grade` (Stuff, 1-5, blank "" = not graded -> 3),
  `command` (1-5), `feel` (bullpen feel 0.30-0.95), `gradeLog[]` (`{ts, command, grade, sawLearned}`), plus id, type,
  name, kind, shape, velo, ivb, hb, spin, active, sign, main, lean_x, lean_z, spread, relOff. Defaults:
  `PCDB.newPitch` db.js:251-254 (grade 3, command 3, feel 0.7). Pitcher-level rails: `useLearned`, `accepted`,
  `flagState`, `changes` (roster.js:261 `railsKey`).
- Check-in confidence 1-10 per pitch: `checkins` record `conf[pitchId]` (`checkinPanel` roster.js:602-628), mapped to
  starting feel by `PCLearn.checkinFeel` learn.js:277-281 (1..10 -> 0.30..0.95). Closest existing thing to the new
  confidence grade.
- Entered (game app): Roster > Our pitchers > `arsenalEditor(p)` roster.js:553-600 (Stuff input :575, Command :576, both
  step 0.5, `logGrade` :536-547 on change, then `savePitcher` :489 -> `reserve`, `dbPut("pitchers")`, `packChanged`);
  Setup staff table (no database only) index.src.html:1614-1615 (`num(d, "grade"|"command")`, header :1641).
- Entered (portal): coach `web/app/app/t/[team]/roster/[pitcher]/page.tsx:53-66` (inputs `grade_${i}`, `command_${i}`),
  saved by `savePitcher` in `web/app/app/t/[team]/actions.ts:47-78` (clamps 1-5, pushes `pitchers`); player
  `web/app/app/me/[team]/actions.ts:36-45` (same fields), from the player's form
  `web/app/app/me/[team]/[pitcher]/arsenal/page.tsx:41-42` (inputs `grade_${i}`, `command_${i}`). Every change is logged server side by trigger
  `pc_log_grades` -> table `grade_history` (field in 'grade','command') 20261109000000_players_admin.sql:11-66.
- Stored: IndexedDB `pitchers` store (db.js:33), synced as `public.pitchers.doc` (generic table, 20261103...sql:123-151).
  Snapshot per game in `packs` (`packContents` roster.js:314-315: grade, command, graded, feel, served).
- Read: `arsenal()` index.src.html:212-220 (clampServed / coachValue), `arsenalFor()` :1424, `PCLearner.coachValue` /
  `graded` / `clampServed` / `railsFor` learner.js:54-99, the learner fit (learner.js:563 `learnPitcher`, gradeLog
  :580), `learnedPanel` roster.js:665-714 ("yours -> learned"), event snapshot `ars` (learn.js:42 PITCH_KEYS includes
  grade, command, conf, base_conf, strike_rate).

## 4 Game log

Two parallel logs are written by `record()`:
- The in-memory display log `G().log` (unshift, newest first) index.src.html:569-571: `n, count, pitch, kind, quad, coach,
  recall, glyph, text, slot, inning, end, p, pid, res, out, contact, read, loc, locCell, thrown, wp, evId, on`. Saved in
  localStorage `pitchcaller.v2` (`save()` :171) and in `S.history` on End game (`archiveGame` :1408). Read by the Data
  screen (:1416-1586), `atBatList` :1285, `logPanel` :1347, `completeness` roster.js:406, drift notes `peakRefresh` :923.
- The event record (the real game log), built in `record()` :455-476 and :565-567, written by `logEvent()` roster.js:348-358.

Pitch event fields (type "pitch"), exact names:
- From `evBase` :455-461: `ph, bs, pitcherId, pitchId, pitchName, kind, quad, hitterId, thrown, thrownId, catcherId,
  coach, choice` ("engine" | "coach" | "recall"), `prob, shaken` ([[pitch, quad], ...] this pitch), `pcRaw, fatigueShift,
  checkinId, regs, v: {app, engine, data, learn}, deviceId, pred` (PCLearn.predict), `sit` (PCLearn.snapSituation),
  `ars` (PCLearn.snapArsenal).
- Build 1 :465-470: `mix` ([pitchId, name, quad, share]), `styledMix`, `styleApplied` ("none"), `strength` (null).
- `v08` :473-475: `{ look, sigma, why, intent, mechanism, walk, ump, grades, radar }`.
- At log time :565-567: `gameId, n, ts, slot, inning, outs` (after the pitch), `count` ("b-s" before the pitch), `res`
  (ball | cstrike | whiff | foul | play | hbp), `out` (OUT 1B 2B 3B HR E), `contact`, `read`, `loc` (heart edge off
  noncomp), `locCell` ([r,c], may be one ring outside 0-4), `wp` (wp | pb), `end, paEnd, runs, glove`.
- Added by `logEvent`: `id` (PCDB.uid "evt"), `type` ("pitch"), `seq`, `packId`. Edits after the fact: `editEvent`
  roster.js:387-397 appends `edits[]` ({at, before}). Undo deletes events (`syncUndone` roster.js:399).
- Play events (`logPlay` roster.js:361-374): `type: "play", play` (PCDB.PLAY_KINDS db.js:42: sub_pitcher, sub_hitter,
  sub_catcher, correct, ...), game state after it. Not learned from.
- Not logged today (needed by H1): source as "engine"/"manual" (closest: `choice`, `coach`), aim intent/spot, shaken
  list per pitch name, engine seed, engine_v14 version, bundle hash. `inning` already exists.

Local store: IndexedDB database "pitchcaller" version 2 (db.js:31-38), store `events` keyed by id, indexes gameId,
pitcherId, hitterId, type. Before the database opens, events wait in `S.queue.events` (roster.js:287, flushed by
`flushQueued` :375). Game record: `ensureGameRecord` roster.js:288-301 (store `games`), closed by `finishGameRecord`
:411-428. Packs: `makePack` :329 (store `packs`).

Sync path: `app/sync.js` `createSync` (TABLES :26: teams, pitchers, catchers, hitters, checkins, sessions, readings,
games, packs, events, learned), push via `db.changedSince` -> `restTransport.push` -> RPC `pc_push(p, tbl, rows)`
(sync.js:314), pull `pc_pull` (:315). Wired in roster.js `SYNC` :1160, `syncNow` :1219, `syncOnce` :1228; runs after each
game (`learnAfterGame` :440) and on "Sync now". Strings cleaned by `clean()` sync.js:32.

Supabase: `public.events` is one of the generic doc tables (20261103000000_pitch_caller.sql:123-151): columns
`program_id, id, doc jsonb, updated_at, deleted_at, pitcher_id, game_id` (generated from doc), `sync_xid, synced_at,
synced_by`; plus `type` (:155), `radar`, `engine_v08` (20261112120000_v08_inputs.sql:13-14), `intent`,
`intent_mechanism`, `why_line` (20261112120100_v09_intent.sql:4-6), `style_applied`, `has_mix` (trigger-filled,
20261118000000_build1_logging.sql:16-29; the lock-free pattern to copy for new columns). Writes only through `pc_push`
(latest version in 20261119003000_owner_opponents.sql:72 onward). New doc fields need no migration to sync; add a
column only to query them.

Portal reads: `web/lib/report_fetch.ts:62` (events by game), :71 (by hitterId, the hitter page's at-bat history);
type `Ev` web/lib/report_data.ts:19-25; player redaction allow-list `private.pc_report_event`
20261118010000_reports.sql:351-363 (new fields must be added there if players should see them); `pc_my_report` :375;
outcome tracking `web/lib/outcome.ts`, `web/lib/report_outcomes.ts`, `web/lib/peak.js`; exports `web/lib/exports.ts`,
`export_files.ts`. In-app readers: `pitchingLog` roster.js:1048, `pastFixPanel` roster.js:886, `peakBaseFor` index.src.html:911,
learner (`usable` learner.js:236 reads `choice`/`coach`/`shaken`/`sit`/`ars`; `hitterGrades` :728 reads `v08.grades`).

### 4a The event's `quad` is read as a V1.3 spot everywhere (review 1)

Every pitch event's `quad` holds a V1.3 spot name (`up-in`, `up-away`, `down-in`, `down-away`, `down-middle`, `middle`,
`chase`). These read it that way, so a V1.4 event must keep a V1.3-style `quad` (or these readers need a mapping):
- `calledCell(quad, kind, side)` web/lib/report_outcomes.ts:110 (the called-spot grid), used at web/lib/report_data.ts:146;
  the at-bat pitch `quad` report_data.ts:186; the engine mix and shake-off entries `m[2]` / `s[1]` read as quads
  report_data.ts:218-222.
- Words: `SPOT[p.quad]` web/lib/report_pdf.ts:99,109 and web/app/app/_reports/ui.tsx:157-158, 210.
- `private.pc_report_event` passes `quad` through to players (20261118010000_reports.sql:363).
- The learner replays `ev.quad` (app/learner.js:711); the app's own `atBatList` / `logPanel` `spotLower(l.quad)`
  index.src.html:671.
The exact V1.4 aim (intent and spot) goes in its own field beside it.

### 4c What else reads the V1.3 parts of each event: `sit`, `ars`, `v08` (review 3)

These are not learner-only. If a V1.4 event drops them, these readers go blank with no error, so a V1.4 event must
keep the fields they read (or the readers move to new fields):
- Radar velo lives only in `ev.v08.radar` (index.src.html:478). Read by `web/lib/peak.js:71,225` and its app copy
  `app/peak.js` (`e.radar ?? e.v08.radar`), `web/lib/report_data.ts:273`, the generated column `events.radar`
  (20261112120000_v08_inputs.sql:13; `engine_v08` at :14) and the player redaction `pc_report_event`
  (20261118010000_reports.sql:358, `d->'v08'->'radar'`).
- `sit` (the V1.3 situation snapshot): the drift splits in peak.js:111-121 (times through the order, runners, side,
  approach); `web/lib/report_outcomes.ts:24,81`; `web/lib/report_data.ts:45,56`; reports.sql:359-360
  (`sit.balls/strikes/outs/bases/batters_faced/same_side`).
- `ars` (the arsenal snapshot): learner replays (section 8) and report_data.ts.
So the V1.4 path should still log `sit` (the fields above, built without the V1.3 engine) and `v08.radar` when a radar
reading is entered, or move these readers in the same job.

### 4b Other readers named for completeness (review 1, minors)
- Portal readers of Stuff / Command beyond the forms: the player's learned page
  `web/app/app/me/[team]/[pitcher]/learned/page.tsx:46-47` (entered vs learned) and `web/app/app/_uploads/stats-panel.tsx:127`.
- `web/lib/story.ts:67,104` calls `E.callV08` directly (the website's story pages, besides the demo).
- `web/lib/engine_server.ts` exports `v11Pitch` / `proposeOpts`, used by the portal roster, the player arsenal and the
  uploads pages (no grades).
- `web/lib/pc_import.js` is a byte copy of `app/import.js` (the portal's CSV import); `web/lib/docs.test.ts:47` checks they
  match, and scripts/test-app.sh does not run that test: change both together (Eye in the CSV, job H2).
- The portal's own pitch defaults and type: `newPitch` / `Pitch` in `web/lib/docs.ts:51`; the export prints grades
  (`web/lib/export_files.ts:66,97`); `revertGrade` web/app/app/t/[team]/actions.ts:101 calls `pc_revert_grade`
  (players_admin.sql:87, field-generic); `GradeChange` web/lib/player.ts:13. The grade trigger's field list is in two
  places: the check at players_admin.sql:17 and the loop at :61.
- `web/lib/opp_suggest.ts:48-52` builds suggestions from ratings (check whether Eye should get suggestions).
- The offline service worker `sw.js` is generated by `web/scripts/game-shell.mjs:21`; a change in the page's hash is what
  makes devices update.

## 5 Opponent database

Two separate grade systems exist today:
- Engine hitter grades (app, read by V1.3): hitter record `grades: { c, w, d }` (contact, power, eye; 1-5, 3 = average)
  and `crowd`, edited in Setup lineup `hitterGradeInputs()` index.src.html:1693-1703 (selects "Contact", "Power", "Eye");
  stored on the hitter record if linked, else on the lineup slot `b.grades`. Read by `hitterGrades()` :288-295 (plus
  learned served values from `hModel`). Tags `scoutTags: {approach, path, offspeed, spray}` `TAG_ROWS` :297, `tagInputs`
  :1705. Supabase generated columns `grade_contact`, `grade_power`, `grade_eye`, `crowds_plate`
  (20261112120000_v08_inputs.sql:9-12).
- Scouting ratings (Build 2, portal, not read by any engine): hitter doc `ratings: { power, contact, speed }` each
  1 | 2 | 3 | "unknown"; `zone` {"r,c": "hot"|"cold"}, `pitchFlags`, `smallBall`, `classYear`, `notes`, `custom`,
  `aliases`, `mergedInto`, `scoutTags.spray`. Model and cleaner: `web/lib/opp_model.ts` (`Rating` :6, `RATING_KEYS` :12,
  `RATING_WORDS` :14, `cleanHitterScouting` :49, `applyHitterScouting` :95 which never touches `grades`). No Eye rating.
  Team doc: `tendencies`, `custom` (`cleanTeamScouting` :81).

Hitter record (all fields): `PCDB.newHitter` db.js:260 `{teamId, name, number, bats, pos, stats: {pa, avg, obp, slg,
k_pct, bb_pct}, tags: [], notes}` + `grades`, `crowd`, `scoutTags`, `ratings`, `zone`, etc. Teams: `{name, isOurs,
level, notes, tendencies, custom}`.

- Local store: IndexedDB `hitters` (index teamId) and `teams` (db.js:33); in memory `DB.hitters`, `DB.teams`
  (roster.js:4-6, loaded in `boot` :36). Helpers `opponents()` :22, `teamHitters()` :23.
- App screens: Roster > Opponents `oppView()` roster.js:773, `teamPanel()` :791 (name, level, notes, CSV import via
  `PCImport.parseHitters` app/import.js:224-280 which reads power/contact/speed 1-3/unknown, spray, hot, cold),
  `hittersEditor()` :825 (number, name, bats, stats, tags; no grades or ratings shown). Setup `opponentPick()`
  index.src.html:1724, `useOpponent()` roster.js:854 (fills lineup from roster), `linkHitter()` index.src.html:1741.
- Sync: `hitters`/`teams` tables through pc_push / pc_pull like every doc table.
- Supabase: `public.hitters` / `public.teams` doc tables; `opp_fields` (custom fields), `opp_suggestions`, `opp_merges`
  (20261119000000_opponent_db.sql); owner access 20261119003000_owner_opponents.sql.
- Portal form: hitter page `web/app/app/t/[team]/opponents/[opp]/hitters/[hitter]/page.tsx:87-88` renders
  `HitterEditor` from `web/app/app/_opp/HitterEditor.tsx` (component `HitterEditor` :29, ratings segment control
  :45-52 over `RATING_KEYS`, `ZoneGrid` :15); server action `saveHitterScouting` in
  `web/app/app/t/[team]/opponents/actions.ts:22-34` (cleans with `cleanHitterScouting`, pushes `hitters`);
  suggestions `decideSuggestion` :36; team form `web/app/app/_opp/TeamEditor.tsx` -> `saveTeamScouting` :58;
  `addHitters` / `addOpponent` web/app/app/t/[team]/actions.ts:111-135. Suggestion logic `web/lib/opp_suggest.ts`.

## 6 Lineup

- Slots live in `S.setup.lineup` (not in game state): array of `{ name, hand: "R"|"L"|"S", hitterId?, grades?, crowd?,
  scoutTags? }`, 9 by default (`sampleSetup` :143), up to 12 from a plan (`startPlanned` roster.js:1615-1616).
- Batter up: `G().batter` (running count); `slotIdx()` index.src.html:180 = `G().batter % lineup.length`;
  `batterDef()` :181. `nextBatter()` :602; third out moves `g.batter++` :588. On-deck = slot `(slotIdx()+1) % length`
  (nothing computes it today).
- Per-slot game memory keyed by slot index string: `G().know[i]` (`know()` :236), `hitterKey()` :285 (hitterId or
  `g:<gameId>|<slot>|<name>`) keys `G().fam` / `G().mm`.
- Logged as `slot` on each event and play; lineup copied onto the game record (`ensureGameRecord` roster.js:293) and
  each pack (`packContents` :326); sub logged by `linkHitter` (`sub_hitter` play).
- Edited: Setup "Their lineup" :1648-1653 (name input `#ln{i}`, hand buttons, grade selects); portal plan
  `GamePlanForm.tsx:148-163` (`Bat` type gameplan.ts:17).

## 7 Watch

- Device side `app/watch.js` (`PCWatch.create`), crypto `app/watch_sec.js`, watch app `watch/bangle/pitchiq.app.js`.
- Sent per accepted call (`watchAccept()` index.src.html:751-763 -> `WATCH.accept({ gid, id, pitchNo, inning, ab, sign,
  quad, kind })`): only the sign digit 1-9 (`signFor(kind, name)` :681) and a location code from the V1.3 quad:
  `LOC` watch.js:45 (up-in HI, up-away HO, down-in LI, down-away LO, down-middle L, middle M) and chase CH/CL by kind
  (`locCode` :49-52, words :47). V1.4 spots (up, down, in, away, up_in, ..., chase_up/down/away) need a new mapping here
  and in the Bangle app's word table.
- Accept UI: `watchAcceptButton()` :764 inside `.call-acts`; Enter key :1767 (`watchEnterOk` :750). Clearing:
  `watchSync()` :742 on every render and in `recall()`; `watchCur()` :737 identifies the call by `G().call.id`.
- Pairing / team list: `watchesRow` :824, `watchCard` :785, `watchRegister` :723 (RPC pc_watch_register,
  20261119020000_watch_security.sql).

- The watch frame (review 3): the spot travels inside the encrypted frame as an index into `LOCS`
  (`app/watch_sec.js:105`, 8 codes; `seal` :108 throws "bad message" for a code not in the list; the low 4 bits carry
  the code and 16 means "replaces a call", so at most 16 codes). That PQSEC block is copied byte for byte into
  `watch/bangle/pitchiq.app.js:117`, and `watch_sec_test` checks the copies match. V1.4 spots (about 12 with the chase
  ones) fit under 16 but need new codes in both copies (job H5).

## 8 Learner and worker (what reads V1.3 values)

- `app/learner.js` (PCLearner 2.1.0, worker and main thread): reads each event's `sit` and `ars` V1.3 snapshots and
  replays them through `E.Pitch`, `E.Situation`, `E.outcomeProbs`, `E.updateConfidence`, `E.regressConfidence`
  (learner.js:292-340, 557-559, 711, 854-857); `strikeRate` grid on the V1.3 engine (:167-226); `hitterGrades` needs
  `E.v08.SIM.I0_GRADE` / `E.v08.gradeEstimate` and each event's `v08.grades` (:728-745); `usable()` :236 learns only from
  `choice` "engine" (or "variety").
- `app/learn.js` (PCLearn 1.1.0): `predict` (E.outcomeProbs) :31, `snapArsenal`/`snapSituation` :42-44, `checkinFeel` :277,
  `todayLimitShift` :283.
- `app/worker.js` `pcLearnMessage` :12-20 (pitcher: learnPitcher + serve + finishServe; hitter: hitterModel); started by
  roster.js `learnCall` :142 with `PitchEngine.init(PC_DATA)`.
- Triggers: `relearnPitcher` roster.js:235 (stale when `m.data !== E.outcomeVersion()` :234), `relearnHitter` :269,
  `learnAfterGame` :430, boot :64-74, `refreshLineupMemory` :126.
- V1.4 games logged with no V1.3 `sit`/`ars`/`v08` will be skipped by `usable()` and `hitterGrades`; decide whether HS/
  travel games still write V1.3 snapshots (the adapter could log them) or whether the learner is bypassed for V1.4.

## 9 Game plan / offline download

- Portal plan: `web/lib/gameplan.ts` `buildPlan` :36-75 (writes a `games` doc status "planned": date, time, level,
  inputs, logLoc, radar, opponentId, catcherId, staffIds (starter first), starterId, lineup, `setup: {engine: "v09",
  home, innings, extrasRunner, umpSeed}`); form `web/app/app/t/[team]/games/GamePlanForm.tsx` (steps :14), action
  `saveGamePlan` games/actions.ts:12; read rights 20261114000000_game_plans.sql.
- Open on a device: `web/app/app/t/[team]/games/[game]/open/route.ts` redirects to `/app/game/?game=..&team=..#pq=<token>`;
  game app `openFromPortal` roster.js:1533 -> `openPlannedFrom` :1556 -> `startPlanned(rec)` :1592-1631 (copies level,
  inputs, logLoc, radar, home, innings, extrasRunner, umpSeed, opponent, catcher, staff, lineup into `S.setup`, new game,
  `dbId = rec.id`, `makePack("start")`). Today's plans: `loadPlanned` :1586, offered by `prepNotice` :1143.
- Offline: the game app at /app/game/ is built by `web/scripts/game-shell.mjs` from app/dist/pitch-caller.html (service
  worker cache keyed on the page hash; no update during a live game). Setup "Game day" `prepPanel` roster.js:1136 /
  `prepGame` :1111 (sync, offline check, persist, rule, staff, opponent) stored as meta "prep". Config:
  `web/app/app/game/config.json/route.ts`. The engine_v14 bundle (app/engine_v14_bundle.json) must be inlined by
  build.py to work offline.

## 10 Tests that cover each area

`scripts/test-app.sh` runs: Python engine suites, a rebuild of app/dist that must match the commit, copy checks for
web/lib/engine.js, engine_data.json, peak.js, `web/lib/demo.test.ts`, then the Node unit tests listed in its loop
(learn_test db_test import_test import_opp_test peak_test rails_test schema_test stage2_test worlds_test pitch_rules_test
kinds_test v11_fixture_test lean_test hitter_tags_test watch_test watch_sec_test), watch/bangle/test.js, app/smoke.js,
then Playwright e2e on app/dist (rules, relearn_data, engine_down 1/2, v10_step1/3/5, v11_step5, v12_step4, v12_oldapp,
v12_tags, v121_shake, v123_fixes, d2, game_mix, watch, fold, watch_optin, sync_pill, readout_sessions, logging_exact,
opponent_exact, peak_sim, drift_exact, drift). `engine_v14_test.js` is NOT in test-app.sh (run `node app/engine_v14_test.js`).
`scripts/test-sql.sh` (needs PGURL) runs supabase/test/*.js plus app/sync_auth_test.js. Portal: `cd web && npm test`
(lib/*.test.ts), e2e in web/tests/*.js.

- Engine calls / engine down: engine_down_e2e.js (callV08, solveTable, gradeCall throwing), kinds_test, learn_test,
  game_mix_e2e, rules_e2e, v10_step1_e2e (shake-off), v121_shake_e2e, smoke.js; engine_v14_test.js for V1.4.
- Levels: d2_e2e.js (D2 nine-inning game), gameday_e2e, web/lib/gameplan.test.ts, engine_data_d3.test.ts.
- Grades: rails_test (clampServed/rails), learn_test, d0_e2e (logGrade), v11_step5_e2e (stuff hint), relearn_data_e2e,
  stage2_test / stage2_e2e, web/tests/player_admin_e2e.js (grade history), portal_e2e.
- Game log: schema_test (db versions, restore), db_test, db_e2e, d0_e2e (plays, packs), replay_e2e (replay from backup),
  logging_exact_test (old vs new build field for field), v12_step4_e2e (ph/bs/glove), supabase/test/logging_sync_test.js,
  sync_test.js, app_sync_e2e.js, reports_rls_test.js, web/tests/reports_e2e.js, offline_game_e2e.js.
- Opponents: import_opp_test, opponent_exact_test (calls unchanged), v08_e2e / v10_step5_e2e / v12_tags_e2e (grades,
  tags), hitter_tags_test, web/lib/opp_suggest.test.ts, web/tests/opponents_e2e.js, owner_opp_e2e.js,
  supabase/test/opp_rls_test.js.
- Lineup: game_mix_e2e, v08_e2e, db_e2e, security_e2e.
- Watch: watch_test, watch_sec_test, watch_e2e, watch_optin_e2e, fold_e2e (Accept on first screen),
  watch/bangle/test.js, supabase/test/watch_rls_test.js, web/tests/watches_e2e.js.
- Learner/worker: learn_test, rails_test, worlds_test, lean_test, schema_test item 5, relearn_data_e2e, gate_test/d6_test
  (experiments, not run).
- Game plan: web/tests/gameplan_e2e.js, offline_game_e2e.js, web/lib/gameplan.test.ts, gameday_e2e (prep).
- Layout: fold_e2e (1180x820 / 1180x740 first-screen fit), sync_pill_e2e, readout_sessions_e2e, drift_e2e.

## 11 The visual style

- Tokens: source `web/lib/tokens/floodlight.json` -> generated by `web/scripts/tokens.mjs` into
  `app/assets/floodlight.css` (do not edit; header line 1) and the portal's `web/app/floodlight.css`. App stylesheet
  `app/assets/game.css` (715 lines). build.py inlines both at `/*__TOKENS__*/` and `/*__STYLE__*/` (index.src.html:13-14)
  with the Archivo / Archivo Cond / Hanken Grotesk fonts (:7-12). Themes: `applyTheme()` :684 (`data-theme="day"`,
  `has-call` class lights the floor under the call card). Pitch colours `KCOLOR` :100 (`--fb --si --fc --sl --cb --ch`).
- game.css sections: glass :73, top bar :83, buttons :99, title row :114, scoreboard `.strip` :121-123, main grid
  `.grid` 12 columns, `.span-8/.span-4/.span-12` :156-159, chips :165, call card :172-208, Accept :209, mix :225,
  entry keypad `.keys` :246-248, confidence :277, log table :297, setup :315, tablet portrait :363, data :406,
  roster :479, location grid :565, iPad landscape first screen :644-683, sync pill :684, Notes :710.
- Fixed element ids in the page: `#app` (render root, index.src.html:19), `#toast` :20, `#glow` :17; rendered ids:
  `#sync-pill` :890, `#peak-btn` :944, `#peak-panel` :949-950, `#watch-pill` :772, `#watch-card` :790, `#watch-switch`
  :827, `#count-line` :999, `#portal-notice` / `#planned-notice` / `#prep-notice` roster.js:1144-1153, `#prep-game`
  roster.js:1138, `#app-version` :1689, Setup inputs `#ln{i}`, `#p{pi}-{i}-{field}`, `#pn{pi}`.
- Live call screen layout (`liveView` :956-968): `main` > `prepNotice()` > `.head` (`titleRow` :970: inning/outs h1,
  pitcher status line, "Bring in" button) > `section.strip.glass` (`strip()` :984: Count, Outs, Runners, Score, pitcher
  count + `#count-line`, Correct, `sitControls` :1004) > optional `section.fix` (`fixRow` :1018) > `div.grid` with
  `section.panel.glass.span-8.call-panel` (`callPanel` :1034: `.hitter`, `.call` > `.call-main` (`.sign`, `.pitch`,
  `.spot`, `.why`, `.readout`), `.zone` SVG, `.call-acts`; `.pick`; `details.options`) or `inningDone` :1310, a side
  column `div.span-4.col.side` (`entryPanel` :1218: `.locpick` grids, `.keys` > `button.key`, `.detail`, `.ab` at-bat
  list; `pitcherPanel` :1293: `.trust` rows), and `section.span-12` `logPanel` :1347 (`table.log-tbl`). Top bar
  `topBar()` :856 (`header.bar.glass`, tabs Game/Data/Roster/Bullpen/Setup, sync pill, Notes, Day/Night, Undo).
  Router: `render()` :842 switches on `S.view` ("live" | "data" | "roster" | "bullpen" | "setup").
- Roster screen (`rosterView` roster.js:448): `main.roster` > `.head` (tab segment "Our pitchers"/"Opponents", Back up,
  Restore) > `oursView` :465 (`.grid`: `span-4` pitcher list `button.pcard` + `catchersPanel` :759; `span-8`
  `profilePanel` :491, `arsenalEditor` :553 (`.acards` > `.acard.k-{kind}` > `.arow` with `label.af` cells a-type,
  a-name, a-n Stuff, a-n Command, a-feel, Main FB, a-miss; `.ameas` velo/break/spin), `checkinPanel` :602; `span-12`
  `learnedPanel` :665, `importPanel` :716) or `oppView` :773 (`span-4` team list, `span-8` `teamPanel` :791, `span-12`
  `hittersEditor` :825 `table.htable`).

## Change list for H1-H4

H1 adapter (`app/engine_v14_adapter.js`, new):
- Build the V1.4 situation from the same sources `situation()` / `arsenal()` read (index.src.html:195-330): count,
  outs, bases {first,second,third} from `g.bases`, inning, `we_are_home` = `S.setup.home` (V1.4 requires a boolean:
  the Setup "Not set" option :1660 and plan `home: null` must be resolved), `score_diff` = us - them, hitter {id
  (hitterId or "slot-N"), hand, lineup_slot = slotIdx()+1, opp_grades {contact, power, eye} 1-5, history}, on_deck
  (slot +1), pitcher {id, hand, arsenal [{name, kind, shape, velo, strike_grade, confidence_grade}], history},
  `game_log` from `G().log`/events (map res: cstrike->called, play->inplay; source engine/manual from `choice`/`coach`;
  shaken_off; inning; aim), `shaken_off_now` from `shakenNow` / `G().pa.shaken`; coach {pitch_around, off_today, spot}.
- Load `engine_v14_bundle.json` with `EngineV14.load_bundle`; add both files to `build.py` (modules list :8 or a new
  mark; the bundle like `/*__DATA__*/`) and keep the `</script` guard. Seed: a whole number per call, logged.
- Switch in `makeCall()` :360 by level (hs/travel -> call_v14, else callV08) and keep the engineDown fallback; map the
  result (`call.pitch`, `call.intent`, `call.spot`) into `G().call` (`quad` today drives `SPOT`, `zoneSVG`, watch
  `locCode`, `pickBox`, `record` landing / matchup keys, `E.v08.locQuad`). `pickBox` grading (:1201) and `record()`'s
  V1.3-only bookkeeping (`swingExpectation`, `E.v08.takeStats/gradeStats`, `lookUpdate`, `landingRecord`) need V1.4
  equivalents or must stay off the V1.4 path without throwing.
- Tests: extend engine_down_e2e, logging_exact_test style proof; add engine_v14_test.js to test-app.sh.

H2 data:
- Per-pitch `strike_grade` 1-10 and `confidence_grade` 1-10: add to the pitch record (`PCDB.newPitch` db.js:251),
  `arsenalEditor` roster.js:575-576, Setup staff table index.src.html:1614, portal `roster/[pitcher]/page.tsx:63-64` +
  `actions.ts:61-72` + `me/[team]/actions.ts:36-45` + the player's form `me/[team]/[pitcher]/arsenal/page.tsx:41-42`, `packContents` roster.js:314, `learn.js` PITCH_KEYS :42 if
  snapshotted, `grade_history` field check (players_admin.sql:17) if they are history-tracked. Decide versus the check-in
  `conf[pitchId]` 1-10 (roster.js:614-620).
- Game-log fields `source, aim, shaken_off, inning, seed, engine version, bundle hash`: add in `record()` evBase
  :455-470 (version into `v` :460), `G().log` entry :569 if shown, `pc_report_event` allow-list (reports.sql:351) if
  players see them, `Ev` type report_data.ts:19, optional query columns via the trigger pattern of
  20261118000000_build1_logging.sql; tests logging_sync_test.js, schema_test.js, logging_exact_test.js.
- Eye on opponents: portal `opp_model.ts` (`RatingKey`/`RATING_KEYS`/`RATING_LABEL`/`RATING_WORDS` :7-15),
  `HitterEditor.tsx:45-52`, `import.js:235,260` (CSV), app hitter UI; decide how portal ratings 1-3 map to V1.4
  `opp_grades` 1-5 and to the existing app `grades.c/w/d` (1-5).
- History-summary cache: `EngineV14.summarize_history(pitches, B)` (engine_v14.js:397; pitches need kind, count
  {balls,strikes}, result in V1.4 names; summary carries bundle_hash and is refused under another bundle). Natural home:
  the `learned` store (ids like "v14p:<pitcherId>" / "v14h:<hitterId>"), refreshed in `learnAfterGame` roster.js:430 and
  boot :64-74, read when building the situation.

H3 setup and roster:
- Grade boxes: `arsenalEditor` roster.js:553-600 (+ game.css roster :479); Setup staff table :1602-1645.
- Game-start block (home/away, innings, opponent, lineup before first pitch): Setup "Game situation" row :1658-1667,
  `startPlanned` roster.js:1592, `ensureGameRecord` :288.
- HS/travel locked to 7 innings: `defaultInnings` :155, innings input :1662 (disable for hs/travel), `v08Inputs` :328,
  plan `buildPlan` gameplan.ts:43 and `GamePlanForm.tsx:111`, `startPlanned` :1612; V1.4 bundle `win.innings`.
- College levels off: level buttons :1595-1599, `LEVELS` :37, `teamPanel` roster.js:798, `startPlanned` level guard
  :1607, portal `gameplan.ts:8`, `levels.ts`, `games/opts.ts:19,31`, `new/page.tsx:39-41`. Saved setups/plans with a
  college level need a message, not a blank page.
- Lineup slots and opponent grades into the adapter: `S.setup.lineup`, `slotIdx()` :180, `hitterGrades()` :288 (today
  returns only non-3 c/w/d) and the hitter record (`DB.hitters`), `hitterGradeInputs` :1693.

H4 live call screen:
- Rewrite `callPanel()` :1034-1078 (call words from intent/spot instead of `SPOT[quad]` :670, `zoneSVG` :1150 for V1.4
  spots, why line from `result.why.line`, mix from `result.draw.close`), keep `.call-acts` ids/classes used by
  `watchRefresh` :780 and fold_e2e; shake-off `shakeOff` :626 feeds `shaken_off_now`; "Call my own" `pickBox` :1194
  becomes source "manual" with an aim; `entryPanel` :1218 / `record` :430 unchanged in result vocabulary;
  `logPanel`/`atBatList` `spotLower(l.quad)` :671 must accept V1.4 spots; watch `LOC`/`locCode` watch.js:45-52 and
  watch/bangle/pitchiq.app.js words; CSS in game.css :172-245 and :644-683 (first-screen fit tested by fold_e2e).
