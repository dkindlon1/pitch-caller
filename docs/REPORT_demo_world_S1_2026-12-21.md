# Demo world, job S1: report (Dec 21, 2026)

Branch feat/demo-world, started from feat/analytics-a4 at 2b8c8e8f (the tip had not moved). S1 built no world; S2 not
started. Everything ran on the local Docker database only. Mail off, no Stripe, nothing pushed. Details: v14/seed/NOTES_S1a.md,
INVENTORY.md (D1), SPIKES.md, WORLD.md (D2); scripts and saved outputs under v14/seed/spikes/.

## 1. The unknowns

| | Answer | Evidence | What it changes in the spec |
|---|---|---|---|
| U1: can games go through the real path? | **Yes.** A 3-game HS season through the real game app (frozen V1.4 engine, bundle 09a3ab6a…) and its own sync: 350 pitches, all called by the engine, 0 page errors, 0 failure lines, 53.7 s including a 24 s database reset. The existing test seed does **not** use the game path (its events come from a simulator). | INVENTORY.md; spikes/out/s1b.* | D4 needs a new driver under v14/seed/ (coach overrides need the V1.4 pick; the app's sample pitchers must be removed; per-pitcher pitch limits) [A7, A8] |
| U2: messy input at the charting step | **Accepted and stored.** One game: no landing cell on 21 of 120 pitches (17.5%), no contact on 5 of 22 balls in play (22.7%). Contact only exists on balls in play, so 85.8% of all pitches have none by design. | SPIKES.md S1d | D5's 25% is read over balls in play [A3] |
| U3: jobs once per game, locally | **Yes.** The app itself POSTs the reports run after each sync; a local CRON_SECRET runs the cron path. 0 failure lines. Per game and one pass at the end give **the same 9 tables** for the same 12 games. | SPIKES.md S1f; s1f_compare12.txt | Use the app's own POST per game and one cron pass at the end [A16]; seed the page's random source for repeatable builds [A4] |
| U7: college and D1 | **Refused by V1.4** (blocker "level"). Charted through the same app under the V1.3 test switch (engine 1.3.5). | SPIKES.md S1c | See the paragraph below [A1, A2] |
| U8: backdating through the real path | **Partly.** Everything the iPad writes takes the faked date; every server-written date takes the real now. | SPIKES.md S1e | A final dating step with direct updates [A5, A6]; list below |
| U4: velocity minimum | **100 fastballs, "early" until 200** (Drew's ruling 4, not a loop choice as the spec says). Same as missing bats, so **the tiers don't move.** Note: Projected counts only PitchIQ-called pitches, by the pitch thrown; coach-called pitches don't count. | NOTES_S1a.md; web/lib/projected.ts:40-41; projected_input.ts | Tier lines are on called pitches [A12] |

## 2. College and D1

The frozen V1.4 app turns college levels off (app/v14_game.js:17, "College and pro games are turned off for now"). Nothing
else in this tree charts a college game except the V1.3 test switch, which is marked "never set in use". Through that switch
the same app and sync charted a D3 game (121 pitches) and a D1 game (136 pitches), engine 1.3.5, no bundle. The portal's
team page and dashboard showed Now, History and the D3 averages; Projected stayed hidden (0 rows), as it should for college.
One trap found: after sign-in the iPad's level can stay "hs" with V1.4 on, so a college team could be charted with HS calls;
the build must not do that. Options: **A** (recommended): chart college games under the V1.3 switch, labelled as such. It
loses: no V1.4 fields on those games, and the demo shows college games a real customer can't make in V1.4. **B**: a few
college games early, then uploads only. It loses: thin college screens, and the totals drop to about 45 games and 5,050 pitches.
**C**: uploads only. It loses: no college games at all. The engine in main's live app is older (1.2.3). Nothing was changed.

## 3. Date columns that need a direct update

synced_at (and sync_xid, synced_by) on every synced table: only with triggers off, because pc_stamp overwrites them.
members.added_at and player_links.linked_at: before the jobs run, because mail is owed only to people who joined by the game.
invites.created_at / used_at / cancelled_at: only after use or cancel. Pending invites are set to Dec 20 and expire 14 real
days later, on Jan 3 [A6]. Also: auth.users and auth.identities / sessions / refresh_tokens dates, organizations.created_at,
programs.created_at, legal_acceptances.accepted_at, report_notes (pc_note_stamp), grade_history.changed_at,
proposals.created_at, and the job tables' built_at / created_at / updated_at (after the last job run).
Risk per column: SPIKES.md S1e. Not measured yet: report_mail, recap_versions (frozen rows block every update), seasons,
uploads, pitch_versions, recap_shares, exports, admin_audit and the minors tables.

## 4. Time estimates (the loop's, from the 12-game runs)

Measured: 12 games with jobs per game took 622 s, almost all of it waiting for the projection job to go quiet. One pass at
the end took 123 s. For about 60 games: charting about 5.4 minutes on one browser, or about 2 minutes with the teams side
by side. The whole build would be about 7.5 to 20 minutes with jobs per game (the waits dominate), or about 4 to 9 minutes with one pass
at the end. Per game and one pass at the end give the same tables.

## 5. Proposed amendments (WORLD.md, ordered by what they block; none applied)

Blocks S2: A1 college via the V1.3 switch; A2 volume (the tiers hold HS/travel to about 3,550 called pitches, so 60 games
need about 24 college games; Lakeview every 4 to 7 days); A3 contact gap over balls in play; A4 seed the page's random source and
drop clock columns in D3; A7 remove sample pitchers; A8 a V1.4 coach-pick driver; A10 a fifth, small lapsed org (3 games,
all job runs, then the lock by direct update and the export through the admin action; one extra admin account); A12 tier lines
on called pitches, "not enough yet" = every pitch under 50; A13 the bullpen-only pitcher is one of the "new"; A16 the app's own
POST per game plus one end pass; A17 D5c's audit entries are too few to judge per week; A19 two server stamps with the real
now beat the iPad's faked clock (accepting a proposal; flagging a minor), so the under-13 is flagged while his record is still
the placeholder, before 14U's games (moves part of D6 from S3 to S2).
Blocks S3: A5 a final dating step (also reaches S2's D5c); A6 pending invites dated Dec 20 (they expire Jan 3, also on dev);
A9 report_mail rows recorded "no_provider". **Mail risk at the dev load:** those rows are retried the first time the jobs
run on a site with a real mail provider, so they must be settled before D13. A11 the under-18 case; A14 uploads by direct
insert; A15 the frozen season recap covers every pitcher in it; A18 R16-01's suggestion accepted, R14-01's left pending.

## 6. Go / hold

- **S2: go with changes:** needs Drew's call on A1 (or B) and A2, plus A3, A4, A7, A8, A10, A12, A13, A16, A17 and A19.
- **S3: go with changes:** after S2; needs A5, A6, A9, A11, A14, A15 and A18.
- **S4: go with changes:** the tier check must count the way projected_input.ts does (A12).
- **S5: go**, once S2 to S4 pass.

## 7. Decided by the loop

- The tier assignment of named pitchers and their totals; per-team game counts; the 8-point improver margin.
- Option A recommended for college. The fifth, small org as the lapsed one. R16-01 accepted and R14-01 left pending.
- Rivers' coach (different roles, as the spec says) gets the manage_roster switch on 14U, where he is pitching coach,
  so he can sync that roster.
- The S1 harness seeds the page's crypto.getRandomValues (an init script; no app file changed). The spike password is random
  for each run and never stored.
- "Not enough yet" read as every pitch under 50; D5c's "audit entries" read as grade_history plus admin_audit.
- The jobs paragraph treats the prompt's "five jobs" as the two routes (reports, projections); pitch versions are not a job.

## 8. Not verified

- V1.3 college games writing packs (expected from the code, not measured).
- report_mail volume and its date columns; recap_versions, seasons, uploads, pitch_versions, recap_shares, exports and
  admin_audit dates; the minors flow end to end; the lapse and export path; the upload action in the site.
- Writes to auth.users dates, and switching triggers off for synced_at, on the hosted dev project.
- The manage_roster switch for a pitching coach; the under-13 flow done while his record is the placeholder; accepted
  proposals after the pitcher's last iPad edit.
- The detector catching the planted jumps (allowed to miss).
- A cause for the one-time third-decimal difference in learned values in the superseded 12-game pair.
- The 60-game times (estimates only).

## 9. Checks run at the end

(Filled in below after the final runs.)
