# V1.4 job 10j (round 4, job E3): the brake's fastball split, option (a)

Written by the loop manager on Dec 10, 2026, from Drew's ruling 2 of Dec 9 (`v14/loop/RULINGS.md`, last section). One
change: the "has he missed this same pitch?" check of group 2 (the brake, contract 4.2 step 4 (2)) keys by the app's
pitch kind, so four-seam (FB), cutter (FC) and two-seam/sinker (SI) are three separate pitches there. Plus the contract,
tests, a two-fastball test pitcher, and the measurements. Nothing else changes.

## 0. Where and how

- Worktree `C:/dev/pc-v14`, branch `feat/v14-partner` only. `PITCHIQ_DATA=C:\dev\pitchiq-data-final` in every shell.
- Read `v14/loop/HARD_LIMITS.md` first; every line holds, including **loop rules A and B** at its end. Commit as Claude
  (`git -c user.name=Claude -c user.email=noreply@anthropic.com commit ...`), end each message with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin feat/v14-partner` (no force). Nothing touches
  main, tags, production, Supabase, `app/engine.js` or the bundle. This job reads no HS data (2025 and 2026 stay sealed).
- START = the commit you start from (`git rev-parse HEAD`; expected the loop commit after `e95904e1`). Save START's engine
  as `"$PITCHIQ_DATA/fits/v14/job10j/engine_old.js"` (`git show START:app/engine_v14.js`). Job 10d's rev-18 engine is
  `F.PATHS.OLD()` in `v14/job10d_finish/flips.js`. The bundle (`app/engine_v14_bundle.json`, own hash `74ae6669...`) is the
  same everywhere.
- Heavy runs in parallel over cores minus 2 (machine has 24) with the existing memory guard
  (`v14/job10e/games.js` MEM_GUARD_BYTES) and fixed seeds, so output equals a serial run; show one serial-vs-parallel
  equality check.
- **Loop rule A:** if one of this job's own checks (a pass rule, a test you add, the step-1 check) fails, stop, commit
  what you have, and report. Do not switch approach and go on.
- Plain words in the report. Answer first. If your tool refuses to write a file, return its full text in your final
  message and say which file it is; the loop manager will save it.

## 1. Drew's ruling (copy exactly into the contract and the report)

> 2. Fastball split: option (a). In the "has he missed this same pitch?" check, these are three separate pitches:
>    - four-seam
>    - cutter
>    - two-seam and sinker, which count as one pitch
>    The swing-and-miss bump stays one fastball group, as today, because the HS data can't measure it. Stopping in round 3
>    was right: "either can't" is what was meant.

And from Drew's job list: "If the engine's or app's pitch list can't hold four-seam, cutter and two-seam/sinker as
separate pitches, stop and report. Add a test pitcher with two fastball types (for example a four-seam and a cutter),
then use it to judge job 10d's readings 5 and 6, which round 3 couldn't judge."

## 2. Step 1: can the pitch lists hold the three? (check first; stop if not)

The loop manager's reading (confirm it, with file and line, in the report): the engine's kinds are FB, SI, FC, SL, CB,
CH (`app/engine_v14.js:23`, checked at :301, :311, :389); the app's are `KINDS` in `app/index.src.html:79` (FB
"Fastball", SI "Sinker", FC "Cutter"; "two-seam" is a sinker shape tag, :101/:106); the game log stores each pitch's app
kind (`e.kind`). So FB = four-seam, FC = cutter, SI = two-seam and sinker. If any of this is false in a way that stops
the three from being separate pitches, stop and report.

## 3. The change, exactly

Option (a) is job 10d's flip 5 (`v14/job10d_finish/flips.js`, id '5') and job 10g2's option (a)
(`v14/job10g2/options.js`):
- `piece_inputs`, `app/engine_v14.js:433`: `missLast` keys by `e.kind` (the app kind) instead of `HS_KIND[e.kind]`.
- the pool, `app/engine_v14.js:1166`: `c.missed = !!prep.pin.miss_last[a0.kind];` (the call's app kind).
- Comments at :409 and :1165 say "app kind (FB, FC and SI separate; Drew, Dec 9, ruling 2)".
Unchanged, and the report says so: piece 4 (`missed` at :431 and `x4` at :483, one fastball group by HS kind, as ruled);
the "missed before" list (:1260); "working today", the pitcher's history by kind, piece 6's fastball trigger (:437), the
label "Back to the pitch he missed earlier." and every number. `CODE_VERSION` becomes
`'engine_v14 job10j (contract rev 20)'`; update the header comment's revision. If the engine shows the brake's kind
anywhere else (reason line, `why`, `draw.close` `missed` field, detail view), make it follow the same key and list it.

## 4. Contract (revision 20)

`docs/SPEC_v14_output_contract.md`: status line to revision 20 (Dec 10); 4.2 step 4 group (2): "the call's HS kind"
becomes the call's kind as the app holds it (FB, FC and SI three separate pitches; SL, CB, CH as before), with Drew's
ruling quoted, and the "not built" note replaced; say piece 4 stays by HS kind; change-log line
"Dec 10 (revision 20, Drew, Dec 9: ruling 2)". No input or output field changes.

## 5. Tests (`app/engine_v14_test.js`)

Existing tests change only where this change requires it; list each change with its reason (e.g. any helper that
mirrors group 2's membership, like `drawPool`, and `v14/job10e/lib.js` `poolOf` if it reads the brake; check both
against the engine's own `draw.close[].missed` on every read-through row and on at least 20,000 random situations).

New tests from 67, using a **two-fastball test pitcher** (four-seam FB, cutter FC, plus a changeup and a slider; hand R;
no tags) and a sinker pitcher:
- 67: last swing at the four-seam was a whiff: a close four-seam call is in group 2, a close cutter call is not.
- 68: whiff on the four-seam, then a foul on the cutter: the four-seam is still braked-in (group 2); under START a
  foul on the cutter released it (show START's result in the test with `git show START:app/engine_v14.js`).
- 69: SI covers two-seam and sinker: a sinker with the `two-seam` shape tag and one without count as one pitch.
- 70: piece 4 unchanged: the whiff chance of the cutter after a four-seam whiff equals START's (bump on).
- 71: on 20,000 random situations: group 2 membership equals an independent recomputation keyed by the app kind;
  hard rules hold; same inputs give the same result; every call that differs from START's engine has a fastball kind
  in the arsenal twice or more, or a game log with two fastball kinds.
Break the change on purpose at least four ways (key back to HS kind in one place only, in the other only; SI split from
its two-seam tag; piece 4 keyed by the app kind) and show each breakage fails at least one test; list them.

## 6. Pass rules (commit before any number they judge is read)

Write `v14/job10j/PASS_RULES.md` and commit it, with this job's scripts, before any measurement. At least: step 1 holds;
guard 0 failures and engine tests ALL PASSED on the final commit; tests 19 and 20 unchanged and passing; hard rules on
every measured call; the bundle hash unchanged; on job 10e's games (one fastball kind per pitcher, one pitcher per game)
0 calls change; every changed call anywhere is a group-2 decision difference (no finish or start-only call changes
unless group 2's membership changed on that state); the new engine equals `options.js` option (a) / flip 5 on every
state where both are run; `poolOf` equals the engine's pool everywhere checked; the read-through's old side equals job
10i's page (`v14/job10i/readthrough.json`). Never change a pass rule after commit (loop rule A).

## 7. Measurements (old = START's engine, new = this job's; same bundle)

Outputs under `v14/job10j/`, part files under `$PITCHIQ_DATA/fits/v14/job10j/`. Headers name engine and bundle hashes
and the script commit.
1. **Read-through**, job 10e's 42 states as job 10i built them, old vs new -> `v14/job10j/readthrough.json` and
   `v14/READTHROUGH_job10j.md`. Every row whose call changed (old call, new call, old and new reason line, why), and every
   row where only the label, spot, close list or draw chances changed. Say how many rows have two fastball kinds.
2. **Whole games, plain and real** (World P / World R, `v14/job10e/games.js`, same games, seeds, shells): calls changed
   (pitch or intent), plain and real. Expected 0 (one fastball kind per pitcher); report the real number.
3. **3-0 / 3-1**: job 10i's stream (`rngFrom(20261207)`, 2,000 at each count, as `v14/job10i/threeball.js`): calls
   changed of 2,000 at each count; hard rules on all calls; say plainly there is no chase pitch at 3-0 or 3-1. (Round 3
   measured option (a) at 104 and 78; say whether yours matches.)
4. **Games with the two-fastball test pitcher** (new; the test pitcher of section 5 as "pitcher 10", same game machinery,
   seeds and worlds as job 10e, one task layout of your choice, documented):
   (i) pitcher 10 alone, World P and World R;
   (ii) a pitching change, World P and World R: pitcher 10 for at-bats 1-13, then job 10e's pitcher 8 (SI, CH) for
   14-27; and the reverse (pitcher 8 first, pitcher 10 second). The game log keeps each pitch's `pitcher_id`.
   For each set: calls changed old vs new (pitch or intent), share; how often group 2 decides, old and new; fastball
   kinds' shares; hard rules.
5. **Readings 5 and 6 judged** (job 10d's, `v14/loop/DECISIONS_NEEDED.md` "Job B (10d): readings that change calls"
   items 5 and 6; job B's table in `v14/REPORT_job10d_finish.md` "The nine readings"). Use job B's flips 5 and 6
   (`flips.js`) and job B's columns, on the games of item 4 (both sets), under OLD (rev 18), START (rev 19) and NEW (this
   job). Fill job B's row for each reading: calls the flip changes under OLD and under START; its verdict "changed under
   ruling 1?" by job B's own definition (`v14/job10d_finish/PASS_RULES.md`). Then, plainly:
   - reading 5 ("brake pitch type = HS kind") is replaced by ruling 2 in this job: NEW = START + flip 5 (show equality on
     every state), so its effect is item 4's change;
   - reading 6 ("any of our pitchers, whole game") stays in force: flip 6's effect under NEW, on item 4 (ii), with an
     example at-bat where a whiff against one pitcher puts the other pitcher's same-kind fastball in group 2.
   Note flip 6 flips only "any of our pitchers", not "whole game", as job B said.

## 8. Report `v14/REPORT_job10j.md`

Answer first, in plain words: step 1's result; what changed in the engine; calls changed (plain / real); 3-0 and 3-1
changed of 2,000 each and that no chase pitch is called at 3-0 or 3-1; every read-through row whose call changed (old vs
new, reason line); the test pitcher's games; readings 5 and 6 judged. Then: pass rules and results; tests changed and
added, with reasons; breakages; the guard and `node app/engine_v14_test.js` output pasted from the final commit (actual
output, run fresh); files changed; "Fixes I made" (purely technical); "Decided by the loop" (each item: what was open,
what was chosen, why closest to existing code and contract, file and line, **Flagged** if it touches calls). Known
items: the test pitcher's arsenal and the pitching-change design (no app call changes); any place beyond section 3 made
to follow the new key.

Return: commit ids, the answer section, and anything you could not do.

## Addendum for the restart (round 5, loop manager, Dec 10) - this holds over anything above

Drew's rulings of Dec 10 (`v14/loop/RULINGS.md`, last section), copy 1-3 exactly into the report and 1 into the
contract:

> 1. E3 restarts from its build (dc9dba17) with test 71's check reworded as fix (1): "two fastball kinds counting the
> arsenal and the game log together, or two fastball pitches in the arsenal." Stopping under rule A was right. The two
> calls that tripped the old check are correct under ruling 2.
> 2. Add a reliever with a four-seam to the pitching-change games, so reading 6 can actually be seen.
> 3. E3's measuring plan is approved as the loop wrote it: play the games with the old engine and ask both engines for
> their call on the same states, as job B did.

1. **START** = the commit you start from (expected the loop commit after `42eee020`). Since round 4, job L4 changed the
   engine (setup 4 sentence, `CODE_VERSION` "engine_v14 job10k (contract rev 20)"), tests 41, 65, 66 and added test 72,
   and the contract (revision 20). Save START's engine as `$PITCHIQ_DATA/fits/v14/job10j/engine_old.js` again (it is
   now L4's engine; overwrite the round-4 copy).
2. **Re-apply dc9dba17** on START (`git cherry-pick -n dc9dba17` or apply its diff) and keep every L4 change. Resolve:
   `CODE_VERSION` becomes `'engine_v14 job10j (contract rev 21)'`; the contract becomes revision 21 (status line,
   4.2 step 4 group (2) as dc9dba17 wrote it, with ruling 1 of Dec 10 quoted beside ruling 2 of Dec 9, change-log line
   "Dec 10 (revision 21, Drew, Dec 9: ruling 2; Dec 10: rulings 1-3)"); test 65 keeps both L4's and dc9dba17's edits;
   test 68 and others that load START's engine load the new START. Nothing else from dc9dba17 changes in meaning.
3. **Test 71's last check** becomes exactly: every call that differs from START's engine has two fastball kinds counting
   the arsenal and the game log together, or two fastball pitches in the arsenal. The rest of test 71 is unchanged.
4. **Pitching-change games (section 7 item 4 (ii))** now hold four sets, World P and World R each: pitcher 10 then
   pitcher 8 (SI, CH); pitcher 8 then pitcher 10; pitcher 10 then pitcher 2 (job 10e's pitcher 2: FB, SL, CH, the
   four-seam reliever); pitcher 2 then pitcher 10. At-bats 1-13 the first pitcher, 14-27 the second. Pitcher 10 and
   pitcher 2 share the four-seam, so reading 6's example (a whiff against one pitcher puts the other pitcher's four-seam
   in group 2) can be seen; show one such at-bat. Keep the task layout documented and seeds fixed.
5. **Measuring plan** as Drew approved: games played by START's engine; OLD (rev 18), START and NEW each asked for its
   call on every state. Old side of the read-through = job 10k's page (`v14/job10k/readthrough.json`, new side).
6. **Readings 5 and 6:** fill job B's row for each on the two-fastball games (both sets of item 4 (i) and all four sets
   of (ii)), then say plainly, in one or two sentences each, what each reading does: reading 5 (replaced by ruling 2:
   what changes when it goes) and reading 6 (kept: what "any of our pitchers" does when a reliever comes in).
7. **Order:** re-apply, then fix test 71, then write `v14/job10j/PASS_RULES.md` and update the scripts, commit and push,
   and only then run anything that gives a number (no trial runs before that commit). Then measurements, breakages
   (section 5's four), the guard and the engine tests fresh on the final engine commit.
8. **Report:** move the round-4 report to `v14/REPORT_job10j_round4_stop.md` (unchanged) and write a new
   `v14/REPORT_job10j.md` as section 8 asks. Loop rule A holds: if any of the job's own checks fails, stop and report.
