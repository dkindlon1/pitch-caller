# Demo world, job S1: report (Dec 21, 2026)

Branch feat/demo-world, started from feat/analytics-a4 at 2b8c8e8f (the tip had not moved). S1 built no world and S2
was not started. Everything ran on the local Docker database only, with mail off, no Stripe and nothing pushed. The
details are in v14/seed/: NOTES_S1a.md (what A0 and A3 set), INVENTORY.md (the row-count command and every table's
source), SPIKES.md (the trial runs) and WORLD.md (the planned world, table by table, with amendments A1 to A21). The
trial scripts and their saved outputs are under v14/seed/spikes/.

S2 to S6 are the next build steps: S2 the games, S3 the people, uploads and stories, S4 the jobs and the checks, S5
removal and the walkthrough, S6 loading the demo onto the shared online test site ("dev"). Words used below: "the game app" is the iPad charting app the coaches use. "The jobs" are the two server tasks that
build reports and Projected numbers after games. "Called pitches" are the pitches PitchIQ itself called; a pitch the
coach picked by hand is not one. "The daily path" is the once-a-day run of the jobs for every team; "the end pass" is
one such run after all the games. "Stamping" is the database writing the current date and time on a record by itself.
"Tier lines" are the pitch counts (50, 100, 200) at which a Projected number moves from "not enough yet" to "early" to
shown. "Learned values" are what the app learns about each pitcher and hitter as games go by. "The page clock" is the
iPad's date and time, which the trial sets to each game's date.

## 0. What the world will hold (planned, WORLD.md)

5 organizations (Lakeview high school; Rivers travel with a 14U and a 16U team; Northfield, a D3 college; Summit, a D1
college; and a small lapsed high school organization), 6 teams, 64 pitchers, 60 games, about 7,000 pitches, about 110
bullpen sessions with about 2,750 pitches, and about 46 sign-in accounts. "The loop" means me, the automated builder
working from the spec; A0 and A3 are the earlier analytics jobs whose reports set the minimums. In the evidence column,
S1c to S1f are the sections of SPIKES.md with the same names.

## 1. The open questions

| Question | Answer | Evidence | What it changes in the spec |
|---|---|---|---|
| U1: can games go in through the real game app? | **Yes.** A 3-game high school season went through the game app with the frozen V1.4 engine, synced by the app itself: 350 pitches, every one called by the engine (17 of them re-calls after a shake-off), no page errors, no server errors, 53.7 s including a 24 s database reset. The existing test data does not use the game app: its games come from a simulator. | INVENTORY.md | The build needs a new driver for the game app: it must make coach picks the V1.4 way, remove the app's two sample pitchers, and keep each pitcher under his pitch limit (A7, A8; the pitch limit is a driver task, not an amendment) |
| U2: messy input (missing landing spot, missing contact quality) | **Accepted and stored.** On one game: no landing spot on 21 of 120 pitches (17.5%), no contact quality on 5 of 22 balls in play (22.7%). Contact quality only exists for balls in play, so 85.8% of all pitches have none by design. | SPIKES.md, S1d | The 25% target is measured over balls in play (A3) |
| U3: can the jobs run after each game on this machine? | **Yes.** The game app itself asks for the reports job after each sync that sent something up, and a local secret runs the daily path. No server errors. For the same 12 games, running the jobs after each game and running them once at the end gave the same results in every table compared (mail and recaps were empty in both, so they were compared only as empty; game pitches were compared pitch by pitch on their main fields, not as whole rows). | SPIKES.md, S1f | Use the app's own request after each game plus one pass at the end (A16). With the trial's random source fixed, two builds gave the same games (compared pitch by pitch on their main fields) (A4) |
| U7: college and D1 games | **The V1.4 app refuses them.** They can be charted through the same app with the V1.3 test switch (engine 1.3.5). | SPIKES.md, S1c | See section 2 (A1, A2) |
| U8: can dates be set back through the real path? | **Partly.** Everything the iPad writes takes the iPad's date. Everything the server writes takes the real date and time. | SPIKES.md, S1e | A final step that sets those dates directly (A5, A6); list in section 3 |
| U4: the velocity minimum | **100 fastballs, "early" until 200.** The spec says the loop set it; in fact it is Drew's ruling 4 (A12 corrects the spec). It is the same as the "missing bats" minimum, so **the tier table doesn't move.** One thing that does matter: the Projected counts include only called pitches, counted under the pitch actually thrown. | NOTES_S1a.md | The tier lines count called pitches only (A12) |

## 2. College and D1

The frozen V1.4 app turns college levels off ("College and pro games are turned off for now"). The only other way to
chart a college game in this code is the V1.3 test switch, which is marked as never to be used for real. Through that
switch the same app and sync charted a D3 game (121 pitches) and a D1 game (136 pitches) on the V1.3 engine (1.3.5).
The team page and dashboard loaded without errors, and Projected stayed hidden for both (no rows), as it should for
college. The saved output confirms the counts and the level-average lines ("D3 level average" on the D3 team, "D1 level
average" on the D1 team). The rest of the dashboard was seen only
on screenshots that were not saved in the branch.
One trap found: after sign-in, the iPad can stay on the high school level with V1.4 on, so a college team could be charted
with high school calls. The V1.3 mode also showed the D3 level on the D1 team. The build sets each team's level
itself.
The options:
- **A (recommended):** chart college games under the V1.3 switch and label them that way. This loses the V1.4 details on
  those games, and the demo shows college games that a real customer can't make on V1.4.
- **B:** a few college games early in the window, dated before the V1.4 release (so no college game is one a V1.4
  customer couldn't make), then bullpen uploads only. This gives thin college screens, and the
  totals drop to about 45 games and 5,050 pitches, below the spec's 6,000 to 8,000.
- **C:** uploads only. This gives no college games at all, and the read-only viewer and pitch-caller roles have little
  to see.

For reference, main's live app still runs an older engine (1.2.3). Nothing was changed.

## 3. Dates the build has to set directly

These come out with the real date and time and need a direct update. The risk for each is in SPIKES.md (S1e) and
WORLD.md (section 7):
- **When each record reached the server:** on every synced table. This holds only with the database's automatic stamping
  switched off for that update, and whether the dev site allows that is not verified. Every server change to a pitcher
  re-stamps it, so this date is set last, in S4, after every other server write.
- **When a person joined a team or linked to a pitcher:** set right after each account is made, because mail is owed only to
  people who had joined by the game: staff before the first game in S2, the under-13's parent in S2 before
  14U's games, players in S3 before the end pass.
- **Invite dates (made, used, cancelled):** only after use or cancel. Pending invites are dated Dec 20, which means they
  expire 14 real days later, on Jan 3, on dev too (A6).
- **Coach notes:** their "last changed" date also holds only with the stamping switched off.
- **Other server dates (seen in the trials):** sign-up and sign-in dates, when organizations and teams were made, terms
  accepted; and, set after the last job run, the jobs' own "built at" dates and the opponent suggestions' made and
  changed dates.
- **Server dates known from the code, not seen in a trial:** grade changes and their revert, proposals (made and
  decided), the season end, the lapse export and its stored file, admin log entries, the sign-in system's own log, the
  admin account, and the organizations' billing dates if the billing setup writes them; and the "last changed" date of about
  4 pitcher records that the server itself re-stamps (accepted proposals, the grade revert, the under-13's steps), which
  also needs the stamping switched off.
- **Dates that stay after Dec 20 unless Drew says otherwise:** the export download link expires 30 days after it is made,
  and the export file has its build date printed inside it. The spec's date check allows no exception, so A20 asks Drew.
- **Sign-ins:** every sign-in records the real time, and the S4 and S5 screen checks sign people in, so those records are
  dated again at the end of each such step.
- **Grades:** every pitcher's grades are confirmed in the app before the first sync; grades filled in later count as
  grade changes.
- **Not seen in a trial yet:** report mail (first made in S2), cancelled invites (S3) and frozen recaps (S4; they refuse any
  change, so their dates need the stamping switched off). The step that first makes each one confirms it. (Uploads, pitch versions, shared links and the under-13 and parent records
  take the real date by the code and are set directly too.)
- **When to check:** the date check runs at the end of S2 and again after S4, because the lock, the export and some
  decisions only happen later. The S2 check covers what the iPads and the account setup wrote (games, pitches, team documents, pitcher records other than the about 4 the server
  re-stamps, accounts, organizations, teams, members) (join and link dates are
  set before the jobs, as above); the remaining server dates (record sync times, grade history, re-stamped records, the
  under-13 and parent records, invites and the jobs' tables) are set in one final dating step in S4 and checked then.

## 4. Time

Measured on 12 games of a 3-pitcher team (plus the app's 2 sample pitchers, so 5 Projected rows): 622 s with the jobs after each game, almost all of it waiting for the Projected
job to finish (it doesn't say when it is done, so the trial waits for 20 s of quiet). That run also ran the daily path after
every game, so it waited twice per game; the recommended setup (A16) drops that, which should halve the waits (SPIKES' estimate: that setup was not run on its own). 123 s with one pass
at the end.
Estimated for about 60 games (bigger teams will take longer than the trial's): charting takes about 5.4 minutes on one browser (60 games at about 5.4 s, the average of the two 12-game runs; INVENTORY's earlier rough figure was 6 to 7), or about 2 minutes with the teams side by
side (running in parallel was not measured); each figure adds about 25 s for the reset. The whole build would take about 7.5 to 20 minutes with the jobs after each
game (the waits dominate, and this assumes no wait after college games, which have no Projected job), or about 4 to 9
minutes with one pass at the end.

## 5. Proposed amendments (none applied; details and effects in WORLD.md)

**Needed before S2** (the games, the messiness, the dates):
- A1: college through the V1.3 switch.
- A2: game volume. The tiers hold high school and travel to about 3,550 called pitches, which is about 33 games; with the
  lapsed team's 3, 60 games need about 24 college games. Games are spaced wider than the spec's "every 2 to 4 days" (Rivers still plays 2 or 3 games on tournament weekends).
- A3: the contact gap is measured over balls in play.
- A4: fix the random source, and leave the date-and-time fields and other server bookkeeping fields out of the check that a
  second build matches the first. S2 also tests pinning the page clock.
- A5: a final step that sets server dates directly. This reaches S3 and S4 too.
- A7: remove the sample pitchers and rename the app's "Our team" record on each iPad. Removing them in the app leaves a
  deleted record that still syncs, so the pitcher table holds 64 live pitchers plus about 12 deleted ones.
- A8: a driver that makes coach picks the V1.4 way.
- A9: mail rows are recorded as "no provider". A local fake mail service may show "sent", and nothing leaves the
  machine. **Mail risk at the dev load (read in the code, not tested):** those rows are retried the first time the jobs run on a site with a real mail
  provider, so they must be settled before the dev load (S6).
- A10: a fifth, small high school organization as the lapsed one. Its 3 games are charted in S2. In S4 it is locked and its
  export made, after the last job pass. It needs one extra admin account. "Data export sent" means the file and its
  record exist, with no mail. Its 6 pitchers get Projected cards (2 with early numbers, 4 "not enough yet"), so the
  counts include them. The spec's "about 60% linked" then holds over the four programs (55% over all 64 pitchers).
- A12: the tier lines count called pitches. "Not enough yet" means every pitch is under 50 (the spec says "most").
- A13: the bullpen-only pitcher counts as one of the "new" pitchers.
- A16: the app's own request after each game, plus one pass at the end. Players other than the under-13's parent join
  in S3, so their report mail comes only from the end pass.
- A17: there are too few "audit entries" to judge week by week.
- A19 (read in the code, not tested): some server actions stamp a pitcher with the real time, and after that an iPad edit dated in the window loses. That
  covers accepting a proposal, reverting a grade, and the under-13's record coming back after the parent's consent. So
  each of those is done after that pitcher's last iPad edit. The 6 grade changes are made on the iPad during S2, between
  games: an iPad only sends records newer than its own last sync, so a change made later but dated earlier would never
  be sent. The under-13 steps move from S3 to S2, before 14U's games.

**Needed before S3** (stories, accounts, uploads):
- A6: pending invites are dated Dec 20.
- A11: "one under-18 with parent approval pending" read as his public recap link waiting on his parent's approval, with
  the parent marked on his record.
- A14 (not tried yet): uploads go in through the app's own upload function, the one the site's upload page uses, called
  as the coach (not through the page itself, which needs a file per session); proposals are then made once per pitcher.
- A15: the frozen season recap covers every pitcher with games on that team in that season (the recaps themselves are made in S4).
- A18: one upload suggestion is accepted and one is left pending. The spec allows the detector to miss only for the
  slider, so if it misses the changeup or the curveball, the story check fails and S3 stops and reports.
- A21 (a softer check than the spec's): pitchers with no story are judged only if they threw 20 or more pitches in the
  last 3 weeks; with fewer, chance alone would fail them, so they are reported, not judged.

**Needed before S4** (Drew's pick):
- A20: the lapse export has two dates after Dec 20: the download link's expiry and the date printed inside the export
  file, which no update can reach. Either list both as exceptions to the date check, or set the expiry back (the link
  then shows as expired) and accept the date inside the file.

## 6. Go or hold

- **S2: go with changes.** Needs Drew's call on A1 (or B) and A2, plus A3, A4, A5, A7, A8, A9, A10, A12, A13, A16, A17
  and A19.
- **S3: go with changes.** After S2. Needs A6, A11, A14, A15, A18 and A21, plus A5, A10 (its 6 pitchers in the tier recount), A12, A13 and A19 where they reach
  S3.
- **S4: go with changes.** The job checks follow A16 and A14 (after each game, plus the end pass; not after each upload); the tier counts follow A12 and A13. The lapsed organization's end pass, lock and
  export (A10, which also moves the "lapsed organization is locked" check here from S3), the frozen recaps (A15) and the
  dating of the job tables (A5) happen here, the screens show no sample pitchers (A7), and the date check runs again (A5; A17 reads its audit count). The game check allows V1.3
  games on college teams only (A1). The export link date follows Drew's A20 pick.
- **S5: go with changes.** Sign-ins from the screen checks are dated again at the end (A5). The removal step must also remove the extra admin account and its log entries (A10); its counts
  include the about 12 deleted sample rows (A7) and the frozen recaps (A15).
- **S6 (not asked, noted):** the dev load needs the mail rows settled first (A9), and pending invites expire on Jan 3 (A6).

## 7. What the loop decided

- The planned counts the spec leaves open: invites (3 pending, 2 accepted late, 2 cancelled), about 6 grade changes, 6
  proposals (2 pending, 2 accepted, 2 rejected), about 110 bullpen sessions, about 34 opponents, about 25 coach notes,
  doubleheaders on 3 days; R14-07 as the under-13 and R16-06 as the under-18.
- The named pitchers' tiers and pitch totals; the games per team (Lakeview 15, Rivers 16U 10 and 14U 8, Northfield 18,
  Summit 6, the lapsed team 3); option B's example of 6 + 3 college games; the habit rate of about 3% coach picks (shake-offs
  and cross-ups are the trial driver's own, about 5% and 3%); the trial's 20 s wait; the story upload days (6 for three story pitchers, about 4 for the fourth); the lapsed team's split
  of 2 early and 4 not enough yet; the planned pitches per game (about 117 high school, 95
  to 105 travel, 130 college); the 8-point margin for "improves steadily"; the no-story check's form (A21); accepted proposals put on
  pitchers with no later iPad edits; suggesting the mail rows be marked "skipped" before the dev load, or the dev site run with no mail provider (A9; Drew
  picks).
- Recommending option A for college (Drew decides); the fifth, small organization as the lapsed one; one suggestion
  accepted and one left pending; the bullpen-only pitcher counted as one of the "new" (A13).
- The game spacing (Lakeview every 4 to 7 days, Rivers in weekend tournaments, Northfield 1 or 2 a week, Summit light).
- No daily-path run after each game, only the app's own request plus one pass at the end (A16).
- Each team's level set explicitly by the build (Summit as D1).
- Kept from the spec's own loop choice: the window is dated as a busy season, with no "fall ball" label.
- The Rivers coach has different roles on the two teams, as the spec says. He gets the roster switch on the team where he
  is pitching coach, so he can sync its roster.
- The readings of unclear spec items: "not enough yet" as every pitch under 50; "audit entries" as grade changes plus admin
  log entries; the under-18 case (A11); the prompt's "jobs" as the two server tasks (pitch versions are worked out when a
  page loads, not by a job).
- The optional local fake mail service (A9).
- In the trials only: the iPad page's random source was fixed, with no app file changed. The trial password is new and
  random for each run and is never stored.

## 8. Not verified

- Pinning the iPad's date and time in the trials (S2 tests it).
- Built in S2 and not tried in S1: the V1.4 coach-pick driver, per-pitcher pitch limits and relievers brought in by them (S1 changed pitchers only at a set inning), the bullpen-only
  pitcher, the 2 partly charted games, removing the sample pitchers, and the grade changes through the app.
- Built in S3 and not tried in S1: proposals made and decided, the grade revert, and accepting an upload suggestion.
- That coach picks add about 3% to the raw pitch totals (planned, not measured).
- The messy-input rates come from one game (22 balls in play, so one ball moves the rate by 4.5 points).
- College games saving their game record ("pack") as high school games do (expected from the code, not measured), and the V1.3 app's number of innings
  for college.
- Report mail volume and its dates; the dates on frozen recaps, the season, uploads, pitch versions, shared links, exports
  and admin log entries.
- The under-13 steps from start to finish; the roster switch for a pitching coach; the lapse and export path; the upload
  page on the site, and the upload function A14 uses.
- The re-stamping rule in A19 and the mail retry risk in A9 (both read in the code, not tested).
- Setting sign-up dates, and switching the stamping off, on the shared online test site (dev).
- The suggestion detector catching the planted changes (the spec allows it to miss).
- Running teams in parallel (memory and time); skipping the wait after college games.
- Whole game-pitch rows in the repeat check (only their main fields were compared); mail and recaps between the two job
  orders (both were empty).
- The college dashboard sections other than the counts and the D3 and D1 average lines (screenshots only).
- The cause of one small difference in learned values seen once, in a 12-game pair that was later replaced.
- All 60-game times (estimates).
- No travel game was charted in S1: every V1.4 trial was a high school team. The code allows travel (it is one of the two
  levels the app takes, with 7 innings for every level), but Rivers' 18 games and the 95 to 105 pitches a travel game are
  untried until S2.
- The 20 s quiet wait for the jobs was judged on a 3-pitcher team; bigger teams may need longer.
- Learned rows from the college games (the old-engine path); S2 checks them as it checks game records.
- Pending invites also expire in any local rebuild made on or after Jan 3 (the expiry uses the real date).
- That the game app never saves the under-13's record after his release (a save would carry the faked date and lose to
  the server's copy); S2 checks his record after 14U's games.
- Coach notes go in directly with the stamping switched off, because the notes' own stamp resets both dates otherwise
  (read in the code).
- Read in the code, not tried: the season recap freeze, cancelling an invite, the local fake mail service, and the
  lapsed team's Projected rows before the lock.
- Doubleheaders (the trial finds a game by its date), the game synced a day late and the game ended the next morning:
  none was tried in S1.

## 9. Checks run at the end

Run fresh at the end of S1, on Dec 21, 2026, at commit 56a81629 (output pasted, trimmed to the last lines):

```
== hashes (start)
same  engine     db308edfe375b4420271664559a3b2f85a865bca7d4cac1384b80d414ac48ca0
same  bundleOwn  09a3ab6a95e30123a7e323de9a7e12a1dbfc722982eabe0c1f8d47629014a25d
same  bundleFile cbe488ab24fe2c54afbda71333307fb031c3ed51033f46bb0f32b415e0dc7705
engine and bundle unchanged
== python tests_guard_2026.py
  ok   check_season 2026 raises
  ok   check_season 2025 passes
  ok   pandas column with 2026 raises
0 failures
== node app/engine_v14_test.js
ok   97 a coach chase spot at 0-0 is honored with the normal mix ...
ok   98 no coach choice ... START's result exactly ...
ALL TESTS PASSED
== hashes (end)
same  engine     db308edf...  same  bundleOwn  09a3ab6a...  same  bundleFile cbe488ab...
engine and bundle unchanged
== git status --short
(empty: nothing uncommitted)
== existing files changed since 2b8c8e8f (git diff --stat --diff-filter=MDR)
(none)
== new files since 2b8c8e8f
73 files changed, 11484 insertions(+); all under v14/seed/ except the three docs files the prompt asked for:
docs/PLAN_demo_world_seed_2026-12-21.md, docs/REPORT_demo_world_S1_2026-12-21.md, docs/SPEC_demo_world_seed_2026-12-21.md
```

- Branch feat/demo-world started from feat/analytics-a4 at 2b8c8e8f (the tip had not moved). Nothing was pushed; no main,
  no tags, no Vercel, no Stripe, mail off; local Docker database only. Every site server the trials started was stopped by
  its own process id; none is listening now.
- Reviews: S1a/S1b two clean in a row (round 3); SPIKES.md two clean in a row (round 5); WORLD.md two clean in a row
  (round 14); this report two clean in a row (round 10). After each clean pair only wording nits and "not verified" lines
  were added, and those later edits were not reviewed again.
- Not run: no world was built (S1 builds none, by the prompt); S2 was not started.
- This copy will be the same as v14/seed/REPORT_demo_world_S1_2026-12-21.md.
