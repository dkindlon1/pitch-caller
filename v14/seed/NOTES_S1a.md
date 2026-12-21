# S1a: what the A0 and A3 work says, and what the existing seeds and simulators do

Demo world, job S1, step S1a (Dec 21, 2026). Read only. Branch feat/demo-world from feat/analytics-a4 at 2b8c8e8f
(the tip had not moved). Engine db308edf…, bundle 09a3ab6a… (v14/analytics/a1/hashes.js: "engine and bundle unchanged").

## 1. Where the A3 "report" is

There is no docs/REPORT_analytics_A3_*.md: it is not in this tree and not in any commit on any branch
(`git log --all -- 'docs/REPORT_analytics_A3*'` is empty). A3's results are recorded in v14/loop/SUMMARY.md (Drew's
rulings and the A3b, A3b-recal and A3c to A3e results), v14/analytics/a3/PASS_RULES_a3a.md, PASS_RULES_a3b.md,
PASS_RULES_a3b_recal.md, DEFINITIONS_a3b.md, and the code they built (web/lib/projected.ts, web/lib/projected_view.ts).
The numbers below are read from those, each with its line.

## 2. The minimums (exact)

| What | Minimum | "Early" until | Source |
|---|---|---|---|
| Command (strike grade +1), per pitch | 50 pitches of that pitch | 100 (double) | web/lib/projected.ts:40-41 (`MIN.command = 50`, `EARLY_UNTIL = 2 * MIN`); SUMMARY.md:1525 (ruling 6) |
| Missing bats (confidence grade +1), per pitch | 100 pitches of that pitch | 200 (double) | projected.ts:40-41; SUMMARY.md:1525 |
| Velocity (+2 mph), fastballs only | 100 fastballs (of that fastball) | 200 (double; the same `EARLY_UNTIL` applies to every lever) | projected.ts:40-41, 169; SUMMARY.md:1555 (ruling 4), 1567 |
| Now and History stats (any share) | 10 of its denominator; under that the count and "not enough yet" | (no "early" tag) | web/lib/dash_now.ts:8-9; A0 report question 4 (docs/REPORT_analytics_A0_2026-12-17.md:40) |

Under its minimum a Projected lever shows its count and "not enough yet", never a number (projected.ts:17-18,
213-216). The card's labels repeat the same minimums (projected_view.ts:19, `MIN_VIEW`).

**Velocity's minimum and its reason.** Drew's ruling 4 (fourth set, SUMMARY.md:1555): velocity stays in v1, its ranges
are never narrowed (W = 1, projected.ts:58), and its pass rule is coverage of at least 77% at every size from 100
fastballs up; "the minimum is 100 fastballs unless coverage at 100 fails that rule". The re-verify measured 79.4 to
88.4% (SUMMARY.md:1567, "Rule 5 ... PASS ... minimum stays 100 fastballs"). The ruling gives no separate reason for
the number 100 itself; it sets 100 as the floor unless coverage fails there. The reason it does give is for the ranges:
the simulation's truth is the same HS association being fitted, so it cannot see model error, and "wider is the safer
side" (SUMMARY.md:1555). (The loop's reading, not Drew's words: sizes under 100 were never judged, so nothing supports a
lower floor.) Earlier, in A3b, velocity already used 100 as its floor (v14/analytics/a3/summary_a3b.mjs:41 sets velocity: 100; its size was taken from the missing-bats sizes, PASS_RULES_a3b.md:45-46;
at 25 and 50 the verify table shows "not enough yet (under the minimum)", v14/analytics/a3/out/a3b_verify_summary.txt:15-16),
and no size passed (runs-per-7 coverage 85.4 to 86.5%, over the 83% band then in force: "MINIMUM FAILS" at 100, 200 and 400, and "none of
100/200/400 holds rule 3", a3b_verify_summary.txt:17-19, 34; SUMMARY.md:1546), so the loop proposed nothing. Ruling 4
kept 100 under its own rule. (The spec says velocity's minimum is one "the loop set": it is Drew's ruling 4.)

**A0's own figures behind 50 and 100** (REPORT_analytics_A0_2026-12-17.md:40, 127-147): at 25 pitches neither range was
honest; command passed A0's rules at 50, 100 and 200, missing bats at 100, 200 and 400. A0 also kept 10 pitches as the
floor for Now and History.

## 3. What this changes in the spec's tier table (U4)

**What is counted.** Projected's counts are not all of a pitcher's pitches. Only pitches PitchIQ called are used
(the event's source "engine"; a coach's own pitch, source "manual", or a pitch logged without a call is left out),
each is counted under the pitch actually thrown (a cross-up counts for the pitch thrown), and only rows with a count, a
call's intent, a hitter side, a known result and a pitch the engine knows in his arsenal are used (web/lib/projected_input.ts:1-6, 37-46; projected.ts:76-79, 164-165). Every
tier line below is a line on those counts. A pitcher with coach overrides needs more raw pitches than the line.

The spec's tiers already use command 50 / missing bats 100, "early" until double. Velocity adds a third lever with a
minimum of 100 fastballs, early until 200. That is the same size as missing bats, so **it does not move any tier**:

- "full" (at least one lever past early): 100+ of one pitch. Command passes "early" at 100, so any pitch with 100
  or more makes the pitcher "full" (missing bats and velocity reach "shown" only at 200, so they never decide a tier).
- "early" (past a minimum, not yet double): his busiest pitch has 50 to 99. (Missing bats and velocity start at
  100, which already makes him "full", so for this tier only command counts.)
- "not enough yet": under 50 of every pitch. The spec says "under the minimums on most pitches"; this is the
  stricter reading, needed so he isn't "early" on one pitch (flagged in the world file).
- "new": under 10 pitches in all. Every Now and History share then shows "not enough yet" (a share needs 10 of its
  own denominator, dash_now.ts:8-9; with under 10 pitches no denominator can reach 10).

One consequence for the world file, not a change: a "full" pitcher with 100 to 199 fastballs shows command "shown" on
the fastball but velocity and missing bats "early" on the same pitch. That is real and fine; it means "full" pitchers
show mixed states on the card. A pitcher only reaches "shown" on every lever of his fastball at 200+ fastballs.

Other A0 points that bear on the world (not tier changes):
- Contact quality is asked only at input level 2 and up, and only on balls in play (A0:65; app/chart_driver.js
  `S.setup.inputs >= 2`). So "25% of pitches with no contact quality" can only mean balls in play: see S1d.
- The landing cell is an optional tap; called-vs-landed command needs a V1.4 spot map (A0:67-68, 71-72).
- The automatic pitch-version suggestion can fire on the 4th upload (A0's word; the code works on upload days,
  dash_history.ts:102-107) with that pitch at the earliest, each upload with
  at least 5 of that pitch; it caught a 6-inch up-down jump 70% of the time and a 6-inch side-break jump 40%
  (A0:200-206). A sweeper-to-gyro slider change is mostly side break. The spec's planted change needs at least 4
  uploads with 5+ sliders for the suggestion to be possible at all; the manual mark stays the main path.
- The season seed was not used by A0: "it charts college games through the V1.3 path" (A0:259).

## 4. The existing seeds and simulators

| File | Used by | What it does | Path |
|---|---|---|---|
| web/tests/dash_seed.js | the access and trigger suites (dash_access, projected_access, projected_trigger, projected_job, perceived_access, pitch_versions_access e2e; checked by grep), and other dashboard tests and projected_seed.mjs | resets the local database, makes 4 accounts, 2 HS organizations and teams, 8 simulated pitchers; games and events from v14/analytics/a1/sim_games.js and v14/analytics/a2/sim_history.js sent through `pc_push` (the app's own sync function) as the coach; uploads and upload pitches inserted straight into the tables; invites, a share link and version marks through the app's own functions; a few direct writes (billing and programs.status updates, legal_acceptances inserts, the recap_shares.approved_at update) | mixed: see INVENTORY.md |
| v14/analytics/a1/sim_games.js, v14/analytics/a2/sim_history.js | dash_seed.js and the dashboard tests | a deterministic event writer: it writes events in the shape the game app logs for a V1.4 pitch. It does **not** run the game app or the engine: calls, results and spots are drawn by its own code | not the real game path |
| web/tests/season_seed.js | Build 1 reports, screenshots | resets, makes a D3 college team with 8 accounts, and charts 13 games **through the real game app** in a browser (Playwright), with the browser's clock set to each game's date, then runs the reports route with a local CRON_SECRET and a fake mail server. It sets `window.PC_V13_LEVELS = true`, the test-only switch that brings back the V1.3 app for college levels (app/index.src.html:133-136) | real path, but the V1.3 engine |
| app/chart_driver.js (`playGame`) | season_seed.js, reports_e2e.js, app/logging_exact_test.js, app/opponent_exact_test.js, drift tests | inside the game page: the app's own `makeCall`, `shakeOff`, "Call my own", `changePitcher`, `record`, `finishGameRecord`, `learnAfterGame`; only each pitch's result and landing are drawn, from the V1.3 engine's `outcomeProbs` with the pitcher's true grades. Options for gaps at the input: `pNoLoc` (no landing tap), `pNoContact` (no contact on a ball in play) | real path (the app's own calls); written for the V1.3 app |
| web/tests/v14_game_e2e.js | H6 | one 7-inning HS game and a 2-inning game through the V1.4 app by clicking the on-screen buttons from a hand-written plan | real V1.4 path, but scripted, not a simulator |
| web/tests/projected_seed.mjs | A3e screens | adds Projected pitchers on top of dash_seed (refuses a second run) | (not inventoried here) |

**V1.4 and levels.** The V1.4 game app calls high school and travel ball only: `LEVELS_ON = ['hs', 'travel']`
(app/v14_game.js:17); any other level shows "This level is turned off" and the game can't start
(app/v14_game.js:71 returns the message "College and pro games are turned off for now…"; app/index.src.html:1115, 2211). The V1.3 app for college comes back only under the test switch,
which the code says is "Never set in use" (app/index.src.html:135). S1c runs this.

**The background jobs** (web/app/api): `/api/reports/run` (GET with `Authorization: Bearer $CRON_SECRET`: every team;
POST with the token of any member with a role on the team, the team being active: that team, route.ts:51-56) runs outing and game-summary emails, final recaps (recap_versions), opponent
suggestions (opp_suggestions), outcome findings (outcome_findings) and baselines (peak_baselines), then calls
`/api/projections/run` over HTTP after its answer (projections). `/api/cron/retention` is the daily retention cron.
**There is no pitch-version job**: suggestions are computed when the dashboard loads (web/lib/dash_history.ts:107, 198)
and stored only when someone marks one (`pc_pitch_version_mark`) or dismisses one. The prompt's "baselines, findings,
pitch versions, projections" are therefore two routes, not five jobs.

**A date rule that matters for backdating** (web/lib/report_jobs.ts:104-118, 145): an outing or game-summary email goes
only to a person who joined the team on or before the game's end (`members.added_at`, and for a player
`player_links.linked_at`). Accounts made at build time "joined" now, so backdated games would never be mailed (or
recorded in report_mail) unless those two columns are backdated too. S1e measures it.
