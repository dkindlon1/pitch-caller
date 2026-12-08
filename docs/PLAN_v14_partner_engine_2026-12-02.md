# V1.4 plan

**Status: DRAFT, revision 8 (Dec 5, 2026, evening).** It follows `SPEC_v14_frozen_standard_2026-12-02.md` revision 9 and
`SPEC_v14_output_contract.md` revision 7. Where they differ, the spec and Drew's most recent ruling win.

**Direction (Drew, Dec 3):** build around the research and the theory first, then blend the data in. Best pitch for the
pitch, the at-bat and the game. Not predictable. Keep it simple. HS / travel only. Nothing ships without his go.
**Dec 5:** finish V1.4 and stop there.

## Steps
Each step has one prompt, checked by a fresh reviewer before Drew runs it. Heavy work runs on Drew's desktop.

**1. Job 1: measure. DONE (Dec 4).** Pieces 2 and 4 passed; 3, 5, 6, 9 failed; 7, 8, 10, 11 not testable (spec 7a).

**2. Write the contract. Written (Dec 5), reviewed, then revision 6 the same evening** (win chance; the other team's
hitters, Drew's calls). `SPEC_v14_output_contract.md` revision 6.
*Exit:* Drew has read the coach-facing parts (sections 2.2, 4.1, 4.3, 6.1).

**3. Job 2: data checks, then the bundle. Data checks ran Dec 5:** A2 passed; A3 98.8% of pitches have a lineup spot;
A1 failed only the fastball-speed bar (101 of 102 big changes were gains). Drew ruled (Dec 5, 19:10) that the speed
measure counts only drops of more than 8 mph (1 of 2,935), so A1 passes; no pitcher is removed. Part B runs next. (`PROMPT_v14_desktop_job2_2026-12-05.md`). It first commits the
current spec, contract and plan into the repository's `docs/`, because the copies there are old. Checks that one player id is
one person and that at-bats are in game order (both gates), and reports lineup-spot coverage; if the gates pass, builds the engine's data file from HS 2022–2023 plus
borrowed pro tables. *Exit:* both checks pass and the bundle loads with its hash.

**4. Job 3: tests first, then the engine** (`PROMPT_v14_desktop_job3_2026-12-05.md`). Tests written and shown failing,
then `app/engine_v14.js` built until every test passes. Also a read-through page of 30 situations for Drew to grade, a
bench page for his iPad, and a list of old V1.4 code nothing uses (nothing deleted). *Exit:* tests pass with output shown.

**5. One check on 2024.** Prediction of pitch outcomes with tables fitted on 2022–2023. One run, written down before it runs.
*Exit:* reported as it is. If it predicts worse than the plain table, stop and tell Drew.

**6. Drew's blind set.** Alone, 40 situations, V1.4 against V1.3 and against the pitch really thrown, 26 of 40. Reported.

**7. Screens and logging.** Pitch, intent, suggested spot, reason line; the pitch log with odds and seed; optional taps;
history summaries stored per pitcher and hitter. Old unused code deleted on Drew's go.

**8. Ship,** only on Drew's go, labelled "not yet shown to beat a coach's calling."

**9. After shipping:** logged games with logged odds are the evidence. Review them with Drew at set points (first 20 games, then each month).

## What Drew still owes
- Read the coach-facing parts of the contract.
- Sign the grade-to-group pairing (contract 2.1a), using the app's 1–5 grades with 3 = not graded: contact 4–5 / 1–2 → the
  batting group that whiffs least / most; power → the group whose balls in play are worth most / least; and say whether
  **eye** should move his ball chances the same way.
- Sign the decided-game rule: when one run moves the winning chance by less than 0.0001, rank by expected runs.
- One question (spec 2.4): does the 1-point bar keep piece 6 (late on the fastball) out, or does it go in at its measured size?
- Name the test iPad (or just open the bench page on whatever iPad he has).
- The secret phrase for the blind set (step 6).
- Optional: overrule any *proposed* item in spec sections 2.2, 3 (pieces 5 and 9) and 8.

## What this plan will not do
Prove an edge before games are logged. Open 2026. Build college or pro levels. Keep a Python copy of the engine.

## Change log
- Dec 2 to Dec 3 (revisions 1–6): see project history.
- **Dec 5 (revision 7):** job 1 marked done; contract written; steps 3 and 4 became jobs 2 and 3 with prompts; one fresh
  review of all of it, findings applied.
- **Dec 5 evening (revision 8):** reward = chance of winning; hitter lineup spot, opponent grades, past record and the
  on-deck hitter added (Drew: "add all 4"); a second fresh review's fixes applied (simpler value tables, the app's 1–5
  grades, decided games, data checks that can actually fail).
- **Dec 7 (engineering loop, Drew away):** job 10e (measuring only) done at `da14e1e1`: read-through with at-bat logs
  and the walk option, full-game predictability, pool concentration, filter on / off (`v14/REPORT_job10e.md`). Its numbers
  are for the engine before job 10d and the bundle before the refit. The filter question is parked for Drew. Job 10c
  part 2 (base refit) and job 10d (engine fixes) are parked at planning with questions; see
  `v14/loop/DECISIONS_NEEDED.md` and `v14/loop/STATE.md`.
- **Dec 8 (engineering loop, round 2):** job 10d (engine fixes, contract revision 17) built as Drew ruled (B1-B3) and
  reviewed clean twice at `9257637a`; parked only on B4 (for pitchers with no changeup, an unaimed fastball strike no
  longer narrows the draw and the fastball chase-up takes more calls), to be decided with the filter numbers. Job 10c
  part 2 (base refit, bundle `eb1b64ac`) done at `a2cae1c9`: forecast check passes both splits; 3-0 calls lean a
  little toward fastball-group pitches (off-speed still 52.7%). Job 10g (late on the fastball, piece 6 at job 1's
  size, contract revision 18) done at `f5f9bfcc`. Job 10f (setup 6 tag pairs pooled, D1-D5 option a; bundle
  `74ae6669`) done at `925b9662`. Step 5 (filter re-run, three versions) building; it ends parked for Drew.
