# Demo world S2c to S2e: report (Dec 22, 2026)

Branch feat/demo-world. Build A and the stop are commit 99ba6ef9; the review fixes and this report are in the commits after it (the job started from a4b9410b, the rulings commit). Local Docker Supabase only;
mail off; nothing pushed. Engine db308edf… and bundle 09a3ab6a… were unchanged at the start and the end of every run.

## Result: HOLD. Stopped in S2c, at the full build

The prompt says: "if any floor (improvers 60 pitches in each window, sliders 30, A21) or tier can't be met, stop and
report." The first full build (build A) shows two of them can't be met. A third problem, in the dating step, turned up in review:

1. **L05 (Mason Grady) threw 17 sliders, not 30.** The engine called his slider much less often than the pilot showed:
   2 of 22 in his first game, 17 of 144 over the season (12%). The pilot's 32% came from only 34 pitches, so the
   schedule used the shares for a 3-pitch arsenal (32%). At 12%, 30 sliders would need about 250 pitches. His
   fastball would then pass 99 and he would no longer be "early". So the floor and the tier can't both be met. I did not
   force sliders through coach picks.
2. **R16-03 (Brady Klein) ended "full", not "early".** He threw 295 pitches (build A's plan gave him 205; WORLD.md's total is 150), with 175 PitchIQ-called
   fastballs. He was the last pitcher in two games that ran long (96 in R16-01, planned 64; 73 in the partly charted
   R16-09, planned 24). A last pitcher stays in until the limit, so he takes whatever the game runs over.
3. **D5c fails: 137 seed values are still dated Dec 22, the real build time.** There are two gaps:
   - 126 values in 63 learned rows sit inside the documents, in served.at and profile.at. The dating step moved only
     top-level document keys, and the first check.js looked only there too, so it said PASS. Review 1 found this.
   - 11 sign-up rows in the auth audit log name the user in payload.traits.user_id, not actor_id. The dating step and
     check.js both picked rows by actor_id, so these were skipped. Review 2 found this.

   Both gaps are fixed in check.js, and it now fails as it should. The dating step has code for both, not built. That
   step is now stopped, with two other defects open (see Decided by the loop, Dating).

The A22 pass chance behind the plan (88.0%) assumed L05 throws about 45 sliders at 32%. Redone the same way with his
measured 12% (about 17 sliders), it is **about 79%, under the 85% bar**. That is a rough figure (mine, not a script
line), but any fix for L05 has to bring it back over 85%.

So S2d (dating) ran inside build A, but S2e did not run. D3 (two builds) is **not run**.

## Checks (independent script v14/seed/check.js, on build A; full output in v14/seed/out/s2c_check_buildA.txt)

The script reads only the database. The one exception is the "planted true grades" line: the true grades come from
the driver, and the app doesn't store them, so that line reads the build's own pitch log.

| Check | Result | Output |
|---|---|---|
| D3 two builds match | **not run** | stopped before S2e. v14/seed/dump.js has only run against build A's database (29 tables with rows), which shows nothing about whether two builds match. Reviews fixed two ways it would have reported false differences |
| D4 every game has events, a pack version, learned rows | PASS | 60 games, 0 without events; 60 packs; 251 learned rows, none missing |
| D4 no event type the app never writes | PASS | pitch 8,066, play/correct 348, play/sub_pitcher 186 |
| D4 engines | PASS | HS and travel: V1.4 1.4.0, bundle 09a3ab6a, 4,264 engine plus 119 coach's own; college: V1.3 1.3.5 only, 3,683 |
| D5 landing-cell gap 12 to 18% | PASS | 1,240 of 8,066 (15.4%) |
| D5 contact gap 22 to 28% of balls in play | PASS | 355 of 1,410 (25.2%) |
| D5 2+ partly charted games | PASS | Lakeview Nov 10 (4 of 7), Rivers 16U Dec 5 (3 of 7) |
| Outings within the pitcher's cap | **FAIL** | R16-03 96 of 95 on Oct 3. The cause was the old 6-pitch margin. Now fixed (see below); not rebuilt |
| Rest days, doubleheaders | PASS | everyone rested (Pitch Smart, by pitches actually thrown); nobody pitched both games of a doubleheader |
| A2: a game Dec 14 to 20 per team (not the lapsed team) | PASS | all five |
| Floors | **FAIL** | improvers L03 69/66, L04 65/65, R16-02 77/63 (need 60/60); sliders R16-03 68, **L05 17** (need 30) |
| D5b A22 stories on zone % | PASS | all five meet their margins (table below) |
| D5b planted true grades exact | PASS | every pitch of the five: L03 190, L04 130, R16-02 178, L05 144, R16-03 295 |
| D5b injured R16-04 | PASS | no game Oct 25 to Nov 7; games Oct 3, 11, 24, Nov 14, Dec 5, 19 |
| D5b A21 no-story band | PASS | 8 judged, none outside two standard errors |
| D5b tier counts (counted as projected_input.ts counts) | **FAIL** | R16-03 full, not early (busiest 175) |
| D5c nothing after Dec 20 | **FAIL** | 137 values, dated Dec 22 (the real build time): 126 in 63 learned rows (doc.served.at, doc.profile.at) and 11 sign-up rows in auth.audit_log_entries. Every date, timestamp and bigint *_at column of every seed row was checked, and every date-like number or string at any depth of the `doc` columns |
| D5c nothing before Aug 1 | PASS | none |

Planted stories, zone % (strike % for information only):

| Pitcher | Zone %, first 3 weeks to last 3 (located of all) | Margin | Strike % |
|---|---|---|---|
| L03 Owen Mercer | 38.5 (52 of 69) to 60.0 (55 of 66) | +21.5, needs +8 | 49.3 to 68.2 |
| L04 Isaac Turner | 31.5 (54 of 65) to 61.8 (55 of 65) | +30.3 | 35.4 to 63.1 |
| R16-02 Tyler Quinn | 44.4 (63 of 77) to 52.7 (55 of 63) | +8.3 | 49.4 to 49.2 |
| L05 Mason Grady, slider | 25.0 (12 of 17) vs teammates' sliders 35.8 (307 of 370) | 10.8 under, needs 5 | 23.5 vs 45.7 |
| R16-03 Brady Klein, slider | 24.6 (57 of 68) vs teammates' 35.4 (263 of 314) | 10.8 under | 36.8 vs 47.5 |

L05's margin rests on only 17 sliders.

**D5c per week** (the week starts on the date shown; weeks with nothing are left out):

| Week of | Games | Uploads | Invites used | Sign-ups | Audit entries (grade history) | Report mail rows |
|---|---|---|---|---|---|---|
| Aug 24 | 0 | 0 | 0 | 2 | 0 | 0 |
| Aug 31 | 0 | 0 | 0 | 3 | 0 | 0 |
| Sep 7 | 0 | 0 | 2 | 2 | 0 | 0 |
| Sep 14 | 0 | 0 | 3 | 3 | 0 | 0 |
| Sep 28 | 7 | 0 | 0 | 0 | 0 | 15 |
| Oct 5 | 7 | 0 | 1 | 1 | 0 | 12 |
| Oct 12 | 6 | 0 | 0 | 0 | 1 | 13 |
| Oct 19 | 5 | 0 | 0 | 0 | 1 | 10 |
| Oct 26 | 4 | 0 | 0 | 0 | 1 | 11 |
| Nov 2 | 3 | 0 | 0 | 0 | 1 | 8 |
| Nov 9 | 6 | 0 | 0 | 0 | 2 | 14 |
| Nov 16 | 3 | 0 | 0 | 0 | 0 | 8 |
| Nov 23 | 2 | 0 | 0 | 0 | 0 | 6 |
| Nov 30 | 7 | 0 | 0 | 0 | 0 | 15 |
| Dec 7 | 4 | 0 | 0 | 0 | 0 | 9 |
| Dec 14 | 6 | 0 | 0 | 0 | 0 | 14 |

All 135 report mail rows have the status no_provider, because mail is off. Uploads come in S3.

**Columns set directly by the dating step (A5).** Seed rows only, updated by primary key:
- People step: auth.users created_at, updated_at, email_confirmed_at (10); auth.identities created_at, updated_at (10);
  legal_acceptances.accepted_at (20); organizations.created_at (5); programs.created_at (6); members.added_at (11);
  invites created_at, used_at (5).
- Games step: auth.audit_log_entries.created_at 151; auth.identities.last_sign_in_at 11; auth.mfa_amr_claims
  created/updated_at 17; auth.refresh_tokens created/updated_at 84; auth.sessions created/updated_at 17 and
  refreshed_at 6; auth.users last_sign_in_at 11 and updated_at 6; synced_at on catchers 12, events 8,600, games 60,
  hitters 208, learned 251, packs 60, pitchers 76, teams 31; grade_history.changed_at 6;
  guardian_consents.consented_at 1; invites created_at 1 and used_at 1; members.added_at 1;
  minor_releases.released_at 1; minors.flagged_at 1; opp_suggestions created/updated_at 229;
  outcome_findings.built_at 246; peak_baselines.built_at 63; projections.built_at 38; report_mail.created_at 135;
  player_links.linked_at 1; pitchers.doc top-level clock keys 1. Missed: nested stamps in 63 learned documents, and 11 sign-up audit rows (see result 3).
- Triggers: the user triggers on catchers, events, games, guardian_consents, hitters, learned, minors, packs, pitchers
  and teams were turned off for these updates and turned back on. The check afterwards read every one as "O"
  (enabled); triggersBackOn true; no fallbacks.

## What was built (build A, plan sha256 6ef34792…)

| Team | Games | Pitches | Pitchers who pitched | Strike % range (30+ pitches) | Zone % range (30+ located) |
|---|---|---|---|---|---|
| Lakeview Varsity (HS) | 15 | 1,775 | 13 | 38.9 to 61.0 (10) | 41.9 to 57.9 (10) |
| Northfield (college D3) | 18 | 2,740 | 16 | 52.5 to 68.1 (16) | 43.0 to 65.3 (16) |
| Pinecrest (HS, lapsed) | 3 | 332 | 6 | 55.4 to 69.7 (5) | 48.8 to 69.0 (5) |
| Rivers 14U (travel) | 8 | 827 | 9 | 53.0 to 73.3 (6) | 51.0 to 70.4 (6) |
| Rivers 16U (travel) | 10 | 1,449 | 9 | 47.8 to 65.6 (8) | 43.3 to 64.6 (8) |
| Summit (college D1) | 6 | 943 | 10 | 49.2 to 63.4 (8) | 44.2 to 62.5 (8) |

60 games and 8,066 pitches (build A's plan had 7,729). The build log shows 0 no-calls, 0 page errors and 0 server
failure lines, and every game's report run returned 200. It took 1,406 s.

Habits: 233 coach's own pitches (2.9%), 252 cross-ups (3.1%), 413 pitches after a shake-off (5.1%). There were 3
doubleheader days, 2 games synced the next day (Lakeview Oct 20, played offline; Lakeview Nov 24, finished the next morning).

The A19 under-13 steps (R14-07) ran: invited as under 13 and held (5 record keys of 16), then the parent consented and
accepted (16 of 16).

**Measured mix shares.** The pilot had 20 games and 2,623 pitches (2,791 events with plays). The shares come from its 11 HS and travel games. First-pitch and slider shares by arsenal size:
2 pitches 0.667 and 0.452; 3 pitches 0.465 and 0.321; 4 pitches 0.341 and 0.114. Pitchers with 40 or more pitches got
their own shares (L04 fastball 67%, R14-03 fastball 87%). Slider share in build A: L02 35%, R16-01 43%, R16-03 23%,
L04 40%, **L05 12%**.

## Decided by the loop (flagged)

- **Schedule**:
  - Expected game length pooled per inning from the pilot (HS/travel 122, 14U 105, college 152).
  - Up to 2 spare pitchers per game, capped by rest and tier band.
  - L04's total went 160 to 130 and R14-03's 110 to 95, to keep them "early" with the measured shares.
  - Floors spread over a pitcher's games; a pitcher still owed a floor never finishes a game.
- **After build A, before looking at any story result**: the driver now changes pitchers 8 under the limit (was 6), and
  calls the game when nobody is left under the limit. The schedule follows (check_schedule.js passes, A22 88.0%, plan
  c055e27c…). R16-01 had no spare free on a doubleheader day, so R16-04 got 2 more planned pitches (38 to 40) to keep
  room. **None of this is built yet**: build A ran on the earlier plan 6ef34792…
- **Dating**: a row stamped at real time t gets anchor date + (t − anchor real time), from the last clock set before
  it. After build A, the gap is floored to whole minutes so that two builds can match.
  - Review 3 found sign-in stamps up to 5 ms before their account's anchor. The cause was build.js reading the anchor
    time *after* creating the account. (The database clock and Node's differ by under 1 ms; measured.)
  - My first fix, a 2-second grace, was wrong. Review 4 showed it moved a step's last writes to the next step's date.
  - The second fix reads each anchor's time *before* its step and drops the grace.
  - A match is likely, not certain: a write that lands right on a whole minute after an anchor can still fall either
    side.
  - **The second fix failed review 5, so the dating step is stopped** (the two-failed-fixes rule). Two defects are open
    and not fixed:
    1. auth.sessions.refreshed_at (a timestamp without time zone) is read as local time, so it maps 5 hours late. In
       build A, all 6 refreshed sessions are wrongly dated Dec 20, 00:44 to 01:00 UTC. That is still before the
       cutoff, so D5c doesn't catch it. D3 would show auth.sessions as different.
    2. With A19 at 09:30 ET, the parent's terms acceptance (sign-up + 2 min) comes after the consent and the membership.
  - Not built.
- The A19 step's clock is now Oct 8, 09:30 ET, the parent's sign-up minute. Before, it was 10:00 ET, which dated the
  parent's sign-up before the invite.
- **Driver**:
  - Our runs are entered through the app's own "Us +" score correction.
  - Real end-of-game rules: home team ahead, walk-off, extra innings, 14U time limit after 6.
  - The app's own pitch types replace world.js's kinds.
- **Accounts and setup**: 2 catchers per team; pitch cap = the team's limit; hitter names from a fixed list; the A19
  day is Oct 8; sign-up dates Aug 24 to Sep 19 for staff and Oct 8 for the under-13 player's parent.

## Proposed amendments (for Drew)

- **A25, L05's slider floor.** The engine calls his low-graded slider about 12% of the time, so 30 sliders and
  "early" can't both hold. Options:
  - (a) Lower his floor to what the engine gives (about 15). This is a ruling, not a fix.
  - (b) Move the non-landing-slider story to a pitcher with a larger total, accepting "full".
  - (c) Raise L05's coach grade on the slider so the engine calls it more, keeping the true command low. This changes
    the story's planted data, so it needs your say.
- **A26, last pitchers running over plan.** Let only a "full" or college pitcher finish a game (Rivers 16U has one,
  R16-01), or have the driver call the game a fixed number of pitches past the last pitcher's plan. This would keep
  R16-03 "early". It changes game lengths, and the A22 chance would be recomputed before building.
- **A27.** Record the 8-pitch margin and the "called: no pitcher left" game end as approved, or say otherwise.
- **A28, the D3 list (A4).** dump.js leaves out these columns: synced_at, sync_xid, synced_by, built_at, created_at,
  updated_at, cache_key. It leaves out these document keys: createdAt, updatedAt, deletedAt, ts, startedAt, endedAt,
  at. A deletedAt key and the deleted_at column are compared only as deleted or not; the stamp itself is left out. It also leaves out the auth server's random sign-in secrets: auth.users encrypted_password and its token columns,
  auth.sessions refresh_token_hmac_key, and auth.refresh_tokens token and parent. Ids are replaced by labels; an own id
  nothing else names is left out. `at`, deleted-as-yes-or-no and the auth secrets are new on the list, so they need your OK.

## Reviews

The rule is two clean reviews in a row on the check scripts and the report's numbers. That was **not reached**: five
reviews ran, and none was clean.
- Reviews 1 to 3 found defects in check.js, dump.js and the report; all are fixed.
- Reviews 4 and 5 found defects in the dating step. The second set is open, as above.
- Review 5 found no defect in check.js, dump.js or the report's numbers, but a clean review has to cover everything.

## Not verified

- D3 (two fresh builds matching): not run. dump.js has only been run against one database.
- The current code has not been built: 8-pitch margin, room top-up, whole-minute dating and nested-stamp dating.
- The reviews: two clean in a row not reached (see Reviews).
- The tier check approximates projected_input.ts. It counts engine pitches with a count and an intent, by the pitch
  thrown, but does not apply its hitter-side rule. The app's own projections (D8) are S3.
- Rest is judged with one Pitch Smart ladder for every team, not by age group.
- dump.js skips auth one_time_tokens, mfa_factors and flow_state, and public.waitlist. All are empty for the seed users.
  Two sessions of one user in the same minute could swap labels and show a false difference.
- D5c and the dating step walk only `doc` columns. Review 3 scanned the other json columns of seed rows once and found
  no dates in them.
- Zone % uses located cells as stored; the dashboard's own numbers (D10b) are S3.
- D5c's cutoff is midnight Eastern for every team. For Summit (Chicago), a value in the last hour of Dec 20 local time would give a false FAIL; it can't give a false PASS.
